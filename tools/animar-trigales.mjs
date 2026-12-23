// Genera los mismos 14 fotogramas que Pyrewt. Solo se carga la pareja que combate.
import './animar-pyrewt.mjs';
import { Img, readPNG, writePNG } from './lib/png.mjs';

const clamp = x => Math.max(0, Math.min(1, x));
// Cada articulación pesa más cerca de la punta. El signo marca la dirección.
const tail = (root, length, lift, top = 0, bottom = 128) =>
  (x,y) => [0, -lift * clamp((x-root)/length) ** 1.4 * clamp((y-top)/5) * clamp((bottom-y)/5)];
const tip = (root, length, sway, from = 0, to = 128) =>
  (x,y) => [sway * clamp((root-y)/length) ** 1.4 * clamp((x-from)/5) * clamp((to-x)/5), 0];

// Párpados en píxeles del original mirando a la izquierda, color del rostro y articulaciones.
const profiles = {
  glidelon: ['c3bb61', [[50,68,63,79],[30,64,39,73]], tail(74,23,5,0,120),tip(64,22,3)],
  axozap: ['69d4ce', [[55,71,63,81],[41,73,44,81]], tail(77,23,6,68),tip(70,17,4)],
  bouldrino: ['baa2a1', [[46,86,54,94]], tip(83,18,3,44,75),tip(83,17,-2,26,43)],
  falkryo: ['342b33', [[54,78,60,85],[40,80,42,83]], tail(72,31,8,68,118),tail(47,-24,8,68,118),tip(68,23,3)],
  cuprynx: ['f1d483', [[49,78,57,86],[40,79,42,84]], tail(81,16,6,60,101),tip(64,23,4,58),tip(61,22,-3,30,57)],
  leafis: ['93bc51', [[52,84,61,94],[41,88,43,92]], tip(79,35,6),tail(67,23,5,85,119)],
  chickling: ['f4bd86', [[54,80,61,88],[44,81,46,85]], tail(69,23,6,72,112),tip(77,14,2)],
  rakkit: ['352934', [[52,87,59,94],[42,87,44,92]], tail(68,22,6),tip(83,15,2)],
  acornet: ['f6d8bb', [[58,88,61,91],[49,88,50,91]], tip(71,17,5),tail(73,13,3,91)],
  capynap: ['db886e', [[52,83,57,87]], tip(81,11,2,49),tail(82,7,2,90)],
  hopkit: ['b97b68', [[45,96,50,101],[36,97,38,100]], tip(89,25,5),tail(60,32,6,65,112)],
  harrowhare: ['b97660', [[41,74,46,80]], tail(50,51,6,36,75),tail(80,12,3,75,97)],
  sheafy: ['e4af8b', [[48,93,54,99],[37,94,39,98]], tail(79,15,4,60),tip(108,29,6,81),tip(94,16,2,48,80)],
  tidlet: ['6595ab', [[39,98,44,103]], tail(77,23,5,0,116),tip(94,16,-3,40,70)],
  creddie: ['bd7858', [[49,47,57,57],[40,53,42,55]], tail(73,22,6,74,116),tail(68,15,4,55,80),tip(45,15,3)],
};

function blink(p, [x0,y0,x1,y1], color, closed) {
  const height = y1-y0+1;
  for(let x=x0;x<=x1;x++) {
    const arc = Math.round(Math.sin(Math.PI*(x-x0)/(x1-x0)) * height * 0.16);
    const line = y0 + Math.floor(height * (closed ? 0.54 : 0.27)) + arc;
    for(let y=y0; y<=(closed ? y1 : line); y++) {
      if(!p.get(x,y)[3]) continue;
      p.set(x,y,y===line || (height>=9 && y===line-1) ? [44,28,33] : color);
    }
  }
}

const poses = [
  // movimiento, párpado, flexión, avance de cabeza
  [0], [.35], [.72], [1], [-.46], [-.9], [.35,1], [.35,2],
  [.5,1,2,1], [.9,2,4,2], [1,1,5,3], [-.6,0,1,-3], [-1,0,0,-5], [-.4,0,1,-2],
];
for (const [id,[hex,eyes,...joints]] of Object.entries(profiles)) {
  const original = readPNG('public/assets/criaturas/'+id+'.png');
  const strip = new Img(128*poses.length,128);
  const color = Array.from(Buffer.from(hex,'hex'));
  const neck = eyes[0][3]+8;
  poses.forEach(([sway,lid=0,bend=0,lean=0],n)=>{
    const p = new Img(128,128,original.px.slice());
    if(lid) for(const eye of eyes) blink(p,eye,color,lid===2);
    for(let y=0;y<128;y++) for(let x=0;x<128;x++) {
      const upper = clamp((120-y)/(120-neck));
      let sx=x-lean*upper, sy=y-bend*upper;
      for(const joint of joints) {
        const [dx,dy]=joint(sx,sy);
        sx-=dx*sway;
        sy-=dy*sway;
      }
      sx=Math.round(sx);
      sy=Math.round(sy);
      if(sx<0 || sy<0 || sx>=128 || sy>=128) continue;
      const pixel=p.get(sx,sy);
      if(y>=122 && pixel[3]!==original.get(x,y)[3]) throw Error(id+' mueve los pies en '+n);
      if(!pixel[3]) continue;
      if(x===0 || y===0 || x===127 || y===127) throw Error(id+' cortado en '+n);
      strip.set(n*128+x,y,pixel);
    }
  });
  writePNG('public/assets/animaciones/'+id+'.png',strip);
}
