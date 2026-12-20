import Phaser from 'phaser';
import { BATTLEBACKS, DEFAULT_BATTLEBACK, getBattleback } from '../data/battlebacks';
import { CREATURES, getCreature, type CreatureData } from '../data/creatures';
import { preloadBattlebackThumbs, MILL_KEY, THUMBS_KEY, thumbFrame } from '../ui/battlebackImages';
import { Button } from '../ui/Button';
import { spriteDisplaySize, spriteKey } from '../ui/creatureSprites';
import { makePressable } from '../ui/pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import { TypeChip } from '../ui/TypeChip';

type Slot = 'player' | 'enemy';

export interface SelectData {
  playerId?: string;
  enemyId?: string;
  backId?: string;
}

const randomCreature = (): CreatureData => Phaser.Utils.Array.GetRandom(CREATURES);

/** Una tarjeta de criatura en la cuadrícula. */
class CreatureCard extends Phaser.GameObjects.Container {
  readonly creature: CreatureData;
  private bg: Phaser.GameObjects.Graphics;
  private sprite: Phaser.GameObjects.Image;
  private nameText: Phaser.GameObjects.Text;
  private chip: TypeChip;
  private tag: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private hovered = false;
  private focused = false;
  private mark: Slot | 'both' | null = null;

  constructor(scene: Phaser.Scene, creature: CreatureData, onPress: () => void) {
    super(scene, 0, 0);
    this.creature = creature;
    this.bg = scene.add.graphics();
    this.sprite = scene.add.image(0, 0, spriteKey(creature.id));
    this.nameText = scene.add
      .text(0, 0, creature.name, { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.chip = new TypeChip(scene, creature.type);
    this.tag = scene.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '700', color: '#ffffff' })
      .setOrigin(1, 0)
      .setResolution(TEXT_RESOLUTION);
    this.add([this.bg, this.sprite, this.nameText, this.chip, this.tag]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, onPress, (h) => {
      this.hovered = h;
      this.redraw();
    });
  }

  setMark(mark: Slot | 'both' | null, focused: boolean): void {
    this.mark = mark;
    this.focused = focused;
    this.redraw();
  }

  layout(w: number, h: number, spritePx: number): void {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    const textH = h - spritePx;
    const fs = Math.round(Phaser.Math.Clamp(w * 0.13, 11, 18));
    this.sprite.setDisplaySize(spritePx, spritePx).setPosition(0, -h / 2 + spritePx / 2 + 2);
    let chipD = Math.round(fs * 1.25);
    this.nameText.setFontSize(fs);
    // Si icono + nombre no caben en la tarjeta, se encogen los dos.
    const maxRow = w - 10;
    const need = chipD + 6 + this.nameText.width;
    if (need > maxRow) {
      const k = maxRow / need;
      this.nameText.setFontSize(Math.max(8, Math.floor(fs * k)));
      chipD = Math.max(10, Math.round(chipD * k));
    }
    this.chip.setDiameter(chipD);
    const rowW = chipD + 6 + this.nameText.width;
    const rowY = h / 2 - textH / 2 - 2;
    this.chip.setPosition(-rowW / 2 + chipD / 2, rowY);
    this.nameText.setPosition(-rowW / 2 + chipD + 6, rowY);
    this.tag.setFontSize(Math.round(fs * 0.75)).setPosition(w / 2 - 6, -h / 2 + 4);
    this.redraw();
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    const r = Math.min(16, w * 0.12);
    this.bg.clear();
    this.bg.fillStyle(this.hovered ? 0xfbfaf7 : COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    let border = COLORS.panelBorder;
    let thick = 1.5;
    if (this.mark === 'player' || this.mark === 'both') {
      border = COLORS.accent;
      thick = 3.5;
    } else if (this.mark === 'enemy') {
      border = COLORS.rivalAccent;
      thick = 3.5;
    }
    this.bg.lineStyle(thick, border, 1);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    if (this.focused) {
      this.bg.lineStyle(2, 0x7a7f8c, 0.6);
      this.bg.strokeRoundedRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, r + 4);
    }
    const tagText = { player: 'TÚ', enemy: 'RIVAL', both: 'TÚ · RIVAL' } as const;
    this.tag.setText(this.mark ? tagText[this.mark] : '');
    this.tag.setColor(this.mark === 'enemy' ? '#e4572e' : COLORS.text);
  }
}

/** Uno de los dos huecos de arriba ("Tú" / "Rival"); tocarlo elige qué hueco rellenas. */
class SlotBox extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private sprite: Phaser.GameObjects.Image;
  private nameText: Phaser.GameObjects.Text;
  private chip: TypeChip;
  private hitZone: Phaser.Geom.Rectangle;
  private selected = false;
  private slot: Slot;

  constructor(scene: Phaser.Scene, slot: Slot, onPress: () => void) {
    super(scene, 0, 0);
    this.slot = slot;
    this.bg = scene.add.graphics();
    this.title = scene.add
      .text(0, 0, slot === 'player' ? 'Tú' : 'Rival', {
        fontFamily: FONT_FAMILY,
        fontStyle: '600',
        color: COLORS.textSoft,
      })
      .setOrigin(0.5, 0)
      .setResolution(TEXT_RESOLUTION);
    this.sprite = scene.add.image(0, 0, spriteKey(CREATURES[0].id));
    if (slot === 'player') this.sprite.setFlipX(true); // la tuya mira a la derecha
    this.nameText = scene.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.chip = new TypeChip(scene, CREATURES[0].type);
    this.add([this.bg, this.title, this.sprite, this.nameText, this.chip]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, onPress);
  }

  setCreature(c: CreatureData): void {
    this.sprite.setTexture(spriteKey(c.id));
    this.nameText.setText(c.name);
    this.chip.setType(c.type);
    this.layout(this.width, this.height);
  }

  setSelected(on: boolean): void {
    this.selected = on;
    this.redraw();
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    const fs = Math.round(Phaser.Math.Clamp(h * 0.1, 12, 20));
    this.title.setFontSize(fs).setPosition(0, -h / 2 + 6);
    const nameFs = Math.round(fs * 1.1);
    this.nameText.setFontSize(nameFs);
    const spritePx = spriteDisplaySize(h - fs * 1.6 - nameFs * 1.8 - 12);
    this.sprite.setDisplaySize(spritePx, spritePx).setPosition(0, -h / 2 + fs * 1.6 + 6 + spritePx / 2);
    let chipD = Math.round(nameFs * 1.2);
    // Si icono + nombre no caben, se encogen.
    const need = chipD + 6 + this.nameText.width;
    if (need > w - 12) {
      const k = (w - 12) / need;
      this.nameText.setFontSize(Math.max(9, Math.floor(nameFs * k)));
      chipD = Math.max(10, Math.round(chipD * k));
    }
    this.chip.setDiameter(chipD);
    const rowW = chipD + 6 + this.nameText.width;
    const rowY = h / 2 - nameFs * 0.9 - 6;
    this.chip.setPosition(-rowW / 2 + chipD / 2, rowY);
    this.nameText.setPosition(-rowW / 2 + chipD + 6, rowY);
    this.redraw();
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    const color = this.slot === 'player' ? COLORS.accent : COLORS.rivalAccent;
    this.bg.lineStyle(this.selected ? 3.5 : 1.5, this.selected ? color : COLORS.panelBorder, 1);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
    this.title.setColor(this.selected ? (this.slot === 'player' ? COLORS.text : '#e4572e') : COLORS.textSoft);
  }
}

/** Flecha pequeña (‹ o ›) que se puede pulsar. */
class ArrowButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private hovered = false;

  constructor(scene: Phaser.Scene, symbol: string, onPress: () => void) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, 0, symbol, { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5, 0.55)
      .setResolution(TEXT_RESOLUTION);
    this.add([this.bg, this.label]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, onPress, (h) => {
      this.hovered = h;
      this.layout(this.width, this.height);
    });
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    this.bg.clear();
    this.bg.fillStyle(this.hovered ? COLORS.secondaryFillHover : COLORS.secondaryFill, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(w, h) / 2);
    this.label.setFontSize(Math.round(Math.min(w * 0.8, h * 0.5)));
  }
}

/** Selector del fondo de combate: miniatura, nombre y flechas para cambiarlo. */
class BackPicker extends Phaser.GameObjects.Container {
  private frameG: Phaser.GameObjects.Graphics;
  private thumb: Phaser.GameObjects.Image;
  private title: Phaser.GameObjects.Text;
  private nameText: Phaser.GameObjects.Text;
  private prevBtn: ArrowButton;
  private nextBtn: ArrowButton;
  private thumbHit: Phaser.GameObjects.Zone;

  constructor(scene: Phaser.Scene, onStep: (delta: number) => void) {
    super(scene, 0, 0);
    this.frameG = scene.add.graphics();
    this.thumb = scene.add.image(0, 0, THUMBS_KEY, 0);
    this.title = scene.add
      .text(0, 0, 'Fondo', { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.textSoft })
      .setOrigin(0.5, 0)
      .setResolution(TEXT_RESOLUTION);
    this.nameText = scene.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.text })
      .setOrigin(0.5, 0)
      .setResolution(TEXT_RESOLUTION);
    this.prevBtn = new ArrowButton(scene, '‹', () => onStep(-1));
    this.nextBtn = new ArrowButton(scene, '›', () => onStep(1));
    // Tocar la miniatura también pasa al siguiente.
    this.thumbHit = scene.add.zone(0, 0, 10, 10).setInteractive({ useHandCursor: true });
    this.thumbHit.on('pointerup', () => onStep(1));
    this.add([this.frameG, this.thumb, this.thumbHit, this.title, this.nameText, this.prevBtn, this.nextBtn]);
    scene.add.existing(this);
  }

  setBack(id: string): void {
    const b = getBattleback(id);
    if (b.id === 'trigo') this.thumb.setTexture(MILL_KEY);
    else this.thumb.setTexture(THUMBS_KEY, thumbFrame(b));
    this.nameText.setText(b.name);
    this.layout(this.width, this.height);
  }

  layout(w: number, h: number): void {
    this.setSize(w, h);
    const fs = Math.round(Phaser.Math.Clamp(h * 0.1, 11, 16));
    const arrowW = Math.round(Phaser.Math.Clamp(w * 0.16, 22, 34));
    const maxTw = w - arrowW * 2 - 8;
    const maxTh = h - fs * 3.2;
    const tw = Math.max(40, Math.min(maxTw, (maxTh * 4) / 3));
    const th = (tw * 3) / 4;
    const top = -h / 2;
    this.title.setFontSize(fs).setPosition(0, top);
    const ty = top + fs * 1.45 + th / 2;
    this.thumb.setDisplaySize(tw, th).setPosition(0, ty);
    this.thumbHit.setSize(tw, th).setPosition(0, ty);
    if (this.thumbHit.input) this.thumbHit.input.hitArea.setSize(tw, th);
    this.frameG.clear();
    this.frameG.lineStyle(2, COLORS.panelBorder, 1);
    this.frameG.strokeRoundedRect(-tw / 2 - 1, ty - th / 2 - 1, tw + 2, th + 2, 6);
    this.nameText.setFontSize(fs).setPosition(0, ty + th / 2 + fs * 0.35);
    if (this.nameText.width > w) this.nameText.setFontSize(Math.max(9, Math.floor((fs * w) / this.nameText.width)));
    const ah = Math.min(th, arrowW * 1.6);
    this.prevBtn.layout(arrowW, ah);
    this.nextBtn.layout(arrowW, ah);
    this.prevBtn.setPosition(-tw / 2 - 4 - arrowW / 2, ty);
    this.nextBtn.setPosition(tw / 2 + 4 + arrowW / 2, ty);
  }
}

/** Pantalla de pruebas: eliges tu criatura y la rival, y empiezas el combate. */
export class SelectScene extends Phaser.Scene {
  private playerId = 'creddie';
  private enemyId = 'creddie';
  private activeSlot: Slot = 'player';
  private focusIndex = 0;
  private cards: CreatureCard[] = [];
  private slots!: Record<Slot, SlotBox>;
  private backId = DEFAULT_BATTLEBACK;
  private backPicker!: BackPicker;
  private hint!: Phaser.GameObjects.Text;
  private randomButton!: Button;
  private fightButton!: Button;
  private backButton!: Button;

  constructor() {
    super('Select');
  }

  init(data: SelectData): void {
    this.playerId = data.playerId ?? 'creddie';
    this.enemyId = data.enemyId ?? randomCreature().id;
    this.backId = getBattleback(data.backId ?? DEFAULT_BATTLEBACK).id;
    this.activeSlot = 'player';
    this.focusIndex = Math.max(0, CREATURES.findIndex((c) => c.id === this.playerId));
    this.cards = [];
    this.keyboardTouched = false;
  }

  preload(): void {
    preloadBattlebackThumbs(this);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.slots = {
      player: new SlotBox(this, 'player', () => this.setActiveSlot('player')),
      enemy: new SlotBox(this, 'enemy', () => this.setActiveSlot('enemy')),
    };
    this.backPicker = new BackPicker(this, (d) => this.stepBack(d));
    this.hint = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '400', color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    CREATURES.forEach((c, i) => {
      this.cards.push(new CreatureCard(this, c, () => this.pick(i)));
    });

    this.randomButton = new Button(this, 'Aleatoria', () => this.randomRival(), 'secondary');
    this.fightButton = new Button(this, '¡Combatir!', () => this.startBattle());
    this.backButton = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary');

    // Teclado: flechas para moverte, Enter para elegir, Tab cambia de hueco,
    // R = rival aleatoria, Espacio = combatir, Esc = volver al menú.
    const kb = this.input.keyboard;
    kb?.on('keydown-LEFT', () => this.moveFocus(-1));
    kb?.on('keydown-RIGHT', () => this.moveFocus(1));
    kb?.on('keydown-UP', () => this.moveFocus(-this.columns));
    kb?.on('keydown-DOWN', () => this.moveFocus(this.columns));
    kb?.on('keydown-ENTER', () => this.pick(this.focusIndex));
    kb?.on('keydown-TAB', (e: KeyboardEvent) => {
      e.preventDefault();
      this.setActiveSlot(this.activeSlot === 'player' ? 'enemy' : 'player');
    });
    kb?.on('keydown-R', () => this.randomButton.press());
    kb?.on('keydown-F', () => this.stepBack(1)); // F = siguiente fondo
    kb?.on('keydown-SPACE', () => this.fightButton.press());
    kb?.on('keydown-ESC', () => this.backButton.press());

    this.refresh();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private columns = 4;

  private setActiveSlot(slot: Slot): void {
    this.activeSlot = slot;
    const id = slot === 'player' ? this.playerId : this.enemyId;
    this.focusIndex = CREATURES.findIndex((c) => c.id === id);
    this.refresh();
  }

  private pick(index: number): void {
    const c = CREATURES[index];
    this.focusIndex = index;
    if (this.activeSlot === 'player') {
      this.playerId = c.id;
      this.activeSlot = 'enemy'; // después de elegir la tuya, pasa a la rival
    } else {
      this.enemyId = c.id;
    }
    this.refresh();
  }

  private stepBack(delta: number): void {
    const i = BATTLEBACKS.findIndex((b) => b.id === this.backId);
    this.backId = BATTLEBACKS[(i + delta + BATTLEBACKS.length) % BATTLEBACKS.length].id;
    this.refresh();
  }

  private randomRival(): void {
    this.enemyId = randomCreature().id;
    this.backId = Phaser.Utils.Array.GetRandom(BATTLEBACKS).id; // "Aleatoria" también sortea el fondo
    this.activeSlot = 'enemy';
    this.focusIndex = CREATURES.findIndex((c) => c.id === this.enemyId);
    this.refresh();
  }

  private moveFocus(delta: number): void {
    this.keyboardTouched = true;
    this.focusIndex = Phaser.Math.Clamp(this.focusIndex + delta, 0, CREATURES.length - 1);
    this.refresh();
  }

  private startBattle(): void {
    this.scene.start('Battle', { playerId: this.playerId, enemyId: this.enemyId, backId: this.backId });
  }

  /** Actualiza marcas y textos según lo elegido. */
  private refresh(): void {
    this.slots.player.setCreature(getCreature(this.playerId));
    this.slots.enemy.setCreature(getCreature(this.enemyId));
    this.slots.player.setSelected(this.activeSlot === 'player');
    this.slots.enemy.setSelected(this.activeSlot === 'enemy');
    this.backPicker.setBack(this.backId);
    this.hint.setText(this.activeSlot === 'player' ? 'Elige tu criatura' : 'Elige la rival');
    this.cards.forEach((card, i) => {
      const isP = card.creature.id === this.playerId;
      const isE = card.creature.id === this.enemyId;
      const mark = isP && isE ? 'both' : isP ? 'player' : isE ? 'enemy' : null;
      card.setMark(mark, i === this.focusIndex && this.keyboardTouched);
    });
  }

  // El marco de foco solo se enseña si se está usando el teclado (flechas).
  private keyboardTouched = false;

  private layout(): void {
    const { width, height } = this.scale;
    const margin = Math.round(Phaser.Math.Clamp(Math.min(width, height) * 0.04, 10, 28));
    const gap = Math.round(margin * 0.6);
    const landscape = width > height * 1.1;

    // Botones abajo: Volver (más estrecho), Aleatoria y Combatir.
    const btnH = Math.round(Phaser.Math.Clamp(Math.min(width, height) * 0.11, 44, 64));
    const backW = Math.round(btnH * 2.2);
    const btnW = Math.min(Math.round(btnH * 3.6), Math.floor((width - margin * 2 - gap * 2 - backW) / 2));
    const btnY = height - margin - btnH / 2;
    const rowLeft = width / 2 - (backW + btnW * 2 + gap * 2) / 2;
    this.backButton.resize(backW, btnH).setPosition(rowLeft + backW / 2, btnY);
    this.randomButton.resize(btnW, btnH).setPosition(rowLeft + backW + gap + btnW / 2, btnY);
    this.fightButton.resize(btnW, btnH).setPosition(rowLeft + backW + gap * 2 + btnW * 1.5, btnY);

    // Arriba: hueco "Tú", selector de fondo en medio y hueco "Rival".
    const slotH = Math.round(Phaser.Math.Clamp(height * (landscape ? 0.3 : 0.22), 110, 240));
    const pickW = Math.round(Phaser.Math.Clamp(width * 0.26, 130, 230));
    const slotW = Math.min(Math.round((width - margin * 2 - pickW - gap * 2) / 2), 300);
    const slotY = margin + slotH / 2;
    this.slots.player.layout(slotW, slotH);
    this.slots.enemy.layout(slotW, slotH);
    this.slots.player.setPosition(width / 2 - pickW / 2 - gap - slotW / 2, slotY);
    this.slots.enemy.setPosition(width / 2 + pickW / 2 + gap + slotW / 2, slotY);
    this.backPicker.layout(pickW, slotH);
    this.backPicker.setPosition(width / 2, slotY);

    const hintFs = Math.round(Phaser.Math.Clamp(height * 0.022, 12, 18));
    this.hint.setFontSize(hintFs).setPosition(width / 2, margin + slotH + gap + hintFs * 0.7);

    // Cuadrícula de criaturas en el espacio que queda: se prueba con distinto
    // número de columnas y se queda la que deja los sprites más grandes.
    const top = margin + slotH + gap + hintFs * 1.6 + gap;
    const bottom = btnY - btnH / 2 - gap;
    const availW = width - margin * 2;
    const availH = Math.max(80, bottom - top);
    const textSpace = Math.round(Phaser.Math.Clamp(height * 0.04, 26, 40));
    let best = { cols: 4, cellW: 80, cellH: 100, sprite: 48 };
    for (let cols = 2; cols <= CREATURES.length; cols++) {
      const rows = Math.ceil(CREATURES.length / cols);
      const cellW = (availW - gap * (cols - 1)) / cols;
      const cellH = Math.min((availH - gap * (rows - 1)) / rows, cellW * 1.4);
      const sprite = Math.min(cellW - 8, cellH - textSpace);
      if (sprite > best.sprite || (sprite === best.sprite && cols > best.cols)) {
        best = { cols, cellW, cellH, sprite };
      }
    }
    this.columns = best.cols;
    const spritePx = spriteDisplaySize(best.sprite);
    const cellH = Math.min(best.cellH, spritePx + textSpace + 6);
    const cellW = Math.min(best.cellW, Math.max(spritePx + 20, cellH * 0.95));
    const rows = Math.ceil(CREATURES.length / best.cols);
    const gridH = rows * cellH + (rows - 1) * gap;
    const startY = top + (availH - gridH) / 2 + cellH / 2;
    this.cards.forEach((card, i) => {
      const row = Math.floor(i / best.cols);
      const inRow = Math.min(best.cols, CREATURES.length - row * best.cols);
      const col = i % best.cols;
      const rowW = inRow * cellW + (inRow - 1) * gap;
      card.layout(cellW, cellH, spritePx);
      card.setPosition(width / 2 - rowW / 2 + cellW / 2 + col * (cellW + gap), startY + row * (cellH + gap));
    });
  }
}
