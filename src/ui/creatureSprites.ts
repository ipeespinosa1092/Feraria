import Phaser from 'phaser';
import { CREATURES } from '../data/creatures';
import { SPRITE_SIZE } from './theme';

export const spriteKey = (id: string) => `criatura-${id}`;

/** Pide cargar los sprites de todas las criaturas (llamar desde preload()). */
export function preloadCreatureSprites(scene: Phaser.Scene): void {
  for (const c of CREATURES) {
    if (!scene.textures.exists(spriteKey(c.id))) {
      scene.load.image(spriteKey(c.id), `assets/criaturas/${c.id}.png`);
    }
  }
  // Pixel art: al ampliar, sin difuminar (vecino más próximo).
  scene.load.once('complete', () => {
    for (const c of CREATURES) {
      scene.textures.get(spriteKey(c.id)).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  });
}

/**
 * Tamaño en pantalla de un sprite que debe caber en `maxPx`.
 * Si cabe a SPRITE_SIZE px o más, se usa un múltiplo entero (2×, 3×…).
 * Si ni siquiera cabe a SPRITE_SIZE, se reduce lo justo (solo pasa en pantallas muy pequeñas).
 */
export function spriteDisplaySize(maxPx: number): number {
  if (maxPx >= SPRITE_SIZE) return Math.floor(maxPx / SPRITE_SIZE) * SPRITE_SIZE;
  return Math.max(32, Math.floor(maxPx));
}
