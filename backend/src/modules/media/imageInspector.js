import crypto from "node:crypto";
import { AppError } from "../../middleware/errors.js";

const ALLOWED_IMAGE_MIME_TYPES = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/webp", "webp"],
]);

const MIN_DIMENSION = 32;
const MAX_DIMENSION = 6000;
const MAX_PIXELS = 25000000;

const JPEG_SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function normalizeDeclaredMime(rawMime) {
  if (typeof rawMime !== "string") {
    return "";
  }
  const base = rawMime.split(";")[0].trim().toLowerCase();
  if (base === "image/jpg") {
    return "image/jpeg";
  }
  return base;
}

function rejectTextOrMarkupPrefix(buffer) {
  const head = buffer.subarray(0, Math.min(buffer.length, 256)).toString("utf8").trimStart().toLowerCase();
  if (
    head.startsWith("<svg") ||
    head.startsWith("<?xml") ||
    head.startsWith("<!doctype") ||
    head.startsWith("<html") ||
    head.startsWith("<script") ||
    head.includes("<svg")
  ) {
    throw new AppError({
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
      message: "SVG, XML, and HTML uploads are not permitted",
    });
  }
}

function parsePngDimensions(buffer) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length < 24) {
    return null;
  }
  for (let index = 0; index < signature.length; index += 1) {
    if (buffer[index] !== signature[index]) {
      return null;
    }
  }
  if (buffer.subarray(12, 16).toString("ascii") !== "IHDR") {
    return null;
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { mimeType: "image/png", extension: "png", width, height };
}

function parseJpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 1 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      return null;
    }
    while (offset < buffer.length && buffer[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buffer.length) {
      return null;
    }
    const marker = buffer[offset];
    offset += 1;

    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    if (offset + 2 > buffer.length) {
      return null;
    }
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) {
      return null;
    }
    if (JPEG_SOF_MARKERS.has(marker)) {
      if (segmentLength < 7 || offset + 7 > buffer.length) {
        return null;
      }
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      return { mimeType: "image/jpeg", extension: "jpg", width, height };
    }
    offset += segmentLength;
  }
  return null;
}

function parseWebpDimensions(buffer) {
  if (buffer.length < 30) {
    return null;
  }
  if (
    buffer.subarray(0, 4).toString("ascii") !== "RIFF" ||
    buffer.subarray(8, 12).toString("ascii") !== "WEBP"
  ) {
    return null;
  }
  const chunkType = buffer.subarray(12, 16).toString("ascii");
  const chunkSize = buffer.readUInt32LE(16);
  const chunkStart = 20;
  if (chunkStart + Math.min(chunkSize, 10) > buffer.length) {
    return null;
  }

  if (chunkType === "VP8X") {
    if (chunkStart + 10 > buffer.length) {
      return null;
    }
    const width = 1 + buffer.readUIntLE(chunkStart + 4, 3);
    const height = 1 + buffer.readUIntLE(chunkStart + 7, 3);
    return { mimeType: "image/webp", extension: "webp", width, height };
  }

  if (chunkType === "VP8L") {
    if (chunkStart + 5 > buffer.length || buffer[chunkStart] !== 0x2f) {
      return null;
    }
    const bits = buffer.readUInt32LE(chunkStart + 1);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { mimeType: "image/webp", extension: "webp", width, height };
  }

  if (chunkType === "VP8 ") {
    if (
      chunkStart + 10 > buffer.length ||
      buffer[chunkStart + 3] !== 0x9d ||
      buffer[chunkStart + 4] !== 0x01 ||
      buffer[chunkStart + 5] !== 0x2a
    ) {
      return null;
    }
    const width = buffer.readUInt16LE(chunkStart + 6) & 0x3fff;
    const height = buffer.readUInt16LE(chunkStart + 8) & 0x3fff;
    return { mimeType: "image/webp", extension: "webp", width, height };
  }

  return null;
}

export function inspectRasterImageBuffer(buffer, declaredMimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24) {
    throw new AppError({
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
      message: "Uploaded file is empty or not a valid raster image",
    });
  }

  const normalizedMime = normalizeDeclaredMime(declaredMimeType);
  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
    throw new AppError({
      statusCode: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Only WebP, PNG, and JPEG image uploads are allowed",
    });
  }

  rejectTextOrMarkupPrefix(buffer);

  const detected =
    parsePngDimensions(buffer) ||
    parseWebpDimensions(buffer) ||
    parseJpegDimensions(buffer);

  if (!detected) {
    throw new AppError({
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
      message: "Uploaded bytes do not match a valid WebP, PNG, or JPEG image",
    });
  }

  if (detected.mimeType !== normalizedMime) {
    throw new AppError({
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
      message: `Content-Type ${normalizedMime} does not match detected image format ${detected.mimeType}`,
    });
  }

  if (
    !Number.isInteger(detected.width) ||
    !Number.isInteger(detected.height) ||
    detected.width < MIN_DIMENSION ||
    detected.height < MIN_DIMENSION ||
    detected.width > MAX_DIMENSION ||
    detected.height > MAX_DIMENSION ||
    detected.width * detected.height > MAX_PIXELS
  ) {
    throw new AppError({
      statusCode: 422,
      code: "INVALID_MEDIA_DIMENSIONS",
      message: `Image dimensions must be between ${MIN_DIMENSION}x${MIN_DIMENSION} and ${MAX_DIMENSION}x${MAX_DIMENSION} pixels (max 25M pixels)`,
    });
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return {
    mimeType: detected.mimeType,
    extension: detected.extension,
    width: detected.width,
    height: detected.height,
    byteSize: buffer.length,
    sha256,
  };
}
