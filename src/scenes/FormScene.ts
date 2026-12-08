import Phaser from 'phaser';
import { Button } from '../ui/Button';
import { DEPTH_TOP } from '../ui/dexParts';
import { FormRow, sectionTitle, type RowSpec } from '../ui/formParts';
import { ScrollList } from '../ui/ScrollList';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Lo que se le pasa a la pantalla de editar. */
export interface FormData {
  title: string;
  /** Las filas (un texto suelto es un título de sección). Se vuelve a llamar tras cada cambio. */
  build: (form: FormApi) => (RowSpec | string)[];
  /** Pantalla a la que vuelve «Volver». */
  back: BackTo;
}
export interface BackTo {
  key: string;
  data?: object;
}

export interface FormApi {
  scene: Phaser.Scene;
  rebuild: () => void;
}

/** Pantalla genérica para editar algo con filas (stats, ataques, habilidades…). */
export class FormScene extends Phaser.Scene {
  private data0!: FormData;
  private list!: ScrollList;
  private topBg!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private backButton!: Button;

  constructor() {
    super('Form');
  }

  init(data: FormData): void {
    this.data0 = data;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.list = new ScrollList(this, () => this.scene.isPaused());
    this.topBg = this.add.graphics().setDepth(DEPTH_TOP);
    this.backButton = new Button(this, 'Volver', () => this.scene.start(this.data0.back.key, this.data0.back.data), 'secondary').setDepth(DEPTH_TOP);
    this.titleText = this.add
      .text(0, 0, this.data0.title, { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0, 0.5)
      .setResolution(TEXT_RESOLUTION)
      .setDepth(DEPTH_TOP);
    this.input.keyboard?.on('keydown-ESC', () => this.backButton.press());
    this.rebuild();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  rebuild(): void {
    this.list.clear();
    const api: FormApi = { scene: this, rebuild: () => this.rebuild() };
    for (const spec of this.data0.build(api)) {
      if (typeof spec === 'string') this.list.add({ obj: sectionTitle(this, spec), h: 0 });
      else {
        const row = new FormRow(this, spec, () => this.rebuild());
        this.list.add({ obj: row, h: 0, tap: (x) => row.tap(x) });
      }
    }
    this.layout();
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.1, 36, 50));
    const backW = Math.round(btnH * 2.1);
    this.backButton.resize(backW, btnH).setPosition(margin + backW / 2, margin + btnH / 2);
    const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
    this.titleText.setFontSize(Math.round(fs * 1.3)).setPosition(margin * 2 + backW, margin + btnH / 2);
    this.list.top = margin * 2 + btnH;
    this.topBg.clear().fillStyle(COLORS.background, 1).fillRect(0, 0, width, this.list.top);

    const w = Math.min(width - margin * 2, 760);
    const x0 = width / 2 - w / 2;
    for (const it of this.list.items) {
      if (it.obj instanceof FormRow) {
        it.h = it.obj.spec.kind === 'info' ? it.obj.infoHeight(w, fs) : Math.round(fs * 3.1);
        it.obj.layout(w, it.h, fs).setX(width / 2);
      } else {
        (it.obj as Phaser.GameObjects.Text).setFontSize(Math.round(fs * 1.05)).setX(x0 + 4);
        it.h = Math.round(fs * 2.4);
      }
    }
    this.list.measure(margin);
    void height;
  }
}
