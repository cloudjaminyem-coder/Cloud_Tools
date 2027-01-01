import { CERTIFICATIONS } from './certifications';
import { EDITEURS, METIERS, SECTEURS, TYPES_PROJETS } from './listes';

type Options = readonly (readonly [string, string])[];
export type ChampDiag = { cle: string; nom: string; aide?: string; groupe?: string } & (
  | { type: 'nombre'; unite?: string; max?: number }
  | { type: 'choix' | 'multiple'; options: Options }
  | { type: 'mois' }
);
export interface Etape { id: string; nom: string; champs: ChampDiag[] }

export const ETAPES: readonly Etape[] = [
  { id: 'entreprise', nom: 'Entreprise', champs: [
    { cle: 'metier', nom: 'Cœur de métier', type: 'choix', options: METIERS },
    { cle: 'activites', nom: 'Autres activités', type: 'multiple', options: METIERS },
    { cle: 'ca', nom: "Chiffre d'affaires annuel", type: 'nombre', unite: '€' },
    { cle: 'effectif', nom: 'Effectif total', type: 'nombre', unite: 'personnes' },
    { cle: 'clients', nom: 'Clients actifs', type: 'nombre', aide: 'Tous vos clients, avec ou sans Azure.' },
    { cle: 'rec', nom: "Part du chiffre d'affaires facturée en abonnement", type: 'nombre', unite: '%', max: 100 },
    { cle: 'pme', nom: 'Part de PME parmi les clients', type: 'choix', options: [['1', '80 % ou plus'], ['0', 'Moins de 80 %']], aide: 'Ce seuil change les certifications conseillées.' },
    { cle: 'secteurs', nom: 'Secteurs des clients', type: 'multiple', options: SECTEURS },
  ] },
  { id: 'trajectoire', nom: 'Trajectoire', champs: [
    { cle: 'exo', nom: "Début de l'année fiscale", type: 'mois', aide: 'Seul le mois compte. Les résultats repartent de zéro à cette date.' },
    { cle: 'cible', nom: "Chiffre d'affaires annuel visé", type: 'nombre', unite: '€' },
    { cle: 'budget', nom: 'Budget annuel pour développer Azure', type: 'nombre', unite: '€', aide: 'Formation, marketing et recrutement compris.' },
    { cle: 'pipe', nom: 'Affaires Azure en cours', type: 'nombre', unite: 'projets' },
    { cle: 'offre', nom: 'Offre Azure au catalogue', type: 'choix', options: [['0', 'Aucune, tout est sur devis'], ['1', 'En préparation'], ['2', 'Oui, avec un prix affiché']] },
  ] },
  { id: 'equipes', nom: 'Équipes', champs: [
    { cle: 'com', nom: 'Commerciaux', type: 'nombre', unite: 'personnes' },
    { cle: 'av', nom: 'Avant-vente', type: 'nombre', unite: 'personnes' },
    { cle: 'tech', nom: 'Techniciens et ingénieurs', type: 'nombre', unite: 'personnes' },
    { cle: 'mkt', nom: 'Marketing', type: 'nombre', unite: 'temps plein', aide: 'Pour un mi-temps, écrivez 0,5.' },
    { cle: 'support', nom: 'Support proposé aux clients', type: 'choix', options: [['0', 'À la demande'], ['1', 'Contrat, heures ouvrées'], ['2', 'Contrat avec astreinte']] },
    { cle: 'camp', nom: 'Campagnes marketing par an', type: 'nombre' },
    { cle: 'contacts', nom: 'Contacts joignables par e-mail', type: 'nombre', aide: 'Uniquement les contacts que vous avez le droit de solliciter.' },
    { cle: 'cas', nom: 'Cas clients publiés', type: 'nombre' },
  ] },
  { id: 'competences', nom: 'Compétences', champs: [
    ...CERTIFICATIONS.map((c): ChampDiag => ({ cle: `c_${c.id}`, nom: `${c.nom}, ${c.titre}`, type: 'nombre', groupe: 'Personnes certifiées' })),
    ...TYPES_PROJETS.map(([id, nom]): ChampDiag => ({ cle: `p_${id}`, nom, type: 'nombre', groupe: 'Projets livrés depuis trois ans' })),
  ] },
  { id: 'partenariats', nom: 'Partenariats', champs: [
    { cle: 'csp', nom: 'Statut de revendeur Microsoft (CSP)', type: 'choix', options: [['non', 'Pas encore revendeur CSP'], ['ind', 'Revendeur indirect, via un distributeur'], ['dir', 'Facturation directe avec Microsoft']], aide: "Le programme CSP permet de facturer Azure en abonnement à vos clients." },
    { cle: 'regle', nom: 'Compte partenaire en règle', type: 'choix', options: [['1', 'Oui, inscrit et double authentification active'], ['0', 'Non, ou je ne sais pas']] },
    { cle: 'desig', nom: 'Désignation Solutions Partner', type: 'choix', options: [['0', 'Aucune'], ['1', 'Une désignation Azure'], ['2', 'Une désignation hors Azure']] },
    { cle: 'pack', nom: "Pack d'avantages partenaire payant", type: 'choix', options: [['0', 'Non'], ['1', 'Oui']] },
    { cle: 'az', nom: "Clients Azure aujourd'hui", type: 'nombre' },
    { cle: 'az0', nom: 'Clients Azure il y a un an', type: 'nombre' },
    { cle: 'acr', nom: 'Consommation Azure ce mois-ci', type: 'nombre', unite: '€ par mois' },
    { cle: 'acr0', nom: 'Consommation Azure il y a un an', type: 'nombre', unite: '€ par mois' },
    { cle: 'services', nom: 'Services Azure différents utilisés', type: 'nombre', aide: 'Hors machines virtuelles.' },
    { cle: 'editeurs', nom: 'Autres partenariats', type: 'multiple', options: EDITEURS },
  ] },
  { id: 'dirigeant', nom: 'Dirigeant', champs: [
    { cle: 'style', nom: 'Ce qui le décrit le mieux', type: 'choix', options: [['batisseur', 'Bâtisseur : veut grandir vite'], ['gestion', 'Gestionnaire : veut des chiffres sûrs'], ['technicien', 'Technicien : veut un travail bien fait'], ['vendeur', 'Vendeur : veut signer']] },
    { cle: 'risque', nom: 'Appétit au risque', type: 'choix', options: [['1', 'Très prudent'], ['2', 'Prudent'], ['3', 'Équilibré'], ['4', 'Offensif'], ['5', 'Très offensif']] },
    { cle: 'temps', nom: 'Temps consacré au projet Azure', type: 'nombre', unite: 'jours par mois' },
    { cle: 'horizon', nom: 'Horizon personnel', type: 'choix', options: [['croissance', 'Croissance'], ['stabilite', 'Stabilité et rentabilité'], ['transmission', 'Transmission ou cession']] },
  ] },
];
export const nomChamp = (cle: string): string => ETAPES.flatMap((e) => e.champs).find((c) => c.cle === cle)?.nom ?? cle;
export const etapeDe = (cle: string): string => ETAPES.find((e) => e.champs.some((c) => c.cle === cle))?.id ?? 'entreprise';
