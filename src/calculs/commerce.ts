import type { Client, Dossier } from '../donnees/modele';
import { OFFRES } from '../contenus/offres';
import { moisDe, plusJours, plusMois } from './dates';
import { hypotheses, reponses } from './diagnostic';
import { objectifs } from './objectifs';

/** Hypothèses de conversion de la v0, quand le diagnostic n'est pas complet. */
const TAUX = { rdv: 35, signature: 25 } as const;
export interface Rythme { cible: number; origine: 'objectif' | 'diagnostic'; signes: number; reste: number; rendezVous: number; leads: number; mois: number; parMois: number; fin: string; tauxRdv: number; tauxSignature: number }

/** Rendez-vous à tenir chaque mois d'ici la fin de l'exercice, pour signer ce qui manque. */
export function rythme(d: Dossier, auj: string): Rythme | undefined {
  const { depuis, lignes } = objectifs(d, auj), l = lignes.find((x) => x.cle === 'signatures'), h = hypotheses(reponses(d).valeurs);
  const cible = l?.cible ?? l?.propose;
  if (cible === undefined) return undefined;
  // Un taux saisi compte même si le reste du diagnostic est incomplet.
  const saisi = (k: string) => { const v = d.revendeur.diagnostic[k]; return typeof v === 'number' && v > 0 ? v : undefined; };
  const tauxRdv = saisi('h_tRdv') ?? h?.tRdv ?? TAUX.rdv, tauxSignature = saisi('h_tSign') ?? h?.tSign ?? TAUX.signature, signes = l?.realise ?? 0, reste = Math.max(0, Math.ceil(cible - signes));
  const suivant = plusMois(moisDe(depuis), 12), rendezVous = Math.ceil(reste / (tauxSignature / 100));
  const numero = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5));
  const mois = Math.max(1, numero(suivant) - numero(moisDe(auj)));
  return { cible, origine: l?.cible === undefined ? 'diagnostic' : 'objectif', signes, reste, rendezVous, leads: Math.ceil(rendezVous / (tauxRdv / 100)), mois, parMois: Math.ceil(rendezVous / mois), fin: plusJours(`${suivant}-01`, -1), tauxRdv, tauxSignature };
}

/** Clients d'un secteur visé par l'offre, qui n'ont pas déjà ce projet, en cours ou en contrat. */
export function clientsAAppeler(d: Dossier, offre: string): Client[] {
  const o = OFFRES.find((x) => x.id === offre);
  return d.clients.filter((c) => o?.sect.includes(c.secteur) && !d.projets.some((p) => p.clientId === c.id && p.offre === offre && p.statut !== 'perdu')).sort((a, b) => a.nom.localeCompare(b.nom));
}
