import type { Client, Dossier, Projet } from '../donnees/modele';
import { OFFRES } from '../contenus/offres';
import { plusMois } from './dates';

/** Au-delà de deux mois d'écart avec le dernier relevé, un chiffre client n'est plus utilisé. */
const ANCIENNETE_MAX = 2;
export const SEUIL_BAISSE = 20;

export interface LigneClient { client: Client; montant?: number; mois?: string; evolution?: number; baisse: boolean }
export interface Revenu {
  /** Absent tant que la consommation Azure n'est pas connue. */
  total?: number;
  azure?: number;
  contrats: number;
  source: 'clients' | 'diagnostic' | 'aucune';
  mois?: string;
  lignes: LigneClient[];
  aCompleter: Client[];
  plusAnciens: Client[];
}

export function revenu(d: Dossier): Revenu {
  const contrats = d.clients.reduce((s, c) => s + (c.contrat?.valeur ?? 0), 0);
  const mois = d.consommations.reduce<string | undefined>((m, c) => (!m || c.mois > m ? c.mois : m), undefined);
  if (!mois) {
    const declare = d.revendeur.diagnostic.acr;
    const azure = typeof declare === 'number' ? declare : undefined;
    return { contrats, azure, total: azure === undefined ? undefined : azure + contrats, source: azure === undefined ? 'aucune' : 'diagnostic', lignes: [], aCompleter: [], plusAnciens: [] };
  }
  const limite = plusMois(mois, -ANCIENNETE_MAX);
  const lignes = d.clients.map((client): LigneClient => {
    const siennes = d.consommations.filter((c) => c.clientId === client.id && c.mois >= limite).sort((a, b) => b.mois.localeCompare(a.mois));
    const derniere = siennes[0];
    if (!derniere) return { client, baisse: false };
    const avant = d.consommations.find((c) => c.clientId === client.id && c.mois === plusMois(derniere.mois, -1))?.montant.valeur;
    const evolution = avant && avant > 0 ? ((derniere.montant.valeur - avant) / avant) * 100 : undefined;
    return { client, montant: derniere.montant.valeur, mois: derniere.mois, evolution, baisse: evolution !== undefined && evolution < -SEUIL_BAISSE };
  }).sort((a, b) => (b.montant ?? -Infinity) - (a.montant ?? -Infinity) || a.client.nom.localeCompare(b.client.nom));
  const azure = lignes.reduce((s, l) => s + (l.montant ?? 0), 0);
  return {
    azure, contrats, total: azure + contrats, source: 'clients', mois, lignes,
    aCompleter: lignes.filter((l) => l.montant === undefined).map((l) => l.client),
    plusAnciens: lignes.filter((l) => l.mois && l.mois !== mois).map((l) => l.client),
  };
}

/** Totaux saisis ou importés mois par mois. Un mois sans donnée reste vide. */
export function historique(d: Dossier, nombre = 12): { mois: string; total?: number; clients: number }[] {
  const dernier = revenu(d).mois;
  if (!dernier) return [];
  return Array.from({ length: nombre }, (_, i) => {
    const mois = plusMois(dernier, i - nombre + 1);
    const l = d.consommations.filter((c) => c.mois === mois);
    return { mois, clients: l.length, total: l.length ? l.reduce((s, c) => s + c.montant.valeur, 0) : undefined };
  });
}

/** Évolution sur un mois, en comparant seulement les clients connus aux deux dates. */
export function evolutionMensuelle(d: Dossier): number | undefined {
  const mois = revenu(d).mois;
  if (!mois) return undefined;
  const avant = new Map(d.consommations.filter((c) => c.mois === plusMois(mois, -1)).map((c) => [c.clientId, c.montant.valeur]));
  let a = 0, b = 0;
  for (const c of d.consommations) {
    const v = c.mois === mois ? avant.get(c.clientId) : undefined;
    if (v !== undefined) { a += v; b += c.montant.valeur; }
  }
  return a > 0 ? ((b - a) / a) * 100 : undefined;
}

/** Revenu mensuel récurrent attendu d'un projet : consommation Azure et contrat managé. */
export const revenuProjet = (p: Projet): number | undefined =>
  p.consommation || p.contrat ? (p.consommation?.valeur ?? 0) + (p.contrat?.valeur ?? 0) : undefined;

export interface Ecart {
  manque: number;
  /** Nombre de projets à signer pour combler l'écart. */
  projets: number;
  moyenne: number;
  /** « vos projets » ou « repère » quand aucun projet n'est chiffré. */
  base: 'projets' | 'repère';
  nombreBase: number;
  enCours: number;
  enCoursMontant: number;
}

export function ecart(d: Dossier, total = revenu(d).total): Ecart | undefined {
  const cible = d.revendeur.objectifs.revenu;
  if (cible === undefined || total === undefined) return undefined;
  const montants = d.projets.filter((p) => p.statut !== 'perdu').map(revenuProjet).filter((m): m is number => m !== undefined && m > 0);
  const reperes = OFFRES.map((o) => o.acr + o.svc);
  const base = montants.length ? montants : reperes;
  const moyenne = base.reduce((s, m) => s + m, 0) / base.length;
  const ouverts = d.projets.filter((p) => p.statut === 'ouvert');
  const manque = Math.max(0, cible - total);
  return {
    manque, moyenne, projets: Math.ceil(manque / moyenne), base: montants.length ? 'projets' : 'repère', nombreBase: montants.length,
    enCours: ouverts.length, enCoursMontant: ouverts.reduce((s, p) => s + (revenuProjet(p) ?? 0), 0),
  };
}
