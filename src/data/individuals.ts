// Valores individuales (IV): cada criatura concreta tiene un número fijo del 1 al 10 en cada estadística,
// sorteado al aparecer. Así dos criaturas de la misma especie y nivel pueden ser muy distintas.
// Cada punto suma un 3 % a esa estadística: IV 1 = +3 %, IV 10 = +30 %.
// Se verán en la carta de cada criatura del álbum (cuando exista el álbum).

export const IV_RULES = {
  min: 1,
  max: 10,
  percentPerPoint: 3,
};

export type IvStat = 'hp' | 'attack' | 'defense' | 'speed';
export type IVs = Record<IvStat, number>;

/** Sortea los IV de una criatura nueva (cada estadística por separado, todos los valores igual de probables). */
export function rollIVs(rng: () => number = Math.random): IVs {
  const roll = () => IV_RULES.min + Math.floor(rng() * (IV_RULES.max - IV_RULES.min + 1));
  return { hp: roll(), attack: roll(), defense: roll(), speed: roll() };
}

/** Por cuánto se multiplica una estadística con este IV (IV 10 → 1,30). */
export const ivMultiplier = (iv: number): number => 1 + (iv * IV_RULES.percentPerPoint) / 100;
