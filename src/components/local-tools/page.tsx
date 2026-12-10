import ToolLayout from "@/components/tool-layout";
import ToolsHeader from "@/components/tools-header";
import { type LocalSlug, localRoute } from "@/constants/local-tools";
import { siteConfig } from "@/constants/site";
import { TOOLS } from "@/constants/tools";
import { ArrowUpRight } from "lucide-react";
import type { WebApplication, WithContext } from "schema-dts";
import Compressor from "./compressor";
import PhotoChecker from "./photo-checker";
import Redactor from "./redactor";

export default function LocalToolPage({
  slug,
  children,
}: { slug: LocalSlug; children?: React.ReactNode }) {
  const tool = TOOLS[slug];
  const route = localRoute(slug);
  const editsPdf = route.engine === "unlock" || route.engine === "trim";
  const schema: WithContext<WebApplication> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    description: tool.seoDescription,
    url: `${siteConfig.url}/${slug}`,
    operatingSystem: "Any",
    applicationCategory: "UtilitiesApplication",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  };

  return (
    <ToolLayout slug={slug} variant="standard" className="max-w-6xl px-0 sm:px-4">
      <ToolsHeader
        tool={tool}
        trust={
          editsPdf
            ? "100% Local Processing — Files & Passwords Never Leave Your Device."
            : "100% Local Processing — Files Never Leave Your Device."
        }
      />
      {route.engine === "redact" && (
        <Redactor detectors={route.detectors} auto={route.auto} />
      )}
      {route.engine === "compress" && <Compressor options={route.options} />}
      {route.engine === "check" && <PhotoChecker visa={route.visa} />}
      {children}
      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <section className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight">How to use this tool</h2>
          <ol className="mt-4 list-decimal space-y-4 pl-6 text-sm leading-relaxed text-muted-foreground marker:font-mono marker:font-semibold marker:text-brand">
            {route.steps.map((step) => (
              <li key={step} className="pl-2">
                {step}
              </li>
            ))}
          </ol>
        </section>
        <section className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 className="mb-3 text-xl font-semibold tracking-tight" id="file-rules">
            File requirements
          </h2>
          <table
            aria-labelledby="file-rules"
            className="w-full border-collapse text-left text-sm leading-relaxed"
          >
            <thead className="sr-only">
              <tr>
                <th scope="col" className="p-3">
                  Check
                </th>
                <th scope="col" className="p-3">
                  Requirement or guidance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {route.rules.map(([label, rule]) => (
                <tr key={label} className="border-t border-border">
                  <th scope="row" className="py-2.5 pr-3 align-top font-medium sm:w-1/3">
                    {label}
                  </th>
                  <td className="py-2.5 text-muted-foreground">{rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {route.source && (
            <a
              href={route.source.url}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand underline underline-offset-4 hover:no-underline"
            >
              {route.source.label}
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </section>
      </div>
      <div aria-hidden="true" className="mt-12 min-h-[250px] max-w-3xl" />
      <script type="application/ld+json">
        {JSON.stringify(schema).replace(/</g, "\\u003c")}
      </script>
    </ToolLayout>
  );
}
