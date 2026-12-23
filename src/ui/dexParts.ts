// Piezas de la Enciclopedia (pestañas Criaturas y Ataques).
import Phaser from 'phaser';
import { discForMove, discLearners, levelLearners } from '../data/learnsets';
import type { MoveData } from '../data/moves';
import { TYPES, type TypeId } from '../data/types';
import { Button } from './Button';
import { makePressable } from './pressable';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

export const DEPTH_TOP = 10; // la cabecera tapa las filas que suben por debajo
export const DEPTH_SHEET = 20; // ficha de un ataque, encima de todo

const STATUS_NAME = { burn: 'Quema', poison: 'Envenena', paralysis: 'Paraliza', sleep: 'Duerme' } as const;
const STAT_NAME = { attack: 'Ataque', defense: 'Defensa', speed: 'Velocidad' } as const;

/** Texto que no cabe: se corta con "…". */
export function fitText(t: Phaser.GameObjects.Text, full: string, maxW: number): void {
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

const textStyle = (weight: string, color: string) => ({ fontFamily: FONT_FAMILY, fontStyle: weight, color });

/** Botón de filtro: un texto ("Todos 72", "Discos 24") o el icono de un tipo con su número. */
export class FilterPill extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private chip: TypeChip | null = null;
  private label: Phaser.GameObjects.Text;
  private hitZone: Phaser.Geom.Rectangle;
  private selected = false;

  constructor(scene: Phaser.Scene, readonly key: string, text: string, type: TypeId | null, onPress: () => void) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.label = scene.add.text(0, 0, text, textStyle('600', COLORS.text)).setOrigin(0, 0.5).setResolution(TEXT_RESOLUTION);
    this.add([this.bg, this.label]);
    if (type) {
      this.chip = new TypeChip(scene, type);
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

/**
 * Una fila de ataque: (etiqueta a la izquierda, como "Nv. 5" o "D03"), icono, nombre,
 * marca de disco, descripción, potencia y precisión.
 */
export class MoveRow extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private chip: TypeChip;
  private prefixText: Phaser.GameObjects.Text | null = null;
  private nameText: Phaser.GameObjects.Text;
  private discText: Phaser.GameObjects.Text | null = null;
  private descText: Phaser.GameObjects.Text;
  private powerText: Phaser.GameObjects.Text;
  private accText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, readonly move: MoveData, prefix?: string) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.chip = new TypeChip(scene, move.type);
    this.nameText = scene.add.text(0, 0, move.name, textStyle('700', COLORS.text)).setOrigin(0, 0.5);
    this.descText = scene.add.text(0, 0, '', textStyle('400', COLORS.textSoft)).setOrigin(0, 0.5);
    this.powerText = scene.add.text(0, 0, move.power > 0 ? String(move.power) : '—', textStyle('700', COLORS.text)).setOrigin(0.5);
    this.accText = scene.add.text(0, 0, `${move.accuracy} %`, textStyle('600', COLORS.text)).setOrigin(0.5);
    const parts: Phaser.GameObjects.GameObject[] = [this.bg, this.chip, this.nameText, this.descText, this.powerText, this.accText];
    if (prefix) {
      this.prefixText = scene.add.text(0, 0, prefix, textStyle('700', COLORS.textSoft)).setOrigin(0.5);
      parts.push(this.prefixText);
    }
    const disc = discForMove(move.id);
    if (disc) {
      this.discText = scene.add
        .text(0, 0, disc.id, { ...textStyle('700', '#ffffff'), backgroundColor: '#1f2430', padding: { x: 5, y: 1 } })
        .setOrigin(0, 0.5);
      parts.push(this.discText);
    }
    for (const t of [this.nameText, this.descText, this.powerText, this.accText, this.prefixText, this.discText]) {
      t?.setResolution(TEXT_RESOLUTION);
    }
    this.add(parts);
    scene.add.existing(this);
  }

  /** colPower y colAcc: posición (respecto al centro de la fila) de las columnas de potencia y precisión. */
  layout(w: number, h: number, fs: number, colPower: number, colAcc: number, colW: number): this {
    this.setSize(w, h);
    const r = Math.min(14, h * 0.25);
    this.bg.clear();
    this.bg.fillStyle(COLORS.panel, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.fillStyle(TYPES[this.move.type].color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, 6, h, { tl: r, bl: r, tr: 0, br: 0 });
    const pad = Math.round(fs * 0.8);
    let left = -w / 2 + 6 + pad;
    if (this.prefixText) {
      const pw = Math.round(fs * 3.2);
      this.prefixText.setFontSize(Math.round(fs * 0.85)).setPosition(left + pw / 2, 0);
      left += pw;
    }
    const chipD = Math.round(Math.min(h * 0.55, fs * 2));
    this.chip.setDiameter(chipD).setPosition(left + chipD / 2, 0);
    const tx = left + chipD + pad * 0.8;
    const textW = colPower - colW / 2 - pad - tx;
    let nameW = textW;
    if (this.discText) {
      this.discText.setFontSize(Math.round(fs * 0.7));
      nameW = textW - this.discText.width - 6;
    }
    this.nameText.setFontSize(fs).setPosition(tx, -fs * 0.6);
    fitText(this.nameText, this.move.name, nameW);
    this.discText?.setPosition(tx + this.nameText.width + 6, -fs * 0.6);
    this.descText.setFontSize(Math.round(fs * 0.78)).setPosition(tx, fs * 0.65);
    fitText(this.descText, this.move.description, textW);
    this.powerText.setFontSize(fs).setPosition(colPower, 0);
    this.accText.setFontSize(Math.round(fs * 0.9)).setPosition(colAcc, 0);
    return this;
  }
}

/** Resumen de los efectos de un ataque en palabras ("Quema 10 % · Ataca primero…"). */
export function effectSummary(m: MoveData): string {
  const out: string[] = [];
  if (m.status) out.push(`${STATUS_NAME[m.status.id]} ${m.status.chance < 100 ? `(${m.status.chance} %)` : ''}`.trim());
  for (const s of m.stats ?? []) {
    const who = s.target === 'self' ? 'propia' : 'de la rival';
    out.push(`${s.stages > 0 ? 'Sube' : 'Baja'} ${STAT_NAME[s.stat]} ${who} ${s.stages > 0 ? '+' : ''}${s.stages}${s.chance ? ` (${s.chance} %)` : ''}`);
  }
  if (m.heal) out.push('Cura la mitad de la vida');
  if (m.drain) out.push('Recupera la mitad del daño');
  if (m.recoil) out.push('Rebote');
  if (m.priority) out.push('Ataca primero');
  if (m.highCrit) out.push('Crítico fácil');
  if (m.hits) out.push(`Golpea ${m.hits[0]} a ${m.hits[1]} veces`);
  return out.join(' · ');
}

/** Ficha de un ataque, encima de todo: qué hace, quién lo aprende por nivel y con disco. Se cierra tocando. */
export class MoveSheet extends Phaser.GameObjects.Container {
  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Graphics;
  private chip: TypeChip;
  private title: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private hint: Phaser.GameObjects.Text;
  private move: MoveData | null = null;
  private editButton: Button;
  openedAt = 0;
  /** Qué hacer al tocar «Editar» (lo pone cada pantalla). */
  onEdit: ((m: MoveData) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.dim = scene.add.rectangle(0, 0, 10, 10, 0x1f2430, 0.45).setOrigin(0, 0);
    this.panel = scene.add.graphics();
    this.chip = new TypeChip(scene, 'Fera');
    this.title = scene.add.text(0, 0, '', textStyle('700', COLORS.text)).setOrigin(0, 0.5).setResolution(TEXT_RESOLUTION);
    this.bodyText = scene.add.text(0, 0, '', { ...textStyle('400', COLORS.text), lineSpacing: 4 }).setResolution(TEXT_RESOLUTION);
    this.hint = scene.add
      .text(0, 0, 'Toca para cerrar', textStyle('400', COLORS.textSoft))
      .setOrigin(0.5, 1)
      .setResolution(TEXT_RESOLUTION);
    this.editButton = new Button(scene, 'Editar', () => this.move && this.onEdit?.(this.move));
    this.add([this.dim, this.panel, this.chip, this.title, this.bodyText, this.hint, this.editButton]);
    this.setDepth(DEPTH_SHEET).setVisible(false);
    scene.add.existing(this);
  }

  get isOpen(): boolean {
    return this.visible;
  }

  open(m: MoveData): void {
    this.move = m;
    this.openedAt = this.scene.time.now;
    this.setVisible(true);
    this.layout();
  }

  close(): void {
    this.setVisible(false);
  }

  layout(): void {
    const m = this.move;
    if (!m || !this.visible) return;
    const { width, height } = this.scene.scale;
    const short = Math.min(width, height);
    const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
    const w = Math.min(width - 24, 620);
    const pad = Math.round(fs * 1.2);
    this.dim.setSize(width, height);

    const byLevel = levelLearners(m.id);
    const disc = discForMove(m.id);
    const lines: string[] = [
      `${m.type} · ${m.power > 0 ? `Potencia ${m.power}` : 'Sin daño'} · Precisión ${m.accuracy} % · ${m.uses} usos`,
      m.description,
    ];
    const eff = effectSummary(m);
    if (eff) lines.push(eff);
    lines.push('');
    lines.push(
      byLevel.length
        ? `Por nivel: ${byLevel.map((x) => `${x.creature.name} (nv. ${x.level})`).join(', ')}`
        : 'Por nivel: ninguna criatura.',
    );
    if (disc) {
      const who = discLearners(m.id).map((c) => c.name);
      lines.push(`Disco ${disc.id}: ${who.length ? who.join(', ') : 'ninguna criatura puede usarlo.'}`);
    } else {
      lines.push('No hay disco de este ataque.');
    }

    this.title.setFontSize(Math.round(fs * 1.35)).setText(m.name);
    this.bodyText.setFontSize(fs).setWordWrapWidth(w - pad * 2).setText(lines.join('\n'));
    this.hint.setFontSize(Math.round(fs * 0.8));
    const chipD = Math.round(fs * 2);
    const h = Math.min(height - 16, pad * 2 + chipD + fs * 0.8 + this.bodyText.height + fs * 2.2);
    const x0 = (width - w) / 2;
    const y0 = (height - h) / 2;
    this.panel.clear();
    this.panel.fillStyle(COLORS.panel, 1);
    this.panel.fillRoundedRect(x0, y0, w, h, 18);
    this.panel.fillStyle(TYPES[m.type].color, 1);
    this.panel.fillRoundedRect(x0, y0, 8, h, { tl: 18, bl: 18, tr: 0, br: 0 });
    this.chip.setType(m.type);
    this.chip.setDiameter(chipD).setPosition(x0 + pad + chipD / 2, y0 + pad + chipD / 2);
    this.title.setPosition(x0 + pad + chipD + 10, y0 + pad + chipD / 2);
    this.bodyText.setPosition(x0 + pad, y0 + pad + chipD + fs * 0.8);
    this.hint.setPosition(width / 2, y0 + h - fs * 0.6);
    const ebH = Math.round(fs * 2.4);
    const ebW = Math.round(ebH * 2.6);
    this.editButton.resize(ebW, ebH).setPosition(x0 + w - pad - ebW / 2, y0 + pad + chipD / 2);
  }
}

export type DexTab = 'Dex' | 'Moves' | 'Abilities';
export type Tabs = Record<DexTab, Button>;

/** Pestañas de la Enciclopedia: Criaturas | Ataques | Habilidades. */
export function makeTabs(scene: Phaser.Scene, active: DexTab): Tabs {
  const make = (key: DexTab, label: string) =>
    new Button(scene, label, () => active !== key && scene.scene.start(key), active === key ? 'primary' : 'secondary').setDepth(DEPTH_TOP);
  return { Dex: make('Dex', 'Criaturas'), Moves: make('Moves', 'Ataques'), Abilities: make('Abilities', 'Habilidades') };
}

/**
 * Cabecera común: Volver a la izquierda, botón opcional a la derecha y pestañas en el centro.
 * Devuelve la altura de la cabecera (donde empieza lo de debajo).
 */
export function layoutHeader(scene: Phaser.Scene, back: Button, tabs: Tabs, right?: Button): number {
  const { width, height } = scene.scale;
  const short = Math.min(width, height);
  const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
  const gap = Math.round(margin * 0.5);
  const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 36, 50));
  const sideW = Math.round(btnH * 2.3);
  const y = margin + btnH / 2;
  back.resize(sideW, btnH).setPosition(margin + sideW / 2, y);
  right?.resize(sideW, btnH).setPosition(width - margin - sideW / 2, y);
  const list = [tabs.Dex, tabs.Moves, tabs.Abilities];
  const avail = width - margin * 4 - sideW * 2;
  const tabW = Math.min(Math.round(btnH * 3.1), (avail - gap * 2) / 3);
  const total = tabW * 3 + gap * 2;
  list.forEach((b, i) => b.resize(tabW, btnH).setPosition(width / 2 - total / 2 + tabW / 2 + i * (tabW + gap), y));
  return margin + btnH;
}
