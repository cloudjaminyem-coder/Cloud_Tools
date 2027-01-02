// Ouvre chaque lien externe de l'application et signale ceux qui ne répondent plus. Lancer : npm run liens
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
/* global AbortSignal */

const lus = new Map();
for (const f of readdirSync('src', { recursive: true }).filter((x) => /\.tsx?$/.test(x))) {
  let t = readFileSync(join('src', f), 'utf8');
  // Certains fichiers de contenu mettent le début des adresses dans une constante.
  for (const [, nom, debut] of t.matchAll(/const (\w+) = '(https:[^']+)'/g)) t = t.replaceAll(`\${${nom}}`, debut).replace(/(verifie\((?:'[^']*'|"[^"]*"), ')/g, `$1${debut}`);
  for (const [url] of t.matchAll(/https:\/\/[^\s'"`<>)]+/g)) if (!/\/$/.test(url) || url.split('/').length > 5) lus.set(url, [...(lus.get(url) ?? []), f]);
}
const casses = [], muets = [], file = [...lus.keys()];
const voir = async (url) => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; verification-de-liens)' } });
      if (r.ok) return;
      if (r.status === 404 || r.status === 410) { casses.push(`${r.status} ${url} (${[...new Set(lus.get(url))].join(', ')})`); return; }
      if (i >= 2) { muets.push(`${r.status} ${url}`); return; }
    } catch (e) { if (i >= 2) { muets.push(`${e.cause?.code ?? e.name} ${url}`); return; } }
    await new Promise((f) => setTimeout(f, 1500 * 2 ** i));
  }
};
await Promise.all(Array.from({ length: 6 }, async () => { for (let u = file.pop(); u; u = file.pop()) await voir(u); }));
console.log(`${lus.size} liens : ${lus.size - casses.length - muets.length} fonctionnent, ${casses.length} cassés, ${muets.length} sans réponse.`);
for (const l of [...casses, ...muets]) console.log(`- ${l}`);
process.exitCode = casses.length || muets.length ? 1 : 0;
