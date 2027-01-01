/**
 * Lit un nombre écrit à la française ou à l'anglaise. Rend `undefined` si vide, `null` si illisible.
 * En saisie manuelle, « 2.400 » est refusé : impossible de savoir s'il s'agit de 2400 ou de 2,4.
 */
export function lireNombre(brut: string, mode: 'saisie' | 'import' = 'saisie'): number | null | undefined {
  let s = brut.replace(/[\s\u00a0\u202f'’]/g, '').replace(/(€|eur)$/i, '').replace(/^€/, '');
  if (!s) return undefined;
  const entreParentheses = /^\((.+)\)$/.exec(s);
  if (entreParentheses) s = `-${entreParentheses[1]}`;
  s = s.replace(/^([+-]?)€/, '$1');
  if (!/^[+-]?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const v = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (v >= 0 && p >= 0) {
    const decimal = v > p ? ',' : '.', milliers = v > p ? '.' : ',';
    if (s.split(decimal).length > 2) return null;
    s = s.split(milliers).join('').replace(decimal, '.');
  } else if (s.split(/[.,]/).length > 2) {
    if (!/^[+-]?\d{1,3}([.,]\d{3})+$/.test(s)) return null;
    s = s.replace(/[.,]/g, '');
  } else {
    if (mode === 'saisie' && /^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s)) return null;
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
