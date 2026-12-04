import Phaser from 'phaser';
import { BATTLE_UI } from '../data/battleConfig';
import type { TypeId } from '../data/types';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

/** Panel de una criatura en combate: nombre, tipo, nivel y barra de vida con números. */
export class HpPanel extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Graphics;
  private nameText: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private hpText: Phaser.GameObjects.Text;
  private chip: TypeChip;
  private maxHp: number;
  private shownHp: number; // vida que se está mostrando (baja poco a poco)
  private barGeom = { x: 0, y: 0, w: 1, h: 1 };
  private drain?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, name: string, type: TypeId, level: number, hp: number, maxHp: number) {
    super(scene, 0, 0);
    this.maxHp = maxHp;
    this.shownHp = hp;
    const text = (style: Phaser.Types.GameObjects.Text.TextStyle) =>
      scene.add.text(0, 0, '', { fontFamily: FONT_FAMILY, color: COLORS.text, ...style }).setResolution(TEXT_RESOLUTION);
    this.bg = scene.add.graphics();
    this.bar = scene.add.graphics();
    this.nameText = text({ fontStyle: '700' }).setText(name).setOrigin(0, 0.5);
    this.levelText = text({ fontStyle: '600', color: COLORS.textSoft }).setText(`Nv. ${level}`).setOrigin(1, 0.5);
    this.hpText = text({ fontStyle: '600' }).setOrigin(1, 0.5);
    this.chip = new TypeChip(scene, type);
    this.add([this.bg, this.bar, this.nameText, this.levelText, this.chip, this.hpText]);
    scene.add.existing(this);
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    const pad = Math.round(h * 0.14);
    const fs = Math.round(Math.min(h * 0.2, w * 0.08));
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.08);
    this.bg.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 16);
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);

    const left = -w / 2 + pad;
    const right = w / 2 - pad;
    const row1 = -h / 2 + pad + fs * 0.6;
    const chipD = Math.round(fs * 1.15);
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, row1);
    this.nameText.setFontSize(fs).setPosition(left + chipD + 8, row1);
    this.levelText.setFontSize(Math.round(fs * 0.85)).setPosition(right, row1);

    const barH = Math.max(8, Math.round(h * 0.11));
    const row2 = row1 + fs * 0.6 + pad * 0.7 + barH / 2;
    this.barGeom = { x: left, y: row2 - barH / 2, w: right - left, h: barH };
    const row3 = h / 2 - pad - fs * 0.45;
    this.hpText.setFontSize(Math.round(fs * 0.85)).setPosition(right, row3);
    this.redrawBar();
  }

  /** Baja (o sube) la barra hasta `hp` de forma animada. Termina cuando la barra llega. */
  animateTo(hp: number): Promise<void> {
    this.drain?.stop();
    const from = this.shownHp;
    const diff = Math.abs(from - hp);
    const ms = Phaser.Math.Clamp(diff * BATTLE_UI.hpDrainMsPerPoint, BATTLE_UI.hpDrainMinMs, BATTLE_UI.hpDrainMaxMs);
    return new Promise((resolve) => {
      this.drain = this.scene.tweens.addCounter({
        from,
        to: hp,
        duration: ms,
        ease: 'Sine.easeOut',
        onUpdate: (tw) => {
          this.shownHp = tw.getValue() ?? hp;
          this.redrawBar();
        },
        onComplete: () => {
          this.shownHp = hp;
          this.redrawBar();
          resolve();
        },
      });
    });
  }

  private redrawBar(): void {
    const { x, y, w, h } = this.barGeom;
    const ratio = Phaser.Math.Clamp(this.shownHp / this.maxHp, 0, 1);
    const c = BATTLE_UI.hpColors;
    const color = ratio > BATTLE_UI.hpGreenAbove ? c.green : ratio > BATTLE_UI.hpYellowAbove ? c.yellow : c.red;
    this.bar.clear();
    this.bar.fillStyle(COLORS.hpTrack, 1);
    this.bar.fillRoundedRect(x, y, w, h, h / 2);
    if (ratio > 0) {
      const fw = Math.max(h, w * ratio);
      this.bar.fillStyle(color, 1);
      this.bar.fillRoundedRect(x, y, fw, h, h / 2);
    }
    this.hpText.setText(`${Math.ceil(this.shownHp)} / ${this.maxHp}`);
  }
}
