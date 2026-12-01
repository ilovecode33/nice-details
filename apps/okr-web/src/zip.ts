/**
 * Minimal ZIP writer for a handful of small JSON files. Entries are stored
 * uncompressed (method 0): backups are a few kB, so deflate would only add code
 * and a dependency. Names are UTF-8 (general-purpose flag bit 11) and timestamps
 * come from the supplied date in UTC, so the output is deterministic.
 */

export interface ZipEntry {
  /** Path inside the archive, using forward slashes. */
  name: string;
  /** UTF-8 text payload. */
  content: string;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

/** CRC-32 (IEEE 802.3) of `bytes`. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** MS-DOS date/time pair from a UTC date, as ZIP stores them. */
function dosTimestamp(date: Date): { time: number; date: number } {
  const year = Math.max(1980, date.getUTCFullYear());
  return {
    time:
      (date.getUTCHours() << 11) |
      (date.getUTCMinutes() << 5) |
      Math.floor(date.getUTCSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate(),
  };
}

/** Builds a stored (uncompressed) ZIP archive for the given entries. */
export function createZip(
  entries: readonly ZipEntry[],
  now: Date = new Date(),
): Blob {
  const encoder = new TextEncoder();
  const { time, date } = dosTimestamp(now);
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const data = encoder.encode(entry.content);
    const checksum = crc32(data);

    const localHeader = new DataView(new ArrayBuffer(30));
    localHeader.setUint32(0, 0x04034b50, true);
    localHeader.setUint16(4, 20, true);
    localHeader.setUint16(6, 0x0800, true);
    localHeader.setUint16(8, 0, true);
    localHeader.setUint16(10, time, true);
    localHeader.setUint16(12, date, true);
    localHeader.setUint32(14, checksum, true);
    localHeader.setUint32(18, data.length, true);
    localHeader.setUint32(22, data.length, true);
    localHeader.setUint16(26, name.length, true);
    localHeader.setUint16(28, 0, true);

    chunks.push(new Uint8Array(localHeader.buffer), name, data);

    const directoryEntry = new DataView(new ArrayBuffer(46));
    directoryEntry.setUint32(0, 0x02014b50, true);
    directoryEntry.setUint16(4, 20, true);
    directoryEntry.setUint16(6, 20, true);
    directoryEntry.setUint16(8, 0x0800, true);
    directoryEntry.setUint16(10, 0, true);
    directoryEntry.setUint16(12, time, true);
    directoryEntry.setUint16(14, date, true);
    directoryEntry.setUint32(16, checksum, true);
    directoryEntry.setUint32(20, data.length, true);
    directoryEntry.setUint32(24, data.length, true);
    directoryEntry.setUint16(28, name.length, true);
    directoryEntry.setUint16(30, 0, true);
    directoryEntry.setUint16(32, 0, true);
    directoryEntry.setUint16(34, 0, true);
    directoryEntry.setUint16(36, 0, true);
    directoryEntry.setUint32(38, 0, true);
    directoryEntry.setUint32(42, offset, true);

    central.push(new Uint8Array(directoryEntry.buffer), name);
    offset += 30 + name.length + data.length;
  }

  const directorySize = central.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(4, 0, true);
  end.setUint16(6, 0, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  end.setUint16(20, 0, true);

  const parts = [...chunks, ...central, new Uint8Array(end.buffer)];
  const bytes = new Uint8Array(
    parts.reduce((total, part) => total + part.length, 0),
  );
  let cursor = 0;
  for (const part of parts) {
    bytes.set(part, cursor);
    cursor += part.length;
  }
  return new Blob([bytes], { type: 'application/zip' });
}
