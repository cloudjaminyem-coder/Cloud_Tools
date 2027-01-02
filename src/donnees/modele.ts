import { z } from 'zod';

// Sans génération de code à la volée : la politique de sécurité du site l'interdit.
z.config({ jitless: true });

/** Version du format des données. À augmenter avec une migration dans migrations.ts. */
export const VERSION = 4;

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
  /** Remise obtenue sur le prix public Azure, en %, par grossiste. Saisie une fois, reprise dans les estimations. */
  remises: z.record(z.string(), z.number()).optional(),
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
  /** Points Azure cochés, voir contenus/checklists.ts. */
  checklist: z.array(texte).optional(),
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

const quantite = z.number().int().min(1).max(1000);
export const sServeur = z.object({
  id, nom: texte, nombre: quantite, environnement: z.enum(['production', 'test']),
  vcpu: z.number().positive(), memoire: z.number().positive(), disqueSysteme: z.number().positive(), disqueDonnees: z.number().positive().optional(),
  systeme: z.enum(['windows', 'linux']), sql: z.boolean(),
  heures: z.number().min(0).max(730),
  /** « légère » : processeur peu sollicité, avec des pointes courtes. */
  charge: z.enum(['soutenue', 'légère']),
  /** « incertain » : aucun engagement avant 30 jours d'observation. */
  usage: z.enum(['stable', 'évolutif', 'incertain']),
  /** Taille Azure imposée. Absente, elle est choisie selon le processeur et la mémoire. */
  taille: texte.optional(),
});
export const sEstimation = z.object({
  id, revendeurId: id, nom: texte, projetId: id.optional(), creeLe: jour, serveurs: z.array(sServeur).max(200),
  licenceWindows: z.boolean(), licenceSql: z.boolean(),
  sauvegarde: z.object({ active: z.boolean(), volume: z.number().optional() }),
  reseau: z.object({ sortie: z.number(), ip: z.number(), vpn: z.boolean(), pareFeu: z.boolean(), bastion: z.boolean() }),
  securite: z.object({ defender: z.enum(['aucun', 'p1', 'p2']), journaux: z.number() }),
  /** En % du prix public : ce que le revendeur ajoute pour son client. */
  majoration: z.number(), grossiste: texte, contrat: z.number().optional(),
  version: z.enum(['économique', 'recommandée', 'haute disponibilité']),
});
export const sConstat = z.object({
  id, type: z.enum(['disque', 'ip', 'snapshot', 'machine', 'réservation']), ressource: texte, quantite,
  disque: z.enum(['premium', 'standard']).optional(), go: z.number().optional(),
  tailleActuelle: texte.optional(), tailleVisee: texte.optional(), systeme: z.enum(['windows', 'linux']).optional(),
  cout: z.number().optional(), usage: z.number().optional(),
  /** Montant mensuel lu sur la facture. Il remplace le calcul. */
  economie: z.number().optional(), fait: z.boolean(),
});
export const sAudit = z.object({ id, revendeurId: id, clientId: id, le: jour, constats: z.array(sConstat).max(1000) });
/** Module de formation terminé, avec la réponse à l'exercice. Identifiant : « revendeur|module ». */
export const sProgression = z.object({ id, revendeurId: id, module: texte, le: jour, projetId: id.optional(), reponse: texte });

export const sDonnees = z.object({
  revendeurs: z.array(sRevendeur), clients: z.array(sClient), consommations: z.array(sConsommation), projets: z.array(sProjet),
  achatsVentes: z.array(sAchatVente), echeances: z.array(sEcheance), actions: z.array(sAction),
  campagnes: z.array(sCampagne), estimations: z.array(sEstimation), audits: z.array(sAudit), progressions: z.array(sProgression),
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
export type Serveur = z.infer<typeof sServeur>;
export type Estimation = z.infer<typeof sEstimation>;
export type IdVersion = Estimation['version'];
export type Constat = z.infer<typeof sConstat>;
export type Audit = z.infer<typeof sAudit>;
export type Progression = z.infer<typeof sProgression>;
export type Donnees = z.infer<typeof sDonnees>;
export type Collection = keyof Donnees;

export const COLLECTIONS: Collection[] = ['revendeurs', 'clients', 'consommations', 'projets', 'achatsVentes', 'echeances', 'actions', 'campagnes', 'estimations', 'audits', 'progressions'];

export const donneesVides = (): Donnees => ({ revendeurs: [], clients: [], consommations: [], projets: [], achatsVentes: [], echeances: [], actions: [], campagnes: [], estimations: [], audits: [], progressions: [] });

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
    estimations: garder(d.estimations), audits: garder(d.audits), progressions: garder(d.progressions),
  };
}
