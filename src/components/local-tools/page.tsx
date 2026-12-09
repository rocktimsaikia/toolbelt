import ToolLayout from "@/components/tool-layout";
import ToolsHeader from "@/components/tools-header";
import { type LocalSlug, localRoute } from "@/constants/local-tools";
import { siteConfig } from "@/constants/site";
import { TOOLS } from "@/constants/tools";
import type { WebApplication, WithContext } from "schema-dts";
import Compressor from "./compressor";
import PhotoChecker from "./photo-checker";
import Redactor from "./redactor";

export default function LocalToolPage({ slug }: { slug: LocalSlug }) {
  const tool = TOOLS[slug];
  const route = localRoute(slug);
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
    <ToolLayout slug={slug}>
      <ToolsHeader tool={tool} />
      {route.engine === "redact" && (
        <Redactor detectors={route.detectors} auto={route.auto} />
      )}
      {route.engine === "compress" && <Compressor options={route.options} />}
      {route.engine === "check" && <PhotoChecker visa={route.visa} />}
      <section className="mt-12 max-w-2xl">
        <h2 className="text-xl font-semibold">How to use this tool</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          {route.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="mt-10 max-w-2xl">
        <h2 className="mb-3 text-xl font-semibold" id="file-rules">
          File requirements
        </h2>
        <table
          aria-labelledby="file-rules"
          className="w-full border-collapse text-left text-sm leading-relaxed"
        >
          <thead className="bg-muted">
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
              <tr key={label}>
                <th scope="row" className="p-3 align-top font-medium">
                  {label}
                </th>
                <td className="p-3 text-muted-foreground">{rule}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <a
          href={route.source.url}
          className="mt-3 inline-block text-sm underline underline-offset-2"
        >
          {route.source.label}
        </a>
      </section>
      <div aria-hidden="true" className="mt-12 min-h-[250px] max-w-3xl" />
      <script type="application/ld+json">
        {JSON.stringify(schema).replace(/</g, "\\u003c")}
      </script>
    </ToolLayout>
  );
}
