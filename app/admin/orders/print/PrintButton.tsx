"use client";
export default function PrintButton() {
  return <button className="btn ms-auto" onClick={() => window.print()}>🖨️ Print / Save as PDF</button>;
}
