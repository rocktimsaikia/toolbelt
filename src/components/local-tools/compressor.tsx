"use client";

import { Button } from "@/components/ui/button";
import type { CompressorOptions } from "@/constants/local-tools";
import {
  type CompressionResult,
  type Crop,
  IMAGE_EXTENSIONS,
  compressImage,
  compressPdf,
} from "@/lib/local-tools/compress";
import { PdfEncryptionError } from "@/lib/local-tools/pdf";
import { ArrowRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Download,
  FilePicker,
  errorStyle,
  formatBytes,
  inputStyle,
  panel,
  useObjectUrl,
} from "./file-controls";
import {
  PdfPicker,
  pdfAction,
  pdfColumns,
  pdfSidebar,
  pdfWorkbench,
} from "./pdf-workbench";

function VisaCrop({
  file,
  crop,
  setCrop,
  disabled,
}: {
  file: File;
  crop: Crop;
  setCrop: (crop: Crop) => void;
  disabled: boolean;
}) {
  const url = useObjectUrl(file);
  return (
    <fieldset
      className="grid items-center gap-4 sm:grid-cols-[14rem_1fr]"
      disabled={disabled}
    >
      <legend className="mb-2 text-sm font-medium">Square crop</legend>
      {url && (
        <img
          src={url}
          alt="Preview of the selected square crop"
          className="aspect-square w-full max-w-56 rounded-md bg-muted object-cover"
          style={{ objectPosition: `${crop.x * 100}% ${crop.y * 100}%` }}
        />
      )}
      <div className="space-y-3 text-sm">
        <label className="block">
          Horizontal crop position
          <input
            className="mt-1 block w-full"
            type="range"
            min={0}
            max={100}
            value={crop.x * 100}
            onChange={(event) =>
              setCrop({ ...crop, x: Number(event.target.value) / 100 })
            }
          />
        </label>
        <label className="block">
          Vertical crop position
          <input
            className="mt-1 block w-full"
            type="range"
            min={0}
            max={100}
            value={crop.y * 100}
            onChange={(event) =>
              setCrop({ ...crop, y: Number(event.target.value) / 100 })
            }
          />
        </label>
      </div>
    </fieldset>
  );
}

export default function Compressor({ options }: { options: CompressorOptions }) {
  const { kind } = options;
  const pdf = kind === "pdf";
  const visa = kind === "visa";
  const custom = pdf && options.custom;
  const [target, setTarget] = useState(String(options.limit / 1000));
  const [file, setFile] = useState<File>();
  const [crop, setCrop] = useState<Crop>({ x: 0.5, y: 0.5 });
  const [result, setResult] = useState<CompressionResult>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string>();
  const [uscisEncryptionWarning, setUscisEncryptionWarning] = useState(false);
  const limit = custom ? Number(target) * 1000 : options.limit;
  const valid = Number.isSafeInteger(limit) && limit > 0;
  const targetLabel =
    limit >= 1_000_000 ? `${limit / 1_000_000} MB` : `${limit / 1000} KB`;
  const downloadName =
    file && result
      ? `${file.name.replace(/\.[^.]+$/, "")}-${visa ? "visa" : "compressed"}.${IMAGE_EXTENSIONS[result.blob.type]}`
      : "";

  function reset() {
    setResult(undefined);
    setError(undefined);
    setUscisEncryptionWarning(false);
  }

  function chooseFile(next: File) {
    setFile(next);
    setCrop({ x: 0.5, y: 0.5 });
    reset();
  }

  async function processFile() {
    if (!file || !valid || working) return;
    reset();
    setWorking(true);
    try {
      const output = pdf
        ? await compressPdf(file, limit)
        : await compressImage(file, limit, visa ? crop : undefined);
      if (output) setResult(output);
      else
        setError(
          visa
            ? "No JPEG met both the 240 KB and 20:1 limits. Try a different original or adjust the crop."
            : "This file could not reach the target at the available quality settings. Try a larger target if your recipient allows it.",
        );
    } catch (cause) {
      if (pdf && options.uscis && cause instanceof PdfEncryptionError) {
        setUscisEncryptionWarning(true);
        setError(
          cause.kind === "password"
            ? "Your PDF is password-protected. USCIS will reject it."
            : "Your PDF is encrypted. USCIS requires an unencrypted file.",
        );
        return;
      }
      setError(
        cause instanceof Error ? cause.message : "The file could not be compressed.",
      );
    } finally {
      setWorking(false);
    }
  }

  if (pdf) {
    return (
      <section aria-label="File compressor" className={pdfWorkbench}>
        <div className={pdfColumns}>
          <div className="min-w-0 space-y-4 p-4 sm:p-7">
            <PdfPicker
              file={file}
              compact={Boolean(file)}
              disabled={working}
              onFile={chooseFile}
            />
            <div aria-live="polite" className="space-y-4">
              {file && (
                <dl className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["Before", formatBytes(file.size)],
                    ["After", result ? formatBytes(result.blob.size) : "—"],
                    [
                      "Size reduction",
                      result && file.size
                        ? `${((1 - result.blob.size / file.size) * 100).toFixed(1)}%`
                        : "—",
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0 rounded-lg bg-muted/65 p-3">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {label}
                      </dt>
                      <dd className="mt-1 break-words font-mono text-sm font-medium tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {result && (
                <p className="flex items-center gap-2 text-sm font-medium text-success">
                  <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  Pass · Meets the {targetLabel} size limit
                </p>
              )}
              {error && (
                <p className={errorStyle}>
                  Fail · {error}{" "}
                  {uscisEncryptionWarning && (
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
          </div>
          <div className={pdfSidebar}>
            {custom ? (
              <label className="block text-sm font-semibold">
                Target size in KB
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={target}
                  disabled={working}
                  className={`mt-2 block w-full font-mono tabular-nums ${inputStyle}`}
                  onChange={(event) => {
                    setTarget(event.target.value);
                    reset();
                  }}
                />
              </label>
            ) : (
              <div>
                <p className="text-sm font-semibold">Target size</p>
                <p className="mt-1 font-mono text-3xl font-medium leading-none tracking-tight tabular-nums">
                  &lt; {targetLabel}
                </p>
              </div>
            )}
            <p className="text-sm leading-relaxed text-muted-foreground">
              Compression may flatten PDF pages into images. Check readability, form
              fields, and signatures before submission.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                className={`${pdfAction} w-full`}
                disabled={!file || !valid || working}
                onClick={processFile}
              >
                {working ? "Compressing…" : "Compress PDF"}
                {!working && <ArrowRight aria-hidden="true" />}
              </Button>
              {result && <Download blob={result.blob} name={downloadName} />}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="File compressor" className={`${panel} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <FilePicker
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          label="Choose a JPG, PNG, or WebP"
          disabled={working}
          onFile={chooseFile}
        />
        <p className="rounded-md bg-muted px-3 py-2 text-sm font-medium">
          Target {visa ? "≤" : "<"} {targetLabel}
        </p>
      </div>
      {visa && (
        <p className="text-sm text-muted-foreground">
          Use an original photo. Do not digitally alter your facial appearance.
        </p>
      )}
      {visa && file && (
        <VisaCrop
          file={file}
          crop={crop}
          disabled={working}
          setCrop={(next) => {
            setCrop(next);
            reset();
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={!file || !valid || working} onClick={processFile}>
          {working ? "Compressing…" : "Compress image"}
        </Button>
        {result && <Download blob={result.blob} name={downloadName} />}
      </div>
      <div aria-live="polite" className="text-sm">
        {file && (
          <dl className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Before</dt>
              <dd>{formatBytes(file.size)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">After</dt>
              <dd>{result ? formatBytes(result.blob.size) : "Pending"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Size reduction</dt>
              <dd>
                {result && file.size
                  ? `${((1 - result.blob.size / file.size) * 100).toFixed(1)}%`
                  : "Pending"}
              </dd>
            </div>
          </dl>
        )}
        {result && (
          <p className="mt-3 font-medium text-success">
            Pass · Meets the {targetLabel} size limit
            {result.width && ` · ${result.width} × ${result.height} px`}
            {result.ratio !== undefined &&
              ` · sRGB JPEG · ${result.ratio.toFixed(2)}:1 compression ratio`}
          </p>
        )}
        {error && <p className={`mt-3 ${errorStyle}`}>Fail · {error}</p>}
      </div>
    </section>
  );
}
