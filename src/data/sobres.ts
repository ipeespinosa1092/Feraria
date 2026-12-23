import cards from './cartas.json';
import { rollIVs, type IVs } from './individuals';

export type Card = typeof cards[number];
export type Copy = { id: string; iv: IVs; shiny: boolean; level?:number;
  evolved?: true }; // ya ha dado su carta evolucionada
export type Collection = {
  seen: string[];
  copies: Record<string, Copy[]>;
  offer: Copy[];
};

export const catalogue = cards;
export const pool = cards.filter(c => c.map === 1 && c.stage === 1);
export const byId = new Map(cards.map(c => [c.id, c]));
// Pesos de la prueba, por especie. El sorteo de mítica se hace una vez por sobre.
const weights: Record<string, number> = { comun: 70, rara: 25, epica: 5 };
const mythicChance = 0.0027;
// Carta del inicial del mapa: solo después de liberarlo, y se sortea una vez por sobre.
export const freed = { id: 'creddie', chance: 0.02 };
export function chance(rarity:string): string {
  const total = pool.reduce((sum,c)=>sum+(weights[c.rarity] ?? 0),0);
  const p = rarity === 'mitica' ? mythicChance : (1-mythicChance)*weights[rarity]/total;
  return (100*p).toFixed(2).replace('.',',') + ' %';
}
export const maxCopies = 5;

export function drawWild(rng = Math.random): string {
  const mythic = pool.find(c => c.rarity === 'mitica');
  if (mythic && rng() < mythicChance) return mythic.id;
  return weightedCard(pool.filter(c => weights[c.rarity]),rng).id;
}

function weightedCard(available: Card[], rng: () => number) {
  let pick = rng() * available.reduce((sum,c) => sum + weights[c.rarity], 0);
  const index = available.findIndex(c => (pick -= weights[c.rarity]) < 0);
  if (index < 0) throw Error('Faltan cartas distintas en el sobre');
  return available.splice(index, 1)[0];
}

/** `mythic`: probabilidad de la mítica en este sobre. `rare`: solo rara o mejor. */
export function drawPack(size: 1 | 2, rng = Math.random, withFreed = false, { mythic: luck = mythicChance, rare = false } = {}): Copy[] {
  const available = pool.filter(c => weights[c.rarity] && !(rare && c.rarity === 'comun'));
  const result: Card[] = [];
  const mythic = pool.find(c => c.rarity === 'mitica');
  if (mythic && rng() < luck) result.push(mythic);
  if (withFreed && result.length < size && rng() < freed.chance) result.push(byId.get(freed.id)!);
  while (result.length < size) {
    result.push(weightedCard(available,rng));
  }
  if (size === 2 && rng() < 0.5) result.reverse();
  return result.map(c => ({ id: c.id, iv: rollIVs(rng), shiny: rng() < 1 / 200 }));
}

/** Cartas de la tienda: sin mítica ni inicial liberado, que solo salen jugando el mapa. */
export function drawShop(count: number, rng = Math.random, allowed: (c: Card) => boolean = () => true, shiny = 1 / 200): Copy[] {
  const available = pool.filter(c => weights[c.rarity] && allowed(c));
  return Array.from({ length: count }, () => ({ id: weightedCard([...available], rng).id, iv: rollIVs(rng), shiny: rng() < shiny }));
}

export function reveal(album: Collection, size: 1 | 2): void {
  if (album.offer.length) return;
  album.offer = drawPack(size);
  album.seen = [...new Set([...album.seen, ...album.offer.map(c => c.id)])];
}

export function keep(album: Collection, index: number, discard?: number): void {
  const copy = album.offer[index];
  if (!copy) return;
  const copies = album.copies[copy.id] ??= [];
  if (copies.length === maxCopies) {
    if (discard === undefined || discard < 0 || discard > maxCopies) return;
    if (discard === maxCopies) { album.offer = []; return; }
    copies.splice(discard, 1);
  }
  copies.unshift(copy);
  album.offer = [];
}
