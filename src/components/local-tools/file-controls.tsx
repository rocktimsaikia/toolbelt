"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { useEffect, useState } from "react";

export const inputStyle =
  "rounded-md border border-border bg-background px-3 py-2 text-sm";
export const errorStyle =
  "rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm";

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
