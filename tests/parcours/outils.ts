import { expect, type Page } from '@playwright/test';

export async function demarrer(page: Page, etat: 'vide' | 'rempli', role = 'Dirigeant') {
  await page.goto('/');
  await page.getByRole('button', { name: new RegExp(`^${role}`) }).click();
  if (etat === 'rempli') await page.getByRole('button', { name: "Ouvrir l'exemple fictif" }).click();
  else {
    await page.getByLabel('Nom du revendeur').fill('Revendeur Test');
    await page.getByRole('button', { name: 'Commencer' }).click();
  }
  await expect(page.getByRole('navigation', { name: 'Espaces' })).toBeVisible();
}
export async function aller(page: Page, adresse: string) {
  await page.goto(`/#/${adresse}`);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
export const ouvrirAjout = async (page: Page, quoi: string) => {
  await page.getByRole('button', { name: 'Ajouter', exact: true }).first().click();
  await page.getByRole('dialog').getByText(quoi, { exact: true }).click();
};
export const dans = (jours: number): string => { const d = new Date(); d.setDate(d.getDate() + jours); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
