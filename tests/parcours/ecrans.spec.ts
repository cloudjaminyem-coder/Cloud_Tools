import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { aller, demarrer } from './outils';

const ECRANS = ['accueil', 'projets', 'projets/clients', 'projets/actions', 'projets/echeances', 'equipes/direction', 'equipes/commerce', 'equipes/marketing', 'equipes/technique', 'diagnostic/entreprise', 'diagnostic/competences', 'diagnostic/partenariats', 'outils', 'outils/import', 'outils/sauvegarde', 'apprendre', 'reglages', 'pitch', 'pitch/daf', 'pitch/daf/bleu', 'pitch/daf/bleu/migration', 'pitch/chef/jaune/ia', 'offre/migration', 'offre/bdd'];
const FICHES = ['projet/ex-p1', 'projet/ex-p3', 'client/ex-c5'];

async function controler(page: Page, nom: string) {
  const exces = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect.soft(exces, `${nom} : défilement horizontal`).toBeLessThanOrEqual(0);
  const petits = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, .bouton, select, .nav a')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5 && !b.closest('.exemple')).map((b) => b.textContent));
  expect.soft(petits, `${nom} : boutons trop petits`).toEqual([]);
  const ecrases = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main h1, main h2:not(.cache), main p')].filter((h) => h.offsetParent && (h.textContent ?? '').length > 40 && h.getBoundingClientRect().width < 180).map((h) => h.textContent));
  expect.soft(ecrases, `${nom} : textes écrasés`).toEqual([]);
  const orange = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main .principal')].filter((b) => b.offsetParent).length);
  expect.soft(orange, `${nom} : une seule action principale`).toBeLessThanOrEqual(1);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect.soft(violations.map((v) => `${nom} : ${v.id} ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  await page.screenshot({ path: `captures/${test.info().project.name}/${nom.replaceAll('/', '-')}.png`, fullPage: true });
}

const groupes = (l: string[]) => [l.slice(0, 7), l.slice(7, 14), l.slice(14, 21), l.slice(21)].filter((g) => g.length);
for (const etat of ['vide', 'rempli'] as const) {
  for (const groupe of groupes(etat === 'rempli' ? [...ECRANS, ...FICHES] : ECRANS)) {
    test(`${etat} : ${groupe.join(', ')}`, async ({ page }) => {
      test.setTimeout(60_000);
      const erreurs: string[] = [];
      page.on('pageerror', (e) => erreurs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
      await demarrer(page, etat);
      await expect(page.locator('.statut')).toHaveCount(0);
      for (const ecran of groupe) {
        await aller(page, ecran);
        await controler(page, `${etat}-${ecran}`);
      }
      expect(erreurs).toEqual([]);
    });
  }
}

test('les fenêtres tiennent dans l’écran et sont accessibles', async ({ page }) => {
  await demarrer(page, 'rempli');
  await expect(page.locator('.statut')).toHaveCount(0);
  for (const quoi of ['Un projet', 'Une action', 'Un client', 'Une échéance', 'Une campagne', 'Un achat et une vente']) {
    await page.getByRole('button', { name: 'Ajouter', exact: true }).first().click();
    await page.getByRole('dialog').getByText(quoi, { exact: true }).click();
    await controler(page, `fenetre-${quoi.toLowerCase().replaceAll(' ', '-')}`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});
