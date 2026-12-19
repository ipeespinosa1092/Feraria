# FERARIA — Documento maestro de traspaso

Escrito el 19-12-2026 por Claude Code para que cualquier agente (Claude, Codex u otro) pueda continuar el desarrollo.
Fuentes: el código y los datos del repositorio (último commit `5014a66`), `docs/REGLAS.md`, los briefs de `docs/`,
`CLAUDE.md`, `AGENTS.md`, el historial de Git y las notas de trabajo guardadas de sesiones anteriores.

> **Regla de oro de este documento:** cada cosa lleva su estado.
> **[hecho]** = está programado y funciona en el juego publicado.
> **[decidido]** = acordado en el chat de diseño, todavía sin programar.
> **[pendiente]** = sin decidir.
> Si algo no está aquí ni en `docs/REGLAS.md`, **no está decidido: pregunta a Felipe**.
>
> Las reglas del juego tienen una única fuente: **`docs/REGLAS.md`**. Si este documento y REGLAS.md no coinciden, manda REGLAS.md.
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
- Objetivo de la partida [decidido]: recorrer 12 mapas (uno por tipo), formando un equipo de hasta 5 criaturas, consiguiendo cartas en cofres y sobres, liberando a los iniciales "corrompidos" por la Orden y completando el álbum (149 cartas previstas).

**Dónde está hoy el juego (paso actual):** pasos 1-3 hechos, Mapa 1 v2 parte A hecha, sistema de ataques/Enciclopedia/IV hecho. El brief del **paso 4** (`docs/PASO_04.md`, mapa con monstruos) está escrito pero **no empezado**. El brief `docs/MAPA1_V2.md` tiene las partes B y C **sin empezar** (esperan "OK parte B" / "OK parte C" de Felipe).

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
| `MapMenuScene` | Menú: Mapa 1, Mapa de prueba, Combate de prueba, Enciclopedia (teclas 1-4). |
| `SelectScene` | Selección de prueba: tu criatura, la rival (botón «Aleatoria», que también sortea el fondo) y el fondo de combate. |
| `BattleScene` | Combate 1 contra 1 (paneles de vida en las esquinas, 4 botones de ataque, franja de mensajes, animaciones). |
| `ResultScene` | «¡Has ganado!» / «Has perdido» y volver. |
| `DexScene`, `MovesScene`, `AbilitiesScene` | Enciclopedia: pestañas Criaturas, Ataques y Habilidades. |
| `FormScene`, `PickerScene` | Pantallas de editar y de elegir de la Enciclopedia. |
| `WorldScene` + `WorldHudScene` | Mapa de prueba del paso 3 (un solo mapa grande con cámara que sigue). |
| `ZoneScene` + `ZoneHudScene` | Mapa 1 por zonas: movimiento, puertas, objetos que se pueden mirar, cruceta, botón de acción, minimapa y modo desarrollo. |

### 4.6 `src/ui/` y `src/world/`
`Button`, `pressable` (efecto de pulsar), `DPad` (cruceta táctil), `HpPanel`, `MoveButton`, `TypeChip` (iconos de tipo), `ScrollList`, `BattleAnims` (reproductor de animaciones), `battlebackImages`, `creatureSprites`, `dexParts`, `editForms`, `formParts`, `theme` (colores y medidas). `world/DirectionInput` junta cruceta y teclado; `world/zoneMap` lee el archivo de mapa por zonas.

### 4.7 `tools/` (se ejecutan con Node desde la carpeta `juego`)
| Script | Para qué |
|---|---|
| `run-sim.mjs` | Ejecuta un `.ts` de tools a través de Vite (sin instalar nada). Sin argumento → `simulate.ts`. |
| `simulate.ts` | Simulador de equilibrio: miles de combates, turnos medios y % de victorias. |
| `comprobar-ataques.ts` | Valida `ataques.csv` (se ejecuta solo antes de cada build). |
| `generate-map.mjs` | Arte provisional y mapa de prueba del paso 3. |
| `generar-zonas.mjs` | Genera las 10 zonas del mapa 1 y `mapa1.json`. `--forzar` las rehace (borra retoques en Tiled); `--vista` guarda las vistas en `recursos/vistas/`. |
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
`criaturas/` (sprites 128 px de 12 especies), `ilustraciones/` (12), `fondos/` (17 fondos + miniaturas), `animaciones/` (hojas + `anim.json`), `tipos/` (12 iconos), `mapa1/` (mapa, 10 zonas `.tmj`, tilesets, personajes, combate), `mapas/` y `personajes/` (mapa de prueba y protagonista provisionales).

### 4.9 `recursos/`
`originales/` (copias de tilesets, autotiles, battlebacks, animaciones, cofres e iconos que se usan), `piezas/` (imagen de cada pieza del catálogo), `vistas/` (cada zona vista desde arriba, con y sin cuadrícula). El juego no los carga; son la materia prima y la revisión visual.

---

## 5. Pantallas y mecánicas implementadas [hecho]

Flujo: **Título → Menú de mapas →** {Mapa 1 · Mapa de prueba · Combate de prueba · Enciclopedia}.

1. **Combate de prueba**: eliges tu criatura, la rival (o «Aleatoria») y el fondo; combate 1 contra 1 a nivel 5; pantalla de resultado; volver. No hay equipo, experiencia ni guardado.
2. **Mapa de prueba** (paso 3): mapa de 30×28 casillas de 16 px con arte provisional; movimiento por casillas en 4 direcciones; cruceta táctil (solo en pantallas táctiles) y flechas/WASD; obstáculos; casilla de salida con cartel «Fin del mapa de prueba».
3. **Mapa 1 «Los trigales» (parte A)**: 10 zonas de 15×10 casillas de 32 px, una pantalla cada una, con fundido al cruzar puertas. Hay botón de acción para **mirar** objetos (borrones, rival, Orden, alfa, Creddie, cofres, hoguera, carteles): dicen qué son pero **todavía no hacen nada**. Minimapa. Modo desarrollo con `?dev=1` (saltar a cualquier zona y ver la cuadrícula).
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

### 6.5 Tipos [hecho, tabla marcada aún como provisional en el código]
12 tipos: **Ignis, Aqua, Natura, Terra, Ventus, Glacies, Fulgur, Machina, Fortis, Umbra, Lux, Fera**. En defensa solo cuenta el tipo principal; hoy cada criatura tiene un solo tipo.

Muy eficaz (×1,5) contra:
| Atacante | vence a |
|---|---|
| Ignis | Natura, Glacies |
| Aqua | Ignis, Terra |
| Natura | Aqua, Machina |
| Terra | Ignis, Fulgur |
| Ventus | Terra, Fulgur |
| Glacies | Ventus, Natura |
| Fulgur | Aqua, Machina |
| Machina | Glacies, Ventus |
| Fortis | Umbra, Fera |
| Umbra | Lux |
| Lux | Fortis |

Al revés es «no muy eficaz» (×0,5). Además: Fera pega ×0,5 a Terra, Machina y Umbra; Umbra pega ×0,5 a Fera. La tabla de 12 tipos se aprobó el 08-12-2026 (en «la Biblia», documento del chat de diseño); **falta comprobar que la del código es exactamente la aprobada**.

### 6.6 Combate [decidido, sin programar]
Atacar o cambiar de criatura (cambiar gasta el turno) · PP limitados que se restablecen en cada combate · objetos solo fuera de combate (nadie los usa en combate) · barra de experiencia: la que lucha se lleva la experiencia entera y el resto del equipo la mitad.
[pendiente] Qué pasa al quedarse sin PP en los 4 ataques · cómo se curan los estados fuera de combate.

### 6.7 Equilibrio (simulador, 19-12-2026)
`node tools/run-sim.mjs`: combates de 4,4 turnos de media (92 % entre 3 y 6). Victorias de cada criatura contra todas: Tigrit 67 %, Bouldrino 60 %, Umbrake 56 %, Glidelon 53 %, Falkryo 50 %, Axozap 46 %, Creddie 44 %, Magmanis 40 %, Cuprynx 33 %. (En el commit `111ca01` todas estaban entre 47 % y 55 %; después llegaron el aprendizaje por nivel y los IV. Ver sección 15.)

---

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

Hay sprite e ilustración de **Narvicle, Tapirivet y Lumicub** en `public/assets/` (importados del Criadero), pero **no son jugables** (no están en `creatures.ts`).

### 7.2 Iniciales y corrompidos [decidido]
- 6 iniciales de salida: Glidelon (Natura), Magmanis (Ignis), Axozap (Aqua), Bouldrino (Terra), Falkryo (Ventus), Cuprynx (Fulgur). Dos etapas; ganan un segundo tipo al evolucionar.
- 6 iniciales corrompidos por la **Orden** (del Borrón), uno cada 2 mapas: Creddie (mapa 1), Tigrit (3), Narvicle (5), Tapirivet (7), Lumicub (9), Umbrake (11). Al vencerlos los liberas, los consigues y quedan desbloqueados como iniciales.

### 7.3 Ataques [hecho]
72 ataques, 6 por tipo, en `datos/ataques.csv`. Aprendizaje por nivel (10 ataques hasta nivel 30, empiezan con 2) y 24 discos. Los discos de tipo **Fera** los puede usar cualquiera.
[decidido] Al aprender un 5.º ataque, el jugador elige cuál olvidar (o no aprenderlo) · Recordador de movimientos gratis desde el menú de la criatura · dos copias de la misma criatura pueden llevar ataques distintos · discos usables en partida (hoy solo se ven en la Enciclopedia).

### 7.4 Habilidades [hecho como datos; efecto en combate sin programar]
30 habilidades. Cada especie gana una en los rangos C, B, A y S (en D ninguna):
| Criatura | C | B | A | S |
|---|---|---|---|---|
| Creddie | Intimidar | Instinto | Coraje | Corazón salvaje |
| Falkryo | Viento de cola | Garra afilada | Pluma helada | Tormenta glacial |
| Glidelon | Antídoto | Fotosíntesis | Piel dura | Selva viva |
| Bouldrino | Piel dura | Cimientos | Tenacidad | Montaña |
| Axozap | Absorber agua | Mente clara | Regeneración | Marea |
| Cuprynx | Primer paso | Piel eléctrica | Afinidad | Tormenta eléctrica |
| Umbrake | Sombra | Cuerpo sano | Garra afilada | Eclipse |
| Tigrit | Puños de hierro | Coraje | Primer paso | Furia felina |
| Magmanis | Sangre caliente | Afinidad | Tenacidad | Núcleo de magma |

### 7.5 Valores individuales (IV) [hecho]
Cada criatura concreta saca del 1 al 10 en cada estadística; cada punto +3 % (de +3 % a +30 %). Hoy se sortean de nuevo en cada combate de prueba (no hay cartas que los guarden).
[pendiente] Felipe habló de «±25 %»; decidir si se mantiene el +3…+30 %.

### 7.6 Evoluciones [decidido]
Al evolucionar ganas una carta nueva (la etapa siguiente) con los mismos IV y conservas la original. El inicial evoluciona a nivel 30. **No hay evoluciones programadas ni datos de etapas 2-3 en el código.**

### 7.7 Rareza [decidido, nada programado]
- Va por línea evolutiva. Orden: común < rara < épica < mítica < legendaria; +30-40 % de estadísticas de común a legendaria a igualdad de etapa.
- Pirámide de 149 cartas: 70 comunes, 35 raras, 26 épicas, 12 míticas, 6 legendarias.
- Los 12 iniciales son épicos. Legendarias solo en los mapas 10-12, y **Feraxis** fuera de mapa (con el álbum casi completo). Una mítica por mapa.
- Bordes: común bronce, rara plata, épica oro; mítica y legendaria [pendiente].
- Shiny [decidido]: 1 de cada 200, +10 % en combate, aura y paleta cambiada, no cambia el borde.

---

## 8. Cartas, colección y progresión [todo decidido, nada programado]

- Cada criatura conseguida es una **carta individual** (con sus IV). Máximo 5 copias por especie; eliges cuál está activa; al conseguir la 6.ª hay que vender una; no se puede vender la última.
- **Rango** por especie (D → C → B → A → S), compartido por todas las copias; sube combatiendo; en S la carta pasa a **full-art**.
- Carta **vista** = gris en el álbum; **conseguida** = en color al asegurarla (en una hoguera). Las criaturas de los rivales solo se ven, no se consiguen.
- Cada carta pertenece a un solo mapa (la línea entera al mapa de su etapa 1). [pendiente] reordenar líneas: los mapas 1-5 tienen casi todas.
- **Niveles**: máximo 100; mapa 1 hasta ~15, mapa 2 ~22, mapa 3 ~30, unos +8 por mapa. Dentro de una vuelta suben, pero solo se guardan al superar el mapa. Toda carta nueva llega a nivel 5; si superas un mapa con ella en el equipo, sube al nivel máximo de ese mapa. Caramelos para subir nivel ([pendiente] precio).
- **Mítica de cada mapa**: barra visible con % que llenan vencer el mapa, conseguir cartas del mapa, vencer minijefes y subir de rango especies del mapa. Al 100 % aparece en un combate especial; si pierdes, la barra baja ([pendiente] cuánto, propuesta al 70 %).
- Referencia visual de las cartas: `..\01_Referencias\cartas_definitivas` (las 3 cartas definitivas). El «Criadero» es un artefacto aparte de Felipe donde se diseñan las criaturas y el álbum; exporta JSON (`..\06_Copias_album`) que `tools/importar-album.mjs` importa.

---

## 9. Mapas y estructura de partida (el "roguelike")

### 9.1 Estructura de partida [decidido]
- **12 mapas**, cada uno con un tipo dominante (~60 % de sus criaturas): 1 Fera · 2 Aqua · 3 Fortis · 4 Ignis · 5 Glacies · 6 Natura · 7 Machina · 8 Terra · 9 Lux · 10 Fulgur · 11 Umbra · 12 Ventus.
- Una vuelta al mapa 1 dura 10-15 minutos.
- Cada mapa = zonas pequeñas (una pantalla). Las **obligatorias** están cerradas con tinta hasta cumplir su condición; hay opcionales.
- Al empezar un mapa eliges equipo (máximo 5, sin repetir especie) entre el inicial y las cartas aseguradas.
- **Bucle roguelike**: si todo el equipo cae, vuelves al inicio, el mapa se reinicia entero (enemigos, cofres, hogueras) y **pierdes las cartas no aseguradas en una hoguera**. Los tokens se conservan.
- **Hoguera**: un solo uso por vuelta; cura, revive y asegura las cartas conseguidas hasta ese momento.
- **Minijefe** opcional (alfa): avisa de la recompensa y solo lucha si interactúas.
- Desde el mapa 2 eliges camino: cambian parte de las criaturas y el maestro, no el tipo dominante.

### 9.2 Mapa 1 «Los trigales» — lo que hay [hecho, parte A]
10 zonas (archivo `public/assets/mapa1/mapa1.json`):
| Zona | Nombre | Clase |
|---|---|---|
| Z1 | Sendero de las afueras | inicio |
| Z2 | Linde del trigal | obligatoria |
| Z3 | Era del granero | obligatoria |
| Z3b | Huerto abandonado | opcional |
| Z4 | Cruce de la granja | obligatoria |
| Z4b | Hoguera del pajar | opcional (hoguera) |
| Z5 | Corral manchado | obligatoria |
| Z5b | Pastizal del alfa | minijefe |
| Z6 | Puerta de la Orden | obligatoria |
| Z7 | Corazón del trigal | final (jefe: Creddie corrompido) |

Puertas: Z1–Z2, Z2–Z3, Z3–Z3b, Z3–Z4, Z4–Z4b, Z4–Z5, Z5–Z5b, Z5–Z6, Z6–Z7. Las que salen de zonas obligatorias están marcadas `cerrada` (aún no se cierran de verdad).
Capas de cada zona: `suelo`, `decoracion`, `decoracion2`, `encima` (tapa al jugador), `colisiones` (invisible), `objetos` (inicio, puertas, cartel, cofres, borrones, rival, Orden, alfa, Creddie, hoguera, con sus números en las propiedades de Tiled).

### 9.3 Mapa 1 v2 [decidido, partes B y C sin empezar]
`docs/MAPA1_V2.md`: parte B pasa a **16 zonas en laberinto** (cuadrícula 7×3 con Pozo, Huerto, Granero, Cruce, Corral, Alfa, Espantapájaros, Trigal cerrado, Charca, Acequia, Pajar, Orden, Corazón…, con caminos alternativos y callejones); parte C añade combates desde el mapa, puertas que se abren, cofres, hogueras, derrota, equipo, experiencia, guardado del intento, créditos y un simulador del mapa entero con objetivos de equilibrio. **Esperan el OK de Felipe.**

### 9.4 Paso 4 [brief escrito, sin empezar]
`docs/PASO_04.md`: monstruos «borrones de tinta» (enemigos no capturables, ~60 % Fera en el mapa 1) que se mueven por el **mapa de prueba**, combates al tocarlos, vida que se arrastra, experiencia con tope nivel 15, casilla de «fuente» que cura (provisional). *Nota: este brief habla del mapa de prueba y de «las 7» criaturas; el juego ya tiene el mapa 1 por zonas y 9 criaturas. Aclarar con Felipe antes de empezarlo.*

### 9.5 Reglas obligatorias para construir mapas
Están en `CLAUDE.md` / `AGENTS.md` (sección Mapas): piezas solo del catálogo comprobado; nada se sobrescribe sin error; ningún objeto se puede pisar (base sólida + capa `encima`); trigo = Trigo1 + Trigo2 en la casilla de encima; revisión visual de cada zona (vista con cuadrícula y captura en el juego) antes de dar nada por terminado.

---

## 10. Economía, recompensas y desbloqueables [todo decidido o pendiente; nada programado]

- **Tokens** por todo lo que haces; se gastan en la tienda; se conservan al perder. [pendiente] cuántos por combate, maestro y vuelta.
- **Vender copias**: valor según rareza y calidad de IV; una shiny vale mucho más.
- **Cofres de captura**: eliges 1 de 3 cartas (el tutorial del mapa 1, 1 de 2). Unos 2-3 por vuelta al mapa 1. Solo etapas 1.
- **Cofres de objetos**: pociones, revivir (en el brief del mapa 1 v2).
- **Sobres** (caros y variados): por mapa y por tipo · de iniciales (carísimo; los corrompidos entran tras liberarlos) · de rareza asegurada · de rol · de copias · shiny. Nunca míticas, legendarias ni etapas 2-3. Precio orientativo: el más barato ≈ 2-3 vueltas al mapa 1; el de iniciales ≈ 40 vueltas. [pendiente] precios exactos.
- **Desbloqueables**: iniciales corrompidos liberados; mítica de cada mapa; Feraxis con el álbum casi completo.

---

## 11. Guardado y persistencia

- [hecho] Solo se guardan en el navegador (`localStorage`, clave **`feraria-ediciones`**) los cambios hechos desde la Enciclopedia. Se exportan como texto con «Copiar cambios para Claude» y se hacen fijos en `datos/cambios.json`.
- [decidido] Guardado de partida en localStorage con **exportar e importar partida**. Para el mapa 1 v2 parte C: zonas visitadas, enemigos vencidos, cofres abiertos, hogueras gastadas, cartas pendientes de asegurar, equipo y niveles (si cierras a mitad, sigues donde estabas).
- No hay servidor ni cuentas: cada móvil guarda lo suyo.

---

## 12. Dirección artística

- **Interfaz**: moderna y minimalista, fondo claro, fuente sans geométrica **Poppins**, botones redondeados. Colores en `src/ui/theme.ts`; colores de tipo sacados de los iconos.
- **Pixel art solo** para mapas y sprites de combate, siempre escalado sin difuminar (vecino más próximo) y a múltiplos enteros.
- **Combate**: estilo clásico de juego de criaturas de consola portátil: fondo de combate entero (sin recortar) con dos círculos donde se apoyan las criaturas, paneles de vida en las esquinas, ataques con selección y franja de mensajes. Criaturas grandes; sprites de 128 px (antes 96).
- **Mapas**: tilesets y autotiles en estilo RPG Maker XP (casillas de 32 px en el mapa 1), ambientación de granja y trigales; la amenaza es la **tinta** (los «borrones» y la Orden del Borrón), que aumenta hacia el final del mapa.
- **Monstruos** (paso 4): borrones de tinta teñidos del color de su tipo, hechos por código mientras no haya arte.
- Mientras no haya arte, formas y colores simples; **no bloquear un paso por falta de arte**. No descargar arte de internet por cuenta propia.
- Iconos de tipo: hoja de 4×3 círculos hecha con ChatGPT (`recursos/originales/Interfaz/iconos_tipos.png`).
- Reglas del brief: nada de la carpeta «Front», ni Pokémon, ni personajes del fangame en el repositorio. [decidido] pantalla de créditos con los recursos gráficos usados (sin hacer).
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
| Todas las criaturas suman 225, repartidas por rol | Equilibrio justo mientras se prueba el combate (choca con la rareza: ver 15). |
| `hpAdd` 10→20 y `flatAdd` 2→3 | Que los combates sin ventaja duren 3-6 turnos. |
| Se juega en horizontal en móvil | Decidido en el commit `6887ae2` (en vertical sale «Gira el móvil»); el brief del paso 3 ya avisaba de que en vertical se ve poco mapa. Motivo exacto no anotado. |
| Mapa por zonas de una pantalla | Ver toda la zona sin cámara; laberinto de zonas obligatorias y opcionales. |
| Catálogo de piezas comprobado y mapa de ocupación con error | Felipe vio árboles sin copa, trigo cortado y objetos encima de otros; ahora el generador para en vez de sobrescribir. |
| Ningún objeto se puede pisar | El jugador se veía encima de los objetos. |
| Objetos solo fuera de combate | Decisión de diseño (ni jugador ni rival). |
| Etapas 2-3 solo evolucionando; míticas y legendarias nunca en sobres | Mantener su valor. |
| Derrota reinicia el mapa y pierdes lo no asegurado | Tensión de tipo roguelike; la hoguera es la decisión clave. |
| Sin librerías extra (lectores de PNG/GIF propios) | Regla de Felipe: no instalar librerías sin decirle cuál y por qué. |
| Phaser 4 + TypeScript + Vite | Elegido al inicio; no cambiar sin preguntar. |

---

## 14. Roadmap y pendientes

Orden conocido (no hay un roadmap completo escrito; esto es lo que dicen los briefs):
1. **Paso 4** — mapa con monstruos, combates desde el mapa, experiencia y nivel (brief listo; aclarar si se hace sobre el mapa de prueba o el mapa 1).
2. **Mapa 1 v2 parte B** — 16 zonas en laberinto (espera «OK parte B»).
3. **Mapa 1 v2 parte C** — contenido real, equipo, derrota, hogueras, cofres, guardado del intento, experiencia y simulador del mapa (espera «OK parte C»).
4. Los briefs mencionan «hogueras de verdad en el paso 6». No hay briefs de los pasos 5 en adelante en el repositorio.
5. Después (decidido, sin paso asignado): cartas y álbum, rango y habilidades en combate, evolución, shiny, rareza, tokens y tienda, sobres, PP y cambio de criatura en combate, discos en partida, recordador de movimientos, mítica de cada mapa, mapas 2-12, guardado completo con exportar/importar, créditos, sonido.

Decisiones **[pendiente]** abiertas: qué pasa sin PP · curar estados fuera de combate · amplitud de los IV (±25 %) · encaje 225 puntos vs rareza · bordes mítica/legendaria · reordenar líneas entre mapas · cuánto baja la barra de la mítica · tokens y precios · precio de caramelos.

---

## 15. Bugs conocidos, limitaciones y contradicciones

- **Equilibrio desplazado**: el simulador da de 33 % (Cuprynx) a 67 % (Tigrit) de victorias; antes estaban entre 47 % y 55 %. A nivel 5 cada criatura solo usa 2 ataques.
- **Tabla de tipos** marcada «provisional» en `src/data/types.ts`: falta comprobar que es la aprobada el 08-12-2026.
- **Mapa 1**: los objetos (borrones, cofres, hoguera, rival, Orden, alfa, Creddie) solo se miran; las puertas «cerradas» no bloquean.
- **No hay** equipo, experiencia, niveles en partida, cartas, álbum, guardado de partida, sonido ni música, ni créditos.
- Habilidades: solo descritas; no tienen efecto en combate.
- Discos: solo datos; no se usan en partida.
- IV: se sortean en cada combate; no se guardan.
- Narvicle, Tapirivet y Lumicub tienen arte pero no datos.
- El brief del paso 4 se escribió antes de que existieran el mapa 1 por zonas y las 9 criaturas.
- Contradicciones de REGLAS.md: IV «±25 %» vs +3…+30 % · Cuprynx (juego) vs Cuprinx (hoja del álbum) · todas suman 225 vs rareza +30-40 % · mapa 1 de 16 zonas (decidido) vs 10 (hecho) · `estado-del-juego.md` del chat está superado por REGLAS.md.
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
- Desde el 19-12-2026 trabajan **dos agentes** (Claude Code y ChatGPT Codex) sobre el mismo repositorio: ver `AGENTS.md` (reglas comunes) y `CHANGELOG.md` (registro común).
- Historial: 35 commits del 04-12-2026 al 09-12-2026 (ver `git log`).

---

## 18. Lo que este documento NO sabe

- El contenido de «la Biblia», de `estado-del-juego.md` y de las conversaciones del chat de diseño (no están en el repositorio). Solo se conoce lo que se copió a `docs/REGLAS.md` y a los briefs.
- Los briefs de los pasos 5 en adelante (no existen todavía en `docs/`).
- La lista completa de 149 cartas, las líneas evolutivas, las criaturas de los mapas 2-12 y sus rarezas.
- El origen y la licencia exacta de los tilesets, autotiles, battlebacks y animaciones de `recursos/originales/` (proceden de una carpeta de referencias de Felipe, «TILESETS REFERENCIA»). Preguntar antes de redistribuir el juego fuera del uso personal.
- Cómo está construido por dentro el artefacto «Criadero».
