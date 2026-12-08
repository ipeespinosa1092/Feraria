# Cómo cambiar los ataques

Todos los ataques del juego están en **`ataques.csv`** (esta misma carpeta).
Ábrelo con Excel (doble clic) o súbelo a Google Sheets. Cada fila es un ataque.

## Columnas

| Columna | Qué poner | Ejemplo |
|---|---|---|
| Clave (no cambiar) | Nombre interno. **No lo cambies**: las criaturas y las animaciones lo usan. Para un ataque nuevo, inventa una en minúsculas sin tildes y con guiones. | `brasa`, `mi-ataque-nuevo` |
| Nombre | Como se ve en el juego. | `Brasa` |
| Tipo | Uno de: Ignis, Aqua, Natura, Terra, Ventus, Glacies, Fulgur, Machina, Fortis, Umbra, Lux, Fera. | `Ignis` |
| Potencia | De 0 a 250. **0 = no hace daño** (ataque de estado). | `40` |
| Precisión % | De 1 a 100. | `95` |
| Estado | Vacío, o: quemar, envenenar, paralizar, dormir. | `quemar` |
| Prob. estado % | Probabilidad del estado. Vacío = 100. | `10` |
| Estadísticas | Quién (`yo` o `rival`), cuánto (de -3 a +3) y cuál (Ataque, Defensa, Velocidad). Se puede añadir una probabilidad. Varias, unidas con `y`. | `rival -1 Velocidad 20%` · `yo +1 Ataque y yo +1 Velocidad` |
| Curar | `sí` = cura la mitad de la vida. | `sí` |
| Drenar | `sí` = recupera la mitad del daño que hace. | `sí` |
| Rebote | `sí` = quien ataca recibe 1/4 del daño que hace. | `sí` |
| Ataca primero | `sí` = actúa antes aunque sea más lento. | `sí` |
| Crítico fácil | `sí` = más golpes críticos. | `sí` |
| Golpes | Golpea varias veces: mínimo y máximo (de 2 a 5). | `2 a 3` |
| Descripción | El texto que lo explica. | `Una brasa pequeña.` |

Las casillas que no se usan se dejan **vacías**.

## Al guardar
- En Excel: **Archivo → Guardar** y, si pregunta, mantén el formato **CSV**. Si te deja elegir, usa **«CSV UTF-8»** (así las tildes no se rompen).
- En Google Sheets: **Archivo → Descargar → Valores separados por comas (.csv)** y pon el archivo descargado en esta carpeta con el nombre `ataques.csv`.

Después dile a Claude «aplica los ataques»: lo comprueba, lo prueba y lo publica.
Si algo está mal escrito, el juego **no se publica roto**: sale un aviso con la fila y la columna que hay que arreglar.

## Qué ataques aprende cada criatura
Hay tres tablas más en esta carpeta, también para Excel (separadas por `;`). En los ataques y criaturas puedes poner el nombre tal cual sale en el juego.

- **`aprendizaje.csv`** — ataques por nivel. Columnas: `Criatura;Nivel;Ataque`. Cada fila es «esta criatura aprende este ataque al llegar a este nivel». Las que tienen nivel 5 son los ataques con los que empieza. En combate sabe los 4 últimos que ha aprendido hasta su nivel.
- **`discos.csv`** — los discos de ataque. Columnas: `Disco;Ataque` (por ejemplo `D01;Embestida ardiente`). No se gastan al usarlos.
- **`discos_por_criatura.csv`** — qué discos puede usar cada criatura: los de su tipo y los de los tipos que pongas (por ejemplo `Creddie;Fortis y Terra`).

Todo esto se ve en el juego en **Enciclopedia** (menú de mapas): pestaña *Criaturas* (qué aprende cada una) y pestaña *Ataques* (todos, por tipo, y el filtro *Discos*). Toca un ataque para ver su ficha y quién lo aprende.
