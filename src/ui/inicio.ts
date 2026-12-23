import type Phaser from 'phaser';
import { byId, catalogue } from '../data/sobres';
import { METER } from '../data/economia';
import { starters } from '../data/trigales';
import { rankFor, species, teamOrder } from '../world/partida';
import { profile, save } from '../world/guardado';
import { face, openAlbum, wrapper } from './album';
import { backupPanel, button, newGamePanel, panel, prepare, restartPanel } from './aventura';
import { coins, meterText, shopPanel } from './tienda';
import './inicio.css';

/** Pantalla principal: seguir jugando en grande, tienda y álbum al lado, y lo demás en Opciones. */
export function homePanel(scene: Phaser.Scene) {
  let page = 'main';
  let redraw = () => {};
  const foil = wrapper(1).replace(/<button[^>]*>/, '<span class="foil">').replace('</button>', '</span>');
  const row = (list: [string, string, string][]) => '<div class="shortcuts">' + list.map(([id, name, info]) => button(id, name + '<small>' + info + '</small>')).join('') + '</div>';

  function main() {
    const p = profile();
    const r = p.run;
    const party = r ? teamOrder(r).map((i) => ({ id: r.team[i].fighter.data.id, shiny: r.team[i].copy.shiny }))
      : p.starter ? [{ id: p.starter.id, shiny: false }] : starters.map((id) => ({ id, shiny: false }));
    const lead = r?.team[r.active].fighter;
    const text = lead ? (r!.fight ? 'Combate a medias' : 'Vuelta en curso') + ' · ' + lead.data.name + ' Nv. ' + lead.level
      : p.starter ? 'Prepara tu equipo y empieza una vuelta' : 'Elige tu primera criatura';
    const owned = Object.keys(p.album.copies).filter((id) => p.album.copies[id].length && byId.has(id));
    const cards = owned.slice(-3).map((id) => face(byId.get(id)!, p.album.copies[id][0], undefined, rankFor(p, id))).join('');
    const tiles = !p.starter ? '' : '<div class="tiles">' +
      button('shop', '<span class="words"><b>Tienda</b><small>Sobres con tus tokens</small></span><span class="art">' + foil + '</span>') +
      button('album', '<span class="words"><b>Álbum</b><small>' + owned.length + ' de ' + catalogue.length + ' especies</small></span><span class="art cards">' + cards + '</span>') + '</div>';
    return {
      title: 'Feraria', style: 'home', hint: p.starter ? coins(p.tokens) : '',
      body: '<div class="play"><div class="party">' + party.map((c) => '<img alt="' + species(c.id).name + '" class="' + (c.shiny ? 'shiny' : '') + '" src="assets/criaturas/' + c.id + '.png">').join('') + '</div>' +
        '<div class="map"><div><h3>Los trigales</h3><p>' + text + '</p>' +
        (p.starter ? '<p class="mythic">Mítica <progress value="' + p.meter + '" max="' + METER.full + '"></progress> ' + meterText(p.meter) + '</p>' : '') + '</div>' +
        button('play', r ? 'Continuar' : p.starter ? 'Empezar vuelta' : 'Elegir inicial') + '</div></div>' + tiles,
      foot: button('dex', 'Enciclopedia') + button('options', 'Opciones'),
    };
  }

  panel(scene, () => {
    const p = profile();
    const foot = button('back', 'Volver');
    if (page === 'options') return { title: 'Opciones', style: 'pause', foot, body: row([
      ['copy', 'Copia de seguridad', 'Guardar o cargar tu partida'],
      ...(p.run ? [['restart', 'Reiniciar vuelta', 'Vuelves al Sendero con tus cartas'] as [string, string, string]] : []),
      ...(p.starter ? [['new', 'Partida nueva', 'Lo borra todo'] as [string, string, string]] : []),
      ['tests', 'Zona de pruebas', 'No toca tu partida'],
    ]) };
    if (page === 'tests') return { title: 'Zona de pruebas', style: 'pause', foot, body: row([
      ['fight', 'Combate', 'Elige las dos criaturas'],
      ['packs', 'Sobres', 'Álbum aparte, sin gastar'],
      ['world', 'Mapa', 'El primer mapa de prueba'],
    ]) };
    return main();
  }, (id, _close, refresh) => {
    redraw = refresh;
    if (id === 'play') return prepare(scene);
    if (id === 'shop') return shopPanel(scene, () => {});
    if (id === 'album') return openAlbum(() => { save(); again(); }, profile());
    if (id === 'packs') return openAlbum(() => {});
    if (id === 'copy') return backupPanel(scene);
    if (id === 'restart') return restartPanel(scene);
    if (id === 'new') return newGamePanel(scene);
    if (id === 'dex') return void scene.scene.start('Dex');
    if (id === 'fight') return void scene.scene.start('Select');
    if (id === 'world') return void scene.scene.start('World', { mapId: 'mapa1' });
    if (id === 'back') {
      if (page === 'main') return;
      const from = page;
      page = page === 'tests' ? 'options' : 'main';
      refresh();
      focus(from);
      return;
    }
    page = id;
    refresh();
  }, 'back');

  const dialog = document.querySelector<HTMLDialogElement>('dialog.adventure')!;
  const focus = (id?: string) => dialog.querySelector<HTMLButtonElement>('[data-go="' + id + '"]:enabled')?.focus({ preventScroll: true });
  /** Al cerrar algo que estaba encima, los tokens y las cartas pueden haber cambiado. */
  function again() {
    if (!dialog.isConnected) return;
    const at = (document.activeElement as HTMLElement)?.dataset.go;
    redraw();
    focus(at);
  }
  scene.events.on('panel-closed', again);
  scene.events.once('shutdown', () => scene.events.off('panel-closed', again));
}
