"use client";

import {
  analysisColumns,
  analysisResult,
  workbench,
  workbenchBody,
} from "@/components/tool-workbench";
import { inspectPhoto } from "@/lib/local-tools/photo";
import { useRef, useState } from "react";
import { errorStyle, formatBytes, useObjectUrl } from "./file-controls";
import { FileDrop } from "./file-workbench";

type Photo = Awaited<ReturnType<typeof inspectPhoto>>;
type Check = { label: string; pass: boolean; detail: string };

export default function PhotoChecker({ visa }: { visa: boolean }) {
  const latest = useRef(0);
  const [file, setFile] = useState<File>();
  const [photo, setPhoto] = useState<Photo>();
  const [error, setError] = useState<string>();
  const [confirmed, setConfirmed] = useState(false);
  const limit = visa ? 6_000_000 : 10_000_000;

  async function checkFile(next: File) {
    const request = ++latest.current;
    setFile(next);
    setPhoto(undefined);
    setError(undefined);
    setConfirmed(false);
    try {
      const result = await inspectPhoto(next);
      if (request === latest.current) setPhoto(result);
    } catch {
      if (request === latest.current)
        setError(
          "This photo could not be inspected. Choose the original JPEG from your camera.",
        );
    }
  }

  let checks: Check[] = [];
  if (photo && file) {
    const { width = 0, height = 0 } = photo;
    const mirrored = [2, 4, 5, 7].includes(photo.orientation ?? 1);
    checks = [
      {
        label: "File size",
        pass: file.size >= 50_000 && file.size <= limit,
        detail: `${formatBytes(file.size)}. Aim for an original between 50 KB and ${limit / 1_000_000} MB.`,
      },
      {
        label: "Dimensions",
        pass: width >= 600 && height >= 750,
        detail:
          width && height
            ? `${width} × ${height} px. Use an original photo at least 600 × 750 px.`
            : "The browser could not decode this image. Try the original from your camera.",
      },
      {
        label: "Portrait orientation",
        pass: height > width,
        detail:
          height > width
            ? "The photo is taller than it is wide."
            : "Retake in portrait orientation without cropping.",
      },
      {
        label: "JPEG file",
        pass: photo.validFormat,
        detail: photo.validFormat
          ? `JPEG data and ${file.name.slice(file.name.lastIndexOf(".")).toUpperCase()} extension.`
          : "Use an original JPG or JPEG. Changing the extension alone does not change the format.",
      },
      {
        label: "Colour encoding",
        pass: Boolean(photo.components && photo.components >= 3),
        detail:
          photo.components && photo.components >= 3
            ? "The JPEG has colour channels. Visually confirm the photo is in colour."
            : "Choose a camera photo taken in colour.",
      },
      {
        label: "Editing software metadata",
        pass: !photo.editor,
        detail: photo.editor
          ? `Found a ${photo.editor} tag. Use the untouched camera photo.`
          : "No known editor tags found. Review the original for crops, filters, and other edits.",
      },
      ...(visa
        ? [
            {
              label: "Mirroring metadata",
              pass: !mirrored,
              detail: mirrored
                ? "The orientation tag indicates a mirrored image. Retake with mirroring disabled."
                : "No mirrored orientation tag found. Visually confirm the image is not flipped.",
            },
          ]
        : []),
    ];
  }
  const passes = checks.every(({ pass }) => pass);
  const previewUrl = useObjectUrl(photo?.validFormat ? file : undefined);

  return (
    <section aria-label="Photo checker" className={`${workbench} ${analysisColumns}`}>
      <div className={workbenchBody}>
        <FileDrop kind="photo" file={file} compact={Boolean(file)} onFile={checkFile} />
        <p className="text-sm text-muted-foreground">
          {visa
            ? "Use the original portrait photo from your camera."
            : "Keep the original framing. GOV.UK crops the photo during your application."}
        </p>
        {previewUrl && (
          <div className="grid min-w-0 place-items-center rounded-xl bg-muted p-3">
            <img
              src={previewUrl}
              alt="Original framing"
              className="max-h-72 max-w-full rounded-md object-contain"
            />
          </div>
        )}
        {error && (
          <p role="alert" className={errorStyle}>
            {error}
          </p>
        )}
        {file && !photo && !error && <output className="text-sm">Checking photo…</output>}
      </div>
      <div className={analysisResult}>
        {photo ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Technical checklist</h2>
              <output
                className={`text-sm font-semibold ${passes ? "text-success" : "text-destructive"}`}
              >
                {passes
                  ? confirmed
                    ? "Pass · Technical checks and photo review"
                    : "Pass · Technical checks"
                  : "Fail · Review the checks below"}
              </output>
            </div>
            <ul className="divide-y divide-border rounded-md border border-border">
              {checks.map(({ label, pass, detail }) => (
                <li key={label} className="grid grid-cols-[3rem_1fr] gap-2 p-3 text-sm">
                  <span
                    className={`font-semibold ${pass ? "text-success" : "text-destructive"}`}
                  >
                    {pass ? "Pass" : "Fail"}
                  </span>
                  <div>
                    <p className="font-medium">{label}</p>
                    <p className="text-muted-foreground">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <label className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                className="mt-1"
              />
              <span>
                I checked that the original photo is in colour, clear, and unaltered
                {visa ? ", with no mirroring or flipping" : ""}.
              </span>
            </label>
            <p className="text-sm text-muted-foreground">
              The application service makes the final decision on the photo.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Choose an original photo to check its size, format, and dimensions.
          </p>
        )}
      </div>
    </section>
  );
}
