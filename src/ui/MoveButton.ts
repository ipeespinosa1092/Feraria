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

/** Potencia y precisión de un ataque, para la línea de debajo de los botones: "Po: 60   Prec: 100". */
export function moveInfoLine(m: MoveData): string {
  return `Po: ${m.power > 0 ? m.power : '—'}    Prec: ${m.accuracy}`;
}

/**
 * Botón de ataque: nombre e icono de su tipo. El elegido se rellena del color del tipo;
 * los demás, claros con el borde de ese color.
 */
export class MoveButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private nameText: Phaser.GameObjects.Text;
  private chip: TypeChip;
  private hitZone: Phaser.Geom.Rectangle;
  private hovered = false;
  private enabled = true;
  private selected = false;
  readonly move: MoveData;
  private onPress: () => void;

  constructor(scene: Phaser.Scene, move: MoveData, onPress: () => void) {
    super(scene, 0, 0);
    this.move = move;
    this.onPress = onPress;
    this.bg = scene.add.graphics();
    this.nameText = scene.add
      .text(0, 0, move.name, { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.chip = new TypeChip(scene, move.type);
    this.add([this.bg, this.chip, this.nameText]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, () => this.press(), (h) => {
      this.hovered = h;
      this.redraw();
    });
  }

  press(): void {
    if (this.enabled) this.onPress();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.redraw();
  }

  setSelected(on: boolean): void {
    this.selected = on;
    this.redraw();
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    const pad = Math.round(Phaser.Math.Clamp(h * 0.18, 5, 12));
    const chipD = Math.round(Phaser.Math.Clamp(h * 0.62, 16, 38));
    const left = -w / 2 + pad;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    // El nombre, centrado en el hueco que queda a la derecha del icono.
    const tx0 = left + chipD + pad * 0.6;
    const avail = w / 2 - pad - tx0;
    const fs = Math.round(Phaser.Math.Clamp(h * 0.38, 11, 24));
    this.nameText.setFontSize(fs);
    if (this.nameText.width > avail) {
      this.nameText.setFontSize(Math.max(9, Math.floor((fs * avail) / this.nameText.width)));
    }
    this.nameText.setPosition(tx0 + avail / 2, 0);
    this.redraw();
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    const r = Math.min(14, h * 0.32);
    const color = TYPES[this.move.type].color;
    const border = Math.max(2, Math.round(h * 0.06));
    const on = this.selected;
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.18);
    this.bg.fillRoundedRect(-w / 2 + 1, -h / 2 + 3, w, h, r);
    this.bg.fillStyle(on ? color : lighten(color, this.hovered && this.enabled ? 0.75 : 0.9), 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.lineStyle(border, color, 1);
    this.bg.strokeRoundedRect(-w / 2 + border / 2, -h / 2 + border / 2, w - border, h - border, r);
    // El elegido lleva además un aro oscuro por fuera, para que se note en todos los colores.
    if (on) {
      const o = border + 1;
      this.bg.lineStyle(Math.max(2, border), COLORS.shadow, 0.9);
      this.bg.strokeRoundedRect(-w / 2 - o, -h / 2 - o, w + o * 2, h + o * 2, r + o);
    }
    this.nameText.setColor(on ? TYPES[this.move.type].textColor : COLORS.text);
    this.chip.setScale(on ? 1.08 : 1);
  }
}
