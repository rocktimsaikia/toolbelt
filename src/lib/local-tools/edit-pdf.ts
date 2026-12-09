import type { PDFDocument as Document, PDFObject } from "@cantoo/pdf-lib";

const loadOptions = { updateMetadata: false, preserveXFA: true };

export type UnlockResult =
  | { kind: "unprotected" | "password" | "wrong" | "unsupported" | "corrupt" }
  | { kind: "unlocked"; blob: Blob };

async function pdfBlob(document: Document) {
  const bytes = await document.save({ updateFieldAppearances: false });
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

function removeUnreferencedObjects(
  document: Document,
  lib: typeof import("@cantoo/pdf-lib"),
) {
  const { context } = document;
  const { Root, Info, ID } = context.trailerInfo;
  const pending = [Root, Info, ID];
  const visited = new Set<PDFObject>();
  while (pending.length) {
    const object = pending.pop();
    if (!object || visited.has(object)) continue;
    visited.add(object);

    if (object instanceof lib.PDFRef) {
      pending.push(context.lookup(object));
    } else if (object instanceof lib.PDFStream) {
      pending.push(object.dict);
    } else if (object instanceof lib.PDFDict) {
      for (const [, value] of object.entries()) pending.push(value);
    } else if (object instanceof lib.PDFArray) {
      for (let index = 0; index < object.size(); index++) pending.push(object.get(index));
    }
  }
  // A decrypted PDF can still contain old xref streams and encryption
  // dictionaries. Save only the objects reachable from the current trailer.
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!visited.has(ref)) context.delete(ref);
  }
}

export async function unlockPdf(file: File, password?: string): Promise<UnlockResult> {
  const lib = await import("@cantoo/pdf-lib");
  const { PDFDocument, EncryptedPDFError } = lib;
  try {
    const data = await file.arrayBuffer();
    if (password === undefined) {
      try {
        const original = await PDFDocument.load(data, loadOptions);
        return { kind: original.getPageCount() > 0 ? "unprotected" : "corrupt" };
      } catch (cause) {
        if (!(cause instanceof EncryptedPDFError)) return { kind: "corrupt" };
      }
    }

    let decrypted: Document;
    try {
      // The standard security handler accepts an explicit empty user password
      // for permissions-only documents. An omitted password does not decrypt.
      decrypted = await PDFDocument.load(data, {
        ...loadOptions,
        password: password ?? "",
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      if (/^(needs password|password incorrect)$/i.test(message)) {
        return { kind: password === undefined ? "password" : "wrong" };
      }
      if (
        /unknown encryption method|unsupported encryption algorithm|invalid key length|invalid crypt filter|unknown crypto method/i.test(
          message,
        )
      ) {
        return { kind: "unsupported" };
      }
      return { kind: "corrupt" };
    }

    const pages = decrypted.getPageCount();
    if (decrypted.isEncrypted || pages < 1) return { kind: "corrupt" };
    removeUnreferencedObjects(decrypted, lib);
    const blob = await pdfBlob(decrypted);
    const verified = await PDFDocument.load(await blob.arrayBuffer(), loadOptions);
    if (verified.isEncrypted || verified.getPageCount() !== pages)
      return { kind: "corrupt" };
    return { kind: "unlocked", blob };
  } catch {
    return { kind: "corrupt" };
  }
}

export async function trimPdf(file: File, removed: ReadonlySet<number>) {
  const { PDFDocument, PDFNull } = await import("@cantoo/pdf-lib");
  const source = await PDFDocument.load(await file.arrayBuffer(), loadOptions);
  const pages = source.getPages();
  const kept = source.getPageIndices().filter((index) => !removed.has(index + 1));
  if (!kept.length || kept.length === pages.length) {
    throw new Error("Select at least one page to remove and one page to keep.");
  }
  // A kept page may link to a removed page. Replace removed page references
  // before the copier traverses them so their streams cannot be imported.
  for (const index of removed) {
    const page = pages[index - 1];
    if (page) source.context.assign(page.ref, PDFNull);
  }
  const result = await PDFDocument.create({ updateMetadata: false });
  for (const page of await result.copyPages(source, kept)) result.addPage(page);
  return pdfBlob(result);
}
