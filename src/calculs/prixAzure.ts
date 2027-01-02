/** Forme du relevé écrit par `npm run prix`. Montants en euros, hors taxes. */
export type Serie = 'B' | 'Dl' | 'D' | 'E';
export interface Taille {
  nom: string; serie: Serie; vcpu: number; memoire: number;
  /** Prix à l'heure, sans engagement. */
  linux: number; windows: number;
  /** Prix ramené à l'heure, avec engagement d'un ou trois ans. Absent si Microsoft n'en publie pas. */
  reservation1?: number; reservation3?: number; plan1?: number; plan3?: number;
}
export interface PalierDisque { nom: string; go: number; mois: number }
export interface PrixAzure {
  releveLe: string; region: string; source: string;
  tailles: Taille[];
  disques: { premium: PalierDisque[]; standard: PalierDisque[] };
  /** Licence SQL Server Standard, par cœur et par heure. */
  sqlCoeurHeure: number;
  sauvegarde: { instanceMois: number; lrsGo: number; grsGo: number };
  reseau: { ipHeure: number; vpnHeure: number; pareFeuHeure: number; bastionHeure: number; equilibreurHeure: number; sortie: { depuis: number; go: number }[] };
  securite: { p1Heure: number; p2Heure: number; journaux: { depuis: number; go: number }[] };
  snapshotGo: number;
}
export const HEURES_MOIS = 730;

/** Coût d'un volume facturé par tranches, chacune à son prix. */
export function parTranches(volume: number, tranches: { depuis: number; go: number }[]): number {
  return tranches.reduce((s, t, i) => s + Math.max(0, Math.min(volume, tranches[i + 1]?.depuis ?? Infinity) - t.depuis) * t.go, 0);
}
/** Plus petit palier qui contient le volume demandé. */
export const palier = (go: number, liste: PalierDisque[]): PalierDisque | undefined => liste.filter((p) => p.go >= go).sort((a, b) => a.go - b.go)[0];
