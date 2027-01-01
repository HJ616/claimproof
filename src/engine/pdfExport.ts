// Clean vector PDF exporter using jsPDF with Unicode normalization for Helvetica font safety.
import { jsPDF } from 'jspdf';

function sanitizeForPdf(text: string): string {
  return text
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2260/g, '!=')
    .replace(/\u2022/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ');
}

export function downloadRebuttalPdf(params: {
  filename: string;
  title: string;
  subtitle: string;
  bodyText: string;
}) {
  const { filename, title, subtitle, bodyText } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  let y = 54;

  // Editorial header bar
  doc.setFillColor(26, 24, 22);
  doc.rect(0, 0, pageWidth, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(26, 24, 22);
  const titleLines = doc.splitTextToSize(sanitizeForPdf(title), maxWidth) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 19 + 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(92, 86, 78);
  const subLines = doc.splitTextToSize(sanitizeForPdf(subtitle), maxWidth) as string[];
  doc.text(subLines, marginX, y);
  y += subLines.length * 13 + 8;

  doc.setDrawColor(210, 202, 188);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 18;

  // Body lines with heading detection and automatic pagination
  const rawLines = sanitizeForPdf(bodyText).split('\n');
  doc.setTextColor(34, 31, 28);

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 52) {
      doc.addPage();
      doc.setFillColor(26, 24, 22);
      doc.rect(0, 0, pageWidth, 5, 'F');
      y = 48;
    }
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (/^[=-]{10,}$/.test(trimmed)) {
      continue;
    }
    if (!trimmed) {
      y += 6;
      continue;
    }

    const isSectionHeader =
      /^\d+\.\s+[A-Z0-9 ()&/.,-]{6,}$/.test(trimmed) ||
      /^FORMAL\s+(REPRESENTATION|STAGE|GRIEVANCE)/.test(trimmed);

    if (isSectionHeader) {
      ensureSpace(26);
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(26, 24, 22);
      const wrapped = doc.splitTextToSize(trimmed, maxWidth) as string[];
      doc.text(wrapped, marginX, y);
      y += wrapped.length * 14 + 2;
      doc.setDrawColor(225, 219, 207);
      doc.setLineWidth(0.5);
      doc.line(marginX, y - 2, pageWidth - marginX, y - 2);
      y += 6;
      continue;
    }

    const isQuoteLine = trimmed.startsWith('Verbatim Quote:') || trimmed.startsWith('"');
    doc.setFont('helvetica', isQuoteLine ? 'italic' : 'normal');
    doc.setFontSize(isQuoteLine ? 9 : 9.5);
    doc.setTextColor(isQuoteLine ? 22 : 38, isQuoteLine ? 83 : 35, isQuoteLine ? 45 : 31);

    const indent = isQuoteLine ? 12 : 0;
    const wrapped = doc.splitTextToSize(rawLine, maxWidth - indent) as string[];
    for (const wLine of wrapped) {
      ensureSpace(14);
      doc.text(wLine, marginX + indent, y);
      y += 13;
    }
  }

  // Page numbers & integrity footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(225, 219, 207);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 113, 102);
    doc.text(
      'ClaimProof | Quote-verified against IRDAI Master Circular (29 May 2024) | Irys Blackboard v3',
      marginX,
      pageHeight - 23
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 23, {
      align: 'right',
    });
  }

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(safeName);
}
