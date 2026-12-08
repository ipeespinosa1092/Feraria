// Lector y escritor de PNG muy sencillo, sin librerías (solo Node).
// Trabaja siempre con imágenes RGBA de 8 bits en memoria.
import { deflateSync, inflateSync } from 'node:zlib';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/** Imagen en memoria: w × h píxeles, 4 bytes (R, G, B, A) por píxel. */
export class Img {
  constructor(w, h, px) {
    this.w = w;
    this.h = h;
    this.px = px ?? new Uint8Array(w * h * 4);
  }
  idx(x, y) {
    return (y * this.w + x) * 4;
  }
  get(x, y) {
    const i = this.idx(x, y);
    return [this.px[i], this.px[i + 1], this.px[i + 2], this.px[i + 3]];
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a = 255] = c;
    const i = this.idx(x, y);
    if (a === 255 || this.px[i + 3] === 0) {
      this.px[i] = r;
      this.px[i + 1] = g;
      this.px[i + 2] = b;
      this.px[i + 3] = a;
      return;
    }
    if (a === 0) return;
    // mezcla con lo que haya debajo
    const da = this.px[i + 3] / 255;
    const sa = a / 255;
    const oa = sa + da * (1 - sa);
    const src = [r, g, b];
    for (let k = 0; k < 3; k++) {
      this.px[i + k] = Math.round((src[k] * sa + this.px[i + k] * da * (1 - sa)) / (oa || 1));
    }
    this.px[i + 3] = Math.round(oa * 255);
  }
  /** Copia un rectángulo de `src` (sx, sy, w, h) en (dx, dy). Con `blend` mezcla la transparencia. */
  blit(src, sx, sy, w, h, dx, dy, blend = false) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ox = sx + x;
        const oy = sy + y;
        if (ox < 0 || oy < 0 || ox >= src.w || oy >= src.h) continue;
        const tx = dx + x;
        const ty = dy + y;
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
        const si = src.idx(ox, oy);
        if (blend) {
          this.set(tx, ty, [src.px[si], src.px[si + 1], src.px[si + 2], src.px[si + 3]]);
        } else {
          const ti = this.idx(tx, ty);
          this.px[ti] = src.px[si];
          this.px[ti + 1] = src.px[si + 1];
          this.px[ti + 2] = src.px[si + 2];
          this.px[ti + 3] = src.px[si + 3];
        }
      }
    }
  }
  crop(x, y, w, h) {
    const out = new Img(w, h);
    out.blit(this, x, y, w, h, 0, 0);
    return out;
  }
  /** Ampliación con píxeles grandes (vecino más cercano). */
  scale(k) {
    const out = new Img(this.w * k, this.h * k);
    for (let y = 0; y < out.h; y++) {
      for (let x = 0; x < out.w; x++) {
        const si = this.idx(Math.floor(x / k), Math.floor(y / k));
        const ti = out.idx(x, y);
        out.px.set(this.px.subarray(si, si + 4), ti);
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Lectura
// ---------------------------------------------------------------------------
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePNG(buf) {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) throw new Error('No es un PNG');
  let pos = 8;
  let w = 0;
  let h = 0;
  let depth = 8;
  let ctype = 6;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      depth = data[8];
      ctype = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  const bpp = Math.max(1, (channels * depth) / 8); // bytes por píxel para el filtro
  const raw = inflateSync(Buffer.concat(idat));
  let rawPos = 0;
  // Quita los filtros de un bloque de pw × ph píxeles que empieza en rawPos.
  const unfilter = (pw, ph) => {
    const stride = Math.ceil((pw * channels * depth) / 8);
    const rows = new Uint8Array(stride * ph);
    let prev = new Uint8Array(stride);
    for (let y = 0; y < ph; y++) {
      const ft = raw[rawPos];
      const line = raw.subarray(rawPos + 1, rawPos + 1 + stride);
      rawPos += stride + 1;
      const out = rows.subarray(y * stride, (y + 1) * stride);
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? out[i - bpp] : 0;
        const b = prev[i];
        const c = i >= bpp ? prev[i - bpp] : 0;
        let v = line[i];
        if (ft === 1) v += a;
        else if (ft === 2) v += b;
        else if (ft === 3) v += (a + b) >> 1;
        else if (ft === 4) v += paeth(a, b, c);
        out[i] = v & 255;
      }
      prev = out;
    }
    return { rows, stride };
  };
  const img = new Img(w, h);
  const sample = (row, i) => {
    // i = índice de muestra dentro de la fila
    if (depth === 8) return row[i];
    if (depth === 16) return row[i * 2];
    const perByte = 8 / depth;
    const byte = row[Math.floor(i / perByte)];
    const shift = 8 - depth * ((i % perByte) + 1);
    return (byte >> shift) & ((1 << depth) - 1);
  };
  const scaleBits = (v) => (depth >= 8 ? v : Math.round((v * 255) / ((1 << depth) - 1)));
  // Pasa al resultado un bloque ya sin filtros: el píxel (x, y) del bloque va a (x0 + x·dx, y0 + y·dy).
  const place = (rows, stride, pw, ph, x0, y0, dx, dy) => {
    for (let y = 0; y < ph; y++) {
      const row = rows.subarray(y * stride, (y + 1) * stride);
      for (let x = 0; x < pw; x++) {
        const i = img.idx(x0 + x * dx, y0 + y * dy);
        let r, g, b, a = 255;
        if (ctype === 3) {
          const p = sample(row, x);
          r = palette[p * 3];
          g = palette[p * 3 + 1];
          b = palette[p * 3 + 2];
          if (trns && p < trns.length) a = trns[p];
        } else if (ctype === 0 || ctype === 4) {
          r = g = b = scaleBits(sample(row, x * channels));
          if (ctype === 4) a = sample(row, x * channels + 1);
        } else {
          r = sample(row, x * channels);
          g = sample(row, x * channels + 1);
          b = sample(row, x * channels + 2);
          if (ctype === 6) a = sample(row, x * channels + 3);
        }
        img.px[i] = r;
        img.px[i + 1] = g;
        img.px[i + 2] = b;
        img.px[i + 3] = a;
      }
    }
  };
  if (!interlace) {
    const { rows, stride } = unfilter(w, h);
    place(rows, stride, w, h, 0, 0, 1, 1);
  } else {
    // PNG entrelazado (Adam7): 7 pasadas, cada una con una rejilla de píxeles distinta.
    const passes = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];
    for (const [x0, y0, dx, dy] of passes) {
      const pw = Math.ceil((w - x0) / dx);
      const ph = Math.ceil((h - y0) / dy);
      if (pw <= 0 || ph <= 0) continue;
      const { rows, stride } = unfilter(pw, ph);
      place(rows, stride, pw, ph, x0, y0, dx, dy);
    }
  }
  return img;
}

export function readPNG(file) {
  return decodePNG(readFileSync(file));
}

// ---------------------------------------------------------------------------
// Escritura
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

export function encodePNG(img) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = img.w * 4;
  const raw = Buffer.alloc((stride + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(img.px.buffer, img.px.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function writePNG(file, img) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, encodePNG(img));
}
