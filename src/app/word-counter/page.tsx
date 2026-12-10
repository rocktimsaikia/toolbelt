"use client";
import ToolWorkbenchHeader, {
  workbench,
  workbenchColumns,
  workbenchSidebar,
} from "@/components/tool-workbench";
import { TOOLS } from "@/constants/tools";
import { useState } from "react";

function analyzeText(text: string) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return {
    words,
    sentences: (text.match(/[.!?]+/g) ?? []).length,
    charactersWithSpaces: text.length,
    charactersWithoutSpaces: text.replace(/\s/g, "").length,
    paragraphs: text.split(/\n\n+/).filter((paragraph) => paragraph.trim()).length,
    readingTime: `${Math.floor(words / 200)}m ${Math.round(((words % 200) / 200) * 60)}s`,
  };
}

export default function WordCounter() {
  const [inputText, setInputText] = useState("");
  const stats = analyzeText(inputText);
  const secondaryStats = [
    ["Characters with spaces", stats.charactersWithSpaces],
    ["Characters without spaces", stats.charactersWithoutSpaces],
    ["Sentences", stats.sentences],
    ["Paragraphs", stats.paragraphs],
  ] as const;

  return (
    <div>
      <ToolWorkbenchHeader tool={TOOLS["word-counter"]} />
      <section aria-label="Word counter" className={`${workbench} ${workbenchColumns}`}>
        <div className="min-w-0 p-4 sm:p-6">
          <label htmlFor="word-counter-text" className="mb-3 block text-sm font-semibold">
            Text
          </label>
          <textarea
            id="word-counter-text"
            className="block h-[min(39svh,18rem)] min-h-44 w-full resize-none overflow-auto rounded-xl border border-border bg-background p-4 text-base leading-relaxed text-foreground lg:h-[min(49svh,26rem)] lg:min-h-88"
            value={inputText}
            spellCheck={false}
            placeholder="Paste or type your text…"
            onChange={(event) => setInputText(event.target.value)}
          />
        </div>
        <div className={workbenchSidebar}>
          <h2 className="mb-4 text-sm font-semibold">Text stats</h2>
          <dl>
            <div className="grid grid-cols-2 gap-3 border-b border-border pb-5">
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">Words</dt>
                <dd className="mt-2 break-words font-mono text-3xl font-semibold leading-none tracking-tighter text-brand tabular-nums sm:text-4xl">
                  {stats.words.toLocaleString("en")}
                </dd>
              </div>
              <div className="min-w-0 border-l border-border pl-3">
                <dt className="text-xs font-medium text-muted-foreground">
                  Reading time
                </dt>
                <dd className="mt-2 break-words font-mono text-lg font-semibold tracking-tight tabular-nums">
                  {stats.readingTime}
                </dd>
              </div>
            </div>
            <div className="divide-y divide-border">
              {secondaryStats.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-3 py-3"
                >
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                    {value.toLocaleString("en")}
                  </dd>
                </div>
              ))}
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
