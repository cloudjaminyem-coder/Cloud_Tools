export const FORMATS: readonly (readonly [string, string])[] = [
  ['email', 'E-mail, puis appel'], ['webinaire', 'Webinaire de 30 minutes'], ['linkedin', 'Publications LinkedIn'], ['atelier', 'Atelier pour dix clients'],
  ['microsoft', 'Campagne fournie par Microsoft'], ['cas', 'Cas client publié'], ['distributeur', 'Petit-déjeuner avec le distributeur'], ['salon', 'Salon ou événement local'],
];

/** Une année type : mois après le départ, rang de l'offre prioritaire, format. Repris de la v0. */
export const ANNEE_TYPE: readonly (readonly [number, number, string])[] = [[1, 0, 'email'], [3, 0, 'webinaire'], [4, 1, 'linkedin'], [6, 1, 'atelier'], [7, 2, 'microsoft'], [9, 0, 'cas'], [10, 3, 'distributeur']];

export const MODELES_COURRIEL = [['premier', 'Premier contact'], ['relance', 'Relance'], ['invitation', 'Invitation à un webinaire']] as const;
export type ModeleCourriel = (typeof MODELES_COURRIEL)[number][0];

export interface OutilEditeur { nom: string; role: string; acces: string; lien?: string; consulteLe?: string }
/** Pages lues par un moteur de recherche, pas ouvertes directement : accès à confirmer. */
export const OUTILS_EDITEURS: readonly OutilEditeur[] = [
  { nom: 'Partner Marketing Center', role: 'Campagnes Microsoft prêtes à télécharger.', acces: "La bibliothèque est ouverte aux partenaires. La version Pro, qui adapte et traduit les campagnes, demande un pack d'avantages, une désignation ou un programme Microsoft.", lien: 'https://partner.microsoft.com/en-us/marketing-center/faq', consulteLe: '2027-01-02' },
  { nom: "Packs d'avantages partenaire", role: 'Licences et crédits Azure pour se former et faire des démonstrations.', acces: 'Achat annuel. Tarif et contenu dans Partner Center.', lien: 'https://learn.microsoft.com/en-us/partner-center/benefits/benefits-at-a-glance', consulteLe: '2027-01-01' },
  { nom: 'Votre distributeur', role: 'Avant-vente, webinaires, formations et fonds marketing, selon ses programmes.', acces: 'À demander à votre commercial terrain.' },
];
