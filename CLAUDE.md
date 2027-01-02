# Plan Azure revendeurs

Application web en français qui aide un revendeur IT à augmenter son revenu Azure mensuel récurrent.
Le besoin complet est dans `docs/cahier-des-charges.md`. L'état du projet est dans `docs/avancement.md` : à lire au début, à mettre à jour à la fin de chaque session.

L'utilisateur est commercial, pas développeur : lui parler en français, sans jargon. Ne lui poser une question que si la réponse change ce qu'on voit, le coût ou l'accès aux données.

## Commandes
- `npm run dev` : ouvrir l'application en local
- `npm run verifier` : types, règles, tests, construction et parcours. Obligatoire avant de dire « terminé »
- `npm run tests` : calculs seulement. `npm run parcours` : Playwright, après `npm run build`. Captures dans `captures/`
- `npm run prix` : refaire le relevé des prix publics Azure. Relire les écarts avant de l'enregistrer
- `npm run liens` : ouvrir tous les liens officiels et signaler ceux qui ne répondent plus

## Travail par lots
- Un lot par session et par branche. Construire uniquement le lot demandé.
- Finir par une pull request, puis s'arrêter. Ne jamais fusionner sans accord.

## Technique
- TypeScript strict, React, Vite. S'installe sur le téléphone et s'ouvre hors ligne.
- Lots 1 à 4 : aucun serveur. Données dans IndexedDB, sauvegarde et restauration en JSON.
- `src/donnees/` : seul accès aux données, par l'interface `Depot`. Changer le format = augmenter `VERSION` et ajouter une migration testée.
- `src/calculs/` : fonctions pures, sans interface. Une donnée absente reste `undefined`, jamais zéro.
- `src/contenus/` : offres, listes, règles Microsoft. Chaque règle porte une source, une date et un statut.
- `src/etat/` : données en mémoire. `src/interface/` : écrans.
- Peu de dépendances, justifiées en une ligne dans `docs/avancement.md`.
- `docs/v0/` : ancienne version, pour référence et pour comparer les calculs dans les tests. Ne pas la modifier.

## Données et sécurité
- Aucune donnée réelle de client ou de revendeur dans le dépôt, les tests ou les captures.
- Aucun mot de passe, clé ou jeton dans le code. Aucun outil de mesure d'audience.
- Textes saisis ou importés affichés comme du texte, jamais comme du HTML. CSV protégé contre les formules.
- Le mode rendez-vous masque marges, prix d'achat, grossistes et autres revendeurs : le vérifier pour tout nouvel écran.

## Vérification
- Parcours en 375 px et 1280 px, clair et sombre, dossier vide et dossier rempli.
- Regarder soi-même les captures : textes coupés, défilement horizontal, chiffres illisibles.
- Clavier, contrastes, libellés des champs. Ajouter tout nouvel écran à `tests/parcours/ecrans.spec.ts`.
- Comparer au cahier des charges et lister ce qui manque. Dire si un test échoue ou n'a pas été lancé.

## Compte rendu de fin de lot
Dix lignes au plus : ce que l'utilisateur peut faire, le lien pour tester, trois choses à essayer, ce qui reste à vérifier. Pas de détail technique.
