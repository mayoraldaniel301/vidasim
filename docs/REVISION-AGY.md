# Revisión de la demo publicada (`vidasim` v0.7.0)

Fecha: 28 de diciembre de 2026  
URL auditada: `https://mayoraldaniel301.github.io/vidasim/`  
Resoluciones probadas con navegador real: **1440×900** (escritorio) y **390×844** (móvil).  
Consola y red: **0 errores de consola**, **0 peticiones fallidas** (todos los assets, WASM y fuentes `200 OK`).

---

## 1. Resumen de las 3 vidas jugadas hasta la muerte

| Vida | Resolución | Idioma | País / Familia / Reto | Edad y causa de muerte | Patrimonio final | Puntuación | Decisiones de evento | Eventos repetidos |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| **1. Aiko Sato Yamamoto** | 1440×900 | ES | Japón / Rica / Famoso antes de los 25 | 70 años (Ictus) | 8.108.073 JPY | 9.253 | 46 (edades 0–51) + entrevista 3 preg. | 4 |
| **2. Mateo García Pérez** | 1440×900 | EN | México / Pobre / From the block to the presidency | 73 años (Stroke) | MX\$4,311,165 | 9.398 | 53 + entrevista 3 preg. | 5 |
| **3. Dani Abubakar** | 390×844 | ES | Nigeria / Trabajadora / Doctor | 68 años (Fallo del corazón) | 429.115 NGN | 2.843 | ~51–52 + 8 interacciones de hoja | 5 |

### Eventos repetidos observados
- **Vida 1 (Aiko)**: *Un cargo que no reconoces* (25, 43), *El presupuesto del taller* (29, 40), *El chiste en el momento justo* (30, 49), *Tu compañero asciende* (31, 46).
- **Vida 2 (Mateo)**: *The colleague who sees everything* (26, 36), *Rent increase* (29, 40), *Interview with a trick question* (34, 46), *The salary talk* (39, 58), *The weekly shop* (41, 63).
- **Vida 3 (Dani)**: *La gripe de la guardería* (1, 5), *El chiste en el momento justo* (29, 46), *Entrevista con pregunta trampa* (36, 54), *Esa cosa que no necesitas* (38, 50), *Reunión de los lunes* (45, 58).

---

## 2. Hallazgos graves (bugs de estado, lógica y economía)

1. **Contradicción de reto superado/fallado en pantalla de muerte (Vida 2)**: El resumen muestra el banner rojo `Challenge failed: From the block to the presidency`, mientras que en la misma pantalla `Awards from this life` otorga `From the block to the presidency — Beat the challenge` y la pantalla de Retos guarda `Best score: 9398`. Ocurre porque al jubilarse a los 65 se pierde el trabajo de Presidente antes de comprobar el reto al morir.
2. **Profesión revertida a nivel 1 en pantalla de muerte y tarjeta PNG (Vidas 1, 2 y 3)**: Aiko llegó a `Actor/Actriz · Director`, Mateo a `President` y Dani a `Jefe de equipo`, pero al morir tanto el resumen como la tarjeta PNG muestran `Aprendiz` / `Trainee` (nivel 1).
3. **Logro `Millonario` desbloqueado con `429.115 NGN` (Vida 3)**: Se desbloquea comprobando el valor interno sin escalar por moneda o antes de gastos.
4. **Autoguardado atascado o desactualizado**: En la Vida 1 (`Aiko`), el guardado quedó congelado en `0 años · En curso · Japón · Año 2026` incluso tras morir a los 70. En la Vida 3 (`Dani`), quedó en `47 años · En curso` tras morir a los 68.
5. **Deltas de estadísticas falsos al iniciar una nueva vida**: Al empezar la Vida 2 justo después de morir en la Vida 1, aparecieron badges de delta (`+9`, `+19`, `-15`, `-29`, `-38`, `-31`) comparando contra las stats de muerte de la vida anterior.
6. **Los coches no cuentan en el Patrimonio (`Net worth`)**: Comprar `Coche usado` reduce inmediatamente el Patrimonio en el precio exacto del coche, mientras que vivienda, bolsa, cripto y negocio sí suman. Además, comprar `Piso` (`18.000 NGN`) provocó una caída inmediata del 10% (`-1.800 NGN`) sin explicación.
7. **Deuda de estudios y matrícula**: `Pagar deuda` permanece deshabilitado aunque haya efectivo suficiente cuando la deuda es estudiantil; en la Vida 2, *Beauty & hairdressing* avisó de deuda de matrícula pero generó `0`.
8. **Escala de JPY**: Los precios y sueldos en Japón están ~100× por debajo de la realidad (médico `47.431 JPY/año`, piso `63.000 JPY`).
9. **Progresión de Fama desbalanceada**: 41 años como Actor (nivel 7/7) dejaron Fama en `31`; 12 años como Presidente dejaron Fama en `0`.

---

## 3. Incoherencias narrativas, repeticiones y texto

- **Eventos fuera de contexto**:
  - *El intruso llega* (edad 1, Vida 2): dice que Hugo (hermano mayor de 5 años) tiene ahora la cuna y ofrece pintarle un bigote con 1 año.
  - *Subida del alquiler* (Vidas 1, 2 y 3) y *La primera hipoteca* (Vida 1) saltan teniendo ya vivienda en propiedad.
  - *El presupuesto del taller* (Vida 3) salta sin tener coche (`Coche: Nada`).
  - *Entrevista con pregunta trampa* (Vidas 2 y 3) salta llevando décadas en el mismo empleo.
  - *Tu primera compra en bolsa* (Vida 2) salta a los 55 años habiendo comprado acciones a los 18.
  - *Nuevo jefe* (53) y *The salary talk* (58) saltan siendo **Presidente**.
  - *Interrail con el grupo* (Vida 3, Nigeria) menciona `"cien monedas"` en lugar de `NGN`.
- **Tramos aburridos**: Varios años vacíos en infancia/adolescencia y **8 años seguidos sin ninguna decisión en la jubilación** (edades 65–73 en Vida 2).
- **Textos y localización**:
  - `aria-label="a11y.stats"` sin traducir en el grupo de estadísticas (ES y EN).
  - `<title>` sigue en español (`vidasim — una vida, un botón`) en modo inglés.
  - Género incorrecto para `Mujer`: `"Nacido en 2026"`, `"Jubilado con pensión..."`.
  - Pluralización: `"1 años"` (ES), `"1 years old"` / `"1 years"` (EN).
  - Unidad de tiempo ausente: `"Dura 4."` / `"It takes 1."`.
  - Errata en español: `"provar"` en lugar de `"probar"`.
  - Traducción literal en inglés: `"Shoot yourself"` (fútbol en el recreo) en vez de tirar a puerta.
  - Etiqueta contradictoria en `Hacer` (edad 6): `"Caro, feliz y un poco más listo. Gratis"`.
  - Entrevistas genéricas (preguntas de tienda/oficina para Presidente) y toast genérico `"Hecho."` en actividades sin indicar qué ha cambiado.
  - Sin llaves `{…}` sin sustituir en ningún texto observado.

---

## 4. Interfaz, accesibilidad y pantalla de muerte / tarjeta PNG

- **Diario de vida con huecos en blanco**: En capturas tanto a 1440×900 como a 390×844, varias entradas del diario aparecen visualmente en blanco bajo su año aunque el texto está en el DOM.
- **Desbordes y truncamientos**:
  - Botones de actividades truncados (`Recup salu...`, `Apari e...`, `Healt...`).
  - Números grandes partidos a mitad en `Dinero` (`MX$2,923, / 498`).
  - En **Texto XL + Alto contraste**: la píldora de reto desborda el borde izquierdo y `Have a birthday [Space]` recorta el icono y `[Space]`.
- **Móvil (390×844)**:
  - Sin desbordamiento horizontal, pero los botones de cabecera (`Inicio` / iconos) miden `40×44 px` (ancho `< 44 px`).
  - Doble barra de scroll vertical al abrir hojas (`Menú`).
  - El toast (`"Te han contratado."`) tapa el texto de la barra de navegación inferior.
- **Navegación desde Ajustes**: Si se abre Ajustes en mitad de una partida, solo hay `< Inicio`, sin `< Volver a la partida`.
- **Pantalla de muerte y tarjeta PNG**:
  - **¿Merece la pena compartirla?**: **Todavía no.** Aunque la descarga del PNG funciona bien (`155–169 KB`), tiene un hueco vacío grande encima de la línea discontinua, trunca nombres largos (`Aiko Sato Yam...`, `Mateo García...`), muestra la profesión errónea (`Aprendiz` / `Trainee`), solo enseña 3 logros y le falta un resumen emotivo o con carácter de la vida vivida.

---

## 5. Capturas de referencia (Fase 1)

- Portada (1440×900): `browser_sandbox/screenshots/step_2_shot_1_start_screen.png`
- Creación (1440×900): `browser_sandbox/screenshots/step_4_shot_1_creation_screen.png`
- Partida Vida 1 (1440×900): `browser_sandbox/screenshots/step_24_shot_1_mid_game_life1.png`
- Muerte y tarjeta Vida 1 (1440×900): `browser_sandbox/screenshots/step_44_shot_1_death_screen_life1_top.png`
- Partida Vida 2 (1440×900): `browser_sandbox/screenshots/step_87_shot_1_mid_game_life2.png`
- Muerte y tarjeta Vida 2 (1440×900): `browser_sandbox/screenshots/step_107_shot_1_death_screen_life2_top.png` y `step_107_shot_2_death_card_life2.png`
- Ajustes / XL / Alto contraste (1440×900): `browser_sandbox/screenshots/step_51_shot_2_settings_en_dark_xl_hc.png`
- Partida móvil (390×844): `browser_sandbox/screenshots/step_43.png` y `step_53.png`
- Hoja móvil (390×844): `browser_sandbox/screenshots/step_24_shot_1.png`
- Muerte y tarjeta móvil (390×844): `browser_sandbox/screenshots/step_59.png` y `step_61_shot_1.png`
