import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { aller, demarrer } from './outils';

const ECRANS = ['accueil', 'projets', 'projets/clients', 'projets/actions', 'projets/echeances', 'equipes/direction', 'equipes/commerce', 'equipes/marketing', 'equipes/technique', 'diagnostic/entreprise', 'diagnostic/competences', 'diagnostic/partenariats', 'outils', 'outils/import', 'outils/sauvegarde', 'outils/estimations', 'outils/audits', 'outils/suivi', 'outils/score', 'outils/scenarios', 'outils/incentives', 'outils/marge', 'apprendre', 'apprendre/fiches', 'apprendre/programmes', 'apprendre/glossaire', 'fiche/machines', 'fiche/accueil', 'module/modele', 'module/accueil', 'reglages', 'pitch', 'pitch/daf', 'pitch/daf/bleu', 'pitch/daf/bleu/migration', 'pitch/chef/jaune/ia', 'offre/migration', 'offre/bdd'];
const FICHES = ['projet/ex-p1', 'projet/ex-p3', 'client/ex-c5', 'estimation/ex-e10', 'audit/ex-u1', 'module/bases'];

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
  await page.screenshot({ path: `captures/${test.info().project.name}/${nom.replaceAll('/', '-')}.png`, fullPage: !nom.startsWith('fenetre-') });
}

const groupes = (l: string[]) => Array.from({ length: Math.ceil(l.length / 7) }, (_, i) => l.slice(i * 7, i * 7 + 7));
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
  for (const quoi of ['Un projet', 'Une action', 'Un client', 'Une échéance', 'Une campagne', 'Un achat et une vente', 'Une estimation Azure', 'Un audit de coûts']) {
    await page.getByRole('button', { name: 'Ajouter', exact: true }).first().click();
    await page.getByRole('dialog').getByText(quoi, { exact: true }).click();
    await controler(page, `fenetre-${quoi.toLowerCase().replaceAll(' ', '-')}`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});

test('les fenêtres du chiffrage tiennent dans l’écran et sont accessibles', async ({ page }) => {
  await demarrer(page, 'rempli');
  for (const [ecran, bouton, nom] of [['estimation/ex-e10', 'Ajouter un serveur', 'serveur'], ['estimation/ex-e10', 'Modifier les options', 'options'], ['estimation/ex-e10', 'Modifier le prix', 'prix'], ['audit/ex-u1', 'Ajouter un constat', 'constat']] as const) {
    await aller(page, ecran);
    await page.getByRole('button', { name: bouton }).click();
    await controler(page, `fenetre-${nom}`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});
