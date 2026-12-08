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
    this.tweens.add({ targets: this.msgArrow, y: '+=4', duration: 450, yoyo: true, repeat: -1 });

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
    this.setMessage(`¿Qué hará ${this.displayName('player')}?`);
    this.choosing = true;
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

  /**
   * El fondo cubre toda la pantalla sin deformarse. Se mueve para que sus dos "plataformas"
   * queden lo más cerca posible de donde están las criaturas, sin dejar huecos en los bordes.
   */
  private placeBack(w: number, h: number): void {
    const img = this.backImg;
    if (!img) return;
    const fw = img.frame.realWidth;
    const fh = img.frame.realHeight;
    // Algo más grande que lo justo, para tener margen al moverlo hacia las criaturas.
    const scale = Math.max(w / fw, h / fh) * 1.08;
    const dw = fw * scale;
    const dh = fh * scale;
    img.setScale(scale);
    const want = (side: Side, axis: 'x' | 'y') => this.home[side][axis] - PLATFORM[side][axis] * (axis === 'x' ? dw : dh);
    const x = (want('enemy', 'x') + want('player', 'x')) / 2;
    const y = (want('enemy', 'y') + want('player', 'y')) / 2;
    img.setPosition(Phaser.Math.Clamp(x, w - dw, 0), Phaser.Math.Clamp(y, h - dh, 0));
  }

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const short = Math.min(w, h);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
    const gap = Math.round(margin * 0.7);
    const landscape = w > h * 1.15;

    // Fondo de reserva (si la imagen no cargara): degradado suave y neutro.
    this.bg.clear();
    this.bg.fillGradientStyle(COLORS.battleTop, COLORS.battleTop, COLORS.battleBottom, COLORS.battleBottom, 1);
    this.bg.fillRect(0, 0, w, h);

    // Zona inferior: caja de mensajes y botones de ataque.
    let arenaBottom: number;
    let msg: { x: number; y: number; w: number; h: number };
    if (landscape) {
      const bandH = Math.round(Phaser.Math.Clamp(h * 0.3, 96, 200));
      const top = h - margin - bandH;
      const msgW = Math.round((w - margin * 2 - gap) * 0.5);
      msg = { x: margin, y: top, w: msgW, h: bandH };
      const btnW = (w - margin * 2 - gap - msgW - gap) / 2;
      const btnH = (bandH - gap) / 2;
      this.moveButtons.forEach((b, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        b.layout(btnW, btnH);
        b.setPosition(margin + msgW + gap + btnW / 2 + col * (btnW + gap), top + btnH / 2 + row * (btnH + gap));
      });
      arenaBottom = top - gap;
    } else {
      // Botones en una cuadrícula de 2 × 2.
      const btnH = Math.round(Phaser.Math.Clamp(h * 0.085, 56, 88));
      const msgH = Math.round(Phaser.Math.Clamp(h * 0.11, 64, 120));
      const rows = Math.ceil(this.moveButtons.length / 2);
      const btnsTop = h - margin - rows * btnH - (rows - 1) * gap;
      const btnW = (w - margin * 2 - gap) / 2;
      this.moveButtons.forEach((b, i) => {
        b.layout(btnW, btnH);
        const col = i % 2;
        const row = Math.floor(i / 2);
        b.setPosition(margin + btnW / 2 + col * (btnW + gap), btnsTop + btnH / 2 + row * (btnH + gap));
      });
      msg = { x: margin, y: btnsTop - gap - msgH, w: w - margin * 2, h: msgH };
      arenaBottom = msg.y - gap;
    }

    this.msgBox.clear();
    this.msgBox.fillStyle(COLORS.shadow, 0.08);
    this.msgBox.fillRoundedRect(msg.x + 2, msg.y + 4, msg.w, msg.h, 18);
    this.msgBox.fillStyle(COLORS.panel, 1);
    this.msgBox.fillRoundedRect(msg.x, msg.y, msg.w, msg.h, 18);
    const msgFs = Math.round(Phaser.Math.Clamp(Math.min(msg.h * 0.22, msg.w * 0.05), 14, 26));
    const pad = Math.round(msgFs * 1.1);
    this.msgText
      .setFontSize(msgFs)
      .setWordWrapWidth(msg.w - pad * 2 - msgFs)
      .setPosition(msg.x + pad, msg.y + msg.h / 2);
    this.msgArrow.setFontSize(Math.round(msgFs * 0.8)).setPosition(msg.x + msg.w - pad * 0.7, msg.y + msg.h - pad * 0.5);

    // Zona de combate: rival arriba a la derecha, la tuya abajo a la izquierda.
    const arenaH = arenaBottom - margin;
    const panelH = Math.round(Phaser.Math.Clamp(arenaH * 0.2, 64, 104));
    this.spritePx = spriteDisplaySize(Math.min(arenaH * 0.42, w * (landscape ? 0.3 : 0.4)));
    // El panel de la tuya va a la derecha de su sprite: que no se pisen.
    const playerX = Math.round(Math.max(w * (landscape ? 0.3 : 0.27), margin + this.spritePx / 2));
    const panelW = Math.round(
      Math.min(landscape ? Math.min(w * 0.3, 340) : 340, w - (playerX + this.spritePx / 2) - gap - margin),
    );

    this.panels.enemy.layout(panelW, panelH);
    this.panels.enemy.setPosition(margin + panelW / 2, margin + panelH / 2);
    this.panels.player.layout(panelW, panelH);
    this.panels.player.setPosition(w - margin - panelW / 2, arenaBottom - panelH / 2);

    this.home.enemy = {
      x: Math.round(Math.min(w * (landscape ? 0.68 : 0.72), w - margin - this.spritePx / 2)),
      y: Math.round(margin + Math.max(panelH * 0.55 + this.spritePx, arenaH * 0.45)),
    };
    this.home.player = {
      x: playerX,
      y: Math.round(arenaBottom - Math.min(arenaH * 0.05, gap)),
    };
    // Que la tuya no quede por encima de la rival en pantallas muy bajas.
    this.home.player.y = Math.max(this.home.player.y, this.home.enemy.y + this.spritePx * 0.25);

    this.placeBack(w, h);

    for (const side of SIDES) {
      const s = this.sprites[side];
      s.setScale(this.baseScale());
      if (!this.fainted.has(side)) s.setPosition(this.home[side].x, this.home[side].y);
      this.shadows[side]
        .setSize(this.spritePx * 0.75, this.spritePx * 0.14)
        .setPosition(this.home[side].x, this.home[side].y - this.spritePx * 0.04);
      if (this.breathe[side]) this.startBreathing(side);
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
