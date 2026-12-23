import Phaser from 'phaser';
import { thresholds, xpFraction, levelAt } from '../data/trigales';
import { BATTLE_UI } from '../data/battleConfig';
import type { StatusId } from '../data/moves';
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
  private xpTrack: Phaser.GameObjects.Graphics;
  private xpLabel: Phaser.GameObjects.Text;
  private xpRatio = 0;
  private maxHp: number;
  private shownHp: number; // vida que se está mostrando (baja poco a poco)
  private barGeom = { x: 0, y: 0, w: 1, h: 1 };
  private drain?: Phaser.Tweens.Tween;
  private badgeBg: Phaser.GameObjects.Graphics;
  private badgeText: Phaser.GameObjects.Text;
  private status: StatusId | null = null;
  private rank = '';
  private badgeGeom = { x: 0, y: 0, fs: 12 };

  constructor(scene: Phaser.Scene, name: string, type: TypeId, level: number, hp: number, maxHp: number, showHp = true, private dark = false) {
    super(scene, 0, 0);
    this.maxHp = maxHp;
    this.shownHp = hp;
    const text = (style: Phaser.Types.GameObjects.Text.TextStyle) =>
      scene.add.text(0, 0, '', { fontFamily: FONT_FAMILY, color: '#ffffff', ...style }).setResolution(TEXT_RESOLUTION);
    this.bg = scene.add.graphics();
    this.bar = scene.add.graphics();
    this.nameText = text({ fontStyle: '700' }).setText(name).setOrigin(0, 0.5);
    this.levelText = text({ fontStyle: '600', color: '#eff3f7' }).setText(`Nv. ${level}`).setOrigin(1, 0.5);
    this.hpText = text({ fontStyle: '600' }).setOrigin(1, 0.5).setVisible(showHp);
    if(dark) {
      this.nameText.setColor('#e6f0ff');
      this.levelText.setColor('#e6f0ff');
    }
    this.chip = new TypeChip(scene, type);
    this.badgeBg = scene.add.graphics();
    this.badgeText = text({ fontStyle: '700' }).setOrigin(0.5, 0.5);
    this.xpTrack = scene.add.graphics().setVisible(showHp);
    this.xpLabel = text({fontStyle:'700', color:'#94dcff'}).setText('EXP').setOrigin(0,0.5).setVisible(showHp);
    this.add([this.bg, this.bar, this.nameText, this.levelText, this.chip, this.hpText, this.badgeBg, this.badgeText, this.xpTrack, this.xpLabel]);
    scene.add.existing(this);
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    const fullHeight = h;
    const own = this.hpText.visible;
    const pad = Math.round(Math.min(w*0.05,h * 0.12));
    const fs = Math.round(Math.min(h * (own ? 0.245 : 0.215), w * 0.085));
    this.bg.clear();
    this.bg.fillStyle(COLORS.shadow, 0.14);
    this.bg.fillRoundedRect(-w / 2 + 2, -fullHeight / 2 + 4, w, fullHeight, 16);
    this.bg.fillStyle(this.dark ? 0 : 0x101c25, this.dark ? 0.96 : 0.86);
    this.bg.fillRoundedRect(-w / 2, -fullHeight / 2, w, fullHeight, 16);

    this.bg.lineStyle(this.dark ? 2 : 1, 0xe6f0ff, this.dark ? 1 : 0.42);
    this.bg.strokeRoundedRect(-w / 2, -fullHeight / 2, w, fullHeight, 16);
    const left = -w / 2 + pad;
    const right = w / 2 - pad;
    const row1 = -fullHeight / 2 + pad + fs * 0.6;
    const chipD = Math.round(fs * 1.15);
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, row1);
    this.nameText.setFontSize(fs).setPosition(left + chipD + 8, row1);
    this.levelText.setFontSize(Math.round(fs * 0.85)).setPosition(right, row1);

    const available = right - this.levelText.width - this.nameText.x - 6;
    this.nameText.setScale(Math.min(1, available / this.nameText.width));
    const barH = Math.max(5, Math.round(h * 0.112));
    const row2 = own ? h * 0.035 : h * 0.19;
    const badgeFs = Math.max(8,Math.round(fs * 0.68));
    this.badgeGeom = { x: left, y: row2, fs: badgeFs };
    const start = left + (this.status ? badgeFs * 3.65 + 4 : 0);
    const hpFs = Math.max(10, Math.round(fs * 0.84));
    this.hpText.setFontSize(hpFs).setPosition(right,row2);
    // El ancho reservado evita que la barra cambie de longitud al perder un dígito.
    this.hpText.setText(this.maxHp+'/'+this.maxHp+' PS');
    const end = right - (own ? this.hpText.width + pad : 0);
    this.barGeom = { x: start, y: row2 - barH / 2, w: end - start, h: barH };
    this.xpLabel.setFontSize(Math.max(8,Math.round(fs*0.59))).setPosition(left, h * 0.31);
    this.drawXp();
    this.redrawBar();
    this.redrawBadge();
  }

  setRank(rank: string) {
    this.rank = ' · ' + rank;
    this.levelText.setText(this.levelText.text + this.rank);
  }

  setExperience(xp: number) {
    this.xpRatio = xpFraction(xp);
    this.drawXp();
  }

  private drawXp() {
    if (!this.xpLabel.visible) return;
    const x = this.xpLabel.x + this.xpLabel.width + 5;
    const w = -this.xpLabel.x - x;
    const h = Math.max(4, Math.round(this.height * 0.049));
    const y = this.xpLabel.y - h/2;
    this.xpTrack.clear().fillStyle(0xffffff,0.22).fillRoundedRect(x,y,w,h,h/2);
    if (this.xpRatio > 0) this.xpTrack.fillStyle(0x54c5ff).fillRoundedRect(x,y,Math.max(h,w*this.xpRatio),h,h/2);
  }

  async awardXp(from: number, to: number) {
    const stops = thresholds.filter(t => t > from && t <= to);
    if (!stops.includes(to)) stops.push(to);
    for (const stop of stops) {
      const target = thresholds.includes(stop) ? 1 : xpFraction(stop);
      if (target > this.xpRatio) await new Promise<void>(resolve => {
        this.scene.tweens.addCounter({
          from:this.xpRatio, to:target, duration:440, ease:'Sine.easeOut',
          onUpdate: tween => { this.xpRatio = tween.getValue() ?? target; this.drawXp(); },
          onComplete: () => resolve(),
        });
      });
      this.levelText.setText('Nv. ' + levelAt(stop) + this.rank);
      this.setExperience(stop);
    }
  }

  /** Marca de estado (quemado, envenenado…) junto a la vida. null = sin estado. */
  setStatus(status: StatusId | null): void {
    this.status = status;
    this.layout(this.width, this.height);
  }

  private redrawBadge(): void {
    this.badgeBg.clear();
    if (!this.status) {
      this.badgeText.setVisible(false);
      return;
    }
    const b = BATTLE_UI.statusBadges[this.status];
    const { x, y, fs } = this.badgeGeom;
    this.badgeText.setVisible(true).setText(b.label).setColor(b.textColor).setFontSize(fs);
    const w = this.badgeText.width + fs * 1.1;
    const h = fs * 1.6;
    this.badgeBg.fillStyle(b.color, 1);
    this.badgeBg.fillRoundedRect(x, y - h / 2, w, h, h / 2);
    this.badgeText.setPosition(x + w / 2, y);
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
    this.bar.fillStyle(0xffffff, 0.23);
    this.bar.fillRoundedRect(x, y, w, h, h / 2);
    if (ratio > 0) {
      const fw = Math.max(h, w * ratio);
      this.bar.fillStyle(color, 1);
      this.bar.fillRoundedRect(x, y, fw, h, h / 2);
    }
    this.hpText.setText(`${Math.ceil(this.shownHp)}/${this.maxHp} PS`);
  }
}
