// Números de los rangos. Las reglas están en docs/REGLAS.md, sección 5.
import { RANKS, type Rank } from './abilities';

export const RANK_RULES = {
  /** Puntos en total para llegar a cada rango. */
  need: { D: 0, C: 250, B: 800, A: 2000, S: 4500 } satisfies Record<Rank, number>,
  /** Lo que gana la que vence a cada rival. */
  win: { borron: 10, rival: 15, orden: 15, raro: 15, lider: 20, alfa: 40, jefe: 60 } as Record<string, number>,
  /** Lo que da transformar una carta repetida, según su rareza. */
  card: { comun: 100, inicial: 250, rara: 250, epica: 600, mitica: 1500, legendaria: 1500 } as Record<string, number>,
  statPerRank: 0.05,
};

export const rankIndex = (rank: Rank) => RANKS.indexOf(rank);
export const rankOf = (points: number): Rank => RANKS.filter((r) => RANK_RULES.need[r] <= points).at(-1)!;
export const rankMul = (rank: Rank) => 1 + RANK_RULES.statPerRank * rankIndex(rank);
export const nextRank = (rank: Rank): Rank | undefined => RANKS[rankIndex(rank) + 1];
