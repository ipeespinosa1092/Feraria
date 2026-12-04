# Paso 1 — Cadena completa

## Objetivo
Demostrar desde el primer día que el juego se puede publicar: un proyecto vacío, guardado en GitHub y abierto desde el móvil con un enlace. Es aburrido a propósito. Si esto funciona, todo lo demás se publica igual.

## Qué hay que construir
1. Proyecto Phaser 4 + TypeScript + Vite en esta carpeta (`FERARIA\juego`). Conserva `CLAUDE.md` y la carpeta `docs`.
2. Pantalla de título:
   - El nombre "Feraria" grande, fuente Poppins, estilo moderno y minimalista (fondo claro, sin pixel art).
   - Un botón "Empezar" que lleva a una pantalla con el texto "Próximamente" y un botón para volver.
   - Se ve bien en móvil en vertical y en horizontal, en tablet y en PC (se adapta al tamaño de pantalla).
3. Git:
   - Crea el repositorio local, con un `.gitignore` que deje fuera `node_modules` y `dist`.
   - Configura mi nombre y correo de Git (te los diré cuando me los pidas).
   - Conéctalo al repositorio de GitHub que te daré y sube el código.
4. Publicación:
   - GitHub Actions que publique en GitHub Pages cada vez que se sube código.
   - Ajusta la ruta base de Vite para que funcione en la dirección de GitHub Pages.
   - Dime qué tengo que activar yo en la web de GitHub (Settings → Pages) y dónde.
5. Explícame:
   - Cómo arranco el juego en el PC para probarlo.
   - Cuál es el enlace público.
   - Qué archivos y carpetas se han creado, en una frase cada uno.

## Terminado cuando
- Abro el enlace público en mi móvil, veo la pantalla de título y el botón "Empezar" funciona.
- El código está en GitHub con al menos un commit.

## Fuera de este paso
Nada de mapa, combate, cartas, criaturas, guardado ni arte. Eso llega en los pasos siguientes.
