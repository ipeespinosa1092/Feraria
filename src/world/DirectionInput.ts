export type Dir = 'up' | 'down' | 'left' | 'right';

export const DIR_VECTORS: Record<Dir, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * Junta las direcciones que llegan de la cruceta táctil y del teclado.
 * Si hay varias pulsadas a la vez, manda la última que se pulsó.
 * Un toque muy rápido (pulsar y soltar antes de que el juego lo mire)
 * no se pierde: queda apuntado y da un paso igualmente.
 */
export class DirectionInput {
  private held = new Map<string, Dir>();
  private pending: Dir | null = null;

  /** `source` identifica quién pulsa (la cruceta, una tecla concreta…). */
  press(source: string, dir: Dir): void {
    this.held.delete(source);
    this.held.set(source, dir);
    this.pending = dir;
  }

  release(source: string): void {
    this.held.delete(source);
  }

  clear(): void {
    this.held.clear();
    this.pending = null;
  }

  /** Dirección que hay que usar ahora (o null si no se pulsa nada). */
  take(): Dir | null {
    let dir: Dir | null = null;
    for (const d of this.held.values()) dir = d;
    dir = dir ?? this.pending;
    this.pending = null;
    return dir;
  }
}
