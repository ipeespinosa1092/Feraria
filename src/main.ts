import Phaser from 'phaser';
// Cambios hechos desde la Enciclopedia: se aplican antes de que arranque nada.
import './data/edits';
import { TitleScene } from './scenes/TitleScene';
import { SelectScene } from './scenes/SelectScene';
import { MovesScene } from './scenes/MovesScene';
import { DexScene } from './scenes/DexScene';
import { AbilitiesScene } from './scenes/AbilitiesScene';
import { FormScene } from './scenes/FormScene';
import { PickerScene } from './scenes/PickerScene';
import { BattleScene } from './scenes/BattleScene';
import { ResultScene } from './scenes/ResultScene';
import { MapMenuScene } from './scenes/MapMenuScene';
import { WorldScene } from './scenes/WorldScene';
import { WorldHudScene } from './scenes/WorldHudScene';
import { ZoneScene } from './scenes/ZoneScene';
import { ZoneHudScene } from './scenes/ZoneHudScene';
import { COLORS } from './ui/theme';

// Espera a que la fuente Poppins esté cargada (máximo 3 segundos)
// para que los textos no salgan con otra letra al principio.
async function waitForFonts(): Promise<void> {
  const load = Promise.all([
    document.fonts.load('700 64px Poppins'),
    document.fonts.load('600 32px Poppins'),
    document.fonts.load('400 16px Poppins'),
  ]);
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  await Promise.race([load, timeout]).catch(() => undefined);
}

waitForFonts().then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: COLORS.background,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    scene: [TitleScene, MapMenuScene, SelectScene, BattleScene, MovesScene, DexScene, AbilitiesScene, FormScene, PickerScene, ResultScene, WorldScene, WorldHudScene, ZoneScene, ZoneHudScene],
  });
  // Solo al programar: deja ver el juego desde la consola del navegador.
  if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
});
