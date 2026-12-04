# Paso 3 — Caminar

## Objetivo
El protagonista se mueve por un mapa de prueba con cruceta, como en los Pokémon de Nintendo DS. Sin monstruos ni combates en el mapa todavía: solo que moverse se sienta bien en el móvil.

## Flujo de pantallas
Título → "Empezar" → **Menú de mapas** → Mapa de prueba → al llegar a la salida, cartel "Fin del mapa de prueba" → Menú de mapas.

### Menú de mapas
- Botón "Mapa 1" (entra al mapa de prueba).
- Botón "Combate de prueba" (la Selección y el combate del paso 2 siguen accesibles desde aquí, para seguir probando el equilibrio).
- Estilo moderno y minimalista, como el resto de la interfaz.

## El mapa de prueba
- Formato Tiled (JSON), generado por ti con un script, en `public\assets\mapas\`. Que se pueda abrir y retocar en Tiled.
- Casillas de 16×16 píxeles, ampliadas a un múltiplo entero y sin difuminar.
- Tamaño unos 30×20 casillas, con: hierba, camino, árboles y agua (no se pueden atravesar), rocas, una zona de hierba alta (solo decorativa por ahora) y una casilla de **salida** marcada.
- Varias capas como haría un mapa real: suelo, objetos/obstáculos y una capa de colisiones. Así el paso 4 solo añade cosas encima.

## Arte provisional
- Todavía no hay tileset ni protagonista. Genera por código un **tileset provisional** de casillas planas con algún detalle mínimo (hierba con puntitos, agua con una onda, árbol como copa redonda sobre tronco…), con colores suaves y coherentes.
- Guárdalo como imagen PNG con la misma estructura que tendrá el tileset real, para poder sustituirlo después sin tocar el mapa.
- Protagonista provisional de 16×32: una figura sencilla con 4 direcciones (arriba, abajo, izquierda, derecha) y 2 fotogramas de paso por dirección.
- No descargues arte de internet.

## Movimiento
- Por casillas, como en Pokémon: cada pulsación mueve exactamente una casilla, con desplazamiento suave entre casillas. Manteniendo pulsado, sigue andando sin tirones.
- Solo 4 direcciones, sin diagonales.
- Si pulsas hacia un obstáculo, el protagonista se gira hacia él pero no se mueve.
- Cámara que sigue al protagonista y no muestra nada fuera de los bordes del mapa.

## Controles
- Móvil y tablet: cruceta virtual abajo a la izquierda, grande y semitransparente, que responda al mantener pulsado y al deslizar el dedo de una dirección a otra sin levantarlo.
- PC: flechas y WASD.
- Debe funcionar en vertical y en horizontal. Si en vertical se ve demasiado poco mapa, dímelo y propón una solución; no la decidas tú.

## Terminado cuando
- Desde el móvil, con el enlace público, entro al Mapa 1, camino con la cruceta sin tirones, los árboles y el agua me bloquean, llego a la salida y vuelvo al menú.
- El combate de prueba sigue funcionando desde el menú.
- Commit y push hechos.

## Fuera de este paso
Monstruos en el mapa, combates desde el mapa, cofres, hogueras, NPC, diálogos, botón de acción, guardado, sonido, arte definitivo.
