import Phaser from 'phaser';
import { TYPES, type TypeId } from '../data/types';
import { FONT_FAMILY, TEXT_RESOLUTION } from './theme';

/** Símbolo provisional de un tipo: círculo de su color con la inicial dentro. */
export class TypeChip extends Phaser.GameObjects.Container {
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
    this.add([this.circle, this.symbol]);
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
    this.circle.clear();
    this.circle.fillStyle(info.color, 1);
    this.circle.fillCircle(0, 0, d / 2);
    this.symbol.setText(info.symbol).setColor(info.textColor);
    this.symbol.setFontSize(Math.round(d * (info.symbol.length > 1 ? 0.42 : 0.55)));
    return this;
  }
}
