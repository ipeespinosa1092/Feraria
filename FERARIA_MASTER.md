# FERARIA — Documento maestro de traspaso

Escrito el 19-12-2026 por Claude Code (puesto al día con `docs/REGLAS.md` del 19-12-2026) para que cualquier agente (Claude, Codex u otro) pueda continuar el desarrollo.
Fuentes: el código y los datos del repositorio (último commit `5014a66`), `docs/REGLAS.md`, los briefs de `docs/`,
`CLAUDE.md`, `AGENTS.md`, el historial de Git y las notas de trabajo guardadas de sesiones anteriores.

> **Este documento describe lo que está HECHO y dónde está cada cosa. No copia reglas decididas:** las reglas del juego (hechas, decididas y pendientes) tienen una única fuente, **`docs/REGLAS.md`**. Si este documento y REGLAS.md no coinciden, manda REGLAS.md.
> El plan del álbum (líneas evolutivas, número de cartas) está en `docs/ALBUM_CRIATURAS.md` (solo referencia).
> Si algo no está ni aquí ni en `docs/REGLAS.md`, **no está decidido: pregunta a Felipe**.
> Este documento es una foto del 19-12-2026; el código manda sobre ambos en lo que ya está hecho.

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

**Dónde está hoy el juego (paso actual):** pasos 1-3 hechos, Mapa 1 v2 partes A y B hechas, sistema de ataques/Enciclopedia/IV hecho. El brief del **paso 4** (`docs/PASO_04.md`, mapa con monstruos) está escrito pero **no empezado**. El brief `docs/MAPA1_V2.md` tiene la parte C pendiente del OK de Felipe.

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
    ├── AGENTS.md                instrucciones para Codex y cualquier agente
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

Las carpetas hermanas están casi vacías salvo `02_Criaturas` (≈12 MB: Axozap, Bouldrino, Creddie, Cuprynx, Falkryo, Glidelon, Magmanis, Narvicle, Tigrit, Umbrake). **No se modifica ni borra nada fuera de `juego`**; si hace falta una imagen se copia o convierte dentro de `juego\public\assets`.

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
| `habilidades.csv` | **30 habilidades** (clave, nombre, descripción). |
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
| `MapMenuScene` | Menú: Mapa 1, Mapa de prueba, Combate de prueba, Enciclopedia (teclas 1-4) y Sobres y álbum (5). |
| `SelectScene` | Selección de prueba: tu criatura, la rival (botón «Aleatoria», que también sortea el fondo) y el fondo de combate. |
| `BattleScene` | Combate de prueba 1 contra 1 con contador de turnos, paneles de vida y botones con potencia y precisión. |
| `ResultScene` | «¡Has ganado!» / «Has perdido» y volver. |
| `DexScene`, `MovesScene`, `AbilitiesScene` | Enciclopedia: pestañas Criaturas, Ataques y Habilidades. |
| `FormScene`, `PickerScene` | Pantallas de editar y de elegir de la Enciclopedia. |
| `WorldScene` + `WorldHudScene` | Mapa de prueba del paso 3 (un solo mapa grande con cámara que sigue). |
| `ZoneScene` + `ZoneHudScene` | Mapa 1 por zonas: movimiento, puertas, objetos que se pueden mirar, cruceta, botón de acción, minimapa y modo desarrollo. |

### 4.6 `src/ui/` y `src/world/`
La prueba de sobres y álbum se abre desde MapMenuScene con `src/ui/album.ts` y `album.css`. Usa `src/data/cartas.json` (extracto del Criadero, con los nombres de archivo de las ilustraciones) y `src/data/sobres.ts`. La colección local `feraria.sobres.prueba.v1` se guarda aparte. No está conectada con hogueras, equipo, ventas ni cofres. Los ataques vacíos se completan con el aprendizaje jugable si existe. El resto aparece por definir.

`Button`, `pressable` (efecto de pulsar), `DPad` (cruceta táctil), `HpPanel`, `MoveButton`, `TypeChip` (iconos de tipo), `ScrollList`, `BattleAnims` (reproductor de animaciones), `Trigal` (viento y polen), `Impactos` (golpes y efectos de ataque), `battlebackImages`, `creatureSprites`, `dexParts`, `editForms`, `formParts`, `theme` (colores y medidas). `world/DirectionInput` junta cruceta y teclado; `world/zoneMap` lee el archivo de mapa por zonas.

### 4.7 `tools/` (se ejecutan con Node desde la carpeta `juego`)
| Script | Para qué |
|---|---|
| `run-sim.mjs` | Ejecuta un `.ts` de tools a través de Vite (sin instalar nada). Sin argumento → `simulate.ts`. |
| `prueba-mapa.ts` | Comprobaciones de accesos, sobres y equilibrio. Informe en `docs/MAPA1_PRUEBAS.md`. |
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
5. **Animaciones de combate**: entrada deslizándose, respiración, embestida, temblor y parpadeo al recibir, KO hundiéndose; una animación por cada uno de los 72 ataques y para los efectos; 17 fondos (los animados, animados).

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
Cambiar de criatura, PP, golpe de emergencia, experiencia, tipo secundario y efecto de las habilidades: decididos, sin programar. Ver `docs/REGLAS.md` secciones 3 y 5.

### 6.7 Equilibrio (simulador, 19-12-2026, con la tabla de tipos aprobada)
`node tools/run-sim.mjs`: combates de 4,4 turnos de media (92 % entre 3 y 6). Victorias de cada criatura contra todas: Bouldrino 60 %, Tigrit 60 %, Falkryo 58 %, Umbrake 54 %, Glidelon 48 %, Magmanis 47 %, Axozap 46 %, Creddie 44 %, Cuprynx 33 %. (Con la tabla anterior: Tigrit 68 %, Bouldrino 60 %, Umbrake 56 %, Glidelon 53 %, Falkryo 50 %, Axozap 46 %, Creddie 44 %, Magmanis 40 %, Cuprynx 33 %. En el commit `111ca01` todas estaban entre 47 % y 55 %.)

## 7. Criaturas, ataques, habilidades, evoluciones y rarezas

### 7.1 Criaturas jugables [hecho] — estadísticas provisionales, todas suman 225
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

Magmanis está en el código como criatura Ignis, aunque según `docs/REGLAS.md` sección 11 el inicial Ignis es ahora Pyrewt (ver sección 15). El ZIP del Criadero se cruzó con el JSON por identificador y etapa. Los dos registros `nueva-criatura` se guardan como `tidlet-etapa-2.png` y `tidlet-etapa-3.png` siguiendo `indice.csv`. Infernewt tiene ilustración pero falta su sprite en el JSON. Hay sprite e ilustración de **Narvicle, Tapirivet y Lumicub** en `public/assets/` (importados del Criadero), pero **no son jugables** (no están en `creatures.ts`).

### 7.2 Iniciales y corrompidos
[hecho] Solo existen como criaturas sueltas del combate de prueba. Quiénes son, sus 3 etapas y el cambio Magmanis → Pyrewt: `docs/REGLAS.md` sección 11 y `docs/ALBUM_CRIATURAS.md`.

### 7.3 Ataques [hecho]
72 ataques, 6 por tipo, en `datos/ataques.csv`. Aprendizaje por nivel (10 ataques hasta nivel 30, empiezan con 2) y 24 discos; los discos de tipo Fera los puede usar cualquiera. En partida todavía no se aprenden ataques ni se usan discos (solo se ven en la Enciclopedia). Lo decidido: `docs/REGLAS.md` sección 4.

### 7.4 Habilidades [hecho como datos; efecto en combate sin programar]
30 habilidades (`datos/habilidades.csv`). Cada especie tiene una en los rangos C, B, A y S, en D ninguna (`datos/habilidades_por_criatura.csv`; también se ven en la Enciclopedia). Su efecto en combate no está programado; lo decidido, en `docs/REGLAS.md` sección 5.

### 7.5 Valores individuales (IV) [hecho]
Del 1 al 10 en cada estadística, +3 % por punto (`src/data/individuals.ts`). Hoy se sortean de nuevo en cada combate de prueba (no hay cartas que los guarden). Regla: `docs/REGLAS.md` sección 5.

### 7.6 Evoluciones
Nada programado: no hay etapas 2-3 en el código. Reglas en `docs/REGLAS.md` secciones 5, 9 y 11; líneas evolutivas en `docs/ALBUM_CRIATURAS.md`.

### 7.7 Rareza y shiny
Nada programado. Reglas en `docs/REGLAS.md` secciones 5 y 6; plan del álbum (~309 cartas) en `docs/ALBUM_CRIATURAS.md`.

## 8. Cartas, colección y progresión
Nada programado: no hay cartas, álbum, copias, rango, niveles guardados ni mítica. Reglas en `docs/REGLAS.md` secciones 5 a 9; plan del álbum en `docs/ALBUM_CRIATURAS.md`.
- El «Criadero» es un artefacto aparte de Felipe donde se diseñan las criaturas y el álbum (también calcula los sobres de cada mapa). Exporta JSON (`..\06_Copias_album`) que `tools/importar-album.mjs` importa. Referencia visual de las cartas: `..\01_Referencias\cartas_definitivas`.

---


## 9. Mapas y estructura de partida (el "roguelike")

### 9.1 Estructura de partida
Nada del bucle de partida está programado (equipo, derrota y reinicio, hogueras, sobres, minijefe, caminos). Reglas en `docs/REGLAS.md` secciones 1, 2, 7 y 13.

### 9.2 Mapa 1 «Los trigales» — parte B hecha

Las 16 zonas, sus posiciones y las 18 conexiones están en public/assets/mapa1/mapa1.json. El generador comprueba las rutas con cada cierre por separado y los giros entre puertas. Hay un aviso al entrar desde el Corral al Pastizal del alfa. Las barreras se ven pero se pueden cruzar durante las pruebas. El minimapa muestra las zonas conocidas y el menú Dev permite saltar a cualquiera.

Capas de cada zona: `suelo`, `decoracion`, `decoracion2`, `encima` (tapa al jugador), `colisiones` (invisible), `objetos` (inicio, puertas, cartel, cofres, borrones, rival, Estirpe, alfa, Creddie, hoguera, con sus números en las propiedades de Tiled).

### 9.3 Mapa 1 v2 [brief escrito, parte B hecha, C pendiente]
La parte C conecta ZoneScene y ZoneHudScene con BattleScene y MapMenuScene. La aventura está en src/world/partida.ts, el guardado en src/world/guardado.ts y los menús en src/ui/aventura.ts y aventura.css. El álbum de campaña usa src/ui/album.ts. El giro de las hojas y sus sombras se comparten con el álbum de prueba en src/ui/album.ts y src/ui/album.css. Los gráficos de las criaturas del mapa se preparan con tools/preparar-trigales.mjs y tools/data/sombras.mjs a partir de src/data/encuentros.json. Regenerar el atlas al cambiar las especies. src/ui/estirpe.ts prepara la sombra de Creddie en combate. Los identificadores internos antiguos se conservan para las partidas guardadas. Tras la primera victoria (`wins`), `finalBoss` en partida.ts cambia a Creddie por el entrenador de Fera, definido en src/data/trigales.ts.

Datos de prueba en src/data/trigales.ts. Pruebas automáticas en tools/comprobar-vuelta.ts y tools/vueltas.ts, ejecutables con tools/run-sim.mjs. Ver docs/MAPA1_RESULTADOS.md. Pendientes los precios de venta, el medidor, los eventos aleatorios, los rangos y los usos limitados de todos los ataques.

### 9.4 Paso 4 [brief escrito, sin empezar]
`docs/PASO_04.md`: monstruos «borrones de tinta» (enemigos no capturables, ~60 % Fera en el mapa 1) que se mueven por el **mapa de prueba**, combates al tocarlos, vida que se arrastra, experiencia con tope nivel 15, casilla de «fuente» que cura (provisional). *Nota: este brief habla del mapa de prueba y de «las 7» criaturas; el juego ya tiene el mapa 1 por zonas y 9 criaturas. Aclarar con Felipe antes de empezarlo.*

### 9.5 Reglas obligatorias para construir mapas
Los mapas los hace **Codex** desde el 19-12-2026.
Están en `CLAUDE.md` / `AGENTS.md` (sección Mapas): piezas solo del catálogo comprobado; nada se sobrescribe sin error; ningún objeto se puede pisar (base sólida + capa `encima`); trigo = Trigo1 + Trigo2 en la casilla de encima; revisión visual de cada zona (vista con cuadrícula y captura en el juego) antes de dar nada por terminado.

---

## 10. Economía, recompensas y desbloqueables
Nada programado (ni tokens, ni tienda, ni sobres, ni venta de copias). Reglas en `docs/REGLAS.md` secciones 7, 8, 10 y 11b.

---


## 11. Guardado y persistencia

- [hecho] Solo se guardan en el navegador (`localStorage`, clave **`feraria-ediciones`**) los cambios hechos desde la Enciclopedia. Se exportan como texto con «Copiar cambios para Claude» y se hacen fijos en `datos/cambios.json`.
- Guardado local de la aventura en feraria.mapa1.v1 y feraria.mapa1.v1.dev. Exportar e importar la aventura sigue pendiente.

---


## 12. Dirección artística

- **Interfaz**: moderna y minimalista, fondo claro, fuente sans geométrica **Poppins**, botones redondeados. Colores en `src/ui/theme.ts`; colores de tipo sacados de los iconos.
- **Pixel art solo** para mapas y sprites de combate, siempre escalado sin difuminar (vecino más próximo) y a múltiplos enteros.
- **Equipo y presentación de combate**. El panel de retratos de src/ui/aventura.ts destaca al líder. src/ui/CardEntrance.ts anima la mano y la carta en primera persona. En desarrollo, `?combate=paseo&zona=Z2&trigo=1&seis=1` permite probar el equipo completo y la muestra animada del trigo original del Sendero con las bases fijas de src/world/WheatSample.ts. La variable SQUAD de tools/vueltas.ts permite comparar recorridos con cinco y seis compañeros.
- **Pausa y encuentros**. ZoneHudScene y ZoneScene gestionan los controles de exploración. pausePanel en src/ui/aventura.ts da acceso al equipo, el álbum, la mochila y las opciones. partida.ts guarda las especies sorteadas en wildIds. tools/preparar-trigales.mjs genera salvajes.png en el orden de src/data/sobres.ts. Regenerar si cambia el catálogo del mapa. Ver docs/REGLAS.md.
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
1. **Paso 4** (`docs/PASO_04.md`) — monstruos en el mapa, combates desde el mapa, experiencia y nivel. Sin empezar; aclarar con Felipe si se hace sobre el mapa de prueba o el mapa 1.
2. **Mapa 1 v2 parte C** (`docs/MAPA1_V2.md`) — jugable en local, en pruebas.
3. No hay briefs de los pasos 5 en adelante.

---


## 15. Bugs conocidos, limitaciones y contradicciones

- **Equilibrio desplazado**: con la tabla de tipos aprobada, el simulador da de 33 % (Cuprynx) a 60 % (Bouldrino y Tigrit) de victorias; en `111ca01` estaban entre 47 % y 55 %. A nivel 5 cada criatura solo usa 2 ataques. No se han tocado estadísticas para compensarlo.
- **Pyrewt [pendiente]**: en `creatures.ts` el inicial Ignis sigue siendo Magmanis; según `docs/REGLAS.md` sección 11 es Pyrewt (le faltan sprite y datos).
- **Tipo secundario**: `Battle.ts` solo mira el tipo principal (lo decidido está en `docs/REGLAS.md` sección 3).
- **Mapa 1**. Interacciones, cierres, guardado y final conectados. Ver las pruebas en docs/MAPA1_RESULTADOS.md.
- **No hay** equipo, experiencia, niveles en partida, cartas, álbum, sobres, guardado de partida, sonido ni música, ni créditos.
- Habilidades: solo descritas; no tienen efecto en combate.
- Discos: solo datos; no se usan en partida.
- IV: se sortean en cada combate; no se guardan.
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
- Cada paso: plan corto → OK de Felipe → construir solo ese paso → probar → commit en español → push → comprobar el enlace público.
- Si falta una regla, **preguntar, nunca inventarla**.
- Commits pequeños y frecuentes: son el «botón de deshacer» de Felipe.
- Desde el 19-12-2026 trabajan **dos agentes** (Claude Code y ChatGPT Codex) sobre el mismo repositorio: ver `AGENTS.md` (reglas comunes) y `CHANGELOG.md` (registro común). **Reparto (19-12-2026): Codex hace los mapas** (generador, piezas, zonas, tilesets y pantallas de mapa); Claude Code hace el resto. Lista exacta de archivos en `AGENTS.md`, «Quién hace qué».
- Historial: desde el 04-12-2026; ver `git log` y `CHANGELOG.md`.

---

## 18. Lo que este documento NO sabe

- El contenido de «la Biblia», de `estado-del-juego.md`, de `claude/historia.md` y de las conversaciones del chat de diseño (no están en el repositorio). Lo decidido llega a través de `docs/REGLAS.md`, `docs/ALBUM_CRIATURAS.md` y los briefs.
- Los briefs de los pasos 5 en adelante (no existen todavía en `docs/`).
- La ficha completa de cada carta: `docs/ALBUM_CRIATURAS.md` es un resumen del plan; los datos completos (`plan.json`) están en el Criadero, que solo abre Felipe.
- El origen y la licencia exacta de los tilesets, autotiles, battlebacks y animaciones de `recursos/originales/` (proceden de una carpeta de referencias de Felipe, «TILESETS REFERENCIA»). Preguntar antes de redistribuir el juego fuera del uso personal.
- Cómo está construido por dentro el artefacto «Criadero».
