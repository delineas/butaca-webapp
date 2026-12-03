// @ts-check
import { test, expect } from '@playwright/test';
import { seat, openHall, pick, summary } from './butaca.js';

test('la sala con una selección se ve como siempre', { tag: '@REQ-02' }, async ({ page }) => {
  await openHall(page);
  await pick(page, 'D4', 'D5', 'D6');
  await expect(page.locator('.hall')).toHaveScreenshot('sala-con-seleccion.png');
});

test.describe('con el sistema en modo oscuro', () => {
  test.use({ colorScheme: 'dark' });

  test('usa los colores oscuros', { tag: '@REQ-14' }, async ({ page }) => {
    await openHall(page);
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(21, 19, 17)');
    await pick(page, 'D4', 'D5', 'D6');
    await expect(page).toHaveScreenshot('pagina-oscuro.png', { mask: [summary(page).timer] });
  });
});

test.describe('en el móvil', () => {
  test('la barra del resumen no tapa ninguna butaca', { tag: ['@REQ-12', '@movil'] }, async ({ page }) => {
    await openHall(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bar = await summary(page).box.boundingBox();
    const lastRow = await seat(page, 'H12').boundingBox();
    expect(lastRow && bar && lastRow.y + lastRow.height).toBeLessThanOrEqual(bar?.y ?? 0);
  });

  test('se puede elegir una butaca de la última fila', { tag: ['@REQ-12', '@movil'] }, async ({ page }) => {
    await openHall(page);
    await seat(page, 'H5').click();
    await expect(seat(page, 'H5')).toHaveAttribute('aria-pressed', 'true');
  });

  test('no hay scroll horizontal y el final de la página se ve como siempre', { tag: ['@REQ-12', '@movil'] }, async ({ page }) => {
    await openHall(page);
    // Ni la página ni el mapa, dentro de su caja, se desplazan de lado.
    const sideScroll = await page.evaluate(() => {
      const extra = (el) => el.scrollWidth - el.clientWidth;
      return { pagina: extra(document.documentElement), mapa: extra(document.querySelector('.hall')) };
    });
    expect(sideScroll).toEqual({ pagina: 0, mapa: 0 });
    // Sin fullPage: con una barra fija, la captura de la página entera la pinta a media altura.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page).toHaveScreenshot('movil-final.png');
  });
});
