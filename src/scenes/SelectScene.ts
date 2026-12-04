import Phaser from 'phaser';
import { CREATURES, getCreature, type CreatureData } from '../data/creatures';
import { Button } from '../ui/Button';
import { spriteDisplaySize, spriteKey } from '../ui/creatureSprites';
import { makePressable } from '../ui/pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import { TypeChip } from '../ui/TypeChip';

type Slot = 'player' | 'enemy';

export interface SelectData {
  playerId?: string;
  enemyId?: string;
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
    const chipD = Math.round(fs * 1.25);
    this.chip.setDiameter(chipD);
    this.nameText.setFontSize(fs);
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
    const chipD = Math.round(nameFs * 1.2);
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

/** Pantalla de pruebas: eliges tu criatura y la rival, y empiezas el combate. */
export class SelectScene extends Phaser.Scene {
  private playerId = 'creddie';
  private enemyId = 'creddie';
  private activeSlot: Slot = 'player';
  private focusIndex = 0;
  private cards: CreatureCard[] = [];
  private slots!: Record<Slot, SlotBox>;
  private vsText!: Phaser.GameObjects.Text;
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
    this.activeSlot = 'player';
    this.focusIndex = Math.max(0, CREATURES.findIndex((c) => c.id === this.playerId));
    this.cards = [];
    this.keyboardTouched = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.slots = {
      player: new SlotBox(this, 'player', () => this.setActiveSlot('player')),
      enemy: new SlotBox(this, 'enemy', () => this.setActiveSlot('enemy')),
    };
    this.vsText = this.add
      .text(0, 0, 'vs', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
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

  private randomRival(): void {
    this.enemyId = randomCreature().id;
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
    this.scene.start('Battle', { playerId: this.playerId, enemyId: this.enemyId });
  }

  /** Actualiza marcas y textos según lo elegido. */
  private refresh(): void {
    this.slots.player.setCreature(getCreature(this.playerId));
    this.slots.enemy.setCreature(getCreature(this.enemyId));
    this.slots.player.setSelected(this.activeSlot === 'player');
    this.slots.enemy.setSelected(this.activeSlot === 'enemy');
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

    // Huecos "Tú" vs "Rival" arriba.
    const slotH = Math.round(Phaser.Math.Clamp(height * (landscape ? 0.3 : 0.22), 110, 240));
    const slotW = Math.min(Math.round((width - margin * 2 - 60) / 2), 300);
    const slotY = margin + slotH / 2;
    this.slots.player.layout(slotW, slotH);
    this.slots.enemy.layout(slotW, slotH);
    this.slots.player.setPosition(width / 2 - slotW / 2 - 30, slotY);
    this.slots.enemy.setPosition(width / 2 + slotW / 2 + 30, slotY);
    this.vsText.setFontSize(Math.round(Phaser.Math.Clamp(slotH * 0.16, 16, 30))).setPosition(width / 2, slotY);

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
