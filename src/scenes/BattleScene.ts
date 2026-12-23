import { preloadEntrance, summon } from '../ui/CardEntrance';
import { shadowFrame } from '../ui/estirpe';
import { RANK_RULES } from '../data/ranks';
import { arrive, battleFor, rankFor, evolutionMoves, finishTurn, growth, owesCard, readyToEvolve, reward, switchTo, species, type TurnChoices, type Run } from '../world/partida';
import { profile, save } from '../world/guardado';
import { LEARN_RULES } from '../data/learnsets';
import { evolutions } from '../data/trigales';
import { evolutionPanel, rankPanel, teamPanel, learnPanel, pickReplacement } from '../ui/aventura';
import { Button } from '../ui/Button';
import Phaser from 'phaser';
import { Battle, createFighter, isSpent, usesLeft, type BattleEvent, type Side } from '../battle/Battle';
import { BATTLE_TEXT, BATTLE_UI } from '../data/battleConfig';
import { getBattleback, PLATFORM, type BattlebackData } from '../data/battlebacks';
import { getCreature } from '../data/creatures';
import { EFFECT_ANIMS, MOVE_ANIMS } from '../data/moveAnims';
import { ALL_MOVES, EMERGENCY, isDamaging, type MoveData } from '../data/moves';
import { BattleAnims, preloadBattleAnims, type AnimStage } from '../ui/BattleAnims';
import { addBattleback, preloadBattleback } from '../ui/battlebackImages';
import { spriteKey } from '../ui/creatureSprites';
import { HpPanel } from '../ui/HpPanel';
import { Trigal } from '../ui/Trigal';
import { animatedSpecies, CreatureMotion, motionKey } from '../ui/CreatureMotion';
import { Impactos } from '../ui/Impactos';
import { MoveButton } from '../ui/MoveButton';
import { COLORS, FONT_FAMILY, SPRITE_SIZE, TEXT_RESOLUTION } from '../ui/theme';

export interface BattleData {
  campaign?: boolean;
  preview?: 5 | 7 | 9;
  previewColor?: boolean;
  playerId: string;
  enemyId: string;
  backId?: string; // fondo de combate (si no se dice, el primero de la lista)
}

const SIDES: Side[] = ['player', 'enemy'];
const DEPTH_FX = 5; // animaciones: encima de las criaturas…
const DEPTH_UI = 10; // …y debajo de paneles, mensajes y botones

/** Pantalla de combate uno contra uno. */
export class BattleScene extends Phaser.Scene {
  private centers = { player: { x: 0, y: 0 }, enemy: { x: 0, y: 0 } };
  private motion: Partial<Record<Side, CreatureMotion>> = {};
  private battle!: Battle;
  private change?: Button;
  private ids!: BattleData;
  private effectBox!: Phaser.GameObjects.Graphics;
  private moveStats!: Phaser.GameObjects.Text;
  private effectText!: Phaser.GameObjects.Text;
  private back!: BattlebackData;
  private backImg: Phaser.GameObjects.Sprite | null = null;
  private backFill: Phaser.GameObjects.Sprite | null = null; // relleno de los bordes que sobran
  private backShade!: Phaser.GameObjects.Graphics;
  private shadows!: Record<Side, Phaser.GameObjects.Ellipse>;
  private sprites!: Record<Side, Phaser.GameObjects.Image>;
  private panels!: Record<Side, HpPanel>;
  private moveButtons: MoveButton[] = [];
  private msgBox!: Phaser.GameObjects.Graphics;
  private msgText!: Phaser.GameObjects.Text;
  private msgArrow!: Phaser.GameObjects.Text;
  private infoBox!: Phaser.GameObjects.Graphics;
  private infoText!: Phaser.GameObjects.Text;
  private ui: { panelW: number; effectH: number; margin: number; fs: number } | null = null;
  private selected = 0;
  private turn = 1;
  private shown: Partial<Record<Side, string>> = {}; // especie que se está dibujando en cada lado
  private trigal: Trigal | null = null;
  private impactos!: Impactos;

  private home = { player: { x: 0, y: 0 }, enemy: { x: 0, y: 0 } };
  private spritePx: Record<Side, number> = { player: SPRITE_SIZE, enemy: SPRITE_SIZE };
  private breathe: Partial<Record<Side, Phaser.Tweens.Tween>> = {};
  private fainted = new Set<Side>();
  private choosing = false;
  private tapResolver: (() => void) | null = null;
  private tapReadyAt = 0;
  private fx!: BattleAnims;

  constructor() {
    super('Battle');
  }

  init(data: BattleData): void {
    this.motion = {};
    this.ids = data;
    this.turn = 1;
    this.selected = 0;
    this.ui = null;
    this.back = getBattleback(data.backId);
    this.change = undefined;
    if(data.campaign) {
      this.battle = battleFor(profile().run!);
      this.turn = profile().run!.fight!.turn;
    } else if (data.preview) {
      this.battle = new Battle(species(data.playerId), species(data.enemyId));
      Object.assign(this.battle.player, createFighter(this.battle.player.data, data.preview));
      Object.assign(this.battle.enemy, createFighter(this.battle.enemy.data, data.preview));
      this.selected = 1;
    } else this.battle = new Battle(getCreature(data.playerId), getCreature(data.enemyId));
    this.moveButtons = [];
    this.breathe = {};
    this.fainted = new Set();
    this.choosing = false;
    this.tapResolver = null;
  }

  preload(): void {
    const ids=new Set(SIDES.map(side=>this.battle.fighter(side).data.id));
    // Los relevos entran en la escena actual, sin otra pantalla de carga.
    if (this.ids.campaign) {
      const run = profile().run!;
      for (const { fighter } of run.team) {
        ids.add(fighter.data.id);
        const next = evolutions[fighter.data.id];
        if (next) ids.add(next.into); // puede evolucionar en este combate
      }
      for (const foe of run.fight!.foes) ids.add(foe.data.id);
    }
    for(const id of ids) {
      if(!this.textures.exists(spriteKey(id))) this.load.image(spriteKey(id),'assets/criaturas/'+id+'.png');
      if (animatedSpecies.has(id) && !this.textures.exists(motionKey(id))) {
        this.load.spritesheet(motionKey(id), 'assets/animaciones/'+id+'.png', { frameWidth: SPRITE_SIZE, frameHeight: SPRITE_SIZE });
      }
    }
    preloadEntrance(this,this.battle.player.data.id);
    preloadBattleAnims(this);
    preloadBattleback(this, this.back);
  }

  update(time: number): void {
    this.trigal?.update(time);
    for (const side of SIDES) if (!this.fainted.has(side)) this.motion[side]?.update();
  }

  create(): void {
    this.moveStats = this.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '700',
      color: '#ffe2a0' }).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_UI + 1);
    this.effectBox = this.add.graphics().setDepth(DEPTH_UI);
    this.effectText = this.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600',
      align: 'center', color: '#ffffff' }).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_UI + 1);
    this.backFill = this.back.id === 'trigo' ? null : addBattleback(this, this.back);
    this.backShade = this.add.graphics();
    this.backImg = addBattleback(this, this.back);

    this.trigal = this.back.id === 'trigo' && this.backImg ? new Trigal(this) : null;
    this.shadows = {
      player: this.add.ellipse(0, 0, 10, 10, COLORS.shadow, 0.23),
      enemy: this.add.ellipse(0, 0, 10, 10, COLORS.shadow, 0.23),
    };
    this.sprites = {
      // Los sprites miran a la izquierda: la tuya se voltea para que mire a la rival.
      player: this.add.image(0, 0, spriteKey(this.battle.player.data.id)).setOrigin(0.5, 1).setFlipX(true),
      enemy: this.add.image(0, 0, spriteKey(this.battle.enemy.data.id)).setOrigin(0.5, 1),
    };

    this.panels = { player: this.makePanel('player'), enemy: this.makePanel('enemy') };
    for (const side of SIDES) this.prepareSprite(side);
    this.refreshMoves();
    if (this.ids.campaign) this.input.keyboard?.on('keydown-X', (e:KeyboardEvent) => {if(!e.repeat) this.switchPanel();});

    this.msgBox = this.add.graphics();
    this.msgText = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: '#ffffff', align: 'center' })
      .setOrigin(0.5, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.msgArrow = this.add
      .text(0, 0, '▼', { fontFamily: FONT_FAMILY, color: '#ffffff' })
      .setOrigin(1, 1)
      .setResolution(TEXT_RESOLUTION)
      .setVisible(false);
    this.infoBox = this.add.graphics();
    this.infoText = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.text })
      .setOrigin(0.5, 0.5)
      .setResolution(TEXT_RESOLUTION);

    // Tocar en cualquier sitio (o Enter/Espacio) hace avanzar los mensajes.
    this.input.on('pointerdown', () => this.advance());
    const kb = this.input.keyboard;
    // Mientras eliges: flechas arriba/abajo cambian de ataque y Enter/Espacio lo usa.
    const confirm = (event: KeyboardEvent) => {
      event.preventDefault();
      if (event.repeat) return;
      if (this.choosing) void this.chooseMove(this.selected);
      else this.advance();
    };
    kb?.on('keydown-C', confirm);
    kb?.on('keydown-ENTER', confirm);
    kb?.on('keydown-SPACE', confirm);
    // En una cuadrícula 2×2 las dos flechas del eje alternan entre los dos extremos.
    // Si falta la casilla de destino, la selección se queda donde está.
    const navigate = (step: number) => {
      const next = this.selected ^ step;
      if (this.choosing && this.moveButtons[next]) this.select(next);
    };
    kb?.on('keydown-UP', () => navigate(2));
    kb?.on('keydown-DOWN', () => navigate(2));
    kb?.on('keydown-LEFT', () => navigate(1));
    kb?.on('keydown-RIGHT', () => navigate(1));
    // Teclas 1 a 4: usar ese ataque directamente.
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((k, i) => {
      kb?.on(`keydown-${k}`, () => this.moveButtons[i] && this.chooseMove(i));
      kb?.on(`keydown-NUMPAD_${k}`, () => this.moveButtons[i] && this.chooseMove(i));
    });

    [this.panels.player, this.panels.enemy, this.msgBox, this.msgText, this.msgArrow, this.infoBox, this.infoText, ...this.moveButtons].forEach((o) =>
      o.setDepth(DEPTH_UI),
    );
    this.msgBox.setDepth(DEPTH_UI + 2);
    this.msgText.setDepth(DEPTH_UI + 3);
    this.msgArrow.setDepth(DEPTH_UI + 3);
    this.infoBox.setDepth(DEPTH_UI - 1);
    const stage: AnimStage = {
      center: (side) => {
        const sp = this.sprites[side];
        if (this.motion[side]?.firing) {
          return { x: sp.x + sp.displayWidth * (sp.flipX ? 0.22 : -0.22), y: sp.y - sp.displayHeight * 0.24 };
        }
        return {
          x: sp.x + this.centers[side].x * sp.displayWidth * (sp.flipX ? -1 : 1),
          y: sp.y - this.centers[side].y * sp.displayHeight,
        };
      },
      size: (side) => this.spritePx[side],
    };
    this.fx = new BattleAnims(this, stage, DEPTH_FX);
    this.impactos = new Impactos(this, stage, DEPTH_FX);

    this.setButtonsEnabled(false);
    this.layout();
    const resize = () => this.layout();
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));

    void this.intro(SIDES,this.turn===1);
  }

  private prepareSprite(side: Side): void {
    const id = this.battle.fighter(side).data.id;
    this.shown[side] = id;
    const animated = this.textures.exists(motionKey(id));
    const key = animated ? motionKey(id) : spriteKey(id);
    const dark = side === 'enemy' && (this.ids.campaign ? profile().run!.fight!.kind === 'jefe'
      : this.ids.preview && !this.ids.previewColor && id === 'creddie');
    const sprite = this.sprites[side];
    sprite.setTexture(dark ? shadowFrame(this, key) : key, animated ? 0 : undefined).setAlpha(1).clearTint();
    sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.centers[side] = bodyCenter(sprite);
    this.motion[side] = animated ? new CreatureMotion(sprite, id, side === 'enemy' ? 840 : 0) : undefined;
  }

  private refreshMoves(): void {
    this.moveButtons.forEach(button => button.destroy());
    const me = this.battle.player;
    this.moveButtons = isSpent(me)
      ? [new MoveButton(this, EMERGENCY, EMERGENCY.uses, () => this.tapMove(0)).setDepth(DEPTH_UI)]
      : me.moves.map((move, i) => new MoveButton(this, move, usesLeft(me, move), () => this.tapMove(i)).setDepth(DEPTH_UI));
    if (this.ids.campaign) {
      const run = profile().run!;
      const canChange = run.team.some((m,i) => i !== run.active && m.fighter.hp > 0);
      if (canChange && !this.change) this.change = new Button(this,'X · Cambiar',()=>this.switchPanel()).setDepth(DEPTH_UI);
      if (!canChange) {
        this.change?.destroy();
        this.change = undefined;
      }
    }
  }

  private get faction() {
    return !!this.ids.campaign && ['orden','jefe'].includes(profile().run?.fight?.kind??'');
  }

  private makePanel(side: Side): HpPanel {
    const f = this.battle.fighter(side);
    const panel = new HpPanel(this, this.displayName(side), f.data.type, f.level, f.hp, f.maxHp, side === 'player', side==='enemy' && this.faction);
    if (f.status) panel.setStatus(f.status);
    if (side === 'enemy' && f.rank && f.rank !== 'D') panel.setRank(f.rank);
    if (side === 'player' && this.ids.campaign) {
      const run = profile().run!;
      panel.setExperience(run.team[run.active].xp);
      panel.setRank(f.rank ?? 'D');
    }
    return panel.setDepth(DEPTH_UI);
  }

  /** Nombre en los mensajes. Si las dos son la misma criatura, a la rival se le añade "rival". */
  private displayName(side: Side): string {
    const name = this.battle.fighter(side).data.name;
    const same = this.battle.player.data.id === this.battle.enemy.data.id;
    return side === 'enemy' && same ? `${name} rival` : name;
  }

  // ---------- Flujo del combate ----------

  private async intro(incoming: Side[], opening=false): Promise<void> {
    this.setMessage('');
    const { width } = this.scale;
    for (const side of incoming) {
      this.sprites[side].x = side === 'player' ? -this.spritePx.player : width + this.spritePx.enemy;
      this.shadows[side].setAlpha(1);
    }
    const cast=opening && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(cast) this.panels.player.setVisible(false);
    await Promise.all(
      incoming.map((side) =>
        cast && side==='player'
        ? summon(this,this.battle.player.data,this.sprites.player,this.shadows.player,
          ()=>({...this.home.player,size:this.spritePx.player}))
        : this.tweenPromise({
          targets: this.sprites[side],
          x: this.home[side].x,
          duration: BATTLE_UI.entranceMs,
          ease: 'Cubic.easeOut',
        }),
      ),
    );
    incoming.forEach((s) => this.startBreathing(s));
    const entry = this.ids.campaign ? arrive(profile().run!, this.battle) : this.battle.enter();
    if (this.ids.campaign) save();
    for (const [i, ev] of entry.entries()) await this.playEvent(ev, entry[i + 1]);
    if(this.ids.campaign && profile().run!.fight!.switching) {
      profile().run!.fight!.switching=false;
      await this.resolveTurn(this.battle.afterSwitch());
      return;
    }
    this.askForMove();
  }

  private askForMove(): void {
    this.panels.player.setVisible(true);
    this.panels.enemy.setVisible(true);
    this.choosing = true;
    this.setMessage('');
    this.updateUses();
    this.setButtonsEnabled(true);
    this.select(this.selected);
  }

  /** Pone al día los usos que quedan. Si no queda ninguno, solo se ofrece el golpe de emergencia. */
  private updateUses(): void {
    const me = this.battle.player;
    if (isSpent(me) && !this.moveButtons[0].move.typeless) {
      this.selected = 0;
      this.refreshMoves();
      this.layout([]);
    }
    for (const b of this.moveButtons) b.setUses(this.usesOf(b.move));
  }

  private usesOf(move: MoveData): number {
    return move.typeless ? move.uses : usesLeft(this.battle.player, move);
  }

  /** Primer toque en un ataque: lo resalta (y enseña su potencia y precisión). Segundo toque: lo usa. */
  private tapMove(index: number): void {
    if (!this.choosing) return;
    if (index === this.selected) void this.chooseMove(index);
    else this.select(index);
  }

  private select(index: number): void {
    const n = this.moveButtons.length;
    if (n === 0) return;
    this.selected = (index + n) % n;
    this.moveButtons.forEach((b, i) => b.setSelected(i === this.selected));
    this.layoutMessage();
  }

  private async chooseMove(index: number): Promise<void> {
    if (!this.choosing || !this.moveButtons[index]) return;
    if (!this.usesOf(this.moveButtons[index].move)) return this.select(index); // sin usos: solo se marca
    this.choosing = false;
    this.setButtonsEnabled(false);
    const events = this.battle.playTurn(index);
    await this.resolveTurn(events);
  }

  private switchPanel(): void {
    if(!this.choosing || !this.change) return;
    teamPanel(this,()=>{},i=>{
      const r=profile().run!;
      if(!switchTo(r,i)) return;
      r.fight!.switching=true;
      save();
      void this.relay(['player']);
    });
  }

  /** Conserva el terreno, los efectos y la animación del combatiente que sigue en pie. */
  private async relay(incoming: Side[]): Promise<void> {
    this.choosing = false;
    this.setButtonsEnabled(false);
    this.setMessage('');
    const run = profile().run!;
    this.battle = battleFor(run);
    this.turn = run.fight!.turn;
    for (const side of incoming) {
      this.fainted.delete(side);
      this.breathe[side]?.stop();
      delete this.breathe[side];
      this.prepareSprite(side);
    }
    if (!incoming.includes('player') && this.shown.player !== this.battle.player.data.id) this.prepareSprite('player'); // ha evolucionado
    // Al vencer a un rival, el jugador puede haber subido de nivel o aprendido un ataque.
    for (const side of SIDES) {
      if (side === 'player' || incoming.includes(side)) {
        this.panels[side].destroy();
        this.panels[side] = this.makePanel(side);
      }
      this.panels[side].setVisible(true);
    }
    this.selected = 0;
    this.refreshMoves();
    this.setButtonsEnabled(false);
    this.layout(incoming);
    await this.intro(incoming);
  }

  /** Aprende los ataques nuevos. Si ya lleva cuatro, el jugador elige cuál olvidar. */
  private async learn(name: string, moves: MoveData[], learned: MoveData[]): Promise<void> {
    for (const move of learned) {
      if (moves.some(m => m.id === move.id)) continue;
      if (moves.length < LEARN_RULES.maxKnown) {
        moves.push(move);
        await this.say('¡'+name+' ha aprendido '+move.name+'!');
        continue;
      }
      await this.wait(1); // La tecla que cerró el aviso no debe seleccionar un botón.
      const index = await learnPanel(this,name,moves,move);
      if (index === null) continue;
      const forgotten = moves[index];
      moves[index] = move;
      await this.say(name+' olvida '+forgotten.name+' y aprende '+move.name+'.');
    }
  }

  private async postTurn(run: Run): Promise<TurnChoices> {
    const choices: TurnChoices = {};
    if (!this.battle.isOver) return choices;
    if (this.battle.winner === 'player') {
      const gains = choices.gains = growth(run.team, run.active, reward(this.battle.enemy, run.fight!.kind));
      const lead = run.team[run.active];
      const active = gains[run.active];
      const maxed = rankFor(profile(), lead.fighter.data.id) === 'S';
      this.showRecipient('player');
      this.setMessage(lead.fighter.data.name+' gana '+points(active.amount)+' EXP'+(maxed ? '.' : ' y '+RANK_RULES.win[run.fight!.kind]+' puntos de rango.') + (run.team.length > 1 ? ' Cada compañero, '+points(gains.find(g => g !== active)!.amount)+' EXP.' : ''));
      await this.panels.player.awardXp(lead.xp,active.xp);
      await this.waitTap();
      const upgrades = gains.flatMap((g,i) => g.level > run.team[i].fighter.level ?
        [run.team[i].fighter.data.name+' · Nv. '+g.level] : []);
      for (let i=0; i<upgrades.length; i+=2) await this.say('¡Subida de nivel! '+upgrades.slice(i,i+2).join('   /   '));
      for (const [i,g] of gains.entries()) {
        const name = run.team[i].fighter.data.name;
        await this.learn(name, g.moves, g.learned);
      }
      for (const i of readyToEvolve(run, gains)) {
        const { copy, fighter } = run.team[i];
        const g = gains[i];
        this.setMessage('');
        await this.wait(1);
        const note = owesCard(profile(), copy) ? 'Carta nueva. Asegúrala en una hoguera o al completar el mapa.' : 'Luchará así hasta el final de esta vuelta.';
        if (!await evolutionPanel(this, copy, g.level, note, g.moves)) {
          (choices.later ??= []).push(i);
          continue;
        }
        (choices.evolve ??= []).push(i);
        const { into } = evolutions[fighter.data.id];
        await this.learn(species(into).name, g.moves, evolutionMoves(fighter.data.id, g.level));
      }
    }
    if (this.battle.player.hp <= 0 && run.team.some((m,i) => i !== run.active && m.fighter.hp > 0)) {
      this.setMessage('');
      run.team[run.active].fighter = this.battle.player;
      await this.wait(1);
      choices.replacement = await pickReplacement(this,run);
    }
    return choices;
  }

  private async resolveTurn(events: BattleEvent[]): Promise<void> {
    for (let i = 0; i < events.length; i++) await this.playEvent(events[i], events[i + 1]);

    if(this.ids.campaign) {
      const p=profile();
      const choices = await this.postTurn(p.run!);
      const result=finishTurn(p,this.battle,events,choices);
      save();
      if(result==='relay') { await this.relay([...this.fainted]); return; }
      if(result!=='turn') {
        this.setMessage('');
        await this.wait(1);
        rankPanel(this,()=>result==='map' ? this.scene.start('Zone',{mapId:'mapa1'}) : this.scene.start('MapMenu'));
        return;
      }
    }
    if (this.battle.isOver) {
      if (this.ids.preview) { this.scene.start('MapMenu'); return; }
      const winner = this.battle.winner ?? 'enemy';
      this.scene.start('Result', {
        playerWon: winner === 'player',
        winnerId: this.battle.fighter(winner).data.id,
        playerId: this.ids.playerId,
        enemyId: this.ids.enemyId,
        backId: this.back.id,
      });
    } else {
      this.turn++;
      this.askForMove();
    }
  }

  private async playEvent(ev: BattleEvent, next?: BattleEvent): Promise<void> {
    // Mientras se resuelve cada acción mostramos solo a quien recibe su efecto.
    if (ev.kind === 'use') {
      const self = !isDamaging(ev.move) && (ev.move.heal || ev.move.stats?.[0]?.target === 'self');
      this.showRecipient(self ? ev.side : ev.side === 'player' ? 'enemy' : 'player');
    } else if ('side' in ev && ev.kind !== 'miss' && ev.kind !== 'fail' && ev.kind !== 'ability') {
      this.showRecipient(ev.side);
    }
    switch (ev.kind) {
      case 'use':
        this.setMessage(`¡${this.displayName(ev.side)} usa ${ev.move.name}!`);
        const cast = this.motion[ev.side];
        if (cast) {
          cast.setPhase('windup', ev.move.id);
          if (ev.move.id === 'brasa') await this.wait(300);
          else await this.lunge(ev.side);
          cast.setPhase('release', ev.move.id);
        } else await this.lunge(ev.side);
        // La animación solo se ve si el ataque acierta.
        if (next?.kind !== 'miss') {
          const custom = this.impactos.attack(ev.move.id, ev.side);
          const anim = moveAnimFor(ev.move);
          if (custom) await custom;
          else if (anim) await this.fx.play(anim, ev.side);
        }
        if (cast) {
          if (next?.kind === 'miss') await this.wait(300);
          cast.setPhase('idle');
        }
        break;
      case 'miss':
        await this.wait(250);
        await this.say('¡Ha fallado!');
        break;
      case 'damage':
        this.impactos.damage(ev.side, ev.amount, ev.crit);
        await Promise.all([this.hit(ev.side), this.panels[ev.side].animateTo(ev.hpAfter)]);
        if (ev.crit) await this.say(BATTLE_TEXT.crit);
        if (!ev.last) break; // varios golpes: el mensaje de eficacia sale solo tras el último
        if (ev.effect === 'strong') await this.say('¡Es muy eficaz!');
        else if (ev.effect === 'weak') await this.say('No es muy eficaz…');
        else if (!ev.crit) await this.waitTap();
        break;
      case 'hits':
        if (ev.count > 1) await this.say(fill(BATTLE_TEXT.hits, { x: String(ev.count) }));
        break;
      case 'hp':
        if (ev.reason === 'burn' || ev.reason === 'poison') await this.fx.play(EFFECT_ANIMS[ev.reason], ev.side);
        if (ev.amount < 0) await Promise.all([this.hit(ev.side), this.panels[ev.side].animateTo(ev.hpAfter)]);
        else await Promise.all([this.panels[ev.side].animateTo(ev.hpAfter), this.fx.play(EFFECT_ANIMS.heal, ev.side)]);
        if (ev.reason !== 'ability') await this.say(fill(BATTLE_TEXT.hp[ev.reason], { n: this.displayName(ev.side) }));
        break;
      case 'stat': {
        const statName = BATTLE_TEXT.statNames[ev.stat];
        const vars = { n: this.displayName(ev.side), s: statName, S: statName[0].toUpperCase() + statName.slice(1) };
        let text: string;
        if (ev.blocked) text = ev.change > 0 ? BATTLE_TEXT.statMaxed : BATTLE_TEXT.statMinned;
        else if (ev.change > 0) text = ev.change >= 2 ? BATTLE_TEXT.statUpMuch : BATTLE_TEXT.statUp;
        else text = ev.change <= -2 ? BATTLE_TEXT.statDownMuch : BATTLE_TEXT.statDown;
        this.setMessage(fill(text, vars));
        if (!ev.blocked) {
          await Promise.all([
            this.statBump(ev.side, ev.change > 0),
            this.fx.play(ev.change > 0 ? EFFECT_ANIMS.statUp : EFFECT_ANIMS.statDown, ev.side),
          ]);
        }
        await this.waitTap();
        break;
      }
      case 'status':
        this.panels[ev.side].setStatus(ev.status);
        this.setMessage('');
        await this.fx.play(EFFECT_ANIMS[ev.status], ev.side);
        await this.say(fill(BATTLE_TEXT.statusGot[ev.status], { n: this.displayName(ev.side) }));
        break;
      case 'cant':
        await this.fx.play(EFFECT_ANIMS[ev.reason], ev.side);
        await this.say(
          fill(ev.reason === 'sleep' ? BATTLE_TEXT.cantSleep : BATTLE_TEXT.cantParalysis, { n: this.displayName(ev.side) }),
        );
        break;
      case 'wake':
        this.panels[ev.side].setStatus(null);
        await this.say(fill(BATTLE_TEXT.wake, { n: this.displayName(ev.side) }));
        break;
      case 'ability':
        await this.announce(ev.side, ev.ability.name);
        break;
      case 'fail':
        await this.wait(250);
        await this.say(BATTLE_TEXT.fail);
        break;
      case 'faint':
        this.setMessage(`¡${this.displayName(ev.side)} se ha debilitado!`);
        await this.faint(ev.side);
        await this.waitTap();
        break;
    }
  }

  // ---------- Mensajes ----------

  /** Rótulo corto sobre la criatura cuando actúa una habilidad. Se va solo, sin tocar. */
  private async announce(side: Side, name: string): Promise<void> {
    const sprite = this.sprites[side];
    const { width, height } = this.scale;
    const fs = Math.round(Phaser.Math.Clamp(height * 0.04, 14, 28));
    const text = this.add.text(0, 0, name, { fontFamily: FONT_FAMILY, fontStyle: '700', fontSize: fs, color: '#ffffff' })
      .setOrigin(0.5).setResolution(TEXT_RESOLUTION);
    const w = text.width + fs * 1.6;
    const h = fs * 1.9;
    const box = this.add.graphics().fillStyle(0x101c25, 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2)
      .lineStyle(2, 0xffe2a0).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    const x = Phaser.Math.Clamp(sprite.x, w / 2 + 8, width - w / 2 - 8);
    const y = Math.max(h, this.home[side].y - this.spritePx[side] * 0.72);
    const label = this.add.container(x, y + 10, [box, text]).setDepth(DEPTH_UI + 2).setAlpha(0);
    await this.tweenPromise({ targets: label, y, alpha: 1, duration: 160 });
    await this.wait(620);
    this.tweens.add({ targets: label, y: y - 10, alpha: 0, duration: 260, onComplete: () => label.destroy() });
  }

  private showRecipient(side: Side): void {
    for (const s of SIDES) this.panels[s].setVisible(s === side);
    this.layoutMessage();
  }

  private setMessage(text: string): void {
    this.msgText.setText(text);
    this.msgArrow.setVisible(false);
    this.layoutMessage();
  }

  /** Muestra un mensaje y espera a que se toque la pantalla. */
  private say(text: string): Promise<void> {
    this.setMessage(text);
    return this.waitTap();
  }

  private waitTap(): Promise<void> {
    this.msgArrow.setVisible(true);
    this.tapReadyAt = this.time.now + 180; // evita que un toque doble se salte mensajes
    return new Promise((resolve) => {
      this.tapResolver = () => {
        this.msgArrow.setVisible(false);
        resolve();
      };
    });
  }

  private advance(): void {
    if (!this.tapResolver || this.time.now < this.tapReadyAt) return;
    const r = this.tapResolver;
    this.tapResolver = null;
    r();
  }

  private setButtonsEnabled(on: boolean): void {
    this.moveButtons.forEach((b) => b.setEnabled(on));
    this.layoutMessage(); // los botones solo se ven mientras eliges; si no, el mensaje ocupa la franja
  }

  // ---------- Animaciones ----------

  private tweenPromise(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  private baseScale(side: Side): number {
    return this.spritePx[side] / SPRITE_SIZE;
  }

  /** Respiración: ligero estiramiento vertical continuo. */
  private startBreathing(side: Side): void {
    this.breathe[side]?.stop();
    if (this.fainted.has(side)) return;
    const s = this.sprites[side];
    s.setScale(this.baseScale(side));
    this.breathe[side] = this.tweens.add({
      targets: s,
      scaleY: this.baseScale(side) * BATTLE_UI.breatheScaleY,
      duration: BATTLE_UI.breatheMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      delay: side === 'enemy' ? BATTLE_UI.breatheMs / 2 : 0, // que no respiren a la vez
    });
  }

  /** La que ataca hace un pequeño embiste hacia la rival. */
  private async lunge(side: Side): Promise<void> {
    const dir = side === 'player' ? 1 : -1;
    const s = this.sprites[side];
    await this.tweenPromise({
      targets: s,
      x: this.home[side].x + dir * this.spritePx[side] * 0.18,
      y: this.home[side].y + (side === 'player' ? -1 : 1) * this.spritePx[side] * 0.06,
      duration: BATTLE_UI.lungeMs,
      ease: 'Quad.easeOut',
      yoyo: true,
    });
    this.snapHome(side);
  }

  /** Cambio de estadística: pequeño salto si sube, agachada si baja. */
  private async statBump(side: Side, up: boolean): Promise<void> {
    const s = this.sprites[side];
    await this.tweenPromise({
      targets: s,
      y: this.home[side].y + (up ? -1 : 1) * this.spritePx[side] * 0.08,
      duration: BATTLE_UI.statBumpMs,
      ease: 'Quad.easeOut',
      yoyo: true,
      repeat: 1,
    });
    this.snapHome(side);
  }

  /** La que recibe tiembla y parpadea en blanco. */
  private async hit(side: Side): Promise<void> {
    const s = this.sprites[side];
    const flashes = this.flash(s);
    const amp = Math.max(4, this.spritePx[side] * 0.05);
    await this.tweenPromise({
      targets: s,
      x: this.home[side].x + amp,
      duration: BATTLE_UI.shakeMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: BATTLE_UI.shakeTimes,
    });
    await flashes;
    this.snapHome(side);
  }

  private flash(s: Phaser.GameObjects.Image): Promise<void> {
    return new Promise((resolve) => {
      let n = 0;
      const total = BATTLE_UI.flashTimes * 2;
      this.time.addEvent({
        delay: 70,
        repeat: total - 1,
        callback: () => {
          n++;
          if (n % 2 === 1) s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
          else s.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
          if (n >= total) resolve();
        },
      });
    });
  }

  /** KO: se hunde hacia abajo y se desvanece. */
  private async faint(side: Side): Promise<void> {
    this.fainted.add(side);
    this.breathe[side]?.stop();
    const s = this.sprites[side];
    s.setScale(this.baseScale(side));
    if(side==='enemy' && this.ids.campaign && profile().run!.fight!.kind === 'jefe') {
      s.setTexture(spriteKey(this.battle.enemy.data.id));
      for(let i=0;i<24;i++) {
        const a=i*Math.PI/12;
        const radius=this.spritePx.enemy;
        const puff=this.add.circle(s.x+Math.cos(a)*radius*.18,s.y-radius*.42+Math.sin(a)*radius*.22,
          radius*.08,i%4===0?0xe6f0ff:0,0.85).setDepth(DEPTH_FX);
        this.tweens.add({targets:puff,x:puff.x+Math.cos(a)*radius*.42,y:puff.y-radius*(.2+i%5*.1),
          scale:1.55,alpha:0,duration:760,onComplete:()=>puff.destroy()});
      }
      await this.tweenPromise({targets:s,alpha:1,duration:1050});
      return;
    }
    this.tweens.add({ targets: this.shadows[side], alpha: 0, duration: BATTLE_UI.faintMs });
    await this.tweenPromise({
      targets: s,
      y: this.home[side].y + this.spritePx[side] * 0.5,
      alpha: 0,
      duration: BATTLE_UI.faintMs,
      ease: 'Quad.easeIn',
    });
  }

  private snapHome(side: Side): void {
    if (this.fainted.has(side)) return;
    this.sprites[side].setPosition(this.home[side].x, this.home[side].y);
  }

  // ---------- Colocación según el tamaño de pantalla ----------
  //
  private layout(placing: Side[] = SIDES): void {
    const { width: w, height } = this.scale;
    const h = height;
    const margin = Math.round(Phaser.Math.Clamp(h * 0.024, 6, 21));
    const gap = Math.max(4, Math.round(h * 0.014));
    const panelW = Math.round(Math.min(w * 0.35, Math.max(176, w * 0.25), 390));
    const panelH = Math.round(Phaser.Math.Clamp(h * 0.16, 50, 106));
    const effectH = Math.round(Phaser.Math.Clamp(h * 0.083, 34, 76));
    const img = this.backImg;
    const fw = img ? img.frame.realWidth : 320;
    const fh = img ? img.frame.realHeight : 240;
    const s = Math.min(w / fw, h / fh);
    const dw = this.trigal ? w : fw * s;
    const dh = this.trigal ? h * 1.13 : fh * s;
    const ox = Math.round((w - dw) / 2);
    const oy = Math.round(this.trigal ? h - dh : (h - dh) / 2);
    img?.setDisplaySize(dw, dh).setPosition(ox, oy);
    this.trigal?.resize(w, h, oy + dh * 0.467);
    if (this.backFill) {
      const sf = Math.max(w / fw, h / fh) * 1.1;
      this.backFill.setScale(sf).setPosition((w - fw * sf) / 2, (h - fh * sf) / 2);
    }
    this.backShade.clear();
    this.backShade.fillStyle(COLORS.shadow, 0.65);
    this.backShade.fillRect(0, 0, w, h);
    // Sombra suave en los bordes del fondo para que no quede un corte seco.
    this.backShade.fillStyle(COLORS.shadow, 0.25);
    this.backShade.fillRect(ox - 4, oy - 4, dw + 8, dh + 8);

    // Las criaturas, de pie en el centro de sus círculos claros.
    const platE = this.trigal ? { x: w * 0.735, y: oy + dh * 0.605 } : { x: ox + PLATFORM.enemy.x * dw, y: oy + PLATFORM.enemy.y * dh };
    const platP = this.trigal ? { x: w * 0.276, y: oy + dh * 0.807 } : { x: ox + PLATFORM.player.x * dw, y: oy + PLATFORM.player.y * dh };
    const playerH = Math.round(panelH * 1.04);
    this.panels.enemy.layout(panelW, panelH);
    this.panels.player.layout(panelW, playerH);
    this.panels.enemy.setPosition(w - margin - panelW / 2, margin + panelH / 2);
    this.panels.player.setPosition(margin + panelW / 2, h - margin - playerH / 2);
    const enemyTarget = this.trigal ? h * 0.32 : dh * 0.24;
    const enemyMax = Math.min(platE.y - panelH - margin - gap, w * 0.275);
    const enemyPx = pixelSize(Math.min(enemyTarget, enemyMax), enemyMax);
    platP.y = Math.min(platP.y, h - margin - playerH - gap);
    const playerMax = Math.min(platP.y - margin, w * 0.37);
    const playerPx = pixelSize(Math.min(this.trigal ? h * 0.42 : dh * 0.33, enemyPx * 1.5, playerMax), playerMax);
    this.spritePx = { player: playerPx, enemy: enemyPx };

    this.home.enemy = { x: Math.round(platE.x), y: Math.round(platE.y) };
    this.home.player = { x: Math.round(platP.x), y: Math.round(platP.y) };

    // El terreno fija los pies del rival. El menú se ajusta al hueco inferior.
    const cols = Math.min(2, Math.max(1, this.moveButtons.length));
    const rows = Math.ceil(this.moveButtons.length / cols);
    const space = Math.max(3, Math.round(h * 0.009));
    const bottom = h - margin - effectH - space;
    const room = bottom - platE.y - h * 0.026;
    const btnH = Math.floor(Math.min(Math.max(36, h * 0.087), (room - (rows - 1) * space) / rows, 66));
    const btnW = Math.round(Math.min(w * 0.205, 238));
    const menuW = cols * btnW + (cols - 1) * space;
    const left = w - margin - menuW;
    const cx = left + menuW / 2;
    MoveButton.layoutGroup(this.moveButtons, btnW, btnH);
    this.moveButtons.forEach((b, i) => {
      const row = rows - 1 - Math.floor(i / cols);
      b.setPosition(left + btnW / 2 + i % cols * (btnW + space), bottom - btnH / 2 - row * (btnH + space));
    });
    this.effectBox.clear().fillStyle(0x101c25, 0.92)
      .fillRoundedRect(left, h - margin - effectH, menuW, effectH, Math.min(16, effectH / 3));
    this.effectBox.setData('w', menuW - gap * 2);
    this.moveStats.setPosition(cx, h - margin - effectH * 0.72)
      .setFontSize(Math.round(Phaser.Math.Clamp(h * 0.027, 11, 20)));
    this.effectText.setPosition(cx, h - margin - effectH * 0.30)
      .setFontSize(Math.round(Phaser.Math.Clamp(h * 0.023, 10, 18)))
      .setWordWrapWidth(menuW - gap * 2);
    this.ui = { panelW, effectH, margin, fs: Math.round(Phaser.Math.Clamp(h * 0.044, 14, 28)) };
    this.layoutMessage();

    for (const side of placing) {
      const sp = this.sprites[side];
      sp.setScale(this.baseScale(side));
      if (!this.fainted.has(side)) sp.setPosition(this.home[side].x, this.home[side].y);
      this.shadows[side]
        .setSize(this.spritePx[side] * 0.7, this.spritePx[side] * 0.12)
        .setPosition(this.home[side].x, this.home[side].y - this.spritePx[side] * 0.03);
      if (this.breathe[side]) this.startBreathing(side);
    }
  }

  private layoutMessage(): void {
    if (!this.ui) return;
    const { panelW, effectH, margin, fs } = this.ui;
    const { width: w, height: h } = this.scale;
    const show = !this.choosing && !!this.msgText.text;
    this.change?.resize(Math.min(w*0.18,fs*6),Math.max(32,fs*1.9)).setPosition(w/2,margin+fs).setVisible(this.choosing);
    this.moveButtons.forEach(btn => btn.setVisible(this.choosing));
    const move = this.moveButtons[this.selected]?.move;
    const effect = move && (move.status || move.stats?.length || move.heal || move.drain || move.recoil ||
      move.priority || move.highCrit || move.hits) ? move.description : '';
    const visible = this.choosing && !!move;
    this.effectBox.setVisible(visible);
    const uses = !move || move.typeless ? '' : '  ·  ' + (this.usesOf(move) ? 'Usos ' + this.usesOf(move) + '/' + move.uses : 'Sin usos');
    this.moveStats.setVisible(visible).setText(move ? 'Pot. ' + (move.power || '—') + '  ·  Prec. ' + move.accuracy + '%' + uses : '');
    this.moveStats.setScale(Math.min(1, (this.effectBox.getData('w') ?? w) / Math.max(1, this.moveStats.width)));
    this.moveStats.y = h - margin - effectH * (effect ? 0.72 : 0.5);
    this.effectText.setVisible(visible && !!effect).setText(effect.replace(/^.*?\. (?=\S)/, ''));
    this.effectText.setScale(Math.min(1, (effectH * 0.54) / Math.max(1, this.effectText.height)));
    this.tweens.killTweensOf(this.msgArrow);
    this.infoText.setText((this.faction?'La Estirpe':this.back.name) + '   ·   Turno ' + this.turn)
      .setColor(this.faction?'#e6f0ff':'#fff4d2').setFontSize(Math.round(fs * 0.84));
    const pw = this.infoText.width + 2 * fs;
    const ph = fs * 2;
    this.infoBox.clear().fillStyle(this.faction?0:0x192638, 0.93).fillRoundedRect(margin, margin, pw, ph, ph / 2);
    this.infoText.setPosition(margin + pw / 2, margin + ph / 2);
    this.msgBox.clear();
    this.msgText.setVisible(show);
    if (!show) {
      this.msgArrow.setVisible(false);
      return;
    }
    const left = this.panels.player.visible ? panelW + margin * 2 : margin;
    const width = w - left - margin;
    const height = this.panels.player.height;
    const top = h - height - 2 * margin;
    this.msgBox.fillStyle(this.faction?0:0x101c25, 0.93).fillRoundedRect(left, top + margin, width, height, 14);
    if(this.faction) this.msgBox.lineStyle(2,0xe6f0ff).strokeRoundedRect(left,top+margin,width,height,14);
    this.msgText.setFontSize(fs).setWordWrapWidth(width - fs * 3)
      .setPosition(left + width / 2, (h + top) / 2);
    this.msgText.setScale(Math.min(1, (height - 6) / this.msgText.height));
    this.msgArrow.setColor('#ffdb88').setFontSize(Math.round(fs * 0.8)).setPosition(w - margin - fs * 0.5, h - margin - 6);
    this.tweens.add({ targets: this.msgArrow, y: '+=4', duration: 450, yoyo: true, repeat: -1 });
  }
}

/**
 * Tamaño en pantalla de una criatura (sprites de SPRITE_SIZE px). Si está cerca de un múltiplo entero
 * (2×, 3×…) se usa ese, para que los píxeles salgan todos iguales; si no, el tamaño justo
 * (los píxeles se amplían sin difuminar). Nunca pasa de `max`.
 */
function pixelSize(px: number, max: number): number {
  const k = Math.round(px / SPRITE_SIZE);
  if (k >= 1 && k * SPRITE_SIZE <= max && Math.abs(k * SPRITE_SIZE - px) <= px * 0.12) return k * SPRITE_SIZE;
  return Math.max(32, Math.round(Math.min(px, max)));
}

/**
 * Animación de un ataque. Si es un ataque nuevo de la tabla y aún no tiene la suya,
 * usa la de otro ataque de su mismo tipo (y que también haga daño o no, como él).
 */
function moveAnimFor(move: MoveData) {
  if (MOVE_ANIMS[move.id]) return MOVE_ANIMS[move.id];
  const twin = ALL_MOVES.find((m) => m.type === move.type && isDamaging(m) === isDamaging(move) && MOVE_ANIMS[m.id]);
  return twin ? MOVE_ANIMS[twin.id] : undefined;
}

/** Número con punto de millar: 1.040. */
const points = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/** Rellena los huecos {n}, {s}… de un texto. */
function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}

/** Centro de la silueta respecto a los pies, sin contar el margen transparente del dibujo. */
function bodyCenter(sprite: Phaser.GameObjects.Image) {
  const { source, cutX, cutY, cutWidth: w, cutHeight: h } = sprite.frame;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source.image as CanvasImageSource, cutX, cutY, w, h, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  let left = w, right = -1, top = h, bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (pixels[4 * (y * w + x) + 3] < 32) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { x: (left + right + 1) / (2 * w) - 0.5, y: 1 - (top + bottom + 1) / (2 * h) };
}
