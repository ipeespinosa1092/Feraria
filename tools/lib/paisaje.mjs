// El terreno se muestrea en coordenadas del paisaje completo. Las casillas se
// recortan al final, sin reiniciar texturas ni perfiles en sus límites.
import { Img, readPNG } from './png.mjs';
const source = readPNG(new URL('../../recursos/originales/sendero/suelos.png',import.meta.url));
const S = 48, T = S*2, cols = 15, rows = 10;
const clamp = (x, max=1) => Math.max(0, Math.min(max,x));
const smooth = x => clamp(x)**2 * (3-2*clamp(x));
const mix = (a,b,t) => a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const shade = (a,k) => a.map((v,i)=>i===3?v:Math.round(clamp(v*k,255)));

// Distancia con signo a una unión de casillas. La media local redondea los
// ángulos. La prolongación en los extremos mantiene abiertas las salidas.
function contour(cells) {
  if (!cells?.size) return () => -100;
  const mask = new Uint8Array(cols*rows);
  for(const key of cells){
    const [x,y]=key.split(',').map(Number);
    mask[y*cols+x]=1;
  }
  const has=(x,y)=>mask[clamp(y,rows-1)*cols+clamp(x,cols-1)];
  return (x,y,r)=>{
    const i=Math.floor(x/S), j=Math.floor(y/S);
    const dx=x-i*S, dy=y-j*S;
    const h=dx<S/2?-1:1, v=dy<S/2?-1:1;
    const a=clamp((r-Math.min(dx,S-dx))/(2*r));
    const b=clamp((r-Math.min(dy,S-dy))/(2*r));
    return ((1-a)*(1-b)*has(i,j)+a*(1-b)*has(i+h,j)
      +b*(1-a)*has(i,j+v)+a*b*has(i+h,j+v)-0.5)*2*r;
  };
}

export function paisaje(z,firstgid){
  const name='suelo_'+z.id.toLowerCase();
  const seed=[...z.id].reduce((n,c)=>n*31+c.charCodeAt(0),0);
  const phase=seed*1.78;
  const road=contour(z.terrains.camino), water=contour(z.terrains.agua);
  const mud=contour(z.terrains.charco), wheat=contour(z.wheatCells);
  const count=cols*rows+z.wheatCells.size+[...z.wheatCells].filter(k=>!k.endsWith(',0')).length;
  const img=new Img(cols*T,Math.ceil(count/cols)*T);
  let next=cols*rows;
  function paint(id,x,y,c){
    const i=(id%cols)*T+x*2, j=Math.floor(id/cols)*T+y*2;
    img.set(i,j,c); img.set(i+1,j,c); img.set(i,j+1,c); img.set(i+1,j+1,c);
  }
  // Cada cuadrante del original mide 627 px. Una ventana completa, sin mosaico.
  function sample(kind,x,y){
    const sx=(seed%2===0 && kind!==2)?719-x:x;
    const u=Math.floor(sx*0.83)+5+(seed*13)%18, v=y+8+(seed*41)%126;
    return source.get((kind%2)*627+u,Math.floor(kind/2)*627+v);
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const tile=j*cols+i;
    z.set('suelo',i,j,firstgid+tile);
    const body=z.wheatCells.has(i+','+j);
    const tips=z.wheatCells.has(i+','+(j+1));
    const stem=body?next++:null, head=tips?next++:null;
    if(body) z.set('deco',i,j,firstgid+stem);
    if(tips) z.set(body?'deco2':'encima',i,j,firstgid+head);
    for(let b=0;b<S;b++) for(let a=0;a<S;a++){
      const x=i*S+a, y=j*S+b;
      const wind=Math.sin(phase+y*0.052+x*0.023);
      const u=x+wind*5+Math.sin(y*0.13+phase)*1.6;
      const v=y+Math.sin(phase+x*0.045)*5+Math.sin(x*0.14+y*0.03)*2;
      const grain=Math.sin(x*2.7+y*1.3+phase)*1.5+Math.sin(x*0.83-y*0.41);
      const path=road(u,v,23)+grain;
      const bank=water(u,v,23)+grain;
      const puddle=mud(u,v,22)+grain;
      const grass=sample(0,x,y);
      const dirt=sample(1,x,y);
      let color=grass;
      if(path>1) color=shade(dirt,0.82+0.18*smooth((path-1)/5));
      else if(path>-2) color=shade(grass,1.12);
      if(puddle>6) color=shade(dirt,0.58+0.16*smooth((puddle-6)/5));
      if(bank>-2) color=bank<2?shade(grass,0.77):bank<5?shade(dirt,0.61):
        mix([16,97,96,255],sample(3,x,y),0.38+0.62*smooth((bank-5)/8));
      const light=1+0.055*wind+0.035*Math.sin(x*0.032-y*0.044);
      const field=wheat(x,y,20);
      paint(tile,a,b,shade(color,light*(1-0.18*smooth((field+7)/8))));
      if(!body&&!tips) continue;
      // Las espigas interiores continúan el cuerpo exacto de debajo y las
      // exteriores ocultan las botas. Los bordes inferiores se oscurecen.
      const blade=(x+Math.floor(y*0.57))%9;
      const reach=10+Math.round(4*wind+blade+grain);
      const edge=wheat(x+grain,y+reach,19);
      const c=shade(sample(2,x,y),light*(0.62+0.38*smooth((field+1)/13)));
      const top=body && !z.wheatCells.has(i+','+(j-1)) && b<20;
      if(body && (top ? edge>0 : field>1+grain))
        paint(stem,a,b,top?shade(sample(2,x,y),light):c);
      if(tips && b>=S-reach && edge>0) paint(head,a,b,shade(sample(2,x,y),light));
    }
  }
  return {firstgid,img,name,def:{name,image:name+'.png',tilewidth:T,tileheight:T,
    columns:cols,tilecount:img.w*img.h/(T*T),imagewidth:img.w,imageheight:img.h,margin:0,spacing:0}};
}
