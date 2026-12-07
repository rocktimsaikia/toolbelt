"use client";
import { copyToClipboard } from "@/libs/common";
import { Check, Copy, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  text: string;
  // Icon-only for dense rows; label names what is copied, such as "redirect_uri value"
  label?: string;
}

type Status = "idle" | "copied" | "failed";

const STATUS_MESSAGE: Record<Status, string> = {
  idle: "",
  copied: "Copied to clipboard",
  failed: "Copy failed. Select the text and press Ctrl+C.",
};

export default function Clipboard({ text, label }: Props) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleCopy() {
    setStatus((await copyToClipboard(text)) ? "copied" : "failed");
  }

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), status === "failed" ? 4000 : 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const icon =
    status === "copied" ? (
      <Check aria-hidden="true" className="h-4 w-4 text-success" strokeWidth={2} />
    ) : status === "failed" ? (
      <XCircle aria-hidden="true" className="h-4 w-4 text-destructive" strokeWidth={2} />
    ) : (
      <Copy aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
    );

  return (
    <span className="inline-flex shrink-0">
      {label ? (
        <button
          type="button"
          onClick={handleCopy}
          disabled={!text}
          aria-label={`Copy ${label}`}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-all duration-150 hover:bg-muted hover:text-foreground active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 lg:h-8 lg:w-8"
        >
          {icon}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleCopy}
          disabled={!text}
          className="inline-flex h-11 min-w-[9.5rem] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium transition-all duration-150 hover:bg-muted active:scale-[0.98] disabled:cursor-not-allowed disabled:text-muted-foreground disabled:hover:bg-transparent lg:h-9"
        >
          {status === "copied" ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              Copied {icon}
            </span>
          ) : status === "failed" ? (
            <span className="inline-flex items-center gap-1.5 text-destructive">
              Copy failed {icon}
            </span>
          ) : (
            <>Copy {icon}</>
          )}
        </button>
      )}
      {/* Separate live region: announcements on the button itself are unreliable */}
      <output className="sr-only">{STATUS_MESSAGE[status]}</output>
    </span>
  );
}
