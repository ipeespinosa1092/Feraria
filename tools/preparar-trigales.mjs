import cards from '../src/data/cartas.json' with {type:'json'};
import { shadows } from './data/sombras.mjs';
// Atlas compartido para las quince zonas que siguen al Sendero.
import { readPNG, writePNG, Img } from './lib/png.mjs';
import { mapSprite } from './lib/criaturas-mapa.mjs';
import { barrierAcross, barrierAlong } from './lib/barrera.mjs';
import { PIECES } from './data/piezas.mjs';
import { writeFileSync } from 'node:fs';
const dir = 'public/assets/mapa1/tilesets/';
const source = name => readPNG('recursos/originales/sendero/'+name+'.png');
const campo=source('campo'), granja=source('granja');
const T=96, cols=16, rows=14;
const atlas=new Img(cols*T,rows*T);
function place(src,[x,y,w,h],[a,b,c,d],margin=3,target=atlas){
  const k=Math.min((c*T-2*margin)/w,(d*T-2*margin)/h);
  const dw=Math.floor(w*k), dh=Math.floor(h*k);
  const left=a*T+Math.floor((c*T-dw)/2), top=(b+d)*T-dh-margin;
  for(let j=0;j<dh;j++) for(let i=0;i<dw;i++){
    const color=src.get(x+Math.floor(i/k),y+Math.floor(j/k));
    if(color[3]>28) target.set(left+i,top+j,color);
  }
}
function prop(name,rect,src=campo) { place(src,rect,PIECES[name].rect); }
prop('roble',[4,4,314,305]);
prop('olmo',[333,9,282,301]);
prop('torreGrano',[665,5,238,306]);
prop('carreta',[942,53,309,246]);
prop('haz',[24,332,263,285]);
prop('pacas',[324,357,297,256]);
prop('grano',[657,353,261,261]);
prop('tonel',[993,346,214,258]);
prop('musgo',[8,647,301,261]);
prop('cantos',[329,701,283,190]);
prop('manzanas',[649,663,268,246]);
prop('fuego',[962,644,275,267]);
prop('coles',[5,1012,305,175]);
prop('prímulas',[330,1016,286,166]);
prop('bayas',[632,965,295,236]);
prop('juncos',[959,943,275,257]);
prop('pozo',[86,71,277,360],granja);
prop('granero',[416,40,416,387],granja);
prop('guardián',[881,68,288,363],granja);
prop('noria',[847,472,371,349],granja);
// Fila 13: rival, soldado y cofres.
[[140,472,182,353],[526,469,228,360],[90,911,295,263],[480,910,304,265],[873,909,303,265]]
.forEach((rect,i)=>place(granja,rect,[i,13,1,1]));
// El soldado usa hierro y blanco frío incluso en las vistas de Tiled.
for(let y=13*T;y<14*T;y++) for(let x=T;x<2*T;x++){
  const [r,g,b,a]=atlas.get(x,y);
  const v=Math.max(0,Math.round(((r+2*g+b)/4-50)*1.15));
  atlas.px.set([v,Math.min(255,v*1.04),Math.min(255,v*1.11),a],atlas.idx(x,y));
}
const sendero=readPNG(dir+'sendero.png');
place(sendero,[13*T,14*T,2*T,T],PIECES.tramo.rect,1);
place(sendero,[13*T,14*T,56,T],PIECES.poste.rect,2);
// Las criaturas conservan sus colores, salvo Creddie bajo el control de la Estirpe.
for(let y=0;y<T;y++) for(let x=0;x<T;x++) atlas.set(7*T+x,13*T+y,[240,60,45,150]);
const wild=cards.filter(c=>c.map===1&&c.stage===1);
// Dibujos de mapa sacados de las ilustraciones. Ancho y alto máximos, en píxeles de arte.
const sizes={hopkit:[62,58],sheafy:[52,44],rakkit:[58,54],chickling:[46,48],leafis:[46,56],
  acornet:[44,56],tidlet:[62,46],capynap:[60,56],creddie:[62,70]};
/** Creddie bajo la Estirpe: negro con el contorno blanco frío. */
function shadowed(img) {
  for(let i=0;i<img.w*img.h*4;i+=4) if(img.px[i+3]) {
    const [r,g,b]=img.px.subarray(i,i+3);
    const light=(r+2*g+b)/4;
    const v=r===12&&g===8&&b===12?230:light>155?70:light>95?33:0;
    img.px.set([v,v*1.04,v*1.11],i);
  }
  return img;
}
const sprite=(id,[w,h])=>id==='creddie'?shadowed(mapSprite(id,w,h)):mapSprite(id,w,h);
// criaturas.png: las salvajes en el orden de sobres.ts, después Creddie y el Alfa (más grande).
const F=108;
const strip=new Img((wild.length+2)*F,F);
function frame(img,i) {
  const left=i*F+Math.floor((F-img.w)/2), top=F-img.h;
  if(img.w>F||top<0) throw Error('La criatura no cabe en su fotograma');
  for(let y=0;y<img.h;y++) for(let x=0;x<img.w;x++) strip.set(left+x,top+y,img.get(x,y));
}
wild.forEach(({id},i)=>frame(sprite(id,sizes[id]),i));
frame(sprite('creddie',sizes.creddie),wild.length);
frame(sprite('hopkit',sizes.hopkit.map(v=>v*1.5)),wild.length+1);
// En el atlas quedan versiones de una casilla, que solo usan Tiled y las vistas.
shadows.forEach((id,i)=>{
  const img=sprite(id,[46,46]);
  place(img,[0,0,img.w,img.h],[8+i,13,1,1],2);
});
writePNG(dir+'criaturas.png',strip);
writePNG(dir+'barrera_ancha.png',barrierAcross());
writePNG(dir+'barrera_alta.png',barrierAlong());
writePNG(dir+'trigales.png',atlas);
writeFileSync(dir+'trigales.tsj',JSON.stringify({name:'trigales',type:'tileset',version:'1.10',tiledversion:'1.11.0',
  image:'trigales.png',imagewidth:atlas.w,imageheight:atlas.h,tilewidth:T,tileheight:T,
  columns:cols,tilecount:cols*rows,margin:0,spacing:0},null,2));
