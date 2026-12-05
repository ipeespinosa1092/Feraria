// Lector de GIF animado muy sencillo, sin librerías (solo Node).
// Devuelve cada fotograma ya compuesto (como se vería en pantalla) en RGBA.
import { readFileSync } from 'node:fs';
import { Img } from './png.mjs';

function lzwDecode(minCodeSize, data, pixelCount) {
  const out = new Uint8Array(pixelCount);
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  let codeSize = minCodeSize + 1;
  let dict = [];
  const reset = () => {
    dict = [];
    for (let i = 0; i < clear; i++) dict[i] = [i];
    dict[clear] = [];
    dict[end] = [];
    codeSize = minCodeSize + 1;
  };
  reset();
  let bitPos = 0;
  let prev = null;
  let o = 0;
  const totalBits = data.length * 8;
  while (bitPos + codeSize <= totalBits && o < pixelCount) {
    let code = 0;
    for (let i = 0; i < codeSize; i++) {
      const bit = (data[(bitPos + i) >> 3] >> ((bitPos + i) & 7)) & 1;
      code |= bit << i;
    }
    bitPos += codeSize;
    if (code === clear) {
      reset();
      prev = null;
      continue;
    }
    if (code === end) break;
    let entry;
    if (code < dict.length) entry = dict[code];
    else if (prev) entry = [...prev, prev[0]];
    else break;
    for (const v of entry) if (o < pixelCount) out[o++] = v;
    if (prev) dict.push([...prev, entry[0]]);
    prev = entry;
    if (dict.length >= 1 << codeSize && codeSize < 12) codeSize++;
  }
  return out;
}

/** Lee un GIF y devuelve { w, h, frames: [{ img: Img, delayMs }] }. */
export function readGIF(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 3) !== 'GIF') throw new Error('No es un GIF');
  const w = b.readUInt16LE(6);
  const h = b.readUInt16LE(8);
  const flags = b[10];
  let pos = 13;
  let globalPal = null;
  if (flags & 0x80) {
    const n = 2 << (flags & 7);
    globalPal = b.subarray(pos, pos + n * 3);
    pos += n * 3;
  }
  const canvas = new Img(w, h);
  const frames = [];
  let gce = { delay: 100, transIndex: -1, disposal: 0 };
  while (pos < b.length) {
    const block = b[pos++];
    if (block === 0x3b) break; // fin
    if (block === 0x21) {
      const label = b[pos++];
      if (label === 0xf9) {
        const p = b[pos + 1];
        gce = {
          disposal: (p >> 2) & 7,
          delay: b.readUInt16LE(pos + 2) * 10 || 100,
          transIndex: p & 1 ? b[pos + 4] : -1,
        };
      }
      // saltar sub-bloques
      while (b[pos] !== 0) pos += b[pos] + 1;
      pos++;
      continue;
    }
    if (block === 0x2c) {
      const fx = b.readUInt16LE(pos);
      const fy = b.readUInt16LE(pos + 2);
      const fw = b.readUInt16LE(pos + 4);
      const fh = b.readUInt16LE(pos + 6);
      const ff = b[pos + 8];
      pos += 9;
      let pal = globalPal;
      if (ff & 0x80) {
        const n = 2 << (ff & 7);
        pal = b.subarray(pos, pos + n * 3);
        pos += n * 3;
      }
      const interlaced = (ff & 0x40) !== 0;
      const minCode = b[pos++];
      const parts = [];
      while (b[pos] !== 0) {
        parts.push(b.subarray(pos + 1, pos + 1 + b[pos]));
        pos += b[pos] + 1;
      }
      pos++;
      const idx = lzwDecode(minCode, Buffer.concat(parts), fw * fh);
      const before = gce.disposal === 3 ? new Img(w, h, canvas.px.slice()) : null;
      // filas del GIF entrelazado
      const rowOrder = [];
      if (interlaced) {
        for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = start; y < fh; y += step) rowOrder.push(y);
      } else for (let y = 0; y < fh; y++) rowOrder.push(y);
      for (let r = 0; r < fh; r++) {
        const y = rowOrder[r];
        for (let x = 0; x < fw; x++) {
          const ci = idx[r * fw + x];
          if (ci === gce.transIndex) continue;
          canvas.set(fx + x, fy + y, [pal[ci * 3], pal[ci * 3 + 1], pal[ci * 3 + 2], 255]);
        }
      }
      frames.push({ img: new Img(w, h, canvas.px.slice()), delayMs: gce.delay });
      if (gce.disposal === 2) {
        for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) canvas.set(fx + x, fy + y, [0, 0, 0, 0]);
        // set() no borra con alfa 0: lo hacemos a mano
        for (let y = 0; y < fh; y++) {
          for (let x = 0; x < fw; x++) {
            const i = canvas.idx(fx + x, fy + y);
            if (fx + x < w && fy + y < h) canvas.px.fill(0, i, i + 4);
          }
        }
      } else if (before) canvas.px.set(before.px);
      gce = { delay: 100, transIndex: -1, disposal: 0 };
      continue;
    }
    throw new Error(`GIF: bloque desconocido ${block} en ${pos - 1}`);
  }
  return { w, h, frames };
}
