// Lectura del archivo de mapa por zonas (por ejemplo assets/mapa1/mapa1.json).
import type { Dir } from './DirectionInput';

export type Side = 'norte' | 'sur' | 'este' | 'oeste';
export type ZoneIcon = 'hoguera' | 'minijefe' | 'jefe';

export interface ZoneInfo {
  id: string;
  nombre: string;
  clase: string;
  col: number;
  fila: number;
  archivo: string;
  icono?: ZoneIcon;
}

export interface DoorInfo {
  a: string;
  b: string;
  /** Zona cuya puerta de salida está cerrada hasta cumplir su condición. */
  cerrada?: string;
  aviso?: string;
}

export interface ZoneMapData {
  id: string;
  nombre: string;
  tipo: string;
  inicial: string;
  tamZona: { ancho: number; alto: number; casilla: number };
  zonas: ZoneInfo[];
  puertas: DoorInfo[];
}

export interface ZoneDoor {
  side: Side;
  to: string;
  /** true si es la salida cerrada de una zona obligatoria (barrera de tinta). */
  locked: boolean;
  aviso?: string;
}

export const SIDE_DIR: Record<Side, Dir> = { norte: 'up', sur: 'down', este: 'right', oeste: 'left' };
export const OPPOSITE: Record<Side, Side> = { norte: 'sur', sur: 'norte', este: 'oeste', oeste: 'este' };

/** Casillas de cada puerta: en el centro del borde (15×10 → 2 casillas en los lados, 3 arriba y abajo). */
export function doorCells(side: Side, w: number, h: number): { x: number; y: number }[] {
  const midY = Math.floor(h / 2);
  const midX = Math.floor(w / 2);
  switch (side) {
    case 'oeste':
      return [{ x: 0, y: midY - 1 }, { x: 0, y: midY }];
    case 'este':
      return [{ x: w - 1, y: midY - 1 }, { x: w - 1, y: midY }];
    case 'norte':
      return [{ x: midX - 1, y: 0 }, { x: midX, y: 0 }, { x: midX + 1, y: 0 }];
    case 'sur':
      return [{ x: midX - 1, y: h - 1 }, { x: midX, y: h - 1 }, { x: midX + 1, y: h - 1 }];
  }
}

export function zoneById(map: ZoneMapData, id: string): ZoneInfo {
  const z = map.zonas.find((q) => q.id === id);
  if (!z) throw new Error(`La zona ${id} no está en el mapa`);
  return z;
}

/** Puertas de una zona según el archivo del mapa (solo existen las que el mapa define). */
export function doorsOf(map: ZoneMapData, zoneId: string): ZoneDoor[] {
  const z = zoneById(map, zoneId);
  const out: ZoneDoor[] = [];
  for (const p of map.puertas) {
    if (p.a !== zoneId && p.b !== zoneId) continue;
    const other = zoneById(map, p.a === zoneId ? p.b : p.a);
    const dx = other.col - z.col;
    const dy = other.fila - z.fila;
    if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error(`Puerta ${p.a}–${p.b}: las zonas no son vecinas`);
    const side: Side = dx === 1 ? 'este' : dx === -1 ? 'oeste' : dy === 1 ? 'sur' : 'norte';
    out.push({ side, to: other.id, locked: p.cerrada === zoneId, aviso: p.a === zoneId ? p.aviso : undefined });
  }
  return out;
}

/** Lee las propiedades de Tiled ([{name, value}]) como un objeto sencillo. */
export function tiledProps(obj: { properties?: unknown }): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  const list = obj.properties;
  if (Array.isArray(list)) for (const p of list as { name: string; value: string | number | boolean }[]) out[p.name] = p.value;
  else if (list && typeof list === 'object') Object.assign(out, list);
  return out;
}
