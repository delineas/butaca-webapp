// @ts-check
import { test, expect } from '@playwright/test';
import { seat, openHall, pick, summary } from './butaca.js';

test.beforeEach(async ({ page }) => {
  // El reloj de la página lo lleva la prueba: no hay que esperar diez minutos de verdad.
  await page.clock.install();
  await openHall(page);
});

test('la cuenta atrás empieza en 10:00 y avisa en el último minuto', { tag: '@REQ-06' }, async ({ page }) => {
  const { timer } = summary(page);
  await page.clock.pauseAt(Date.now() + 1000);
  await pick(page, 'E1', 'E2');
  await expect(timer).toHaveText('Te guardamos las butacas 10:00');

  await page.clock.fastForward('08:00');
  await expect(timer).toHaveText('Te guardamos las butacas 2:00');

  await page.clock.fastForward('01:00');
  await expect(timer).toHaveText('Queda menos de un minuto: 1:00');
  await expect(timer).toHaveCSS('color', 'rgb(163, 54, 27)');
});

test('a los diez minutos se sueltan las butacas', { tag: '@REQ-06' }, async ({ page }) => {
  const { message, continueButton } = summary(page);
  await pick(page, 'E1', 'E2');

  await page.clock.fastForward('10:01');
  await expect(message).toHaveText('Tu reserva ha caducado. Elige de nuevo tus butacas.');
  await expect(seat(page, 'E2')).toHaveAttribute('aria-pressed', 'false');
  await expect(seat(page, 'E1')).toHaveAttribute('aria-pressed', 'false');
  await expect(continueButton).toBeDisabled();
});

test('si caduca mientras rellenas el formulario, vuelves al mapa', { tag: '@REQ-06' }, async ({ page }) => {
  await pick(page, 'E1', 'E2');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Tus datos' })).toBeVisible();

  await page.clock.fastForward('10:01');
  await expect(page.getByRole('heading', { name: 'Elige tus butacas' })).toBeVisible();
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(0);
});

test('si sueltas todas las butacas, la cuenta atrás desaparece', { tag: '@REQ-06' }, async ({ page }) => {
  const { timer } = summary(page);
  await pick(page, 'E1');
  await expect(timer).toBeVisible();
  await seat(page, 'E1').click();
  await expect(timer).toBeHidden();
});
