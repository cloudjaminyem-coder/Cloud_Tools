import type { Role } from '../donnees/modele';
import type { IdOffre } from './fiches';

export const MINUTES = 10;
export interface Module {
  id: string; titre: string;
  /** Ce que la personne sait faire à la fin. */
  but: string;
  lire: readonly (readonly [titre: string, texte: string])[];
  fiches: readonly string[];
  exercice: { consigne: string; etapes: readonly string[]; champ: string; offres?: readonly IdOffre[]; ecran?: readonly [adresse: string, nom: string] };
}

export const MODULES: readonly Module[] = [
  {
    id: 'bases', titre: 'Expliquer Azure simplement', but: "Présenter Azure en une minute, sans mot technique.",
    lire: [
      ['Azure se loue', "Le client n'achète plus de serveur. Il loue de la puissance et du stockage, et paie ce qu'il utilise."],
      ['Chacun son rôle', "Microsoft garantit les bâtiments, le matériel et le réseau. Les données, les comptes et les réglages restent sous la responsabilité du client, avec votre aide."],
      ['Les données ont une adresse', 'On choisit une région. En France, la région France Centre regroupe plusieurs centres séparés.'],
      ['La facture bouge', "Elle suit l'usage. Un budget, des alertes et une revue mensuelle évitent les surprises."],
    ],
    fiches: ['machines', 'sauvegarde', 'couts'],
    exercice: { consigne: 'Préparez votre explication pour un client réel.', etapes: ['Choisissez un projet et pensez à votre interlocuteur.', 'Écrivez trois phrases : ce qui change, ce qui ne change pas, ce que vous prenez en charge.', "Lisez-les à voix haute. Retirez chaque mot qu'il ne dirait pas lui-même."], champ: 'Vos trois phrases' },
  },
  {
    id: 'modele', titre: "Comprendre d'où vient le revenu", but: 'Distinguer les trois sources de revenu Azure et savoir laquelle développer.',
    lire: [
      ['La revente', "Vous gagnez une petite part de la consommation du client. Elle revient chaque mois, sans nouvelle vente."],
      ['Le contrat managé', "Surveillance, sauvegarde, support, revue : c'est votre travail, et souvent la partie la plus rentable."],
      ['Le projet', 'Il paie la mise en place, une seule fois. Il sert surtout à ouvrir les deux autres.'],
      ['La règle à retenir', "Un projet sans contrat managé s'arrête à la livraison. Proposez toujours les deux ensemble."],
    ],
    fiches: ['couts'],
    exercice: { consigne: "Vérifiez qu'un projet en cours prépare un revenu récurrent.", etapes: ['Ouvrez un projet en avant-vente ou en vente.', 'Comparez le projet initial et le contrat managé sur trois ans.', "S'il n'y a pas de contrat, écrivez celui que vous allez proposer."], champ: 'Le contrat à proposer, et son montant', ecran: ['projets', 'Ouvrir les projets'] },
  },
  {
    id: 'comite', titre: 'Tenir un point Azure de trente minutes', but: 'Décider chaque mois à partir de quatre chiffres.',
    lire: [
      ['Quatre chiffres', "Revenu mensuel, écart à l'objectif, projets en retard, clients en baisse. Ils sont sur l'accueil."],
      ['Un ordre fixe', 'Dix minutes sur les chiffres, dix sur les retards, dix sur les décisions.'],
      ['Une décision, un nom, une date', "Sans ces trois éléments, ce n'est pas une décision."],
    ],
    fiches: ['couts'],
    exercice: { consigne: 'Préparez le prochain point avec vos vrais chiffres.', etapes: ["Ouvrez l'accueil et lisez l'écart à l'objectif.", 'Choisissez le projet qui bloque le plus.', 'Écrivez la décision attendue, la personne et la date.'], champ: 'Décision, personne et date', ecran: ['accueil', "Ouvrir l'accueil"] },
  },
  {
    id: 'prime', titre: 'Récompenser la vente récurrente', but: "Proposer une prime qui pousse autant l'abonnement que le projet.",
    lire: [
      ['Le piège', "Une prime sur le chiffre d'affaires signé favorise le matériel : 20 000 € tout de suite, contre 400 € par mois."],
      ['Une solution simple', 'Comptez douze mois de contrat au moment de la signature : 400 € par mois valent 4 800 €.'],
      ['Protéger la durée', "Versez une part à la signature et une part au sixième mois, si le client est toujours là."],
      ['Avant de changer', "Faites valider la règle par votre conseil social ou votre expert-comptable : elle touche au contrat de travail."],
    ],
    fiches: [],
    exercice: { consigne: 'Testez la règle sur un projet.', etapes: ['Prenez un projet avec un contrat managé.', 'Calculez douze mois de contrat, puis ajoutez le projet initial.', 'Comparez avec une vente de matériel récente.'], champ: 'Votre calcul et votre conclusion' },
  },
  {
    id: 'declics', titre: 'Repérer un client prêt pour Azure', but: "Citer cinq déclics et les retrouver dans votre portefeuille.",
    lire: [
      ['Le matériel vieillit', 'Serveur de plus de quatre ans, garantie qui se termine, baie pleine.'],
      ['Le support se termine', "Windows Server 2016 s'arrête le 12 janvier 2027. SQL Server 2016 n'est plus maintenu depuis juillet 2026."],
      ["L'assureur pose des questions", 'Les questionnaires demandent une copie hors site et la double authentification.'],
      ["L'entreprise bouge", "Nouveau site, rachat, déménagement, nouveau dirigeant ou nouveau DAF."],
      ['Une peur récente', 'Une attaque chez un confrère ou une panne qui a coûté une journée.'],
    ],
    fiches: ['machines', 'sauvegarde', 'sql'],
    exercice: { consigne: 'Trouvez un client à appeler cette semaine.', etapes: ['Parcourez vos clients et cherchez un de ces cinq déclics.', "Si aucun projet n'existe, créez-le maintenant.", "Notez le déclic et la première question que vous poserez."], champ: 'Le déclic et votre première question', ecran: ['projets/clients', 'Ouvrir les clients'] },
  },
  {
    id: 'decouverte', titre: 'Conduire un rendez-vous de découverte', but: 'Repartir avec le besoin, le budget, le décideur et la date.',
    lire: [
      ['Poser, puis se taire', "Le client parle les deux tiers du temps. Une question à la fois."],
      ['Partir de la conséquence', "« Que se passe-t-il si ce serveur s'arrête une journée ? » ouvre plus que « Combien de serveurs avez-vous ? »."],
      ['Quatre informations', "Besoin, budget, décideur, date. Ce sont les quatre points demandés pour passer en vente."],
      ['Finir par un pas', "Proposez une date précise pour la suite avant de vous lever."],
    ],
    fiches: [],
    exercice: { consigne: 'Préparez le prochain rendez-vous.', etapes: ['Choisissez un projet en avant-vente.', "Regardez quels points manquent sur sa fiche.", "Écrivez une question pour chaque point manquant."], champ: 'Vos questions', ecran: ['pitch', 'Préparer un pitch'] },
  },
  {
    id: 'cinqans', titre: 'Présenter un coût sur cinq ans', but: "Comparer honnêtement un serveur sur place et Azure.",
    lire: [
      ['Compter tout', "Sur place : matériel, licences, énergie, maintenance, sauvegarde, temps passé et remplacement. Le client oublie souvent la moitié."],
      ['Compter Azure en entier', 'Machines, disques, sauvegarde, réseau, sécurité et votre contrat. Ne cachez rien : il le verra sur la première facture.'],
      ['Montrer les hypothèses', "Heures d'usage, engagement, croissance. Le client peut les corriger, et il fait alors confiance au total."],
      ["Accepter la réponse", "Si Azure revient plus cher, dites-le et expliquez ce que le client gagne en échange."],
    ],
    fiches: ['machines', 'disques', 'engagements'],
    exercice: { consigne: 'Faites la comparaison pour un projet.', etapes: ["Ouvrez ou créez l'estimation du projet.", 'Notez son coût mensuel, puis multipliez par soixante mois.', 'Listez en face les coûts actuels à demander au client.'], champ: 'Les coûts à demander, et votre total Azure', offres: ['migration', 'bdd'], ecran: ['outils/estimations', 'Ouvrir les estimations'] },
  },
  {
    id: 'objections', titre: 'Répondre sur le prix, les données et la dépendance', but: 'Traiter les trois objections les plus fréquentes, calmement.',
    lire: [
      ['La méthode', "Écoutez jusqu'au bout, reformulez, répondez court, puis vérifiez que la réponse convient."],
      ['« C’est trop cher »', "Demandez : par rapport à quoi ? Puis comparez sur la même durée et le même périmètre."],
      ['« Où vont mes données ? »', "Dans la région choisie ensemble. Écrivez-la dans le contrat, avec la liste des personnes qui ont accès."],
      ['« Et si je veux partir ? »', "Les serveurs et les données se récupèrent. Le temps et le transfert ont un coût : dites-le avant."],
    ],
    fiches: ['entra'],
    exercice: { consigne: "Préparez l'objection la plus probable.", etapes: ["Choisissez un projet en vente et ouvrez sa fiche d'offre.", "Devinez l'objection qui viendra en premier.", 'Écrivez votre réponse en deux phrases, puis dites-la à voix haute.'], champ: "L'objection et votre réponse" },
  },
  {
    id: 'revue', titre: 'Tenir une revue trimestrielle', but: 'Garder le client et ouvrir la vente suivante.',
    lire: [
      ["Une page", "Ce qui a fonctionné, ce qui a coûté, ce qui reste à risque, ce que vous proposez."],
      ['Rendre de l’argent', "Montrez une économie à chaque revue. Le client comprend alors pourquoi il vous paie."],
      ['Une seule proposition', 'La sauvegarde après la migration, la sécurité après la sauvegarde. Une à la fois.'],
    ],
    fiches: ['couts', 'engagements'],
    exercice: { consigne: 'Préparez la revue d’un client équipé.', etapes: ['Choisissez un projet livré ou en après-vente.', 'Regardez la consommation du client sur sa fiche.', "Écrivez une économie possible et une seule proposition."], champ: "L'économie et la proposition", ecran: ['outils/audits', 'Ouvrir les audits de coûts'] },
  },
  {
    id: 'accueil', titre: "Poser une zone d'accueil", but: "Savoir ce qui doit exister avant le premier serveur.",
    lire: [
      ["Les comptes d'abord", "Double authentification pour tous les administrateurs, droits limités au besoin."],
      ['Le réseau ensuite', "Des adresses différentes de celles des bureaux, et aucune machine administrée depuis Internet."],
      ['Les règles communes', "Région autorisée, étiquettes obligatoires, budget et alertes."],
      ['À la bonne taille', "Une PME n'a pas besoin du modèle d'un grand groupe. Gardez la structure, réduisez les pièces."],
    ],
    fiches: ['accueil', 'entra', 'reseau'],
    exercice: { consigne: "Contrôlez la zone d'accueil d'un projet.", etapes: ['Choisissez un projet et ouvrez sa checklist.', 'Cochez seulement ce que vous avez vérifié vous-même.', "Notez le premier point manquant et qui s'en charge."], champ: "Le premier point manquant, et qui s'en charge", offres: ['migration', 'avd', 'secu'] },
  },
  {
    id: 'evaluer', titre: 'Mesurer avant de chiffrer', but: "Produire une estimation fondée sur l'usage réel.",
    lire: [
      ['Mesurer un mois', "Azure Catalyst, l'ancien Azure Migrate, relève l'usage des serveurs. Un mois complet montre aussi la clôture comptable."],
      ['Viser l’usage, pas l’étiquette', "Un serveur de huit processeurs utilisé à 10 % n'a pas besoin de huit processeurs."],
      ["Ne rien oublier", 'Sauvegarde, trafic sortant, supervision, sécurité et environnement de test.'],
      ['Comparer', "Vérifiez le total avec le calculateur officiel. Plus de 10 % d'écart : cherchez pourquoi."],
    ],
    fiches: ['catalyst', 'machines', 'disques'],
    exercice: { consigne: 'Chiffrez un projet avec des mesures.', etapes: ["Ouvrez l'estimation d'un projet.", 'Repérez les serveurs dont la taille est supposée, pas mesurée.', 'Refaites le total dans le calculateur officiel.'], champ: "L'écart trouvé, et son explication", offres: ['migration', 'bdd', 'avd'], ecran: ['outils/estimations', 'Ouvrir les estimations'] },
  },
  {
    id: 'couts', titre: 'Réduire une facture sans risque', but: 'Appliquer les bonnes économies, dans le bon ordre.',
    lire: [
      ['Supprimer', 'Disques sans machine, adresses inutilisées, anciennes copies. Aucun risque après vérification.'],
      ['Éteindre', "Tests et postes virtuels la nuit et le week-end. Arrêtez dans Azure, pas depuis Windows : sinon la facture continue."],
      ['Ajuster', 'Réduisez la taille des machines peu utilisées, après un mois de mesures.'],
      ["S'engager en dernier", "La réservation fige une dépense. Elle vient après les trois autres étapes."],
    ],
    fiches: ['couts', 'engagements', 'disques'],
    exercice: { consigne: 'Trouvez une économie réelle.', etapes: ['Ouvrez un audit de coûts, ou commencez-en un.', 'Notez le constat le plus simple à corriger.', 'Calculez son gain sur douze mois.'], champ: 'Le constat et son gain annuel', ecran: ['outils/audits', 'Ouvrir les audits de coûts'] },
  },
  {
    id: 'restaurer', titre: 'Réussir un test de restauration', but: 'Prouver au client que sa sauvegarde fonctionne.',
    lire: [
      ['Deux questions', "Combien d'heures d'arrêt ? Combien de données perdues au maximum ? Les réponses décident de la solution et du prix."],
      ['Sauvegarder ou redémarrer', "La sauvegarde rend les données. La reprise redémarre les serveurs. Les deux se complètent."],
      ['Chronométrer', "Notez l'heure de départ, l'heure où l'application répond, et ce qui a manqué."],
      ['Faire signer', "Un test sans compte rendu ne convainc ni le client, ni son assureur."],
    ],
    fiches: ['sauvegarde', 'reprise'],
    exercice: { consigne: 'Planifiez un test chez un client.', etapes: ["Choisissez un projet avec une sauvegarde.", "Choisissez une application et demandez l'arrêt accepté.", "Fixez la date, et ajoutez-la comme action du projet."], champ: "L'application, le délai accepté et la date", offres: ['pra', 'migration'] },
  },
  {
    id: 'message', titre: 'Choisir une cible et un message', but: 'Écrire une promesse claire pour une seule cible.',
    lire: [
      ['Une cible', "« PME industrielles de 20 à 100 postes, avec un serveur de plus de quatre ans ». Pas « les entreprises »."],
      ['Un problème', 'Parlez de la journée perdue, pas du nom du service Azure.'],
      ['Une preuve', "Un test, un chiffre vérifiable ou un cas client publié avec son accord."],
      ['Une demande', 'Un seul bouton, une seule action : réserver vingt minutes.'],
    ],
    fiches: ['sauvegarde'],
    exercice: { consigne: "Partez d'un projet signé pour trouver les suivants.", etapes: ['Choisissez un projet qui a bien marché.', "Écrivez ce qui l'a déclenché, en une phrase.", 'Transformez-la en promesse pour dix entreprises semblables.'], champ: 'Votre promesse, en une phrase', ecran: ['equipes/marketing', 'Ouvrir le marketing'] },
  },
  {
    id: 'campagne', titre: 'Lancer une petite campagne', but: 'Passer de la liste au rendez-vous en trois semaines.',
    lire: [
      ['Petit et suivi', "Cinquante contacts bien choisis et rappelés valent mieux que mille e-mails."],
      ['Trois temps', "Semaine 1 : e-mail. Semaine 2 : appel. Semaine 3 : relance ou invitation."],
      ['Dans les règles', "Un message lié au métier de la personne, une information claire sur l'usage de son adresse, et un refus simple dans chaque envoi."],
      ['Avec le commerce', "Fixez avant l'envoi qui appelle, et sous combien de jours."],
    ],
    fiches: [],
    exercice: { consigne: 'Créez votre prochaine campagne.', etapes: ["Choisissez l'offre d'un projet en cours.", "Ajoutez la campagne dans l'application, avec une date et un objectif de leads.", 'Notez qui rappelle les contacts.'], champ: 'La cible, la date et qui rappelle', ecran: ['equipes/marketing', 'Ouvrir le marketing'] },
  },
  {
    id: 'cas', titre: 'Écrire un cas client en une page', but: "Transformer un projet livré en preuve.",
    lire: [
      ["L'accord d'abord", "Demandez par écrit l'autorisation de citer le nom, le logo et les chiffres."],
      ['Quatre parties', "La situation, le déclic, ce qui a été fait, le résultat mesuré."],
      ['Une phrase du client', 'Enregistrez dix minutes de conversation. Gardez ses mots.'],
      ['Aucun chiffre inventé', "Sans mesure, décrivez le changement. Ne l'estimez pas."],
    ],
    fiches: [],
    exercice: { consigne: 'Préparez un cas à partir d’un projet livré.', etapes: ['Choisissez un projet en après-vente ou en contrat.', "Écrivez la situation de départ et le déclic.", "Notez le résultat à faire confirmer par le client."], champ: 'Situation, déclic et résultat à confirmer' },
  },
  {
    id: 'mesurer', titre: 'Mesurer du lead à la signature', but: 'Savoir quelle campagne rapporte vraiment.',
    lire: [
      ['Trois chiffres par campagne', 'Leads, rendez-vous, signatures. Le nombre de clics ne dit rien du revenu.'],
      ['Comparer à format égal', "Un atelier de dix personnes et un e-mail ne se jugent pas sur les leads, mais sur les rendez-vous."],
      ['Arrêter', "Deux campagnes sans rendez-vous avec le même message : changez le message ou la cible."],
    ],
    fiches: [],
    exercice: { consigne: "Retrouvez l'origine d'un projet.", etapes: ['Choisissez un projet en cours.', "Demandez au commercial comment le client est arrivé.", 'Complétez les leads et les rendez-vous de la campagne concernée.'], champ: "L'origine du projet, et ce que vous changez", ecran: ['equipes/marketing', 'Ouvrir le marketing'] },
  },
  {
    id: 'revendeur', titre: 'Faire le diagnostic avec un revendeur', but: 'Obtenir en vingt minutes un plan que le dirigeant accepte.',
    lire: [
      ['Commencer par son but', "Croissance, stabilité ou transmission : le même plan ne se présente pas de la même façon."],
      ['Montrer, pas juger', "Une note basse est un point de départ. Demandez-lui ce qu'il en pense avant de commenter."],
      ['Une offre, un trimestre', "Choisissez ensemble une seule offre à pousser, et trois clients à appeler."],
      ['Protéger la confiance', "Activez le mode rendez-vous : il masque les autres revendeurs et les prix d'achat."],
    ],
    fiches: [],
    exercice: { consigne: 'Préparez votre prochaine visite.', etapes: ['Ouvrez le diagnostic du revendeur affiché.', "Repérez la réponse manquante la plus utile.", "Écrivez l'offre et le projet à pousser ce trimestre."], champ: "L'offre, le projet et la prochaine étape", ecran: ['diagnostic/entreprise', 'Ouvrir le diagnostic'] },
  },
  {
    id: 'programmes', titre: 'Utiliser les programmes Microsoft', but: 'Savoir ce que le revendeur peut obtenir, et à quelles conditions.',
    lire: [
      ["Rester autorisé", "1 000 USD de revenu CSP sur douze mois et la double authentification partout : le minimum à surveiller chaque année."],
      ['Viser une désignation', "70 points sur 100. Un nouveau client qui consomme rapporte 10 points, une certification 4."],
      ['Toucher les incentives', "Le gain apparaît 45 à 55 jours après la transaction. L'inscription et le profil bancaire doivent être prêts avant."],
      ['Ne rien promettre', 'Les taux changent chaque année. Vérifiez la source avant d’annoncer un montant.'],
    ],
    fiches: [],
    exercice: { consigne: 'Trouvez le prochain palier du revendeur.', etapes: ['Ouvrez le score partenaire estimé.', 'Repérez le critère le plus facile à améliorer.', 'Choisissez le projet en cours qui peut y contribuer.'], champ: 'Le critère, le projet et la date visée', ecran: ['outils/score', 'Ouvrir le score partenaire'] },
  },
];
export const moduleDe = (id: string | undefined): Module | undefined => MODULES.find((m) => m.id === id);

export const PARCOURS: Record<Role, readonly string[]> = {
  dirigeant: ['bases', 'modele', 'comite', 'prime', 'programmes'],
  commercial: ['bases', 'declics', 'decouverte', 'cinqans', 'objections', 'revue'],
  technique: ['accueil', 'evaluer', 'couts', 'restaurer', 'revue'],
  marketing: ['bases', 'declics', 'message', 'campagne', 'cas', 'mesurer'],
  distributeur: ['revendeur', 'modele', 'programmes', 'declics', 'objections'],
};
