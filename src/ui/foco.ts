/** Mueve el foco al botón más cercano en la dirección de la flecha, según dónde está dibujado cada uno. */
export function moveFocus(root: ParentNode, key: string) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([tabindex="-1"])')].filter((b) => b.offsetParent);
  const now = document.activeElement as HTMLButtonElement;
  if (!buttons.includes(now)) return buttons[0]?.focus();
  const side = key === 'ArrowLeft' || key === 'ArrowRight';
  const sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  // Cada botón, visto desde el actual: `along`, cuánto avanza hacia la flecha; `gap`, cuánto se sale de su fila o columna.
  const span = (b: Element) => {
    const r = b.getBoundingClientRect();
    return side ? [r.left, r.right, r.top, r.bottom] : [r.top, r.bottom, r.left, r.right];
  };
  const a = span(now);
  const seen = buttons.filter((b) => b !== now).map((b) => {
    const s = span(b);
    return {
      b,
      along: sign * (s[0] + s[1] - a[0] - a[1]) / 2,
      gap: Math.max(0, s[2] - a[3], a[2] - s[3]),
      off: Math.abs(s[2] + s[3] - a[2] - a[3]) / 2,
    };
  });
  const score = (c: (typeof seen)[number]) => c.along + 3 * c.gap + 0.3 * c.off;
  const ahead = seen.filter((c) => c.along > 4 && (!side || c.gap < c.along / 2)).sort((x, y) => score(x) - score(y));
  // Al final de una fila se vuelve al otro extremo de la misma fila.
  const around = side ? seen.filter((c) => !c.gap && c.along < -4).sort((x, y) => x.along - y.along) : [];
  (ahead[0] ?? around[0])?.b.focus();
}
