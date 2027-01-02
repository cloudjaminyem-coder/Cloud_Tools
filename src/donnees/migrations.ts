import { COLLECTIONS, VERSION, sDonnees, type Donnees } from './modele';

export interface Instantane { version: number; donnees: unknown }
/** Une migration reçoit les données de la version N et rend celles de la version N + 1. */
export type Migration = (donnees: Record<string, unknown>) => Record<string, unknown>;

/** Version 2 : les campagnes quittent les échéances, pour porter leurs leads. */
function versCampagnes(d: Record<string, unknown>): Record<string, unknown> {
  const echeances = (Array.isArray(d.echeances) ? d.echeances : []) as Record<string, unknown>[], estCampagne = (e: Record<string, unknown>) => e.type === 'campagne';
  return {
    ...d, echeances: echeances.filter((e) => !estCampagne(e)),
    campagnes: echeances.filter(estCampagne).map((e) => ({ id: e.id, revendeurId: e.revendeurId, titre: e.titre, offre: '', format: '', date: e.date, faite: e.fait, note: [e.aConfirmer && 'Date à confirmer.', e.note].filter(Boolean).join(' ') })),
  };
}

/** Version 3 : estimations Azure et audits de coûts. */
const versChiffrage: Migration = (d) => ({ ...d, estimations: [], audits: [] });

/** Version 4 : progression dans les parcours de formation. */
const versFormation: Migration = (d) => ({ ...d, progressions: [] });

/** Clé : version de départ. */
export const MIGRATIONS: Record<number, Migration> = { 1: versCampagnes, 2: versChiffrage, 3: versFormation };

export class DonneesIllisibles extends Error {}

export function migrer(instantane: Instantane, cible = VERSION, migrations = MIGRATIONS): Record<string, unknown> {
  const { version } = instantane;
  if (!Number.isInteger(version) || version < 1) throw new DonneesIllisibles("La version des données n'est pas reconnue.");
  if (version > cible) throw new DonneesIllisibles("Ces données viennent d'une version plus récente de l'application. Mettez l'application à jour, puis réessayez.");
  if (typeof instantane.donnees !== 'object' || instantane.donnees === null) throw new DonneesIllisibles('Aucune donnée trouvée.');
  let d = instantane.donnees as Record<string, unknown>;
  for (let v = version; v < cible; v++) {
    const m = migrations[v];
    if (!m) throw new DonneesIllisibles(`Il manque la conversion de la version ${v}.`);
    d = m(d);
  }
  return d;
}

/** À l'ouverture, un lien cassé ne doit pas bloquer l'accès aux données : `liens` vaut alors faux. */
export function lireInstantane(instantane: Instantane, liens = true): Donnees {
  const r = sDonnees.safeParse(migrer(instantane));
  if (!r.success) throw new DonneesIllisibles(`Données incorrectes à l'emplacement « ${r.error.issues[0]?.path.join(' › ') ?? 'inconnu'} ».`);
  if (liens) verifierLiens(r.data);
  return r.data;
}

/** Refuse les doublons d'identifiant et les éléments rattachés à rien. */
function verifierLiens(d: Donnees): void {
  const ids = (c: (typeof COLLECTIONS)[number]) => {
    const s = new Set(d[c].map((x) => x.id));
    if (s.size !== d[c].length) throw new DonneesIllisibles(`Des éléments sont en double dans « ${c} ».`);
    return s;
  };
  const revendeurs = ids('revendeurs'), clients = ids('clients'), projets = ids('projets');
  for (const c of COLLECTIONS) {
    ids(c);
    for (const x of d[c]) {
      if ('revendeurId' in x && !revendeurs.has(x.revendeurId)) throw new DonneesIllisibles(`Un élément de « ${c} » n'a pas de revendeur.`);
      if ('clientId' in x && !clients.has(x.clientId)) throw new DonneesIllisibles(`Un élément de « ${c} » n'a pas de client.`);
      if ('projetId' in x && x.projetId && !projets.has(x.projetId)) throw new DonneesIllisibles(`Un élément de « ${c} » n'a pas de projet.`);
    }
  }
}
