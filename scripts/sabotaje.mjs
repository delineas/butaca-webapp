// Sabotaje: rompe la app a propósito, de una en una, y mira si las pruebas lo cazan.
// Si una prueba sigue en verde con la app rota, esa prueba no vigila lo que crees.
// Uso: node scripts/sabotaje.mjs [id]   (sin id, todos)
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const SABOTAGES = [
  { id: 'siete-butacas', req: 'REQ-03', file: 'public/app.js',
    from: 'state.selected.size >= state.show.maxSeats', to: 'state.selected.size > state.show.maxSeats' },
  { id: 'borde-libre', req: 'REQ-04', file: 'public/app.js',
    from: 'const leftBlocked = left === undefined || !isFree(left);', to: 'const leftBlocked = left !== undefined && !isFree(left);' },
  { id: 'sin-pasillo', req: 'REQ-04', file: 'public/app.js',
    from: '(n <= aisleAfter ? left : right).push', to: 'left.push' },
  { id: 'gastos-por-reserva', req: 'REQ-05', file: 'public/app.js',
    from: 'const fees = state.selected.size * state.show.fee;', to: 'const fees = state.selected.size ? state.show.fee : 0;' },
  { id: 'aviso-tarde', req: 'REQ-06', file: 'public/app.js',
    from: 'const warning = remaining <= 60_000;', to: 'const warning = remaining <= 30_000;' },
  { id: 'conflicto-vacia-todo', req: 'REQ-09', file: 'public/app.js',
    from: 'state.selected.delete(seat);\n    if (state.selected.size === 0) stopHold();', to: 'state.selected.clear();\n    stopHold();' },
  { id: 'reintentar-roto', req: 'REQ-10', file: 'public/app.js',
    from: "$('#retry').addEventListener('click', loadShow);", to: "$('#retry').addEventListener('click', () => {});" },
  { id: 'flecha-abajo', req: 'REQ-11', file: 'public/app.js',
    from: 'ArrowDown: [1, 0]', to: 'ArrowDown: [0, 1]' },
  { id: 'barra-encima', req: 'REQ-12', file: 'public/styles.css',
    from: 'padding: 16px 16px 180px;', to: 'padding: 16px;' },
  { id: 'leyenda-clara', req: 'REQ-13', file: 'public/styles.css',
    from: '  color: var(--muted);\n}\n.legend li', to: '  color: #b0aaa3;\n}\n.legend li' },
  { id: 'fondo-oscuro', req: 'REQ-14', file: 'public/styles.css',
    from: '--bg: #151311;', to: '--bg: #1f1f1f;' },
  { id: 'butaca-cuadrada', req: 'REQ-02', file: 'public/styles.css',
    from: 'border-radius: 8px 8px 4px 4px;', to: 'border-radius: 2px;' },
];

const only = process.argv[2];
const results = [];
for (const s of SABOTAGES.filter((x) => !only || x.id === only)) {
  const original = readFileSync(s.file, 'utf8');
  if (original.split(s.from).length !== 2) {
    results.push({ ...s, verdict: '⚠️ no encuentro el trozo' });
    continue;
  }
  writeFileSync(s.file, original.replace(s.from, s.to));
  try {
    const run = spawnSync('npx', ['playwright', 'test', '--grep', `@${s.req}\\b`, '--reporter=dot', '--retries=0'], {
      encoding: 'utf8', env: { ...process.env, PLAYWRIGHT_HTML_OPEN: 'never' },
    });
    const failed = /(\d+) failed/.exec(run.stdout)?.[1] ?? '0';
    results.push({ ...s, verdict: run.status === 0 ? '🔴 se escapa' : `🟢 cazado (${failed} en rojo)` });
  } finally {
    writeFileSync(s.file, original);
  }
  console.log(`${results.at(-1).verdict.padEnd(22)} ${s.req} ${s.id}`);
}
const escaped = results.filter((r) => !r.verdict.startsWith('🟢'));
console.log(`\n${results.length - escaped.length} de ${results.length} sabotajes cazados.`);
process.exit(escaped.length ? 1 : 0);
