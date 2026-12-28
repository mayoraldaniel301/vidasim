# Plan de vidasim

Estado real a 28 de diciembre de 2026. «Hecho» significa que existe en el repositorio y que se ha ejecutado al menos una comprobación; cuando algo no se ha probado, se dice.

| Fase | Qué incluye | Estado | Notas |
| --- | --- | --- | --- |
| 0. Base | Repo, Vite, TypeScript, Rust/WASM, CSS de base, publicación en GitHub Pages | Hecho | `npm run build` pasa; workflow de Pages y demo pública en verde. |
| 1. Motor | RNG con semilla, creación de vida, Tick anual, estadísticas, muerte, guardado y carga | Hecho | 16 tests de Rust en verde (`cargo test`: 2 del RNG + 14 de integración). |
| 2. Decisiones | Eventos en JSON, condiciones, efectos, cadenas, actividades, estudios, trabajo, finanzas, relaciones, legado | Hecho en código | **Solo hay 2 eventos de ejemplo.** El validador y el motor aceptan más paquetes. |
| 3. Interfaz de escritorio | Tres columnas, diario, botón Cumplir años, teclado, paneles | Hecho | Comprobado con Playwright a 1440 px. |
| 4. Móvil y tableta | Dos y una columna, navegación inferior, hojas, objetivos táctiles, sin desbordes | Hecho en CSS | Revisado con Playwright a 390 px; falta dispositivo real. |
| 5. Contenido | 400 o más eventos propios en ES/EN, 60 o más logros, 6 retos, reto diario | Hecho | 76 logros, 6 retos y reto diario con ranking local. **423 eventos propios en 8 paquetes** (tandas 1 a 6 y paquete de la beca MEC). |
| 6. Extras | Guardado con versión y migración, exportar/importar, tarjeta PNG, sonido, vibración, PWA, temas y alto contraste | Hecho en código | PWA genera `sw.js` y manifest; la tarjeta PNG se revisó a ojo en la sesión anterior. |
| 7. Calidad | Tests unitarios TS, E2E Playwright, axe, capturas 360/390/768/1440/1920 en claro y oscuro, Lighthouse ≥ 90 y accesibilidad 100 | Parcial | Vitest (`npm run test:unit`): esquema, alcanzabilidad, simulación de 500 vidas y logros (13 tests en verde con la tanda 4). Rust: 16 tests en verde. axe pasó a mano con Playwright (18 estados) en la sesión anterior; aún sin E2E, capturas ni Lighthouse. |
| 8. Documentación | README, plan, pendientes, informe | Hecho | Este documento, `docs/PENDIENTE.md` y `docs/CALIBRACION.md`. |
| 9. Balance | Tope de deuda, aviso previo, gastos fijos ajustados, simulación de 1.000 vidas | Hecho (28 dic) | Ver abajo. |

## Balance (28 de diciembre de 2026)

Cambios en `crates/engine/src/game.rs`:

- **Tope de deuda**: la deuda (`in_debt`) crece con el 5 % anual hasta 4.000 puntos (40.000 en un país de coste 1,0; se escala con el coste del país). Al llegar al tope se congela y se anuncia una vez. Comprobado con el test `debt_warns_first_then_freezes_at_cap`.
- **Aviso previo**: al 60 % del tope se emite el mensaje `debt_warning` y se pierde algo de felicidad. El aviso vuelve a saltar si la deuda baja de la mitad del umbral y vuelve a subir.
- **`in_debt`**: el mensaje de entrada en deuda sale una sola vez por racha, no cada año.
- **Gastos fijos**: a partir de 25 años el gasto fijo de vida se calcula sobre el ingreso real del año (62 %, mínimo 300 puntos, máximo 800). Quien no tiene ingresos gasta el mínimo. La pensión mínima sin empleo previo sube de 180 a 300 puntos para que una jubilación pasiva no genere déficit. Hijos, coche y vivienda siguen sumando aparte.
- **Secundaria automática**: quien llega a los 18 sin repetir ni dejar los estudios obtiene el nivel educativo 2 (`finished_high_school`). Antes el nivel se quedaba en 1 y no se podía estudiar ni trabajar en casi nada sin tocar el guardado. Es un fallo de motor que encontré al calibrar.

Simulación de 1.000 vidas (`cargo run --release --manifest-path crates/engine/Cargo.toml --example calibrate`), con cuatro políticas de 250 vidas: pasiva, trabajadora, estudiosa y endeudada. Resultados completos en [CALIBRACION.md](CALIBRACION.md). Resumen:

| Grupo | Patrimonio mediano | Patrimonio p10 | En negativo | Aviso de deuda | Tope alcanzado | Edad media de muerte |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pasiva | 46.370 | 16.503 | 0 | 0 | 0 | 69,9 |
| Trabajadora | 1.152.952 | 259.840 | 0 | 0 | 0 | 69,7 |
| Estudiosa | 814.721 | 44.669 | 4 | 0 | 0 | 71,0 |
| Endeudada | 5.964 | −44.000 | 113 | 112 | 111 | 70,2 |

La vida pasiva ya no termina con deuda absurda: mediana de 46.370 y ningún caso en negativo. La deuda máxima observada es el 100 % del tope de cada país (58.000 en Estados Unidos). Las vidas estudiosa con patrimonio negativo tienen deuda de estudios, que es otra partida y se paga con el 6 % de los ingresos.

## Beca MEC (28 de diciembre de 2026)

Mecánica nueva en `crates/engine/src/game.rs`, determinista con la semilla:

- **Estado** (`BecaState`): activa, tipo (`bachillerato`, `fp`, `grado`, `master`, `doctorado`), cuantía anual, curso en que se concedió, motivo de la última solicitud, años cobrados, racha de cursos seguidos y cantidad pendiente de devolver. Va en el guardado con `serde(default)`, así que los guardados viejos siguen cargando (versión 1).
- **Expediente académico**: `nota_media` acumulada (0-100; 74 = 7,4), `aprobadas_curso`, `suspensas_curso`, `creditos_aprobados`, `creditos_suspensos` y `cursos_cursados`. Cada curso simula 10 asignaturas de 6 créditos a partir de la nota del programa, la inteligencia y algo de azar. Si suspende 5 o más, repite curso.
- **Solicitud**: se puede pedir en Bachillerato (16-17 años), FP, grado, máster o doctorado. Ventana anual: una solicitud por curso; si no se pide, se pierde ese curso. Métodos `apply_scholarship()`, `appeal_scholarship()` (reclamación, una por curso) y `repay_scholarship()` (devolver de una vez). También desde eventos con `ops`: `beca_solicitar`, `beca_reclamar`, `beca_devolver`.
- **Concesión**: depende de la renta (la del hogar de origen mientras se depende de él, hasta los 25 años sin trabajo; después, el ingreso propio), de la nota media (55 en Bachillerato y FP; 60 en grado; 62 en máster y doctorado) y de un 14 % de fallo por papeleo. Si la nota se queda a 5 puntos o menos del umbral (medio punto en la escala de 10) se marca `beca_por_decimas`. Motivos: `renta`, `nota`, `papeleo`.
- **Cuantía** (cifras estimadas del juego, no cantidades oficiales): parte fija + parte variable (55 % renta, 45 % expediente) en «puntos» que el motor convierte a moneda local (1 punto = 10 × coste del país). Bachillerato 120 + 90; FP 300 + 240; grado 420 + 360; máster 360 + 300; doctorado 320 + 240. Con la familia más pobre y nota 7, un grado da unos 6.590 al año en España.
- **Mantenimiento**: la beca exige aprobar al menos 8 de las 10 asignaturas. Si no, se pierde (`perdida_notas`), se genera `beca_devolucion` por la mitad del último cobro anual y la deuda se paga con el 8 % de los ingresos anuales o de golpe. Dejar los estudios con beca (`abandono`) genera la misma devolución. Al terminar la etapa (18 en Bachillerato o cambio de nivel de estudios) la beca se cierra sin devolución (`fin_etapa`).
- **Efectos**: mientras se cobra, la beca suma su cuantía anual a los ingresos (no cuenta para el gasto fijo de vida), la matrícula no suma deuda de estudios y sube la felicidad al concederse. Los eventos la usan con condiciones nuevas: `beca_activa`, `beca_tipo`, `beca_motivo`, `beca_racha_min`, `beca_anios_min`, `beca_devolver_min`, `nota_min`, `nota_max`, `enrolled`.
- **Interfaz**: panel de estudios con estado de la beca, expediente, botones «Pedir beca MEC», «Reclamar la beca» y «Devolver la beca», y mensajes nuevos en el diario (`beca_concedida`, `beca_denegada`, `beca_perdida`, `beca_devuelta`, `beca_reclamada`, `beca_fin`, `course_repeated`).
- **Logros nuevos** (76 en total): `scholar` (becario MEC), `scholar_streak` (tres cursos seguidos), `scholar_tenth` (denegada por décimas) y `scholar_return` (devolverla).
- **Eventos**: 14 en `content/events/pack7_beca.json` (preparar papeles, la web caída, certificado que falta, resolución tardía, denegada por décimas, denegada por renta, pago retrasado, devolverla, compañeros con beca, camarero para llegar a fin de mes, repetir curso, recurso, renovación y Erasmus). Resultados de la simulación de 800 vidas de `tests/unit/beca.test.ts` (semillas nuevas, no comparables con las de 500 vidas al azar):

| Grupo | Vidas | Patrimonio mediano | Deuda media | Deuda máxima | Edad media de muerte |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sin política de beca (`beca-base`) | 400 | 6.355.659 | 2.007 | 280.104 | 70,1 años |
| Piden beca y estudian (`beca-con` + `beca-lazy`) | 400 | 5.941.844 | 1.578 | 210.311 | 71,5 años |

Salen los 14 eventos de beca (14/14) y el equilibrio se mantiene: el patrimonio mediano baja un 6,5 % en el grupo con beca, la deuda media es menor (1.578 frente a 2.007) y la edad media de muerte sube 1,4 años. Las cifras son orientativas: los grupos usan semillas distintas.

## Contenido por tandas

El informe con el recuento y la simulación de 500 vidas se regenera en [CONTENIDO.md](CONTENIDO.md) con cada tanda.

| Tanda | Paquete | Eventos | Simulación de 500 vidas |
| --- | --- | ---: | --- |
| 1. Infancia y colegio | `pack1_infancia.json` | 64 (+2 de ejemplo) | 12,0 decisiones por vida equivalente a 70 años; 66 de 66 eventos salen; 36 de 72 logros en vidas sin decisiones de adulto. Objetivo de 25 aún no alcanzable: solo hay eventos hasta los 11 años. |
| 2. Adolescencia y juventud | `pack2_adolescencia.json` | 69 (35 de 12–17 años y 34 de 18–24) | 23,6 decisiones por vida equivalente a 70 años; 135 de 135 eventos salen; 39 de 72 logros. Aún faltan las etapas adulta y de jubilación para llegar a 25. Deploy en verde (run `52207820841`). |
| 3. Trabajo y carrera + dinero y casa | `pack3_trabajo_dinero.json` | 68 (34 de trabajo y carrera y 34 de dinero y casa; etapa adulta) | 50,2 decisiones por vida equivalente a 70 años; 203 de 203 eventos salen; 39 de 72 logros (las decisiones de evento se eligen al azar, por eso los logros que piden una compra o un matrimonio concreto no salen en esta simulación). |
| 4. Familia y relaciones + salud | `pack4_familia_salud.json` | 70 (35 de familia y relaciones y 35 de salud; incluye boda, hijos, gemelos, divorcio y adicción) | 56,8 decisiones por vida equivalente a 70 años; 272 de 272 eventos salen en 800 vidas (350 al azar, 200 con retos y 250 que prefieren las opciones con operaciones); 46 de 72 logros en 500 vidas al azar y 64 de 72 con `tests/unit/achievements.test.ts`. Ver [LOGROS.md](LOGROS.md). |
| 5. Ley y riesgo + fama y hobbies | `pack5_ley_fama.json` | 68 (34 de ley y riesgo y 34 de fama, imagen y hobbies) | 54,5 decisiones por vida equivalente a 70 años; 341 de 341 eventos salen en 800 vidas (300 al azar, 200 con retos y 300 que prefieren las opciones con operaciones); 48 de 72 logros en 500 vidas al azar y 70 de 72 con `achievements.test.ts` (68 en el lote general + legado y dinastía). |
| 6. Vejez, salud y muerte | `pack6_vejez_muerte.json` | 68 (34 de jubilación y vida de mayor y 34 de salud, decisiones de final de vida y humor) | Incluido en el total de 423 eventos; los 409 eventos de las tandas 1 a 6 salen en la simulación amplia.
| Beca MEC | `pack7_beca.json` | 14 (solicitud, papeleo, denegaciones, pago, devolución, recurso, repetición y Erasmus) | 800 vidas con `tests/unit/beca.test.ts`: salen los 14 eventos de beca; el equilibrio de patrimonio, deuda y edad de muerte se mantiene (ver cuadro). |
| Total | 8 paquetes | 423 | Ver [CONTENIDO.md](CONTENIDO.md). |

Pruebas añadidas en la tanda 1: `tests/unit/events-schema.test.ts`, `tests/unit/events-reachability.test.ts` (estática en Rust y dinámica en 800 vidas) y `tests/unit/simulation.test.ts`. El motor tiene un método `status()` ligero para simular y `serde_json` usa `float_roundtrip` para que guardar y cargar no cambie un decimal.

Nota de despliegue: el run de la tanda 1 falló en «Compilar la interfaz» por un error de tipos en `tests/unit/helpers/sim.ts` que Vitest no detecta. Se corrigió al empezar la tanda 2; desde entonces `npm run typecheck` se pasa antes de cada commit (y el workflow ejecuta `tsc --noEmit` dentro de `npm run build`).

## Criterios del encargo que no se cumplen aún

- 400 o más eventos propios: sí (hay 423).
- E2E y axe dentro del repo: no (solo la revisión manual con Playwright de la sesión anterior).
- Capturas de auditoría en `docs/auditoria/`: no existen.
- Lighthouse ≥ 90: no medido.
- Sonido y vibración: implementados, no probados en dispositivo real.
- Probar la demo publicada a 390 y 1440 px tras los cambios: pendiente.
