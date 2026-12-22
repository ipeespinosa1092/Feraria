# Los trigales · resultados de la aventura local

## Primera victoria y revanchas · 22 de diciembre de 2026 (Claude)

Partidas desde cero: solo el inicial y, entre intentos, las cartas aseguradas en las hogueras. 1.800 partidas por ruta, repartidas entre los seis iniciales. Después de liberar a Creddie, cinco revanchas contra el entrenador. Repetir con `node tools/run-sim.mjs primera-victoria`.

| Ruta | Gana al 1.º | Al 2.º o antes | Al 3.º o antes | Al 5.º o antes | Intento típico | Revanchas ganadas |
|---|---:|---:|---:|---:|---:|---:|
| Corta | 9 % | 39 % | 68 % | 93 % | 3 | 74 % (con 5,3 criaturas) |
| Casi completa | 24 % | 58 % | 79 % | 95 % | 2 | 88 % (con 5,2) |
| Completa | 25 % | 54 % | 73 % | 91 % | 2 | 85 % (con 5,7) |

- Intento típico (mediana) por inicial en la ruta casi completa: Glidelon, Pyrewt, Axozap y Falkryo 2, Bouldrino 3, Cuprynx 4. En la completa Cuprynx sube a 5.
- Un segundo estilo de juego que ensaya los cambios de criatura (`ESTILO=prudente`, muestra de 120 partidas por ruta) da el mismo intento típico en la corta y la casi completa, y 3 en vez de 2 en la completa.
- Bajar un nivel al rival, al soldado o a ambos (`AJUSTE`) mueve los resultados entre 0 y 5 puntos. No se ha cambiado ningún rival del juego.
- Es un jugador automático: sirve para comparar, no predice a una persona. Falta contrastarlo con partidas reales.

## Comparación del 22 de diciembre de 2026

Prueba de 7.200 salidas con `tools/vueltas.ts`. Cada celda cuenta vueltas ganadas sobre 600 iniciadas con ese equipo y ese jefe. El grupo de cinco es una comparación simulada. Son equipos preparados, no partidas nuevas con solo el inicial. Los acompañantes se eligen entre especies distintas no míticas y comparten los valores individuales del inicial para la comparación.

| Ruta | Creddie con cinco | Creddie con seis | Entrenador con cinco | Entrenador con seis |
|---|---:|---:|---:|---:|
| Mínima | 521 (86,8 %) | 588 (98,0 %) | 347 (57,8 %) | 482 (80,3 %) |
| Casi completa | 501 (83,5 %) | 574 (95,7 %) | 449 (74,8 %) | 549 (91,5 %) |
| Completa | 448 (74,7 %) | 520 (86,7 %) | 412 (68,7 %) | 516 (86,0 %) |

En la ruta casi completa con seis, 577 equipos llegaron a Creddie y 574 ganaron ese combate. El integrante más avanzado llegó en promedio al nivel 12,7. En esa misma ruta frente al entrenador llegaron 574 y ganaron 549. En la completa, 523 llegaron a Creddie y 520 ganaron. La mayoría de las derrotas ocurrió antes del jefe. Conviene estudiar las revanchas y los encuentros opcionales por separado. Estas cifras no justifican por sí solas subir la dificultad de la primera partida. No se modificaron los rivales tras la comparación.

Para repetir en una ventana nueva de PowerShell desde la carpeta del juego, ejecutar lo siguiente y cerrar esa ventana al terminar para descartar las variables de prueba.

```powershell
$env:TRIALS = '600'
foreach ($jefe in @('', '1')) {
  $env:LIDER = $jefe
  foreach ($cantidad in @('5', '6')) {
    $env:SQUAD = $cantidad
    node tools/run-sim.mjs vueltas
  }
}
```

## Referencia anterior a la ampliación del equipo

20 de diciembre de 2026. Repetir con **node tools/run-sim.mjs vueltas**. Las reglas están en [REGLAS.md](REGLAS.md).

## 36.000 intentos simulados

Cada fila incluye 6.000 salidas, mil por inicial. El nivel es el promedio del miembro más avanzado al llegar al jefe. El porcentaje de cada combate cuenta a quienes lo empezaron. La última columna cuenta todas las salidas.

| Ruta | Salida | Nivel | Alfa | Creddie, victorias / llegadas | Mapa superado |
|---|---|---:|---:|---:|---:|
| Mínima | Inicial | 10,8 | — | 698/2940 (23,7%) | 11,6% |
| Mínima | Inicial + dos | 10,6 | — | 3767/5587 (67,4%) | 62,8% |
| Casi completa | Inicial | 13,4 | — | 1843/3337 (55,2%) | 30,7% |
| Casi completa | Inicial + dos | 13,0 | — | 4532/5093 (89,0%) | 75,5% |
| Completa | Inicial | 14,0 | 57,2% | 1872/2347 (79,8%) | 31,2% |
| Completa | Inicial + dos | 13,8 | 78,2% | 3818/3978 (96,0%) | 63,6% |

## Primera vuelta por zona

Cada celda indica **nivel medio del equipo al entrar · porcentaje que supera la visita**. En las zonas sin combate, o cuando el recorrido esquiva una pelea, el 100 % solo indica paso. En Huerto y Espantapájaros se cuentan juntas las dos peleas. El guion indica una zona omitida.

| Zona | Mínima | Casi completa | Completa |
|---|---:|---:|---:|
| Sendero de las afueras | 5,0 · 100,0% | 5,0 · 100,0% | 5,0 · 100,0% |
| Linde del trigal | 5,0 · 99,8% | 5,0 · 99,9% | 5,0 · 99,7% |
| Era del granero | 6,0 · 100,0% | 6,0 · 100,0% | 6,0 · 100,0% |
| Pozo | — | 5,5 · 99,9% | 5,5 · 99,9% |
| Huerto abandonado | — | 6,0 · 98,6% | 6,0 · 98,7% |
| Cruce de la granja | 5,5 · 71,0% | 8,0 · 99,3% | 8,0 · 99,3% |
| Granero | 6,8 · 100,0% | 8,0 · 100,0% | 8,0 · 100,0% |
| Corral | 6,8 · 100,0% | 9,1 · 100,0% | 9,1 · 98,8% |
| Pastizal del alfa | — | — | 10,5 · 57,2% |
| Espantapájaros | — | 8,8 · 92,9% | 9,3 · 92,2% |
| Trigal cerrado | — | 9,7 · 91,7% | 10,0 · 91,3% |
| Charca | 6,8 · 100,0% | 9,1 · 97,6% | 9,7 · 97,8% |
| Acequia | 6,3 · 100,0% | 8,4 · 98,6% | 8,8 · 98,5% |
| Pajar | 6,3 · 100,0% | 10,2 · 100,0% | 9,2 · 100,0% |
| Puerta de la Estirpe | 6,3 · 69,1% | 10,2 · 69,2% | 9,2 · 87,5% |
| Corazón del trigal | 8,5 · 23,7% | 11,4 · 55,2% | 10,5 · 79,8% |

## Diferencias entre iniciales

Victorias desde el Sendero por cada mil salidas completas, sin cartas previas.

- Glidelon · 347
- Pyrewt · 355
- Axozap · 330
- Bouldrino · 244
- Falkryo · 570
- Cuprynx · 26

## Cómo se jugó

El simulador comprueba las conexiones del mapa y usa los encuentros, sobres, objetos, niveles y turnos del juego. No reproduce los pasos del personaje ni mide minutos reales. La ruta mínima va por Charca y Acequia, recoge los sobres accesibles y evita las sombras opcionales. La casi completa omite Corral como combate y el Alfa. La completa incluye todas las peleas. Se usa el Granero al pasar por él y se vuelve al Pajar después del soldado. Se elige una especie nueva si se ofrece. En la variante con dos cartas se parte con dos especies distintas de vueltas anteriores.

La estrategia prioriza daño esperado, cura fuera de combate si es posible, vuelve al primer miembro disponible antes de cada pelea y no hace relevos tácticos. No usa Calambre para paralizar. Esto puede perjudicar especialmente a Cuprynx. La comparación no predice la tasa de victoria de una persona. Conviene probar con cambios y estados antes de modificar las estadísticas de los iniciales.

## Revisión

Se revisaron las 16 vistas con cuadrícula y las zonas en el navegador. El control de accesos comprobó 91 entradas y 120 accesos a objetos. **node tools/run-sim.mjs comprobar-vuelta** comprueba además apertura interrumpida, objetos, derrota en el Alfa, conservación de cartas, copias y reinicio.
