import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ALLOWED_ROOT_FILES = new Set([
  '.env.example',
  '.gitignore',
  'index.html',
  'metadata.json',
  'package.json',
  'server.ts',
  'tsconfig.json',
  'vite.config.ts',
]);

const ALLOWED_ROOT_DIRS = ['src', 'server', 'public'];

const EXCLUDED_NAMES = new Set([
  '.DS_Store',
  'Thumbs.db',
  'node_modules',
  'dist',
  '.git',
  'data',
  '.aistudio',
]);

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeAndDate(mtime: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, mtime.getFullYear());
  const month = mtime.getMonth() + 1;
  const day = mtime.getDate();
  const hours = mtime.getHours();
  const minutes = mtime.getMinutes();
  const seconds = Math.floor(mtime.getSeconds() / 2);

  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

function isSensitiveOrExcluded(name: string): boolean {
  if (EXCLUDED_NAMES.has(name)) return true;
  if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) {
    return true;
  }
  return false;
}

interface ZipSourceEntry {
  zipPath: string;
  absPath: string;
  mtime: Date;
}

function collectSafeEntries(rootDir: string): ZipSourceEntry[] {
  const resolvedRoot = path.resolve(rootDir);
  const rootPrefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : resolvedRoot + path.sep;
  const entries: ZipSourceEntry[] = [];

  for (const fileName of ALLOWED_ROOT_FILES) {
    if (isSensitiveOrExcluded(fileName)) continue;
    const absPath = path.resolve(resolvedRoot, fileName);
    if (!absPath.startsWith(rootPrefix) || !fs.existsSync(absPath)) continue;
    const stat = fs.lstatSync(absPath);
    if (stat.isSymbolicLink() || !stat.isFile()) continue;
    entries.push({
      zipPath: `speedy-modz/${fileName}`,
      absPath,
      mtime: stat.mtime,
    });
  }

  const walkDir = (dirAbsPath: string) => {
    const dirEntries = fs.readdirSync(dirAbsPath, { withFileTypes: true });
    for (const dirent of dirEntries) {
      if (isSensitiveOrExcluded(dirent.name)) continue;
      const childAbs = path.resolve(dirAbsPath, dirent.name);
      if (!childAbs.startsWith(rootPrefix)) continue;

      const stat = fs.lstatSync(childAbs);
      if (stat.isSymbolicLink()) continue;

      if (stat.isDirectory()) {
        walkDir(childAbs);
      } else if (stat.isFile()) {
        const relPath = path.relative(resolvedRoot, childAbs).split(path.sep).join('/');
        entries.push({
          zipPath: `speedy-modz/${relPath}`,
          absPath: childAbs,
          mtime: stat.mtime,
        });
      }
    }
  };

  for (const dirName of ALLOWED_ROOT_DIRS) {
    const dirAbs = path.resolve(resolvedRoot, dirName);
    if (!dirAbs.startsWith(rootPrefix) || !fs.existsSync(dirAbs)) continue;
    const stat = fs.lstatSync(dirAbs);
    if (stat.isSymbolicLink() || !stat.isDirectory()) continue;
    walkDir(dirAbs);
  }

  entries.sort((a, b) => a.zipPath.localeCompare(b.zipPath));
  return entries;
}

export function buildProjectZipBuffer(rootDir: string = process.cwd()): Buffer {
  const sourceEntries = collectSafeEntries(rootDir);
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of sourceEntries) {
    const rawData = fs.readFileSync(entry.absPath);
    const compressedData = zlib.deflateRawSync(rawData, { level: 6 });
    const useDeflate = compressedData.length < rawData.length;
    const payload = useDeflate ? compressedData : rawData;
    const method = useDeflate ? 8 : 0;

    const checksum = crc32(rawData);
    const nameBuf = Buffer.from(entry.zipPath, 'utf8');
    const { dosTime, dosDate } = toDosTimeAndDate(entry.mtime);
    const flags = 0x0800; // UTF-8 filename encoding

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // Version needed to extract (2.0)
    localHeader.writeUInt16LE(flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localChunks.push(localHeader, nameBuf, payload);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra field length
    centralHeader.writeUInt16LE(0, 32); // File comment length
    centralHeader.writeUInt16LE(0, 34); // Disk number start
    centralHeader.writeUInt16LE(0, 36); // Internal file attributes
    centralHeader.writeUInt32LE(0, 38); // External file attributes
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuffer = Buffer.concat(centralChunks);

  // End of Central Directory Record (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); // Number of this disk
  eocd.writeUInt16LE(0, 6); // Disk where central directory starts
  eocd.writeUInt16LE(sourceEntries.length, 8);
  eocd.writeUInt16LE(sourceEntries.length, 10);
  eocd.writeUInt32LE(centralDirBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20); // Comment length

  return Buffer.concat([...localChunks, centralDirBuffer, eocd]);
}
