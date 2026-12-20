// Carga y muestra los fondos de combate (datos en src/data/battlebacks.ts).
import Phaser from 'phaser';
import { THUMB_ORDER, THUMB_SIZE, type BattlebackData } from '../data/battlebacks';

interface BackInfo {
  frameWidth: number;
  frameHeight: number;
  frames: number;
  delaysMs: number[];
}

const jsonKey = (b: BattlebackData) => `fondo-info-${b.file}`;
export const MILL_KEY = 'trigal-molino';
const sheetKey = (b: BattlebackData) => b.id === 'trigo' ? MILL_KEY : `fondo-${b.file}`;
const animKey = (b: BattlebackData) => `fondo-anim-${b.file}`;
export const THUMBS_KEY = 'fondo-miniaturas';

/** Pide cargar un fondo (llamar desde preload()). Primero su ficha y después la tira de fotogramas. */
export function preloadBattleback(scene: Phaser.Scene, b: BattlebackData): void {
  if (scene.textures.exists(sheetKey(b))) return;
  if (b.id === 'trigo') {
    preloadMill(scene);
    return;
  }
  scene.load.json(jsonKey(b), `assets/fondos/${b.file}.json`);
  scene.load.once(`filecomplete-json-${jsonKey(b)}`, (_k: string, _t: string, info: BackInfo) => {
    scene.load.spritesheet(sheetKey(b), `assets/fondos/${b.file}.png`, {
      frameWidth: info.frameWidth,
      frameHeight: info.frameHeight,
    });
  });
}

function preloadMill(scene: Phaser.Scene): void {
  if (!scene.textures.exists(MILL_KEY)) scene.load.image(MILL_KEY, 'assets/fondos/TrigalMolino.png');
}

/** Pide cargar las miniaturas de todos los fondos (para elegir en la selección). */
export function preloadBattlebackThumbs(scene: Phaser.Scene): void {
  preloadMill(scene);
  if (scene.textures.exists(THUMBS_KEY)) return;
  scene.load.spritesheet(THUMBS_KEY, 'assets/fondos/miniaturas.png', {
    frameWidth: THUMB_SIZE.w,
    frameHeight: THUMB_SIZE.h,
  });
}

/** Número de la miniatura de un fondo dentro de miniaturas.png. */
export const thumbFrame = (b: BattlebackData): number => THUMB_ORDER.indexOf(b.file);

/** Crea el fondo (animado si tiene varios fotogramas). Devuelve null si no se pudo cargar. */
export function addBattleback(scene: Phaser.Scene, b: BattlebackData): Phaser.GameObjects.Sprite | null {
  if (!scene.textures.exists(sheetKey(b))) return null;
  scene.textures.get(sheetKey(b)).setFilter(Phaser.Textures.FilterMode.NEAREST);
  const sprite = scene.add.sprite(0, 0, sheetKey(b), b.id === 'trigo' ? undefined : 0).setOrigin(0, 0);
  const info = scene.cache.json.get(jsonKey(b)) as BackInfo | undefined;
  if (info && info.frames > 1) {
    if (!scene.anims.exists(animKey(b))) {
      scene.anims.create({
        key: animKey(b),
        frames: info.delaysMs.map((ms, i) => ({ key: sheetKey(b), frame: i, duration: Math.max(20, ms) })),
        repeat: -1,
      });
    }
    sprite.play(animKey(b));
  }
  return sprite;
}
