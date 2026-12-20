# Los trigales · pruebas del 20 de diciembre de 2026

Informe previo a la integración. [Ver resultados de la aventura jugable](MAPA1_RESULTADOS.md).

Pruebas locales. Repetir con `node tools/run-sim.mjs prueba-mapa`. Las curvas y los refuerzos solo existen en este simulador. Las decisiones del juego se consultan en [REGLAS.md](REGLAS.md).

## Recorrido

Se recorrieron automáticamente las casillas de las 16 zonas partiendo de 91 posiciones (inicio y entradas de puertas). Se comprobó la conexión de las salidas y se hicieron 120 comprobaciones de acceso a objetos desde una casilla vecina. En el grafo, si se aplican los cierres de los datos, ninguno de los cuatro bloqueos se puede evitar. En el juego se comprobó a mano el trayecto Sendero → Linde → Era. La tinta se atraviesa porque el juego aún no comprueba las victorias al salir.

## Nivel proyectado si se gana

Para comparar curvas contamos cada criatura derrotada como una unidad para la principal, con reparto según la sección 3 de las reglas. Las cifras de esta tabla son niveles de la principal al entrar en el Corazón. «Directa» pasa por Espantapájaros, «Casi completa» omite el borrón del Corral y el Alfa. Se supone que la principal pelea siempre. El recuento no incluye a Creddie.

| Ruta | Victorias | Lenta | Intermedia | Rápida |
|---|---:|---:|---:|---:|
| Directa | 8 | 9 | 11 | 12 |
| Casi completa | 14 | 12 | 14 | 15 |
| Completa | 16 | 13 | 14 | 16 |

La intermedia alcanza los niveles 6 a 15 al acumular respectivamente 1, 2, 3, 4, 6, 8, 10, 12, 14 y 17 victorias. Deja margen para perderse dos encuentros y terminar al 15 si se hace todo.

Niveles individuales al entrar por primera vez, con las cartas de los sobres incorporadas al equipo tras completar cada zona correspondiente. Las barras separan a los miembros del equipo. Las filas siguen el orden de visita de la ruta completa, sin repetir zonas de paso.

| Zona | Directa | Casi completa | Completa |
|---|---|---|---|
| Sendero | 5 | 5 | 5 |
| Linde | 5 | 5 | 5 |
| Era | 6 | 6 | 6 |
| Pozo | — | 6/5 | 6/5 |
| Huerto | — | 7/5 | 7/5 |
| Granero | — | 9/6 | 9/6 |
| Cruce | 6/5 | 9/6 | 9/6 |
| Corral | 8/6 | 10/7 | 10/7 |
| Charca | — | 10/7 | 10/8 |
| Acequia | — | 10/8/5 | 11/8/5 |
| Espantapájaros | 8/6 | 11/8/5 | 11/9/5 |
| Trigal cerrado | — | 12/9/6 | 12/9/6 |
| Alfa | — | — | 13/9/7 |
| Pajar | — | 12/9/7 | 13/10/7/5 |
| Orden | 9/7 | 12/9/7 | 13/10/7/5 |
| Corazón | 11/8 | 14/10/8 | 14/10/9/6 |

## Combates aislados con el equipo descansado

9.000 duelos por casilla, motor del juego, ataques al azar entre los útiles. Se rotan las nueve especies jugables como sustitutas. Los dos refuerzos prueban +15 % en ataque, defensa y velocidad y el aumento de vida indicado. Sin bonificación de rango. El Alfa se representa con Creddie de nivel 14 a falta de una ficha propia.

| Encuentro | Sin refuerzo | +40 % vida | +50 % vida |
|---|---:|---:|---:|
| Creddie, directa | 66,8 % | 31,5 % | 29,0 % |
| Creddie, casi completa | 92,1 % | 64,3 % | 60,9 % |
| Creddie, completa | 97,2 % | 79,0 % | 75,0 % |
| Alfa, completa | 89,8 % | 60,0 % | 56,5 % |

## Qué cambia al arrastrar el daño

9.000 intentos por ruta y escenario. Se conserva la vida perdida, se usa cada hoguera visitada, se cambia al caer y se reparte la experiencia según quién gana cada duelo. Las especies de sobres y enemigos normales se sustituyen por especies jugables. Sin pociones, revivir, habilidades ni decisiones tácticas. Se reinician los estados entre duelos. Es una prueba de desgaste deliberadamente dura. No predice el porcentaje de jugadores que ganarán.

Con un inicial y borrones con la vida de criaturas normales, en la ruta completa 4.476 de 9.000 superaron la Linde y solo 50 llegaron al Granero. Ningún equipo llegó a Creddie. El primer tramo ya resulta demasiado duro en este escenario.

Victorias por encuentro en la ruta completa reduciendo solo la vida de los borrones al 50 %. Cada denominador cuenta los equipos que llegaron allí.

| Encuentro | Un inicial | Tres al inicio |
|---|---:|---:|
| Linde | 8.149/9.000 | 9.000/9.000 |
| Rival | 2.007/3.816 | 8.264/8.847 |
| Alfa | 24/203 | 582/3.644 |
| Orden | 17/24 | 484/582 |
| Creddie | 8/17 | 278/484 |

Con tres al inicio y esos mismos borrones, la ruta que evita el Alfa y el combate del Corral termina con 1.276 victorias de 9.000, frente a 278 de 9.000 al hacerlo todo. El Alfa se afronta antes de la segunda hoguera. Conviene probar la recuperación previa al Alfa y ajustar primero los borrones. Repetir con los equipos verdaderos y los objetos antes de fijar la fuerza del jefe. Las muestras pequeñas de la última parte con un solo inicial impiden sacar conclusiones firmes.

## Sobres

100.000 aperturas de cada modalidad. Capynap apareció 282 veces en individuales y 271 veces en elección. Ningún sobre doble repitió especie dentro de la pareja. También se ensayó la sexta copia y la sustitución de una anterior. La prueba usa el catálogo actual del Criadero y un medidor de mítica vacío.
