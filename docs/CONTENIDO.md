# Contenido y simulación de vidasim

Generado por `npx vitest run tests/unit/simulation.test.ts` el 28 de diciembre de 2026.
La prueba escribe este archivo a partir de una simulación de 500 vidas con la política «activa»
(estudia cuando puede, hace dos actividades al año si puede, habla con alguien y busca trabajo de su titulación).
Las decisiones de evento se eligen al azar con la semilla de cada vida.

## Eventos

- Total: **341** en 6 paquetes.
- Rareza: común 272, rara 64, épica 5.
- Por etapa: adult 200, youth 52, school 50, teen 35, retired 23, child 13, baby 6.

| Paquete | Archivo | Eventos |
| --- | --- | ---: |
| ejemplo | `pack0_ejemplo.json` | 2 |
| infancia y colegio | `pack1_infancia.json` | 64 |
| adolescencia y juventud | `pack2_adolescencia.json` | 69 |
| trabajo, dinero y casa | `pack3_trabajo_dinero.json` | 68 |
| familia, relaciones y salud | `pack4_familia_salud.json` | 70 |
| ley, riesgo, fama y hobbies | `pack5_ley_fama.json` | 68 |

## Simulación de 500 vidas

- Decisiones por vida (media): **55.6**.
- Decisiones por vida equivalente a 70 años: **54.5** (objetivo: al menos 25).
- Decisiones en las vidas que llegan a 70 años o más (326 vidas): **60.5**.
- Edad media de muerte: 71.6 años.
- Eventos distintos que salen: **332** de 341.
- Logros distintos desbloqueados: **48** de 72; media de 11.0 logros por vida.

Logros que no salen en estas 500 vidas (pueden requerir un reto, una decisión concreta o más suerte):

- `centenarian`
- `famous_25`
- `phd`
- `police_chief`
- `firefighter`
- `chef_star`
- `business_owner`
- `business_fortune`
- `homeowner`
- `mansion`
- `car_lover`
- `investor`
- `crypto_whale`
- `divorced`
- `beauty`
- `icon`
- `legacy`
- `dynasty`
- `ch_poor_to_president`
- `ch_centenarian`
- `ch_famous_25`
- `ch_selfmade`
- `ch_phd`
- `ch_survivor`
