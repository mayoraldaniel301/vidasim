# Pendiente de vidasim

Lista de lo que falta, en orden sugerido. Lo que está hecho se describe en [PLAN.md](PLAN.md).

## 1. Contenido

- [ ] Escribir paquetes `content/events/pack1_*.json` … `pack6_*.json` hasta llegar a 400 eventos propios en español e inglés, con 2–4 opciones y efectos distintos. Seguir `content/events/README.md`.
- [ ] Validar con `node scripts/validate-events.mjs --all`.
- [ ] Subir `MIN_EVENTS` de 0 a 400 en `crates/engine/tests/engine.rs` cuando existan los eventos.
- [ ] Revisar que los textos de mensajes del diario (`src/locales/es-domain.ts`, `en-domain.ts`) cubren todos los mensajes que emite el motor.
- [ ] Retirar o dejar claro el paquete de ejemplo `pack0_ejemplo.json` en el recuento final.

## 2. Pruebas

- [ ] Tests unitarios con Vitest en `tests/unit/`: paridad de claves ES/EN, migración v1 → v2 del guardado, 60 o más logros, 400 o más eventos.
- [ ] Pruebas E2E con Playwright: crear vida, cumplir años, elegir opciones, guardar y recargar, exportar e importar, terminar una vida, legado.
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
- [ ] Revisar la demo publicada tras cada fase.
