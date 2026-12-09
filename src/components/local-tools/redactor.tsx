"use client";

import { Button } from "@/components/ui/button";
import type { Detector } from "@/constants/local-tools";
import { openPdf, rebuildPdf } from "@/lib/local-tools/pdf";
import { detectBoxes } from "@/lib/local-tools/pii";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import { Download, FilePicker, errorStyle, inputStyle, panel } from "./file-controls";
import RedactionPage, { type Box } from "./redaction-page";

type Pages = Map<number, Box[]>;

const detectorsAvailable: Detector[] = [
  "SSN",
  "Account number",
  "Routing number",
  "EIN",
  "Email",
  "Phone",
  "Credit card",
  "Balance",
  "Price",
  "Signature",
];

export default function Redactor({
  detectors,
  auto,
}: { detectors: Detector[]; auto: boolean }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [name, setName] = useState("document");
  const [page, setPage] = useState(1);
  const [detect, setDetect] = useState(auto);
  const [filters, setFilters] = useState(detectors);
  const [manual, setManual] = useState<Pages>(new Map());
  const [suggestions, setSuggestions] = useState<Pages>(new Map());
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string>();
  const [scanError, setScanError] = useState(false);
  const [output, setOutput] = useState<Blob>();

  useEffect(
    () => () => {
      if (pdf) void pdf.loadingTask.destroy();
    },
    [pdf],
  );

  useEffect(() => {
    if (!pdf || !detect || filters.length === 0) {
      setScanning(false);
      setSuggestions(new Map());
      return;
    }
    let active = true;
    setScanning(true);
    setScanError(false);
    setSuggestions(new Map());
    void detectBoxes(pdf, filters)
      .then((matches) => {
        if (!active) return;
        setSuggestions(
          new Map(
            [...matches].map(([pageNumber, boxes]) => [
              pageNumber,
              boxes.map((box) => ({
                ...box,
                id: [pageNumber, box.x, box.y, box.width, box.height].join(":"),
                suggested: true,
              })),
            ]),
          ),
        );
      })
      .catch(() => {
        if (active) setScanError(true);
      })
      .finally(() => {
        if (active) setScanning(false);
      });
    return () => {
      active = false;
    };
  }, [pdf, detect, filters]);

  const pages = new Map(manual);
  if (detect) {
    for (const [number, boxes] of suggestions) {
      pages.set(number, [
        ...(manual.get(number) ?? []),
        ...boxes.filter(({ id }) => !dismissed.has(id)),
      ]);
    }
  }
  const count = [...pages.values()].reduce((sum, boxes) => sum + boxes.length, 0);

  async function choose(file: File) {
    setLoading(true);
    setPdf(undefined);
    setError(undefined);
    setOutput(undefined);
    setPage(1);
    setManual(new Map());
    setSuggestions(new Map());
    setDismissed(new Set());
    setScanError(false);
    setName(file.name.replace(/\.pdf$/i, ""));
    try {
      const document = await openPdf(file);
      setPdf(document);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The file could not be opened.");
    } finally {
      setLoading(false);
    }
  }

  function updateBox(id: string, box?: Box) {
    setOutput(undefined);
    setDismissed((current) => new Set(current).add(id));
    setManual((current) => {
      const next = new Map(current);
      const items = (current.get(page) ?? []).filter((item) => item.id !== id);
      if (box) items.push(box);
      next.set(page, items);
      return next;
    });
  }

  async function exportFile() {
    if (!pdf || !count || scanning || exporting) return;
    setExporting(true);
    setError(undefined);
    setOutput(undefined);
    try {
      setOutput(await rebuildPdf(pdf, 2, undefined, pages));
    } catch {
      setError(
        "The redacted copy could not be created. Your original PDF is still available on your device.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <section aria-label="PDF redaction editor" className={`${panel} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <FilePicker
          accept=".pdf,application/pdf"
          label="Choose a PDF"
          disabled={loading || exporting}
          onFile={choose}
        />
        <label className="flex items-center gap-2 py-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={detect}
            disabled={exporting}
            onChange={(event) => {
              setDetect(event.target.checked);
              setOutput(undefined);
              setScanError(false);
            }}
          />
          Auto-Detect PII
        </label>
      </div>
      {detect && (
        <details className="rounded-md border border-border px-3 py-2 text-sm">
          <summary className="cursor-pointer">
            Detection fields · {filters.join(", ") || "None selected"}
          </summary>
          <fieldset disabled={exporting} className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            <legend className="sr-only">Fields to detect</legend>
            {detectorsAvailable.map((detector) => (
              <label key={detector} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={filters.includes(detector)}
                  onChange={(event) => {
                    setFilters(
                      event.target.checked
                        ? [...filters, detector]
                        : filters.filter((item) => item !== detector),
                    );
                    setOutput(undefined);
                    setScanError(false);
                  }}
                />
                {detector}
              </label>
            ))}
          </fieldset>
        </details>
      )}
      <p className="text-sm text-muted-foreground">
        Draw boxes over sensitive details. Drag a box to move it, drag its corner to
        resize it, or use Edit box. Look for anything auto-detection misses, especially on
        scans.
      </p>
      {error && (
        <p className={errorStyle} role="alert">
          {error}
        </p>
      )}
      {loading && <output className="text-sm">Opening PDF…</output>}
      {pdf && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1 || exporting}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <label className="flex items-center gap-2 text-sm">
              Page
              <select
                className={inputStyle}
                value={page}
                disabled={exporting}
                onChange={(event) => setPage(Number(event.target.value))}
              >
                {Array.from({ length: pdf.numPages }, (_, index) => index + 1).map(
                  (number) => (
                    <option key={number} value={number}>
                      {number} of {pdf.numPages}
                    </option>
                  ),
                )}
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={page >= pdf.numPages || exporting}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
            <output className="text-sm text-muted-foreground">
              {scanning
                ? "Scanning PDF text…"
                : scanError
                  ? "Text scan failed. Draw boxes manually."
                  : `${count} ${count === 1 ? "box" : "boxes"} across all pages`}
            </output>
          </div>
          <RedactionPage
            key={page}
            pdf={pdf}
            page={page}
            boxes={pages.get(page) ?? []}
            disabled={exporting}
            onChange={(box) => updateBox(box.id, box)}
            onDelete={(id) => updateBox(id)}
          />
          <p className="text-sm text-muted-foreground">
            Export creates a flattened copy with black pixels burned into the pages.
            Review each page first.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={exportFile}
              disabled={!count || scanning || exporting}
            >
              {exporting ? "Creating redacted PDF…" : "Create redacted PDF"}
            </Button>
            {output && <Download blob={output} name={`${name}-redacted.pdf`} />}
          </div>
        </>
      )}
    </section>
  );
}
