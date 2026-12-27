// Minimalist calendar-notice emblem for DK Funktionær Notice (#345747 on #f5f3ec).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inStroke(nx, ny, x1, y1, x2, y2, r) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = nx - x1;
  const wy = ny - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
  const dx = nx - (x1 + t * vx);
  const dy = ny - (y1 + t * vy);
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const r = 0.036;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      // Calendar outer frame + top header bar + two binder rings + notice checkmark/line
      const topBar = inStroke(nx, ny, 0.27, 0.34, 0.73, 0.34, r * 0.8);
      const frame =
        inStroke(nx, ny, 0.27, 0.26, 0.73, 0.26, r) ||
        inStroke(nx, ny, 0.27, 0.75, 0.73, 0.75, r) ||
        inStroke(nx, ny, 0.27, 0.26, 0.27, 0.75, r) ||
        inStroke(nx, ny, 0.73, 0.26, 0.73, 0.75, r);
      const rings =
        inStroke(nx, ny, 0.38, 0.19, 0.38, 0.28, r) ||
        inStroke(nx, ny, 0.62, 0.19, 0.62, 0.28, r);
      const lines =
        inStroke(nx, ny, 0.37, 0.49, 0.63, 0.49, r * 0.85) ||
        inStroke(nx, ny, 0.37, 0.61, 0.54, 0.61, r * 0.85);
      const ink = topBar || frame || rings || lines;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
