# Mapa 1 "Los trigales" — parte A (zonas y movimiento)

## Dónde está cada cosa
- `public/assets/mapa1/mapa1.json` — la cuadrícula de zonas, las 9 puertas y la zona inicial (Z1).
- `public/assets/mapa1/zonas/*.tmj` — las 10 zonas en formato Tiled (15×10 casillas de 32 px).
- `public/assets/mapa1/tilesets/` — los tilesets ya limpios y convertidos (+ su `.tsj` para Tiled).
- `recursos/originales/` — copia de los 15 originales de `TILESETS REFERENCIA` que usa el mapa 1.
- `recursos/vistas/` — una imagen de cada zona vista desde arriba.

## Capas de cada zona
| Capa | Para qué |
|---|---|
| `suelo` | hierba, caminos, agua, surcos |
| `decoracion`, `decoracion2` | trigo, vallas, árboles (parte baja), tinta… (`decoracion2` para lo que va encima de otra decoración) |
| `encima` | lo que tapa al jugador (copas de árboles, tejados) |
| `colisiones` | casillas rojas = no se puede pisar. En el juego no se ven |
| `objetos` | inicio, puertas, cartel, cofres, borrones, rival, Orden, alfa, Creddie, hoguera. Sus números (nivel, criaturas, recompensa…) están en las propiedades de cada objeto |

## Abrir una zona en Tiled
1. Instala Tiled (gratis) desde https://www.mapeditor.org → "Download".
2. En Tiled: **Archivo → Abrir** y elige `juego\public\assets\mapa1\zonas\z1.tmj` (o la que quieras).
3. Para ver los números de un objeto: capa `objetos` en el panel de la derecha → clic en el objeto → panel **Propiedades**.
4. Para pintar caminos, agua o flores con bordes automáticos: en el panel de tilesets elige `autotiles`, pestaña **Terrenos** y la brocha de terrenos.
5. Guarda con Ctrl+S. Las puertas solo funcionan donde las define `mapa1.json`, así que no las muevas de sitio.

## Scripts (no hace falta ejecutarlos salvo para rehacer cosas)
- `node tools/preparar-recursos.mjs` — copia los originales, limpia rellenos de color, convierte autotiles, hace la tinta, los marcadores y el fondo de combate.
- `node tools/generar-zonas.mjs` — crea las zonas que falten. **Con `--forzar` las rehace todas y borra los retoques hechos en Tiled.** Con `--vista` guarda las imágenes de `recursos/vistas`.
