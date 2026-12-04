import Phaser from 'phaser';
import { Button } from '../ui/Button';
import { DPad } from '../ui/DPad';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import type { DirectionInput } from '../world/DirectionInput';

interface HudData {
  input: DirectionInput;
}

/** Capa encima del mapa (sin zoom): cruceta táctil y cartel de salida. */
export class WorldHudScene extends Phaser.Scene {
  private dpad!: DPad;
  private exitPanel: Phaser.GameObjects.Container | null = null;
  private exitParts: {
    shade: Phaser.GameObjects.Rectangle;
    bg: Phaser.GameObjects.Graphics;
    title: Phaser.GameObjects.Text;
    button: Button;
  } | null = null;
  private dirInput!: DirectionInput;

  constructor() {
    super('WorldHud');
  }

  init(data: HudData): void {
    this.dirInput = data.input;
    this.exitPanel = null;
    this.exitParts = null;
  }

  create(): void {
    this.input.addPointer(2); // varios dedos a la vez
    this.dpad = new DPad(this, this.dirInput);
    // La cruceta solo se enseña en pantallas táctiles; en PC se usan flechas o WASD.
    this.dpad.setEnabled(this.sys.game.device.input.touch);

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  /** Enseña el cartel "Fin del mapa de prueba" con un botón para volver al menú. */
  showExit(onBack: () => void): void {
    if (this.exitPanel) return;
    this.dpad.setEnabled(false);
    const shade = this.add.rectangle(0, 0, 10, 10, 0x1f2430, 0.35).setOrigin(0);
    shade.setInteractive(); // tapa los toques al mapa
    const bg = this.add.graphics();
    const title = this.add
      .text(0, 0, 'Fin del mapa de prueba', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    const button = new Button(this, 'Volver al menú', onBack);
    this.exitPanel = this.add.container(0, 0, [bg, title, button]);
    this.exitParts = { shade, bg, title, button };
    this.input.keyboard?.on('keydown-ENTER', () => button.press());
    this.input.keyboard?.on('keydown-SPACE', () => button.press());

    // Pequeña aparición
    this.exitPanel.setAlpha(0).setScale(0.94);
    this.tweens.add({ targets: this.exitPanel, alpha: 1, scale: 1, duration: 180, ease: 'Quad.easeOut' });
    this.layout();
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);

    const size = Math.round(Phaser.Math.Clamp(short * 0.36, 120, 210));
    const margin = Math.round(Phaser.Math.Clamp(short * 0.05, 16, 36));
    this.dpad.layout(margin + size / 2, height - margin - size / 2, size);

    if (this.exitPanel && this.exitParts) {
      const { shade, bg, title, button } = this.exitParts;
      shade.setSize(width, height);
      shade.input?.hitArea.setTo(0, 0, width, height);
      const pw = Math.min(width - 32, 420);
      const fs = Math.round(Phaser.Math.Clamp(short * 0.055, 18, 26));
      const btnH = Math.round(Phaser.Math.Clamp(short * 0.11, 46, 62));
      const ph = fs * 2 + btnH + 56;
      bg.clear();
      bg.fillStyle(COLORS.panel, 1);
      bg.fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 20);
      title.setFontSize(fs).setPosition(0, -ph / 2 + 24 + fs * 0.7);
      button.resize(Math.min(pw - 48, btnH * 4.4), btnH).setPosition(0, ph / 2 - 24 - btnH / 2);
      this.exitPanel.setPosition(width / 2, height / 2);
    }
  }
}
