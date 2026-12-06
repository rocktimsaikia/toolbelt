// Self-check for rupees.ts. Run: node src/lib/rupees.check.mjs
import assert from "node:assert/strict";
import { rupeesInWords } from "./rupees.ts";

assert.deepEqual(rupeesInWords("12,50,000.75"), {
  words: "Rupees Twelve Lakh Fifty Thousand and Seventy Five Paise Only",
  figures: "₹12,50,000.75",
  hindi: "बारह लाख पचास हज़ार रुपये और पचहत्तर पैसे मात्र",
  international: "Rupees One Million Two Hundred Fifty Thousand and Seventy Five Paise Only",
  short: "₹12.5 lakh (₹1.25 million)",
});
assert.equal(rupeesInWords("0.05").hindi, "पांच पैसे मात्र");
assert.equal(rupeesInWords("500").hindi, "पांच सौ रुपये मात्र");
assert.equal(rupeesInWords("99999").short, undefined, "under 1 lakh");
// Short form truncates instead of rounding up
assert.equal(rupeesInWords("99,99,999").short, "₹99.99 lakh (₹9.99 million)");
assert.equal(rupeesInWords("1,00,00,000").short, "₹1 crore (₹10 million)");
assert.equal(rupeesInWords("1").words, "Rupees One Only");
assert.equal(rupeesInWords("₹ 1,00,00,000").words, "Rupees One Crore Only");
assert.equal(rupeesInWords("Rs. 45.5").words, "Rupees Forty Five and Fifty Paise Only");
assert.equal(rupeesInWords("0.05").words, "Five Paise Only");
assert.equal(rupeesInWords("0").words, "Rupees Zero Only");
assert.equal(rupeesInWords("INR 999999999999.99").figures, "₹9,99,99,99,99,999.99");

assert.throws(() => rupeesInWords("45.999"), /two decimal places/);
assert.throws(() => rupeesInWords("-5"), /digits/);
assert.throws(() => rupeesInWords("12a"), /digits/);
assert.throws(() => rupeesInWords("1000000000000"), /below/);

console.log("rupees ok");
