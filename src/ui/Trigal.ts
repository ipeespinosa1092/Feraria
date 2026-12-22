import Phaser from 'phaser';

// El tallo permanece sujeto al suelo. El viento recorre el campo y dobla
// primero las puntas más ligeras, con dos planos de profundidad.
export class Trigal {
  private stems: Phaser.GameObjects.Graphics;
  private seeds: Phaser.GameObjects.Graphics;
  private next = 0;
  private horizon = 0;
  private w = 0;
  private h = 0;

  constructor(scene: Phaser.Scene) {
    this.stems = scene.add.graphics();
    this.seeds = scene.add.graphics().setDepth(2);
  }

  resize(w: number, h: number, horizon: number): void {
    this.horizon = horizon;
    this.w = w;
    this.h = h;
    this.next = 0;
  }

  update(ms: number): void {
    if (ms < this.next) return;
    this.next = ms + 42;
    const t = ms / 1000;
    const {w,h} = this;
    this.stems.clear();
    this.seeds.clear();
    for (let i=0; i<54; i++) {
      const x = w * (0.29 + i * 0.008 + 0.003 * Math.sin(i*28));
      this.ear(this.stems, x, this.horizon, h*(0.059+0.032*Math.sin(i*4.43)), t, i);
    }
    for (const sign of [-1,1]) for (let i=0; i<9; i++) {
      const x = (sign===1?w:0) - sign*w*(i*0.009);
      this.ear(this.seeds, x, h+2, h*(0.21-i*0.014+0.041*Math.sin(i*4.5)), t, i, sign);
    }
    for (let i=0; i<26; i++) {
      const p = (t*(0.03+i%5*0.007)+i*0.618)%1;
      const x = p*w;
      const y = h*(0.26+0.60*((i*0.371)%1)+0.045*Math.sin(i+t*1.6)+0.03*Math.sin(p*15+i));
      const size = Math.max(1, h*(0.0025+0.001*(i%4)));
      this.seeds.fillStyle(i%3?0xfff9c9:0xffdd73, Math.sin(p*Math.PI)*0.84);
      this.seeds.fillEllipse(x,y,size*2,size*(1+0.6*Math.sin(i+t*4)));
    }
  }

  private ear(g: Phaser.GameObjects.Graphics, x: number, y: number, length: number, t: number, i: number, side=0): void {
    const wind = 0.12*Math.sin(t*2.4-x*0.016)+0.066*Math.cos(t*3.1+i);
    const bend = wind + 0.12*Math.sin(i*3.5) - side*0.38;
    const size = Math.max(0.7,length*0.031);
    const px = (p:number) => x + length*p*p*bend;
    const py = (p:number) => y - length*p*(1-0.18*bend*bend);
    for(let n=0;n<6;n++){
      g.lineStyle(size*1.3,side?0xa75a0a:0xe88d10,1);
      g.lineBetween(px(n/6),py(n/6),px((n+1)/6),py((n+1)/6));
    }
    for(let n=0;n<9;n++){
      const p=0.48+n*0.053;
      const a=px(p), b=py(p), s=(n%2?1:-1)*size;
      for(const shade of [true,false]){
        const d=shade?size:0;
        g.fillStyle(shade?0xd07909:n%2?0xffcc37:0xffef87,1);
        g.fillTriangle(a,b+d,a+s*2.4,b-size+d,px(p+0.12)+s*2.6,py(p+0.12)+d);
      }
    }
  }
}
