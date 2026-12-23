# Paso 5 — Criaturas que crecen

**Estado: segunda propuesta, 23-12-2026, con las correcciones de Felipe. Pendiente de su OK para programar.**
Las reglas decididas están en `docs/REGLAS.md` (secciones 2, 3, 4, 5, 6 y 9) y no se repiten aquí. Los números de este documento son propuestas para probar.

## Objetivo
Que las criaturas aprendan ataques con más variedad y usos limitados, que ganen experiencia según el rival y que evolucionen con su propia escena.

## Preguntas para Felipe
1. **¿El rango es de la especie o de cada carta?** No frena este paso: hace falta para el siguiente. Recomiendo **por especie**:
   - al conseguir un Hopkit con mejores valores individuales, puedes cambiar a él sin perder el rango;
   - gastar una copia para subir el rango sigue teniendo sentido;
   - tu regla de la evolución queda clara: Harrowhare va siempre, como poco, un rango por debajo de Hopkit.
   A cambio, subirlo tiene que costar bastante.
2. **¿Una misma copia puede evolucionar más de una vez?** Recomiendo que no. Si no, un solo Hopkit daría cartas para vender sin fin.

## Parte A · Ataques, usos y aprendizaje
**144 ataques:** los 72 de hoy y 72 nuevos, doce por tipo. Las tablas completas están en `docs/paso_05/ataques.csv` y `docs/paso_05/aprendizaje.csv`, y se abren con Excel.

| Tipo | Ataques nuevos (potencia · usos) |
|---|---|
| Ignis | Pavesas (15×2-3 · 8), Soplo caliente (50 · 8), Rueda de fuego (60 · 5), Calor voraz (70 · 3), Zarpa ígnea (75 · 3), Estallido de magma (100 · 2) |
| Aqua | Gota pesada (40 · 8), Salpicón (35 · 8), Latigazo de agua (55 · 5), Abrazo abisal (70 · 3), Remolino (70 · 3), Marejada (85 · 2) |
| Natura | Lluvia de hojas (15×2-3 · 8), Látigo de liana (45 · 8), Semillazo (55 · 5), Zarza trepadora (70 · 3), Flor cortante (85 · 2), Bosque furioso (120 · 1) |
| Terra | Puñado de arena (35 · 8), Pisotón (50 · 8), Rocas rodantes (25×2-3 · 5), Cabezazo de piedra (60 · 5), Colmillo de cuarzo (70 · 3), Socavón (100 · 2) |
| Ventus | Soplido (35 · 8), Aletazo (40 · 8), Ráfaga cortante (55 · 5), Remonte (65 · 5), Vendaval (85 · 2), Ojo de la tormenta (95 · 2) |
| Glacies | Copo punzante (40 · 8), Granizada (15×2-3 · 8), Cuchilla de escarcha (55 · 5), Abrazo glacial (65 · 5), Colmillo de hielo (70 · 3), Ventisca (90 · 2) |
| Fulgur | Pellizco eléctrico (35 · 8), Arco voltaico (20×2-3 · 8), Látigo de rayos (55 · 5), Sorbo de energía (65 · 5), Colmillo de trueno (70 · 3), Gran descarga (100 · 2) |
| Machina | Lluvia de tornillos (15×2-3 · 8), Golpe de chapa (45 · 8), Engranaje (55 · 5), Taladro (80 · 3), Prensa (90 · 2), Cañón de vapor (115 · 1) |
| Fortis | Palmada (35 · 8), Codazo (45 · 8), Barrido de pierna (50 · 8), Gancho (70 · 3), Derribo (95 · 2), Golpe maestro (105 · 1) |
| Umbra | Toque sombrío (35 · 8), Susurro (45 · 8), Garras de la noche (20×2-3 · 8), Colmillo oscuro (65 · 5), Pesadilla (80 · 3), Luna negra (95 · 2) |
| Lux | Centelleo (35 · 8), Prisma (20×2-3 · 8), Lanza de luz (60 · 5), Halo cortante (70 · 3), Alba radiante (85 · 2), Juicio de luz (105 · 1) |
| Fera | Empujón (40 · 8), Coletazo (35 · 8), Dentellada (50 · 8), Refunfuño (— · 4), Embate (75 · 3), Furia salvaje (90 · 2) |

«15×2-3» significa que golpea 2 o 3 veces con potencia 15.

**Usos por combate.** Se recuperan al empezar cada combate, no con cada rival del mismo combate:

| Ataque | Usos |
|---|---:|
| Potencia total hasta 50 | 8 |
| 51 a 65 | 5 |
| 66 a 80 | 3 |
| 81 a 100 | 2 |
| Más de 100 | 1 |
| Cambia un poco una estadística | 4 |
| La cambia mucho, cambia dos a la vez o solo provoca un estado | 2 |
| Cura la mitad de la vida | 1 |

- La potencia total de los ataques de varios golpes cuenta dos golpes y medio.
- Cada botón de ataque enseña los usos que quedan. Los rivales tienen los mismos límites.
- Sin usos en ninguno, sale el golpe de emergencia con los números propuestos en REGLAS.

**Aprendizaje.** Hasta nivel 30, para que sirva también en los mapas siguientes:

| Criatura | Nivel 5 | 7 | 9 | 12 | 15 | 18 | 22 | 26 | 30 |
|---|---|---|---|---|---|---|---|---|---|
| Creddie | Empujón, Coletazo | Zarpazos | Dentellada | Topetazo | Agarrón | Embate | Lamer heridas | Rodillazo | Carga salvaje |
| Falkryo | Zarpazos, Soplido | Golpe de viento | Dentellada | Ráfaga cortante | Remonte | Escarcha | Corriente a favor | Picado | Ciclón |
| Glidelon | Empujón, Lluvia de hojas | Dentellada | Látigo de liana | Semillazo | Zarza trepadora | Golpe de viento | Brotar | Flor cortante | Golpe de tronco |
| Bouldrino | Empujón, Puñado de arena | Coletazo | Pisotón | Cabezazo de piedra | Colmillo de cuarzo | Agarrón | Coraza de roca | Sacudida | Derrumbe |
| Axozap | Zarpazos, Gota pesada | Salto rápido | Chorro rápido | Latigazo de agua | Oleaje | Chispa | Manantial | Marejada | Torrente |
| Cuprynx | Zarpazos, Pellizco eléctrico | Salto rápido | Chispazo veloz | Látigo de rayos | Colmillo de trueno | Golpe de chapa | Sobrecarga | Relámpago | Fulminar |
| Umbrake | Salto rápido, Toque sombrío | Zarpazos | Susurro | Garras de la noche | Colmillo oscuro | Golpe de viento | Mordisco vampiro | Emboscada | Abismo |
| Tigrit | Zarpazos, Palmada | Coletazo | Codazo | Barrido de pierna | Gancho | Brasa | Tensar músculos | Rodillazo | Embestida total |
| Pyrewt y Magmanis | Empujón, Brasa | Coletazo | Soplo caliente | Rueda de fuego | Látigo de lava | Pedrada | Avivar | Fogonazo | Embestida ardiente |
| Leafis | Salto rápido, Lluvia de hojas | Zarpazos | Pincho de espino | Hoja afilada | Zarza trepadora | Chispa | Raíz sedienta | Flor cortante | Golpe de tronco |
| Acornet | Empujón, Látigo de liana | Coletazo | Dentellada | Semillazo | Zarza trepadora | Pedrada | Brotar | Golpe de tronco | Bosque furioso |
| Chickling | Zarpazos, Salto rápido | Dentellada | Aletazo | Topetazo | Ráfaga cortante | Embate | Bufido | Vendaval | Carga salvaje |
| Rakkit | Zarpazos, Empujón | Coletazo | Dentellada | Topetazo | Colmillo oscuro | Embate | Bufido | Furia salvaje | Carga salvaje |
| Hopkit | Salto rápido, Empujón | Zarpazos | Dentellada | Topetazo | Barrido de pierna | Embate | Tensar músculos | Furia salvaje | Carga salvaje |
| Sheafy | Empujón, Coletazo | Zarpazos | Dentellada | Topetazo | Cabezazo de piedra | Embate | Lamer heridas | Furia salvaje | Carga salvaje |
| Capynap | Empujón, Coletazo | Salto rápido | Refunfuño | Topetazo | Agarrón | Embate | Lamer heridas | Furia salvaje | Carga salvaje |
| Tidlet | Zarpazos, Salpicón | Dentellada | Chorro rápido | Latigazo de agua | Oleaje | Dardos de hielo | Manantial | Marejada | Torrente |

- Harrowhare usa la tabla de Hopkit y aprende Rodillazo a nivel 14.
- También cambian los iniciales. Los ataques que recuperan vida al golpear cuentan como curación y llegan desde el nivel 22.
- El Alfa y Creddie, cuando es jefe, conservan los ataques que usan hoy. Sin su curación, Creddie sería más fácil.

## Parte B · Enseñar ataques
- En **Pausa → Equipo**, cada criatura tiene un botón «Ataques» con todos los que ha podido aprender hasta su nivel. Se eligen hasta cuatro, con al menos uno que haga daño. No se puede usar en combate.
- El aviso para aprender u olvidar un ataque al subir de nivel sigue igual.
- No se guarda la elección al terminar la vuelta.

## Parte C · Experiencia
- **Fórmula:** 40 × nivel del rival × rareza × rango × rival especial.
  - Rareza: común 1, rara 1,1, épica 1,2, mítica 1,5.
  - Rango: D 1, C 1,1, B 1,2, A 1,3, S 1,4. Hoy todos los rivales son D.
  - Alfa: 1,5.
- Ejemplos: Sheafy de nivel 5 da 200, Rakkit de nivel 10 da 400 y el Alfa (Hopkit de nivel 14) da 840.
- El resto del equipo recibe la mitad, como hasta ahora.

| Nivel | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Experiencia total | 200 | 440 | 720 | 880 | 1.040 | 1.360 | 2.840 | 4.040 | 5.040 | 5.960 |

## Parte D · Evolución
En este paso solo se puede ver **Hopkit → Harrowhare, a nivel 14**. Harrowhare tiene Vida 56, Ataque 72, Defensa 50 y Velocidad 72.

- **Durante un combate:** al llegar al nivel, evoluciona antes de que salga el siguiente rival. Si era el último, evoluciona al terminar. Vale también para las criaturas que esperan en el equipo.
- **Al completar el mapa:** cuando el equipo sube a nivel 15, salen una tras otra las evoluciones que toquen.
- Se puede elegir «Ahora no». Vuelve a ofrecerse al final de la vuelta.
- Durante la vuelta, Harrowhare ocupa el sitio de Hopkit y conserva nivel, ataques y porcentaje de vida.
- La carta nueva hay que asegurarla, como la de un sobre. Si pierdes antes, conservas a Hopkit y puedes repetirlo.
- En la pantalla de preparar equipo, Harrowhare sale en gris con el texto «Desde nivel 14».
- **Partidas anteriores:** si ya tienes un Hopkit de nivel 15, la escena sale la próxima vez que completes el mapa con él.

**Animación.** No hace falta pedirla a ChatGPT. Se hace por código con los dos sprites que ya están en el Criadero, para que sean exactamente los mismos dibujos: fondo oscuro, silueta blanca que alterna entre las dos formas cada vez más rápido, destello del color de su tipo, Harrowhare a color y su carta. Se puede saltar y respeta «reducir movimiento».

## Niveles de evolución propuestos
Solo los que faltaban o chocan con una regla. Los que ya puso Felipe no cambian.

| Familia | Primera evolución | Segunda evolución |
|---|---:|---:|
| Leafis → Sparktis → Fulmantis | 16 | 38 |
| Tidlet → etapa 2 → etapa 3 | 18 | 40 |
| Duskpup → Duskhound → Duskfang | 18 | 40 |
| Dilly → Plattadillo → Bastadillo | 18 | 40 |
| Gustcub → Galebrawl → Zephmaster | 22 | 42 |
| Seapip → Coralquine | 24 | — |
| Llamplet → Llampere | 22 | — |

**Para revisar:**
- Gallantor (34), Quercolossus (32), Capyzen (33) y Granarat (33) evolucionan antes de lo que dice la regla de las últimas evoluciones (desde el mapa 7, hacia el nivel 36). Propuesta: subirlos a 38-40.
- Frondraco y Credator figuran en el Criadero como segunda etapa a nivel 30, pero tienen 290 puntos, como una forma adulta. Según las reglas de los iniciales, serían la tercera etapa a nivel 40 y falta su adolescente de nivel 20.

## Qué dice la simulación
Hecha en una copia temporal, con las partes A y C, sin evoluciones. Son 1.200 partidas desde cero por ruta, frente a 1.800 de la versión actual. Es un jugador automático: sirve para comparar.

| Ruta | Gana al 1.º, hoy → propuesta | Al 3.º o antes | Intento típico | Revanchas ganadas |
|---|---:|---:|---:|---:|
| Corta | 9 % → 13 % | 68 % → 73 % | 3 → 3 | 74 % → 79 % |
| Casi completa | 24 % → 14 % | 79 % → 70 % | 2 → 3 | 88 % → 88 % |
| Completa | 25 % → 33 % | 73 % → 91 % | 2 → 2 | 85 % → 98 % |

- **Ritmo de niveles:** casi igual. El mejor del equipo gana a Creddie con nivel 11,0 en la ruta corta (hoy 10,8), 12,7 en la casi completa (13,1) y 13,4 en la completa (13,9).
- **Usos:** algún ataque está agotado entre el 1 % y el 4 % de los turnos. En el mapa 1 se notarán poco; más adelante, con ataques potentes, bastante más.
- **Bouldrino sale muy favorecido:** gana al primer intento el 60 % de las partidas en la ruta completa, frente al 9 % de hoy. Terra resiste a Fera, y ahora los rivales usan más ataques Fera. Conviene vigilarlo al jugar.
- **Revanchas:** en la ruta completa quedan demasiado fáciles (98 %). Se decide con los rangos, que darán margen para subir al entrenador.

## Orden de trabajo
Un commit por parte, probando el juego en cada una:
1. Ataques nuevos con su animación, usos y aprendizaje.
2. Enseñar ataques desde Equipo.
3. Experiencia nueva. Las vueltas a medias conservan su nivel.
4. Evolución y su escena.

## Terminado cuando
- Cada criatura aprende lo que dice la tabla y ninguna aprende a curarse antes del nivel 20.
- Los 144 ataques tienen animación y los usos bajan, se agotan y vuelven en el siguiente combate.
- Desde Equipo se cambian los ataques, y al empezar otra vuelta vuelven a los de nivel 5.
- Hopkit evoluciona a mitad de un combate con varios rivales y también al completar el mapa.
- Si pierdes antes de asegurar a Harrowhare, conservas a Hopkit.
- Harrowhare no se puede elegir al preparar una vuelta al mapa 1.
- Las partidas y copias de seguridad anteriores se abren sin perder nada.
- Funciona con el dedo, con teclado y con ratón.

## Fuera de este paso
Rangos y habilidades (paso siguiente), discos, tipo secundario en combate, tienda, el resto de evoluciones, Ferin y mapa 2.
