import type { Detector } from "@/constants/local-tools";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Rect } from "./pdf";

const amount = String.raw`(?:\(?[+-]?\s*(?:USD\s*|\$\s*)?\d[\d,]*\.\d{2}\)?|(?:USD\s+|\$\s*)\d[\d,]*)`;
const balanceLabel = String.raw`(?:opening|closing|current|available|beginning|ending|previous|new|total)?\s*balance`;
const patterns: Record<Detector, RegExp[]> = {
  SSN: [
    /\b\d{3}[-– ]\d{2}[-– ]\d{4}\b/g,
    /\b(?:ssn|social security(?: number)?)\s*[:#]?\s*(\d{9})\b/gi,
  ],
  "Account number": [
    /\b(?:bank\s+)?(?:account|acct\.?)\s*(?:number|no\.?|#)?\s*[:#]?\s*([*•xX\d][*•xX\d -]{2,24}\d)(?!\d)/gi,
  ],
  "Routing number": [
    /\b(?:routing(?: transit)?|aba|rtn)\s*(?:number|no\.?|#)?\s*[:#]?\s*(\d{9})\b/gi,
  ],
  EIN: [
    /\b\d{2}[-– ]\d{7}\b/g,
    /\b(?:ein|fein|employer identification number)\s*[:#]?\s*(\d{9})\b/gi,
  ],
  Email: [/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi],
  Phone: [
    /(?<!\w)(?:(?:\+1[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-]?)\d{3}[ .-]?\d{4}|\+\d{1,3}[ .-]\d(?:[ .-]?\d){7,12})(?!\w)/g,
  ],
  "Credit card": [/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g],
  Balance: [
    new RegExp(String.raw`\b${balanceLabel}[\s:\u2013-]{0,8}(${amount})`, "gi"),
    new RegExp(String.raw`(${amount})\s+${balanceLabel}\b`, "gi"),
  ],
  Price: [
    /[$£€]\s*\d[\d,]*(?:\.\d{2})?|\b(?:USD|GBP|EUR)\s+\d[\d,]*(?:\.\d{2})?/gi,
    new RegExp(String.raw`\b(?:price|fees?|rate|amount due)\s*[:=]?\s*(${amount})`, "gi"),
  ],
  Signature: [/\b(?:signature\s+of|signed\s+by|signature)\s*:?[^\n]*/gi],
};

type Span = { start: number; end: number; box: Rect };
type Line = { text: string; spans: Span[] };

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function rectBetween(x1: number, y1: number, x2: number, y2: number): Rect {
  const x = clamp(Math.min(x1, x2));
  const y = clamp(Math.min(y1, y2));
  return {
    x,
    y,
    width: clamp(Math.max(x1, x2)) - x,
    height: clamp(Math.max(y1, y2)) - y,
  };
}

function cardNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  const sum = [...digits].reverse().reduce((total, digit, index) => {
    const doubled = Number(digit) * (index % 2 ? 2 : 1);
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum > 0 && sum % 10 === 0;
}

export async function detectBoxes(pdf: PDFDocumentProxy, detectors: Detector[]) {
  const { Util } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const results = new Map<number, Rect[]>();
  for (let index = 1; index <= pdf.numPages; index++) {
    const page = await pdf.getPage(index);
    const viewport = page.getViewport({ scale: 1 });
    const { items, styles } = await page.getTextContent();
    const lines: Line[] = [];
    let line: Line = { text: "", spans: [] };
    let previous: { x: number; y: number; width: number; vertical: boolean } | undefined;
    for (const item of items) {
      if (!("str" in item)) continue;
      if (item.str.trim()) {
        const [a, b, c, d, x, y] = Util.transform(viewport.transform, item.transform);
        const fontHeight = Math.hypot(c, d) || item.height || 1;
        const baselineLength = Math.hypot(a, b) || 1;
        const dx = (a / baselineLength) * item.width;
        const dy = (b / baselineLength) * item.width;
        const style = styles[item.fontName];
        const ascent = style?.ascent || 0.85;
        const descent = style?.descent || -0.25;
        const xs = [
          x + c * ascent,
          x + c * descent,
          x + dx + c * ascent,
          x + dx + c * descent,
        ];
        const ys = [
          y + d * ascent,
          y + d * descent,
          y + dy + d * ascent,
          y + dy + d * descent,
        ];
        const pad = Math.max(2, fontHeight * 0.18);
        // PDF text items carry no reliable per-glyph bounds. Cover the entire
        // matched item so proportional fonts cannot leave part of a value exposed.
        const box = rectBetween(
          (Math.min(...xs) - pad) / viewport.width,
          (Math.min(...ys) - pad) / viewport.height,
          (Math.max(...xs) + pad) / viewport.width,
          (Math.max(...ys) + pad) / viewport.height,
        );
        const vertical = Math.abs(b) > Math.abs(a);
        const gap = previous
          ? (vertical ? y - previous.y : x - previous.x) - previous.width
          : 0;
        const separate =
          previous &&
          (vertical !== previous.vertical ||
            Math.abs(vertical ? x - previous.x : y - previous.y) > fontHeight * 0.65 ||
            gap < -fontHeight);
        if (separate) {
          lines.push(line);
          line = { text: "", spans: [] };
        } else if (gap > fontHeight * 0.12 && !line.text.endsWith(" ")) {
          line.text += " ";
        }
        const start = line.text.length;
        line.text += item.str;
        line.spans.push({ start, end: line.text.length, box });
        previous = { x, y, width: item.width, vertical };
      } else if (line.text && !line.text.endsWith(" ")) {
        line.text += " ";
      }
      if (item.hasEOL && line.spans.length) {
        lines.push(line);
        line = { text: "", spans: [] };
        previous = undefined;
      }
    }
    if (line.spans.length) lines.push(line);

    const matches = new Set<Rect>();
    for (const { text, spans } of lines) {
      for (const detector of detectors) {
        for (const pattern of patterns[detector]) {
          for (const match of text.matchAll(pattern)) {
            const value = match[1] ?? match[0];
            if (detector === "Credit card" && !cardNumber(value)) continue;
            const start = match.index + match[0].lastIndexOf(value);
            for (const span of spans) {
              if (span.start < start + value.length && span.end > start)
                matches.add(span.box);
            }
          }
        }
      }
    }
    if (detectors.includes("Signature")) {
      for (const field of await page.getAnnotations({ intent: "display" })) {
        if (field.fieldType !== "Sig" || !field.rect) continue;
        const [left, bottom, right, top] = field.rect;
        const [x1, y1] = viewport.convertToViewportPoint(left, bottom);
        const [x2, y2] = viewport.convertToViewportPoint(right, top);
        matches.add(
          rectBetween(
            x1 / viewport.width,
            y1 / viewport.height,
            x2 / viewport.width,
            y2 / viewport.height,
          ),
        );
      }
    }
    if (matches.size) results.set(index, [...matches]);
  }
  return results;
}
