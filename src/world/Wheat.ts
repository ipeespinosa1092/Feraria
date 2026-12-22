import Phaser from 'phaser';

// Misma resolución que el dibujo original del Sendero.
const S=96, W=92, H=84, variants=9, steps=11;
const key='mapa1-espigas-sendero';

function prepare(scene:Phaser.Scene, sendero:string) {
  if(scene.textures.exists(key)) return;
  const atlas=scene.textures.createCanvas(key,W*steps,H*variants)!;
  const ctx=atlas.context;
  // Franja inferior del terreno de Z1, antes de separar las puntas del cuerpo.
  ctx.drawImage(scene.textures.get(sendero).getSourceImage() as HTMLImageElement,
    10*S,8*S,6*S,2*S,0,0,6*S,2*S);
  const src=ctx.getImageData(0,0,6*S,2*S);
  ctx.clearRect(0,0,atlas.width,atlas.height);
  const pixels=ctx.createImageData(atlas.width,atlas.height);
  for(let v=0;v<variants;v++){
    const start=v*58;
    let top=2*S;
    for(let y=42;y<top;y++) for(let x=start+15;x<start+64;x++){
      const i=(y*src.width+x)*4;
      if(src.data[i]>185 && src.data[i]>src.data[i+1]) top=y;
    }
    for(let f=0;f<steps;f++){
      const frame=v*steps+f;
      atlas.add(frame,0,f*W,v*H,W,H);
      // Recortar en diagonal siguiendo la inclinación de las espigas.
      for(let y=0;y<H;y++){
        const sway=Math.round((f-5)*Math.max(0,1-y/63)**1.6);
        for(let x=0;x<74;x++){
          const offset=x+y*.29+2*Math.sin(y*.34+v);
          if(offset<21 || offset>77) continue;
          const i=((top+y)*src.width+start+x)*4;
          const [r,g,b]=[src.data[i],src.data[i+1],src.data[i+2]];
          if(r<=185 || (y<29 && r+4<g)) continue;
          const root=y-66+4*Math.sin(x*.48+v)+Math.abs(offset-49)*.3;
          if(root>10 || (root>0 && (x+v)%5<3)) continue;
          const j=((v*H+y)*atlas.width+f*W+x+8+sway)*4;
          const shade=1-Math.max(0,y-43)*.012;
          pixels.data[j]=r*shade;
          pixels.data[j+1]=g*shade;
          pixels.data[j+2]=b*shade;
          pixels.data[j+3]=255;
        }
      }
    }
  }
  ctx.putImageData(pixels,0,0);
  atlas.refresh().setFilter(Phaser.Textures.FilterMode.NEAREST);
}

type Layer=Phaser.Tilemaps.TilemapLayer|Phaser.Tilemaps.TilemapGPULayer;

// El Sendero ya tiene trigo pintado en el suelo. Cubrimos solo las puntas
// originales y las volvemos a dibujar por delante de las botas del jugador.
function senderoWind(scene:Phaser.Scene,sendero:string,scale:number,baseDepth:number,top:Layer) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return [];
  top.forEachTile(tile=>{if(tile.y===8 && tile.x>=9) tile.visible=false;});
  // A la izquierda de la parcela las espigas están detrás de la valla.
  return [
    ...windStrip(scene,sendero,scale,0,9,9*S,S,baseDepth-.1),
    ...windStrip(scene,sendero,scale,9,8,6*S,128,top.depth),
  ];
}

function windStrip(scene:Phaser.Scene,sendero:string,scale:number,col:number,row:number,
  width:number,height:number,depth:number) {
  const name='mapa1-viento-sendero-'+col, frames=32;
  const columns=Math.floor(2048/width);
  if(!scene.textures.exists(name)){
    const sheet=scene.textures.createCanvas(name,width*columns,height*(1+Math.ceil(frames/columns)))!;
    const ctx=sheet.context;
    ctx.drawImage(scene.textures.get(sendero).getSourceImage() as HTMLImageElement,
      (col+1)*S,row*S,width,height,0,0,width,height);
    const original=ctx.getImageData(0,0,width,height);
    const grass=ctx.createImageData(width,height);
    const tips=ctx.createImageData(width,height);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const i=4*(y*width+x);
      if(original.data[i]<=185 || original.data[i]<=original.data[i+1]) continue;
      const j=4*((y%10)*width+x);
      grass.data.set(original.data.subarray(j,j+4),i);
      tips.data.set(original.data.subarray(i,i+4),i);
    }
    ctx.putImageData(grass,0,0);
    sheet.add('grass',0,0,0,width,height);
    const dst=ctx.createImageData(width,height);
    for(let f=0;f<frames;f++){
      const ax=(f%columns)*width, ay=(1+Math.floor(f/columns))*height;
      for(let x=0;x<width;x++){
        const wave=5*Math.sin(2*Math.PI*f/frames-(col*S+x)*.016)*Math.min(1,x/20,(width-1-x)/20);
        for(let y=0;y<height;y++){
          const dx=Math.round(wave*Math.min(1,(height-1-y)/61)**2);
          const i=4*(y*width+x), j=i-4*dx;
          dst.data[i]=tips.data[j]; dst.data[i+1]=tips.data[j+1];
          dst.data[i+2]=tips.data[j+2]; dst.data[i+3]=tips.data[j+3];
        }
      }
      ctx.putImageData(dst,ax,ay);
      sheet.add(f,0,ax,ay,width,height);
    }
    sheet.refresh().setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  const strip=(frame:string|number,depth:number)=>scene.add.image(col*S*scale,row*S*scale,name,frame)
    .setOrigin(0).setDepth(depth).setScale(scale);
  const base=strip('grass',.1);
  const spikes=strip(0,depth);
  let frame=0;
  const timer=scene.time.addEvent({loop:true,delay:120,callback:()=>{
    frame=(frame+1)%frames;
    spikes.setFrame(frame);
  }});
  spikes.once('destroy',()=>timer.remove());
  return [base,spikes];
}

export function animateWheat(scene:Phaser.Scene,map:Phaser.Tilemaps.Tilemap,sendero:string,scale:number,zoneId:string,
  layers:Layer[], actorDepth:number) {
  if(zoneId==='Z1') return senderoWind(scene,sendero,scale,layers[0].depth,layers[2]);
  const terrain=map.tilesets.find(t=>t.name==='suelo_'+zoneId.toLowerCase());
  if(!terrain) return [];
  // paisaje.mjs reserva primero una casilla de suelo por posición, después solo trigo.
  const first=terrain.firstgid+map.width*map.height;
  const cells=new Set<number>();
  for (const layer of layers) layer.forEachTile(tile=>{
    if(tile.index<first) return;
    if(layer===layers[0]) cells.add(tile.y*map.width+tile.x);
    tile.visible=false;
  });
  if(!cells.size) return [];
  prepare(scene,sendero);
  const w=map.width*S,h=map.height*S;
  const inside=(x:number,y:number)=>cells.has(Math.floor(Phaser.Math.Clamp(y,0,h-1)/S)*map.width+
    Math.floor(Phaser.Math.Clamp(x,0,w-1)/S));
  let seed=341;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tufts:{plant:Phaser.GameObjects.Image;variant:number;phase:number}[]=[];
  const shadows=scene.add.graphics().setDepth(actorDepth-2).setScale(scale);
  for(let y=12;y<h+75;y+=39) for(let x=-32;x<w+40;x+=45){
    const a=x+Math.round(rand()*18), b=y+Math.round(rand()*18);
    if(!inside(a,b+7*Math.sin(a*.075))) continue;
    const edge=!inside(a,b+36)||!inside(a-35,b)||!inside(a+35,b);
    if(rand()<(edge ? .09 : .04)) continue;
    const variant=Math.floor(rand()*variants);
    const size=.87+rand()*.16-(edge ? .06 : 0);
    if(a<0 || a>w || b>h+59) continue;
    if(b<h-5 && a>30 && a<w-30) shadows.fillStyle(0x56391b,.26).fillEllipse(a,b-6,64*size,19);
    const plant=scene.add.image(a*scale,b*scale,key,variant*steps+5)
      .setOrigin(.4,.91).setScale(scale*size).setDepth(actorDepth+b*scale/1000);
    if(zoneId==='Z6'||zoneId==='Z7') plant.setTint(0xc3c6ce);
    // Recorte local para que el trigo no invada las bandas exteriores de la cámara.
    const left=Math.max(0,Math.ceil(.4*W-a/size));
    const top=Math.max(0,Math.ceil(.91*H-b/size));
    const right=Math.min(W,Math.floor(.4*W+(w-a)/size));
    const bottom=Math.min(H,Math.floor(.91*H+(h-b)/size));
    if(left || top || right<W || bottom<H) plant.setCrop(left,top,right-left,bottom-top);
    tufts.push({plant,variant,phase:a*.012+b*.003+rand()*.3});
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let t=0;
    const timer=scene.time.addEvent({loop:true,delay:90,callback:()=>{
      t+=.155;
      for(const {plant,variant,phase} of tufts){
        const wind=3.6*Math.sin(t-phase)+1.4*Math.sin(1.7*t-phase*.65);
        plant.setFrame(variant*steps+5+Math.round(wind));
      }
    }});
    shadows.once('destroy',()=>timer.remove());
  }
  return [shadows,...tufts.map(t=>t.plant)];
}
