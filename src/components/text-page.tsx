// Shared shell for the plain prose pages (about, contact, privacy, terms). Styles the
// h2, p, ul, and links inside it, since the project has no typography plugin.
export default function TextPage({
  title,
  updated,
  children,
}: Readonly<{ title: string; updated?: string; children: React.ReactNode }>) {
  return (
    <article className="w-full max-w-2xl py-8 text-sm leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-2 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
      {updated && <p className="!mt-2">Last updated: {updated}</p>}
      {children}
    </article>
  );
}
