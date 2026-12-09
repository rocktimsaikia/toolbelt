export function canvasBlob(canvas: HTMLCanvasElement, mime: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === mime) resolve(blob);
        else
          reject(new Error("This browser could not encode the requested file format."));
      },
      mime,
      quality,
    );
  });
}

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Keep backing stores within a practical browser canvas size, including iOS Safari.
export function canvasScale(width: number, height: number) {
  return Math.min(
    1,
    8192 / width,
    8192 / height,
    Math.sqrt(16_000_000 / (width * height)),
  );
}

export function releaseCanvas(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = 1;
}

export function openImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be read as an image."));
    };
    image.src = url;
  });
}
