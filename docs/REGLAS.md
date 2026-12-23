# Feraria · Reglas del juego (fuente única)

Actualizado: 23-12-2026 (creado el 09-12-2026; incluye las decisiones del 16, 17 y 18-12 y la tabla de tipos completa). Unifica el código publicado en GitHub, las decisiones del chat del proyecto y las respuestas de Felipe a las preguntas de jugador.

**Cómo se usa este archivo**
- Vive en el repositorio como `docs/REGLAS.md` y en el proyecto como `claude/reglas-del-juego.md`. Es la única lista de reglas: si algo contradice a otro documento, manda esto.
- Claude Code lo lee al empezar cada sesión. Si cambia una regla mientras construye, actualiza este archivo en el mismo commit. Publica solo cuando Felipe lo pida y el paso esté terminado.
- El chat del proyecto lo lee desde GitHub antes de preparar un brief.
- `FERARIA_MASTER.md` y cualquier otro documento del repositorio no copian reglas: remiten a este archivo. Si un documento dice otra cosa, manda esto.
- Estado de cada regla: **[hecho]** ya está en el juego publicado · **[decidido]** acordado, falta programarlo · **[pendiente]** sin cerrar.

---

## 1. Estructura de una partida
- [decidido] 12 mapas. Cada mapa tiene un tipo dominante (~60 % de sus criaturas). Calendario [decidido 22-12-2026, sustituye al anterior]: 1 Fera · 2 Natura · 3 Ventus · 4 Ignis · 5 Fulgur · 6 Fortis · 7 Aqua · 8 Terra · 9 Machina · 10 Umbra · 11 Glacies · 12 Lux. Criterio: el tipo de un mapa no pierde contra el del siguiente; casi todos los saltos son neutros.
- [decidido 22-12-2026] Jefe final de cada mapa: el inicial del tipo de ese mapa, sombreado. Al vencerlo se le quita la oscuridad y queda liberado. Lista y carta en la sección 11.
- [decidido 22-12-2026] Una vez liberado, el jefe final de ese mapa pasa a ser un entrenador especializado en el tipo del mapa, como un líder de gimnasio. Se le puede combatir todas las veces que se quiera, pero cada revancha exige volver a completar el mapa entero. [pendiente] Nombres, equipos, niveles y premio.
- [decidido] Una vuelta a un mapa dura 10-15 minutos (mapa 1).
- [decidido] Cada mapa está hecho de zonas pequeñas (una pantalla cada una), unas obligatorias (cerradas con cadenas hasta cumplirlas) y otras opcionales. [hecho] Mapa 1: 16 zonas en laberinto (brief `docs/MAPA1_V2.md`).
- [decidido] Al empezar un mapa eliges el equipo, máximo 6, entre el inicial y las cartas aseguradas en el álbum. En el mapa 1 todas empiezan a nivel 5.
- [decidido] Derrota (todo el equipo a 0): vuelves al inicio, el mapa se reinicia entero y pierdes las cartas que no aseguraste en una hoguera.
- [decidido] Hoguera: cada hoguera se usa una vez por vuelta; cura, revive (también los estados alterados) y asegura las cartas conseguidas hasta ese momento.
- [decidido 16-12-2026] El número de hogueras no es fijo: cada mapa tiene las que pida su dificultad (el mapa 1 v2 tiene 2).
- [decidido] Minijefe opcional: avisa de la recompensa y solo lucha si interactúas.
- [decidido 19-12-2026] Rivales del mapa 1: el rival lleva 2 criaturas, el soldado de la Estirpe 3 (niveles 11, 11 y 12) y el jefe (Creddie, nivel 14) lucha solo. Lo mismo vale para la criatura dominante o el inicial sombreado de cada mapa: lucha sola pero tiene que costar, que haya que jugar bien. Lo compensa un refuerzo por estar corrompido. [en prueba] Los refuerzos provisionales sin rangos se detallan debajo.
- [decidido] Desde el mapa 2 eliges camino: cambia parte de las criaturas y el maestro, no el tipo dominante.

- [hecho 22-12-2026] En el mapa 1 solo Creddie aparece en sombra. Las criaturas salvajes comunes combaten al tocarlas. Ante el rival y el soldado, pulsa acción para hablar y confirma el diálogo para luchar.
- [hecho 22-12-2026] Al caer la criatura activa, eliges entre las que siguen con vida sin gastar otro turno. La barra azul muestra el progreso de experiencia de la activa. Cada victoria sobre una criatura anuncia el reparto y las subidas de nivel.

- [hecho 22-12-2026] En el mapa se corre manteniendo Z al moverse. C permite interactuar y confirmar. X abre la pausa o vuelve atrás en los menús. En combate X permite elegir un cambio de criatura cuando es posible.
- [en prueba 22-12-2026] Cada puesto salvaje del mapa 1 se sortea por separado al empezar la vuelta entre las ocho especies de etapa 1, con los pesos de los sobres individuales sin incluir a Creddie. Se conserva el resultado durante la vuelta. Los encuentros especiales mantienen sus equipos.

### Ajustes de prueba del mapa 1 · 20-12-2026
- [decidido para probar] Las criaturas salvajes comunes tienen la mitad de vida. Poción recupera media vida y Revivir devuelve la mitad. La primera entrada al Pastizal del Alfa recupera al equipo una vez sin asegurar cartas.
- [en prueba] Los niveles 6 a 15 se alcanzan con 200 · 440 · 720 · 880 · 1.040 · 1.360 · 2.840 · 4.040 · 5.040 · 5.960 puntos de experiencia, respectivamente. El Alfa tiene un 55 % más de vida y un 15 % más en el resto. Creddie tiene un 52 % más de vida, un 6 % más de ataque y un 15 % más de defensa y velocidad. Los equipos y ataques son provisionales. El Alfa y Creddie pueden usar su curación una vez cada uno.
- [decidido para probar] Sobres con cuatro comunes y tres raras, pesos 70 y 25 por especie, y Capynap según el medidor (sección 8). Falta la épica. Al superar cinco copias se elige cuál vender o transformar.
- [decidido] Partida nueva permite borrar toda la aventura local y volver a elegir inicial. Reiniciar vuelta conserva las cartas aseguradas y el inicial.

## 2. Equipo
- [decidido] Máximo 6 criaturas. El líder aparece primero, con su tarjeta un 25 % más grande.
- [hecho, 23-12-2026] En Pausa → Equipo, al pulsar una criatura salen tres opciones: **Carta** (verla), **Ataques** (elegir cuáles lleva, con el color y el icono de su tipo) y **Mover** (cambia de sitio con otra). La que queda la primera es la líder y necesita tener vida.
- [decidido] Al entrar en combate, solo se ve el brazo del protagonista lanzando la carta desde la izquierda y la criatura aparece con efectos de su tipo.
- [decidido] Sin repetir especie: puedes llevar Sheafy y Sheavole a la vez, pero no dos Sheafy.
- [hecho 23-12-2026] Una carta evolucionada no puede empezar un mapa si el nivel de salida es menor que su nivel de evolución. En el mapa 1 se sale a nivel 5, así que Harrowhare no se puede elegir.

## 3. Combate
- [decidido 20-12-2026] En combate se ven la barra y los puntos de vida actuales y máximos de tu criatura. Del rival solo se ve la barra de vida, sin cifras.
- [decidido 22-12-2026] Vida propia abajo a la izquierda y rival arriba a la derecha. Los botones solo muestran el tipo y el nombre. Al pie aparecen la potencia, la precisión y el efecto del ataque seleccionado. Los cuatro ataques se distribuyen en una cuadrícula compacta 2×2 abajo a la derecha. Al actuar se muestra la vida de quien recibe el efecto y la narración ocupa la parte inferior.
- [hecho] Uno contra uno, por turnos. Ataca primero el que tiene más Velocidad (algunos ataques "atacan primero").
- [hecho] Cada criatura lleva 4 ataques.
- [decidido] En tu turno: atacar (uno de los 4) o cambiar de criatura. Cambiar gasta el turno.
- [hecho] Los ataques tienen usos limitados (PP), que se restablecen al empezar cada combate.
- [hecho, 23-12-2026] Los ataques potentes tienen menos usos que los flojos, y todos tienen 5 como mínimo. Van de 5 a 20; están en la columna Usos de `datos/ataques.csv`.
- [hecho, 16-12-2026] Sin PP en los 4 ataques: puede usar un golpe de emergencia, un ataque débil sin tipo que le quita un poco de vida a ella misma. Potencia 40 y rebote de 1/4 del daño hecho.
- [decidido] Los objetos solo se usan fuera de combate (curar, revivir…). En combate no los usa nadie, ni tú ni el rival.
- [hecho] Estados alterados: quemado (pierde 1/12 de vida por turno y pega un 25 % menos), envenenado (pierde 1/8 por turno), paralizado (mitad de velocidad y 1 de cada 4 turnos no se mueve), dormido (1-3 turnos sin actuar).
- [decidido 16-12-2026] Los estados alterados siguen después del combate y por el mapa: solo se curan en una hoguera o con un objeto. Quemado y envenenado solo quitan vida dentro de los combates, nunca al moverse por el mapa (16-12-2026). [decidido 16-12-2026] Un solo objeto que cura todos los estados, raro. [hecho 23-12-2026] Se llama «Cura de estados». En el mapa 1 la vende el mercader o sale en el cofre especial.
- [hecho] Ataques con efectos: subir o bajar Ataque, Defensa o Velocidad (escalones de −3 a +3), curar la mitad de la vida, drenar, rebote, golpe crítico fácil, varios golpes.
- [hecho] Daño: fórmula tipo Pokémon con nivel, potencia, Ataque/Defensa, ×1,2 si el ataque es del tipo principal del atacante, ×1,5 si es muy eficaz, ×0,5 si no es muy eficaz, crítico ×1,5 (1/16), y un azar de 0,85-1. Números en `src/data/battleConfig.ts`.
- [decidido 08-12-2026] Tabla de 12 tipos aprobada por Felipe. «X vence a Y»: el ataque de X contra Y hace ×1,5 y el de Y contra X hace ×0,5.
  - Ignis vence a Natura, Glacies y Umbra.
  - Aqua vence a Ignis y Terra.
  - Natura vence a Aqua y Machina.
  - Terra vence a Ignis, Fulgur y Lux.
  - Ventus vence a Terra, Fulgur y Fortis.
  - Glacies vence a Ventus y Natura.
  - Fulgur vence a Aqua y Machina.
  - Machina vence a Glacies y Ventus.
  - Fortis vence a Umbra, Glacies y Fera.
  - Umbra vence a Lux y Natura.
  - Lux vence a Fortis y Machina.
  - Fera no vence a nadie. Casos especiales: Fera pega ×0,5 a Terra, Machina y Umbra; Umbra pega ×0,5 a Fera.
  - OJO: `src/data/types.ts` del juego (09-12) aún tiene la tabla anterior. Le faltan Ignis>Umbra, Terra>Lux, Ventus>Fortis, Fortis>Glacies, Umbra>Natura y Lux>Machina.
  - Vigilar al probar: Glacies queda frágil y Fortis es la Esencia más fuerte. Si Fortis domina, quitar primero Fortis>Glacies. La tabla no se rediseña hasta haber jugado el mapa 1.
- [decidido 16-12-2026, números propuestos por Claude] El tipo secundario también cuenta, pero menos (sustituye a «en defensa solo cuenta el principal»):
  - Ataque del mismo tipo: ×1,2 si es del tipo principal, ×1,1 si es del secundario.
  - Defensa: el tipo principal aplica ×1,5 (débil) o ×0,5 (resiste); el secundario ×1,25 o ×0,8. Se multiplican: débil en los dos ×1,875; débil en el principal y resiste con el secundario ×1,2; resiste en los dos ×0,4.
  - Pendiente de programar en el juego (`Battle.ts` solo mira el tipo principal).
- [decidido] Barra de vida verde > 50 %, amarilla 20-50 %, roja < 20 %.
- [decidido] Experiencia: la criatura que lucha se lleva la experiencia entera y el resto del equipo la mitad.

## 4. Ataques
- [hecho] Las especies con aprendizaje por nivel (`datos/aprendizaje.csv`) empiezan con los últimos cuatro ataques disponibles. En la aventura se avisa al aprender uno nuevo. Si ya hay cuatro, eliges cuál olvidar o rechazas el nuevo.
- [hecho] Discos de ataque (`datos/discos.csv`): enseñan un ataque y no se gastan. Cada criatura puede usar los discos de su tipo y de los tipos que se le asignen.
- [hecho, precisado el 23-12-2026] Recordador de movimientos gratuito, desde Pausa → Equipo: elige cuáles lleva entre todos los que ha podido aprender hasta su nivel actual.
- [hecho, 23-12-2026] Al volver a empezar un mapa a nivel 5, los ataques vuelven a los de ese nivel. No se recuerdan los cuatro con los que acabó: los aprende de nuevo, o no, según decida el jugador.
- [hecho, 23-12-2026] En casi todas las criaturas, los primeros niveles dan ataques Fera y uno flojo de su tipo. Después aprenden ataques mejores, sobre todo de su tipo.
- [hecho, 23-12-2026] Los ataques que suben o bajan mucho las estadísticas y los que curan vida no se aprenden antes del nivel 20, más o menos.
- [hecho, 23-12-2026] Tiene que haber mucha variedad de ataques de cada tipo: 144, doce por tipo, en `datos/ataques.csv`.
- [decidido] Dos copias de la misma criatura pueden llevar ataques distintos.
- [hecho] Los ataques se editan desde la Enciclopedia del juego (botón Cambios → "Copiar cambios para Claude").

## 5. Criaturas, estadísticas y copias
- [hecho] Estadísticas: Vida, Ataque, Defensa y Velocidad.
- [hecho] Valores individuales: cada criatura concreta saca al azar del 1 al 10 en cada estadística; cada punto suma un 3 % (del +3 % al +30 %).
- [decidido 16-12-2026] Se queda como está programado: +3 % a +30 % por estadística (sustituye al «±25 %» del 09-12).
- [hecho 23-12-2026] La carta. Delante: Rating y nivel arriba a la izquierda, tipo y rango arriba a la derecha, y las estadísticas en 2 × 2 (Vida | Velocidad / Ataque | Defensa) con iconos de colores. Detrás, al girarla: los ataques de su nivel.
- [hecho 23-12-2026] Apertura de sobres: primero se ve la rareza, luego el tipo y al final la carta completa. Se puede saltar con un toque.
- [hecho 23-12-2026] Rating: nota general de la carta, de 0 a 99. Suma tres cosas; los ataques no cuentan. Números en `src/data/rating.ts`.
  - Estadísticas según el papel, hasta 60 puntos, con los valores individuales y el shiny incluidos y sin el nivel. Pesos: atacante, Ataque 40 %, Velocidad 30 %, Vida y Defensa 15 %; defensivo, Defensa 40 %, Vida 35 %, Ataque 15 %, Velocidad 10 %; equilibrado, 27,5 % cada una (suma 110 % para no salir peor que los especialistas). El resultado se multiplica por 0,57.
  - Nivel, hasta 24 puntos, que se alcanzan a nivel 100.
  - Rango: D 0, C 4, B 8, A 12, S 15. La mejora de estadísticas del rango no se cuenta otra vez en el Rating.
- [decidido] Cada carta es individual: las repetidas se guardan (máximo 5 copias por especie) y eliges cuál está activa. Al conseguir la sexta, el juego obliga a vender una. No se puede vender la última copia.
- [hecho 23-12-2026, con Hopkit → Harrowhare] Al evolucionar ganas una carta nueva (la etapa siguiente) con los mismos valores individuales y conservas la original.
- [hecho 23-12-2026, con Hopkit → Harrowhare a nivel 14] La evolución salta al llegar al nivel requerido, también a mitad de un combate si quedan rivales. Al completar un mapa y subir al nivel máximo, se ven las evoluciones que toquen. Tiene su propia animación.
- [hecho 23-12-2026] Cada copia da una sola carta evolucionada. Puede volver a evolucionar en otras vueltas, pero ya no da más cartas. Si se pierde sin asegurar, la copia puede volver a darla.
- [hecho 23-12-2026] Se puede responder «Ahora no». Si esa copia aún no ha dado su carta, se ofrece otra vez al completar el mapa.
- [decidido 23-12-2026] La carta evolucionada nace con un rango menos que la original (Hopkit A → Harrowhare B). Si después sube el rango de la original, la evolucionada sube sola hasta quedar uno por debajo; para pasar de ahí hay que usarla. [hecho 23-12-2026] Desde el rango D se queda en D.
- [decidido] Shiny: 1 de cada 200. +10 % en combate, aura y paleta cambiada; no cambia el borde.
- [decidido] Rango (D → C → B → A → S) por especie: lo comparten todas las copias. Sube combatiendo. En rango S la carta pasa a full-art.
- [hecho, decidido por Felipe el 23-12-2026] Carta de dos tipos: icono principal normal y el secundario más pequeño, abajo a su derecha. El fondo pasa del color del primer tipo al del segundo. Todas las criaturas ocupan un tamaño parecido en el recuadro.
- [decidido 23-12-2026] El rango sube las estadísticas: es la mejora que se nota al repetir un mapa. [hecho, en prueba] Un 5 % por rango en las cuatro (S, +20 %).
- [hecho 23-12-2026, en prueba] Puntos de rango: los gana solo la criatura que está luchando al caer el rival. Salvaje 10; cada criatura del rival o del soldado 15; del entrenador de Fera 20; Alfa 40; Creddie 60. No se pierden al caer derrotado. Totales: C 250, B 800, A 2.000, S 4.500. La mejora se aplica al terminar el combate.
- [decidido 23-12-2026] El rango se mantiene por especie, compartido por todas sus copias. Por eso subirlo tiene que ser difícil.
- [decidido 16-12-2026] Para qué sirve una carta repetida: puede tener mejores valores individuales que la que ya tienes, puede ser shiny, se puede **transformar** (se consume y sube el rango de su especie) o **vender** (tokens), y además suma al medidor de la mítica de su mapa. [hecho 23-12-2026, en prueba] Transformar da: común 100, rara 250, épica 600, mítica 1.500. No se puede con la última copia ni con la que está en el equipo de la vuelta. [propuesta de Claude] Creddie y los demás iniciales dan 250, como una rara.
- [hecho] Habilidades: cada especie gana una en los rangos C, B, A y S (en D no tiene). Se acumulan. Son 36 y todas funcionan en combate: las listas están en `datos/habilidades.csv` y `datos/habilidades_por_criatura.csv`.
- [hecho 23-12-2026] Cómo se aplican: las de «al empezar» y «primer turno» cuentan una vez por rival; Tenacidad y la subida propia de Tormenta glacial, una vez por combate; los aumentos de daño se suman hasta un 60 %; las que saltan al golpear o al recibir un golpe, una vez por ataque. Los rivales del mapa 1 siguen en rango D, sin habilidades, salvo la criatura rara (sección 11b).
- [decidido 16-12-2026] Las habilidades entran todas desde la primera versión (Claude había propuesto dejarlas para después).
- [decidido] Rol: atacante, defensivo o equilibrado (sin sanador).

## 6. Rareza
- [decidido] Va por línea evolutiva: todas las etapas de una línea tienen la misma rareza.
- [decidido] Orden: común < rara < épica < mítica < legendaria. Cuanto más rara, más difícil de conseguir y más fuerte: +30-40 % de estadísticas de común a legendaria a igualdad de etapa.
- [decidido 23-12-2026] Harrowhare tiene 250 puntos de estadísticas. Puede superar a una rara de etapa intermedia porque es una evolución final.
- [decidido 16-12-2026] Álbum plan v5: 291 cartas en 130 familias (98 comunes, 89 raras, 62 épicas de las que 24 son iniciales, 36 míticas, 6 legendarias). Detalle en claude/album-criaturas.md. Con los iniciales de 3 etapas (17-12-2026): 303 cartas, 74 épicas de las que 36 son iniciales.
- [decidido 16-12-2026] Pirámide por cartas: común > rara > épica > mítica > legendaria. Las míticas tienen 3 etapas pero solo se consigue la primera (una por mapa); las otras se ganan evolucionando.
- [decidido] Los 12 iniciales son épicos en todas sus etapas.
- [decidido 16-12-2026] Épicas: por tipo principal, el inicial aparte + 2 familias épicas salvajes (de 1 a 3 etapas; las nuevas, sin evolución).
- [decidido 16-12-2026] Legendarias: 6, todas de doble tipo; sus 6 tipos principales y sus 6 secundarios son distintos y cubren los 12 tipos. En los mapas finales (10, 11 y 12) y Feraxis fuera de mapa. Nunca en sobres.
- [decidido 16-12-2026] Míticas: 12 familias de 3 etapas, una por tipo principal y una por mapa (ver 8).
- [decidido 16-12-2026] Tipos principales equilibrados: 22-26 cartas de cada tipo principal. Cada mapa, ~55-65 % de su tipo dominante.
- [hecho en el álbum y los sobres 22-12-2026] Bordes: común bronce, rara plata, épica oro, mítica morado, legendaria multicolor (intercambiados respecto a antes).

## 7. Conseguir cartas
- [decidido 16-12-2026] Dentro del mapa ya no hay elecciones: lo normal es encontrar **sobres**, que dan 1 sola carta al azar del mapa (cuanto más rara, menos probable). Unos 2-3 sobres por vuelta. Motivo: el mapa 1 solo tiene 8 cartas conseguibles (5 comunes, 2 raras, 1 épica); elegir 1 de 3 entre tan pocas no era una decisión real.
- [decidido 18-12-2026, sustituye al cofre raro con elección de 2 o 3] Hay **sobres individuales** (1 carta al azar) y **sobres de elección** (eliges 1 entre 2, 3 o 4; [pendiente] qué hace subir el número). En el mapa 1 solo hay un sobre de elección, entre 2, y solo si vences al jefe opcional (el alfa). Puede dar cualquier carta del mapa, sin mínimo de rareza: la recompensa es poder elegir.
- [decidido 18-12-2026] Cada común sale más que cada rara, y cada rara más que cada épica, tenga el mapa las especies que tenga: el peso va por especie, no por rareza. [pendiente, propuesta de Claude] Pesos por especie: común 70, rara 25, épica 5. Con eso el mapa 1 (6 comunes, 2 raras, 1 épica) da por sobre individual: cada común 14,7 %, cada rara 5,2 %, la épica 1 %. Con 2 individuales + el sobre del jefe: ~25 vueltas de media para tener las 9 etapas 1; la épica, ~23 vueltas. Calculadora en el Criadero (álbum digital, panel de cada mapa). El primer sobre de la primera partida da siempre carta nueva.
- [decidido 19-12-2026] Era y Charca tienen un sobre individual cada una. El alfa da el sobre de elección entre dos cartas.
- [decidido] En cofres y sobres solo salen etapas 1. Las etapas 2 y 3 solo se consiguen evolucionando.
- [decidido] Las criaturas de los rivales solo se ven: quedan en gris en el álbum, no se consiguen.
- [decidido] Cada carta pertenece a un solo mapa. Ahora mismo, la línea entera pertenece al mapa de su etapa 1.
- [pendiente] Reordenar líneas entre mapas: los mapas 1-5 tienen casi todas las cartas y los 8-12 muy pocas.
- [decidido 19-12-2026] El álbum general se abre a doble página, con 3 × 3 cartas por página (18 huecos en total). Se pasa de página con los botones, las flechas o deslizando horizontalmente sobre el álbum. Las cartas nunca vistas dejan su hueco vacío. El equipo se consulta aparte.
- [decidido] Carta vista = gris en el álbum; conseguida = en color al asegurarla.

## 8. Mítica de cada mapa
- [decidido] Cada mapa tiene una barra visible (con porcentaje) que llenan: vencer el mapa, conseguir cartas del mapa (nuevas y repetidas), vencer minijefes y subir de rango especies de ese mapa.
- [decidido 16-12-2026, sustituye al combate garantizado al 100 %] La mítica no se consigue sí o sí: puede salir en cualquier sobre de su mapa, en cualquier momento, y es tuya sin combate.
- [decidido 16-12-2026] Ritmo: con el medidor vacío, más o menos 1 cada 150 vueltas; con el medidor lleno, 1 cada 25. Con 2-3 sobres por vuelta: 0,27 % por sobre con el medidor vacío y 1,6 % lleno, subiendo en línea recta. (Sustituye a 1 cada 100 → 1 cada 50, que dejaba el medidor casi sin efecto.)
- [decidido 16-12-2026] El medidor no se vacía al conseguirla y la mítica puede salir repetida (copias, shiny, rango, como cualquier carta).
- [decidido 16-12-2026] Empujón contra la mala racha: con el medidor lleno, cada sobre sin mítica suma +0,02 % (propuesta de Claude). Simulado: con el medidor lleno sale de media en ~18 vueltas (la mitad de las veces antes de ~14) y 1 de cada 10 veces tarda más de ~37 vueltas. Sin empujón serían ~25 de media y más de ~57 en la mala racha.
- [hecho 23-12-2026, números en prueba] La barra se ve en el menú de mapas y en el álbum. Sube al completar el mapa (1 %), vencer al Alfa (0,5 %), asegurar una especie nueva (2 %) o repetida (0,3 %) y subir una especie del mapa a C, B, A o S (1, 2, 4 u 8 %). Las cartas compradas no la llenan. La racha se cuenta con el medidor lleno y vuelve a cero cuando sale la mítica. Números en `src/data/economia.ts`.
- [decidido] Idea de ritmo: cuando consigues la mítica del mapa 1 ya vas varios mapas por delante, o llevas días jugando el mapa 1.

## 9. Niveles
- [decidido 22-12-2026] El mapa 12 termina alrededor del nivel 70 y las últimas evoluciones llegan a partir del mapa 7, más o menos. El nivel máximo sigue siendo 100: del 70 al 100 se sube en la fase final (sección 9b).
- [propuesta de Claude 22-12-2026, para probar] Nivel máximo por mapa: 1 → 15 · 2 → 20 · 3 → 24 · 4 → 28 · 5 → 32 · 6 → 36 · 7 → 42 · 8 → 48 · 9 → 54 · 10 → 60 · 11 → 65 · 12 → 70. Sustituye a «mapa 3 hasta ~30, unos +8 por mapa».
- [pendiente, propuesta de Claude] Ninguna tercera etapa antes del nivel 40. Las familias de dos etapas pueden terminar antes (Hopkit → Harrowhare sigue a nivel 14).
- [decidido 17-12-2026] Los iniciales evolucionan a nivel 20 (al final del mapa 2, a adolescente) y a nivel 40 (a adulto; con los niveles nuevos, en el mapa 7). Sustituye a «el inicial evoluciona a nivel 30».
- [decidido] Dentro de una vuelta los niveles suben, pero solo se guardan al superar el mapa.
- [hecho, 23-12-2026] La experiencia se muestra con números grandes y depende del rival: cuanto más nivel, rango y rareza, más da. El ritmo de subida se mantiene parecido. Fórmula en prueba: 40 × nivel del rival × rareza (1 / 1,1 / 1,2 / 1,5) × rango (de 1 a 1,4) × 1,5 si es el Alfa.
- [decidido 23-12-2026] Se retrasan estas terceras etapas: Quercolossus y Granarat a nivel 38; Capyzen, Gallantor, Frondraco y Credator a nivel 40.
- [pendiente de revisar por Felipe] Niveles de evolución que faltaban, propuestos por Claude en `docs/PASO_05.md`.
- [decidido] Toda carta nueva (cofre o sobre) llega a nivel 5. Si te pasas un mapa con ella en el equipo, sube al nivel máximo de ese mapa.
- [decidido] También se puede subir de nivel con caramelos ([pendiente] precio).

## 9b. Fase final
- [decidido 22-12-2026] Después del mapa 12 habrá una fase final de combates muy duros donde llevar las cartas al máximo. [pendiente] Todo lo demás; idea de Felipe: una liga de entrenadores.

## 10. Economía
- [hecho] Tokens por todo lo que haces; se gastan en la tienda. Se conservan al perder.
- [hecho] Vender una copia: el valor depende de la rareza y de lo buenos que sean sus valores individuales; una shiny vale mucho más.
- [decidido] Sobres caros y variados:
  - por mapa y por tipo (la mayoría de cartas de mapas ya vistos, un poco de cartas adelantadas);
  - de iniciales: carísimo, solo iniciales ya liberados (22-12-2026);
  - de rareza asegurada, de rol (atacante/defensivo/equilibrado), de copias (solo criaturas que ya tienes) y shiny (carísimo, mucha más probabilidad de shiny).
  - Legendarias y etapas 2-3 nunca salen en sobres. Las míticas solo salen en los sobres que encuentras jugando su mapa, nunca en los de la tienda (16-12-2026).
- [decidido] Precio en tiempo de juego: sobre más barato ≈ 2-3 vueltas al mapa 1; sobre de iniciales ≈ 40 vueltas.
- [hecho 23-12-2026, números en prueba] Tokens por combate ganado: salvaje 3, rival 10, soldado 10, criatura rara 10, Alfa 15 y combate final 35. Ganarlo todo, sin la criatura rara, da 100.
- [hecho 23-12-2026, números en prueba] Venta: común 10, rara 30, épica o inicial 80, mítica 300. De la mitad a una vez y media según sus valores, y diez veces más si es shiny. No se vende la última copia ni la que está en el equipo.
- [hecho 23-12-2026] Tienda en el menú de mapas: suelto 80, triple 200, de copias 100, raro 300 y shiny 1.500 (1 posibilidad entre 5). Las cartas llegan aseguradas al álbum. Nunca llevan la mítica ni a Creddie. El de iniciales se ve cerrado hasta liberar a tres.
- [pendiente] Sobres por tipo y por rol, cuando haya más mapas.
- [decidido 16-12-2026] En la tienda hay sobres de 1 carta y sobres de 2 o 3 cartas de golpe.
- [decidido 16-12-2026, para probar] Precios: una vuelta ganada al mapa 1 da unos 100 tokens. Sobre de 1 carta de cualquier mapa ya visitado: 80. Sobre de 3 cartas: 200. Sobre de rara asegurada: 300. Sobre de iniciales: 4.000.
- [pendiente] Un sobre de tienda de 1 carta del mismo mapa compite con los 2-3 sobres gratis de cada vuelta. Su precio o su contenido tienen que compensarlo (rareza asegurada, varios mapas a la vez, copias, shiny).

## 11. Iniciales y corrompidos
- [decidido, se sustituirá al cerrar la criatura principal; ver más abajo] 6 iniciales de salida: Glidelon (Natura), Pyrewt (Ignis), Axozap (Aqua), Bouldrino (Terra), Falkryo (Ventus), Cuprynx (Fulgur).
- [decidido 18-12-2026] Pyrewt sustituye a Magmanis como inicial Ignis: Pyrewt → Blazewt (nivel 20) → Infernewt (Ignis/Terra, nivel 40). Rol defensivo; sus estadísticas, ataques y habilidades vienen de la línea Magmanis. Magmanis deja de ser inicial y pasa a épica salvaje del mapa 4: Magmanis → Embermanis (nivel 22) → Volcanis (Ignis/Terra, nivel 40). El mapa 1 se queda sin criaturas Ignis. Detalle en claude/album-criaturas.md.
- [decidido 17-12-2026] Los 12 iniciales (de salida y corrompidos) tienen 3 etapas: cría → adolescente → adulto. Puntos de estadísticas: 225 / ~258 / 290. Detalle y nombres en claude/album-criaturas.md. [pendiente, propuesta de Claude] El segundo tipo llega en la etapa 3 (el adolescente solo lo insinúa).
- [decidido 22-12-2026, sustituye a «6 sombreados, uno cada 2 mapas»] Los 12 iniciales aparecen sombreados, uno al final de cada mapa: 1 Creddie · 2 Glidelon · 3 Falkryo · 4 Pyrewt · 5 Cuprynx · 6 Tigrit · 7 Axozap · 8 Bouldrino · 9 Tapirivet · 10 Umbrake · 11 Narvicle · 12 Lumicub.
- [decidido 22-12-2026, sustituye a «al vencerlos los consigues»] Vencer al sombreado lo libera, pero no da su carta. Desde entonces su carta puede salir en los sobres de ese mapa. [propuesta de Claude, para probar] 2 % por sobre individual: con 2-3 sobres por vuelta, unas 20 vueltas de media.
- [decidido 22-12-2026] Un inicial solo se puede usar cuando ya lo has liberado y has conseguido su carta. Vale para los 12. [pendiente] En qué etapa lucha cada sombreado.
- [decidido 23-12-2026] El inicial será Ferin, de tipo Fera, con estadísticas parecidas a las de un inicial de primera etapa. Los 6 iniciales de salida son provisionales hasta entonces, así que no se ajusta a fondo el equilibrio con ellos.
- [idea de Felipe 22-12-2026, en diseño] No se elige inicial al empezar: la primera criatura es la misma para todos, de tipo Fera, y será la figura más importante de Feraria. Evoluciona a una forma distinta según el tipo que elija cada jugador, con un objeto que se consigue al terminar el mapa 2. Cuando se cierre, sustituye a los «6 iniciales de salida». Ficha en `docs/FERIN.md`. Nombre provisional: Ferin; rasgo común: un mechón blanco. Felipe prefiere dos evoluciones: la primera con el objeto del mapa 2 y la segunda con otro objeto hacia el nivel 40 (mapa 7). [pendiente] Aspecto final (en prueba con dibujos), número de formas y si se pueden conseguir varias.
- [hecho, falta cambiarlo] El juego aún deja elegir entre 6 iniciales al empezar.
- [hecho 22-12-2026, en el mapa 1] Creddie se libera sin dar su carta, que después sale con un 2 % por sobre (también en el de elección). Quien ya hubiera completado el mapa lo tiene liberado y conserva su carta.
- [hecho 22-12-2026, en prueba] Entrenador de Fera del mapa 1 (nombre provisional): Chickling 13, Rakkit 13 y Hopkit 14, con un 30 % más de vida y un 15 % más en el resto.

## 11b. Eventos aleatorios
- [decidido 16-12-2026] En el mapa 1 jugable entran tres eventos por vuelta: mercader (objetos o un sobre por tokens), criatura rara (un enemigo especial que suelta un sobre de rareza mejor) y cofre especial (en una zona distinta cada vuelta). 
- [hecho 23-12-2026, números en prueba] Uno seguro por vuelta y un 15 % de que salga otro distinto. Mercader 40 %, cofre especial 35 % y criatura rara 25 %. Se sortean al empezar la vuelta, cada uno en una zona, y no se avisa de dónde.
  - **Mercader:** poción 15, revivir 25, cura de estados 30 y sobre individual 60. Cada cosa, una vez por vuelta.
  - **Cofre especial:** 40 tokens, una poción y un revivir, una cura de estados o un sobre individual, con la misma probabilidad.
  - **Criatura rara:** Acornet, Chickling o Tidlet en rango C, con toda su vida, su primera habilidad y un nivel más que las salvajes de su zona. Luchar es opcional. Suelta un sobre con carta rara o mejor.

## 12. Jugar con tu hermano
- [decidido 16-12-2026] Entran las tres cosas: intercambio de cartas, combates entre los dos y comparar álbumes. [pendiente] Cómo (mismo móvil, código para copiar o conexión), y en qué versión.

## 12b. Copia de seguridad
- [hecho 23-12-2026] La aventura se puede guardar en un archivo y cargar en otro aparato. La copia incluye el álbum, el inicial, las victorias y también la vuelta a medias, tal como esté. Cargar una copia sustituye la partida entera, no junta álbumes, y la que había se puede recuperar.

## 13. Organización del trabajo (16-12-2026)
- Se congela el diseño de los mapas 2-12 hasta haber jugado el mapa 1 entero. Las criaturas de cualquier mapa se siguen creando, en el orden que apetezca.
- Orden de construcción: 1) mapa 1 jugable de principio a fin (con el jefe solo equilibrado); 2) habilidades; 3) al final, lo de jugar con tu hermano (comparar álbumes, intercambio, combates).

## 14. Historia y villanos
- [decidido 16-12-2026] Base: antigua civilización que reinó dominando a los Guardianes de cada tipo; los corrompidos son sombras; Seis Virreyes como lugartenientes. Detalle y nombres propuestos en `claude/historia.md`.
- [decidido 20-12-2026] El equipo enemigo es la Estirpe. Quiere recuperar el dominio de los Guardianes mediante sus sombras. Los seis Virreyes controlan a los iniciales sombreados (22-12-2026: dos cada uno; [pendiente] qué pareja lleva cada Virrey). En el mapa 1 se combate por separado contra un soldado y contra Creddie. Vencer a Creddie lo libera (su carta, en la sección 11).
- [decidido] Fuera manchas y gotas de tinta. Sombras negras, contornos y humo blanco frío, hierro. El morado queda para Umbra. Las versiones sombreadas se obtienen por código. Sin marcas de ojos del Criadero se omite su brillo. Nombres propios, emblema y regla de máscaras pendientes. Referencia de historia de Felipe en el archivo externo «estirpe-brief.md».

## Contradicciones conocidas
- El reparto de criaturas y míticas por mapa del Criadero y de `docs/ALBUM_CRIATURAS.md` sigue el calendario anterior al 22-12-2026. Falta mover cada familia al mapa nuevo de su tipo.
- `docs/MAPA1_V2.md` y `docs/PASO_04.md` son anteriores al 22-12-2026: donde digan que Creddie se consigue al vencerlo, manda la sección 11.
- `claude/brief-mapa-1-v2.md` aún describe cofres de captura con pick de 2 y de 3: queda sustituido por los sobres (sección 7).
- Nombre: Cuprynx es el bueno (antes Cuprinx). Si la hoja del álbum aún dice Cuprinx, está desfasada.
- `estado-del-juego.md` (proyecto) aún dice 2 ataques por criatura y pociones en combate: queda sustituido por este archivo en todo lo que toca a reglas.
