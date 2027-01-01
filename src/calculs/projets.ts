import { PHASES, SUITES, defPhase } from '../contenus/phases';
import type { Modification } from '../donnees/depot';
import { poser } from '../donnees/depot';
import type { Action, Client, Projet } from '../donnees/modele';
import { plusJours } from './dates';

export const prochaineAction = (projetId: string, actions: Action[]): Action | undefined =>
  actions.filter((a) => a.projetId === projetId && a.statut === 'ouverte').sort((a, b) => a.date.localeCompare(b.date))[0];

export const pointsManquants = (p: Projet): string[] => defPhase(p.phase).points.filter(([cle]) => !p.points.includes(cle)).map(([, l]) => l);

export const enRetard = (p: Projet, actions: Action[], auj: string): boolean =>
  p.statut === 'ouvert' && ((p.echeance !== undefined && p.echeance < auj) || actions.some((a) => a.projetId === p.id && a.statut === 'ouverte' && a.date < auj));

/** Fait avancer un projet d'une phase. Une raison est exigée s'il manque un point obligatoire. */
export function avancer(p: Projet, client: Client, auj: string, nouvelId: () => string, raison = ''): Modification[] {
  if (p.statut !== 'ouvert') throw new Error("Ce projet n'est plus ouvert.");
  const motif = raison.trim();
  if (pointsManquants(p).length && !motif) throw new Error('Indiquez la raison pour passer outre.');
  const i = PHASES.findIndex((x) => x.id === p.phase);
  const suivante = PHASES[i + 1];
  const passage = { le: auj, ...(motif && { raison: motif }) };
  if (suivante) {
    return [poser('projets', {
      ...p, phase: suivante.id, passages: [...p.passages, { vers: suivante.nom, ...passage }],
      ...(suivante.id === 'après-vente' && { signeLe: p.signeLe ?? auj }),
    })];
  }
  // Passage en contrat : le contrat rejoint le revenu du client et les revues sont planifiées.
  const r: Modification[] = [poser('projets', { ...p, statut: 'en contrat', livreLe: auj, passages: [...p.passages, { vers: 'Contrat', ...passage }] })];
  if (p.contrat) r.push(poser('clients', { ...client, contrat: { valeur: (client.contrat?.valeur ?? 0) + p.contrat.valeur, origine: p.contrat.origine, le: auj } }));
  for (const s of SUITES) {
    r.push(poser('actions', { id: nouvelId(), revendeurId: p.revendeurId, projetId: p.id, service: s.service, titre: s.titre, date: plusJours(auj, s.jours), statut: 'ouverte', resultat: s.resultat }));
  }
  return r;
}

export function reculer(p: Projet, auj: string): Modification[] {
  const avant = PHASES[PHASES.findIndex((x) => x.id === p.phase) - 1];
  if (!avant || p.statut !== 'ouvert') return [];
  return [poser('projets', { ...p, phase: avant.id, signeLe: avant.id === 'vente' ? undefined : p.signeLe, passages: [...p.passages, { vers: avant.nom, le: auj, raison: 'Retour en arrière' }] })];
}
