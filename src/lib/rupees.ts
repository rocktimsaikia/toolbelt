import { ToWords } from "to-words";

const toWords = new ToWords({ localeCode: "en-IN" });
const toHindi = new ToWords({ localeCode: "hi-IN" });
const toWestern = new ToWords({ localeCode: "en-US" });
// Truncates so a short form never reads higher than the real amount
const compact = (locale: string) =>
  new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumFractionDigits: 2,
    roundingMode: "trunc",
  });
// Intl puts a no-break space before "lakh"; a plain one copies cleanly
const shortForm = (rupees: number) =>
  `₹${compact("en-IN").format(rupees)} (₹${compact("en-US").format(rupees)})`.replace(
    /\s/g,
    " ",
  );

// 1 lakh crore. Larger amounts read as "Crore Crore" and never appear on a cheque.
const MAX_RUPEES = 1e12;

export type RupeeAmount = {
  words: string;
  figures: string;
  hindi: string;
  international: string;
  // Only from 1 lakh up, where people say "12.5 lakh" or "1.25 million"
  short?: string;
};

// Works on the digits as text so paise never pass through floating point
export function rupeesInWords(input: string): RupeeAmount {
  const cleaned = input
    .trim()
    .replace(/^(₹|rs\.?|inr)\s*/i, "")
    .replace(/[,\s]/g, "");
  if (/^\d+\.\d{3,}$/.test(cleaned)) {
    throw new Error(
      "Paise go up to two decimal places. Round the amount first, such as 45.99.",
    );
  }
  const match = cleaned.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) {
    throw new Error("Enter an amount using digits, such as 1250000.75 or 12,50,000.75.");
  }
  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? "").padEnd(2, "0"));
  if (rupees >= MAX_RUPEES) {
    throw new Error("Enter an amount below ₹1,00,000 crore.");
  }

  // "Rupees ... Only" as written on cheques; a zero rupee part is dropped
  const cheque = (convert: (n: number) => string) =>
    rupees === 0 && paise
      ? `${convert(paise)} Paise Only`
      : `Rupees ${convert(rupees)}${paise ? ` and ${convert(paise)} Paise` : ""} Only`;
  const hindiPaise = paise ? `${toHindi.convert(paise)} पैसे` : "";

  return {
    words: cheque((n) => toWords.convert(n)),
    figures: `₹${new Intl.NumberFormat("en-IN").format(rupees)}.${String(paise).padStart(2, "0")}`,
    // Hindi cheques put रुपये after the number and end with मात्र ("only")
    hindi:
      rupees === 0 && paise
        ? `${hindiPaise} मात्र`
        : `${toHindi.convert(rupees)} रुपये${paise ? ` और ${hindiPaise}` : ""} मात्र`,
    international: cheque((n) => toWestern.convert(n)),
    short: rupees >= 1e5 ? shortForm(rupees) : undefined,
  };
}
