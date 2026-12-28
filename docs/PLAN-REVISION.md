# Plan de revisión y corrección (`vidasim`)

> **Objetivo:** Corregir los fallos detectados en la auditoría de la demo publicada (`docs/REVISION-AGY.md`), mejorar el ritmo de partida y rediseñar la pantalla de muerte y la tarjeta PNG para que sean compartibles, manteniendo tokens, temas claro/oscuro, contraste AA, `prefers-reduced-motion`, objetivos táctiles ≥ 44 px y ES/EN.

---

## 1. Grave (bugs de estado, lógica, economía y textos rotos)

1. **Profesión en pantalla de muerte y tarjeta PNG**: Guardar/mostrar el rango máximo o último empleo activo antes de jubilarse (`Director`, `President`, `Jefe de equipo`), no `Aprendiz` nivel 1.
2. **Reto superado vs fallado al morir**: Evaluar el cumplimiento de retos (como `From the block to the presidency`) sobre el pico alcanzado en la vida, no solo el estado en el año de muerte tras jubilarse.
3. **Autoguardado actualizado**: Asegurar que `saveCurrentLife` persiste cada cambio de año y al morir (marcando la vida como finalizada en `Vidas guardadas` y actualizando el contador de `Continuar`).
4. **Deltas de estadísticas al iniciar nueva vida**: Resetear `prevStats` al crear o cargar una vida para no mostrar deltas falsos respecto a la vida anterior.
5. **Logro `Millonario` y coches en Patrimonio**: Verificar la condición de `Millonario` frente al patrimonio real/escala correcta y revisar el cálculo de patrimonio con vehículos.
6. **Textos rotos y localización**:
   - Traducir `aria-label="a11y.stats"` en ES/EN.
   - Actualizar `document.title` al cambiar de idioma.
   - Corregir pluralización `1 año` / `1 year` (`1 años`, `1 years old`).
   - Corregir género femenino (`Nacida en…`, `Jubilada…`).
   - Añadir unidad de tiempo en duración de estudios (`Dura 4 años.` / `It takes 4 years.`).
   - Corregir `"provar"` → `"probar"` y `"Shoot yourself"` → `"Shoot at goal"`.
7. **Navegación desde Ajustes**: Añadir botón `< Volver a la partida` cuando se entra a Ajustes desde una vida activa.

---

## 2. Pulido (UX, layout, móvil, ritmo y pantalla de muerte / PNG)

1. **Rediseño de pantalla de muerte y tarjeta PNG**:
   - Jerarquía visual clara, tipografía distintiva, resumen emotivo/gracioso generado según la vida vivida (profesión real, patrimonio, longevidad, hijos, reto).
   - Eliminar el hueco vacío superior de la tarjeta PNG, evitar truncamiento agresivo de nombres y mostrar los logros clave con equilibrio.
2. **Ritmo de la partida**:
   - Transición sutil entre años y feedback visual claro al cambiar estadísticas (respetando `prefers-reduced-motion`).
   - En actividades (`Hacer`), mostrar qué estadísticas han cambiado en el toast en lugar de un genérico `"Hecho."`.
3. **Layout, desbordes y móvil (390×844 y XL + Alto contraste)**:
   - Evitar truncamiento en botones de actividades y partidas numéricas en `Dinero` (`tabular-nums`, `whitespace-nowrap` donde proceda).
   - Arreglar desborde de píldora de reto y botón `Cumplir años` en Texto XL + Alto contraste.
   - Asegurar botones de cabecera `>= 44×44 px` en móvil.
   - Evitar doble scrollbar en hojas móviles y solapamiento de toasts sobre la barra inferior.
   - Investigar y corregir por qué entradas del `Diario de vida` se ven en blanco en ciertas capturas.

---

## 3. Contenido (coherencia de eventos y tramos vacíos)

1. **Filtros de contexto en eventos**:
   - No disparar eventos de alquiler/primera hipoteca si ya tiene vivienda en propiedad, ni de taller de coche si `Coche: Nada`, ni de pareja si está soltero.
   - Evitar eventos de bebé/hermano menor cuando el hermano es mayor, y eventos de entrevista/jefe/sueldo genérico en cargos incompatibles (p. ej. Presidente).
2. **Coherencia de moneda**: Sustituir `"cien monedas"` por la divisa del país o texto neutro.
3. **Jubilación**: Añadir o habilitar eventos de etapa `retired` para evitar 8 años seguidos sin decisiones.

---

## ¿Necesita visto bueno?
Ninguno de estos puntos cambia el diseño fundamental del juego: son correcciones de bugs, coherencia, ritmo y rediseño visual de la pantalla de muerte/tarjeta PNG tal como pediste. Paso directamente a la **Fase 3 (Corregir)**.
