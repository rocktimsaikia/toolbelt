"use client";

import dynamic from "next/dynamic";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";

const CodeEditor = dynamic(() => import("@/components/code-editor"), {
  ssr: false,
  loading: () => (
    <div
      className="h-[380px] lg:h-[485px] w-full lg:w-[529px] bg-muted animate-pulse"
      role="status"
      aria-label="Loading editor"
    />
  ),
});

type Props = {
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  language: "javascript" | "json";
  placeholder: string;
  labelledBy?: string;
  errorId?: string;
  fluid?: boolean;
};

export default function LazyCodeEditor({
  value,
  onChange,
  language,
  placeholder,
  labelledBy,
  errorId,
  fluid,
}: Props) {
  const [isEditorLoaded, setIsEditorLoaded] = useState(false);
  const [selection, setSelection] = useState<{ anchor: number; head: number }>();

  if (isEditorLoaded) {
    return (
      <CodeEditor
        value={value}
        onChange={onChange}
        language={language}
        placeholder={placeholder}
        labelledBy={labelledBy}
        errorId={errorId}
        fluid={fluid}
        initialSelection={selection}
      />
    );
  }

  return (
    <textarea
      className={
        fluid
          ? "block h-full w-full resize-none overflow-auto bg-background p-4 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-offset-[-2px]"
          : "border border-border p-3 bg-background text-foreground font-mono text-sm w-full h-[380px] lg:w-[529px] lg:h-[485px]"
      }
      value={value}
      spellCheck={false}
      placeholder={placeholder}
      aria-labelledby={labelledBy}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
      onFocus={(event) => {
        if (fluid)
          setSelection({
            anchor: event.currentTarget.selectionStart,
            head: event.currentTarget.selectionEnd,
          });
        setIsEditorLoaded(true);
      }}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
