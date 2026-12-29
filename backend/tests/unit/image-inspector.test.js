import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inspectRasterImageBuffer } from "../../src/modules/media/imageInspector.js";

function makePngBuffer(width, height) {
  const buf = Buffer.alloc(33, 0);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = 2;
  return buf;
}

function makeJpegBuffer(width, height) {
  const buf = Buffer.alloc(30, 0);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  buf.writeUInt16BE(10, 4);
  buf.write("JFIF\0", 6, "ascii");
  buf[14] = 0xff;
  buf[15] = 0xc0;
  buf.writeUInt16BE(11, 16);
  buf[18] = 8;
  buf.writeUInt16BE(height, 19);
  buf.writeUInt16BE(width, 21);
  buf[23] = 3;
  buf[27] = 0xff;
  buf[28] = 0xd9;
  return buf;
}

function makeWebpVp8xBuffer(width, height) {
  const buf = Buffer.alloc(30, 0);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(22, 4);
  buf.write("WEBP", 8, "ascii");
  buf.write("VP8X", 12, "ascii");
  buf.writeUInt32LE(10, 16);
  buf.writeUIntLE(width - 1, 24, 3);
  buf.writeUIntLE(height - 1, 27, 3);
  return buf;
}

function makeWebpVp8lBuffer(width, height) {
  const buf = Buffer.alloc(30, 0);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(22, 4);
  buf.write("WEBP", 8, "ascii");
  buf.write("VP8L", 12, "ascii");
  buf.writeUInt32LE(10, 16);
  buf[20] = 0x2f;
  const packed = ((height - 1) << 14) | (width - 1);
  buf.writeUInt32LE(packed >>> 0, 21);
  return buf;
}

function makeWebpVp8Buffer(width, height) {
  const buf = Buffer.alloc(30, 0);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(22, 4);
  buf.write("WEBP", 8, "ascii");
  buf.write("VP8 ", 12, "ascii");
  buf.writeUInt32LE(10, 16);
  buf[23] = 0x9d;
  buf[24] = 0x01;
  buf[25] = 0x2a;
  buf.writeUInt16LE(width & 0x3fff, 26);
  buf.writeUInt16LE(height & 0x3fff, 28);
  return buf;
}

describe("imageInspector", () => {
  it("accepts valid PNG, JPEG, and WebP (VP8X, VP8L, VP8) headers with accurate dimensions", () => {
    const png = inspectRasterImageBuffer(makePngBuffer(320, 240), "image/png");
    assert.equal(png.mimeType, "image/png");
    assert.equal(png.extension, "png");
    assert.equal(png.width, 320);
    assert.equal(png.height, 240);
    assert.match(png.sha256, /^[a-f0-9]{64}$/);

    const jpeg = inspectRasterImageBuffer(makeJpegBuffer(640, 480), "image/jpeg");
    assert.equal(jpeg.mimeType, "image/jpeg");
    assert.equal(jpeg.extension, "jpg");
    assert.equal(jpeg.width, 640);
    assert.equal(jpeg.height, 480);

    const jpegAlias = inspectRasterImageBuffer(makeJpegBuffer(128, 96), "image/jpg; charset=binary");
    assert.equal(jpegAlias.mimeType, "image/jpeg");

    const vp8x = inspectRasterImageBuffer(makeWebpVp8xBuffer(800, 600), "image/webp");
    assert.equal(vp8x.mimeType, "image/webp");
    assert.equal(vp8x.extension, "webp");
    assert.equal(vp8x.width, 800);
    assert.equal(vp8x.height, 600);

    const vp8l = inspectRasterImageBuffer(makeWebpVp8lBuffer(160, 120), "image/webp");
    assert.equal(vp8l.width, 160);
    assert.equal(vp8l.height, 120);

    const vp8 = inspectRasterImageBuffer(makeWebpVp8Buffer(400, 300), "image/webp");
    assert.equal(vp8.width, 400);
    assert.equal(vp8.height, 300);
  });

  it("rejects SVG, XML, HTML, polyglot payloads, and unsupported MIME types", () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"></svg>');
    assert.throws(() => inspectRasterImageBuffer(svg, "image/svg+xml"), {
      statusCode: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });

    assert.throws(() => inspectRasterImageBuffer(svg, "image/png"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    const xml = Buffer.from('<?xml version="1.0"?><svg width="64" height="64"/>');
    assert.throws(() => inspectRasterImageBuffer(xml, "image/webp"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    const html = Buffer.from("<!DOCTYPE html><html><script>alert(1)</script></html>");
    assert.throws(() => inspectRasterImageBuffer(html, "image/jpeg"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    const gifHeader = Buffer.alloc(32, 0);
    gifHeader.write("GIF89a", 0, "ascii");
    assert.throws(() => inspectRasterImageBuffer(gifHeader, "image/gif"), {
      statusCode: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  });

  it("rejects MIME mismatches, truncated buffers, tiny images, oversized dimensions, and pixel bombs", () => {
    assert.throws(() => inspectRasterImageBuffer(makePngBuffer(100, 100), "image/jpeg"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    assert.throws(() => inspectRasterImageBuffer(Buffer.alloc(10), "image/png"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    assert.throws(() => inspectRasterImageBuffer(Buffer.alloc(40, 0xaa), "image/webp"), {
      statusCode: 422,
      code: "INVALID_MEDIA_FORMAT",
    });

    assert.throws(() => inspectRasterImageBuffer(makePngBuffer(16, 16), "image/png"), {
      statusCode: 422,
      code: "INVALID_MEDIA_DIMENSIONS",
    });

    assert.throws(() => inspectRasterImageBuffer(makePngBuffer(6001, 100), "image/png"), {
      statusCode: 422,
      code: "INVALID_MEDIA_DIMENSIONS",
    });

    assert.throws(() => inspectRasterImageBuffer(makePngBuffer(5500, 5000), "image/png"), {
      statusCode: 422,
      code: "INVALID_MEDIA_DIMENSIONS",
    });
  });
});
