import Phaser from 'phaser';
import { Button } from '../ui/Button';
import { DPad } from '../ui/DPad';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';
import type { DirectionInput } from '../world/DirectionInput';
import { doorsOf, type ZoneIcon } from '../world/zoneMap';
import type { ZoneScene, ZoneThing } from './ZoneScene';

interface HudData {
  zone: ZoneScene;
  input: DirectionInput;
}

const PLAYER_COLOR = 0xe0a934;

/** Qué se enseña al mirar un objeto en la parte A (todavía no hacen nada). */
function describe(t: ZoneThing): string {
  const p = t.props;
  switch (p.tipo) {
    case 'borron':
      return `Borrón de tinta · nivel ${p.nivel}`;
    case 'alfa':
      return `Alfa de la tinta · nivel ${p.nivel}. Solo lucha si tú quieres.`;
    case 'rival':
      return `${p.nombre_rival ?? 'Rival'} · ${p.criaturas} criaturas de nivel ${p.nivel}`;
    case 'orden':
      return `${p.nombre_rival ?? 'Soldado de la Orden'} · ${p.criaturas} criaturas (niveles ${p.niveles})`;
    case 'jefe':
      return `Creddie corrompido · nivel ${p.nivel}. Algo lo tiene atrapado en la tinta…`;
    case 'sobre':
      return p.opciones ? 'Sobre de elección · Elige una de dos cartas al vencer al alfa.' : 'Sobre individual · Una carta del mapa.';
    case 'cofre':
      return p.recompensa === 'revivir' ? 'Cofre · Objeto para revivir' : 'Cofre · Poción';
    case 'hoguera':
      return 'Hoguera: cura, revive y asegura tus cartas (un solo uso).';
    default:
      return t.name;
  }
}

/** Capa encima de la zona (sin zoom): cruceta, botón de acción, minimapa, carteles y modo desarrollo. */
export class ZoneHudScene extends Phaser.Scene {
  private zone!: ZoneScene;
  private dirInput!: DirectionInput;
  private dpad!: DPad;
  private touch = false;

  private actionBtn!: Phaser.GameObjects.Container;
  private actionGfx!: Phaser.GameObjects.Graphics;
  private actionLabel!: Phaser.GameObjects.Text;
  private actionHit!: Phaser.Geom.Circle;
  private actionR = 40;

  private menuBtn!: Button;
  private zoneLabel!: Phaser.GameObjects.Text;
  private zoneLabelBg!: Phaser.GameObjects.Graphics;
  private zoneLabelTween: Phaser.Tweens.Tween | null = null;
  private miniGfx!: Phaser.GameObjects.Graphics;
  private miniRect = new Phaser.Geom.Rectangle();

  private msgBox: Phaser.GameObjects.Container | null = null;
  private msgContainer!: Phaser.GameObjects.Container;
  private msgBg!: Phaser.GameObjects.Graphics;
  private msgText!: Phaser.GameObjects.Text;
  private msgHint!: Phaser.GameObjects.Text;
  private msgOpenedAt = 0;

  private devBtn: Button | null = null;
  private devPanel: Phaser.GameObjects.Container | null = null;
  private devButtons: Button[] = [];

  constructor() {
    super('ZoneHud');
  }

  init(data: HudData): void {
    this.zone = data.zone;
    this.dirInput = data.input;
    this.msgBox = null;
    this.devPanel = null;
    this.devButtons = [];
    this.devBtn = null;
  }

  create(): void {
    this.input.addPointer(2);
    this.touch = this.sys.game.device.input.touch;

    this.dpad = new DPad(this, this.dirInput, true);
    this.dpad.setEnabled(this.touch);
    this.createActionButton();

    this.menuBtn = new Button(this, '← Mapas', () => this.zone.backToMenu(), 'secondary');

    this.zoneLabelBg = this.add.graphics();
    this.zoneLabel = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: '#ffffff' })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.miniGfx = this.add.graphics();

    if (this.zone.dev) {
      this.devBtn = new Button(this, 'Dev', () => this.toggleDevPanel(), 'secondary');
    }

    this.createMessageBox();

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.onZoneChanged();
  }

  // -------------------------------------------------------------------------
  // Botón de acción (solo en pantallas táctiles; en PC, Espacio o Enter)
  // -------------------------------------------------------------------------
  private createActionButton(): void {
    this.actionGfx = this.add.graphics();
    this.actionLabel = this.add
      .text(0, 0, 'A', { fontFamily: FONT_FAMILY, fontStyle: '700', color: '#ffffff' })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.actionBtn = this.add.container(0, 0, [this.actionGfx, this.actionLabel]);
    this.actionHit = new Phaser.Geom.Circle(0, 0, 40);
    this.actionBtn.setInteractive({ hitArea: this.actionHit, hitAreaCallback: Phaser.Geom.Circle.Contains });
    this.actionBtn.on('pointerdown', () => {
      this.actionBtn.setScale(0.92);
      this.actionPressed();
    });
    this.actionBtn.on('pointerup', () => this.actionBtn.setScale(1));
    this.actionBtn.on('pointerout', () => this.actionBtn.setScale(1));
    this.actionBtn.setVisible(this.touch);
  }

  private drawActionButton(): void {
    const r = this.actionR;
    const g = this.actionGfx;
    g.clear();
    g.fillStyle(0x1f2430, 0.16);
    g.fillCircle(0, 0, r * 1.12);
    g.fillStyle(0x28251f, 0.87);
    g.fillCircle(0, 0, r);
    g.lineStyle(2, 0xffda84, 1).strokeCircle(0, 0, r);
    this.actionLabel.setFontSize(Math.round(r * 0.8));
    this.actionHit.setTo(0, 0, r * 1.15);
  }

  /** Botón de acción: cerrar cartel, leer un cartel o mirar lo que hay delante. */
  actionPressed(): void {
    if (this.msgBox) {
      // Evita cerrar en el mismo toque que lo abrió
      if (this.time.now - this.msgOpenedAt > 150) this.closeMessage();
      return;
    }
    const t = this.zone.thingInFront();
    if (!t) return;
    if (t.props.tipo === 'cartel') this.showMessage(String(t.props.texto ?? ''));
    else this.showMessage(describe(t));
  }

  isBusy(): boolean {
    return !!this.msgBox;
  }

  // -------------------------------------------------------------------------
  // Cuadro de texto (carteles)
  // -------------------------------------------------------------------------
  private createMessageBox(): void {
    this.msgBg = this.add.graphics();
    this.msgText = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '400', color: COLORS.text, lineSpacing: 4 })
      .setOrigin(0, 0)
      .setResolution(TEXT_RESOLUTION);
    this.msgHint = this.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '600', color: COLORS.textSoft })
      .setOrigin(1, 1)
      .setResolution(TEXT_RESOLUTION);
    const box = this.add.container(0, 0, [this.msgBg, this.msgText, this.msgHint]);
    box.setVisible(false);
    this.msgContainer = box;
    // Tocar en cualquier sitio cierra el cartel
    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.msgBox && !over.includes(this.actionBtn)) this.actionPressed();
    });
  }

  showMessage(text: string): void {
    this.msgText.setText(text);
    this.msgHint.setText(this.touch ? 'Toca para seguir' : 'Espacio para seguir');
    this.msgBox = this.msgContainer;
    this.msgBox.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.msgBox, alpha: 1, duration: 140 });
    this.msgOpenedAt = this.time.now;
    this.dirInput.clear();
    this.layout();
  }

  private closeMessage(): void {
    this.msgContainer.setVisible(false);
    this.msgBox = null;
  }

  // -------------------------------------------------------------------------
  // Nombre de la zona y minimapa
  // -------------------------------------------------------------------------
  private labelBelow = false;

  onZoneChanged(fromNorth = false): void {
    this.labelBelow = fromNorth;
    if (!this.zoneLabel) return;
    this.zoneLabel.setText(this.zone.zoneName());
    this.zoneLabelTween?.stop();
    this.zoneLabel.setAlpha(1);
    this.zoneLabelBg.setAlpha(1);
    this.zoneLabelTween = this.tweens.add({
      targets: [this.zoneLabel, this.zoneLabelBg],
      alpha: 0,
      delay: 2200,
      duration: 500,
    });
    this.layout();
  }

  private drawMinimap(): void {
    const g = this.miniGfx;
    g.clear();
    const map = this.zone.getMap();
    if (!map) return;
    const visited = this.zone.getVisited();
    const current = this.zone.getZoneId();
    const cols = Math.max(...map.zonas.map((z) => z.col)) + 1;
    const rows = Math.max(...map.zonas.map((z) => z.fila)) + 1;
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const margin = Math.round(Phaser.Math.Clamp(short * 0.03, 10, 20));
    // Si a la derecha de la zona sobra una banda, el minimapa va dentro de ella.
    const band = width - this.zone.zoneScreenRect().right;
    const inBand = band >= 84;
    let cell = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 22));
    if (inBand) cell = Math.min(cell, Math.floor((band - 12) / (cols + (cols - 1) * 0.35 + 1)));
    const gap = Math.max(2, Math.round(cell * 0.35));
    const pad = Math.round(cell * 0.5);
    const pw = cols * cell + (cols - 1) * gap + pad * 2;
    const ph = rows * cell + (rows - 1) * gap + pad * 2;
    const x0 = inBand ? width - band / 2 - pw / 2 : width - margin - pw;
    const y0 = margin;
    this.miniRect.setTo(x0, y0, pw, ph);

    // Zonas conocidas: las visitadas y las que tienen puerta hacia una visitada.
    const known = new Set<string>(visited);
    for (const id of visited) for (const d of doorsOf(map, id)) known.add(d.to);

    g.fillStyle(0x28251f, 0.8);
    g.fillRoundedRect(x0, y0, pw, ph, Math.round(cell * 0.6));
    const cx = (col: number) => x0 + pad + col * (cell + gap);
    const cy = (fila: number) => y0 + pad + fila * (cell + gap);

    // Pasillos entre zonas conocidas
    g.fillStyle(0xffffff, 0.45);
    for (const p of map.puertas) {
      if (!visited.has(p.a) && !visited.has(p.b)) continue;
      const a = map.zonas.find((z) => z.id === p.a)!;
      const b = map.zonas.find((z) => z.id === p.b)!;
      const ax = cx(a.col) + cell / 2;
      const ay = cy(a.fila) + cell / 2;
      const bx = cx(b.col) + cell / 2;
      const by = cy(b.fila) + cell / 2;
      const t = Math.max(2, Math.round(cell * 0.16));
      g.fillRect(Math.min(ax, bx) - t / 2, Math.min(ay, by) - t / 2, Math.abs(bx - ax) + t, Math.abs(by - ay) + t);
    }

    for (const z of map.zonas) {
      if (!known.has(z.id)) continue;
      const x = cx(z.col);
      const y = cy(z.fila);
      const r = Math.round(cell * 0.25);
      if (z.id === current) {
        g.fillStyle(PLAYER_COLOR, 1);
        g.fillRoundedRect(x, y, cell, cell, r);
        g.lineStyle(2, 0xffffff, 1);
        g.strokeRoundedRect(x, y, cell, cell, r);
      } else if (visited.has(z.id)) {
        g.fillStyle(0xffffff, 0.85);
        g.fillRoundedRect(x, y, cell, cell, r);
      } else {
        g.lineStyle(1.5, 0xffffff, 0.6);
        g.strokeRoundedRect(x + 1, y + 1, cell - 2, cell - 2, r);
      }
      if (z.icono) this.drawIcon(g, z.icono, x + cell / 2, y + cell / 2, cell * 0.32);
    }
  }

  private drawIcon(g: Phaser.GameObjects.Graphics, icon: ZoneIcon, x: number, y: number, s: number): void {
    if (icon === 'hoguera') {
      g.fillStyle(0xf08a24, 1);
      g.fillTriangle(x, y - s * 1.1, x - s * 0.8, y + s * 0.8, x + s * 0.8, y + s * 0.8);
      g.fillStyle(0xf2c418, 1);
      g.fillTriangle(x, y - s * 0.2, x - s * 0.4, y + s * 0.8, x + s * 0.4, y + s * 0.8);
    } else if (icon === 'minijefe') {
      g.fillStyle(0x9660e6, 1);
      g.fillTriangle(x, y - s, x + s, y, x, y + s);
      g.fillTriangle(x, y - s, x - s, y, x, y + s);
    } else {
      // jefe: corona
      g.fillStyle(0xe4572e, 1);
      g.fillRect(x - s, y - s * 0.1, s * 2, s * 0.9);
      g.fillTriangle(x - s, y - s * 0.1, x - s, y - s, x - s * 0.4, y - s * 0.1);
      g.fillTriangle(x - s * 0.5, y - s * 0.1, x, y - s * 1.1, x + s * 0.5, y - s * 0.1);
      g.fillTriangle(x + s * 0.4, y - s * 0.1, x + s, y - s, x + s, y - s * 0.1);
    }
  }

  // -------------------------------------------------------------------------
  // Modo desarrollo (?dev=1): saltar a cualquier zona y ver la cuadrícula
  // -------------------------------------------------------------------------
  private toggleDevPanel(): void {
    if (this.devPanel) {
      this.devPanel.destroy();
      this.devPanel = null;
      this.devButtons = [];
      return;
    }
    const map = this.zone.getMap();
    const items: Button[] = [];
    const grid = new Button(this, 'Cuadrícula (G)', () => this.zone.toggleGrid());
    items.push(grid);
    for (const z of map.zonas) {
      items.push(
        new Button(this, `${z.id} · ${z.nombre}`, () => {
          this.zone.jumpTo(z.id);
          this.toggleDevPanel();
        }, 'secondary'),
      );
    }
    const bg = this.add.graphics();
    this.devPanel = this.add.container(0, 0, [bg, ...items]);
    this.devButtons = items;
    this.devPanel.setData('bg', bg);
    this.layout();
  }

  // -------------------------------------------------------------------------
  // Colocación según el tamaño de pantalla
  // -------------------------------------------------------------------------
  layout(): void {
    if (!this.dpad) return;
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const rect = this.zone.zoneScreenRect();
    const margin = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 32));

    // Cruceta abajo a la izquierda; si sobra banda a los lados, centrada en ella.
    const size = Math.round(Phaser.Math.Clamp(short * 0.34, 110, 200));
    const leftBand = rect.x;
    let dx = margin + size / 2;
    if (leftBand >= size * 0.9) dx = Math.max(size / 2 + 6, leftBand / 2);
    this.dpad.layout(dx, height - margin - size / 2, size);

    this.actionR = Math.round(size * 0.24);
    this.drawActionButton();
    let ax = width - margin - this.actionR * 1.3;
    if (width - rect.right >= size * 0.9) ax = Math.min(width - this.actionR * 1.3 - 6, rect.right + (width - rect.right) / 2);
    this.actionBtn.setPosition(ax, height - margin - size / 2);

    // Botón de volver arriba a la izquierda
    const btnH = Math.round(Phaser.Math.Clamp(short * 0.08, 34, 46));
    const btnW = Math.round(btnH * 2.9);
    this.menuBtn.resize(btnW, btnH).setPosition(margin + btnW / 2, margin + btnH / 2);

    // Mostrar el nombre en el extremo opuesto a la entrada norte.
    const labelY = this.labelBelow ? height - margin - btnH / 2 : margin + btnH / 2;
    const fs = Math.round(Phaser.Math.Clamp(short * 0.038, 13, 18));
    this.zoneLabel.setFontSize(fs).setPosition(width / 2, labelY);
    const lw = this.zoneLabel.width + fs * 1.6;
    const lh = fs * 2;
    this.zoneLabelBg.clear();
    this.zoneLabelBg.fillStyle(0x28251f, 0.8);
    this.zoneLabelBg.fillRoundedRect(width / 2 - lw / 2, labelY - lh / 2, lw, lh, lh / 2);

    this.drawMinimap();

    if (this.devBtn) {
      const dw = Math.round(btnH * 1.8);
      this.devBtn.resize(dw, btnH).setPosition(width - margin - dw / 2, this.miniRect.bottom + 8 + btnH / 2);
    }
    if (this.devPanel) {
      const bh = Math.round(Phaser.Math.Clamp(short * 0.065, 28, 40));
      const gap = 6;
      const maxRows = Math.max(1, Math.floor((height - 40 + gap) / (bh + gap)));
      const cols = Math.ceil(this.devButtons.length / maxRows);
      const bw = Math.min(280, (width - 48) / cols - gap);
      const rowsN = Math.ceil(this.devButtons.length / cols);
      const pw = cols * bw + (cols - 1) * gap + 24;
      const ph = rowsN * bh + (rowsN - 1) * gap + 24;
      const px = (width - pw) / 2;
      const py = Math.max(8, (height - ph) / 2);
      const bg = this.devPanel.getData('bg') as Phaser.GameObjects.Graphics;
      bg.clear();
      bg.fillStyle(COLORS.panel, 0.97);
      bg.fillRoundedRect(px, py, pw, ph, 16);
      this.devButtons.forEach((b, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        b.resize(bw, bh).setPosition(px + 12 + c * (bw + gap) + bw / 2, py + 12 + r * (bh + gap) + bh / 2);
      });
    }

    if (this.msgBox) {
      const pw = Math.min(width - 32, rect.width - 16, 620);
      const mfs = Math.round(Phaser.Math.Clamp(short * 0.042, 14, 20));
      this.msgText.setFontSize(mfs).setWordWrapWidth(pw - 40, true);
      this.msgHint.setFontSize(Math.round(mfs * 0.75));
      const ph = this.msgText.height + mfs * 2.6 + 28;
      const px = (width - pw) / 2;
      const py = height - margin - ph;
      this.msgBg.clear();
      this.msgBg.fillStyle(COLORS.shadow, 0.18);
      this.msgBg.fillRoundedRect(px + 2, py + 4, pw, ph, 18);
      this.msgBg.fillStyle(COLORS.panel, 0.98);
      this.msgBg.fillRoundedRect(px, py, pw, ph, 18);
      this.msgText.setPosition(px + 20, py + 18);
      this.msgHint.setPosition(px + pw - 18, py + ph - 12);
    }
  }
}
