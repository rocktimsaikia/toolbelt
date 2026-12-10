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
import { colord, extend } from "colord";
import namesPlugin from "colord/plugins/names";
import { useState } from "react";

extend([namesPlugin]);

export default function ColorConverter() {
  const [inputColor, setInputColor] = useState("#3b82f6");
  const value = inputColor.trim();
  const color = value ? colord(value) : null;
  const valid = Boolean(color?.isValid());
  const error =
    value && !valid
      ? "Enter a color name, HEX, RGB, or HSL value, such as blue, #1e90ff, or rgb(30, 144, 255)."
      : "";
  const hex = color?.toHex() ?? "";
  const rgb = color?.toRgb();
  const hsl = color?.toHsl();
  const formats = [
    ["HEX", hex.toUpperCase()],
    ["RGB", rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : ""],
    [
      "HSL",
      hsl
        ? `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`
        : "",
    ],
    ["RGBA", rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${rgb.a})` : ""],
  ];

  return (
    <div>
      <ToolsHeader tool={TOOLS["color-converter"]} />
      <div className={`${workbench} ${analysisColumns}`}>
        <div className={workbenchBody}>
          <PanelHeader htmlFor="color-input" label="Color" />
          <input
            id="color-input"
            {...errorProps("color-error", Boolean(error))}
            type="text"
            className="h-12 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm"
            value={inputColor}
            spellCheck={false}
            placeholder="#3b82f6, rgb(59, 130, 246), or blue"
            onChange={(event) => setInputColor(event.target.value)}
          />
          {error && <ToolError id="color-error" message={error} />}
          {valid && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Color preview</h2>
              <div
                className="h-28 w-full rounded-xl border border-border"
                style={{ backgroundColor: hex }}
              />
            </div>
          )}
        </div>
        <div className={analysisResult}>
          {valid ? (
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              {formats.map(([label, output]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-lg border border-border bg-background p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`color-${label.toLowerCase()}`}
                      className="text-sm font-semibold"
                    >
                      {label}
                    </label>
                    <Clipboard text={output} label={label} />
                  </div>
                  <input
                    id={`color-${label.toLowerCase()}`}
                    value={output}
                    readOnly
                    spellCheck={false}
                    className="w-full rounded-md bg-muted px-2 py-2 font-mono text-sm"
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Enter a color to see its HEX, RGB, HSL, and RGBA values.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
