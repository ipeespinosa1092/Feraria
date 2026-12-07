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
      .text(0, 0, `${move.power > 0 ? `Pot. ${move.power}` : 'Sin daño'} · Prec. ${move.accuracy} %`, {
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
    const pad = Math.round(Math.min(h * 0.22, 18));
    const chipD = Math.round(Math.min(h * 0.5, 40));
    const left = -w / 2 + pad + 8;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const tx = left + chipD + pad * 0.8;
    const fs = Math.round(Phaser.Math.Clamp(Math.min(h * 0.24, (w - (tx + w / 2) - pad) / 7.5), 12, 24));
    this.nameText.setFontSize(fs).setPosition(tx, -fs * 0.55);
    this.infoText.setFontSize(Math.round(fs * 0.72)).setPosition(tx, fs * 0.65);
    // Si el nombre o la línea de abajo no caben, se encogen.
    const avail = w / 2 - pad - tx;
    for (const t of [this.nameText, this.infoText]) {
      const size = Number(t.style.fontSize.toString().replace('px', ''));
      if (t.width > avail && t.width > 0) t.setFontSize(Math.max(9, Math.floor((size * avail) / t.width)));
    }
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
