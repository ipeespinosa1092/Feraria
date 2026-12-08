import Phaser from 'phaser';
import { ALL_MOVES, type MoveData } from '../data/moves';
import { TYPES, type TypeId } from '../data/types';
import { Button } from '../ui/Button';
import { makePressable } from '../ui/pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import { TypeChip } from '../ui/TypeChip';

const TYPE_IDS = Object.keys(TYPES) as TypeId[];
type Filter = TypeId | 'all';
type SortMode = 'type' | 'power' | 'name';
const SORT_LABEL: Record<SortMode, string> = { type: 'Orden: tipo', power: 'Orden: potencia', name: 'Orden: nombre' };
const SORT_NEXT: Record<SortMode, SortMode> = { type: 'power', power: 'name', name: 'type' };
const DEPTH_TOP = 10; // la cabecera tapa las filas que suben por debajo

/** Texto que no cabe: se corta con "…". */
function fitText(t: Phaser.GameObjects.Text, full: string, maxW: number): void {
  t.setText(full);
  if (t.width <= maxW || maxW <= 0) return;
  let lo = 0;
  let hi = full.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    t.setText(full.slice(0, mid).trimEnd() + '…');
    if (t.width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  t.setText(full.slice(0, lo).trimEnd() + '…');
}

/** Botón de filtro: "Todos" o el icono de un tipo, con cuántos ataques hay. */
class FilterPill extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private chip: TypeChip | null = null;
  private label: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private selected = false;

  constructor(
    scene: Phaser.Scene,
    readonly filter: Filter,
    count: number,
    onPress: () => void,
  ) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, 0, filter === 'all' ? `Todos ${count}` : String(count), {
        fontFamily: FONT_FAMILY,
        fontStyle: '600',
        color: COLORS.text,
      })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION);
    this.add([this.bg, this.label]);
    if (filter !== 'all') {
      this.chip = new TypeChip(scene, filter);
      this.add(this.chip);
    }
    scene.add.existing(this);
    this.hitZone = makePressable(this, onPress);
  }

  /** Ancho que necesita con este tamaño de letra. */
  measure(fs: number): number {
    this.label.setFontSize(fs);
    const chipD = Math.round(fs * 1.6);
    return Math.round((this.chip ? chipD + 4 : 0) + this.label.width + fs * 1.1);
  }

  setSelected(on: boolean): void {
    this.selected = on;
    this.redraw();
  }

  layout(w: number, h: number, fs: number): this {
    this.setSize(w, h);
    this.hitZone.setSize(w, h);
    this.label.setFontSize(fs);
    const chipD = Math.round(Math.min(fs * 1.6, h - 6));
    const contentW = (this.chip ? chipD + 4 : 0) + this.label.width;
    let x = -contentW / 2;
    if (this.chip) {
      this.chip.setDiameter(chipD).setPosition(x + chipD / 2, 0);
      x += chipD + 4;
    }
    this.label.setPosition(x, 0);
    this.redraw();
    return this;
  }

  private redraw(): void {
    const w = this.width;
    const h = this.height;
    this.bg.clear();
    this.bg.fillStyle(this.selected ? COLORS.buttonFill : COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    if (!this.selected) {
      this.bg.lineStyle(1.5, COLORS.panelBorder, 1);
      this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    }
    this.label.setColor(this.selected ? COLORS.buttonText : COLORS.text);
  }
}

/** Una fila de la lista: icono, nombre, descripción, potencia y precisión. */
class MoveRow extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private chip: TypeChip;
  private nameText: Phaser.GameObjects.Text;
  private descText: Phaser.GameObjects.Text;
  private powerText: Phaser.GameObjects.Text;
  private accText: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    readonly move: MoveData,
  ) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.chip = new TypeChip(scene, move.type);
    const style = (weight: string, color: string) => ({ fontFamily: FONT_FAMILY, fontStyle: weight, color });
    this.nameText = scene.add.text(0, 0, move.name, style('700', COLORS.text)).setOrigin(0, 0.5);
    this.descText = scene.add.text(0, 0, '', style('400', COLORS.textSoft)).setOrigin(0, 0.5);
    this.powerText = scene.add
      .text(0, 0, move.power > 0 ? String(move.power) : '—', style('700', COLORS.text))
      .setOrigin(0.5);
    this.accText = scene.add.text(0, 0, `${move.accuracy} %`, style('600', COLORS.text)).setOrigin(0.5);
    for (const t of [this.nameText, this.descText, this.powerText, this.accText]) t.setResolution(TEXT_RESOLUTION);
    this.add([this.bg, this.chip, this.nameText, this.descText, this.powerText, this.accText]);
    scene.add.existing(this);
  }

  layout(w: number, h: number, fs: number, colPower: number, colAcc: number, colW: number): this {
    this.setSize(w, h);
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(14, h * 0.25));
    this.bg.fillStyle(TYPES[this.move.type].color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, 6, h, { tl: Math.min(14, h * 0.25), bl: Math.min(14, h * 0.25), tr: 0, br: 0 });
    const pad = Math.round(fs * 0.8);
    const chipD = Math.round(Math.min(h * 0.55, fs * 2));
    const left = -w / 2 + 6 + pad;
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const tx = left + chipD + pad * 0.8;
    const textW = colPower - colW / 2 - pad - tx;
    this.nameText.setFontSize(fs).setPosition(tx, -fs * 0.6);
    fitText(this.nameText, this.move.name, textW);
    this.descText.setFontSize(Math.round(fs * 0.78)).setPosition(tx, fs * 0.65);
    fitText(this.descText, this.move.description, textW);
    this.powerText.setFontSize(fs).setPosition(colPower, 0);
    this.accText.setFontSize(Math.round(fs * 0.9)).setPosition(colAcc, 0);
    return this;
  }
}

/** Lista de todos los ataques, con filtro por tipo y orden. Solo para consultar. */
export class MovesScene extends Phaser.Scene {
  private filter: Filter = 'all';
  private sort: SortMode = 'type';
  private pills: FilterPill[] = [];
  private rows: MoveRow[] = [];
  private visible: MoveRow[] = [];
  private topBg!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private colHeads!: { power: Phaser.GameObjects.Text; acc: Phaser.GameObjects.Text };
  private backButton!: Button;
  private sortButton!: Button;
  private emptyText!: Phaser.GameObjects.Text;
  private listTop = 0;
  private rowH = 56;
  private rowGap = 8;
  private scrollY = 0;
  private maxScroll = 0;
  private drag: { y: number; scroll: number } | null = null;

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
    this.title = this.add
      .text(0, 0, 'Ataques', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION)
      .setDepth(DEPTH_TOP);
    const headStyle = { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.textSoft };
    this.colHeads = {
      power: this.add.text(0, 0, 'Pot.', headStyle).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_TOP),
      acc: this.add.text(0, 0, 'Prec.', headStyle).setOrigin(0.5).setResolution(TEXT_RESOLUTION).setDepth(DEPTH_TOP),
    };
    this.backButton = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary');
    this.sortButton = new Button(this, SORT_LABEL[this.sort], () => this.nextSort(), 'secondary');
    this.backButton.setDepth(DEPTH_TOP);
    this.sortButton.setDepth(DEPTH_TOP);

    const filters: Filter[] = ['all', ...TYPE_IDS];
    this.pills = filters.map((f) => {
      const n = f === 'all' ? ALL_MOVES.length : ALL_MOVES.filter((m) => m.type === f).length;
      return new FilterPill(this, f, n, () => this.setFilter(f)).setDepth(DEPTH_TOP);
    });
    this.emptyText = this.add
      .text(0, 0, 'No hay ataques de este tipo.', { fontFamily: FONT_FAMILY, color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    // Desplazar la lista: arrastrando con el dedo o el ratón, con la rueda o con las flechas.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y > this.listTop) this.drag = { y: p.y, scroll: this.scrollY };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.drag && p.isDown) this.scrollTo(this.drag.scroll - (p.y - this.drag.y));
    });
    this.input.on('pointerup', () => (this.drag = null));
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.scrollTo(this.scrollY + dy));
    const kb = this.input.keyboard;
    kb?.on('keydown-DOWN', () => this.scrollTo(this.scrollY + this.rowH + this.rowGap));
    kb?.on('keydown-UP', () => this.scrollTo(this.scrollY - this.rowH - this.rowGap));
    kb?.on('keydown-RIGHT', () => this.stepFilter(1));
    kb?.on('keydown-LEFT', () => this.stepFilter(-1));
    kb?.on('keydown-O', () => this.sortButton.press());
    kb?.on('keydown-ESC', () => this.backButton.press());

    this.applyFilter();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private setFilter(f: Filter): void {
    this.filter = f;
    this.scrollY = 0;
    this.applyFilter();
    this.layout();
  }

  private stepFilter(d: number): void {
    const all: Filter[] = ['all', ...TYPE_IDS];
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
    this.visible = this.rows
      .filter((r) => this.filter === 'all' || r.move.type === this.filter)
      .sort((a, b) => {
        if (this.sort === 'power') return b.move.power - a.move.power || a.move.name.localeCompare(b.move.name);
        if (this.sort === 'name') return a.move.name.localeCompare(b.move.name, 'es');
        return typeOrder(a.move) - typeOrder(b.move) || a.move.power - b.move.power;
      });
    for (const r of this.rows) r.setVisible(false);
    this.pills.forEach((p) => p.setSelected(p.filter === this.filter));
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

    // Fila de arriba: Volver · título · orden.
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 38, 52));
    const backW = Math.round(btnH * 2.2);
    const sortW = Math.round(btnH * 3.6);
    this.backButton.resize(backW, btnH).setPosition(margin + backW / 2, margin + btnH / 2);
    this.sortButton.resize(sortW, btnH).setPosition(width - margin - sortW / 2, margin + btnH / 2);
    const titleFs = Math.round(Phaser.Math.Clamp(btnH * 0.6, 18, 30));
    this.title.setFontSize(titleFs).setPosition(width / 2, margin + btnH / 2);
    this.title.setVisible(width - backW - sortW - margin * 4 > this.title.width);

    // Filtros por tipo: en una fila si caben; si no, en dos.
    const pillH = Math.round(Phaser.Math.Clamp(short * 0.075, 30, 40));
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
  }
}
