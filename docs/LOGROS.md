# Logros: revisión de los que no salían

Estado a 28 de diciembre de 2026, después de la beca MEC (423 eventos, 76 logros).

El informe de `docs/CONTENIDO.md` simula 500 vidas con la política «activa» y decisiones de evento **al azar**, sin retos, sin comprar nada en la tienda, sin estudiar doctorado, sin ciclos de nivel 3 y sin jugar el legado. Por eso muchos logros no salían aunque el juego sí los permita.

Para comprobarlos se añadió `tests/unit/achievements.test.ts`, que juega vidas con políticas que sí hacen esas cosas (gastar, estudiar doctorado, matricularse en cocina/policía/bomberos, trabajar sin título, elegir las opciones con operaciones, buscar fama o apariencia, jugar el legado y probar los retos). Resultado de la última pasada (beca MEC, 423 eventos y 76 logros): **72 de 76 logros** en la primera prueba y **legacy + dynasty** en la segunda (74 de 76). Solo faltan por confirmar `centenarian` y `ch_centenarian`, que dependen de la salud en la vejez.

## Los 33 logros que faltaban en el informe de la tanda 3

| Logro | Por qué no salía en el informe | Qué lo hace posible | Estado |
| --- | --- | --- | --- |
| `centenarian` | Morir a los 100 o más es raro (el riesgo de muerte a partir de 90 es del 21 % anual o más). | Salud alta a los 80–90 y suerte. Eventos de salud de la tanda 6 y reto `centenarian`. | Pendiente de confirmar con la tanda 6 |
| `parent_of_year` | El azar casi nunca cría a tres hijos y mantiene la relación alta con todos. | `p4_segundo_hijo` (repetible), `p4_tercer_hijo`, `p4_cuarto_hijo` y las opciones de cariño de `p4_*`. | Resuelto |
| `big_family` | Igual que el anterior: hacen falta 4 hijos. | `p4_primer_hijo`, `p4_segundo_hijo`, `p4_tercer_hijo` y `p4_cuarto_hijo` con `ops: ["child"]`. | Resuelto |
| `first_child` | No había ningún evento que creara hijos con el azar. | `p4_primer_hijo`, `p4_embarazo_tarde`, `p4_adopcion`. | Resuelto |
| `superstar` | Fama 90: las tandas 1–4 casi no dan fama. | Eventos de fama de la tanda 5 (vídeo viral, talento, colaboraciones, portadas, autógrafos, programa de máxima audiencia). | Resuelto |
| `famous_25` | Fama 70 antes de 26: no había eventos de fama juvenil suficientes. | `p5_festival_juvenil`, `p5_baile_viral`, `p5_talento_television` y `p5_video_viral` en etapa `youth`, más el reto `famous_25` (empieza con 30 de fama). | Resuelto |
| `phd` | El arnés no intentaba matricularse en el doctorado (lo excluía). | El doctorado ya existe en el motor. Se añadió `allowDoctorate` al arnés para probarlo. | Resuelto |
| `police_chief` | La política solo buscaba trabajos de titulación universitaria; policía pide el ciclo `police_academy`. | `allowVocational` en el arnés: estudia el ciclo de 2 años y luego asciende por `progress_work`. | Resuelto |
| `firefighter` | Igual: ciclo `fire_academy` de nivel 3. | `allowVocational`. | Resuelto |
| `chef_star` | Igual: ciclo `cooking` de nivel 3. | `allowVocational`. | Resuelto |
| `business_owner` | La simulación no llamaba a `buy("business_*")`. | `spend` en el arnés: compra negocio en cuanto tiene dinero. | Resuelto |
| `business_fortune` | Igual; además el negocio crece o quiebra cada año en el motor. | `spend` + crecimiento del negocio. | Resuelto |
| `homeowner` | La simulación no compraba casa. | `spend`: llama a `buy("house")` cada año que puede. | Resuelto |
| `mansion` | Igual, con la vivienda de nivel 4 (400.000 en España). | `spend` con sueldos altos. | Resuelto |
| `car_lover` | La simulación no compraba coche. | `spend`: llama a `buy("car")`. | Resuelto |
| `investor` | La simulación no invertía. | `spend`: `invest("stocks", 25)` cuando hay más de 100.000. | Resuelto |
| `crypto_whale` | Igual. | `spend`: `invest("crypto", 20)`. | Resuelto |
| `healthy_90` | Llegar a 90 con salud 60 o más es raro al azar. | Eventos de salud de la tanda 6 y buenas decisiones en la tanda 4 (`p4_chequeo_setenta`, `p4_buena_forma`, `p4_baile_salud`, `p4_caminata_diaria`). | Pendiente de confirmar con la tanda 6 |
| `married` | No había ningún evento con `ops: ["marry"]`. | `p4_boda_improvisada` y `p4_boda_playa`. | Resuelto |
| `divorced` | No había eventos con `ops: ["divorce"]`. | `p4_crisis_matrimonio` y `p4_divorcio_papeles`. | Resuelto |
| `rehab` | No había eventos con adicción ni `ops: ["rehab"]`. | `p4_dejar_tabaco` y `p4_pastillas_espalda` (adicción) → `p4_ayuda_adiccion` (rehab). | Resuelto |
| `beauty` | Apariencia 95: la política no hace gym ni belleza y había pocos eventos de imagen. | `p5_cambio_de_look`, `p5_apuntarse_al_gimnasio`, `p5_peluqueria_radical`, `p5_skincare_casero`, `p5_sesion_fotos`, `p5_concurso_belleza`, `p5_cirugia_estetica` y `p4_ritual_belleza`. | Resuelto |
| `icon` | Apariencia 90 y fama 60. | Los mismos eventos de imagen y fama de la tanda 5. | Resuelto |
| `soulmate` | Cónyuge con relación 95: no había eventos que subieran tanto la relación de pareja. | `p4_celos_telefono` (+25), `p4_luna_de_miel` (+25), `p4_aniversario_olvidado` (+20) y hablar con la pareja. | Resuelto |
| `black_sheep` | No había eventos que bajaran la relación con un progenitor hasta 15. | `p4_discusion_familiar` (−30, repetible) → `p4_ruptura_familiar` (−30, repetible). | Resuelto |
| `legacy` | El arnés no llamaba a `legacy()`. | `legacy` en el arnés: al morir continúa con un hijo. | Resuelto |
| `dynasty` | Igual, con tres generaciones. | `legacy: 2`. | Resuelto |
| `ch_poor_to_president` | Reto muy exigente (empezar pobre y ser presidente) y la política no forzaba la carrera política. | Reto `poor_to_president` + `career: "politician"` en el arnés. | Resuelto |
| `ch_centenarian` | Igual que `centenarian` y con reto. | Reto `centenarian` + salud alta (tanda 6). | Pendiente de confirmar |
| `ch_famous_25` | Igual que `famous_25`, con reto. | Reto `famous_25` + eventos de fama juveniles (tanda 5). | Resuelto |
| `ch_selfmade` | Requiere reto y llegar a un millón empezando pobre. | Reto `selfmade` + política que trabaja, ahorra e invierte. | Resuelto |
| `ch_phd` | Requiere reto y doctorado. | Reto `phd` + `allowDoctorate`. | Resuelto |
| `ch_survivor` | Requiere el reto y llegar vivo a 80; empieza con 25 de salud. | Reto `survivor` + opciones de salud en los eventos (el arnés puntúa las opciones por salud). | Resuelto |

## Logros de la beca MEC (añadidos con el paquete 7)

| Logro | Qué pide | Cómo se consigue | Estado |
| --- | --- | --- | --- |
| `scholar` | Conseguir una beca MEC | Solicitud concedida (`beca_concedida`): `apply_scholarship()` o eventos con `ops: ["beca_solicitar"]`. Lote `log-k` del test de logros. | Resuelto |
| `scholar_streak` | Cobrar la beca tres cursos seguidos | `beca.racha >= 3`: renovar sin perderla en un grado de 4 años. Lote `log-k`. | Resuelto |
| `scholar_tenth` | Quedarse sin beca por pocas décimas | Denegación por nota con la media a 5 puntos o menos del umbral (`beca_por_decimas`). Lotes `log-k`/`log-l` y evento `p7_denegada_decimas`. | Resuelto |
| `scholar_return` | Devolver una beca perdida | Perderla por suspender o dejar los estudios, y pagar la devolución (8 % de los ingresos anuales o `repay_scholarship()`). Lote `log-l` (`lazyStudy`). | Resuelto |

## Pendientes al cerrar la beca MEC

- `centenarian` y `ch_centenarian`: dependen de la salud en la vejez; se alimentan con los eventos de la tanda 6 y se vuelven a medir al final.
