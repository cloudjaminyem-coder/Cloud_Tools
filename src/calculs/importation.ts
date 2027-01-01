import { reconnaitreGrossiste } from '../contenus/grossistes';
import { poser, type Modification } from '../donnees/depot';
import type { Client, Dossier } from '../donnees/modele';
import { estJour } from './dates';
import { lireNombre } from './nombres';

export type Cellule = string | number | boolean | Date | null;
export type TypeImport = 'consommation' | 'achats-ventes';
export type Champ = 'client' | 'mois' | 'montant' | 'grossiste' | 'achat' | 'vente';
export type Colonnes = Partial<Record<Champ, number>>;

export const CHAMPS: Record<TypeImport, { id: Champ; nom: string; obligatoire: boolean; indices: RegExp }[]> = {
  consommation: [
    { id: 'client', nom: 'Client', obligatoire: true, indices: /client|customer|societe|compte|raison/ },
    { id: 'mois', nom: 'Mois', obligatoire: true, indices: /mois|month|date|periode|period/ },
    { id: 'montant', nom: 'Montant en euros', obligatoire: true, indices: /montant|conso|amount|cost|cout|total|acr/ },
  ],
  'achats-ventes': [
    { id: 'mois', nom: 'Mois', obligatoire: true, indices: /mois|month|date|periode|period/ },
    { id: 'grossiste', nom: 'Grossiste', obligatoire: true, indices: /grossiste|distri|fournisseur|supplier/ },
    { id: 'achat', nom: 'Montant acheté', obligatoire: false, indices: /achat|achet|cost|cout|buy/ },
    { id: 'vente', nom: 'Montant vendu', obligatoire: false, indices: /vente|vendu|sale|sell|factur/ },
  ],
};
export const LIGNES_MAX = 20_000;

const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export const enTexte = (c: Cellule | undefined): string =>
  c === null || c === undefined ? '' : c instanceof Date ? (Number.isNaN(c.getTime()) ? '' : c.toISOString().slice(0, 10)) : String(c).trim();

export function devinerColonnes(type: TypeImport, entetes: Cellule[]): Colonnes {
  const r: Colonnes = {}, pris = new Set<number>();
  for (const c of CHAMPS[type]) {
    const i = entetes.findIndex((e, n) => !pris.has(n) && c.indices.test(normal(enTexte(e))));
    if (i >= 0) { r[c.id] = i; pris.add(i); }
  }
  return r;
}

const NOMS_MOIS = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'];
/** Accepte 2026-12, 12/2026, 01/12/2026 (jour d'abord), « déc. 2026 » et les dates d'Excel. */
export function lireMois(c: Cellule | undefined): string | undefined {
  const t = normal(enTexte(c));
  const ecrire = (a: string, m: number) => (m >= 1 && m <= 12 && Number(a) >= 2000 && Number(a) <= 2100 ? `${a}-${String(m).padStart(2, '0')}` : undefined);
  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2})(?:[t ].*)?)?$/.exec(t);
  if (m) return !m[3] || estJour(`${m[1]}-${m[2]?.padStart(2, '0')}-${m[3].padStart(2, '0')}`) ? ecrire(m[1] ?? '', Number(m[2])) : undefined;
  m = /^(?:(\d{1,2})[-/.])?(\d{1,2})[-/.](\d{4})(?: .*)?$/.exec(t);
  if (m) return !m[1] || estJour(`${m[3]}-${m[2]?.padStart(2, '0')}-${m[1].padStart(2, '0')}`) ? ecrire(m[3] ?? '', Number(m[2])) : undefined;
  m = /^([a-z]+)\.?[ -](\d{4})$/.exec(t);
  if (m) return ecrire(m[2] ?? '', NOMS_MOIS.findIndex((n) => (m?.[1] ?? '').startsWith(n)) + 1);
  return undefined;
}

export interface Refus { ligne: number; raison: string; contenu: string }
export interface ResultatImport {
  modifications: Modification[];
  apercu: string[][];
  acceptees: number;
  refus: Refus[];
  nouveauxClients: string[];
  remplaces: number;
  regroupees: number;
  total: number;
}

interface Contexte { dossier: Dossier; auj: string; nouvelId: () => string }

/** Prépare l'import sans rien enregistrer : l'utilisateur valide d'abord l'aperçu. */
export function preparerImport(type: TypeImport, lignes: Cellule[][], colonnes: Colonnes, { dossier, auj, nouvelId }: Contexte): ResultatImport {
  const refus: Refus[] = [], rid = dossier.revendeur.id;
  const clients = new Map<string, Client>(dossier.clients.map((c) => [normal(c.nom), c]));
  const nouveaux: Client[] = [];
  const groupes = new Map<string, { client?: Client; grossiste?: string; mois: string; montant?: number; achat?: number; vente?: number }>();
  let acceptees = 0;

  lignes.forEach((l, i) => {
    const lire = (c: Champ) => { const n = colonnes[c]; return n === undefined ? undefined : l[n]; };
    const montant = (c: Champ) => { const v = lire(c); return typeof v === 'number' ? v : lireNombre(enTexte(v), 'import'); };
    const refuser = (raison: string) => { refus.push({ ligne: i + 2, raison, contenu: l.map(enTexte).join(' | ').slice(0, 200) }); };
    const mois = lireMois(lire('mois'));
    if (!mois) return refuser(enTexte(lire('mois')) ? 'Mois illisible. Formats acceptés : 2026-12 ou 01/12/2026.' : 'Mois absent.');
    if (mois > auj.slice(0, 7)) return refuser('Mois dans le futur.');
    if (type === 'consommation') {
      const nom = enTexte(lire('client'));
      if (!nom) return refuser('Nom du client absent.');
      if (/^(sous-)?total\b/.test(normal(nom))) return refuser('Ligne de total, déjà comptée dans le détail.');
      if (nom.length > 200) return refuser('Nom du client trop long.');
      const v = montant('montant');
      if (v === undefined) return refuser('Montant absent.');
      if (v === null) return refuser('Montant illisible. Attendu : un nombre en euros.');
      let client = clients.get(normal(nom));
      if (!client) {
        client = { id: nouvelId(), revendeurId: rid, nom, secteur: '', grossiste: '' };
        clients.set(normal(nom), client); nouveaux.push(client);
      }
      const cle = `${client.id}|${mois}`, g = groupes.get(cle);
      groupes.set(cle, { client, mois, montant: (g?.montant ?? 0) + v });
    } else {
      const grossiste = reconnaitreGrossiste(enTexte(lire('grossiste')));
      if (!grossiste) return refuser('Grossiste absent.');
      const achat = montant('achat'), vente = montant('vente');
      if (achat === null || vente === null) return refuser('Montant illisible. Attendu : un nombre en euros.');
      if (achat === undefined && vente === undefined) return refuser('Aucun montant acheté ou vendu.');
      const cle = `${rid}|${mois}|${grossiste}`, g = groupes.get(cle);
      const somme = (a?: number, b?: number) => (a === undefined && b === undefined ? undefined : (a ?? 0) + (b ?? 0));
      groupes.set(cle, { grossiste, mois, achat: somme(g?.achat, achat), vente: somme(g?.vente, vente) });
    }
    acceptees++;
  });

  const arrondir = (n: number) => Math.round(n * 100) / 100;
  const chiffre = (n: number) => ({ valeur: arrondir(n), origine: 'importé' as const, le: auj });
  const modifications: Modification[] = nouveaux.map((c) => poser('clients', c));
  const apercu: string[][] = [];
  const euros = (n?: number) => (n === undefined ? 'Non fourni' : `${arrondir(n).toLocaleString('fr-FR')} €`);
  let remplaces = 0, total = 0;
  for (const [id, g] of groupes) {
    if (g.client) {
      if (dossier.consommations.some((c) => c.id === id)) remplaces++;
      total += g.montant ?? 0;
      modifications.push(poser('consommations', { id, revendeurId: rid, clientId: g.client.id, mois: g.mois, montant: chiffre(g.montant ?? 0) }));
      apercu.push([g.client.nom, g.mois, euros(g.montant)]);
    } else {
      const ancien = dossier.achatsVentes.find((a) => a.id === id);
      if (ancien) remplaces++;
      total += g.vente ?? g.achat ?? 0;
      modifications.push(poser('achatsVentes', {
        ...ancien, id, revendeurId: rid, mois: g.mois, grossiste: g.grossiste ?? '',
        ...(g.achat !== undefined && { achat: chiffre(g.achat) }), ...(g.vente !== undefined && { vente: chiffre(g.vente) }),
      }));
      apercu.push([g.grossiste ?? '', g.mois, euros(g.achat), euros(g.vente)]);
    }
  }
  return { modifications, apercu, acceptees, refus, nouveauxClients: nouveaux.map((c) => c.nom), remplaces, regroupees: acceptees - groupes.size, total: arrondir(total) };
}
