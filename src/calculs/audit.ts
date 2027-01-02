import type { Audit, Constat } from '../donnees/modele';
import { HEURES_MOIS, palier, type PrixAzure } from './prixAzure';

export interface TypeConstat { id: Constat['type']; nom: string; pourquoi: string; agir: string; ou: string }
export const TYPES_CONSTAT: readonly TypeConstat[] = [
  { id: 'disque', nom: 'Disque non attaché', pourquoi: 'Un disque reste facturé après la suppression de sa machine.', agir: 'Vérifier avec le client, sauvegarder, puis supprimer.', ou: 'Portail Azure, Disques, filtre « Non attaché ».' },
  { id: 'ip', nom: 'Adresse IP inutilisée', pourquoi: "Une adresse publique Standard est facturée même si rien ne l'utilise.", agir: 'Dissocier, puis supprimer.', ou: 'Portail Azure, Adresses IP publiques, colonne « Associé à » vide.' },
  { id: 'snapshot', nom: 'Ancien snapshot', pourquoi: 'Une copie de disque oubliée se paie chaque mois.', agir: 'Supprimer les copies de plus de 30 jours, si Azure Backup prend le relais.', ou: 'Portail Azure, Instantanés, tri par date de création.' },
  { id: 'machine', nom: 'Machine surdimensionnée', pourquoi: 'Une machine peu utilisée coûte autant qu\'une machine pleine.', agir: 'Mesurer 30 jours, puis réduire la taille lors d\'un arrêt planifié.', ou: 'Azure Advisor, onglet Coût.' },
  { id: 'réservation', nom: 'Réservation mal utilisée', pourquoi: 'Les heures réservées non consommées sont perdues.', agir: "Élargir sa portée à d'autres abonnements. Sinon, étudier un remboursement ou un passage en plan d'économies.", ou: 'Portail Azure, Réservations, colonne « Utilisation ».' },
];

/** Économie mensuelle. Le montant lu sur la facture prime sur le calcul. */
export function economie(c: Constat, prix: PrixAzure): { montant?: number; origine: 'saisi' | 'estimé' } {
  if (c.economie !== undefined) return { montant: c.economie, origine: 'saisi' };
  const calcul = (): number | undefined => {
    switch (c.type) {
      case 'disque': return c.disque && c.go !== undefined ? palier(c.go, prix.disques[c.disque])?.mois : undefined;
      case 'ip': return prix.reseau.ipHeure * HEURES_MOIS;
      case 'snapshot': return c.go === undefined ? undefined : c.go * prix.snapshotGo;
      case 'machine': {
        const t = (nom?: string) => prix.tailles.find((x) => x.nom === nom)?.[c.systeme ?? 'linux'], a = t(c.tailleActuelle), b = t(c.tailleVisee);
        return a === undefined || b === undefined ? undefined : Math.max(0, a - b) * HEURES_MOIS;
      }
      case 'réservation': return c.cout === undefined || c.usage === undefined ? undefined : c.cout * (1 - c.usage / 100);
    }
  };
  const un = calcul();
  return { montant: un === undefined ? undefined : un * c.quantite, origine: 'estimé' };
}

export function bilan(a: Audit, prix: PrixAzure): { trouve: number; obtenu: number; aFaire: number; incomplets: number } {
  const r = { trouve: 0, obtenu: 0, aFaire: 0, incomplets: 0 };
  for (const c of a.constats) {
    const { montant } = economie(c, prix);
    if (montant === undefined) { r.incomplets++; continue; }
    r.trouve += montant;
    if (c.fait) r.obtenu += montant; else r.aFaire += montant;
  }
  return r;
}
