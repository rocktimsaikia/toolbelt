import TextPage from "@/components/text-page";
import { siteConfig } from "@/constants/site";
import { generateSeo } from "@/lib/seo";
import Link from "next/link";

export const metadata = generateSeo({
  title: "Contact",
  description:
    "Report a bug, suggest a new tool, or ask a question about Toolbelt's free online developer tools.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <TextPage title="Contact">
      <p>
        Found a bug, want a new tool, or have a question about the site? Here is how to
        reach the person who builds it.
      </p>

      <h2>Bugs and tool requests</h2>
      <p>
        Open an issue on{" "}
        <a
          href={`${siteConfig.links.github}/issues`}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        . Include the tool&apos;s URL and, for bugs, a small sample input that shows the
        problem. Please remove any real tokens, passwords, or personal data from samples
        first.
      </p>

      <h2>Everything else</h2>
      <p>
        For privacy questions, partnerships, or anything that should not be public, use
        the contact details on{" "}
        <a href="https://rocktim.dev" target="_blank" rel="noopener noreferrer">
          rocktim.dev
        </a>
        .
      </p>

      <p>
        See also: <Link href="/about">About Toolbelt</Link> ·{" "}
        <Link href="/privacy">Privacy Policy</Link> ·{" "}
        <Link href="/terms">Terms of Use</Link>
      </p>
    </TextPage>
  );
}
