"use client";
import Clipboard from "@/components/clipboard";
import LazyCodeEditor from "@/components/lazy-code-editor";
import PanelHeader from "@/components/panel-header";
import ToolError from "@/components/tool-error";
import {
  editorInput,
  editorOutput,
  editorPair,
  editorSecondPane,
  workbench,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import type { Codegen } from "@/constants/codegen";
import type { Tool } from "@/constants/tools";
import { generateCode } from "@/lib/codegen";
import { useEffect, useState } from "react";

// sampleOutput is generated at build time, so quicktype only loads once the input changes
type Props = { tool: Tool; codegen: Codegen; sampleOutput: string };

type CodegenError = { message: string; detail?: string };

export default function JsonCodegen({ tool, codegen, sampleOutput }: Props) {
  const [input, setInput] = useState<string>(codegen.sample);
  const [rootName, setRootName] = useState<string>(codegen.rootName);
  const [output, setOutput] = useState(sampleOutput);
  const [error, setError] = useState<CodegenError | null>(null);

  useEffect(() => {
    let isCurrent = true;

    if (!input.trim()) {
      setError(null);
      setOutput("");
      return;
    }

    if (input === codegen.sample && rootName === codegen.rootName) {
      setError(null);
      setOutput(sampleOutput);
      return;
    }

    try {
      JSON.parse(input);
    } catch (e) {
      setOutput("");
      setError({
        message: "This is not valid JSON. Check for a missing comma, quote, or bracket.",
        detail: e instanceof Error ? e.message : String(e),
      });
      return;
    }

    // Short pause so typing in a large document does not regenerate on every key
    const timer = setTimeout(() => {
      generateCode(input, rootName.trim() || codegen.rootName, codegen)
        .then((code) => {
          if (!isCurrent) return;
          setOutput(code);
          setError(null);
        })
        .catch((e) => {
          if (!isCurrent) return;
          setOutput("");
          setError({
            message: `Could not generate ${codegen.label} from this JSON.`,
            detail: e instanceof Error ? e.message : String(e),
          });
        });
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [input, rootName, codegen, sampleOutput]);

  return (
    <div className="flex flex-col">
      <ToolsHeader tool={tool} />
      <div className={`${workbench} ${editorPair}`}>
        <div className="min-w-0">
          <PanelHeader variant="editor" id="codegen-input" label="Input" format="JSON">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Root type
              <input
                value={rootName}
                onChange={(e) => setRootName(e.target.value)}
                spellCheck={false}
                className="h-11 w-36 rounded border border-border bg-background px-2 font-mono text-sm text-foreground lg:h-9"
              />
            </label>
          </PanelHeader>
          <div className={editorInput}>
            <LazyCodeEditor
              fluid
              value={input}
              onChange={setInput}
              language="json"
              placeholder="Paste your JSON here..."
              labelledBy="codegen-input"
              errorId={error ? "codegen-error" : undefined}
            />
          </div>
          {error && (
            <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3 sm:px-5">
              <ToolError
                id="codegen-error"
                message={error.message}
                detail={error.detail}
              />
            </div>
          )}
        </div>
        <div className={editorSecondPane}>
          <PanelHeader
            variant="editor"
            id="codegen-output"
            label="Output"
            format={codegen.label}
          >
            <Clipboard text={output} />
          </PanelHeader>
          <textarea
            aria-labelledby="codegen-output"
            className={editorOutput}
            wrap="off"
            value={output}
            readOnly
            spellCheck={false}
            placeholder={`${codegen.label} code will appear here…`}
          />
        </div>
      </div>
    </div>
  );
}
