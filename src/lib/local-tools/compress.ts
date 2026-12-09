import { canvasBlob, canvasScale, makeCanvas, openImage, releaseCanvas } from "./canvas";

export type CompressionResult = {
  blob: Blob;
  width?: number;
  height?: number;
  ratio?: number;
};

export type Crop = { x: number; y: number };

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const qualityFloor = 35;

async function imageType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const start = String.fromCharCode(...bytes);
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (start.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (start.startsWith("RIFF") && start.endsWith("WEBP")) return "image/webp";
  throw new Error("Choose a JPG, PNG, or WebP image.");
}

async function highestUnder<T extends { size: number }>(
  min: number,
  max: number,
  limit: number,
  encode: (value: number) => Promise<T | undefined>,
) {
  const top = await encode(max);
  if (top && top.size < limit) return { value: max, output: top };

  let best: { value: number; output: T } | undefined;
  let low = min;
  let high = max - 1;
  while (low <= high) {
    const value = Math.floor((low + high) / 2);
    const output = await encode(value);
    if (output && output.size < limit) {
      best = { value, output };
      low = value + 1;
    } else {
      high = value - 1;
    }
  }
  return best;
}

export async function compressPdf(
  file: File,
  limit: number,
): Promise<CompressionResult | undefined> {
  const { openPdf, encrypted, rebuildPdf } = await import("./pdf");
  const pdf = await openPdf(file);
  try {
    if (await encrypted(pdf)) {
      throw new Error(
        "This PDF is encrypted. Choose an unencrypted copy. USCIS and UCAS require files without encryption or password protection.",
      );
    }
    if (file.size < limit) return { blob: new Blob([file], { type: "application/pdf" }) };
    const dpi = await highestUnder(24, 180, limit, (dpi) =>
      rebuildPdf(pdf, dpi / 72, qualityFloor / 100, undefined, limit),
    );
    if (!dpi) return undefined;
    const quality = await highestUnder(qualityFloor + 1, 95, limit, (quality) =>
      rebuildPdf(pdf, dpi.value / 72, quality / 100, undefined, limit),
    );
    return { blob: quality?.output ?? dpi.output };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function compressImage(
  file: File,
  limit: number,
  crop?: Crop,
): Promise<CompressionResult | undefined> {
  const sourceType = await imageType(file);
  const type = crop ? "image/jpeg" : sourceType;
  const image = await openImage(file);
  const { naturalWidth, naturalHeight } = image;
  const side = Math.min(naturalWidth, naturalHeight);
  if (crop && side < 600) {
    throw new Error(
      "Choose a photo that is at least 600 pixels wide and 600 pixels tall.",
    );
  }
  if (!crop && file.size < limit)
    return {
      blob: file.slice(0, file.size, type),
      width: naturalWidth,
      height: naturalHeight,
    };

  const canvas = makeCanvas(1, 1);
  const ctx = canvas.getContext("2d", {
    colorSpace: "srgb",
    alpha: type !== "image/jpeg",
  });
  if (!ctx) throw new Error("Drawing is unavailable in this browser.");
  const scale = canvasScale(naturalWidth, naturalHeight);
  const originalLong = Math.max(naturalWidth, naturalHeight);
  const maxSize = crop ? Math.min(side, 1200) : Math.floor(originalLong * scale);
  const widthAt = (size: number) =>
    crop ? size : Math.max(1, Math.round((naturalWidth * size) / originalLong));
  const heightAt = (size: number) =>
    crop ? size : Math.max(1, Math.round((naturalHeight * size) / originalLong));
  const encode = (size: number, quality: number) => {
    canvas.width = widthAt(size);
    canvas.height = heightAt(size);
    if (type === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = "high";
    if (crop) {
      const x = (naturalWidth - side) * crop.x;
      const y = (naturalHeight - side) * crop.y;
      ctx.drawImage(image, x, y, side, side, 0, 0, size, size);
    } else {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    return canvasBlob(canvas, type, quality / 100);
  };

  try {
    const byteCeiling = crop ? limit + 1 : limit;
    // The visa ratio uses the uncompressed 24-bit RGB size. Starting with the
    // highest feasible ratio-bound resolution lets the search spend bytes on detail.
    const ratioCeiling = crop
      ? Math.min(maxSize, Math.floor(Math.sqrt((limit * 20) / 3)))
      : maxSize;
    const dimensions = await highestUnder(
      crop ? 600 : 1,
      ratioCeiling,
      byteCeiling,
      (size) => encode(size, qualityFloor),
    );
    if (!dimensions) return undefined;
    const { value: size } = dimensions;
    const quality =
      type === "image/png"
        ? undefined
        : await highestUnder(qualityFloor + 1, 100, byteCeiling, (quality) =>
            encode(size, quality),
          );
    const blob = quality?.output ?? dimensions.output;
    const ratio = crop ? (size * size * 3) / blob.size : undefined;
    if (ratio !== undefined && ratio > 20) {
      // A lower resolution can satisfy both limits when a very smooth photo
      // compresses below the minimum byte size at the selected dimensions.
      const smaller = Math.min(size - 1, Math.floor(Math.sqrt((blob.size * 20) / 3)));
      for (const next of new Set([smaller, 600])) {
        if (next < 600 || next >= size) continue;
        const candidate = await highestUnder(1, 100, byteCeiling, (quality) =>
          encode(next, quality),
        );
        if (candidate && next * next * 3 <= candidate.output.size * 20) {
          return {
            blob: candidate.output,
            width: next,
            height: next,
            ratio: (next * next * 3) / candidate.output.size,
          };
        }
      }
      return undefined;
    }
    return { blob, width: widthAt(size), height: heightAt(size), ratio };
  } finally {
    releaseCanvas(canvas);
  }
}
