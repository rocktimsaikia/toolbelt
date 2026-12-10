"use client";

import { Button } from "@/components/ui/button";
import { trimPdf } from "@/lib/local-tools/edit-pdf";
import { formatPageRange, parsePageRange } from "@/lib/local-tools/page-range";
import { PdfEncryptionError, encrypted, openPdf } from "@/lib/local-tools/pdf";
import Link from "next/link";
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
import PdfResultLinks from "./pdf-result-links";
import PdfThumbnail from "./pdf-thumbnail";

const selectionButton = "h-auto min-h-9 min-w-0 whitespace-normal text-center";

export default function PdfPageRemover() {
  const [file, setFile] = useState<File>();
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [range, setRange] = useState("");
  const [rangeError, setRangeError] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [protectedFile, setProtectedFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [output, setOutput] = useState<Blob>();

  useEffect(() => {
    if (!file) return;
    let active = true;
    let document: PDFDocumentProxy | undefined;
    void openPdf(file)
      .then(async (loaded) => {
        if (!active) {
          await loaded.loadingTask.destroy();
          return;
        }
        document = loaded;
        if (await encrypted(loaded)) throw new PdfEncryptionError("encrypted");
        if (loaded.isPureXfa)
          throw new Error("Export the XFA form as a regular PDF before removing pages.");
        if (active) setPdf(loaded);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setProtectedFile(error instanceof PdfEncryptionError);
        setLoadError(
          error instanceof PdfEncryptionError ||
            (error instanceof Error && error.message.includes("XFA"))
            ? error.message
            : "This PDF could not be read. Try a fresh copy of the file.",
        );
      });
    return () => {
      active = false;
      if (document) void document.loadingTask.destroy();
    };
  }, [file]);

  const total = pdf?.numPages ?? 0;
  const removingAll = total > 0 && selected.size === total;
  const exportable = Boolean(
    pdf && selected.size && !removingAll && !rangeError && !saving,
  );

  function choose(next: File) {
    setPdf(undefined);
    setLoadError(undefined);
    setProtectedFile(false);
    updateSelection(new Set());
    setFile(next);
  }

  function updateSelection(pages: Set<number>) {
    setSelected(pages);
    setRange(formatPageRange(pages));
    setRangeError(false);
    setSaveError(false);
    setOutput(undefined);
  }

  function changeRange(value: string) {
    setRange(value);
    setSaveError(false);
    setOutput(undefined);
    const parsed = parsePageRange(value, total);
    setRangeError(!parsed);
    if (parsed) setSelected(parsed);
  }

  function togglePage(number: number) {
    const pages = new Set(selected);
    if (pages.has(number)) pages.delete(number);
    else pages.add(number);
    updateSelection(pages);
  }

  async function exportPdf() {
    if (!file || !exportable) return;
    setSaving(true);
    setSaveError(false);
    setOutput(undefined);
    try {
      setOutput(await trimPdf(file, selected));
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label="PDF page remover" className={fileWorkbench}>
      <div className={fileColumns}>
        <div className="min-w-0 space-y-4 p-4 sm:p-7">
          <FileDrop
            file={file}
            compact={Boolean(file)}
            disabled={saving}
            onFile={choose}
          />
          {file && !pdf && !loadError && (
            <output className="text-sm text-muted-foreground">Opening PDF…</output>
          )}
          {loadError && (
            <p role="alert" className={errorStyle}>
              {loadError}{" "}
              {protectedFile && (
                <Link
                  href="/remove-password-from-pdf"
                  className="font-medium underline underline-offset-2"
                >
                  Unlock it locally first →
                </Link>
              )}
            </p>
          )}
        </div>
        <div className={fileSidebar}>
          <label htmlFor="remove-page-range" className="block text-sm font-semibold">
            Page range to remove
          </label>
          <input
            id="remove-page-range"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={range}
            placeholder="1, 3-5, 8"
            disabled={!pdf || saving}
            aria-invalid={rangeError}
            aria-describedby={rangeError ? "page-range-error" : "page-range-help"}
            className={`w-full min-w-0 font-mono ${inputStyle}`}
            onChange={(event) => changeRange(event.target.value)}
          />
          {rangeError ? (
            <p id="page-range-error" role="alert" className="text-sm text-destructive">
              Enter page numbers or ranges between 1 and {total}, such as 1 or 2-3.
            </p>
          ) : (
            <p id="page-range-help" className="text-sm text-muted-foreground">
              Enter page numbers or ranges separated by commas.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={selectionButton}
              disabled={!pdf || saving || (!selected.size && !rangeError)}
              onClick={() => updateSelection(new Set())}
            >
              Clear Selection
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={selectionButton}
              disabled={!pdf || saving}
              onClick={() => {
                const inverted = new Set<number>();
                for (let number = 1; number <= total; number++)
                  if (!selected.has(number)) inverted.add(number);
                updateSelection(inverted);
              }}
            >
              Invert Selection
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={selectionButton}
              disabled={!pdf || saving || selected.has(1)}
              onClick={() => updateSelection(new Set(selected).add(1))}
            >
              Remove First Page
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={selectionButton}
              disabled={!pdf || saving || selected.has(total)}
              onClick={() => updateSelection(new Set(selected).add(total))}
            >
              Remove Last Page
            </Button>
          </div>
        </div>
      </div>
      {pdf && (
        <>
          <div className="space-y-3 border-y border-border bg-muted/45 p-4 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <output className="text-sm font-semibold tabular-nums">
                Keeping {total - selected.size} of {total} pages (Removing {selected.size}{" "}
                pages)
              </output>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  className={fileAction}
                  disabled={!exportable}
                  onClick={exportPdf}
                >
                  {saving ? "Creating PDF…" : "Create trimmed PDF"}
                </Button>
                {output && file && (
                  <Download
                    blob={output}
                    name={`${file.name.replace(/\.pdf$/i, "")}_trimmed.pdf`}
                  />
                )}
              </div>
            </div>
            {removingAll && (
              <p role="alert" className="text-sm text-destructive">
                Keep at least one page to export.
              </p>
            )}
            {saveError && (
              <p role="alert" className={errorStyle}>
                This PDF could not be saved. Try a fresh copy of the original.
              </p>
            )}
            {output && <PdfResultLinks kind="trimmed" />}
          </div>
          <ol
            aria-label="PDF pages"
            className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-7 md:grid-cols-4 lg:grid-cols-5"
          >
            {Array.from({ length: total }, (_, index) => index + 1).map((number) => (
              <PdfThumbnail
                key={number}
                pdf={pdf}
                number={number}
                marked={selected.has(number)}
                disabled={saving}
                onToggle={togglePage}
              />
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
