import "./globals.css";

export const metadata = {
  title: "AI Labor Substitution Dashboard",
  description: "Information visualization dashboard built with Next.js, React, and D3."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
