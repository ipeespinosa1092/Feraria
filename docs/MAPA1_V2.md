# Brief para Claude Code — Mapa 1 v2: correcciones, laberinto y contenido (Feraria)

Lee este brief entero antes de empezar. Tiene tres partes. **Haz solo la parte A, publica y para.** No empieces la B hasta que te diga "OK parte B", ni la C hasta "OK parte C". Cada parte empieza con un plan corto y espera mi OK antes de programar.

Este brief sustituye a la parte B de `brief-mapa-1` (la parte A de aquel ya está hecha). Guárdalo en `docs/MAPA1_V2.md`.

---

## Parte A — Corregir los errores de tileset

### Qué falla (lo he visto jugando)
Objetos cortados o sin su parte de arriba en casi todas las zonas: un árbol sin copa en Z1, el trigo de Z2 sin la parte de arriba, el silo y un árbol encima de un barril en Z3, una roca partida por la mitad y los surcos tapados por flores en Z3b.

### Causas (revisadas en `tools/generar-zonas.mjs`)
1. **Piezas con coordenadas mal puestas a mano** en `PIECES`:
   - `arbusto` (abeto pequeño): le falta la fila de arriba. Debe ser `[[35, 36], [43, 44], [51, 52], [59, 60]]`, con la fila de arriba en la capa `encima`.
   - `rocaAlta`: solo coge media roca. Debe ser `[[284, 285], [292, 293]]`.
   - `gavilla` (`[[0, 137], [144, 145]]`): la casilla 144 tiene el trigo cortado en recto por arriba. No la uses sola.
   - Revisa **todas** las demás piezas (también las de `granja_maz`: gavilla2, gavilla3, montones, carromato, saco, lona), no solo estas.
2. **Trigo mal montado.** `Trigo1` es el cuerpo de la planta (casilla opaca) y `Trigo2` es la parte alta (transparente arriba), que va **en la casilla de encima**, superpuesta. Regla correcta: en cada casilla de trigo, `Trigo1` en esa casilla (capa `decoracion`, con colisión) y `Trigo2` en la casilla de arriba (y-1): en `encima` si esa casilla no es trigo (así el jugador pasa por detrás de las espigas) y en `decoracion2` si lo es. Quita la lógica actual de "borde de arriba = Trigo2", que sustituye una pieza por la otra.
3. **Cosas que se pisan sin avisar.** `set()` sobrescribe lo que haya en la casilla. Casos encontrados:
   - Z1: la valla de abajo borra la base de un árbol y del arbusto (0-2, 9).
   - Z3: el bosque de arriba pone troncos encima del saco y el barril (9-10, 1).
   - Z4b: la valla de abajo borra parte de los montones, el barril y el saco (4-6, 9 y 9-10, 9).
   - Z6: el trigo de abajo borra la parte baja del carromato (9-14, 8-9).
   - Z3b: los surcos van en la capa `suelo`, así que `sprinkle()` cree que la casilla está libre y les pone flores y matojos encima.
   - Una roca suelta de `sprinkle()` cae encima de la copa del arbusto en Z1.
4. **Las puertas borran decoración.** `build()` vacía las casillas de puerta. En Z3 el silo tapa la puerta oeste (0, 4-5) y la puerta se come un trozo del silo. Un objeto nunca debe estar encima de una puerta.

### Qué hacer
1. **Catálogo de piezas comprobado.** Para cada pieza de `PIECES`, genera una imagen de la pieza sola (con la casilla de alrededor del tileset en gris) y mírala. Además, comprobación automática: si algún píxel opaco de la pieza toca su borde exterior y la casilla vecina del tileset también tiene píxeles opacos pegados a ese borde, la pieza está cortada → error. Los suelos que se repiten (hierba, tierra) quedan exentos. Deja las imágenes en `recursos/piezas/`.
2. **Mapa de ocupación.** Cada pieza reserva sus casillas (incluidas las de `suelo` como surcos, y las de `encima`). Si una pieza cae sobre casillas ya ocupadas o sobre una casilla de puerta, el generador **para con un error** que diga zona, pieza y casilla. Nada de sobrescribir en silencio. `sprinkle()` solo usa casillas sin ninguna reserva.
3. Arregla el trigo, las piezas mal cortadas y todos los solapes de la lista. Si para que quepa algo hay que moverlo, muévelo.
4. Rehaz las 10 zonas actuales con `--forzar` y las vistas con `--vista` (no he retocado nada en Tiled).
5. **Revisión visual obligatoria, zona por zona.** Abre cada vista ampliada al doble con la cuadrícula encima y comprueba una por una: ningún árbol sin copa, ningún objeto partido o cortado en recto, todo el trigo con espigas, nada encima de otra cosa que no debería, ninguna puerta tapada, ningún relleno de color. Después mira cada zona dentro del juego (captura de pantalla), porque el juego pinta las capas por su cuenta. Escríbeme la lista de comprobación de cada zona.
6. Apunta estas reglas en `CLAUDE.md` (sección de mapas) para todos los mapas futuros: piezas solo desde el catálogo comprobado; nada se sobrescribe sin error; trigo = Trigo1 + Trigo2 en la casilla de encima; revisión visual de cada zona antes de dar nada por terminado.
7. Publica y dime qué zonas revisar. **Para aquí.**

---

## Parte B — Mapa 1 más largo y tipo laberinto (solo con "OK parte B")

El mapa actual se siente como un pasillo. Pasa de 10 a 16 zonas, con caminos alternativos y callejones sin salida. Rehaz `mapa1.json` y las zonas con estas reglas. Todo lo de la parte A sigue valiendo.

### Cuadrícula (columna, fila) y puertas

```
        c0       c1       c2       c3       c4        c5        c6
f0                       Pozo              Alfa      Trigal    Corazón★
                          │                 │          │          │
f1    Inicio ── Linde ── Era ──── Cruce ── Corral ── Espant. ── Orden
                          │        │        │          │          │
f2                      Huerto ── Granero  Charca ── Acequia ── Pajar
```

Puertas (solo estas): Inicio–Linde, Linde–Era, Era–Pozo, Era–Cruce, Era–Huerto, Huerto–Granero, Granero–Cruce, Cruce–Corral, Corral–Alfa, Corral–Espant., Corral–Charca, Espant.–Trigal, Espant.–Orden, Charca–Acequia, Acequia–Espant., Acequia–Pajar, Pajar–Orden, Orden–Corazón.

Zonas vecinas sin puerta en esa lista no se comunican (por ejemplo Alfa–Trigal o Trigal–Corazón).

### Contenido (números de partida, en datos y en Tiled, no en el código)

| Zona | Clase | Contenido |
|---|---|---|
| Inicio | inicio | Sendero, cartel de controles. |
| Linde | obligatoria | Borrón tutorial nv 5. Puerta a la Era cerrada hasta vencerlo. |
| Era | obligatoria | Cofre de captura tutorial (pick de 2). **Todas** las salidas hacia delante (Pozo, Cruce, Huerto) cerradas con tinta hasta abrirlo. |
| Pozo | opcional, callejón | Borrón nv 6 y cofre de objetos con poción tras vencerlo. |
| Huerto | opcional | 2 borrones (nv 7 y 8). Huerto abandonado con surcos. |
| Granero | opcional | Hoguera 1 (un solo uso). |
| Cruce | obligatoria | Rival con 2 criaturas nv 8. Puerta al Corral cerrada hasta vencerlo. |
| Corral | cruce de caminos | Borrón nv 9 apartado del camino (opcional). |
| Alfa | minijefe, callejón | Criatura Fera alfa nv 14, rango +1, ×1,5. Aviso con la recompensa antes de entrar. Solo lucha si interactúas. Recompensa: cofre de captura de rareza mínima rara. |
| Espantapájaros | paso | 2 borrones nv 10 que cortan el paso: para cruzar esta zona hay que vencerlos. Se puede evitar dando la vuelta por Charca y Acequia. |
| Trigal cerrado | opcional, callejón | Laberinto de trigo, borrón nv 11 y cofre de objetos con 1 objeto de revivir. |
| Charca | opcional | Borrón nv 9 y cofre de captura (pick de 3). Agua. |
| Acequia | paso | Borrón nv 10. |
| Pajar | opcional | Hoguera 2 (un solo uso). |
| Orden | obligatoria | Soldado de la Orden con 2 criaturas nv 11 y 12. Mucha tinta. Puerta al Corazón cerrada hasta vencerlo. |
| Corazón | final | Creddie corrompido nv 13-14. |

Solo se cierran con tinta las puertas de las zonas obligatorias (Linde, Era, Cruce, Orden). Ninguna vuelta del laberinto puede saltarse un bloqueo obligatorio: compruébalo con un recorrido automático del grafo de puertas.

### Reglas de diseño de cada zona
- **Ninguna zona es un pasillo recto de puerta a puerta.** Trigo, vallas, rocas o agua obligan a girar al menos dos veces.
- Las zonas con 3 o 4 puertas tienen al menos dos caminos internos distintos.
- Cada zona tiene algún rincón fuera del camino (aunque de momento solo tenga decoración).
- Que se vean distintas entre sí: no repetir la misma plantilla. La tinta aumenta hacia la Orden y el Corazón.
- Minimapa: cuadrícula de 7×3, con iconos de hoguera, minijefe y jefe.
- Modo desarrollo (`?dev=1`): lista de las 16 zonas.

Publica, mándame la lista de comprobación visual de las 16 zonas y **para**.

---

## Parte C — Contenido, experiencia y equilibrio (solo con "OK parte C")

### Contenido
1. Combates: al tocar un borrón, rival, soldado, alfa o Creddie se entra en el combate que ya existe, con el fondo `battlebgTrigo`. Al ganar desaparece del mapa y queda vencido durante todo el intento.
2. Zonas obligatorias: su puerta se abre al cumplir su condición (vencer a todos o abrir el cofre).
3. Cofres: el de captura abre el pick de cartas (si no existe, una pantalla provisional que enseñe las cartas y deje elegir una). El de objetos da su objeto. Un cofre abierto queda abierto.
4. Hoguera: un solo uso por intento; cura, revive y asegura las cartas conseguidas hasta ese momento (pasan al álbum como conseguidas).
5. Minijefe: aviso con la recompensa al acercarse; combate solo si el jugador interactúa con él. El cofre raro del Alfa no aparece (ni se puede abrir) hasta vencerlo (ya está en los datos: `aparece: tras_vencer_alfa`). *Añadido por Felipe tras la parte A.*
6. **Derrota** (todo el equipo a 0): vuelves al Inicio, el mapa se reinicia entero (enemigos, cofres y hogueras) y pierdes las cartas que no aseguraste en una hoguera. Incluye perder contra el minijefe.
7. **Al empezar el mapa**, eliges tu equipo (máximo 5) entre el inicial y las criaturas ya aseguradas en el álbum. En el mapa 1 todas empiezan a nivel 5.
8. Victoria contra Creddie: pantalla de mapa completado y la carta de Creddie conseguida.
9. Guardado del intento en el navegador: zonas visitadas, enemigos vencidos, cofres abiertos, hogueras gastadas, cartas pendientes de asegurar, equipo y niveles. Si cierro a mitad, sigo donde estaba.
10. Pantalla de créditos con los recursos gráficos usados.

### Experiencia y subida de nivel
- Al ganar un combate, la criatura que ha luchado gana la experiencia entera y el resto del equipo la mitad.
- Fórmula y tabla de experiencia por nivel: propónmelas tú, en un archivo de datos aparte, ajustables sin tocar la lógica. Al subir de nivel suben las estadísticas con la fórmula de combate que ya existe.
- Los niveles solo se guardan al superar el mapa (dentro del intento suben, pero si pierdes vuelven a 5).

### Equilibrio (obligatorio comprobarlo con un simulador antes de darme la parte)
Amplía `tools/simulate.ts` para que juegue el mapa entero con los combates reales y dos recorridos:
- **Completo:** todos los combates opcionales, Alfa incluido, y todos los cofres.
- **Mínimo:** solo lo obligatorio por el camino con menos combates.

Con un equipo razonable (el inicial más las cartas de los cofres del recorrido) el objetivo es:

| | Recorrido completo | Recorrido mínimo |
|---|---|---|
| Nivel de la criatura principal al llegar a Creddie | 13-14 (su nivel) | 10-11 (3 niveles por debajo) |
| Victorias contra Creddie | 70-80 % | 25-40 % |
| Victorias contra el Alfa (si vas a por él con todo lo opcional anterior hecho) | 40-60 % | — |
| Nivel al terminar el mapa | ~15 | ~12 |

Ajusta la experiencia y los niveles de los enemigos (en datos) hasta cumplirlo. Enséñame una tabla zona a zona con el nivel medio del equipo en cada recorrido y el porcentaje de victorias en cada combate obligatorio. Si no se puede cumplir sin cambiar alguna regla, para y pregúntame.

Publica y dime qué probar. **Para aquí.**

---

## Comprobaciones antes de dar por terminada cada parte
- Funciona en el móvil en horizontal (cruceta táctil) y en el PC con teclado.
- No hay nada de la carpeta `Front`, ni Pokémon, ni personajes del fangame en el repositorio.
- El generador termina sin errores de solape ni de piezas cortadas, y todas las zonas pasan la revisión visual en la vista y en el juego.
- Parte C: recorre el mapa entero, pierde a propósito una vez contra el Alfa y comprueba que se reinicia bien y que las cartas aseguradas en una hoguera siguen en el álbum.
