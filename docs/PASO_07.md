# Paso 7 — Tokens, tienda, medidor de la mítica y eventos

**Estado: propuesta de Claude del 23-12-2026. Falta el OK de Felipe. No hay nada programado.**
Las reglas ya decididas están en `docs/REGLAS.md` (secciones 3, 7, 8, 10 y 11b) y no se repiten aquí. Los números de este documento que no estén allí son propuestas para probar.

## Objetivo
Cerrar el mapa 1: que cada vuelta dé algo que gastar, que no haya dos vueltas iguales y que se vea cuánto falta para Capynap.

## Por qué este paso y no otro
- **Ferin** es lo siguiente más importante, pero hacen falta sus dibujos y cerrar su diseño. Los dibujos se pueden ir haciendo mientras se construye este paso (`docs/FERIN.md`).
- **Mapa 2:** su diseño está congelado hasta haber jugado entero el mapa 1. Este paso añade lo que le falta al 1.
- **Este paso** no necesita arte nuevo y casi todas sus reglas están decididas.

## Decisiones para Felipe
| | Pregunta | Propuesta |
|---|---|---|
| 1 | ¿Cuántos tokens da cada combate? | Tabla de la parte A. Unos 100 por vuelta completa |
| 2 | ¿Por cuánto se vende una carta? | Común 10, rara 30, épica 80, mítica 300. Shiny, diez veces más |
| 3 | ¿Qué sobres abren la tienda? | Cinco. El de iniciales espera a que haya tres liberados |
| 4 | ¿A qué ritmo se llena el medidor? | En unas 30 vueltas |
| 5 | ¿Cuántos eventos por vuelta? | Uno seguro y un 15 % de que salga otro |

## Parte A · Tokens
Se ganan al terminar cada combate y se conservan al perder.

| Combate ganado | Tokens |
|---|---:|
| Criatura salvaje | 3 |
| Rival | 10 |
| Soldado de la Estirpe | 10 |
| Alfa | 15 |
| Creddie o el entrenador de Fera | 35 |

Las diez salvajes y todos los demás suman 100. La cantidad de tokens se ve en el menú de mapas, en la tienda y en la pausa.

## Parte B · Vender cartas
Precio = base de su rareza × valores individuales × 10 si es shiny.
- **Base:** común 10, rara 30, épica 80, mítica 300. Los iniciales, 80.
- **Valores individuales:** de la mitad del precio con los peores a una vez y media con los mejores.
- Se vende desde el álbum, junto a «Transformar», y al pasar de cinco copias. Siguen valiendo las mismas protecciones: nunca la última copia ni la que está en el equipo, y aviso si es shiny o la mejor.
- Las cartas que ya se habían apartado para vender se cobran solas la primera vez que se abra la partida.
- Un sobre de 80 tokens da cartas que se venden por unos 15 de media. No se puede ganar dinero comprando y vendiendo.

## Parte C · Tienda
Se abre desde el menú de mapas. Las cartas compradas van directas al álbum, ya aseguradas. Los sobres se abren con la misma animación.

| Sobre | Contenido | Tokens |
|---|---|---:|
| Suelto | 1 carta | 80 |
| Triple | 3 cartas | 200 |
| De copias | 1 carta de una especie que ya tienes. Sirve para subir de rango | 100 |
| Raro | 1 carta rara o mejor | 300 |
| Shiny | 1 carta con 1 posibilidad entre 5 de ser shiny | 1.500 |

- Los precios del suelto, el triple y el raro ya estaban decididos. Los otros dos son propuesta.
- Hasta que exista el mapa 2, todos dan cartas de Los trigales. La ventaja sobre los sobres gratis es que la carta queda asegurada y que eliges el tipo de sobre.
- Creddie no sale en estos sobres: sigue saliendo solo al jugar el mapa.
- **De iniciales (4.000):** se ve cerrado con «Libera a tres iniciales». Hoy solo existe Creddie, y encontrarlo jugando es más rápido.
- Los sobres por tipo y por rol quedan para cuando haya más mapas: con ocho especies, casi no hay entre qué elegir.

## Parte D · Medidor de la mítica
Barra con porcentaje en el menú de mapas, junto a Los trigales, y en el álbum.

| Qué lo llena | Sube |
|---|---:|
| Completar el mapa | 1 % |
| Vencer al Alfa | 0,5 % |
| Asegurar una especie nueva del mapa | 2 % |
| Asegurar una repetida | 0,3 % |
| Subir una especie del mapa a C / B / A / S | 1 / 2 / 4 / 8 % |

La probabilidad en cada sobre sube con la barra como dice REGLAS, con el empujón contra la mala racha. Comprobado con 20.000 partidas simuladas de tres sobres por vuelta: la barra se llena en unas 30 vueltas y la primera Capynap sale de media en 28. La mitad de las veces antes de 26 y 1 de cada 10 veces después de 51.

Las cartas compradas no llenan la barra. Las partidas actuales empiezan con lo que ya tienen: especies, copias, rangos y mapas completados.

## Parte E · Eventos del mapa
Se sortean al empezar la vuelta y aparecen en una zona distinta cada vez, siempre en un sitio que no corta el paso. No se avisa de dónde.

| Evento | Posibilidad | Qué ocurre |
|---|---:|---|
| Mercader | 40 % | Vende por tokens. Cada cosa, una vez por vuelta |
| Cofre especial | 35 % | Da una de estas cosas: 40 tokens, una poción y un revivir, la cura de estados o un sobre individual |
| Criatura rara | 25 % | Combate opcional contra una especie rara con toda su vida, rango C y su primera habilidad. Suelta un sobre con carta rara o mejor |

- **Mercader:** poción 15, revivir 25, cura de estados 30 y sobre individual 60. El sobre cuesta menos que en la tienda porque su carta hay que asegurarla.
- **Cura de estados:** objeto nuevo de la Mochila. Quita quemado, envenenado, paralizado o dormido a una criatura.
- **Criatura rara:** Acornet, Chickling o Tidlet, un nivel por encima de los salvajes de su zona. Da los tokens y los puntos de rango de un rival. Es la primera rival con habilidad.
- **Dibujos:** el mercader se compone con un personaje y un carro que ya están en los recursos. La criatura rara usa su dibujo con un brillo.

## Orden de trabajo
Un commit por parte, probando el juego en cada una:
1. Tokens y venta.
2. Tienda.
3. Medidor.
4. Eventos y cura de estados, revisando a ojo cada zona donde puedan salir.
5. Prueba con partidas y copias de seguridad anteriores.

## Terminado cuando
- Una vuelta completa da 100 tokens y se conservan al perder y al cerrar el juego.
- Ninguna compra o venta se puede cobrar dos veces, tampoco cerrando el juego a mitad.
- No se puede comprar sin tokens, ni vender la última copia o la del equipo.
- La barra sube con cada cosa de la tabla y cambia la probabilidad real de los sobres.
- Cada vuelta tiene al menos un evento, accesible y que no tapa ningún camino, puerta ni objeto.
- Continuar una vuelta conserva sus eventos y lo que ya se ha comprado o abierto.
- Las partidas y copias anteriores se abren sin perder nada.
- Funciona con el dedo, con teclado y con ratón, en móvil y en PC.

## Fuera de este paso
Ferin, mapa 2, tipo secundario, discos, caramelos, sobres por tipo y rol, más evoluciones y jugar entre dos.
