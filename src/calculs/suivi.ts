import { nomOffre, OFFRES } from '../contenus/offres';
import { defPhase } from '../contenus/phases';
import type { Dossier, Projet } from '../donnees/modele';
import { joursEntre } from './dates';
import { enRetard, prochaineAction } from './projets';
import { revenuProjet } from './revenu';

export interface LigneSuivi { projet: Projet; client: string; offre: string; phase: string; responsable?: string; faits: number; points: number; echeance?: string; action?: { titre: string; date: string }; retard: boolean; joursRetard: number; mensuel?: number }

/** Projets ouverts, les plus en retard d'abord, puis par échéance. */
export function suivi(d: Dossier, auj: string): LigneSuivi[] {
  return d.projets.filter((p) => p.statut === 'ouvert').map((p): LigneSuivi => {
    const ph = defPhase(p.phase), a = prochaineAction(p.id, d.actions), dates = [p.echeance, a?.date].filter((x): x is string => x !== undefined && x < auj).sort();
    return {
      projet: p, client: d.clients.find((c) => c.id === p.clientId)?.nom ?? '', offre: nomOffre(p.offre), phase: ph.nom, responsable: d.revendeur.equipe.find((m) => m.id === p.responsableId)?.nom,
      faits: ph.points.filter(([cle]) => p.points.includes(cle)).length, points: ph.points.length, echeance: p.echeance, action: a && { titre: a.titre, date: a.date },
      retard: enRetard(p, d.actions, auj), joursRetard: dates[0] ? joursEntre(dates[0], auj) : 0, mensuel: revenuProjet(p),
    };
  }).sort((x, y) => y.joursRetard - x.joursRetard || (x.echeance ?? '9999').localeCompare(y.echeance ?? '9999') || x.client.localeCompare(y.client));
}

export interface Charge { nom?: string; projets: number; /** Jours de livraison de repère, pour les projets signés. */ jours: number; /** Jours à venir si les projets non signés aboutissent. */ joursPossibles: number; actions: number; retards: number }
/** Charge par personne. Les jours viennent des repères des offres : ce sont des estimations. */
export function charges(d: Dossier, auj: string): Charge[] {
  const ouverts = d.projets.filter((p) => p.statut === 'ouvert'), perdus = new Set(d.projets.filter((p) => p.statut === 'perdu').map((p) => p.id));
  const de = (id: string | undefined, nom?: string): Charge => {
    const siens = ouverts.filter((p) => p.responsableId === id), actions = d.actions.filter((a) => a.responsableId === id && a.statut === 'ouverte' && !(a.projetId && perdus.has(a.projetId)));
    const jours = (signe: boolean) => siens.filter((p) => (p.phase === 'après-vente') === signe).reduce((s, p) => s + (OFFRES.find((o) => o.id === p.offre)?.jours ?? 0), 0);
    return { nom, projets: siens.length, jours: jours(true), joursPossibles: jours(false), actions: actions.length, retards: actions.filter((a) => a.date < auj).length };
  };
  const sans = de(undefined);
  return [...d.revendeur.equipe.map((m) => de(m.id, m.nom)).sort((a, b) => b.jours + b.joursPossibles - a.jours - a.joursPossibles || b.actions - a.actions), ...(sans.projets || sans.actions ? [sans] : [])];
}
