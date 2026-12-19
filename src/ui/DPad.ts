import Phaser from 'phaser';
import type { Dir, DirectionInput } from '../world/DirectionInput';

const SOURCE = 'cruceta';

/**
 * Cruceta virtual para pantallas táctiles.
 * Responde al mantener pulsado y al deslizar el dedo de una flecha a otra
 * sin levantarlo (aunque el dedo se salga un poco de la cruceta).
 */
export class DPad {
  private scene: Phaser.Scene;
  private input: DirectionInput;
  private gfx: Phaser.GameObjects.Graphics;
  private cx = 0;
  private cy = 0;
  private size = 160;
  private pointerId: number | null = null;
  private current: Dir | null = null;
  private enabled = true;

  constructor(scene: Phaser.Scene, input: DirectionInput, private readonly dark = false) {
    this.scene = scene;
    this.input = input;
    this.gfx = scene.add.graphics();

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
    scene.events.once('shutdown', () => {
      scene.input.off('pointerdown', this.onDown, this);
      scene.input.off('pointermove', this.onMove, this);
      scene.input.off('pointerup', this.onUp, this);
      scene.input.off('pointerupoutside', this.onUp, this);
    });
  }

  /** Coloca la cruceta: centro y tamaño total en píxeles de pantalla. */
  layout(cx: number, cy: number, size: number): void {
    this.cx = cx;
    this.cy = cy;
    this.size = size;
    this.redraw();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.gfx.setVisible(on);
    if (!on) this.releasePointer();
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (!this.enabled || this.pointerId !== null) return;
    const dist = Phaser.Math.Distance.Between(p.x, p.y, this.cx, this.cy);
    if (dist > this.size * 0.62) return;
    this.pointerId = p.id;
    this.track(p);
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (p.id === this.pointerId) this.track(p);
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (p.id === this.pointerId) this.releasePointer();
  }

  private releasePointer(): void {
    this.pointerId = null;
    this.setDir(null);
  }

  /** Calcula la dirección según dónde está el dedo respecto al centro. */
  private track(p: Phaser.Input.Pointer): void {
    const dx = p.x - this.cx;
    const dy = p.y - this.cy;
    // En el centro justo no se anda (zona muerta pequeña).
    if (Math.hypot(dx, dy) < this.size * 0.08) {
      this.setDir(null);
      return;
    }
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.setDir(dir);
  }

  private setDir(dir: Dir | null): void {
    if (dir === this.current) return;
    this.current = dir;
    if (dir) this.input.press(SOURCE, dir);
    else this.input.release(SOURCE);
    this.redraw();
  }

  private redraw(): void {
    const g = this.gfx;
    const s = this.size;
    const arm = s / 3;
    const r = arm * 0.28;
    g.clear();

    // círculo de fondo
    g.fillStyle(0x1f2430, 0.16);
    g.fillCircle(this.cx, this.cy, s * 0.56);

    // cruz
    g.fillStyle(this.dark ? 0x28251f : 0xffffff, this.dark ? 0.8 : 0.62);
    g.fillRoundedRect(this.cx - arm / 2, this.cy - s / 2, arm, s, r);
    g.fillRoundedRect(this.cx - s / 2, this.cy - arm / 2, s, arm, r);

    // flechas (la pulsada, más marcada)
    const arrows: [Dir, number, number][] = [
      ['up', 0, -1],
      ['down', 0, 1],
      ['left', -1, 0],
      ['right', 1, 0],
    ];
    for (const [dir, ux, uy] of arrows) {
      const on = dir === this.current;
      const ax = this.cx + ux * arm;
      const ay = this.cy + uy * arm;
      if (on) {
        g.fillStyle(0x1f2430, 0.25);
        g.fillRoundedRect(ax - arm / 2 + 3, ay - arm / 2 + 3, arm - 6, arm - 6, r * 0.8);
      }
      const t = arm * 0.22;
      g.fillStyle(this.dark ? (on ? 0xffda84 : 0xffffff) : 0x1f2430, this.dark ? 1 : on ? 0.85 : 0.45);
      // triángulo apuntando hacia fuera
      const tipX = ax + ux * t;
      const tipY = ay + uy * t;
      const baseX = ax - ux * t * 0.6;
      const baseY = ay - uy * t * 0.6;
      g.fillTriangle(tipX, tipY, baseX + uy * t, baseY + ux * t, baseX - uy * t, baseY - ux * t);
    }
  }
}
