import { TYPES } from '../data/types';
import Phaser from 'phaser';
import type { MoveData } from '../data/moves';
import { makePressable } from './pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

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
    const pad = Math.round(Phaser.Math.Clamp(Math.min(w * 0.045, h * 0.16), 5, 10));
    const chipD = Math.round(Phaser.Math.Clamp(Math.min(w * 0.15, h * 0.56), 16, 33));
    const left = -w / 2 + pad;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const x = left + chipD + pad;
    const available = w / 2 - pad - x;
    const fs = Math.round(Phaser.Math.Clamp(h * 0.39, 13, 21));
    this.nameText.setOrigin(0, 0.5).setFontSize(fs).setPosition(x, 0);
    this.nameText.setScale(Math.min(1, available / this.nameText.width));
    this.redraw();
  }

  private redraw(): void {
    const { width: w, height: h } = this;
    const r = Math.min(30, h * 0.42);
    const on = this.selected;
    const type = TYPES[this.move.type];
    const hover = this.hovered && this.enabled;
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.14);
    this.bg.fillRoundedRect(-w / 2, -h / 2 + 3, w, h, r);
    this.bg.fillStyle(on ? type.color : hover ? 0xfff5dc : 0xfffcf4, on ? 1 : 0.96);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.lineStyle(on ? 3 : 1, on ? 0xffebae : hover ? type.color : 0xffffff);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    if (on) {
      this.bg.lineStyle(2, 0xffffff, 0.8);
      this.bg.strokeCircle(this.chip.x, 0, this.chip.width / 2);
    }
    this.nameText.setColor(on ? type.textColor : COLORS.text);
  }
}
