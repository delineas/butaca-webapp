// Servidor de Butaca: sirve la web de public/ y una API pequeña, sin dependencias.
// GET  /api/funciones/1   → la sala y las butacas ocupadas
// POST /api/reservas      → { seats, name, email } → 201 { code } | 409 { seat } | 400 { error }
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createHash } from 'node:crypto';

const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC_DIR = join(import.meta.dirname, 'public');

const SHOW = {
  id: 1,
  title: 'La vida es sueño',
  venue: 'Sala Ítaca',
  date: '2026-12-12T20:30:00+01:00',
  rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  seatsPerRow: 12,
  aisleAfter: 6,
  fee: 1.5,
  maxSeats: 6,
  holdMinutes: 10,
  zones: [
    { name: 'Platea', rows: ['A', 'B', 'C'], price: 24 },
    { name: 'Centro', rows: ['D', 'E', 'F'], price: 18 },
    { name: 'Anfiteatro', rows: ['G', 'H'], price: 12 },
  ],
  accessible: ['H1', 'H2'],
  occupied: [
    'A5', 'A6', 'A7', 'A8',
    'B1', 'B2', 'B3', 'B10', 'B11', 'B12',
    'C6', 'C7',
    'D2', 'D3', 'D9', 'D10', 'D11',
    'E5', 'E6', 'E7', 'E8',
    'F1', 'F12',
    'G4', 'G5', 'G6', 'G7', 'G8', 'G9',
    'H6', 'H7',
  ],
};

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// El localizador sale de las butacas: la misma reserva da siempre el mismo código.
function bookingCode(seats) {
  const hash = createHash('sha256').update([...seats].sort().join(',')).digest();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(hash.subarray(0, 6), (byte) => alphabet[byte % alphabet.length]).join('');
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/funciones/1') {
    return sendJson(res, 200, SHOW);
  }
  if (req.method === 'POST' && url.pathname === '/api/reservas') {
    const body = await readBody(req);
    if (!body || !Array.isArray(body.seats) || body.seats.length === 0) {
      return sendJson(res, 400, { error: 'Faltan las butacas' });
    }
    if (body.seats.length > SHOW.maxSeats) {
      return sendJson(res, 400, { error: `Máximo ${SHOW.maxSeats} butacas` });
    }
    const taken = body.seats.find((seat) => SHOW.occupied.includes(seat));
    if (taken) return sendJson(res, 409, { seat: taken });
    return sendJson(res, 201, { code: bookingCode(body.seats), seats: body.seats });
  }
  return sendJson(res, 404, { error: 'No existe' });
}

async function handleStatic(res, url) {
  const path = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = normalize(join(PUBLIC_DIR, path));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const content = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No existe');
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  return handleStatic(res, url);
}).listen(PORT, () => {
  console.log(`Butaca en http://localhost:${PORT}`);
});
