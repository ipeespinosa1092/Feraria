// Convierte las láminas originales en casillas HD y fotogramas para Phaser.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Img, readPNG, writePNG } from './lib/png.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = name => readPNG(root + 'recursos/originales/sendero/' + name + '.png');
const out = root + 'public/assets/mapa1/';
const ground = source('terreno');
const props = source('objetos');
const hero = source('pasos');
const T = 96;
const atlas = new Img(16*T, 23*T);

// Muestreo con alfa para no oscurecer los contornos de las piezas transparentes.
function fit(src, w, h) {
  const dst = new Img(w,h);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const rgba = [0,0,0,0];
    for (const dy of [0.25,0.75]) for (const dx of [0.25,0.75]) {
      const i = src.idx(Math.floor((x+dx)*src.w/w),Math.floor((y+dy)*src.h/h));
      const a = src.px[i+3];
      for (let k=0;k<3;k++) rgba[k] += src.px[i+k]*a;
      rgba[3] += a;
    }
    if (rgba[3]<32) continue;
    for (let k=0;k<3;k++) rgba[k] = Math.round(rgba[k]/rgba[3]);
    rgba[3] = Math.round(rgba[3]/4);
    dst.set(x,y,rgba);
  }
  return dst;
}
const terrain = fit(ground,15*T,10*T);
atlas.blit(terrain,0,0,terrain.w,terrain.h,T,0);
// El bosque de borde forma una sola pieza en L. Las casillas no usadas quedan transparentes.
for (let y=0;y<9;y++) for (let x=0;x<15;x++) {
  if (y<2 || (y===2 && (x<3 || x>=7 && x<=8 || x>=11 && x<=12)) ||
      (y===3 && x<3) || (y===4 && x<2) || x===0) {
    atlas.blit(terrain,x*T,y*T,T,T,(x+1)*T,(y+11)*T);
  }
}
// Cuerpo y espigas del trigo en el borde inferior derecho.
for (let x=9;x<15;x++) {
  atlas.blit(terrain,x*T,9*T,T,T,(x+1)*T,20*T);
  for(let y=0;y<T;y++) for(let i=0;i<T;i++){
    const c=terrain.get(x*T+i,8*T+y);
    if(c[0]>185 && c[0]>c[1]) atlas.set((x+1)*T+i,22*T+y,c);
  }
}
function prop(x,y,w,h,dx,dy,dw,dh) {
  const img = fit(props.crop(x,y,w,h),dw,dh);
  atlas.blit(img,0,0,dw,dh,dx*T+Math.floor((T-dw%T)%T/2),dy*T+(T-dh%T)%T);
}
prop(148,134,265,316,4,14,92,112);
prop(553,95,450,358,6,14,279,222);
prop(1138,34,245,434,10,14,159,281);
prop(65,667,388,243,13,14,188,95);
prop(561,560,418,407,4,18,187,182);
prop(1116,573,330,381,7,18,157,184);
// Casilla de colisión, solo visible en Tiled.
for(let y=0;y<T;y++) for(let x=0;x<T;x++) atlas.set(x,y,[240,60,45,150]);
const ts = out+'tilesets/sendero';
writePNG(ts+'.png',atlas);
writeFileSync(ts+'.tsj',JSON.stringify({name:'sendero',type:'tileset',version:'1.10',tiledversion:'1.11.0',
  image:'sendero.png',imagewidth:atlas.w,imageheight:atlas.h,tilewidth:T,tileheight:T,
  columns:16,tilecount:16*23,margin:0,spacing:0},null,2));

// Centro de los pies de cada pose. La bufanda sobresale por un lado.
const frames = new Img(11*144,4*156);
const rows = [
  [[237,51,374],[631,51,375],[631,51,375]],
  [[243,455,780],[635,455,780],[1034,455,780]],
  [[236,862,1203],[634,862,1203],[634,862,1203]]
];
for (const [r,srcRow] of [0,1,1,2].entries()) for(let step=0;step<3;step++) {
  const [cx,top,bottom]=rows[srcRow][step];
  const pose=hero.crop(cx-150,top-5,300,bottom-top+10);
  const height=step===0?153:150;
  const frame=fit(pose,Math.round(pose.w*height/pose.h),height);
  for(let y=0;y<frame.h;y++) for(let x=0;x<frame.w;x++){
    // Alternar las botas de frente y de espaldas sin invertir el flequillo ni la bufanda.
    const flip=r===1 || (step===2 && srcRow!==1 && y>=Math.round(height*0.79));
    const dx=(flip?frame.w-1-x:x)+Math.floor((144-frame.w)/2);
    frames.set(144*step+dx,156*r+156-height+y,frame.get(x,y));
  }
}
// Ocho poses de reposo por dirección. Cabeza y hombros suben juntos,
// el pecho se expande un píxel por lado y las botas permanecen ancladas.
// El extremo libre de la bufanda acompaña el gesto con un ligero retraso.
for(let r=0;r<4;r++) for(let f=0;f<8;f++){
  const phase=f*Math.PI/4;
  const lift=Math.round(2-2*Math.cos(phase));
  const tail=Math.round(4*Math.sin(phase)-2*Math.sin(phase*2));
  for(let y=0;y<156;y++) for(let x=0;x<144;x++){
    const chest=Math.max(0,1-Math.abs(y-94)/23);
    const sx=x-Math.round((x-72)*lift*chest/120);
    const side=r===1?x-94:([50,0,45,54][r]-x);
    const scarf=Math.min(1,Math.max(0,side/28))*Math.max(0,Math.min(1,(y-60)/10,(108-y)/12));
    const sy=y+Math.round(lift*Math.min(1,Math.max(0,(123-y)/37))+tail*scarf);
    frames.set((f+3)*144+x,r*156+y,frames.get(sx,r*156+sy));
  }
}
writePNG(out+'personajes/viajero.png',frames);
