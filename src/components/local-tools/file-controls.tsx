"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { useEffect, useId, useState } from "react";

export const panel =
  "w-full max-w-3xl rounded-xl border border-border bg-card p-4 sm:p-6";
export const inputStyle =
  "rounded-md border border-border bg-background px-3 py-2 text-sm";
export const errorStyle =
  "rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm";

export function FilePicker({
  accept,
  label,
  disabled,
  onFile,
}: {
  accept: string;
  label: string;
  disabled?: boolean;
  onFile: (file: File) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        className="block w-full text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-2 file:font-medium file:text-foreground disabled:opacity-60"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onFile(file);
        }}
      />
    </div>
  );
}

export function useObjectUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function Download({
  blob,
  name,
  onDownload,
}: { blob: Blob; name: string; onDownload?: () => void }) {
  const url = useObjectUrl(blob);
  return url ? (
    <a className={buttonVariants()} href={url} download={name} onClick={onDownload}>
      Download {name.endsWith(".pdf") ? "PDF" : "image"}
    </a>
  ) : (
    <Button disabled>Preparing download</Button>
  );
}

export function formatBytes(bytes: number) {
  return bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(3)} MB (${bytes.toLocaleString()} bytes)`
    : `${(bytes / 1_000).toFixed(3)} KB (${bytes.toLocaleString()} bytes)`;
}
