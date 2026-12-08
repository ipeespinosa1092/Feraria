import Phaser from 'phaser';
import { Battle, type BattleEvent, type Side } from '../battle/Battle';
import { BATTLE_TEXT, BATTLE_UI } from '../data/battleConfig';
import { getBattleback, PLATFORM, type BattlebackData } from '../data/battlebacks';
import { getCreature } from '../data/creatures';
import { EFFECT_ANIMS, MOVE_ANIMS } from '../data/moveAnims';
import { ALL_MOVES, isDamaging, type MoveData } from '../data/moves';
import { BattleAnims, preloadBattleAnims } from '../ui/BattleAnims';
import { addBattleback, preloadBattleback } from '../ui/battlebackImages';
import { spriteDisplaySize, spriteKey } from '../ui/creatureSprites';
import { HpPanel } from '../ui/HpPanel';
import { MoveButton } from '../ui/MoveButton';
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
  private band: { top: number; h: number; margin: number; gap: number; promptFs: number; landscape: boolean } | null = null;

  private home = { player: { x: 0, y: 0 }, enemy: { x: 0, y: 0 } };
  private spritePx = SPRITE_SIZE;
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
      this.moveButtons.push(new MoveButton(this, move, () => this.chooseMove(i)));
    });

    this.msgBox = this.add.graphics();
    this.msgText = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.msgArrow = this.add
      .text(0, 0, '▼', { fontFamily: FONT_FAMILY, color: COLORS.textSoft })
      .setOrigin(1, 1)
      .setResolution(TEXT_RESOLUTION)
      .setVisible(false);

    // Tocar en cualquier sitio (o Enter/Espacio) hace avanzar los mensajes.
    this.input.on('pointerdown', () => this.advance());
    const kb = this.input.keyboard;
    kb?.on('keydown-ENTER', () => this.advance());
    kb?.on('keydown-SPACE', () => this.advance());
    // Teclas 1 a 4: elegir ataque.
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((k, i) => {
      kb?.on(`keydown-${k}`, () => this.moveButtons[i]?.press());
      kb?.on(`keydown-NUMPAD_${k}`, () => this.moveButtons[i]?.press());
    });

    [this.panels.player, this.panels.enemy, this.msgBox, this.msgText, this.msgArrow, ...this.moveButtons].forEach((o) =>
      o.setDepth(DEPTH_UI),
    );
    this.msgBox.setDepth(DEPTH_UI - 1); // la franja va debajo de sus botones y textos
    this.fx = new BattleAnims(
      this,
      {
        center: (side) => ({ x: this.home[side].x, y: this.home[side].y - this.spritePx / 2 }),
        size: () => this.spritePx,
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
    this.sprites.player.x = -this.spritePx;
    this.sprites.enemy.x = width + this.spritePx;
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
    this.setMessage(`¿Qué hará ${this.displayName('player')}?`);
    this.setButtonsEnabled(true);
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

  private baseScale(): number {
    return this.spritePx / SPRITE_SIZE;
  }

  /** Respiración: ligero estiramiento vertical continuo. */
  private startBreathing(side: Side): void {
    this.breathe[side]?.stop();
    if (this.fainted.has(side)) return;
    const s = this.sprites[side];
    s.setScale(this.baseScale());
    this.breathe[side] = this.tweens.add({
      targets: s,
      scaleY: this.baseScale() * BATTLE_UI.breatheScaleY,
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
      x: this.home[side].x + dir * this.spritePx * 0.18,
      y: this.home[side].y + (side === 'player' ? -1 : 1) * this.spritePx * 0.06,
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
      y: this.home[side].y + (up ? -1 : 1) * this.spritePx * 0.08,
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
    const amp = Math.max(4, this.spritePx * 0.05);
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
    s.setScale(this.baseScale());
    this.tweens.add({ targets: this.shadows[side], alpha: 0, duration: BATTLE_UI.faintMs });
    await this.tweenPromise({
      targets: s,
      y: this.home[side].y + this.spritePx * 0.5,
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
  // Arriba, la escena: el fondo, las dos criaturas sobre sus círculos claros y los cuadros de vida.
  // Abajo, fuera de la escena, una franja: mientras eliges, "¿Qué hará…?" en pequeño y los ataques;
  // durante el turno, los mensajes en lugar de los botones.

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const short = Math.min(w, h);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.03, 8, 20));
    const gap = Math.round(margin * 0.7);
    const landscape = w > h * 1.15;

    // ----- Franja de abajo -----
    const promptFs = Math.round(Phaser.Math.Clamp(short * 0.036, 12, 18));
    const cols = landscape ? 4 : 2;
    const rows = Math.ceil(this.moveButtons.length / cols);
    const btnH = Math.round(Phaser.Math.Clamp(short * (landscape ? 0.14 : 0.075), 44, 68));
    const bandH = Math.round(gap + promptFs * 1.5 + rows * btnH + (rows - 1) * gap + margin);
    const bandTop = h - bandH;
    this.band = { top: bandTop, h: bandH, margin, gap, promptFs, landscape };
    this.msgBox.clear();
    this.msgBox.fillStyle(COLORS.background, 1);
    this.msgBox.fillRect(0, bandTop, w, bandH);
    this.msgBox.fillStyle(COLORS.shadow, 0.12);
    this.msgBox.fillRect(0, bandTop, w, 2);
    const btnW = (w - margin * 2 - gap * (cols - 1)) / cols;
    const btnsTop = bandTop + gap + promptFs * 1.5;
    this.moveButtons.forEach((b, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      b.layout(btnW, btnH);
      b.setPosition(margin + btnW / 2 + col * (btnW + gap), btnsTop + btnH / 2 + row * (btnH + gap));
    });
    this.layoutMessage();

    // ----- Escena -----
    const arenaH = bandTop;
    const img = this.backImg;
    const fw = img ? img.frame.realWidth : 320;
    const fh = img ? img.frame.realHeight : 240;
    // El fondo cubre la escena sin deformarse; si la pantalla es estrecha (móvil en vertical),
    // no se amplía tanto que los dos círculos dejen de caber a lo ancho.
    const span = PLATFORM.enemy.x - PLATFORM.player.x;
    const s = Math.min(Math.max(w / fw, arenaH / fh), w / (fw * (span + 0.3)));
    const dw = fw * s;
    const dh = fh * s;
    const ox = Phaser.Math.Clamp(w / 2 - ((PLATFORM.enemy.x + PLATFORM.player.x) / 2) * dw, Math.min(0, w - dw), 0);
    // La tuya, lo más abajo posible (sin salirse); si sobra alto, el fondo se apoya en la franja.
    let oy = arenaH - margin * 0.5 - PLATFORM.player.y * dh;
    oy = dh >= arenaH ? Phaser.Math.Clamp(oy, arenaH - dh, 0) : arenaH - dh;
    if (img) img.setScale(s).setPosition(ox, oy);

    this.home.enemy = { x: Math.round(ox + PLATFORM.enemy.x * dw), y: Math.round(oy + PLATFORM.enemy.y * dh) };
    this.home.player = { x: Math.round(ox + PLATFORM.player.x * dw), y: Math.round(oy + PLATFORM.player.y * dh) };

    // Tamaño de las criaturas: que quepan sobre su círculo sin salirse por arriba.
    const roomEnemy = this.home.enemy.y - margin * 0.5;
    const roomPlayer = this.home.player.y - this.home.enemy.y + this.spritePxGuess(dh);
    this.spritePx = spriteDisplaySize(Math.min(arenaH * 0.45, w * (landscape ? 0.3 : 0.4), roomEnemy, roomPlayer));

    // Cuadros de vida: la rival arriba a la izquierda; la tuya abajo a la derecha de la escena.
    const panelH = Math.round(Phaser.Math.Clamp(arenaH * 0.2, 56, 96));
    const panelW = Math.round(
      Math.min(landscape ? Math.min(w * 0.3, 320) : 320, w - (this.home.player.x + this.spritePx / 2) - gap - margin),
    );
    this.panels.enemy.layout(panelW, panelH);
    this.panels.enemy.setPosition(margin + panelW / 2, margin + panelH / 2);
    this.panels.player.layout(panelW, panelH);
    this.panels.player.setPosition(w - margin - panelW / 2, arenaH - margin - panelH / 2);
    // Pantalla alta (móvil en vertical): si sobra hueco encima del fondo, los dos cuadros van ahí
    // para no tapar a las criaturas.
    if (oy >= margin * 3 + panelH * 2) {
      const pw = Math.min(320, w - margin * 2);
      this.panels.enemy.layout(pw, panelH);
      this.panels.player.layout(pw, panelH);
      this.panels.enemy.setPosition(margin + pw / 2, oy - margin * 2 - panelH * 1.5);
      this.panels.player.setPosition(w - margin - pw / 2, oy - margin - panelH / 2);
    }

    for (const side of SIDES) {
      const sp = this.sprites[side];
      sp.setScale(this.baseScale());
      if (!this.fainted.has(side)) sp.setPosition(this.home[side].x, this.home[side].y);
      this.shadows[side]
        .setSize(this.spritePx * 0.7, this.spritePx * 0.12)
        .setPosition(this.home[side].x, this.home[side].y - this.spritePx * 0.03);
      if (this.breathe[side]) this.startBreathing(side);
    }
  }

  /** Cuánto se puede subir la tuya por encima de la rival (para no taparla del todo). */
  private spritePxGuess(dh: number): number {
    return dh * 0.12;
  }

  /** Coloca el texto de la franja según se esté eligiendo ataque o leyendo mensajes. */
  private layoutMessage(): void {
    const b = this.band;
    if (!b) return;
    const { width: w } = this.scale;
    const choosing = this.choosing;
    this.moveButtons.forEach((btn) => btn.setVisible(choosing));
    if (choosing) {
      this.msgText
        .setFontSize(b.promptFs)
        .setColor(COLORS.textSoft)
        .setWordWrapWidth(w - b.margin * 2)
        .setPosition(b.margin + 4, b.top + b.gap / 2 + b.promptFs * 0.75);
    } else {
      const fs = Math.round(Phaser.Math.Clamp(b.h * 0.2, 15, 26));
      this.msgText
        .setFontSize(fs)
        .setColor(COLORS.text)
        .setWordWrapWidth(w - b.margin * 2 - fs * 2)
        .setPosition(b.margin + 4, b.top + b.h / 2);
      // La flechita "toca para seguir" bota un poco; se rehace el bote en su sitio nuevo.
      this.tweens.killTweensOf(this.msgArrow);
      this.msgArrow.setFontSize(Math.round(fs * 0.8)).setPosition(w - b.margin, b.top + b.h - b.margin * 0.6);
      this.tweens.add({ targets: this.msgArrow, y: '+=4', duration: 450, yoyo: true, repeat: -1 });
    }
  }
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
