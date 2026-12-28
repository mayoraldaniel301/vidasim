# vidasim

Simulador de vida por texto: una vida, un botón, muchas decisiones. Motor determinista escrito en Rust y compilado a WebAssembly; interfaz en TypeScript y Vite. texto, eventos, arte, nombre y logo son propios.

**Demo:** https://mayoraldaniel301.github.io/vidasim/

![vidasim en acción](docs/promo-vidasim.gif)

> Estado: versión inicial jugable. Faltan contenido y pruebas (ver [docs/PENDIENTE.md](docs/PENDIENTE.md)). El plan completo está en [docs/PLAN.md](docs/PLAN.md).

## Qué se puede hacer ya

- Crear una vida: nombre, sexo, país (10 países con coste de vida y esperanza de vida distintos), nivel de familia y semilla opcional. La misma semilla con las mismas decisiones da la misma vida.
- Cumplir años con el botón, con `Espacio` o con `Enter`. Las decisiones se eligen con clic o con las teclas `1`–`4`.
- Ver el diario de vida, las cuatro estadísticas (felicidad, salud, inteligencia, apariencia), reputación, fama, dinero y patrimonio.
- Actividades (estudiar, gimnasio, médico, salir, viajar, ocio, hobby, meditar), 20 programas de estudios, 30 profesiones con entrevista de tres preguntas y ascensos, finanzas (casa, coche, bolsa, cripto, negocio, deudas y préstamos), relaciones con familiares y amigos, cárcel, adicciones, jubilación, muerte y herencia a un hijo (legado).
- 6 retos con objetivo, reto diario con semilla compartida y ranking local, y 72 logros.
- Guardado automático con varias vidas, exportar e importar el progreso, migración de un formato v1.
- Español e inglés, tema claro y oscuro, alto contraste, tres tamaños de texto, sonidos y vibración opcionales, tarjeta PNG (1080 × 1350) de la vida terminada y PWA instalable con modo sin conexión.
- En pantallas anchas hay tres columnas; en tableta y móvil se usa navegación inferior con hojas deslizantes.

## Qué falta o está a medias

- **Eventos: solo hay 2** (`content/events/pack0_ejemplo.json`). El objetivo del plan era 400 o más. El motor y el validador están listos para más paquetes `content/events/pack*.json`.
- Sin pruebas unitarias de TypeScript ni pruebas E2E/a11y; solo hay 11 tests de integración en Rust y 2 del generador aleatorio.
- Sin capturas de auditoría, sin informe de Lighthouse ni de axe.
- No se ha revisado en un dispositivo móvil real ni con lector de pantalla.

## Cómo ejecutarlo en local

Requisitos: Node 22 o superior, Rust con el objetivo `wasm32-unknown-unknown` y `wasm-pack`.

```bash
npm install
npm run build:wasm   # compila crates/engine a src/wasm (no se versiona)
npm run dev          # servidor de desarrollo
npm run build        # comprueba tipos y genera dist/
npm run preview      # sirve dist/
```

Otros scripts: `npm run test:rust` (tests del motor), `npm run validate:events` (valida paquetes de eventos; exige 400 o más), `npm run typecheck`.

## Estructura

- `crates/engine/`: motor en Rust (`game.rs` con la lógica, `events.rs` con la carga de eventos, `rng.rs` con SplitMix64, `data.rs` con países, profesiones y programas, `lib.rs` con el puente WASM).
- `content/events/`: paquetes de eventos en JSON con el esquema descrito en `content/events/README.md`.
- `src/`: interfaz. `main.ts` (controlador), `views.ts` (HTML de cada pantalla), `i18n.ts` y `locales/` (textos ES/EN), `save.ts` (guardado y migración), `ribbons.ts` (logros), `challenges.ts`, `card.ts` (tarjeta PNG), `ui.ts` (iconos y retrato SVG), `styles/` (base, layout y piezas).
- `public/icons/`: iconos de la PWA.
- `scripts/`: validador de eventos y generador de iconos.
- `.github/workflows/deploy.yml`: compila, pasa los tests del motor y publica `dist/` en GitHub Pages en cada push a `main`.

## Licencia

Sin licencia declarada por ahora. Todo el contenido es propio.
