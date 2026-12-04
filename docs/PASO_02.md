# Paso 2 — Combate suelto

## Objetivo
Un combate uno contra uno, fuera del mapa, con las criaturas reales. Es el corazón del juego: si esto no divierte, lo demás no lo arregla. Va antes que el mapa a propósito.

## Flujo de pantallas
Título → "Empezar" → **Selección de prueba** → **Combate** → **Resultado** → volver a Selección.
La pantalla "Próximamente" desaparece.

### Selección de prueba
- Eliges tu criatura y la rival entre las 7 disponibles. Botón "Aleatoria" para la rival.
- Cada criatura se muestra con su sprite, nombre y símbolo/color de tipo (formas simples por ahora).
- Es una pantalla de pruebas: no tiene que ser bonita, pero sí cómoda en el móvil.

### Combate
- Tu criatura abajo a la izquierda, mirando a la derecha (los sprites miran a la izquierda: voltéala). La rival arriba a la derecha, mirando a la izquierda.
- Cada criatura con su panel: nombre, nivel y barra de vida con números (PS actuales / máximos).
- Barra de vida: verde por encima del 50 %, amarilla entre el 50 y el 20 %, roja por debajo del 20 %. Baja de forma animada, no de golpe.
- Dos botones de ataque grandes, cada uno con nombre, tipo (color) y potencia.
- Caja de mensajes abajo: "¡Falkryo usa Ataque Ventus!", "¡Es muy eficaz!", "No es muy eficaz…", "¡Ha fallado!", "¡Umbrake se ha debilitado!". Se avanza tocando la pantalla.
- Fondo: degradado suave y neutro. Sin arte de fondo todavía.

### Resultado
"¡Has ganado!" o "Has perdido", con el sprite de la criatura ganadora, y botón para volver a Selección.

## Animaciones (todo por código, los sprites son estáticos)
- Entrada: cada criatura entra deslizándose a su sitio al empezar.
- Respiración: un ligero estiramiento vertical continuo mientras está viva.
- Golpe: la que recibe tiembla y parpadea en blanco; la que ataca hace un pequeño embiste hacia la rival.
- KO: se hunde hacia abajo y se desvanece.
- Los sprites son pixel art: al ampliarlos, sin difuminar (escalado por vecino más próximo) y a un múltiplo entero de 96 px. La interfaz (textos, botones, barras) en estilo moderno, no pixel art.

## Reglas del combate (PROVISIONALES, todo en archivos de datos)
Todos los números de este apartado van en archivos de datos o de configuración, no metidos en la lógica, porque se van a ajustar después de jugar.

- Turnos: actúa primero la de más Velocidad; si empatan, al azar.
- Rival: elige uno de sus dos ataques al azar.
- Ambas criaturas a nivel 5.
- Ataques: cada criatura tiene 2, los dos de su tipo principal.
  - Básico: potencia 40, precisión 100 %. Nombre provisional "Golpe <Tipo>".
  - Potente: potencia 70, precisión 85 %. Nombre provisional "Ataque <Tipo>".
- Daño (fórmula estilo Pokémon simplificada):
  daño = ((2 × nivel / 5 + 2) × potencia × Ataque / Defensa / 50 + 2) × bono de tipo propio × eficacia × aleatorio(0,85–1,00)
  - Bono de tipo propio: ×1,2 si el ataque es del tipo principal del atacante.
  - Eficacia: ×1,5 si vence, ×0,5 si el rival lo resiste, ×1 si no. En defensa solo cuenta el tipo principal del defensor.
  - Mínimo 1 de daño.
- PS máximos = Vida × 2 × nivel / 100 + nivel + 10.
- **Objetivo de equilibrio:** un combate entre criaturas sin ventaja de tipo debe durar entre 3 y 6 turnos. Si con esta fórmula no se cumple, ajusta los números de la configuración (no la estructura) y dime qué has cambiado.

### Tabla de tipos (provisional, en un archivo de datos)
- Ignis vence a Natura y Glacies.
- Aqua vence a Ignis y Terra.
- Natura vence a Aqua y Machina.
- Terra vence a Ignis y Fulgur.
- Ventus vence a Terra y Fulgur.
- Glacies vence a Ventus y Natura.
- Fulgur vence a Aqua y Machina.
- Machina vence a Glacies y Ventus.
- Fortis vence a Umbra. Umbra vence a Lux. Lux vence a Fortis.
- Fera no vence a nadie. Sus ataques hacen ×0,5 a Terra y Machina. Solo le vence Fortis. Fera y Umbra se resisten mutuamente.
- "Le vencen" es lo inverso de "vence": si Ignis vence a Natura, un ataque Ignis contra Natura hace ×1,5 y un ataque Natura contra Ignis hace ×0,5.
- Todo lo demás, ×1.

### Las 7 criaturas (estadísticas provisionales: 225 puntos según el rol)
| Criatura | Carpeta | Tipo principal | Rol | Vida | Ataque | Defensa | Velocidad |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Creddie | `Creddie` | Fera | Equilibrado | 57 | 56 | 56 | 56 |
| Falkryo | `Falkryo` | Ventus | Atacante | 50 | 70 | 40 | 65 |
| Glidelon | `Glidelon` | Natura | Equilibrado | 57 | 56 | 56 | 56 |
| Bouldrino | `Bouldrino` | Terra | Defensivo | 65 | 45 | 75 | 40 |
| Axozap | `Axozap` | Aqua | Equilibrado | 57 | 56 | 56 | 56 |
| Cuprynx | `Cuprynx` | Fulgur | Atacante | 50 | 70 | 40 | 65 |
| Umbrake | `Umbrake` | Umbra | Atacante | 50 | 70 | 40 | 65 |

## Arte
- Sprites en `..\02_Criaturas\<Carpeta>\<nombre>_sprite.png` (nombre de archivo en minúsculas). No los modifiques: cópialos a `public\assets\criaturas\<nombre>.png`.
- Antes de usarlos, comprueba que cada uno mide 96×96 y tiene fondo transparente. Dime cuáles no cumplen. Si alguno falla, úsalo igualmente y avísame; no lo arregles tú.
- Ojo: el sprite normal de Cuprynx pesa mucho menos que los demás. Revisa si está bien.
- No uses las ilustraciones ni los sprites shiny en este paso.

## Terminado cuando
- Desde el móvil, con el enlace público: elijo a Creddie contra cualquiera, juego el combate entero tocando la pantalla, veo las animaciones, gano o pierdo y vuelvo a elegir.
- Las ventajas de tipo se notan: Axozap contra Bouldrino gana con claridad.
- Commit y push hechos.

## Fuera de este paso
Mapa, equipo de varias criaturas y cambios, experiencia y subida de nivel, objetos, cuarto comando, shiny, cartas, guardado, sonido.
