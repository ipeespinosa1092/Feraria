import Phaser from 'phaser';
import { Button } from '../ui/Button';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Pantalla provisional "Próximamente" con botón para volver al título. */
export class ComingSoonScene extends Phaser.Scene {
  private message!: Phaser.GameObjects.Text;
  private backButton!: Button;

  constructor() {
    super('ComingSoon');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.message = this.add
      .text(0, 0, 'Próximamente', {
        fontFamily: FONT_FAMILY,
        fontStyle: '600',
        color: COLORS.text,
      })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.backButton = new Button(this, 'Volver', () => this.scene.start('Title'));

    // Teclado: Escape o Retroceso también vuelven.
    this.input.keyboard?.on('keydown-ESC', () => this.backButton.press());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.backButton.press());

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);

    this.message.setFontSize(Math.round(Math.min(width * 0.1, height * 0.09, 72)));
    this.message.setPosition(width / 2, height * 0.42);

    const btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 48, 72));
    const btnW = Math.round(btnH * 3.2);
    this.backButton.resize(btnW, btnH);
    this.backButton.setPosition(width / 2, height * 0.42 + this.message.height / 2 + btnH * 1.2);
  }
}
