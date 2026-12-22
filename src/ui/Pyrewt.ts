import type Phaser from 'phaser';

export const PYREWT = 'pyrewt-combate';
const tail = [0,1,2,3,3,2,1,0,4,5,5,4];
const windup = [8,9,9,10,10,11];
const release = [12,12,11,13,13,0];

/** Fotogramas de tools/animar-pyrewt.mjs. El reloj de la escena también se pausa con el juego. */
export class Pyrewt {
  private phase: 'idle' | 'windup' | 'release' = 'idle';
  private start = 0;
  private frame = -1;

  constructor(private sprite: Phaser.GameObjects.Image) {
    this.setPhase('idle');
  }

  setPhase(phase: 'idle' | 'windup' | 'release') {
    this.phase = phase;
    this.start = this.sprite.scene.time.now;
    this.update();
  }

  get firing() { return this.phase === 'release' && this.frame === 12; }

  update() {
    const ms = Math.max(0, this.sprite.scene.time.now - this.start);
    const tick = Math.floor(ms / 50);
    const blink = ms % 3600 - 1300;
    let frame = tail[Math.floor(ms / 100) % tail.length];
    if (this.phase === 'windup') frame = windup[Math.min(tick, windup.length-1)];
    else if (this.phase === 'release' && tick < release.length) frame = release[tick];
    else if (blink >= 0 && blink < 170) frame = blink < 40 || blink >= 130 ? 6 : 7;
    if (frame !== this.frame) {
      this.sprite.setTexture(PYREWT, frame);
      this.frame = frame;
    }
  }
}
