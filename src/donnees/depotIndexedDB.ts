import { openDB, type IDBPDatabase } from 'idb';
import type { Depot } from './depot';
import { lireInstantane } from './migrations';
import { COLLECTIONS, VERSION, reglagesInitiaux, sReglages, type Donnees } from './modele';

const MAGASINS = [...COLLECTIONS, 'meta'];

export async function creerDepotIndexedDB(nom = 'plan-azure'): Promise<Depot> {
  let bloque: (e: Error) => void = () => undefined;
  const attente = new Promise<never>((_, refuser) => { bloque = refuser; });
  // Le numéro suit VERSION : une nouvelle collection demande un nouveau magasin.
  const ouverture = openDB(nom, VERSION, {
    upgrade(b) {
      for (const c of COLLECTIONS) if (!b.objectStoreNames.contains(c)) b.createObjectStore(c, { keyPath: 'id' });
      if (!b.objectStoreNames.contains('meta')) b.createObjectStore('meta');
    },
    blocked() { bloque(new Error("L'application est ouverte dans un autre onglet, avec l'ancienne version. Fermez cet autre onglet, puis rechargez cette page.")); },
    blocking(_actuelle, _demandee, e) { (e.target as IDBDatabase).close(); },
  });
  const base: IDBPDatabase = await Promise.race([ouverture, attente]);
  const canal = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(nom);

  const brut = async () => {
    const t = base.transaction(MAGASINS);
    const version = ((await t.objectStore('meta').get('version')) as number | undefined) ?? VERSION;
    const donnees: Record<string, unknown> = {};
    for (const c of COLLECTIONS) donnees[c] = await t.objectStore(c).getAll();
    return { version, donnees };
  };
  const remplacerTout = async (donnees: Donnees) => {
    const t = base.transaction(MAGASINS, 'readwrite');
    const ecritures: Promise<unknown>[] = [t.objectStore('meta').put(VERSION, 'version')];
    for (const c of COLLECTIONS) {
      ecritures.push(t.objectStore(c).clear());
      for (const x of donnees[c]) ecritures.push(t.objectStore(c).put(x));
    }
    await Promise.all([...ecritures, t.done]);
    canal?.postMessage('modifie');
  };

  return {
    brut,
    remplacerTout,
    async charger() {
      const instantane = await brut();
      const donnees = lireInstantane(instantane, false);
      if (instantane.version !== VERSION) await remplacerTout(donnees);
      const r = sReglages.safeParse(await base.get('meta', 'reglages'));
      return { donnees, reglages: r.success ? r.data : reglagesInitiaux };
    },
    async appliquer(modifications) {
      const t = base.transaction(MAGASINS, 'readwrite');
      const ecritures: Promise<unknown>[] = [t.objectStore('meta').put(VERSION, 'version')];
      for (const m of modifications) ecritures.push(m.type === 'poser' ? t.objectStore(m.collection).put(m.objet) : t.objectStore(m.collection).delete(m.id));
      await Promise.all([...ecritures, t.done]);
      canal?.postMessage('modifie');
    },
    async enregistrerReglages(reglages) { await base.put('meta', reglages, 'reglages'); },
    ecouter(rappel) {
      canal?.addEventListener('message', rappel);
      return () => canal?.removeEventListener('message', rappel);
    },
  };
}
