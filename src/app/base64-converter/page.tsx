"use client";
import Clipboard from "@/components/clipboard";
import PanelHeader from "@/components/panel-header";
import SegmentedControl from "@/components/segmented-control";
import ToolError, { errorProps } from "@/components/tool-error";
import {
  editorPair,
  editorSecondPane,
  textPane,
  textResultPane,
  workbench,
  workbenchToolbar,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import { TOOLS } from "@/constants/tools";
import { useState } from "react";

// btoa/atob only handle Latin-1, so go through UTF-8 bytes to support emoji and any script
function encodeBase64(text: string) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decodeBase64(base64: string) {
  // Accept the URL-safe alphabet (- and _), line breaks, and missing padding too
  const normalized = base64.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const bad = normalized.match(/[^A-Za-z0-9+/=]/)?.[0];
  if (bad) throw new Error(`Contains "${bad}", which isn't a Base64 character.`);
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error(
      "This isn't complete Base64. It may be cut off or have a stray = in the middle.",
    );
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(
      "This decodes to binary data, such as an image or file, not readable text.",
    );
  }
}

// Prefilled so the page opens on a working result; the emoji shows UTF-8 support
const SAMPLE = "Hello, Toolbelt! 👋";

export default function Base64Converter() {
  const [inputString, setInputString] = useState(SAMPLE);
  const [encode, setEncode] = useState(true);
  let outputString = "";
  let error = "";
  try {
    outputString = encode ? encodeBase64(inputString) : decodeBase64(inputString);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : String(cause);
  }

  function handleConversionSwitch() {
    // Keep the input when there is no output to carry over, such as after an error
    if (outputString) setInputString(outputString);
    setEncode(!encode);
  }

  return (
    <div>
      <ToolsHeader tool={TOOLS["base64-converter"]} />
      <div className={workbench}>
        <div className={workbenchToolbar}>
          <SegmentedControl
            label="Direction"
            name="base64-direction"
            value={encode ? "encode" : "decode"}
            options={[
              { value: "encode", label: "Encode" },
              { value: "decode", label: "Decode" },
            ]}
            onChange={(value) => {
              if ((value === "encode") !== encode) handleConversionSwitch();
            }}
          />
        </div>
        <div className={editorPair}>
          <div className="min-w-0">
            <PanelHeader
              variant="editor"
              htmlFor="base64-input"
              label="Input"
              format={encode ? "Text" : "Base64"}
            />
            <textarea
              id="base64-input"
              {...errorProps("base64-error", !!error)}
              className={textPane}
              value={inputString}
              spellCheck={false}
              placeholder="Type your text here…"
              onChange={(e) => setInputString(e.target.value)}
            />
            {error && (
              <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3">
                <ToolError id="base64-error" message={error} />
              </div>
            )}
          </div>
          <div className={editorSecondPane}>
            <PanelHeader
              variant="editor"
              id="base64-output"
              label="Output"
              format={encode ? "Base64" : "Text"}
            >
              <Clipboard text={outputString} />
            </PanelHeader>
            <textarea
              aria-labelledby="base64-output"
              className={textResultPane}
              value={outputString}
              spellCheck={false}
              readOnly
              placeholder="Output will appear here…"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
