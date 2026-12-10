"use client";

import { buttonVariants } from "@/components/ui/button";
import { ArrowUpFromLine, FileImage, FileText } from "lucide-react";
import { useId, useState } from "react";
import { formatBytes } from "./file-controls";

export const fileWorkbench =
  "overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl";
export const fileColumns = "grid lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]";
export const fileSidebar =
  "min-w-0 space-y-4 border-t border-border bg-muted/45 p-5 sm:p-7 lg:border-t-0 lg:border-l";
export const fileAction = "h-11 bg-brand text-brand-foreground hover:bg-brand/90";

const formats = {
  pdf: {
    accept: ".pdf,application/pdf",
    title: "Drop a PDF here",
    choose: "Choose PDF",
    change: "Change PDF",
    label: "Choose a PDF",
    icon: FileText,
  },
  image: {
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    title: "Drop an image here",
    choose: "Choose image",
    change: "Change image",
    label: "Choose a JPG, PNG, or WebP",
    icon: FileImage,
    hint: "JPG, PNG, or WebP",
  },
  photo: {
    accept: ".jpg,.jpeg,image/jpeg",
    title: "Drop your original photo here",
    choose: "Choose photo",
    change: "Change photo",
    label: "Choose your original photo",
    icon: FileImage,
    hint: "JPG or JPEG",
  },
} as const;

export function FileDrop({
  file,
  kind = "pdf",
  compact,
  disabled,
  onFile,
}: {
  file?: Pick<File, "name" | "size">;
  kind?: keyof typeof formats;
  compact?: boolean;
  disabled?: boolean;
  onFile: (file: File) => void;
}) {
  const format = formats[kind];
  const Icon = format.icon;
  const id = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <div className="relative min-w-0">
      <input
        id={id}
        type="file"
        accept={format.accept}
        disabled={disabled}
        className="peer sr-only"
        aria-label={file ? format.change : format.label}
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
          <Icon className={compact ? "size-5" : "size-7"} strokeWidth={1.6} />
        </span>
        <span className="pointer-events-none min-w-0 space-y-1">
          <span
            className={`block [overflow-wrap:anywhere] font-semibold tracking-tight ${compact ? "text-sm" : "text-lg"}`}
          >
            {file?.name ?? format.title}
          </span>
          {!file && "hint" in format && (
            <span className="block text-xs text-muted-foreground">{format.hint}</span>
          )}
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
          {file ? format.change : format.choose}
        </span>
      </label>
    </div>
  );
}
