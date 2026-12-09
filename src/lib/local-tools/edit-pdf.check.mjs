// Run with Node 24+ from the repo root: node src/lib/local-tools/edit-pdf.check.mjs
import assert from "node:assert/strict";
import { PDFArray, PDFDocument, PDFName } from "@cantoo/pdf-lib";
import { trimPdf, unlockPdf } from "./edit-pdf.ts";
import { formatPageRange, parsePageRange } from "./page-range.ts";

const source = await PDFDocument.create();
const first = source.addPage([400, 600]);
const removed = source.addPage([450, 600]);
source.addPage([500, 600]);
removed.drawText("Removed text");

const annotation = source.context.register(
  source.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [0, 0, 10, 10],
    Dest: source.context.obj([removed.ref, PDFName.of("Fit")]),
  }),
);
first.node.set(PDFName.of("Annots"), source.context.obj([annotation]));

const file = (bytes) => new File([bytes], "fixture.pdf", { type: "application/pdf" });
const plain = await source.save();
assert.equal((await unlockPdf(file(plain))).kind, "unprotected");

source.encrypt({ userPassword: "fixture-password", ownerPassword: "fixture-owner" });
const locked = file(await source.save());
assert.equal((await unlockPdf(locked)).kind, "password");
assert.equal((await unlockPdf(locked, "incorrect")).kind, "wrong");

const permissions = await PDFDocument.load(plain);
permissions.encrypt({ userPassword: "", ownerPassword: "fixture-owner" });
for (const result of [
  await unlockPdf(locked, "fixture-password"),
  await unlockPdf(file(await permissions.save())),
]) {
  assert.equal(result.kind, "unlocked");
  const reopened = await PDFDocument.load(await result.blob.arrayBuffer());
  assert.equal(reopened.isEncrypted, false);
  assert.equal(reopened.getPageCount(), 3);
}

const trimmed = await trimPdf(file(plain), new Set([2]));
const reopened = await PDFDocument.load(await trimmed.arrayBuffer());
assert.deepEqual(
  reopened.getPages().map((page) => page.getWidth()),
  [400, 500],
);
const annotations = reopened.getPages()[0].node.lookup(PDFName.of("Annots"), PDFArray);
const link = reopened.context.lookup(annotations.get(0));
const destination = link.lookup(PDFName.of("Dest"), PDFArray);
assert.equal(reopened.context.lookup(destination.get(0))?.toString() ?? "null", "null");
await assert.rejects(trimPdf(file(plain), new Set([1, 2, 3])));

assert.equal(formatPageRange(parsePageRange("1, 3 – 5, 5, 8", 8)), "1, 3-5, 8");
for (const input of ["0", "4-2", "4-9", "1,,2", "1,"]) {
  assert.equal(parsePageRange(input, 8), undefined);
}
console.log("PDF decryption, lossless page copying, and range checks passed.");
