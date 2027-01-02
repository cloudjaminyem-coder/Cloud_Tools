# Avancement

| Lot | État |
|---|---|
| 1. Piloter | Fusionné et en ligne le 2 janvier 2027 : https://lively-cliff-0fa28081e.3.azurestaticapps.net |
| 2. Vendre | Fusionné et en ligne le 2 janvier 2027 |
| 3. Chiffrer | Construit, en pull request. Reste la validation sur trois cas réels : moins de 10 % d'écart avec le calculateur officiel |
| 4. Apprendre | À faire |
| 5. Connecter | À faire, seulement avec accord sur le coût et l'accès |

## Décisions prises
- Revenu Azure mensuel = consommation Azure facturée + contrats managés (accord de l'utilisateur).
- Sans relevé du dernier mois, le dernier chiffre connu d'un client sert pendant deux mois et c'est signalé. Au-delà, il n'est plus compté et il est à compléter.
- Écart en projets = montant manquant ÷ revenu mensuel moyen des projets chiffrés. Sans projet chiffré, on utilise les repères des offres, marqués « estimé ».
- Une baisse se mesure d'un mois sur l'autre, client par client. L'évolution totale compare les mêmes clients.
- Au passage en contrat, le contrat managé du projet s'ajoute à celui du client. La consommation arrive avec les relevés, pour ne pas la compter deux fois.
- Une note, un profil ou une trajectoire n'apparaît que si toutes les réponses utiles sont données. La v0 comptait une réponse absente comme zéro.
- La trajectoire reprend les calculs de la v0 et part des contrats managés réels.
- Le mode rendez-vous masque aussi le nom des autres revendeurs.
- Une saisie s'affiche seulement une fois enregistrée sur l'appareil. Les cases et les réponses du diagnostic s'affichent aussitôt ; fermer pendant leur enregistrement demande confirmation.
- Import : une ligne par client et par mois. Les lignes du même mois s'additionnent ; un montant déjà connu est remplacé, après aperçu.
- Pitch : le poste choisit l'enjeu, les questions et une objection ; le profil DISC choisit la forme ; le projet fournit le constat, la preuve et la première étape. Les textes sont dans `src/contenus/pitchs.ts`. Les 192 combinaisons sont testées (longueur, doublons, mots interdits).
- Le profil DISC n'est jamais enregistré. Il apparaît seulement dans l'adresse de la page, sans nom.
- En mode rendez-vous, le pitch est masqué et une fiche d'offre ne montre que la promesse et les étapes.
- Une campagne est une donnée à part entière (format 2). Les campagnes notées en échéances au lot 1 sont converties à l'ouverture. Leads de l'année = leads des campagnes + leads notés hors campagne.
- Rendez-vous à tenir = projets restant à signer ÷ 25 %, répartis sur les mois restants de l'exercice. Les taux de 25 % et 35 % viennent de la v0 : hypothèses, pas des mesures.
- L'espace Équipes s'ouvre sur le service du rôle choisi.
- Prix Azure : relevé enregistré dans `src/contenus/prix/france-centre.json`, refait par `npm run prix`. L'application n'appelle jamais Microsoft. Au-delà de 60 jours, un avertissement s'affiche.
- Estimation : les économies sont appliquées l'une après l'autre, pour que leur somme soit exacte. Chacune affiche sa contrepartie.
- Réservation si la machine reste la même, plan d'économies si elle peut changer, rien avant 30 jours d'observation si l'usage est inconnu. Jamais d'engagement sous le seuil de rentabilité.
- Volume de sauvegarde, s'il n'est pas saisi : disques remplis à 70 %, copies de 30 jours, 2 % de changement par jour. Ce sont des hypothèses, montrées à l'écran.
- En mode rendez-vous, tout est au prix client. Si le prix est majoré, l'écran et l'export ne parlent plus de « prix publics ».
- Les remises par grossiste sont saisies par l'utilisateur, une seule fois. Aucune n'est proposée. Celles de l'exemple sont fictives.
- Les hypothèses corrigées dans « Trois scénarios » servent à toute l'application. Le format passe en version 3, et les données du lot 2 sont reprises.

## Dépendances
- `react`, `react-dom` : écrans. `vite`, `@vitejs/plugin-react`, `typescript` : construction du site.
- `idb` : accès fiable à la base du navigateur. `zod` : contrôle des données relues ou restaurées.
- `read-excel-file` : lecture des fichiers Excel, chargée seulement à l'import.
- `vite-plugin-pwa`, `workbox-*` : installation et ouverture hors ligne.
- `@fontsource-variable/*` : polices servies par le site, sans appel extérieur.
- `vitest`, `fake-indexeddb`, `@playwright/test`, `@axe-core/playwright`, `eslint` et ses modules : vérifications.

## Points ouverts
- Le dépôt GitHub est public. Passage en privé conseillé, décision de l'utilisateur.
- Le 2 janvier 2027, pages Microsoft ouvertes et règles passées en « vérifié » : paiements d'incentives, examens, fins de support 2016, réservations, plans d'économies, Azure Hybrid Benefit, 70 points du score. Restent « à confirmer » : prospection (CNIL) et taux d'incentives (3 % et 7 %).
- Barème détaillé du score partenaire (points par client, par certification) : repris de la v0, page officielle introuvable. À comparer avec Partner Center.
- Prix : les 32 tailles de machines, sans et avec engagement, concordent avec les données du calculateur officiel. Disques, sauvegarde et réseau viennent du tarif public de Microsoft, sans cette seconde comparaison. Le demi-tarif de sauvegarde jusqu'à 50 Go est à confirmer.
- Trois cas réels, sans nom de client, à comparer avec le calculateur officiel.
- Non fait : « points Azure à mettre en place » par offre (cahier, B7).
- `npm audit` signale quatre alertes modérées dans un outil de construction (`glob`, via `workbox-build`). Rien de cela n'est livré dans le site. À revoir à chaque lot.
- À essayer sur de vrais téléphones : installation, hors ligne, ajout à l'agenda.
