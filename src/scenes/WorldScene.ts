import Phaser from 'phaser';
import { HERO, MAPS, WORLD, type MapId } from '../data/worldConfig';
import { DIR_VECTORS, DirectionInput, type Dir } from '../world/DirectionInput';
import type { WorldHudScene } from './WorldHudScene';

export interface WorldData {
  mapId?: MapId;
}

const HERO_KEY = 'protagonista';
// Filas de la hoja del protagonista y columnas (0 = quieto, 1 y 2 = pasos).
const DIR_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const FRAMES_PER_ROW = 3;

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/** Pantalla del mapa: el protagonista anda por casillas y la cámara le sigue. */
export class WorldScene extends Phaser.Scene {
  private mapId: MapId = 'mapa1';
  private map!: Phaser.Tilemaps.Tilemap;
  private hero!: Phaser.GameObjects.Sprite;
  private dirInput = new DirectionInput();

  // Estado del protagonista (en casillas).
  private tile = { x: 0, y: 0 };
  private from = { x: 0, y: 0 };
  private facing: Dir = 'down';
  private moving = false;
  private progress = 0; // 0 → 1 mientras cruza de una casilla a otra
  private stepFoot = false; // alterna el pie de cada paso
  private exitTile = { x: -1, y: -1 };
  private locked = false;
  private zoom = 3;

  constructor() {
    super('World');
  }

  init(data: WorldData): void {
    this.mapId = data.mapId ?? 'mapa1';
    this.dirInput = new DirectionInput();
    this.moving = false;
    this.progress = 0;
    this.locked = false;
    this.facing = 'down';
  }

  preload(): void {
    const cfg = MAPS[this.mapId];
    this.load.tilemapTiledJSON(`mapa-${this.mapId}`, cfg.file);
    this.load.image(cfg.tileset, cfg.tilesetFile);
    this.load.spritesheet(HERO_KEY, HERO.file, { frameWidth: HERO.frameWidth, frameHeight: HERO.frameHeight });
  }

  create(): void {
    const cfg = MAPS[this.mapId];
    // Pixel art: sin difuminar al ampliar.
    this.textures.get(cfg.tileset).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get(HERO_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.map = this.make.tilemap({ key: `mapa-${this.mapId}` });
    const tileset = this.map.addTilesetImage(cfg.tileset, cfg.tileset);
    if (!tileset) throw new Error(`No se encuentra el tileset ${cfg.tileset} en el mapa`);
    this.map.createLayer('suelo', tileset, 0, 0);
    this.map.createLayer('objetos', tileset, 0, 0);
    this.map.createLayer('colisiones', tileset, 0, 0)?.setVisible(false);

    const events = this.map.getObjectLayer('eventos')?.objects ?? [];
    const toTile = (name: string) => {
      const o = events.find((e) => e.name === name);
      if (!o) throw new Error(`Falta el punto "${name}" en la capa eventos del mapa`);
      return { x: Math.floor((o.x ?? 0) / WORLD.tileSize), y: Math.floor((o.y ?? 0) / WORLD.tileSize) };
    };
    this.tile = toTile('inicio');
    this.from = { ...this.tile };
    this.exitTile = toTile('salida');

    this.hero = this.add.sprite(0, 0, HERO_KEY, this.frameFor(0)).setOrigin(0.5, 1).setDepth(10);
    this.placeHero();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
    cam.startFollow(this.hero, true);
    cam.setBackgroundColor(0x8fc486);

    this.setupKeyboard();

    // La capa de encima (cruceta y carteles) va en su propia escena, sin zoom.
    this.scene.launch('WorldHud', { input: this.dirInput });

    this.applyZoom();
    this.scale.on('resize', this.applyZoom, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.applyZoom, this);
      this.scene.stop('WorldHud');
    });
  }

  /** Elige el aumento entero que deja ver unas `tilesOnShortSide` casillas. */
  private applyZoom(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const t = WORLD.tileSize;
    let best = WORLD.minZoom;
    for (let z = WORLD.minZoom; z <= WORLD.maxZoom; z++) {
      const diff = Math.abs(short / (t * z) - WORLD.tilesOnShortSide);
      if (diff < Math.abs(short / (t * best) - WORLD.tilesOnShortSide)) best = z;
    }
    // Nunca enseñar nada fuera del mapa: si la pantalla es más grande que el mapa, ampliar más.
    while (this.map.widthInPixels * best < width || this.map.heightInPixels * best < height) best++;
    this.zoom = best;
    this.cameras.main.setZoom(best);
    this.placeHero();
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.on('keydown', (e: KeyboardEvent) => {
      const dir = KEYS[e.code];
      if (!dir || e.repeat) return;
      this.dirInput.press(e.code, dir);
    });
    kb.on('keyup', (e: KeyboardEvent) => {
      if (KEYS[e.code]) this.dirInput.release(e.code);
    });
    // Si la ventana pierde el foco, se sueltan todas las teclas.
    const onBlur = () => this.dirInput.clear();
    window.addEventListener('blur', onBlur);
    this.events.once('shutdown', () => window.removeEventListener('blur', onBlur));
  }

  update(_time: number, delta: number): void {
    if (this.locked) return;
    let dt = Math.min(delta, 60); // si el móvil se atasca un momento, no saltar casillas
    const stepMs = WORLD.stepMs;

    while (dt > 0) {
      if (!this.moving) {
        const dir = this.dirInput.take();
        if (!dir) break;
        this.facing = dir;
        const v = DIR_VECTORS[dir];
        const nx = this.tile.x + v.x;
        const ny = this.tile.y + v.y;
        if (this.isBlocked(nx, ny)) break; // se gira, pero no se mueve
        this.from = { ...this.tile };
        this.tile = { x: nx, y: ny };
        this.moving = true;
        this.progress = 0;
        this.stepFoot = !this.stepFoot;
      }
      const left = (1 - this.progress) * stepMs;
      if (dt < left) {
        this.progress += dt / stepMs;
        dt = 0;
      } else {
        // Llega a la casilla; el tiempo sobrante se usa para el siguiente paso
        // (así, manteniendo pulsado, no hay tirones entre casillas).
        dt -= left;
        this.progress = 1;
        this.moving = false;
        if (this.tile.x === this.exitTile.x && this.tile.y === this.exitTile.y) {
          this.reachExit();
          break;
        }
      }
    }
    this.placeHero();
  }

  private isBlocked(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return true;
    return this.map.getTileAt(x, y, false, 'colisiones') !== null;
  }

  private frameFor(col: number): number {
    return DIR_ROW[this.facing] * FRAMES_PER_ROW + col;
  }

  /** Coloca el sprite entre la casilla de origen y la de destino, y elige su fotograma. */
  private placeHero(): void {
    if (!this.hero) return;
    const t = WORLD.tileSize;
    const p = this.moving ? this.progress : 1;
    const x = Phaser.Math.Linear(this.from.x, this.tile.x, p);
    const y = Phaser.Math.Linear(this.from.y, this.tile.y, p);
    // Redondeado al píxel de pantalla para que no tiemble.
    const snap = (v: number) => Math.round(v * this.zoom) / this.zoom;
    this.hero.setPosition(snap((x + 0.5) * t), snap((y + 1) * t));
    const walking = this.moving && this.progress < 0.5;
    this.hero.setFrame(this.frameFor(walking ? (this.stepFoot ? 1 : 2) : 0));
  }

  private reachExit(): void {
    this.locked = true;
    this.dirInput.clear();
    this.placeHero();
    const hud = this.scene.get('WorldHud') as WorldHudScene;
    hud.showExit(() => {
      this.scene.stop('WorldHud');
      this.scene.start('MapMenu');
    });
  }
}
