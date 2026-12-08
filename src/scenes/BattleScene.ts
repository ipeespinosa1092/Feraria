import Phaser from 'phaser';
import { Battle, type BattleEvent, type Side } from '../battle/Battle';
import { BATTLE_TEXT, BATTLE_UI } from '../data/battleConfig';
import { getBattleback, PLATFORM, type BattlebackData } from '../data/battlebacks';
import { getCreature } from '../data/creatures';
import { EFFECT_ANIMS, MOVE_ANIMS } from '../data/moveAnims';
import { ALL_MOVES, isDamaging, type MoveData } from '../data/moves';
import { BattleAnims, preloadBattleAnims } from '../ui/BattleAnims';
import { addBattleback, preloadBattleback } from '../ui/battlebackImages';
import { spriteKey } from '../ui/creatureSprites';
import { HpPanel } from '../ui/HpPanel';
import { MoveButton, moveInfoLine } from '../ui/MoveButton';
import { COLORS, FONT_FAMILY, SPRITE_SIZE, TEXT_RESOLUTION } from '../ui/theme';

export interface BattleData {
  playerId: string;
  enemyId: string;
  backId?: string; // fondo de combate (si no se dice, el primero de la lista)
}

const SIDES: Side[] = ['player', 'enemy'];
const DEPTH_FX = 5; // animaciones: encima de las criaturas…
const DEPTH_UI = 10; // …y debajo de paneles, mensajes y botones

/** Pantalla de combate uno contra uno. */
export class BattleScene extends Phaser.Scene {
  private battle!: Battle;
  private ids!: BattleData;
  private bg!: Phaser.GameObjects.Graphics;
  private back!: BattlebackData;
  private backImg: Phaser.GameObjects.Sprite | null = null;
  private shadows!: Record<Side, Phaser.GameObjects.Ellipse>;
  private sprites!: Record<Side, Phaser.GameObjects.Image>;
  private panels!: Record<Side, HpPanel>;
  private moveButtons: MoveButton[] = [];
  private msgBox!: Phaser.GameObjects.Graphics;
  private msgText!: Phaser.GameObjects.Text;
  private msgArrow!: Phaser.GameObjects.Text;
  private infoBox!: Phaser.GameObjects.Graphics; // "Po · Prec" del ataque elegido, debajo de los botones
  private infoText!: Phaser.GameObjects.Text;
  private ui: {
    band: { h: number; fs: number }; // franja oscura de los mensajes
    info: { right: number; y: number; fs: number };
    margin: number;
    playerPanelY: number; // tu cuadro de vida, abajo a la izquierda
    playerPanelRight: number;
  } | null = null;
  private selected = 0; // ataque resaltado
  /** Mientras salen mensajes, solo se ve el cuadro de vida de esta criatura (null = los dos). */
  private focus: Side | null = null;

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
    this.ids = data;
    this.back = getBattleback(data.backId);
    this.battle = new Battle(getCreature(data.playerId), getCreature(data.enemyId));
    this.moveButtons = [];
    this.breathe = {};
    this.fainted = new Set();
    this.choosing = false;
    this.tapResolver = null;
  }

  preload(): void {
    preloadBattleAnims(this);
    preloadBattleback(this, this.back);
  }

  create(): void {
    this.bg = this.add.graphics();
    this.backImg = addBattleback(this, this.back);

    this.shadows = {
      player: this.add.ellipse(0, 0, 10, 10, COLORS.shadow, 0.1),
      enemy: this.add.ellipse(0, 0, 10, 10, COLORS.shadow, 0.1),
    };
    this.sprites = {
      // Los sprites miran a la izquierda: la tuya se voltea para que mire a la rival.
      player: this.add.image(0, 0, spriteKey(this.battle.player.data.id)).setOrigin(0.5, 1).setFlipX(true),
      enemy: this.add.image(0, 0, spriteKey(this.battle.enemy.data.id)).setOrigin(0.5, 1),
    };
    this.panels = {
      player: this.makePanel('player'),
      enemy: this.makePanel('enemy'),
    };

    this.battle.player.moves.forEach((move, i) => {
      this.moveButtons.push(new MoveButton(this, move, () => this.tapMove(i)));
    });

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
    const confirm = () => (this.choosing ? this.chooseMove(this.selected) : this.advance());
    kb?.on('keydown-ENTER', confirm);
    kb?.on('keydown-SPACE', confirm);
    kb?.on('keydown-UP', () => this.choosing && this.select(this.selected - 1));
    kb?.on('keydown-DOWN', () => this.choosing && this.select(this.selected + 1));
    // Teclas 1 a 4: usar ese ataque directamente.
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((k, i) => {
      kb?.on(`keydown-${k}`, () => this.moveButtons[i] && this.chooseMove(i));
      kb?.on(`keydown-NUMPAD_${k}`, () => this.moveButtons[i] && this.chooseMove(i));
    });

    [this.panels.player, this.panels.enemy, this.msgBox, this.msgText, this.msgArrow, this.infoBox, this.infoText, ...this.moveButtons].forEach((o) =>
      o.setDepth(DEPTH_UI),
    );
    this.msgBox.setDepth(DEPTH_UI - 1); // la franja va debajo de su texto
    this.infoBox.setDepth(DEPTH_UI - 1);
    this.fx = new BattleAnims(
      this,
      {
        center: (side) => ({ x: this.home[side].x, y: this.home[side].y - this.spritePx[side] / 2 }),
        size: (side) => this.spritePx[side],
      },
      DEPTH_FX,
    );

    this.setButtonsEnabled(false);
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));

    void this.intro();
  }

  private makePanel(side: Side): HpPanel {
    const f = this.battle.fighter(side);
    return new HpPanel(this, this.displayName(side), f.data.type, f.level, f.hp, f.maxHp);
  }

  /** Nombre en los mensajes. Si las dos son la misma criatura, a la rival se le añade "rival". */
  private displayName(side: Side): string {
    const name = this.battle.fighter(side).data.name;
    const same = this.battle.player.data.id === this.battle.enemy.data.id;
    return side === 'enemy' && same ? `${name} rival` : name;
  }

  // ---------- Flujo del combate ----------

  private async intro(): Promise<void> {
    this.setMessage('');
    const { width } = this.scale;
    this.sprites.player.x = -this.spritePx.player;
    this.sprites.enemy.x = width + this.spritePx.enemy;
    await Promise.all(
      SIDES.map((side) =>
        this.tweenPromise({
          targets: this.sprites[side],
          x: this.home[side].x,
          duration: BATTLE_UI.entranceMs,
          ease: 'Cubic.easeOut',
        }),
      ),
    );
    SIDES.forEach((s) => this.startBreathing(s));
    this.askForMove();
  }

  private askForMove(): void {
    this.choosing = true;
    this.focus = null;
    this.setMessage('');
    this.setButtonsEnabled(true);
    this.select(this.selected);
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
    this.infoText.setText(moveInfoLine(this.moveButtons[this.selected].move));
    this.layoutMessage();
  }

  private async chooseMove(index: number): Promise<void> {
    if (!this.choosing) return;
    this.choosing = false;
    this.setButtonsEnabled(false);
    const events = this.battle.playTurn(index);
    for (let i = 0; i < events.length; i++) await this.playEvent(events[i], events[i + 1]);

    if (this.battle.isOver) {
      const winner = this.battle.winner ?? 'enemy';
      this.scene.start('Result', {
        playerWon: winner === 'player',
        winnerId: this.battle.fighter(winner).data.id,
        playerId: this.ids.playerId,
        enemyId: this.ids.enemyId,
        backId: this.back.id,
      });
    } else {
      this.askForMove();
    }
  }

  private async playEvent(ev: BattleEvent, next?: BattleEvent): Promise<void> {
    // Cuando atacas tú se ve la vida de la rival; cuando ataca ella, la tuya.
    // (Fallos y número de golpes no cambian cuál se ve.)
    if (ev.kind === 'use') this.focus = ev.side === 'player' ? 'enemy' : 'player';
    else if (ev.kind !== 'miss' && ev.kind !== 'fail' && ev.kind !== 'hits') this.focus = ev.side;
    switch (ev.kind) {
      case 'use':
        this.setMessage(`¡${this.displayName(ev.side)} usa ${ev.move.name}!`);
        await this.lunge(ev.side);
        // La animación solo se ve si el ataque acierta.
        {
          const anim = moveAnimFor(ev.move);
          if (next?.kind !== 'miss' && anim) await this.fx.play(anim, ev.side);
        }
        break;
      case 'miss':
        await this.wait(250);
        await this.say('¡Ha fallado!');
        break;
      case 'damage':
        await Promise.all([this.hit(ev.side), this.panels[ev.side].animateTo(ev.hpAfter)]);
        if (ev.crit) await this.say(BATTLE_TEXT.crit);
        if (!ev.last) break; // varios golpes: el mensaje de eficacia sale solo tras el último
        if (ev.effect === 'strong') await this.say('¡Es muy eficaz!');
        else if (ev.effect === 'weak') await this.say('No es muy eficaz…');
        else if (!ev.crit) await this.waitTap();
        break;
      case 'hits':
        await this.say(fill(BATTLE_TEXT.hits, { x: String(ev.count) }));
        break;
      case 'hp':
        if (ev.reason === 'burn' || ev.reason === 'poison') await this.fx.play(EFFECT_ANIMS[ev.reason], ev.side);
        if (ev.amount < 0) await Promise.all([this.hit(ev.side), this.panels[ev.side].animateTo(ev.hpAfter)]);
        else await Promise.all([this.panels[ev.side].animateTo(ev.hpAfter), this.fx.play(EFFECT_ANIMS.heal, ev.side)]);
        await this.say(fill(BATTLE_TEXT.hp[ev.reason], { n: this.displayName(ev.side) }));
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
  // Como en los juegos de la saga: el fondo ocupa toda la pantalla. La rival, más pequeña, en el
  // círculo de arriba a la derecha, con su cuadro de vida pegado a la esquina de arriba a la derecha;
  // la tuya, grande, delante a la izquierda, con su cuadro pegado abajo a la izquierda.
  // Mientras eliges: los ataques en columna abajo a la derecha y, debajo, la potencia y precisión
  // del resaltado. Durante el turno: una franja oscura abajo con el mensaje y nada más.

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const short = Math.min(w, h);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.025, 6, 18));
    const gap = Math.round(Phaser.Math.Clamp(short * 0.016, 5, 10));

    // ----- Cuadros de vida -----
    const panelH = Math.round(Phaser.Math.Clamp(h * 0.14, 48, 112));
    const panelW = Math.round(Phaser.Math.Clamp(w * 0.25, 170, 420));

    // ----- Fondo: cubre la pantalla sin deformarse -----
    const img = this.backImg;
    const fw = img ? img.frame.realWidth : 320;
    const fh = img ? img.frame.realHeight : 240;
    // Si la pantalla es estrecha (móvil en vertical), no se amplía tanto que los círculos no quepan.
    const span = PLATFORM.enemy.x - PLATFORM.player.x;
    const s = Math.min(Math.max(w / fw, h / fh), w / (fw * (span + 0.3)));
    const dw = fw * s;
    const dh = fh * s;
    const ox = Phaser.Math.Clamp(w / 2 - ((PLATFORM.enemy.x + PLATFORM.player.x) / 2) * dw, Math.min(0, w - dw), 0);
    // El centro del círculo de la tuya, justo encima de su cuadro de vida.
    const playerFoot = h - margin - panelH * 0.85;
    let oy = playerFoot - PLATFORM.player.y * dh;
    oy = dh >= h ? Phaser.Math.Clamp(oy, h - dh, 0) : h - dh;
    if (img) img.setScale(s).setPosition(ox, oy);
    // La rival se apoya un poco por delante del centro de su círculo (le deja más sitio por arriba).
    const platE = { x: ox + PLATFORM.enemy.x * dw, y: oy + PLATFORM.enemy.y * dh + dh * 0.04 };

    this.panels.enemy.layout(panelW, panelH);
    this.panels.player.layout(panelW, panelH);
    this.panels.enemy.setPosition(w - margin - panelW / 2, margin + panelH / 2);

    // ----- Tamaño de las criaturas, según lo grande que se vea el fondo -----
    // La rival ocupa la cuarta parte del alto del fondo y la tuya, un tercio (más cerca);
    // la rival nunca sube hasta su cuadro de vida.
    const enemyTarget = dh * 0.24;
    const underPanel = platE.y - (margin + panelH + gap);
    // Si debajo de su cuadro no cabe a su tamaño, se corre un poco a la izquierda dentro de su
    // círculo (como mucho el 10 % del ancho del fondo) para que el cuadro no le quede encima.
    const panelLeft = w - margin - panelW;
    const shiftedX = panelLeft - gap - enemyTarget * 0.42;
    const shift = underPanel >= enemyTarget * 0.95 ? 0 : platE.x - shiftedX;
    const canShift = shift > 0 && shift <= dw * 0.1;
    if (canShift) platE.x = shiftedX;
    const enemyMax = canShift ? platE.y - margin : underPanel;
    const enemyPx = pixelSize(Math.min(enemyTarget, enemyMax), enemyMax);
    // La tuya, de pie en el centro de su círculo.
    const platP = { x: ox + PLATFORM.player.x * dw, y: oy + PLATFORM.player.y * dh };
    const playerMax = platP.y - margin;
    const playerPx = pixelSize(Math.min(dh * 0.33, enemyPx * 1.5, playerMax), playerMax);
    this.spritePx = { player: playerPx, enemy: enemyPx };

    this.home.enemy = { x: Math.round(platE.x), y: Math.round(platE.y) };
    this.home.player = { x: Math.round(platP.x), y: Math.round(platP.y) };

    // ----- Franja de mensajes -----
    const bandFs = Math.round(Phaser.Math.Clamp(short * 0.045, 14, 28));
    const bandH = Math.round(Phaser.Math.Clamp(bandFs * 2.9, 44, 120));

    // ----- Ataques: columna estrecha abajo a la derecha, por debajo de la rival -----
    const n = Math.max(1, this.moveButtons.length);
    const btnW = Math.round(Phaser.Math.Clamp(w * 0.2, 140, 320));
    const infoFs = Math.round(Phaser.Math.Clamp(short * 0.034, 11, 20));
    const infoH = Math.round(infoFs * 1.7);
    const colBottom = h - margin - infoH - gap;
    const colTop = platE.y + gap; // no tapan los pies de la rival
    const btnH = Math.round(Phaser.Math.Clamp((colBottom - colTop - gap * (n - 1)) / n, 30, Math.min(64, h * 0.12)));
    const cx = w - margin - btnW / 2;
    this.moveButtons.forEach((b, i) => {
      b.layout(btnW, btnH);
      b.setPosition(cx, colBottom - btnH / 2 - (n - 1 - i) * (btnH + gap));
    });

    this.ui = {
      band: { h: bandH, fs: bandFs },
      info: { right: w - margin, y: h - margin - infoH / 2, fs: infoFs },
      margin,
      playerPanelY: h - margin - panelH / 2,
      playerPanelRight: margin + panelW,
    };
    this.panels.player.setPosition(margin + panelW / 2, this.ui.playerPanelY);
    this.layoutMessage();

    for (const side of SIDES) {
      const sp = this.sprites[side];
      sp.setScale(this.baseScale(side));
      if (!this.fainted.has(side)) sp.setPosition(this.home[side].x, this.home[side].y);
      this.shadows[side]
        .setSize(this.spritePx[side] * 0.7, this.spritePx[side] * 0.12)
        .setPosition(this.home[side].x, this.home[side].y - this.spritePx[side] * 0.03);
      if (this.breathe[side]) this.startBreathing(side);
    }
  }

  /** Enseña lo que toca: los ataques mientras eliges, o la franja del mensaje durante el turno. */
  private layoutMessage(): void {
    const ui = this.ui;
    if (!ui) return;
    const { width: w, height: h } = this.scale;
    const choosing = this.choosing;
    const bandOn = !choosing && this.msgText.text !== '';
    this.moveButtons.forEach((btn) => btn.setVisible(choosing));
    this.msgBox.clear();
    this.infoBox.clear();
    this.tweens.killTweensOf(this.msgArrow);

    // Cuadros de vida: con mensaje, solo el de la criatura que importa en ese momento
    // (el tuyo se queda en su sitio, por encima de la franja).
    this.panels.enemy.setVisible(!bandOn || this.focus !== 'player');
    const playerPanelOn = !bandOn || this.focus !== 'enemy';
    this.panels.player.setVisible(playerPanelOn);

    // Potencia y precisión del ataque resaltado, en una pastilla debajo de los botones.
    const btnW = this.moveButtons[0]?.width ?? 0;
    this.infoText.setVisible(choosing);
    if (choosing) {
      const cx = ui.info.right - btnW / 2;
      this.infoText.setFontSize(ui.info.fs).setPosition(cx, ui.info.y);
      const pw = Math.min(btnW, this.infoText.width + ui.info.fs * 1.6);
      const ph = ui.info.fs * 1.6;
      this.infoBox.fillStyle(COLORS.panel, 0.95);
      this.infoBox.fillRoundedRect(cx - pw / 2, ui.info.y - ph / 2, pw, ph, ph / 2);
    }

    this.msgText.setVisible(bandOn);
    if (!bandOn) {
      this.msgArrow.setVisible(false);
      return;
    }
    const b = ui.band;
    this.msgBox.fillStyle(COLORS.shadow, 0.94);
    this.msgBox.fillRect(0, h - b.h, w, b.h);
    // Si se ve tu cuadro de vida, el texto se centra en el hueco que queda a su derecha.
    const textLeft = playerPanelOn ? ui.playerPanelRight : 0;
    this.msgText
      .setFontSize(b.fs)
      .setWordWrapWidth(w - textLeft - b.fs * 4)
      .setPosition((textLeft + w) / 2, h - b.h / 2);
    // La flechita "toca para seguir" bota un poco; se rehace el bote en su sitio nuevo.
    this.msgArrow.setFontSize(Math.round(b.fs * 0.8)).setPosition(w - b.fs * 1.2, h - b.h * 0.22);
    this.tweens.add({ targets: this.msgArrow, y: '+=4', duration: 450, yoyo: true, repeat: -1 });
  }
}

/**
 * Tamaño en pantalla de una criatura (sprites de 96 px). Si está cerca de un múltiplo entero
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

/** Rellena los huecos {n}, {s}… de un texto. */
function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}
