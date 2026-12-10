import type { Tool } from "@/constants/tools";
import { LockKeyhole } from "lucide-react";

export const workbench =
  "min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:rounded-3xl";
export const workbenchColumns = "grid lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]";
export const workbenchSidebar =
  "min-w-0 border-t border-border bg-muted/50 p-4 sm:p-6 lg:border-l lg:border-t-0";

export default function ToolWorkbenchHeader({ tool }: { tool: Tool }) {
  return (
    <header className="mx-auto mb-8 max-w-3xl text-center sm:mb-10 sm:pt-5">
      <p className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-brand/20 bg-brand/7 px-3 py-1.5 text-left text-xs font-medium text-brand">
        <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
        Runs in your browser, nothing uploaded
      </p>
      <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-5xl lg:text-6xl">
        {tool.name}
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground sm:text-lg">
        {tool.description}
      </p>
    </header>
  );
}
