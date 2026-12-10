"use client";
import Clipboard from "@/components/clipboard";
import LazyCodeEditor from "@/components/lazy-code-editor";
import PanelHeader from "@/components/panel-header";
import SegmentedControl from "@/components/segmented-control";
import ToolError from "@/components/tool-error";
import { workbench } from "@/components/tool-workbench";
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
import clsx from "clsx";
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

export default function JsonTool({
  tool,
  mode,
  workbenchLayout,
}: { tool: Tool; mode: JsonMode; workbenchLayout?: boolean }) {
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

  const editorHeight = "h-[min(37svh,16rem)] min-h-48 lg:h-[27rem]";
  const paneHeader =
    "flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-4 py-2 sm:px-5";
  const diagnostics = (
    <>
      <p
        aria-live="polite"
        className={clsx(
          "flex min-h-5 items-center gap-1.5 text-sm",
          !workbenchLayout && "mt-2",
        )}
      >
        {status && mode !== "minify" && (
          <CheckCircle2
            aria-hidden="true"
            className="size-4 shrink-0 text-success"
            strokeWidth={2}
          />
        )}
        <span className={mode === "minify" ? "text-muted-foreground" : "text-success"}>
          {status}
        </span>
      </p>
      {/* Valid JSON can still contain values that change during formatting. */}
      {result?.warnings && result.warnings.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
          {result.warnings.slice(0, 3).map((warning) => (
            <li key={warning}>
              <span className="font-medium text-foreground">Note:</span> {warning}
            </li>
          ))}
        </ul>
      )}
    </>
  );
  const inputError = error && (
    <ToolError
      id="json-error"
      message={error.message}
      detail={`Line ${error.line}, column ${error.column}

${error.excerpt}`}
      preformatted
    />
  );

  return (
    <div>
      {!workbenchLayout && <ToolsHeader tool={tool} />}
      <div className={workbenchLayout ? workbench : undefined}>
        {mode === "format" && (
          <div
            className={clsx(
              "flex flex-wrap items-center gap-x-6 gap-y-3",
              workbenchLayout
                ? "justify-between border-b border-border bg-muted/65 px-4 py-3 sm:px-5"
                : "mb-6",
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              {workbenchLayout && (
                <span className="text-sm font-semibold">Indentation</span>
              )}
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
        <div
          className={
            workbenchLayout
              ? "grid min-w-0 lg:grid-cols-2"
              : "flex flex-col space-y-4 lg:flex-row lg:gap-x-6 lg:space-y-0"
          }
        >
          <div
            className={workbenchLayout ? "min-w-0" : "flex w-full flex-col lg:w-[529px]"}
          >
            {workbenchLayout ? (
              <div className={paneHeader}>
                <p id="json-input" className="text-sm font-semibold">
                  Input{" "}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    JSON
                  </span>
                </p>
              </div>
            ) : (
              <PanelHeader id="json-input" label="Input" format="JSON" />
            )}
            <div
              className={
                workbenchLayout
                  ? `${editorHeight} min-w-0 overflow-hidden [&>div:first-child]:h-full [&>div:first-child]:w-full`
                  : undefined
              }
            >
              <LazyCodeEditor
                value={input}
                onChange={setInput}
                language="json"
                placeholder="Paste your JSON here..."
                labelledBy="json-input"
                errorId={error ? "json-error" : undefined}
                fluid={workbenchLayout}
              />
            </div>
            {workbenchLayout && inputError ? (
              <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3 sm:px-5">
                {inputError}
              </div>
            ) : (
              inputError
            )}
          </div>
          <div
            className={
              workbenchLayout
                ? "min-w-0 border-t border-border lg:border-l lg:border-t-0"
                : "flex w-full flex-col lg:w-[529px]"
            }
          >
            {workbenchLayout ? (
              <div className={paneHeader}>
                <p id="json-output" className="text-sm font-semibold">
                  Formatted JSON
                </p>
                <Clipboard text={output} />
              </div>
            ) : (
              <PanelHeader id="json-output" label={OUTPUT_LABEL[mode]}>
                <Clipboard text={output} />
              </PanelHeader>
            )}
            <textarea
              aria-labelledby="json-output"
              className={
                workbenchLayout
                  ? `${editorHeight} block w-full resize-none overflow-auto bg-muted/35 p-4 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-offset-[-2px]`
                  : "h-[380px] w-full cursor-default rounded border border-border bg-muted p-3 font-mono text-sm text-foreground lg:h-[485px]"
              }
              value={output}
              readOnly
              spellCheck={false}
              wrap={workbenchLayout ? "off" : undefined}
              placeholder="The result will appear here…"
            />
            {!workbenchLayout && diagnostics}
          </div>
        </div>
        {workbenchLayout && !error && (
          <div className="min-h-12 border-t border-border bg-muted/45 px-4 py-3 sm:px-5">
            {status ? (
              diagnostics
            ) : (
              <p className="text-sm text-muted-foreground">Paste JSON to format it.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
