import Phaser from 'phaser';
import { getCreature } from '../data/creatures';
import { Button } from '../ui/Button';
import { spriteDisplaySize, spriteKey } from '../ui/creatureSprites';
import { COLORS, FONT_FAMILY, SPRITE_SIZE, TEXT_RESOLUTION } from '../ui/theme';

export interface ResultData {
  playerWon: boolean;
  winnerId: string;
  playerId: string;
  enemyId: string;
  backId?: string;
}

/** Resultado del combate: quién ha ganado y botón para volver a elegir. */
export class ResultScene extends Phaser.Scene {
  private data_!: ResultData;
  private title!: Phaser.GameObjects.Text;
  private sprite!: Phaser.GameObjects.Image;
  private nameText!: Phaser.GameObjects.Text;
  private backButton!: Button;
  private breathe?: Phaser.Tweens.Tween;

  constructor() {
    super('Result');
  }

  init(data: ResultData): void {
    this.data_ = data;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    const winner = getCreature(this.data_.winnerId);

    this.title = this.add
      .text(0, 0, this.data_.playerWon ? '¡Has ganado!' : 'Has perdido', {
        fontFamily: FONT_FAMILY,
        fontStyle: '700',
        color: COLORS.text,
      })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.sprite = this.add.image(0, 0, spriteKey(winner.id)).setOrigin(0.5, 1);
    if (this.data_.playerWon) this.sprite.setFlipX(true); // la tuya mira a la derecha
    this.nameText = this.add
      .text(0, 0, winner.name, { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.backButton = new Button(this, 'Volver a elegir', () =>
      this.scene.start('Select', { playerId: this.data_.playerId, enemyId: this.data_.enemyId, backId: this.data_.backId }),
    );

    this.input.keyboard?.on('keydown-ENTER', () => this.backButton.press());
    this.input.keyboard?.on('keydown-SPACE', () => this.backButton.press());

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const short = Math.min(w, h);

    const titleFs = Math.round(Math.min(w * 0.11, h * 0.08, 72));
    const px = spriteDisplaySize(Math.min(w * 0.6, h * 0.4));
    const nameFs = Math.round(Phaser.Math.Clamp(short * 0.045, 14, 26));
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 48, 72));
    const total = titleFs * 1.4 + px + nameFs * 2.2 + btnH * 1.5;
    let y = (h - total) / 2;

    this.title.setFontSize(titleFs).setPosition(w / 2, y + titleFs * 0.6);
    y += titleFs * 1.4 + px;
    this.sprite.setScale(px / SPRITE_SIZE).setPosition(w / 2, y);
    y += nameFs * 1.1;
    this.nameText.setFontSize(nameFs).setPosition(w / 2, y);
    y += nameFs * 1.1 + btnH;
    this.backButton.resize(Math.round(btnH * 4.4), btnH).setPosition(w / 2, y);

    this.breathe?.stop();
    this.breathe = this.tweens.add({
      targets: this.sprite,
      scaleY: (px / SPRITE_SIZE) * 1.04,
      duration: 1100,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }
}
