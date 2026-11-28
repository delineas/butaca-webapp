// Butaca: elegir butacas, comprobar las reglas de la sala y confirmar la reserva.

const API = '/api';
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const dateFormat = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid',
});

const $ = (selector) => document.querySelector(selector);

const state = {
  show: null,
  occupied: new Set(),
  selected: new Set(),
  holdEndsAt: null,
  timerId: null,
  focusedSeat: null,
};

// ---------- Datos de la sala ----------

function zoneOf(row) {
  return state.show.zones.find((zone) => zone.rows.includes(row));
}

function seatId(row, number) {
  return `${row}${number}`;
}

function parseSeat(id) {
  return { row: id[0], number: Number(id.slice(1)) };
}

function isFree(id) {
  return !state.occupied.has(id) && !state.selected.has(id);
}

// ---------- Reglas ----------

// Un tramo es un trozo de fila entre el borde y el pasillo: 1–6 y 7–12.
function segmentsOf(row) {
  const { seatsPerRow, aisleAfter } = state.show;
  const left = [];
  const right = [];
  for (let n = 1; n <= seatsPerRow; n += 1) {
    (n <= aisleAfter ? left : right).push(seatId(row, n));
  }
  return [left, right];
}

// Devuelve la primera fila en la que la selección deja una butaca libre suelta, o null.
function findSingleGap() {
  for (const row of state.show.rows) {
    for (const segment of segmentsOf(row)) {
      for (let i = 0; i < segment.length; i += 1) {
        const id = segment[i];
        if (!isFree(id)) continue;
        const left = segment[i - 1];
        const right = segment[i + 1];
        // El borde de la sala y el pasillo cuentan como una butaca no libre.
        const leftBlocked = left === undefined || !isFree(left);
        const rightBlocked = right === undefined || !isFree(right);
        const causedBySelection = state.selected.has(left) || state.selected.has(right);
        if (leftBlocked && rightBlocked && causedBySelection) return row;
      }
    }
  }
  return null;
}

function priceOf(id) {
  return zoneOf(parseSeat(id).row).price;
}

function totals() {
  const subtotal = [...state.selected].reduce((sum, id) => sum + priceOf(id), 0);
  const fees = state.selected.size * state.show.fee;
  return { subtotal, fees, total: subtotal + fees };
}

// ---------- Pintar ----------

// El nombre accesible sale del contenido del botón: «Butaca C» (oculto), el número (visible) y el detalle (oculto).
function seatDetail(id) {
  const zone = zoneOf(parseSeat(id).row);
  if (state.occupied.has(id)) return ', ocupada';
  const accessible = state.show.accessible.includes(id) ? ', accesible' : '';
  return `, ${zone.name}, ${euros.format(zone.price)}${accessible}`;
}

function hiddenText(text, className) {
  const span = document.createElement('span');
  span.className = `sr-only ${className}`;
  span.textContent = text;
  return span;
}

function renderMap() {
  const map = $('#seat-map');
  map.replaceChildren();
  const { rows, seatsPerRow, aisleAfter } = state.show;
  const center = (seatsPerRow + 1) / 2;

  for (const row of rows) {
    const line = document.createElement('div');
    line.className = 'row';
    const label = document.createElement('span');
    label.className = 'row-label';
    label.textContent = row;
    label.setAttribute('aria-hidden', 'true');
    line.append(label);

    for (let n = 1; n <= seatsPerRow; n += 1) {
      const id = seatId(row, n);
      const seat = document.createElement('button');
      seat.type = 'button';
      seat.className = 'seat';
      seat.dataset.seat = id;
      seat.append(hiddenText(`Butaca ${row}`, 'seat-row'), String(n), hiddenText('', 'seat-detail'));
      seat.tabIndex = -1;
      // La fila se curva hacia el escenario, como en una sala de verdad.
      seat.style.setProperty('--lift', `${-((n - center) ** 2) * 0.35}px`);
      if (state.show.accessible.includes(id)) seat.classList.add('accessible');
      line.append(seat);
      if (n === aisleAfter) {
        const aisle = document.createElement('span');
        aisle.className = 'aisle';
        aisle.setAttribute('aria-hidden', 'true');
        line.append(aisle);
      }
    }
    line.append(label.cloneNode(true));
    map.append(line);
  }

  const first = [...map.querySelectorAll('.seat')].find((seat) => !state.occupied.has(seat.dataset.seat));
  state.focusedSeat = first?.dataset.seat ?? null;
  updateMap();
}

function updateMap() {
  for (const seat of document.querySelectorAll('.seat')) {
    const id = seat.dataset.seat;
    seat.querySelector('.seat-detail').textContent = seatDetail(id);
    seat.setAttribute('aria-pressed', String(state.selected.has(id)));
    seat.setAttribute('aria-disabled', String(state.occupied.has(id)));
    seat.tabIndex = id === state.focusedSeat ? 0 : -1;
  }
}

function renderSummary() {
  const { subtotal, fees, total } = totals();
  $('#subtotal').textContent = euros.format(subtotal);
  $('#fees').textContent = euros.format(fees);
  $('#total').textContent = euros.format(total);

  const seats = [...state.selected].sort();
  $('#selection').textContent = seats.length
    ? `${seats.length} ${seats.length === 1 ? 'butaca' : 'butacas'}: ${seats.join(', ')}`
    : 'Aún no has elegido butacas.';

  const gapRow = findSingleGap();
  if (gapRow) {
    setMessage(`Tu selección deja una butaca suelta en la fila ${gapRow}.`);
  } else if ($('#message').dataset.kind === 'gap') {
    setMessage('');
  }
  $('#continue').disabled = seats.length === 0 || gapRow !== null;
}

function setMessage(text, kind = 'gap') {
  const message = $('#message');
  message.textContent = text;
  message.dataset.kind = text ? kind : '';
}

let toastId = null;
function toast(text) {
  const box = $('#toast');
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastId);
  toastId = setTimeout(() => { box.hidden = true; }, 3000);
}

function render() {
  updateMap();
  renderSummary();
}

// ---------- Temporizador ----------

function formatRemaining(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

function startHold() {
  state.holdEndsAt = Date.now() + state.show.holdMinutes * 60_000;
  $('#timer').hidden = false;
  tick();
  state.timerId = setInterval(tick, 1000);
}

function stopHold() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.holdEndsAt = null;
  $('#timer').hidden = true;
  $('#timer').classList.remove('warning');
}

function tick() {
  const remaining = state.holdEndsAt - Date.now();
  const timer = $('#timer');
  if (remaining <= 0) {
    stopHold();
    state.selected.clear();
    showMap();
    render();
    setMessage('Tu reserva ha caducado. Elige de nuevo tus butacas.', 'expired');
    return;
  }
  const warning = remaining <= 60_000;
  timer.classList.toggle('warning', warning);
  timer.textContent = warning
    ? `Queda menos de un minuto: ${formatRemaining(remaining)}`
    : `Te guardamos las butacas ${formatRemaining(remaining)}`;
}

// ---------- Acciones ----------

function toggleSeat(id) {
  if (state.occupied.has(id)) return;
  if (state.selected.has(id)) {
    state.selected.delete(id);
  } else {
    if (state.selected.size >= state.show.maxSeats) {
      toast(`Máximo ${state.show.maxSeats} butacas por reserva.`);
      return;
    }
    state.selected.add(id);
    if ($('#message').dataset.kind === 'expired' || $('#message').dataset.kind === 'conflict') setMessage('');
  }
  if (state.selected.size > 0 && !state.holdEndsAt) startHold();
  if (state.selected.size === 0) stopHold();
  state.focusedSeat = id;
  render();
}

function moveFocus(fromId, dRow, dSeat) {
  const { rows, seatsPerRow } = state.show;
  const { row, number } = parseSeat(fromId);
  const rowIndex = Math.min(rows.length - 1, Math.max(0, rows.indexOf(row) + dRow));
  const seatNumber = Math.min(seatsPerRow, Math.max(1, number + dSeat));
  const target = seatId(rows[rowIndex], seatNumber);
  state.focusedSeat = target;
  updateMap();
  document.querySelector(`[data-seat="${target}"]`).focus();
}

function onMapKeydown(event) {
  const id = event.target.dataset?.seat;
  if (!id) return;
  const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  if (moves[event.key]) {
    event.preventDefault();
    moveFocus(id, ...moves[event.key]);
  }
}

function showMap() {
  $('#picker').hidden = false;
  $('#summary').hidden = false;
  $('#checkout').hidden = true;
}

function showCheckout() {
  $('#picker').hidden = true;
  $('#checkout').hidden = false;
  $('#name').focus();
}

async function submitBooking(event) {
  event.preventDefault();
  const email = $('#email');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
  $('#email-error').hidden = valid;
  email.setAttribute('aria-invalid', String(!valid));
  if (!valid || !$('#name').value.trim()) {
    (valid ? $('#name') : email).focus();
    return;
  }

  const seats = [...state.selected].sort();
  const response = await fetch(`${API}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ seats, name: $('#name').value.trim(), email: email.value.trim() }),
  });

  if (response.status === 409) {
    const { seat } = await response.json();
    state.occupied.add(seat);
    state.selected.delete(seat);
    if (state.selected.size === 0) stopHold();
    showMap();
    render();
    setMessage(`La butaca ${seat} ya no está disponible. Elige otra.`, 'conflict');
    return;
  }
  if (!response.ok) {
    toast('No hemos podido confirmar la reserva. Inténtalo de nuevo.');
    return;
  }

  const { code } = await response.json();
  stopHold();
  $('#code').textContent = code;
  const { total } = totals();
  $('#done-seats').textContent = `Butacas ${seats.join(', ')} · Total ${euros.format(total)}`;
  $('#checkout').hidden = true;
  $('#summary').hidden = true;
  $('#done').hidden = false;
  $('#done').focus();
}

// ---------- Arranque ----------

async function loadShow() {
  $('#load-error').hidden = true;
  try {
    const response = await fetch(`${API}/funciones/1`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.show = await response.json();
  } catch {
    $('#load-error').hidden = false;
    return;
  }
  state.occupied = new Set(state.show.occupied);
  $('#show-title').textContent = state.show.title;
  $('#show-date').textContent = `${state.show.venue} · ${dateFormat.format(new Date(state.show.date))}`;
  renderMap();
  renderSummary();
}

$('#seat-map').addEventListener('click', (event) => {
  const seat = event.target.closest('.seat');
  if (seat) toggleSeat(seat.dataset.seat);
});
$('#seat-map').addEventListener('keydown', onMapKeydown);
$('#retry').addEventListener('click', loadShow);
$('#continue').addEventListener('click', showCheckout);
$('#back').addEventListener('click', showMap);
$('#checkout-form').addEventListener('submit', submitBooking);

loadShow();
