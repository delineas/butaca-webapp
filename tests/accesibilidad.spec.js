// @ts-check
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { seat, openHall } from './butaca.js';

test('el mapa se maneja con el teclado', { tag: '@REQ-11' }, async ({ page }) => {
  await openHall(page);
  await page.keyboard.press('Tab');
  await expect(seat(page, 'A1')).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(seat(page, 'B2')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(seat(page, 'C2')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(seat(page, 'C3')).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await expect(seat(page, 'B2')).toBeFocused();

  // El mapa es una sola parada de Tab: el siguiente Tab sale de las butacas.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^Butaca/ }).and(page.locator(':focus'))).toHaveCount(0);
});

test('no hay fallos de accesibilidad graves', { tag: '@REQ-13' }, async ({ page }, testInfo) => {
  await openHall(page);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));

  // El informe completo va adjunto a la prueba; en el error, solo lo que hay que arreglar.
  await testInfo.attach('axe.json', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
  expect(serious.map((v) => `${v.id}: ${v.nodes.length} elementos`)).toEqual([]);
});
