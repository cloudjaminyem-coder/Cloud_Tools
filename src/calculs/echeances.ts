import type { Dossier } from '../donnees/modele';
import { plusJours } from './dates';
import { nomOffre } from '../contenus/offres';
import { INCENTIVE } from '../contenus/regles';

export interface LigneEcheance { id: string; type: 'projet' | 'certification' | 'incentive' | 'campagne'; titre: string; date: string; aConfirmer: boolean; note: string; projetId?: string; campagneId?: string }

/** Toutes les échéances ouvertes, y compris celles portées par les projets, de la plus proche à la plus lointaine. */
export function echeancesOuvertes(d: Dossier): LigneEcheance[] {
  const nom = new Map(d.clients.map((c) => [c.id, c.nom]));
  return [
    ...d.echeances.filter((e) => !e.fait).map((e) => ({ id: e.id, type: e.type, titre: e.titre, date: e.date, aConfirmer: e.aConfirmer, note: e.note })),
    ...d.campagnes.filter((c) => !c.faite).map((c) => ({ id: c.id, campagneId: c.id, type: 'campagne' as const, titre: c.titre, date: c.date, aConfirmer: false, note: c.note })),
    ...d.projets.flatMap((p): LigneEcheance[] => p.statut === 'ouvert' && p.echeance
      ? [{ id: p.id, projetId: p.id, type: 'projet', titre: `${nomOffre(p.offre)}, ${nom.get(p.clientId) ?? 'client supprimé'}`, date: p.echeance, aConfirmer: false, note: '' }] : []),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.titre.localeCompare(b.titre));
}

/** Période où le gain d'un incentive devrait apparaître dans Partner Center. Toujours à confirmer. */
export const fenetreIncentive = (transaction: string): { debut: string; fin: string } => ({ debut: plusJours(transaction, INCENTIVE.joursMin), fin: plusJours(transaction, INCENTIVE.joursMax) });
