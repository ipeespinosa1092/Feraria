import Phaser from 'phaser';
import { animatedSpecies } from '../ui/CreatureMotion';
import { Button } from '../ui/Button';
import { preloadCreatureSprites } from '../ui/creatureSprites';
import { preloadTypeIcons } from '../ui/TypeChip';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Pantalla de título: nombre del juego y botón "Empezar". */
export class TitleScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private startButton!: Button;

  constructor() {
    super('Title');
  }

  preload(): void {
    preloadCreatureSprites(this);
    preloadTypeIcons(this);
  }

  create(): void {
    // Demostración local independiente del guardado de la aventura.
    const query = new URLSearchParams(location.search);
    const demo = query.get('combate');
    if (import.meta.env.DEV && (demo === 'cuatro' || demo === 'tres' || demo === 'dos')) {
      const player = query.get('equipo') ?? '';
      const rival = query.get('rival') ?? '';
      this.scene.start('Battle', {
        preview: demo === 'cuatro' ? 9 : demo === 'tres' ? 7 : 5,
        playerId: animatedSpecies.has(player) ? player : 'pyrewt',
        enemyId: animatedSpecies.has(rival) ? rival : 'sheafy',
        previewColor: query.get('color') === '1',
      });
      return;
    }
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.title = this.add
      .text(0, 0, 'Feraria', {
        fontFamily: FONT_FAMILY,
        fontStyle: '700',
        color: COLORS.text,
      })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.startButton = new Button(this, 'Empezar', () => this.scene.start('MapMenu'));

    // Teclado: Enter o Espacio también empiezan.
    this.input.keyboard?.on('keydown-ENTER', () => this.startButton.press());
    this.input.keyboard?.on('keydown-SPACE', () => this.startButton.press());

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  /** Coloca todo según el tamaño actual de la pantalla. */
  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);

    this.title.setFontSize(Math.round(Math.min(width * 0.2, height * 0.16, 140)));
    this.title.setPosition(width / 2, height * 0.42);

    const btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 48, 72));
    const btnW = Math.round(btnH * 3.6);
    this.startButton.resize(btnW, btnH);
    this.startButton.setPosition(width / 2, height * 0.42 + this.title.height / 2 + btnH * 1.2);
  }
}
