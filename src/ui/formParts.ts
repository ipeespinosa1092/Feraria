// Filas para editar en la Enciclopedia: números con − y +, opciones que cambian al tocar,
// textos (se escriben en una ventanita del navegador) y filas que abren otra lista.
import Phaser from 'phaser';
import { type TypeId } from '../data/types';
import { fitText } from './dexParts';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from './theme';
import { TypeChip } from './TypeChip';

export interface RowSpec {
  label: string;
  sub?: string; // texto pequeño debajo
  type?: TypeId; // icono de tipo a la izquierda
  /**
   * stepper: número con − y + · choice: opciones en rueda (‹ ›) · text: texto que se escribe
   * action: fila que hace algo al tocarla (abrir lista…) · info: solo texto
   */
  kind: 'stepper' | 'choice' | 'text' | 'action' | 'info';
  get?: () => string | number;
  set?: (v: never) => void;
  min?: number;
  max?: number;
  step?: number;
  big?: number; // salto grande (botones −− y ++)
  suffix?: string; // " %"…
  options?: { value: unknown; label: string }[];
  onTap?: () => void;
  onDelete?: () => void;
  edited?: boolean; // marca de «cambiado»
  danger?: boolean; // texto en rojo (borrar…)
}

const textStyle = (weight: string, color: string) => ({ fontFamily: FONT_FAMILY, fontStyle: weight, color });
const RED = '#c8402a';

type Hit = { x0: number; x1: number; act: () => void };

export class FormRow extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private btns: Phaser.GameObjects.Graphics;
  private chip: TypeChip | null = null;
  private labelText: Phaser.GameObjects.Text;
  private subText: Phaser.GameObjects.Text | null = null;
  private valueText: Phaser.GameObjects.Text;
  private btnLabels: Phaser.GameObjects.Text[] = [];
  private hits: Hit[] = [];
  private labelHit: (() => void) | null = null;

  constructor(scene: Phaser.Scene, readonly spec: RowSpec, private onChange: () => void) {
    super(scene, 0, 0);
    this.bg = scene.add.graphics();
    this.btns = scene.add.graphics();
    const color = spec.danger ? RED : COLORS.text;
    this.labelText = scene.add.text(0, 0, spec.label, textStyle(spec.kind === 'info' ? '400' : '600', color)).setOrigin(0, 0.5);
    this.valueText = scene.add.text(0, 0, '', textStyle('700', COLORS.text)).setOrigin(0.5);
    const parts: Phaser.GameObjects.GameObject[] = [this.bg, this.btns, this.labelText, this.valueText];
    if (spec.sub) {
      this.subText = scene.add.text(0, 0, spec.sub, textStyle('400', COLORS.textSoft)).setOrigin(0, 0.5);
      parts.push(this.subText);
    }
    if (spec.type) {
      this.chip = new TypeChip(scene, spec.type);
      parts.push(this.chip);
    }
    for (const t of [this.labelText, this.valueText, this.subText]) t?.setResolution(TEXT_RESOLUTION);
    this.add(parts);
    scene.add.existing(this);
  }

  private set(v: unknown): void {
    (this.spec.set as (x: unknown) => void)?.(v);
    this.onChange();
  }

  private addBtn(label: string, cx: number, r: number, fs: number, act: () => void, dark = false): void {
    this.btns.fillStyle(dark ? COLORS.buttonFill : COLORS.secondaryFill, 1);
    this.btns.fillCircle(cx, 0, r);
    const t = this.scene.add
      .text(cx, 0, label, textStyle('700', dark ? '#ffffff' : COLORS.text))
      .setOrigin(0.5)
      .setFontSize(Math.round(label.length > 1 ? fs * 0.75 : fs * 1.1))
      .setResolution(TEXT_RESOLUTION);
    this.add(t);
    this.btnLabels.push(t);
    this.hits.push({ x0: cx - r - 3, x1: cx + r + 3, act });
  }

  layout(w: number, h: number, fs: number): this {
    const s = this.spec;
    this.setSize(w, h);
    for (const t of this.btnLabels) t.destroy();
    this.btnLabels = [];
    this.hits = [];
    this.btns.clear();
    const r = Math.min(14, h * 0.25);
    this.bg.clear();
    if (s.kind !== 'info') {
      this.bg.fillStyle(COLORS.panel, 1);
      this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    }
    if (s.edited) {
      this.bg.fillStyle(0xf0a202, 1);
      this.bg.fillRoundedRect(-w / 2, -h / 2, 5, h, { tl: r, bl: r, tr: 0, br: 0 });
    }
    const pad = Math.round(fs * 0.9);
    let right = w / 2 - pad;
    const br = Math.round(Math.min(h * 0.36, fs * 1.25));

    // Botón de borrar (✕), a la derecha del todo.
    if (s.onDelete) {
      this.addBtn('✕', right - br, br, fs, () => s.onDelete!());
      right -= br * 2 + pad * 0.6;
    }

    // Control.
    const value = s.get ? s.get() : '';
    this.valueText.setFontSize(fs).setVisible(s.kind !== 'action' && s.kind !== 'info');
    if (s.kind === 'stepper') {
      const n = Number(value);
      const clamp = (v: number) => Phaser.Math.Clamp(v, s.min ?? -Infinity, s.max ?? Infinity);
      const step = s.step ?? 1;
      const valW = Math.round(fs * 3.2);
      const bigs = s.big ? 2 : 1;
      const ctrlW = valW + bigs * 2 * (br * 2 + 6);
      let x = right - ctrlW;
      if (s.big) {
        this.addBtn(`−${s.big}`, x + br, br, fs, () => this.set(clamp(n - s.big!)));
        x += br * 2 + 6;
      }
      this.addBtn('−', x + br, br, fs, () => this.set(clamp(n - step)), true);
      x += br * 2 + 6;
      this.valueText.setText(`${n}${s.suffix ?? ''}`).setPosition(x + valW / 2, 0);
      x += valW;
      this.addBtn('+', x + br, br, fs, () => this.set(clamp(n + step)), true);
      x += br * 2 + 6;
      if (s.big) this.addBtn(`+${s.big}`, x + br, br, fs, () => this.set(clamp(n + s.big!)));
      right -= ctrlW + pad;
    } else if (s.kind === 'choice') {
      const opts = s.options ?? [];
      const i = Math.max(0, opts.findIndex((o) => o.label === String(value) || o.value === value));
      const ctrlW = Math.round(Math.min(fs * 11, w * 0.42));
      const x0 = right - ctrlW;
      const go = (d: number) => this.set(opts[(i + d + opts.length) % opts.length].value);
      this.addBtn('‹', x0 + br, br, fs, () => go(-1));
      this.addBtn('›', right - br, br, fs, () => go(1));
      this.hits.push({ x0: x0 + br * 2, x1: right - br * 2, act: () => go(1) });
      this.valueText.setPosition(x0 + ctrlW / 2, 0);
      fitText(this.valueText, opts[i]?.label ?? '', ctrlW - br * 4 - 8);
      this.labelHit = () => go(1);
      right = x0 - pad;
    } else if (s.kind === 'text') {
      const ask = () => {
        const v = window.prompt(s.label, String(value));
        if (v !== null && v.trim() !== '') this.set(v.trim());
      };
      this.addBtn('✎', right - br, br, fs, ask, true);
      right -= br * 2 + pad * 0.6;
      this.labelHit = ask;
    } else if (s.kind === 'action') {
      this.valueText.setVisible(true).setText('›').setFontSize(Math.round(fs * 1.6)).setPosition(right - fs * 0.4, -fs * 0.1);
      right -= fs * 1.3;
      this.labelHit = () => s.onTap?.();
    }
    if (s.onTap && s.kind !== 'action') this.labelHit = s.onTap;

    // Icono y textos de la izquierda.
    let left = -w / 2 + pad;
    if (this.chip) {
      const d = Math.round(Math.min(h * 0.55, fs * 1.9));
      this.chip.setDiameter(d).setPosition(left + d / 2, 0);
      left += d + pad * 0.7;
    }
    const textW = right - left;
    this.labelText.setFontSize(s.kind === 'info' ? Math.round(fs * 0.9) : fs);
    if (s.kind === 'text') {
      // El valor es el propio texto: se muestra como etiqueta pequeña + valor.
      this.labelText.setFontSize(Math.round(fs * 0.78)).setColor(COLORS.textSoft).setPosition(left, -fs * 0.65);
      fitText(this.labelText, s.label, textW);
      this.valueText.setOrigin(0, 0.5).setFontSize(fs).setPosition(left, fs * 0.6);
      fitText(this.valueText, String(value), textW);
    } else {
      if (s.kind === 'info') {
        this.labelText.setWordWrapWidth(w - pad * 2).setPosition(left, 0);
      } else {
        this.labelText.setPosition(left, this.subText ? -fs * 0.6 : 0);
        fitText(this.labelText, s.label, textW);
      }
      if (this.subText) {
        this.subText.setFontSize(Math.round(fs * 0.78)).setPosition(left, fs * 0.65);
        fitText(this.subText, s.sub!, textW);
      }
    }
    this.hits.push({ x0: -w / 2, x1: right, act: () => this.labelHit?.() });
    return this;
  }

  /** Alto que necesita una fila de solo texto. */
  infoHeight(w: number, fs: number): number {
    this.labelText.setFontSize(Math.round(fs * 0.9)).setWordWrapWidth(w - fs * 1.8);
    return Math.max(fs * 2, this.labelText.height + fs * 0.6);
  }

  /** Toque en (x) de pantalla. */
  tap(x: number): void {
    const lx = x - this.x;
    this.hits.find((h) => lx >= h.x0 && lx <= h.x1)?.act();
  }
}

/** Título de sección. */
export function sectionTitle(scene: Phaser.Scene, text: string): Phaser.GameObjects.Text {
  return scene.add
    .text(0, 0, text, textStyle('700', COLORS.text))
    .setOrigin(0, 0.5)
    .setResolution(TEXT_RESOLUTION);
}

export const typeOptions = (list: TypeId[], none?: string) => [
  ...(none ? [{ value: null, label: none }] : []),
  ...list.map((t) => ({ value: t, label: t })),
];
