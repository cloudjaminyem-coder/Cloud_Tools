import type { Role, Service } from '../donnees/modele';

export type Sujet = 'objectifs' | 'consommation' | 'echeances' | 'marge';
export const SERVICES = [['direction', 'Direction'], ['commerce', 'Commerce'], ['marketing', 'Marketing'], ['technique', 'Technique']] as const satisfies readonly (readonly [Service, string])[];

/** Le rôle ordonne l'accueil. Il ne bloque aucun accès. */
export const ROLES_DEF: Record<Role, { nom: string; aide: string; service: Service; sujets: Sujet[] }> = {
  dirigeant: { nom: 'Dirigeant', aide: 'Avance, retard et décisions', service: 'direction', sujets: ['objectifs', 'consommation', 'marge', 'echeances'] },
  commercial: { nom: 'Commercial', aide: 'Projets et rendez-vous', service: 'commerce', sujets: ['consommation', 'echeances', 'objectifs', 'marge'] },
  technique: { nom: 'Avant-vente ou technicien', aide: 'Livraisons et certifications', service: 'technique', sujets: ['echeances', 'objectifs', 'consommation', 'marge'] },
  marketing: { nom: 'Marketing', aide: 'Campagnes et leads', service: 'marketing', sujets: ['objectifs', 'echeances', 'consommation', 'marge'] },
  distributeur: { nom: 'Commercial terrain du distributeur', aide: 'Diagnostic et plan de plusieurs revendeurs', service: 'direction', sujets: ['consommation', 'objectifs', 'echeances', 'marge'] },
};
