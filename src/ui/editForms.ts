// Qué filas tiene cada pantalla de editar de la Enciclopedia.
import Phaser from 'phaser';
import { ABILITIES, ABILITY_RANKS, ALL_ABILITIES, CREATURE_ABILITIES, abilityHolders } from '../data/abilities';
import { getCreature, STAT_TOTAL, statTotal } from '../data/creatures';
import { adventure } from '../data/trigales';
import { commit, editedList, exportText, isEdited, KIND_NAMES, revert, revertAll, type EditKind } from '../data/edits';
import { DISC_TYPES, LEARN_RULES, LEARNSETS } from '../data/learnsets';
import { ALL_MOVES, MOVES, type MoveData, type StatChange, type StatusId } from '../data/moves';
import { TYPES, type TypeId } from '../data/types';
import type { BackTo, FormData } from '../scenes/FormScene';
import { PickerScene, type PickOption } from '../scenes/PickerScene';
import type { RowSpec } from './formParts';

const TYPE_IDS = Object.keys(TYPES) as TypeId[];
const typeName = (t: TypeId) => t;
const yesNo = [
  { value: false, label: 'No' },
  { value: true, label: 'Sí' },
];

export function openForm(scene: Phaser.Scene, data: FormData): void {
  scene.scene.start('Form', data);
}

/** Lista de ataques para elegir, por tipo. */
function moveOptions(none?: string): PickOption[] {
  const out: PickOption[] = none ? [{ id: null, label: none }] : [];
  for (const t of TYPE_IDS) {
    ALL_MOVES.filter((m) => m.type === t).forEach((m, i) =>
      out.push({
        id: m.id,
        label: m.name,
        sub: `${m.power > 0 ? `Pot. ${m.power}` : 'Sin daño'} · Prec. ${m.accuracy} %`,
        type: m.type,
        section: i === 0 ? typeName(t) : undefined,
      }),
    );
  }
  return out;
}

const resetRow = (label: string, kinds: [EditKind, string][], after: () => void): RowSpec => ({
  kind: 'action',
  label,
  danger: true,
  sub: kinds.some(([k, id]) => isEdited(k, id)) ? 'Vuelve a como estaba' : 'No hay cambios',
  onTap: () => {
    if (!kinds.some(([k, id]) => isEdited(k, id))) return;
    if (!window.confirm(`${label}?`)) return;
    for (const [k, id] of kinds) revert(k, id);
    after();
  },
});

/** Las cuatro habilidades de una criatura; al tocar una se elige otra. */
function abilityRows(form: Parameters<FormData['build']>[0], id: string, name: string): RowSpec[] {
  const abil = CREATURE_ABILITIES[id];
  return ABILITY_RANKS.map((rank, k) => {
    const a = abil[k] ? ABILITIES[abil[k]!] : null;
    return {
      kind: 'action',
      label: `Rango ${rank}: ${a ? a.name : '— ninguna —'}`,
      sub: a?.description ?? 'Toca para elegir',
      edited: isEdited('abilities', id),
      onTap: () =>
        PickerScene.open(form.scene, {
          title: `${name} · rango ${rank}`,
          options: [{ id: null, label: '— Ninguna —' }, ...ALL_ABILITIES.map((x) => ({ id: x.id, label: x.name, sub: x.description }))],
          onPick: (pick) => {
            abil[k] = pick;
            commit('abilities', id);
            form.rebuild();
          },
        }),
    };
  });
}

/** Habilidades de las criaturas del mapa 1, que no tienen ficha propia en la Enciclopedia. */
export function mapAbilitiesForm(back: BackTo): FormData {
  return {
    title: 'Habilidades del mapa 1',
    back,
    build: (form) => adventure.flatMap((c) => [c.name, ...abilityRows(form, c.id, c.name)]),
  };
}

// ---------------- Criatura ----------------
export function creatureForm(id: string, back: BackTo): FormData {
  const c = getCreature(id);
  return {
    title: `Editar ${c.name}`,
    back,
    build: (form) => {
      const rows: (RowSpec | string)[] = [];
      const st = c.stats;
      const statRow = (label: string, key: keyof typeof st): RowSpec => ({
        kind: 'stepper',
        label,
        get: () => st[key],
        set: ((v: number) => {
          st[key] = v;
          commit('stats', id);
        }) as never,
        min: 1,
        max: 200,
        big: 5,
        edited: isEdited('stats', id),
      });
      rows.push('Estadísticas');
      rows.push(statRow('Vida', 'hp'), statRow('Ataque', 'attack'), statRow('Defensa', 'defense'), statRow('Velocidad', 'speed'));
      const total = statTotal(c);
      rows.push({
        kind: 'info',
        label:
          total === STAT_TOTAL
            ? `Total ${total}: igual que las demás. Si subes una stat, baja otra lo mismo.`
            : `Total ${total}, y todas deben sumar ${STAT_TOTAL}: ${total > STAT_TOTAL ? 'quita' : 'añade'} ${Math.abs(total - STAT_TOTAL)} en alguna stat.`,
      });

      rows.push('Habilidades (una nueva en cada rango)', ...abilityRows(form, id, c.name));

      rows.push(`Discos: su tipo (${c.type}), ${LEARN_RULES.discTypeForAll} y estos dos`);
      const dt = DISC_TYPES[id];
      for (const k of [1, 2]) {
        rows.push({
          kind: 'choice',
          label: `Tipo extra ${k}`,
          type: dt[k] as TypeId | undefined,
          get: () => dt[k] ?? 'Ninguno',
          options: [
            { value: null, label: 'Ninguno' },
            ...TYPE_IDS.filter((t) => t !== c.type && (t === dt[k] || !dt.includes(t))).map((t) => ({ value: t, label: t })),
          ],
          set: ((v: TypeId | null) => {
            const extras = dt.slice(1);
            extras[k - 1] = v as TypeId;
            dt.splice(1, dt.length - 1, ...extras.filter(Boolean));
            commit('discTypes', id);
          }) as never,
          edited: isEdited('discTypes', id),
        });
      }

      const ls = LEARNSETS[id];
      rows.push(`Ataques por nivel (${ls.length}) · empieza a nivel ${LEARN_RULES.startLevel}`);
      ls.forEach((e) => {
        const m = MOVES[e.moveId];
        rows.push({
          kind: 'stepper',
          label: m.name,
          sub: `${m.power > 0 ? `Pot. ${m.power}` : 'Sin daño'} · toca el nombre para cambiarlo`,
          type: m.type,
          get: () => e.level,
          suffix: '',
          min: 1,
          max: 100,
          big: 5,
          edited: isEdited('learnset', id),
          set: ((v: number) => {
            e.level = v;
            commit('learnset', id); // se ordena por nivel al guardar
            ls.sort((a, b) => a.level - b.level);
          }) as never,
          onTap: () =>
            PickerScene.open(form.scene, {
              title: `Cambiar ${m.name}`,
              options: moveOptions(),
              onPick: (pick) => {
                if (!pick || ls.some((x) => x.moveId === pick)) return;
                e.moveId = pick;
                commit('learnset', id);
                form.rebuild();
              },
            }),
          onDelete: () => {
            if (ls.length <= 1) return window.alert('Tiene que aprender al menos un ataque.');
            if (!window.confirm(`¿Quitar ${m.name}?`)) return;
            ls.splice(ls.indexOf(e), 1);
            commit('learnset', id);
            form.rebuild();
          },
        });
      });
      rows.push({
        kind: 'action',
        label: '+ Añadir ataque',
        sub: 'Lo aprenderá al nivel del último (luego se cambia con − y +)',
        onTap: () =>
          PickerScene.open(form.scene, {
            title: `Nuevo ataque para ${c.name}`,
            options: moveOptions().filter((o) => !ls.some((x) => x.moveId === o.id)),
            onPick: (pick) => {
              if (!pick) return;
              ls.push({ level: ls.length ? ls[ls.length - 1].level : LEARN_RULES.startLevel, moveId: pick });
              commit('learnset', id);
              form.rebuild();
            },
          }),
      });
      rows.push({
        kind: 'info',
        label: `En combate sabe los ${LEARN_RULES.maxKnown} últimos que ha aprendido hasta su nivel. Los cambios se guardan solos en este aparato.`,
      });
      rows.push(
        resetRow(
          `Deshacer los cambios de ${c.name}`,
          (['stats', 'abilities', 'discTypes', 'learnset'] as EditKind[]).map((k) => [k, id]),
          form.rebuild,
        ),
      );
      return rows;
    },
  };
}

// ---------------- Ataque ----------------
const STATUS_OPTS: { value: StatusId | null; label: string }[] = [
  { value: null, label: 'Ninguno' },
  { value: 'burn', label: 'Quemar' },
  { value: 'poison', label: 'Envenenar' },
  { value: 'paralysis', label: 'Paralizar' },
  { value: 'sleep', label: 'Dormir' },
];
const HITS_OPTS: { value: [number, number] | null; label: string }[] = [
  { value: null, label: 'Una vez' },
  { value: [2, 2], label: '2 veces' },
  { value: [3, 3], label: '3 veces' },
  { value: [2, 3], label: 'De 2 a 3' },
  { value: [2, 5], label: 'De 2 a 5' },
];
const STAT_OPTS = [
  { value: null, label: 'Ninguno' },
  { value: 'attack', label: 'Ataque' },
  { value: 'defense', label: 'Defensa' },
  { value: 'speed', label: 'Velocidad' },
];

export function moveForm(id: string, back: BackTo): FormData {
  const m: MoveData = MOVES[id];
  return {
    title: `Editar ataque`,
    back,
    build: (form) => {
      const save = () => commit('move', id);
      const ed = isEdited('move', id);
      const field = <K extends keyof MoveData>(k: K) =>
        ((v: MoveData[K]) => {
          if (v === undefined || v === null || v === false) delete m[k];
          else m[k] = v;
          save();
        }) as never;
      const rows: (RowSpec | string)[] = [];
      rows.push('Lo básico');
      rows.push({ kind: 'text', label: 'Nombre', get: () => m.name, set: field('name'), edited: ed });
      rows.push({
        kind: 'choice',
        label: 'Tipo',
        type: m.type,
        get: () => m.type,
        options: TYPE_IDS.map((t) => ({ value: t, label: t })),
        set: field('type'),
        edited: ed,
      });
      rows.push({ kind: 'stepper', label: 'Potencia', sub: '0 = no hace daño', get: () => m.power, set: field('power'), min: 0, max: 250, step: 5, big: 20, edited: ed });
      rows.push({ kind: 'stepper', label: 'Precisión', get: () => m.accuracy, suffix: ' %', set: field('accuracy'), min: 10, max: 100, step: 5, edited: ed });
      rows.push({ kind: 'stepper', label: 'Usos', sub: 'En cada combate', get: () => m.uses, set: field('uses'), min: 5, max: 40, step: 1, big: 5, edited: ed });
      rows.push({ kind: 'text', label: 'Descripción', get: () => m.description, set: field('description'), edited: ed });

      rows.push('Estado');
      rows.push({
        kind: 'choice',
        label: 'Provoca',
        get: () => STATUS_OPTS.find((o) => o.value === (m.status?.id ?? null))!.label,
        options: STATUS_OPTS,
        set: ((v: StatusId | null) => {
          if (!v) delete m.status;
          else m.status = { id: v, chance: m.status?.chance ?? 100 };
          save();
        }) as never,
        edited: ed,
      });
      if (m.status) {
        rows.push({
          kind: 'stepper',
          label: 'Probabilidad',
          get: () => m.status!.chance,
          suffix: ' %',
          min: 5,
          max: 100,
          step: 5,
          set: ((v: number) => {
            m.status!.chance = v;
            save();
          }) as never,
          edited: ed,
        });
      }

      // Hasta dos cambios de estadística.
      const changes: StatChange[] = m.stats ?? [];
      const setChanges = (list: StatChange[]) => {
        if (list.length) m.stats = list;
        else delete m.stats;
        save();
      };
      for (const k of [0, 1]) {
        if (k === 1 && !changes[0]) break;
        const ch = changes[k];
        rows.push(`Cambio de estadística ${k + 1}`);
        rows.push({
          kind: 'choice',
          label: 'Estadística',
          get: () => STAT_OPTS.find((o) => o.value === (ch?.stat ?? null))!.label,
          options: STAT_OPTS,
          set: ((v: StatChange['stat'] | null) => {
            const list = [...changes];
            if (!v) list.splice(k, 1);
            else list[k] = { ...(ch ?? { target: 'foe', stages: -1 }), stat: v };
            setChanges(list);
          }) as never,
          edited: ed,
        });
        if (!ch) continue;
        rows.push({
          kind: 'choice',
          label: 'A quién',
          get: () => (ch.target === 'self' ? 'A sí misma' : 'A la rival'),
          options: [
            { value: 'self', label: 'A sí misma' },
            { value: 'foe', label: 'A la rival' },
          ],
          set: ((v: 'self' | 'foe') => {
            ch.target = v;
            save();
          }) as never,
          edited: ed,
        });
        rows.push({
          kind: 'stepper',
          label: 'Escalones',
          sub: 'Positivo sube, negativo baja',
          get: () => ch.stages,
          min: -3,
          max: 3,
          set: ((v: number) => {
            ch.stages = v === 0 ? (ch.stages > 0 ? -1 : 1) : v;
            save();
          }) as never,
          edited: ed,
        });
        rows.push({
          kind: 'stepper',
          label: 'Probabilidad',
          get: () => ch.chance ?? 100,
          suffix: ' %',
          min: 5,
          max: 100,
          step: 5,
          set: ((v: number) => {
            if (v >= 100) delete ch.chance;
            else ch.chance = v;
            save();
          }) as never,
          edited: ed,
        });
      }

      rows.push('Otros efectos');
      const toggle = (label: string, k: 'heal' | 'drain' | 'recoil' | 'priority' | 'highCrit', sub?: string): RowSpec => ({
        kind: 'choice',
        label,
        sub,
        get: () => (m[k] ? 'Sí' : 'No'),
        options: yesNo,
        set: field(k),
        edited: ed,
      });
      rows.push(toggle('Curar', 'heal', 'Cura la mitad de su vida'));
      rows.push(toggle('Drenar', 'drain', 'Recupera la mitad del daño'));
      rows.push(toggle('Rebote', 'recoil', 'Recibe 1/4 del daño que hace'));
      rows.push(toggle('Ataca primero', 'priority'));
      rows.push(toggle('Crítico fácil', 'highCrit'));
      rows.push({
        kind: 'choice',
        label: 'Golpes',
        get: () => HITS_OPTS.find((o) => JSON.stringify(o.value) === JSON.stringify(m.hits ?? null))?.label ?? 'Una vez',
        options: HITS_OPTS,
        set: field('hits'),
        edited: ed,
      });
      rows.push(resetRow('Deshacer los cambios de este ataque', [['move', id]], form.rebuild));
      return rows;
    },
  };
}

// ---------------- Habilidad ----------------
export function abilityForm(id: string, back: BackTo): FormData {
  const a = ABILITIES[id];
  return {
    title: 'Editar habilidad',
    back,
    build: (form) => {
      const ed = isEdited('ability', id);
      const set = (k: 'name' | 'description') =>
        ((v: string) => {
          a[k] = v;
          commit('ability', id);
        }) as never;
      const who = abilityHolders(id);
      return [
        { kind: 'text', label: 'Nombre', get: () => a.name, set: set('name'), edited: ed },
        { kind: 'text', label: 'Qué hace', get: () => a.description, set: set('description'), edited: ed },
        {
          kind: 'info',
          label: who.length
            ? `La tienen: ${who.map((x) => `${x.creature.name} (rango ${x.rank})`).join(', ')}. Para cambiar quién la tiene, edita la criatura.`
            : 'Ninguna criatura la tiene. Para dársela, edita una criatura.',
        },
        {
          kind: 'info',
          label: 'Aquí se cambian el nombre y el texto. Lo que hace en combate se cambia con Claude.',
        },
        resetRow('Deshacer los cambios de esta habilidad', [['ability', id]], form.rebuild),
      ];
    },
  };
}

// ---------------- Mis cambios ----------------
function nameOf(kind: EditKind, id: string): string {
  if (kind === 'move') return MOVES[id]?.name ?? id;
  if (kind === 'ability') return ABILITIES[id]?.name ?? id;
  return (adventure.find((c) => c.id === id) ?? getCreature(id)).name;
}

export function changesForm(back: BackTo): FormData {
  return {
    title: 'Mis cambios',
    back,
    build: (form) => {
      const list = editedList();
      const rows: (RowSpec | string)[] = [
        {
          kind: 'info',
          label:
            'Lo que cambias se guarda en este aparato y se usa al momento (también en combate). Para que valga para todos (y tu hermano lo vea), toca «Copiar cambios» y pégale el texto a Claude.',
        },
        {
          kind: 'action',
          label: 'Copiar cambios para Claude',
          sub: list.length ? `${list.length} cambio${list.length === 1 ? '' : 's'}` : 'No hay cambios',
          onTap: () => {
            if (!list.length) return;
            const text = exportText();
            const fallback = () => window.prompt('Copia este texto y pégaselo a Claude:', text);
            if (navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(text).then(
                () => window.alert('Copiado. Ahora pégaselo a Claude en el chat.'),
                fallback,
              );
            } else fallback();
          },
        },
      ];
      if (list.length) {
        rows.push('Cambiado');
        for (const { kind, id } of list) rows.push({ kind: 'info', label: `• ${KIND_NAMES[kind]} ${nameOf(kind, id)}` });
        rows.push({
          kind: 'action',
          label: 'Borrar todos mis cambios',
          danger: true,
          sub: 'Todo vuelve a como está publicado',
          onTap: () => {
            if (!window.confirm('¿Borrar todos tus cambios? No se puede deshacer.')) return;
            revertAll();
            form.rebuild();
          },
        });
      }
      return rows;
    },
  };
}
