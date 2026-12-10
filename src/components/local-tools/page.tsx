import ToolLayout from "@/components/tool-layout";
import ToolsHeader from "@/components/tools-header";
import { type LocalSlug, localRoute } from "@/constants/local-tools";
import { siteConfig } from "@/constants/site";
import { TOOLS } from "@/constants/tools";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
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
  const pdf =
    route.engine !== "check" &&
    !(route.engine === "compress" && route.options.kind !== "pdf");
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
    <ToolLayout
      slug={slug}
      variant="standard"
      className={pdf ? "max-w-6xl px-0 sm:px-4" : undefined}
    >
      {pdf ? (
        <header className="mx-auto mb-8 max-w-3xl text-center sm:mb-10 sm:pt-5">
          <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-brand/20 bg-brand/7 px-3 py-1.5 text-left text-xs font-medium text-brand">
            <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              {editsPdf
                ? "100% Local Processing — Files & Passwords Never Leave Your Device."
                : "100% Local Processing — Files Never Leave Your Device."}
            </span>
          </div>
          <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-5xl lg:text-6xl">
            {tool.name}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground sm:text-lg">
            {tool.description}
          </p>
        </header>
      ) : (
        <ToolsHeader
          tool={tool}
          trust="100% Local Processing — Files Never Leave Your Device."
        />
      )}
      {route.engine === "redact" && (
        <Redactor detectors={route.detectors} auto={route.auto} />
      )}
      {route.engine === "compress" && <Compressor options={route.options} />}
      {route.engine === "check" && <PhotoChecker visa={route.visa} />}
      {children}
      <div
        className={
          pdf
            ? "mt-12 grid items-start gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12"
            : "mt-12 space-y-10"
        }
      >
        <section className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight">How to use this tool</h2>
          <ol
            className={
              pdf
                ? "mt-4 list-decimal space-y-4 pl-6 text-sm leading-relaxed text-muted-foreground marker:font-mono marker:font-semibold marker:text-brand"
                : "mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground"
            }
          >
            {route.steps.map((step) => (
              <li key={step} className={pdf ? "pl-2" : undefined}>
                {step}
              </li>
            ))}
          </ol>
        </section>
        <section
          className={
            pdf
              ? "min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5"
              : "max-w-2xl"
          }
        >
          <h2 className="mb-3 text-xl font-semibold tracking-tight" id="file-rules">
            File requirements
          </h2>
          <table
            aria-labelledby="file-rules"
            className="w-full border-collapse text-left text-sm leading-relaxed"
          >
            <thead className={pdf ? "sr-only" : "bg-muted"}>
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
                <tr key={label} className={pdf ? "border-t border-border" : undefined}>
                  <th
                    scope="row"
                    className={
                      pdf
                        ? "py-2.5 pr-3 align-top font-medium sm:w-1/3"
                        : "p-3 align-top font-medium"
                    }
                  >
                    {label}
                  </th>
                  <td
                    className={
                      pdf ? "py-2.5 text-muted-foreground" : "p-3 text-muted-foreground"
                    }
                  >
                    {rule}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {route.source && (
            <a
              href={route.source.url}
              className={
                pdf
                  ? "mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand underline underline-offset-4 hover:no-underline"
                  : "mt-3 inline-block text-sm underline underline-offset-2"
              }
            >
              {route.source.label}
              {pdf && <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />}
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
