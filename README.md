# Butaca

Reserva de butacas para la Sala Ítaca. Es el proyecto de prácticas de la guía «Verifica con Playwright lo que hace tu agente», de Web Reactiva.

```bash
npm start   # http://localhost:3000
```

- `public/`: la web (HTML, CSS y JS sin compilar).
- `server.mjs`: sirve la web y la API (`GET /api/funciones/1`, `POST /api/reservas`), sin dependencias.
- `requisitos.md`: lo que tiene que cumplir la app, con un identificador por requisito.

Necesitas Node 22 o superior.

## Ramas

- `inicio`: la app de partida, sin Playwright y con cuatro fallos plantados (REQ-04, REQ-06, REQ-12 y REQ-13). Es donde empieza la guía.
- `main`: la app arreglada y todo lo que se añade en la guía: las pruebas de `tests/` con sus capturas de referencia, `playwright.config.js`, la matriz de requisitos (`scripts/matriz.mjs`), el saboteador (`scripts/sabotaje.mjs`), `AGENTS.md`, la configuración de Claude Code en `.claude/` y el workflow de `.github/`.

Para ver qué se arregló: `git diff inicio main -- public/`.

## Las pruebas (rama `main`)

```bash
npm ci && npx playwright install chromium
npx playwright test   # 30 pruebas
npm run matriz        # 14 de 14 requisitos
npm run sabotaje      # 12 de 12 sabotajes cazados
```

Las capturas de referencia de `tests/visual.spec.js-snapshots/` se generaron dentro de la imagen Docker `mcr.microsoft.com/playwright:v1.65.1-noble`, la misma que usa el workflow. Fuera de ella, las tres pruebas visuales fallan por las fuentes: lánzalas en Docker o genera las tuyas con `--update-snapshots`.
