// Matriz de requisitos: cruza requisitos.md con el informe JSON de Playwright.
// Uso: node scripts/matriz.mjs [test-results/resultados.json]
// Escribe test-results/matriz.md y enseña en la terminal solo lo que no está cumplido.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const reportPath = process.argv[2] ?? 'test-results/resultados.json';
if (!existsSync(reportPath)) {
  console.error(`No encuentro ${reportPath}. Lanza antes las pruebas: npx playwright test`);
  process.exit(2);
}

// Cada requisito: «- **REQ-04 · Sin butacas sueltas.** …»
const requirements = [...readFileSync('requisitos.md', 'utf8').matchAll(/\*\*(REQ-\d+) · ([^*]+?)\.?\*\*/g)]
  .map(([, id, title]) => ({ id, title, tests: [] }));
const byId = new Map(requirements.map((req) => [req.id, req]));

// Recorre las suites del informe y apunta cada prueba en los requisitos de sus etiquetas.
function walk(suite, file) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const outcome = test.status; // expected | unexpected | flaky | skipped
      // En el JSON las etiquetas van sin la arroba: «REQ-04».
      for (const tag of spec.tags ?? []) {
        byId.get(tag.replace(/^@/, ''))?.tests.push({
          title: spec.title, project: test.projectName, file: file ?? suite.file, outcome,
        });
      }
    }
  }
  for (const child of suite.suites ?? []) walk(child, file ?? suite.file);
}
const report = JSON.parse(readFileSync(reportPath, 'utf8'));
for (const suite of report.suites) walk(suite);

const ICON = { cumple: '✅', falla: '❌', inestable: '⚠️', 'sin prueba': '⬜', saltada: '⏭️' };
function statusOf(req) {
  if (req.tests.length === 0) return 'sin prueba';
  if (req.tests.some((t) => t.outcome === 'unexpected')) return 'falla';
  if (req.tests.some((t) => t.outcome === 'flaky')) return 'inestable';
  if (req.tests.every((t) => t.outcome === 'skipped')) return 'saltada';
  return 'cumple';
}

const rows = requirements.map((req) => ({ ...req, status: statusOf(req) }));
const lines = [
  '# Matriz de requisitos',
  '',
  '| Requisito | Estado | Pruebas | Fallan |',
  '|---|---|---|---|',
  ...rows.map((r) => {
    const failing = r.tests.filter((t) => t.outcome === 'unexpected').map((t) => `${t.title} (${t.project})`);
    return `| ${r.id} · ${r.title} | ${ICON[r.status]} ${r.status} | ${r.tests.length} | ${failing.join('<br>') || '·'} |`;
  }),
];
writeFileSync('test-results/matriz.md', `${lines.join('\n')}\n`);

const pending = rows.filter((r) => r.status !== 'cumple');
const done = rows.length - pending.length;
console.log(`Requisitos cumplidos: ${done} de ${rows.length}. Matriz completa en test-results/matriz.md`);
for (const r of pending) {
  const failing = r.tests.filter((t) => t.outcome === 'unexpected').map((t) => t.title);
  console.log(`${ICON[r.status]} ${r.id} · ${r.title}: ${r.status}${failing.length ? ` → ${failing.join('; ')}` : ''}`);
}
process.exit(pending.length ? 1 : 0);
