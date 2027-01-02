import { CHECKLISTS } from '../contenus/checklists';
import { estIdOffre } from '../contenus/fiches';
import { PARCOURS, moduleDe, type Module } from '../contenus/parcours';
import { poser, type Modification } from '../donnees/depot';
import type { Dossier, Progression, Projet, Role } from '../donnees/modele';

export interface EtatModule { module: Module; fait?: Progression }
export interface EtatParcours { modules: EtatModule[]; faits: number; suivant?: Module }
export function etatParcours(d: Dossier, role: Role): EtatParcours {
  const modules = PARCOURS[role].flatMap((id): EtatModule[] => { const m = moduleDe(id); return m ? [{ module: m, fait: d.progressions.find((p) => p.module === id) }] : []; });
  return { modules, faits: modules.filter((m) => m.fait).length, suivant: modules.find((m) => !m.fait)?.module };
}

/** Projets proposés pour un exercice : ceux des offres conseillées d'abord, puis les projets ouverts. */
export function projetsPourExercice(d: Dossier, m: Module): Projet[] {
  const rang = (p: Projet) => (m.exercice.offres?.some((o) => o === p.offre) ? 0 : 2) + (p.statut === 'ouvert' ? 0 : 1);
  return d.projets.filter((p) => p.statut !== 'perdu').sort((a, b) => rang(a) - rang(b));
}

/** Points cochés sur la checklist du projet. Rien si l'offre n'en a pas. */
export function avancementChecklist(p: Projet): { faits: number; total: number } | undefined {
  if (!estIdOffre(p.offre)) return undefined;
  const l = CHECKLISTS[p.offre];
  return { faits: l.filter(([cle]) => p.checklist?.includes(cle)).length, total: l.length };
}

/** Avant de supprimer des projets : les exercices faits dessus sont gardés, sans lien. */
export const detacher = (d: Dossier, projets: string[]): Modification[] =>
  d.progressions.filter((x) => x.projetId && projets.includes(x.projetId)).map((x) => poser('progressions', { ...x, projetId: undefined }));
