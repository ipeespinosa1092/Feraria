import Phaser from 'phaser';
import type { TypeId } from '../data/types';
import { Button } from '../ui/Button';
import { DEPTH_TOP } from '../ui/dexParts';
import { FormRow, sectionTitle } from '../ui/formParts';
import { ScrollList } from '../ui/ScrollList';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

export interface PickOption {
  id: string | null;
  label: string;
  sub?: string;
  type?: TypeId;
  section?: string; // título que va antes de esta opción
}

export interface PickerData {
  title: string;
  options: PickOption[];
  onPick: (id: string | null) => void;
  from: string; // escena que se pausa debajo y vuelve al elegir
}

/** Lista para elegir una cosa (un ataque, una habilidad…). Se abre encima de otra pantalla. */
export class PickerScene extends Phaser.Scene {
  private d!: PickerData;

  constructor() {
    super('Picker');
  }

  init(data: PickerData): void {
    this.d = data;
  }

  /** Abrir encima de la escena `from`. */
  static open(scene: Phaser.Scene, data: Omit<PickerData, 'from'>): void {
    scene.scene.launch('Picker', { ...data, from: scene.scene.key });
    scene.scene.pause();
  }

  private close(id?: string | null): void {
    this.scene.stop();
    this.scene.resume(this.d.from);
    if (id !== undefined) this.d.onPick(id);
  }

  create(): void {
    const bg = this.add.rectangle(0, 0, 10, 10, COLORS.background).setOrigin(0).setInteractive();
    const list = new ScrollList(this);
    const topBg = this.add.graphics().setDepth(DEPTH_TOP);
    const back = new Button(this, 'Cancelar', () => this.close(), 'secondary').setDepth(DEPTH_TOP);
    const title = this.add
      .text(0, 0, this.d.title, { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION)
      .setDepth(DEPTH_TOP);
    for (const o of this.d.options) {
      if (o.section) list.add({ obj: sectionTitle(this, o.section), h: 0 });
      const row = new FormRow(this, { kind: 'action', label: o.label, sub: o.sub, type: o.type, onTap: () => this.close(o.id) }, () => {});
      list.add({ obj: row, h: 0, tap: (x) => row.tap(x) });
    }
    this.input.keyboard?.on('keydown-ESC', () => this.close());

    const layout = () => {
      const { width, height } = this.scale;
      bg.setSize(width, height);
      const short = Math.min(width, height);
      const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
      const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 36, 50));
      const backW = Math.round(btnH * 2.6);
      back.resize(backW, btnH).setPosition(margin + backW / 2, margin + btnH / 2);
      const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
      title.setFontSize(Math.round(fs * 1.3)).setPosition(margin * 2 + backW, margin + btnH / 2);
      list.top = margin * 2 + btnH;
      topBg.clear().fillStyle(COLORS.background, 1).fillRect(0, 0, width, list.top);
      const w = Math.min(width - margin * 2, 760);
      for (const it of list.items) {
        if (it.obj instanceof FormRow) {
          it.h = Math.round(fs * (it.obj.spec.sub ? 3.1 : 2.6));
          it.obj.layout(w, it.h, fs).setX(width / 2);
        } else {
          (it.obj as Phaser.GameObjects.Text).setFontSize(Math.round(fs * 1.05)).setX(width / 2 - w / 2 + 4);
          it.h = Math.round(fs * 2.4);
        }
      }
      list.measure(margin);
    };
    layout();
    this.scale.on('resize', layout);
    this.events.once('shutdown', () => this.scale.off('resize', layout));
  }
}
