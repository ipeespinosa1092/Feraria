import type Phaser from 'phaser';
import { starters, adventure, encounters } from '../data/trigales';

export const animatedSpecies = new Set([...starters, ...adventure.map(c => c.id), ...Object.values(encounters).flat()]);
export const motionKey = (id: string) => 'combate-' + id;

const rest = [0,1,2,3,3,2,1,0,4,5,5,4];
const windup = [8,9,9,10,10,11];
const release = [12,12,11,13,13,0];
// Pyrewt reserva los cuadros con fuego para Brasa.
const strike = [8,9,8,0,0,0];
const pace: Record<string, number> = {
  capynap: 165, bouldrino: 142, acornet: 128, creddie: 120,
  falkryo: 75, hopkit: 78, harrowhare: 72, chickling: 85, tidlet: 90,
};

/** Índices de tools/animar-trigales.mjs. El reloj se pausa con la escena. */
export class CreatureMotion {
  private phase: 'idle' | 'windup' | 'release' = 'idle';
  private start = 0;
  private frame = -1;
  private fire = false;

  constructor(private sprite: Phaser.GameObjects.Image, private id: string, private offset: number) {
    this.setPhase('idle');
  }

  setPhase(phase: 'idle' | 'windup' | 'release', move?: string) {
    this.phase = phase;
    this.fire = this.id === 'pyrewt' && move === 'brasa';
    this.start = this.sprite.scene.time.now;
    this.update();
  }

  get firing() { return this.fire && this.phase === 'release' && this.frame === 12; }

  update() {
    const ms = Math.max(0, this.sprite.scene.time.now - this.start);
    const tick = Math.floor(ms / 50);
    const idle = ms + this.offset;
    const blink = idle % 3600 - 1300;
    let frame = rest[Math.floor(idle / (pace[this.id] ?? 100)) % rest.length];
    const simple = this.id === 'pyrewt' && !this.fire;
    if (this.phase === 'windup') frame = (simple ? strike : windup)[Math.min(tick, windup.length-1)];
    else if (this.phase === 'release' && tick < release.length) frame = simple ? 0 : release[tick];
    else if (blink >= 0 && blink < 170) frame = blink < 40 || blink >= 130 ? 6 : 7;
    if (frame !== this.frame) {
      this.sprite.setFrame(frame);
      this.frame = frame;
    }
  }
}
