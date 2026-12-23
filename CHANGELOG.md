# Registro de cambios de Feraria

Claude Code mantiene este registro de todo el proyecto, incluidos los mapas. Se conservan las entradas anteriores de Claude Code y Codex.
Lo anterior está en el historial de Git (`git log`) y resumido en `FERARIA_MASTER.md`.

**Cómo se apunta** (lo más nuevo arriba, en el mismo commit que el cambio):

```
## AAAA-MM-DD — Claude | Codex
- Qué cambia, en lenguaje llano (qué nota el jugador o qué se puede hacer ahora).
- Archivos principales tocados, si ayuda.
- Pendiente o a comprobar, si queda algo.
```

---

## 2026-12-23 — Claude (contorno de la familia de Falkryo)
- Afinado el borde exterior de Falkryo, Kryotalon y Gyrkryon, que era más grueso que el de las demás. Las imágenes de `recursos/originales/Falkryo/` siguen como las entregó Felipe.

## 2026-12-23 — Claude (ilustraciones nuevas de la familia de Falkryo)
- Falkryo, Kryotalon y Gyrkryon usan las ilustraciones nuevas de Felipe, con el contorno grueso y los colores planos de las demás. Las grandes están en `recursos/originales/Falkryo/`. Encuadre medido de nuevo.
- Los sprites de combate no cambian.

## 2026-12-23 — Claude (cartas: tamaño del dibujo y doble tipo)
A petición de Felipe:
- Todas las criaturas se ven a un tamaño parecido y centradas en el recuadro de su carta. `tools/encuadrar-ilustraciones.mjs` mide los dibujos y escribe `src/data/encuadre.json`; hay que repetirlo al añadir o cambiar una ilustración.
- Cartas de dos tipos: icono principal normal y el secundario más pequeño, abajo a la derecha. El fondo pasa del color del primero al del segundo.
- Textos para redibujar la familia de Falkryo en `docs/FALKRYO.md`.

## 2026-12-23 — Claude (pantalla principal, equipo con cartas, cruceta y mercader)
A petición de Felipe, después de probar el paso 7:
- El menú de mapas pasa a ser la pantalla principal: paisaje de fondo, tu equipo en el prado, un botón grande para jugar, y Tienda y Álbum al lado. Copia de seguridad, reinicios y pruebas están en Opciones. Ya no hay teclas de número: se usa la cruceta.
- Equipo enseña las cartas enteras, rectas y en fila, con la vida debajo.
- La cruceta va al botón que está en esa dirección en todos los paneles y en el álbum (`src/ui/foco.ts`).
- El mercader mide lo mismo que los demás personajes y respira como ellos. La persona está en `mercader_persona.png`, aparte del carro.

## 2026-12-23 — Claude (paso 7: tokens, tienda, medidor y eventos)
- Cada combate ganado da tokens. Se conservan al perder y se ven en el menú de mapas, la pausa y la tienda.
- Las cartas repetidas se venden desde el álbum o al pasar de cinco copias. Las que ya estaban apartadas se cobran solas, con un aviso.
- Tienda en el menú de mapas con cinco sobres y el de iniciales cerrado. En pantallas bajas el menú va en dos columnas.
- Barra de la mítica en el menú de mapas y en el álbum. Cambia la probabilidad real de los sobres del mapa.
- Mercader, cofre especial o criatura rara en cada vuelta, en nueve zonas posibles. A petición de Felipe, el carro del mercader es más pequeño para guardar proporción con la persona.
- Cura de estados en la Mochila.
- Partidas y copias anteriores: se abren igual y la barra empieza con lo ya conseguido.
- Pruebas: `tools/comprobar-economia.ts`. Ensayos: `?dev=1&combate=tienda` y `?dev=1&combate=paseo&zona=Z4&evento=mercader` (o `cofre`, `raro`).
- Pendiente: publicar y ajustar precios después de jugar.

## 2026-12-23 — Claude (propuesta del paso 7)
- `docs/PASO_07.md`: propuesta de tokens, tienda, medidor de la mítica y eventos. Sin programar, a la espera del OK de Felipe.

## 2026-12-23 — Claude (paso 6: rangos y habilidades)
- La criatura que vence gana puntos de rango para su especie. Al subir, mejora un 5 % en las cuatro estadísticas y gana una habilidad. Sale un aviso con su carta al terminar el combate.
- Las 36 habilidades actúan en combate, con un rótulo corto sobre la criatura.
- Álbum y Equipo → Carta: puntos que faltan para el rango siguiente y las cuatro habilidades.
- «Transformar» gasta una carta repetida a cambio de puntos. También al pasar de cinco copias.
- En rango S la carta es full-art, con Los trigales de fondo. Ocho ilustraciones tenían fondo blanco: se usa un recorte aparte (`tools/recortar-ilustraciones.mjs`) y las originales no cambian.
- Enciclopedia → Habilidades: se pueden cambiar las de las criaturas del mapa 1.
- Partidas y copias anteriores: se abren igual, con todo en rango D.
- Pruebas: `tools/comprobar-rangos.ts`. Ensayos: `?dev=1&combate=rangos` y `?dev=1&combate=paseo&rango=S`.
- Publicado. Pendiente: el fondo de la carta full-art será el de cada mapa cuando haya más mapas.

## 2026-12-23 — Claude (propuesta del paso 6)
- `docs/PASO_06.md`: propuesta de rangos y habilidades. Sin programar, a la espera del OK de Felipe.

## 2026-12-23 — Claude (retoques de Equipo y Hopkit)
- Al tocar una criatura en Equipo, el menú Carta / Ataques / Mover sale junto a ella, sin cambiar de pantalla.
- Las tarjetas de ataques son más pequeñas al aprender y al elegir ataques.
- Hopkit ya no tiene fondo blanco entre las orejas y el cuerpo, tampoco en su animación. Revisados los demás sprites: ninguno más lo tiene.
- La tecla E abre el mismo Equipo que el menú de pausa.
- Tarjetas de Equipo y su menú más grandes en PC y tablet.

## 2026-12-23 — Claude (evolución)
- Hopkit evoluciona a Harrowhare a nivel 14, también a mitad de combate y desde la reserva. Escena propia que se puede saltar, con «Evolucionar» o «Ahora no».
- La carta de Harrowhare hereda los valores de Hopkit, que se conserva. Hay que asegurarla. Cada copia solo da una. Al completar el mapa salen las evoluciones pendientes.
- Al preparar equipo, Harrowhare aparece en gris: «Desde nivel 14».
- Sprite y animación de Harrowhare, sin el fondo blanco que tenía encerrado entre las orejas y el lomo (`tools/importar-album.mjs` lo quita al importar).
- Archivos: `src/ui/evolucion.ts`, `src/world/partida.ts`, `src/data/trigales.ts`, `src/scenes/BattleScene.ts`. Ensayo: `?dev=1&combate=evolucion`.

## 2026-12-23 — Claude (menú de Equipo)

- Al pulsar una criatura en Pausa → Equipo salen Carta, Ataques y Mover. Mover cambia su sitio con otra, y la primera es la líder.
- Los ataques se ven con el color y el icono de su tipo, también al aprender uno nuevo.
- Archivos: src/ui/aventura.ts, src/ui/aventura.css, src/world/partida.ts.

## 2026-12-23 — Claude (paso 5, parte 3: experiencia)

- La experiencia depende del rival: cuanto más nivel y más raro, más da, y el Alfa da un 50 % extra. Un Sheafy de nivel 5 da 200 puntos y el Alfa, 840. El resto del equipo se lleva la mitad.
- Las vueltas a medias y las copias anteriores conservan el nivel y la misma parte de la barra. Las copias nuevas ya no se abren en una versión antigua del juego, que avisa.
- Archivos: src/data/trigales.ts, src/world/partida.ts, src/world/copia.ts.

## 2026-12-23 — Claude (paso 5, parte 2: enseñar ataques)

- En Pausa → Equipo, cada criatura tiene un botón «Ataques»: eliges gratis hasta cuatro entre todos los que ha podido aprender hasta su nivel, con al menos uno que haga daño. No se puede en combate y no se guarda al terminar la vuelta.
- Arreglado un error al pulsar C justo cuando se está cargando una zona.
- Archivos: src/ui/aventura.ts, src/ui/aventura.css, src/world/partida.ts.

## 2026-12-23 — Claude (paso 5, parte 1: ataques y usos)

- 72 ataques nuevos, cada uno con su animación: ya son 144, doce por tipo.
- Cada ataque tiene usos limitados, que se recuperan en cada combate. El botón enseña los que quedan. Los rivales tienen los mismos límites, y sin usos en ninguno queda un golpe de emergencia con rebote.
- Todas las criaturas de la aventura aprenden ataques al subir de nivel. Empiezan con dos, uno Fera y otro flojo de su tipo. Creddie como jefe conserva los cuatro de antes.
- Las partidas y copias guardadas siguen valiendo: conservan sus ataques.
- Archivos: datos/ataques.csv, datos/aprendizaje.csv, src/battle/Battle.ts, src/data/moveAnims.ts, src/ui/MoveButton.ts.

## 2026-12-23 — Claude (propuesta de criaturas que crecen)

- Solo documentos: el juego sigue igual. Reglas nuevas de Felipe sobre ataques, usos, experiencia, evolución y rangos en docs/REGLAS.md.
- Propuesta del paso 5 en docs/PASO_05.md, con 72 ataques nuevos, el aprendizaje de cada criatura y los niveles de evolución que faltaban. Tablas en docs/paso_05/.
- Cerrado con Felipe: rango por especie, 5 usos como mínimo por ataque, una sola carta evolucionada por copia y Ferin como inicial definitivo.
- Pendiente: el OK de Felipe para programarlo.

## 2026-12-23 — Claude (animación al abrir un sobre)

- Al abrir un sobre se ve primero la rareza, con rayos y temblor más fuertes cuanto más rara es la carta, después el tipo y al final la carta: la criatura en sombra, en color y con sus números. Las shiny llevan un destello extra.
- Un toque la salta, y ese toque nunca elige carta. En el sobre de elección se revelan las dos a la vez. Con «reducir movimiento» activado en el dispositivo, la carta aparece directamente.
- Archivos: src/ui/apertura.ts y src/ui/apertura.css (nuevos), src/ui/album.ts y src/ui/aventura.ts.

## 2026-12-23 — Claude (equipo más pequeño)

- Los recuadros de la pantalla Equipo miden la mitad en el PC. En el móvil se reducen algo menos para que el nombre y los PS se sigan leyendo.
- Archivo: src/ui/aventura.css.

## 2026-12-23 — Claude (carta con estadísticas y Rating)

- La carta enseña delante Vida, Velocidad, Ataque y Defensa, con los valores de cada copia, y arriba a la izquierda un Rating general en lugar de la Vida. La letra del rango queda más separada del tipo.
- Los ataques pasan a la parte de atrás. En la ficha del álbum se gira tocando la carta; al abrir un sobre, con el botón «Girar». Se ven los que la criatura sabe de verdad a su nivel.
- Las especies que todavía no se pueden jugar muestran una raya en lugar de números.
- Archivos: src/data/rating.ts (nuevo), src/ui/album.ts, src/ui/album.css y src/ui/aventura.ts.
- Pendiente: el rango aún no sube, así que todas las cartas cuentan como D. Si al subir de nivel eliges olvidar un ataque, la carta no lo refleja, porque esa elección no se guarda en la copia.

## 2026-12-23 — Claude (criaturas y cierres con el estilo del mapa)

- Las ocho criaturas salvajes, el Alfa y Creddie estrenan dibujo en el mapa, sacado por código de sus ilustraciones: contorno negro, colores vivos, píxel del tamaño del protagonista y sombra en el suelo. Los dibujos de combate no cambian.
- Los caminos cerrados tienen ahora dos postes de madera con cadena de hierro y candado.
- Archivos: tools/lib/criaturas-mapa.mjs, tools/lib/barrera.mjs, tools/preparar-trigales.mjs y src/scenes/ZoneScene.ts.

## 2026-12-23 — Claude (copia de seguridad de la partida)

- Nueva pantalla «Copia de seguridad» en Mapas y en Pausa → Opciones. Guarda la partida en un archivo, con la vuelta a medias incluida, y la carga en otro aparato. Antes de cargar compara las dos partidas y pide confirmación, y después permite recuperar la anterior.
- El archivo es .txt porque los móviles no dejan compartir .json. Si está dañado o no es de Feraria, avisa y no toca la partida.
- Archivos: src/world/copia.ts, src/world/guardado.ts, src/ui/aventura.ts y tools/comprobar-copia.ts.
- Pendiente: probar el menú de compartir en un móvil y una tablet reales.

## 2026-12-22 — Claude (medición de la primera victoria)

- Nuevo simulador que juega partidas desde cero, conserva entre intentos las cartas aseguradas y cuenta cuántos hacen falta para liberar a Creddie. Lo normal es lograrlo al segundo o tercer intento. Resultados en docs/MAPA1_RESULTADOS.md.
- El juego no cambia: los rivales siguen igual.
- Archivos: tools/primera-victoria.ts y tools/jugador.ts.

## 2026-12-22 — Codex (traspaso completo a Claude Code)

- Por petición de Felipe, Claude Code continúa con todo el proyecto, incluidos los mapas. Se actualizaron CLAUDE.md y AGENTS.md y se aclaró cuándo publicar en docs/REGLAS.md.
- FERARIA_MASTER.md recoge el estado local, las decisiones abiertas, las pruebas y las precauciones para continuar. docs/MAPA1_RESULTADOS.md añade la comparación de equipos de cinco y seis.
- Solo documentación. Se mantienen los archivos de juego, las reglas jugables y las partidas.

## 2026-12-22 — Codex (viento en todo el mapa 1)

- El trigo se mueve en las ocho zonas con parcelas, incluido el Sendero original. Se conservan los caminos y los obstáculos. Las visitas directas de prueba entran por una puerta para evitar aparecer dentro del trigo.

## 2026-12-22 — Codex (trigo del Sendero con viento)

- La muestra de la Linde usa el dibujo de la primera zona. El viento recorre las puntas de izquierda a derecha sin mover las raíces.

## 2026-12-22 — Codex (lanzamiento en primera persona y trigo más ligero)

- En la entrada al combate solo aparece el brazo con la carta. En la muestra de la Linde se ven claros entre las espigas.

## 2026-12-22 — Codex (equipo, entrada y muestra de trigo)

- Ampliado el equipo a seis. El líder se ve primero y en grande. Se pueden comparar recorridos con distintos tamaños de equipo.
- El viajero lanza la carta al entrar en combate y cada tipo tiene su propio efecto.
- Muestra de trigo más pequeño con viento en la Linde, solo en la vista de prueba.

## 2026-12-22 — Codex (icono de Equipo y páginas del álbum)
- Equipo tiene un icono de tres criaturas. El álbum anima la hoja al avanzar y retroceder y admite el gesto de deslizar. Si el dispositivo pide reducir el movimiento, las páginas cambian al instante.

## 2026-12-22 — Codex (controles, pausa y criaturas salvajes)
- Se puede correr, confirmar acciones y abrir el menú desde el teclado y la pantalla táctil. El cartel del Sendero explica los controles. El álbum vuelve a abrirse desde los menús de aventura.
- El panel de vida ocupa menos espacio. Las ocho especies salvajes pueden aparecer en el camino y el juego recuerda cada encuentro. Las partidas anteriores conservan las especies de las zonas ya visitadas.
- Prueba local de paseo independiente de la partida. Ver FERARIA_MASTER.md y docs/REGLAS.md.

## 2026-12-22 — Claude (Creddie liberado y entrenador de Fera)
- Vencer a Creddie lo libera, pero ya no regala su carta. Desde entonces puede salir en los sobres del mapa 1 (2 % por sobre). Las partidas que ya lo tenían lo conservan.
- Con Creddie libre, el jefe final es un entrenador de Fera con tres criaturas. Para repetir hay que completar otra vuelta. Usa de momento el dibujo del rival. Los archivos del mapa no cambian: el cambio de jefe se hace al cargar la zona.
- Entrenador reforzado tras simular 1.500 vueltas por ruta: con dos cartas de apoyo se le gana entre el 77 % y el 89 % en las rutas largas, un poco más difícil que Creddie. Repetir con LIDER=1 y node tools/run-sim.mjs vueltas.
- Datos en src/data/trigales.ts (leader) y src/data/sobres.ts (freed).

## 2026-12-22 — Claude (ficha de Ferin)
- Nueva ficha docs/FERIN.md con el concepto propuesto de la criatura principal y los prompts para probar sus dibujos. El juego no cambia.

## 2026-12-22 — Codex (relevos, experiencia y encuentros)
- El combate muestra la experiencia y las subidas de nivel. Puedes elegir el relevo y decidir qué ataque olvidar cuando se llenan los cuatro huecos.
- El rival y el soldado hablan antes del combate. Las criaturas recuperan su color salvo Creddie. El álbum y los sobres distinguen la rareza con el borde.
- Añadidas dos pruebas locales independientes de la partida y comprobaciones de las decisiones al guardar. Ver docs/REGLAS.md y FERARIA_MASTER.md.

## 2026-12-22 — Claude (reglas de mapas, jefes y niveles)

- Solo cambian las reglas; el juego sigue igual. Nuevo orden de tipos de los 12 mapas, un inicial sombreado como jefe final de cada uno y, tras liberarlo, un entrenador especializado al que se puede repetir.
- La carta del inicial liberado sale en los sobres de su mapa en vez de regalarse. El mapa 12 termina sobre el nivel 70 y las terceras etapas llegan desde el mapa 7.
- Los iniciales solo se usan tras liberarlos y conseguir su carta. La revancha con el entrenador exige completar otra vez el mapa. Cada Virrey controla a dos iniciales.
- Anotada como idea en diseño la criatura principal de tipo Fera, con una evolución distinta por tipo.
- Pendiente: programarlo en el mapa 1 y recolocar las criaturas en el plan del álbum. Detalle en `docs/REGLAS.md`, secciones 1, 9, 9b y 11.

## 2026-12-22 — Codex (relevos y selección de ataques)

- Al cambiar de criatura o quedar una fuera de combate, solo entra su sustituta. El otro combatiente permanece en el terreno.
- Los ataques comparten tamaño de letra. Las flechas respetan filas y columnas aunque falte el cuarto ataque.

## 2026-12-22 — Codex (criaturas animadas del Trigal)

- Las quince especies del mapa 1 se mueven en reposo y al atacar en ambos equipos, también en sombra. Cada especie tiene gestos adaptados a su dibujo. Pyrewt conserva su gesto especial con Brasa.
- Se puede elegir la pareja en la prueba local sin tocar la partida. Vista conjunta en recursos/vistas/criaturas-trigales.gif.

## 2026-12-22 — Codex (prueba de Pyrewt)

- Tu Pyrewt parpadea, mueve la cola, se agacha y lanza Brasa por la boca. Se incluyen dos vistas ampliadas en recursos/vistas. El resto de criaturas conserva las animaciones anteriores.

## 2026-12-22 — Codex (ataques y posición de los efectos)

- El menú de combate queda en 2×2 con botones y panel inferior más pequeños. Brasa y los demás proyectiles salen del centro del dibujo visible de cada criatura.

## 2026-12-22 — Codex (comparación de ataques compactos)

- El rival vuelve al centro de su terreno. Se pueden comparar los cuatro ataques en columna y en cuadrícula 2×2, con los datos de la selección al pie. Capturas en recursos/vistas.

## 2026-12-22 — Codex (combate a pantalla completa)
- El escenario llega al borde inferior. La vida aparece en las esquinas y los ataques se eligen en una columna con la explicación debajo. La narración deja libre el panel de quien recibe el efecto.
- Añadí tres demostraciones locales de Pyrewt con dos, tres o cuatro ataques. No modifican la aventura.

## 2026-12-20 — Codex (Los trigales jugable)
- Conecté los combates, relevos, niveles, objetos, sobres, hogueras y álbum de la aventura. Se puede continuar en el navegador, volver al Sendero con las cartas aseguradas o borrar toda la aventura para elegir otro inicial.
- Sustituí la tinta por siluetas de las criaturas y cadenas. El soldado de la Estirpe y Creddie tienen encuentros separados. Las sombras se disipan al vencer.
- Añadí pruebas de guardado y derrota, simulaciones de rutas y el informe de equilibrio de Los trigales.

## 2026-12-20 — Codex (sobres y álbum de prueba)
- En Mapas se puede abrir «Sobres y álbum» y probar las dos aperturas con ilustraciones del Criadero. El álbum conserva las copias, las cartas vistas y cualquier elección pendiente en este navegador. La vista previa muestra todo el catálogo sin desbloquearlo.
- La prueba está separada del mapa y no concede fichas por las copias descartadas. Los huecos y números se basan en las 63 ilustraciones disponibles.
- [Pruebas del mapa y simulaciones](docs/MAPA1_PRUEBAS.md). No se ha modificado la dificultad.

## 2026-12-20 — Codex (ilustraciones del Criadero)
- Preparadas 63 ilustraciones para cartas, incluidas las versiones actuales de Falkryo y Lumicub. Se pueden revisar por familias en [la galería](recursos/vistas/ilustraciones.html).
- Las dos evoluciones sin nombre de Tidlet se distinguen por etapa. No cambia la lista de criaturas jugables.

## 2026-12-20 — Codex (combate de prueba)
- Nuevo Trigal con molino, espigas al viento y polen. El combate muestra el turno y los datos de cada ataque en su botón. Paneles de vida adaptados a la sección 3 de las reglas.
- Efectos nuevos para Zarpazos, Salto rápido y Pincho de espino, con destellos al recibir golpes. Probado con Creddie y Glidelon en ordenador y en móvil horizontal simulado.
- La prueba sigue separada de los encuentros del mapa.

## 2026-12-20 — Codex (caminos y respiración)
- Los caminos, la hierba, las orillas y los campos de las 15 zonas posteriores al Sendero se dibujan de forma continua para evitar cortes entre casillas. Se mantienen los pasos y los objetos.
- Al detenerse, el viajero respira y se le mueve la bufanda en las cuatro direcciones. Las botas siguen apoyadas en el suelo.
- Se revisaron las 16 zonas en cuadrícula y dentro del juego. [Vistas actualizadas](recursos/vistas/trigales.md).

## 2026-12-20 — Codex (Los trigales ilustrados)
- Las otras 15 zonas del mapa 1 estrenan paisaje, con un pozo de piedra, granero, silo, noria y espantapájaros. También cambian los dibujos del rival, del soldado y de los cofres.
- El viajero se ve entero al entrar desde el norte. El nombre aparece abajo en esas entradas.
- Revisadas las 16 zonas en cuadrícula y en el juego. Capturas y comprobaciones en [la galería](recursos/vistas/trigales.md). Se mantienen las conexiones, los encuentros y las recompensas.

## 2026-12-19 — Codex (prueba del Sendero)
- El Sendero de las afueras estrena paisaje y objetos propios. El protagonista del mechón blanco y los controles nuevos acompañan al jugador en todo el mapa 1. Las otras 15 zonas conservan su paisaje anterior hasta revisar esta muestra.
- Anotado el formato del álbum en las reglas. Su pantalla queda pendiente.

## 2026-12-19 — Codex (Los trigales, parte B)
- El mapa 1 se puede recorrer por 16 zonas, con dos rutas de vuelta, dos hogueras y un aviso antes de entrar al Pastizal del alfa. El minimapa y el menú Dev muestran el nuevo recorrido.
- El generador comprueba los bloqueos obligatorios, los giros y que los caminos no borren los surcos. Se renovaron las vistas y el documento de traspaso.
- Se anotaron en REGLAS y en el mapa los niveles y sobres confirmados por Felipe. Los encuentros y premios siguen siendo de prueba hasta la parte C.

## 2026-12-19 — Claude (reparto de trabajo)
- Felipe decide que **Codex hace los mapas** y Claude el resto. Apuntado en `AGENTS.md` («Quién hace qué», con la lista de archivos), `CLAUDE.md` y `FERARIA_MASTER.md`.
- `FERARIA_COMPLETO.zip` rehecho con todo lo de hoy.
- El juego no cambia.

## 2026-12-19 — Claude (puesta al día de reglas)
- `docs/REGLAS.md` sustituido por la versión del 19-12 del chat de diseño y nuevo `docs/ALBUM_CRIATURAS.md` (plan del álbum, solo referencia).
- Tabla de tipos del juego igual que la aprobada (`src/data/types.ts`): 6 ventajas nuevas (Ignis>Umbra, Terra>Lux, Ventus>Fortis, Fortis>Glacies, Umbra>Natura, Lux>Machina). Se nota en combate. Simulador: victorias de 33 % a 60 % (antes 33 % a 68 %); no se han tocado estadísticas.
- `FERARIA_MASTER.md`: ya no copia reglas decididas; describe lo hecho y remite a `docs/REGLAS.md`. Corregidos sobres, 3 etapas, Pyrewt, número de cartas, mítica, bordes, IV y PP. Pyrewt apuntado como pendiente en el código.
- `CLAUDE.md` y `AGENTS.md`: comparar la fecha de REGLAS.md con la del brief antes de cada paso, y ningún documento copia reglas.
- Borrado `docs/ACTUALIZAR_19-12.md` (encargo ya hecho).

## 2026-12-19 — Claude
- Documentación para trabajar con dos agentes: nuevo `FERARIA_MASTER.md` (traspaso completo del proyecto) y este `CHANGELOG.md`.
- `AGENTS.md`: se conserva todo y se añaden qué leer al empezar, las reglas de mapas, cómo trabajar dos agentes a la vez, qué comprobar antes de cada commit y seguridad.
- `CLAUDE.md`: aviso de que también trabaja Codex y de que hay que apuntar los cambios aquí.
- `.gitignore`: deja fuera `FERARIA_COMPLETO.zip` (copia del proyecto para pasar a otro agente).
- El juego no cambia.
