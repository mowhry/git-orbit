// Pin the JavaScript compressor: native zlib and zlib-ng produce different bytes.
import { zlibSync } from 'fflate';

/** Run-length rectangles grouped into one path per colour. */
export function pixelsToSvg(rows) {
  const paths = new Map();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const color = row[x]; let end = x + 1;
      while (end < row.length && row[end] === color) end++;
      if (color) {
        if (!paths.has(color)) paths.set(color, []);
        paths.get(color).push(`M${x} ${y}h${end - x}v1h-${end - x}z`);
      }
      x = end;
    }
  });
  return [...paths].map(([color, d]) => {
    const alpha = color.length === 9 ? ` fill-opacity="${(parseInt(color.slice(7), 16) / 255).toFixed(2)}"` : '';
    return `<path fill="${color.slice(0, 7)}"${alpha} d="${d.join('')}"/>`;
  }).join('');
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), length = Buffer.alloc(4), crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

/**
 * Lay equally sized frames out in one indexed PNG, line after line. An indexed sheet keeps true
 * sphere projections much smaller than one SVG per frame.
 */
export function framesToPng(frames, rows) {
  const height = frames[0].length, width = frames[0][0].length, columns = frames.length / rows, stripWidth = columns * width;
  const palette = new Map([[null, 0]]);
  for (const frame of frames) for (const row of frame) for (const color of row)
    if (!palette.has(color)) palette.set(color, palette.size);
  if (palette.size > 256) throw new Error(`${palette.size} colours exceed the indexed pixel-art palette.`);
  const scanlines = Buffer.alloc((stripWidth + 1) * height * rows);
  frames.forEach((frame, f) => {
    const top = Math.floor(f / columns) * height, left = f % columns * width;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++)
      scanlines[(top + y) * (stripWidth + 1) + 1 + left + x] = palette.get(frame[y][x]);
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(stripWidth, 0); header.writeUInt32BE(height * rows, 4);
  header[8] = 8; header[9] = 3; // 8-bit indexed color, no interlace.
  const colors = [...palette.keys()];
  const alpha = colors.map(color => color === null ? 0 : color.length === 9 ? parseInt(color.slice(7), 16) : 255);
  while (alpha.at(-1) === 255) alpha.pop(); // PNG treats missing entries as opaque.
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('PLTE', Buffer.from(colors.flatMap(color => color
      ? [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16)) : [0, 0, 0]))),
    chunk('tRNS', Buffer.from(alpha)),
    chunk('IDAT', zlibSync(scanlines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** True when every frame covers exactly the same fully opaque pixels. */
export function isSolid(frames) {
  return frames.every(frame => frame.every((row, y) => row.every((color, x) =>
    (color === null) === (frames[0][y][x] === null) && (color === null || color.length === 7))));
}
