import { Icons } from "@/components/ui/icons";
import type { Tool } from "@/constants/tools";
import Link from "next/link";

export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link
      href={`/${tool.slug}`}
      className="group flex h-full items-start gap-3 rounded-lg border border-border bg-card p-4 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-foreground/30 hover:bg-muted/30 hover:no-underline active:scale-[0.985]"
    >
      <span className="mt-0.5 shrink-0 text-muted-foreground transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-brand group-focus-visible:text-brand">
        {Icons[tool.icon] || Icons.code}
      </span>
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
