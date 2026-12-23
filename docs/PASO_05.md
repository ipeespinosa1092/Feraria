# Paso 5 — Criaturas que crecen

**Estado: tercera versión, 23-12-2026, con todas las decisiones de Felipe. Pendiente solo de su OK para programar.**
Las reglas decididas están en `docs/REGLAS.md` (secciones 2, 3, 4, 5, 6 y 9) y no se repiten aquí. Los números de este documento son propuestas para probar.

## Objetivo
Que las criaturas aprendan ataques con más variedad y usos limitados, que ganen experiencia según el rival y que evolucionen con su propia escena.

## Parte A · Ataques, usos y aprendizaje
**144 ataques:** los 72 de hoy y 72 nuevos, doce por tipo. Las tablas completas están en `docs/paso_05/ataques.csv` y `docs/paso_05/aprendizaje.csv`, y se abren con Excel.

| Tipo | Ataques nuevos (potencia · usos) |
|---|---|
| Ignis | Pavesas (15×2-3 · 20), Soplo caliente (50 · 20), Rueda de fuego (60 · 15), Calor voraz (70 · 10), Zarpa ígnea (75 · 10), Estallido de magma (100 · 8) |
| Aqua | Gota pesada (40 · 20), Salpicón (35 · 20), Latigazo de agua (55 · 15), Abrazo abisal (70 · 10), Remolino (70 · 10), Marejada (85 · 8) |
| Natura | Lluvia de hojas (15×2-3 · 20), Látigo de liana (45 · 20), Semillazo (55 · 15), Zarza trepadora (70 · 10), Flor cortante (85 · 8), Bosque furioso (120 · 5) |
| Terra | Puñado de arena (35 · 20), Pisotón (50 · 20), Rocas rodantes (25×2-3 · 15), Cabezazo de piedra (60 · 15), Colmillo de cuarzo (70 · 10), Socavón (100 · 8) |
| Ventus | Soplido (35 · 20), Aletazo (40 · 20), Ráfaga cortante (55 · 15), Remonte (65 · 15), Vendaval (85 · 8), Ojo de la tormenta (95 · 8) |
| Glacies | Copo punzante (40 · 20), Granizada (15×2-3 · 20), Cuchilla de escarcha (55 · 15), Abrazo glacial (65 · 15), Colmillo de hielo (70 · 10), Ventisca (90 · 8) |
| Fulgur | Pellizco eléctrico (35 · 20), Arco voltaico (20×2-3 · 20), Látigo de rayos (55 · 15), Sorbo de energía (65 · 15), Colmillo de trueno (70 · 10), Gran descarga (100 · 8) |
| Machina | Lluvia de tornillos (15×2-3 · 20), Golpe de chapa (45 · 20), Engranaje (55 · 15), Taladro (80 · 10), Prensa (90 · 8), Cañón de vapor (115 · 5) |
| Fortis | Palmada (35 · 20), Codazo (45 · 20), Barrido de pierna (50 · 20), Gancho (70 · 10), Derribo (95 · 8), Golpe maestro (105 · 5) |
| Umbra | Toque sombrío (35 · 20), Susurro (45 · 20), Garras de la noche (20×2-3 · 20), Colmillo oscuro (65 · 15), Pesadilla (80 · 10), Luna negra (95 · 8) |
| Lux | Centelleo (35 · 20), Prisma (20×2-3 · 20), Lanza de luz (60 · 15), Halo cortante (70 · 10), Alba radiante (85 · 8), Juicio de luz (105 · 5) |
| Fera | Empujón (40 · 20), Coletazo (35 · 20), Dentellada (50 · 20), Refunfuño (— · 15), Embate (75 · 10), Furia salvaje (90 · 8) |

«15×2-3» significa que golpea 2 o 3 veces con potencia 15.

**Usos por combate.** Se recuperan al empezar cada combate, no con cada rival del mismo combate:

| Ataque | Usos |
|---|---:|
| Potencia total hasta 50 | 20 |
| 51 a 65 | 15 |
| 66 a 80 | 10 |
| 81 a 100 | 8 |
| Más de 100 | 5 |
| Cambia un poco una estadística | 15 |
| La cambia mucho, cambia dos a la vez o solo provoca un estado | 8 |
| Cura la mitad de la vida | 5 |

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
- **Una sola carta por copia:** la misma copia evoluciona en cada vuelta en la que llegue al nivel, pero solo da carta nueva la primera vez. Si esa carta se perdió por no asegurarla, la siguiente vez vuelve a darla.
- Al completar el mapa solo sale la escena de las copias que aún no han dado su carta.
- Se puede elegir «Ahora no». Vuelve a ofrecerse al final de la vuelta.
- Durante la vuelta, Harrowhare ocupa el sitio de Hopkit y conserva nivel, ataques y porcentaje de vida.
- Cuando da carta, hay que asegurarla, como la de un sobre. Si pierdes antes, conservas a Hopkit y puedes repetirlo.
- En la pantalla de preparar equipo, Harrowhare sale en gris con el texto «Desde nivel 14».
- **Partidas anteriores:** si ya tienes un Hopkit de nivel 15, la escena sale la próxima vez que completes el mapa con él.

**Animación.** No hace falta pedirla a ChatGPT. Se hace por código con los dos sprites que ya están en el Criadero, para que sean exactamente los mismos dibujos: fondo oscuro, silueta blanca que alterna entre las dos formas cada vez más rápido, destello del color de su tipo, Harrowhare a color y su carta. Se puede saltar y respeta «reducir movimiento».

## Niveles de evolución propuestos
Los que faltaban y los que Felipe ha pedido subir el 23-12-2026. Los demás no cambian.

| Familia | Primera evolución | Segunda evolución |
|---|---:|---:|
| Leafis → Sparktis → Fulmantis | 16 | 38 |
| Tidlet → etapa 2 → etapa 3 | 18 | 40 |
| Duskpup → Duskhound → Duskfang | 18 | 40 |
| Dilly → Plattadillo → Bastadillo | 18 | 40 |
| Gustcub → Galebrawl → Zephmaster | 22 | 42 |
| Seapip → Coralquine | 24 | — |
| Llamplet → Llampere | 22 | — |

| Tercera etapa que se retrasa | Antes | Ahora |
|---|---:|---:|
| Quercolossus | 32 | 38 |
| Granarat | 33 | 38 |
| Capyzen | 33 | 40 |
| Gallantor | 34 | 40 |
| Frondraco | 30 | 40 |
| Credator | 30 | 40 |

Frondraco y Credator pasan a contarse como formas adultas, como los demás iniciales. Falta diseñar sus adolescentes de nivel 20. Estos niveles también hay que cambiarlos en el Criadero, para que otra exportación no traiga los antiguos.

## Equilibrio
No se ajusta a fondo en este paso: el inicial definitivo será Ferin y los iniciales de hoy son provisionales. Basta comprobar que el mapa se puede completar y que ningún combate se atasca.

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
- La misma copia de Hopkit vuelve a evolucionar en otra vuelta sin dar una segunda carta.
- Hopkit evoluciona a mitad de un combate con varios rivales y también al completar el mapa.
- Si pierdes antes de asegurar a Harrowhare, conservas a Hopkit.
- Harrowhare no se puede elegir al preparar una vuelta al mapa 1.
- Las partidas y copias de seguridad anteriores se abren sin perder nada.
- Funciona con el dedo, con teclado y con ratón.

## Fuera de este paso
Rangos y habilidades (paso siguiente), discos, tipo secundario en combate, tienda, el resto de evoluciones, Ferin y mapa 2.
