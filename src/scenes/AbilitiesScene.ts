import Phaser from 'phaser';
import { ALL_ABILITIES, abilityHolders } from '../data/abilities';
import { editedList, isEdited } from '../data/edits';
import { Button } from '../ui/Button';
import { DEPTH_TOP, layoutHeader, makeTabs, type Tabs } from '../ui/dexParts';
import { abilityForm, changesForm, mapAbilitiesForm, openForm } from '../ui/editForms';
import { FormRow } from '../ui/formParts';
import { ScrollList } from '../ui/ScrollList';
import { COLORS } from '../ui/theme';

/** Enciclopedia, pestaña Habilidades: todas, qué hacen y quién las tiene. Tocar una la edita. */
export class AbilitiesScene extends Phaser.Scene {
  constructor() {
    super('Abilities');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    const list = new ScrollList(this);
    const topBg = this.add.graphics().setDepth(DEPTH_TOP);
    const tabs: Tabs = makeTabs(this, 'Abilities');
    const backHere = { key: 'Abilities' };
    const back = new Button(this, 'Volver', () => this.scene.start('MapMenu'), 'secondary').setDepth(DEPTH_TOP);
    const n = editedList().length;
    const changes = new Button(this, n ? `Cambios (${n})` : 'Cambios', () => openForm(this, changesForm(backHere)), 'secondary').setDepth(DEPTH_TOP);

    const intro = new FormRow(
      this,
      { kind: 'info', label: 'Cada criatura gana una habilidad nueva en los rangos C, B, A y S (en el D no tiene). Toca una para cambiar su nombre o lo que hace.' },
      () => {},
    );
    list.add({ obj: intro, h: 0 });
    const map = new FormRow(
      this,
      { kind: 'action', label: 'Criaturas del mapa 1', sub: 'Cambiar qué habilidades tiene cada una', onTap: () => openForm(this, mapAbilitiesForm(backHere)) },
      () => {},
    );
    list.add({ obj: map, h: 0, tap: (x) => map.tap(x) });
    const sorted = [...ALL_ABILITIES].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    for (const a of sorted) {
      const who = abilityHolders(a.id);
      const row = new FormRow(
        this,
        {
          kind: 'action',
          label: `${a.name}${who.length ? ' · ' + who.map((x) => `${x.creature.name} ${x.rank}`).join(', ') : ''}`,
          sub: a.description,
          edited: isEdited('ability', a.id),
          onTap: () => openForm(this, abilityForm(a.id, backHere)),
        },
        () => {},
      );
      list.add({ obj: row, h: 0, tap: (x) => row.tap(x) });
    }
    this.input.keyboard?.on('keydown-ESC', () => back.press());

    const layout = () => {
      const { width, height } = this.scale;
      const short = Math.min(width, height);
      const margin = Math.round(Phaser.Math.Clamp(short * 0.035, 10, 24));
      list.top = layoutHeader(this, back, tabs, changes) + margin * 0.6;
      topBg.clear().fillStyle(COLORS.background, 1).fillRect(0, 0, width, list.top);
      const fs = Math.round(Phaser.Math.Clamp(short * 0.04, 12, 17));
      const w = Math.min(width - margin * 2, 900);
      for (const it of list.items) {
        const row = it.obj as FormRow;
        it.h = row.spec.kind === 'info' ? row.infoHeight(w, fs) : Math.round(fs * 3.1);
        row.layout(w, it.h, fs).setX(width / 2);
      }
      list.measure(margin);
      void height;
    };
    layout();
    this.scale.on('resize', layout);
    this.events.once('shutdown', () => this.scale.off('resize', layout));
  }
}
