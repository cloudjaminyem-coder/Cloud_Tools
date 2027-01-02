import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { aller, dans, demarrer, ouvrirAjout } from './outils';

const annee = new Date().getFullYear(), passe = `${annee - 1}-12`;
const csv = (t: string) => ({ name: 'releve.csv', mimeType: 'text/csv', buffer: Buffer.from(t) });

/** Une écriture longue occupe la base pendant une seconde et demie, comme sur un appareil lent. */
const occuperBase = (page: Page) => page.evaluate(() => new Promise<void>((pret) => {
  const o = indexedDB.open('plan-azure');
  o.onsuccess = () => {
    const m = o.result.transaction([...o.result.objectStoreNames], 'readwrite').objectStore('meta'), fin = Date.now() + 1500;
    const tenir = () => { m.get('version').onsuccess = () => { if (Date.now() < fin) tenir(); }; };
    tenir(); pret();
  };
}));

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
  for (const e of ['accueil', 'projets/clients', 'client/ex-c1', 'projet/ex-p1', 'equipes/direction', 'equipes/commerce', 'equipes/marketing', 'pitch', 'pitch/daf/bleu/data', 'offre/data', 'offre/migration', 'outils', 'outils/import', 'outils/estimations', 'estimation/ex-e10', 'outils/audits', 'audit/ex-u1', 'outils/suivi', 'outils/score', 'outils/scenarios', 'outils/incentives', 'outils/marge', 'reglages', 'apprendre', 'apprendre/programmes', 'apprendre/fiches', 'apprendre/glossaire', 'fiche/engagements', 'fiche/couts', 'module/modele', 'module/bases']) {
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
  await page.getByLabel(/^Client, projet, action/).fill('clinique modele');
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
  await occuperBase(page);
  await page.getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
  await page.reload();
  await expect(page.locator('.prio').first()).toContainText('Appeler le décideur');
});

test('un pitch en trois choix, puis copié', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await demarrer(page, 'rempli', 'Commercial Projets');
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('link', { name: 'Équipes' }).click();
  await page.getByRole('link', { name: 'Préparer un pitch' }).click();
  await page.getByRole('button', { name: /^DAF/ }).click();
  await page.getByRole('button', { name: /^Bleu/ }).click();
  await page.getByRole('button', { name: /^Migration de serveurs/ }).click();
  await expect(page.locator('[data-test=accroche]')).toHaveText('« Vos serveurs arrivent en fin de support. Je vous propose de comparer deux scénarios sur cinq ans, poste par poste, avec les hypothèses écrites. Vous gardez le tableau. »');
  for (const t of ['Trois arguments', 'La preuve à montrer', 'Trois questions', 'Deux objections', 'Mots à éviter', 'Pour conclure', "L'e-mail à envoyer ensuite"]) await expect(page.getByRole('heading', { name: t })).toBeVisible();
  await page.getByRole('button', { name: 'Copier le pitch' }).click();
  await expect(page.getByText('Copié', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('TROIS ARGUMENTS');
  await page.getByRole('button', { name: /Changer le profil/ }).click();
  await page.getByRole('button', { name: /^Rouge/ }).click();
  await expect(page.locator('[data-test=accroche]')).toContainText("d'aller droit au chiffre");
});

test('reconnaître un profil sans rien enregistrer, depuis un projet', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'projet/ex-p4');
  await page.getByRole('link', { name: 'Préparer le pitch' }).click();
  await page.getByRole('button', { name: /^DSI/ }).click();
  await page.getByText('Je ne sais pas').click();
  for (const r of ['En prenant des nouvelles', /Qui sera/, "Après avoir consulté l'équipe", 'En une ligne']) await page.getByLabel(r).check();
  await page.getByRole('button', { name: 'Continuer avec vert' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Votre pitch pour un DSI');
  await expect(page.locator('[data-test=accroche]')).toContainText("certaines applications ne marchent bien qu'au bureau");
});

test("fiche d'offre : clients à appeler, puis projet créé avec la bonne offre", async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'offre/pra');
  await expect(page.getByRole('heading', { name: /clients à appeler/ })).toBeVisible();
  await page.getByRole('button', { name: 'Créer un projet' }).click();
  await expect(page.getByRole('dialog').getByLabel('Projet', { exact: true })).toHaveValue('pra');
});

test('une campagne : créée, visible dans les échéances, puis ses leads comptés', async ({ page }) => {
  await demarrer(page, 'vide', 'Marketing');
  await aller(page, 'equipes/marketing');
  await page.getByRole('button', { name: 'Nouvelle campagne' }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Matinale <b>sauvegarde</b>');
  await page.getByLabel('Date', { exact: true }).fill(dans(0));
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await aller(page, 'projets/echeances');
  await page.getByRole('button', { name: /^Matinale <b>/ }).click();
  await page.getByLabel('La campagne a eu lieu').check();
  await page.getByLabel('Leads obtenus').fill('9');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aucune échéance prévue');
  await aller(page, 'equipes/marketing');
  await expect(page.locator('.grand')).toHaveText('9');
  await expect(page.getByRole('heading', { name: '« Matinale <b>sauvegarde</b> » a rapporté le plus de leads' })).toBeVisible();
  await page.getByText(/Calendrier proposé/).click();
  await page.getByRole('button', { name: 'Ajouter tout le calendrier' }).click();
  await expect(page.getByText(/Calendrier proposé/)).toHaveCount(0);
  await page.getByLabel('Destinataire').selectOption('DAF');
  await expect(page.locator('.lettre')).toContainText('Revendeur Test');
});

test('mise à jour : les données de la version précédente sont reprises', async ({ page }) => {
  await page.route('**/preparation', (r) => r.fulfill({ contentType: 'text/html', body: '<p>vide</p>' }));
  await page.goto('/preparation');
  await page.evaluate(() => new Promise<void>((fini, refus) => {
    const o = indexedDB.open('plan-azure', 1);
    o.onupgradeneeded = () => { for (const c of ['revendeurs', 'clients', 'consommations', 'projets', 'achatsVentes', 'echeances', 'actions']) o.result.createObjectStore(c, { keyPath: 'id' }); o.result.createObjectStore('meta'); };
    o.onsuccess = () => {
      const t = o.result.transaction(['revendeurs', 'echeances', 'meta'], 'readwrite');
      t.objectStore('revendeurs').put({ id: 'r', nom: 'Ancien Revendeur', fictif: false, creeLe: '2027-01-01', diagnostic: {}, objectifs: { leadsObtenus: 5 }, equipe: [], voirMarges: false });
      t.objectStore('echeances').put({ id: 'e', revendeurId: 'r', type: 'campagne', titre: 'Ancienne campagne', date: '2030-01-01', aConfirmer: false, fait: false, note: '' });
      t.objectStore('meta').put(1, 'version'); t.objectStore('meta').put({ role: 'marketing', theme: 'auto', modeRdv: false }, 'reglages');
      t.oncomplete = () => { o.result.close(); fini(); }; t.onerror = () => { refus(new Error('préparation')); };
    };
  }));
  await aller(page, 'equipes/marketing');
  await expect(page.getByText('Ancien Revendeur').first()).toBeAttached();
  await expect(page.locator('.grand')).toHaveText('5');
  await expect(page.getByRole('button', { name: /Ancienne campagne/ })).toBeVisible();
});

test('chiffrer un projet : serveur, trois versions, marge, puis report dans le projet', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'projet/ex-p4');
  await page.getByRole('button', { name: 'Estimer ce projet' }).click();
  await page.getByRole('button', { name: 'Créer puis ajouter les serveurs' }).click();
  await page.getByRole('button', { name: 'Ajouter un serveur' }).click();
  await page.getByLabel('Rôle du serveur').fill('Fichiers <b>démo</b>');
  await page.getByLabel('Disque de données (facultatif)').fill('500');
  await page.getByRole('button', { name: 'Ajouter ce serveur' }).click();
  const total = page.locator('[data-test=estimation]');
  await expect(total).toHaveText(/\d+\s€/);
  const recommandee = await total.innerText();
  await page.getByRole('button', { name: 'Économique', exact: true }).click();
  await expect(total).not.toHaveText(recommandee);
  await page.getByRole('button', { name: 'Recommandée', exact: true }).click();
  await expect(total).toHaveText(recommandee);
  await expect(page.getByText('Fichiers <b>démo</b>').first()).toBeVisible();
  await page.getByRole('button', { name: 'Modifier le prix' }).click();
  await page.getByLabel('Contrat managé proposé').fill('250');
  await page.getByLabel('Grossiste', { exact: true }).selectOption('ALSO');
  await page.getByLabel('Votre remise sur le prix public chez ALSO').fill('12,5');
  await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('row', { name: /Marge Azure/ })).toContainText('12,5 %');
  await page.getByRole('button', { name: 'Reporter dans le projet' }).click();
  await expect(page.getByText('Ce montant est reporté dans le projet')).toBeVisible();
  await page.reload();
  await expect(total).toHaveText(recommandee);
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter en CSV' }).click();
  expect(readFileSync(await (await attente).path(), 'utf8')).toContain('haute disponibilité');
});

test('audit de coûts : un constat estimé, puis corrigé', async ({ page }) => {
  await demarrer(page, 'rempli');
  await ouvrirAjout(page, 'Un audit de coûts');
  await page.getByLabel('Client', { exact: true }).selectOption({ index: 1 });
  await page.getByRole('button', { name: "Commencer l'audit" }).click();
  await page.getByRole('button', { name: 'Ajouter un constat' }).click();
  await page.getByLabel('Taille de chaque disque').fill('512');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('[data-test=audit]')).toHaveText(/83\s€/);
  await page.getByLabel(/^Corrigé/).check();
  await expect(page.getByText(/dont 83\s€ déjà obtenus/)).toBeVisible();
});

test('calculateurs : remises enregistrées, hypothèses corrigées puis rendues', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'outils/marge');
  await page.getByLabel('Azure au prix public').fill('1000');
  await page.getByLabel('ALSO').fill('30');
  await page.getByRole('button', { name: 'Enregistrer mes remises' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ALSO rapporte');
  await aller(page, 'outils/scenarios');
  const titre = page.getByRole('heading', { level: 1 }), avant = await titre.innerText();
  await page.getByLabel('Consommation Azure par nouveau client').fill('2000');
  await page.getByRole('button', { name: 'Recalculer' }).click();
  await expect(titre).not.toHaveText(avant);
  await page.getByRole('button', { name: 'Revenir aux valeurs proposées' }).click();
  await expect(titre).toHaveText(avant);
});

test('un module : exercice sur un vrai projet, progression gardée, réponse masquée en rendez-vous', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'apprendre');
  await expect(page.locator('.grand')).toHaveText('1');
  await page.getByRole('link', { name: /^Continuer/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Comprendre d'où vient le revenu");
  await page.getByRole('button', { name: 'Terminer le module' }).click();
  await expect(page.getByRole('alert')).toContainText('Notez votre réponse');
  await page.getByLabel('Projet choisi').selectOption('ex-p4');
  await page.getByLabel('Le contrat à proposer, et son montant').fill('Contrat <b>postes</b> à 420 €');
  await page.getByRole('button', { name: 'Terminer le module' }).click();
  await expect(page.getByText('Contrat <b>postes</b> à 420 €')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: /Cabinet Exemple/ })).toBeVisible();
  await aller(page, 'apprendre');
  await expect(page.locator('.grand')).toHaveText('2');
  await page.getByLabel('Parcours affiché').selectOption('commercial');
  await expect(page.getByText('sur 6')).toBeVisible();
  // Le projet disparaît, l'exercice reste.
  await aller(page, 'projet/ex-p4');
  await page.getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('button', { name: 'Oui, supprimer' }).click();
  await expect(page).toHaveURL(/projets$/);
  await aller(page, 'module/modele');
  await expect(page.getByText('Contrat <b>postes</b> à 420 €')).toBeVisible();
  await expect(page.getByRole('link', { name: /Cabinet Exemple/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mode rendez-vous', exact: true }).click();
  await expect(page.getByText('Contrat <b>postes</b>')).toHaveCount(0);
});

test('un projet de migration propose ses fiches et sa checklist', async ({ page }) => {
  await demarrer(page, 'rempli');
  await aller(page, 'projet/ex-p1');
  await expect(page.getByRole('heading', { name: 'Checklist Azure : 0 sur 10' })).toBeVisible();
  await page.getByText('Points à mettre en place').click();
  await occuperBase(page);
  await page.getByLabel('Budget et alerte de dépense créés').check();
  await page.getByLabel('Liaison avec les bureaux testée').check();
  await expect(page.getByRole('heading', { name: 'Checklist Azure : 2 sur 10' })).toBeVisible();
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Checklist Azure : 2 sur 10' })).toBeVisible();
  await page.getByRole('link', { name: /Azure Catalyst/ }).click();
  await expect(page.getByRole('link', { name: 'Page officielle Microsoft' })).toHaveAttribute('href', /learn\.microsoft\.com/);
});

test('un mot du glossaire se trouve depuis la recherche', async ({ page }) => {
  await demarrer(page, 'vide');
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByRole('searchbox').fill('RTO');
  await page.getByRole('dialog').getByRole('button', { name: /RTO/ }).click();
  await expect(page.getByText("Le temps d'arrêt que le client accepte")).toBeVisible();
  await page.getByLabel('Chercher un mot').fill('zzz');
  await expect(page.getByText('Aucun résultat')).toBeVisible();
});
