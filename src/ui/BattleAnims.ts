// Reproductor de las animaciones de combate (datos en src/data/moveAnims.ts).
// Los cuadros vienen ya preparados por  tools/preparar-animaciones.ts  en  assets/animaciones/.
import Phaser from 'phaser';
import { ANIM_DEFAULTS, type AnimStep } from '../data/moveAnims';

const JSON_KEY = 'anim-index';
const pageKey = (i: number) => `anim-page-${i}`;

interface AnimIndex {
  cell: number;
  perPage: number;
  pages: number;
  index: Record<string, number>;
}

/** Pide cargar las animaciones (llamar desde preload()). */
export function preloadBattleAnims(scene: Phaser.Scene): void {
  if (scene.cache.json.exists(JSON_KEY)) return;
  scene.load.json(JSON_KEY, 'assets/animaciones/anim.json');
  // Cuando llega el índice, se piden las imágenes con los cuadros.
  scene.load.once(`filecomplete-json-${JSON_KEY}`, (_k: string, _t: string, data: AnimIndex) => {
    for (let i = 0; i < data.pages; i++) {
      scene.load.spritesheet(pageKey(i), `assets/animaciones/anim_${i}.png`, { frameWidth: data.cell, frameHeight: data.cell });
    }
  });
}

/** Dónde está cada criatura en pantalla. */
export interface AnimStage {
  center(side: 'player' | 'enemy'): { x: number; y: number };
  size(side: 'player' | 'enemy'): number; // tamaño en pantalla de cada criatura
}

export class BattleAnims {
  private idx: AnimIndex | null;
  private depth: number;
  private skipped = false;

  constructor(
    private scene: Phaser.Scene,
    private stage: AnimStage,
    depth: number,
  ) {
    this.idx = scene.cache.json.get(JSON_KEY) ?? null;
    this.depth = depth;
  }

  /** Reproduce los pasos uno detrás de otro. `user` = quien hace el ataque o recibe el efecto. */
  async play(steps: readonly AnimStep[], user: 'player' | 'enemy'): Promise<void> {
    if (!this.idx) {
      if (!this.skipped) console.warn('Animaciones sin cargar: se omiten.');
      this.skipped = true;
      return;
    }
    for (const step of steps) await this.playStep(step, user);
  }

  private frameOf(step: AnimStep, f: number): { key: string; frame: number } | null {
    const i = this.idx!.index[`${step.sheet}:${f}`];
    if (i === undefined) return null;
    return { key: pageKey(Math.floor(i / this.idx!.perPage)), frame: i % this.idx!.perPage };
  }

  private playStep(step: AnimStep, user: 'player' | 'enemy'): Promise<void> {
    const foe = user === 'player' ? 'enemy' : 'player';
    const ms = step.ms ?? ANIM_DEFAULTS.frameMs;
    const total = ms * step.frames.length;
    // La animación se ajusta al tamaño de la criatura sobre la que empieza.
    const size = this.stage.size(step.at === 'target' || step.at === 'back' ? foe : user);
    const dy = (step.dy ?? 0) * size;
    const at = (side: 'player' | 'enemy') => {
      const c = this.stage.center(side);
      return { x: c.x, y: c.y + dy };
    };
    const from = step.at === 'target' || step.at === 'back' ? at(foe) : at(user);
    const to = step.at === 'travel' ? at(foe) : step.at === 'back' ? at(user) : from;

    const first = this.frameOf(step, step.frames[0]);
    if (!first) return Promise.resolve();
    const img = this.scene.add.image(from.x, from.y, first.key, first.frame).setDepth(this.depth);
    img.setScale((size * (step.scale ?? 1)) / this.idx!.cell);
    // Los dibujos están hechos para "tu criatura ataca a la rival": si ataca la rival, se voltean.
    if (step.mirror && user === 'enemy') img.setFlipX(true).setFlipY(true);
    if (step.flipY) img.setFlipY(!img.flipY);
    if (step.tint !== undefined) img.setTint(step.tint);
    if (step.alpha !== undefined) img.setAlpha(step.alpha);
    if (step.shake) this.scene.cameras.main.shake(total, 0.006);

    const rise = (step.rise ?? 0) * size;
    if (to.x !== from.x || to.y !== from.y || rise !== 0) {
      this.scene.tweens.add({ targets: img, x: to.x, y: to.y - rise, duration: total, ease: 'Sine.easeInOut' });
    }

    return new Promise((resolve) => {
      let n = 0;
      this.scene.time.addEvent({
        delay: ms,
        repeat: step.frames.length - 1,
        callback: () => {
          n++;
          if (n >= step.frames.length) {
            img.destroy();
            resolve();
            return;
          }
          const fr = this.frameOf(step, step.frames[n]);
          if (fr) img.setTexture(fr.key, fr.frame);
        },
      });
    });
  }
}
