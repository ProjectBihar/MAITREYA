/**
 * Intrinsic pixel dimensions of a raster image, read straight out of the
 * file header.
 *
 * The share card has to place its cover precisely when the editor has chosen a
 * focal point: the renderer crops `cover` through the middle of the picture and
 * ignores where the editor wanted the crop to sit, so the card positions the
 * image itself and needs the source size to do the same arithmetic CSS does.
 *
 * Deliberately dependency-free — `image-size` and friends are not installed,
 * and pulling one in for four header formats would be a poor trade. Everything
 * here reads only the first few hundred bytes; nothing is decoded.
 */

export type ImageSize = {
  width: number;
  height: number;
};

const big16 = (bytes: Uint8Array, offset: number): number =>
  (bytes[offset] << 8) | bytes[offset + 1];

const big32 = (bytes: Uint8Array, offset: number): number =>
  ((bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]) >>>
  0;

const little16 = (bytes: Uint8Array, offset: number): number =>
  bytes[offset] | (bytes[offset + 1] << 8);

const little24 = (bytes: Uint8Array, offset: number): number =>
  bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);

const ascii = (bytes: Uint8Array, offset: number, length: number): string => {
  let out = "";
  for (let i = 0; i < length && offset + i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
};

/** PNG signature is fixed, so the IHDR sitting at byte 16 is unambiguous. */
function fromPng(bytes: Uint8Array): ImageSize | null {
  if (bytes.length < 24) return null;
  return { width: big32(bytes, 16), height: big32(bytes, 20) };
}

/** GIF puts its logical screen descriptor immediately after the header. */
function fromGif(bytes: Uint8Array): ImageSize | null {
  if (bytes.length < 10) return null;
  return { width: little16(bytes, 6), height: little16(bytes, 8) };
}

/** WebP is a RIFF container with three possible chunk formats inside. */
function fromWebp(bytes: Uint8Array): ImageSize | null {
  if (bytes.length < 30) return null;
  const chunk = ascii(bytes, 12, 4);

  if (chunk === "VP8X") {
    // Canvas size is stored as width-1 and height-1, three bytes each.
    return {
      width: little24(bytes, 24) + 1,
      height: little24(bytes, 27) + 1,
    };
  }

  if (chunk === "VP8L") {
    // Lossless: a signature byte followed by fourteen bits of width and
    // fourteen bits of height, each stored one less than the real value.
    const bits = big32(bytes, 21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >>> 14) & 0x3fff) + 1,
    };
  }

  if (chunk === "VP8 ") {
    // Lossy: three-byte frame tag, a three-byte sync code, then the size.
    if (ascii(bytes, 23, 3) !== "\x9d\x01\x2a") return null;
    return {
      width: little16(bytes, 26) & 0x3fff,
      height: little16(bytes, 28) & 0x3fff,
    };
  }

  return null;
}

/**
 * JPEG is a chain of length-prefixed segments. The frame header (SOFn) is the
 * only one carrying the image size, and it is never the first marker — so walk
 * the chain rather than guessing an offset.
 */
function fromJpeg(bytes: Uint8Array): ImageSize | null {
  let offset = 2;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = bytes[offset + 1];

    // Standalone markers carry no payload.
    if (
      marker === 0x01 ||
      marker === 0xd8 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      offset += 2;
      continue;
    }

    if (offset + 3 >= bytes.length) return null;
    const length = big16(bytes, offset + 2);
    if (length < 2) return null;

    // SOF0-SOF15, minus the four markers reserved for other purposes.
    const isFrameHeader =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;

    if (isFrameHeader) {
      // [len][precision][height][width]
      if (offset + 8 >= bytes.length) return null;
      return { height: big16(bytes, offset + 5), width: big16(bytes, offset + 7) };
    }

    // End of image, or start of scan: nothing readable follows.
    if (marker === 0xd9 || marker === 0xda) return null;

    offset += 2 + length;
  }

  return null;
}

/**
 * Read the dimensions from a buffer, or `null` for anything this does not
 * recognise. A `null` never fails the share card — the caller falls back to the
 * plain centred crop, which is the behaviour of every article that has not set
 * a focal point.
 */
export function probeImageSize(bytes: Uint8Array): ImageSize | null {
  if (bytes.length < 16) return null;

  // PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return fromPng(bytes);
  }

  // GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return fromGif(bytes);
  }

  // WEBP
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    return fromWebp(bytes);
  }

  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    return fromJpeg(bytes);
  }

  return null;
}

/**
 * Fetch an image and read its header. Returns `null` rather than throwing: a
 * missing cover, a signed URL that has expired or a format this does not know
 * must never take the share card down with it.
 */
export async function readImageSize(url: string): Promise<ImageSize | null> {
  try {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) return null;

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return null;

    return probeImageSize(new Uint8Array(buffer));
  } catch {
    return null;
  }
}
