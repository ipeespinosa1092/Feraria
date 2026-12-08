import Phaser from 'phaser';
import { ABILITIES, ABILITY_RANKS, CREATURE_ABILITIES } from '../data/abilities';
import { CREATURES, STAT_TOTAL, statTotal, type CreatureData } from '../data/creatures';
import { editedList, isEdited } from '../data/edits';
import { canUseDisc, DISC_TYPES, DISCS, LEARN_RULES, LEARNSETS } from '../data/learnsets';
import { getMove } from '../data/moves';
import { Button } from '../ui/Button';
import { DEPTH_TOP, fitText, layoutHeader, makeTabs, MoveRow, MoveSheet, type Tabs } from '../ui/dexParts';
import { changesForm, creatureForm, moveForm, openForm } from '../ui/editForms';
import { makePressable } from '../ui/pressable';
import { ScrollList } from '../ui/ScrollList';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import { TypeChip } from '../ui/TypeChip';

export const illusKey = (id: string) => `ilus-${id}`;
const text = (scene: Phaser.Scene, weight: string, color: string) =>
  scene.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: weight, color }).setResolution(TEXT_RESOLUTION);

const STAT_ROWS = [
  { key: 'hp', label: 'Vida' },
  { key: 'attack', label: 'Ataque' },
  { key: 'defense', label: 'Defensa' },
  { key: 'speed', label: 'Velocidad' },
] as const;
const STAT_BAR_MAX = 120; // una barra llena = 120

/** Botón de criatura para la fila de arriba: ilustración y nombre. */
class CreaturePick extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private img: Phaser.GameObjects.Image;
  private label: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private selected = false;

  constructor(scene: Phaser.Scene, readonly creature: CreatureData, onPress: () => void) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.img = scene.add.image(0, 0, illusKey(creature.id));
    this.label = text(scene, '600', COLORS.text).setText(creature.name).setOrigin(0.5);
    this.add([this.bg, this.img, this.label]);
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
    const sp = Math.max(16, Math.min(w - 6, h - fs * 1.6 - 4));
    this.img.setDisplaySize(sp, sp).setPosition(0, -h / 2 + 2 + sp / 2);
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

/** Ficha de la criatura: ilustración, tipo, papel, estadísticas una debajo de otra y tipos de disco. */
class InfoCard extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private bars: Phaser.GameObjects.Graphics;
  private img: Phaser.GameObjects.Image;
  private chip: TypeChip;
  private nameText: Phaser.GameObjects.Text;
  private roleText: Phaser.GameObjects.Text;
  private statLabels: Phaser.GameObjects.Text[];
  private statValues: Phaser.GameObjects.Text[];
  private totalText: Phaser.GameObjects.Text;
  private discLabel: Phaser.GameObjects.Text;
  private discChips: TypeChip[];
  private editHint: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private c: CreatureData) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.bars = scene.add.graphics();
    this.img = scene.add.image(0, 0, illusKey(c.id));
    this.chip = new TypeChip(scene, c.type);
    this.nameText = text(scene, '700', COLORS.text).setText(c.name).setOrigin(0, 0.5);
    this.roleText = text(scene, '400', COLORS.textSoft).setText(`${c.type} · ${c.role}`).setOrigin(0, 0.5);
    this.statLabels = STAT_ROWS.map((s) => text(scene, '600', COLORS.text).setText(s.label).setOrigin(0, 0.5));
    this.statValues = STAT_ROWS.map((s) => text(scene, '700', COLORS.text).setText(String(c.stats[s.key])).setOrigin(1, 0.5));
    const total = statTotal(c);
    this.totalText = text(scene, '700', total === STAT_TOTAL ? COLORS.text : '#c8402a')
      .setText(total === STAT_TOTAL ? `Total ${total}` : `Total ${total} (las demás: ${STAT_TOTAL})`)
      .setOrigin(1, 0.5);
    this.discLabel = text(scene, '600', COLORS.textSoft).setText('Discos de:').setOrigin(0, 0.5);
    this.discChips = [...DISC_TYPES[c.id], LEARN_RULES.discTypeForAll]
      .filter((t, i, a) => a.indexOf(t) === i)
      .map((t) => new TypeChip(scene, t));
    const changed = ['stats', 'learnset', 'abilities', 'discTypes'].some((k) => isEdited(k as never, c.id));
    this.editHint = text(scene, '600', COLORS.textSoft).setText(changed ? '✎ Editar · cambiado en este aparato' : '✎ Editar').setOrigin(1, 0.5);
    this.add([this.bg, this.bars, this.img, this.chip, this.nameText, this.roleText, ...this.statLabels, ...this.statValues, this.totalText, this.discLabel, ...this.discChips, this.editHint]);
    scene.add.existing(this);
  }

  /** Coloca todo y devuelve su alto. */
  layout(w: number, fs: number): number {
    const pad = Math.round(fs * 0.9);
    const lineH = Math.round(fs * 1.55);
    const chipD = Math.round(fs * 1.6);
    const contentH = chipD + fs * 1.4 + lineH * 4 + fs * 1.2 + chipD;
    const imgS = Math.round(Math.min(contentH, w * 0.34, 260));
    const h = Math.round(Math.max(imgS, contentH) + pad * 2);
    this.setSize(w, h);
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    this.img.setDisplaySize(imgS, imgS).setPosition(-w / 2 + pad + imgS / 2, 0);

    const tx = -w / 2 + pad * 2 + imgS;
    const colW = Math.min(w / 2 - pad - tx, fs * 22);
    let y = -h / 2 + pad + chipD / 2;
    this.chip.setDiameter(chipD).setPosition(tx + chipD / 2, y);
    this.nameText.setFontSize(Math.round(fs * 1.3)).setPosition(tx + chipD + 8, y);
    this.editHint.setFontSize(Math.round(fs * 0.85)).setPosition(w / 2 - pad, y);
    y += chipD / 2 + fs * 0.7;
    this.roleText.setFontSize(Math.round(fs * 0.9)).setPosition(tx, y);
    y += fs * 0.7 + lineH / 2;

    // Estadísticas: nombre · barra · número, una debajo de otra.
    this.bars.clear();
    const labelW = fs * 5.2;
    const numW = fs * 2.4;
    const barX = tx + labelW;
    const barW = Math.max(20, colW - labelW - numW - 6);
    STAT_ROWS.forEach((s, i) => {
      const v = this.c.stats[s.key];
      this.statLabels[i].setFontSize(Math.round(fs * 0.9)).setPosition(tx, y);
      this.statValues[i].setFontSize(Math.round(fs * 0.95)).setText(String(v)).setPosition(tx + colW, y);
      this.bars.fillStyle(COLORS.hpTrack, 1).fillRoundedRect(barX, y - 4, barW, 8, 4);
      this.bars.fillStyle(COLORS.buttonFill, 1).fillRoundedRect(barX, y - 4, Math.max(8, barW * Math.min(1, v / STAT_BAR_MAX)), 8, 4);
      y += lineH;
    });
    this.totalText.setFontSize(Math.round(fs * 0.85)).setPosition(tx + colW, y - lineH * 0.25);
    y += fs * 0.9;
    this.discLabel.setFontSize(Math.round(fs * 0.85)).setPosition(tx, y);
    let x = tx + this.discLabel.width + 8;
    for (const ch of this.discChips) {
      ch.setDiameter(chipD).setPosition(x + chipD / 2, y);
      x += chipD + 6;
    }
    return h;
  }
}

/** Fila de habilidad: rango, nombre y qué hace. */
class AbilityRow extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private rankText: Phaser.GameObjects.Text;
  private nameText: Phaser.GameObjects.Text;
  private descText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private rank: string, private name0: string, private desc: string) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.rankText = text(scene, '700', '#ffffff').setText(rank).setOrigin(0.5);
    this.nameText = text(scene, '700', COLORS.text).setOrigin(0, 0.5);
    this.descText = text(scene, '400', COLORS.textSoft).setOrigin(0, 0.5);
    this.add([this.bg, this.rankText, this.nameText, this.descText]);
    scene.add.existing(this);
  }

  layout(w: number, h: number, fs: number): this {
    this.setSize(w, h);
    const pad = Math.round(fs * 0.8);
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1).fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(14, h * 0.25));
    const d = Math.round(fs * 1.9);
    const cx = -w / 2 + pad + d / 2;
    this.bg.fillStyle(COLORS.buttonFill, 1).fillRoundedRect(cx - d / 2, -d / 2, d, d, 8);
    this.rankText.setFontSize(fs).setPosition(cx, 0);
    const tx = cx + d / 2 + pad;
    this.nameText.setFontSize(fs).setPosition(tx, -fs * 0.6);
    fitText(this.nameText, this.name0, w / 2 - pad - tx);
    this.descText.setFontSize(Math.round(fs * 0.8)).setPosition(tx, fs * 0.65);
    fitText(this.descText, this.desc, w / 2 - pad - tx);
    return this;
  }
}

/** Enciclopedia, pestaña Criaturas: ficha, habilidades y qué aprende cada una. */
export class DexScene extends Phaser.Scene {
  private current = CREATURES[0].id;
  private picks: CreaturePick[] = [];
  private list!: ScrollList;
  private topBg!: Phaser.GameObjects.Graphics;
  private tabs!: Tabs;
  private backButton!: Button;
  private changesButton!: Button;
  private sheet!: MoveSheet;

  constructor() {
    super('Dex');
  }

  init(data: { id?: string }): void {
    if (data?.id) this.current = data.id;
    this.picks = [];
  }

  preload(): void {
    for (const c of CREATURES) {
      if (!this.textures.exists(illusKey(c.id))) this.load.image(illusKey(c.id), `assets/ilustraciones/${c.id}.png`);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.sheet = new MoveSheet(this);
    const back = () => ({ key: 'Dex', data: { id: this.current } });
    this.sheet.onEdit = (m) => openForm(this, moveForm(m.id, back()));
    this.list = new ScrollList(this, () => this.sheet.isOpen);
    this.topBg = this.add.graphics().setDepth(DEPTH_TOP);
    this.tabs = makeTabs(this, 'Dex');
    this.backButton = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary').setDepth(DEPTH_TOP);
    const n = editedList().length;
    this.changesButton = new Button(this, n ? `Cambios (${n})` : 'Cambios', () => openForm(this, changesForm(back())), 'secondary').setDepth(DEPTH_TOP);
    this.picks = CREATURES.map((c) => new CreaturePick(this, c, () => this.select(c.id)).setDepth(DEPTH_TOP));

    this.input.on('pointerup', () => {
      if (this.sheet.isOpen && this.time.now - this.sheet.openedAt > 150) this.sheet.close();
    });
    const kb = this.input.keyboard;
    kb?.on('keydown-RIGHT', () => this.stepCreature(1));
    kb?.on('keydown-LEFT', () => this.stepCreature(-1));
    kb?.on('keydown-E', () => this.edit());
    kb?.on('keydown-ESC', () => (this.sheet.isOpen ? this.sheet.close() : this.backButton.press()));

    this.select(this.current);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private edit(): void {
    openForm(this, creatureForm(this.current, { key: 'Dex', data: { id: this.current } }));
  }

  private stepCreature(d: number): void {
    const i = CREATURES.findIndex((c) => c.id === this.current);
    this.select(CREATURES[(i + d + CREATURES.length) % CREATURES.length].id);
  }

  /** Muestra la ficha de una criatura: se rehace la lista de abajo. */
  private select(id: string): void {
    this.current = id;
    this.list.clear();
    this.list.scrollTo(0);
    const c = CREATURES.find((x) => x.id === id)!;
    const title = (t: string) => text(this, '700', COLORS.text).setText(t).setOrigin(0, 0.5);
    const openMove = (moveId: string) => () => this.sheet.open(getMove(moveId));

    this.list.add({ obj: new InfoCard(this, c), h: 0, tap: () => this.edit() });
    this.list.add({ obj: title('Habilidades (desde el rango C)'), h: 0 });
    ABILITY_RANKS.forEach((rank, k) => {
      const aid = CREATURE_ABILITIES[c.id][k];
      const a = aid ? ABILITIES[aid] : null;
      this.list.add({ obj: new AbilityRow(this, rank, a?.name ?? '— Ninguna —', a?.description ?? ''), h: 0, tap: () => this.edit() });
    });
    this.list.add({ obj: title(`Por nivel (${LEARNSETS[c.id].length})`), h: 0 });
    for (const e of LEARNSETS[c.id]) {
      this.list.add({ obj: new MoveRow(this, getMove(e.moveId), `Nv. ${e.level}`), h: 0, tap: openMove(e.moveId) });
    }
    const discs = DISCS.filter((d) => canUseDisc(c.id, d));
    this.list.add({ obj: title(`Con discos (${discs.length})`), h: 0 });
    for (const d of discs) this.list.add({ obj: new MoveRow(this, getMove(d.moveId), d.id), h: 0, tap: openMove(d.moveId) });
    this.picks.forEach((p) => p.setSelected(p.creature.id === id));
    this.layout();
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
    const gap = Math.round(margin * 0.6);
    const headerBottom = layoutHeader(this, this.backButton, this.tabs, this.changesButton);

    // Fila de criaturas.
    const n = this.picks.length;
    const pickW = Math.min(90, (width - margin * 2 - gap * (n - 1)) / n);
    const pickH = Math.round(Phaser.Math.Clamp(short * 0.17, 54, 96));
    const rowW = n * pickW + (n - 1) * gap;
    const py = headerBottom + gap + pickH / 2;
    this.picks.forEach((p, i) => p.layout(pickW, pickH).setPosition(width / 2 - rowW / 2 + pickW / 2 + i * (pickW + gap), py));
    this.list.top = Math.round(py + pickH / 2 + gap);
    this.topBg.clear().fillStyle(COLORS.background, 1).fillRect(0, 0, width, this.list.top);

    // Lista de abajo.
    const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
    const w = Math.min(width - margin * 2, 900);
    const x0 = width / 2 - w / 2;
    const colW = Math.round(fs * 3.6);
    const colAcc = w / 2 - margin * 0.6 - colW / 2;
    const colPower = colAcc - colW;
    for (const it of this.list.items) {
      const o = it.obj;
      if (o instanceof InfoCard) {
        it.h = o.layout(w, fs);
        o.setX(width / 2);
      } else if (o instanceof MoveRow) {
        it.h = Math.round(fs * 3.2);
        o.layout(w, it.h, fs, colPower, colAcc, colW).setX(width / 2);
      } else if (o instanceof AbilityRow) {
        it.h = Math.round(fs * 3);
        o.layout(w, it.h, fs).setX(width / 2);
      } else {
        (o as Phaser.GameObjects.Text).setFontSize(Math.round(fs * 1.05)).setX(x0 + 4);
        it.h = Math.round(fs * 2.2);
      }
    }
    this.list.measure(margin);
    this.sheet.layout();
    void height;
  }
}
