# Feraria — instrucciones para Codex

Lee este archivo entero al empezar cada sesión. Vale para Codex y para cualquier otro agente de programación que trabaje en el proyecto (Claude Code sigue `CLAUDE.md`, que tiene las mismas reglas y remite aquí para el trabajo entre dos agentes).

## Qué leer al empezar
1. Este archivo.
2. `docs/REGLAS.md` — las reglas del juego (fuente única). Si cambia una regla, actualízalo en el mismo commit.
3. `FERARIA_MASTER.md` — el documento de traspaso: qué hay hecho y dónde está cada cosa (las reglas decididas están solo en `docs/REGLAS.md`). `docs/ALBUM_CRIATURAS.md` es el plan del álbum, solo de referencia.
4. Las últimas entradas de `CHANGELOG.md` y `git log --oneline -15`, para saber qué hizo el otro agente.
5. El brief del paso actual en `docs/`.

## Quién soy y cómo hablarme
- Soy Felipe. Soy principiante: no sé programar y no voy a leer el código.
- Háblame siempre en español y en lenguaje llano, sin jerga. Si usas un término técnico, explícalo en una frase.
- Antes de hacer algo, dime en 3-5 líneas qué vas a hacer. Al terminar, dime qué ha cambiado y cómo lo pruebo yo.
- Si necesitas que yo haga algo fuera de aquí (instalar algo, iniciar sesión, crear una cuenta, subir una imagen), dímelo paso a paso, con dónde hacer clic.
- Si algo falla, explícame qué ha pasado y qué opciones hay. No lo tapes.

## Qué es el juego
Juego personal de coleccionar criaturas, con combates por turnos estilo Pokémon, mapas con cruceta en pixel art y criaturas que se guardan como cartas en un álbum. Es para jugar mi hermano y yo en móvil y tablet desde el navegador. No es comercial.

## Cómo trabajamos
- El diseño se decide en el chat del proyecto, no aquí. Aquí se construye lo decidido.
- Cada paso tiene su brief en `docs/PASO_XX.md`. Haz solo lo que pide el paso actual. No adelantes trabajo de pasos futuros.
- Si un paso necesita una regla de diseño que no está en su brief (números, nombres, cómo funciona algo), **pregúntame en vez de inventarla**.
- Empieza cada paso con un plan corto y espera mi OK antes de programar.
- Antes de empezar cualquier paso, compara la fecha de `docs/REGLAS.md` con la del brief. Si el brief es más nuevo y habla de reglas que no están en `REGLAS.md`, para y pregúntame.
- Ningún documento del repositorio copia reglas decididas: todos remiten a `docs/REGLAS.md`.
- Al terminar un paso: arranca el juego, pruébalo tú, haz commit con un mensaje en español, sube los cambios (push) y comprueba que el enlace público funciona.
- Haz commits pequeños y frecuentes: cada vez que algo funcione. Son mi botón de deshacer.

## Tecnología (no cambiar sin preguntarme)
- Phaser 4 (la última versión 4.x estable) + TypeScript + Vite.
- Muchos ejemplos de internet son de Phaser 3. Si dudas de cómo se hace algo en Phaser 4, compruébalo en la documentación oficial (docs.phaser.io) antes de escribirlo.
- Mapas en formato Tiled (JSON), generados por ti.
- Guardado en el navegador (localStorage), con exportar e importar partida.
- Código en GitHub y publicado en GitHub Pages con GitHub Actions.
- No instales librerías extra sin decirme cuál y por qué.

## Reglas del código
- Pantalla táctil primero (móvil y tablet), pero también debe funcionar con teclado y ratón en PC.
- Los datos (criaturas, tipos, ataques, niveles) van en archivos de datos separados, no mezclados con la lógica de las pantallas, para poder ajustar números sin tocar el resto.
- Mientras no haya arte, usa formas y colores simples como sustitutos. No bloquees un paso por falta de arte.
- Estilo de interfaz: moderno y minimalista, fuente sans geométrica (Poppins). Pixel art solo para mapas y sprites de combate.

## Mapas (reglas para todos los mapas)
- **Piezas solo desde el catálogo comprobado.** Los objetos de varias casillas (árboles, rocas, gavillas, carros…) se sacan únicamente de `tools/data/piezas.mjs`. Si añades o cambias una pieza, ejecuta `node tools/catalogo-piezas.mjs`, mira su imagen en `recursos/piezas/` y no la uses hasta que pase sin piezas cortadas. Un borde marcado como `revisado` solo se acepta después de mirarlo a ojo, y siempre con el motivo escrito.
- **Nada se sobrescribe sin error.** Cada cosa que se pone en una zona aparta sus casillas (también las de suelo, como los surcos, y las de la capa `encima`). Si algo cae encima de otra cosa o de una casilla de puerta, el generador para con un error que dice zona, pieza y casilla. Se arregla moviendo cosas, nunca saltándose la comprobación. Las piezas no se salen del mapa, salvo los árboles del borde (`borde: true`).
- **Ningún objeto se puede pisar.** Cada pieza tiene una base sólida (`base` en el catálogo); lo que queda por encima de la base va en la capa `encima`, así el jugador pasa por detrás y nunca se ve encima del objeto. Solo las cosas planas (`plano: true`: flores pequeñas, matojos, surcos, lona) se pueden pisar. El generador lo comprueba y para si no se cumple.
- **Trigo = Trigo1 + Trigo2 en la casilla de encima.** Trigo1 (cuerpo) va en la casilla del trigo, con colisión; Trigo2 (espigas) va en la casilla de arriba: en `encima` si esa casilla no es trigo y en `decoracion2` si lo es. En el borde de abajo de un campo, Trigo1 se cambia por el "trigo borde" (sin la franja de tierra), que hace `tools/preparar-extras.mjs`.
- **Revisión visual de cada zona antes de dar nada por terminado.** Mira la vista ampliada con cuadrícula (`node tools/generar-zonas.mjs --vista` → `recursos/vistas/zN_rejilla.png`) y después cada zona dentro del juego (captura de pantalla). Comprueba: ningún árbol sin copa, ningún objeto partido o cortado en recto, todo el trigo con espigas, nada encima de otra cosa que no debería, ninguna puerta tapada y ningún relleno de color.
- Ojo: `node tools/generar-zonas.mjs --forzar` rehace todas las zonas y borra lo retocado a mano en Tiled.

## Trabajar dos agentes en el mismo proyecto (Claude Code y Codex)
- Hay una sola rama de trabajo: `main`. Antes de empezar, comprueba con `git status` que no hay cambios a medias de otro agente. Si los hay, no los toques ni los deshagas: avisa a Felipe.
- Un agente a la vez sobre los mismos archivos. Si Felipe os tiene trabajando a la vez, cada uno en archivos distintos.
- Haz `git pull` antes de empezar (si Felipe ha subido algo desde otro sitio) y no reescribas el historial (nada de `git push --force`, `git reset --hard` ni `rebase` de commits ya subidos).
- Cada cambio que hagas se apunta en `CHANGELOG.md` (arriba del todo, en el mismo commit), con la fecha, quién lo hizo (Claude o Codex) y qué cambia, en lenguaje llano.
- Si cambias algo que describe `FERARIA_MASTER.md` (una pantalla nueva, un archivo nuevo, una regla que pasa de «decidido» a «hecho»), actualízalo en el mismo commit.
- Mensajes de commit en español, cortos y que digan qué cambia para el jugador.

### Quién hace qué (decidido por Felipe el 19-12-2026)
- **Codex se encarga de los mapas.** Es suyo todo lo de los mapas: `tools/generar-zonas.mjs`, `tools/generate-map.mjs`, `tools/data/piezas.mjs`, `tools/catalogo-piezas.mjs`, `tools/preparar-recursos.mjs`, `tools/preparar-extras.mjs`, `tools/lib/autotile.mjs`, `tools/lib/piezas.mjs`, `public/assets/mapa1/`, `public/assets/mapas/`, `recursos/piezas/`, `recursos/vistas/`, los tilesets de `recursos/originales/`, `src/world/`, `src/scenes/ZoneScene.ts`, `src/scenes/ZoneHudScene.ts`, `src/scenes/WorldScene.ts`, `src/scenes/WorldHudScene.ts` y los briefs de mapas (`docs/MAPA1_*.md`).
- **Claude Code se encarga del resto** (combate, criaturas, ataques, datos, Enciclopedia, interfaz, cartas…) y no toca los archivos de mapas salvo que Felipe se lo pida.
- Lo compartido (`src/data/worldConfig.ts`, `src/main.ts`, `src/ui/`, `docs/REGLAS.md`, `FERARIA_MASTER.md`, `CHANGELOG.md`, `package.json`): se puede tocar, pero cambios pequeños, apuntados en `CHANGELOG.md` y sin romper lo del otro.
- Cuando un mapa necesite algo del otro lado (por ejemplo, empezar un combate al tocar un borrón), quien lo necesita lo pide a Felipe; no reescribe lo del otro por su cuenta.

## Comprobar antes de cada commit
- `npm.cmd run build` tiene que terminar sin errores (comprueba la tabla de ataques, TypeScript y compila).
- Si tocas el combate o los datos de criaturas/ataques: `node tools/run-sim.mjs` y mira que el equilibrio no se rompa.
- Si tocas mapas: las reglas de la sección Mapas.
- Arranca el juego (`npm.cmd run dev`, http://localhost:5173) y pruébalo en tamaño móvil horizontal y en PC.
- En el PC de Felipe, PowerShell bloquea `npm`: usa siempre `npm.cmd`. No hay Python ni `gh` instalados.

## Seguridad
- Nunca subas contraseñas, tokens, claves ni archivos `.env`. El proyecto no usa ninguno; si alguna vez hiciera falta, va fuera de Git.
- No publiques ni subas nada (push) si Felipe no lo ha pedido o si el paso no está terminado.

## Carpetas
Este proyecto vive en `FERARIA\juego`. Las carpetas hermanas guardan el material original:
- `..\01_Referencias` — maquetas y referencias visuales (las 3 cartas definitivas en `cartas_definitivas`).
- `..\02_Criaturas` — una carpeta por criatura con su ilustración y su sprite originales.
- `..\03_Monstruos`, `..\04_Mapas_y_tilesets`, `..\05_Interfaz` — arte de monstruos, mapas e interfaz.
- `..\06_Copias_album` — exportaciones JSON del Criadero.
- `..\07_Capturas_y_pruebas`, `..\99_Archivo` — no las toques.

No modifiques ni borres nada fuera de `juego`. Si necesitas una imagen, cópiala o conviértela dentro de `juego\public\assets`.
