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

// decodeURIComponent only says "URI malformed", so find the sequence it choked on
function urlDecodeError(input: string) {
  const bad = input.match(/%(?![0-9A-Fa-f]{2}).{0,2}/)?.[0];
  if (bad) {
    return `"${bad}" isn't a valid escape. A % must be followed by two hex digits, like %20.`;
  }
  return "Contains % escapes that don't form valid text, such as a multi-byte character cut short.";
}

export default function UrlEncoder() {
  const [inputString, setInputString] = useState("");
  const [encode, setEncode] = useState(true);
  let outputString = "";
  let error = "";
  try {
    outputString = encode
      ? encodeURIComponent(inputString)
      : decodeURIComponent(inputString);
  } catch {
    error = encode
      ? "Contains a broken character, such as half of an emoji, that can't be encoded."
      : urlDecodeError(inputString);
  }

  function handleConversionSwitch() {
    // Keep the input when there is no output to carry over, such as after an error
    if (outputString) setInputString(outputString);
    setEncode(!encode);
  }

  return (
    <div>
      <ToolsHeader tool={TOOLS["url-encoder-decoder"]} />
      <div className={workbench}>
        <div className={workbenchToolbar}>
          <SegmentedControl
            label="Direction"
            name="url-direction"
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
              htmlFor="url-input"
              label="Input"
              format={encode ? "Text" : "Encoded"}
            />
            <textarea
              id="url-input"
              {...errorProps("url-error", !!error)}
              className={textPane}
              spellCheck={false}
              value={inputString}
              placeholder={`Add your${encode ? "" : " encoded"} URL here...`}
              onChange={(e) => setInputString(e.target.value)}
            />
            {error && (
              <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3">
                <ToolError id="url-error" message={error} />
              </div>
            )}
          </div>
          <div className={editorSecondPane}>
            <PanelHeader
              variant="editor"
              id="url-output"
              label="Output"
              format={encode ? "Encoded" : "Decoded"}
            >
              <Clipboard text={outputString} />
            </PanelHeader>
            <textarea
              aria-labelledby="url-output"
              className={textResultPane}
              value={outputString}
              readOnly
              spellCheck={false}
              placeholder={`Your ${encode ? "encoded" : "decoded"} URL will appear here...`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
