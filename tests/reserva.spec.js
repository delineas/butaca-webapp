// @ts-check
import { test, expect } from '@playwright/test';
import { seat, openHall, pick, summary } from './butaca.js';

async function goToCheckout(page, ...ids) {
  await openHall(page);
  await pick(page, ...ids);
  await summary(page).continueButton.click();
  await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible();
}

// Cada forma de rellenar mal el formulario, con el aviso que tiene que salir.
const invalidForms = [
  { name: 'Rosaura', email: 'rosaura@', error: 'Escribe un email válido.' },
  { name: 'Rosaura', email: 'rosaura@ejemplo', error: 'Escribe un email válido.' },
  { name: '', email: 'rosaura@example.com', error: null },
];

for (const form of invalidForms) {
  test(`no envía nada con nombre «${form.name}» y email «${form.email}»`, { tag: '@REQ-07' }, async ({ page }) => {
    let sent = false;
    page.on('request', (request) => {
      if (request.url().endsWith('/api/reservas')) sent = true;
    });
    await goToCheckout(page, 'F7', 'F8');
    await page.getByLabel('Nombre').fill(form.name);
    await page.getByLabel('Email').fill(form.email);
    await page.getByRole('button', { name: 'Confirmar reserva' }).click();

    if (form.error) await expect(page.getByText(form.error)).toBeVisible();
    else await expect(page.getByLabel('Nombre')).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible();
    expect(sent).toBe(false);
  });
}

test('volver al mapa conserva la selección', { tag: '@REQ-07' }, async ({ page }) => {
  await goToCheckout(page, 'F7', 'F8');
  await page.getByRole('button', { name: 'Volver al mapa' }).click();
  await expect(page.getByRole('heading', { name: 'Elige tus butacas' })).toBeVisible();
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(2);
});

test('confirma la reserva y enseña el localizador', { tag: '@REQ-08' }, async ({ page }) => {
  await goToCheckout(page, 'F7', 'F8');
  await page.getByLabel('Nombre').fill('Rosaura');
  await page.getByLabel('Email').fill('rosaura@example.com');

  const request = page.waitForRequest('**/api/reservas');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  expect((await request).postDataJSON()).toEqual({
    seats: ['F7', 'F8'],
    name: 'Rosaura',
    email: 'rosaura@example.com',
  });

  await expect(page.getByRole('heading', { name: 'Reserva confirmada' })).toBeVisible();
  // El servidor calcula el localizador a partir de las butacas: siempre sale el mismo.
  await expect(page.getByText(/Tu localizador es/)).toHaveText(/^Tu localizador es [A-Z2-9]{6}\.$/);
  await expect(page.getByText('Butacas F7, F8 · Total 39,00 €')).toBeVisible();
});

test('si otro coge una butaca, la marca ocupada y conserva el resto', { tag: '@REQ-09' }, async ({ page }) => {
  await page.route('**/api/reservas', (route) =>
    route.fulfill({ status: 409, json: { seat: 'F8' } }),
  );
  await goToCheckout(page, 'F7', 'F8', 'F9');
  await page.getByLabel('Nombre').fill('Rosaura');
  await page.getByLabel('Email').fill('rosaura@example.com');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();

  await expect(summary(page).message).toHaveText('La butaca F8 ya no está disponible. Elige otra.');
  await expect(seat(page, 'F8')).toHaveAccessibleName('Butaca F8, ocupada');
  await expect(seat(page, 'F8')).toHaveAttribute('aria-pressed', 'false');
  await expect(summary(page).total).toHaveText('39,00 €');
  await expect(seat(page, 'F7')).toHaveAttribute('aria-pressed', 'true');
  await expect(seat(page, 'F9')).toHaveAttribute('aria-pressed', 'true');
});

test('si la sala no carga, se puede reintentar', { tag: '@REQ-10' }, async ({ page }) => {
  // Solo la primera petición falla; el reintento llega al servidor de verdad.
  await page.route('**/api/funciones/1', (route) => route.fulfill({ status: 500 }), { times: 1 });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('No hemos podido cargar la sala.');

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(seat(page, 'A1')).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
});
