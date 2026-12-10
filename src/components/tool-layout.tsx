import Faq from "@/components/faq";
import RelatedTools from "@/components/related-tools";
import { ToolStructuredData } from "@/components/structured-data";
import ToolGuide from "@/components/tool-guide";
import { Faqs } from "@/constants/faq";
import { type Slug, TOOLS } from "@/constants/tools";
import { generateSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const toolMetadata = (slug: Slug) =>
  generateSeo({
    title: TOOLS[slug].seoTitle,
    description: TOOLS[slug].seoDescription,
    path: `/${slug}`,
  });

// Every tool page shares this column: one width (the two-pane tools) and one left edge,
// so moving between tools never shifts the title or the input
export default function ToolLayout({
  slug,
  children,
  className,
  variant,
}: Readonly<{
  slug: Slug;
  children: React.ReactNode;
  className?: string;
  variant?: "workbench";
}>) {
  return (
    <div
      className={cn(
        "w-full max-w-7xl px-4",
        variant === "workbench" && "max-w-6xl px-0 sm:px-4",
        className,
      )}
    >
      {children}
      {variant === "workbench" ? (
        <div className="mt-12 grid items-start gap-10 border-t border-border pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <ToolGuide slug={slug} className="mt-0" />
          <Faq
            faq={Faqs[slug]}
            className="mt-0 max-w-none rounded-2xl bg-muted/50 p-4 sm:p-6"
          />
        </div>
      ) : (
        <>
          <ToolGuide slug={slug} />
          <Faq faq={Faqs[slug]} />
        </>
      )}
      <RelatedTools slug={slug} />
      <ToolStructuredData slug={slug} />
    </div>
  );
}
