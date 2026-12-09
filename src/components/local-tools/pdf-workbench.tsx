"use client";

import { buttonVariants } from "@/components/ui/button";
import { ArrowUpFromLine, FileText } from "lucide-react";
import { useId, useState } from "react";
import { formatBytes } from "./file-controls";

export const pdfWorkbench =
  "overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl";
export const pdfColumns = "grid lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]";
export const pdfSidebar =
  "min-w-0 space-y-4 border-t border-border bg-muted/45 p-5 sm:p-7 lg:border-t-0 lg:border-l";
export const pdfAction = "h-11 bg-brand text-brand-foreground hover:bg-brand/90";

export function PdfPicker({
  file,
  compact,
  disabled,
  onFile,
}: {
  file?: Pick<File, "name" | "size">;
  compact?: boolean;
  disabled?: boolean;
  onFile: (file: File) => void;
}) {
  const id = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <div className="relative min-w-0">
      <input
        id={id}
        type="file"
        accept=".pdf,application/pdf"
        disabled={disabled}
        className="peer sr-only"
        aria-label={file ? "Change PDF" : "Choose a PDF"}
        onChange={(event) => {
          const next = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (next) onFile(next);
        }}
      />
      <label
        htmlFor={id}
        className={`flex min-w-0 flex-wrap items-center gap-4 rounded-xl border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:cursor-not-allowed peer-disabled:opacity-65 motion-reduce:transition-none ${compact ? "border-border bg-background p-3.5" : "min-h-60 flex-col justify-center border-dashed p-6 text-center [background-image:radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:14px_14px]"} ${dragging ? "border-brand bg-brand/10" : "cursor-pointer hover:border-brand/55 hover:bg-brand/5"}`}
        onDragOver={(event) => {
          if (!Array.from(event.dataTransfer.types).includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? "none" : "copy";
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const next = event.dataTransfer.files[0];
          if (!disabled && next) onFile(next);
        }}
      >
        <span
          className={`pointer-events-none relative grid shrink-0 place-items-center rounded-xl border border-brand/20 bg-background text-brand ${compact ? "size-10" : "size-14 shadow-sm"}`}
          aria-hidden="true"
        >
          <FileText className={compact ? "size-5" : "size-7"} strokeWidth={1.6} />
        </span>
        <span className="pointer-events-none min-w-0 space-y-1">
          <span
            className={`block [overflow-wrap:anywhere] font-semibold tracking-tight ${compact ? "text-sm" : "text-lg"}`}
          >
            {file?.name ?? "Drop a PDF here"}
          </span>
          {file && (
            <span className="block text-xs text-muted-foreground">
              {formatBytes(file.size)}
            </span>
          )}
        </span>
        <span
          className={`${buttonVariants({ variant: "outline" })} pointer-events-none gap-2 ${compact ? "sm:ml-auto" : "bg-background"}`}
        >
          {!file && <ArrowUpFromLine className="size-4" aria-hidden="true" />}
          {file ? "Change PDF" : "Choose PDF"}
        </span>
      </label>
    </div>
  );
}
