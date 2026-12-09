import ToolCard from "@/components/tool-card";
import { codegenSlugs } from "@/constants/codegen";
import { type Slug, TOOLS, tools } from "@/constants/tools";
import Link from "next/link";

const MIN_LINKS = 6;
// Big groups (13 data-format tools) would otherwise list a dozen links on every page
const MAX_LINKS = 8;

// Complementary cross-links surfaced first so closely related tools reinforce each other
const COMPLEMENTARY_TOOLS: Partial<Record<Slug, Slug[]>> = {
  "redact-bank-statement-pdf": [
    "compress-pdf-to-500kb",
    "unlock-bank-statement-pdf",
    "remove-pages-from-pdf",
    "redact-tax-return-pdf",
  ],
  "remove-password-from-pdf": [
    "unlock-bank-statement-pdf",
    "remove-pages-from-pdf",
    "compress-pdf-for-uscis",
  ],
  "unlock-bank-statement-pdf": [
    "redact-bank-statement-pdf",
    "remove-password-from-pdf",
    "remove-pages-from-pdf",
  ],
  "remove-pages-from-pdf": [
    "compress-pdf-to-500kb",
    "compress-pdf-for-uscis",
    "redact-bank-statement-pdf",
  ],
  "compress-pdf-to-500kb": ["redact-bank-statement-pdf", "compress-pdf-to-200kb"],
  "compress-pdf-to-200kb": ["compress-pdf-to-500kb", "compress-pdf-for-ucas"],
  "redact-ssn-from-pdf": ["redact-tax-return-pdf", "redact-bank-statement-pdf"],
  "redact-tax-return-pdf": ["redact-ssn-from-pdf", "redact-bank-statement-pdf"],
  "redact-contract-pdf": ["redact-ssn-from-pdf", "compress-pdf-to-500kb"],
  "compress-pdf-for-uscis": [
    "remove-password-from-pdf",
    "compress-us-visa-photo-240kb",
    "compress-pdf-to-500kb",
  ],
  "compress-pdf-for-ucas": ["compress-pdf-for-uscis", "compress-pdf-to-500kb"],
  "compress-us-visa-photo-240kb": ["compress-image-to-100kb", "compress-pdf-for-uscis"],
  "compress-image-to-100kb": ["compress-us-visa-photo-240kb"],
  "uk-passport-photo-checker": ["uk-visa-photo-checker"],
  "uk-visa-photo-checker": ["uk-passport-photo-checker"],
  "unix-timestamp-converter": ["epoch-converter", "cron-expression-generator"],
  "epoch-converter": ["unix-timestamp-converter", "cron-expression-generator"],
  "cron-expression-generator": ["unix-timestamp-converter", "epoch-converter"],
  "json-formatter": ["json-validator", "json-minifier", "json-to-ts", "json-to-yaml"],
  "json-validator": ["json-formatter", "json-minifier", "json-to-ts"],
  "json-minifier": ["json-formatter", "json-validator"],
  "uuid-generator": ["guid-generator", "password-generator", "hash-generator"],
  "guid-generator": ["uuid-generator", "password-generator"],
  "hash-generator": [
    "md5-generator",
    "sha1-generator",
    "sha256-generator",
    "sha512-generator",
  ],
  "md5-generator": ["hash-generator", "sha256-generator", "sha1-generator"],
  "sha1-generator": ["hash-generator", "sha256-generator", "md5-generator"],
  "sha256-generator": ["hash-generator", "sha512-generator", "md5-generator"],
  "sha512-generator": ["hash-generator", "sha256-generator"],
  "url-encoder-decoder": ["url-parser", "base64-converter", "html-escape"],
  "url-parser": ["url-encoder-decoder", "database-url-parser", "jwt-decoder"],
  "numbers-to-words": ["rupees-in-words"],
  "rupees-in-words": ["numbers-to-words"],
  "json-to-ts": ["json-to-zod", ...codegenSlugs.filter((s) => s !== "json-to-zod")],
  // Each language page links the TypeScript page and its sibling languages
  ...Object.fromEntries(
    codegenSlugs.map((slug) => [
      slug,
      ["json-to-ts", ...codegenSlugs.filter((s) => s !== slug), "json-validator"],
    ]),
  ),
};

export default function RelatedTools({ slug }: { slug: Slug }) {
  const { category } = TOOLS[slug];
  const others = tools.filter((tool) => tool.slug !== slug && !("hide" in tool));
  const preferredSlugs = new Set(COMPLEMENTARY_TOOLS[slug] ?? []);
  const preferred = (COMPLEMENTARY_TOOLS[slug] ?? [])
    .map((s) => others.find((t) => t.slug === s))
    .filter((t): t is (typeof others)[number] => Boolean(t));
  const sameCategory = others.filter(
    (tool) => tool.category === category && !preferredSlugs.has(tool.slug),
  );
  const rest = others.filter(
    (tool) => tool.category !== category && !preferredSlugs.has(tool.slug),
  );
  const related = [...preferred, ...sameCategory, ...rest].slice(
    0,
    Math.min(Math.max(preferred.length + sameCategory.length, MIN_LINKS), MAX_LINKS),
  );

  return (
    <nav aria-labelledby="related-tools" className="mt-16 w-full max-w-2xl">
      <h2 id="related-tools" className="mb-3 text-xl font-semibold text-foreground">
        Related tools
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {related.map((tool) => (
          <li key={tool.slug}>
            <ToolCard tool={tool} />
          </li>
        ))}
      </ul>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center text-sm text-muted-foreground"
      >
        All tools
      </Link>
    </nav>
  );
}
