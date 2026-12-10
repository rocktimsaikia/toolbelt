"use client";

import Clipboard from "@/components/clipboard";
import ToolWorkbenchHeader, {
  workbench,
  workbenchColumns,
  workbenchSidebar,
} from "@/components/tool-workbench";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TOOLS } from "@/constants/tools";
import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

const characterSets = [
  { key: "uppercase", label: "Uppercase", sample: "A–Z" },
  { key: "lowercase", label: "Lowercase", sample: "a–z" },
  { key: "numbers", label: "Numbers", sample: "0–9" },
  { key: "symbols", label: "Symbols", sample: "!@#" },
] as const;

const initialSets = { uppercase: true, lowercase: true, numbers: true, symbols: true };
const initialLength = "15";

export default function PasswordGenerator() {
  const [password, setPassword] = useState("");
  const [length, setLength] = useState(initialLength);
  const [sets, setSets] = useState(initialSets);
  const numericLength = Number(length);
  const validLength = Number.isSafeInteger(numericLength) && numericLength > 0;
  const hasCharacterSet = Object.values(sets).some(Boolean);
  const optionError = !validLength
    ? "Enter a positive whole number for the password length."
    : !hasCharacterSet
      ? "Select at least one character set."
      : "";

  useEffect(() => {
    void import("generate-password-browser").then(({ default: generator }) =>
      setPassword(generator.generate({ length: Number(initialLength), ...initialSets })),
    );
  }, []);

  async function regenerate() {
    if (optionError) return;
    const { default: generator } = await import("generate-password-browser");
    setPassword(generator.generate({ length: numericLength, ...sets }));
  }

  return (
    <div>
      <ToolWorkbenchHeader tool={TOOLS["password-generator"]} />
      <section
        aria-label="Password generator"
        className={`${workbench} ${workbenchColumns}`}
      >
        <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="generated-password" className="text-sm font-semibold">
              Generated password
            </label>
            <Clipboard text={password} />
          </div>
          <textarea
            id="generated-password"
            className="block min-h-32 w-full flex-1 resize-none overflow-auto rounded-xl border border-brand/20 bg-brand/5 p-4 font-mono text-xl leading-relaxed tracking-tight text-foreground sm:p-5 sm:text-2xl"
            value={password}
            readOnly
            spellCheck={false}
            autoComplete="off"
            placeholder="Generating…"
          />
          <Button
            type="button"
            className="h-11 self-start bg-brand text-brand-foreground hover:bg-brand/90"
            disabled={Boolean(optionError)}
            onClick={() => void regenerate()}
          >
            Generate password
            <RotateCw aria-hidden="true" strokeWidth={2} />
          </Button>
          {optionError && (
            <p
              id="password-settings-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {optionError}
            </p>
          )}
        </div>
        <div className={workbenchSidebar}>
          <h2 className="mb-4 text-sm font-semibold">Password settings</h2>
          <div className="mb-4 flex items-center justify-between gap-4">
            <label htmlFor="length" className="text-sm font-medium">
              Length
            </label>
            <Input
              id="length"
              type="number"
              min={1}
              step={1}
              value={length}
              aria-invalid={!validLength}
              aria-describedby={!validLength ? "password-settings-error" : undefined}
              className="w-24 bg-background font-mono tabular-nums"
              onChange={(event) => setLength(event.target.value)}
            />
          </div>
          <fieldset
            className="divide-y divide-border border-y border-border"
            aria-describedby={
              !hasCharacterSet && validLength ? "password-settings-error" : undefined
            }
          >
            <legend className="sr-only">Character sets</legend>
            {characterSets.map(({ key, label, sample }) => (
              <label
                key={key}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium"
              >
                <input
                  type="checkbox"
                  checked={sets[key]}
                  className="size-4 shrink-0 cursor-pointer"
                  onChange={(event) => setSets({ ...sets, [key]: event.target.checked })}
                />
                {label}
                <span
                  className="ml-auto font-mono text-xs text-muted-foreground"
                  aria-hidden="true"
                >
                  {sample}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      </section>
    </div>
  );
}
