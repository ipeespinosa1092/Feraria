# Feraria — instrucciones para Claude Code

Las reglas del juego están en docs/REGLAS.md. Léelo al empezar cada sesión. Si cambia una regla, actualízalo en el mismo commit.

Lee este archivo entero al empezar cada sesión.

Desde el 22-12-2026, por encargo de Felipe, **Claude Code se ocupa de todo Feraria, incluidos los mapas**. Puede modificar los archivos de cualquier área necesaria para el paso acordado, también los generadores, escenarios, recursos, documentos y conexiones entre mapa, combate, datos e interfaz. Queda sustituido el reparto del 19-12-2026. Codex deja de tener un área asignada.

Al empezar, lee también `AGENTS.md` entero, el traspaso actualizado al principio de `FERARIA_MASTER.md`, las últimas entradas de `CHANGELOG.md` y el brief que corresponda. Ejecuta `git status -sb` y `git log --oneline -15`. Conserva los cambios locales. Los pendientes del traspaso sirven para proponer el siguiente paso a Felipe. Espera su OK antes de programar.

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
- Al terminar un paso, arranca el juego, pruébalo y guarda los cambios en un commit local con mensaje en español. Solo si Felipe pide publicar y el paso está terminado, haz push y comprueba el enlace público.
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

## Carpetas
Este proyecto vive en `FERARIA\juego`. Las carpetas hermanas guardan el material original:
- `..\01_Referencias` — maquetas y referencias visuales (las 3 cartas definitivas en `cartas_definitivas`).
- `..\02_Criaturas` — una carpeta por criatura con su ilustración y su sprite originales.
- `..\03_Monstruos`, `..\04_Mapas_y_tilesets`, `..\05_Interfaz` — arte de monstruos, mapas e interfaz.
- `..\06_Copias_album` — exportaciones JSON del Criadero.
- `..\07_Capturas_y_pruebas`, `..\99_Archivo` — no las toques.

No modifiques ni borres nada fuera de `juego`. Si necesitas una imagen, cópiala o conviértela dentro de `juego\public\assets`.
