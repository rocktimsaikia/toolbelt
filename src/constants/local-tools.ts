import type { Faq } from "./faq";

type Source = { label: string; url: string };
type Rule = [label: string, detail: string];
export type Detector =
  | "SSN"
  | "Account number"
  | "Routing number"
  | "EIN"
  | "Email"
  | "Phone"
  | "Credit card"
  | "Balance"
  | "Price"
  | "Signature";
export type CompressorOptions =
  | { kind: "pdf"; limit: number; custom?: boolean; uscis?: boolean }
  | { kind: "image" | "visa"; limit: number };

type Route = {
  name: string;
  description: string;
  seoDescription: string;
  steps: string[];
  rules: Rule[];
  source?: Source;
  faq: Faq[];
} & (
  | { engine: "redact"; detectors: Detector[]; auto: boolean }
  | { engine: "compress"; options: CompressorOptions }
  | { engine: "check"; visa: boolean }
  | { engine: "unlock" | "trim" }
);

const archives = {
  label: "The National Archives redaction toolkit",
  url: "https://www.nationalarchives.gov.uk/terms-and-conditions/takedown-and-reclosure-policies/reclosure-policy/redaction-toolkit/",
};
const byteUnits = {
  label: "NIST definitions for decimal byte units",
  url: "https://pml.nist.gov/cuu/Units/binary.html",
};
const rasterRule: Rule = [
  "Permanent redaction",
  "Burn selected areas into page pixels and rebuild the document from those images.",
];
const finalize = "Review every page and download the flattened copy.";
const useLocal = " Files stay on your device.";
const pdfRules: Rule[] = [
  ["Output", "PDF under the selected limit, measured in bytes."],
  [
    "Readability",
    "Review small text in the result. Compression may flatten pages into images.",
  ],
];
const photoQuality: Rule = [
  "Appearance",
  "Use a clear, well-lit colour photo from the camera. Review for filters and edits.",
];
const faq = (question: string, answer: string) => ({ question, answer });

export const LOCAL_TOOLS = {
  "remove-password-from-pdf": {
    name: "Remove Password from PDF",
    description:
      "Use the password you already know to save a PDF that opens without a prompt.",
    seoDescription:
      "Remove a known PDF password on your device. Open password-protected PDFs and save an unencrypted copy without uploading files or passwords.",
    engine: "unlock",
    steps: [
      "Choose the PDF you want to unlock.",
      "Enter its opening password if prompted. Files that open without a password unlock automatically.",
      "Download the unlocked copy and open it to confirm it no longer asks for a password.",
    ],
    rules: [
      ["Opening password", "Enter an authorized password for the file when prompted."],
      [
        "Permission locks",
        "A supported PDF that opens without a password can be saved as an unencrypted copy.",
      ],
      [
        "Output",
        "A separate PDF that can be opened without a password. Keep the original if you still need the protected version.",
      ],
    ],
    faq: [
      faq(
        "Can I remove a PDF password if I forgot it?",
        "Ask the sender for the password or an unlocked copy. The tool needs a valid password for a PDF that requires one to open.",
      ),
      faq(
        "Why did my PDF unlock without asking for a password?",
        "Some PDFs allow anyone to open them and still restrict actions such as printing or copying. The tool can remove those permission locks when the document opens with an empty password.",
      ),
      faq(
        "What does unsupported encryption mean?",
        "The PDF uses a security method this tool cannot read. Ask the sender for a copy protected by a standard PDF password or an unencrypted copy.",
      ),
    ],
  },
  "unlock-bank-statement-pdf": {
    name: "Unlock a Bank Statement PDF",
    description:
      "Use the password from your bank to save an unlocked statement for a lender, accountant, or application.",
    seoDescription:
      "Unlock a bank statement PDF with the password from your bank and save an unencrypted copy. Your statement and password stay on your device.",
    engine: "unlock",
    steps: [
      "Choose the original statement downloaded from your bank.",
      "Enter the opening password exactly as the bank specifies. Check its email or app for the password format.",
      "Download the unlocked statement. Check which pages and details the recipient needs before sharing.",
    ],
    rules: [
      [
        "Bank password",
        "Check the download instructions for the required password or how to form it.",
      ],
      [
        "Output",
        "A separate statement PDF without its opening password. Store it where only authorized people can access it.",
      ],
    ],
    faq: [
      faq(
        "Where do I find my bank statement password?",
        "Look in the bank’s statement email, download screen, or secure inbox. Banks use different formats, so follow the example for your statement.",
      ),
      faq(
        "Why isn’t my banking login password working?",
        "The PDF’s opening password may be different from your online banking password. Check the instructions that came with the statement.",
      ),
      faq(
        "Does unlocking hide account numbers or balances?",
        "Unlocking changes the PDF’s protection. The account numbers, balances, and transaction details remain visible in the copy.",
      ),
    ],
  },
  "remove-pages-from-pdf": {
    name: "Remove Pages from PDF",
    description:
      "Pick pages visually or type a range, then save the remaining pages at their original quality.",
    seoDescription:
      "Remove unwanted PDF pages by clicking thumbnails or entering page ranges. Download the remaining pages in order with text and vectors intact.",
    engine: "trim",
    steps: [
      "Choose your PDF to see numbered page thumbnails.",
      "Click pages to remove or enter a range such as 1, 3-5, 8.",
      "Confirm the page count and download the trimmed PDF.",
    ],
    rules: [
      ["Selection", "Use the original one-based page numbers. Keep at least one page."],
      [
        "Page quality",
        "Kept pages retain their source text, images, and vectors in their original order.",
      ],
      [
        "Document features",
        "Review bookmarks, interactive forms, and signatures before relying on the new PDF.",
      ],
    ],
    faq: [
      faq(
        "Can I remove several nonconsecutive pages at once?",
        "Yes. Click any combination of thumbnails or enter a comma-separated list with ranges, such as 1, 3-5, 8.",
      ),
      faq(
        "Will the kept pages still have selectable text?",
        "Yes, when the source pages have selectable text. The tool copies their PDF content and preserves their original quality.",
      ),
      faq(
        "Can I remove pages from a locked PDF?",
        "Use an unencrypted copy. If you know the opening password, use Toolbelt’s PDF password remover first.",
      ),
    ],
  },
  "redact-bank-statement-pdf": {
    name: "Redact a Bank Statement PDF",
    description:
      "Cover account numbers, routing numbers, and balances before sharing a statement.",
    seoDescription: `Permanently redact account numbers, routing numbers, and balances from bank statement PDFs in your browser.${useLocal}`,
    engine: "redact",
    detectors: ["Account number", "Routing number", "Balance"],
    auto: true,
    steps: [
      "Choose your statement and review the suggested account, routing, and balance boxes.",
      "Draw boxes over repeated values, including any in page headers or transaction summaries.",
      finalize,
    ],
    rules: [
      [
        "Common fields",
        "Account and routing numbers, opening and closing balances, and transaction amounts you need to withhold.",
      ],
      rasterRule,
    ],
    source: archives,
    faq: [
      faq(
        "Can I leave my name and statement dates visible?",
        "Yes. Cover only the requested fields and check what the recipient needs for verification.",
      ),
      faq(
        "Why did a balance go undetected?",
        "Statement layouts vary. Scanned statements and values far from balance labels often need boxes drawn by hand.",
      ),
    ],
  },
  "redact-ssn-from-pdf": {
    name: "Redact SSNs from a PDF",
    description:
      "Find Social Security numbers in PDF text and permanently black them out.",
    seoDescription: `Find and permanently cover Social Security numbers in a PDF with a local SSN scanner and redaction editor.${useLocal}`,
    engine: "redact",
    detectors: ["SSN"],
    auto: true,
    steps: [
      "Choose the PDF. SSN detection starts enabled.",
      "Check the detected boxes, then draw over masked, handwritten, or scanned SSNs as needed.",
      finalize,
    ],
    rules: [
      [
        "SSN patterns",
        "Formatted nine-digit SSNs and plain nine-digit numbers beside an SSN label.",
      ],
      rasterRule,
    ],
    source: archives,
    faq: [
      faq(
        "Will an SSN printed on a scan be detected?",
        "Detection searches the PDF text layer. Use a manual box when a scan has no searchable text.",
      ),
      faq(
        "Can the SSN be recovered by copying text?",
        "The export contains page images made after the boxes are burned in. There is no original text layer to copy.",
      ),
    ],
  },
  "redact-tax-return-pdf": {
    name: "Redact a Tax Return PDF",
    description:
      "Cover SSNs, EINs, routing numbers, and other sensitive fields on a tax return.",
    seoDescription: `Permanently redact taxpayer IDs and bank details from tax return PDFs using local SSN, EIN, and routing number detection.${useLocal}`,
    engine: "redact",
    detectors: ["SSN", "EIN", "Routing number", "Account number"],
    auto: true,
    steps: [
      "Choose the return and review detected tax IDs and bank details.",
      "Check spouse and dependent sections, refund instructions, and attached schedules for repeated numbers.",
      finalize,
    ],
    rules: [
      [
        "Common fields",
        "Taxpayer and dependent SSNs, employer EINs, and direct-deposit instructions.",
      ],
      rasterRule,
    ],
    source: archives,
    faq: [
      faq(
        "Does the scan include attached W-2s and schedules?",
        "It checks searchable text on every page of the chosen PDF. Review each attachment for identifiers and signatures.",
      ),
      faq(
        "Should I give the same redacted return to every recipient?",
        "Confirm what each recipient requires before covering income, identity, or bank fields.",
      ),
    ],
  },
  "redact-contract-pdf": {
    name: "Redact a Contract PDF",
    description:
      "Cover contract prices, contact details, and signatures before sharing a copy.",
    seoDescription: `Permanently black out contract prices, emails, phone numbers, and signatures in a PDF using a browser-based redaction editor.${useLocal}`,
    engine: "redact",
    detectors: ["Price", "Email", "Phone", "Signature"],
    auto: true,
    steps: [
      "Choose the contract and review suggested prices and contact details.",
      "Draw boxes over actual signatures, initials, and commercial terms in exhibits.",
      finalize,
    ],
    rules: [
      [
        "Common fields",
        "Fees, rate tables, emails, phone numbers, and handwritten or digital signature appearances.",
      ],
      rasterRule,
    ],
    source: archives,
    faq: [
      faq(
        "Will signature detection cover the entire signature?",
        "It can suggest areas beside signature labels. Draw or expand boxes over every visible signature and initials.",
      ),
      faq(
        "Does the redacted copy retain digital signature validity?",
        "The new PDF contains page images. Keep the original signed contract for verification.",
      ),
    ],
  },
  "compress-pdf-for-uscis": {
    name: "Compress a PDF for USCIS",
    description: "Get a PDF under 12 MB and check whether it is encrypted.",
    seoDescription: `Compress a PDF below 12 MB for USCIS and check for password protection or encryption before uploading evidence.${useLocal}`,
    engine: "compress",
    options: { kind: "pdf", limit: 12000000, uscis: true },
    steps: [
      "Choose your evidence PDF and check for an encryption warning.",
      "Compress to under 12 MB, then open the result and check that all pages are readable.",
      "Upload the checked file in the relevant USCIS evidence section.",
    ],
    rules: [
      ["Evidence size", "Up to 12 MB per file."],
      ["Formats", "Generally PDF, JPG, or JPEG. Some forms also accept TIF or TIFF."],
      ["Security", "Use a file without encryption or password protection."],
    ],
    source: {
      label: "USCIS online filing tips",
      url: "https://www.uscis.gov/file-online/tips-for-filing-forms-online",
    },
    faq: [
      faq(
        "What if my USCIS evidence is password-protected?",
        "Export an unprotected copy from the original source, then select that copy. USCIS instructs applicants to submit unencrypted evidence.",
      ),
      faq(
        "Can I use this on a digitally signed filing form?",
        "A rasterized copy loses digital signature verification and form fields. Check the filing instructions and verify the resulting document before submission.",
      ),
    ],
  },
  "compress-pdf-for-ucas": {
    name: "Compress a PDF for UCAS",
    description: "Get a supporting PDF under the 5 MB limit for 2027 entry.",
    seoDescription: `Compress a PDF below the UCAS 5 MB limit and check the accepted formats and upload limits for 2027 entry.${useLocal}`,
    engine: "compress",
    options: { kind: "pdf", limit: 5000000 },
    steps: [
      "Choose the supporting PDF requested in your application.",
      "Compress to under 5 MB and confirm qualification details and stamps remain readable.",
      "Add the document to the appropriate application section.",
    ],
    rules: [
      ["Per-file limit", "Up to 5 MB for 2027 entry."],
      ["Formats", "PDF, JPEG, JPG, PNG, DOC, DOCX, or ODT."],
      ["Upload counts", "Five at a time, up to 30 per application."],
      ["Security", "Use a file without password protection."],
    ],
    source: {
      label: "UCAS application document guidance",
      url: "https://www.ucas.com/applying/applying-to-university/uploading-documents-to-your-application",
    },
    faq: [
      faq(
        "Does the 5 MB UCAS limit apply to all documents combined?",
        "UCAS applies 5 MB to each document. You can add up to 30 documents, five at a time.",
      ),
      faq(
        "Which documents should I attach?",
        "Use the documents requested in the relevant application section. Follow any separate upload instructions from your universities.",
      ),
    ],
  },
  "compress-us-visa-photo-240kb": {
    name: "Compress a U.S. Visa Photo to 240 KB",
    description: "Crop to a square and export a JPEG within the U.S. visa photo limits.",
    seoDescription: `Crop and compress a U.S. visa photo to a square sRGB JPEG at or under 240 KB with a 20:1 compression ratio check.${useLocal}`,
    engine: "compress",
    options: { kind: "visa", limit: 240000 },
    steps: [
      "Choose your original photo and adjust the square crop to frame your head.",
      "Compress and check dimensions, file size, and compression ratio.",
      "Review the picture before submitting. Never digitally alter your facial appearance.",
    ],
    rules: [
      ["File", "JPEG, up to 240 KB."],
      ["Dimensions", "Square, from 600 × 600 through 1200 × 1200 pixels."],
      [
        "Colour and compression",
        "24-bit sRGB colour, with a compression ratio of 20:1 or lower.",
      ],
      [
        "Appearance",
        "Avoid digital enhancement or alterations that change how you look.",
      ],
    ],
    source: {
      label: "U.S. State Department digital image requirements",
      url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html",
    },
    faq: [
      faq(
        "Why does the visa photo show a lower output resolution?",
        "Reducing resolution can make it possible to meet the file limit while keeping the RGB-to-JPEG compression ratio at or below 20:1.",
      ),
      faq(
        "Can a technical pass confirm my photo will be accepted?",
        "The visa authority decides acceptance. Review head size, background, expression, and other photo requirements in the official guidance.",
      ),
    ],
  },
  "compress-pdf-to-500kb": {
    name: "Compress a PDF to 500 KB",
    description: "Get a PDF under 500 KB or enter your own size limit.",
    seoDescription: `Compress a PDF below 500 KB or set a custom limit. Compare the original and output sizes before downloading.${useLocal}`,
    engine: "compress",
    options: { kind: "pdf", limit: 500000, custom: true },
    steps: [
      "Choose the PDF you want to send.",
      "Keep the 500 KB target or enter the limit given by your recipient.",
      "Compress, then review small print before sharing the result.",
    ],
    rules: pdfRules,
    source: byteUnits,
    faq: [
      faq(
        "Can I compress a multicolour brochure to 500 KB?",
        "Results depend on its page count and detail. Review diagrams and fine print at normal reading size after compression.",
      ),
      faq(
        "How does the custom KB limit work?",
        "Each KB is 1,000 bytes. A successful result is strictly smaller than the number you enter.",
      ),
    ],
  },
  "compress-pdf-to-200kb": {
    name: "Compress a PDF to 200 KB",
    description:
      "Get a PDF under 200 KB or enter a custom target for a small attachment.",
    seoDescription: `Compress a PDF below 200 KB or set a custom KB cap. Check the exact result size and reduction before saving.${useLocal}`,
    engine: "compress",
    options: { kind: "pdf", limit: 200000, custom: true },
    steps: [
      "Choose the PDF and confirm the limit for your attachment.",
      "Run compression and review the final file size.",
      "Inspect text, stamps, and signatures at reading size before sending.",
    ],
    rules: pdfRules,
    source: byteUnits,
    faq: [
      faq(
        "Why might a long scan miss the 200 KB target?",
        "Each page needs enough pixels to be legible. Use a higher limit when the recipient allows it, or submit separate files if their portal permits it.",
      ),
      faq(
        "Will all PDF pages be kept?",
        "Yes. The compressor tries to keep every page in order while reducing the size.",
      ),
    ],
  },
  "compress-image-to-100kb": {
    name: "Compress an Image to 100 KB",
    description: "Get a JPG, PNG, or WebP image under 100 KB.",
    seoDescription: `Compress a JPG, PNG, or WebP image to under 100 KB in your browser and compare file sizes before downloading.${useLocal}`,
    engine: "compress",
    options: { kind: "image", limit: 100000 },
    steps: [
      "Choose a JPG, PNG, or WebP image.",
      "Compress to under 100 KB and compare the two file sizes.",
      "Check the picture and save it in the displayed format.",
    ],
    rules: [
      ["Input and output", "JPG, PNG, or WebP."],
      ["Target", "Below 100,000 bytes."],
      ["Clarity", "The tool reduces quality or dimensions as needed."],
    ],
    source: byteUnits,
    faq: [
      faq(
        "Can I keep a transparent PNG?",
        "Yes. PNG output preserves transparency, with dimensions reduced when needed to fit.",
      ),
      faq(
        "Will a photo keep its original dimensions?",
        "The tool tries the original dimensions first. It reduces dimensions only when needed to fit the size budget.",
      ),
    ],
  },
  "uk-passport-photo-checker": {
    name: "UK Passport Photo Checker",
    description:
      "Check the original photo’s size, dimensions, and metadata without editing it.",
    seoDescription:
      "Check a UK passport photo for the 50 KB to 10 MB range, minimum 600 × 750 dimensions, and signs of editing. The original stays untouched.",
    engine: "check",
    visa: false,
    steps: [
      "Choose the original photo from your camera.",
      "Review the technical checks and confirm the photo is clear, in colour, and unaltered.",
      "Use the original in your application. HM Passport Office handles cropping.",
    ],
    rules: [
      ["File size", "50 KB through 10 MB."],
      ["Minimum dimensions", "600 × 750 pixels."],
      photoQuality,
      [
        "Framing",
        "Include head, shoulders, and upper body. Let the passport service crop it.",
      ],
    ],
    source: {
      label: "GOV.UK digital passport photo rules",
      url: "https://www.gov.uk/photos-for-passports",
    },
    faq: [
      faq(
        "Should I crop my passport photo to centre my face?",
        "Leave the original frame intact. The passport service crops the image during the application.",
      ),
      faq(
        "Does an empty editing-software field prove the photo is original?",
        "Editing software can remove metadata. Confirm you are using the untouched camera file.",
      ),
    ],
  },
  "uk-visa-photo-checker": {
    name: "UK Visa Photo Checker",
    description:
      "Check a portrait JPEG against UK visa photo requirements without editing the file.",
    seoDescription:
      "Check a UK visa photo for JPEG format, portrait orientation, 600 × 750 pixels, 50 KB to 6 MB, and editing-software metadata.",
    engine: "check",
    visa: true,
    steps: [
      "Choose the original JPEG photo.",
      "Review format, dimensions, portrait orientation, and size.",
      "Confirm the photo is in colour, unaltered, and neither mirrored nor flipped.",
    ],
    rules: [
      ["File", "JPG or JPEG, 50 KB through 6 MB."],
      ["Dimensions", "Portrait orientation, at least 600 × 750 pixels."],
      photoQuality,
      ["Orientation", "Use a photo with no mirroring or flipping."],
    ],
    source: {
      label: "GOV.UK visa and permission photo guidance",
      url: "https://www.gov.uk/guidance/how-to-take-a-photo-for-a-visa-application-or-permission",
    },
    faq: [
      faq(
        "Can I turn a landscape photo into a portrait visa photo?",
        "Retake the photo with the camera held vertically. Use the new, unaltered JPEG.",
      ),
      faq(
        "What if my UK visa photo exceeds 6 MB?",
        "Retake it using an appropriate camera resolution or file-size setting so the original JPEG is within the required range.",
      ),
    ],
  },
} satisfies Record<string, Route>;

export type LocalSlug = keyof typeof LOCAL_TOOLS;
export function localRoute(slug: LocalSlug): Route {
  return LOCAL_TOOLS[slug];
}
