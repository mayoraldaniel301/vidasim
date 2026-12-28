# Pendiente de vidasim

Lista de lo que falta, en orden. Lo que está hecho se describe en [PLAN.md](PLAN.md).

## 1. Contenido (en curso)

Escribir eventos propios en `content/events/packN_*.json`, por tandas de 60 a 80, hasta llegar a 400 como mínimo, en este orden:

Los temas se agrupan en 4 paquetes más de ~68 eventos cada uno:

- [x] Tanda 1: infancia y colegio (64 eventos, `pack1_infancia.json`).
- [x] Tanda 2: adolescencia y juventud (35 + 34 eventos, `pack2_adolescencia.json`).
- [x] Tanda 3: trabajo y carrera + dinero y casa (34 + 34 eventos, `pack3_trabajo_dinero.json`).
- [x] Tanda 4: familia y relaciones + salud (35 + 34 eventos, `pack4_familia_salud.json`).
- [x] Tanda 5: ley y riesgo + fama y hobbies (34 + 34 eventos, `pack5_ley_fama.json`). Alimenta los logros de fama y apariencia (`superstar`, `famous_25`, `ch_famous_25`, `beauty`, `icon`), ya comprobados.
- [x] Tanda 6: vejez y muerte (68 eventos, `pack6_vejez_muerte.json`).
- [x] Paquete de la beca MEC (14 eventos, `pack7_beca.json`) con su mecánica en el motor (ver [PLAN.md](PLAN.md)). Total: 423 eventos en 8 paquetes.

Beca MEC: seguimiento

- [x] Mecánica en Rust determinista: estado, expediente (nota media, aprobadas y suspensas), ventana anual, concesión por renta/nota/papeleo, cuantía (cifras estimadas del juego), mantenimiento (8 de 10 asignaturas), pérdida, devolución y recurso.
- [x] Eventos bilingües y condiciones nuevas en el validador (`beca_*`, `nota_min/max`, `enrolled`, ops `beca_solicitar`, `beca_reclamar`, `beca_devolver`).
- [x] Pruebas: Rust (concesión, pérdida y devolución; 19 en total) y TS (`tests/unit/beca.test.ts` con una vida que la pide y 800 vidas de equilibrio).
- [ ] Probar la beca a mano en la interfaz (botones Pedir/Reclamar/Devolver) y en la demo publicada.

Tras cada tanda (hecho en la tanda 1 salvo lo indicado):

- [x] Validar con `node scripts/validate-events.mjs` (el `--all` se deja para el final, cuando haya 400).
- [x] Test de esquema y de alcanzabilidad (estática en `cargo test` y dinámica en 800 vidas con Vitest).
- [x] Simulación de 500 vidas en `npm run test:unit`; el resultado se guarda en `docs/CONTENIDO.md`. El objetivo de 25 decisiones por 70 años ya se cumple (56,8 en la tanda 4); `MIN_EVENTS_NOW` es 423 y `MIN_DECISIONS_NOW` es 25.
- [x] Revisión de los logros que no salen: `docs/LOGROS.md` y `tests/unit/achievements.test.ts` (políticas que gastan, estudian doctorado y ciclos, eligen operaciones y juegan el legado).
- [x] Subir `MIN_EVENTS` de `crates/engine/tests/engine.rs` (423).

Pendiente además:

- [ ] Revisar que los textos de mensajes del diario (`src/locales/es-domain.ts`, `en-domain.ts`) cubren todos los mensajes que emite el motor.
- [ ] Retirar o dejar claro el paquete de ejemplo `pack0_ejemplo.json` en el recuento final.

## 2. Pruebas

- [ ] Tests unitarios con Vitest en `tests/unit/`: paridad de claves ES/EN, migración v1 → v2 del guardado, 60 o más logros, 400 o más eventos, esquema y alcanzabilidad de eventos.
- [ ] Pruebas E2E con Playwright: crear vida, cumplir años, elegir opciones, guardar y recargar, exportar e importar, terminar una vida con decisiones, legado.
- [ ] Revisión de accesibilidad con `@axe-core/playwright` en portada, creación, partida, resumen, ajustes y retos, en ambos temas.
- [ ] Comprobar teclado completo (Espacio, Enter, 1–4, foco tras abrir hojas y modales, cerrar con Escape).
- [ ] Revisar el contraste AA de todos los estados, sobre todo alto contraste y tema oscuro.

## 3. Interfaz y dispositivos

- [ ] Capturas a 360, 390, 768, 1440 y 1920 px en tema claro y oscuro en `docs/auditoria/`.
- [ ] Revisar las hojas de móvil (actividades, gente, dinero, estudios), la tabla de guardados y el resumen de vida en pantalla pequeña.
- [ ] Revisar la tarjeta PNG generada a ojo (textos largos, nombres largos, tema oscuro).
- [ ] Probar sonido, vibración y la instalación de la PWA en un móvil real.
- [ ] Comprobar `prefers-reduced-motion` en navegador.

## 4. Rendimiento y publicación

- [ ] Lighthouse (rendimiento, accesibilidad, buenas prácticas, PWA) ≥ 90 y accesibilidad 100. El script `npm run lighthouse` aún no existe.
- [ ] El script `npm run screenshots` aún no existe.
- [ ] Jugar la demo publicada a 390 y 1440 px tras la última tanda.
- [ ] Decir qué logros no se pueden desbloquear.
