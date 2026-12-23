// node tools/preparar-mercader.mjs
// Mercader del mapa 1: la carreta del atlas «trigales» a un tercio y, al lado, la persona del rival con otra ropa y otro pelo.
import { Img, readPNG, writePNG } from './lib/png.mjs';

const dir = 'public/assets/mapa1/tilesets/';
const T = 96;
const H = 168;
const PERSON = 1.2; // casi tan alto como el protagonista
const atlas = readPNG(dir + 'trigales.png');
const out = new Img(3 * T, H);

// Carreta: columnas 0-5, filas 5-9. Cada punto nuevo junta nueve, sin mezclar los transparentes.
const nine = [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => [i, j]));
for (let y = 0; y < 5 * T / 3; y++) for (let x = 0; x < 2 * T; x++) {
  const px = nine.map(([i, j]) => atlas.get(3 * x + i, 5 * T + 3 * y + j)).filter((c) => c[3] > 60);
  if (px.length < 5) continue;
  out.set(x + 4, y + H - 5 * T / 3, [0, 1, 2, 3].map((k) => Math.round(px.reduce((s, c) => s + c[k], 0) / px.length)));
}
// Persona: rojo y naranja pasan a verde; el pelo, a castaño. Piel, contorno y oro no cambian.
const size = Math.round(T * PERSON);
for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
  const [x, y] = [Math.floor(u / PERSON), Math.floor(v / PERSON)];
  const [r, g, b, a] = atlas.get(x, 13 * T + y);
  if (a <= 60) continue;
  const reddish = r > 90 && r > g * 1.7 && r > b * 1.7;
  const c = !reddish ? [r, g, b] : y < 44 ? [r * 0.5, g * 0.6 + r * 0.1, b * 0.7 + 10] : [r * 0.22, r * 0.55, r * 0.42];
  out.set(u + 3 * T - size + 8, v + H - size, [...c.map(Math.round), a]);
}
writePNG(dir + 'mercader.png', out);
