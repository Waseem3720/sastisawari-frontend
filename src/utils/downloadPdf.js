import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Table ka poora (filtered) data PDF mein download karta hai — browser Downloads folder mein.
 * Empty / missing rows par crash ke bajaye saaf message return karta hai (BUG-05).
 */
export function downloadBookingsPdf({ title, columns, rows = [], fileName }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, message: "No records available to export." };
  }
  if (!Array.isArray(columns) || columns.length === 0) {
    return { ok: false, message: "No columns configured for export." };
  }

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(180, 35, 79);
  doc.text("Sasti Sawari", 40, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 30);
  doc.text(title, 40, 64);

  doc.setFontSize(9);
  doc.setTextColor(130, 130, 130);
  doc.text(`Generated: ${new Date().toLocaleString()}   |   Total records: ${rows.length}`, 40, 80);

  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: 96,
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 6, textColor: [45, 45, 45], lineColor: [235, 235, 235] },
    headStyles: { fillColor: [180, 35, 79], textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [249, 249, 250] },
  });

  doc.save(fileName);
  return { ok: true, message: `${rows.length} records exported.` };
}
