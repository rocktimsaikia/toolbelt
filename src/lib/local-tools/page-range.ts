export function parsePageRange(value: string, total: number) {
  const pages = new Set<number>();
  if (!value.trim()) return pages;
  for (const part of value.split(",")) {
    const match = part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!match) return undefined;
    const first = Number(match[1]);
    const last = Number(match[2] ?? match[1]);
    if (first < 1 || first > last || last > total) return undefined;
    for (let page = first; page <= last; page++) pages.add(page);
  }
  return pages;
}

export function formatPageRange(pages: ReadonlySet<number>) {
  const sorted = [...pages].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let index = 0; index < sorted.length; index++) {
    const first = sorted[index];
    while (sorted[index + 1] === sorted[index] + 1) index++;
    const last = sorted[index];
    parts.push(first === last ? String(first) : `${first}-${last}`);
  }
  return parts.join(", ");
}
