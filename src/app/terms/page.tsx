import TextPage from "@/components/text-page";
import { siteConfig } from "@/constants/site";
import { generateSeo } from "@/lib/seo";
import Link from "next/link";

export const metadata = generateSeo({
  title: "Terms of Use",
  description:
    "The terms for using Toolbelt's free online developer tools: free to use, provided as is, and your input stays in your browser.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <TextPage title="Terms of Use" updated="Dec 6, 2026">
      <p>
        By using Toolbelt ({siteConfig.url.replace("https://", "")}) you agree to these
        terms. If you do not agree, please do not use the site.
      </p>

      <h2>Using the tools</h2>
      <p>
        The tools are free to use for personal and commercial work, with no account
        needed. Please do not use the site in a way that disrupts it for others, such as
        automated scraping at high volume, attempts to break its security, or using it to
        break the law.
      </p>

      <h2>Your content</h2>
      <p>
        What you enter into a tool is processed in your browser and stays yours. Toolbelt
        does not receive, store, or claim any rights to it. See the{" "}
        <Link href="/privacy">Privacy Policy</Link> for details.
      </p>

      <h2>No warranty</h2>
      <p>
        The tools are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
        warranties of any kind. Outputs such as converted data, hashes, generated IDs, or
        amounts written in words may contain errors. Check any result before relying on
        it, especially for financial, legal, or security-sensitive use.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the extent the law allows, Toolbelt and its operator are not liable for any
        loss or damage arising from your use of the site or its outputs.
      </p>

      <h2>Source code and site content</h2>
      <p>
        The source code is published on{" "}
        <a href={siteConfig.links.github} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>{" "}
        under the license stated in that repository. The site&apos;s written content,
        name, and logo may not be copied to run a competing site.
      </p>

      <h2>Ads and links to other sites</h2>
      <p>
        The site may show ads and links to third-party sites. Toolbelt does not control or
        endorse them and is not responsible for their content.
      </p>

      <h2>Changes</h2>
      <p>
        Tools may be added, changed, or removed at any time. These terms may also change;
        the current version will always be on this page with its &ldquo;Last
        updated&rdquo; date.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? <Link href="/contact">Get in touch</Link>.
      </p>
    </TextPage>
  );
}
