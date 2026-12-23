import Phaser from 'phaser';
import { ending, prepare } from '../ui/aventura';
import { homePanel } from '../ui/inicio';
import { paidPanel } from '../ui/tienda';
import { COLORS } from '../ui/theme';
import { profile } from '../world/guardado';

/** Pantalla principal. Lo que se ve está en src/ui/inicio.ts. */
export class MapMenuScene extends Phaser.Scene {
  constructor() {
    super('MapMenu');
  }

  create(data?: { prepareRun?: boolean }): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    const again = data?.prepareRun;
    if (data) data.prepareRun = false;
    homePanel(this);
    paidPanel(this, () => {
      if (profile().ending) ending(this);
      else if (again) prepare(this);
    });
  }
}
