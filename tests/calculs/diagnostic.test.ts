import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { actionsProposees, capacite, decisions, entonnoir, hypotheses, notes, offresPrioritaires, planCertifications, profil, reponses, trajectoire } from '../../src/calculs/diagnostic';
import { ETAPES } from '../../src/contenus/diagnostic';
import { creerExemple } from '../../src/donnees/exemple';
import { dossierDe, type Diagnostic, type Dossier } from '../../src/donnees/modele';

/* eslint-disable @typescript-eslint/no-explicit-any */
const v0: any = {};
runInNewContext(`${readFileSync('docs/v0/data.js', 'utf8')}\n${readFileSync('docs/v0/engine.js', 'utf8')}\nObject.assign(sortie, { EXEMPLE, notes, profil, offres, hyp, projection, planCertifs, entonnoir, capacite })`, { sortie: v0 });
const r: Diagnostic = Object.fromEntries(Object.entries(v0.EXEMPLE).filter(([, v]) => typeof v !== 'object' || Array.isArray(v))) as Diagnostic;
const aucun = { nombre: 0, montant: 0 };

describe('mêmes résultats que la v0 sur un dossier complet', () => {
  it('notes et profil', () => {
    const a = notes(r), b = v0.notes(r);
    for (const s of ['direction', 'commerce', 'marketing', 'technique'] as const) expect(a[s].note).toBe(b[s].note);
    expect(a.moyenne).toBe(b.moyenne);
    expect(profil(r)).toMatchObject({ id: v0.profil(r).id });
  });
  it('offres, hypothèses et certifications', () => {
    expect(offresPrioritaires(r).map((o) => [o.id, o.score])).toEqual([...v0.offres(r)].map((o: any) => [o.id, o.score]));
    // Le cours du dollar ne sert qu'aux incentives, prévus au lot 3.
    expect({ ...hypotheses(r), usd: 0.9 }).toEqual({ ...v0.hyp(r) });
    expect(planCertifications(r).map((c) => [c.id, c.manque])).toEqual([...v0.planCertifs(r)].map((c: any) => [c.id, c.manque]));
  });
  it.each(['prudent', 'cible', 'ambitieux'] as const)('trajectoire %s', (s) => {
    const a = trajectoire(r, aucun, s) ?? [], b = v0.projection(r, s);
    expect(a).toHaveLength(9);
    a.forEach((x, i) => {
      expect(x.clients).toBe(b[i].clients); expect(x.contrats).toBe(b[i].contrats);
      expect(x.marge).toBeCloseTo(b[i].marge, 4); expect(x.charge).toBeCloseTo(b[i].charge, 6);
    });
  });
  it('entonnoir et capacité', () => {
    const h = hypotheses(r); if (!h) throw new Error();
    expect(entonnoir(h)).toEqual({ ...v0.entonnoir(r) });
    expect(capacite(r, h, trajectoire(r, aucun)?.[0]?.charge ?? 0).suffisante).toBe(v0.capacite(r).ok);
  });
});

describe('réponses absentes', () => {
  it('rend « à compléter » et nomme ce qui manque, au lieu de compter zéro', () => {
    const sans = Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'com')) as Diagnostic;
    expect(notes(sans).commerce).toMatchObject({ note: undefined, manque: ['com'] });
    expect(notes(sans).moyenne).toBeUndefined();
    expect(profil(sans)).toEqual({ manque: ['com'] });
    expect(trajectoire(sans, aucun)).toBeUndefined();
    expect(notes({ ...sans, com: 0 }).commerce.note).toBeTypeOf('number');
  });
  it('un diagnostic vide ne casse rien', () => { expect(notes({}).moyenne).toBeUndefined(); expect(offresPrioritaires({})).toHaveLength(8); });
});

it('le diagnostic reprend les données clients sans les redemander', () => {
  const d = dossierDe(creerExemple('2027-01-15'), 'exemple') as Dossier, x = reponses(d);
  expect(x.deduites.sort()).toEqual(['acr', 'acr0', 'az', 'az0', 'pipe']);
  expect(x.valeurs).toMatchObject({ az: 6, pipe: 3 });
  const manque = ETAPES.flatMap((e) => e.champs).filter((c) => x.valeurs[c.cle] === undefined);
  expect(manque).toEqual([]);
  expect(decisions(d).length).toBeGreaterThan(2);
  const plan = actionsProposees(d);
  expect(new Set(plan.map((a) => a.id)).size).toBe(plan.length);
});
it('la trajectoire part du revenu central : sans nouveau client, seules les pertes jouent', () => {
  const y = trajectoire(r, { nombre: 2, montant: 1000 }), z = trajectoire(r, aucun);
  expect((y?.[0]?.mensuel ?? 0) - (z?.[0]?.mensuel ?? 0)).toBeCloseTo(940);
});
