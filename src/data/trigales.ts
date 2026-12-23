import teams from './encuentros.json';
import type { CreatureData } from './creatures';

export const starters = ['glidelon','pyrewt','axozap','bouldrino','falkryo','cuprynx'];
/** Experiencia total para llegar a los niveles 6 a 15. */
export const thresholds = [200,440,720,880,1040,1360,2840,4040,5040,5960];

/** Lo que da cada rival: base × nivel × rareza × rango, y más si es el Alfa. */
export const xpRules = {
  base: 40,
  rarity: { comun: 1, rara: 1.1, epica: 1.2, mitica: 1.5 } as Record<string, number>,
  rank: { D: 1, C: 1.1, B: 1.2, A: 1.3, S: 1.4 }, // hoy todos los rivales son D
  alpha: 1.5,
  team: 0.5, // parte que se lleva el resto del equipo
};

export const levelAt = (xp: number) => 5 + thresholds.filter(n => n <= xp).length;
export function xpFraction(xp: number) {
  const index = thresholds.findIndex(t => t > xp);
  if (index < 0) return 1;
  const start = thresholds[index - 1] ?? 0;
  return (xp - start) / (thresholds[index] - start);
}

export const challenges: Record<string, string> = {
  rival: 'Rival · ¡También vas al molino! Antes de seguir, veamos cuánto ha mejorado tu equipo.',
  orden: 'Soldado de la Estirpe · No darás un paso más. Creddie nos pertenece.',
  lider: 'Entrenador de Fera · Tú liberaste a Creddie. Ahora demuéstrame qué sabe hacer tu equipo.',
};

/** Jefe final cuando Creddie ya está libre. Nombre y equipo provisionales. */
export const leader = {
  team: [['chickling', 13], ['rakkit', 13], ['hopkit', 14]] as [string, number][],
  boost: { hp: 1.3, stats: 1.15 }, // refuerzo para que cueste al menos como Creddie
  frame: 208, // dibujo del rival en el tileset «trigales»
};

export const bossBoost = { hp: 1.52, alphaHp: 1.55, stats: 1.15, bossAttack: 1.06 };
export const squadLimit = 6;

// Estadísticas exportadas del Criadero. Las fichas sin rol se usan como equilibradas.
export const wild: CreatureData[] = [
  { id: 'leafis', name: 'Leafis', type: 'Natura', role: 'Equilibrado', stats: { hp: 50, attack: 50, defense: 50, speed: 50 } },
  { id: 'chickling', name: 'Chickling', type: 'Fera', role: 'Equilibrado', stats: { hp: 42, attack: 42, defense: 40, speed: 41 } },
  { id: 'rakkit', name: 'Rakkit', type: 'Fera', role: 'Equilibrado', stats: { hp: 50, attack: 43, defense: 45, speed: 42 } },
  { id: 'acornet', name: 'Acornet', type: 'Natura', role: 'Equilibrado', stats: { hp: 50, attack: 50, defense: 50, speed: 50 } },
  { id: 'capynap', name: 'Capynap', type: 'Fera', role: 'Defensivo', stats: { hp: 58, attack: 38, defense: 63, speed: 33 } },
  { id: 'hopkit', name: 'Hopkit', type: 'Fera', role: 'Atacante', stats: { hp: 40, attack: 52, defense: 36, speed: 52 } },
  { id: 'sheafy', name: 'Sheafy', type: 'Fera', role: 'Equilibrado', stats: { hp: 41, attack: 36, defense: 38, speed: 35 } },
  { id: 'tidlet', name: 'Tidlet', type: 'Aqua', role: 'Atacante', stats: { hp: 40, attack: 51, defense: 30, speed: 44 } },
];

/** Formas evolucionadas que se pueden jugar. No salen en sobres ni en el camino. */
export const evolved: CreatureData[] = [
  { id: 'harrowhare', name: 'Harrowhare', type: 'Fera', role: 'Atacante', stats: { hp: 56, attack: 72, defense: 50, speed: 72 } },
];
export const adventure = [...wild, ...evolved];

/** En qué se convierte cada una y desde qué nivel. */
export const evolutions: Record<string, { into: string; level: number }> = {
  hopkit: { into: 'harrowhare', level: 14 },
};
/** Nivel mínimo para salir a un mapa con esa criatura. */
export const minLevel = (id: string) => Object.values(evolutions).find(e => e.into === id)?.level ?? 1;
export const startLevel = 5;

// Ajustes jugables del mapa 1. Los niveles los proporciona Tiled.
export const settings = { inkHp:0.5, pocion:0.5, revivir:0.5 };
export const encounters: Record<string,string[]> = teams;
export function lineup(key:string, count:number) {
  const ids=encounters[key];
  if(ids?.length!==count) throw Error('Revisar el encuentro '+key);
  return ids;
}

export const alphaMoves=['rodillazo','lamer-heridas'];
/** Creddie como jefe conserva su curación, aunque la criatura la aprenda más tarde. */
export const bossMoves=['salto-rapido','bufido','topetazo','lamer-heridas'];
