import { openImage } from "./canvas";

const editingSoftware =
  /photoshop|lightroom|affinity photo|capture one|\bgimp\b|snapseed|pixelmator|paint\.net|luminar|darktable|picsart|faceapp|photoleap|adobe firefly/i;
const decoder = new TextDecoder();

function readExif(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 8) return {};
  const little = view.getUint16(0) === 0x4949;
  if ((!little && view.getUint16(0) !== 0x4d4d) || view.getUint16(2, little) !== 42)
    return {};
  const ifd = view.getUint32(4, little);
  if (ifd > view.byteLength - 2) return {};
  const count = view.getUint16(ifd, little);
  let orientation: number | undefined;
  let software: string | undefined;
  for (let index = 0; index < count; index++) {
    const entry = ifd + 2 + index * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = view.getUint16(entry, little);
    const type = view.getUint16(entry + 2, little);
    const size = view.getUint32(entry + 4, little);
    if (tag === 0x0112 && type === 3 && size === 1) {
      orientation = view.getUint16(entry + 8, little);
    }
    if (tag === 0x0131 && type === 2 && size) {
      const offset = size <= 4 ? entry + 8 : view.getUint32(entry + 8, little);
      if (offset + size <= view.byteLength) {
        software = decoder.decode(bytes.subarray(offset, offset + size));
      }
    }
  }
  return { orientation, software };
}

export function readJpegMetadata(bytes: Uint8Array) {
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  let editor: string | undefined;
  let orientation: number | undefined;
  let components: number | undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (jpeg) {
    for (let offset = 2; offset + 4 <= bytes.length; ) {
      if (bytes[offset++] !== 0xff) break;
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) break;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > bytes.length) break;
      const data = bytes.subarray(offset + 2, offset + length);
      if (marker === 0xe1) {
        const identifier = decoder.decode(data.subarray(0, 34));
        if (identifier.startsWith("Exif\0\0")) {
          const exif = readExif(data.subarray(6));
          orientation ??= exif.orientation;
          editor ??= exif.software?.match(editingSoftware)?.[0];
        } else if (
          identifier.startsWith("http://ns.adobe.com/xap/1.0/") ||
          identifier.startsWith("http://ns.adobe.com/xmp/extension/")
        ) {
          editor ??= decoder.decode(data).match(editingSoftware)?.[0];
        }
      }
      if (marker === 0xed) editor ??= decoder.decode(data).match(editingSoftware)?.[0];
      const isFrame =
        marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame && data.length >= 6) components = data[5];
      offset += length;
    }
  }
  return { jpeg, editor, orientation, components };
}

export async function inspectPhoto(file: File) {
  const header = await file
    .slice(0, file.size > 10_000_000 ? 2_000_000 : file.size)
    .arrayBuffer();
  const metadata = readJpegMetadata(new Uint8Array(header));
  const image = await openImage(file).catch(() => undefined);
  return {
    ...metadata,
    width: image?.naturalWidth,
    height: image?.naturalHeight,
    validFormat:
      metadata.jpeg &&
      /\.jpe?g$/i.test(file.name) &&
      (!file.type || file.type === "image/jpeg" || file.type === "image/jpg"),
  };
}
