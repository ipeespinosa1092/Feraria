// Lee la tabla de ataques (datos/ataques.csv) y la convierte en datos del juego.
// Si algo está mal escrito, para con un error que dice la fila y la columna,
// para que se arregle en la tabla y nunca llegue un ataque roto al juego.
import type { MoveData, StatChange, StatId, StatusId } from './moves';
import { TYPES, type TypeId } from './types';

const COLUMNS = [
  'clave',
  'nombre',
  'tipo',
  'potencia',
  'precision',
  'estado',
  'prob. estado',
  'estadisticas',
  'curar',
  'drenar',
  'rebote',
  'ataca primero',
  'critico facil',
  'golpes',
  'descripcion',
  'usos',
] as const;

const STATUS: Record<string, StatusId> = {
  quemar: 'burn',
  envenenar: 'poison',
  paralizar: 'paralysis',
  dormir: 'sleep',
};
const STATS: Record<string, StatId> = { ataque: 'attack', defensa: 'defense', velocidad: 'speed' };

/** Minúsculas y sin tildes, para comparar sin que importe cómo se escriba. */
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Separa el texto en filas y celdas. Acepta ";" (Excel en español) o "," como separador. */
export function splitCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const sep = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function parseMovesCsv(text: string): MoveData[] {
  const errors: string[] = [];
  if (text.includes('�')) {
    throw new Error(
      'La tabla de ataques tiene letras rotas (tildes o eñes). Guárdala como «CSV UTF-8 (delimitado por comas)».',
    );
  }
  const rows = splitCsv(text.replace(/^﻿/, ''));
  const header = rows.shift() ?? [];
  COLUMNS.forEach((name, i) => {
    if (!plain(header[i] ?? '').startsWith(name)) {
      errors.push(`La columna ${i + 1} debería ser «${name}» y es «${header[i] ?? '(vacía)'}».`);
    }
  });
  if (errors.length) throw new Error(`Tabla de ataques:\n${errors.join('\n')}`);

  const typeIds = Object.keys(TYPES) as TypeId[];
  const seen = new Set<string>();
  const moves: MoveData[] = [];

  rows.forEach((cells, r) => {
    const line = r + 2; // fila tal como se ve en Excel (la 1 es la cabecera)
    const errorsBefore = errors.length;
    const get = (i: number) => (cells[i] ?? '').trim();
    const bad = (col: number, msg: string) => errors.push(`Fila ${line}, columna «${COLUMNS[col]}»: ${msg}`);
    const num = (col: number, min: number, max: number, empty?: number): number => {
      const raw = get(col).replace('%', '').replace(',', '.').trim();
      if (raw === '' && empty !== undefined) return empty;
      const n = Number(raw);
      if (raw === '' || !Number.isFinite(n) || n < min || n > max) {
        bad(col, `«${get(col)}» tiene que ser un número entre ${min} y ${max}.`);
        return min;
      }
      return Math.round(n);
    };
    const yes = (col: number): boolean | undefined => {
      const v = plain(get(col));
      if (v === '' || v === 'no') return undefined;
      if (['si', 'x', 'sí'].includes(v)) return true;
      bad(col, `escribe «sí» o déjalo vacío (pone «${get(col)}»).`);
      return undefined;
    };

    const id = get(0);
    if (!id) return bad(0, 'falta la clave.');
    if (!/^[a-z0-9-]+$/.test(id)) bad(0, `«${id}»: solo minúsculas sin tildes, números y guiones.`);
    if (seen.has(id)) bad(0, `la clave «${id}» está repetida.`);
    seen.add(id);

    const name = get(1);
    if (!name) bad(1, 'falta el nombre.');
    const type = typeIds.find((t) => plain(t) === plain(get(2)));
    if (!type) bad(2, `«${get(2)}» no es un tipo. Tipos: ${typeIds.join(', ')}.`);

    const move: MoveData = {
      id,
      name,
      type: type ?? 'Fera',
      power: num(3, 0, 250),
      accuracy: num(4, 1, 100),
      description: get(14),
      uses: num(15, 5, 40),
    };

    const statusName = plain(get(5));
    if (statusName) {
      const sid = STATUS[statusName];
      if (!sid) bad(5, `«${get(5)}» no vale. Escribe quemar, envenenar, paralizar o dormir.`);
      else move.status = { id: sid, chance: num(6, 1, 100, 100) };
    } else if (get(6)) bad(6, 'hay probabilidad pero no hay estado.');

    const statsText = get(7);
    if (statsText) {
      const list: StatChange[] = [];
      for (const part of statsText.split(/\s+y\s+/i)) {
        const m = plain(part).match(/^(yo|rival)\s*([+-]\s*\d)\s*(ataque|defensa|velocidad)\s*\(?\s*(\d+)?\s*%?\s*\)?$/);
        if (!m) {
          bad(7, `«${part}» no se entiende. Ejemplos: «yo +1 Ataque», «rival -1 Velocidad 20%», «yo +2 Defensa y rival -1 Ataque».`);
          continue;
        }
        const stages = Number(m[2].replace(/\s/g, ''));
        if (stages === 0 || Math.abs(stages) > 3) bad(7, `«${part}»: el cambio va de -3 a +3 (y no 0).`);
        const change: StatChange = { target: m[1] === 'yo' ? 'self' : 'foe', stat: STATS[m[3]], stages };
        if (m[4] !== undefined) change.chance = Math.min(100, Math.max(1, Number(m[4])));
        list.push(change);
      }
      if (list.length) move.stats = list;
    }

    if (yes(8)) move.heal = true;
    if (yes(9)) move.drain = true;
    if (yes(10)) move.recoil = true;
    if (yes(11)) move.priority = true;
    if (yes(12)) move.highCrit = true;

    const hitsText = plain(get(13));
    if (hitsText) {
      const m = hitsText.match(/^(\d)\s*(?:a|-)\s*(\d)$/) ?? hitsText.match(/^(\d)()$/);
      const lo = m ? Number(m[1]) : NaN;
      const hi = m ? Number(m[2] || m[1]) : NaN;
      if (!m || lo < 2 || hi > 5 || hi < lo) bad(13, `«${get(13)}»: escribe por ejemplo «2 a 3» (entre 2 y 5 golpes).`);
      else move.hits = [lo, hi];
    }

    // Estas dos solo se miran si la fila no tenía ya otro error (para no repetir avisos).
    if (errors.length === errorsBefore && move.power === 0 && (move.drain || move.recoil || move.highCrit || move.hits)) {
      bad(3, 'con potencia 0 no puede drenar, rebotar, hacer crítico ni dar varios golpes.');
    }
    if (errors.length === errorsBefore && move.power === 0 && !move.status && !move.stats && !move.heal) {
      bad(3, 'con potencia 0 tiene que hacer algo: un estado, estadísticas o curar.');
    }
    moves.push(move);
  });

  if (errors.length) throw new Error(`Tabla de ataques (datos/ataques.csv):\n${errors.join('\n')}`);
  return moves;
}
