// Habilidades de las criaturas. Una criatura gana una habilidad nueva en cada rango a partir del C:
//   D → ninguna · C → 1.ª · B → 2.ª · A → 3.ª · S → 4.ª
// Datos en datos/habilidades.csv (qué hace cada una) y datos/habilidades_por_criatura.csv.
// Se pueden cambiar desde la Enciclopedia del juego.
// Lo que hacen en combate está en src/battle/Battle.ts y sus números, en ABILITY_RULES.
import habilidadesCsv from '../../datos/habilidades.csv?raw';
import porCriaturaCsv from '../../datos/habilidades_por_criatura.csv?raw';
import { CREATURES, type CreatureData } from './creatures';
import { adventure } from './trigales';
import { plain, splitCsv } from './movesCsv';

export const RANKS = ['D', 'C', 'B', 'A', 'S'] as const;
export type Rank = (typeof RANKS)[number];
/** Rango en el que se gana cada una de las 4 habilidades. */
export const ABILITY_RANKS: Rank[] = ['C', 'B', 'A', 'S'];

export interface AbilityData {
  id: string;
  name: string;
  description: string;
}

/** Números de las habilidades en combate. Al cambiarlos, cambia también su descripción en datos/habilidades.csv. */
export const ABILITY_RULES = {
  maxExtra: 0.6, // tope de los aumentos de daño sumados
  affinity: 0.1, courage: 0.3, courageBelow: 1 / 3, instinct: 0.2, wildHeart: 0.3, ironFists: 0.2,
  eclipse: 0.5, eclipseBelow: 1 / 2, charge: 0.2, looting: 0.25,
  hardSkin: 0.9, foundations: 0.85, laziness: 0.8, // por cuánto se multiplica el daño recibido
  hitCap: 1 / 2, critMul: 2, tailwind: 1.2, shadow: 10,
  iceFeather: 0.2, staticSkin: 0.2, magma: 0.3, storm: 30,
  regeneration: 1 / 16, photosynthesis: 1 / 10, absorb: 1 / 4, leech: 1 / 4, harvest: 1 / 5, furyMax: 2,
};

const errors: string[] = [];
function rows(text: string): string[][] {
  if (text.includes('�')) errors.push('Una tabla de habilidades tiene letras rotas. Guárdala como «CSV UTF-8».');
  const r = splitCsv(text.replace(/^﻿/, ''));
  r.shift();
  return r.map((cells) => cells.map((c) => c.trim()));
}

export const ALL_ABILITIES: AbilityData[] = [];
rows(habilidadesCsv).forEach(([id, name, description], i) => {
  if (!id || !name) errors.push(`habilidades.csv, fila ${i + 2}: falta la clave o el nombre.`);
  else if (ALL_ABILITIES.some((a) => a.id === id)) errors.push(`habilidades.csv, fila ${i + 2}: la clave «${id}» está repetida.`);
  else ALL_ABILITIES.push({ id, name, description: description ?? '' });
});
export const ABILITIES: Record<string, AbilityData> = Object.fromEntries(ALL_ABILITIES.map((a) => [a.id, a]));

/** Quién puede tener habilidades: las del combate de prueba y las del mapa 1. */
export const ABILITY_CREATURES: CreatureData[] = [...CREATURES, ...adventure];

/** Las 4 habilidades de cada criatura (C, B, A, S). null = sin habilidad en ese rango. */
export const CREATURE_ABILITIES: Record<string, (string | null)[]> = Object.fromEntries(
  ABILITY_CREATURES.map((c) => [c.id, ABILITY_RANKS.map(() => null)]),
);
rows(porCriaturaCsv).forEach((cells, i) => {
  const c = ABILITY_CREATURES.find((x) => plain(x.name) === plain(cells[0]) || x.id === plain(cells[0]));
  if (!c) return errors.push(`habilidades_por_criatura.csv, fila ${i + 2}: no hay ninguna criatura «${cells[0]}».`);
  ABILITY_RANKS.forEach((_, k) => {
    const text = cells[k + 1] ?? '';
    if (!text || text === '-') return;
    const a = ALL_ABILITIES.find((x) => plain(x.name) === plain(text) || x.id === text);
    if (!a) errors.push(`habilidades_por_criatura.csv, fila ${i + 2}: no hay ninguna habilidad «${text}».`);
    else CREATURE_ABILITIES[c.id][k] = a.id;
  });
});

if (errors.length) throw new Error(`Tablas de habilidades (carpeta datos/):\n${errors.join('\n')}`);

/** Qué criaturas tienen una habilidad y en qué rango. */
export function abilityHolders(abilityId: string): { creature: CreatureData; rank: Rank }[] {
  return ABILITY_CREATURES.flatMap((c) =>
    CREATURE_ABILITIES[c.id].flatMap((id, k) => (id === abilityId ? [{ creature: c, rank: ABILITY_RANKS[k] }] : [])),
  );
}

/** Pyrewt lleva las de su evolución final. */
export const abilityIds = (creatureId: string): (string | null)[] =>
  CREATURE_ABILITIES[creatureId === 'pyrewt' ? 'magmanis' : creatureId] ?? [];

/** Las habilidades que tiene una criatura con un rango (D = ninguna). */
export function abilitiesAt(creatureId: string, rank: Rank): AbilityData[] {
  const n = RANKS.indexOf(rank); // D=0 → 0 habilidades, C=1 → 1…
  return abilityIds(creatureId)
    .slice(0, n)
    .filter((id): id is string => !!id)
    .map((id) => ABILITIES[id]);
}
