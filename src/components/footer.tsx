import Link from "next/link";

const PAGES = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function Footer() {
  const linkClass = "font-medium text-foreground hover:underline underline-offset-4";
  return (
    <footer className="row-start-3 flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <nav aria-label="Site">
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {PAGES.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="inline-flex min-h-11 items-center hover:text-foreground"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p>
        <a
          href="https://github.com/rocktimsaikia/toolbelt"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Source on GitHub
        </a>
        <span aria-hidden="true"> · </span>
        Built by{" "}
        <a
          href="https://rocktim.dev"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          @rocktimsaikia
        </a>
      </p>
    </footer>
  );
}
