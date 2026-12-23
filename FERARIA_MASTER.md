# FERARIA — Documento maestro de traspaso

Traspaso de Codex a Claude Code por encargo de Felipe, 22-12-2026. **Claude Code es responsable de todo Feraria, incluidos los mapas.**
Estado comprobado sobre el código local de `main` hasta `ae59aef`. La referencia técnica original es del 19-12-2026.
Para cambios posteriores, consultar `CHANGELOG.md` y el historial local.

> **Este documento describe lo que está HECHO y dónde está cada cosa. No copia reglas decididas:** las reglas del juego (hechas, decididas y pendientes) tienen una única fuente, **`docs/REGLAS.md`**. Si este documento y REGLAS.md no coinciden, manda REGLAS.md.
> El plan del álbum (líneas evolutivas, número de cartas) está en `docs/ALBUM_CRIATURAS.md` (solo referencia).
> Si algo no está ni aquí ni en `docs/REGLAS.md`, **no está decidido: pregunta a Felipe**.
> El código local indica qué funciona hoy. Los briefs antiguos y las notas históricas no sustituyen a las reglas actuales.

## Para retomar el proyecto el 22-12-2026

**Primera sesión de Claude Code.** Lee `CLAUDE.md`, `AGENTS.md`, `docs/REGLAS.md`, este documento y las últimas entradas de `CHANGELOG.md`. Revisa `git status -sb` y `git log --oneline -15`. Prueba la aventura, explica a Felipe lo encontrado en lenguaje sencillo y propón un paso corto. Espera su OK. La lista de pendientes orienta la conversación, no autoriza cambios de diseño.

**Copia de trabajo.** Abre la carpeta local `C:\Users\ipees\Desktop\FERARIA\juego`. Antes de guardar este traspaso había seis commits locales por delante de la referencia local de GitHub, desde `166b3e4` hasta `ae59aef`. El traspaso añade uno de documentación. No reemplaces la carpeta con una descarga de GitHub. Queda fuera del historial `recursos/vistas/equipo.html`, maqueta previa de tarjetas. Consérvala aparte del juego. Subir a main publica en Pages, solo si Felipe lo pide.

**Desde el 23-12-2026 (paso 5, publicado):** 144 ataques con usos por combate, menú de Equipo con Carta, Ataques y Mover, experiencia según el rival y evolución de Hopkit a Harrowhare. Detalle en `CHANGELOG.md`. 

**Desde el 23-12-2026 (paso 6, publicado):** rangos por especie, transformar cartas repetidas, las 36 habilidades en combate y carta full-art en rango S. Reglas en `docs/REGLAS.md`, sección 5. Comprobación: `node tools/run-sim.mjs comprobar-rangos`.

**Desde el 23-12-2026 (paso 7, terminado en el PC, sin publicar):** tokens, venta, tienda, medidor de la mítica, eventos y cura de estados. Números en `src/data/economia.ts`, pantallas en `src/ui/tienda.ts`, dibujo del mercader en `tools/preparar-mercader.mjs`. Comprobación: `node tools/run-sim.mjs comprobar-economia`.

### Qué puede probar Felipe ahora

- **Aventura local.** Desde el menú se puede elegir inicial, preparar equipo, explorar Los Trigales, recoger objetos, descansar, abrir sobres, combatir y terminar la vuelta. Continuar, reiniciar la vuelta y borrar la aventura para volver a la elección inicial son acciones distintas. No uses la partida personal para ensayar el borrado.
- **Exploración.** Flechas o WASD, Z para correr, C para actuar y X para pausa, con controles táctiles. El viajero lleva mochila y mechón blanco, respira en reposo. Hay 16 zonas, 18 conexiones y cierres por encuentros. El trigo animado ya está en el juego normal en Z1, Z2, Z3a, Z4, Z5c, Z5d, Z6 y Z7. En Z1 se mueven las puntas originales a ambos lados de la valla. Las demás usan grupos recortados de esa ilustración. Se respeta la preferencia del dispositivo de reducir el movimiento.
- **Encuentros.** Las ocho especies salvajes se sortean y quedan registradas. El contacto con una criatura inicia el combate. Con el rival y el soldado hay diálogo previo mediante acción. Se retiraron las manchas de tinta del diseño. Solo Creddie aparece sombreado. Los nombres internos antiguos se conservan por compatibilidad. El soldado de la Estirpe y el jefe son combates distintos. La liberación de Creddie, su incorporación posterior a los sobres y el cambio al entrenador de Fera ya funcionan.
- **Combate.** Mano y manga desde la izquierda, lanzamiento de la carta y aparición según el elemento. La versión con el viajero entero quedó descartada. Animaciones de reposo y ataque para quince criaturas en ambos lados. Fondo animado de Trigal, ataques en cuadrícula 2×2 con detalles del seleccionado, narración superpuesta, vida rival sin cifra y experiencia propia. Relevo manual tras derrota sin repetir la entrada del contrario. Avisos de experiencia, subida de nivel y elección de qué ataque olvidar o rechazar.
- **Colección.** Equipo de hasta seis con retratos cuadrados y líder primero, un 25 % mayor. Pausa con equipo, álbum, mochila y opciones. El álbum usa dos páginas de nueve huecos, con giro de hoja, cartas vistas en gris y huecos sin descubrir. Los bordes indican rareza. La apertura de sobres y las copias con valores individuales se integran en la aventura. El laboratorio de sobres del menú es independiente.
- **Recursos.** El extracto local del Criadero contiene 63 registros en `src/data/cartas.json`. Hay ilustraciones y sprites importados. Los registros del catálogo no equivalen a especies jugables. Antes de importar otra exportación, revisa identificadores, etapas y correspondencia con los dibujos. No hace falta pedir de nuevo los archivos que ya están aquí.

### Trabajo abierto por orden sugerido

1. **Validar dificultad antes de retocar valores.** Comparar la primera vuelta con las repeticiones, el nivel alcanzado al luchar contra casi todo y el coste del Alfa. La ampliación del equipo facilitó mucho el final. Ver la comparación reproducible en [MAPA1_RESULTADOS](docs/MAPA1_RESULTADOS.md). No se aumentó la dificultad después de esa prueba. Revisar también diferencias entre iniciales y jugar con cambios tácticos.
2. **Revisar el catálogo y lo provisional con Felipe.** Falta la épica en el conjunto actual del mapa 1. Confirmar pesos, medidor de mítica y protección de mala racha, venta de copias y economía. Revisar equipos, ataques por tipo, curva de experiencia, refuerzos, objetos y descanso antes del Alfa en `src/data/trigales.ts`, `src/data/encuentros.json`, `src/data/sobres.ts` y `src/world/partida.ts`. El entrenador usa el dibujo del rival y tiene nombre y equipo provisionales.
3. **Progresión pendiente.** Contrastar la selección inicial actual con el plan de liberaciones y la propuesta de Ferin en `docs/FERIN.md`. Reordenar familias del álbum según la planificación actual cuando se acuerde. Quedan el resto de evoluciones, tipos secundarios y discos. Consultar el estado de cada decisión en REGLAS antes de construirla.
4. **Persistencia y acabado.** Exportar e importar la aventura ya funciona (sección 11); falta probar el menú de compartir en los móviles y tabletas reales. Probar restauración tras cierres, partidas anteriores y cambios de versión, y revisar movimiento y rendimiento en los móviles y tabletas reales de Felipe. Quedan sonido y música. Los mapas posteriores y el arte pendiente de la Estirpe requieren su propio paso.

### Pruebas que permiten continuar sin perder la partida

En PowerShell usa `npm.cmd run dev` y la dirección que muestre Vite. El último servidor local usó `http://127.0.0.1:5180/`. Cambiar el navegador, el dominio o el puerto cambia el almacenamiento visible. Si parece faltar la partida, comprueba primero ese dato.

- En desarrollo, añade `?combate=paseo&zona=Z1` para el Sendero o `?combate=paseo&zona=Z2&seis=1` para el equipo completo. También existen `?combate=relevo`, `?combate=experiencia` y `?combate=cuatro&equipo=pyrewt`. Para ralentizar la entrada añade `&lento=1`. El modo `?dev=1` usa otro guardado persistente.
- Última revisión del juego en `ae59aef`. Compilación, simulación y pruebas de vuelta correctas. Se revisaron las 16 zonas en el navegador y se comprobaron 91 entradas y 120 accesos a objetos. Las vistas estáticas de Tiled no muestran el viento que añade `src/world/Wheat.ts`. Verificar también dentro del juego.
- Ejecutar `npm.cmd run build`, `node tools/run-sim.mjs`, `node tools/run-sim.mjs comprobar-vuelta` y `node tools/run-sim.mjs prueba-mapa`. Para mapas, seguir la revisión de AGENTS. No usar `--forzar` sobre zonas retocadas en Tiled.


---

## Índice
1. Qué es Feraria
2. Tecnología y herramientas
3. Estructura de carpetas
4. Archivos importantes, uno a uno
5. Pantallas y mecánicas implementadas
6. Sistema de combate (fórmulas, estadísticas, tipos, estados)
7. Criaturas, ataques, habilidades, evoluciones y rarezas
8. Cartas, colección y progresión
9. Mapas y estructura de partida (el "roguelike")
10. Economía, recompensas y desbloqueables
11. Guardado y persistencia
12. Dirección artística
13. Decisiones de diseño y sus motivos
14. Roadmap y pendientes
15. Bugs conocidos, limitaciones y contradicciones
16. Cómo ejecutar, probar y publicar
17. Contexto del proyecto y forma de trabajar
18. Lo que este documento NO sabe

---

## 1. Qué es Feraria

- Juego **personal y no comercial** de coleccionar criaturas, con combates por turnos estilo Pokémon, mapas en pixel art que se recorren con cruceta, y criaturas que se guardan como **cartas en un álbum**.
- Lo juegan **Felipe y su hermano**, en **móvil y tablet desde el navegador** (también funciona en PC con teclado y ratón). En móvil se juega **en horizontal** (en vertical sale el aviso «Gira el móvil»).
- Enlace público: **https://ipeespinosa1092.github.io/Feraria/**
- Felipe es principiante: **no programa ni lee código**. Todo se le explica en español llano.
- Objetivo de la partida: está en `docs/REGLAS.md` (12 mapas, equipo, sobres, iniciales corrompidos, álbum de ~309 cartas según `docs/ALBUM_CRIATURAS.md`).

**Estado actual.** Mapa 1 v2 jugable en local de principio a fin, con integraciones de la parte C. Ver el traspaso inicial para el alcance y las pruebas.

---

## 2. Tecnología y herramientas

| Pieza | Versión | Para qué |
|---|---|---|
| Phaser | 4.2.1 | Motor del juego (escenas, sprites, cámara, entrada táctil). Ojo: muchos ejemplos de internet son de Phaser 3; comprobar en docs.phaser.io. |
| TypeScript | 6.0.3 | Lenguaje de todo el código (`src/`, parte de `tools/`). |
| Vite | 8.4.1 | Servidor de desarrollo y empaquetado. |
| Node.js | 24 en GitHub Actions | Ejecuta las herramientas de `tools/` (scripts `.mjs`). |
| Tiled (formato JSON) | — | Formato de los mapas (`.tmj`, `.tsj`). Los mapas los **genera un script**, pero se pueden abrir y retocar en Tiled. |
| GitHub + GitHub Pages + GitHub Actions | — | Código en `https://github.com/ipeespinosa1092/Feraria`; cada push a `main` publica el juego. |
| localStorage del navegador | — | Guardado (de momento solo las ediciones de la Enciclopedia). |
| PowerShell | Windows | Dos herramientas de ilustraciones (`tools/*.ps1`). |

- **Sin librerías extra**: solo `phaser` como dependencia. Los lectores de PNG y GIF de `tools/lib/` están hechos a mano para no instalar nada. **No instales librerías sin preguntar a Felipe.**
- Fuente de la interfaz: **Poppins** (cargada en `index.html` desde Google Fonts).
- En el PC de Felipe: PowerShell bloquea `npm.ps1` → usar **`npm.cmd`**. No hay Python ni `gh` instalados.

---

## 3. Estructura de carpetas

```
FERARIA\                         ← carpeta madre (material original; NO se toca)
├── 00_LEEME
├── 01_Referencias\cartas_definitivas   maquetas (las 3 cartas definitivas)
├── 02_Criaturas\<Criatura>\     ilustración y sprite originales de cada criatura
├── 03_Monstruos, 04_Mapas_y_tilesets, 05_Interfaz, 06_Copias_album
├── 07_Capturas_y_pruebas, 99_Archivo   ← no tocar
└── juego\                       ← EL PROYECTO (repositorio Git)
    ├── CLAUDE.md                instrucciones para Claude Code
    ├── AGENTS.md                instrucciones comunes, también para Claude Code
    ├── FERARIA_MASTER.md        este documento
    ├── CHANGELOG.md             registro de cambios desde el 19-12-2026
    ├── index.html               página que carga el juego (fuente Poppins, aviso «Gira el móvil»)
    ├── package.json, package-lock.json, tsconfig.json, vite.config.ts
    ├── .github\workflows\deploy.yml   publicación automática en GitHub Pages
    ├── .claude\launch.json      cómo arranca el servidor de pruebas el panel de Claude
    ├── datos\                   TABLAS EDITABLES (CSV para Excel, separadas por «;»)
    ├── docs\                    reglas del juego y briefs de cada paso
    ├── src\                     código del juego
    │   ├── main.ts              arranque
    │   ├── battle\              lógica pura del combate
    │   ├── data\                datos y configuración (números ajustables)
    │   ├── scenes\              una pantalla por archivo
    │   ├── ui\                  piezas de interfaz reutilizables
    │   └── world\               lectura de mapas y control de dirección
    ├── public\assets\           lo que el juego carga (imágenes, mapas, animaciones)
    ├── recursos\                originales copiados, catálogo de piezas y vistas de zonas (no los carga el juego)
    ├── tools\                   scripts para preparar recursos, generar mapas, simular y comprobar
    ├── node_modules\            (instalado por npm; no va en Git ni en el ZIP)
    └── dist\                    (resultado de compilar; no va en Git ni en el ZIP)
```

Según el inventario del 19-12-2026, las carpetas hermanas estaban casi vacías salvo `02_Criaturas` (≈12 MB: Axozap, Bouldrino, Creddie, Cuprynx, Falkryo, Glidelon, Magmanis, Narvicle, Tigrit, Umbrake). **No se modifica ni borra nada fuera de `juego`**; si hace falta una imagen se copia o convierte dentro de `juego\public\assets`.

---

## 4. Archivos importantes, uno a uno

### 4.1 Raíz
- `index.html` — contenedor del juego, carga Poppins y muestra «Gira el móvil» en vertical.
- `vite.config.ts` — ruta base `/Feraria/` al compilar (GitHub Pages) y `/` en desarrollo.
- `package.json` — scripts: `dev`, `build` (primero comprueba la tabla de ataques, luego TypeScript, luego Vite), `comprobar`, `preview`.
- `.github/workflows/deploy.yml` — en cada push a `main`: `npm ci` → `npm run build` → publica `dist/` en Pages.

### 4.2 `datos/` (se editan sin tocar código)
| Archivo | Contenido |
|---|---|
| `ataques.csv` | Los **72 ataques** (6 por tipo). Columnas: clave, nombre, tipo, potencia, precisión, estado y su %, cambios de estadística, curar, drenar, rebote, ataca primero, crítico fácil, golpes, descripción. |
| `aprendizaje.csv` | Qué ataque aprende cada criatura y a qué nivel (90 filas). Nivel 5 = ataques iniciales. |
| `discos.csv` | **24 discos** de ataque (D01…D24). |
| `discos_por_criatura.csv` | Tipos de disco que puede usar cada criatura además del suyo. |
| `habilidades.csv` | **36 habilidades** (clave, nombre, descripción). |
| `habilidades_por_criatura.csv` | Habilidad de cada criatura en los rangos C, B, A y S. |
| `cambios.json` | Cambios hechos desde la Enciclopedia que ya valen para todos (ahora vacío: `{}`). |
| `COMO_EDITAR_ATAQUES.md` | Guía para Felipe de cómo editar estas tablas (Excel → «CSV UTF-8»). |

Si una tabla está mal escrita, el juego **no arranca / no se publica** y dice tabla, fila y qué arreglar.

### 4.3 `src/data/` (datos y configuración)
| Archivo | Función |
|---|---|
| `creatures.ts` | Las 9 criaturas jugables: id, nombre, tipo, rol, estadísticas base. `STAT_TOTAL = 225`. |
| `types.ts` | Los 12 tipos, sus colores y la tabla de eficacias (`BEATS`, `RESISTED_BY_ATTACKER`). |
| `battleConfig.ts` | **Todos los números del combate** (fórmula de daño, PS, efectos, estados), aspecto de la pantalla de combate y textos de los mensajes. |
| `moves.ts` / `movesCsv.ts` | Lee `ataques.csv` y define qué significa cada dato de un ataque. |
| `learnsets.ts` | Lee aprendizaje y discos; reglas de aprendizaje (`LEARN_RULES`). |
| `abilities.ts` | Lee habilidades; rangos D-C-B-A-S. |
| `individuals.ts` | Valores individuales (IV) 1-10, +3 % por punto. |
| `rating.ts` | Números y cálculo del Rating de la carta. |
| `edits.ts` | Sistema de ediciones de la Enciclopedia (capas tablas → cambios.json → localStorage). |
| `battlebacks.ts` | Los 17 fondos de combate y dónde se apoyan las criaturas. |
| `moveAnims.ts` | Qué animación usa cada ataque. |
| `worldConfig.ts` | Números del movimiento por el mapa (velocidad, casillas, zoom) y lista de mapas. |

### 4.4 `src/battle/Battle.ts`
Lógica pura del combate (sin pantallas): crear luchador, calcular daño, orden de turno, elección de ataque de la rival, estados, efectos. La usan la pantalla de combate y el simulador.

### 4.5 `src/scenes/` (pantallas)
| Pantalla | Qué hace |
|---|---|
| `TitleScene` | Título «Feraria» y botón Empezar (Enter/Espacio también). |
| `MapMenuScene` | Pantalla principal (`src/ui/inicio.ts`): seguir jugando, Tienda, Álbum, Enciclopedia y Opciones. Las pruebas están en Opciones → Zona de pruebas. |
| `SelectScene` | Selección de prueba: tu criatura, la rival (botón «Aleatoria», que también sortea el fondo) y el fondo de combate. |
| `BattleScene` | Combate de prueba y de aventura, presentación de carta, turnos, experiencia, relevos y decisiones de aprendizaje. |
| `ResultScene` | «¡Has ganado!» / «Has perdido» y volver. |
| `DexScene`, `MovesScene`, `AbilitiesScene` | Enciclopedia: pestañas Criaturas, Ataques y Habilidades. |
| `FormScene`, `PickerScene` | Pantallas de editar y de elegir de la Enciclopedia. |
| `WorldScene` + `WorldHudScene` | Mapa de prueba del paso 3 (un solo mapa grande con cámara que sigue). |
| `ZoneScene` + `ZoneHudScene` | Mapa 1 por zonas: movimiento, puertas, objetos que se pueden mirar, cruceta, botón de acción, minimapa y modo desarrollo. |

### 4.6 `src/ui/` y `src/world/`
La prueba de sobres y álbum se abre desde MapMenuScene con `src/ui/album.ts` y `album.css`. Usa `src/data/cartas.json` (extracto del Criadero, con los nombres de archivo de las ilustraciones) y `src/data/sobres.ts`. La colección local `feraria.sobres.prueba.v1` se guarda aparte. No está conectada con hogueras, equipo, ventas ni cofres. `face` dibuja la carta (estadísticas delante, ataques detrás) y `flip` la gira. La animación de los sobres, compartida con la aventura, está en `src/ui/apertura.ts` y `apertura.css`; los tiempos, en `STEPS`. El resto aparece por definir.

`Button`, `pressable` (efecto de pulsar), `DPad` (cruceta táctil), `HpPanel`, `MoveButton`, `TypeChip` (iconos de tipo), `ScrollList`, `BattleAnims` (reproductor de animaciones), `Trigal` (viento y polen), `Impactos` (golpes y efectos de ataque), `battlebackImages`, `creatureSprites`, `dexParts`, `editForms`, `formParts`, `theme` (colores y medidas). `world/DirectionInput` junta cruceta y teclado; `world/zoneMap` lee el archivo de mapa por zonas.

### 4.7 `tools/` (se ejecutan con Node desde la carpeta `juego`)
| Script | Para qué |
|---|---|
| `run-sim.mjs` | Ejecuta un `.ts` de tools a través de Vite (sin instalar nada). Sin argumento → `simulate.ts`. |
| `prueba-mapa.ts` | Comprobaciones de accesos, sobres y equilibrio. Informe en `docs/MAPA1_PRUEBAS.md`. |
| `primera-victoria.ts` / `jugador.ts` | Partidas desde cero: intentos hasta liberar a Creddie y revanchas. Admite probar ajustes de rivales sin tocar el juego. |
| `comprobar-copia.ts` | Comprueba que las copias de seguridad conservan la partida y que se rechazan los archivos dañados. |
| `simulate.ts` | Simulador de equilibrio: miles de combates, turnos medios y % de victorias. |
| `comprobar-ataques.ts` | Valida `ataques.csv` (se ejecuta solo antes de cada build). |
| `generate-map.mjs` | Arte provisional y mapa de prueba del paso 3. |
| `preparar-sendero.mjs` | Convierte el arte de `recursos/originales/sendero/` en las piezas de Z1 y el protagonista viajero del mapa 1. Cada dirección tiene tres poses de marcha y ocho de respiración. Para rehacer solo la muestra tras revisar el catálogo, usar `node tools/generar-zonas.mjs --sendero --forzar --vista`. |
| `preparar-trigales.mjs` | Crea el atlas de objetos para las otras 15 zonas con `campo.png` y `granja.png`. Ejecutar después de preparar el Sendero y antes de revisar el catálogo y generar zonas. [Galería](recursos/vistas/trigales.md). |
| `lib/paisaje.mjs` | El generador usa `suelos.png` para componer los caminos, el agua y los campos en coordenadas continuas. Cada zona desde Z2 tiene una imagen `tilesets/suelo_z*.png` que se guarda junto con el mapa. |
| `generar-zonas.mjs` | Genera las 16 zonas del mapa 1 y `mapa1.json`. `--forzar` las rehace (borra retoques en Tiled); `--vista` guarda las vistas en `recursos/vistas/`. |
| `data/piezas.mjs` | **Catálogo comprobado** de piezas de varias casillas (árboles, rocas, gavillas…). |
| `catalogo-piezas.mjs` | Dibuja cada pieza en `recursos/piezas/` y comprueba que no esté cortada. |
| `preparar-recursos.mjs` | Copia originales, limpia rellenos, convierte autotiles, tinta, marcadores, fondo. |
| `preparar-extras.mjs` | Piezas derivadas (p. ej. «trigo borde»). |
| `preparar-fondos.mjs` | Prepara los 17 fondos de combate (y sus fotogramas si son animados). |
| `preparar-animaciones.ts` | Prepara las hojas de animaciones de combate. |
| `preparar-iconos-tipos.mjs` | Recorta los 12 iconos de tipo. |
| `importar-album.mjs` | Importa sprites exportados desde el «Criadero» (artefacto de Felipe). |
| `importar-ilustraciones.ps1`, `preparar-ilustraciones.ps1` | Reducen ilustraciones a 512 px y las ponen en `public/assets/ilustraciones/`. |
| `lib/png.mjs`, `lib/gif.mjs`, `lib/autotile.mjs`, `lib/piezas.mjs` | Utilidades sin librerías. |

### 4.8 `public/assets/`
`criaturas/` (sprites 128 px de 12 especies), `ilustraciones/` (63, galería en `recursos/vistas/ilustraciones.html`), `fondos/` (17 fondos + miniaturas), `animaciones/` (hojas + `anim.json`), `tipos/` (12 iconos), `mapa1/` (mapa, 16 zonas `.tmj`, tilesets, personajes, combate), `mapas/` y `personajes/` (mapa de prueba y protagonista provisionales).

### 4.9 `recursos/`
`originales/` (copias de tilesets, autotiles, battlebacks, animaciones, cofres e iconos que se usan), `piezas/` (imagen de cada pieza del catálogo), `vistas/` (cada zona vista desde arriba, con y sin cuadrícula). El juego no los carga; son la materia prima y la revisión visual.

---

## 5. Pantallas y mecánicas implementadas [hecho]

Flujo: **Título → Menú de mapas →** {Mapa 1 · Mapa de prueba · Combate de prueba · Enciclopedia}.

1. **Combate de prueba**: eliges tu criatura, la rival (o «Aleatoria») y el fondo; combate 1 contra 1 a nivel 5; pantalla de resultado; volver. No hay equipo, experiencia ni guardado.
2. **Mapa de prueba** (paso 3): mapa de 30×28 casillas de 16 px con arte provisional; movimiento por casillas en 4 direcciones; cruceta táctil (solo en pantallas táctiles) y flechas/WASD; obstáculos; casilla de salida con cartel «Fin del mapa de prueba».
3. **Mapa 1 «Los trigales»**. Aventura local jugable de 16 zonas. La selección de mapa permite continuar, reiniciar vuelta o empezar de cero. El modo de desarrollo con ?dev=1 tiene su propia partida.
4. **Enciclopedia editable**: ver y editar criaturas (estadísticas, habilidades por rango, tipos de disco, ataques por nivel), ataques (nombre, tipo, potencia, precisión, descripción, efectos) y habilidades. Lo editado se guarda en ese aparato y se usa al momento, también en combate; las filas cambiadas llevan marca naranja. Botón **Cambios → «Copiar cambios para Claude»** genera un texto (prefijo `FERARIA-CAMBIOS`) que el agente pega en `datos/cambios.json` para que valga para todos. La Enciclopedia avisa si una criatura no suma 225.
5. **Animaciones de combate**: lanzamiento de carta en la apertura y entrada individual en los relevos, respiración, embestida, temblor y parpadeo al recibir, KO hundiéndose; una animación por cada uno de los 72 ataques y para los efectos; 17 fondos (los animados, animados).

---

## 6. Sistema de combate

Todos los números están en `src/data/battleConfig.ts`; la lógica en `src/battle/Battle.ts`.

### 6.1 Estructura [hecho]
- Uno contra uno, por turnos. Las dos criaturas a **nivel 5** (combate de prueba).
- Cada criatura lleva hasta **4 ataques**: los **4 últimos aprendidos** hasta su nivel según `aprendizaje.csv`. Ojo: a nivel 5 la mayoría solo sabe 2.
- **Orden**: primero los ataques con «ataca primero»; después la de más Velocidad (ya con escalones y parálisis); empate → al azar. Si la primera deja KO a la otra, la segunda no ataca.
- **Precisión**: cada ataque puede fallar (tirada contra su % de precisión).
- **IA de la rival**: elige un ataque al azar entre los útiles (descarta curarse con vida llena, provocar estado a quien ya tiene uno, subir/bajar una estadística que ya está en el tope).
- Final de turno: daño de quemado y veneno.

### 6.2 Fórmulas [hecho]
```
PS máximos = floor( VidaBase × IV_vida × 2 × nivel / 100 + nivel + 20 )
Daño = floor( ((2 × nivel / 5 + 2) × potencia × Ataque / Defensa / 50 + 3)
              × STAB × eficacia × crítico × aleatorio )        mínimo 1
  STAB       ×1,2 si el ataque es del tipo principal del atacante
  eficacia   ×1,5 muy eficaz · ×0,5 no muy eficaz · ×1 neutro
  crítico    ×1,5 (probabilidad 1/16; ataques de «crítico fácil» 1/4)
  aleatorio  entre 0,85 y 1,00
Estadística efectiva = base × (1 + IV × 3 %) × escalón  (× 0,75 Ataque si quemado, × 0,5 Velocidad si paralizado)
```
- `hpAdd` era 10 y `flatAdd` era 2 en el brief del paso 2; se subieron a 20 y 3 en el ajuste de equilibrio (objetivo: combates de 3 a 6 turnos).
- **Escalones** de −3 a +3: multiplicadores 0,3 · 0,44 · 0,67 · 1 · 1,5 · 2,25 · 3,375. Vuelven a 0 en cada combate.

### 6.3 Efectos de los ataques [hecho]
Curar (½ de la vida máxima) · Drenar (recupera ½ del daño hecho) · Rebote (quien ataca recibe ¼ del daño que hace) · Ataca primero · Crítico fácil · Varios golpes (de 2 a 5) · Subir/bajar Ataque, Defensa o Velocidad (con probabilidad opcional) · Provocar estado (con probabilidad).

### 6.4 Estados alterados [hecho]
Solo uno a la vez.
| Estado | Efecto |
|---|---|
| Quemado | pierde 1/12 de la vida máxima por turno y pega un 25 % menos |
| Envenenado | pierde 1/8 por turno |
| Paralizado | mitad de Velocidad y 1 de cada 4 turnos no se mueve |
| Dormido | de 1 a 3 turnos sin actuar |

### 6.5 Tipos [hecho]
12 tipos: Ignis, Aqua, Natura, Terra, Ventus, Glacies, Fulgur, Machina, Fortis, Umbra, Lux, Fera. `src/data/types.ts` tiene la tabla aprobada el 08-12-2026 (desde el 19-12-2026, igual que `docs/REGLAS.md` sección 3). Hoy cada criatura tiene un solo tipo y `Battle.ts` solo mira el tipo principal. **La tabla y lo decidido sobre el tipo secundario: `docs/REGLAS.md` sección 3.**

### 6.6 Lo que aún no está en el combate
Ya funcionan los relevos tras derrota y la experiencia. Sigue pendiente el tipo secundario. Ver `docs/REGLAS.md`.

### 6.7 Equilibrio (simulador, 19-12-2026, con la tabla de tipos aprobada)
`node tools/run-sim.mjs`: combates de 4,4 turnos de media (92 % entre 3 y 6). Victorias de cada criatura contra todas: Bouldrino 60 %, Tigrit 60 %, Falkryo 58 %, Umbrake 54 %, Glidelon 48 %, Magmanis 47 %, Axozap 46 %, Creddie 44 %, Cuprynx 33 %. (Con la tabla anterior: Tigrit 68 %, Bouldrino 60 %, Umbrake 56 %, Glidelon 53 %, Falkryo 50 %, Axozap 46 %, Creddie 44 %, Magmanis 40 %, Cuprynx 33 %. En el commit `111ca01` todas estaban entre 47 % y 55 %.)

## 7. Criaturas, ataques, habilidades, evoluciones y rarezas

### 7.1 Catálogo del combate de prueba — estadísticas provisionales. La aventura añade especies de src/data/trigales.ts
| Criatura | Tipo | Rol | Vida | Ataque | Defensa | Velocidad |
|---|---|---|---|---|---|---|
| Creddie | Fera | Equilibrado | 57 | 56 | 56 | 56 |
| Falkryo | Ventus | Atacante | 50 | 70 | 40 | 65 |
| Glidelon | Natura | Equilibrado | 57 | 56 | 56 | 56 |
| Bouldrino | Terra | Defensivo | 65 | 45 | 75 | 40 |
| Axozap | Aqua | Equilibrado | 57 | 56 | 56 | 56 |
| Cuprynx | Fulgur | Atacante | 50 | 70 | 40 | 65 |
| Umbrake | Umbra | Atacante | 50 | 70 | 40 | 65 |
| Tigrit | Fortis | Atacante | 50 | 70 | 40 | 65 |
| Magmanis | Ignis | Defensivo | 65 | 45 | 75 | 40 |

En la aventura Pyrewt ya usa su arte y reutiliza los datos de Magmanis mediante `species` en `src/world/partida.ts`. El ZIP del Criadero se cruzó con el JSON por identificador y etapa. Los dos registros `nueva-criatura` se guardan como `tidlet-etapa-2.png` y `tidlet-etapa-3.png` siguiendo `indice.csv`. Infernewt tiene ilustración pero falta su sprite en el JSON. Hay sprite e ilustración de **Narvicle, Tapirivet y Lumicub** en `public/assets/` (importados del Criadero), pero **no son jugables** (no están en `creatures.ts`).

### 7.2 Iniciales y corrompidos
[hecho] Solo existen como criaturas sueltas del combate de prueba. Quiénes son, sus 3 etapas y el cambio Magmanis → Pyrewt: `docs/REGLAS.md` sección 11 y `docs/ALBUM_CRIATURAS.md`.

### 7.3 Ataques [hecho]
72 ataques, 6 por tipo, en `datos/ataques.csv`. Aprendizaje por nivel (10 ataques hasta nivel 30, empiezan con 2) y 24 discos; los discos de tipo Fera los puede usar cualquiera. En partida todavía no se aprenden ataques ni se usan discos (solo se ven en la Enciclopedia). Lo decidido: `docs/REGLAS.md` sección 4.

### 7.4 Habilidades [hecho]
36 habilidades (`datos/habilidades.csv`). Cada especie tiene una en los rangos C, B, A y S, en D ninguna (`datos/habilidades_por_criatura.csv`; también se ven en la Enciclopedia). Funcionan en combate desde el 23-12-2026. Cómo se aplican, en `docs/REGLAS.md` sección 5.

### 7.5 Valores individuales (IV) [hecho]
Las copias de la aventura conservan sus valores individuales. Las pruebas aisladas pueden sortear otros. Ver `src/data/individuals.ts` y `src/data/sobres.ts`.

### 7.6 Evoluciones
Hay arte y registros de etapas superiores en el catálogo. Falta integrar la evolución jugable en la aventura. Ver `docs/REGLAS.md` y `docs/ALBUM_CRIATURAS.md`.

### 7.7 Rareza y shiny
La rareza se usa en los sorteos y bordes. Las copias incluyen el campo shiny. Consultar `src/data/sobres.ts` y `docs/REGLAS.md` para comprobar el alcance.

## 8. Cartas, colección y progresión
El álbum, las cartas individuales, las copias y los sobres funcionan en la aventura. Para el alcance pendiente consulta el traspaso inicial y `docs/REGLAS.md`.
- El «Criadero» es un artefacto aparte de Felipe donde se diseñan las criaturas y el álbum (también calcula los sobres de cada mapa). Exporta JSON (`..\06_Copias_album`) que `tools/importar-album.mjs` importa. Referencia visual de las cartas: `..\01_Referencias\cartas_definitivas`.

---


## 9. Mapas y estructura de partida (el "roguelike")

### 9.1 Estructura de partida
El recorrido jugable se gestiona en `src/world/partida.ts`. Incluye equipo, encuentros, recompensas, hogueras, derrota y reinicio.

### 9.2 Mapa 1 «Los Trigales» — aventura local

Las 16 zonas, sus posiciones y las 18 conexiones están en public/assets/mapa1/mapa1.json. El generador comprueba las rutas con cada cierre por separado y los giros entre puertas. Hay un aviso al entrar desde el Corral al Pastizal del alfa. Los cierres dependen de los encuentros obligatorios. El minimapa muestra las zonas conocidas y el menú Dev permite saltar a cualquiera.

Capas de cada zona: `suelo`, `decoracion`, `decoracion2`, `encima` (tapa al jugador), `colisiones` (invisible), `objetos` (inicio, puertas, cartel, cofres, borrones, rival, Estirpe, alfa, Creddie, hoguera, con sus números en las propiedades de Tiled).

### 9.3 Mapa 1 v2 — integraciones de la parte C en pruebas
La parte C conecta ZoneScene y ZoneHudScene con BattleScene y MapMenuScene. La aventura está en src/world/partida.ts, el guardado en src/world/guardado.ts y los menús en src/ui/aventura.ts y aventura.css. El álbum de campaña usa src/ui/album.ts. El giro de las hojas y sus sombras se comparten con el álbum de prueba en src/ui/album.ts y src/ui/album.css. Los gráficos de las criaturas del mapa se preparan con tools/preparar-trigales.mjs y tools/data/sombras.mjs a partir de src/data/encuentros.json. Regenerar el atlas al cambiar las especies. src/ui/estirpe.ts prepara la sombra de Creddie en combate. Los identificadores internos antiguos se conservan para las partidas guardadas. Tras la primera victoria (`wins`), `finalBoss` en partida.ts cambia a Creddie por el entrenador de Fera, definido en src/data/trigales.ts.

Datos de prueba en src/data/trigales.ts. Pruebas automáticas en tools/comprobar-vuelta.ts y tools/vueltas.ts, ejecutables con tools/run-sim.mjs. Ver docs/MAPA1_RESULTADOS.md. La economía y los eventos están en `src/data/economia.ts`.

### 9.4 Paso 4 — referencia histórica
El brief `docs/PASO_04.md` describe un prototipo anterior. Los encuentros y la experiencia ya se integraron en Los Trigales. No recuperar los borrones de tinta.

### 9.5 Reglas obligatorias para construir mapas
Claude Code mantiene también los mapas, el generador y la integración con combate y guardado.
Están en `CLAUDE.md` / `AGENTS.md` (sección Mapas): piezas solo del catálogo comprobado; nada se sobrescribe sin error; ningún objeto se puede pisar (base sólida + capa `encima`); trigo = Trigo1 + Trigo2 en la casilla de encima; revisión visual de cada zona (vista con cuadrícula y captura en el juego) antes de dar nada por terminado.

---

## 10. Economía, recompensas y desbloqueables
Ya se entregan sobres y recompensas. Tienda, venta y medidor funcionan desde el 23-12-2026. Ver `docs/REGLAS.md`.

---


## 11. Guardado y persistencia

- [hecho] Se guardan en el navegador (`localStorage`, clave **`feraria-ediciones`**) los cambios hechos desde la Enciclopedia. Se exportan como texto con «Copiar cambios para Claude» y se hacen fijos en `datos/cambios.json`.
- Guardado local de la aventura en feraria.mapa1.v1 y feraria.mapa1.v1.dev. La pantalla «Copia de seguridad» (`backupPanel` en src/ui/aventura.ts, desde Mapas y desde Pausa → Opciones) crea un .txt y lo carga. src/world/copia.ts escribe y comprueba la copia, con número de versión: si cambia la forma del guardado, subir `copyVersion` y convertir las antiguas. Al cargar, la partida anterior se aparta en la misma clave terminada en `.anterior`.

---


## 12. Dirección artística

- **Interfaz**: moderna y minimalista, fondo claro, fuente sans geométrica **Poppins**, botones redondeados. Colores en `src/ui/theme.ts`; colores de tipo sacados de los iconos.
- **Pixel art solo** para mapas y sprites de combate, siempre escalado sin difuminar (vecino más próximo) y a múltiplos enteros.
- **Equipo y presentación de combate**. El panel de retratos de src/ui/aventura.ts destaca al líder. src/ui/CardEntrance.ts anima la mano y la carta en primera persona. En desarrollo, `?combate=paseo&zona=Z2&seis=1` permite probar el equipo completo. src/world/Wheat.ts anima el trigo del mapa 1 a partir del dibujo del Sendero y mantiene las raíces fijas. La variable SQUAD de tools/vueltas.ts permite comparar recorridos con cinco y seis compañeros.
- **Pausa y encuentros**. ZoneHudScene y ZoneScene gestionan los controles de exploración. pausePanel en src/ui/aventura.ts da acceso al equipo, el álbum, la mochila y las opciones. partida.ts guarda las especies sorteadas en wildIds. tools/preparar-trigales.mjs genera criaturas.png (salvajes en el orden de src/data/sobres.ts, Creddie en sombra y el Alfa) a partir de las ilustraciones, con tools/lib/criaturas-mapa.mjs. Imita el estilo del viajero: píxel, contorno negro y pocos tonos. Los cierres de los caminos salen de tools/lib/barrera.mjs. Regenerar si cambia el catálogo del mapa o una ilustración. Ver docs/REGLAS.md.
- **Pruebas de aventura**. En desarrollo, abre `?combate=paseo`, `?combate=experiencia` o `?combate=relevo` para probar las elecciones con un equipo temporal sin guardar. BattleScene presenta los avisos, HpPanel anima la experiencia y src/ui/aventura.ts muestra los selectores. tools/simular-turno.ts toma las decisiones para las simulaciones. El álbum y los sobres comparten los bordes de src/ui/album.css. Ver `docs/REGLAS.md`.
- **Combate**. El Trigal usa `public/assets/fondos/TrigalMolino.png` con espigas animadas. Los demás fondos conservan sus imágenes y proporciones. BattleScene coloca los paneles y la narración sobre el escenario completo. En desarrollo, TitleScene admite ?combate=dos, ?combate=tres y ?combate=cuatro sin cargar la aventura. Se puede añadir &equipo=falkryo&rival=creddie&color=1 para ver a ambos en color. src/ui/CreatureMotion.ts controla el reposo y los ataques de ambos lados. node tools/animar-trigales.mjs genera las tiras de las 15 especies en public/assets/animaciones/ e incluye tools/animar-pyrewt.mjs. src/ui/estirpe.ts conserva los fotogramas en sombra. BattleScene precarga los equipos del encuentro y cambia solo la criatura que entra en cada relevo, sin reiniciar la escena. MoveButton ajusta los nombres de ataque en grupo. BattleScene mide la silueta visible de cada criatura para situar los efectos de combate. Ver `docs/REGLAS.md`, sección 3.
- **Mapas**: tilesets y autotiles en estilo RPG Maker XP (casillas de 32 px en el mapa 1), ambientación de granja y trigales; la amenaza es la **tinta** (los «borrones»), que aumenta hacia el final del mapa. El nombre del equipo malvado está en revisión (ver `docs/REGLAS.md` sección 14).
- **Monstruos** (paso 4): borrones de tinta teñidos del color de su tipo, hechos por código mientras no haya arte.
- Mientras no haya arte, formas y colores simples; **no bloquear un paso por falta de arte**. No descargar arte de internet por cuenta propia.
- Iconos de tipo: hoja de 4×3 círculos hecha con ChatGPT (`recursos/originales/Interfaz/iconos_tipos.png`).
- Reglas del brief: nada de la carpeta «Front», ni Pokémon, ni personajes del fangame en el repositorio. Pantalla de créditos con los recursos gráficos usados: pedida en `docs/MAPA1_V2.md` parte C, disponible al terminar una vuelta.
- Referencias: `..\01_Referencias` (maquetas y las 3 cartas definitivas), `..\02_Criaturas` (originales), el artefacto «Criadero».

---

## 13. Decisiones de diseño y sus motivos

| Decisión | Motivo |
|---|---|
| Paso 1 fue solo publicar una pantalla vacía | Demostrar desde el primer día que todo se puede publicar en el móvil. |
| El combate se hizo antes que el mapa | «Es el corazón del juego: si no divierte, lo demás no lo arregla.» |
| Todos los números en archivos de datos o tablas CSV | Ajustar sin tocar la lógica; Felipe puede editar con Excel o desde el juego. |
| Enciclopedia editable + «Copiar cambios para Claude» | Felipe ajusta jugando sin abrir archivos; el agente lo hace fijo para todos. |
| La tabla de ataques se valida antes de publicar | El juego nunca se publica roto por una tabla mal escrita. |
| Todas las criaturas suman 225, repartidas por rol | Equilibrio justo mientras se prueba el combate. |
| `hpAdd` 10→20 y `flatAdd` 2→3 | Que los combates sin ventaja duren 3-6 turnos. |
| Se juega en horizontal en móvil | Decidido en el commit `6887ae2` (en vertical sale «Gira el móvil»); el brief del paso 3 ya avisaba de que en vertical se ve poco mapa. Motivo exacto no anotado. |
| Mapa por zonas de una pantalla | Ver toda la zona sin cámara; laberinto de zonas obligatorias y opcionales. |
| Catálogo de piezas comprobado y mapa de ocupación con error | Felipe vio árboles sin copa, trigo cortado y objetos encima de otros; ahora el generador para en vez de sobrescribir. |
| Ningún objeto se puede pisar | El jugador se veía encima de los objetos. |
| Ningún documento copia reglas; todos remiten a `docs/REGLAS.md` | Entre el 09-12 y el 18-12 se decidieron cosas que no llegaron al repositorio y los documentos se contradecían (19-12-2026). |
| Sin librerías extra (lectores de PNG/GIF propios) | Regla de Felipe: no instalar librerías sin decirle cuál y por qué. |
| Phaser 4 + TypeScript + Vite | Elegido al inicio; no cambiar sin preguntar. |

---

## 14. Roadmap y pendientes

Orden de construcción y decisiones abiertas: `docs/REGLAS.md` (sección 13 y las líneas **[pendiente]**). Briefs que hay en `docs/`:
1. El paso 4 es histórico. Para el siguiente trabajo, revisar los pendientes al principio del documento y acordar el alcance con Felipe.
2. Mapa 1 v2 parte C está integrado en local y en pruebas. No hay briefs de los pasos 5 en adelante.

---


## 15. Bugs conocidos, limitaciones y contradicciones

- **Simulación histórica del combate de prueba del 19-12-2026**. con la tabla de tipos aprobada, el simulador da de 33 % (Cuprynx) a 60 % (Bouldrino y Tigrit) de victorias; en `111ca01` estaban entre 47 % y 55 %. A nivel 5 cada criatura solo usa 2 ataques. No se han tocado estadísticas para compensarlo.
- **Pyrewt** ya es jugable en el mapa 1. Distinguir su adaptación de aventura del catálogo de combate de prueba.
- **Tipo secundario**: `Battle.ts` solo mira el tipo principal (lo decidido está en `docs/REGLAS.md` sección 3).
- **Mapa 1**. Interacciones, cierres, guardado y final conectados. Ver las pruebas en docs/MAPA1_RESULTADOS.md.
- Quedan sonido y música. Hay créditos al final de la vuelta.
- Discos: solo datos; no se usan en partida.
- Las copias guardan sus valores individuales. No extrapolar el comportamiento del combate de prueba a la aventura.
- Narvicle, Tapirivet y Lumicub tienen arte pero no datos.
- Los briefs `docs/PASO_04.md` (mapa de prueba, «las 7» criaturas) y `docs/MAPA1_V2.md` (cofres de captura con elección) son anteriores a reglas nuevas: comparar con `docs/REGLAS.md` y preguntar antes de empezarlos.
- Contradicciones con las reglas: las que lista `docs/REGLAS.md` al final, en «Contradicciones conocidas».
- El paquete de Phaser pesa ~1,5 MB (aviso de tamaño silenciado a propósito en `vite.config.ts`).
- `tools/generar-zonas.mjs --forzar` **borra los retoques hechos a mano en Tiled**.

---

## 16. Cómo ejecutar, probar y publicar

Requisitos: **Node.js** (24 recomendado, es el de GitHub Actions) y Git. En el PC de Felipe, usar `npm.cmd` en PowerShell.

```powershell
cd C:\Users\ipees\Desktop\FERARIA\juego
npm.cmd install          # solo la primera vez (o npm ci)
npm.cmd run dev          # abre http://localhost:5173 (también accesible desde el móvil en la misma wifi)
```
- `npm.cmd run build` — comprueba la tabla de ataques, revisa TypeScript (`tsc --noEmit`) y compila en `dist/`. **Debe pasar sin errores antes de cualquier commit.**
- `npm.cmd run comprobar` — solo la tabla de ataques.
- `node tools/run-sim.mjs` — simulador de equilibrio.
- `node tools/generar-zonas.mjs --vista` — rehace las vistas de las zonas en `recursos/vistas/` (revisión visual).
- `node tools/catalogo-piezas.mjs` — comprueba el catálogo de piezas.
- Modo desarrollo del mapa 1: añadir `?dev=1` a la dirección (`http://localhost:5173/?dev=1`).
- En el panel de Claude Code hay una configuración `feraria` en `.claude/launch.json` (puerto 5173).

**Probar a mano (lista mínima):** Título → Empezar → Combate de prueba (elegir, combatir, ver resultado) → Mapa 1 (andar con flechas/WASD y con cruceta en móvil, cruzar puertas, mirar objetos) → Mapa de prueba → Enciclopedia (abrir una criatura, un ataque, una habilidad). Probar en móvil en horizontal.

**Publicar:** commit en `main` + `git push` → GitHub Actions compila y publica en Pages en unos minutos → comprobar https://ipeespinosa1092.github.io/Feraria/. **Solo se publica cuando Felipe lo pide o al terminar un paso.**

---

## 17. Contexto del proyecto y forma de trabajar

- El **diseño se decide en el chat del proyecto** (claude.ai), no en el agente de código. Allí viven «la Biblia», `estado-del-juego.md` y `claude/reglas-del-juego.md` (copia de `docs/REGLAS.md`). Felipe trae cada brief a `docs/`.
- Cada paso empieza con un plan corto y el OK de Felipe. Después se construye, prueba y guarda en un commit local en español. Publicar solo a petición de Felipe y comprobar entonces el enlace público.
- Si falta una regla, **preguntar, nunca inventarla**.
- Commits pequeños y frecuentes: son el «botón de deshacer» de Felipe.
- Claude Code mantiene todas las áreas, incluidos los mapas. Consultar `AGENTS.md`, `CLAUDE.md` y `CHANGELOG.md`.
- Historial: desde el 04-12-2026; ver `git log` y `CHANGELOG.md`.

---

## 18. Lo que este documento NO sabe

- El contenido de «la Biblia», de `estado-del-juego.md`, de `claude/historia.md` y de las conversaciones del chat de diseño (no están en el repositorio). Lo decidido llega a través de `docs/REGLAS.md`, `docs/ALBUM_CRIATURAS.md` y los briefs.
- Los briefs de los pasos 5 en adelante (no existen todavía en `docs/`).
- La ficha completa de cada carta: `docs/ALBUM_CRIATURAS.md` es un resumen del plan; los datos completos (`plan.json`) están en el Criadero, que solo abre Felipe.
- El origen y la licencia exacta de los tilesets, autotiles, battlebacks y animaciones de `recursos/originales/` (proceden de una carpeta de referencias de Felipe, «TILESETS REFERENCIA»). Preguntar antes de redistribuir el juego fuera del uso personal.
- Cómo está construido por dentro el artefacto «Criadero».
