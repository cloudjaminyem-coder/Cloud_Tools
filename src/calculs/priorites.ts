import type { Dossier, Service } from '../donnees/modele';
import { nomOffre } from '../contenus/offres';
import { joursEntre } from './dates';
import { echeancesOuvertes } from './echeances';
import { fDelai, fEuros } from './format';
import { prochaineAction } from './projets';
import { revenuProjet } from './revenu';

export type Cible = { type: 'action'; id: string } | { type: 'projet'; id: string } | { type: 'echeance'; id: string } | { type: 'campagne'; id: string } | { type: 'demarrer'; quoi: 'objectif' | 'consommation' | 'projet' | 'diagnostic' };
export interface Priorite { cible: Cible; titre: string; detail: string; raison: string; retard: boolean; service?: Service; bouton: string }

/** Ordre imposé par le cahier des charges : retards, puis sept jours, puis revenu récurrent rapporté. */
export function priorites(d: Dossier, auj: string, nombre = 3): Priorite[] {
  const clients = new Map(d.clients.map((c) => [c.id, c.nom]));
  const projets = new Map(d.projets.map((p) => [p.id, p]));
  type Rang = Priorite & { groupe: number; date?: string; gain: number };
  const classer = (p: Omit<Priorite, 'raison' | 'retard'>, date: string | undefined, gain: number, defaut: string): Rang => {
    const reste = date === undefined ? Infinity : joursEntre(auj, date);
    const groupe = reste < 0 ? 0 : reste <= 7 ? 1 : 2;
    const raison = groupe < 2 && date ? fDelai(date, auj) : gain > 0 ? `${defaut}. Rapporte ${fEuros(gain)} par mois` : defaut;
    return { ...p, raison, retard: reste < 0, groupe, date, gain };
  };
  const quand = (date: string) => fDelai(date, auj);
  const liste: Rang[] = [
    ...d.actions.filter((a) => a.statut === 'ouverte').map((a) => {
      const p = a.projetId ? projets.get(a.projetId) : undefined;
      const detail = p ? `${clients.get(p.clientId) ?? 'Client supprimé'}, ${nomOffre(p.offre).toLowerCase()}` : 'Action du plan';
      return { p, r: classer({ cible: { type: 'action', id: a.id }, titre: a.titre, detail, service: a.service, bouton: 'Ouvrir' }, a.date, p?.statut === 'ouvert' ? (revenuProjet(p) ?? 0) : 0, quand(a.date)) };
    }).filter(({ p }) => p?.statut !== 'perdu').map(({ r }) => r),
    ...echeancesOuvertes(d).map((e) => {
      const p = e.projetId ? projets.get(e.projetId) : undefined;
      return classer({ cible: p ? { type: 'projet', id: p.id } : { type: e.campagneId ? 'campagne' : 'echeance', id: e.id }, titre: e.titre, detail: p ? 'Échéance du projet' : e.campagneId ? 'Campagne à lancer, ou résultats à noter' : `Échéance ${e.type}`, bouton: 'Ouvrir' }, e.date, p ? (revenuProjet(p) ?? 0) : 0, quand(e.date));
    }),
    ...d.projets.filter((p) => p.statut === 'ouvert' && !prochaineAction(p.id, d.actions)).map((p) =>
      classer({ cible: { type: 'projet', id: p.id }, titre: `Fixer la prochaine action de ${clients.get(p.clientId) ?? 'ce projet'}`, detail: nomOffre(p.offre), bouton: 'Planifier' }, undefined, revenuProjet(p) ?? 0, 'Projet sans prochaine action')),
  ];
  liste.sort((a, b) => a.groupe - b.groupe || (a.groupe < 2 ? (a.date ?? '').localeCompare(b.date ?? '') : 0) || b.gain - a.gain || (a.date ?? '').localeCompare(b.date ?? ''));
  const r: Priorite[] = liste.slice(0, nombre).map(({ cible, titre, detail, raison, retard, service, bouton }) => ({ cible, titre, detail, raison, retard, service, bouton }));

  // Dossier encore vide : on guide la mise en route.
  const demarrer = (si: boolean, quoi: 'objectif' | 'consommation' | 'projet' | 'diagnostic', titre: string, detail: string, bouton: string) => {
    if (si && r.length < nombre) r.push({ cible: { type: 'demarrer', quoi }, titre, detail, raison: 'Pour démarrer', retard: false, bouton });
  };
  demarrer(d.revendeur.objectifs.revenu === undefined || (d.revendeur.diagnostic.acr === undefined && !d.consommations.length), 'objectif', 'Indiquer votre revenu et votre objectif', 'Deux chiffres suffisent', 'Saisir');
  demarrer(!d.projets.length, 'projet', 'Créer votre premier projet', "Moins d'une minute", 'Créer');
  demarrer(!d.consommations.length, 'consommation', 'Importer la consommation Azure', 'Depuis un fichier Excel ou CSV', 'Importer');
  demarrer(d.revendeur.diagnostic.metier === undefined, 'diagnostic', 'Faire le diagnostic', 'Six étapes, à votre rythme', 'Commencer');
  return r;
}
