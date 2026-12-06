import DataFormatConverter from "@/components/data-format-converter";
import JsonCodegen from "@/components/json-codegen";
import ToolLayout, { toolMetadata } from "@/components/tool-layout";
import { CODEGEN, type CodegenSlug, codegenSlugs } from "@/constants/codegen";
import {
  CONVERSIONS,
  type ConversionSlug,
  conversionSlugs,
} from "@/constants/conversions";
import { TOOLS } from "@/constants/tools";
import { generateCode } from "@/lib/codegen";

// One page per conversion in CONVERSIONS and per language in CODEGEN. Static routes like
// /json-to-ts take precedence over this segment, and anything not listed is a 404.
export const dynamicParams = false;

type Pair = ConversionSlug | CodegenSlug;

export function generateStaticParams() {
  return [...conversionSlugs, ...codegenSlugs].map((pair) => ({ pair }));
}

type Props = { params: Promise<{ pair: Pair }> };

export async function generateMetadata({ params }: Props) {
  const { pair } = await params;
  return toolMetadata(pair);
}

export default async function Page({ params }: Props) {
  const { pair } = await params;

  if (pair in CODEGEN) {
    const slug = pair as CodegenSlug;
    const codegen = CODEGEN[slug];
    // Built into the HTML, so the page loads with code showing and crawlers see it
    const sampleOutput = await generateCode(codegen.sample, codegen.rootName, codegen);
    return (
      <ToolLayout slug={slug}>
        <JsonCodegen
          key={slug}
          tool={TOOLS[slug]}
          codegen={codegen}
          sampleOutput={sampleOutput}
        />
      </ToolLayout>
    );
  }

  const { from, to, sample } = CONVERSIONS[pair as ConversionSlug];
  return (
    <ToolLayout slug={pair}>
      {/* key: a new pair is a new tool, so state starts fresh (or from the carry) */}
      <DataFormatConverter
        key={pair}
        tool={TOOLS[pair]}
        from={from}
        to={to}
        sample={sample}
        swapHref={`/${to}-to-${from}`}
      />
    </ToolLayout>
  );
}
