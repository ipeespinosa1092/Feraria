import { animateWheat } from '../world/Wheat';
import { challenges, leader } from '../data/trigales';
import { profile, save } from '../world/guardado';
import { pool } from '../data/sobres';
import { prepareWild, wildAt, finalBoss, restAtAlpha, beginFight, camp, eventKey, openChest, openPack, type Run } from '../world/partida';
import { EVENT_SPOTS } from '../data/economia';
import { merchantPanel, rarePanel } from '../ui/tienda';
import { resolveCopies, packPanel, pausePanel } from '../ui/aventura';
import Phaser from 'phaser';
import { PLAYER_MARKER, ZONE_MAPS, ZONE_WORLD, type ZoneMapId } from '../data/worldConfig';
import { DIR_VECTORS, DirectionInput, type Dir } from '../world/DirectionInput';
import {
  OPPOSITE,
  SIDE_DIR,
  doorCells,
  doorsOf,
  tiledProps,
  zoneById,
  type Side,
  type ZoneDoor,
  type ZoneMapData,
} from '../world/zoneMap';
import type { ZoneHudScene } from './ZoneHudScene';

export interface ZoneSceneData {
  mapId?: ZoneMapId;
  /** Solo en modo desarrollo: empezar en otra zona. */
  zoneId?: string;
}

/** Algo del mapa con lo que se puede interactuar . */
export interface ZoneThing {
  name: string;
  tile: { x: number; y: number };
  props: Record<string, string | number | boolean>;
  sprite?: Phaser.GameObjects.Sprite;
}

const PLAYER_KEY = 'jugador-marcador';
const DIR_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const IDLE_FRAMES = 8;
const FRAMES_PER_ROW = 3 + IDLE_FRAMES;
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

// Profundidad de dibujo (lo de abajo primero).
/** Los dibujos hechos por código usan un píxel del doble que los del viajero en su archivo. */
const ART_SCALE = PLAYER_MARKER.scale * 2;
const DEPTH = { suelo: 0, deco: 1, deco2: 2, actors: 10, encima: 100, dev: 200 };

/** Pantalla de un mapa por zonas: una zona por pantalla, puertas entre zonas. */
export class ZoneScene extends Phaser.Scene {
  private mapId: ZoneMapId = 'mapa1';
  private startZone: string | null = null;
  private mapData!: ZoneMapData;
  private zoneId = '';
  private map: Phaser.Tilemaps.Tilemap | null = null;
  private zoneStuff: Phaser.GameObjects.GameObject[] = [];
  private things: ZoneThing[] = [];
  private solids = new Set<string>();
  private doors: ZoneDoor[] = [];
  private visited = new Set<string>();
  private shadow!: Phaser.GameObjects.Ellipse;
  private player!: Phaser.GameObjects.Sprite;
  private dirInput = new DirectionInput();
  private devGfx: Phaser.GameObjects.Graphics | null = null;
  private showGrid = false;
  readonly dev = new URLSearchParams(window.location.search).get('dev') === '1';

  // Estado del jugador (en casillas)
  private tile = { x: 0, y: 0 };
  private from = { x: 0, y: 0 };
  private facing: Dir = 'down';
  private moving = false;
  private progress = 0;
  private stepFoot = false;
  private restingMs = 0;
  private locked = false;
  private running = false;
  private modal = false;
  private get run(): Run { return profile().run!; }
  private zoom = 1;

  constructor() {
    super('Zone');
  }

  private get cfg() {
    return ZONE_MAPS[this.mapId];
  }
  private get W() {
    return this.mapData.tamZona.ancho;
  }
  private get H() {
    return this.mapData.tamZona.alto;
  }

  init(data: ZoneSceneData): void {
    this.mapId = data.mapId ?? 'mapa1';
    this.startZone = data.zoneId ?? null;
    this.dirInput = new DirectionInput();
    this.warnedDoor=null;
    prepareWild(this.run);
    this.visited = new Set(this.run.visited);
    this.modal=false;
    this.moving = false;
    this.progress = 0;
    this.running = false;
    this.locked = false;
    this.facing = 'down';
    this.map = null;
    this.zoneStuff = [];
    this.devGfx = null;
  }

  // -------------------------------------------------------------------------
  // Carga: primero el archivo del mapa, luego sus zonas y los tilesets que usan
  // -------------------------------------------------------------------------
  preload(): void {
    const base = this.cfg.base;
    if(!this.textures.exists('criaturas')) {
      this.load.spritesheet('criaturas',base+'tilesets/criaturas.png',{frameWidth:108,frameHeight:108});
      for(const key of ['barrera_ancha','barrera_alta','mercader','mercader_persona']) this.load.image(key,base+'tilesets/'+key+'.png');
    }
    const mapKey = `zmapa-${this.mapId}`;
    const queuedImages = new Set<string>();
    if(this.cache.json.exists(mapKey) && this.textures.exists(PLAYER_KEY)) return;
    this.load.on('filecomplete', (key: string, type: string, data: unknown) => {
      if (key === mapKey) {
        for (const z of (data as ZoneMapData).zonas) this.load.tilemapTiledJSON(this.zoneKey(z.id), base + z.archivo);
        return;
      }
      if (type !== 'tilemapJSON') return;
      type TsInfo = { name: string; image: string; tilewidth: number; tileheight: number };
      // Según la versión de Phaser llega el JSON tal cual o envuelto en { data }; si no, se mira en la caché.
      const d = data as { tilesets?: TsInfo[]; data?: { tilesets?: TsInfo[] } } | undefined;
      const cached = this.cache.tilemap.get(key) as { data?: { tilesets?: TsInfo[] } } | undefined;
      const tsList = d?.tilesets ?? d?.data?.tilesets ?? cached?.data?.tilesets ?? [];
      for (const ts of tsList) {
        const k = this.tilesetKey(ts.name);
        if (queuedImages.has(k) || this.textures.exists(k)) continue;
        queuedImages.add(k);
        const file = base + 'tilesets/' + ts.image.split('/').pop();
        // Como hoja de fotogramas: así sirve para las capas y para los objetos con dibujo.
        this.load.spritesheet(k, file, { frameWidth: ts.tilewidth, frameHeight: ts.tileheight });
      }
    });
    this.load.json(mapKey, base + this.cfg.file);
    this.load.spritesheet(PLAYER_KEY, PLAYER_MARKER.file, {
      frameWidth: PLAYER_MARKER.frameWidth,
      frameHeight: PLAYER_MARKER.frameHeight,
    });
  }

  private zoneKey(id: string): string {
    return `${this.mapId}-zona-${id}`;
  }
  private tilesetKey(name: string): string {
    return `${this.mapId}-ts-${name}`;
  }

  create(): void {
    this.load.removeAllListeners('filecomplete');
    this.mapData = this.cache.json.get(`zmapa-${this.mapId}`) as ZoneMapData;

    const cam = this.cameras.main;
    cam.setBackgroundColor(ZONE_WORLD.bandColor);
    cam.setRoundPixels(true);

    this.shadow = this.add.ellipse(0, 0, 26, 6, 0x321f20, 0.32).setDepth(DEPTH.actors - 1);
    this.player = this.add.sprite(0, 0, PLAYER_KEY, 0).setOrigin(0.5, 1).setScale(PLAYER_MARKER.scale);
    this.textures.get(PLAYER_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.setupKeyboard();
    this.scene.launch('ZoneHud', { zone: this, input: this.dirInput });
    // En modo desarrollo, accesible desde la consola del navegador para depurar.
    if (this.dev) (window as unknown as { feraZone: ZoneScene }).feraZone = this;

    const first = this.startZone && this.mapData.zonas.some((z) => z.id === this.startZone) ? this.startZone : this.mapData.inicial;
    const pos=this.run.pos;
    // Una visita directa entra por una puerta real, igual que el selector de zonas.
    const door=this.startZone && first!==this.mapData.inicial ? doorsOf(this.mapData,first)[0] : undefined;
    this.showZone(this.startZone ? first : this.run.zone,door ? {side:door.side,along:0} : null);
    if(pos && !this.startZone) {
      this.tile={x:pos.x,y:pos.y};
      this.from={...this.tile};
      this.facing=pos.facing;
      this.placePlayer();
    }
    this.record();

    this.fitCamera();
    this.scale.on('resize', this.fitCamera, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.fitCamera, this);
      this.scene.stop('ZoneHud');
    });
  }

  private get hud(): ZoneHudScene {
    return this.scene.get('ZoneHud') as ZoneHudScene;
  }

  // -------------------------------------------------------------------------
  // Zonas
  // -------------------------------------------------------------------------
  /** Monta una zona. `entry` = por qué puerta se llega (null = punto de inicio). */
  private showZone(zoneId: string, entry: { side: Side; along: number } | null): void {
    // Quitar la zona anterior
    for (const o of this.zoneStuff) o.destroy();
    this.zoneStuff = [];
    this.map?.destroy();
    this.things = [];
    this.solids.clear();

    this.zoneId = zoneId;
    this.visited.add(zoneId);
    this.run.zone=zoneId;
    this.run.visited=[...this.visited];
    const map = this.make.tilemap({ key: this.zoneKey(zoneId) });
    this.map = map;

    const tilesets = map.tilesets.map((ts) => {
      const key = this.tilesetKey(ts.name);
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      const added = map.addTilesetImage(ts.name, key);
      if (!added) throw new Error(`Falta la imagen del tileset ${ts.name}`);
      return added;
    });
    // El sendero usa casillas de más resolución sin alterar el paso ni la cámara.
    const scale = ZONE_WORLD.tileSize / map.tileWidth;
    const layer = (name: string, depth: number) => {
      const l = map.createLayer(name, tilesets, 0, 0);
      l?.setDepth(depth).setScale(scale);
      if (l) this.zoneStuff.push(l);
      return l;
    };
    layer('suelo', DEPTH.suelo);
    const base=layer('decoracion', DEPTH.deco);
    if(zoneId==='Z6'||zoneId==='Z7') {
      this.zoneStuff.push(this.add.rectangle(0,0,this.W*ZONE_WORLD.tileSize,this.H*ZONE_WORLD.tileSize,0x243241,0.28)
        .setOrigin(0).setDepth(DEPTH.deco2+1));
    }
    const middle=layer('decoracion2', DEPTH.deco2);
    const top=layer('encima', DEPTH.encima);
    if(this.mapId==='mapa1' && base && middle && top) {
      this.zoneStuff.push(...animateWheat(this,map,this.tilesetKey('sendero'),scale,zoneId,
        [base,middle,top],DEPTH.actors));
    }
    const col = layer('colisiones', DEPTH.dev - 1);
    col?.setVisible(false);
    col?.forEachTile((t) => {
      if (t.index > 0) this.solids.add(`${t.x},${t.y}`);
    });

    // Objetos (cofres, borrones, carteles, hoguera…)
    const T = ZONE_WORLD.tileSize;
    let start = { x: 1, y: Math.floor(this.H / 2) };
    for (const source of map.getObjectLayer('objetos')?.objects ?? []) {
      const o = { ...source, x: (source.x ?? 0) * scale, y: (source.y ?? 0) * scale,
        width: (source.width ?? map.tileWidth) * scale, height: (source.height ?? map.tileHeight) * scale };
      const props = finalBoss(profile(), tiledProps(o));
      if (o.name === 'inicio') {
        start = { x: Math.floor((o.x ?? 0) / T), y: Math.floor((o.y ?? 0) / T) };
        continue;
      }
      if(this.run.done.includes(zoneId+'/'+o.name)) {
        // La capa de colisiones también reserva la base de los encuentros.
        if(o.gid) this.solids.delete(Math.floor((o.x+o.width/2)/T)+','+Math.floor((o.y-1)/T));
        continue;
      }
      if(props.aparece==='tras_vencer_alfa' && !this.run.done.includes(zoneId+'/alfa')) continue;
      if(props.aparece==='tras_vencer_todos' && !this.run.done.includes(zoneId+'/borron_1')) continue;
      if (props.tipo === 'puerta') continue; // las puertas las manda el archivo del mapa
      const w = o.width ?? T;
      const h = o.height ?? T;
      if (o.gid) {
        // Objeto con dibujo: en Tiled su (x, y) es la esquina de abajo a la izquierda.
        const gid = o.gid & 0x1fffffff;
        const ts = map.tilesets.find((t) => gid >= t.firstgid && gid < t.firstgid + t.total);
        if (!ts) continue;
        const cx = (o.x ?? 0) + w / 2;
        const by = o.y ?? 0;
        const sprite = this.add
          .sprite(Math.round(cx), Math.round(by), this.tilesetKey(ts.name), props.tipo === 'lider' ? leader.frame : gid - ts.firstgid)
          .setOrigin(0.5, 1)
          .setDisplaySize(w, h);
        if (['borron','jefe','alfa'].includes(String(props.tipo))) {
          // criaturas.png: las salvajes en el orden de «pool», después Creddie y el Alfa.
          const id=props.tipo==='borron' ? wildAt(this.run,zoneId+'/'+o.name) : props.tipo;
          const frame=id==='jefe' ? pool.length : id==='alfa' ? pool.length+1 : pool.findIndex(c=>c.id===id);
          if(frame<0) throw Error('Falta el dibujo de '+id);
          this.textures.get('criaturas').setFilter(Phaser.Textures.FilterMode.NEAREST);
          sprite.setTexture('criaturas',frame).setScale(ART_SCALE);
          const wide=props.tipo==='alfa'?50:34;
          this.zoneStuff.push(this.add.ellipse(cx,by-1,wide,wide/4.3,0x321f20,0.32).setDepth(DEPTH.actors+by/1000-0.0001));
        }
        sprite.setDepth(DEPTH.actors + by / 1000);
        this.zoneStuff.push(sprite);
        const tile = { x: Math.floor(cx / T), y: Math.floor((by - 1) / T) };
        this.solids.add(`${tile.x},${tile.y}`);
        this.things.push({ name: o.name, tile, props, sprite });
        // Pequeña respiración en los que están vivos
        if (['borron', 'alfa', 'jefe', 'lider', 'rival', 'orden'].includes(String(props.tipo))) {
          const baseScaleY = sprite.scaleY;
          this.tweens.add({
            targets: sprite,
            scaleY: baseScaleY * 0.95,
            duration: 650 + Math.random() * 250,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      } else {
        // Zona sin dibujo (hoguera…): cada casilla que cubre cuenta.
        const x0 = Math.floor((o.x ?? 0) / T);
        const y0 = Math.floor((o.y ?? 0) / T);
        for (let y = y0; y < y0 + Math.max(1, Math.round(h / T)); y++) {
          for (let x = x0; x < x0 + Math.max(1, Math.round(w / T)); x++) {
            this.things.push({ name: o.name, tile: { x, y }, props });
          }
        }
      }
    }

    this.placeEvent();

    // Puertas (solo las que define el mapa)
    this.doors = doorsOf(this.mapData, zoneId);
    for (const d of this.doors) {
      d.locked = (d.locked || (zoneId==='Z5c' && d.to!==(this.run.entry??'Z5'))) && this.things.some(t=>t.props.obligatorio);
      for (const c of doorCells(d.side, this.W, this.H)) this.solids.delete(`${c.x},${c.y}`);
      if (d.locked) this.drawBarrier(d.side);
    }

    // Dónde aparece el jugador
    if (entry) {
      const cells = doorCells(entry.side, this.W, this.H);
      const c = cells[Math.min(entry.along, cells.length - 1)];
      this.tile = { ...c };
      this.facing = SIDE_DIR[OPPOSITE[entry.side]];
    } else {
      this.tile = start;
      this.facing = 'right';
    }
    this.from = { ...this.tile };
    this.restingMs = 0;
    this.moving = false;
    this.player.setDepth(DEPTH.actors + (this.tile.y + 1) * T / 1000 + 0.0001);
    this.placePlayer();
    this.drawDev();
    if(this.scene.isActive('ZoneHud')) this.hud.onZoneChanged(entry?.side === 'norte');
  }

  /** Mercader, cofre especial o criatura rara de esta vuelta, si le toca a esta zona. */
  private placeEvent(): void {
    const e=this.run.events?.find(ev=>ev.zone===this.zoneId);
    if(!e || (e.kind!=='mercader' && this.run.done.includes(eventKey(e)))) return;
    const T=ZONE_WORLD.tileSize;
    const spot=EVENT_SPOTS[e.zone];
    const x=(spot.x+1.5)*T, by=(spot.y+1)*T;
    const depth=DEPTH.actors+by/1000;
    const props={tipo:e.kind,nivel:spot.level};
    const cells=e.kind==='mercader'?[0,1,2]:[1];
    let sprite:Phaser.GameObjects.Sprite;
    if(e.kind==='mercader') {
      const cart=this.add.image(spot.x*T+1,by+2,'mercader').setOrigin(0,1).setDisplaySize(2*T,2*T*160/192).setDepth(depth-0.0001);
      cart.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.zoneStuff.push(cart);
      sprite=this.add.sprite(x+T,by,'mercader_persona').setDisplaySize(1.5*T,1.5*T); // como los demás personajes
    } else if(e.kind==='cofre') {
      sprite=this.add.sprite(x,by,this.tilesetKey('trigales'),212).setDisplaySize(T,T); // 212: el cofre morado
    } else {
      this.zoneStuff.push(this.add.ellipse(x,by-1,34,8,0x321f20,0.32).setDepth(depth-0.0001));
      sprite=this.add.sprite(x,by,'criaturas',pool.findIndex(c=>c.id===e.species)).setScale(ART_SCALE);
    }
    sprite.setOrigin(0.5,1).setDepth(depth);
    sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.zoneStuff.push(sprite);
    if(e.kind!=='mercader') this.sparkle(x,by-T/2,depth+0.0002);
    if(e.kind!=='cofre') this.tweens.add({targets:sprite,scaleY:sprite.scaleY*0.95,duration:700,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    for(const i of cells) {
      this.solids.add((spot.x+i)+','+spot.y);
      this.things.push({name:'evento_'+e.kind,tile:{x:spot.x+i,y:spot.y},props,sprite});
    }
  }

  /** Destellos dorados alrededor de lo que es especial. */
  private sparkle(x:number,y:number,depth:number): void {
    for(const [i,[dx,dy]] of [[-19,-11],[15,-19],[21,4],[-15,11]].entries()) {
      const star=this.add.star(x+dx,y+dy,4,1.6,7,0xfff0a0).setStrokeStyle(1,0xb8741a).setDepth(depth).setAlpha(0);
      this.zoneStuff.push(star);
      this.tweens.add({targets:star,alpha:1,angle:90,duration:480,delay:i*330,hold:120,yoyo:true,repeat:-1,repeatDelay:700});
    }
  }

  /** Cadena en una puerta cerrada (hasta completar el objetivo). */
  private drawBarrier(side: Side): void {
    const T = ZONE_WORLD.tileSize;
    const cells = doorCells(side, this.W, this.H);
    const horizontal = side === 'norte' || side === 'sur';
    const minX = Math.min(...cells.map((c) => c.x)) * T;
    const minY = Math.min(...cells.map((c) => c.y)) * T;
    const w = horizontal ? cells.length * T : T;
    const h = horizontal ? T : cells.length * T;
    // Dos postes con cadena y candado (tools/lib/barrera.mjs). El pie queda dentro de la salida.
    const key = horizontal ? 'barrera_ancha' : 'barrera_alta';
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    const bottom = minY + h;
    this.zoneStuff.push(this.add.image(minX + w / 2, bottom + 2, key).setOrigin(0.5, 1).setScale(ART_SCALE)
      .setDepth(DEPTH.actors + bottom / 1000));
  }

  // -------------------------------------------------------------------------
  // Cámara: la zona entera cabe en pantalla, centrada
  // -------------------------------------------------------------------------
  private fitCamera(): void {
    if (!this.mapData) return;
    const T = ZONE_WORLD.tileSize;
    const zw = this.W * T;
    const zh = this.H * T;
    const { width, height } = this.scale;
    // La cabeza sobresale de la primera casilla al llegar desde el norte.
    const headroom = PLAYER_MARKER.frameHeight * PLAYER_MARKER.scale - T;
    let z = Math.min(width / zw, height / (zh + headroom));
    // En pantallas grandes, aumento entero para que los píxeles salgan todos iguales.
    if (z >= 2) z = Math.floor(z);
    this.zoom = z;
    const cam = this.cameras.main;
    cam.setZoom(z);
    const offset = Math.max(0, headroom - (height / z - zh) / 2);
    cam.centerOn(zw / 2, zh / 2 - offset);
    this.placePlayer();
    if(this.scene.isActive('ZoneHud')) this.hud.layout();
  }

  /** Rectángulo de la zona en la pantalla (para colocar los controles en los huecos). */
  zoneScreenRect(): Phaser.Geom.Rectangle {
    const T = ZONE_WORLD.tileSize;
    const zw = this.W * T * this.zoom;
    const zh = this.H * T * this.zoom;
    const { width, height } = this.scale;
    const top = Math.max((height - zh) / 2, (PLAYER_MARKER.frameHeight * PLAYER_MARKER.scale - T) * this.zoom);
    return new Phaser.Geom.Rectangle((width - zw) / 2, top, zw, zh);
  }

  // -------------------------------------------------------------------------
  // Teclado y movimiento
  // -------------------------------------------------------------------------
  private setupKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.on('keydown', (e: KeyboardEvent) => {
      if(this.modal) return;
      const dir = KEYS[e.code];
      if (dir && !e.repeat) this.dirInput.press(e.code, dir);
      if (e.repeat) return;
      if(e.code==='KeyZ') this.running=true;
      if(e.code==='KeyX') this.pauseMenu();
      if (e.code === 'KeyC' || e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') this.hud?.actionPressed();
      if(e.code==='KeyE') this.pauseMenu('team');
      if (e.code === 'Escape') this.backToMenu();
      if (e.code === 'KeyG' && this.dev) this.toggleGrid();
    });
    kb.on('keyup', (e: KeyboardEvent) => {
      if(e.code==='KeyZ') this.running=false;
      if (KEYS[e.code]) this.dirInput.release(e.code);
    });
    const onBlur = () => {this.running=false;this.dirInput.clear();};
    window.addEventListener('blur', onBlur);
    this.events.once('shutdown', () => window.removeEventListener('blur', onBlur));
  }

  update(_time: number, delta: number): void {
    this.restingMs = this.moving ? 0 : (this.restingMs + Math.min(delta, 60)) % 2400;
    if (this.locked || this.modal || this.hud?.isBusy()) {
      if (!this.moving) this.placePlayer();
      this.dirInput.take(); // no acumular pasos mientras hay un cartel abierto
      return;
    }
    let dt = Math.min(delta, 60);
    const stepMs = this.running || this.hud?.running ? ZONE_WORLD.runStepMs : ZONE_WORLD.stepMs;
    while (dt > 0) {
      if (!this.moving) {
        const dir = this.dirInput.take();
        if (!dir) break;
        this.facing = dir;
        const v = DIR_VECTORS[dir];
        const nx = this.tile.x + v.x;
        const ny = this.tile.y + v.y;
        const door = this.doorOut(nx, ny, dir);
        if (door) {
          this.crossDoor(door);
          break;
        }
        if (this.isBlocked(nx, ny)) {
          const t=this.thingInFront();
          if(t && ['borron','jefe'].includes(String(t.props.tipo))) this.interact(t);
          break;
        } // se gira, pero no se mueve
        this.from = { ...this.tile };
        this.warnedDoor = null;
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
        dt -= left;
        this.progress = 1;
        this.moving = false;
        this.record();
      }
    }
    this.placePlayer();
  }

  private isBlocked(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return true;
    return this.solids.has(`${x},${y}`);
  }

  /** Si el paso sale del borde por una puerta, devuelve esa puerta. */
  private doorOut(nx: number, ny: number, dir: Dir): ZoneDoor | null {
    if (nx >= 0 && ny >= 0 && nx < this.W && ny < this.H) return null;
    for (const d of this.doors) {
      if (SIDE_DIR[d.side] !== dir) continue;
      if (doorCells(d.side, this.W, this.H).some((c) => c.x === this.tile.x && c.y === this.tile.y)) return d;
    }
    return null;
  }

  private warnedDoor: ZoneDoor | null = null;

  private crossDoor(door: ZoneDoor): void {
    if(door.locked) {
      this.hud.showMessage(this.zoneId==='Z3'?'Abre el sobre de la Era antes de salir.':'Vence a los rivales de esta zona para despejar el camino.');
      this.dirInput.clear();
      return;
    }
    if (door.aviso && this.warnedDoor !== door && this.hud) {
      this.warnedDoor = door;
      this.hud.showMessage(door.aviso);
      return;
    }
    this.warnedDoor = null;
    const cells = doorCells(door.side, this.W, this.H);
    const along = cells.findIndex((c) => c.x === this.tile.x && c.y === this.tile.y);
    this.goToZone(door.to, { side: OPPOSITE[door.side], along: Math.max(0, along) });
  }

  /** Fundido corto y cambio de zona. */
  goToZone(zoneId: string, entry: { side: Side; along: number } | null): void {
    if (this.locked) return;
    this.locked = true;
    this.dirInput.clear();
    const cam = this.cameras.main;
    cam.fadeOut(ZONE_WORLD.fadeMs, 0x1f, 0x24, 0x30);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.run.entry=doorsOf(this.mapData,zoneId).find(d=>d.side===entry?.side)?.to;
      this.showZone(zoneId, entry);
      if(restAtAlpha(this.run)) this.hud.showMessage('Descanso antes del Alfa. Tu equipo se ha recuperado. Las cartas siguen sin asegurar.');
      this.record();
      cam.fadeIn(ZONE_WORLD.fadeMs, 0x1f, 0x24, 0x30);
      this.locked = false;
    });
  }

  private frameFor(col: number): number {
    return DIR_ROW[this.facing] * FRAMES_PER_ROW + col;
  }

  private placePlayer(): void {
    if (!this.player) return;
    const T = ZONE_WORLD.tileSize;
    const p = this.moving ? this.progress : 1;
    const x = Phaser.Math.Linear(this.from.x, this.tile.x, p);
    const y = Phaser.Math.Linear(this.from.y, this.tile.y, p);
    const snap = (v: number) => Math.round(v * this.zoom) / this.zoom;
    const py = snap((y + 1) * T);
    this.shadow.setPosition(snap((x + 0.5) * T), py - 1);
    this.player.setPosition(snap((x + 0.5) * T), py);
    this.player.setDepth(DEPTH.actors + py / 1000 + 0.0001);
    const step = this.progress < 0.5 ? (this.stepFoot ? 1 : 2) : 0;
    const idle = 3 + Math.floor(this.restingMs * IDLE_FRAMES / 2400);
    this.player.setFrame(this.frameFor(this.moving ? step : idle));
  }

  // -------------------------------------------------------------------------
  // Lo que usa la capa de controles (HUD)
  // -------------------------------------------------------------------------
  getMap(): ZoneMapData {
    return this.mapData;
  }
  getZoneId(): string {
    return this.zoneId;
  }
  getVisited(): Set<string> {
    return this.visited;
  }
  zoneName(): string {
    return zoneById(this.mapData, this.zoneId).nombre;
  }

  /** Lo que hay justo delante del jugador (o null). */
  thingInFront(): ZoneThing | null {
    if (this.moving) return null;
    const v = DIR_VECTORS[this.facing];
    const x = this.tile.x + v.x;
    const y = this.tile.y + v.y;
    return this.things.find((t) => t.tile.x === x && t.tile.y === y) ?? null;
  }

  /** Modo desarrollo: ir a una zona (se aparece junto a su primera puerta, o en el inicio). */
  jumpTo(zoneId: string): void {
    const first = doorsOf(this.mapData, zoneId)[0];
    const hasStart = zoneId === this.mapData.inicial;
    this.goToZone(zoneId, first && !hasStart ? { side: first.side, along: 0 } : null);
  }

  toggleGrid(): boolean {
    this.showGrid = !this.showGrid;
    this.drawDev();
    return this.showGrid;
  }

  private record() {
    this.run.pos={...this.tile,facing:this.facing};
    save();
  }

  private refreshZone() {
    const pos={...this.tile};
    const dir=this.facing;
    this.showZone(this.zoneId,null);
    this.tile=pos;
    this.from={...pos};
    this.facing=dir;
    this.placePlayer();
    this.modal=false;
    this.record();
  }

  readyHud() {
    if(resolveCopies(this.hud,()=>{this.modal=false;this.readyHud();})) { this.modal=true; return; }
    if(this.run.pack) this.offer(this.run.notice);
    else if(this.run.notice) {
      this.hud.showMessage(this.run.notice);
      this.run.notice=undefined;
      save();
    }
  }

  pauseMenu(start='main') {
    if(this.modal||this.locked||this.hud.isBusy()) return;
    this.dirInput.clear();
    this.running=false;
    this.modal=true;
    pausePanel(this.hud, (maps)=>{
      this.modal=false;
      this.dirInput.clear();
      if(maps) this.backToMenu();
    },start);
  }

  private offer(before='') {
    this.running=false;
    this.modal=true;
    this.run.notice=undefined;
    packPanel(this.hud,()=>{
      this.refreshZone();
      this.hud.showMessage((before?before+'\n':'')+'Carta recogida. Asegúrala en la hoguera antes de una derrota.');
    });
  }

  interact(t:ZoneThing) {
    if(this.modal||this.locked||this.moving) return;
    const r=this.run;
    const key=this.zoneId+'/'+t.name;
    const props=t.props;
    if(r.done.includes(key)) return;
    this.dirInput.clear();
    this.record();
    if(props.tipo==='sobre') {
      openPack(profile(),key,props.opciones?2:1);
      save();
      this.offer();
    } else if(props.tipo==='hoguera') {
      const n=r.pending.length;
      camp(profile(),key);
      this.refreshZone();
      this.run.notice='Equipo recuperado · '+n+(n===1?' carta asegurada.':' cartas aseguradas.')+' Esta hoguera ya se ha usado.';
      this.readyHud();
    } else if(t.name.startsWith('evento_')) {
      const e=r.events!.find(ev=>ev.zone===this.zoneId)!;
      this.running=false;
      const free=()=>{this.modal=false;this.dirInput.clear();};
      if(e.kind==='cofre') {
        const text=openChest(profile(),e);
        save();
        if(!text) return this.offer();
        this.refreshZone();
        this.hud.showMessage(text);
        return;
      }
      this.modal=true;
      if(e.kind==='mercader') merchantPanel(this.hud,e,()=>{free();if(r.pack) this.offer();});
      else rarePanel(this.hud,e,Number(props.nivel),()=>{
        beginFight(profile(),key,props);
        save();
        this.locked=true;
        this.scene.stop('ZoneHud');
        this.scene.start('Battle',{campaign:true});
      },free);
    } else if(props.tipo==='cofre') {
      const item=props.recompensa==='revivir'?'revivir':'pocion';
      r.items[item]++;
      r.done.push(key);
      this.refreshZone();
      this.hud.showMessage('En tu mochila tienes un objeto nuevo. '+(item==='revivir'?'Revivir':'Poción')+' ×'+r.items[item]);
    } else if(['borron','rival','orden','alfa','jefe','lider'].includes(String(props.tipo))) {
      const fight = () => {
        beginFight(profile(),key,props);
        save();
        this.locked=true;
        this.scene.stop('ZoneHud');
        this.scene.start('Battle',{campaign:true});
      };
      const line = challenges[String(props.tipo)];
      if (line) this.hud.showMessage(line, fight);
      else fight();
    }
  }

  backToMenu(): void {
    if(this.modal||this.locked) return;
    this.record();
    this.scene.stop('ZoneHud');
    this.scene.start('MapMenu');
  }

  /** Modo desarrollo: cuadrícula, colisiones (rojo), puertas (azul) y objetos (amarillo). */
  private drawDev(): void {
    this.devGfx?.destroy();
    this.devGfx = null;
    if (!this.showGrid) return;
    const T = ZONE_WORLD.tileSize;
    const g = this.add.graphics().setDepth(DEPTH.dev);
    g.fillStyle(0xe62840, 0.35);
    for (const k of this.solids) {
      const [x, y] = k.split(',').map(Number);
      g.fillRect(x * T, y * T, T, T);
    }
    g.fillStyle(0x2f7fd8, 0.4);
    for (const d of this.doors) for (const c of doorCells(d.side, this.W, this.H)) g.fillRect(c.x * T, c.y * T, T, T);
    g.lineStyle(2, 0xf2c418, 0.9);
    for (const t of this.things) g.strokeRect(t.tile.x * T + 2, t.tile.y * T + 2, T - 4, T - 4);
    g.lineStyle(1, 0xffffff, 0.35);
    for (let x = 0; x <= this.W; x++) g.lineBetween(x * T, 0, x * T, this.H * T);
    for (let y = 0; y <= this.H; y++) g.lineBetween(0, y * T, this.W * T, y * T);
    this.devGfx = g;
  }
}
