import { chance, byId, catalogue, keep, maxCopies, pool, reveal, type Card, type Collection, type Copy } from '../data/sobres';
import { TYPES, type TypeId } from '../data/types';
import { maxHpFor } from '../battle/Battle';
import { ivMultiplier } from '../data/individuals';
import { BATTLE } from '../data/battleConfig';
import { knownMovesAt } from '../data/learnsets';
import { getMove } from '../data/moves';
import { CREATURES } from '../data/creatures';
import './album.css';

const storage = 'feraria.sobres.prueba.v1';
const art = (id: string) => 'assets/ilustraciones/' + id + '.png';
const icon = (type: string) => '<img alt="' + type + '" src="assets/tipos/' + type + '.png">';
const number = (c: Card) => '#' + String(catalogue.indexOf(c) + 1).padStart(3, '0');
const labels: Record<string,string> = { comun:'Común', rara:'Rara', epica:'Épica', mitica:'Mítica', inicial:'Inicial', legendaria:'Legendaria' };
const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function face(c: Card, copy?: Copy) {
  const color = '#' + TYPES[c.types[0] as TypeId].color.toString(16).padStart(6,'0');
  const playable = CREATURES.find(p => p.id === (c.id==='pyrewt'?'magmanis':c.id));
  const level=copy?.level ?? BATTLE.level;
  const known = knownMovesAt(c.id, level).map(getMove);
  const hp = maxHpFor((playable?.stats.hp ?? c.hp) * (copy ? ivMultiplier(copy.iv.hp) : 1) * (copy?.shiny ? 1.1 : 1), level);
  const moves = c.moves.map((move,i) => {
    const m = known[i];
    return !move.name && m ? { name:m.name, info:m.description, power:m.power, type:m.type } : move;
  }).map(m => `<span class="attack">${icon(m.type)}
    <span><b>${escape(m.name || 'Por definir')}</b><small>${escape(m.info)}</small></span><strong>${m.power || '—'}</strong></span>`).join('');
  return `<span data-rarity="${c.rarity}" class="card ${copy?.shiny ? 'shine' : ''}" style="--type:${color}">
    <span class="face"><span class="identity"><b>${hp}<small>Nv. ${level}</small></b>
    <strong>${escape(c.name)}</strong><span>${c.types.map(icon).join('')}<small>D</small></span></span>
    <span class="illustration"><img src="${art(c.id)}" alt=""></span>
    ${moves}<span class="foot">${number(c)} <b>${copy?.shiny ? '✦ ' : ''}${labels[c.rarity]}</b> Etapa ${c.stage}/${c.stages}</span></span></span>`;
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

export function openAlbum(onClose: () => void, real?: Collection, creddieFree = false) {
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
    render(album.offer.length === 2 ? 'Elige una carta' : 'Tu carta', choices.join(''), 'Álbum de prueba · Se guarda en este navegador');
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
    render(discard === maxCopies ? 'Copia descartada' : 'Guardada en tu álbum', face(byId.get(copy.id)!,copy),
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
        return `<button aria-label="${escape(c.name)}" class="${!preview && !copies.length ? 'gray' : ''}" data-card="${c.id}">${face(c,copies[0])}
          ${copies.length > 1 ? '<i>×' + copies.length + '</i>' : ''}</button>`;
      }).join('');
      return '<div class="leaf '+(side?'right':'left')+'">' + slots + '</div>';
    }).join('');
    render(preview ? 'Vista previa · 63 cartas' : 'Mi álbum · ' + Object.keys(album.copies).length + '/' + catalogue.length,
      leaves, action('prev','‹ Anterior',page === 0) + ' Págs. ' + (2*page+1) + ' – ' + (2*page+2) +
      action('next','Siguiente ›',page === pages-1) + (real ? '' : action('toggle',preview ? 'Mi álbum' : 'Ver todas')));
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

  function detail(id: string, index = 0) {
    screen = 'detail';
    const c = byId.get(id)!;
    const copies = album.copies[id] ?? [];
    const copy = copies[index];
    render(escape(c.name), face(c,copy).replace('class="illustration"',real && !creddieFree && id==='creddie' && !copy?'class="illustration shaded"':'class="illustration"') + `<div><b>${c.types.join(' · ')} · ${labels[c.rarity]}</b>
      <p>${copy ? 'Copia ' + (index+1) + ' de ' + copies.length : preview ? 'Vista previa' : 'Vista · Sin conseguir'}</p>
      ${copy ? '<small>Valores individuales</small><p>' + stats(copy) + '</p>' : ''}
      ${copies.length > 1 ? copies.map((_,i)=>action('copy-'+i,String(i+1),i===index)).join(' ') : ''}
      ${index ? action('active','Usar esta copia') : ''}
      </div>`,action('book','Volver al álbum'));
    dialog.dataset.id = id;
    selected = index;
  }
  function back() {
    if (opening) return;
    if (screen === 'detail') book();
    else if (screen === 'replace' || screen === 'odds' || screen === 'reset') packs();
    else dialog.close();
  }
  dialog.onclick = e => {
    const button = (e.target as Element).closest('button');
    if (!button || opening || (suppressClick && e.detail)) return;
    if (turning && button.dataset.go !== 'close') return;
    const {go,open,take:pick,card} = button.dataset;
    if (open) {
      opening = true;
      reveal(album,Number(open) === 2 ? 2 : 1);
      save();
      button.classList.add('torn');
      setTimeout(() => { opening = false; if (dialog.open) offer(); }, 650);
    } else if (pick) take(Number(pick));
    else if (card) detail(card);
    else if (go === 'close') dialog.close();
    else if (go === 'packs') packs();
    else if (go === 'book') { if (screen !== 'detail') preview = false; book(); }
    else if (go === 'toggle') { preview = !preview; book(); }
    else if (go === 'prev' || go === 'next') turn(go === 'prev' ? -1 : 1);
    else if (go?.startsWith('remove-')) take(selected,Number(go.slice(7)));
    else if (go?.startsWith('copy-')) detail(dialog.dataset.id!,Number(go.slice(5)));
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
    if (screen === 'book' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  dialog.onclose = () => { dialog.remove(); onClose(); };
  dialog.showModal();
  if (real) book(); else packs();
}
