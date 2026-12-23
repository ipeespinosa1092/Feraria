import { chance, byId, catalogue, keep, maxCopies, pool, reveal, type Card, type Collection, type Copy } from '../data/sobres';
import { TYPES, type TypeId } from '../data/types';
import { maxHpFor } from '../battle/Battle';
import { ivMultiplier, type IvStat } from '../data/individuals';
import { ratingFor } from '../data/rating';
import { adventure } from '../data/trigales';
import { BATTLE } from '../data/battleConfig';
import { knownMovesAt } from '../data/learnsets';
import { getMove, type MoveData } from '../data/moves';
import { CREATURES } from '../data/creatures';
import { ABILITY_RANKS, ABILITIES, abilityIds, type Rank } from '../data/abilities';
import { nextRank, RANK_RULES, rankIndex, rankMul, rankOf } from '../data/ranks';
import { isFreed, rankFor, sell, sellValue, transform, transformValue, type Profile } from '../world/partida';
import { METER } from '../data/economia';
import encuadre from '../data/encuadre.json';
import './album.css';
import { moveFocus } from './foco';
import { playOpening } from './apertura';

const storage = 'feraria.sobres.prueba.v1';
const art = (id: string) => 'assets/ilustraciones/' + id + '.png';
/** Ilustraciones con fondo claro: en rango S se usa su recorte (tools/recortar-ilustraciones.mjs). */
const papers = ['axozap', 'bouldrino', 'creddie', 'cuprynx', 'glidelon', 'leafis', 'sheafy', 'tidlet'];
const icon = (type: string) => '<img alt="' + type + '" src="assets/tipos/' + type + '.png">';
/** Tamaño y centro del dibujo en la carta (tools/encuadrar-ilustraciones.mjs). */
const framing = (id: string) => {
  const [k, x, y] = (encuadre as unknown as Record<string, number[]>)[id] ?? [1, 0, 0];
  return `--k:${k};--x:${x}%;--y:${y}%`;
};
const number = (c: Card) => '#' + String(catalogue.indexOf(c) + 1).padStart(3, '0');
const labels: Record<string,string> = { comun:'Común', rara:'Rara', epica:'Épica', mitica:'Mítica', inicial:'Inicial', legendaria:'Legendaria' };
const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

// Iconos de las cuatro estadísticas, en el orden de la carta: Vida | Velocidad / Ataque | Defensa.
const statTiles = [
  { key:'hp', label:'Vida', path:'M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z' },
  { key:'speed', label:'Velocidad', path:'M14 1.500L4 14h6.500L9 22.500 20 9.500h-7z' },
  { key:'attack', label:'Ataque', path:'M21 3l-1 5-9.500 9.500-4-4L16 4zM4.500 13l6.500 6.500-1.500 1.500-2.300-2.300L4.500 21.500 2.500 19.500l2.800-2.700L3 14.500z' },
  { key:'defense', label:'Defensa', path:'M12 2l8.500 3v6.500c0 5-3.500 8.500-8.500 10.500-5-2-8.500-5.500-8.500-10.500V5z' },
] as const;

/** Datos de combate de una carta. Las especies que aún no se pueden jugar no tienen. */
const playable = (id: string) => adventure.find(p => p.id === id) ?? CREATURES.find(p => p.id === (id === 'pyrewt' ? 'magmanis' : id));

/** La carta: delante, el Rating y las estadísticas; detrás, los ataques que sabe a su nivel. */
export function face(c: Card, copy?: Copy, carried?: MoveData[], rank: Rank = 'D') {
  const [color, second] = c.types.map(t => '#' + TYPES[t as TypeId].color.toString(16).padStart(6,'0'));
  const level = copy?.level ?? BATTLE.level;
  const data = playable(c.id);
  let rating = '—';
  let shown: Record<IvStat, number> | undefined;
  if (data) {
    const value = (key: IvStat) => data.stats[key] * (copy ? ivMultiplier(copy.iv[key]) : 1) * (copy?.shiny ? 1.1 : 1);
    const real = { hp:value('hp'), attack:value('attack'), defense:value('defense'), speed:value('speed') };
    rating = String(ratingFor(real, data.role, level, rank));
    const k = rankMul(rank); // el Rating ya cuenta el rango por su lado
    shown = { hp:maxHpFor(real.hp*k,level), attack:Math.round(real.attack*k), defense:Math.round(real.defense*k), speed:Math.round(real.speed*k) };
  }
  const tiles = statTiles.map(s => `<span class="stat stat-${s.key}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.path}"/></svg></i>
    <b>${s.label}</b><strong>${shown?.[s.key] ?? '—'}</strong></span>`).join('');
  const known = data ? (carried ?? knownMovesAt(c.id, level).map(getMove)).map(m => ({ name:m.name, info:m.description, power:m.power, type:m.type as string })) : [];
  const moves = (known.length ? known : c.moves).map(m => `<span class="attack">${icon(m.type)}
    <span><b>${escape(m.name || 'Por definir')}</b><small>${escape(m.info)}</small></span><strong>${m.power || '—'}</strong></span>`).join('');
  const identity = `<span class="identity"><b>${rating}<small>Nv. ${level}</small></b>
    <strong>${escape(c.name)}</strong><span><span class="types">${c.types.map(icon).join('')}</span><small class="rank" data-rank="${rank}">${rank}</small></span></span>`;
  const foot = `<span class="foot">${number(c)} <b>${copy?.shiny ? '✦ ' : ''}${labels[c.rarity]}</b> Etapa ${c.stage}/${c.stages}</span>`;
  return `<span data-rarity="${c.rarity}" class="card ${copy?.shiny ? 'shine' : ''}${rank === 'S' ? ' full' : ''}" style="--type:${color}${second ? ';--fill:linear-gradient(135deg,' + color + ' 30%,' + second + ' 72%)' : ''}">
    <span class="face">${identity}<span class="illustration"><img src="${rank === 'S' && papers.includes(c.id) ? 'assets/recortes/' + c.id + '.png' : art(c.id)}" alt="" style="${framing(c.id)}"></span><span class="stats">${tiles}</span>${foot}</span>
    <span class="face back">${identity}<span class="attacks">${moves}</span>${foot}</span></span>`;
}

/** Aviso si una copia es shiny o tiene los mejores valores de su especie. */
export function valuable(copy: Copy, copies: Copy[]) {
  const total = (c: Copy) => c.iv.hp + c.iv.attack + c.iv.defense + c.iv.speed;
  const best = copies.every(c => c === copy || total(c) < total(copy));
  const what = copy.shiny ? 'es shiny' : best ? 'es la que tiene mejores valores' : '';
  return what ? '<p class="note"><b>Ojo: esta copia ' + what + '.</b></p>' : '';
}

/** Lo que falta para el rango siguiente y las cuatro habilidades, con las que aún no tiene en gris. */
export function rankInfo(id: string, points: number) {
  const rank = rankOf(points);
  const next = nextRank(rank);
  const start = RANK_RULES.need[rank];
  const end = next ? RANK_RULES.need[next] : 0;
  const amount = (n: number) => n.toLocaleString('es-ES', { useGrouping: 'always' } as object);
  const list = abilityIds(id).map((key, i) => {
    const a = key ? ABILITIES[key] : undefined;
    const has = rankIndex(rank) > i;
    return a ? `<li class="${has ? '' : 'locked'}"><i>${ABILITY_RANKS[i]}</i><span><b>${escape(a.name)}</b>${escape(a.description)}</span></li>` : '';
  }).join('');
  return `<div class="rank-info"><p><b>Rango ${rank}</b><span>${next ? amount(points) + ' / ' + amount(end) + ' para ' + next : 'Rango máximo'}</span></p>
    <progress value="${next ? points - start : 1}" max="${next ? end - start : 1}"></progress>${list ? '<ul>' + list + '</ul>' : ''}</div>`;
}

export const flipper = (card: string) => `<button class="flipper" data-flip aria-label="Girar la carta">${card}</button>`;

/** Gira las cartas que hay dentro de `root`: de las estadísticas a los ataques y al revés. */
export function flip(root: ParentNode) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const card of root.querySelectorAll<HTMLElement>('.card')) {
    if (still) { card.classList.toggle('turned'); continue; }
    if (card.getAnimations().length) continue;
    card.animate([{transform:'perspective(900px) rotateY(0)'},{transform:'perspective(900px) rotateY(90deg)'}],{duration:150,easing:'ease-in'}).onfinish = () => {
      card.classList.toggle('turned');
      card.animate([{transform:'perspective(900px) rotateY(-90deg)'},{transform:'perspective(900px) rotateY(0)'}],{duration:170,easing:'ease-out'});
    };
  }
}

export function stats(c: Copy) {
  return `PS ${c.iv.hp} · ATQ ${c.iv.attack} · DEF ${c.iv.defense} · VEL ${c.iv.speed}${c.shiny ? ' ✦ Shiny' : ''}`;
}

export function wrapper(size: number) {
  const pair = size === 2;
  return `<button data-open="${size}" class="foil ${pair ? 'pair' : ''}">
    <span class="seal"></span><strong>FERARIA</strong><small>LOS TRIGALES</small>
    <img alt="" src="${art(pair ? 'chickling' : 'hopkit')}">
    <b>${pair ? 'Elección' : 'Individual'}</b><span>${pair ? 'Elige 1 de 2' : '1 carta'}</span></button>`;
}

export function openAlbum(onClose: () => void, adventureProfile?: Profile) {
  const real = adventureProfile?.album;
  const creddieFree = !!adventureProfile && isFreed(adventureProfile);
  const rankOfCard = (id: string): Rank => adventureProfile ? rankFor(adventureProfile, id) : 'D';
  if (document.querySelector('.collection:not(.adventure)')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'collection';
  document.body.append(dialog);
  let album: Collection = { copies: {}, seen: [], offer: [] };
  let saved = true;
  try {
    const raw = real ? null : localStorage.getItem(storage);
    if (real) album = real;
    if (raw) album = JSON.parse(raw);
  } catch { saved = false; }
  function save() {
    try { if (saved && !real) localStorage.setItem(storage, JSON.stringify(album)); }
    catch { saved = false; }
  }
  let page = 0;
  let preview = false;
  let screen = '';
  let opening = false;
  let selected = 0;
  const pages = Math.ceil(catalogue.length / 18);
  const action = (id: string, label: string, off = false) => `<button data-go="${id}" ${off ? 'disabled' : ''}>${label}</button>`;
  function render(title: string, content: string, footer: string) {
    dialog.innerHTML = `<header>${action('close',real ? '‹ Volver' : '‹ Mapas')}<h2>${title}</h2>
      <nav>${real ? '' : action('packs','Sobres')}${action('book','Álbum')}</nav></header>
      <section class="${screen}">${content}</section><footer>${footer}</footer>
      ${saved ? '' : '<aside>Sin guardado local</aside>'}`;
    dialog.querySelector<HTMLButtonElement>('[data-open], [data-take], footer button:not(:disabled)')?.focus({preventScroll:true});
  }
  function packs() {
    if (album.offer.length) return offer();
    screen = 'packs';
    render('Los trigales', wrapper(1) + wrapper(2),
      '<span>Prueba libre · Toca un sobre para abrirlo</span>' + action('odds','Ver probabilidades'));
    for (const c of pool) new Image().src = art(c.id);
  }
  function offer() {
    screen = 'reveal';
    const choices = album.offer.map((copy,i) => {
      const owned = album.copies[copy.id]?.length ?? 0;
      return `<button class="choice" data-take="${i}">${face(byId.get(copy.id)!,copy)}
        <small>${stats(copy)}</small><b>${owned ? 'Repetida · ' + owned + ' en el álbum' : 'Nueva'} · ${album.offer.length === 2 ? 'Elegir' : 'Guardar'}</b></button>`;
    });
    render(album.offer.length === 2 ? 'Elige una carta' : 'Tu carta', choices.join(''), 'Álbum de prueba · Se guarda en este navegador ' + action('flip','Girar'));
  }
  function take(i: number, discard?: number) {
    const copy = album.offer[i];
    const copies = album.copies[copy.id] ?? [];
    if (copies.length === maxCopies && discard === undefined) {
      selected = i;
      screen = 'replace';
      render('Conserva cinco copias', '<div><b>' + escape(byId.get(copy.id)!.name) + ' · Elige cuál descartar</b>' +
        [...copies,copy].map((c,j) => action('remove-' + j,(j === maxCopies ? 'Nueva' : 'Copia ' + (j+1)) + ' · ' + stats(c))).join('') + '</div>',
        action('packs','Volver') + ' Prueba sin fichas de venta');
      return;
    }
    keep(album,i,discard);
    save();
    preview = false;
    page = Math.floor(catalogue.indexOf(byId.get(copy.id)!) / 18);
    screen = 'kept';
    render(discard === maxCopies ? 'Copia descartada' : 'Guardada en tu álbum', flipper(face(byId.get(copy.id)!,copy)),
      action('packs','Abrir otro sobre') + action('book','Ver en el álbum'));
  }
  function book() {
    screen = 'book';
    const leaves = [0,1].map(side => {
      const start = page * 18 + side * 9;
      const slots = Array.from({length:9},(_,i) => {
        const c = catalogue[start + i];
        if (!c) return '<span></span>';
        const copies = album.copies[c.id] ?? [];
        if (!preview && !album.seen.includes(c.id)) return '<span class="blank">' + number(c) + '</span>';
        return `<button aria-label="${escape(c.name)}" class="${!preview && !copies.length ? 'gray' : ''}" data-card="${c.id}">${face(c,copies[0],undefined,rankOfCard(c.id))}
          ${copies.length > 1 ? '<i>×' + copies.length + '</i>' : ''}</button>`;
      }).join('');
      return '<div class="leaf '+(side?'right':'left')+'">' + slots + '</div>';
    }).join('');
    render(preview ? 'Vista previa · 63 cartas' : 'Mi álbum · ' + Object.keys(album.copies).length + '/' + catalogue.length,
      leaves, action('prev','‹ Anterior',page === 0) + ' Págs. ' + (2*page+1) + ' – ' + (2*page+2) +
      action('next','Siguiente ›',page === pages-1) + (adventureProfile ? `<span class="meter"><b>Mítica</b><progress value="${adventureProfile.meter}" max="${METER.full}"></progress>${(adventureProfile.meter/10).toLocaleString('es-ES')} %</span>` : '') + (real ? '' : action('toggle',preview ? 'Mi álbum' : 'Ver todas')));
  }
  let turning = false;
  function turn(direction: 1 | -1) {
    const next = page + direction;
    if (screen !== 'book' || turning || next < 0 || next >= pages) return;
    const old = dialog.querySelectorAll<HTMLElement>('.leaf');
    page = next;
    book();
    const forward = direction > 0;
    dialog.querySelector<HTMLButtonElement>(forward ? '[data-go="next"]:enabled' : '[data-go="prev"]:enabled')?.focus({preventScroll:true});
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Al avanzar gira la derecha y su reverso pasa a ser la izquierda nueva.
    const spread = dialog.querySelector<HTMLElement>('.book')!;
    const side = forward ? 1 : 0;
    const front = old[side];
    const back = spread.children[1-side] as HTMLElement;
    const fixed = old[1-side];
    const sheet = document.createElement('div');
    sheet.className = 'sheet ' + (forward ? 'forward' : 'backward');
    turning = true;
    spread.inert = true;
    back.replaceWith(fixed);
    sheet.append(front, back);
    spread.append(sheet);
    const flip = sheet.animate([
      {transform:'rotateY(0deg)'},
      {transform:'rotateY('+(-180*direction)+'deg)'},
    ], {duration:560, easing:'cubic-bezier(.36,.08,.28,1)', fill:'forwards'});
    flip.onfinish = flip.oncancel = () => {
      fixed.replaceWith(back);
      sheet.remove();
      spread.inert = false;
      turning = false;
    };
  }

  let drag: {id:number; x:number; y:number} | undefined;
  let suppressClick = false;
  dialog.onpointerdown = e => {
    suppressClick = false;
    if (!e.isPrimary) { drag=undefined; return; }
    if (turning || e.button !== 0 || !(e.target as Element).closest('.book')) return;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  dialog.onpointercancel = () => { drag = undefined; };
  dialog.onpointerup = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    drag = undefined;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)*1.4) return;
    suppressClick = true;
    turn(dx < 0 ? 1 : -1);
  };

  function detail(id: string, index = 0, note = '') {
    screen = 'detail';
    const c = byId.get(id)!;
    const copies = album.copies[id] ?? [];
    const copy = copies[index];
    const worth = adventureProfile ? transformValue(adventureProfile, id, index) : 0;
    const money = adventureProfile ? sellValue(adventureProfile, id, index) : 0;
    render(escape(c.name), flipper(face(c,copy,undefined,copies.length ? rankOfCard(id) : 'D').replace('class="illustration"',real && !creddieFree && id==='creddie' && !copy?'class="illustration shaded"':'class="illustration"')) + `<div>${note ? '<p class="note" role="status">' + note + '</p>' : ''}<b>${c.types.join(' · ')} · ${labels[c.rarity]}</b>
      <p>${copy ? 'Copia ' + (index+1) + ' de ' + copies.length : preview ? 'Vista previa' : 'Vista · Sin conseguir'}</p>
      ${copy ? '<small>Valores individuales</small><p>' + stats(copy) + '</p>' : ''}
      ${copies.length > 1 ? copies.map((_,i)=>action('copy-'+i,String(i+1),i===index)).join(' ') : ''}
      <p><small>Toca la carta para girarla</small></p>
      ${index ? action('active','Usar esta copia') : ''}
      ${adventureProfile && copies.length > 1 ? action('ask-transform',worth ? 'Transformar · +' + worth.toLocaleString('es-ES') + ' puntos' : 'Está en tu equipo',!worth) : ''}
      ${money ? action('ask-sell','Vender · ' + money.toLocaleString('es-ES') + ' tokens') : ''}
      </div>${adventureProfile && copies.length ? rankInfo(id, adventureProfile.ranks[id] ?? 0) : ''}`,action('book','Volver al álbum'));
    dialog.dataset.id = id;
    selected = index;
  }
  /** Transformar no se puede deshacer: se pregunta antes y se avisa si la copia es mejor que las demás. */
  function askSpend(selling: boolean) {
    const id = dialog.dataset.id!;
    const copies = album.copies[id];
    const copy = copies[selected];
    const worth = (selling ? sellValue : transformValue)(adventureProfile!, id, selected);
    if (!worth) return;
    screen = 'replace';
    render(selling ? '¿Vender esta copia?' : '¿Transformar esta copia?', `<div><b>${escape(byId.get(id)!.name)} · ${stats(copy)}</b>
      <p>La carta desaparece y ${selling ? 'cobras ' + worth.toLocaleString('es-ES') + ' tokens' : 'su especie gana ' + worth.toLocaleString('es-ES') + ' puntos de rango'}. No se puede deshacer.</p>${valuable(copy, copies)}</div>`,
      action('keep-copy','Cancelar') + (selling ? action('sell','Vender') : action('transform','Transformar')));
  }
  function back() {
    if (opening) return;
    if (screen === 'detail') book();
    else if (adventureProfile && screen === 'replace') detail(dialog.dataset.id!, selected);
    else if (screen === 'replace' || screen === 'odds' || screen === 'reset') packs();
    else dialog.close();
  }
  dialog.onclick = e => {
    const button = (e.target as Element).closest('button');
    if (!button || opening || (suppressClick && e.detail)) return;
    if (turning && button.dataset.go !== 'close') return;
    const {go,open,take:pick,card} = button.dataset;
    if (button.dataset.flip !== undefined) flip(button);
    else if (go === 'flip') flip(dialog);
    else if (open) {
      opening = true;
      reveal(album,Number(open) === 2 ? 2 : 1);
      save();
      button.classList.add('torn');
      setTimeout(() => { opening = false; if (dialog.open) { offer(); playOpening(dialog); } }, 650);
    } else if (pick) take(Number(pick));
    else if (card) detail(card);
    else if (go === 'close') dialog.close();
    else if (go === 'packs') packs();
    else if (go === 'book') { if (screen !== 'detail') preview = false; book(); }
    else if (go === 'toggle') { preview = !preview; book(); }
    else if (go === 'prev' || go === 'next') turn(go === 'prev' ? -1 : 1);
    else if (go?.startsWith('remove-')) take(selected,Number(go.slice(7)));
    else if (go?.startsWith('copy-')) detail(dialog.dataset.id!,Number(go.slice(5)));
    else if (go === 'ask-transform' || go === 'ask-sell') askSpend(go === 'ask-sell');
    else if (go === 'keep-copy') detail(dialog.dataset.id!, selected);
    else if (go === 'sell') {
      const id = dialog.dataset.id!;
      const money = sell(adventureProfile!, id, selected);
      detail(id, 0, '+' + money.toLocaleString('es-ES') + ' tokens');
    }
    else if (go === 'transform') {
      const id = dialog.dataset.id!;
      const before = rankOfCard(id);
      const gained = transform(adventureProfile!, id, selected);
      const rank = rankOfCard(id);
      detail(id, 0, rank !== before ? '¡Sube a rango ' + rank + '!' : '+' + gained.toLocaleString('es-ES') + ' puntos de rango');
    }
    else if (go === 'active') {
      const id = dialog.dataset.id!;
      const copies = album.copies[id];
      copies.unshift(...copies.splice(selected,1));
      save();
      detail(id);
    } else if (go === 'reset') {
      screen = 'reset';
      render('Reiniciar prueba', '¿Borrar solo las copias y las vistas del álbum de prueba?',action('packs','Cancelar') + action('confirm','Borrar prueba'));
    } else if (go === 'confirm') {
      album = { copies: {}, seen: [], offer: [] };
      page = 0;
      preview = false;
      save();
      packs();
    } else if (go === 'odds') {
      screen = 'odds';
      render('Probabilidades', '<div><b>Sobre individual · Etapa 1</b><p>Común · ' + chance('comun') + ' cada una<br>Rara · ' + chance('rara') + ' cada una<br>Capynap · ' + chance('mitica') + ' por sobre</p>La elección ofrece dos especies distintas.<br>Pesos provisionales del mapa 1.</div>',action('packs','Volver') + action('reset','Reiniciar prueba'));
    }
  };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if(e.repeat && (e.code==='KeyC'||e.code==='KeyX')) return;
    if(e.code==='KeyC') { (document.activeElement as HTMLElement)?.click(); return; }
    if (e.code==='KeyX' || e.key === 'Escape') { e.preventDefault(); back(); }
    if (e.key.startsWith('Arrow') && (screen !== 'book' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      moveFocus(dialog, e.key);
    }
    if (screen === 'book' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  dialog.onclose = () => { dialog.remove(); onClose(); };
  dialog.showModal();
  if (real) book(); else packs();
}
