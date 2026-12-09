# Paso 4 — Mapa con monstruos

## Objetivo
Unir el mapa y el combate: los monstruos se ven en el mapa, se mueven por su zona y, si te tocan, empieza el combate. Al ganar subes de nivel. Por primera vez hay un bucle de juego: explorar, pelear, hacerte más fuerte.

## Flujo
Menú de mapas → "Mapa 1" → **Elegir criatura** (provisional, entre las 7) → mapa → combates contra monstruos → salida o derrota → Menú de mapas.
- Elegir criatura es temporal: más adelante habrá inicial y equipo. De momento juegas el mapa con una sola criatura.
- El "Combate de prueba" del menú sigue funcionando igual.

## Monstruos
- No son criaturas del álbum: son enemigos no capturables.
- Arte provisional por código: **borrones de tinta** (mancha redondeada, un par de ojos, bordes irregulares) teñidos con el color de su tipo. Dos versiones de cada uno:
  - En el mapa: 16×16, con una animación sencilla de 2 fotogramas.
  - En combate: 96×96, con la misma respiración y animaciones que las criaturas.
- 2 formas de borrón distintas (por ejemplo, uno redondo y otro alargado) para que no sean todos iguales.
- Tipos en el mapa 1: unos 6 de cada 10 son de tipo **Fera** y el resto variados.
- Estadísticas provisionales: 180 puntos repartidos de forma equilibrada (45 en cada una). Dos ataques de su tipo, iguales que los de las criaturas.
- No vuelven a aparecer tras derrotarlos, hasta que vuelvas a entrar al mapa.

## En el mapa de prueba
- Unos 8 monstruos repartidos en 3 zonas, con dificultad creciente según te alejas del inicio:
  - Zona cerca del inicio: nivel 5-7.
  - Zona media: nivel 8-11.
  - Zona final, junto a la salida: nivel 12-15.
- Cada monstruo se mueve por casillas, más despacio que el protagonista, dentro de un rectángulo propio. Nunca sale de él ni atraviesa obstáculos.
- Si un monstruo y el protagonista quedan en casillas contiguas mirándose, o uno se mete en la casilla del otro, empieza el combate.
- Se pueden esquivar.
- Transición al combate: un fundido o barrido rápido. Al terminar, vuelves al mismo punto del mapa.

## Vida, experiencia y nivel
- La criatura empieza el mapa a nivel 5 y con la vida llena.
- **La vida se arrastra entre combates**: no se cura sola al terminar un combate.
- Si tu criatura cae a 0: pantalla "Has perdido" y vuelta al Menú de mapas. Al volver a entrar, todo empieza de cero (nivel 5, vida llena, monstruos otra vez en su sitio).
- Experiencia al ganar, con una barra fina azul bajo la barra de vida.
- **Tope de nivel 15** en el mapa 1: al llegar, deja de ganar experiencia.
- Al subir de nivel: mensaje "¡<Nombre> sube a nivel X!". Los PS máximos suben y los PS actuales suben lo mismo.
- Curva provisional, en la configuración. **Objetivo de ritmo:**
  - Del 5 al 6: unos 2 combates contra monstruos de nivel 5.
  - Del 14 al 15: unos 4 combates contra monstruos de su nivel.
  - Un monstruo de nivel más alto que tú da más experiencia; uno más bajo, menos.
- Mientras no haya hogueras (llegan en el paso 6), **pon en el mapa de prueba una casilla de "fuente" junto al inicio que cure la vida entera al pisarla**. Es provisional, para poder probar.

## Terminado cuando
- Desde el móvil: elijo criatura, entro al mapa, veo los monstruos moverse, peleo contra varios, subo de nivel, la vida se arrastra y la fuente me cura. Llego a la salida o pierdo y vuelvo al menú.
- Con cualquier criatura se puede llegar a la salida peleando contra casi todo, aunque con algún apuro en la zona final.
- Commit y push hechos.

## Fuera de este paso
Equipo de varias criaturas y cambios, cofres, cartas, hogueras de verdad, guardado, rango, tokens, rivales, Orden del Borrón, maestro, evolución, huir, objetos, sonido.
