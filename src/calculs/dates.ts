/** Jours au format AAAA-MM-JJ et mois au format AAAA-MM, sans fuseau horaire. */
const deux = (n: number) => String(n).padStart(2, '0');
const utc = (jour: string) => { const [a = 0, m = 1, j = 1] = jour.split('-').map(Number); return Date.UTC(a, m - 1, j); };
const ecrire = (t: number) => new Date(t).toISOString().slice(0, 10);

export const jourLocal = (d: Date): string => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const plusJours = (jour: string, n: number): string => ecrire(utc(jour) + n * 86_400_000);
export const joursEntre = (de: string, a: string): number => Math.round((utc(a) - utc(de)) / 86_400_000);
export function plusMois(mois: string, n: number): string {
  const [a = 0, m = 1] = mois.split('-').map(Number);
  const t = a * 12 + m - 1 + n;
  return `${Math.floor(t / 12)}-${deux((t % 12) + 1)}`;
}
export const moisDe = (jour: string): string => jour.slice(0, 7);
export const estJour = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s)) && ecrire(utc(s)) === s;

/** Premier jour de l'exercice en cours, à partir du mois de début déclaré (AAAA-MM). */
export function debutExercice(declare: string | undefined, auj: string): string {
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(declare ?? '') ? (declare ?? '').slice(5) : '01';
  const cetteAnnee = `${auj.slice(0, 4)}-${m}-01`;
  return cetteAnnee <= auj ? cetteAnnee : `${Number(auj.slice(0, 4)) - 1}-${m}-01`;
}
