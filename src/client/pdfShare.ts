import { bytesToBase64 } from "./shim";

/* Client-side PDF generation for WhatsApp sharing (invoice + khata).
   The page is drawn on a canvas in the browser (so Logo 1, invoice
   design colours, Paid/Baqaya stamp and every language/RTL script
   render exactly as on screen), encoded as JPEG pages and wrapped in
   a real A4 PDF. No customer data is uploaded anywhere. */

export type PdfTotalRow = { label: string; value: string; bold?: boolean; accent?: boolean };

export type InvoicePdfData = {
  logoSrc: string;
  shopName: string;
  shopSubLines: string[];
  docTitle: string;
  dateLine: string;
  hijriLine?: string;
  customerLabel: string;
  customerName: string;
  customerPhone: string;
  stampText: string;
  stampPaid: boolean;
  columns: { item: string; qty: string; rate: string; amount: string };
  items: { name: string; qtyText: string; rateText: string; amountText: string }[];
  totals: PdfTotalRow[];
  note?: string;
  paymentTitle: string;
  paymentLines: string[];
  thanks: string;
  head: string;
  headText: string;
  accent: string;
  soft: string;
};

export type KhataPdfData = {
  logoSrc: string;
  shopName: string;
  shopSubLines: string[];
  docTitle: string;
  dateLine: string;
  rangeLine?: string;
  partyName: string;
  partySubLine: string;
  closingLabel: string;
  closingValue: string;
  closingSub: string;
  balanceColor: string;
  columns: { date: string; gave: string; received: string; balance: string };
  openingRow?: { label: string; balanceText: string };
  rows: { dateText: string; detail: string; gaveText: string; receivedText: string; balanceText: string }[];
  emptyText: string;
  totals: PdfTotalRow[];
  paymentTitle: string;
  paymentLines: string[];
  thanks: string;
};

const PAGE_W = 794; // A4 at 96dpi (logical units; rendered at 2x)
const PAGE_H = 1123;
const SCALE = 2;
const MARGIN = 48;
const RIGHT = PAGE_W - MARGIN;
const INK = "#14201a";
const DIM = "#5c6b60";
const LINE = "#e3eae3";
const BRAND = "#0b6b3a";
const BRAND_DEEP = "#064e2a";
const BRAND_SOFT = "#e3f2e7";
const GOLD = "#f2b33d";

type G = CanvasRenderingContext2D;

const font = (size: number, weight = 400) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

function roundedRect(g: G, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

function wrapText(g: G, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) { out.push(""); continue; }
    let line = "";
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (g.measureText(trial).width <= maxWidth || !line) {
        if (g.measureText(trial).width > maxWidth && !line) {
          // Single very long word: hard-split by characters.
          let rest = word;
          while (g.measureText(rest).width > maxWidth && rest.length > 1) {
            let cut = rest.length - 1;
            while (cut > 1 && g.measureText(rest.slice(0, cut)).width > maxWidth) cut--;
            out.push(rest.slice(0, cut));
            rest = rest.slice(cut);
          }
          line = rest;
        } else {
          line = trial;
        }
      } else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  return out.length ? out : [""];
}

let logoCache: { src: string; img: Promise<HTMLImageElement | null> } | null = null;
function loadLogo(src: string): Promise<HTMLImageElement | null> {
  if (logoCache?.src === src) return logoCache.img;
  const img = new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = src;
  });
  logoCache = { src, img };
  return img;
}

class PdfDoc {
  pages: HTMLCanvasElement[] = [];
  g!: G;
  y = 0;

  constructor(
    private shopName: string,
    private docTitle: string,
    private logo: HTMLImageElement | null,
  ) {}

  startPage(first: boolean) {
    const canvas = document.createElement("canvas");
    canvas.width = PAGE_W * SCALE;
    canvas.height = PAGE_H * SCALE;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("canvas");
    g.scale(SCALE, SCALE);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, PAGE_W, PAGE_H);
    this.pages.push(canvas);
    this.g = g;
    this.drawFooter(g);
    if (first) {
      this.y = 0;
    } else {
      // Continuation header so page 2+ still says whose document it is.
      this.txt(this.shopName, MARGIN, 44, 16, 800, INK);
      this.txt(this.docTitle, RIGHT, 44, 13, 600, DIM, "right");
      g.strokeStyle = LINE;
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(MARGIN, 56); g.lineTo(RIGHT, 56); g.stroke();
      this.y = 76;
    }
  }

  private drawFooter(g: G) {
    g.strokeStyle = LINE;
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(MARGIN, PAGE_H - 48); g.lineTo(RIGHT, PAGE_H - 48); g.stroke();
    if (this.logo) g.drawImage(this.logo, MARGIN, PAGE_H - 40, 24, 24);
    g.font = font(12, 700);
    g.fillStyle = DIM;
    g.textAlign = "left";
    g.fillText("SmartKhata", MARGIN + (this.logo ? 30 : 0), PAGE_H - 23);
  }

  ensure(height: number, repeatHeader?: () => void) {
    if (this.y + height > PAGE_H - 64) {
      this.startPage(false);
      repeatHeader?.();
    }
  }

  txt(s: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left", alpha = 1) {
    const g = this.g;
    g.save();
    g.globalAlpha = alpha;
    g.font = font(size, weight);
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(s, x, y);
    g.restore();
  }

  /* Draw wrapped text starting at baseline y; returns total height used. */
  wrapped(s: string, x: number, y: number, maxWidth: number, size: number, weight: number, color: string, lineHeight: number, align: CanvasTextAlign = "left"): number {
    const g = this.g;
    g.font = font(size, weight);
    const lines = wrapText(g, s, maxWidth);
    lines.forEach((line, i) => this.txt(line, x, y + i * lineHeight, size, weight, color, align));
    return lines.length * lineHeight;
  }

  wrappedHeight(s: string, maxWidth: number, size: number, weight: number, lineHeight: number): number {
    this.g.font = font(size, weight);
    return wrapText(this.g, s, maxWidth).length * lineHeight;
  }

  fitSize(s: string, maxWidth: number, weight: number, size: number, min = 14): number {
    let s2 = size;
    this.g.font = font(s2, weight);
    while (s2 > min && this.g.measureText(s).width > maxWidth) {
      s2 -= 1;
      this.g.font = font(s2, weight);
    }
    return s2;
  }

  /* Photo (PNG) of the same document: all pages stitched into one
     tall image so WhatsApp shows the invoice/khata as a photo too. */
  async toImageBlob(): Promise<Blob> {
    const w = PAGE_W * SCALE;
    const h = PAGE_H * SCALE * this.pages.length;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("canvas");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    this.pages.forEach((page, i) => g.drawImage(page, 0, i * PAGE_H * SCALE));
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("photo")), "image/png");
    });
  }

  async toBlob(title: string): Promise<Blob> {
    const jpegs: Uint8Array[] = [];
    for (let i = 0; i < this.pages.length; i++) {
      const canvas = this.pages[i]!;
      const g = canvas.getContext("2d");
      if (g && this.pages.length > 1) {
        g.font = font(12, 600);
        g.fillStyle = DIM;
        g.textAlign = "right";
        g.fillText(`${i + 1} / ${this.pages.length}`, RIGHT, PAGE_H - 23);
      }
      jpegs.push(await canvasJpeg(canvas));
    }
    return buildPdfFromJpegs(jpegs, PAGE_W * SCALE, PAGE_H * SCALE, title);
  }
}

function canvasJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (blob) { resolve(new Uint8Array(await blob.arrayBuffer())); return; }
      try {
        const b64 = canvas.toDataURL("image/jpeg", 0.88).split(",")[1] ?? "";
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve(bytes);
      } catch (e) { reject(e instanceof Error ? e : new Error("jpeg")); }
    }, "image/jpeg", 0.88);
  });
}

/* Wrap JPEG page images in a valid A4 PDF (DCTDecode XObjects). */
export function buildPdfFromJpegs(jpegs: Uint8Array[], imgW: number, imgH: number, title: string): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === "string" ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (id: number, body: () => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body();
    push("\nendobj\n");
  };
  const pageIds = jpegs.map((_, i) => 3 + i * 3);
  const infoId = 3 + jpegs.length * 3;
  push("%PDF-1.4\n");
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${jpegs.length} >>`));
  jpegs.forEach((jpeg, i) => {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const content = `q 595.28 0 0 841.89 0 0 cm /Im${i} Do Q`;
    obj(pageId, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents ${contentId} 0 R /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> >>`));
    obj(contentId, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    obj(imageId, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
      push(jpeg);
      push("\nendstream");
    });
  });
  const safeTitle = title.replace(/[^\x20-\x7E]/g, "").replace(/[\\()]/g, " ").trim() || "SmartKhata";
  obj(infoId, () => push(`<< /Title (${safeTitle}) /Producer (SmartKhata) >>`));
  const xrefAt = length;
  const count = infoId + 1;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`);
  push(`trailer << /Size ${count} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

function drawHeaderBand(doc: PdfDoc, opts: {
  logo: HTMLImageElement | null; shopName: string; subLines: string[];
  docTitle: string; dateLine: string; extraLine?: string;
  head: string; headText: string; accent: string; soft: string;
}) {
  const g = doc.g;
  const bandH = 136;
  const light = opts.head.toLowerCase() === "#ffffff";
  const grad = g.createLinearGradient(0, 0, PAGE_W, bandH);
  grad.addColorStop(0, light ? opts.soft : opts.head);
  grad.addColorStop(1, light ? opts.soft : opts.accent);
  g.fillStyle = grad;
  g.fillRect(0, 0, PAGE_W, bandH);
  g.fillStyle = GOLD;
  g.fillRect(0, bandH, PAGE_W, 4);
  // Logo 1 in a white rounded box.
  const logoSize = 84;
  g.save();
  roundedRect(g, MARGIN, 26, logoSize, logoSize, 20);
  g.fillStyle = "#ffffff";
  g.fill();
  g.clip();
  if (opts.logo) g.drawImage(opts.logo, MARGIN, 26, logoSize, logoSize);
  g.restore();
  const textX = MARGIN + logoSize + 18;
  const nameSize = doc.fitSize(opts.shopName, 360, 800, 30);
  doc.txt(opts.shopName, textX, 58, nameSize, 800, opts.headText);
  let ly = 84;
  for (const line of opts.subLines.slice(0, 3)) {
    if (!line) continue;
    const size = doc.fitSize(line, 360, 500, 14, 11);
    doc.txt(line, textX, ly, size, 500, opts.headText, "left", 0.88);
    ly += 20;
  }
  const titleSize = doc.fitSize(opts.docTitle, 220, 800, 21);
  doc.txt(opts.docTitle, RIGHT, 58, titleSize, 800, opts.headText, "right");
  doc.txt(opts.dateLine, RIGHT, 84, 14, 500, opts.headText, "right", 0.88);
  if (opts.extraLine) doc.txt(opts.extraLine, RIGHT, 106, 13, 500, opts.headText, "right", 0.88);
  doc.y = bandH + 34;
}

function drawPaymentBox(doc: PdfDoc, title: string, lines: string[], soft: string, accent: string) {
  if (lines.length === 0) return;
  const innerW = RIGHT - MARGIN - 32;
  const linesH = lines.reduce((s, l) => s + doc.wrappedHeight(l, innerW, 15, 500, 21), 0);
  const boxH = 40 + linesH + 12;
  doc.ensure(boxH + 16);
  const g = doc.g;
  roundedRect(g, MARGIN, doc.y, RIGHT - MARGIN, boxH, 14);
  g.fillStyle = soft;
  g.fill();
  doc.txt(title, MARGIN + 16, doc.y + 28, 16, 800, accent);
  let ly = doc.y + 52;
  for (const line of lines) {
    ly += doc.wrapped(line, MARGIN + 16, ly, innerW, 15, 500, INK, 21);
  }
  doc.y += boxH + 18;
}

function drawTotals(doc: PdfDoc, totals: PdfTotalRow[], accent: string) {
  const blockW = 320;
  const x = RIGHT - blockW;
  const rowH = 26;
  doc.ensure(totals.length * rowH + 14);
  let ly = doc.y + 18;
  for (const row of totals) {
    if (row.bold) {
      doc.g.strokeStyle = accent;
      doc.g.lineWidth = 2;
      doc.g.beginPath(); doc.g.moveTo(x, ly - 20); doc.g.lineTo(RIGHT, ly - 20); doc.g.stroke();
    }
    const size = row.bold ? 19 : 15;
    doc.txt(row.label, x, ly, size, row.bold ? 800 : 500, row.accent ? accent : row.bold ? INK : DIM);
    doc.txt(row.value, RIGHT, ly, size, row.bold ? 800 : 600, row.accent ? accent : INK, "right");
    ly += row.bold ? 32 : rowH;
  }
  doc.y = ly + 6;
}

async function buildInvoiceDoc(d: InvoicePdfData): Promise<PdfDoc> {
  const logo = await loadLogo(d.logoSrc);
  const doc = new PdfDoc(d.shopName, d.docTitle, logo);
  doc.startPage(true);
  drawHeaderBand(doc, {
    logo, shopName: d.shopName, subLines: d.shopSubLines, docTitle: d.docTitle,
    dateLine: d.dateLine, extraLine: d.hijriLine,
    head: d.head, headText: d.headText, accent: d.accent, soft: d.soft,
  });
  // Customer + Paid/Baqaya stamp.
  doc.txt(d.customerLabel.toUpperCase(), MARGIN, doc.y, 12, 700, DIM);
  const nameSize = doc.fitSize(d.customerName, 400, 800, 22);
  doc.txt(d.customerName, MARGIN, doc.y + 28, nameSize, 800, INK);
  if (d.customerPhone) doc.txt(d.customerPhone, MARGIN, doc.y + 52, 15, 500, DIM);
  const g = doc.g;
  g.font = font(18, 800);
  const stampLabel = d.stampText.toUpperCase();
  const stampW = g.measureText(stampLabel).width + 36;
  const stampH = 38;
  const stampColor = d.stampPaid ? BRAND : "#c0392b";
  g.save();
  g.translate(RIGHT - stampW / 2, doc.y + 22);
  g.rotate(-0.1);
  roundedRect(g, -stampW / 2, -stampH / 2, stampW, stampH, 8);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.fill();
  g.strokeStyle = stampColor;
  g.lineWidth = 2.5;
  g.stroke();
  g.font = font(18, 800);
  g.fillStyle = stampColor;
  g.textAlign = "center";
  g.fillText(stampLabel, 0, 7);
  g.restore();
  doc.y += 78;

  const qtyR = 512, rateR = 632, amtR = RIGHT;
  const tableHeader = () => {
    doc.g.fillStyle = d.soft;
    doc.g.fillRect(MARGIN, doc.y, RIGHT - MARGIN, 36);
    doc.txt(d.columns.item, MARGIN + 12, doc.y + 24, 14, 700, INK);
    doc.txt(d.columns.qty, qtyR, doc.y + 24, 14, 700, INK, "right");
    doc.txt(d.columns.rate, rateR, doc.y + 24, 14, 700, INK, "right");
    doc.txt(d.columns.amount, amtR - 12, doc.y + 24, 14, 700, INK, "right");
    doc.y += 36;
  };
  tableHeader();
  for (const item of d.items) {
    const nameH = doc.wrappedHeight(item.name, 320, 16, 600, 20);
    const rowH = Math.max(38, nameH + 16);
    doc.ensure(rowH, tableHeader);
    doc.wrapped(item.name, MARGIN + 12, doc.y + 24, 320, 16, 600, INK, 20);
    doc.txt(item.qtyText, qtyR, doc.y + 24, 15, 500, INK, "right");
    doc.txt(item.rateText, rateR, doc.y + 24, 15, 500, INK, "right");
    doc.txt(item.amountText, amtR - 12, doc.y + 24, 15, 700, INK, "right");
    doc.g.strokeStyle = LINE;
    doc.g.lineWidth = 1;
    doc.g.beginPath(); doc.g.moveTo(MARGIN, doc.y + rowH); doc.g.lineTo(RIGHT, doc.y + rowH); doc.g.stroke();
    doc.y += rowH;
  }
  doc.y += 14;
  drawTotals(doc, d.totals, d.accent);
  if (d.note) {
    const noteH = doc.wrappedHeight(d.note, RIGHT - MARGIN, 15, 500, 21);
    doc.ensure(noteH + 14);
    doc.y += doc.wrapped(d.note, MARGIN, doc.y + 16, RIGHT - MARGIN, 15, 500, DIM, 21) + 10;
  }
  drawPaymentBox(doc, d.paymentTitle, d.paymentLines, d.soft, d.accent);
  doc.ensure(40);
  doc.txt(d.thanks, PAGE_W / 2, doc.y + 22, 16, 700, d.accent, "center");
  return doc;
}

export async function buildInvoicePdf(d: InvoicePdfData): Promise<Blob> {
  const doc = await buildInvoiceDoc(d);
  return doc.toBlob(`${d.shopName} - ${d.docTitle}`);
}

export async function buildInvoiceImage(d: InvoicePdfData): Promise<Blob> {
  const doc = await buildInvoiceDoc(d);
  return doc.toImageBlob();
}

async function buildKhataDoc(d: KhataPdfData): Promise<PdfDoc> {
  const logo = await loadLogo(d.logoSrc);
  const doc = new PdfDoc(d.shopName, d.docTitle, logo);
  doc.startPage(true);
  drawHeaderBand(doc, {
    logo, shopName: d.shopName, subLines: d.shopSubLines, docTitle: d.docTitle,
    dateLine: d.dateLine, extraLine: d.rangeLine,
    head: BRAND, headText: "#ffffff", accent: BRAND_DEEP, soft: BRAND_SOFT,
  });
  // Customer + closing balance.
  const nameSize = doc.fitSize(d.partyName, 400, 800, 22);
  doc.txt(d.partyName, MARGIN, doc.y + 6, nameSize, 800, INK);
  if (d.partySubLine) doc.txt(d.partySubLine, MARGIN, doc.y + 32, 15, 500, DIM);
  doc.txt(d.closingLabel, RIGHT, doc.y + 2, 13, 700, DIM, "right");
  doc.txt(d.closingValue, RIGHT, doc.y + 30, 24, 800, d.balanceColor, "right");
  if (d.closingSub) doc.txt(d.closingSub, RIGHT, doc.y + 52, 14, 700, d.balanceColor, "right");
  doc.y += 72;

  const gaveR = 528, recvR = 642, balR = RIGHT;
  const tableHeader = () => {
    doc.g.fillStyle = BRAND_SOFT;
    doc.g.fillRect(MARGIN, doc.y, RIGHT - MARGIN, 36);
    doc.txt(d.columns.date, MARGIN + 12, doc.y + 24, 14, 700, INK);
    doc.txt(d.columns.gave, gaveR, doc.y + 24, 14, 700, "#b97a08", "right");
    doc.txt(d.columns.received, recvR, doc.y + 24, 14, 700, BRAND, "right");
    doc.txt(d.columns.balance, balR - 12, doc.y + 24, 14, 700, INK, "right");
    doc.y += 36;
  };
  tableHeader();
  if (d.openingRow) {
    doc.ensure(38, tableHeader);
    doc.txt(d.openingRow.label, MARGIN + 12, doc.y + 24, 15, 600, DIM);
    doc.txt(d.openingRow.balanceText, balR - 12, doc.y + 24, 15, 700, INK, "right");
    doc.g.strokeStyle = LINE;
    doc.g.beginPath(); doc.g.moveTo(MARGIN, doc.y + 38); doc.g.lineTo(RIGHT, doc.y + 38); doc.g.stroke();
    doc.y += 38;
  }
  if (d.rows.length === 0) {
    doc.ensure(44, tableHeader);
    doc.txt(d.emptyText, PAGE_W / 2, doc.y + 28, 15, 500, DIM, "center");
    doc.y += 44;
  }
  for (const row of d.rows) {
    const detailH = row.detail ? doc.wrappedHeight(row.detail, 300, 14, 500, 18) : 0;
    const rowH = Math.max(42, 26 + detailH);
    doc.ensure(rowH, tableHeader);
    doc.txt(row.dateText, MARGIN + 12, doc.y + 22, 15, 600, INK);
    if (row.detail) doc.wrapped(row.detail, MARGIN + 12, doc.y + 42, 300, 14, 500, DIM, 18);
    if (row.gaveText) doc.txt(row.gaveText, gaveR, doc.y + 22, 15, 600, "#b97a08", "right");
    if (row.receivedText) doc.txt(row.receivedText, recvR, doc.y + 22, 15, 600, BRAND, "right");
    doc.txt(row.balanceText, balR - 12, doc.y + 22, 15, 700, INK, "right");
    doc.g.strokeStyle = LINE;
    doc.g.lineWidth = 1;
    doc.g.beginPath(); doc.g.moveTo(MARGIN, doc.y + rowH); doc.g.lineTo(RIGHT, doc.y + rowH); doc.g.stroke();
    doc.y += rowH;
  }
  doc.y += 14;
  drawTotals(doc, d.totals, BRAND);
  drawPaymentBox(doc, d.paymentTitle, d.paymentLines, BRAND_SOFT, BRAND);
  doc.ensure(40);
  doc.txt(d.thanks, PAGE_W / 2, doc.y + 22, 16, 700, BRAND, "center");
  return doc;
}

export async function buildKhataPdf(d: KhataPdfData): Promise<Blob> {
  const doc = await buildKhataDoc(d);
  return doc.toBlob(`${d.shopName} - ${d.docTitle}`);
}

export async function buildKhataImage(d: KhataPdfData): Promise<Blob> {
  const doc = await buildKhataDoc(d);
  return doc.toImageBlob();
}

/* Share a PDF file through the system share sheet (WhatsApp appears
   there on mobile, with the PDF attached). IMPORTANT: this must be
   called synchronously inside the tap handler with an already-built
   PDF — browsers only allow navigator.share during the user gesture,
   so awaiting PDF generation first makes the share fail and the app
   falls back to a plain download. Callers pre-generate the PDF when
   the invoice/khata page opens (see usePdfShare in App.tsx).
   Returns:
   - "shared" / "cancelled": the share sheet opened.
   - "blocked": file sharing exists but the browser refused this call
     (gesture expired or permission) — retrying on a fresh tap with
     the cached PDF can still work.
   - "unsupported": this device/browser cannot share files at all, so
     the caller downloads the PDF + opens WhatsApp instead. */
export type SharePdfResult = {
  status: "shared" | "cancelled" | "blocked" | "unsupported";
  reason: string;
};

/* Synchronous check, inside the tap: can this phone/browser share a
   PDF file at all? Returns null when file sharing looks possible, or
   the reason it is not. When it is not possible the caller must fall
   back in the SAME tap (open WhatsApp with the server PDF link) —
   waiting for a rejected share() promise can lose the user gesture
   and the webview then blocks opening WhatsApp too. */
/* Build the shareable PDF File ONCE, when the invoice/khata page
   opens, and cache it. The Share tap then hands this exact File to
   navigator.share synchronously — no async work, no File construction
   inside the tap — so Android Chrome keeps the user gesture and
   WhatsApp receives the PDF file itself, never a link. */
export function createPdfFile(blob: Blob, filename: string): File | null {
  try {
    const safe = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
    return new File([blob], safe, { type: "application/pdf", lastModified: Date.now() });
  } catch {
    return null;
  }
}

export function pdfFileShareUnsupportedReason(blob: Blob | File, filename: string): string | null {
  const file = blob instanceof File ? blob : createPdfFile(blob, filename);
  if (!file) return "File";
  const nav = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean;
    share?: (data: { files: File[] }) => Promise<void>;
  };
  if (!nav.share) return "no-share-api";
  if (file.size === 0) return "empty-pdf";
  try {
    if (nav.canShare && !nav.canShare({ files: [file] })) return "canShare-files-false";
  } catch (e) {
    return e instanceof Error ? e.name : "canShare";
  }
  return null;
}

export function sharePdfFile(blob: Blob | File, filename: string): Promise<SharePdfResult> {
  // Everything here runs synchronously inside the tap, with the
  // pre-built cached File when the caller has one. Every step is
  // guarded: on some phone webviews `new File(...)` or `navigator.share`
  // itself throws, and an uncaught throw used to leave the button stuck
  // on "Preparing PDF…" with no message at all.
  const file = blob instanceof File ? blob : createPdfFile(blob, filename);
  if (!file) return Promise.resolve({ status: "unsupported", reason: "File" });
  const nav = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean;
    share?: (data: { files: File[] }) => Promise<void>;
  };
  if (!nav.share) return Promise.resolve({ status: "unsupported", reason: "no-share-api" });
  if (file.size === 0) return Promise.resolve({ status: "unsupported", reason: "empty-pdf" });
  // Owner's rule: share ONLY the PDF file — no words with it, so the
  // payload is files alone (no text, no title). The canShare check
  // and the share() call itself all run synchronously in the tap.
  const payload = { files: [file] };
  try {
    if (nav.canShare && !nav.canShare(payload)) {
      return Promise.resolve({ status: "unsupported", reason: "canShare-files-false" });
    }
  } catch (e) {
    return Promise.resolve({ status: "unsupported", reason: e instanceof Error ? e.name : "canShare" });
  }
  let sharing: Promise<void>;
  try {
    sharing = nav.share(payload);
  } catch (e) {
    const name = e instanceof Error ? e.name : "share";
    return Promise.resolve({
      status: name === "NotAllowedError" ? "blocked" : "unsupported",
      reason: name,
    });
  }
  return sharing.then(
    () => ({ status: "shared" as const, reason: "" }),
    (e: unknown) => {
      const name = e instanceof Error ? e.name : "share-failed";
      if (name === "AbortError") return { status: "cancelled" as const, reason: name };
      if (name === "NotAllowedError" || name === "InvalidStateError") {
        return { status: "blocked" as const, reason: name };
      }
      return { status: "unsupported" as const, reason: name };
    },
  );
}

export function createPhotoFile(blob: Blob, filename: string): File | null {
  try {
    const safe = filename.toLowerCase().endsWith(".png") ? filename : `${filename}.png`;
    return new File([blob], safe, { type: "image/png", lastModified: Date.now() });
  } catch { return null; }
}

/* Share PDF + photo TOGETHER (files only — no text, no title, no
   link). If this phone refuses a 2-file payload, fall back to the
   PDF alone so the share never fails completely. */
export function sharePdfAndPhoto(pdfFile: File, photoFile: File | null): Promise<SharePdfResult & { photoShared: boolean }> {
  const nav = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean;
    share?: (data: { files: File[] }) => Promise<void>;
  };
  if (!nav.share) return Promise.resolve({ status: "unsupported", reason: "no-share-api", photoShared: false });
  const tryShare = (files: File[]): Promise<SharePdfResult> => {
    const payload = { files };
    try {
      if (nav.canShare && !nav.canShare(payload)) {
        return Promise.resolve({ status: "unsupported", reason: "canShare-files-false" });
      }
    } catch (e) {
      return Promise.resolve({ status: "unsupported", reason: e instanceof Error ? e.name : "canShare" });
    }
    let sharing: Promise<void>;
    try { sharing = nav.share!(payload); } catch (e) {
      const name = e instanceof Error ? e.name : "share";
      return Promise.resolve({ status: name === "NotAllowedError" ? "blocked" : "unsupported", reason: name });
    }
    return sharing.then(
      () => ({ status: "shared" as const, reason: "" }),
      (e: unknown) => {
        const name = e instanceof Error ? e.name : "share-failed";
        if (name === "AbortError") return { status: "cancelled" as const, reason: name };
        if (name === "NotAllowedError" || name === "InvalidStateError") return { status: "blocked" as const, reason: name };
        return { status: "unsupported" as const, reason: name };
      },
    );
  };
  if (photoFile && photoFile.size > 0) {
    // canShare check for both files is synchronous inside the tap.
    let bothOk = true;
    try { bothOk = !nav.canShare || nav.canShare({ files: [pdfFile, photoFile] }); } catch { bothOk = false; }
    if (bothOk) {
      return tryShare([pdfFile, photoFile]).then((r) => ({ ...r, photoShared: r.status === "shared" }));
    }
  }
  return tryShare([pdfFile]).then((r) => ({ ...r, photoShared: false }));
}

export async function assertPhotoBlob(blob: Blob): Promise<void> {
  if (!blob || blob.size < 100) throw new Error(`empty photo (${blob?.size ?? 0} bytes)`);
  const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  if (!(head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47)) {
    throw new Error("generated photo is not a PNG");
  }
}

/* Click a real anchor for `href`. target="_blank" matters inside the
   Muse app webview/iframe: a same-frame blob download is silently
   blocked by some webviews, while a new-tab navigation to the PDF
   (blob or server URL) opens the phone's PDF viewer / download. */
export function clickDownloadLink(href: string, filename: string): boolean {
  try {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    // Keep the anchor in the DOM briefly — some webviews cancel the
    // download if it is removed in the same tick.
    setTimeout(() => a.remove(), 1000);
    return true;
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): boolean {
  let url: string;
  try {
    url = URL.createObjectURL(blob);
  } catch {
    return false;
  }
  const ok = clickDownloadLink(url, filename);
  // Keep the blob URL alive long enough for slow webviews to start
  // the download / open the viewer before it is revoked.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return ok;
}

/* A generated PDF must really be a PDF before we offer it. */
export async function assertPdfBlob(blob: Blob): Promise<void> {
  if (!blob || blob.size < 100) throw new Error(`empty PDF (${blob?.size ?? 0} bytes)`);
  const head = await blob.slice(0, 5).text();
  if (head !== "%PDF-") throw new Error("generated file is not a PDF");
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}
