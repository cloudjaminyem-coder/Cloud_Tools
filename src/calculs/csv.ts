/** Lit un CSV : séparateur deviné, guillemets et retours à la ligne dans les cellules acceptés. */
export function lireCsv(contenu: string): string[][] {
  const t = contenu.replace(/^\uFEFF/, '');
  const premiere = t.slice(0, (t + '\n').search(/\r?\n/));
  const sep = [';', '\t', ','].map((s) => [s, premiere.split(s).length] as const).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ';';
  const lignes: string[][] = [];
  let ligne: string[] = [], cellule = '', cite = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (cite) {
      if (c === '"' && t[i + 1] === '"') { cellule += '"'; i++; }
      else if (c === '"') cite = false;
      else cellule += c;
    } else if (c === '"' && !cellule.trim()) { cite = true; cellule = ''; }
    else if (c === sep) { ligne.push(cellule.trim()); cellule = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      lignes.push([...ligne, cellule.trim()]); ligne = []; cellule = '';
    } else cellule += c;
  }
  if (cellule || ligne.length) lignes.push([...ligne, cellule.trim()]);
  return lignes.filter((l) => l.some((x) => x !== ''));
}

/** Les fichiers d'Excel en français ne sont pas toujours en UTF-8. */
export function decoder(octets: ArrayBuffer): string {
  const o = new Uint8Array(octets);
  if (o[0] === 0xff && o[1] === 0xfe) return new TextDecoder('utf-16le').decode(o);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(o); } catch { return new TextDecoder('windows-1252').decode(o); }
}

/** Écrit un CSV pour Excel. Un texte qui ressemble à une formule est neutralisé par une apostrophe. */
export function ecrireCsv(lignes: (string | number)[][]): string {
  const cellule = (v: string | number) => {
    if (typeof v === 'number') return String(v).replace('.', ',');
    const s = /^[\s]*[=+\-@|%]/.test(v) || /^[\t\r\n]/.test(v) ? `'${v}` : v;
    return /[";\r\n,\t]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return `\uFEFF${lignes.map((l) => l.map(cellule).join(';')).join('\r\n')}\r\n`;
}
