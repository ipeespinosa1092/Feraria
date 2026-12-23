# Paso 6 — Rangos y habilidades

**Estado: aprobado por Felipe el 23-12-2026 y terminado en el PC. Sin publicar.**
Las reglas vigentes están en `docs/REGLAS.md` (sección 5) y los números, en `src/data/ranks.ts` y `src/data/abilities.ts`. Este documento queda como la propuesta que se aprobó.

## Objetivo
Que repetir un mapa sirva para algo más que buscar cartas: usar una especie la hace subir de rango, el rango la hace más fuerte y le da habilidades que se notan en el combate.

## Decisiones para Felipe
| | Pregunta | Propuesta |
|---|---|---|
| 1 | ¿Cuánto mejora cada rango? | +5 % en las cuatro estadísticas. En S, +20 % |
| 2 | ¿Cuánto cuesta subir? | La criatura que más lucha llega a C en unas 2 vueltas y a S en unas 36 |
| 3 | ¿Cuánto da transformar una carta repetida? | Común 100 puntos, rara 250, épica 600, mítica 1.500 |
| 4 | ¿Te gustan las habilidades de cada criatura y las 6 nuevas? | Tablas de la parte C |
| 5 | ¿Tienen habilidades los rivales? | No en el mapa 1. Todos siguen en rango D |

## Parte A · Subir de rango
**Puntos.** Los gana la especie que está luchando cuando cae el rival. Las que esperan no ganan.

| Rival vencido | Puntos |
|---|---:|
| Criatura salvaje | 10 |
| Cada criatura del rival o del soldado | 15 |
| Cada criatura del entrenador de Fera | 20 |
| Alfa | 40 |
| Creddie | 60 |

Una vuelta entera reparte 275 puntos entre todo el equipo. En las pruebas, la criatura que más lucha se lleva algo menos de la mitad.

| Rango | Puntos en total | Vueltas si es la que más lucha | Vueltas si las seis se reparten los combates |
|---|---:|---:|---:|
| C | 250 | 2 | 6 |
| B | 800 | 7 | 18 |
| A | 2.000 | 16 | 44 |
| S | 4.500 | 36 | 98 |

- Las vueltas de la tabla son sin transformar cartas. Transformando todas las repetidas, las comunes van más o menos el doble de rápido.
- Los puntos no dependen del nivel del rival. Así los mapas con niveles más altos no regalan el rango S.
- Los puntos se guardan al momento y no se pierden al caer derrotado.
- El rango sube al terminar el combate, con un aviso: el rango nuevo, lo que mejora y la habilidad ganada. Vale desde el combate siguiente y conserva el porcentaje de vida.
- Todas las partidas actuales empiezan en D con 0 puntos, porque no se guardaba con quién se había luchado.

**Transformar.** Desde el álbum se gasta una carta repetida y su especie gana puntos. Pide confirmación y no se puede deshacer. No deja gastar la última copia ni una que esté en el equipo de la vuelta. Si es shiny o tiene mejores valores que las que quedan, avisa. Al pasar de cinco copias se podrá elegir entre transformar una y apartarla para vender, como ahora.

**Evoluciones.** Mientras luche como Harrowhare, los puntos son para Harrowhare. Su rango es el más alto entre el ganado por ella y uno menos que el de Hopkit. Con Hopkit en D o en C, Harrowhare empieza en D. Cuando el rango le llega por Hopkit, sus puntos suben hasta el mínimo de ese rango y sigue desde ahí.

## Parte B · Qué mejora el rango
+5 % por rango en Vida, Ataque, Defensa y Velocidad, además de los valores individuales y el shiny. Ejemplo con un Hopkit de nivel 15 y valores individuales de 5:

| Rango | Vida | Ataque | Defensa | Velocidad |
|---|---:|---:|---:|---:|
| D | 48 | 60 | 41 | 60 |
| C | 49 | 63 | 43 | 63 |
| B | 50 | 66 | 46 | 66 |
| A | 50 | 69 | 48 | 69 |
| S | 51 | 72 | 50 | 72 |

La vida sube poco porque casi toda viene del nivel. El Rating ya suma puntos por rango, así que esta mejora no se cuenta otra vez en él.

## Parte C · Habilidades
Se acumulan: en rango S la criatura tiene las cuatro. Empiezan a funcionar las 30 que ya estaban escritas y se añaden 6.

**Habilidades nuevas**

| Nombre | Qué hace |
|---|---|
| Carrerilla | Si ataca antes que la rival, hace un 20 % más de daño |
| Al acecho | Su primer ataque contra cada rival es siempre un golpe crítico |
| Gallito | Al vencer a una rival, sube un escalón su Ataque hasta el final del combate |
| Cosecha | Al vencer a una rival, recupera un 20 % de su vida |
| Saqueo | Hace un 25 % más de daño a rivales con un estado alterado o alguna estadística bajada |
| Pachorra | Mientras sea más lenta que la rival, recibe un 20 % menos de daño |

**Criaturas que aún no tenían habilidades**

| Criatura | C | B | A | S |
|---|---|---|---|---|
| Leafis | Garra afilada | Antídoto | Afinidad | Al acecho |
| Acornet | Piel dura | Antídoto | Regeneración | Selva viva |
| Chickling | Intimidar | Garra afilada | Coraje | Gallito |
| Rakkit | Primer paso | Sombra | Instinto | Saqueo |
| Capynap | Piel dura | Mente clara | Pachorra | Montaña |
| Hopkit | Viento de cola | Garra afilada | Coraje | Carrerilla |
| Harrowhare | Viento de cola | Garra afilada | Carrerilla | Corazón salvaje |
| Sheafy | Cuerpo sano | Piel dura | Regeneración | Cosecha |
| Tidlet | Absorber agua | Garra afilada | Afinidad | Marea |

**Cambios en las que ya tenían.** La primera habilidad tiene que notarse, y curarse cada turno no debe llegar pronto:
- **Glidelon:** Piel dura, Antídoto, Fotosíntesis, Selva viva (antes empezaba con Antídoto y tenía Fotosíntesis en B).
- **Pyrewt y Magmanis:** Afinidad, Sangre caliente, Tenacidad, Núcleo de magma (antes empezaban con Sangre caliente).
- Creddie, Falkryo, Bouldrino, Axozap, Cuprynx, Umbrake y Tigrit no cambian.

**Cómo se aplican**
- «Al empezar el combate» y «primer turno» cuentan una vez por cada rival, la primera vez que esa criatura se enfrenta a él. Salir y volver a entrar no las repite.
- Lo que Tormenta glacial se sube a sí misma ocurre una sola vez por combate.
- Tenacidad funciona una vez por combate.
- Los aumentos de daño por habilidad se suman, con un máximo del 60 %.
- Absorber agua recupera un cuarto de la vida máxima, como mucho una vez por turno.
- Las que saltan «al golpear» o «al recibir un golpe» lo hacen una vez por ataque, aunque golpee varias veces.
- Tormenta eléctrica suma 30 puntos a la probabilidad de los ataques que ya paralizaban.
- Primer paso contra un ataque que también va primero: decide la Velocidad.

## Parte D · Cómo se ve
- **Carta:** el rango de arriba a la derecha pasa a ser el real. En rango S la carta es full-art: la ilustración ocupa la carta entera, con el fondo de su mapa detrás y los datos encima.
- **Al lado de la carta**, en el álbum y en Equipo → Carta: barra con los puntos que faltan para el rango siguiente y las cuatro habilidades. Las que faltan salen en gris con su rango.
- **Combate:** cuando una habilidad actúa, sale un aviso corto con su nombre. El rango se ve en el panel de tu criatura.
- **Álbum:** botón «Transformar» en las cartas repetidas.
- **Enciclopedia:** las habilidades se siguen pudiendo editar allí, y también las de las criaturas del mapa 1.

## Dificultad
Con un equipo de seis cartas ya aseguradas, el jugador automático completa el mapa 1 entre 93 y 97 de cada 100 veces **sin rangos** (240 vueltas por ruta, atacando siempre). Con todo el equipo en C o más, casi siempre. El rango hará más fáciles y rápidas las repeticiones, que es lo que se busca, pero no convierte el mapa 1 en un reto. No se retoca aquí: se revisará cuando Ferin sea el inicial, y el efecto del rango se verá de verdad en el mapa 2.

## Orden de trabajo
Un commit por parte, probando el juego en cada una:
1. Puntos, rango, mejora de estadísticas y aviso de subida.
2. Habilidades en combate, por grupos, con una prueba automática para cada una.
3. Pantallas: barra de rango, habilidades, transformar y carta full-art.
4. Prueba con partidas y copias de seguridad anteriores.

## Terminado cuando
- Los puntos los gana solo la que lucha, y se conservan tras una derrota y al cerrar el juego.
- Todas las copias de una especie comparten rango y dos especies distintas no.
- Hopkit en A da a Harrowhare el rango B, y al llegar a S la sube a A.
- Las 36 habilidades hacen lo que dice su descripción y el combate avisa cuando actúan.
- Transformar gasta una sola carta, suma sus puntos y nunca deja una especie sin copias.
- La carta en rango S se ve full-art en el álbum y en Equipo, en móvil y en PC.
- Las partidas y copias anteriores se abren sin perder nada, con todo en rango D.
- Funciona con el dedo, con teclado y con ratón.

## Fuera de este paso
Tienda y venta de cartas, medidor de la mítica, rivales con rango o habilidades, discos, tipo secundario, Ferin, mapa 2 y el resto de evoluciones.
