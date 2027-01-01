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
