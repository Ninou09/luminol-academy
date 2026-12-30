import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const publicFile = (name) =>
  readFileSync(new URL(`../apps/web/public/${name}`, import.meta.url));
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function verifyPng(bytes, width, height) {
  expect(bytes.subarray(0, 8)).toEqual(signature);
  let offset = 8,
    ended = false,
    foundHeader = false;
  const compressed = [];
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    expect(offset + 12 + length, 'complete PNG chunk').toBeLessThanOrEqual(
      bytes.length,
    );
    const type = bytes.subarray(offset + 4, offset + 8).toString('ascii');
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    expect(
      crc32(bytes.subarray(offset + 4, offset + 8 + length)),
      `CRC ${type}`,
    ).toBe(bytes.readUInt32BE(offset + 8 + length));
    if (type === 'IHDR') {
      expect(length).toBe(13);
      expect(chunk.readUInt32BE()).toBe(width);
      expect(chunk.readUInt32BE(4)).toBe(height);
      foundHeader = true;
    }
    if (type === 'IDAT') compressed.push(chunk);
    offset += 12 + length;
    if (type === 'IEND') {
      expect(length).toBe(0);
      ended = true;
      break;
    }
  }
  expect(foundHeader).toBe(true);
  expect(ended, 'complete PNG end').toBe(true);
  expect(offset).toBe(bytes.length);
  expect(compressed.length).toBeGreaterThan(0);
  expect(
    inflateSync(Buffer.concat(compressed)).length,
    'complete compressed scanlines',
  ).toBeGreaterThan(height * width);
}

describe('public brand assets are complete files, not just HTTP 200 responses', () => {
  it('contains an intact 180px Apple touch icon', () =>
    verifyPng(publicFile('apple-touch-icon.png'), 180, 180));
  it('contains an intact 1200×630 Arabic sharing preview', () =>
    verifyPng(publicFile('social-preview-ar.png'), 1200, 630));
  it('contains each of six complete PNG-backed favicon sizes', () => {
    const ico = publicFile('favicon.ico');
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(6);
    const sizes = [];
    const directoryEnd = 6 + count * 16;
    for (let i = 0; i < count; i++) {
      const p = 6 + i * 16;
      const width = ico[p] || 256,
        height = ico[p + 1] || 256;
      const length = ico.readUInt32LE(p + 8),
        offset = ico.readUInt32LE(p + 12);
      expect(offset).toBeGreaterThanOrEqual(directoryEnd);
      expect(offset + length, 'complete ICO image').toBeLessThanOrEqual(
        ico.length,
      );
      verifyPng(ico.subarray(offset, offset + length), width, height);
      sizes.push(width);
    }
    expect(sizes.sort((a, b) => a - b)).toEqual([16, 32, 48, 64, 128, 256]);
  });
});
