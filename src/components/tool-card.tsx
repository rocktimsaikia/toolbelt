import ToolIcon from "@/components/tool-icon";
import type { Tool } from "@/constants/tools";
import Link from "next/link";

// highlight: the homepage search marks the result Enter will open
export default function ToolCard({
  tool,
  highlight,
}: { tool: Tool; highlight?: boolean }) {
  return (
    <Link
      href={`/${tool.slug}`}
      className={`group flex h-full items-start gap-3.5 rounded-xl border bg-card p-4 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-foreground/25 hover:no-underline active:scale-[0.985] ${highlight ? "border-brand" : "border-border"}`}
    >
      <ToolIcon tool={tool} />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-card-foreground">
          {tool.name}
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {tool.description}
        </span>
      </span>
    </Link>
  );
}
