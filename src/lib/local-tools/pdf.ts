import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { canvasBlob, canvasScale, makeCanvas, releaseCanvas } from "./canvas";

export type Rect = { x: number; y: number; width: number; height: number };

export class PdfEncryptionError extends Error {
  constructor(public readonly kind: "password" | "encrypted") {
    super(
      kind === "password"
        ? "This PDF requires a password. Choose an unprotected copy before continuing."
        : "This PDF is encrypted. Choose an unencrypted copy before continuing.",
    );
  }
}

export async function openPdf(file: File) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const root = `/_next/static/local-pdf/${pdfjs.version}/`;
  pdfjs.GlobalWorkerOptions.workerSrc = `${root}legacy/build/pdf.worker.min.mjs`;
  const task = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: `${root}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${root}standard_fonts/`,
    iccUrl: `${root}iccs/`,
    wasmUrl: `${root}wasm/`,
    enableXfa: true,
  });
  try {
    return await task.promise;
  } catch (error) {
    await task.destroy();
    if (error instanceof pdfjs.PasswordException) {
      throw new PdfEncryptionError("password");
    }
    throw new Error("This file could not be read as a PDF.");
  }
}

export async function encrypted(pdf: PDFDocumentProxy) {
  const { info } = await pdf.getMetadata();
  return Boolean((info as { EncryptFilterName?: string }).EncryptFilterName);
}

export function renderPage(page: PDFPageProxy, canvas: HTMLCanvasElement, scale: number) {
  if (page.isPureXfa)
    throw new Error("Export the XFA form as a regular PDF before processing it.");
  const natural = page.getViewport({ scale });
  const viewport = page.getViewport({
    scale: scale * canvasScale(natural.width, natural.height),
  });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  return page.render({ canvas, viewport, background: "#ffffff" });
}

export async function rebuildPdf(
  pdf: PDFDocumentProxy,
  scale: number,
  quality?: number,
  boxes?: ReadonlyMap<number, Rect[]>,
  limit?: number,
) {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const result = await PDFDocument.create({ updateMetadata: false });
  const canvas = makeCanvas(1, 1);
  let imageBytes = 0;
  try {
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      try {
        await renderPage(page, canvas, scale).promise;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Drawing is unavailable in this browser.");
        ctx.fillStyle = "#000000";
        for (const { x, y, width, height } of boxes?.get(number) ?? []) {
          const left = Math.floor(x * canvas.width);
          const top = Math.floor(y * canvas.height);
          const right = Math.ceil((x + width) * canvas.width);
          const bottom = Math.ceil((y + height) * canvas.height);
          ctx.fillRect(left, top, right - left, bottom - top);
        }
        const blob = await canvasBlob(
          canvas,
          quality === undefined ? "image/png" : "image/jpeg",
          quality,
        );
        imageBytes += blob.size;
        // JPEG streams are stored verbatim. Their total is a lower bound on PDF size.
        if (limit !== undefined && imageBytes >= limit) return undefined;
        const bytes = await blob.arrayBuffer();
        const image =
          quality === undefined
            ? await result.embedPng(bytes)
            : await result.embedJpg(bytes);
        const { width, height } = page.getViewport({ scale: 1 });
        result.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
      } finally {
        page.cleanup();
      }
    }
    const bytes = await result.save();
    return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  } finally {
    releaseCanvas(canvas);
  }
}
