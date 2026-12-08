import Faq from "@/components/faq";
import ToolDirectory from "@/components/tool-directory";
import { HOME_PAGE_FAQ } from "@/constants/faq";
import { type Tool, tools } from "@/constants/tools";
import { generateSeo } from "@/lib/seo";
import type { Metadata } from "next";

const visibleTools = tools.filter((tool: Tool) => !tool.hide);

const title = "Toolbelt - Free Online Developer Tools, No Sign-up";
const seo = generateSeo({ path: "/" });

export const metadata: Metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function Home() {
  return (
    <div className="max-w-7xl w-full mx-auto px-4">
      <header className="pt-6 pb-10">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          {visibleTools.length} tools · free · no sign-up
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-[-0.04em] leading-[1.22] text-foreground sm:text-6xl">
          Developer tools that{" "}
          {/* inline-block with tight leading: the box hugs the letters instead of the whole line, so it never meets the lines above and below */}
          <span className="inline-block whitespace-nowrap rounded-lg bg-brand px-2 pb-[0.06em] leading-[1.05] text-brand-foreground">
            never upload
          </span>{" "}
          what you paste.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Converters, encoders, text cleanup, and generators. What you paste is processed
          in your browser, so tokens, keys, and API responses stay on your device.
        </p>
      </header>

      <ToolDirectory tools={visibleTools} />

      <section className="mb-16">
        <Faq faq={HOME_PAGE_FAQ} />
      </section>
    </div>
  );
}
