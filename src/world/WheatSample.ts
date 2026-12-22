import Phaser from 'phaser';

// Muestra de la Linde. Una sola siembra continua, sin repetir un bloque por casilla.
const S=48, frames=10;
export function wheatSample(scene:Phaser.Scene,map:Phaser.Tilemaps.Tilemap,scale:number,
  layers:(Phaser.Tilemaps.TilemapLayer|Phaser.Tilemaps.TilemapGPULayer)[], depths:number[]) {
  const first=map.tilesets.find(t=>t.name==='suelo_z2')!.firstgid+map.width*map.height;
  const cells=new Set<number>();
  for (const layer of layers) layer.forEachTile(tile=>{
    if(tile.index<first) return;
    if(layer===layers[0]) cells.add(tile.y*map.width+tile.x);
    tile.visible=false;
  });
  const w=map.width*S,h=map.height*S;
  const inside=(x:number,y:number)=>cells.has(Math.floor(Phaser.Math.Clamp(y,0,h-1)/S)*map.width+
    Math.floor(Phaser.Math.Clamp(x,0,w-1)/S));
  const key=(side:number,i:number)=>'linde-viento-'+side+'-'+i;
  if(!scene.textures.exists(key(0,0))){
    let seed=341;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const roots=[];
    for(let y=-6;y<h+38;y+=6)for(let x=-10;x<w+10;x+=7){
      const a=x+Math.floor(rand()*8), b=y+Math.floor(rand()*7);
      const dx=3*Math.sin(b*.22)+4*Math.cos(b*.077);
      const dy=4*Math.sin(a*.12)+2*Math.cos(a*.28);
      const field=inside(a+dx,b+dy);
      const fringe=!inside(a+dx,b+dy+9)||!inside(a+dx-7,b+dy)||!inside(a+dx+7,b+dy);
      if(!field&&!inside(a+dx,b+dy-9)&&!inside(a+dx+7,b+dy)&&!inside(a+dx-7,b+dy)) continue;
      // Agrupar las espigas dejando claros irregulares en el interior del campo.
      const patch=Math.sin(a*.095+b*.035)+Math.cos(b*.078-a*.043)+.6*Math.sin(a*.04+b*.067);
      const grass=!field||rand()<.63-.23*patch+(fringe ? .08 : 0);
      if(grass && field && rand()<.72) continue;
      const len=grass?3+rand()*7:16+rand()*11+(fringe?-5:0);
      roots.push({a,b,len,grass,lean:rand()*7+1,shade:rand()*.55+.22+Math.sin(a*.05+b*.13)*.29+Math.cos(b*.107-a*.026)*.18});
    }
    roots.sort((a,b)=>a.b-b.b);
    const palettes=[
      ['#876028','#b57620','#d99424','#ffca45','#ffe087'],
      ['#957025','#c68420','#eca624','#ffcf54','#fff29c'],
      ['#ad7721','#db9120','#ffb82b','#ffe475','#fff6b8'],
    ];
    for(let f=0;f<frames;f++){
      const textures=depths.map((_,side)=>scene.textures.createCanvas(key(side,f),w,h)!);
      const contexts=textures.map(t=>t.context);
      // Espigas en la casilla superior por delante de los pies. La base queda detrás.
      for(const {a,b,grass} of roots){
        const c=contexts[0];
        if(!grass){
          c.fillStyle='#95612165';
          c.fillRect(a-7,b-4,15,7);
          c.fillRect(a-4,b-6,9,11);
        }
        c.fillStyle=grass?'#365d2526':'#60451c44';
        c.fillRect(a-7,b-2,11,4);
      }
      for(const {a,b,len,grass,lean,shade} of roots) {
        const k=lean+Math.sin(f*Math.PI*2/frames-a*.024-b*.027)*(grass?.85:2.4);
        const p=palettes[shade<.33?0:shade<.8?1:2];
        const c=contexts[0];
        for(let i=0;i<len;i++){
          const x=a+Math.round(k*(i/len)**1.5);
          c.fillStyle=grass?'#55832d':p[0]; c.fillRect(x-1,b-i,3,1);
          c.fillStyle=grass?'#bbca47':p[2]; c.fillRect(x,b-i,1,1);
          if(i<len*.53){
            const d=Math.round((i/len)*10);
            c.fillStyle=grass?'#779b2c':'#b58922'; c.fillRect(x-d-1,b-i,2,1);
            c.fillStyle=grass?'#dae665':'#ffce46'; c.fillRect(x+d,b-i,2,1);
          }
        }
        if(grass) continue;
        const tip=c;
        for(let i=0;i<5;i++) {
          const x=a+Math.round(k*(.72+i*.075)),y=b-Math.floor(len)+6-3*i;
          const left=i%2===0;
          tip.fillStyle=p[1];tip.fillRect(x-3,y,7,4);
          tip.fillStyle=p[3];tip.fillRect(x-(left?3:0),y-1,4,4);
          tip.fillStyle=p[4];tip.fillRect(x-(left?3:-1),y-1,3,1);
          if(i===4) tip.fillRect(x+1,y-4,1,4);
        }
      }
      // Separar los extremos después de dibujar para conservar la profundidad entre tallos.
      for(const cell of cells){
        if(cell<map.width || cells.has(cell-map.width)) continue;
        const x=cell%map.width*S,y=(Math.floor(cell/map.width)-1)*S;
        contexts[1].drawImage(contexts[0].canvas,x,y,S,S,x,y,S,S);
        contexts[0].clearRect(x,y,S,S);
      }
      for(const tex of textures) tex.refresh().setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
  const images=depths.map((depth,i)=>scene.add.image(0,0,key(i,0)).setOrigin(0).setDepth(depth).setScale(scale));
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let frame=0;
    const timer=scene.time.addEvent({loop:true,delay:125,callback:()=>{
      frame=(frame+1)%frames;
      images.forEach((img,i)=>img.setTexture(key(i,frame)));
    }});
    images[0].once('destroy',()=>timer.remove());
  }
  return images;
}
