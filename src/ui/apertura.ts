// Apertura de un sobre: primero la rareza, luego el tipo y al final la carta completa.
// Un toque la salta. Con «reducir movimiento» activado en el dispositivo, la carta aparece directamente.
import './apertura.css';

/** Momento (ms) en que empieza cada fase. */
const STEPS = { tipo: 1100, giro: 2000, sombra: 2170, color: 2650, datos: 3000, fin: 3700 };
const LABELS: Record<string, string> = { comun:'Común', rara:'Rara', epica:'Épica', mitica:'Mítica', inicial:'Inicial', legendaria:'Legendaria' };

/** Anima las cartas ofrecidas (`.choice`) que ya están dibujadas en `dialog`. */
export function playOpening(dialog: HTMLElement): void {
  const choices = [...dialog.querySelectorAll<HTMLElement>('.choice')];
  if (!choices.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const extras: HTMLElement[] = [];
  const cards = choices.map(choice => {
    const card = choice.querySelector<HTMLElement>('.card')!;
    choice.dataset.rare = card.dataset.rarity;
    choice.style.setProperty('--type', card.style.getPropertyValue('--type'));
    const rays = document.createElement('span');
    rays.className = 'rays';
    choice.prepend(rays);
    const cover = document.createElement('span');
    cover.className = 'cover';
    const types = [...card.querySelectorAll('.face:not(.back) .identity img')].map(img => img.outerHTML).join('');
    cover.innerHTML = `<span class="cover-type">${types}</span><b>${LABELS[card.dataset.rarity!] ?? ''}</b>`;
    card.append(cover);
    extras.push(rays, cover);
    return card;
  });

  dialog.classList.add('opening');
  dialog.dataset.stage = 'rareza';
  const timers: number[] = [];
  const turns: Animation[] = [];
  const at = (ms: number, step: () => void) => timers.push(window.setTimeout(step, ms));
  const turn = (from: number, to: number, duration: number) => cards.forEach(card => turns.push(card.animate(
    [{ transform: `perspective(900px) rotateY(${from}deg)` }, { transform: `perspective(900px) rotateY(${to}deg)` }],
    { duration, easing: to ? 'ease-in' : 'ease-out', fill: to ? 'forwards' : 'none' })));

  function finish() {
    timers.forEach(clearTimeout);
    turns.forEach(a => a.cancel());
    extras.forEach(e => e.remove());
    dialog.classList.remove('opening');
    delete dialog.dataset.stage;
    dialog.classList.add('opened'); // las cartas ya están a la vista: no repite la entrada normal
  }
  // Mientras dura, cualquier toque solo salta la animación. Un instante después, un doble toque tampoco elige carta.
  function skip(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    if (!dialog.classList.contains('opening')) return;
    finish();
    window.setTimeout(() => dialog.removeEventListener('click', skip, true), 350);
  }
  dialog.addEventListener('click', skip, true);

  at(STEPS.tipo, () => { dialog.dataset.stage = 'tipo'; });
  at(STEPS.giro, () => turn(0, 90, STEPS.sombra - STEPS.giro));
  at(STEPS.sombra, () => {
    turns.splice(0).forEach(a => a.cancel());
    dialog.dataset.stage = 'sombra';
    turn(-90, 0, 260);
  });
  at(STEPS.color, () => { dialog.dataset.stage = 'color'; });
  at(STEPS.datos, () => { dialog.dataset.stage = 'datos'; });
  at(STEPS.fin, () => { finish(); dialog.removeEventListener('click', skip, true); });
}
