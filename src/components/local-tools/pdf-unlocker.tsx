"use client";

import { Button } from "@/components/ui/button";
import { type UnlockResult, unlockPdf } from "@/lib/local-tools/edit-pdf";
import { CircleCheck, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Download, errorStyle, inputStyle } from "./file-controls";
import PdfResultLinks from "./pdf-result-links";
import {
  PdfPicker,
  pdfAction,
  pdfColumns,
  pdfSidebar,
  pdfWorkbench,
} from "./pdf-workbench";

const errors = {
  wrong: "Wrong password. Check capitalization and try again.",
  unsupported:
    "Unsupported encryption. This tool cannot unlock PDFs that use this encryption method.",
  corrupt:
    "Corrupted file. This PDF could not be read or saved. Try a fresh copy of the original.",
};

export default function PdfUnlocker() {
  const [file, setFile] = useState<File>();
  const [status, setStatus] = useState<UnlockResult>();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [working, setWorking] = useState(false);

  function clearPassword() {
    setPassword("");
    setShow(false);
  }

  async function inspect(next: File, knownPassword?: string) {
    if (working) return;
    setWorking(true);
    clearPassword();
    setStatus(knownPassword === undefined ? undefined : { kind: "password" });
    try {
      setStatus(await unlockPdf(next, knownPassword));
    } catch {
      setStatus({ kind: "corrupt" });
    } finally {
      setWorking(false);
    }
  }

  const showPassword = status?.kind === "password" || status?.kind === "wrong";
  const error =
    status?.kind === "wrong" ||
    status?.kind === "unsupported" ||
    status?.kind === "corrupt"
      ? errors[status.kind]
      : undefined;

  return (
    <section aria-label="PDF password remover" className={pdfWorkbench}>
      <div className={pdfColumns}>
        <div className="min-w-0 space-y-4 p-4 sm:p-7">
          <PdfPicker
            file={file}
            compact={Boolean(file)}
            disabled={working}
            onFile={(next) => {
              setFile(next);
              void inspect(next);
            }}
          />
          <div aria-live="polite" className="space-y-3">
            {working && (
              <p className="text-sm text-muted-foreground">
                {showPassword ? "Unlocking PDF…" : "Checking PDF…"}
              </p>
            )}
            {status?.kind === "unprotected" && (
              <p className="text-sm font-medium">This PDF has no password protection.</p>
            )}
            {status?.kind === "password" && !working && (
              <p className="text-sm text-muted-foreground">
                This PDF requires a password to open.
              </p>
            )}
            {error && <p className={errorStyle}>{error}</p>}
            {status?.kind === "unlocked" && file && (
              <div className="rounded-xl border border-border bg-background p-4">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-success">
                  <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  Your unlocked copy is ready.
                </p>
                <Download
                  blob={status.blob}
                  name={`${file.name.replace(/\.pdf$/i, "")}_unlocked.pdf`}
                  onDownload={clearPassword}
                />
                <PdfResultLinks kind="unlocked" />
              </div>
            )}
          </div>
        </div>
        <div className={pdfSidebar}>
          {showPassword && (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (file && password && !working) void inspect(file, password);
              }}
            >
              <label className="block text-sm font-semibold" htmlFor="pdf-password">
                PDF password
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pdf-password"
                  type={show ? "text" : "password"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`w-full min-w-0 ${inputStyle}`}
                  value={password}
                  disabled={working}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={show ? "Hide password" : "Show password"}
                  disabled={working}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </Button>
              </div>
              <Button type="submit" disabled={!password || working} className={pdfAction}>
                Unlock PDF
              </Button>
            </form>
          )}
          <p className="text-sm leading-relaxed text-muted-foreground">
            This tool permanently removes a password you already know (or permission
            locks) so you don’t have to type it every time. It does not crack or bypass
            unknown passwords.
          </p>
          {file && !working && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearPassword();
                setStatus(undefined);
                setFile(undefined);
              }}
            >
              Start over
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
