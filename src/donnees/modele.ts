import { z } from 'zod';

// Sans génération de code à la volée : la politique de sécurité du site l'interdit.
z.config({ jitless: true });

/** Version du format des données. À augmenter avec une migration dans migrations.ts. */
export const VERSION = 2;

const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const mois = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const id = z.string().min(1).max(200);
const texte = z.string().max(5000);

export const sOrigine = z.enum(['saisi', 'importé', 'estimé', 'officiel']);
export const sChiffre = z.object({ valeur: z.number(), origine: sOrigine, le: jour });
export const sService = z.enum(['direction', 'commerce', 'marketing', 'technique']);
export const sPhase = z.enum(['avant-vente', 'vente', 'après-vente']);
const reponse = z.union([z.string().max(500), z.number(), z.array(z.string().max(100)).max(50)]);

export const sRevendeur = z.object({
  id, nom: texte, fictif: z.boolean(), creeLe: jour,
  diagnostic: z.record(z.string(), reponse),
  objectifs: z.object({
    revenu: z.number().optional(), echeance: jour.optional(),
    signatures: z.number().optional(), leads: z.number().optional(), livraisons: z.number().optional(),
    /** Hors campagnes : les leads d'une campagne se notent sur la campagne. */
    leadsObtenus: z.number().optional(),
  }),
  equipe: z.array(z.object({ id, nom: texte, service: sService })),
  voirMarges: z.boolean(),
});
export const sClient = z.object({ id, revendeurId: id, nom: texte, secteur: texte, grossiste: texte, contrat: sChiffre.optional() });
export const sConsommation = z.object({ id, revendeurId: id, clientId: id, mois, montant: sChiffre });
export const sProjet = z.object({
  id, revendeurId: id, clientId: id, offre: texte, phase: sPhase,
  statut: z.enum(['ouvert', 'en contrat', 'perdu']),
  points: z.array(texte),
  passages: z.array(z.object({ vers: texte, le: jour, raison: texte.optional() })),
  consommation: sChiffre.optional(), contrat: sChiffre.optional(), forfait: sChiffre.optional(),
  responsableId: id.optional(), echeance: jour.optional(), risques: texte,
  motifPerte: texte.optional(), creeLe: jour, signeLe: jour.optional(), livreLe: jour.optional(),
});
export const sAchatVente = z.object({ id, revendeurId: id, mois, grossiste: texte, achat: sChiffre.optional(), vente: sChiffre.optional() });
export const sEcheance = z.object({
  id, revendeurId: id, type: z.enum(['certification', 'incentive', 'projet']), titre: texte, date: jour,
  aConfirmer: z.boolean(), fait: z.boolean(), note: texte,
});
export const sAction = z.object({
  id, revendeurId: id, projetId: id.optional(), service: sService, titre: texte, responsableId: id.optional(),
  date: jour, statut: z.enum(['ouverte', 'faite']), resultat: texte, faiteLe: jour.optional(),
});
export const sCampagne = z.object({
  id, revendeurId: id, titre: texte, offre: texte, format: texte, date: jour, faite: z.boolean(), note: texte,
  cible: z.number().optional(), leads: z.number().optional(), rendezVous: z.number().optional(),
});

export const sDonnees = z.object({
  revendeurs: z.array(sRevendeur), clients: z.array(sClient), consommations: z.array(sConsommation), projets: z.array(sProjet),
  achatsVentes: z.array(sAchatVente), echeances: z.array(sEcheance), actions: z.array(sAction),
  campagnes: z.array(sCampagne),
});

export type Origine = z.infer<typeof sOrigine>;
export type Chiffre = z.infer<typeof sChiffre>;
export type Service = z.infer<typeof sService>;
export type Phase = z.infer<typeof sPhase>;
export type Reponse = z.infer<typeof reponse>;
export type Diagnostic = Record<string, Reponse>;
export type Revendeur = z.infer<typeof sRevendeur>;
export type Client = z.infer<typeof sClient>;
export type Consommation = z.infer<typeof sConsommation>;
export type Projet = z.infer<typeof sProjet>;
export type AchatVente = z.infer<typeof sAchatVente>;
export type Echeance = z.infer<typeof sEcheance>;
export type Action = z.infer<typeof sAction>;
export type Campagne = z.infer<typeof sCampagne>;
export type Donnees = z.infer<typeof sDonnees>;
export type Collection = keyof Donnees;

export const COLLECTIONS: Collection[] = ['revendeurs', 'clients', 'consommations', 'projets', 'achatsVentes', 'echeances', 'actions', 'campagnes'];

export const donneesVides = (): Donnees => ({ revendeurs: [], clients: [], consommations: [], projets: [], achatsVentes: [], echeances: [], actions: [], campagnes: [] });

export const ROLES = ['dirigeant', 'commercial', 'technique', 'marketing', 'distributeur'] as const;
export const sReglages = z.object({
  role: z.enum(ROLES).optional(),
  theme: z.enum(['auto', 'clair', 'sombre']),
  revendeurId: z.string().optional(),
  modeRdv: z.boolean(),
  derniereSauvegarde: jour.optional(),
  modifieDepuis: jour.optional(),
});
export type Role = (typeof ROLES)[number];
export type Reglages = z.infer<typeof sReglages>;
export const reglagesInitiaux: Reglages = { theme: 'auto', modeRdv: false };

/** Les données d'un seul revendeur : la forme que reçoivent tous les calculs. */
export interface Dossier extends Omit<Donnees, 'revendeurs'> { revendeur: Revendeur }

export function dossierDe(d: Donnees, revendeurId: string | undefined): Dossier | undefined {
  const revendeur = d.revendeurs.find((r) => r.id === revendeurId);
  if (!revendeur) return undefined;
  const garder = <T extends { revendeurId: string }>(l: T[]): T[] => l.filter((x) => x.revendeurId === revendeur.id);
  return {
    revendeur, clients: garder(d.clients), consommations: garder(d.consommations), projets: garder(d.projets),
    achatsVentes: garder(d.achatsVentes), echeances: garder(d.echeances), actions: garder(d.actions), campagnes: garder(d.campagnes),
  };
}
