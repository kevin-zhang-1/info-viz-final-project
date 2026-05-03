"use client";

import { useEffect, useMemo, useState } from "react";
import * as d3 from "d3";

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
  Regulatory_Moat: "Legal or regulatory barrier level."
};

const fieldOrder = [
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
const AI_COST_VISUAL_MULTIPLIER = 250;

export default function Home() {
  const [rows, setRows] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [fieldFilter, setFieldFilter] = useState("all");
  const [activeField, setActiveField] = useState("Human_Labor_Cost_hr");
  const [treemapSecondLevel, setTreemapSecondLevel] = useState("Substitution Year Group");
  const [selectedTreemapIndustry, setSelectedTreemapIndustry] = useState("Finance");
  const [selectedScatterIndustry, setSelectedScatterIndustry] = useState("All industries");
  const [selectedHardwareIndustry, setSelectedHardwareIndustry] = useState("All industries");

  useEffect(() => {
    d3.csv("/labor_substitution.csv")
      .then((data) => setRows(data))
      .catch((error) => setLoadError(error.message));
  }, []);

  const summaries = useMemo(() => summarizeRows(rows), [rows]);

  const visibleSummaries = useMemo(() => {
    return summaries.filter((summary) => fieldFilter === "all" || summary.type === fieldFilter);
  }, [summaries, fieldFilter]);

  const activeSummary = useMemo(() => {
    return summaries.find((summary) => summary.name === activeField) ?? summaries.find(
      (summary) => !nonInteractiveFields.has(summary.name)
    );
  }, [activeField, summaries]);

  const industryCostData = useMemo(() => summarizeIndustryCosts(rows), [rows]);
  const industries = useMemo(() => {
    return Array.from(new Set(rows.map((row) => row.Industry))).sort(d3.ascending);
  }, [rows]);

  useEffect(() => {
    if (industries.length && !industries.includes(selectedTreemapIndustry)) {
      setSelectedTreemapIndustry(industries[0]);
    }
  }, [industries, selectedTreemapIndustry]);

  useEffect(() => {
    if (industries.length && selectedHardwareIndustry !== "All industries" && !industries.includes(selectedHardwareIndustry)) {
      setSelectedHardwareIndustry("All industries");
    }
  }, [industries, selectedHardwareIndustry]);

  return (
    <main className="page-shell">
      <section className="intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">Information Visualization Final Project</p>
          <h1 id="page-title">AI Labor Substitution Across Industries</h1>
        </div>
        <div className="dataset-pill">
          {loadError ? "Dataset unavailable" : `${rows.length.toLocaleString()} roles`}
        </div>
      </section>

      <section className="overview-panel" aria-label="Dataset field summary">
        <div className="panel-header">
          <div>
            <h2>Field Overview</h2>
            <p>Numeric columns show minimum, average, and maximum. Categorical columns show unique values.</p>
          </div>
          <label className="field-filter">
            <span>Show</span>
            <select value={fieldFilter} onChange={(event) => setFieldFilter(event.target.value)}>
              <option value="all">All fields</option>
              <option value="numeric">Numeric</option>
              <option value="categorical">Categorical</option>
            </select>
          </label>
        </div>

        <div className="summary-grid">
          {loadError && <p className="load-error">{loadError}</p>}
          {!loadError &&
            visibleSummaries.map((summary) => (
              <SummaryCard
                key={summary.name}
                summary={summary}
                isActive={summary.name === activeSummary?.name}
                isInteractive={!nonInteractiveFields.has(summary.name)}
                onSelect={() => setActiveField(summary.name)}
              />
            ))}
        </div>
      </section>

      <section className="detail-panel" aria-label="Selected field detail">
        <div className="detail-copy">
          <p className="eyebrow">Selected Field</p>
          <h2>{activeSummary?.name ?? "Choose a field"}</h2>
          <p>{activeSummary?.description ?? "Click a numeric or regulatory field to inspect its distribution."}</p>
        </div>
        <div className="detail-visual">
          {activeSummary?.type === "numeric" && <Histogram summary={activeSummary} />}
          {activeSummary?.type === "categorical" && <CategoryBars summary={activeSummary} />}
        </div>
      </section>

      <section className="cost-comparison-page" aria-labelledby="cost-comparison-title">
        <div className="section-heading">
          <p className="eyebrow">Cost Comparison</p>
          <h2 id="cost-comparison-title">Human Labor Cost vs. AI Agent Cost by Industry</h2>
          <p>
            Outer circles encode average human labor cost per hour. Inner circles encode average AI agent labor-equivalent
            cost with the same visual multiplier applied to every industry.
          </p>
        </div>

        <CostCircleChart data={industryCostData} />
      </section>

      <section className="treemap-page" aria-labelledby="treemap-title">
        <div className="section-heading treemap-heading">
          <div>
            <p className="eyebrow">Hierarchical Risk Structure</p>
            <h2 id="treemap-title">Industry Structure by Substitution Timing and Regulatory Moat</h2>
          </div>
          <p>
            With rapid AI development, AI is projected to have the capability to substitute nearly half of roles by
            2028. Roles with estimated substitution years of 2028 or earlier are grouped as near-term substitution.
          </p>
        </div>

        <div className="treemap-controls" aria-label="Treemap grouping controls">
          <label>
            <span>Industry</span>
            <select value={selectedTreemapIndustry} onChange={(event) => setSelectedTreemapIndustry(event.target.value)}>
              {industries.map((industry) => (
                <option value={industry} key={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Second level</span>
            <select
              value={treemapSecondLevel}
              onChange={(event) => setTreemapSecondLevel(event.target.value)}
            >
              <option value="Substitution Year Group">Substitution Year Group</option>
              <option value="Regulatory Moat">Regulatory Moat</option>
            </select>
          </label>
          <div className="auto-level">
            Third level:{" "}
            <strong>{treemapSecondLevel === "Substitution Year Group" ? "Regulatory Moat" : "Substitution Year Group"}</strong>
          </div>
        </div>

        <TreemapChart rows={rows} industry={selectedTreemapIndustry} secondLevel={treemapSecondLevel} />
      </section>

      <section className="scatter-page" aria-labelledby="scatter-title">
        <div className="section-heading treemap-heading">
          <div>
            <p className="eyebrow">Role-Level Risk Map</p>
            <h2 id="scatter-title">Human Labor Cost vs. Automation Risk</h2>
          </div>
          <p>
            Each point represents one role. The chart surfaces expensive roles with high automation risk, making the
            upper-right quadrant the strongest candidate area for AI substitution analysis.
          </p>
        </div>

        <div className="treemap-controls" aria-label="Scatter plot controls">
          <label>
            <span>Industry</span>
            <select value={selectedScatterIndustry} onChange={(event) => setSelectedScatterIndustry(event.target.value)}>
              <option value="All industries">All industries</option>
              {industries.map((industry) => (
                <option value={industry} key={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </label>
          <div className="auto-level">
            Color: <strong>automation risk</strong>
          </div>
          <div className="auto-level">
            Size: <strong>AI agent cost</strong>
          </div>
        </div>

        <RiskScatterPlot rows={rows} selectedIndustry={selectedScatterIndustry} />
      </section>

      <section className="hardware-page" aria-labelledby="hardware-title">
        <div className="section-heading treemap-heading">
          <div>
            <p className="eyebrow">Hardware Constraint Analysis</p>
            <h2 id="hardware-title">AI Cost vs. Hardware Constraint Sensitivity</h2>
          </div>
          <p>
            This chart shows AI agent cost against hardware constraint sensitivity, highlighting roles that remain
            constrained by hardware even when automation risk is high.
          </p>
        </div>

        <div className="treemap-controls" aria-label="Hardware constraint plot controls">
          <label>
            <span>Industry</span>
            <select value={selectedHardwareIndustry} onChange={(event) => setSelectedHardwareIndustry(event.target.value)}>
              <option value="All industries">All industries</option>
              {industries.map((industry) => (
                <option value={industry} key={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </label>
          <div className="auto-level">
            Color: <strong>automation risk</strong>
          </div>
          <div className="auto-level">
            Size: <strong>human labor cost</strong>
          </div>
        </div>

        <HardwareScatterPlot rows={rows} selectedIndustry={selectedHardwareIndustry} />
      </section>
    </main>
  );
}

function summarizeRows(rows) {
  if (!rows.length) return [];

  return fieldOrder.map((name) => {
    const rawValues = rows.map((row) => row[name]).filter((value) => value !== "");
    const numericValues = rawValues.map(Number).filter(Number.isFinite);
    const isNumeric = numericValues.length === rawValues.length;

    if (isNumeric) {
      const [min, max] = d3.extent(numericValues);
      return {
        name,
        type: "numeric",
        description: fieldDescriptions[name] ?? "Numeric field.",
        min,
        max,
        avg: d3.mean(numericValues),
        values: numericValues
      };
    }

    return {
      name,
      type: "categorical",
      description: fieldDescriptions[name] ?? "Categorical field.",
      uniqueCount: new Set(rawValues).size,
      counts: Array.from(d3.rollup(rawValues, (values) => values.length, (value) => value), ([label, count]) => ({
        label,
        count
      })).sort((a, b) => d3.descending(a.count, b.count))
    };
  });
}

function SummaryCard({ summary, isActive, isInteractive, onSelect }) {
  const className = `summary-card ${isActive ? "is-active" : ""} ${isInteractive ? "" : "is-static"}`;

  return (
    <button className={className} type="button" disabled={!isInteractive} onClick={isInteractive ? onSelect : undefined}>
      <div className="card-top">
        <div className="field-name">
          <span className="type-icon">{summary.type === "numeric" ? "#" : "A"}</span>
          <span>{summary.name}</span>
        </div>
        <div className="field-note">{summary.description}</div>
      </div>
      <div className="card-stats">
        {summary.type === "numeric" ? <MetricRow summary={summary} /> : <UniqueValue summary={summary} />}
      </div>
    </button>
  );
}

function MetricRow({ summary }) {
  return (
    <div className="metric-row">
      <Metric label="Min" value={summary.min} />
      <Metric label="Avg" value={summary.avg} />
      <Metric label="Max" value={summary.max} />
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <span className="metric-value">{formatNumber(value)}</span>
    </div>
  );
}

function UniqueValue({ summary }) {
  return (
    <div className="unique-value">
      <span className="unique-number">{summary.uniqueCount.toLocaleString()}</span>
      <span className="unique-label">unique values</span>
    </div>
  );
}

function Histogram({ summary }) {
  const bins = useMemo(() => {
    return d3
      .bin()
      .domain(d3.extent(summary.values))
      .thresholds(18)(summary.values);
  }, [summary]);

  const yScale = useMemo(() => {
    return d3.scaleLinear().domain([0, d3.max(bins, (bin) => bin.length) || 1]).range([3, 100]);
  }, [bins]);

  return (
    <>
      <div className="bars" style={{ gridTemplateColumns: `repeat(${bins.length}, minmax(0, 1fr))` }}>
        {bins.map((bin, index) => (
          <div
            className="bar"
            key={`${bin.x0}-${bin.x1}-${index}`}
            title={`${bin.length} roles`}
            style={{ height: `${yScale(bin.length)}%` }}
          />
        ))}
      </div>
      <div className="axis-row">
        <span>{formatNumber(summary.min)}</span>
        <span>{formatNumber(summary.max)}</span>
      </div>
    </>
  );
}

function CategoryBars({ summary }) {
  const topCategories = summary.counts.slice(0, 8);
  const total = d3.sum(summary.counts, (item) => item.count);
  const xScale = d3
    .scaleLinear()
    .domain([0, d3.max(topCategories, (item) => item.count) || 1])
    .range([0, 100]);

  return (
    <div className="category-list">
      {topCategories.map((item) => (
        <div className="category-row" key={item.label}>
          <span className="category-label">{item.label}</span>
          <span className="category-track">
            <span className="category-fill" style={{ width: `${xScale(item.count)}%` }} />
          </span>
          <span className="category-value">{((item.count / total) * 100).toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}

function summarizeIndustryCosts(rows) {
  if (!rows.length) return [];

  return Array.from(
    d3.rollup(
      rows,
      (values) => {
        const humanAvg = d3.mean(values, (row) => Number(row.Human_Labor_Cost_hr));
        const agentAvg = d3.mean(values, (row) => Number(row.Agent_Labor_Equivalent_Cost));
        return {
          industry: values[0].Industry,
          roles: values.length,
          humanAvg,
          agentAvg,
          ratio: humanAvg / agentAvg
        };
      },
      (row) => row.Industry
    ),
    ([industry, values]) => ({ industry, ...values })
  ).sort((a, b) => d3.descending(a.ratio, b.ratio));
}

function CostCircleChart({ data }) {
  const chart = useMemo(() => {
    const width = 1180;
    const columns = 5;
    const cellWidth = width / columns;
    const cellHeight = 230;
    const rows = Math.ceil(data.length / columns);
    const height = Math.max(360, rows * cellHeight + 70);
    const maxEncodedCost = d3.max(data, (item) =>
      Math.max(item.humanAvg, item.agentAvg * AI_COST_VISUAL_MULTIPLIER)
    ) || 1;
    const radiusScale = d3.scaleSqrt().domain([0, maxEncodedCost]).range([0, 76]);

    return {
      width,
      height,
      columns,
      cellWidth,
      cellHeight,
      radiusScale
    };
  }, [data]);

  if (!data.length) {
    return <div className="chart-loading">Loading cost comparison...</div>;
  }

  return (
    <div className="circle-chart-wrap">
      <div className="circle-legend" aria-hidden="true">
        <span className="legend-item">
          <span className="legend-dot outer-dot" />
          Human labor cost
        </span>
        <span className="legend-item">
          <span className="legend-dot inner-dot" />
          AI agent cost, visually amplified {AI_COST_VISUAL_MULTIPLIER}x
        </span>
      </div>

      <svg
        className="circle-chart"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label="Concentric circles comparing average human labor cost and average AI agent cost by industry"
      >
        {data.map((item, index) => {
          const column = index % chart.columns;
          const row = Math.floor(index / chart.columns);
          const cx = column * chart.cellWidth + chart.cellWidth / 2;
          const cy = row * chart.cellHeight + 96;
          const outerRadius = chart.radiusScale(item.humanAvg);
          const innerRadius = chart.radiusScale(item.agentAvg * AI_COST_VISUAL_MULTIPLIER);

          return (
            <g className="industry-circle-group" key={item.industry} transform={`translate(${cx}, ${cy})`}>
              <title>
                {`${item.industry}
Human avg: $${formatNumber(item.humanAvg)} / hr
AI agent avg: $${formatNumber(item.agentAvg)} / hr
Human / AI ratio: ${formatNumber(item.ratio)}x
Roles: ${item.roles}`}
              </title>
              <circle className="human-circle" r={outerRadius} />
              <circle className="agent-circle" r={innerRadius} />
              <text className="industry-label" y={outerRadius + 28}>
                {item.industry}
              </text>
              <text className="ratio-label" y={outerRadius + 49}>
                human/AI = {formatNumber(item.ratio)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function TreemapChart({ rows, industry, secondLevel }) {
  const chart = useMemo(() => buildTreemap(rows, industry, secondLevel), [rows, industry, secondLevel]);
  const thirdLevel = secondLevel === "Substitution Year Group" ? "Regulatory Moat" : "Substitution Year Group";

  if (!rows.length) {
    return <div className="chart-loading">Loading treemap...</div>;
  }

  return (
    <div className="treemap-wrap">
      <div className="treemap-legend" aria-hidden="true">
        <span>First level: Industry</span>
        <span>Second level: {secondLevel}</span>
        <span>Third level: {thirdLevel}</span>
        <span className="treemap-color-legend">
          {chart.legendItems.map((item) => (
            <span className="legend-item" key={item.label}>
              <span className="legend-dot" style={{ background: item.color }} />
              {item.label}
            </span>
          ))}
        </span>
      </div>
      <div className="treemap-chart-title">{industry}</div>
      <svg
        className="treemap-chart"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label={`Treemap for ${industry}, grouped by ${secondLevel}, then ${thirdLevel}`}
      >
        {chart.nodes.map((node) => {
          if (node.depth === 0) return null;

          const width = node.x1 - node.x0;
          const height = node.y1 - node.y0;
          const isLeaf = !node.children;
          const percentage = node.parent?.value ? (node.value / node.parent.value) * 100 : 100;
          const secondAncestor = node.ancestors().find((ancestor) => ancestor.depth === 1);
          const fill = chart.colorScale(secondAncestor?.data.rawValue ?? node.data.rawValue);
          const textSize = getTreemapTextSize(width, height);

          return (
            <g className={`treemap-node depth-${node.depth}`} key={node.data.path} transform={`translate(${node.x0}, ${node.y0})`}>
              <title>
                {`${node.data.path}
Roles: ${node.value}
	Share of parent: ${percentage.toFixed(1)}%`}
              </title>
              <rect width={Math.max(0, width)} height={Math.max(0, height)} fill={fill} />
              {isLeaf && width > 8 && height > 8 && (
                <foreignObject x="0" y="0" width={Math.max(0, width)} height={Math.max(0, height)}>
                  <div
                    className="treemap-cell-copy"
                    xmlns="http://www.w3.org/1999/xhtml"
                    style={{
                      fontSize: `${textSize}px`,
                      lineHeight: textSize <= 7 ? 1 : 1.12,
                      padding: textSize <= 7 ? "2px" : "7px"
                    }}
                  >
                    <span>{displayTreemapNodeName(node.data.name)}</span>
                    <span>{`Value: ${percentage.toFixed(1)}%`}</span>
                  </div>
                </foreignObject>
              )}
            </g>
          );
        })}

        {chart.secondaryLabels.map((node) => {
          const centerX = (node.x0 + node.x1) / 2;
          const centerY = (node.y0 + node.y1) / 2;

          return (
            <text
              className="treemap-secondary-label"
              key={`secondary-${node.data.path}`}
              x={centerX}
              y={centerY}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {displayTreemapValue(node.data.rawValue)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function RiskScatterPlot({ rows, selectedIndustry }) {
  const chart = useMemo(() => buildRiskScatter(rows, selectedIndustry), [rows, selectedIndustry]);

  if (!rows.length) {
    return <div className="chart-loading">Loading role risk map...</div>;
  }

  return (
    <div className="scatter-wrap">
      <div className="scatter-legend" aria-hidden="true">
        <span className="legend-item">
          <span className="risk-gradient" />
          Low to high automation risk
        </span>
        <span className="legend-item">
          <span className="candidate-swatch" />
          Top-quartile cost and risk 80+
        </span>
        <span>{chart.points.length.toLocaleString()} roles shown</span>
      </div>

      <svg
        className="scatter-chart"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label="Scatter plot comparing human labor cost per hour against automation risk index by role"
      >
        <rect
          className="candidate-zone"
          x={chart.xScale(chart.costThreshold)}
          y={chart.yScale(chart.yMax)}
          width={chart.xScale(chart.xMax) - chart.xScale(chart.costThreshold)}
          height={chart.yScale(chart.riskThreshold) - chart.yScale(chart.yMax)}
        />

        {chart.xTicks.map((tick) => (
          <g className="scatter-grid" key={`x-grid-${tick}`} transform={`translate(${chart.xScale(tick)},0)`}>
            <line y1={chart.margin.top} y2={chart.height - chart.margin.bottom} />
          </g>
        ))}
        {chart.yTicks.map((tick) => (
          <g className="scatter-grid" key={`y-grid-${tick}`} transform={`translate(0,${chart.yScale(tick)})`}>
            <line x1={chart.margin.left} x2={chart.width - chart.margin.right} />
          </g>
        ))}

        <line
          className="median-line"
          x1={chart.xScale(chart.costThreshold)}
          x2={chart.xScale(chart.costThreshold)}
          y1={chart.margin.top}
          y2={chart.height - chart.margin.bottom}
        />
        <line
          className="median-line"
          x1={chart.margin.left}
          x2={chart.width - chart.margin.right}
          y1={chart.yScale(chart.riskThreshold)}
          y2={chart.yScale(chart.riskThreshold)}
        />

        <g className="scatter-axis x-axis" transform={`translate(0,${chart.height - chart.margin.bottom})`}>
          <line x1={chart.margin.left} x2={chart.width - chart.margin.right} />
          {chart.xTicks.map((tick) => (
            <g key={`x-${tick}`} transform={`translate(${chart.xScale(tick)},0)`}>
              <line y2="7" />
              <text y="26">{`$${formatNumber(tick)}`}</text>
            </g>
          ))}
          <text className="axis-title" x={(chart.margin.left + chart.width - chart.margin.right) / 2} y="58">
            Human labor cost per hour
          </text>
        </g>

        <g className="scatter-axis y-axis" transform={`translate(${chart.margin.left},0)`}>
          <line y1={chart.margin.top} y2={chart.height - chart.margin.bottom} />
          {chart.yTicks.map((tick) => (
            <g key={`y-${tick}`} transform={`translate(0,${chart.yScale(tick)})`}>
              <line x2="-7" />
              <text x="-14" dy="0.32em">{tick}</text>
            </g>
          ))}
          <text
            className="axis-title"
            transform={`translate(-60,${(chart.margin.top + chart.height - chart.margin.bottom) / 2}) rotate(-90)`}
          >
            Automation risk index
          </text>
        </g>

        <text className="quadrant-label" x={chart.xScale(chart.costThreshold) + 18} y={chart.yScale(chart.riskThreshold) - 12}>
          High-cost / high-risk
        </text>
        <text
          className="threshold-label"
          x={Math.min(chart.xScale(chart.costThreshold) + 14, chart.width - chart.margin.right - 220)}
          y={chart.margin.top + 24}
        >
          {`High-cost border: $${formatNumber(chart.costThreshold)} / hr`}
        </text>
        <text className="threshold-label" x={chart.margin.left + 12} y={chart.yScale(chart.riskThreshold) - 12}>
          Risk border: 80
        </text>

        {chart.points.map((point) => (
          <circle
            className={`risk-point ${point.isCandidate ? "is-candidate" : ""}`}
            key={point.id}
            cx={chart.xScale(point.humanCost)}
            cy={chart.yScale(point.risk)}
            r={chart.radiusScale(point.agentCost)}
            fill={chart.colorScale(point.risk)}
            opacity={point.isCandidate ? 0.92 : 0.68}
          >
            <title>
              {`${point.id}
Industry: ${point.industry}
Human cost: $${formatNumber(point.humanCost)} / hr
Automation risk: ${formatNumber(point.risk)}
AI agent cost: $${formatNumber(point.agentCost)} / hr
Regulatory moat: ${point.moat}
Substitution year: ${point.substitutionYear}`}
            </title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

function HardwareScatterPlot({ rows, selectedIndustry }) {
  const chart = useMemo(() => buildHardwareScatter(rows, selectedIndustry), [rows, selectedIndustry]);

  if (!rows.length) {
    return <div className="chart-loading">Loading hardware constraint plot...</div>;
  }

  return (
    <div className="scatter-wrap">
      <div className="scatter-legend" aria-hidden="true">
        <span className="legend-item">
          <span className="risk-gradient" />
          Low to high automation risk
        </span>
        <span className="legend-item">
          <span className="candidate-swatch" />
          High hardware constraint zone
        </span>
        <span>{chart.points.length.toLocaleString()} roles shown</span>
      </div>

      <svg
        className="scatter-chart"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label="Scatter plot comparing AI agent cost against hardware constraint sensitivity by role"
      >
        <rect
          className="candidate-zone"
          x={chart.xScale(chart.costThreshold)}
          y={chart.margin.top}
          width={chart.width - chart.margin.right - chart.xScale(chart.costThreshold)}
          height={chart.yScale(chart.sensitivityThreshold) - chart.margin.top}
        />

        {chart.xTicks.map((tick) => (
          <g className="scatter-grid" key={`x-grid-hardware-${tick}`} transform={`translate(${chart.xScale(tick)},0)`}> 
            <line y1={chart.margin.top} y2={chart.height - chart.margin.bottom} />
          </g>
        ))}
        {chart.yTicks.map((tick) => (
          <g className="scatter-grid" key={`y-grid-hardware-${tick}`} transform={`translate(0,${chart.yScale(tick)})`}>
            <line x1={chart.margin.left} x2={chart.width - chart.margin.right} />
          </g>
        ))}

        <line
          className="median-line"
          x1={chart.xScale(chart.costThreshold)}
          x2={chart.xScale(chart.costThreshold)}
          y1={chart.margin.top}
          y2={chart.height - chart.margin.bottom}
        />
        <line
          className="median-line"
          x1={chart.margin.left}
          x2={chart.width - chart.margin.right}
          y1={chart.yScale(chart.sensitivityThreshold)}
          y2={chart.yScale(chart.sensitivityThreshold)}
        />

        <g className="scatter-axis x-axis" transform={`translate(0,${chart.height - chart.margin.bottom})`}>
          <line x1={chart.margin.left} x2={chart.width - chart.margin.right} />
          {chart.xTicks.map((tick) => (
            <g key={`x-${tick}-hardware`} transform={`translate(${chart.xScale(tick)},0)`}> 
              <line y2="7" />
              <text y="26">{`$${formatNumber(tick)}`}</text>
            </g>
          ))}
          <text className="axis-title" x={(chart.margin.left + chart.width - chart.margin.right) / 2} y="58">
            AI agent labor-equivalent cost per hour
          </text>
        </g>

        <g className="scatter-axis y-axis" transform={`translate(${chart.margin.left},0)`}>
          <line y1={chart.margin.top} y2={chart.height - chart.margin.bottom} />
          {chart.yTicks.map((tick) => (
            <g key={`y-${tick}-hardware`} transform={`translate(0,${chart.yScale(tick)})`}>
              <line x2="-7" />
              <text x="-14" dy="0.32em">{tick}</text>
            </g>
          ))}
          <text
            className="axis-title"
            transform={`translate(-60,${(chart.margin.top + chart.height - chart.margin.bottom) / 2}) rotate(-90)`}
          >
            Hardware constraint sensitivity
          </text>
        </g>

        <text className="quadrant-label" x={chart.xScale(chart.costThreshold) + 18} y={chart.margin.top + 20}>
          High hardware constraint
        </text>
        <text className="threshold-label" x={chart.xScale(chart.costThreshold) + 14} y={chart.height - chart.margin.bottom - 10}>
          {`High-cost threshold: $${formatNumber(chart.costThreshold)} / hr`}
        </text>
        <text className="threshold-label" x={chart.margin.left + 12} y={chart.yScale(chart.sensitivityThreshold) - 14}>
          {`High-constraint threshold: ${formatNumber(chart.sensitivityThreshold)}`}
        </text>

        {chart.points.map((point) => (
          <circle
            className={`risk-point ${point.isHighConstraint ? "is-candidate" : ""}`}
            key={`hardware-${point.id}-${point.agentCost}-${point.sensitivity}`}
            cx={chart.xScale(point.agentCost)}
            cy={chart.yScale(point.sensitivity)}
            r={chart.radiusScale(point.humanCost)}
            fill={chart.colorScale(point.risk)}
            opacity={point.isHighConstraint ? 0.92 : 0.68}
          >
            <title>
              {`${point.id}
Industry: ${point.industry}
AI cost: $${formatNumber(point.agentCost)} / hr
Hardware sensitivity: ${formatNumber(point.sensitivity)}
Human cost: $${formatNumber(point.humanCost)} / hr
Automation risk: ${formatNumber(point.risk)}
Regulatory moat: ${point.moat}
Substitution year: ${point.substitutionYear}`}
            </title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

function buildHardwareScatter(rows, selectedIndustry) {
  const width = 1180;
  const height = 700;
  const margin = { top: 42, right: 42, bottom: 96, left: 86 };
  const filteredRows =
    selectedIndustry === "All industries" ? rows : rows.filter((row) => row.Industry === selectedIndustry);
  const points = filteredRows
    .map((row) => ({
      id: row.Role_ID,
      industry: row.Industry,
      agentCost: Number(row.Agent_Labor_Equivalent_Cost),
      sensitivity: Number(row.Hardware_CapEx_Sensitivity),
      humanCost: Number(row.Human_Labor_Cost_hr),
      risk: Number(row.Automation_Risk_Index),
      moat: row.Regulatory_Moat,
      substitutionYear: row.Substitution_Year_Est
    }))
    .filter((point) =>
      Number.isFinite(point.agentCost) &&
      Number.isFinite(point.sensitivity) &&
      Number.isFinite(point.humanCost) &&
      Number.isFinite(point.risk)
    );

  const [rawXMin, rawXMax] = d3.extent(points, (point) => point.agentCost);
  const [rawYMin, rawYMax] = d3.extent(points, (point) => point.sensitivity);
  const xMax = rawXMax || 1;
  const yMax = rawYMax || 1;
  const xMin = Math.max(0, rawXMin || 0);
  const yMin = Math.max(0, rawYMin || 0);
  const sortedAgentCosts = points.map((point) => point.agentCost).sort(d3.ascending);
  const sortedSensitivity = points.map((point) => point.sensitivity).sort(d3.ascending);
  const costThreshold = d3.quantileSorted(sortedAgentCosts, 0.75) || xMax * 0.75;
  const sensitivityThreshold = d3.quantileSorted(sortedSensitivity, 0.75) || yMax * 0.75;
  const xScale = d3
    .scaleLinear()
    .domain([Math.max(0, xMin - 0.02 * xMax), xMax + 0.1 * xMax])
    .nice()
    .range([margin.left, width - margin.right]);
  const yScale = d3
    .scaleLinear()
    .domain([Math.max(0, yMin - 0.03), Math.min(1.2, yMax + 0.05)])
    .nice()
    .range([height - margin.bottom, margin.top]);
  const radiusScale = d3
    .scaleSqrt()
    .domain([0, d3.max(points, (point) => point.humanCost) || 1])
    .range([3.5, 11]);
  const colorScale = d3.scaleSequential(d3.interpolateRgbBasis(["#1f9d55", "#f2c14e", "#c0262d"]))
    .domain([0, 100]);

  return {
    width,
    height,
    margin,
    points: points.map((point) => ({
      ...point,
      isHighConstraint: point.agentCost >= costThreshold && point.sensitivity >= sensitivityThreshold
    })),
    xScale,
    yScale,
    radiusScale,
    colorScale,
    xTicks: xScale.ticks(6),
    yTicks: yScale.ticks(6),
    xMax: xScale.domain()[1],
    yMax: yScale.domain()[1],
    costThreshold,
    sensitivityThreshold
  };
}

function buildRiskScatter(rows, selectedIndustry) {
  const width = 1180;
  const height = 700;
  const margin = { top: 42, right: 42, bottom: 96, left: 86 };
  const filteredRows =
    selectedIndustry === "All industries" ? rows : rows.filter((row) => row.Industry === selectedIndustry);
  const points = filteredRows
    .map((row) => ({
      id: row.Role_ID,
      industry: row.Industry,
      humanCost: Number(row.Human_Labor_Cost_hr),
      risk: Number(row.Automation_Risk_Index),
      agentCost: Number(row.Agent_Labor_Equivalent_Cost),
      moat: row.Regulatory_Moat,
      substitutionYear: row.Substitution_Year_Est
    }))
    .filter((point) => Number.isFinite(point.humanCost) && Number.isFinite(point.risk) && Number.isFinite(point.agentCost));

  const [rawXMin, rawXMax] = d3.extent(points, (point) => point.humanCost);
  const [rawYMin, rawYMax] = d3.extent(points, (point) => point.risk);
  const xMax = rawXMax || 1;
  const yMin = Math.max(0, rawYMin || 0);
  const yMax = Math.min(100, rawYMax || 100);
  const sortedHumanCosts = points.map((point) => point.humanCost).sort(d3.ascending);
  const costThreshold = d3.quantileSorted(sortedHumanCosts, 0.75) || xMax * 0.75;
  const riskThreshold = 80;
  const xScale = d3
    .scaleLinear()
    .domain([Math.max(0, (rawXMin || 0) - 8), xMax + 10])
    .nice()
    .range([margin.left, width - margin.right]);
  const yScale = d3
    .scaleLinear()
    .domain([Math.max(0, yMin - 5), Math.min(100, yMax + 5)])
    .nice()
    .range([height - margin.bottom, margin.top]);
  const radiusScale = d3
    .scaleSqrt()
    .domain([0, d3.max(points, (point) => point.agentCost) || 1])
    .range([3.5, 11]);
  const colorScale = d3.scaleSequential(d3.interpolateRgbBasis(["#1f9d55", "#f2c14e", "#c0262d"])).domain([0, 100]);

  return {
    width,
    height,
    margin,
    points: points.map((point) => ({
      ...point,
      isCandidate: point.humanCost >= costThreshold && point.risk >= riskThreshold
    })),
    xScale,
    yScale,
    radiusScale,
    colorScale,
    xTicks: xScale.ticks(6),
    yTicks: yScale.ticks(6),
    xMax: xScale.domain()[1],
    yMax: yScale.domain()[1],
    yMin: yScale.domain()[0],
    costThreshold,
    riskThreshold
  };
}

function buildTreemap(rows, industry, secondLevel) {
  const width = 1180;
  const height = 720;
  const thirdLevel = secondLevel === "Substitution Year Group" ? "Regulatory Moat" : "Substitution Year Group";
  const getValue = (row, level) => {
    if (level === "Substitution Year Group") {
      return Number(row.Substitution_Year_Est) <= 2028 ? "<= 2028" : "> 2028";
    }

    return row.Regulatory_Moat;
  };

  const filteredRows = rows.filter((row) => row.Industry === industry);
  const leaves = filteredRows.map((row) => {
    return {
      second: getValue(row, secondLevel),
      third: getValue(row, thirdLevel)
    };
  });

  const tree = {
    name: industry,
    children: Array.from(
    d3.rollup(
      leaves,
      (values) => values.length,
      (item) => item.second,
      (item) => item.third
    ),
    ([second, thirdMap]) => ({
        name: `${secondLevel}: ${second}`,
        rawValue: second,
        path: `${industry}/${second}`,
        children: Array.from(thirdMap, ([third, metrics]) => ({
          name: `${thirdLevel}: ${third}`,
          rawValue: third,
          path: `${industry}/${second}/${third}`,
          value: metrics
        }))
    })
  ).sort((a, b) => d3.ascending(a.name, b.name))
  };

  const root = d3
    .hierarchy(tree)
    .sum((node) => (node.children ? 0 : node.value || 0))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  d3.treemap().size([width, height]).paddingInner(2).round(true)(root);
  const colorDomain = secondLevel === "Substitution Year Group" ? ["<= 2028", "> 2028"] : ["Low", "Med", "High"];
  const colorRange = secondLevel === "Substitution Year Group" ? ["#d84a2b", "#087f8c"] : ["#1f9d55", "#2563eb", "#c0262d"];
  const colorScale = d3.scaleOrdinal(colorDomain, colorRange).unknown("#9da3a0");

  return {
    width,
    height,
    nodes: root.descendants().sort((a, b) => a.depth - b.depth),
    secondaryLabels: root.descendants().filter((node) => node.depth === 1),
    legendItems: colorDomain.map((label) => ({ label: displayTreemapValue(label), color: colorScale(label) })),
    colorScale
  };
}

function displayTreemapValue(value) {
  if (value === "Med") return "Median";
  return value;
}

function displayTreemapNodeName(name) {
  return name
    .replace("Substitution Year Group:", "Year")
    .replace("Regulatory Moat:", "Moat")
    .replace("Med", "Median");
}

function getTreemapTextSize(width, height) {
  const sizeFromWidth = width / 15;
  const sizeFromHeight = height / 5.2;
  return Math.max(5, Math.min(13, sizeFromWidth, sizeFromHeight));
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
