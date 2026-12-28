# Paquetes de eventos

Cada archivo `packN_*.json` contiene un objeto `{ "schema": 1, "pack": "nombre", "events": [...] }`.
El validador de referencia es `scripts/validate-events.mjs` y el motor aplica las mismas reglas.

## Evento

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | string | Único en todo el juego, `p<paquete>_<palabras>` |
| `stage` | lista | `baby` (0-2), `child` (3-5), `school` (6-11), `teen` (12-17), `youth` (18-24), `adult` (25-64), `retired` (65+) |
| `tags` | lista | `childhood`, `school`, `teen`, `university`, `work`, `family`, `health`, `money`, `law`, `fame`, `oldage`, `love`, `absurd`, `drama`, `humor` |
| `rarity` | string | `common`, `rare`, `epic` |
| `once` | bool | Si es `true`, el evento sale como máximo una vez por vida |
| `cooldown` | int | Años mínimos entre repeticiones (solo si `once` es `false`) |
| `weight` | int | Peso relativo 1-200 (opcional, por defecto 100) |
| `target` | string | Opcional: `parent`, `sibling`, `friend`, `partner`, `spouse`, `child`, `any`. El motor exige que exista una persona viva de ese tipo y sustituye `{name}` por su nombre |
| `cond` | objeto | Condiciones, todas opcionales |
| `title`, `text` | `{es, en}` | Texto del evento. `text` debe tener entre 1 y 3 frases |
| `options` | lista | 2 a 4 opciones, cada una con `label: {es, en}` y `fx` |

## Condiciones (`cond`)

- `age: [min, max]`
- `stage: [..]`
- `country: ["ES", ...]` (códigos: ES, MX, AR, US, DE, FR, JP, NG, IN, BR)
- `chance`: probabilidad base 0-1 cuando se cumple todo lo demás
- Enteros mínimos/máximos: `happiness_min`, `happiness_max`, `health_min`, `health_max`, `intelligence_min`, `intelligence_max`, `appearance_min`, `appearance_max`, `reputation_min`, `reputation_max`, `fame_min`, `fame_max`, `money_min`, `money_max`, `edu_min` (0-6), `job_min_level`, `children_min`, `family_level_min`, `family_level_max`
- Booleanos: `job_none`, `job_any`, `married`, `has_partner`, `has_children`
- `career: ["doctor", ...]` (ids de profesión)
- `flags`, `not_flags`: listas de marcas internas
- Beca MEC: `beca_activa` (booleano), `beca_tipo` (`bachillerato`, `fp`, `grado`, `master`, `doctorado`), `beca_motivo` (`concedida`, `renta`, `nota`, `papeleo`, `perdida_notas`, `abandono`, `fin_etapa`), `beca_racha_min`, `beca_anios_min`, `beca_devolver_min`
- Expediente: `nota_min`, `nota_max` (nota media acumulada 0-100; 74 = 7,4), `enrolled` (booleano: está matriculado en un programa)

## Efectos (`fx`)

- Enteros: `happiness`, `health`, `intelligence`, `appearance`, `reputation`, `fame` (-40 a 40), `money` (-5000 a 5000, en puntos que el motor escala según el país), `rel_all` (-30 a 30)
- `rel_kind`: `{ "parent": 5, "friend": -3 }` (tipos: `parent`, `sibling`, `friend`, `partner`, `spouse`, `child`, `any`)
- `flags` / `unflags`: marcas internas (las de `flags` llevan el prefijo de tu paquete)
- `ops`: `promotion`, `fired`, `marry`, `child`, `divorce`, `partner`, `rehab`, `beca_solicitar` (intenta pedir la beca MEC en la ventana del curso), `beca_reclamar` (reclama una denegación del curso), `beca_devolver` (paga de golpe lo que quede por devolver)
- `death_risk`: 0 a 0.3 (riesgo de morir en ese año)
- `jail_years`: 0 a 5
- `addiction`: -40 a 40
- `chain`: `[{ "id": "...", "chance": 0.5 }]` eventos de seguimiento (deben existir en el mismo paquete)

## Reglas de estilo

- Textos propios, en español natural (tuteo) y en inglés natural. No traducción literal.
- Humor seco, situaciones reconocibles, nada de clichés ni moralejas.
- Sin contenido explícito, sin marcas reales, sin copiar textos de otros juegos.
- Como máximo un signo de exclamación por texto; nunca `!!`.
- Las opciones deben ser decisiones con consecuencias distintas, no solo "Aceptar / Rechazar".
- Si `once` es `false`, el texto debe funcionar aunque se repita.
