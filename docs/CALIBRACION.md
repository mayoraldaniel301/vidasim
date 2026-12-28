# Calibración de vidasim

Generado con `cargo run --release --manifest-path crates/engine/Cargo.toml --example calibrate` el 28 de diciembre de 2026.

1000 vidas con semillas `calib-0000` … `calib-0999`, país y familia al azar (los mismos pesos que la interfaz). Las decisiones de evento se eligen al azar con la semilla de cada vida. Cuatro políticas, 250 vidas cada una:

- **Pasiva**: no estudia, no trabaja, no hace actividades ni compra nada. Solo cumple años y decide en los eventos.
- **Trabajadora**: desde los 18 elige una profesión sin titulación obligatoria y lo intenta cada año hasta entrar. Responde con las mejores respuestas. Si la contratan, se queda en ese puesto.
- **Estudiosa**: desde los 18 se matricula en un grado o máster que cumpla sus requisitos, y al terminar elige una profesión de su titulación y lo intenta cada año. Responde con las mejores respuestas.
- **Endeudada**: como la pasiva, pero a los 25 años tiene dos hijos y deja de trabajar. Sirve para ver el aviso previo y el tope de la deuda.

Todas las cifras de dinero están en la moneda local del país de cada vida.

## Patrimonio al morir

| Grupo | n | p10 | Mediana | p90 | Mínimo | Máximo | En negativo | Mediana de deuda |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Todas | 1000 | -13.577 | 102.617 | 3.015.599 | -107.683 | 39.482.745 | 117 | 0 |
| pasiva | 250 | 16.503 | 46.370 | 123.050 | 2.520 | 429.679 | 0 | 0 |
| trabajadora | 250 | 259.840 | 1.152.952 | 7.134.547 | 5.875 | 39.482.745 | 0 | 0 |
| estudiosa | 250 | 44.669 | 814.721 | 3.531.575 | -107.683 | 27.635.588 | 4 | 0 |
| endeudada | 250 | -44.000 | 5.964 | 77.890 | -58.000 | 374.782 | 113 | 0 |

## Deuda y tope

El tope de deuda es 4.000 puntos (40.000 en un país de coste 1,0; se escala con el coste de cada país). El aviso previo salta al 60 % del tope.

| Grupo | Con aviso previo | Con tope alcanzado | Deuda máxima observada | Tope teórico (coste 1,0) |
| --- | ---: | ---: | ---: | ---: |
| Todas | 112 | 111 | 58.000 (100 % del tope del país) | 40.000 |
| pasiva | 0 | 0 | 0 (0 % del tope del país) | 40.000 |
| trabajadora | 0 | 0 | 0 (0 % del tope del país) | 40.000 |
| estudiosa | 0 | 0 | 0 (0 % del tope del país) | 40.000 |
| endeudada | 112 | 111 | 58.000 (100 % del tope del país) | 40.000 |

## Edad de muerte

| Grupo | Media | Mediana | p10 | p90 | Mínimo | Máximo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Todas | 70.2 | 73 | 56 | 82 | 4 | 90 |
| pasiva | 69.9 | 72 | 56 | 82 | 4 | 89 |
| trabajadora | 69.7 | 73 | 55 | 81 | 11 | 90 |
| estudiosa | 71.0 | 74 | 57 | 81 | 5 | 86 |
| endeudada | 70.2 | 73 | 54 | 82 | 13 | 87 |

Distribución por tramos de edad (todas las vidas):

| Tramo | Vidas | % |
| --- | ---: | ---: |
| <18 | 9 | 0.9 % |
| 18-39 | 10 | 1.0 % |
| 40-64 | 225 | 22.5 % |
| 65-79 | 569 | 56.9 % |
| 80-89 | 186 | 18.6 % |
| 90+ | 1 | 0.1 % |

## Causas de muerte (todas las vidas)

| Causa | Vidas |
| --- | ---: |
| heart | 264 |
| respiratory | 239 |
| stroke | 179 |
| cancer | 151 |
| accident | 69 |
| unknown | 53 |
| old_age | 44 |
| dementia | 1 |

## Última profesión al morir

Se cuenta la profesión del resumen de vida (la última que tuvo, aunque ya estuviera jubilado).

| Profesión | Pasiva | Trabajadora | Estudiosa | Endeudada | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| (sin profesión) | 250 | 4 | 35 | 250 | 539 |
| designer | 0 | 0 | 47 | 0 | 47 |
| farmer | 0 | 31 | 6 | 0 | 37 |
| waiter | 0 | 26 | 10 | 0 | 36 |
| musician | 0 | 28 | 6 | 0 | 34 |
| courier | 0 | 22 | 11 | 0 | 33 |
| teacher | 0 | 0 | 29 | 0 | 29 |
| soldier | 0 | 19 | 9 | 0 | 28 |
| entrepreneur | 0 | 22 | 5 | 0 | 27 |
| influencer | 0 | 21 | 5 | 0 | 26 |
| writer | 0 | 16 | 10 | 0 | 26 |
| office_clerk | 0 | 18 | 6 | 0 | 24 |
| athlete | 0 | 15 | 6 | 0 | 21 |
| actor | 0 | 17 | 3 | 0 | 20 |
| driver | 0 | 11 | 9 | 0 | 20 |
| nurse | 0 | 0 | 16 | 0 | 16 |
| accountant | 0 | 0 | 15 | 0 | 15 |
| journalist | 0 | 0 | 12 | 0 | 12 |
| politician | 0 | 0 | 9 | 0 | 9 |
| pilot | 0 | 0 | 1 | 0 | 1 |

## Decisiones por vida

Media de eventos resueltos por vida: **1.5** (con los 2 eventos actuales).
