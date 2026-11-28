// @ts-check
import { test, expect } from '@playwright/test';
import { seat, openHall } from './butaca.js';

test.beforeEach(async ({ page }) => {
  await openHall(page);
});

test('la sala tiene 8 filas de 12 butacas', { tag: '@REQ-01' }, async ({ page }) => {
  await expect(page.getByRole('button', { name: /^Butaca [A-H]\d+,/ })).toHaveCount(96);
  await expect(seat(page, 'C3')).toHaveAccessibleName('Butaca C3, Platea, 24,00 €');
  await expect(seat(page, 'C7')).toHaveAccessibleName('Butaca C7, ocupada');
});

test('las ocupadas no se pueden elegir', { tag: '@REQ-02' }, async ({ page }) => {
  await expect(seat(page, 'A5')).toBeDisabled();
  await seat(page, 'A5').click({ force: true });
  await expect(seat(page, 'A5')).toHaveAttribute('aria-pressed', 'false');
});

test('las butacas accesibles lo dicen y la leyenda explica los estados', { tag: '@REQ-02' }, async ({ page }) => {
  await expect(seat(page, 'H1')).toHaveAccessibleName(/accesible$/);
  await expect(seat(page, 'H2')).toHaveAccessibleName(/accesible$/);
  await expect(page.getByRole('list', { name: 'Leyenda' })).toMatchAriaSnapshot(`
    - list "Leyenda":
      - listitem: Libre
      - listitem: Tu selección
      - listitem: Ocupada
      - listitem: Accesible
  `);
});
