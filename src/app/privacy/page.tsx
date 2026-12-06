import TextPage from "@/components/text-page";
import { siteConfig } from "@/constants/site";
import { generateSeo } from "@/lib/seo";
import Link from "next/link";

export const metadata = generateSeo({
  title: "Privacy Policy",
  description:
    "How Toolbelt handles your data: tool input stays in your browser, plus what our hosting, analytics, and advertising partners collect.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy Policy" updated="Dec 6, 2026">
      <p>
        Toolbelt ({siteConfig.url.replace("https://", "")}) is a set of free developer
        tools run by Rocktim Saikia. This page explains what data is collected when you
        use the site, who collects it, and the choices you have.
      </p>

      <h2>What you paste into the tools</h2>
      <p>
        Every tool runs in your browser. Text, JSON, tokens, files, and other input you
        enter are processed on your device and are never sent to or stored on our servers.
        Closing the tab discards them.
      </p>
      <p>
        One exception by design: <Link href="/whats-my-ip">What&apos;s My IP</Link> shows
        the IP address your browser connects from, which our server reads from the request
        to display it back to you. Toolbelt does not store it.
      </p>

      <h2>Hosting</h2>
      <p>
        The site is served by Cloudflare. Like any web host, Cloudflare processes each
        request, including your IP address, browser user agent, and the page you asked
        for, to deliver the page and protect the site from abuse. See{" "}
        <a
          href="https://www.cloudflare.com/privacypolicy/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Cloudflare&apos;s privacy policy
        </a>
        .
      </p>

      <h2>Analytics</h2>
      <p>
        We use Google Analytics to understand which tools people use and how they find the
        site. It sets cookies and collects information such as pages visited, approximate
        location, device and browser type, and how you arrived. It does not see what you
        paste into the tools. Learn{" "}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          target="_blank"
          rel="noopener noreferrer"
        >
          how Google uses data from sites that use its services
        </a>
        , or opt out with the{" "}
        <a
          href="https://tools.google.com/dlpage/gaoptout"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Analytics opt-out browser add-on
        </a>
        .
      </p>

      <h2>Advertising</h2>
      <p>
        To keep the tools free, Toolbelt may show ads served by Google AdSense. When it
        does:
      </p>
      <ul>
        <li>
          Third-party vendors, including Google, use cookies to serve ads based on your
          previous visits to this and other websites.
        </li>
        <li>
          Google&apos;s use of advertising cookies enables it and its partners to serve
          ads to you based on your visits to this site and other sites on the internet.
        </li>
        <li>
          You can turn off personalized ads in{" "}
          <a
            href="https://myadcenter.google.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google My Ad Center
          </a>
          , and opt out of other vendors&apos; personalized ads at{" "}
          <a href="https://www.aboutads.info/" target="_blank" rel="noopener noreferrer">
            aboutads.info
          </a>
          .
        </li>
      </ul>
      <p>
        When ads are shown, visitors in the European Economic Area, the UK, and
        Switzerland will be asked for consent before cookies are used for them.
      </p>

      <h2>Data stored in your browser</h2>
      <p>
        Toolbelt saves your light or dark theme choice in your browser&apos;s local
        storage. It never leaves your device, and clearing your site data removes it.
      </p>

      <h2>Links to other sites</h2>
      <p>
        Pages link to sites such as GitHub and Buy Me a Coffee. Their own privacy policies
        apply once you leave Toolbelt.
      </p>

      <h2>Children</h2>
      <p>
        Toolbelt is a tool site for developers and is not directed at children under 13.
        We do not knowingly collect personal information from children.
      </p>

      <h2>Your choices</h2>
      <p>
        Toolbelt has no accounts and keeps no personal profile of you. You can block or
        delete cookies in your browser settings and use the opt-out links above. For
        anything else about your data, <Link href="/contact">get in touch</Link>.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If this policy changes, the new version will be posted here with a new &ldquo;Last
        updated&rdquo; date.
      </p>
    </TextPage>
  );
}
