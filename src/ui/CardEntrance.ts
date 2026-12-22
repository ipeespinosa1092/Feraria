import Phaser from 'phaser';
import { TYPES, type TypeId } from '../data/types';
import { PLAYER_MARKER } from '../data/worldConfig';
import type { CreatureData } from '../data/creatures';
import { byId } from '../data/sobres';
import { spriteKey } from './creatureSprites';
import { FONT_FAMILY } from './theme';

const traveller='jugador-marcador';
const art=(id:string)=>'entrada-'+id;
export function preloadEntrance(scene:Phaser.Scene,id:string) {
  const {file,frameWidth,frameHeight}=PLAYER_MARKER;
  if(!scene.textures.exists(traveller)) scene.load.spritesheet(traveller,file,{frameWidth,frameHeight});
  if(byId.has(id)&&!scene.textures.exists(art(id))) scene.load.image(art(id),'assets/ilustraciones/'+id+'.png');
}

const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t));
const tau=Math.PI*2;

function burst(g:Phaser.GameObjects.Graphics,type:TypeId,x:number,y:number,r:number,t:number) {
  const color=TYPES[type].color;
  const fade=1-t, radius=r*(.16+.62*(1-fade**3));
  g.fillStyle(color,.18*fade).fillCircle(x,y,radius);
  g.fillStyle(0xffffff,.87*fade**3).fillCircle(x,y,radius*.92);
  g.lineStyle(Math.max(1,r*.022*fade),0xfffbea,fade).strokeCircle(x,y,radius);
  for(let i=0;i<24;i++) {
    const a=i*tau/24+.15*t;
    const size=r*(.019+.013*(i%3))*Math.sin(Math.PI*(.15+.85*t));
    const dx=Math.cos(a)*radius*(.68+.12*(i%4)), dy=Math.sin(a)*radius*.76;
    const px=x+dx, py=y+dy-r*t*.17;
    g.fillStyle(i%3===0?0xfff9cd:color,fade**.5);
    if(type==='Ignis'){
      const top=py-r*t*t*.26;
      g.fillStyle(i%2?0xff8426:0xffcc48,fade**.5).fillTriangle(px-size,top,px+size,top,px+size*.7,top-3*size);
      g.fillStyle(0xfff6a4,fade).fillCircle(px,top,size*.82);
    }else if(type==='Aqua'){
      g.lineStyle(Math.max(1,size*.32),0xa7fbff,fade).strokeCircle(px,py,size*1.35);
      g.fillStyle(0xffffff,fade).fillCircle(px-size*.4,py-size*.45,size*.44);
    }else if(type==='Natura'){
      const tilt=Math.sin(a+6*t)*size*2;
      g.fillStyle(i%2?0x54b84c:0xc2ec5a,fade**.5).fillTriangle(px-size,py,px+size,py,px+tilt,py-size*2)
        .fillTriangle(px-size,py,px+size,py,px-tilt,py+size*2);
    }else if(type==='Ventus'){
      g.lineStyle(Math.max(1,size*.65),i%2?color:0xffffff,fade).beginPath()
        .arc(x,y,radius*(.5+i%4*.16),a+2*t,a+2*t+.42).strokePath();
    }else if(type==='Fulgur'){
      g.lineStyle(Math.max(1,size*.65),i%2?color:0xffffcd,fade).beginPath()
        .moveTo(x+dx*.5,y+dy*.5).lineTo(px-size*2,py+size).lineTo(px+size,py-size).lineTo(px+dx*.2,py+dy*.2).strokePath();
    }else if(type==='Terra'){
      g.fillRect(px-size,py+r*t*t*.4,size*2,size*1.45);
    }else{
      g.fillTriangle(px-size,py,px,py-2*size,px+size,py).fillTriangle(px-size,py,px,py+2*size,px+size,py);
    }
  }
}

/** Un reloj para la mano, el vuelo de la carta y la aparición sobre la plataforma. */
export function summon(scene:Phaser.Scene,data:CreatureData,sp:Phaser.GameObjects.Image,
  shadow:Phaser.GameObjects.Ellipse,home:()=>{x:number;y:number;size:number}) {
  const color=TYPES[data.type].color;
  const hero=scene.add.image(0,0,traveller,33).setOrigin(.5,1).setDepth(3);
  hero.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const ground=scene.add.ellipse(0,0,1,1,0x23182b,.31).setDepth(2);
  const arm=scene.add.graphics().setDepth(4);
  const effects=scene.add.graphics().setDepth(6);
  const frame=scene.add.graphics().fillStyle(0x302438).fillRoundedRect(-39,-55,78,110,7)
    .fillStyle(0xffdb82).fillRoundedRect(-37,-53,74,106,6)
    .fillStyle(color).fillRoundedRect(-34,-50,68,100,5)
    .fillStyle(0xfff9eb).fillRoundedRect(-30,-31,60,61,4)
    .fillStyle(0xffffff,.7).fillRect(-27,35,54,3).fillRect(-27,42,38,2);
  const portrait=scene.add.image(0,0,scene.textures.exists(art(data.id))?art(data.id):spriteKey(data.id)).setDisplaySize(60,60);
  const label=scene.add.text(0,-41,data.name,{fontFamily:FONT_FAMILY,fontSize:11,fontStyle:'bold',color:'#ffffff'}).setOrigin(.5);
  label.setScale(Math.min(1,61/label.width));
  const card=scene.add.container(0,0,[frame,portrait,label]).setDepth(5);
  const slow=import.meta.env.DEV && new URLSearchParams(location.search).has('lento');
  function draw(ms:number) {
    const {x,y,size}=home();
    const h=Math.min(scene.scale.height*.49,x*1.52), u=h/156;
    const wind=smooth(ms/440), throwArm=smooth((ms-430)/255), exit=smooth((ms-1060)/500);
    const hx=x-h*(.29+exit*1.05)+h*(throwArm*.10-wind*.06), hy=y+h*.12;
    const alpha=1-exit;
    ground.setPosition(hx,hy-2*u).setSize(h*.41,h*.08).setAlpha(alpha);
    hero.setFrame(ms<512?33:22).setPosition(hx,hy).setScale(u,u*(1-wind*.04+throwArm*.04))
      .setAngle(-6*wind+10*throwArm).setAlpha(alpha);
    // El brazo gira desde el hombro y se estira antes de soltar la carta.
    const sx=hx+u*(17-13*throwArm), sy=hy-67*u;
    const a=1.28-1.6*wind+.1*throwArm+smooth((ms-732)/340);
    const b=.98-2.65*wind+1.03*throwArm+smooth((ms-735)/340)*1.45;
    const ex=sx+u*21*Math.cos(a), ey=sy+u*21*Math.sin(a);
    const handX=ex+u*24*Math.cos(b),handY=ey+u*24*Math.sin(b);
    arm.clear().setAlpha(alpha);
    function sleeve(width:number,c:number) {
      arm.lineStyle(width*u,c).beginPath().moveTo(sx,sy).lineTo(ex,ey).lineTo(handX,handY).strokePath();
      arm.fillStyle(c).fillCircle(ex,ey,width*u/2);
    }
    sleeve(19,0x30232b); sleeve(14,0x147381);
    arm.fillStyle(0xffce68).fillCircle(handX-4*u*Math.cos(b),handY-4*u*Math.sin(b),8*u);
    arm.fillStyle(0x402438).fillCircle(handX,handY,7*u).fillStyle(0xffbd82).fillCircle(handX,handY,5*u);
    const flight=clamp((ms-685)/670);
    const rise=Math.sin(flight*Math.PI);
    const cx=flight===0?handX:x+u*15*(1-flight)+rise*h*.39;
    const cy=flight===0?handY-10*u:(hy-96*u)*(1-flight)+(y-size*.4)*flight-h*.45*rise;
    const scale=u*(.23+wind*.14+flight*.46)*(1-smooth((ms-1340)/150));
    card.setPosition(cx,cy).setAngle(20*(1-wind)+flight*360).setScale(scale*Math.cos(tau*flight),scale);
    effects.clear();
    if(flight>0 && flight<1){
      for(let i=1;i<=9;i++){
        const p=clamp(flight-i*.014), s=Math.sin(p*Math.PI);
        effects.fillStyle(i%2?0xffde81:0xffffff,.8-i*.08).fillCircle(x+u*15*(1-p)+s*h*.39,
          (hy-96*u)*(1-p)+(y-size*.4)*p-h*.45*s,u*(5-i*.43));
      }
    }
    const reveal=smooth((ms-1380)/390);
    if(ms>=1340) burst(effects,data.type,x,y-size*.4,size,clamp((ms-1340)/695));
    const grow=reveal+.13*Math.sin(reveal*Math.PI);
    sp.setPosition(x,y-size*.4*(1-reveal)).setDisplaySize(size*grow,size*grow).setAlpha(clamp(reveal*2));
    if(reveal<.34) sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else sp.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    shadow.setAlpha(reveal);
  }
  draw(0);
  return new Promise<void>(resolve=>scene.tweens.addCounter({
    from:0,to:2035,duration:slow?8140:2035,
    onUpdate:t=>draw(t.getValue()??0),
    onComplete:()=>{
      draw(2035);
      for(const obj of [hero,ground,card,arm,effects]) obj.destroy();
      resolve();
    },
  }));
}
