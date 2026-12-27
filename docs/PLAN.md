# Plan de vidasim

Estado real a 27 de diciembre de 2026. «Hecho» significa que existe en el repositorio y que se ha ejecutado al menos una comprobación; cuando algo no se ha probado, se dice.

| Fase | Qué incluye | Estado | Notas |
| --- | --- | --- | --- |
| 0. Base | Repo, Vite, TypeScript, Rust/WASM, CSS de base, publicación en GitHub Pages | Hecho | `npm run build` pasa; workflow de Pages y demo pública en verde. |
| 1. Motor | RNG con semilla, creación de vida, Tick anual, estadísticas, muerte, guardado y carga | Hecho | 13 tests de Rust en verde (`cargo test`). |
| 2. Decisiones | Eventos en JSON, condiciones, efectos, cadenas, actividades, estudios, trabajo, finanzas, relaciones, legado | Hecho en código | **Solo hay 2 eventos de ejemplo.** El validador y el motor aceptan más paquetes. |
| 3. Interfaz de escritorio | Tres columnas, diario, botón Cumplir años, teclado, paneles | Hecho | Comprobado a mano en Chrome a 1440 px con la prueba de humo local. |
| 4. Móvil y tableta | Dos y una columna, navegación inferior, hojas, objetivos táctiles, sin desbordes | Hecho en CSS | Solo se comprobó que no hay desborde horizontal a 390 px; falta revisar cada pantalla y hoja en móvil real. |
| 5. Contenido | 400 o más eventos propios en ES/EN, 60 o más logros, 6 retos, reto diario | A medias | 72 logros, 6 retos y reto diario con ranking local están. **Faltan eventos: hay 2.** |
| 6. Extras | Guardado con versión y migración, exportar/importar, tarjeta PNG, sonido, vibración, PWA, temas y alto contraste | Hecho en código | PWA genera `sw.js` y manifest; la tarjeta PNG no se ha revisado a ojo. |
| 7. Calidad | Tests unitarios TS, E2E Playwright, axe, capturas 360/390/768/1440/1920 en claro y oscuro, Lighthouse ≥ 90 y accesibilidad 100 | Pendiente | No hay ninguna de estas pruebas ni capturas. |
| 8. Documentación | README, plan, pendientes, informe | Hecho | Este documento y `docs/PENDIENTE.md`; sin capturas todavía. |

## Criterios del encargo que no se cumplen aún

- 400 o más eventos propios: no.
- Pruebas E2E y de accesibilidad: no.
- Capturas de auditoría en `docs/auditoria/`: no existen.
- Lighthouse ≥ 90 y axe sin errores: no medido.
- Sonido y vibración: implementados, no probados en dispositivo real.
- Tarjeta PNG: dibujada en canvas, no revisada visualmente.
