// Habilidades de las criaturas. Una criatura gana una habilidad nueva en cada rango a partir del C:
//   D → ninguna · C → 1.ª · B → 2.ª · A → 3.ª · S → 4.ª
// Datos en datos/habilidades.csv (qué hace cada una) y datos/habilidades_por_criatura.csv.
// Se pueden cambiar desde la Enciclopedia del juego.
// Su efecto en combate se programará cuando exista el rango (paso futuro); de momento se describen.
import habilidadesCsv from '../../datos/habilidades.csv?raw';
import porCriaturaCsv from '../../datos/habilidades_por_criatura.csv?raw';
import { CREATURES, type CreatureData } from './creatures';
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

/** Las 4 habilidades de cada criatura (C, B, A, S). null = sin habilidad en ese rango. */
export const CREATURE_ABILITIES: Record<string, (string | null)[]> = Object.fromEntries(
  CREATURES.map((c) => [c.id, ABILITY_RANKS.map(() => null)]),
);
rows(porCriaturaCsv).forEach((cells, i) => {
  const c = CREATURES.find((x) => plain(x.name) === plain(cells[0]) || x.id === plain(cells[0]));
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
  return CREATURES.flatMap((c) =>
    CREATURE_ABILITIES[c.id].flatMap((id, k) => (id === abilityId ? [{ creature: c, rank: ABILITY_RANKS[k] }] : [])),
  );
}

/** Las habilidades que tiene una criatura con un rango (D = ninguna). */
export function abilitiesAt(creatureId: string, rank: Rank): AbilityData[] {
  const n = RANKS.indexOf(rank); // D=0 → 0 habilidades, C=1 → 1…
  return CREATURE_ABILITIES[creatureId]
    .slice(0, n)
    .filter((id): id is string => !!id)
    .map((id) => ABILITIES[id]);
}
