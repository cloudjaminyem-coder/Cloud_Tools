import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { aller, dans, demarrer, ouvrirAjout } from './outils';

const annee = new Date().getFullYear(), passe = `${annee - 1}-12`;
const csv = (t: string) => ({ name: 'releve.csv', mimeType: 'text/csv', buffer: Buffer.from(t) });

test("accueil : l'essentiel se voit sans faire défiler", async ({ page }) => {
  await demarrer(page, 'rempli');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Il manque .* par mois, soit \d+ projets\. 4 sont en cours\./);
  const hauteur = page.viewportSize()?.height ?? 0, barre = await page.locator('.nav').boundingBox(), limite = (page.viewportSize()?.width ?? 0) < 900 ? (barre?.y ?? hauteur) : hauteur;
  for (const l of [page.locator('[data-test=revenu]'), page.locator('.prio').nth(2), page.locator('[data-test=echeance]')]) {
    const b = await l.boundingBox();
    expect((b?.y ?? 9999) + (b?.height ?? 0)).toBeLessThanOrEqual(limite);
  }
  await expect(page.locator('.prio').first()).toContainText('En retard de');
});

test('créer un projet en moins d’une minute et le voir sur l’accueil, même après fermeture', async ({ page }) => {
  await demarrer(page, 'vide');
  const debut = Date.now();
  await ouvrirAjout(page, 'Un projet');
  await page.getByLabel('Client', { exact: true }).fill('Client Démo');
  await page.getByRole('button', { name: 'Utiliser ce repère' }).click();
  await page.getByLabel('Prochaine action').fill('Appeler le décideur');
  await page.getByLabel("Date de l'action").fill(dans(2));
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
  await expect(page.locator('.prio').first()).toContainText('Dans 2 jours');
  expect(Date.now() - debut).toBeLessThan(60_000);
  await page.reload();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
});

test('revenu, objectif et écart, puis un projet mené jusqu’au contrat', async ({ page }) => {
  await demarrer(page, 'vide');
  await page.getByRole('button', { name: 'Indiquer mon revenu' }).click();
  await page.getByLabel(/Consommation Azure facturée/).fill('2.600');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('alert')).toContainText('sans point');
  await page.getByLabel(/Consommation Azure facturée/).fill('2 600');
  await page.getByLabel('Revenu Azure mensuel visé').fill('5000');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await ouvrirAjout(page, 'Un projet');
  await page.getByLabel('Client', { exact: true }).fill('Client Démo');
  await page.getByRole('dialog').getByLabel('Consommation Azure').fill('400');
  await page.getByLabel('Contrat managé').fill('200');
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Il manque 2\s400\s€ par mois, soit 4 projets\. Un est en cours\./);

  await aller(page, 'projets');
  await page.getByRole('link', { name: /Client Démo/ }).click();
  await page.getByLabel('Besoin connu').check();
  await page.getByRole('button', { name: 'Passer en vente' }).click();
  await page.getByRole('button', { name: 'Passer outre' }).click();
  await expect(page.getByRole('alert')).toContainText('raison');
  await page.getByLabel('Pourquoi avancer quand même ?').fill('Le client est pressé');
  await page.getByRole('button', { name: 'Passer outre' }).click();
  for (const p of ['Devis signé', 'Périmètre écrit', 'Responsable de livraison nommé']) await page.getByLabel(p).check();
  await page.getByRole('button', { name: 'Passer en après-vente' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Passer en après-vente' }).click();
  for (const p of ["Zone d'accueil posée", 'Migration terminée', 'Validation écrite du client', "Contrat d'exploitation signé"]) await page.getByLabel(p).check();
  await page.getByRole('button', { name: 'Passer en contrat' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Passer en contrat' }).click();
  await expect(page.getByText('Faire la revue des coûts à 30 jours')).toBeVisible();
  await aller(page, 'accueil');
  await expect(page.locator('[data-test=revenu]')).toHaveText(/2\s800\s€/);
});

test('un projet perdu demande un motif', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'projet/ex-p2');
  await page.getByRole('button', { name: 'Projet perdu' }).click();
  await page.getByRole('button', { name: 'Classer comme perdu' }).click();
  await expect(page.getByRole('alert')).toContainText('motif');
  await page.getByLabel('Motif').selectOption('Prix');
  await page.getByRole('button', { name: 'Classer comme perdu' }).click();
  await page.getByText('Projets terminés et perdus (1)').click();
  await expect(page.getByText('Perdu. Prix')).toBeVisible();
});

test('importer un relevé CSV : aperçu, refus expliqués, puis accueil à jour', async ({ page }) => {
  await demarrer(page, 'vide');
  await aller(page, 'outils/import');
  await page.getByLabel(/Fichier Excel/).setInputFiles(csv(`Nom du client;Période;Coût\nAlpha <b>Démo</b>;${passe};1 200,50\nBêta Démo;${passe};300\n;${passe};5\nGamma;bientôt;5\n`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2 lignes prêtes à importer');
  await expect(page.getByText('Nom du client absent.')).toBeVisible();
  await expect(page.getByText('Ligne 5 :')).toBeVisible();
  await page.getByRole('button', { name: 'Importer 2 lignes' }).click();
  await page.getByRole('link', { name: "Voir l'accueil" }).click();
  await expect(page.locator('[data-test=revenu]')).toHaveText(/1\s501\s€/);
  await expect(page.getByRole('link', { name: 'Alpha <b>Démo</b>' })).toBeVisible();
});

test('importer un fichier Excel d’achats et ventes, puis masquer en rendez-vous', async ({ page }) => {
  await demarrer(page, 'vide');
  await aller(page, 'outils/import');
  await page.getByRole('button', { name: 'Achats et ventes' }).click();
  await page.getByLabel(/Fichier Excel/).setInputFiles('tests/parcours/achats-fictifs.xlsx');
  await page.getByRole('button', { name: /Importer 2 lignes/ }).click();
  await aller(page, 'equipes/direction');
  await page.getByRole('button', { name: 'Afficher la marge par grossiste' }).click();
  await expect(page.getByRole('heading', { name: 'ALSO vous rapporte le plus' })).toBeVisible();
  await aller(page, 'accueil');
  await expect(page.getByText('ALSO').first()).toBeVisible();
  await page.getByRole('button', { name: 'Mode rendez-vous' }).click();
  await expect(page.getByText('ALSO')).toHaveCount(0);
});

test('mode rendez-vous : ni marge, ni grossiste, ni autre revendeur, sur aucun écran', async ({ page }) => {
  await demarrer(page, 'rempli');
  await page.getByRole('button', { name: 'Mode rendez-vous' }).click();
  for (const e of ['accueil', 'projets/clients', 'client/ex-c1', 'projet/ex-p1', 'equipes/direction', 'outils', 'outils/import', 'reglages']) {
    await aller(page, e);
    await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); });
    const t = await page.locator('body').innerText();
    expect(t.replace('Mode rendez-vous : marges, prix d\'achat et grossistes masqués', ''), e).not.toMatch(/marge|grossiste|ALSO|SYNNEX|Ingram|Nouveau revendeur\n.*Revendeur affiché/i);
  }
  await expect(page.getByLabel('Revendeur affiché')).toHaveCount(0);
});

test('sauvegarder, tout effacer, restaurer', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'outils/sauvegarde');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger la sauvegarde' }).click();
  const chemin = await (await attente).path();
  await aller(page, 'reglages');
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await page.getByRole('button', { name: 'Oui, supprimer' }).click();
  await page.getByLabel('Fichier de sauvegarde').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByRole('alert')).toContainText('pas une sauvegarde');
  await page.getByLabel('Fichier de sauvegarde').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: readFileSync(chemin) });
  await page.getByRole('button', { name: 'Restaurer', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Il manque/);
});

test('échéance d’incentive calculée, et fichier pour l’agenda', async ({ page }) => {
  await demarrer(page, 'vide');
  await ouvrirAjout(page, 'Une échéance');
  await page.getByLabel('Type').selectOption('incentive');
  await page.getByLabel('Nom', { exact: true }).fill('Gain du trimestre');
  await page.getByLabel('Date de la transaction').fill(dans(0));
  await expect(page.getByText(/Gain attendu entre le/)).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await aller(page, 'projets/echeances');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prochaine échéance dans 55 jours');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: /Ajouter à l'agenda/ }).click();
  const t = readFileSync(await (await attente).path(), 'utf8');
  expect(t).toContain(`DTSTART;VALUE=DATE:${dans(55).replaceAll('-', '')}`);
  expect(t).toContain('SUMMARY:Gain du trimestre (à confirmer)');
});

test('diagnostic : enregistré à chaque réponse, zéro et vide distingués', async ({ page }) => {
  await demarrer(page, 'vide');
  await aller(page, 'diagnostic/equipes');
  await page.getByLabel('Commerciaux').fill('0');
  await page.getByLabel('Commerciaux').blur();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Encore \d+ réponses/);
  await page.reload();
  await expect(page.getByLabel('Commerciaux')).toHaveValue('0');
  await expect(page.getByLabel('Avant-vente')).toHaveValue('');
  await aller(page, 'diagnostic/competences');
  await page.getByRole('button', { name: /Mettre zéro/ }).click();
  await expect(page.getByLabel(/AZ-104/)).toHaveValue('0');
});

test('recherche, clavier et retour arrière', async ({ page }) => {
  await demarrer(page, 'rempli');
  await page.getByRole('button', { name: 'Rechercher' }).focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Client, projet, action ou écran').fill('clinique modele');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clinique Modèle');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Il manque/);
});

test('le rôle ordonne l’accueil', async ({ page }) => {
  await demarrer(page, 'rempli', 'Avant-vente');
  await expect(page.locator('.sujet h2').first()).toContainText('échéance');
});

test('s’ouvre et enregistre hors ligne', async ({ page, context }) => {
  await demarrer(page, 'vide');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await ouvrirAjout(page, 'Une action');
  await page.getByLabel('Action', { exact: true }).fill('Action hors ligne');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Action hors ligne')).toBeVisible();
});

test("stockage lent : rien ne s'affiche comme créé avant d'être enregistré", async ({ page }) => {
  await demarrer(page, 'vide');
  await ouvrirAjout(page, 'Un projet');
  await page.getByLabel('Client', { exact: true }).fill('Client Démo');
  await page.getByLabel('Prochaine action').fill('Appeler le décideur');
  await page.getByLabel("Date de l'action").fill(dans(2));
  // Une écriture longue occupe la base pendant une seconde et demie, comme sur un appareil lent.
  await page.evaluate(() => new Promise<void>((pret) => {
    const o = indexedDB.open('plan-azure');
    o.onsuccess = () => {
      const m = o.result.transaction([...o.result.objectStoreNames], 'readwrite').objectStore('meta'), fin = Date.now() + 1500;
      const tenir = () => { m.get('version').onsuccess = () => { if (Date.now() < fin) tenir(); }; };
      tenir(); pret();
    };
  }));
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
  await page.reload();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
});
