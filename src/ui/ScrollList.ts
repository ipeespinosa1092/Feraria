import Phaser from 'phaser';

const TAP_SLOP = 8; // si el dedo se mueve más que esto, es deslizar y no tocar

export interface ListItem {
  obj: Phaser.GameObjects.Container | Phaser.GameObjects.Text;
  h: number;
  /** Al tocar la fila (x, y en pantalla). */
  tap?: (x: number, y: number) => void;
}

/**
 * Lista vertical que se desliza con el dedo, la rueda del ratón o las flechas.
 * Los toques se reparten aquí (no en cada fila) para que deslizar nunca pulse nada sin querer.
 */
export class ScrollList {
  items: ListItem[] = [];
  top = 0;
  gap = 6;
  private scrollY = 0;
  private maxScroll = 0;
  private drag: { y: number; scroll: number; moved: boolean } | null = null;

  /** blocked: mientras devuelva true (una ficha abierta, por ejemplo), la lista no hace nada. */
  constructor(private scene: Phaser.Scene, private blocked: () => boolean = () => false) {
    const input = scene.input;
    input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.blocked() && p.y > this.top) this.drag = { y: p.y, scroll: this.scrollY, moved: false };
    });
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.drag || !p.isDown) return;
      if (Math.abs(p.y - this.drag.y) > TAP_SLOP) this.drag.moved = true;
      if (this.drag.moved) this.scrollTo(this.drag.scroll - (p.y - this.drag.y));
    });
    input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const d = this.drag;
      this.drag = null;
      if (!d || d.moved || this.blocked()) return;
      const hit = this.items.find((it) => it.tap && it.obj.visible && Math.abs(it.obj.y - p.y) <= it.h / 2);
      hit?.tap?.(p.x, p.y);
    });
    input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => !this.blocked() && this.scrollTo(this.scrollY + dy));
    const kb = input.keyboard;
    kb?.on('keydown-DOWN', () => !this.blocked() && this.scrollTo(this.scrollY + 60));
    kb?.on('keydown-UP', () => !this.blocked() && this.scrollTo(this.scrollY - 60));
  }

  get scroll(): number {
    return this.scrollY;
  }

  /** Quita todas las filas. */
  clear(): void {
    for (const it of this.items) it.obj.destroy();
    this.items = [];
  }

  add(item: ListItem): void {
    this.items.push(item);
  }

  /** Llamar después de poner la altura (h) de cada fila. */
  measure(bottomPad = 12): void {
    const total = this.items.reduce((s, it) => s + it.h + this.gap, 0);
    this.maxScroll = Math.max(0, total + bottomPad - (this.scene.scale.height - this.top));
    this.scrollTo(this.scrollY);
  }

  scrollTo(y: number): void {
    this.scrollY = Phaser.Math.Clamp(y, 0, this.maxScroll);
    const { height } = this.scene.scale;
    let yy = this.top + 8 - this.scrollY;
    for (const it of this.items) {
      it.obj.setY(yy + it.h / 2);
      it.obj.setVisible(yy + it.h > this.top && yy < height);
      yy += it.h + this.gap;
    }
  }
}
