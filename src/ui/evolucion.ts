// Escena de evolución: las dos siluetas alternan cada vez más rápido, destello y la forma nueva a color.
// Un toque la salta. Con «reducir movimiento» activado en el dispositivo se pasa directamente al final.
import './evolucion.css';

const sprite = (id: string, part: string) => `<img alt="" class="${part}" src="assets/criaturas/${id}.png">`;

/** El escenario con las dos formas. `playEvolution` lo pone en marcha. */
export const evolutionStage = (from: string, to: string, color: string) =>
  `<button class="evolution" data-go="skip" data-stage="antes" aria-label="Saltar la animación" style="--type:${color}">
    <span class="halo"></span>${sprite(from, 'before')}${sprite(to, 'after')}<span class="flash"></span></button>`;

/** Termina cuando acaba la animación o cuando se salta (`signal`). */
export async function playEvolution(stage: HTMLElement, signal: AbortSignal): Promise<void> {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wait = (ms: number) => new Promise<void>(resolve => {
    if (signal.aborted) return resolve();
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
  });
  const phase = async (name: string, ms: number) => {
    if (signal.aborted) return;
    stage.dataset.stage = name;
    await wait(ms);
  };
  await phase('antes', 700);
  await phase('silueta', 750);
  for (let ms = 480; ms > 55 && !signal.aborted; ms *= 0.84) {
    stage.classList.toggle('changed');
    await wait(ms);
  }
  stage.classList.add('changed');
  await phase('destello', 420);
  await phase('despues', 1500);
}
