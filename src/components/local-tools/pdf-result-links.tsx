import type { Slug } from "@/constants/tools";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

const bankRedaction = ["redact-bank-statement-pdf", "Redact a bank statement"] as const;
const uscis = ["compress-pdf-for-uscis", "Compress a PDF for USCIS"] as const;

const links = {
  unlocked: [bankRedaction, ["remove-pages-from-pdf", "Remove pages from a PDF"], uscis],
  trimmed: [["compress-pdf-to-500kb", "Compress a PDF to 500 KB"], uscis, bankRedaction],
} as const satisfies Record<string, ReadonlyArray<readonly [Slug, string]>>;

export default function PdfResultLinks({ kind }: { kind: keyof typeof links }) {
  return (
    <nav
      aria-label="Continue working with your PDF"
      className="mt-4 border-t border-border pt-4"
    >
      <p className="mb-2 text-sm font-semibold">Continue working with your PDF</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {links[kind].map(([slug, name]) => (
          <li key={slug}>
            <Link
              href={`/${slug}`}
              className="inline-flex items-center gap-1 text-brand underline underline-offset-4 hover:no-underline"
            >
              {name}
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
