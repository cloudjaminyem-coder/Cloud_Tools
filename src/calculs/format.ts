import { joursEntre } from './dates';

const nombres = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const options = { timeZone: 'UTC' } as const;
const date = (s: string) => new Date(`${s.length === 7 ? `${s}-01` : s}T00:00:00Z`);

/** Évite « -0 » et garde les espaces insécables du français. */
export const fNombre = (n: number): string => nombres.format(Math.round(n) || 0);
export const fEuros = (n: number): string => euros.format(Math.round(n) || 0);
export const fPourcent = (n: number): string => `${Math.round(n) > 0 ? '+' : ''}${nombres.format(Math.round(n) || 0)} %`;
export const fJour = (j: string): string => date(j).toLocaleDateString('fr-FR', { ...options, day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
export const fMois = (m: string): string => date(m).toLocaleDateString('fr-FR', { ...options, month: 'long', year: 'numeric' });
export const fMoisCourt = (m: string): string => date(m).toLocaleDateString('fr-FR', { ...options, month: 'short' });
export const pluriel = (n: number, un: string, plusieurs = `${un}s`): string => `${fNombre(n)} ${Math.abs(n) >= 2 ? plusieurs : un}`;

/** Un retard s'écrit toujours en toutes lettres. */
export function fDelai(jour: string, auj: string): string {
  const n = joursEntre(auj, jour);
  if (n < 0) return `En retard de ${pluriel(-n, 'jour')}`;
  return n === 0 ? "Aujourd'hui" : n === 1 ? 'Demain' : `Dans ${pluriel(n, 'jour')}`;
}
