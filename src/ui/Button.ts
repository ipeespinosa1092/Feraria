import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';

export type ButtonVariant = 'primary' | 'secondary';

/**
 * Botón redondeado y minimalista. Funciona con toque, clic de ratón
 * y (desde cada pantalla) con teclado.
 */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private hovered = false;
  private pressed = false;
  private hitZone: Phaser.Geom.Rectangle;
  private onPress: () => void;
  private variant: ButtonVariant;

  constructor(scene: Phaser.Scene, text: string, onPress: () => void, variant: ButtonVariant = 'primary') {
    super(scene, 0, 0);
    this.onPress = onPress;
    this.variant = variant;

    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, 0, text, {
        fontFamily: FONT_FAMILY,
        fontStyle: '600',
        color: variant === 'primary' ? COLORS.buttonText : COLORS.secondaryText,
      })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.add([this.bg, this.label]);
    scene.add.existing(this);

    this.hitZone = new Phaser.Geom.Rectangle(0, 0, 1, 1);
    this.setInteractive({
      hitArea: this.hitZone,
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });

    this.on('pointerover', () => {
      this.hovered = true;
      this.redraw();
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.pressed = false;
      this.setScale(1);
      this.redraw();
    });
    this.on('pointerdown', () => {
      this.pressed = true;
      this.setScale(0.96);
    });
    this.on('pointerup', () => {
      this.setScale(1);
      if (this.pressed) {
        this.pressed = false;
        this.press();
      }
    });
  }

  /** Cambia el tamaño del botón según el tamaño de pantalla. */
  resize(width: number, height: number): this {
    this.setSize(width, height);
    this.label.setFontSize(Math.round(height * 0.38));
    // Si el texto no cabe, se encoge.
    if (this.label.width > width * 0.86) {
      this.label.setFontSize(Math.max(10, Math.floor((height * 0.38 * width * 0.86) / this.label.width)));
    }
    // Se actualiza la zona táctil existente (quitarla y ponerla de nuevo
    // hacía que el botón dejara de responder al girar la pantalla).
    this.hitZone.setSize(width, height);
    this.redraw();
    return this;
  }

  press(): void {
    this.onPress();
  }

  /** Cambia el texto del botón. */
  setLabel(text: string): this {
    this.label.setText(text);
    if (this.width > 0) this.resize(this.width, this.height);
    return this;
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    const primary = this.variant === 'primary';
    const fill = primary
      ? this.hovered ? COLORS.buttonFillHover : COLORS.buttonFill
      : this.hovered ? COLORS.secondaryFillHover : COLORS.secondaryFill;
    this.bg.clear();
    this.bg.fillStyle(fill, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  }
}
