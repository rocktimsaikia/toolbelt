import type { Tool } from "@/constants/tools";
import { LockKeyhole } from "lucide-react";

export const workbench =
  "min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl";
export const workbenchColumns = "grid lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]";
export const workbenchSidebar =
  "min-w-0 border-t border-border bg-muted/50 p-4 sm:p-6 lg:border-l lg:border-t-0";

export const workbenchBody = "min-w-0 space-y-4 p-4 sm:p-6";
export const editorPair = "grid min-w-0 lg:grid-cols-2";
export const editorSecondPane =
  "min-w-0 border-t border-border lg:border-l lg:border-t-0";
export const editorViewport = "h-[min(37svh,16rem)] min-h-48 lg:h-[27rem]";
export const editorInput = `${editorViewport} min-w-0 overflow-hidden [&>div:first-child]:h-full [&>div:first-child]:w-full`;
export const editorOutput = `${editorViewport} block w-full resize-none overflow-auto bg-muted/35 p-4 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-offset-[-2px]`;
export const workbenchToolbar =
  "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border bg-muted/65 px-4 py-3 sm:px-5";
export const workbenchStatus =
  "min-h-12 border-t border-border bg-muted/45 px-4 py-3 sm:px-5";

const textArea =
  "block h-40 w-full min-w-0 resize-y overflow-auto p-4 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-offset-[-2px] sm:h-48";
export const textPane = `${textArea} bg-background`;
export const textResultPane = `${textArea} bg-muted/35`;
export const analysisColumns = "grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]";
export const analysisResult =
  "min-w-0 space-y-6 border-t border-border bg-muted/45 p-4 sm:p-6 lg:border-l lg:border-t-0";

export default function ToolWorkbenchHeader({
  tool,
  trust,
}: { tool: Tool; trust?: string }) {
  return (
    <header className="mx-auto mb-8 max-w-3xl text-center sm:mb-10 sm:pt-5">
      {tool.slug !== "whats-my-ip" && (
        <p className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-brand/20 bg-brand/7 px-3 py-1.5 text-left text-xs font-medium text-brand">
          <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
          {trust ?? "Runs in your browser, nothing uploaded"}
        </p>
      )}
      <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-5xl lg:text-6xl">
        {tool.name}
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground sm:text-lg">
        {tool.description}
      </p>
    </header>
  );
}
