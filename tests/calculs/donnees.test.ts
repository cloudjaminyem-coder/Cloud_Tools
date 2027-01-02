import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { creerDepotIndexedDB } from '../../src/donnees/depotIndexedDB';
import { creerExemple } from '../../src/donnees/exemple';
import { lireInstantane, migrer } from '../../src/donnees/migrations';
import { VERSION } from '../../src/donnees/modele';
import { ecrireSauvegarde, lireSauvegarde } from '../../src/donnees/sauvegarde';
import { retirer } from '../../src/donnees/depot';

const ex = creerExemple('2027-01-15');
const trier = (l: { id: string }[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));

describe('sauvegarde', () => {
  it('se relit à l’identique', () => { expect(lireSauvegarde(ecrireSauvegarde(ex, '2027-01-15')).donnees).toEqual(ex); });
  it.each(['', 'bonjour', '{}', 'null', '{"format":"autre","version":1,"donnees":{}}'])('refuse un autre fichier : %s', (t) => { expect(() => lireSauvegarde(t)).toThrow('pas une sauvegarde'); });
  it('refuse une donnée abîmée, un doublon et un lien cassé', () => {
    const avec = (f: (d: typeof ex) => void) => { const d = structuredClone(ex); f(d); return () => lireInstantane({ version: VERSION, donnees: d }); };
    expect(avec((d) => { Object.assign(d.projets[0] ?? {}, { phase: 'inconnue' }); })).toThrow('projets');
    expect(avec((d) => { const c = d.clients[0]; if (c) d.clients.push(c); })).toThrow('double');
    expect(avec((d) => { d.clients.shift(); })).toThrow("n'a pas de client");
  });
});

describe('versions', () => {
  it('enchaîne les conversions dans l’ordre', () => {
    const m = { 1: (d: Record<string, unknown>) => ({ ...d, b: [d.a] }), 2: (d: Record<string, unknown>) => ({ ...d, c: (d.b as unknown[]).length }) };
    expect(migrer({ version: 1, donnees: { a: 5 } }, 3, m)).toEqual({ a: 5, b: [5], c: 1 });
    expect(migrer({ version: 3, donnees: { a: 5 } }, 3, m)).toEqual({ a: 5 });
  });
  it('refuse une version plus récente, inconnue ou sans conversion', () => {
    expect(() => migrer({ version: VERSION + 1, donnees: {} })).toThrow('plus récente');
    expect(() => migrer({ version: NaN, donnees: {} })).toThrow('reconnue');
    expect(() => migrer({ version: 1, donnees: {} }, 2, {})).toThrow('conversion');
  });
});

describe('depuis la version 1', () => {
  const ancien = () => {
    const d: Omit<typeof ex, 'campagnes' | 'estimations' | 'audits' | 'progressions'> & { campagnes?: unknown; estimations?: unknown; audits?: unknown; progressions?: unknown } = structuredClone(ex);
    delete d.campagnes; delete d.estimations; delete d.audits; delete d.progressions;
    const campagne = { id: 'vieille', revendeurId: 'exemple', type: 'campagne', titre: 'Salon', date: '2027-02-01', aConfirmer: true, fait: false, note: 'Stand 4' };
    return { ...d, echeances: [...d.echeances, campagne] };
  };
  const attendue = { id: 'vieille', revendeurId: 'exemple', titre: 'Salon', offre: '', format: '', date: '2027-02-01', faite: false, note: 'Date à confirmer. Stand 4' };
  it('une campagne enregistrée en échéance devient une campagne, sans rien perdre d’autre', () => {
    const r = lireSauvegarde(JSON.stringify({ format: 'plan-azure-revendeurs', version: 1, le: '2027-01-01', donnees: ancien() })).donnees;
    expect(r.campagnes).toEqual([attendue]);
    expect(r).toEqual({ ...ex, campagnes: [attendue], estimations: [], audits: [], progressions: [] });
  });
  it('la base déjà présente sur un appareil est convertie à l’ouverture', async () => {
    const d = ancien(), noms = Object.keys(d) as Exclude<keyof typeof d, 'campagnes' | 'estimations' | 'audits' | 'progressions'>[];
    const v1 = await openDB('ancienne', 1, { upgrade(b) { for (const c of noms) b.createObjectStore(c, { keyPath: 'id' }); b.createObjectStore('meta'); } });
    for (const c of noms) for (const x of d[c]) await v1.put(c, x);
    await v1.put('meta', 1, 'version'); await v1.put('meta', { theme: 'sombre', modeRdv: false }, 'reglages'); v1.close();
    for (let i = 0; i < 2; i++) {
      const r = await (await creerDepotIndexedDB('ancienne')).charger();
      expect(r.donnees.campagnes).toEqual([attendue]);
      expect(trier(r.donnees.echeances)).toEqual(trier(ex.echeances));
      expect(trier(r.donnees.projets)).toEqual(trier(ex.projets));
      expect(r.reglages.theme).toBe('sombre');
    }
  });
  it('un ancien onglet resté ouvert est signalé, au lieu de bloquer sans rien dire', async () => {
    const v1 = await openDB('occupee', 1, { upgrade(b) { b.createObjectStore('meta'); } });
    await expect(creerDepotIndexedDB('occupee')).rejects.toThrow('autre onglet');
    v1.close();
  });
});

describe('depuis la version 3', () => {
  it('rien ne change, et la progression part de zéro', () => {
    const v3: Partial<typeof ex> = structuredClone(ex);
    delete v3.progressions;
    expect(lireInstantane({ version: 3, donnees: v3 })).toEqual({ ...ex, progressions: [] });
  });
});

describe('base du navigateur', () => {
  it('garde, modifie, retire et remplace', async () => {
    const d = await creerDepotIndexedDB('essai1');
    expect((await d.charger()).donnees.revendeurs).toEqual([]);
    await d.remplacerTout(ex);
    const lu = (await d.charger()).donnees;
    expect(trier(lu.projets)).toEqual(trier(ex.projets));
    await d.appliquer([retirer('actions', 'ex-a1')]);
    await d.enregistrerReglages({ theme: 'sombre', modeRdv: true });
    const r = await (await creerDepotIndexedDB('essai1')).charger();
    expect(r.donnees.actions).toHaveLength(ex.actions.length - 1);
    expect(r.reglages.theme).toBe('sombre');
  });
  it('refuse d’ouvrir un contenu abîmé, mais permet de le récupérer', async () => {
    const d = await creerDepotIndexedDB('essai2');
    const b = await openDB('essai2'); await b.put('clients', { id: 'x', cassé: true });
    await expect(d.charger()).rejects.toThrow('clients');
    expect(JSON.stringify(await d.brut())).toContain('cassé');
  });
});
