import Phaser from 'phaser';
import { CREATURES, type CreatureData } from '../data/creatures';
import { canUseDisc, DISC_TYPES, DISCS, LEARNSETS } from '../data/learnsets';
import { getMove, type MoveData } from '../data/moves';
import { Button } from '../ui/Button';
import { spriteKey } from '../ui/creatureSprites';
import { DEPTH_TOP, makeTabs, MoveRow, MoveSheet } from '../ui/dexParts';
import { makePressable } from '../ui/pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import { TypeChip } from '../ui/TypeChip';

const TAP_SLOP = 8;
const text = (scene: Phaser.Scene, weight: string, color: string) =>
  scene.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: weight, color }).setResolution(TEXT_RESOLUTION);

/** Botón pequeño de criatura para la fila de arriba: sprite y nombre. */
class CreaturePick extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private sprite: Phaser.GameObjects.Image;
  private label: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private selected = false;

  constructor(scene: Phaser.Scene, readonly creature: CreatureData, onPress: () => void) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.sprite = scene.add.image(0, 0, spriteKey(creature.id));
    this.label = text(scene, '600', COLORS.text).setText(creature.name).setOrigin(0.5);
    this.add([this.bg, this.sprite, this.label]);
    scene.add.existing(this);
    this.hitZone = makePressable(this, onPress);
  }

  setSelected(on: boolean): void {
    this.selected = on;
    this.redraw();
  }

  layout(w: number, h: number): this {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    const fs = Math.round(Phaser.Math.Clamp(w * 0.15, 9, 14));
    this.label.setFontSize(fs);
    if (this.label.width > w - 6) this.label.setFontSize(Math.max(8, Math.floor((fs * (w - 6)) / this.label.width)));
    const sp = Math.max(16, Math.min(w - 8, h - fs * 1.6 - 6));
    this.sprite.setDisplaySize(sp, sp).setPosition(0, -h / 2 + 3 + sp / 2);
    this.label.setPosition(0, h / 2 - fs * 0.8);
    this.redraw();
    return this;
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    this.bg.lineStyle(this.selected ? 3 : 1.5, this.selected ? COLORS.accent : COLORS.panelBorder, 1);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
  }
}

/** Ficha de la criatura elegida: sprite, tipo, papel, estadísticas y tipos de disco. */
class InfoCard extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private sprite: Phaser.GameObjects.Image;
  private chip: TypeChip;
  private nameText: Phaser.GameObjects.Text;
  private details: Phaser.GameObjects.Text;
  private discChips: TypeChip[] = [];
  private discLabel: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private c: CreatureData) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.sprite = scene.add.image(0, 0, spriteKey(c.id));
    this.chip = new TypeChip(scene, c.type);
    this.nameText = text(scene, '700', COLORS.text).setText(c.name).setOrigin(0, 0.5);
    const s = c.stats;
    this.details = text(scene, '400', COLORS.text)
      .setText(`${c.type} · ${c.role}\nVida ${s.hp} · Ataque ${s.attack} · Defensa ${s.defense} · Velocidad ${s.speed}`)
      .setOrigin(0, 0);
    this.discLabel = text(scene, '600', COLORS.textSoft).setText('Discos de:').setOrigin(0, 0.5);
    this.discChips = DISC_TYPES[c.id].map((t) => new TypeChip(scene, t));
    this.add([this.bg, this.sprite, this.chip, this.nameText, this.details, this.discLabel, ...this.discChips]);
    scene.add.existing(this);
  }

  /** Coloca todo y devuelve su alto. */
  layout(w: number, fs: number): number {
    const pad = Math.round(fs * 0.9);
    const sp = Math.round(fs * 6);
    const h = sp + pad * 2;
    this.setSize(w, h);
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    this.sprite.setDisplaySize(sp, sp).setPosition(-w / 2 + pad + sp / 2, 0);
    const tx = -w / 2 + pad * 2 + sp;
    const chipD = Math.round(fs * 1.6);
    const top = -h / 2 + pad;
    this.chip.setDiameter(chipD).setPosition(tx + chipD / 2, top + chipD / 2);
    this.nameText.setFontSize(Math.round(fs * 1.3)).setPosition(tx + chipD + 8, top + chipD / 2);
    this.details.setFontSize(Math.round(fs * 0.9)).setLineSpacing(3).setPosition(tx, top + chipD + 6);
    this.details.setWordWrapWidth(w / 2 - tx - pad);
    const dy = this.details.y + this.details.height + fs * 0.9;
    this.discLabel.setFontSize(Math.round(fs * 0.85)).setPosition(tx, dy);
    let x = tx + this.discLabel.width + 8;
    for (const ch of this.discChips) {
      ch.setDiameter(chipD).setPosition(x + chipD / 2, dy);
      x += chipD + 6;
    }
    return h;
  }
}

/** Enciclopedia, pestaña Criaturas: qué aprende cada una por nivel y con discos. */
export class DexScene extends Phaser.Scene {
  private current = CREATURES[0].id;
  private picks: CreaturePick[] = [];
  private items: { obj: Phaser.GameObjects.Container | Phaser.GameObjects.Text; h: number; move?: MoveData }[] = [];
  private topBg!: Phaser.GameObjects.Graphics;
  private tabs!: { creatures: Button; moves: Button };
  private backButton!: Button;
  private sheet!: MoveSheet;
  private listTop = 0;
  private scrollY = 0;
  private maxScroll = 0;
  private drag: { y: number; scroll: number; moved: boolean } | null = null;

  constructor() {
    super('Dex');
  }

  init(): void {
    this.picks = [];
    this.items = [];
    this.scrollY = 0;
    this.drag = null;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.topBg = this.add.graphics().setDepth(DEPTH_TOP);
    this.tabs = makeTabs(this, 'Dex');
    this.backButton = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary').setDepth(DEPTH_TOP);
    this.picks = CREATURES.map((c) => new CreaturePick(this, c, () => this.select(c.id)).setDepth(DEPTH_TOP));
    this.sheet = new MoveSheet(this);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.sheet.isOpen) return;
      if (p.y > this.listTop) this.drag = { y: p.y, scroll: this.scrollY, moved: false };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.drag || !p.isDown) return;
      if (Math.abs(p.y - this.drag.y) > TAP_SLOP) this.drag.moved = true;
      if (this.drag.moved) this.scrollTo(this.drag.scroll - (p.y - this.drag.y));
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.sheet.isOpen) {
        if (this.time.now - this.sheet.openedAt > 150) this.sheet.close();
        return;
      }
      const d = this.drag;
      this.drag = null;
      if (d && !d.moved) {
        const hit = this.items.find((it) => it.move && it.obj.visible && Math.abs(it.obj.y - p.y) <= it.h / 2);
        if (hit?.move) this.sheet.open(hit.move);
      }
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.scrollTo(this.scrollY + dy));
    const kb = this.input.keyboard;
    kb?.on('keydown-DOWN', () => this.scrollTo(this.scrollY + 60));
    kb?.on('keydown-UP', () => this.scrollTo(this.scrollY - 60));
    kb?.on('keydown-RIGHT', () => this.stepCreature(1));
    kb?.on('keydown-LEFT', () => this.stepCreature(-1));
    kb?.on('keydown-ESC', () => (this.sheet.isOpen ? this.sheet.close() : this.backButton.press()));

    this.select(this.current);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private stepCreature(d: number): void {
    const i = CREATURES.findIndex((c) => c.id === this.current);
    this.select(CREATURES[(i + d + CREATURES.length) % CREATURES.length].id);
  }

  /** Muestra la ficha de una criatura: se rehace la lista de abajo. */
  private select(id: string): void {
    this.current = id;
    this.scrollY = 0;
    for (const it of this.items) it.obj.destroy();
    this.items = [];
    const c = CREATURES.find((x) => x.id === id)!;
    const title = (t: string) => text(this, '700', COLORS.text).setText(t).setOrigin(0, 0.5);

    this.items.push({ obj: new InfoCard(this, c), h: 0 });
    this.items.push({ obj: title(`Por nivel (${LEARNSETS[c.id].length})`), h: 0 });
    for (const e of LEARNSETS[c.id]) {
      const m = getMove(e.moveId);
      this.items.push({ obj: new MoveRow(this, m, `Nv. ${e.level}`), h: 0, move: m });
    }
    const discs = DISCS.filter((d) => canUseDisc(c.id, d));
    this.items.push({ obj: title(`Con discos (${discs.length})`), h: 0 });
    for (const d of discs) {
      const m = getMove(d.moveId);
      this.items.push({ obj: new MoveRow(this, m, d.id), h: 0, move: m });
    }
    if (!discs.length) this.items.push({ obj: text(this, '400', COLORS.textSoft).setText('No puede usar ningún disco.').setOrigin(0, 0.5), h: 0 });
    this.picks.forEach((p) => p.setSelected(p.creature.id === id));
    this.layout();
  }

  private scrollTo(y: number): void {
    this.scrollY = Phaser.Math.Clamp(y, 0, this.maxScroll);
    this.placeItems();
  }

  private placeItems(): void {
    const { height } = this.scale;
    let y = this.listTop + 8 - this.scrollY;
    for (const it of this.items) {
      it.obj.setY(y + it.h / 2);
      it.obj.setVisible(y + it.h > this.listTop && y < height);
      y += it.h + 6;
    }
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
    const gap = Math.round(margin * 0.6);

    // Arriba: Volver y pestañas.
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 36, 50));
    const backW = Math.round(btnH * 2.1);
    this.backButton.resize(backW, btnH).setPosition(margin + backW / 2, margin + btnH / 2);
    const tabW = Math.min(Math.round(btnH * 3), (width - backW * 2 - margin * 4 - gap) / 2);
    this.tabs.creatures.resize(tabW, btnH).setPosition(width / 2 - gap / 2 - tabW / 2, margin + btnH / 2);
    this.tabs.moves.resize(tabW, btnH).setPosition(width / 2 + gap / 2 + tabW / 2, margin + btnH / 2);

    // Fila de criaturas.
    const n = this.picks.length;
    const pickW = Math.min(90, (width - margin * 2 - gap * (n - 1)) / n);
    const pickH = Math.round(Phaser.Math.Clamp(short * 0.17, 54, 96));
    const rowW = n * pickW + (n - 1) * gap;
    const py = margin + btnH + gap + pickH / 2;
    this.picks.forEach((p, i) => p.layout(pickW, pickH).setPosition(width / 2 - rowW / 2 + pickW / 2 + i * (pickW + gap), py));
    this.listTop = Math.round(py + pickH / 2 + gap);

    this.topBg.clear();
    this.topBg.fillStyle(COLORS.background, 1);
    this.topBg.fillRect(0, 0, width, this.listTop);

    // Lista de abajo.
    const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
    const w = Math.min(width - margin * 2, 900);
    const x0 = width / 2 - w / 2;
    const colW = Math.round(fs * 3.6);
    const colAcc = w / 2 - margin * 0.6 - colW / 2;
    const colPower = colAcc - colW;
    let total = 0;
    for (const it of this.items) {
      if (it.obj instanceof InfoCard) {
        it.h = it.obj.layout(w, fs);
        it.obj.setX(width / 2);
      } else if (it.obj instanceof MoveRow) {
        it.h = Math.round(fs * 3.2);
        it.obj.layout(w, it.h, fs, colPower, colAcc, colW).setX(width / 2);
      } else {
        const t = it.obj as Phaser.GameObjects.Text;
        t.setFontSize(Math.round(fs * 1.05)).setX(x0 + 4);
        it.h = Math.round(fs * 2.2);
      }
      total += it.h + 6;
    }
    this.maxScroll = Math.max(0, total + margin - (height - this.listTop));
    this.scrollTo(this.scrollY);
    this.sheet.layout();
  }
}
