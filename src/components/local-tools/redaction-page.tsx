"use client";

import { Button } from "@/components/ui/button";
import { releaseCanvas } from "@/lib/local-tools/canvas";
import { type Rect, renderPage } from "@/lib/local-tools/pdf";
import { rectBetween } from "@/lib/local-tools/pii";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { errorStyle, inputStyle } from "./file-controls";

export type Box = Rect & { id: string; suggested?: boolean };
type Gesture = { x: number; y: number; id?: string; original?: Rect; resize: boolean };
const percent = (value: number) => `${value * 100}%`;

function newId() {
  return crypto.randomUUID();
}

export default function RedactionPage({
  pdf,
  page,
  boxes,
  onChange,
  onDelete,
  disabled,
}: {
  pdf: PDFDocumentProxy;
  page: number;
  boxes: Box[];
  onChange: (box: Box) => void;
  onDelete: (id: string) => void;
  disabled: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [draft, setDraft] = useState<Box>();
  const [selected, setSelected] = useState<string>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const selectedBox = boxes.find(({ id }) => id === selected);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    let render: ReturnType<typeof renderPage> | undefined;
    void pdf
      .getPage(page)
      .then((pdfPage) => {
        if (!active) return;
        render = renderPage(pdfPage, target, 2);
        return render.promise.then(() => {
          if (active) setReady(true);
        });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      render?.cancel();
      releaseCanvas(target);
    };
  }, [pdf, page]);

  function point(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (disabled || !ready || event.button !== 0 || !event.isPrimary) return;
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-box]")
        : undefined;
    const id = target?.dataset.box;
    const original = boxes.find((box) => box.id === id);
    gesture.current = {
      ...point(event),
      id,
      original,
      resize: target?.dataset.resize === "true",
    };
    setSelected(id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function rectangle(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current) return;
    const { x, y } = point(event);
    const { original, resize } = current;
    if (original && resize) {
      const right = Math.max(
        original.x + 0.005,
        original.x + original.width + x - current.x,
      );
      const bottom = Math.max(
        original.y + 0.005,
        original.y + original.height + y - current.y,
      );
      return rectBetween(original.x, original.y, right, bottom);
    }
    if (original) {
      return {
        ...original,
        x: Math.max(0, Math.min(1 - original.width, original.x + x - current.x)),
        y: Math.max(0, Math.min(1 - original.height, original.y + y - current.y)),
      };
    }
    return rectBetween(current.x, current.y, x, y);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    const rect = rectangle(event);
    if (rect) setDraft({ ...rect, id: gesture.current?.id ?? "draft" });
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    const rect = rectangle(event);
    const current = gesture.current;
    gesture.current = null;
    setDraft(undefined);
    if (!rect || !current || rect.width < 0.003 || rect.height < 0.003) return;
    const end = point(event);
    if (Math.abs(end.x - current.x) + Math.abs(end.y - current.y) < 0.003) return;
    const id = current.id ?? newId();
    onChange({ ...rect, id, suggested: false });
    setSelected(id);
  }

  function add() {
    const id = newId();
    onChange({ id, x: 0.35, y: 0.45, width: 0.3, height: 0.1 });
    setSelected(id);
  }

  const shown = draft ? [...boxes.filter(({ id }) => id !== draft.id), draft] : boxes;
  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className={errorStyle}>
          This page could not be rendered.
        </p>
      )}
      {!ready && !error && <output className="text-sm">Rendering page {page}…</output>}
      <div
        className={`overflow-auto rounded-xl border border-border bg-muted p-2 sm:p-4 ${ready ? "" : "hidden"}`}
      >
        <div
          className="relative mx-auto w-fit max-w-full touch-none select-none shadow-sm"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={() => {
            gesture.current = null;
            setDraft(undefined);
          }}
        >
          <canvas
            ref={canvas}
            className="block h-auto max-w-full"
            aria-label={`PDF page ${page}`}
          />
          {shown.map(({ id, x, y, width, height, suggested }) => (
            <div
              key={id}
              className={`absolute bg-black ${id === selected || id === "draft" ? "outline outline-2 outline-brand" : ""}`}
              style={{
                left: percent(x),
                top: percent(y),
                width: percent(width),
                height: percent(height),
              }}
            >
              {id !== "draft" && (
                <button
                  type="button"
                  data-box={id}
                  disabled={disabled}
                  onClick={() => setSelected(id)}
                  aria-label={
                    suggested ? "Select suggested redaction" : "Select redaction"
                  }
                  className="absolute inset-0 h-full w-full cursor-move focus-visible:outline-2 focus-visible:outline-brand"
                />
              )}
              {id === selected && !disabled && (
                <span
                  aria-hidden="true"
                  data-box={id}
                  data-resize="true"
                  className="absolute -bottom-2 -right-2 z-10 grid size-5 cursor-nwse-resize place-items-center"
                >
                  <span className="pointer-events-none size-2.5 rounded-sm bg-brand" />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!ready || disabled}
          onClick={add}
        >
          Add box
        </Button>
        {boxes.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            Edit box
            <select
              value={selectedBox?.id ?? ""}
              disabled={disabled}
              className={inputStyle}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">Select a box</option>
              {boxes.map(({ id, suggested }, index) => (
                <option key={id} value={id}>
                  {index + 1}
                  {suggested ? " · Suggested" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        {selectedBox && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => {
              onDelete(selectedBox.id);
              setSelected(undefined);
            }}
          >
            Delete selected box
          </Button>
        )}
      </div>
      {selectedBox && (
        <div className="flex flex-wrap gap-3 text-xs">
          {(["x", "y", "width", "height"] as const).map((key) => (
            <label key={key}>
              {{ x: "Left", y: "Top", width: "Width", height: "Height" }[key]} (%)
              <input
                type="number"
                min={key === "x" || key === "y" ? "0" : "0.5"}
                max="100"
                step="0.1"
                disabled={disabled}
                value={Math.round(selectedBox[key] * 1000) / 10}
                className={`mt-1 block w-20 ${inputStyle}`}
                onChange={(event) => {
                  const value = event.target.valueAsNumber / 100;
                  if (!Number.isFinite(value)) return;
                  const rect = { ...selectedBox, [key]: Math.max(0, value) };
                  rect.width = Math.max(0.005, Math.min(1, rect.width));
                  rect.height = Math.max(0.005, Math.min(1, rect.height));
                  rect.x = Math.min(rect.x, 1 - rect.width);
                  rect.y = Math.min(rect.y, 1 - rect.height);
                  onChange({ ...rect, suggested: false });
                }}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
