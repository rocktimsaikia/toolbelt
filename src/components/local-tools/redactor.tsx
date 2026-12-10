"use client";

import { Button } from "@/components/ui/button";
import type { Detector } from "@/constants/local-tools";
import { openPdf, rebuildPdf } from "@/lib/local-tools/pdf";
import { detectBoxes } from "@/lib/local-tools/pii";
import { ChevronDown, ScanLine } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import { Download, errorStyle, inputStyle } from "./file-controls";
import {
  FileDrop,
  fileAction,
  fileColumns,
  fileSidebar,
  fileWorkbench,
} from "./file-workbench";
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
  const [fileInfo, setFileInfo] = useState<Pick<File, "name" | "size">>();
  const [page, setPage] = useState(1);
  const [scrollMode, setScrollMode] = useState(false);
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
    setScrollMode(false);
    setManual(new Map());
    setSuggestions(new Map());
    setDismissed(new Set());
    setScanError(false);
    setFileInfo({ name: file.name, size: file.size });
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
    <section aria-label="PDF redaction editor" className={fileWorkbench}>
      <div className={fileColumns}>
        <div className="min-w-0 space-y-4 p-4 sm:p-7">
          <FileDrop
            file={fileInfo}
            compact={Boolean(pdf || fileInfo)}
            disabled={loading || exporting}
            onFile={choose}
          />
          {error && (
            <p className={errorStyle} role="alert">
              {error}
            </p>
          )}
          {loading && (
            <output className="text-sm text-muted-foreground">Opening PDF…</output>
          )}
        </div>
        <div className={fileSidebar}>
          <label className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold">
            <span className="flex items-center gap-2">
              <ScanLine className="size-4 text-brand" aria-hidden="true" />
              Auto-Detect PII
            </span>
            <input
              type="checkbox"
              className="size-4 shrink-0 cursor-pointer"
              checked={detect}
              disabled={exporting}
              onChange={(event) => {
                setDetect(event.target.checked);
                setOutput(undefined);
                setScanError(false);
              }}
            />
          </label>
          {detect && (
            <details className="group rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium [&::-webkit-details-marker]:hidden">
                <span>
                  Detection fields
                  <span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">
                    {filters.join(", ") || "None selected"}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
                />
              </summary>
              <fieldset
                disabled={exporting}
                className="mt-3 grid grid-cols-2 gap-x-2 gap-y-2 border-t border-border pt-3"
              >
                <legend className="sr-only">Fields to detect</legend>
                {detectorsAvailable.map((detector) => (
                  <label key={detector} className="flex items-start gap-1.5">
                    <input
                      type="checkbox"
                      className="mt-0.5"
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
          <p className="text-sm leading-relaxed text-muted-foreground">
            {detect
              ? "Review suggested boxes and cover anything detection misses, especially on scanned pages."
              : "Draw boxes over sensitive details or use Add box after opening your PDF."}
          </p>
        </div>
      </div>
      {pdf && (
        <div className="border-t border-border">
          <div className="flex flex-wrap items-center gap-2 px-4 py-4 sm:px-7">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1 || exporting}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">Page</span>
              <select
                className={`font-mono tabular-nums ${inputStyle}`}
                value={page}
                disabled={exporting}
                onChange={(event) => setPage(Number(event.target.value))}
              >
                {Array.from({ length: pdf.numPages }, (_, index) => index + 1).map(
                  (number) => (
                    <option key={number} value={number}>
                      Page {number} of {pdf.numPages}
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
            <output className="w-full text-sm text-muted-foreground sm:ml-auto sm:w-auto">
              {scanning
                ? "Scanning PDF text…"
                : scanError
                  ? "Text scan failed. Draw boxes manually."
                  : `${count} ${count === 1 ? "box" : "boxes"} across all pages`}
            </output>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border bg-muted/45 px-4 py-3 sm:px-7">
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Review every page. The export burns black pixels into a flattened copy.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                className={fileAction}
                onClick={exportFile}
                disabled={!count || scanning || exporting}
              >
                {exporting ? "Creating redacted PDF…" : "Create redacted PDF"}
              </Button>
              {output && (
                <Download
                  blob={output}
                  name={`${fileInfo?.name.replace(/\.pdf$/i, "") || "document"}-redacted.pdf`}
                />
              )}
            </div>
          </div>
          <p className="px-4 pt-4 pb-3 text-sm text-muted-foreground sm:px-7">
            Draw or adjust boxes in the preview. Turn on Scroll preview to pan on a
            touchscreen.
          </p>
          <div className="px-4 pb-5 sm:px-7">
            <RedactionPage
              key={page}
              pdf={pdf}
              page={page}
              boxes={pages.get(page) ?? []}
              disabled={exporting}
              scrollMode={scrollMode}
              onScrollModeChange={setScrollMode}
              onChange={(box) => updateBox(box.id, box)}
              onDelete={(id) => updateBox(id)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
