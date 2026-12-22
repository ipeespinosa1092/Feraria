// Fotogramas de combate. Conserva intacto el dibujo original y deja los pies fijos.
import { Img, readPNG, writePNG } from './lib/png.mjs';

const original = readPNG('public/assets/criaturas/pyrewt.png');
const poses = [
  // elevación de la cola, párpado, flexión de patas, impulso de la cabeza, fuego
  [0], [3], [6], [8], [-3], [-6], [3, 1], [3, 2],
  [4, 1, 2, 1], [8, 2, 5, 3], [9, 1, 5, 3, 1],
  [-3, 0, 0, -4, 2], [-6, 0, 0, -5, 3], [-4, 0, 1, -2, 1],
];
const strip = new Img(128 * poses.length, 128);
const ink = [29,24,26], fur = [84,69,75];
const shine = [[255,126,49], [255,202,73], [255,246,170]];

function draw(lift, lid = 0, crouch = 0, lean = 0, fire = 0) {
  const img = new Img(128,128);
  const p = new Img(128,128,original.px.slice());
  // El párpado sigue el contorno del ojo, incluida la parte lejana.
  if (lid) {
    for (const [left, right, top, bottom] of [[45,55,81,93],[32,35,83,91]]) {
      const line = lid === 2 ? bottom : top + 5;
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= line; y++) p.set(x,y,fur);
        const y = lid === 2 ? bottom - 4 + Math.round(1.5*Math.sin(Math.PI*(x-left)/(right-left))) : line;
        p.set(x,y,ink);
        p.set(x,y-1,ink);
      }
    }
  }
  if (fire) {
    // Boca abierta y reflejo del fuego sobre el hocico y la cresta dorsal.
    for (let x=35; x<=46; x++) {
      const height = Math.round((fire+1)*Math.sin(Math.PI*(x-35)/11));
      for (let y=0; y<=height; y++) p.set(x,96+y, y===height || !y ? ink : shine[fire-1]);
    }
    for (let y=94; y<103; y++) for (let x=64; x<78; x++) {
      const [r,g] = p.get(x,y);
      if (r>200) p.set(x,y,shine[Math.min(2,fire-1+Number(g>150))]);
    }
  }
  // La punta recorre un arco más amplio que la raíz.
  for (let x=20; x<101; x++) {
    const bend = Math.max(0,(x-80)/19);
    for (let y=65; y<128; y++) {
      const head = Math.max(0, Math.min(1,(110-y)/10)) * Math.max(0,Math.min(1,(63-x)/7));
      const dy = Math.round(lift*bend**1.5);
      const down = Math.max(0, Math.min(crouch, (121-y)*crouch/(18-crouch)));
      const sy = y+dy-Math.round(down);
      if (sy<0 || sy>=128) continue;
      const c = p.get(x-Math.round(lean*head),sy);
      if (!c[3]) continue;
      img.set(x,y,c);
    }
  }
  return img;
}
poses.forEach((params,i)=>strip.blit(draw(...params),0,0,128,128,i*128,0));
writePNG('public/assets/animaciones/pyrewt.png',strip);
