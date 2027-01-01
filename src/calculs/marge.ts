import type { AchatVente } from '../donnees/modele';

export interface MargeGrossiste { grossiste: string; achat: number; vente: number; marge: number; taux?: number; incomplets: number }

/** Marge cumulée depuis un mois donné. Les mois sans achat ou sans vente sont comptés à part, jamais supposés nuls. */
export function margeParGrossiste(lignes: AchatVente[], depuis = ''): MargeGrossiste[] {
  const r = new Map<string, MargeGrossiste>();
  for (const l of lignes) {
    if (l.mois < depuis) continue;
    const g = r.get(l.grossiste) ?? { grossiste: l.grossiste, achat: 0, vente: 0, marge: 0, incomplets: 0 };
    if (l.achat && l.vente) { g.achat += l.achat.valeur; g.vente += l.vente.valeur; } else g.incomplets++;
    g.marge = g.vente - g.achat;
    g.taux = g.vente > 0 ? (g.marge / g.vente) * 100 : undefined;
    r.set(l.grossiste, g);
  }
  return [...r.values()].sort((a, b) => b.marge - a.marge);
}
