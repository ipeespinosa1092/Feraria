// Números de tokens, ventas, tienda, medidor de la mítica y eventos. Las reglas están en docs/REGLAS.md, secciones 7, 8, 10 y 11b.
import { byId, type Copy } from './sobres';
import type { Rank } from './abilities';

/** Tokens por cada combate ganado. */
export const TOKENS: Record<string, number> = { borron: 3, rival: 10, orden: 10, raro: 10, alfa: 15, jefe: 35, lider: 35 };

export const SALE = {
  base: { comun: 10, rara: 30, epica: 80, inicial: 80, mitica: 300, legendaria: 300 } as Record<string, number>,
  /** De los peores valores individuales a los mejores. */
  worst: 0.5,
  best: 1.5,
  shiny: 10,
};

/** Lo que se cobra por una copia. */
export function saleValue(copy: Copy) {
  const { hp, attack, defense, speed } = copy.iv;
  const quality = (hp + attack + defense + speed - 4) / 36;
  return Math.round((SALE.base[byId.get(copy.id)?.rarity ?? 'comun'] ?? 0) * (SALE.worst + (SALE.best - SALE.worst) * quality) * (copy.shiny ? SALE.shiny : 1));
}

export type ShopPack = { id: string; name: string; info: string; cards: number; price: number; only?: 'rara' | 'copias'; shiny?: number; locked?: string };
export const SHOP: ShopPack[] = [
  { id: 'suelto', name: 'Suelto', info: '1 carta de Los trigales', cards: 1, price: 80 },
  { id: 'triple', name: 'Triple', info: '3 cartas de Los trigales', cards: 3, price: 200 },
  { id: 'copias', name: 'De copias', info: '1 carta de una especie que ya tienes', cards: 1, price: 100, only: 'copias' },
  { id: 'raro', name: 'Raro', info: '1 carta rara asegurada', cards: 1, price: 300, only: 'rara' },
  { id: 'shiny', name: 'Shiny', info: '1 carta, con 1 posibilidad entre 5 de ser shiny', cards: 1, price: 1500, shiny: 1 / 5 },
  { id: 'iniciales', name: 'De iniciales', info: '1 inicial ya liberado', cards: 1, price: 4000, locked: 'Libera a tres iniciales' },
];

/** Medidor de la mítica, en décimas: 1000 es el 100 %. */
export const METER = {
  full: 1000,
  win: 10,
  alpha: 5,
  newCard: 20,
  repeat: 3,
  rank: { D: 0, C: 10, B: 20, A: 40, S: 80 } satisfies Record<Rank, number>,
  /** Probabilidad por sobre con el medidor vacío y lleno, y lo que suma cada sobre sin mítica cuando está lleno. */
  empty: 0.0027,
  top: 0.016,
  streak: 0.0002,
};

export type EventKind = 'mercader' | 'cofre' | 'raro';
export const EVENTS = {
  weights: { mercader: 40, cofre: 35, raro: 25 } satisfies Record<EventKind, number>,
  second: 0.15,
  rares: ['acornet', 'chickling', 'tidlet'],
  chestTokens: 40,
};
/** Lo que vende el mercader. */
export const MERCHANT = { pocion: 15, revivir: 25, cura: 30, sobre: 60 };

/**
 * Un hueco de tres casillas por zona (la de la izquierda es x). tools/comprobar-economia.ts vigila que no corte ningún camino.
 * `level` es el de la criatura rara: uno más que las salvajes de la zona, o de las más cercanas si no hay.
 */
export const EVENT_SPOTS: Record<string, { x: number; y: number; level: number }> = {
  Z3: { x: 3, y: 8, level: 6 },
  Z3a: { x: 3, y: 7, level: 7 },
  Z3b: { x: 5, y: 6, level: 9 },
  Z4: { x: 5, y: 2, level: 9 },
  Z4b: { x: 4, y: 3, level: 9 },
  Z5: { x: 10, y: 6, level: 10 },
  Z5e: { x: 11, y: 8, level: 10 },
  Z5f: { x: 10, y: 5, level: 11 },
  Z6b: { x: 4, y: 7, level: 11 },
};
