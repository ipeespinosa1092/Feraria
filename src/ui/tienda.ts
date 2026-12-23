import type Phaser from 'phaser';
import { byId, type Copy } from '../data/sobres';
import { MERCHANT, SHOP } from '../data/economia';
import { buyFrom, buyPack, eventKey, rankFor, shopBlock, species, type RunEvent } from '../world/partida';
import { profile, save } from '../world/guardado';
import { face, flip, stats, wrapper } from './album';
import { playOpening } from './apertura';
import { button, panel, resolveCopies } from './aventura';
import './tienda.css';

const amount = (n: number) => n.toLocaleString('es-ES', { useGrouping: 'always' } as object);
export const tokens = (n: number) => amount(n) + (n === 1 ? ' token' : ' tokens');
export const coins = (n: number) => `<span class="coins"><i></i>${amount(n)}</span>`;

/** El medidor, de décimas a tanto por ciento. */
export const meterText = (tenths: number) => (Math.floor(tenths) / 10).toLocaleString('es-ES') + ' %';

/** Rompe el sobre dibujado y después enseña las cartas. */
function tear(then: () => void) {
  const foil = document.querySelector<HTMLButtonElement>('.adventure .foil');
  if (!foil || foil.disabled) return;
  foil.disabled = true;
  foil.classList.add('torn');
  setTimeout(() => {
    if (!foil.isConnected) return;
    then();
    playOpening(document.querySelector<HTMLElement>('.adventure')!);
  }, 650);
}

/** Tienda del menú de mapas. Las cartas están en el álbum desde que se paga. */
export function shopPanel(scene: Phaser.Scene, done: () => void) {
  const p = profile();
  let chosen = '';
  let cards: Copy[] = [];
  let opened = false;
  let fresh = new Set<string>();
  panel(scene, () => {
    const hint = coins(p.tokens);
    const pack = SHOP.find((s) => s.id === chosen);
    if (!pack) return { title: 'Tienda', style: 'shop', hint, foot: button('back', 'Volver') + 'Las cartas van directas a tu álbum',
      body: '<div class="packs-list">' + SHOP.map((s) => {
        const block = shopBlock(p, s.id);
        return `<button data-go="${s.id}" class="offer ${block ? 'closed' : ''}" data-pack="${s.id}"><b>${s.name}</b><small>${s.locked ?? s.info}</small>${coins(s.price)}</button>`;
      }).join('') + '</div>' };
    const foil = wrapper(1).replace('<b>Individual</b>', '<b>' + pack.name + '</b>').replace('<span>1 carta</span>', '<span>' + pack.cards + (pack.cards > 1 ? ' cartas' : ' carta') + '</span>').replace('data-open', 'data-go');
    if (!cards.length) {
      const block = shopBlock(p, chosen);
      return { title: 'Sobre ' + pack.name.toLowerCase(), style: 'buying', hint,
        body: foil.replace('data-go="1"', 'tabindex="-1" aria-hidden="true"') + '<div class="summary"><h3>' + pack.info + '</h3><p>' + coins(pack.price) + '</p><p>' + (block || 'Te quedarán ' + tokens(p.tokens - pack.price) + '.') + '</p></div>',
        foot: button('list', 'Volver') + button('buy', 'Comprar', !!block) };
    }
    if (!opened) return { title: 'Sobre ' + pack.name.toLowerCase(), style: 'packs', hint, body: foil, foot: 'Toca el sobre para abrirlo' };
    return { title: cards.length > 1 ? 'Tus cartas nuevas' : 'Tu nueva carta', style: 'reveal bought' + (cards.length > 2 ? ' three' : ''), hint,
      body: cards.map((copy, i) => '<button data-go="flip" class="choice">' + face(byId.get(copy.id)!, copy, undefined, rankFor(p, copy.id)) +
        '<small>' + stats(copy) + '</small><b>' + (fresh.has(copy.id) && cards.findIndex((c) => c.id === copy.id) === i ? 'Nueva' : 'Repetida') + '</b></button>').join(''),
      foot: button('flip', 'Girar') + button('ok', 'Continuar') };
  }, (id, close, refresh) => {
    const leave = (next: () => void) => { close(); if (!resolveCopies(scene, next)) next(); };
    if (id === 'back') return leave(done);
    if (id === 'flip') return flip(document.querySelector('.adventure')!);
    if (id === 'ok') return leave(() => shopPanel(scene, done));
    if (cards.length) {
      if (!opened) tear(() => { opened = true; refresh(); });
      return;
    }
    if (id === 'list') chosen = '';
    else if (id === 'buy') {
      const owned = new Set(Object.keys(p.album.copies).filter((key) => p.album.copies[key].length));
      cards = buyPack(p, chosen);
      if (!cards.length) return refresh();
      fresh = new Set(cards.map((c) => c.id).filter((key) => !owned.has(key)));
      save();
    } else chosen = id;
    refresh();
    document.querySelector<HTMLButtonElement>('.adventure [data-go=buy]:enabled')?.focus({ preventScroll: true });
  }, 'back');
}

const goods = [
  ['pocion', 'Poción', 'Recupera el 50 % de los PS'],
  ['revivir', 'Revivir', 'Revive con el 50 % de los PS'],
  ['cura', 'Cura de estados', 'Quita quemado, envenenado, paralizado o dormido'],
  ['sobre', 'Sobre individual', '1 carta. Hay que asegurarla en una hoguera'],
] as const;

/** Mercader del camino. `done` recibe si se lleva un sobre por abrir. */
export function merchantPanel(scene: Phaser.Scene, e: RunEvent, done: () => void) {
  const p = profile();
  panel(scene, () => ({ title: 'Mercader', style: 'shop', hint: coins(p.tokens), foot: button('back', 'Salir') + 'Cada cosa, una vez por vuelta',
    body: '<div class="packs-list goods">' + goods.map(([id, name, info]) => {
      const sold = p.run!.done.includes(eventKey(e) + '/' + id);
      return `<button data-go="${id}" class="offer" ${sold || p.tokens < MERCHANT[id] ? 'disabled' : ''}><b>${name}</b><small>${info}</small>${sold ? '<em>Vendido</em>' : coins(MERCHANT[id])}</button>`;
    }).join('') + '</div>' }),
  (id, close, refresh) => {
    if (id !== 'back') {
      if (!buyFrom(p, e, id as keyof typeof MERCHANT)) return;
      save();
      if (id !== 'sobre') return refresh();
    }
    close();
    done();
  }, 'back');
}

/** Criatura rara: se avisa antes y se puede dejar para luego. */
export function rarePanel(scene: Phaser.Scene, e: RunEvent, level: number, fight: () => void, done: () => void) {
  const c = species(e.species!);
  panel(scene, () => ({ title: '¡Una criatura rara!', style: 'evolving',
    body: '<div class="pair-forms"><img alt="" src="assets/criaturas/' + c.id + '.png"></div><div class="result"><h3>' + c.name + '</h3><p>Nv. ' + level + ' · Rango C</p><p>Tiene toda su vida y una habilidad. Si la vences, suelta un sobre con una carta rara o mejor.</p></div>',
    foot: button('back', 'Ahora no') + button('fight', 'Luchar') }),
  (id, close) => { close(); (id === 'fight' ? fight : done)(); }, 'back');
}

/** Aviso de lo cobrado por las cartas que ya estaban apartadas para vender. */
export function paidPanel(scene: Phaser.Scene, done: () => void) {
  const p = profile();
  const money = p.paid;
  if (!money) return done();
  panel(scene, () => ({ title: 'Cartas vendidas', body: '<div class="summary"><h3>' + coins(money) + '</h3><p>Has cobrado las cartas que tenías apartadas para vender.</p><p>Los tokens se gastan en la tienda.</p></div>', foot: button('ok', 'Continuar') }),
  (_, close) => { p.paid = undefined; save(); close(); done(); }, 'ok');
}
