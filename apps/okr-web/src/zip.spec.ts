import { describe, expect, test } from '@rstest/core';
import { createZip, crc32, type ZipEntry } from './zip';

const NOW = new Date('2026-11-30T09:47:12Z');
const entries: ZipEntry[] = [
  { name: 'manifest.json', content: '{"formatVersion":1}' },
  { name: 'okr.json', content: '{"objectives":[]}' },
];

async function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

describe('crc32', () => {
  test('matches the reference value for "hello"', () => {
    expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686);
  });

  test('is zero for empty input', () => {
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe('createZip', () => {
  test('writes a stored archive with local headers, directory, and EOCD', async () => {
    const bytes = await bytesOf(createZip(entries, NOW));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Local file header of the first entry.
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint16(8, true)).toBe(0); // method: store
    expect(view.getUint16(6, true)).toBe(0x0800); // UTF-8 names
    expect(view.getUint16(28, true)).toBe(0); // no extra field

    // Every entry name and payload is present verbatim.
    const text = new TextDecoder().decode(bytes);
    for (const entry of entries) {
      expect(text).toContain(entry.name);
      expect(text).toContain(entry.content);
    }

    // Central directory entry and end-of-central-directory record.
    expect(text).toContain('PK\u0001\u0002');
    expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50);
  });

  test('records the entry count and stores the CRC and sizes', async () => {
    const bytes = await bytesOf(createZip(entries, NOW));
    const eocd = bytes.length - 22;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint16(eocd + 8, true)).toBe(entries.length);
    expect(view.getUint16(eocd + 10, true)).toBe(entries.length);

    const firstContent = new TextEncoder().encode(entries[0].content);
    expect(view.getUint32(14, true)).toBe(crc32(firstContent));
    expect(view.getUint32(18, true)).toBe(firstContent.length);
    expect(view.getUint32(22, true)).toBe(firstContent.length);
  });

  test('is deterministic for a fixed timestamp', async () => {
    const first = await bytesOf(createZip(entries, NOW));
    const second = await bytesOf(createZip(entries, NOW));
    expect([...first]).toEqual([...second]);
  });

  test('handles an empty archive', async () => {
    const view = new DataView(await (await createZip([], NOW)).arrayBuffer());
    expect(view.getUint32(0, true)).toBe(0x06054b50);
    expect(view.getUint16(8, true)).toBe(0);
  });
});
