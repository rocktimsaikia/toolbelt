"use client";

import { releaseCanvas } from "@/lib/local-tools/canvas";
import { renderPage } from "@/lib/local-tools/pdf";
import { Trash2 } from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

export default function PdfThumbnail({
  pdf,
  number,
  marked,
  disabled,
  onToggle,
}: {
  pdf: PDFDocumentProxy;
  number: number;
  marked: boolean;
  disabled: boolean;
  onToggle: (number: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    let task: ReturnType<typeof renderPage> | undefined;
    const draw = async () => {
      let page: PDFPageProxy | undefined;
      try {
        page = await pdf.getPage(number);
        if (!active) return;
        const { width, height } = page.getViewport({ scale: 1 });
        task = renderPage(page, target, Math.min(180 / width, 220 / height));
        await task.promise;
        if (active) setStatus("ready");
      } catch {
        if (active) setStatus("error");
      } finally {
        if (active) page?.cleanup();
      }
    };

    // Render near the viewport so hundreds of pages do not compete for the worker.
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "undefined") {
      void draw();
    } else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting || !active) return;
          observer?.disconnect();
          void draw();
        },
        { rootMargin: "360px" },
      );
      observer.observe(target);
    }
    return () => {
      active = false;
      observer?.disconnect();
      task?.cancel();
      releaseCanvas(target);
    };
  }, [pdf, number]);

  return (
    <li className="min-w-0">
      <button
        type="button"
        disabled={disabled}
        aria-pressed={marked}
        aria-label={`Remove page ${number}`}
        onClick={() => onToggle(number)}
        className={`group block w-full rounded-xl border bg-card p-2 text-left text-sm focus-visible:outline-brand disabled:opacity-60 ${marked ? "border-destructive" : "border-border hover:border-brand/60"}`}
      >
        <span className="relative grid aspect-[4/5] w-full place-items-center overflow-hidden rounded-lg bg-muted p-2">
          <canvas
            ref={canvas}
            className={`h-auto max-h-full w-auto max-w-full object-contain shadow-sm ${status === "ready" ? "opacity-100" : "opacity-0"}`}
          />
          {status !== "ready" && (
            <span className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-muted-foreground">
              {status === "error" ? "Preview unavailable" : "Loading preview…"}
            </span>
          )}
          {marked && (
            <span
              className="absolute inset-0 flex items-start justify-end bg-destructive/20 p-1.5"
              aria-hidden="true"
            >
              <span className="rounded-md bg-destructive p-1.5 text-white">
                <Trash2 className="size-4" />
              </span>
            </span>
          )}
        </span>
        <span className="mt-2 block px-1 font-medium tabular-nums">Page {number}</span>
      </button>
    </li>
  );
}
