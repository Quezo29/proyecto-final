/**
 * Genera un comprobante PDF sencillo sin dependencias externas.
 * Se usa en el detalle de la reserva cuando la solicitud ya fue aprobada.
 */

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function normalize(text) {
  return String(text ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...");
}

function toLatin1(text) {
  let out = "";
  for (const ch of normalize(text)) {
    const code = ch.codePointAt(0);
    out += code <= 255 ? ch : "?";
  }
  return out;
}

function escapePdf(text) {
  const latin = toLatin1(text);
  let out = "";
  for (let i = 0; i < latin.length; i++) {
    const code = latin.charCodeAt(i);
    const ch = latin[i];
    if (ch === "\\") out += "\\\\";
    else if (ch === "(") out += "\\(";
    else if (ch === ")") out += "\\)";
    else if (code < 32 || code > 126) out += `\\${code.toString(8).padStart(3, "0")}`;
    else out += ch;
  }
  return out;
}

function approxWidth(text, size) {
  return toLatin1(text).length * size * 0.5;
}

function wrap(text, maxWidth, size) {
  const maxChars = Math.max(12, Math.floor(maxWidth / (size * 0.5)));
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function pad(value) {
  return String(value).replace(/^0\./, ".");
}

export function buildReceiptPdf({ order, requester, approver, labels, issuedAt, schedule }) {
  const ops = [];
  const L = labels;

  function fill(color) {
    ops.push(`${color} rg`);
  }

  function text(x, y, size, font, value, color = "0 0 0") {
    fill(color);
    ops.push(`BT /${font} ${size} Tf 1 0 0 1 ${pad(x)} ${pad(y)} Tm (${escapePdf(value)}) Tj ET`);
  }

  function rightText(xRight, y, size, font, value, color = "0 0 0") {
    text(xRight - approxWidth(value, size), y, size, font, value, color);
  }

  function rule(y, color = "0.88 0.86 0.84") {
    ops.push(`${color} RG 0.7 w ${MARGIN} ${pad(y)} m ${PAGE_WIDTH - MARGIN} ${pad(y)} l S`);
  }

  // Cabecera
  fill("0.72 0.07 0.09");
  ops.push(`0 ${pad(PAGE_HEIGHT - 74)} ${PAGE_WIDTH} 74 re f`);
  text(MARGIN, PAGE_HEIGHT - 42, 19, "F2", "COCOA RESERVA", "1 1 1");
  text(MARGIN, PAGE_HEIGHT - 58, 9, "F1", "Bodega COCOA · Universidad San Francisco de Quito", "1 1 1");

  let y = PAGE_HEIGHT - 112;
  text(MARGIN, y, 8.5, "F2", L.receipt, "0.45 0.42 0.39");
  y -= 26;
  text(MARGIN, y, 24, "F2", order.id);
  y -= 18;
  text(MARGIN, y, 11, "F2", `${L.status}: ${L.statusValue}`, "0.72 0.07 0.09");
  rightText(PAGE_WIDTH - MARGIN, y, 8.5, "F1", `${L.issued}: ${issuedAt}`, "0.45 0.42 0.39");

  y -= 30;
  text(MARGIN, y, 8.5, "F2", L.schedule, "0.45 0.42 0.39");
  y -= 15;
  for (const line of wrap(schedule, CONTENT_WIDTH, 11)) {
    text(MARGIN, y, 11, "F1", line);
    y -= 14;
  }

  y -= 8;
  rule(y);
  y -= 24;

  // Solicitante
  text(MARGIN, y, 8.5, "F2", L.requester, "0.45 0.42 0.39");
  y -= 18;
  text(MARGIN, y, 12, "F2", requester?.name || "-");
  y -= 16;
  text(MARGIN, y, 10, "F1", requester?.email || "-");
  if (requester?.semester || requester?.role) {
    y -= 14;
    text(MARGIN, y, 9, "F1", requester?.role === "professor" ? L.professor : L.semester(requester?.semester || "-"), "0.45 0.42 0.39");
  }

  y -= 26;
  rule(y);
  y -= 24;

  // Ítems
  text(MARGIN, y, 8.5, "F2", `${L.items} (${order.items.length})`, "0.45 0.42 0.39");
  y -= 20;
  const maxY = 120;
  for (const item of order.items) {
    if (y < maxY) {
      text(MARGIN, y, 9, "F1", "...", "0.45 0.42 0.39");
      break;
    }
    const nameLines = wrap(item.name?.es || item.name?.en || item.resourceId, CONTENT_WIDTH - 120, 10.5);
    text(MARGIN, y, 10.5, "F2", nameLines[0]);
    rightText(PAGE_WIDTH - MARGIN, y, 9, "F1", item.unitLabel || "", "0.45 0.42 0.39");
    y -= 14;
    for (const line of nameLines.slice(1)) {
      text(MARGIN, y, 10.5, "F1", line);
      y -= 13;
    }
  }

  if (order.note) {
    y -= 14;
    rule(y);
    y -= 22;
    text(MARGIN, y, 8.5, "F2", L.note, "0.45 0.42 0.39");
    y -= 15;
    for (const line of wrap(order.note, CONTENT_WIDTH, 10)) {
      if (y < maxY) break;
      text(MARGIN, y, 10, "F1", line);
      y -= 13;
    }
  }

  if (approver) {
    y -= 12;
    text(MARGIN, y, 9, "F1", `${L.approvedBy}: ${approver}`, "0.45 0.42 0.39");
  }

  // Pie
  rule(78);
  text(MARGIN, 60, 8, "F1", L.document, "0.55 0.52 0.49");
  rightText(PAGE_WIDTH - MARGIN, 60, 8, "F1", L.page, "0.55 0.52 0.49");

  const content = ops.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

export function downloadReceiptPdf(options) {
  const bytes = buildReceiptPdf(options);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${options.order.id}-comprobante.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return bytes;
}
