# Ferin · ficha de diseño (22-12-2026)

Propuesta en pruebas, sin arte definitivo. No es un brief: no se programa nada de aquí todavía.
Las reglas (cuándo evoluciona, con qué objeto, qué sustituye) están en `docs/REGLAS.md`, sección 11.

## Concepto (propuesta de Claude)
- **Historia:** antes de los tipos existía una sola especie, y de ella nacieron los Guardianes. La Estirpe la extinguió para que nadie pudiera crear Guardianes nuevos. Queda una cría, que encuentra al protagonista.
- **Rasgo:** mechón blanco puro en forma de media luna, entre dos cuernecitos. El protagonista también tiene un mechón blanco. Es lo contrario de las sombras de la Estirpe.
- **Aspecto:** cachorro entre lince y cervatillo, color arena, con patas demasiado grandes.
- **Nombres provisionales:** Ferin; formas Ferignis, Feraqua, Ferlux, Ferumbra…
- **Aviso:** Lumicub y Tigrit ya tienen un mechón crema. El de Ferin debe distinguirse por la forma, el blanco puro y los cuernos.

## Sin decidir
- Si el diseño gusta después de ver los dibujos.
- Número de formas (propuesta: 12, una por tipo) y si un jugador puede conseguir varias (propuesta: cada entrenador de tipo da el objeto del suyo).
- Estadísticas, rol, ataques y rareza (propuesta: tan bueno como un inicial, no mejor).
- Arte necesario con 12 formas y dos evoluciones: 25 ilustraciones y 25 sprites.

## Prompts para ChatGPT
Orden: chat nuevo con `creddie.png` e `infernewt.png` (de `public/assets/ilustraciones/`) como estilo → prompt 1 hasta que Ferin guste → adjuntar el Ferin elegido → prompts 2, 3 y 4, uno por mensaje.

### 1. Ferin solo
```text
Dibuja una criatura original para un videojuego de coleccionar criaturas. Usa las imágenes adjuntas SOLO como referencia de estilo (línea, color y sombreado), no copies sus personajes.

CRIATURA: Ferin, una cría de una especie antigua, la última que queda. De ella nacieron todos los demás tipos de criaturas. Mezcla de cachorro de lince y cervatillo, a cuatro patas.

RASGOS OBLIGATORIOS:
- Mechón blanco puro en la frente, grande, curvado en forma de media luna. Es lo primero que se ve.
- Dos cuernecitos cortos y redondeados de color hueso, uno a cada lado del mechón.
- Pelaje liso color arena cálido, con pecho y vientre crema.
- Orejas de lince, medianas, con la punta marrón oscuro.
- Patas delanteras demasiado grandes para su cuerpo, acabadas en marrón oscuro.
- Cola corta y levantada, con la punta blanca.
- Ojos grandes color ámbar, mirada curiosa y valiente.

EVITAR: collar de pelo en el cuello, cola grande y esponjosa, orejas largas de conejo o de zorro, rayas, manchas, ropa y accesorios. No debe parecerse a ninguna criatura de otras sagas.

POSE: cuerpo entero, vista de tres cuartos mirando a la izquierda, una pata delantera algo adelantada.

ESTILO: ilustración 2D limpia tipo anime, contorno oscuro grueso y uniforme, colores planos con sombreado suave en dos tonos, silueta clara y fácil de reconocer en pequeño. Fondo blanco liso, sin sombra en el suelo, sin texto. Imagen cuadrada.
```

### 2. Formas finales (primera mitad)
```text
La imagen adjunta es Ferin. Dibuja 6 de sus evoluciones FINALES, adultas e imponentes, en una lámina de 3 columnas y 2 filas, bien separadas y todas al mismo tamaño.

EN TODAS SE MANTIENE: el mechón en forma de media luna en la frente, los dos cuernos a sus lados, los ojos ámbar y las orejas de lince. Se tiene que notar que todas vienen de Ferin.
EN TODAS CAMBIA: el cuerpo, la postura y la silueta. No son el mismo animal con otro color: deben distinguirse solo por su sombra.

Orden, de izquierda a derecha y de arriba abajo:
1. FERA: bestia salvaje y robusta, color arena y marrón; mechón convertido en una gran melena blanca, cuernos de hueso curvados.
2. NATURA: ciervo esbelto verde y crema; mechón de hojas blancas, astas de rama en flor.
3. VENTUS: galgo ligero turquesa y blanco; mechón de plumas, cuernos finos hacia atrás, alas pequeñas en las patas.
4. IGNIS: felino ágil rojo anaranjado y carbón; mechón de llama blanca y naranja, cuernos de brasa.
5. FULGUR: lince erizado amarillo y azul oscuro; mechón de chispas, cuernos en zigzag.
6. FORTIS: bestia musculosa casi erguida, naranja y marrón; mechón recogido como cresta, cuernos de carnero, puños grandes.

ESTILO: igual que la imagen adjunta: 2D limpio tipo anime, contorno oscuro grueso, colores planos con sombreado suave. Cuerpo entero, tres cuartos mirando a la izquierda. Fondo blanco liso, sin texto. Diseños originales, sin parecido con criaturas de otras sagas.
```

### 3. Formas finales (segunda mitad)
```text
Haz otra lámina igual que la anterior (3 columnas y 2 filas, mismo estilo, tamaño y rasgos comunes de Ferin) con las otras 6 evoluciones FINALES:

1. AQUA: cuerpo alargado y fluido tipo nutria, azul y crema; mechón en forma de ola, cuernos de coral, cola de aleta.
2. TERRA: cuadrúpedo bajo, ancho y acorazado, marrón y ocre; mechón de cristales blancos, cuernos de roca.
3. MACHINA: cuerpo de placas articuladas gris acero con detalles de cobre; mechón de filamentos luminosos, cuernos de metal.
4. UMBRA: pantera fina y elegante, violeta oscuro; mechón de humo morado claro, cuernos en forma de luna. Misteriosa, no malvada.
5. GLACIES: lobo de pelaje denso, azul hielo y blanco; mechón de escarcha, cuernos de hielo transparente.
6. LUX: ciervo alto y majestuoso, blanco y rosa muy claro con dorado; mechón luminoso, astas doradas y un halo entre ellas.

Las 6 deben distinguirse entre sí y de las 6 anteriores solo por su silueta. Fondo blanco liso, sin texto.
```

### 4. Evoluciones intermedias
Adjuntar Ferin y la lámina final que corresponda.
```text
Dibuja la evolución INTERMEDIA de cada una de las 6 criaturas de esta lámina, en el mismo orden y con la misma distribución de 3 columnas y 2 filas.

Cada una es un adolescente a medio camino entre Ferin y su forma final: más alta y delgada que Ferin, con los cuernos a medio crecer, el mechón empezando a transformarse en su elemento y aproximadamente la mitad del color nuevo. Menos detalles y menos imponente que la final. Mismo estilo, fondo blanco liso, sin texto.
```
