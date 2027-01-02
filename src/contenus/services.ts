import type { IdOffre } from './fiches';

export const FAMILLES = ['Serveurs et postes', 'Protéger', 'Réseau et accès', 'Données et IA', 'Piloter'] as const;
export interface FicheService {
  id: string; nom: string; famille: (typeof FAMILLES)[number];
  role: string; quand: string[]; prix: string[]; erreurs: string[];
  /** Page officielle, ouverte à la date LIENS_VERIFIES. */
  lien: string; offres: IdOffre[];
}
/** Date du dernier passage de `npm run liens`. */
export const LIENS_VERIFIES = '2027-01-02';
const L = 'https://learn.microsoft.com/fr-fr/';

export const SERVICES_AZURE: readonly FicheService[] = [
  {
    id: 'machines', nom: 'Machines virtuelles', famille: 'Serveurs et postes', lien: `${L}azure/virtual-machines/overview`, offres: ['migration', 'bdd', 'app'],
    role: "Un serveur loué dans Azure. Le client garde son système et ses logiciels, Microsoft s'occupe du matériel.",
    quand: ['Un serveur arrive en fin de garantie ou de support', "L'éditeur d'un logiciel impose un serveur classique", 'Le client veut migrer sans rien réécrire'],
    prix: ["Le nombre de processeurs, la mémoire et les heures d'allumage", 'La licence Windows, sauf si le client la possède déjà avec les droits nécessaires', 'Les disques et le réseau, en plus'],
    erreurs: ["Reprendre la taille de l'ancien serveur sans mesurer l'usage", 'Éteindre depuis Windows : la machine reste facturée tant qu’elle n’est pas arrêtée dans Azure', 'Réserver pour trois ans dès le premier jour'],
  },
  {
    id: 'disques', nom: 'Disques managés', famille: 'Serveurs et postes', lien: `${L}azure/virtual-machines/disks-types`, offres: ['migration', 'bdd'],
    role: "Les disques des machines virtuelles, copiés plusieurs fois par Azure pour résister à une panne matérielle.",
    quand: ['Avec chaque machine virtuelle', 'Une application ralentit à cause de son stockage'],
    prix: ['La taille choisie, même si le disque est presque vide', 'La gamme : Standard HDD, Standard SSD, Premium SSD', 'Les transactions, pour les gammes Standard'],
    erreurs: ["Oublier de supprimer les disques d'une machine retirée", 'Mettre une production exigeante sur un disque Standard'],
  },
  {
    id: 'avd', nom: 'Azure Virtual Desktop', famille: 'Serveurs et postes', lien: `${L}azure/virtual-desktop/overview`, offres: ['avd'],
    role: 'Un bureau Windows et ses applications, ouverts à distance depuis n’importe quel poste.',
    quand: ['Une ferme de bureaux à distance est à renouveler', "Des prestataires ou des saisonniers ont besoin d'un accès temporaire", "Une application ancienne bloque le travail à distance"],
    prix: ["Les machines allumées, donc le nombre de personnes connectées en même temps", 'Les disques des profils utilisateurs', "Une licence éligible par personne, souvent déjà comprise dans Microsoft 365 Business Premium ou E3"],
    erreurs: ["Compter tous les salariés au lieu des connexions simultanées", "Oublier l'arrêt automatique la nuit et le week-end", 'Promettre avant un pilote avec la vraie application'],
  },
  {
    id: 'appservice', nom: 'Azure App Service', famille: 'Serveurs et postes', lien: `${L}azure/app-service/overview`, offres: ['app'],
    role: 'Un hébergement prêt à l’emploi pour un site ou une application web. Aucun serveur à maintenir.',
    quand: ["L'application web du client tourne sur un serveur que personne n'ose mettre à jour", 'Le client veut des mises en ligne plus fréquentes'],
    prix: ["La gamme et le nombre d'instances du plan, pas le nombre de visiteurs", 'Plusieurs applications peuvent partager un même plan'],
    erreurs: ["Arrêter l'application en croyant arrêter la facture : c'est le plan qui est facturé", 'Mettre une production sur la gamme gratuite'],
  },
  {
    id: 'arc', nom: 'Azure Arc', famille: 'Serveurs et postes', lien: `${L}azure/azure-arc/servers/overview`, offres: ['secu', 'migration'],
    role: 'Un moyen de voir et de gérer depuis Azure les serveurs restés chez le client ou chez un autre hébergeur.',
    quand: ['Une partie des serveurs doit rester sur place', 'Le client veut la même sécurité partout'],
    prix: ["Le raccordement et l'inventaire n'ont pas de coût supplémentaire", 'Les services ajoutés, comme Defender ou les journaux, sont payants'],
    erreurs: ['Présenter Arc comme une migration : les serveurs ne bougent pas', "Activer des services payants sur tous les serveurs sans l'annoncer"],
  },
  {
    id: 'sauvegarde', nom: 'Sauvegarde Azure', famille: 'Protéger', lien: `${L}azure/backup/backup-overview`, offres: ['pra', 'migration', 'bdd'],
    role: 'Des copies automatiques des serveurs, fichiers et bases, gardées dans un coffre séparé.',
    quand: ['La sauvegarde reste dans le même bâtiment que le serveur', "Un questionnaire d'assurance demande une copie non modifiable", 'Avec chaque machine virtuelle, sans exception'],
    prix: ['Le nombre et la taille des éléments protégés', 'Le volume conservé, donc la durée de conservation', 'La copie dans une seconde région, si elle est demandée'],
    erreurs: ["Ne jamais tester la restauration", 'Confondre sauvegarde et reprise : restaurer prend des heures', "Laisser l'option « coffre immuable » de côté sans en parler"],
  },
  {
    id: 'reprise', nom: 'Azure Site Recovery', famille: 'Protéger', lien: `${L}azure/site-recovery/site-recovery-overview`, offres: ['pra'],
    role: 'Une copie des serveurs tenue à jour en continu, prête à démarrer dans Azure si le site principal tombe.',
    quand: ["Le client ne peut pas s'arrêter une journée", 'Un second site coûte trop cher'],
    prix: ['Chaque machine protégée, gratuite les 31 premiers jours hors stockage', 'Le stockage de la copie', 'Les machines démarrées, seulement pendant un test ou un sinistre'],
    erreurs: ['Protéger tous les serveurs au lieu des applications critiques', 'Ne pas écrire qui décide de basculer', 'Abandonner la sauvegarde : la reprise recopie aussi les erreurs'],
  },
  {
    id: 'defender', nom: 'Defender for Cloud', famille: 'Protéger', lien: `${L}azure/defender-for-cloud/defender-for-cloud-introduction`, offres: ['secu'],
    role: 'Un contrôle permanent des réglages de sécurité, et une détection des attaques sur les serveurs et les bases.',
    quand: ['Le client doit prouver son niveau de sécurité', "Des serveurs sont exposés sur Internet"],
    prix: ['Le contrôle de base des réglages est gratuit', 'La protection se paie par serveur, par base ou par compte de stockage'],
    erreurs: ['Activer toutes les protections sans chiffrer', 'Envoyer le rapport sans corriger les premiers écarts'],
  },
  {
    id: 'sentinel', nom: 'Microsoft Sentinel', famille: 'Protéger', lien: `${L}azure/sentinel/overview`, offres: ['secu'],
    role: 'Un poste de surveillance qui rassemble les journaux de sécurité et signale les attaques.',
    quand: ["Vous proposez une surveillance managée", 'Le client doit garder et exploiter ses journaux'],
    prix: ['Le volume de journaux reçus, en gigaoctets', 'La conservation au-delà de 90 jours', 'Un essai gratuit de 31 jours, jusqu’à 10 Go par jour'],
    erreurs: ['Connecter tous les journaux sans trier', 'Vendre l’outil sans dire qui répond aux alertes, et quand'],
  },
  {
    id: 'reseau', nom: 'Réseau virtuel et VPN', famille: 'Réseau et accès', lien: `${L}azure/vpn-gateway/vpn-gateway-about-vpngateways`, offres: ['migration', 'avd'],
    role: 'Le réseau privé du client dans Azure, relié à ses bureaux par une liaison chiffrée.',
    quand: ['Les utilisateurs du bureau doivent joindre les serveurs migrés', "Plusieurs sites partagent la même application"],
    prix: ["Le réseau virtuel est gratuit", "La passerelle VPN se paie à l'heure, même sans trafic", 'Les données qui sortent d’Azure se paient au volume'],
    erreurs: ['Oublier la passerelle dans le devis', 'Utiliser dans Azure les mêmes adresses que dans les bureaux', "Ne pas vérifier la connexion Internet du client"],
  },
  {
    id: 'parefeu', nom: 'Pare-feu Azure', famille: 'Réseau et accès', lien: `${L}azure/firewall/overview`, offres: ['secu'],
    role: 'Un pare-feu géré par Microsoft, qui filtre les échanges entre Azure, Internet et les bureaux.',
    quand: ['Plusieurs applications doivent être isolées', 'Le client doit tracer les flux'],
    prix: ["Un montant fixe par heure, dès l'installation", 'Le volume de données traité', 'La gamme : Basic, Standard ou Premium'],
    erreurs: ['Le proposer pour deux petits serveurs sans besoin précis', 'Choisir Premium par défaut'],
  },
  {
    id: 'bastion', nom: 'Azure Bastion', famille: 'Réseau et accès', lien: `${L}azure/bastion/bastion-overview`, offres: ['secu', 'migration'],
    role: "Une porte d'entrée sécurisée pour administrer les serveurs, sans les exposer sur Internet.",
    quand: ['Un prestataire administre les serveurs à distance', 'Des serveurs ont une adresse publique pour l’administration'],
    prix: ["La gamme et les heures d'existence, même sans connexion", 'Une version gratuite existe pour les essais, dans certaines régions'],
    erreurs: ['Garder les adresses publiques après son installation', 'Oublier son coût fixe dans un petit projet'],
  },
  {
    id: 'entra', nom: 'Microsoft Entra ID', famille: 'Réseau et accès', lien: `${L}entra/fundamentals/what-is-entra`, offres: ['secu', 'avd', 'ia'],
    role: "L'annuaire des comptes : qui se connecte, à quoi, et avec quelle preuve.",
    quand: ['Avant tout autre projet Azure', "Un compte a été piraté", 'Des prestataires ont besoin d’un accès limité'],
    prix: ['Une base comprise avec Azure et Microsoft 365', "Les fonctions avancées se paient par utilisateur"],
    erreurs: ['Laisser un administrateur sans double authentification', 'Donner tous les droits à tout le monde', "Garder les comptes des personnes parties"],
  },
  {
    id: 'fichiers', nom: 'Azure Files', famille: 'Données et IA', lien: `${L}azure/storage/files/storage-files-introduction`, offres: ['migration', 'avd'],
    role: 'Un partage de fichiers en ligne, ouvert depuis Windows comme un lecteur réseau.',
    quand: ['Le serveur de fichiers est à remplacer', 'Les postes virtuels ont besoin de stocker les profils'],
    prix: ['Selon le modèle : la capacité réservée, ou le volume utilisé et les opérations', 'La gamme, SSD ou HDD', 'Les copies de sécurité'],
    erreurs: ['Ouvrir de gros fichiers à distance sans tester le temps de réponse', 'Comparer deux modèles de prix sans compter les opérations'],
  },
  {
    id: 'objets', nom: 'Stockage Blob', famille: 'Données et IA', lien: `${L}azure/storage/blobs/storage-blobs-introduction`, offres: ['data', 'app', 'pra'],
    role: 'Un espace pour de grands volumes : documents, images, archives, exports.',
    quand: ['Des archives remplissent un serveur coûteux', 'Une application stocke beaucoup de documents'],
    prix: ['Le volume et le niveau choisi, du plus rapide à l’archive', 'Les lectures, plus chères quand le stockage est moins cher', 'Une durée minimale : 30, 90 ou 180 jours selon le niveau'],
    erreurs: ["Mettre en archive des données lues chaque semaine", 'Laisser un espace ouvert au public'],
  },
  {
    id: 'sql', nom: 'Azure SQL', famille: 'Données et IA', lien: `${L}azure/azure-sql/azure-sql-iaas-vs-paas-what-is-overview`, offres: ['bdd', 'app'],
    role: 'SQL Server dans Azure, sous trois formes : une base seule, une instance complète ou une machine virtuelle.',
    quand: ['SQL Server arrive en fin de support', "Personne ne s'occupe vraiment de la base", "L'ERP ralentit en clôture"],
    prix: ['La puissance réservée et le stockage', 'La version à la demande : en pause, seul le stockage est facturé', 'Les licences déjà détenues avec Software Assurance réduisent le prix'],
    erreurs: ["Migrer sans l'accord écrit de l'éditeur", 'Choisir une base seule pour une application qui demande une instance complète'],
  },
  {
    id: 'fabric', nom: 'Microsoft Fabric', famille: 'Données et IA', lien: `${L}fabric/fundamentals/microsoft-fabric-overview`, offres: ['data'],
    role: 'Une plateforme qui collecte les données de l’entreprise, les contrôle et alimente les tableaux de bord Power BI.',
    quand: ['Les chiffres sont consolidés à la main chaque mois', 'Plusieurs logiciels donnent des résultats différents'],
    prix: ['Une capacité, facturée à la seconde, avec une minute minimum', 'Elle peut être mise en pause ou réservée un an', 'Une licence Power BI pour les personnes qui créent les rapports'],
    erreurs: ['Laisser la capacité allumée la nuit sans raison', 'Commencer par dix sources au lieu de trois indicateurs'],
  },
  {
    id: 'foundry', nom: 'Microsoft Foundry', famille: 'Données et IA', lien: `${L}azure/foundry/what-is-foundry`, offres: ['ia', 'app'],
    role: 'Les outils pour construire un assistant IA, le relier aux documents et contrôler ses réponses.',
    quand: ['Une même question revient dix fois par semaine', "Les salariés utilisent des outils d'IA sans cadre"],
    prix: ['Le volume de texte lu et écrit par le modèle choisi', 'La recherche dans les documents, Foundry IQ (ex-Azure AI Search), facturée à part', "Le nombre d'utilisateurs et la longueur des échanges"],
    erreurs: ["Oublier de vérifier les droits d'accès aux documents", 'Ne pas mesurer les bonnes réponses avant d’élargir', 'Ne pas fixer de budget'],
  },
  {
    id: 'catalyst', nom: 'Azure Catalyst (ex-Azure Migrate)', famille: 'Piloter', lien: `${L}azure/migrate/migrate-services-overview`, offres: ['migration', 'bdd', 'app'],
    role: 'Un outil qui recense les serveurs du client, mesure leur usage et estime leur coût dans Azure.',
    quand: ['Avant tout devis de migration', "Le client ne connaît pas l'état de son parc"],
    prix: ["L'outil est gratuit", 'Les outils de partenaires qui s’y ajoutent peuvent être payants'],
    erreurs: ['Mesurer deux jours au lieu d’un mois complet', "Oublier la fin de mois, quand l'ERP travaille le plus"],
  },
  {
    id: 'accueil', nom: "Zone d'accueil Azure", famille: 'Piloter', lien: `${L}azure/cloud-adoption-framework/ready/landing-zone/`, offres: ['migration', 'avd', 'secu'],
    role: "Les fondations à poser avant le premier serveur : comptes, réseau, sécurité, budgets et règles communes. Microsoft parle de « landing zone ».",
    quand: ['Au premier projet de chaque client', "L'environnement existant a grandi sans règles"],
    prix: ["Elle n'a pas de prix propre : on paie les services qu'elle contient", 'Votre temps de mise en place, à chiffrer dans le projet'],
    erreurs: ['La sauter pour aller plus vite', 'Installer un modèle de grand groupe chez une PME'],
  },
  {
    id: 'surveillance', nom: 'Azure Monitor', famille: 'Piloter', lien: `${L}azure/azure-monitor/fundamentals/overview`, offres: ['migration', 'bdd', 'app', 'pra'],
    role: 'Les mesures, les journaux et les alertes de tout ce qui tourne dans Azure.',
    quand: ["Dans chaque contrat d'exploitation", 'Une panne a été découverte par les utilisateurs'],
    prix: ['Le volume de journaux reçus', 'La conservation, comprise les 31 premiers jours', "Certaines alertes, selon leur nombre"],
    erreurs: ['Tout journaliser sans limite', 'Créer des alertes que personne ne lit'],
  },
  {
    id: 'couts', nom: 'Cost Management', famille: 'Piloter', lien: `${L}azure/cost-management-billing/costs/overview-cost-management`, offres: ['migration', 'avd', 'bdd', 'data', 'ia', 'app', 'pra', 'secu'],
    role: 'Le tableau de bord des dépenses Azure, avec budgets et alertes.',
    quand: ['Dès le premier jour, chez chaque client', "Une facture a surpris le client"],
    prix: ['Le suivi des dépenses Azure est gratuit'],
    erreurs: ["Croire qu'un budget bloque la dépense : il prévient, il ne coupe rien", 'Ne pas étiqueter les ressources : la facture devient illisible'],
  },
  {
    id: 'engagements', nom: "Réservations et plans d'économies", famille: 'Piloter', lien: `${L}azure/cost-management-billing/reservations/save-compute-costs-reservations`, offres: ['migration', 'bdd', 'avd'],
    role: "Un engagement d'un ou trois ans, en échange d'un prix plus bas.",
    quand: ['Une machine tourne jour et nuit depuis 30 jours au moins', 'La facture est stable et le client veut la réduire'],
    prix: ["La durée et le type d'engagement", 'Une réservation se paie même si la machine est éteinte'],
    erreurs: ['Réserver avant d’avoir ajusté la taille', "Oublier la date de fin : le prix normal revient"],
  },
];
export const ficheService = (id: string | undefined): FicheService | undefined => SERVICES_AZURE.find((s) => s.id === id);
export const servicesDeLOffre = (offre: string): FicheService[] => SERVICES_AZURE.filter((s) => s.offres.some((o) => o === offre));
