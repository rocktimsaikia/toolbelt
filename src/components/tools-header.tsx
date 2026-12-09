import ToolIcon from "@/components/tool-icon";
import type { Tool } from "@/constants/tools";

type Props = {
  tool: Tool;
};

export default function ToolsHeader({ tool }: Props) {
  return (
    // mb-8 is the one gap between every tool's header and its first control
    <div className="mb-8 flex flex-col items-start gap-3 sm:flex-row sm:gap-4">
      <ToolIcon tool={tool} size="lg" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>{tool.category}</span>
          {/* The IP lookup reads the request on the server, so it can't make this claim */}
          {tool.slug !== "whats-my-ip" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              {tool.category === "PDF & images"
                ? "100% Local Processing — Files Never Leave Your Device."
                : "Runs in your browser, nothing uploaded"}
            </span>
          )}
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
          {tool.name}
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">{tool.description}</p>
      </div>
    </div>
  );
}
