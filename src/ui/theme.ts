// Colores y medidas de la interfaz, todo en un solo sitio para poder cambiarlo fácilmente.

export const FONT_FAMILY = 'Poppins, sans-serif';

export const COLORS = {
  background: 0xf6f4ef, // fondo claro
  text: '#1f2430', // texto principal
  textSoft: '#7a7f8c', // texto secundario
  buttonFill: 0x1f2430, // botón principal
  buttonFillHover: 0x3a4050,
  buttonText: '#ffffff',
  secondaryFill: 0xe6e3dc, // botón secundario
  secondaryFillHover: 0xd8d4cb,
  secondaryText: '#1f2430',
  panel: 0xffffff, // tarjetas y paneles
  panelBorder: 0xe2ded6,
  accent: 0x1f2430, // marco de "tu criatura"
  rivalAccent: 0xe4572e, // marco de "rival"
  hpTrack: 0xe6e3dc, // fondo de la barra de vida
  battleTop: 0xf3f1ec, // degradado del fondo de combate (arriba)
  battleBottom: 0xdcdfe4, // (abajo)
  shadow: 0x1f2430,
};

// Nitidez del texto en pantallas de alta densidad (móviles, tablets).
export const TEXT_RESOLUTION = Math.min(window.devicePixelRatio || 1, 3);

// Los sprites de criatura miden esto; al ampliarlos se usa siempre un múltiplo entero.
export const SPRITE_SIZE = 128;
