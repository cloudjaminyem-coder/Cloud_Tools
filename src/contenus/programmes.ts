import { REGLES, type Regle } from './regles';

export interface Programme { id: string; titre: string; points: string[]; regle: Pick<Regle, 'source' | 'lien' | 'consulteLe' | 'statut'> }
const L = 'https://learn.microsoft.com/fr-fr/', verifie = (source: string, lien: string): Programme['regle'] => ({ source, lien: L + lien, consulteLe: '2027-01-02', statut: 'vérifié' });

export const PROGRAMMES: readonly Programme[] = [
  {
    id: 'csp', titre: 'Rester autorisé comme revendeur indirect',
    points: ["Être inscrit au programme partenaire Microsoft, avec un contrat signé et actif.", 'Atteindre au moins 1 000 USD de revenu CSP sur douze mois glissants. Votre distributeur connaît ce montant.', 'Activer la double authentification pour tous les comptes de votre entreprise.', "Si une condition manque à la date anniversaire, vous avez 30 jours pour corriger."],
    regle: verifie('Microsoft Learn, conditions des revendeurs indirects', 'partner-center/enroll/indirect-reseller-eligibility-requirements'),
  },
  {
    id: 'direct', titre: 'Acheter directement à Microsoft',
    points: ["Douze mois d'activité comme revendeur indirect.", 'Au moins 1 million USD de revenu CSP sur douze mois.', 'Au moins une désignation Solutions Partner.', 'Savoir vendre, facturer et dépanner seul ses clients.'],
    regle: verifie('Microsoft Learn, programme Fournisseur de solutions cloud', 'partner-center/enroll/csp-overview'),
  },
  {
    id: 'designation', titre: 'Obtenir une désignation Azure',
    points: ['70 points sur 100, avec au moins un point dans chaque critère.', 'Chaque client gagné en un an rapporte 10 points, jusqu’à 30.', 'Un client compte à partir de 500 USD de consommation par mois si au moins 80 % de vos clients sont des PME, sinon 1 000 USD.', 'Une personne certifiée AZ-104, puis une AZ-305, ouvrent les points de compétence dans le parcours PME.', "Une certification retirée compte encore un an après son retrait, si elle a été obtenue avant."],
    regle: verifie('Microsoft Learn, désignations Azure', 'partner-center/membership/solutions-partner-azure'),
  },
  {
    id: 'specialisation', titre: 'Aller plus loin avec une spécialisation',
    points: ['Elle se demande après une désignation.', 'Elle prouve une expertise précise, par exemple Azure Virtual Desktop ou la migration de serveurs et de bases.', 'Un audit peut être demandé.'],
    regle: verifie('Microsoft Learn, spécialisations', 'partner-center/membership/specializations'),
  },
  { id: 'paiement', titre: 'Recevoir les incentives', points: [REGLES.incentive.texte, "Avant le premier paiement : s'inscrire au programme, puis renseigner la banque et le profil fiscal dans Partner Center."], regle: verifie('Microsoft Learn, bien démarrer avec les incentives', 'partner-center/incentives/incentives-get-started-intro') },
  { id: 'taux', titre: 'Connaître les taux de cette année', points: [REGLES.tauxIncentives.texte], regle: REGLES.tauxIncentives },
  {
    id: 'packs', titre: "S'équiper avec un pack d'avantages",
    points: ['Quatre packs payants : Launch, Success Core, Success Advanced et Success Expanded.', 'Ils contiennent des licences Microsoft 365, des crédits Azure et, à partir de Core, du conseil avant-vente.', 'Ils donnent accès à la version Pro du Partner Marketing Center.', 'Le prix se lit dans Partner Center.'],
    regle: verifie('Microsoft Learn, avantages par programme', 'partner-center/benefits/benefits-at-a-glance'),
  },
  {
    id: 'acces', titre: "Accéder à l'environnement d'un client",
    points: ["L'accès se demande au client, pour des droits précis et une durée limitée. Microsoft l'appelle GDAP.", 'Le client doit donner son accord.', "Demandez le minimum utile, et retirez l'accès en fin de mission."],
    regle: verifie("Microsoft Learn, privilèges d'administrateur délégué", 'partner-center/customers/gdap-introduction'),
  },
  {
    id: 'plan', titre: 'Ouvrir Azure à un nouveau client',
    points: ["Le client accepte le contrat client Microsoft, et vous l'attestez dans Partner Center.", 'Un seul « plan Azure » regroupe ensuite tous ses abonnements, au tarif à l’usage.'],
    regle: verifie('Microsoft Learn, plan Azure', 'partner-center/customers/azure-plan-lp'),
  },
  {
    id: 'examens', titre: 'Éviter un examen retiré',
    points: ['Retirés en 2026 : AZ-204, AZ-500, AZ-800, AZ-801, AI-102, AI-900 et DP-100.', 'AZ-400 est retiré le 1er février 2027 : ne le commencez pas maintenant.', "Les examens proposés plus bas ne figurent pas dans cette liste."],
    regle: verifie('Microsoft Learn, retraits des examens', 'credentials/support/retired-certification-exams'),
  },
  { id: 'fins', titre: 'Utiliser les fins de support', points: [REGLES.windows2016.texte, REGLES.sql2016.texte], regle: REGLES.windows2016 },
];

export const LIENS_OFFICIELS: readonly { nom: string; utile: string; lien: string }[] = [
  { nom: 'Calculateur de prix Azure', utile: 'Vérifier une estimation avant de la remettre au client', lien: 'https://azure.microsoft.com/fr-fr/pricing/calculator/' },
  { nom: 'Services gratuits', utile: 'Se former ou montrer une démonstration sans dépenser', lien: 'https://azure.microsoft.com/fr-fr/pricing/free-services/' },
  { nom: 'Offres de support Azure', utile: 'Comparer les délais de réponse de Microsoft', lien: 'https://azure.microsoft.com/fr-fr/support/plans/' },
  { nom: 'Carte des régions', utile: "Montrer où sont hébergées les données", lien: 'https://azure.microsoft.com/fr-fr/explore/global-infrastructure/geographies/' },
  { nom: 'Responsabilité partagée', utile: 'Expliquer ce qui revient à Microsoft, à vous et au client', lien: `${L}azure/security/fundamentals/shared-responsibility` },
  { nom: 'Cours Azure gratuits', utile: 'Suivre les cours Microsoft en français', lien: `${L}training/azure/` },
  { nom: "Examens blancs gratuits", utile: "S'entraîner avant de réserver un examen", lien: `${L}credentials/certifications/practice-assessments-for-microsoft-certifications` },
  { nom: "Méthode d'adoption du cloud", utile: "Suivre les étapes recommandées pour un projet complet", lien: `${L}azure/cloud-adoption-framework/overview` },
];
