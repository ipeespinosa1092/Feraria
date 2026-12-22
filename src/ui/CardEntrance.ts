import Phaser from 'phaser';
import { TYPES, type TypeId } from '../data/types';
import type { CreatureData } from '../data/creatures';
import { byId } from '../data/sobres';
import { spriteKey } from './creatureSprites';
import { FONT_FAMILY } from './theme';

const art=(id:string)=>'entrada-'+id;
export function preloadEntrance(scene:Phaser.Scene,id:string) {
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
  const thumb=scene.add.graphics().setDepth(6);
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
    // Coordenadas locales desde la muñeca. El pulgar sujeta la carta por delante.
    const enter=smooth(ms/320), push=smooth((ms-445)/240), exit=smooth((ms-760)/320);
    const open=smooth((ms-620)/145);
    const wx=x+u*(-115+58*enter+38*push-110*exit);
    const wy=y+u*(126-95*enter-34*push+133*exit);
    arm.clear().setPosition(wx,wy).setScale(u);
    thumb.clear().setPosition(wx,wy).setScale(u);
    const ink=0x392438, skin=0xffc18b;
    function poly(c:number,...coords:number[]){
      arm.fillStyle(c).beginPath().moveTo(coords[0],coords[1]);
      for(let j=2;j<coords.length;j+=2) arm.lineTo(coords[j],coords[j+1]);
      arm.closePath().fillPath();
    }
    function finger(g:Phaser.GameObjects.Graphics,a:number,b:number,c:number,d:number,r:number){
      for(const [w,col,dy] of [[r+2,ink,0],[r,skin,0],[r*.46,0xffdda7,-r*.4]]){
        g.lineStyle(2*w,col).beginPath().moveTo(a,b+dy).lineTo(c,d+dy).strokePath();
        g.fillStyle(col).fillCircle(a,b+dy,w).fillCircle(c,d+dy,w);
      }
    }
    for(let i=3;i>=0;i--){
      finger(arm,13+i*3,-24+i*6,28+i*2+open*(23-i*4),-33+i*7+open*(i*3-5),5);
    }
    poly(ink,-17,-10,9,-30,29,-19,32,-4,19,9,7,17);
    poly(0xe8875b,-14,-9,10,-27,28,-17,30,-5,18,7,7,14);
    poly(skin,-13,-10,10,-27,27,-16,19,0,6,9);
    finger(thumb,0,-12,16-16*open,-24-10*open,7);
    // Manga azul petróleo y ribete dorado.
    poly(ink,-270,137,-26,-17,-13,-17,17,13,16,24,-125,268);
    poly(0x104458,-265,137,-24,-14,-14,-14,14,14,13,23,-125,263);
    poly(0x14798a,-260,137,-24,-14,9,18,-155,211);
    poly(0x3da69e,-254,136,-24,-14,-18,-8,-90,53);
    poly(0x092e44,-65,48,-31,17,-36,37,-26,30,-45,72);
    poly(0xe8a841,-34,-7,-24,-14,14,23,7,34);
    poly(0xffdf77,-34,-7,-24,-14,-5,4,-13,13);
    poly(0xffce65,-44,0,-40,-3,-1,42,-5,48);
    const flight=clamp((ms-685)/670);
    const path=(p:number)=>{
      const arc=Math.sin(p*Math.PI);
      return [x+u*(6*(1-p)+51*arc), (y-47*u)*(1-p)+(y-size*.4)*p-h*.39*arc];
    };
    const [cx,cy]=flight===0?[wx+25*u,wy-44*u]:path(flight);
    const scale=u*(.83-.23*flight)*(1-smooth((ms-1340)/150));
    card.setPosition(cx,cy).setAngle(-12+22*push+flight*350).setScale(scale*Math.cos(tau*flight),scale);
    effects.clear();
    if(flight>0 && flight<1){
      for(let i=1;i<=9;i++){
        const [px,py]=path(clamp(flight-i*.014));
        effects.fillStyle(i%2?0xffde81:0xffffff,.8-i*.08).fillCircle(px,py,u*(5-i*.43));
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
      for(const obj of [thumb,card,arm,effects]) obj.destroy();
      resolve();
    },
  }));
}
