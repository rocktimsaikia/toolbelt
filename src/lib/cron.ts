// Standard five-field cron: next run times and the same schedule written for other
// schedulers. Assumes the expression already passed the page's validation.

const MONTH_NAMES = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const DAY_NAMES = "SUN MON TUE WED THU FRI SAT".split(" ");

type Field = { values: Set<number>; any: boolean };

function parseField(
  text: string,
  min: number,
  max: number,
  names: string[] = [],
  nameBase = 0,
): Field {
  const values = new Set<number>();
  const toNumber = (s: string) => {
    const index = names.indexOf(s.toUpperCase());
    return index >= 0 ? index + nameBase : Number(s);
  };
  for (const part of text.split(",")) {
    const [rangeText, stepText] = part.split("/");
    const step = stepText ? Number(stepText) : 1;
    let from = min;
    let to = max;
    if (rangeText !== "*") {
      const [a, b] = rangeText.split("-");
      from = toNumber(a);
      // "5/15" means from 5 to the end, stepping by 15
      to = b !== undefined ? toNumber(b) : stepText ? max : from;
    }
    for (let n = from; n <= to; n += step) values.add(n);
  }
  return { values, any: text.startsWith("*") };
}

type Schedule = {
  minute: Field;
  hour: Field;
  dom: Field;
  lastDom: boolean;
  month: Field;
  dow: Field;
};

function parse(expression: string): Schedule {
  const [minute, hour, dom, month, dow] = expression.trim().split(/\s+/);
  const dowField = parseField(dow, 0, 7, DAY_NAMES);
  // 7 is also Sunday
  if (dowField.values.delete(7)) dowField.values.add(0);
  return {
    minute: parseField(minute, 0, 59),
    hour: parseField(hour, 0, 23),
    dom: dom === "L" ? { values: new Set(), any: false } : parseField(dom, 1, 31),
    lastDom: dom === "L",
    month: parseField(month, 1, 12, MONTH_NAMES, 1),
    dow: dowField,
  };
}

// Reads and writes a Date's fields in UTC or in the browser's local time zone
function clock(utc: boolean) {
  return utc
    ? {
        month: (d: Date) => d.getUTCMonth() + 1,
        date: (d: Date) => d.getUTCDate(),
        day: (d: Date) => d.getUTCDay(),
        hour: (d: Date) => d.getUTCHours(),
        minute: (d: Date) => d.getUTCMinutes(),
        make: (y: number, mo: number, da: number, h = 0, mi = 0) =>
          new Date(Date.UTC(y, mo, da, h, mi)),
        year: (d: Date) => d.getUTCFullYear(),
        monthIndex: (d: Date) => d.getUTCMonth(),
      }
    : {
        month: (d: Date) => d.getMonth() + 1,
        date: (d: Date) => d.getDate(),
        day: (d: Date) => d.getDay(),
        hour: (d: Date) => d.getHours(),
        minute: (d: Date) => d.getMinutes(),
        make: (y: number, mo: number, da: number, h = 0, mi = 0) =>
          new Date(y, mo, da, h, mi),
        year: (d: Date) => d.getFullYear(),
        monthIndex: (d: Date) => d.getMonth(),
      };
}

// The next `count` run times after `from`, computed in UTC or in local time.
// ponytail: skips by month, day, hour, then minute; schedules that never match (Feb 30)
// stop after 8 years and return what they found.
export function nextRuns(expression: string, count: number, from: Date, utc: boolean) {
  const s = parse(expression);
  const c = clock(utc);
  const runs: Date[] = [];
  const limit = from.getTime() + 8 * 366 * 86_400_000;
  // Start at the next whole minute
  let d = new Date(Math.floor(from.getTime() / 60_000) * 60_000 + 60_000);

  const dayMatches = (date: Date) => {
    const lastDay = c.date(c.make(c.year(date), c.monthIndex(date) + 1, 0));
    const domOk = s.lastDom ? c.date(date) === lastDay : s.dom.values.has(c.date(date));
    const dowOk = s.dow.values.has(c.day(date));
    // Standard cron: when both day fields are restricted, either one may match
    if (!s.dom.any && !s.dow.any) return domOk || dowOk;
    return (s.dom.any || domOk) && (s.dow.any || dowOk);
  };

  while (runs.length < count && d.getTime() < limit) {
    const y = c.year(d);
    const mo = c.monthIndex(d);
    if (!s.month.values.has(c.month(d))) {
      d = c.make(y, mo + 1, 1);
    } else if (!dayMatches(d)) {
      d = c.make(y, mo, c.date(d) + 1);
    } else if (!s.hour.values.has(c.hour(d))) {
      d = c.make(y, mo, c.date(d), c.hour(d) + 1);
    } else if (!s.minute.values.has(c.minute(d))) {
      d = c.make(y, mo, c.date(d), c.hour(d), c.minute(d) + 1);
    } else {
      runs.push(d);
      d = new Date(d.getTime() + 60_000);
    }
  }
  return runs;
}

export type Conversion = { code: string; note?: string; error?: string };

// AWS EventBridge: six fields with a year, day of week 1-7 starting on Sunday, and "?"
// in whichever day field is unused
export function toAws(expression: string): Conversion {
  const [minute, hour, dom, month, dow] = expression.trim().split(/\s+/);
  const domAny = dom === "*";
  const dowAny = dow === "*";
  if (!domAny && !dowAny) {
    return {
      code: "",
      error:
        "EventBridge can't run on a day of month or a day of week in one rule. Split it into two rules, one per day field.",
    };
  }
  if (dowAny) return { code: `cron(${minute} ${hour} ${dom} ${month} ? *)` };
  if (dow.includes("/")) {
    return {
      code: "",
      error:
        "EventBridge doesn't support steps (/) in the day-of-week field. List the days instead, such as MON,WED,FRI.",
    };
  }
  const shift = (s: string) => (/^\d+$/.test(s) ? String((Number(s) % 7) + 1) : s);
  const awsDow = dow
    .split(",")
    .map((part) => part.split("-").map(shift).join("-"))
    .join(",");
  return {
    code: `cron(${minute} ${hour} ? ${month} ${awsDow} *)`,
    note:
      awsDow !== dow
        ? "Day-of-week numbers shift by one: EventBridge counts Sunday as 1."
        : undefined,
  };
}

export function toGitHubActions(expression: string, timeZone?: string) {
  const cron = `on:\n  schedule:\n    - cron: "${expression}"`;
  return timeZone ? `${cron}\n      timezone: "${timeZone}"` : cron;
}

// Spring @Scheduled adds a seconds field in front
export const toSpring = (expression: string) =>
  `@Scheduled(cron = "0 ${expression.trim().split(/\s+/).join(" ")}")`;
