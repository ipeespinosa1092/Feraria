// Fondos de combate. Las imágenes las prepara  node tools/preparar-fondos.mjs  en public/assets/fondos/.
// `file` es el nombre del archivo (sin .png); `name` es como se ve en el juego.
// El orden de esta lista es el orden en la pantalla de selección.

export interface BattlebackData {
  id: string;
  file: string;
  name: string;
}

export const BATTLEBACKS: BattlebackData[] = [
  { id: 'trigo', file: 'Trigo', name: 'Trigal' },
  { id: 'bosque', file: 'Forest', name: 'Bosque' },
  { id: 'bosque-amarillo', file: 'BosqueAmarillo', name: 'Bosque otoñal' },
  { id: 'bosque-nieve', file: 'BosqueNieve', name: 'Bosque nevado' },
  { id: 'lago-amarillo', file: 'LagoAmarillo', name: 'Lago dorado' },
  { id: 'lago-rojo', file: 'LagoRojo', name: 'Lago rojo' },
  { id: 'playa', file: 'Playa', name: 'Playa' },
  { id: 'playa-noche', file: 'PlayaNoche', name: 'Playa de noche' },
  { id: 'cueva', file: 'Cueva', name: 'Cueva' },
  { id: 'mina', file: 'Mina', name: 'Mina' },
  { id: 'volcan', file: 'Volcan', name: 'Volcán' },
  { id: 'templo', file: 'Templo', name: 'Templo' },
  { id: 'justicia', file: 'Justicia', name: 'Sala de justicia' },
  { id: 'prision', file: 'Prision', name: 'Prisión' },
  { id: 'torre', file: 'Torre', name: 'Torre' },
  { id: 'torre-exterior', file: 'TorreExterior', name: 'Torre exterior' },
  { id: 'estelar', file: 'Estelar', name: 'Cielo estrellado' },
];

/** Orden de las miniaturas en public/assets/fondos/miniaturas.png (alfabético, como las crea la herramienta). */
export const THUMB_ORDER = [...BATTLEBACKS].map((b) => b.file).sort();
export const THUMB_SIZE = { w: 160, h: 120 };

/** Dónde están las dos "plataformas" claras dentro de la imagen (de 0 a 1). */
export const PLATFORM = {
  enemy: { x: 0.72, y: 0.5 },
  player: { x: 0.25, y: 0.86 },
};

export const DEFAULT_BATTLEBACK = 'trigo';

export function getBattleback(id: string | undefined): BattlebackData {
  return BATTLEBACKS.find((b) => b.id === id) ?? BATTLEBACKS[0];
}
