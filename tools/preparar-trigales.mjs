// Atlas compartido para las quince zonas que siguen al Sendero.
import { readPNG, writePNG, Img } from './lib/png.mjs';
import { BLOB_MASKS, N, NE, E, SE, S, SW, W, NW } from './lib/autotile.mjs';
import { PIECES } from './data/piezas.mjs';
import { writeFileSync } from 'node:fs';
const dir = 'public/assets/mapa1/tilesets/';
const source = name => readPNG('recursos/originales/sendero/'+name+'.png');
const campo=source('campo'), granja=source('granja'), suelos=source('suelos');
const T=96, cols=16, rows=38;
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
// Muestras de 48 píxeles con coordenadas continuas para evitar juntas entre casillas.
function sample(kind,x,y){
  const wrap=v=>((v%480)+480)%480;
  const u=wrap(x), v=wrap(y);
  if(kind===0){
    // Fundir solo la última franja con el inicio, sin invertir las plantas.
    const blend=(a,b,k)=>a.map((c,i)=>Math.round(c+(b[i]-c)*k));
    const row=j=>u<448?suelos.get(70+u,j):blend(suelos.get(70+u,j),suelos.get(70+u-480,j),(u-448)/32);
    return v<448?row(70+v):blend(row(70+v),row(70+v-480),(v-448)/32);
  }
  return suelos.get(50+627*(kind%2)+u,50+627*Math.floor(kind/2)+v);
}
function shade(c,k){return c.map((v,i)=>i===3?v:Math.min(255,Math.round(v*k)))}
function dot(id,x,y,c){
  for(const a of [0,1]) for(const b of [0,1]) pixel(id,x*2+a,y*2+b,c);
}
for(let y=0;y<48;y++) for(let x=0;x<48;x++){
  for(let i=0;i<100;i++) dot(224+i,x,y,sample(0,48*(i%10)+x,48*Math.floor(i/10)+y));
  // Trigo1, borde inferior y Trigo2. Perfil dentado siguiendo la inclinación de las espigas.
  for(let i=0;i<10;i++){
    const u=i*48+x;
    const c=sample(2,u,y+22);
    dot(324+i,x,y,c);
    for(let j=1;j<5;j++) dot(486+10*j+i,x,y,sample(2,u,j*48+y+22));
    const edge=44+Math.round(2*Math.sin(u*0.52)+Math.sin(u*2));
    if(y<edge) dot(334+i,x,y,shade(c,Math.min(1,0.54+(edge-y)*0.041)));
    const tip=27+((u+Math.floor(y*0.55))%8)+Math.round(3*Math.sin(u*0.3));
    if(y>=tip) dot(344+i,x,y,sample(2,u,y-26));
  }
  // Distancia al borde de cada camino y orilla, con curvas en esquinas y salientes.
  const a=Math.min(x,47-x), b=Math.min(y,47-y);
  const h=x<24?W:E, v=y<24?N:S, corner=x<24?(y<24?NW:SW):(y<24?NE:SE);
  BLOB_MASKS.forEach((m,i)=>{
    const d=(m&h) && (m&v) ? (m&corner?48:Math.hypot(a,b)) :
      m&h?b:m&v?a:23-Math.hypot(Math.max(0,23-a),Math.max(0,23-b));
    const u=x+48*(i%8), t=y+48*Math.floor(i/8);
    const grass=sample(0,u,t);
    const edge=d+Math.sin(x*0.31+y*0.23)*1.6+Math.sin(y*1.25+x*1.67)*1.3;
    const dirt=sample(1,u,t);
    // Mismo perfil de color en los extremos de cada casilla de agua.
    const blend=Math.min(1,Math.min(a,b)/9);
    const water=sample(3,u,t).map((v,j)=>Math.round(v*blend+[5,163,162,255][j]*(1-blend)));
    dot(354+i,x,y,edge<6?grass:shade(dirt,edge<9?0.87:1));
    dot(401+i,x,y,edge<3?grass:edge<6?shade(dirt,0.69):shade(water,edge<9?0.72:1));
    if(edge>8) dot(448+i,x,y,shade(dirt,edge<11?0.52:0.72));
  });
}
writePNG(dir+'trigales.png',atlas);
writeFileSync(dir+'trigales.tsj',JSON.stringify({name:'trigales',type:'tileset',version:'1.10',tiledversion:'1.11.0',
  image:'trigales.png',imagewidth:atlas.w,imageheight:atlas.h,tilewidth:T,tileheight:T,
  columns:cols,tilecount:cols*rows,margin:0,spacing:0},null,2));
