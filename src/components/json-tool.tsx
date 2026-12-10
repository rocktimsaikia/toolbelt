"use client";
import Clipboard from "@/components/clipboard";
import LazyCodeEditor from "@/components/lazy-code-editor";
import PanelHeader from "@/components/panel-header";
import SegmentedControl from "@/components/segmented-control";
import ToolError from "@/components/tool-error";
import {
  editorInput,
  editorOutput,
  editorPair,
  editorSecondPane,
  workbench,
  workbenchStatus,
  workbenchToolbar,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import type { Tool } from "@/constants/tools";
import {
  type Indent,
  byteSize,
  describeJson,
  formatJson,
  minifyJson,
  parseJson,
} from "@/lib/json-tools.ts";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";

export type JsonMode = "format" | "validate" | "minify";

const RECORD = {
  id: 1042,
  name: "Ann Example",
  email: "ann@example.com",
  active: true,
  roles: ["admin", "editor"],
  address: { city: "Oslo", zip: "0150" },
  lastLogin: null,
};

// Each page opens on input that shows off its job: minified JSON to format, formatted
// JSON to validate or minify
const SAMPLES: Record<JsonMode, string> = {
  format: JSON.stringify(RECORD),
  validate: JSON.stringify(RECORD, null, 2),
  minify: JSON.stringify(RECORD, null, 2),
};

const OUTPUT_LABEL: Record<JsonMode, string> = {
  format: "Formatted",
  validate: "Formatted",
  minify: "Minified",
};

const bytes = (n: number) =>
  `${new Intl.NumberFormat("en").format(n)} ${n === 1 ? "byte" : "bytes"}`;

export default function JsonTool({ tool, mode }: { tool: Tool; mode: JsonMode }) {
  const [input, setInput] = useState(SAMPLES[mode]);
  const [indent, setIndent] = useState<Indent>("2");
  const [sort, setSort] = useState(false);

  // Parsing is synchronous, so everything is derived during render and the prerendered
  // HTML already shows the result for the sample
  const result = input.trim() ? parseJson(input) : null;
  const error = result?.error;
  const output =
    result && !result.error
      ? mode === "minify"
        ? minifyJson(result.value)
        : formatJson(
            result.value,
            mode === "format" ? indent : "2",
            mode === "format" && sort,
          )
      : "";

  let status = "";
  if (result && !result.error) {
    const before = byteSize(input);
    const after = byteSize(output);
    status =
      mode === "minify"
        ? `${bytes(before)} to ${bytes(after)}${before > after ? `, ${Math.round((1 - after / before) * 100)}% smaller` : ""}`
        : `Valid JSON: ${describeJson(result.value)}`;
  }

  return (
    <>
      <ToolsHeader tool={tool} />
      <div className={workbench}>
        {mode === "format" && (
          <div className={workbenchToolbar}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold">Indentation</span>
              <SegmentedControl
                label="Indentation"
                name="json-indent"
                value={indent}
                options={[
                  { value: "2", label: "2 spaces" },
                  { value: "4", label: "4 spaces" },
                  { value: "tab", label: "Tabs" },
                ]}
                onChange={setIndent}
              />
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium lg:min-h-9">
              <input
                type="checkbox"
                checked={sort}
                onChange={(event) => setSort(event.target.checked)}
                className="size-4 cursor-pointer"
              />
              Sort keys A to Z
            </label>
          </div>
        )}
        <div className={editorPair}>
          <div className="min-w-0">
            <PanelHeader variant="editor" id="json-input" label="Input" format="JSON" />
            <div className={editorInput}>
              <LazyCodeEditor
                value={input}
                onChange={setInput}
                language="json"
                placeholder="Paste your JSON here..."
                labelledBy="json-input"
                errorId={error ? "json-error" : undefined}
                fluid
              />
            </div>
            {error && (
              <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3 sm:px-5">
                <ToolError
                  id="json-error"
                  message={error.message}
                  detail={`Line ${error.line}, column ${error.column}

${error.excerpt}`}
                  preformatted
                />
              </div>
            )}
          </div>
          <div className={editorSecondPane}>
            <PanelHeader
              variant="editor"
              id="json-output"
              label={`${OUTPUT_LABEL[mode]} JSON`}
            >
              <Clipboard text={output} />
            </PanelHeader>
            <textarea
              aria-labelledby="json-output"
              className={editorOutput}
              value={output}
              readOnly
              spellCheck={false}
              wrap="off"
              placeholder="The result will appear here…"
            />
          </div>
        </div>
        {!error && (
          <div className={workbenchStatus}>
            <p aria-live="polite" className="flex min-h-5 items-center gap-1.5 text-sm">
              {status && mode !== "minify" && (
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-success"
                  strokeWidth={2}
                />
              )}
              <span
                className={
                  !status || mode === "minify" ? "text-muted-foreground" : "text-success"
                }
              >
                {status || "Paste JSON to see the result."}
              </span>
            </p>
            {result?.warnings && result.warnings.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                {result.warnings.slice(0, 3).map((warning) => (
                  <li key={warning}>
                    <span className="font-medium text-foreground">Note:</span> {warning}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </>
  );
}
