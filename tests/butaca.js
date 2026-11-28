// Ayudas compartidas por las pruebas de Butaca.
import { expect } from '@playwright/test';

// Una butaca por su código: «A1» encuentra «Butaca A1, …» pero no «Butaca A10, …».
export function seat(page, id) {
  return page.getByRole('button', { name: new RegExp(`^Butaca ${id},`) });
}

export async function openHall(page) {
  await page.goto('/');
  await expect(seat(page, 'A1')).toBeVisible();
}

export async function pick(page, ...ids) {
  for (const id of ids) {
    await seat(page, id).click();
    await expect(seat(page, id)).toHaveAttribute('aria-pressed', 'true');
  }
}

export function summary(page) {
  const box = page.getByRole('complementary', { name: 'Tu reserva' });
  return {
    box,
    subtotal: box.getByRole('definition').nth(0),
    fees: box.getByRole('definition').nth(1),
    total: box.getByRole('definition').nth(2),
    message: box.getByRole('status'),
    timer: box.getByText(/Te guardamos las butacas|Queda menos de un minuto/),
    continueButton: box.getByRole('button', { name: 'Continuar' }),
  };
}
