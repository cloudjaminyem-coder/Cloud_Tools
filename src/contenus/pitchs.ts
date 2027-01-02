import type { IdOffre } from './fiches';

/** Le poste donne l'enjeu, le profil donne la forme, le projet donne le contenu. */
export const POSTES = [
  ['chef', "Chef d'entreprise", 'Continuité et croissance'], ['dsi', 'DSI', "Charge de l'équipe et maîtrise"], ['daf', 'DAF', 'Coût prévisible'],
  ['rssi', 'RSSI', 'Risque et preuves'], ['metier', 'Responsable métier', 'Temps gagné'], ['achat', 'Acheteur', 'Comparaison et conditions'],
] as const;
export type Poste = (typeof POSTES)[number][0];
export const COULEURS = [
  ['rouge', 'Rouge', "Bref, résultat d'abord"], ['jaune', 'Jaune', 'Vivant, vision et exemples'], ['vert', 'Vert', 'Rassurant, étapes et accompagnement'], ['bleu', 'Bleu', 'Chiffres, méthode et sources'],
] as const;
export type Couleur = (typeof COULEURS)[number][0];
type Par<K extends string, V = string> = Record<K, V>;

/** Quatre questions pour reconnaître un profil. Les réponses ne sont jamais enregistrées. */
export const QUESTIONS_DISC: { question: string; reponses: Par<Couleur> }[] = [
  { question: "Comment commence l'échange ?", reponses: { rouge: 'Droit au sujet', jaune: 'Par une histoire ou une plaisanterie', vert: 'En prenant des nouvelles', bleu: "Par l'ordre du jour" } },
  { question: 'Que demande cette personne en premier ?', reponses: { rouge: 'Le résultat et le délai', jaune: 'Ce qui est nouveau', vert: 'Qui sera présent pendant le projet', bleu: 'Les chiffres et la méthode' } },
  { question: 'Comment prend-elle une décision ?', reponses: { rouge: 'Vite, sans consulter', jaune: "À l'enthousiasme", vert: "Après avoir consulté l'équipe", bleu: 'Après avoir tout comparé' } },
  { question: 'Comment écrit-elle ses e-mails ?', reponses: { rouge: 'En une ligne', jaune: "Avec de l'élan et des idées", vert: 'Avec des formules chaleureuses', bleu: 'Avec des détails et des pièces jointes' } },
];

/** Deuxième partie de l'accroche, après le constat. */
export const PROPOSITIONS: Par<Poste, Par<Couleur>> = {
  chef: {
    rouge: "Je vous propose une décision en dix minutes : ce qu'on change, ce que ça coûte, ce que vous y gagnez.",
    jaune: 'Je voudrais vous montrer à quoi ressemblerait votre entreprise dans un an, et par où commencer.',
    vert: "Je vous propose d'avancer par étapes, sans bousculer vos équipes. Vous validez chacune avant la suivante.",
    bleu: 'Je vous propose un dossier court : la situation mesurée, deux options, et le calcul derrière chaque chiffre.',
  },
  dsi: {
    rouge: "Je vous propose un plan d'une page : ce que nous prenons en charge, ce que vous gardez, et la date de fin.",
    jaune: 'Je vous propose de dessiner la cible ensemble, puis de choisir le premier projet que votre équipe a envie de lancer.',
    vert: 'Je vous propose de commencer par un petit périmètre, avec votre équipe à nos côtés. Le retour arrière est prêt avant chaque changement.',
    bleu: "Je vous propose de partir de mesures, pas d'impressions : inventaire, dépendances, charge réelle. Vous relisez la méthode avant de démarrer.",
  },
  daf: {
    rouge: "Je vous propose d'aller droit au chiffre : le coût par mois, le coût sur trois ans, et ce qu'on arrête de payer.",
    jaune: "Je voudrais vous montrer ce que devient votre budget quand il suit l'activité, au lieu de la précéder.",
    vert: 'Je vous propose un budget fixé avec vous, une alerte avant tout dépassement, et un point chaque mois.',
    bleu: 'Je vous propose de comparer deux scénarios sur cinq ans, poste par poste, avec les hypothèses écrites. Vous gardez le tableau.',
  },
  rssi: {
    rouge: "Je vous propose de traiter d'abord les trois risques les plus graves, avec une date et un responsable pour chacun.",
    jaune: 'Je voudrais vous raconter un incident, minute par minute, puis le rejouer avec les bonnes protections en place.',
    vert: 'Je vous propose de renforcer la protection pas à pas, sans bloquer les utilisateurs. Nous restons présents à chaque étape.',
    bleu: 'Je vous propose de lister les risques, la mesure prévue en face de chacun, et la preuve que vous pourrez présenter.',
  },
  metier: {
    rouge: 'Je vous propose de partir de ce qui vous fait perdre le plus de temps, et de le régler en premier.',
    jaune: "Je voudrais partir d'une journée type de votre équipe, et imaginer avec vous la même journée sans les blocages.",
    vert: "Je vous propose d'essayer avec quelques volontaires. On écoute leurs retours, et on élargit seulement si cela les aide.",
    bleu: "Je vous propose de mesurer le temps perdu aujourd'hui, de refaire la mesure après un pilote, et de comparer.",
  },
  achat: {
    rouge: 'Je vous propose une offre claire, sur une page : le périmètre, le prix, la durée, les conditions de sortie.',
    jaune: "Je voudrais vous montrer une autre façon d'acheter : un service qui évolue avec vous, plutôt qu'un achat à refaire dans cinq ans.",
    vert: 'Je vous propose un engagement progressif : un premier périmètre, un bilan, puis la suite si ce bilan vous convient.',
    bleu: 'Je vous propose une grille de comparaison, ligne par ligne. Vous pourrez la remettre à tous les fournisseurs consultés.',
  },
};

/** Ce qui vaut pour tous les projets, selon le poste. */
export const PAR_POSTE: Par<Poste, { argument: string; question: string; objection: [string, string]; eviter: [string, string][] }> = {
  chef: {
    argument: "Vous gardez un seul interlocuteur, responsable du résultat, avec un point régulier d'une demi-heure.",
    question: "Qu'est-ce qui doit absolument continuer à fonctionner, quoi qu'il arrive ?",
    objection: ["Ce n'est pas le moment.", "Je comprends. Fixons seulement la date à laquelle ce sujet deviendra urgent, et préparons le dossier d'ici là."],
    eviter: [['tenant, landing zone', 'votre espace sécurisé'], ['migration technique', 'changement sans arrêt prolongé']],
  },
  dsi: {
    argument: 'Vous gardez la main : les accès, les règles et la documentation restent à vous.',
    question: "Quelle tâche de routine prend le plus de temps à votre équipe aujourd'hui ?",
    objection: ["Mon équipe n'a pas le temps.", "C'est justement le sujet. Nous prenons le projet en charge, et nous demandons à votre équipe une heure de validation par semaine."],
    eviter: [['clé en main', 'périmètre partagé, écrit'], ['nous remplaçons votre équipe', 'nous la déchargeons']],
  },
  daf: {
    argument: "La facture est lisible : une ligne par usage, un budget, et une alerte avant qu'il soit atteint.",
    question: 'Comment suivez-vous vos dépenses informatiques aujourd’hui : en investissement, en charge, ou pas vraiment ?',
    objection: ['Un coût variable, je ne peux pas le prévoir.', "On réserve ce qui est stable, à prix fixé d'avance. Le reste suit un budget, avec une alerte. Et nous regardons la facture ensemble chaque mois."],
    eviter: [['économies garanties', 'économie estimée, hypothèses écrites'], ['illimité, élastique', 'ajusté à votre usage']],
  },
  rssi: {
    argument: 'Chaque mesure laisse une trace : vous pouvez la montrer à un auditeur, à un client ou à votre assureur.',
    question: 'Quelle preuve vous demande-t-on, et laquelle avez-vous du mal à fournir ?',
    objection: ["Dans le cloud, je perds le contrôle de mes données.", "Nous écrivons où elles sont, qui y accède et ce qui est journalisé. Vous validez ces règles avant le premier transfert."],
    eviter: [['100 % sécurisé', 'risque réduit, et mesuré'], ['conforme automatiquement', "aide à prouver la conformité"]],
  },
  metier: {
    argument: 'Vos utilisateurs sont prévenus, formés, et savent qui appeler dès le premier jour.',
    question: 'À quel moment de la semaine votre équipe attend-elle après un outil ?',
    objection: ['Mes équipes ont déjà trop de changements.', 'Alors commençons par un seul service, sur un seul irritant. Si elles ne gagnent pas de temps, on arrête.'],
    eviter: [['serveur, machine virtuelle', 'vos applications'], ['conduite du changement', 'une heure de prise en main']],
  },
  achat: {
    argument: 'Les conditions sont écrites avant la signature : durée, révision du prix, sortie et restitution des données.',
    question: 'Sur quels critères comparez-vous les offres, et lequel pèse le plus ?',
    objection: ['Votre concurrent est moins cher.', "C'est possible. Comparons ligne par ligne : sauvegarde, supervision et support sont-ils inclus des deux côtés ?"],
    eviter: [['meilleur prix du marché', 'prix détaillé, ligne par ligne'], ['sur mesure', 'périmètre standard, options chiffrées']],
  },
};

export const PAR_COULEUR: Par<Couleur, { conseil: string; preuve: string; eviter: [string, string]; demande: (pas: string) => string; courriel: string }> = {
  rouge: {
    conseil: 'Allez vite. Une phrase, une réponse, puis laissez décider.', preuve: "Montrez le résultat d'abord, en une minute.", eviter: ['je vais vous expliquer notre histoire', 'voici le résultat'],
    demande: (pas) => `Je peux lancer ${pas} cette semaine. On y va ?`, courriel: 'En résumé, une décision à prendre :',
  },
  jaune: {
    conseil: 'Mettez de la vie. Racontez, faites réagir, puis notez ce qui est décidé.', preuve: "Racontez l'histoire, puis laissez essayer.", eviter: ['procédure, cahier des charges', 'première étape, premier essai'],
    demande: (pas) => `Et si on commençait ensemble par ${pas}, avant la fin du mois ?`, courriel: "J'ai aimé nos idées. Pour garder l'élan, voici la première étape :",
  },
  vert: {
    conseil: 'Ralentissez. Laissez des silences, et demandez ce qui inquiète.', preuve: "Prenez votre temps, et montrez qui accompagne à chaque étape.", eviter: ['il faut décider aujourd’hui', 'prenez le temps d’en parler'],
    demande: (pas) => `Je vous propose de commencer simplement, par ${pas}. Vous décidez de la suite après. Quel jour vous conviendrait ?`, courriel: 'Nous avancerons à votre rythme. La première étape est simple :',
  },
  bleu: {
    conseil: 'Soyez précis. Donnez la source, et dites « je vérifie » plutôt que « à peu près ».', preuve: 'Donnez les hypothèses et les sources, et laissez le document.', eviter: ['à peu près, en gros', 'mesuré, ou estimé avec telle hypothèse'],
    demande: (pas) => `Je vous envoie la méthode et le périmètre pour ${pas}. Quand pouvons-nous les relire ensemble ?`, courriel: 'Comme convenu, voici la première étape, avec sa méthode et son périmètre :',
  },
};

export interface ContenuPitch {
  constat: string; vision: string;
  /** À contrôler avant le rendez-vous : le constat doit être vrai pour ce client. */
  verifier: string;
  enjeux: Par<Poste>; benefice: Par<Couleur>;
  preuve: string; direction: [string, string]; technique: [string, string];
  /** Première étape, après « commencer par » ou « lancer ». */
  pas: string;
}

export const PAR_PROJET: Par<IdOffre, ContenuPitch> = {
  migration: {
    constat: 'Vos serveurs arrivent en fin de support.', vision: "Imaginez vos bureaux sans salle serveur, et des équipes qui ne s'en aperçoivent même pas.",
    verifier: 'la version et l’âge des serveurs du client. Le support de Windows Server 2016 se termine le 12 janvier 2027.',
    enjeux: {
      chef: "Vous ne dépendez plus d'un serveur vieillissant pour produire, facturer et livrer.",
      dsi: 'Votre équipe arrête de surveiller du matériel, et retrouve du temps pour les projets des métiers.',
      daf: 'Vous remplacez un gros achat tous les cinq ans par un coût mensuel, suivi et ajustable.',
      rssi: 'Vous sortez des systèmes sans correctifs, et vous gardez la trace de chaque bascule.',
      metier: 'Vos équipes gardent leurs logiciels, et perdent moins de temps quand une machine tombe en panne.',
      achat: 'Vous comparez les offres sur la même base : mêmes serveurs, même durée, mêmes services inclus.',
    },
    benefice: {
      rouge: 'Un serveur pilote, puis le reste par lots, le soir ou le week-end. Votre activité continue.',
      jaune: 'Le local technique se libère, et le prochain projet ne commence plus par un achat de matériel.',
      vert: 'On déplace un premier serveur, vos utilisateurs le testent, et on continue seulement quand tout va bien.',
      bleu: "On mesure chaque serveur avant de choisir sa taille, puis on corrige après trente jours d'usage réel.",
    },
    preuve: "Le tableau sur cinq ans : matériel, énergie, licences, maintenance et temps d'arrêt.",
    direction: ["Que se passe-t-il si le serveur principal s'arrête une journée ?", 'Quand vos serveurs ont-ils été achetés, et qui décide de leur remplacement ?'],
    technique: ['Combien de serveurs tournent encore sous Windows Server 2016 ?', 'Quelle application vous inquiète le plus dans une migration ?'],
    pas: "l'inventaire de vos serveurs",
  },
  pra: {
    constat: 'Si votre bâtiment devient inaccessible, vos sauvegardes le sont peut-être aussi.', vision: "Imaginez une cyberattaque le lundi matin, et une entreprise qui retravaille dès qu'elle a restauré ses données.",
    verifier: "où se trouvent les copies du client, et la date de son dernier test de restauration.",
    enjeux: {
      chef: "Après une panne ou une attaque, vous savez en combien d'heures l'entreprise redémarre.",
      dsi: 'Votre équipe ne découvre plus la procédure le jour de la panne : elle est écrite et testée.',
      daf: "Vous comparez un abonnement mensuel connu au coût d'une journée d'arrêt.",
      rssi: 'Vous disposez d’une copie non modifiable, hors du site, et d’un test de restauration daté.',
      metier: 'Vous savez quelles applications reviennent en premier, et ce que votre équipe fait en attendant.',
      achat: 'Vous comparez des engagements précis : délai de reprise, durée de conservation et nombre de tests.',
    },
    benefice: {
      rouge: 'On protège d’abord ce qui vous ferait fermer. Le reste suit.',
      jaune: "Le jour où un confrère se fait attaquer, vous savez déjà quoi faire.",
      vert: 'On garde votre sauvegarde actuelle, on ajoute la copie qui manque, et on fait le test avec vous.',
      bleu: 'On fixe deux chiffres par application : le délai de reprise accepté, et la quantité de données que vous acceptez de perdre.',
    },
    preuve: 'Une restauration faite devant le client, chronomètre en main.',
    direction: ["Combien d'heures d'arrêt pouvez-vous accepter ?", 'Que vous coûterait une journée sans facturer ni livrer ?'],
    technique: ['À quand remonte votre dernier test de restauration complet ?', 'Où se trouve la copie qui survivrait à un incendie ou à un rançongiciel ?'],
    pas: 'un test de restauration',
  },
  avd: {
    constat: "Vos équipes travaillent à plusieurs endroits, mais certaines applications ne marchent bien qu'au bureau.", vision: "Imaginez un nouveau collaborateur qui ouvre un ordinateur, n'importe où, et retrouve tout de suite ses applications.",
    verifier: 'les applications concernées, et le nombre de personnes vraiment connectées en même temps.',
    enjeux: {
      chef: 'Vous ouvrez un site ou vous accueillez un renfort sans attendre une livraison de matériel.',
      dsi: 'Votre équipe met à jour une seule image, au lieu de dépanner chaque poste.',
      daf: 'Le coût suit les heures travaillées : les machines s’éteignent la nuit et le week-end.',
      rssi: "Les données restent dans l'environnement de l'entreprise, même si un ordinateur est perdu ou volé.",
      metier: 'Vos équipes retrouvent le même bureau sur site, chez un client ou à la maison.',
      achat: "Vous comparez un prix par utilisateur, avec les heures d'usage et les licences écrites noir sur blanc.",
    },
    benefice: {
      rouge: 'Dix utilisateurs, votre vraie application, et une réponse claire : ça marche, ou on arrête.',
      jaune: "Un prestataire arrive, il travaille le jour même. Sa mission finit, son accès se ferme.",
      vert: 'Dix volontaires essaient en premier. Le bureau ressemble à celui qu’ils connaissent déjà.',
      bleu: 'Le pilote mesure trois choses : le temps d’ouverture, le nombre de connexions simultanées et le coût par utilisateur.',
    },
    preuve: "Une connexion en direct à un poste virtuel, depuis un ordinateur ordinaire.",
    direction: ["Qui ne peut pas travailler aujourd'hui en dehors du bureau ?", 'Prévoyez-vous un nouveau site, des renforts ou des prestataires cette année ?'],
    technique: ['Quelles applications bloquent le travail à distance ?', "Comment coupez-vous l'accès d'un prestataire en fin de mission ?"],
    pas: 'un pilote de dix utilisateurs',
  },
  secu: {
    constat: 'Si un compte est piraté un samedi soir, qui le voit avant lundi ?', vision: "Imaginez une attaque repérée à temps, et une équipe qui sait exactement quoi faire.",
    verifier: 'les horaires de votre propre surveillance. Ne promettez ni la nuit ni le week-end sans astreinte.',
    enjeux: {
      chef: "Vous réduisez le risque d'un arrêt complet, et vous répondez aux clients qui exigent des preuves.",
      dsi: 'Votre équipe reçoit les alertes qui comptent, déjà triées, avec la marche à suivre.',
      daf: 'Vous payez un service mensuel fixe, à comparer au coût d’un arrêt et aux exigences de l’assureur.',
      rssi: 'Vous reliez chaque alerte à une action, avec une date, un responsable et une trace.',
      metier: 'Vos équipes travaillent sans contrainte inutile, et savent quoi faire devant un message douteux.',
      achat: 'Vous comparez ce qui est vraiment surveillé, à quelles heures, et qui intervient.',
    },
    benefice: {
      rouge: "On ferme d'abord les portes ouvertes : comptes sans double authentification et machines exposées.",
      jaune: "C'est comme une alarme reliée à quelqu'un : elle ne fait pas que sonner, une personne réagit.",
      vert: 'On commence par les réglages que personne ne remarque, puis on prévient avant chaque changement visible.',
      bleu: 'Vous recevez un rapport mensuel : alertes reçues, délai de réaction, écarts corrigés, écarts restants.',
    },
    preuve: 'Un exemple de rapport mensuel, avec une alerte suivie de bout en bout.',
    direction: ['Quel client ou quel assureur vous demande des preuves de sécurité ?', 'Qui prend la décision de tout couper, en cas d’attaque ?'],
    technique: ['Qui reçoit les alertes en dehors des heures de bureau ?', 'Savez-vous lister vos machines visibles depuis Internet ?'],
    pas: 'un état des lieux de votre exposition',
  },
  bdd: {
    constat: "Votre ERP repose sur une base de données que personne n'a envie de toucher.", vision: "Imaginez une clôture de fin de mois où personne n'attend que le logiciel réponde.",
    verifier: "la version de SQL Server, et l'accord de l'éditeur de l'application. Le support de SQL Server 2016 est terminé depuis juillet 2026.",
    enjeux: {
      chef: "Le logiciel qui fait tourner l'entreprise repose sur une base à jour, suivie et sauvegardée.",
      dsi: 'Votre équipe ne gère plus les mises à jour ni les sauvegardes de la base.',
      daf: 'Vos clôtures dépendent moins d’un serveur ancien, et le coût de la base devient visible chaque mois.',
      rssi: 'Vous quittez une version sans correctifs gratuits, et les accès à la base sont journalisés.',
      metier: 'Vos équipes attendent moins pendant les clôtures, les inventaires et les grosses recherches.',
      achat: 'Vous comparez un service complet : base, sauvegarde, supervision et interventions.',
    },
    benefice: {
      rouge: 'On teste sur une copie. Si les résultats sont bons, on bascule un week-end.',
      jaune: "Votre base arrête d'être le sujet qu'on évite, et devient un point d'appui pour la suite.",
      vert: "On ne touche pas à la base d'origine. On travaille sur une copie, et le retour arrière reste prêt.",
      bleu: 'On compare les mêmes requêtes avant et après, avec les temps de réponse et les totaux.',
    },
    preuve: 'La comparaison des résultats entre la base actuelle et une copie migrée.',
    direction: ['Que se passe-t-il quand le logiciel ralentit en pleine clôture ?', "Un changement de version de l'ERP est-il prévu ?"],
    technique: ['Quelle version de SQL Server fait tourner votre ERP ?', "L'éditeur de votre application valide-t-il une base managée ?"],
    pas: 'une évaluation de votre base',
  },
  data: {
    constat: 'Vos chiffres viennent de plusieurs logiciels, et quelqu’un les recopie encore à la main.', vision: 'Imaginez une réunion où tout le monde regarde le même chiffre, à jour du matin.',
    verifier: 'les logiciels en place, et la personne qui prépare les tableaux aujourd’hui.',
    enjeux: {
      chef: 'Vous décidez sur des chiffres du jour, pas sur ceux du mois dernier.',
      dsi: 'Votre équipe arrête de fabriquer des extractions à la demande.',
      daf: 'Vous obtenez la marge par client sans consolider des fichiers à la main.',
      rssi: 'Les données sensibles ne circulent plus dans des fichiers envoyés par e-mail.',
      metier: 'Votre équipe passe son temps à analyser, plus à recopier.',
      achat: 'Vous comparez un périmètre simple : nombre de sources, d’indicateurs et d’utilisateurs.',
    },
    benefice: {
      rouge: 'Un indicateur, un écran, une décision plus rapide. On commence par celui qui vous manque le plus.',
      jaune: 'Le tableau devient un réflexe du lundi, comme la météo du matin.',
      vert: 'Vos fichiers Excel restent là. On remplace seulement la recopie, et on forme chaque utilisateur.',
      bleu: 'Chaque indicateur a une définition écrite, une source et un contrôle automatique.',
    },
    preuve: 'Un tableau de bord de démonstration, avec la marge par client.',
    direction: ['Combien de temps faut-il pour connaître la marge par client du mois dernier ?', 'Quelle décision prendriez-vous plus vite avec un chiffre du jour ?'],
    technique: ['Combien de logiciels faut-il réunir pour faire ce tableau ?', 'Quels chiffres se contredisent en réunion ?'],
    pas: 'un premier tableau de bord',
  },
  ia: {
    constat: "Vos équipes utilisent sans doute déjà l'IA au travail, sans cadre et sans contrôle.", vision: 'Imaginez un assistant qui retrouve la bonne réponse dans vos documents, et qui cite sa source.',
    verifier: "l'existence d'une règle interne sur l'IA, et l'état des droits d'accès aux documents.",
    enjeux: {
      chef: "Le savoir de vos experts reste dans l'entreprise, même quand ils partent.",
      dsi: 'Votre équipe propose un outil encadré, au lieu de courir après les usages cachés.',
      daf: 'Vous financez un seul cas, mesuré, avant de décider d’aller plus loin.',
      rssi: "L'assistant respecte les droits d'accès existants, et ses réponses laissent une trace.",
      metier: 'Votre équipe ne répond plus dix fois à la même question.',
      achat: 'Vous achetez un premier cas délimité, avec un critère de réussite écrit.',
    },
    benefice: {
      rouge: 'Un cas, dix utilisateurs, un taux de bonnes réponses. Vous décidez ensuite.',
      jaune: 'Chacun se retrouve avec un collègue qui a lu toutes vos procédures.',
      vert: 'L’assistant propose, une personne valide. Personne n’est remplacé, chacun garde la main.',
      bleu: 'On prépare une liste de questions avec les bonnes réponses, et on mesure l’écart avant d’élargir.',
    },
    preuve: "Une question posée en direct à l'assistant, avec le document source affiché.",
    direction: ['Quelle question vos équipes posent-elles dix fois par semaine ?', 'Quel expert vous manquerait le plus s’il partait demain ?'],
    technique: ['Où se trouvent les réponses, et sont-elles à jour ?', 'Quelles données ne doivent jamais sortir ?'],
    pas: "un prototype sur un seul cas d'usage",
  },
  app: {
    constat: "Votre application métier fait tourner l'activité, et peu de personnes savent encore la modifier.", vision: 'Imaginez votre application métier sur un téléphone, avec des améliorations régulières.',
    verifier: "qui maintient l'application aujourd'hui, et qui possède le code.",
    enjeux: {
      chef: "Votre activité ne dépend plus d'une seule personne qui connaît l'application.",
      dsi: 'Votre équipe met en ligne une évolution sans y passer la nuit.',
      daf: 'Vous étalez la dépense : une fonction à la fois, au lieu d’une refonte complète.',
      rssi: "Les accès, les mises à jour et les journaux de l'application sont enfin suivis.",
      metier: 'Vos demandes d’évolution arrivent plus vite, et dans l’ordre que vous choisissez.',
      achat: 'Vous achetez par étapes, et le code comme la documentation vous appartiennent.',
    },
    benefice: {
      rouge: "On déplace l'existant, puis on améliore la fonction la plus demandée. Pas de tunnel de deux ans.",
      jaune: 'Vos clients et vos équipes voient enfin l’application évoluer avec eux.',
      vert: "L'écran que vos équipes connaissent reste en place. On améliore morceau par morceau, avec elles.",
      bleu: 'On dresse la carte de l’application : dépendances, risques et coût de chaque étape.',
    },
    preuve: "Le schéma de l'application : ce qu'on déplace, ce qu'on garde, ce qu'on améliore en premier.",
    direction: ["Que perdez-vous quand l'application est indisponible ?", 'Quelle évolution attendez-vous depuis le plus longtemps ?'],
    technique: ["Qui sait encore modifier l'application ?", 'Combien de temps passe entre une demande et sa mise en ligne ?'],
    pas: 'une cartographie de votre application',
  },
};
