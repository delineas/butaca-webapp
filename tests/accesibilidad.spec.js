// @ts-check
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { seat, openHall, pick, summary } from './butaca.js';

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
  // axe revisa la página tal y como está: se pasa en cada pantalla, también con butacas elegidas.
  // Sin transiciones: si no, axe puede leer el color de una butaca a medio pintar.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const serious = [];
  async function check(screen, file) {
    const results = await new AxeBuilder({ page }).analyze();
    // El informe completo va adjunto a la prueba; en el error, solo lo que hay que arreglar.
    await testInfo.attach(`axe-${file}.json`, { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
    for (const v of results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))) {
      serious.push(`${screen} · ${v.id}: ${v.nodes.length} elementos`);
    }
  }

  await openHall(page);
  await check('la sala', 'sala');
  await pick(page, 'H11', 'H12');
  await check('con dos butacas elegidas', 'seleccion');
  await summary(page).continueButton.click();
  await expect(page.getByRole('button', { name: 'Confirmar reserva' })).toBeVisible();
  await check('el formulario', 'formulario');

  expect(serious).toEqual([]);
});
