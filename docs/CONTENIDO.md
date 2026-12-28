# Contenido y simulación de vidasim

Generado por `npx vitest run tests/unit/simulation.test.ts` el 28 de diciembre de 2026.
La prueba escribe este archivo a partir de una simulación de 500 vidas con la política «activa»
(estudia cuando puede, hace dos actividades al año si puede, habla con alguien y busca trabajo de su titulación).
Las decisiones de evento se eligen al azar con la semilla de cada vida.

## Eventos

- Total: **135** en 3 paquetes.
- Rareza: común 111, rara 19, épica 5.
- Por etapa: school 49, teen 35, youth 34, child 13, baby 6, adult 1.

| Paquete | Archivo | Eventos |
| --- | --- | ---: |
| ejemplo | `pack0_ejemplo.json` | 2 |
| infancia y colegio | `pack1_infancia.json` | 64 |
| adolescencia y juventud | `pack2_adolescencia.json` | 69 |

## Simulación de 500 vidas

- Decisiones por vida (media): **23.0**.
- Decisiones por vida equivalente a 70 años: **23.6** (objetivo: al menos 25).
- Decisiones en las vidas que llegan a 70 años o más (321 vidas): **23.0**.
- Edad media de muerte: 71.3 años.
- Eventos distintos que salen: **135** de 135.
- Logros distintos desbloqueados: **39** de 72; media de 10.7 logros por vida.

Logros que no salen en estas 500 vidas (pueden requerir un reto, una decisión concreta o más suerte):

- `centenarian`
- `parent_of_year`
- `big_family`
- `first_child`
- `superstar`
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
- `healthy_90`
- `married`
- `divorced`
- `rehab`
- `beauty`
- `icon`
- `soulmate`
- `black_sheep`
- `legacy`
- `dynasty`
- `ch_poor_to_president`
- `ch_centenarian`
- `ch_famous_25`
- `ch_selfmade`
- `ch_phd`
- `ch_survivor`
