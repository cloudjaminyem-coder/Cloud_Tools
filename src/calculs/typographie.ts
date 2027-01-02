/** Espaces insécables du français : un guillemet ou un « ? » ne part jamais seul à la ligne. */
const texte = (s: string): string => s.replace(/« /g, '«\u00a0').replace(/ ([»?!:;%€])/g, '\u00a0$1');

/** Applique la règle à tous les textes d'un objet. */
export function soigner<T>(x: T): T {
  if (typeof x === 'string') return texte(x) as T;
  if (Array.isArray(x)) return x.map(soigner) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, soigner(v)])) as T;
  return x;
}
