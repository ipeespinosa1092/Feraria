import { profile, rehearsal } from '../world/guardado';
import { startRun,beginFight,refreshRanks } from '../world/partida';
import { EVENTS, EVENT_SPOTS, type EventKind } from '../data/economia';
import type { Rank } from '../data/abilities';
import { RANK_RULES } from '../data/ranks';
import { rollIVs } from '../data/individuals';
import { createFighter } from '../battle/Battle';
import Phaser from 'phaser';
import { animatedSpecies } from '../ui/CreatureMotion';
import { Button } from '../ui/Button';
import { preloadCreatureSprites } from '../ui/creatureSprites';
import { preloadTypeIcons } from '../ui/TypeChip';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Pantalla de título: nombre del juego y botón "Empezar". */
export class TitleScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private startButton!: Button;

  constructor() {
    super('Title');
  }

  preload(): void {
    preloadCreatureSprites(this);
    preloadTypeIcons(this);
  }

  create(): void {
    // Demostración local independiente del guardado de la aventura.
    const query = new URLSearchParams(location.search);
    const demo = query.get('combate');
    if (rehearsal) {
      const p=profile();
      const allies=demo==='paseo' && query.has('seis') ?
        ['acornet','falkryo','rakkit','chickling','axozap'] : demo==='evolucion' ? ['hopkit','axozap'] : ['falkryo','axozap'];
      startRun(p,'pyrewt',allies.map(id=>({id,iv:rollIVs(),shiny:false})));
      if(demo==='rangos' || query.has('rango')) { // ?rango=C|B|A|S pone así a todo el equipo; sin él, el primer combate sube a C
        const rank=query.get('rango') as Rank | null;
        for(const {copy} of p.run!.team) {
          p.ranks[copy.id]=rank?RANK_RULES.need[rank]??0:235;
          p.album.copies[copy.id]=[copy,...[3,9].map(n=>({...copy,iv:{hp:n,attack:n,defense:n,speed:n}}))];
          if(!p.album.seen.includes(copy.id)) p.album.seen.push(copy.id);
        }
        refreshRanks(p);
      }
      if(demo==='paseo'){
        const r=p.run!;
        r.items={pocion:2,revivir:1,cura:1};
        p.tokens=200;
        // &evento=mercader|cofre|raro lo pone en la zona elegida.
        const kind=query.get('evento') as EventKind | null, zone=query.get('zona') ?? 'Z4';
        if(kind && kind in EVENTS.weights && zone in EVENT_SPOTS) r.events=[{kind,zone,prize:'objetos',species:EVENTS.rares[0]}];
        r.team[0].fighter.hp-=10;
        this.scene.start('Zone',{mapId:'mapa1',zoneId:query.get('zona')});
        return;
      }
      if(demo==='tienda') { // tokens de sobra, cartas repetidas y el medidor a medias
        p.tokens=5000;
        p.meter=340;
        p.paid=45;
        for(const id of ['hopkit','leafis','tidlet']) {
          p.album.copies[id]=[2,9,5].map(n=>({id,iv:{hp:n,attack:n,defense:n,speed:n},shiny:n===5}));
          p.album.seen.push(id);
        }
        this.scene.start('MapMenu');
        return;
      }
      beginFight(p,'Z4/rival',{tipo:'rival', niveles:'8,9'});
      const run=p.run!;
      const lead=run.team[0];
      if (demo==='evolucion') {
        const hare=run.team[1];
        hare.fighter=createFighter(hare.fighter.data,13,hare.copy.iv);
        hare.xp=5000;
        run.active=1;
        run.fight!.foes[0].hp=1;
      } else if (demo==='experiencia') {
        lead.xp=2700;
        lead.fighter=createFighter(lead.fighter.data,11,lead.copy.iv);
        run.fight!.foes[0].hp=1;
      } else if(demo==='rangos' && !query.has('rango')) run.fight!.foes.forEach(f=>f.hp=1);
      else if(demo!=='rangos') lead.fighter.hp=1;
      this.scene.start('Battle',{campaign:true});
      return;
    }
    if (import.meta.env.DEV && (demo === 'cuatro' || demo === 'tres' || demo === 'dos')) {
      const player = query.get('equipo') ?? '';
      const rival = query.get('rival') ?? '';
      this.scene.start('Battle', {
        preview: demo === 'cuatro' ? 9 : demo === 'tres' ? 7 : 5,
        playerId: animatedSpecies.has(player) ? player : 'pyrewt',
        enemyId: animatedSpecies.has(rival) ? rival : 'sheafy',
        previewColor: query.get('color') === '1',
      });
      return;
    }
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.title = this.add
      .text(0, 0, 'Feraria', {
        fontFamily: FONT_FAMILY,
        fontStyle: '700',
        color: COLORS.text,
      })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.startButton = new Button(this, 'Empezar', () => this.scene.start('MapMenu'));

    // Teclado: Enter o Espacio también empiezan.
    this.input.keyboard?.on('keydown-ENTER', () => this.startButton.press());
    this.input.keyboard?.on('keydown-SPACE', () => this.startButton.press());

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  /** Coloca todo según el tamaño actual de la pantalla. */
  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);

    this.title.setFontSize(Math.round(Math.min(width * 0.2, height * 0.16, 140)));
    this.title.setPosition(width / 2, height * 0.42);

    const btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 48, 72));
    const btnW = Math.round(btnH * 3.6);
    this.startButton.resize(btnW, btnH);
    this.startButton.setPosition(width / 2, height * 0.42 + this.title.height / 2 + btnH * 1.2);
  }
}
