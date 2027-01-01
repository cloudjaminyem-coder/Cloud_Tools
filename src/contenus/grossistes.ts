export const GROSSISTES = ['TD SYNNEX (ex-Tech Data)', 'ALSO', 'Ingram Micro', 'Autres'] as const;

const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
/** Rapproche le nom écrit dans un fichier de la liste connue. */
export function reconnaitreGrossiste(nom: string): string {
  const n = normal(nom);
  if (!n) return '';
  if (n.includes('synnex') || n.includes('techdata')) return GROSSISTES[0];
  if (n.startsWith('also')) return GROSSISTES[1];
  if (n.includes('ingram')) return GROSSISTES[2];
  return GROSSISTES[3];
}
