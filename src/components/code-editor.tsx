"use client";

import { useTheme } from "@/lib/theme";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import type { Dispatch, SetStateAction } from "react";

// Define the supported languages
const LANGUAGE_ENTRIES = [
  ["javascript", javascript({ jsx: true })],
  ["json", json()],
] as const;

// Create a map of language extensions
const languageMap = new Map(LANGUAGE_ENTRIES);

// Extract the language keys as a union type
type Language = (typeof LANGUAGE_ENTRIES)[number][0];

type Props = {
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  language: Language;
  placeholder: string;
  // id of the visible panel label, so screen readers name the editor
  labelledBy?: string;
  // id of the ToolError describing the current error, if any
  errorId?: string;
  fluid?: boolean;
  initialSelection?: { anchor: number; head: number };
};
export default function TextAreaCodeEditor({
  value,
  onChange,
  language,
  placeholder,
  labelledBy,
  errorId,
  fluid,
  initialSelection,
}: Props) {
  const extension = languageMap.get(language);
  const attributes = [
    EditorView.contentAttributes.of({
      ...(labelledBy && { "aria-labelledby": labelledBy }),
      ...(errorId && { "aria-invalid": "true", "aria-describedby": errorId }),
    }),
  ];
  const theme = useTheme();
  return (
    <CodeMirror
      value={value}
      className="h-full w-full"
      extensions={extension ? [extension, ...attributes] : attributes}
      height={fluid ? "100%" : undefined}
      autoFocus={fluid}
      indentWithTab={!fluid}
      selection={initialSelection}
      placeholder={placeholder}
      onChange={onChange}
      theme={theme}
    />
  );
}
