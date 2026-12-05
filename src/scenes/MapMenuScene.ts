import Phaser from 'phaser';
import { MAPS, ZONE_MAPS } from '../data/worldConfig';
import { Button } from '../ui/Button';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Menú de mapas: entrar al Mapa 1, al mapa de prueba o al combate de prueba. */
export class MapMenuScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private subtitle!: Phaser.GameObjects.Text;
  private mapButton!: Button;
  private testMapButton!: Button;
  private battleButton!: Button;

  constructor() {
    super('MapMenu');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.title = this.add
      .text(0, 0, 'Mapas', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.subtitle = this.add
      .text(0, 0, 'Elige a dónde ir', { fontFamily: FONT_FAMILY, fontStyle: '400', color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.mapButton = new Button(this, ZONE_MAPS.mapa1.name, () => this.scene.start('Zone', { mapId: 'mapa1' }));
    this.testMapButton = new Button(this, MAPS.mapa1.name, () => this.scene.start('World', { mapId: 'mapa1' }), 'secondary');
    this.battleButton = new Button(this, 'Combate de prueba', () => this.scene.start('Select'), 'secondary');

    // Teclado: 1 o Enter = Mapa 1, 2 = Mapa de prueba, 3 = Combate de prueba.
    const kb = this.input.keyboard;
    kb?.on('keydown-ENTER', () => this.mapButton.press());
    kb?.on('keydown-ONE', () => this.mapButton.press());
    kb?.on('keydown-TWO', () => this.testMapButton.press());
    kb?.on('keydown-THREE', () => this.battleButton.press());

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 48, 72));
    const btnW = Math.min(Math.round(btnH * 5.4), width - 40);
    const gap = Math.round(btnH * 0.35);

    const titleFs = Math.round(Phaser.Math.Clamp(short * 0.11, 32, 72));
    const subFs = Math.round(titleFs * 0.32);
    this.title.setFontSize(titleFs);
    this.subtitle.setFontSize(subFs);

    const blockH = titleFs + subFs * 1.6 + btnH * 1.0 + btnH * 3 + gap * 2;
    let y = height / 2 - blockH / 2 + titleFs / 2;
    this.title.setPosition(width / 2, y);
    y += titleFs / 2 + subFs;
    this.subtitle.setPosition(width / 2, y);
    y += subFs + btnH;
    this.mapButton.resize(btnW, btnH).setPosition(width / 2, y);
    y += btnH + gap;
    this.testMapButton.resize(btnW, btnH).setPosition(width / 2, y);
    y += btnH + gap;
    this.battleButton.resize(btnW, btnH).setPosition(width / 2, y);
  }
}
