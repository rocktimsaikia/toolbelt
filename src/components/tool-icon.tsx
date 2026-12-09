import { Icons } from "@/components/ui/icons";
import type { Tool } from "@/constants/tools";

// One tint per category so groups read at a glance. Full class strings, so Tailwind
// sees them; icons are 700 on the light tint and 300 on the dark one (above 3:1 both ways)
const TINT: Record<Tool["category"], string> = {
  "JSON & data formats":
    "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  "JSON to code":
    "bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:text-violet-300",
  "Encode & decode": "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  Hash: "bg-fuchsia-500/12 text-fuchsia-700 ring-fuchsia-500/25 dark:text-fuchsia-300",
  "Numbers, dates & colors":
    "bg-orange-500/12 text-orange-700 ring-orange-500/25 dark:text-orange-300",
  Text: "bg-amber-500/14 text-amber-700 ring-amber-500/30 dark:text-amber-300",
  Generate: "bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:text-rose-300",
  "PDF & images": "bg-blue-500/12 text-blue-700 ring-blue-500/25 dark:text-blue-300",
  Web: "bg-teal-500/12 text-teal-700 ring-teal-500/25 dark:text-teal-300",
};

export default function ToolIcon({
  tool,
  size = "md",
}: {
  tool: Pick<Tool, "icon" | "category">;
  size?: "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${
        size === "lg" ? "h-12 w-12 [&_svg]:h-6 [&_svg]:w-6" : "h-9 w-9"
      } ${TINT[tool.category]}`}
    >
      {Icons[tool.icon] || Icons.code}
    </span>
  );
}
