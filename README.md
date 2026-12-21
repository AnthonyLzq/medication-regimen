# Medication Regimen · Gantt

Live editor for medical regimens (prescriptions, schedules and doses) that renders a
Mermaid gantt chart in real time. The editor state is persisted only in the browser's
localStorage - nothing leaves the device.

## Stack

- [Astro](https://astro.build) (minimal) with the React integration
- [React](https://react.dev) for the interactive editor
- [Mermaid](https://mermaid.js.org) for the gantt rendering
- [Vitest](https://vitest.dev) for the generator unit tests

## Commands

| Command         | Action                          |
| --------------- | ------------------------------- |
| `npm run dev`   | Start the dev server            |
| `npm run build` | Build for production to `dist/` |
| `npm test`      | Run the unit tests              |
| `npm run check` | Type-check Astro + TSX          |

## How it works

1. Each table row is one medication: name, dose, hours of the day (`6,12,18,0`) or a
   frequency (`4x`, `cada 6 horas`), duration in days (empty = "duración no
   indicada", drawn with the longest known duration as fallback) and an optional
   start day offset for titration phases (0.6 for 7 days, then 1.2 from day 7).
2. `src/lib/gantt.ts` turns the rows into Mermaid gantt code, grouping each dose hour
   into its time-of-day section (Mañana 6–12, Tarde 12–18, Noche 18–24, Madrugada 0–6).
3. `src/components/GanttPreview.tsx` renders the diagram with `mermaid.render()` on every
   (debounced) change.
4. "Descargar PNG (Full HD)" rasterizes the SVG through a canvas at ≥1920 px wide;
   "Copiar código" gives you the raw Mermaid.
5. `src/lib/storage.ts` keeps a collection of named regimens in localStorage
   (validated on load, malformed rows dropped, legacy single-editor state migrated);
   the regimen bar selects, renames, creates and deletes them, and every edit
   autosaves into the active one. "Limpiar tabla" clears it after confirmation. The
   sample rows seeded on a first visit follow the active locale.
6. "Importar Mermaid" parses a gantt (pasted or uploaded as `.mmd`/`.md`/`.txt`)
   back into rows - grouped by medication, with start-day offsets and durations
   from the task metadata - and loads it as a new regimen, never overwriting the
   current one.

## Layout

```
src/
  components/    App, MedicationTable, GanttPreview
  lib/           gantt code generator (+ tests), i18n dictionaries, row drafts, PNG export
  pages/         [...locale].astro (routes: / English, /es, /pt)
  styles/        global.css
public/          favicon.svg, og.png, robots.txt
```

Deployed on Vercel (static Astro build). `site` in `astro.config.mjs` feeds the
canonical URLs, hreflang alternates and the sitemap; update it (and
`public/robots.txt`) when the final domain changes.
