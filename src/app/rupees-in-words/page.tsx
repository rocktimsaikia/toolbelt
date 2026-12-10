"use client";
import Clipboard from "@/components/clipboard";
import PanelHeader from "@/components/panel-header";
import ToolError, { errorProps } from "@/components/tool-error";
import {
  analysisColumns,
  analysisResult,
  workbench,
  workbenchBody,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import { TOOLS } from "@/constants/tools";
import { type RupeeAmount, rupeesInWords } from "@/lib/rupees.ts";
import { useState } from "react";

const ROWS: { key: keyof RupeeAmount; label: string; lang?: string }[] = [
  { key: "words", label: "In words" },
  { key: "figures", label: "In figures" },
  { key: "hindi", label: "In Hindi", lang: "hi" },
  { key: "international", label: "In millions (international)" },
  { key: "short", label: "Short form" },
];

function convert(input: string): { amount?: RupeeAmount; error?: string } {
  if (!input.trim()) return {};
  try {
    return { amount: rupeesInWords(input) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export default function RupeesInWords() {
  const [input, setInput] = useState("12,50,000.75");
  // Synchronous, so the prerendered HTML already has the result for the default amount
  const { amount, error } = convert(input);

  return (
    <div className="min-w-0">
      <ToolsHeader tool={TOOLS["rupees-in-words"]} />
      <div className={`${workbench} ${analysisColumns}`}>
        <div className={workbenchBody}>
          <PanelHeader htmlFor="amount" label="Amount in rupees" />
          <input
            id="amount"
            {...errorProps("amount-error", !!error)}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className="w-full rounded border border-border p-3 font-mono text-lg dark:bg-input/30"
            value={input}
            placeholder="12,50,000.75"
            onChange={(e) => setInput(e.target.value)}
          />
          {error && <ToolError id="amount-error" message={error} />}
        </div>

        <div className={analysisResult}>
          {amount ? (
            <dl className="flex flex-col gap-4">
              {ROWS.map(({ key, label, lang }) => {
                const value = amount[key];
                if (!value) return null;
                return (
                  <div key={key}>
                    {/* Same row as PanelHeader, kept as dt/dd for the label-value list */}
                    <div className="mb-2 flex min-h-11 items-end justify-between gap-2 lg:min-h-9">
                      <dt className="text-base font-semibold lg:text-lg">{label}</dt>
                      <Clipboard text={value} />
                    </div>
                    <dd
                      lang={lang}
                      className={`rounded border border-border bg-muted p-3 text-foreground ${lang ? "text-base" : "font-mono text-sm"}`}
                    >
                      {value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              The amount in words appears here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
