// Rating general de una carta (el número de arriba a la izquierda). La regla está en docs/REGLAS.md, sección 5.
// Aquí solo están los números, para poder ajustarlos sin tocar las pantallas.
import type { Rank } from './abilities';
import type { CreatureData } from './creatures';

type Stats = CreatureData['stats'];

export const RATING = {
  max: 99,
  // Cuánto pesa cada estadística según el papel. El equilibrado suma 1,1 para no salir peor que los especialistas.
  weights: {
    Atacante: { hp: 0.15, attack: 0.4, defense: 0.15, speed: 0.3 },
    Defensivo: { hp: 0.35, attack: 0.15, defense: 0.4, speed: 0.1 },
    Equilibrado: { hp: 0.275, attack: 0.275, defense: 0.275, speed: 0.275 },
  } satisfies Record<CreatureData['role'], Stats>,
  statFactor: 0.57, // pasa esa suma a puntos de Rating
  statMax: 60,
  levelMax: 24, // puntos al llegar al nivel máximo
  topLevel: 100,
  rank: { D: 0, C: 4, B: 8, A: 12, S: 15 } satisfies Record<Rank, number>,
};

/** `stats`: estadísticas base con los valores individuales (y el shiny) ya aplicados, sin el nivel. */
export function ratingFor(stats: Stats, role: CreatureData['role'], level: number, rank: Rank = 'D'): number {
  const w = RATING.weights[role];
  const sum = stats.hp * w.hp + stats.attack * w.attack + stats.defense * w.defense + stats.speed * w.speed;
  const points = Math.min(RATING.statMax, sum * RATING.statFactor)
    + RATING.levelMax * level / RATING.topLevel + RATING.rank[rank];
  return Math.min(RATING.max, Math.round(points));
}
