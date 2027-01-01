# Avancement

| Lot | État |
|---|---|
| 1. Piloter | Construit et publié à l'adresse de test de la pull request n° 1. À tester par l'utilisateur |
| 2. Vendre | À faire |
| 3. Chiffrer | À faire |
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

## Dépendances
- `react`, `react-dom` : écrans. `vite`, `@vitejs/plugin-react`, `typescript` : construction du site.
- `idb` : accès fiable à la base du navigateur. `zod` : contrôle des données relues ou restaurées.
- `read-excel-file` : lecture des fichiers Excel, chargée seulement à l'import.
- `vite-plugin-pwa`, `workbox-*` : installation et ouverture hors ligne.
- `@fontsource-variable/*` : polices servies par le site, sans appel extérieur.
- `vitest`, `fake-indexeddb`, `@playwright/test`, `@axe-core/playwright`, `eslint` et ses modules : vérifications.

## Points ouverts
- Le dépôt GitHub est public. Passage en privé conseillé, décision de l'utilisateur.
- Service Azure et secret en place (1er janvier 2027). L'adresse finale sera publiée après la fusion, avec l'accord de l'utilisateur.
- Règle incentive (45 à 55 jours, 200 USD) et examens retirés : sources officielles trouvées, mais pages non ouvertes directement. Marquées « à confirmer ».
- `npm audit` signale quatre alertes modérées dans un outil de construction (`glob`, via `workbox-build`). Rien de cela n'est livré dans le site. À revoir à chaque lot.
- À essayer sur de vrais téléphones : installation, hors ligne, ajout à l'agenda.
- Lot 3 : score partenaire, incentives et hypothèses modifiables de la v0 restent à reprendre.
