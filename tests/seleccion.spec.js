// @ts-check
import { test, expect } from '@playwright/test';
import { seat, openHall, pick, summary } from './butaca.js';

test.beforeEach(async ({ page }) => {
  await openHall(page);
});

test('pulsar una butaca elegida la suelta', { tag: '@REQ-02' }, async ({ page }) => {
  await pick(page, 'C1');
  await seat(page, 'C1').click();
  await expect(seat(page, 'C1')).toHaveAttribute('aria-pressed', 'false');
  await expect(summary(page).total).toHaveText('0,00 €');
});

test('la séptima butaca no se selecciona', { tag: '@REQ-03' }, async ({ page }) => {
  await pick(page, 'E9', 'E10', 'E11', 'E12', 'F7', 'F8');
  await seat(page, 'F9').click();
  await expect(page.getByRole('alert')).toHaveText('Máximo 6 butacas por reserva.');
  await expect(seat(page, 'F9')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(6);
});

// Cada caso deja (o no) una butaca suelta en un sitio distinto del tramo.
const gaps = [
  { seats: ['A3'], gapRow: 'A', why: 'A4 queda entre la selección y una ocupada' },
  { seats: ['B5'], gapRow: 'B', why: 'B4 queda entre una ocupada y la selección' },
  { seats: ['A2'], gapRow: 'A', why: 'A1 queda entre el borde y la selección' },
  { seats: ['F5'], gapRow: 'F', why: 'F6 queda entre la selección y el pasillo' },
  { seats: ['F3', 'F5'], gapRow: 'F', why: 'F4 queda entre dos butacas de la selección' },
];

for (const { seats, gapRow, why } of gaps) {
  test(`no deja continuar si ${why}`, { tag: '@REQ-04' }, async ({ page }) => {
    const { message, continueButton } = summary(page);
    await pick(page, ...seats);
    await expect(message).toHaveText(`Tu selección deja una butaca suelta en la fila ${gapRow}.`);
    await expect(continueButton).toBeDisabled();
  });
}

test('deja continuar si no queda ninguna suelta', { tag: '@REQ-04' }, async ({ page }) => {
  const { message, continueButton } = summary(page);
  await pick(page, 'A1', 'A2');
  await expect(message).toHaveText('');
  await expect(continueButton).toBeEnabled();
});

test('suma las entradas por zona y los gastos de gestión', { tag: '@REQ-05' }, async ({ page }) => {
  const { subtotal, fees, total } = summary(page);
  // Platea 24 € + Centro 18 € + Anfiteatro 12 € = 54 €; gastos 3 × 1,50 € = 4,50 €.
  await pick(page, 'C1', 'F7', 'H12');
  await expect(subtotal).toHaveText('54,00 €');
  await expect(fees).toHaveText('4,50 €');
  await expect(total).toHaveText('58,50 €');
});
