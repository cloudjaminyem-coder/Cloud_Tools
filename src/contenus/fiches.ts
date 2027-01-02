// Textes de vente repris de la version v0, complétés au lot 2.
export const ID_OFFRES = ['migration', 'pra', 'avd', 'secu', 'bdd', 'data', 'ia', 'app'] as const;
export type IdOffre = (typeof ID_OFFRES)[number];
export const estIdOffre = (s: string | undefined): s is IdOffre => ID_OFFRES.some((x) => x === s);

export interface FicheVente {
  cible: string; declics: string[];
  questions: string[];
  /** Objection entendue, puis réponse à dire. */
  objections: [string, string][];
  etapes: string[];
}

export const FICHES: Record<IdOffre, FicheVente> = {
  migration: {
    cible: "PME de 20 à 250 postes, avec 3 à 15 serveurs de plus de quatre ans.",
    declics: ["Fin du support de Windows Server 2016, le 12 janvier 2027", "Renouvellement de baie ou d'hyperviseur", "Déménagement, sinistre ou audit d'assurance"],
    questions: [
      "Quand vos serveurs ont-ils été achetés, et qui décide de leur remplacement ?",
      "Que se passe-t-il pour vos équipes si le serveur principal s'arrête une journée ?",
      "Lesquels tournent encore sous Windows Server 2016 ou SQL Server 2016 ?",
      "Que vous coûte chaque année l'hébergement, l'énergie et la maintenance ?",
    ],
    objections: [
      ["Le cloud coûte plus cher.", "Comparons sur cinq ans : matériel, énergie, licences, maintenance et temps d'arrêt. On dimensionne au réel, puis on réserve les machines stables pour réduire la facture."],
      ["Je veux garder mes données ici.", "On choisit ensemble la région d'hébergement, France Centre par exemple, et on écrit noir sur blanc qui accède à quoi."],
    ],
    etapes: ["Inventorier et mesurer avec Azure Catalyst (ex-Azure Migrate)", "Poser la zone d'accueil : réseau, identités, budgets, sauvegarde", "Migrer un serveur pilote et valider avec les utilisateurs", "Basculer par lots, hors heures ouvrées", "Ajuster la taille des machines et réserver après 30 jours", "Passer en contrat d'exploitation"],
  },
  pra: {
    cible: "Tout client dont la sauvegarde reste dans le même bâtiment que le serveur.",
    declics: ["Questionnaire de cyberassurance", "Attaque chez un confrère ou un fournisseur", "Fin de contrat de sauvegarde"],
    questions: [
      "À quand remonte votre dernier test de restauration complet ?",
      "Combien d'heures d'arrêt pouvez-vous accepter ?",
      "Où se trouve la copie qui survivrait à un incendie ou à un rançongiciel ?",
    ],
    objections: [
      ["J'ai déjà une sauvegarde.", "Très bien, gardons-la. Vérifions seulement qu'une copie est hors site, non modifiable, et qu'elle se restaure."],
      ["C'est du budget pour rien.", "Mettons en face le coût d'une journée d'arrêt. L'abonnement mensuel se compare à cette journée."],
    ],
    etapes: ["Classer les applications par délai de reprise accepté", "Activer la sauvegarde Azure avec copie non modifiable", "Configurer la reprise sur les applications critiques", "Tester la restauration devant le client", "Remettre la procédure écrite et planifier un test annuel"],
  },
  avd: {
    cible: "Organisations multisites, saisonnières ou avec une application métier ancienne.",
    declics: ["Ouverture d'un site ou rachat", "Ferme de bureaux à distance à renouveler", "Prestataires externes à sécuriser"],
    questions: [
      "Quelles applications bloquent aujourd'hui le travail à distance ?",
      "Combien de personnes se connectent vraiment en même temps ?",
      "Comment coupez-vous l'accès d'un prestataire en fin de mission ?",
    ],
    objections: [
      ["Ce sera lent.", "On le prouve sur un pilote de dix utilisateurs avec votre vraie application avant de décider."],
      ["C'est payé même quand personne ne travaille.", "Les machines s'éteignent la nuit et le week-end. On vous montre la courbe de coût."],
    ],
    etapes: ["Recenser applications et profils d'usage", "Vérifier les licences déjà détenues", "Construire l'image et le pilote de dix utilisateurs", "Automatiser l'allumage et l'extinction", "Déployer par service et former les utilisateurs"],
  },
  secu: {
    cible: "Clients soumis à NIS2, à un donneur d'ordre exigeant ou à une cyberassurance.",
    declics: ["Exigence NIS2 ou d'un grand donneur d'ordre", "Incident récent", "Renouvellement d'assurance"],
    questions: [
      "Qui reçoit l'alerte si un compte est piraté un samedi soir ?",
      "Quel client ou assureur vous demande des preuves de sécurité ?",
      "Savez-vous lister vos machines exposées sur Internet ?",
    ],
    objections: [
      ["Nous avons un antivirus.", "Il protège le poste. Ici on surveille aussi les identités, les serveurs et le cloud, avec quelqu'un qui réagit."],
      ["Nous sommes trop petits.", "Les attaques sont automatisées. L'offre est dimensionnée pour votre taille, avec un prix mensuel fixe."],
    ],
    etapes: ["Évaluer l'exposition avec Defender for Cloud", "Corriger les écarts critiques et imposer la MFA", "Connecter les journaux utiles à Microsoft Sentinel", "Définir qui réagit, quand et comment", "Remettre un rapport mensuel lisible par la direction"],
  },
  bdd: {
    cible: "Clients avec un ERP ou une application métier sous SQL Server.",
    declics: ["Fin du support de SQL Server 2016, depuis juillet 2026", "Lenteurs en clôture ou en inventaire", "Changement de version d'ERP"],
    questions: [
      "Quelle version de SQL Server fait tourner votre ERP ?",
      "Qui intervient quand la base ralentit ?",
      "L'éditeur de votre application valide-t-il une base managée ?",
    ],
    objections: [
      ["L'éditeur ne supporte pas.", "On vérifie avec lui avant tout engagement. À défaut, la base reste sur une machine virtuelle Azure."],
      ["C'est risqué de toucher à la base.", "On migre une copie, on compare les résultats, et le retour arrière est prêt avant la bascule."],
    ],
    etapes: ["Évaluer la compatibilité et la charge", "Obtenir l'accord écrit de l'éditeur de l'application", "Migrer une copie et comparer les résultats", "Basculer avec retour arrière prêt", "Suivre performance et coût chaque mois"],
  },
  data: {
    cible: "Dirigeants et DAF qui consolident encore leurs chiffres à la main.",
    declics: ["Nouveau DAF ou nouvel actionnaire", "Plusieurs logiciels à consolider", "Marge en baisse sans explication"],
    questions: [
      "Combien de temps pour obtenir la marge par client du mois dernier ?",
      "Quels chiffres se contredisent en réunion ?",
      "Quelle décision prendriez-vous plus vite avec un chiffre du jour ?",
    ],
    objections: [
      ["Excel nous suffit.", "Gardons Excel pour l'analyse. On automatise seulement la collecte et les contrôles."],
      ["Nos données ne sont pas propres.", "On commence par un seul indicateur. C'est lui qui montre quoi nettoyer."],
    ],
    etapes: ["Choisir trois indicateurs avec la direction", "Connecter les sources à Microsoft Fabric", "Construire et faire valider le premier tableau de bord", "Automatiser les contrôles de qualité", "Former les utilisateurs et fixer un rendez-vous mensuel"],
  },
  ia: {
    cible: "Clients déjà équipés de Microsoft 365, avec beaucoup de demandes répétitives.",
    declics: ["Usage non encadré d'outils IA par les salariés", "Service client saturé", "Départ d'experts"],
    questions: [
      "Quelle question vos équipes posent-elles dix fois par semaine ?",
      "Où se trouvent les réponses aujourd'hui, et sont-elles à jour ?",
      "Quelles données ne doivent jamais sortir ?",
    ],
    objections: [
      ["L'IA se trompe.", "L'assistant cite ses sources et un humain valide. On mesure le taux de bonnes réponses avant d'élargir."],
      ["On verra plus tard.", "Vos équipes l'utilisent sans doute déjà. Un premier cas cadré vaut mieux qu'un usage caché."],
    ],
    etapes: ["Choisir un seul cas d'usage mesurable", "Vérifier les droits d'accès aux documents", "Construire un prototype avec Microsoft Foundry", "Mesurer les réponses avec dix utilisateurs", "Encadrer l'usage, puis élargir"],
  },
  app: {
    cible: "Éditeurs locaux et entreprises avec une application développée sur mesure.",
    declics: ["Départ du développeur historique", "Demande d'accès mobile ou client", "Hébergeur qui augmente ses prix"],
    questions: [
      "Combien de temps entre une demande et sa mise en ligne ?",
      "Qui sait encore modifier l'application ?",
      "Que perdez-vous quand elle est indisponible ?",
    ],
    objections: [
      ["Une refonte est trop chère.", "On déplace d'abord l'existant, puis on améliore morceau par morceau."],
      ["Nous dépendrons de vous.", "Le code et la documentation vous appartiennent. C'est écrit au contrat."],
    ],
    etapes: ["Cartographier l'application et ses dépendances", "Déplacer vers un hébergement managé", "Automatiser les mises en ligne", "Moderniser la fonction la plus demandée", "Passer en maintenance mensuelle"],
  },
};
