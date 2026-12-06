import TextPage from "@/components/text-page";
import { siteConfig } from "@/constants/site";
import { tools } from "@/constants/tools";
import { generateSeo } from "@/lib/seo";
import Link from "next/link";

export const metadata = generateSeo({
  title: "About Toolbelt",
  description:
    "Toolbelt is a free collection of developer tools that run in your browser, built by Rocktim Saikia. No sign-up, and your input never leaves your device.",
  path: "/about",
});

const toolCount = tools.filter((tool) => !("hide" in tool)).length;

export default function AboutPage() {
  return (
    <TextPage title="About Toolbelt">
      <p>
        Toolbelt is a collection of {toolCount} free tools for the small, repetitive jobs
        of software work: formatting JSON, converting between data formats, decoding
        tokens, generating IDs and hashes, reading cron schedules, and cleaning up text.
      </p>

      <h2>Why it exists</h2>
      <p>
        Many online tool sites are slow, covered in pop-ups, or quietly send what you
        paste to a server. That is a problem when the input is an API response, a JWT, or
        a database connection string. Toolbelt was built to be the opposite: fast pages,
        no sign-up, and every tool running entirely in your browser.
      </p>

      <h2>How the tools work</h2>
      <ul>
        <li>
          <strong>Local processing.</strong> Your input is handled by code running on your
          device and is never uploaded. You can check this in your browser&apos;s network
          tab.
        </li>
        <li>
          <strong>Explained, not just converted.</strong> Each tool page includes a guide
          and answers to common questions, so you can understand the result, not only copy
          it.
        </li>
        <li>
          <strong>Source available.</strong> The code is public on{" "}
          <a href={siteConfig.links.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          .
        </li>
      </ul>

      <h2>Who makes it</h2>
      <p>
        Toolbelt is built and maintained by{" "}
        <a href="https://rocktim.dev" target="_blank" rel="noopener noreferrer">
          Rocktim Saikia
        </a>
        , a software developer. Ideas for new tools and bug reports are welcome on the{" "}
        <Link href="/contact">contact page</Link>.
      </p>

      <h2>Keeping it free</h2>
      <p>
        The tools are free and will stay free. The site may show ads to cover its costs,
        and you can also <Link href="/support">support development</Link> directly.
      </p>

      <p>
        <Link href="/">Browse all tools</Link>
      </p>
    </TextPage>
  );
}
