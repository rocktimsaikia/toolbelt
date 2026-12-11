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
import { TOOLS } from "@/constants/tools";
import { useEffect, useState } from "react";

// The default demo object as a string
const defaultObject = `const User = {
    id: 12345,
    name: "John Doe",
    email: "john.doe@example.com",
    age: 30,
    isActive: true,
    address: {
      street: "123 Main St",
      city: "Anytown",
      state: "CA",
      zipCode: "90210"
    },
    hobbies: ["reading", "hiking", "photography"],
    joinDate: new Date("2020-01-15"),
    lastLogin: null
  };`;

// Generated from the default demo object so the first render includes its output.
const defaultOutput = `interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  isActive: boolean;
  address: Address;
  hobbies: string[];
  joinDate: Date;
  lastLogin: null;
}

interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}`;

export default function JsonToTypes() {
  const [inputString, setInputString] = useState(defaultObject);
  const [outputString, setOutputString] = useState(defaultOutput);
  const [error, setError] = useState<{ message: string; detail: string } | null>(null);

  useEffect(() => {
    let isCurrent = true;

    if (!inputString.trim()) {
      setOutputString("");
      setError(null);
      return () => {
        isCurrent = false;
      };
    }

    try {
      // Extract variable name if it exists and clean the input
      let variableName = "Object";
      let cleanedInput = inputString.trim();

      const variableMatch = inputString.match(/^(const|var|let)\s+(\w+)\s*=/);
      if (variableMatch) {
        variableName = variableMatch[2];
        cleanedInput = inputString
          .replace(/^(const|var|let)\s+\w+\s*=\s*/, "")
          .replace(/;$/, "")
          .trim();
      }

      // Evaluate the string to convert it to an actual JS object
      // biome-ignore lint/security/noGlobalEval: <explanation>
      const jsObject = eval(`(${cleanedInput})`);

      import("json-to-ts")
        .then((module) => {
          if (!isCurrent) return;
          const tsTypes = module.default(jsObject, {
            rootName: variableName,
          });
          setOutputString(tsTypes.join("\n\n"));
          setError(null);
        })
        .catch((err) => {
          if (!isCurrent) return;
          setOutputString("");
          setError({
            message: "Couldn't build types from this value. Paste an object or array.",
            detail: String(err),
          });
        });
    } catch (err) {
      setOutputString("");
      setError({
        message:
          "This isn't a valid JavaScript object or JSON. Check for a missing comma or bracket.",
        detail: String(err),
      });
    }

    return () => {
      isCurrent = false;
    };
  }, [inputString]);

  return (
    <div>
      <ToolsHeader tool={TOOLS["json-to-ts"]} />
      <div className={`${workbench} ${editorPair}`}>
        <div className="min-w-0">
          <PanelHeader
            variant="editor"
            id="js-input"
            label="Input"
            format="JS object or JSON"
          />
          <div className={editorInput}>
            <LazyCodeEditor
              fluid
              value={inputString}
              onChange={setInputString}
              language="javascript"
              placeholder="Paste your JavaScript object here…"
              labelledBy="js-input"
              errorId={error ? "js-error" : undefined}
            />
          </div>
          {error && (
            <div className="border-t border-border bg-destructive/5 px-4 pt-1 pb-3 sm:px-5">
              <ToolError id="js-error" message={error.message} detail={error.detail} />
            </div>
          )}
        </div>
        <div className={editorSecondPane}>
          <PanelHeader variant="editor" id="ts-output" label="Output" format="TypeScript">
            <Clipboard text={outputString} />
          </PanelHeader>
          <textarea
            aria-labelledby="ts-output"
            className={editorOutput}
            wrap="off"
            value={outputString}
            readOnly
            placeholder="TypeScript type will appear here…"
          />
        </div>
      </div>
    </div>
  );
}
