import { nomOffre } from '../contenus/offres';
import type { Dossier } from '../donnees/modele';

export interface Resultat { type: 'client' | 'projet' | 'action' | 'echeance' | 'campagne' | 'estimation' | 'audit' | 'page'; id: string; titre: string; detail: string }
const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Tous les mots tapés doivent être présents, sans tenir compte des accents. */
export function rechercher(d: Dossier, demande: string, pages: Resultat[]): Resultat[] {
  const mots = normal(demande).split(/\s+/).filter(Boolean);
  if (!mots.length) return [];
  const client = new Map(d.clients.map((c) => [c.id, c.nom]));
  const projet = new Map(d.projets.map((p) => [p.id, `${nomOffre(p.offre)}, ${client.get(p.clientId) ?? ''}`]));
  const tout: Resultat[] = [
    ...d.clients.map((c): Resultat => ({ type: 'client', id: c.id, titre: c.nom, detail: 'Client' })),
    ...d.projets.map((p): Resultat => ({ type: 'projet', id: p.id, titre: projet.get(p.id) ?? '', detail: p.statut === 'ouvert' ? `Projet en ${p.phase}` : `Projet ${p.statut}` })),
    ...d.actions.map((a): Resultat => ({ type: 'action', id: a.id, titre: a.titre, detail: `Action ${a.statut}${a.projetId ? `, ${projet.get(a.projetId) ?? ''}` : ''}` })),
    ...d.echeances.map((e): Resultat => ({ type: 'echeance', id: e.id, titre: e.titre, detail: `Échéance ${e.type}` })),
    ...d.campagnes.map((c): Resultat => ({ type: 'campagne', id: c.id, titre: c.titre, detail: c.faite ? 'Campagne terminée' : 'Campagne prévue' })),
    ...d.estimations.map((e): Resultat => ({ type: 'estimation', id: e.id, titre: e.nom, detail: `Estimation Azure${e.projetId ? `, ${projet.get(e.projetId) ?? ''}` : ''}` })),
    ...d.audits.map((a): Resultat => ({ type: 'audit', id: a.id, titre: `Audit de coûts, ${client.get(a.clientId) ?? ''}`, detail: 'Audit' })),
    ...pages,
  ];
  return tout.filter((r) => { const t = normal(`${r.titre} ${r.detail}`); return mots.every((m) => t.includes(m)); }).slice(0, 30);
}
