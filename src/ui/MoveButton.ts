import Phaser from 'phaser';
import type { MoveData } from '../data/moves';
import { TYPES } from '../data/types';
import { makePressable } from './pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

/** Mezcla un color con blanco (`amount` = cuánto blanco, de 0 a 1). */
function lighten(color: number, amount: number): number {
  const c = Phaser.Display.Color.IntegerToColor(color);
  const mix = (v: number) => Math.round(v + (255 - v) * amount);
  return Phaser.Display.Color.GetColor(mix(c.red), mix(c.green), mix(c.blue));
}

/** Botón de ataque: del color de su tipo, con su icono, el nombre y debajo potencia y precisión. */
export class MoveButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private nameText: Phaser.GameObjects.Text;
  private infoText: Phaser.GameObjects.Text;
  private chip: TypeChip;
  private hitZone: Phaser.Geom.Rectangle;
  private hovered = false;
  private enabled = true;
  private move: MoveData;
  private onPress: () => void;

  constructor(scene: Phaser.Scene, move: MoveData, onPress: () => void) {
    super(scene, 0, 0);
    this.move = move;
    this.onPress = onPress;
    this.bg = scene.add.graphics();
    this.nameText = scene.add
      .text(0, 0, move.name, { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.infoText = scene.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '500', color: COLORS.textSoft })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.chip = new TypeChip(scene, move.type);
    this.add([this.bg, this.chip, this.nameText, this.infoText]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, () => this.press(), (h) => {
      this.hovered = h;
      this.redraw();
    });
  }

  /** "Po: 60 · Prec: 100" o, si no cabe, "60 · 100". */
  private infoLine(short: boolean): string {
    const m = this.move;
    const po = m.power > 0 ? String(m.power) : '—';
    if (short) return `${po} · ${m.accuracy}`;
    return `Po: ${po} · Prec: ${m.accuracy}`;
  }

  press(): void {
    if (this.enabled) this.onPress();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.setAlpha(on ? 1 : 0.45);
    this.redraw();
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    const pad = Math.round(Phaser.Math.Clamp(h * 0.2, 6, 12));
    const chipD = Math.round(Phaser.Math.Clamp(h * 0.6, 18, 40));
    const left = -w / 2 + pad;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const tx = left + chipD + pad * 0.8;
    const avail = w / 2 - pad - tx; // ancho libre para el texto, sin salirse del botón
    const fs = Math.round(Phaser.Math.Clamp(Math.min(h * 0.32, avail / 6), 11, 24));
    this.nameText.setFontSize(fs);
    this.infoText.setText(this.infoLine(false)).setFontSize(Math.max(9, Math.round(fs * 0.68)));
    // Si el nombre no cabe, se encoge.
    if (this.nameText.width > avail) {
      this.nameText.setFontSize(Math.max(9, Math.floor((fs * avail) / this.nameText.width)));
    }
    // Si la línea de abajo no cabe, primero se encoge y, si aún no cabe, se usa la versión corta.
    if (this.infoText.width > avail) {
      const size = Number(this.infoText.style.fontSize.toString().replace('px', ''));
      this.infoText.setFontSize(Math.max(9, Math.floor((size * avail) / this.infoText.width)));
      if (this.infoText.width > avail) this.infoText.setText(this.infoLine(true));
    }
    const nfs = Number(this.nameText.style.fontSize.toString().replace('px', ''));
    const ifs = Number(this.infoText.style.fontSize.toString().replace('px', ''));
    // Las dos líneas, centradas juntas en el alto del botón.
    const block = nfs * 1.1 + ifs * 1.15;
    this.nameText.setPosition(tx, -block / 2 + nfs * 0.55);
    this.infoText.setPosition(tx, block / 2 - ifs * 0.55);
    this.redraw();
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    const r = Math.min(14, h * 0.32);
    const color = TYPES[this.move.type].color;
    const border = Math.max(2, Math.round(h * 0.05));
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.14);
    this.bg.fillRoundedRect(-w / 2 + 1, -h / 2 + 3, w, h, r);
    // Relleno claro del color del tipo y borde del color fuerte.
    this.bg.fillStyle(lighten(color, this.hovered && this.enabled ? 0.62 : 0.78), 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.lineStyle(border, color, 1);
    this.bg.strokeRoundedRect(-w / 2 + border / 2, -h / 2 + border / 2, w - border, h - border, r);
  }
}
