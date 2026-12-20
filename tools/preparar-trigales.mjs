// Atlas compartido para las quince zonas que siguen al Sendero.
import { readPNG, writePNG, Img } from './lib/png.mjs';
import { PIECES } from './data/piezas.mjs';
import { writeFileSync } from 'node:fs';
const dir = 'public/assets/mapa1/tilesets/';
const source = name => readPNG('recursos/originales/sendero/'+name+'.png');
const campo=source('campo'), granja=source('granja');
const T=96, cols=16, rows=14;
const atlas=new Img(cols*T,rows*T);
function place(src,[x,y,w,h],[a,b,c,d],margin=3){
  const k=Math.min((c*T-2*margin)/w,(d*T-2*margin)/h);
  const dw=Math.floor(w*k), dh=Math.floor(h*k);
  const left=a*T+Math.floor((c*T-dw)/2), top=(b+d)*T-dh-margin;
  for(let j=0;j<dh;j++) for(let i=0;i<dw;i++){
    const color=src.get(x+Math.floor(i/k),y+Math.floor(j/k));
    if(color[3]>28) atlas.set(left+i,top+j,color);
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
// Fila 13: rival, soldado y cofres. La hoja del juego conserva borrones y jefe.
[[140,472,182,353],[526,469,228,360],[90,911,295,263],[480,910,304,265],[873,909,303,265]]
.forEach((rect,i)=>place(granja,rect,[i,13,1,1]));
const sendero=readPNG(dir+'sendero.png');
place(sendero,[13*T,14*T,2*T,T],PIECES.tramo.rect,1);
place(sendero,[13*T,14*T,56,T],PIECES.poste.rect,2);
// Tinta del mapa original, con la misma escala lógica.
const tinta=readPNG(dir+'tinta.png');
function pixel(id,x,y,c){ atlas.set(id%cols*T+x,Math.floor(id/cols)*T+y,c); }
for(let y=0;y<T;y++) for(let x=0;x<T;x++){
  for(let i=0;i<8;i++) pixel(216+i,x,y,tinta.get(i*32+Math.floor(x/3),Math.floor(y/3)));
  pixel(215,x,y,[240,60,45,150]);
}
writePNG(dir+'trigales.png',atlas);
writeFileSync(dir+'trigales.tsj',JSON.stringify({name:'trigales',type:'tileset',version:'1.10',tiledversion:'1.11.0',
  image:'trigales.png',imagewidth:atlas.w,imageheight:atlas.h,tilewidth:T,tileheight:T,
  columns:cols,tilecount:cols*rows,margin:0,spacing:0},null,2));
