import Phaser from 'phaser';
import { TYPES, type TypeId } from '../data/types';
import { FONT_FAMILY, TEXT_RESOLUTION } from './theme';

const iconKey = (type: TypeId) => `tipo-${type}`;

/** Carga los 12 iconos de tipo (public/assets/tipos/<Tipo>.png). */
export function preloadTypeIcons(scene: Phaser.Scene): void {
  for (const type of Object.keys(TYPES) as TypeId[]) {
    if (!scene.textures.exists(iconKey(type))) {
      scene.load.image(iconKey(type), `assets/tipos/${type}.png`);
    }
  }
}

/**
 * Símbolo de un tipo: su icono redondo. Si el icono no se ha podido cargar,
 * dibuja de reserva un círculo de su color con la inicial.
 */
export class TypeChip extends Phaser.GameObjects.Container {
  private icon: Phaser.GameObjects.Image;
  private circle: Phaser.GameObjects.Graphics;
  private symbol: Phaser.GameObjects.Text;
  private typeId: TypeId;

  constructor(scene: Phaser.Scene, type: TypeId) {
    super(scene, 0, 0);
    this.typeId = type;
    this.circle = scene.add.graphics();
    this.symbol = scene.add
      .text(0, 0, '', { fontFamily: FONT_FAMILY, fontStyle: '700' })
      .setOrigin(0.5)
      .setResolution(TEXT_RESOLUTION);
    this.icon = scene.add.image(0, 0, '__MISSING');
    this.add([this.circle, this.symbol, this.icon]);
    scene.add.existing(this);
    this.setDiameter(24);
  }

  setType(type: TypeId): this {
    this.typeId = type;
    return this.setDiameter(this.width || 24);
  }

  setDiameter(d: number): this {
    const info = TYPES[this.typeId];
    this.setSize(d, d);
    const key = iconKey(this.typeId);
    const hasIcon = this.scene.textures.exists(key);

    this.icon.setVisible(hasIcon);
    this.circle.setVisible(!hasIcon);
    this.symbol.setVisible(!hasIcon);
    if (hasIcon) {
      this.icon.setTexture(key).setDisplaySize(d, d);
      return this;
    }
    this.circle.clear();
    this.circle.fillStyle(info.color, 1);
    this.circle.fillCircle(0, 0, d / 2);
    this.symbol.setText(info.symbol).setColor(info.textColor);
    this.symbol.setFontSize(Math.round(d * (info.symbol.length > 1 ? 0.42 : 0.55)));
    return this;
  }
}
