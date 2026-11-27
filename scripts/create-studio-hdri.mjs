import { mkdir, writeFile } from 'node:fs/promises';

function floatToRgbe(r, g, b) {
  const max = Math.max(r, g, b);
  if (max < 1e-32) return [0, 0, 0, 0];
  const exp = Math.floor(Math.log2(max)) + 1;
  const scale = Math.pow(2, -exp) * 256.0;
  return [
    Math.min(255, Math.max(0, Math.floor(r * scale))),
    Math.min(255, Math.max(0, Math.floor(g * scale))),
    Math.min(255, Math.max(0, Math.floor(b * scale))),
    Math.min(255, Math.max(0, exp + 128)),
  ];
}

function encodeRleChannel(values) {
  const out = [];
  let i = 0;
  const len = values.length;
  while (i < len) {
    let run = 1;
    while (i + run < len && run < 127 && values[i + run] === values[i]) run++;
    if (run >= 4) {
      out.push(128 + run, values[i]);
      i += run;
    } else {
      let lit = 1;
      while (i + lit < len && lit < 127) {
        let same = 1;
        while (i + lit + same < len && same < 4 && values[i + lit + same] === values[i + lit]) same++;
        if (same >= 4) break;
        lit++;
      }
      out.push(lit);
      for (let k = 0; k < lit; k++) out.push(values[i + k]);
      i += lit;
    }
  }
  return out;
}

function smoothRect(u, v, u0, u1, v0, v1, feather) {
  const du = Math.max(0, Math.max(u0 - u, u - u1));
  const dv = Math.max(0, Math.max(v0 - v, v - v1));
  const d = Math.hypot(du, dv) / feather;
  if (d >= 1) return 0;
  const s = 1 - d;
  return s * s * (3 - 2 * s);
}

const width = 512;
const height = 256;
const header = Buffer.from(`#?RADIANCE\n# ATMAN Calibrated Studio Softbox Environment\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`, 'ascii');
const chunks = [header];

for (let y = 0; y < height; y++) {
  const v = 1 - y / (height - 1);
  const rowR = new Uint8Array(width);
  const rowG = new Uint8Array(width);
  const rowB = new Uint8Array(width);
  const rowE = new Uint8Array(width);

  for (let x = 0; x < width; x++) {
    const u = x / width;
    // Calibrated warm gallery base + dark negative-fill flanks for crisp crystal contours (no white blowout)
    const floorMix = Math.max(0, 1 - v * 2.1);
    const darkFlank = 1 - 0.86 * (smoothRect(u, v, 0.22, 0.35, 0.20, 0.80, 0.06) + smoothRect(u, v, 0.65, 0.78, 0.20, 0.80, 0.06));
    let r = (0.34 + 0.12 * floorMix) * darkFlank;
    let g = (0.30 + 0.10 * floorMix) * darkFlank;
    let b = (0.26 + 0.09 * floorMix) * darkFlank;

    // Left key softbox strip (calibrated peak 2.45)
    const key = smoothRect(u, v, 0.11, 0.20, 0.32, 0.84, 0.035);
    r += key * 2.45;
    g += key * 2.28;
    b += key * 2.02;

    // Right rim softbox strip (calibrated peak 2.05)
    const rim = smoothRect(u, v, 0.78, 0.86, 0.34, 0.82, 0.035);
    r += rim * 2.05;
    g += rim * 1.98;
    b += rim * 1.90;

    // Overhead softbox panel (toned down to prevent glass shoulder blowout)
    const top = smoothRect(u, v, 0.20, 0.80, 0.86, 0.98, 0.04);
    r += top * 1.35;
    g += top * 1.30;
    b += top * 1.22;

    // Subtle front fill bounce
    const front = smoothRect(u, v, 0.42, 0.58, 0.40, 0.72, 0.08);
    r += front * 0.42;
    g += front * 0.39;
    b += front * 0.35;

    const [cr, cg, cb, ce] = floatToRgbe(r, g, b);
    rowR[x] = cr;
    rowG[x] = cg;
    rowB[x] = cb;
    rowE[x] = ce;
  }

  chunks.push(Buffer.from([2, 2, (width >> 8) & 0xff, width & 0xff]));
  chunks.push(Buffer.from(encodeRleChannel(rowR)));
  chunks.push(Buffer.from(encodeRleChannel(rowG)));
  chunks.push(Buffer.from(encodeRleChannel(rowB)));
  chunks.push(Buffer.from(encodeRleChannel(rowE)));
}

await mkdir('public/env', { recursive: true });
const out = Buffer.concat(chunks);
await writeFile('public/env/studio-softbox.hdr', out);
console.log(`Created calibrated public/env/studio-softbox.hdr (${out.byteLength} bytes)`);
