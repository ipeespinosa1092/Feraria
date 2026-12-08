import Phaser from 'phaser';
import { DISCS, discForMove } from '../data/learnsets';
import { ALL_MOVES, type MoveData } from '../data/moves';
import { TYPES, type TypeId } from '../data/types';
import { Button } from '../ui/Button';
import { DEPTH_TOP, FilterPill, makeTabs, MoveRow, MoveSheet } from '../ui/dexParts';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

const TYPE_IDS = Object.keys(TYPES) as TypeId[];
type Filter = TypeId | 'all' | 'discs';
type SortMode = 'type' | 'power' | 'name';
const SORT_LABEL: Record<SortMode, string> = { type: 'Orden: tipo', power: 'Orden: potencia', name: 'Orden: nombre' };
const SORT_NEXT: Record<SortMode, SortMode> = { type: 'power', power: 'name', name: 'type' };
const TAP_SLOP = 8; // si el dedo se mueve menos que esto, es un toque (no un arrastre)

/** Enciclopedia, pestaña Ataques: todos los ataques, con filtros y orden. Tocar uno abre su ficha. */
export class MovesScene extends Phaser.Scene {
  private filter: Filter = 'all';
  private sort: SortMode = 'type';
  private pills: FilterPill[] = [];
  private rows: MoveRow[] = [];
  private visible: MoveRow[] = [];
  private topBg!: Phaser.GameObjects.Graphics;
  private tabs!: { creatures: Button; moves: Button };
  private colHeads!: { power: Phaser.GameObjects.Text; acc: Phaser.GameObjects.Text };
  private backButton!: Button;
  private sortButton!: Button;
  private emptyText!: Phaser.GameObjects.Text;
  private sheet!: MoveSheet;
  private listTop = 0;
  private rowH = 56;
  private rowGap = 8;
  private scrollY = 0;
  private maxScroll = 0;
  private drag: { y: number; scroll: number; moved: boolean } | null = null;

  constructor() {
    super('Moves');
  }

  init(): void {
    this.pills = [];
    this.rows = [];
    this.scrollY = 0;
    this.drag = null;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.rows = ALL_MOVES.map((m) => new MoveRow(this, m));

    this.topBg = this.add.graphics().setDepth(DEPTH_TOP);
    this.tabs = makeTabs(this, 'Moves');
    const headStyle = { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.textSoft };
    this.colHeads = {
      power: this.add.text(0, 0, 'Pot.', headStyle).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_TOP),
      acc: this.add.text(0, 0, 'Prec.', headStyle).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_TOP),
    };
    this.backButton = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary');
    this.sortButton = new Button(this, SORT_LABEL[this.sort], () => this.nextSort(), 'secondary');
    this.backButton.setDepth(DEPTH_TOP);
    this.sortButton.setDepth(DEPTH_TOP);

    this.pills = [
      new FilterPill(this, 'all', `Todos ${ALL_MOVES.length}`, null, () => this.setFilter('all')),
      new FilterPill(this, 'discs', `Discos ${DISCS.length}`, null, () => this.setFilter('discs')),
      ...TYPE_IDS.map(
        (t) => new FilterPill(this, t, String(ALL_MOVES.filter((m) => m.type === t).length), t, () => this.setFilter(t)),
      ),
    ];
    this.pills.forEach((p) => p.setDepth(DEPTH_TOP));
    this.emptyText = this.add
      .text(0, 0, 'No hay ataques aquí.', { fontFamily: FONT_FAMILY, color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.sheet = new MoveSheet(this);

    // Arrastrar mueve la lista; un toque sin arrastrar abre la ficha del ataque.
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
        const m = this.moveAt(p.y);
        if (m) this.sheet.open(m);
      }
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.scrollTo(this.scrollY + dy));
    const kb = this.input.keyboard;
    kb?.on('keydown-DOWN', () => this.scrollTo(this.scrollY + this.rowH + this.rowGap));
    kb?.on('keydown-UP', () => this.scrollTo(this.scrollY - this.rowH - this.rowGap));
    kb?.on('keydown-RIGHT', () => this.stepFilter(1));
    kb?.on('keydown-LEFT', () => this.stepFilter(-1));
    kb?.on('keydown-O', () => this.sortButton.press());
    kb?.on('keydown-ESC', () => (this.sheet.isOpen ? this.sheet.close() : this.backButton.press()));

    this.applyFilter();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  /** El ataque de la fila que hay a esa altura de la pantalla. */
  private moveAt(y: number): MoveData | null {
    const step = this.rowH + this.rowGap;
    const local = y - this.listTop - this.rowGap + this.scrollY;
    const i = Math.floor(local / step);
    if (i < 0 || i >= this.visible.length || local - i * step > this.rowH) return null;
    return this.visible[i].move;
  }

  private setFilter(f: Filter): void {
    this.filter = f;
    this.scrollY = 0;
    this.applyFilter();
    this.layout();
  }

  private stepFilter(d: number): void {
    const all: Filter[] = ['all', 'discs', ...TYPE_IDS];
    const i = all.indexOf(this.filter);
    this.setFilter(all[(i + d + all.length) % all.length]);
  }

  private nextSort(): void {
    this.sort = SORT_NEXT[this.sort];
    this.sortButton.setLabel(SORT_LABEL[this.sort]);
    this.applyFilter();
    this.layout();
  }

  private applyFilter(): void {
    const typeOrder = (m: MoveData) => TYPE_IDS.indexOf(m.type);
    const discNum = (m: MoveData) => discForMove(m.id)?.id ?? '';
    this.visible = this.rows
      .filter((r) => {
        if (this.filter === 'all') return true;
        if (this.filter === 'discs') return !!discForMove(r.move.id);
        return r.move.type === this.filter;
      })
      .sort((a, b) => {
        if (this.sort === 'power') return b.move.power - a.move.power || a.move.name.localeCompare(b.move.name);
        if (this.sort === 'name') return a.move.name.localeCompare(b.move.name, 'es');
        if (this.filter === 'discs') return discNum(a.move).localeCompare(discNum(b.move));
        return typeOrder(a.move) - typeOrder(b.move) || a.move.power - b.move.power;
      });
    for (const r of this.rows) r.setVisible(false);
    this.pills.forEach((p) => p.setSelected(p.key === this.filter));
    this.emptyText.setVisible(this.visible.length === 0);
  }

  private scrollTo(y: number): void {
    this.scrollY = Phaser.Math.Clamp(y, 0, this.maxScroll);
    this.placeRows();
  }

  private placeRows(): void {
    const { height } = this.scale;
    const step = this.rowH + this.rowGap;
    this.visible.forEach((r, i) => {
      const y = this.listTop + this.rowGap + i * step + this.rowH / 2 - this.scrollY;
      r.setY(y);
      r.setVisible(y + this.rowH / 2 > this.listTop && y - this.rowH / 2 < height);
    });
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
    const gap = Math.round(margin * 0.6);

    // Fila de arriba: Volver · pestañas · orden.
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 36, 50));
    const backW = Math.round(btnH * 2.1);
    const sortW = Math.round(btnH * 3.5);
    this.backButton.resize(backW, btnH).setPosition(margin + backW / 2, margin + btnH / 2);
    this.sortButton.resize(sortW, btnH).setPosition(width - margin - sortW / 2, margin + btnH / 2);
    const tabW = Math.min(Math.round(btnH * 3), (width - backW - sortW - margin * 4 - gap) / 2);
    this.tabs.creatures.resize(tabW, btnH).setPosition(width / 2 - gap / 2 - tabW / 2, margin + btnH / 2);
    this.tabs.moves.resize(tabW, btnH).setPosition(width / 2 + gap / 2 + tabW / 2, margin + btnH / 2);

    // Filtros: en una fila si caben; si no, en dos.
    const pillH = Math.round(Phaser.Math.Clamp(short * 0.075, 28, 38));
    const pillFs = Math.round(pillH * 0.4);
    const avail = width - margin * 2;
    const widths = this.pills.map((p) => p.measure(pillFs));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    const lines: number[][] = total <= avail ? [this.pills.map((_, i) => i)] : [[], []];
    if (lines.length === 2) {
      const half = Math.ceil(this.pills.length / 2);
      this.pills.forEach((_, i) => lines[i < half ? 0 : 1].push(i));
    }
    let y = margin + btnH + gap + pillH / 2;
    for (const line of lines) {
      const lineW = line.reduce((a, i) => a + widths[i], 0) + gap * (line.length - 1);
      const scale = lineW > avail ? avail / lineW : 1;
      let x = width / 2 - (lineW * scale) / 2;
      for (const i of line) {
        const w = widths[i] * scale;
        this.pills[i].layout(w, pillH, pillFs).setPosition(x + w / 2, y);
        x += w + gap * scale;
      }
      y += pillH + gap * 0.7;
    }

    // Cabecera de columnas y lista.
    const fs = Math.round(Phaser.Math.Clamp(short * 0.042, 13, 18));
    this.rowH = Math.round(fs * 3.2);
    this.rowGap = Math.round(gap * 0.7);
    const rowW = Math.min(width - margin * 2, 900);
    const colW = Math.round(fs * 3.6);
    const right = width / 2 + rowW / 2 - margin * 0.6;
    const colAcc = right - colW / 2;
    const colPower = colAcc - colW;
    const headFs = Math.round(fs * 0.75);
    const headY = y - gap * 0.2 + headFs * 0.5;
    this.colHeads.power.setFontSize(headFs).setPosition(colPower, headY);
    this.colHeads.acc.setFontSize(headFs).setPosition(colAcc, headY);
    this.listTop = Math.round(headY + headFs * 0.9);

    this.topBg.clear();
    this.topBg.fillStyle(COLORS.background, 1);
    this.topBg.fillRect(0, 0, width, this.listTop);

    for (const r of this.rows) r.layout(rowW, this.rowH, fs, colPower - width / 2, colAcc - width / 2, colW).setX(width / 2);
    const contentH = this.visible.length * (this.rowH + this.rowGap) + this.rowGap + margin;
    this.maxScroll = Math.max(0, contentH - (height - this.listTop));
    this.emptyText.setFontSize(fs).setPosition(width / 2, this.listTop + 60);
    this.scrollTo(this.scrollY);
    this.sheet.layout();
  }
}
