"use client";
import Clipboard from "@/components/clipboard";
import PanelHeader from "@/components/panel-header";
import SegmentedControl from "@/components/segmented-control";
import ToolError, { errorProps } from "@/components/tool-error";
import {
  analysisColumns,
  analysisResult,
  workbench,
  workbenchBody,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import { Input } from "@/components/ui/input";
import { TOOLS } from "@/constants/tools";
import { nextRuns, toAws, toGitHubActions, toSpring } from "@/lib/cron";
import cronstrue from "cronstrue";
import { useEffect, useState } from "react";

type Option = { value: string; label: string };

const range = (from: number, to: number, label: (n: number) => string): Option[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    value: String(from + i),
    label: label(from + i),
  }));

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// The builder: one picker per field, in cron order. Values outside these lists still
// work; the picker shows them as Custom.
const FIELDS: { name: string; options: Option[] }[] = [
  {
    name: "Minute",
    options: [
      { value: "*", label: "Every minute" },
      ...[5, 10, 15, 30].map((n) => ({ value: `*/${n}`, label: `Every ${n} min` })),
      ...[0, 15, 30, 45].map((n) => ({
        value: String(n),
        label: `At :${String(n).padStart(2, "0")}`,
      })),
    ],
  },
  {
    name: "Hour",
    options: [
      { value: "*", label: "Every hour" },
      ...[2, 3, 4, 6, 12].map((n) => ({ value: `*/${n}`, label: `Every ${n} hours` })),
      ...range(0, 23, (h) => `${String(h).padStart(2, "0")}:00`),
    ],
  },
  {
    name: "Day of month",
    options: [
      { value: "*", label: "Every day" },
      ...range(1, 31, (d) => `Day ${d}`),
      { value: "L", label: "Last day" },
    ],
  },
  {
    name: "Month",
    options: [
      { value: "*", label: "Every month" },
      { value: "*/3", label: "Quarterly" },
      { value: "*/6", label: "Twice a year" },
      ...range(1, 12, (m) => MONTHS[m - 1]),
    ],
  },
  {
    name: "Day of week",
    options: [
      { value: "*", label: "Any day" },
      { value: "1-5", label: "Weekdays" },
      { value: "0,6", label: "Weekends" },
      ...range(0, 6, (d) => DAYS[d]),
    ],
  },
];

const RANGE_FIELD: Record<string, string> = {
  minutes: "minute",
  hours: "hour",
  DOM: "day of month",
  month: "month",
  DOW: "day of week",
};

// Errors are thrown so the page can show them as errors, not as a description
function describeCron(cron: string): string {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error(
      `A cron expression has 5 fields separated by spaces: minute, hour, day of month, month, and day of week. This has ${parts.length}.`,
    );
  }
  if (parts.some((part) => /\/0+$/.test(part))) {
    throw new Error("A step can't be 0. Use */1, or * for every value.");
  }
  try {
    return cronstrue.toString(parts.join(" "), {
      throwExceptionOnParseError: true,
      use24HourTimeFormat: false,
    });
  } catch (e) {
    const raw = String(e).replace(/^Error:\s*/, "");
    const outOfRange = raw.match(/^(\w+) part must be >= (\d+) and <= (\d+)/);
    if (outOfRange) {
      const field = RANGE_FIELD[outOfRange[1]] ?? outOfRange[1];
      throw new Error(`The ${field} must be from ${outOfRange[2]} to ${outOfRange[3]}.`);
    }
    const invalid = raw.match(/invalid values: '(.+)'/);
    if (invalid) {
      throw new Error(
        `"${invalid[1]}" isn't a value cron understands. Check it against the pickers below.`,
      );
    }
    throw new Error(raw);
  }
}

const commonExamples = [
  { title: "Every minute", expression: "* * * * *" },
  { title: "Every 5 minutes", expression: "*/5 * * * *" },
  { title: "Every 15 minutes", expression: "*/15 * * * *" },
  { title: "Every 30 minutes", expression: "*/30 * * * *" },
  { title: "Every hour", expression: "0 * * * *" },
  { title: "Every 2 hours", expression: "0 */2 * * *" },
  { title: "Every 6 hours", expression: "0 */6 * * *" },
  { title: "Every 12 hours", expression: "0 */12 * * *" },
  { title: "Daily at midnight", expression: "0 0 * * *" },
  { title: "Daily at 9 AM", expression: "0 9 * * *" },
  { title: "Daily at 6 PM", expression: "0 18 * * *" },
  { title: "Every weekday at 9 AM", expression: "0 9 * * 1-5" },
  { title: "Every Saturday at 10 AM", expression: "0 10 * * 6" },
  { title: "Every Sunday at 2 PM", expression: "0 14 * * 0" },
  { title: "First day of every month", expression: "0 0 1 * *" },
  { title: "Last day of every month", expression: "0 0 L * *" },
  { title: "Every month on the 15th", expression: "0 0 15 * *" },
  { title: "Every January 1st", expression: "0 0 1 1 *" },
  { title: "Every 3 months", expression: "0 0 1 */3 *" },
  { title: "Twice daily (9 AM and 6 PM)", expression: "0 9,18 * * *" },
];

const CUSTOM = "custom";

const formatRun = (date: Date, timeZone?: string) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(date);

function Snippet({ title, code, note }: { title: string; code: string; note?: string }) {
  return (
    <div className="flex flex-col">
      <PanelHeader label={title}>{code && <Clipboard text={code} />}</PanelHeader>
      {code && (
        <pre className="overflow-x-auto rounded border border-border bg-muted p-3 font-mono text-xs text-foreground">
          <code>{code}</code>
        </pre>
      )}
      {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}

export default function CronExpressionGenerator() {
  const [cronExpression, setCronExpression] = useState("*/5 * * * *");
  const [zone, setZone] = useState<"utc" | "local">("utc");
  // Set after mount: run times depend on the clock and time zone, which the prerendered
  // HTML can't know
  const [now, setNow] = useState<Date | null>(null);
  const [localZone, setLocalZone] = useState("");
  useEffect(() => {
    setNow(new Date());
    setLocalZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  // Everything is derived from the expression, so the pickers, the preset, and the
  // description can never disagree with what is in the input
  let description = "";
  let error = "";
  if (cronExpression.trim()) {
    try {
      description = describeCron(cronExpression);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  const parts = cronExpression.trim().split(/\s+/);
  const hasFiveParts = parts.length === 5;
  const normalized = parts.join(" ");
  const preset = commonExamples.find((example) => example.expression === normalized);

  const valid = !!description && !error;
  const utcRuns = valid && now ? nextRuns(normalized, 6, now, true) : [];
  const localRuns = valid && now ? nextRuns(normalized, 6, now, false) : [];
  // Schedules like */5 fire at the same instants in UTC and in zones such as IST, so
  // the toggle would change nothing; hide it then rather than leave a dead control
  const zoneMatters =
    utcRuns.length !== localRuns.length ||
    utcRuns.some((run, i) => run.getTime() !== localRuns[i].getTime());
  const effectiveZone = zoneMatters ? zone : "utc";
  const runs = effectiveZone === "utc" ? utcRuns : localRuns;
  const timeZoneName = effectiveZone === "utc" ? "Etc/UTC" : localZone;
  const usesLast = valid && parts[2] === "L";
  const tooFrequent = runs.some(
    (run, i) => i > 0 && run.getTime() - runs[i - 1].getTime() < 5 * 60_000,
  );
  const aws = valid ? toAws(normalized) : null;

  const setPart = (index: number, value: string) => {
    const next = hasFiveParts ? [...parts] : ["*", "*", "*", "*", "*"];
    next[index] = value;
    setCronExpression(next.join(" "));
  };

  const selectClass =
    "h-11 w-full rounded border border-border bg-background px-2 text-sm hover:bg-muted lg:h-9";

  return (
    <div>
      <ToolsHeader tool={TOOLS["cron-expression-generator"]} />
      <div className={`${workbench} ${analysisColumns}`}>
        <div className={workbenchBody}>
          <PanelHeader htmlFor="cron-input" label="Cron expression">
            <Clipboard text={cronExpression} />
          </PanelHeader>
          <Input
            id="cron-input"
            {...errorProps("cron-error", !!error)}
            type="text"
            value={cronExpression}
            onChange={(e) => setCronExpression(e.target.value)}
            placeholder="*/5 * * * *"
            spellCheck={false}
            autoComplete="off"
            className="h-11 w-full font-mono lg:h-9"
          />
          {error && <ToolError id="cron-error" message={error} />}

          <fieldset className="mt-6">
            <legend className="mb-2 text-sm text-muted-foreground">
              Or build it field by field
            </legend>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
              {FIELDS.map((field, index) => {
                const current = hasFiveParts ? parts[index] : "";
                const known = field.options.some((option) => option.value === current);
                return (
                  <label key={field.name} className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">{field.name}</span>
                    <select
                      value={known ? current : CUSTOM}
                      onChange={(e) => setPart(index, e.target.value)}
                      className={selectClass}
                    >
                      {!known && (
                        <option value={CUSTOM} disabled>
                          {current ? `Custom: ${current}` : "Custom"}
                        </option>
                      )}
                      {field.options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="mt-6 flex flex-col gap-1 text-sm">
            <span className="font-medium">Common schedules</span>
            <select
              value={preset?.expression ?? CUSTOM}
              onChange={(e) => setCronExpression(e.target.value)}
              className={selectClass}
            >
              {!preset && (
                <option value={CUSTOM} disabled>
                  Custom schedule
                </option>
              )}
              {commonExamples.map((example) => (
                <option key={example.title} value={example.expression}>
                  {example.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={analysisResult}>
          <div>
            <PanelHeader id="cron-description" label="In plain English" />
            <p
              aria-labelledby="cron-description"
              aria-live="polite"
              className="min-h-11 rounded border border-border bg-muted p-3 text-sm text-foreground"
            >
              {description || (
                <span className="text-muted-foreground">
                  The schedule will be described here.
                </span>
              )}
            </p>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex min-h-11 flex-wrap items-end justify-between gap-2 lg:min-h-9">
              <h2 id="cron-next-runs" className="text-base font-semibold lg:text-lg">
                Next runs
              </h2>
              {zoneMatters ? (
                <SegmentedControl
                  label="Time zone the schedule runs in"
                  name="cron-zone"
                  value={zone}
                  options={[
                    { value: "utc", label: "Runs in UTC" },
                    { value: "local", label: "Runs in my time zone" },
                  ]}
                  onChange={setZone}
                />
              ) : (
                runs.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Same times whether it runs in UTC or your time zone
                  </p>
                )
              )}
            </div>
            {/* Fixed height: the list fills in after mount without moving the page */}
            <div className="min-h-[13.5rem] overflow-x-auto rounded border border-border text-sm">
              {runs.length > 0 ? (
                <table aria-labelledby="cron-next-runs" className="w-full">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="px-3 py-2 font-medium">UTC</th>
                      <th className="px-3 py-2 font-medium">
                        Your time{localZone && ` (${localZone})`}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr
                        key={run.getTime()}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-3 py-2 font-mono text-xs">
                          {formatRun(run, "UTC")}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{formatRun(run)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="p-3 text-muted-foreground">
                  {valid && now
                    ? "This schedule never runs, for example February 30."
                    : "The next run times will appear here."}
                </p>
              )}
            </div>
            {zoneMatters && (
              <p className="mt-2 text-sm text-muted-foreground">
                Pick the time zone your server or scheduler uses. A job set for 9 AM fires
                at 9 AM in that zone, shown above in both UTC and your time.
              </p>
            )}
          </div>

          {valid && (
            <section aria-labelledby="cron-platforms" className="mt-8">
              <h2 id="cron-platforms" className="mb-3 text-lg font-semibold">
                Use this schedule on
              </h2>
              <div className="flex flex-col gap-5">
                <Snippet
                  title="GitHub Actions"
                  code={toGitHubActions(
                    normalized,
                    effectiveZone === "local" ? localZone : undefined,
                  )}
                  note={[
                    effectiveZone === "local" && localZone
                      ? `Runs in ${localZone}, on the default branch.`
                      : "Runs in UTC by default, on the default branch.",
                    tooFrequent &&
                      "GitHub runs schedules at most once every 5 minutes, so this runs less often than written.",
                    usesLast &&
                      "GitHub Actions doesn't support L; use a day number instead.",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
                <Snippet
                  title="Kubernetes CronJob"
                  code={`spec:\n  schedule: "${normalized}"\n  timeZone: "${timeZoneName || "Etc/UTC"}"`}
                  note={[
                    "timeZone needs Kubernetes 1.27 or later; without it, the controller's time zone is used.",
                    usesLast && "Kubernetes doesn't support L; use a day number instead.",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
                {aws && (
                  <Snippet
                    title="AWS EventBridge"
                    code={aws.code}
                    note={aws.error ?? aws.note}
                  />
                )}
                <Snippet
                  title="Spring @Scheduled"
                  code={toSpring(normalized)}
                  note="Spring adds a seconds field in front, set to 0 here."
                />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
