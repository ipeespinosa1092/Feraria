import Phaser from 'phaser';
import type { MoveData } from '../data/moves';
import { TYPES } from '../data/types';
import { makePressable } from './pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

/** Botón grande de ataque: nombre, tipo (color), potencia y precisión. */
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
      .text(0, 0, '', {
        fontFamily: FONT_FAMILY,
        fontStyle: '400',
        color: COLORS.textSoft,
      })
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

  /** "Pot. 60 · Prec. 100 %" o, si no cabe, "60 · 100 %". */
  private infoLine(short: boolean): string {
    const m = this.move;
    if (short) return `${m.power > 0 ? m.power : '—'} · ${m.accuracy} %`;
    return `${m.power > 0 ? `Pot. ${m.power}` : 'Sin daño'} · Prec. ${m.accuracy} %`;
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
    const stripe = 10; // franja de color de la izquierda
    const pad = Math.round(Math.min(h * 0.16, 12));
    const chipD = Math.round(Phaser.Math.Clamp(Math.min(h * 0.36, w * 0.14), 16, 30));
    const left = -w / 2 + stripe + pad;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const tx = left + chipD + pad;
    const avail = w / 2 - pad - tx; // ancho libre para el texto, sin salirse del botón
    const fs = Math.round(Phaser.Math.Clamp(Math.min(h * 0.24, avail / 6.5), 11, 22));
    this.nameText.setFontSize(fs);
    this.infoText.setText(this.infoLine(false)).setFontSize(Math.max(9, Math.round(fs * 0.7)));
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
    this.nameText.setPosition(tx, -nfs * 0.55);
    this.infoText.setPosition(tx, nfs * 0.65);
    this.redraw();
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    const r = Math.min(18, h * 0.3);
    const color = TYPES[this.move.type].color;
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.08);
    this.bg.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, r);
    // Fondo del color del tipo y encima la parte blanca, dejando una franja de color a la izquierda.
    this.bg.fillStyle(color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.fillStyle(this.hovered && this.enabled ? 0xfbfaf7 : COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2 + 10, -h / 2, w - 10, h, { tl: 0, bl: 0, tr: r, br: r });
    this.bg.lineStyle(2, color, 1);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
  }
}
