import { defineConfig } from 'vite';

// En GitHub Pages el juego vive en https://ipeespinosa1092.github.io/Feraria/
// así que la ruta base es /Feraria/. En el PC (npm run dev) se usa la raíz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/Feraria/' : '/',
  // Phaser ocupa ~1,4 MB por sí solo; es normal, no hace falta avisar.
  build: { chunkSizeWarningLimit: 2000 },
}));
