// Colores y medidas de la interfaz, todo en un solo sitio para poder cambiarlo fácilmente.

export const FONT_FAMILY = 'Poppins, sans-serif';

export const COLORS = {
  background: 0xf6f4ef, // fondo claro
  text: '#1f2430', // texto principal
  textSoft: '#7a7f8c', // texto secundario
  buttonFill: 0x1f2430, // botón principal
  buttonFillHover: 0x3a4050,
  buttonText: '#ffffff',
};

// Nitidez del texto en pantallas de alta densidad (móviles, tablets).
export const TEXT_RESOLUTION = Math.min(window.devicePixelRatio || 1, 3);
