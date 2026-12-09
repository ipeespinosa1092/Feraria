# Feraria · Reglas del juego (fuente única)

Actualizado: 09-12-2026 (revisado con el código el mismo día). Unifica el código publicado en GitHub (último commit: 08-12-2026, 18:23), las decisiones del chat del proyecto y las respuestas de Felipe a las preguntas de jugador.

**Cómo se usa este archivo**
- Vive en el repositorio como `docs/REGLAS.md` y en el proyecto como `claude/reglas-del-juego.md`. Es la única lista de reglas: si algo contradice a otro documento, manda esto.
- Claude Code lo lee al empezar cada sesión. Si cambia una regla mientras construye, actualiza este archivo en el mismo commit y hace push.
- El chat del proyecto lo lee desde GitHub antes de preparar un brief.
- Estado de cada regla: **[hecho]** ya está en el juego publicado · **[decidido]** acordado, falta programarlo · **[pendiente]** sin cerrar.
- **✎ Revisado con el código (09-12-2026):** las líneas marcadas con ✎ se corrigieron o completaron porque el juego ya hace otra cosa o más detalle del que decía el documento.

---

## 1. Estructura de una partida
- [decidido] 12 mapas. Cada mapa tiene un tipo dominante (~60 % de sus criaturas). Calendario: 1 Fera · 2 Aqua · 3 Fortis · 4 Ignis · 5 Glacies · 6 Natura · 7 Machina · 8 Terra · 9 Lux · 10 Fulgur · 11 Umbra · 12 Ventus.
- [decidido] Una vuelta a un mapa dura 10-15 minutos (mapa 1).
- [decidido] Cada mapa está hecho de zonas pequeñas (una pantalla cada una), unas obligatorias (cerradas con tinta hasta cumplirlas) y otras opcionales. Mapa 1: 16 zonas en laberinto (brief `docs/MAPA1_V2.md`).
- [hecho] ✎ En el juego publicado el mapa 1 («Los trigales») tiene **10 zonas** (la parte A, `docs/MAPA1_PARTE_A.md`). Hoguera, cofres, minijefe, rivales y borrones de tinta ya están colocados y se pueden mirar (dicen qué son), pero todavía no hacen nada. La versión de 16 zonas está decidida, no hecha.
- [decidido] Al empezar un mapa eliges el equipo, máximo 5, entre el inicial y las cartas aseguradas en el álbum. En el mapa 1 todas empiezan a nivel 5.
- [decidido] Derrota (todo el equipo a 0): vuelves al inicio, el mapa se reinicia entero y pierdes las cartas que no aseguraste en una hoguera.
- [decidido] Hoguera: un solo uso por vuelta; cura, revive y asegura las cartas conseguidas hasta ese momento.
- [decidido] Minijefe opcional: avisa de la recompensa y solo lucha si interactúas.
- [decidido] Desde el mapa 2 eliges camino: cambia parte de las criaturas y el maestro, no el tipo dominante.

## 2. Equipo
- [decidido] Máximo 5 criaturas.
- [decidido] Sin repetir especie: puedes llevar Sheafy y Sheavole a la vez, pero no dos Sheafy.

## 3. Combate
- [hecho] Uno contra uno, por turnos. Ataca primero el que tiene más Velocidad (algunos ataques "atacan primero"). ✎ Si empatan en Velocidad, se sortea. Si el primero deja KO al otro, el segundo ya no ataca.
- [hecho] ✎ Ahora mismo solo existe el «Combate de prueba»: una criatura contra otra, las dos a nivel 5, sin equipo, sin experiencia y sin guardar nada.
- [hecho] ✎ Cada ataque tiene una precisión (%) y puede fallar.
- [hecho] ✎ La rival elige su ataque al azar, descartando los que no servirían (curarse con la vida llena, provocar un estado a quien ya tiene uno, subir una estadística que ya está al máximo…).
- [hecho] Cada criatura lleva 4 ataques.
- [decidido] En tu turno: atacar (uno de los 4) o cambiar de criatura. Cambiar gasta el turno.
- [decidido] Los ataques tienen usos limitados (PP), que se restablecen al empezar cada combate.
- [pendiente] Qué pasa si una criatura se queda sin PP en los 4 ataques.
- [decidido] Los objetos solo se usan fuera de combate (curar, revivir…). En combate no los usa nadie, ni tú ni el rival.
- [hecho] Estados alterados: quemado (pierde 1/12 de vida por turno y pega un 25 % menos), envenenado (pierde 1/8 por turno), paralizado (mitad de velocidad y 1 de cada 4 turnos no se mueve), dormido (1-3 turnos sin actuar). ✎ Solo un estado a la vez; el daño de quemado y veneno llega al final del turno. Los cambios de estadística vuelven a 0 en cada combate.
- [pendiente] Cómo se curan los estados fuera de combate (¿hoguera, objeto, al acabar el combate?).
- [hecho] Ataques con efectos: subir o bajar Ataque, Defensa o Velocidad (escalones de −3 a +3), curar la mitad de la vida, drenar, rebote, golpe crítico fácil, varios golpes. ✎ Números: cada escalón arriba ×1,5 y cada uno abajo ×0,67 (de ×0,3 a ×3,4); drenar recupera la mitad del daño hecho; rebote: quien ataca recibe 1/4 del daño que hace; crítico fácil = 1 de cada 4 (normal 1 de cada 16).
- [hecho] Daño: fórmula tipo Pokémon con nivel, potencia, Ataque/Defensa, ×1,2 si el ataque es del tipo principal del atacante, ×1,5 si es muy eficaz, ×0,5 si no es muy eficaz, crítico ×1,5 (1/16), y un azar de 0,85-1. Números en `src/data/battleConfig.ts`.
- [decidido] Tabla de 12 tipos aprobada el 08-12-2026 (en la Biblia y en `estado-del-juego.md`). En defensa solo cuenta el tipo principal.
- [hecho] ✎ El juego usa esta tabla, marcada aún como provisional en `src/data/types.ts` (hay que comprobar que es la aprobada). Muy eficaz contra: Ignis → Natura, Glacies · Aqua → Ignis, Terra · Natura → Aqua, Machina · Terra → Ignis, Fulgur · Ventus → Terra, Fulgur · Glacies → Ventus, Natura · Fulgur → Aqua, Machina · Machina → Glacies, Ventus · Fortis → Umbra, Fera · Umbra → Lux · Lux → Fortis. Al revés es «no muy eficaz». Además, Fera pega poco a Terra, Machina y Umbra, y Umbra pega poco a Fera. En el juego cada criatura tiene un solo tipo (aún no hay segundo tipo).
- [decidido] Barra de vida verde > 50 %, amarilla 20-50 %, roja < 20 %.
- [decidido] Experiencia: la criatura que lucha se lleva la experiencia entera y el resto del equipo la mitad.

## 4. Ataques
- [hecho] Cada especie aprende ataques por nivel (`datos/aprendizaje.csv`); en combate usa los 4 últimos que ha aprendido hasta su nivel.
- [hecho] Discos de ataque (`datos/discos.csv`): enseñan un ataque y no se gastan. Cada criatura puede usar los discos de su tipo y de los tipos que se le asignen. ✎ Los discos de tipo Fera los puede usar cualquier criatura. Ojo: de momento solo están los datos y se ven en la Enciclopedia; en partida todavía no se pueden usar.
- [decidido] ✎ Al aprender un ataque nuevo teniendo ya 4, el jugador elige cuál olvidar (o no aprenderlo). Está anotado en `src/data/learnsets.ts`; la pantalla llegará con la subida de nivel.
- [decidido] Recordador de movimientos gratuito, desde el menú de la criatura: elige cuáles de los ataques aprendidos lleva.
- [decidido] Dos copias de la misma criatura pueden llevar ataques distintos.
- [hecho] Los ataques se editan desde la Enciclopedia del juego (botón Cambios → "Copiar cambios para Claude").

## 5. Criaturas, estadísticas y copias
- [hecho] Estadísticas: Vida, Ataque, Defensa y Velocidad.
- [hecho] ✎ Todas las especies suman lo mismo, 225 puntos, repartidos según su rol (la Enciclopedia avisa si no cuadra). Choca con la regla de rareza (sección 6): ver «Contradicciones».
- [hecho] ✎ En el juego hay 9 criaturas: Creddie, Falkryo, Glidelon, Bouldrino, Axozap, Cuprynx, Umbrake, Tigrit y Magmanis.
- [hecho] Valores individuales: cada criatura concreta saca al azar del 1 al 10 en cada estadística; cada punto suma un 3 % (del +3 % al +30 %). ✎ Por ahora se sortean de nuevo en cada combate de prueba; no se guardan porque aún no hay cartas.
- [pendiente] Felipe dijo el 09-12 que las copias varíen "±25 %". El juego ya hace +3 % a +30 % (unos 27 puntos de diferencia entre la peor y la mejor copia). Hay que decidir si se queda así o se amplía.
- [decidido] Cada carta es individual: las repetidas se guardan (máximo 5 copias por especie) y eliges cuál está activa. Al conseguir la sexta, el juego obliga a vender una. No se puede vender la última copia.
- [decidido] Al evolucionar ganas una carta nueva (la etapa siguiente) con los mismos valores individuales y conservas la original.
- [decidido] Shiny: 1 de cada 200. +10 % en combate, aura y paleta cambiada; no cambia el borde.
- [decidido] Rango (D → C → B → A → S) por especie: lo comparten todas las copias. Sube combatiendo. En rango S la carta pasa a full-art.
- [hecho] Habilidades: cada especie gana una en los rangos C, B, A y S (en D no tiene). Están descritas; su efecto en combate aún no está programado.
- [hecho] ✎ Rol: atacante, defensivo o equilibrado (sin sanador). Ya está puesto en cada criatura y se ve en la Enciclopedia.

## 6. Rareza
- [decidido] Va por línea evolutiva: todas las etapas de una línea tienen la misma rareza.
- [decidido] Orden: común < rara < épica < mítica < legendaria. Cuanto más rara, más difícil de conseguir y más fuerte: +30-40 % de estadísticas de común a legendaria a igualdad de etapa.
- [decidido] Pirámide (149 cartas): 70 comunes, 35 raras, 26 épicas, 12 míticas, 6 legendarias.
- [decidido] Los 12 iniciales son épicos en todas sus etapas.
- [decidido] Legendarias solo en los mapas finales (10, 11 y 12) y Feraxis fuera de mapa (álbum casi completo). Nunca en sobres.
- [decidido] Una mítica por mapa (ver 8).
- [decidido] Bordes: común bronce, rara plata, épica oro; mítica y legendaria [pendiente] (antes: legendaria morado, mítica multicolor; con el orden nuevo habría que intercambiarlos).

## 7. Conseguir cartas
- [decidido] Cofres de captura: eliges 1 de 3 cartas (el cofre tutorial del mapa 1, 1 de 2). Unos 2-3 cofres por vuelta al mapa 1.
- [decidido] En cofres y sobres solo salen etapas 1. Las etapas 2 y 3 solo se consiguen evolucionando.
- [decidido] Las criaturas de los rivales solo se ven: quedan en gris en el álbum, no se consiguen.
- [decidido] Cada carta pertenece a un solo mapa. Ahora mismo, la línea entera pertenece al mapa de su etapa 1.
- [pendiente] Reordenar líneas entre mapas: los mapas 1-5 tienen casi todas las cartas y los 8-12 muy pocas.
- [decidido] Carta vista = gris en el álbum; conseguida = en color al asegurarla.

## 8. Mítica de cada mapa
- [decidido] Cada mapa tiene una barra visible (con porcentaje) que llenan: vencer el mapa, conseguir cartas del mapa (nuevas y repetidas), vencer minijefes y subir de rango especies de ese mapa.
- [decidido] Al 100 % aparece la mítica en un combate especial; si la vences, es tuya.
- [decidido] Si pierdes contra ella, la barra baja ([pendiente] cuánto; propuesta: al 70 %).
- [decidido] Idea de ritmo: cuando consigues la mítica del mapa 1 ya vas varios mapas por delante, o llevas días jugando el mapa 1.

## 9. Niveles
- [decidido] Nivel máximo 100. Rangos aproximados: mapa 1 hasta ~15, mapa 2 hasta ~22, mapa 3 hasta ~30 (el inicial evoluciona a nivel 30), unos +8 por mapa.
- [decidido] Dentro de una vuelta los niveles suben, pero solo se guardan al superar el mapa.
- [decidido] Toda carta nueva (cofre o sobre) llega a nivel 5. Si te pasas un mapa con ella en el equipo, sube al nivel máximo de ese mapa.
- [decidido] También se puede subir de nivel con caramelos ([pendiente] precio).

## 10. Economía
- [decidido] Tokens por todo lo que haces; se gastan en la tienda. Se conservan al perder.
- [decidido] Vender una copia: el valor depende de la rareza y de lo buenos que sean sus valores individuales; una shiny vale mucho más.
- [decidido] Sobres caros y variados:
  - por mapa y por tipo (la mayoría de cartas de mapas ya vistos, un poco de cartas adelantadas);
  - de iniciales: carísimo, solo iniciales de salida ya vistos; los corrompidos entran en él después de liberarlos;
  - de rareza asegurada, de rol (atacante/defensivo/equilibrado), de copias (solo criaturas que ya tienes) y shiny (carísimo, mucha más probabilidad de shiny).
  - Míticas, legendarias y etapas 2-3 nunca salen en sobres.
- [decidido] Precio en tiempo de juego: sobre más barato ≈ 2-3 vueltas al mapa 1; sobre de iniciales ≈ 40 vueltas.
- [pendiente] Tokens exactos por combate, maestro y vuelta, y precio exacto de cada sobre.

## 11. Iniciales y corrompidos
- [decidido] 6 iniciales de salida: Glidelon (Natura), Magmanis (Ignis), Axozap (Aqua), Bouldrino (Terra), Falkryo (Ventus), Cuprynx (Fulgur). Dos etapas; ganan un segundo tipo al evolucionar.
- [decidido] 6 iniciales corrompidos por la Orden, uno cada 2 mapas: Creddie (mapa 1), Tigrit (3), Narvicle (5), Tapirivet (7), Lumicub (9), Umbrake (11). Al vencerlos los liberas, los consigues y quedan desbloqueados como iniciales.

## Contradicciones conocidas
- Valores individuales: "±25 %" (chat, 09-12) frente a +3 %…+30 % (juego). Ver sección 5.
- Nombre: Cuprynx en el juego, Cuprinx en la hoja del álbum.
- ✎ Estadísticas: el juego obliga a que todas las especies sumen 225, pero la rareza pide +30-40 % de común a legendaria. Hay que decidir cómo encaja (por ejemplo, un total distinto por rareza).
- ✎ Mapa 1: 16 zonas decididas frente a 10 zonas en el juego (parte A).
- `estado-del-juego.md` (proyecto) aún dice 2 ataques por criatura y pociones en combate: queda sustituido por este archivo en todo lo que toca a reglas.
