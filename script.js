const fieldDescriptions = {
  Role_ID: "Primary key for each occupation role.",
  Industry: "Industry vertical assigned to each role.",
  Human_Labor_Cost_hr: "Estimated hourly cost for human labor.",
  Tokens_per_Human_Hour: "Estimated token volume needed to replace one hour of human work.",
  Inference_Cost_2026: "Projected inference cost in 2026.",
  Agent_Labor_Equivalent_Cost: "AI agent cost translated into a labor-equivalent estimate.",
  Substitution_Elasticity: "Price sensitivity of labor substitution.",
  AI_Augmentation_Factor: "Degree to which AI augments instead of replaces human work.",
  Automation_Risk_Index: "Composite automation risk score.",
  Hardware_CapEx_Sensitivity: "Sensitivity to hardware capital expenditure changes.",
  Regulatory_Moat: "Legal or regulatory barrier level.",
  Substitution_Year_Est: "Estimated economic breakeven year for substitution."
};

const preferredFieldOrder = [
  "Role_ID",
  "Industry",
  "Human_Labor_Cost_hr",
  "Tokens_per_Human_Hour",
  "Inference_Cost_2026",
  "Agent_Labor_Equivalent_Cost",
  "Substitution_Elasticity",
  "AI_Augmentation_Factor",
  "Automation_Risk_Index",
  "Hardware_CapEx_Sensitivity",
  "Regulatory_Moat"
];

const nonInteractiveFields = new Set(["Role_ID", "Industry"]);

const summaryGrid = document.querySelector("#summary-grid");
const rowCount = document.querySelector("#row-count");
const filterSelect = document.querySelector("#field-type-filter");
const detailTitle = document.querySelector("#detail-title");
const detailDescription = document.querySelector("#detail-description");
const detailVisual = document.querySelector("#detail-visual");

let fieldSummaries = [];
let activeField = null;

init();

async function init() {
  try {
    const csvText = await fetch("labor_substitution.csv").then((response) => {
      if (!response.ok) {
        throw new Error(`Could not load CSV: ${response.status}`);
      }
      return response.text();
    });
    const rows = parseCsv(csvText);
    fieldSummaries = summarizeRows(rows);
    rowCount.textContent = `${rows.length.toLocaleString()} roles`;
    activeField = fieldSummaries[0]?.name;
    renderCards();
    renderDetail(activeField);
    filterSelect.addEventListener("change", renderCards);
  } catch (error) {
    rowCount.textContent = "Dataset unavailable";
    summaryGrid.innerHTML = `<p class="load-error">${error.message}</p>`;
  }
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = splitCsvLine(lines[0]);

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    return headers.reduce((row, header, index) => {
      row[header] = values[index] ?? "";
      return row;
    }, {});
  });
}

function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current);
  return cells;
}

function summarizeRows(rows) {
  return preferredFieldOrder.map((name) => {
    const rawValues = rows.map((row) => row[name]).filter((value) => value !== "");
    const numericValues = rawValues.map(Number).filter((value) => Number.isFinite(value));
    const isNumeric = numericValues.length === rawValues.length;
    const uniqueValues = new Set(rawValues);

    if (isNumeric) {
      const min = Math.min(...numericValues);
      const max = Math.max(...numericValues);
      const avg = numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length;
      return {
        name,
        type: "numeric",
        description: fieldDescriptions[name] ?? "Numeric field.",
        min,
        max,
        avg,
        values: numericValues
      };
    }

    return {
      name,
      type: "categorical",
      description: fieldDescriptions[name] ?? "Categorical field.",
      uniqueCount: uniqueValues.size,
      counts: countValues(rawValues)
    };
  });
}

function countValues(values) {
  const counts = new Map();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return Array.from(counts, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

function renderCards() {
  const selectedType = filterSelect.value;
  const visibleSummaries = fieldSummaries.filter((summary) => {
    return selectedType === "all" || summary.type === selectedType;
  });

  summaryGrid.innerHTML = "";

  visibleSummaries.forEach((summary) => {
    const card = document.createElement("button");
    const isInteractive = !nonInteractiveFields.has(summary.name);
    card.className = `summary-card ${summary.name === activeField ? "is-active" : ""} ${
      isInteractive ? "" : "is-static"
    }`;
    card.type = "button";
    card.disabled = !isInteractive;

    if (isInteractive) {
      card.addEventListener("click", () => {
        activeField = summary.name;
        renderCards();
        renderDetail(summary.name);
      });
    }

    card.innerHTML = `
      <div class="card-top">
        <div class="field-name">
          <span class="type-icon">${summary.type === "numeric" ? "#" : "A"}</span>
          <span>${summary.name}</span>
        </div>
        <div class="field-note">${summary.description}</div>
      </div>
      <div class="card-stats">
        ${summary.type === "numeric" ? renderMetricRow(summary) : renderUniqueValue(summary)}
      </div>
    `;
    summaryGrid.appendChild(card);
  });
}

function renderMetricRow(summary) {
  return `
    <div class="metric-row">
      <div class="metric">
        <span class="metric-label">Min</span>
        <span class="metric-value">${formatNumber(summary.min)}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Avg</span>
        <span class="metric-value">${formatNumber(summary.avg)}</span>
      </div>
      <div class="metric">
        <span class="metric-label">Max</span>
        <span class="metric-value">${formatNumber(summary.max)}</span>
      </div>
    </div>
  `;
}

function renderUniqueValue(summary) {
  return `
    <div class="unique-value">
      <span class="unique-number">${summary.uniqueCount.toLocaleString()}</span>
      <span class="unique-label">unique values</span>
    </div>
  `;
}

function renderDetail(fieldName) {
  const summary = fieldSummaries.find((item) => item.name === fieldName);
  if (!summary) return;

  detailTitle.textContent = summary.name;
  detailDescription.textContent = summary.description;

  if (summary.type === "numeric") {
    renderHistogram(summary);
  } else {
    renderCategoryBars(summary);
  }
}

function renderHistogram(summary) {
  const binCount = 18;
  const width = summary.max - summary.min || 1;
  const bins = Array.from({ length: binCount }, () => 0);

  summary.values.forEach((value) => {
    const rawIndex = Math.floor(((value - summary.min) / width) * binCount);
    const index = Math.min(binCount - 1, Math.max(0, rawIndex));
    bins[index] += 1;
  });

  const maxBin = Math.max(...bins);
  detailVisual.innerHTML = `
    <div class="bars" style="grid-template-columns: repeat(${binCount}, minmax(0, 1fr));">
      ${bins
        .map((count) => {
          const height = Math.max(3, (count / maxBin) * 100);
          return `<div class="bar" title="${count} roles" style="height: ${height}%"></div>`;
        })
        .join("")}
    </div>
    <div class="axis-row">
      <span>${formatNumber(summary.min)}</span>
      <span>${formatNumber(summary.max)}</span>
    </div>
  `;
}

function renderCategoryBars(summary) {
  const topCategories = summary.counts.slice(0, 8);
  const maxCount = Math.max(...topCategories.map((item) => item.count));
  const total = summary.counts.reduce((sum, item) => sum + item.count, 0);

  detailVisual.innerHTML = `
    <div class="category-list">
      ${topCategories
        .map((item) => {
          const width = (item.count / maxCount) * 100;
          const percent = (item.count / total) * 100;
          return `
            <div class="category-row">
              <span class="category-label">${item.label}</span>
              <span class="category-track">
                <span class="category-fill" style="width: ${width}%"></span>
              </span>
              <span class="category-value">${percent.toFixed(1)}%</span>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function formatNumber(value) {
  const absValue = Math.abs(value);

  if (Number.isInteger(value) && absValue < 10000) {
    return value.toLocaleString();
  }

  if (absValue >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }

  if (absValue >= 10000) {
    return `${Math.round(value).toLocaleString()}`;
  }

  if (absValue >= 100) {
    return value.toFixed(1).replace(/\.0$/, "");
  }

  return value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
