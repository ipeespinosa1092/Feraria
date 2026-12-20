import Phaser from 'phaser';
import type { Side } from '../battle/Battle';
import type { AnimStage } from './BattleAnims';
import { FONT_FAMILY, TEXT_RESOLUTION } from './theme';

const limit = (p: number) => Phaser.Math.Clamp(p, 0, 1);

/** Efectos dibujados entre los dos combatientes, en cualquiera de las direcciones. */
export class Impactos {
  constructor(private scene: Phaser.Scene, private stage: AnimStage, private depth: number) {}

  private draw(duration: number, paint: (g: Phaser.GameObjects.Graphics, t:number)=>void): Promise<void> {
    const g = this.scene.add.graphics().setDepth(this.depth);
    return new Promise(resolve => {
      this.scene.tweens.addCounter({
        from: 0, to: 1, duration,
        onUpdate: tween => paint(g.clear(), tween.getValue() ?? 0),
        onComplete: () => { g.destroy(); resolve(); },
      });
    });
  }

  attack(id: string, side: Side): Promise<void> | undefined {
    const target = side === 'player' ? 'enemy' : 'player';
    const dir = side === 'player' ? 1 : -1;
    const r = this.stage.size(target);
    const start = this.stage.center(side);
    const end = this.stage.center(target);
    if(id === 'zarpazos'){
      return this.draw(490,(g,t)=>{
        for(let i=0;i<3;i++){
          const p=limit(t*1.6-i*0.18);
          const x=end.x+(i-1)*r*0.17;
          const point=(k:number)=>({x:x+dir*r*(0.32-k*0.62+0.07*Math.sin(k*Math.PI)),y:end.y+dir*r*(k-0.5)});
          const a=point(limit(p*2-1)), b=point(limit(p*2));
          const mid=point(p);
          for(const [color,width] of [[0xb54021,0.07],[0xffb52b,0.049],[0xfffeea,0.027]]){
            const d=width*r*Math.sin(p*Math.PI);
            g.fillStyle(color,1);
            g.fillTriangle(a.x,a.y,mid.x-d,mid.y,b.x,b.y);
            g.fillTriangle(a.x,a.y,mid.x+d,mid.y,b.x,b.y);
          }
        }
      });
    }
    const thorn = id === 'pincho-espino';
    if (!thorn && id !== 'salto-rapido') return;
    return this.draw(thorn?510:345,(g,t)=>{
      const angle=Math.atan2(end.y-start.y,end.x-start.x);
      for(let i=-1;i<=1;i++){
        const p=limit(t*1.35-Math.abs(i)*0.18-(i>0?0.12:0));
        if(p<=0 || p>=1) continue;
        const x=start.x+(end.x-start.x)*p;
        const y=start.y+(end.y-start.y)*p+r*(i*0.21-(thorn?0.28:0.11))*Math.sin(Math.PI*p);
        const dx=Math.cos(angle)*r, dy=Math.sin(angle)*r;
        const length=thorn?0.35:0.7;
        for(const [color,width] of [[thorn?0x286638:0xeb8527,thorn?0.061:0.032],[thorn?0xcaef52:0xfff8d6,thorn?0.039:0.015]]){
          const a=x-length*dx, b=y-length*dy;
          g.fillStyle(color,1);
          g.fillTriangle(x,y,a-width*dy,b+width*dx,a+width*dy,b-width*dx);
          if(thorn) g.fillTriangle(a-width*dy,b+width*dx,a+width*dy,b-width*dx,a-dx*0.06,b-dy*0.06);
        }
      }
    });
  }

  damage(side:Side, amount:number, critical:boolean): void {
    const {x,y}=this.stage.center(side);
    const size=this.stage.size(side);
    const color=critical?0xffba39:0xfff1ad;
    void this.draw(300,(g,t)=>{
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5+0.21;
        const dx=Math.cos(a)*size, dy=Math.sin(a)*size;
        const p=0.16+0.42*t, w=0.035*(1-t), q=p+(i%2?0.24:0.13)*(1-t);
        g.fillStyle(i%2?color:0xffffff,1-t*t);
        g.fillTriangle(x+p*dx+w*dy,y+p*dy-w*dx,x+p*dx-w*dy,y+p*dy+w*dx,x+q*dx,y+q*dy);
      }
    });
    if (side === 'enemy') return;
    const text=this.scene.add.text(x+size*0.48,y,'−'+amount,{
      fontFamily:FONT_FAMILY,fontStyle:'800',fontSize:Math.max(19,size*0.21),
      color:critical?'#ffe383':'#ffffff',stroke:'#34251f',strokeThickness:4,
    }).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(this.depth+1);
    this.scene.tweens.add({targets:text,y:y-size*0.29,duration:390,ease:'Cubic.easeOut'});
    this.scene.tweens.add({targets:text,alpha:0,delay:485,duration:185,onComplete:()=>text.destroy()});
  }
}
