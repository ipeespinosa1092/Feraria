import { prepare, ending, restartPanel, newGamePanel, backupPanel } from '../ui/aventura';
import { profile } from '../world/guardado';
import { METER } from '../data/economia';
import { meterText, paidPanel, shopPanel, tokens } from '../ui/tienda';
import { openAlbum } from '../ui/album';
import Phaser from 'phaser';
import { MAPS, ZONE_MAPS } from '../data/worldConfig';
import { Button } from '../ui/Button';
import { COLORS, FONT_FAMILY, TEXT_RESOLUTION } from '../ui/theme';

/** Menú de mapas: entrar al Mapa 1, al mapa de prueba, al combate de prueba o a la Enciclopedia (criaturas y ataques). */
export class MapMenuScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private subtitle!: Phaser.GameObjects.Text;
  private mapButton!: Button;
  private shopButton?: Button;
  private meter?: { bar: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text };
  private restartButton?: Button;
  private freshButton?: Button;
  private testMapButton!: Button;
  private battleButton!: Button;
  private albumButton!: Button;
  private copyButton!: Button;
  private movesButton!: Button;

  constructor() {
    super('MapMenu');
  }

  create(data?:{prepareRun?:boolean}): void {
    this.shopButton=profile().starter ? new Button(this,'Tienda',()=>shopPanel(this,()=>this.refreshMoney()),'primary') : undefined;
    this.meter=profile().starter ? {bar:this.add.graphics(),text:this.add.text(0,0,'',{fontFamily:FONT_FAMILY,fontStyle:'600',color:COLORS.textSoft}).setOrigin(0,.5).setResolution(TEXT_RESOLUTION)} : undefined;
    this.freshButton=profile().starter ? new Button(this,'Partida nueva',()=>newGamePanel(this),'secondary') : undefined;
    this.restartButton=profile().run ? new Button(this, 'Reiniciar vuelta',()=>restartPanel(this),'secondary') : undefined;
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.title = this.add
      .text(0, 0, 'Mapas', { fontFamily: FONT_FAMILY, fontStyle: '700', color: COLORS.text })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.subtitle = this.add
      .text(0, 0, 'Elige a dónde ir', { fontFamily: FONT_FAMILY, fontStyle: '400', color: COLORS.textSoft })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);

    this.albumButton = new Button(this, 'Sobres y álbum', () => {
      this.input.enabled = false;
      if (this.input.keyboard) this.input.keyboard.enabled = false;
      openAlbum(() => {
        this.input.enabled = true;
        if (this.input.keyboard) this.input.keyboard.enabled = true;
      });
    });
    this.mapButton = new Button(this, profile().run ? 'Continuar · Los trigales' : ZONE_MAPS.mapa1.name, () => prepare(this));
    this.copyButton = new Button(this, 'Copia de seguridad', () => backupPanel(this), 'secondary');
    this.testMapButton = new Button(this, MAPS.mapa1.name, () => this.scene.start('World', { mapId: 'mapa1' }), 'secondary');
    this.battleButton = new Button(this, 'Combate de prueba', () => this.scene.start('Select'), 'secondary');
    this.movesButton = new Button(this, 'Enciclopedia', () => this.scene.start('Dex'), 'secondary');

    // Teclado: 1 o Enter = Mapa 1, 2 = Mapa de prueba, 3 = Combate de prueba, 4 = Enciclopedia, 5 = Sobres y álbum, 6 = Copia de seguridad.
    const kb = this.input.keyboard;
    kb?.on('keydown-ENTER', () => this.mapButton.press());
    kb?.on('keydown-ONE', () => this.mapButton.press());
    kb?.on('keydown-TWO', () => this.testMapButton.press());
    kb?.on('keydown-THREE', () => this.battleButton.press());
    kb?.on('keydown-FIVE', () => this.albumButton.press());
    kb?.on('keydown-SIX', () => this.copyButton.press());
    kb?.on('keydown-FOUR', () => this.movesButton.press());

    kb?.on('keydown-SEVEN', () => this.shopButton?.press());
    this.refreshMoney();
    const again=data?.prepareRun;
    if(data) data.prepareRun=false;
    paidPanel(this,()=>{
      if (profile().ending) ending(this);
      else if(again) prepare(this);
    });
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  private refreshMoney(): void {
    if(profile().starter) this.subtitle.setText(tokens(profile().tokens));
    this.layout();
  }

  private layout(): void {
    const { width, height } = this.scale;
    const short = Math.min(width, height);
    const titleFs = Math.round(Phaser.Math.Clamp(short * 0.11, 28, 72));
    const subFs = Math.round(titleFs * 0.32);
    this.title.setFontSize(titleFs);
    this.subtitle.setFontSize(subFs);

    // En pantallas bajas, el mapa ocupa todo el ancho y el resto va en dos columnas.
    const buttons=[this.mapButton,...(this.shopButton?[this.shopButton]:[]),...(this.restartButton?[this.restartButton]:[]),...(this.freshButton?[this.freshButton]:[]),this.albumButton,this.copyButton,this.battleButton,this.movesButton,this.testMapButton];
    const cols = height < 620 && width > height ? 2 : 1;
    const rows = 1 + Math.ceil((buttons.length - 1) / cols);
    const meterH = this.meter ? Math.round(subFs * 1.9) : 0;
    const head = titleFs + subFs * 2.6 + meterH;
    let btnH = Math.round(Phaser.Math.Clamp(short * 0.12, 40, 72));
    btnH = Math.max(28, Math.min(btnH, Math.floor((height - 20 - head) / (rows*1.3))));
    const gap = Math.max(2,Math.min(Math.round(btnH*.3),Math.floor((height-head-rows*btnH-10)/(rows-1))));
    const btnW = Math.min(Math.round(Math.max(216,btnH * 5.4)), width - 40, 420);

    const blockH = head + btnH * rows + gap * (rows-1);
    let y = height / 2 - blockH / 2 + titleFs / 2;
    this.title.setPosition(width / 2, y);
    y += titleFs / 2 + subFs;
    this.subtitle.setPosition(width / 2, y);
    y += subFs * 1.6 + btnH / 2;
    const full = cols === 2 ? Math.min(btnW * 2 + gap, width - 40) : btnW;
    this.mapButton.resize(full, btnH).setPosition(width / 2, y);
    y += btnH / 2;
    if (this.meter) {
      const { bar, text } = this.meter;
      const amount = profile().meter;
      text.setFontSize(Math.round(subFs * 0.85)).setText('Mítica ' + meterText(amount));
      const h = Math.max(6, Math.round(subFs * 0.45));
      const w = full - text.width - 34;
      const x = width / 2 - full / 2 + 12;
      const cy = y + meterH / 2 + 2;
      bar.clear().fillStyle(0xd9d5ca).fillRoundedRect(x, cy - h / 2, w, h, h / 2);
      if (amount) bar.fillStyle(0x8b4fd0).fillRoundedRect(x, cy - h / 2, Math.max(h, w * amount / METER.full), h, h / 2);
      text.setPosition(x + w + 10, cy);
    }
    y += meterH + gap + btnH / 2;
    for (const [i, b] of buttons.slice(1).entries()) {
      const half = (full - gap) / 2;
      if (cols === 2) b.resize(half, btnH).setPosition(width / 2 + (i % 2 ? 1 : -1) * (half + gap) / 2, y);
      else b.resize(btnW, btnH).setPosition(width / 2, y);
      if (cols === 1 || i % 2) y += btnH + gap;
    }
  }
}
