import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { bilan, economie } from '../../src/calculs/audit';
import { hypotheses } from '../../src/calculs/diagnostic';
import { VERSIONS, chiffrer, choisirTaille, csvEstimation, instancesProtegees, offreEngagement, tarif } from '../../src/calculs/estimation';
import { DOMAINES, dansUnAn, incentives, scorePartenaire } from '../../src/calculs/partenaire';
import { HEURES_MOIS, palier, parTranches, type Taille } from '../../src/calculs/prixAzure';
import { charges, suivi } from '../../src/calculs/suivi';
import { PRIX } from '../../src/contenus/prix';
import { creerExemple } from '../../src/donnees/exemple';
import { dossierDe, type Audit, type Constat, type Diagnostic, type Estimation, type Serveur } from '../../src/donnees/modele';

/* eslint-disable @typescript-eslint/no-explicit-any */
const v0: any = {};
runInNewContext(`${readFileSync('docs/v0/data.js', 'utf8')}\n${readFileSync('docs/v0/engine.js', 'utf8')}\nObject.assign(sortie, { EXEMPLE, scorePartenaire, dansUnAn, incentives })`, { sortie: v0 });
const r = Object.fromEntries(Object.entries(v0.EXEMPLE).filter(([, v]) => typeof v !== 'object' || Array.isArray(v))) as Diagnostic;

const serveur = (x: Partial<Serveur> = {}): Serveur => ({ id: 's', nom: 'Fichiers', nombre: 1, vcpu: 4, memoire: 16, disqueSysteme: 128, environnement: 'production', systeme: 'windows', sql: false, charge: 'soutenue', usage: 'stable', heures: 730, ...x });
const estimation = (serveurs: Serveur[], x: Partial<Estimation> = {}): Estimation => ({
  id: 'e', revendeurId: 'r', nom: 'Essai', creeLe: '2027-01-02', serveurs, licenceWindows: false, licenceSql: false, sauvegarde: { active: false }, majoration: 0, grossiste: '', version: 'recommandée',
  reseau: { sortie: 0, ip: 0, vpn: false, pareFeu: false, bastion: false }, securite: { defender: 'aucun', journaux: 0 }, ...x,
});
const taille = (nom: string): Taille => { const t = PRIX.tailles.find((x) => x.nom === nom); if (!t) throw new Error(nom); return t; };
const montant = (e: Estimation, v = e.version) => chiffrer(e, PRIX, v).mensuel ?? NaN;

describe('relevé de prix', () => {
  it('est complet et cohérent', () => {
    expect(PRIX.tailles.length).toBeGreaterThan(25);
    for (const t of PRIX.tailles) {
      expect(t.windows, t.nom).toBeGreaterThan(t.linux);
      for (const x of [t.reservation1, t.plan1]) expect(x, t.nom).toBeLessThan(t.linux);
      expect(t.reservation3, t.nom).toBeLessThan(t.reservation1 ?? 0); expect(t.plan3, t.nom).toBeLessThan(t.plan1 ?? 0);
    }
    for (const l of Object.values(PRIX.disques)) for (let i = 1; i < l.length; i++) expect(l[i]?.mois).toBeGreaterThan(l[i - 1]?.mois ?? 0);
  });
  // Dollars par heure lus le 2 janvier 2027 dans les données du calculateur officiel, France Centre, au cours de 0,938 € du même jour.
  it.each([['D4s v5', 0.224, 0.408, 0.1382420091, 0.0884703196, 0.16881, 0.11608]] as const)('%s : mêmes prix que le calculateur officiel', (nom, ...usd) => {
    const t = taille(nom), lus = [t.linux, t.windows, t.reservation1, t.reservation3, t.plan1, t.plan3];
    lus.forEach((x, i) => { expect((x ?? 0) / ((usd[i] ?? 0) * 0.938)).toBeCloseTo(1, 3); });
  });
  it('facture par tranches et par palier de disque', () => {
    const t = [{ depuis: 0, go: 0 }, { depuis: 100, go: 0.08 }, { depuis: 1000, go: 0.05 }];
    expect(parTranches(100, t)).toBe(0); expect(parTranches(300, t)).toBeCloseTo(16); expect(parTranches(1200, t)).toBeCloseTo(82);
    expect(palier(128, PRIX.disques.premium)?.nom).toBe('P10'); expect(palier(129, PRIX.disques.premium)?.nom).toBe('P15'); expect(palier(99_999, PRIX.disques.premium)).toBeUndefined();
    expect([50, 51, 500, 501, 1000, 1001].map(instancesProtegees)).toEqual([0.5, 1, 1, 2, 2, 3]);
  });
});

describe('estimation', () => {
  it('retrouve un total calculé à la main', () => {
    const t = taille('D4s v5'), e = estimation([serveur({ nombre: 2, disqueDonnees: 1024 })], { sauvegarde: { active: true, volume: 1000 }, reseau: { sortie: 300, ip: 1, vpn: true, pareFeu: false, bastion: false }, securite: { defender: 'p2', journaux: 5 } });
    expect(choisirTaille(PRIX, e.serveurs[0] as Serveur, false)?.nom).toBe('D4s v5');
    const machines = 2 * 730 * ((t.reservation1 ?? 0) + t.windows - t.linux + PRIX.securite.p2Heure), disques = 2 * (22.368335 + 153.400553), sauvegarde = 2 * 2 * 9.379543 + 1000 * 0.052525;
    expect(montant(e)).toBeCloseTo(machines + disques + sauvegarde + 200 * 0.081602 + 730 * (0.00469 + 0.19697) + 5 * 2.588754, 4);
  });
  it('la somme des postes et des gains est exacte, dans les trois versions', () => {
    const e = estimation([serveur({ charge: 'légère' }), serveur({ id: 't', environnement: 'test', heures: 217, sql: true, nombre: 3 }), serveur({ id: 'u', usage: 'évolutif', sql: true })], { licenceWindows: true, licenceSql: true });
    for (const v of VERSIONS) {
      const x = chiffrer(e, PRIX, v), gains = x.optimisations.filter((o) => o.appliquee).reduce((s, o) => s + o.gain, 0);
      expect(x.postes.reduce((s, p) => s + p.mensuel, 0)).toBeCloseTo(x.mensuel ?? 0, 6);
      expect((x.sansOptimisation ?? 0) - gains).toBeCloseTo(x.mensuel ?? 0, 6);
      expect(x.troisAns).toBeCloseTo((x.mensuel ?? 0) * 36, 6);
      for (const o of x.optimisations) { expect(o.gain).toBeGreaterThan(0); expect(o.contrepartie.length).toBeGreaterThan(20); }
    }
    expect(montant(e, 'économique')).toBeLessThan(montant(e, 'recommandée'));
    expect(montant(e, 'recommandée')).toBeLessThan(montant(e, 'haute disponibilité'));
  });
  it("n'engage jamais une machine trop peu allumée, ni incertaine", () => {
    const t = taille('D4s v5'), o = offreEngagement(t, 'stable', 1, 217);
    expect(o).toMatchObject({ rentable: false }); expect(o?.seuil).toBeCloseTo((t.reservation1 ?? 0) / t.linux, 6);
    expect(offreEngagement(t, 'stable', 1, HEURES_MOIS * (o?.seuil ?? 0) + 1)?.rentable).toBe(true);
    expect(offreEngagement(t, 'évolutif', 3, 730)).toMatchObject({ nom: "plan d'économies trois ans", horaire: t.plan3 });
    const x = chiffrer(estimation([serveur({ usage: 'incertain' })]), PRIX, 'recommandée');
    expect(x.optimisations.find((y) => y.nom === 'Réservation un an')?.appliquee).toBe(false);
    expect(x.postes[0]?.detail).toContain("à l'usage");
  });
  it('double la production en haute disponibilité, pas le test', () => {
    const m = (env: Serveur['environnement']) => chiffrer(estimation([serveur({ environnement: env })]), PRIX, 'haute disponibilité');
    expect(m('production').postes[0]?.detail).toMatch(/^2 × /); expect(m('test').postes[0]?.detail).not.toMatch(/×/);
    expect(m('test').postes.some((p) => p.nom.startsWith('Répartiteur'))).toBe(false);
  });
  it('SQL compte au moins quatre cœurs', () => {
    const sql = chiffrer(estimation([serveur({ vcpu: 2, memoire: 8, sql: true })]), PRIX, 'recommandée').postes.find((p) => p.detail.includes('SQL'));
    expect(sql?.mensuel).toBeCloseTo(4 * 730 * PRIX.sqlCoeurHeure, 6);
  });
  it('un serveur impossible à chiffrer laisse le total absent', () => {
    for (const s of [serveur({ vcpu: 500 }), serveur({ disqueDonnees: 40_000 }), serveur({ taille: 'Z9' })]) {
      const x = chiffrer(estimation([s, serveur({ id: 'b' })]), PRIX, 'recommandée');
      expect(x.mensuel).toBeUndefined(); expect(x.troisAns).toBeUndefined(); expect(x.problemes).toHaveLength(1);
    }
    expect(chiffrer(estimation([]), PRIX, 'économique').mensuel).toBeUndefined();
  });
  it('marge : sans remise connue, rien n’est inventé', () => {
    expect(tarif(1000, 0, undefined)).toEqual({ client: 1000, achat: undefined, marge: undefined, taux: undefined });
    const t = tarif(1000, 10, 15);
    expect(t.client).toBeCloseTo(1100); expect(t.achat).toBe(850); expect(t.marge).toBeCloseTo(250); expect(t.taux).toBeCloseTo(22.727, 2);
  });
  it('export de rendez-vous : prix client seulement', () => {
    const e = estimation([serveur()], { majoration: 20, grossiste: 'ALSO' }), v = VERSIONS.map((x) => chiffrer(e, PRIX, x)), texte = (i?: { remise?: number }) => csvEstimation(e, v, PRIX, i).flat().join('|');
    expect(texte()).not.toMatch(/marge|achat|ALSO|prix public/i); expect(texte({ remise: 15 })).toMatch(/Marge/);
    const lignes = csvEstimation(e, v, PRIX, undefined), total = lignes.find((l) => l[0] === 'recommandée' && l[2] === 'Prix client')?.[4];
    expect(total).toBeCloseTo(montant(e) * 1.2, 1);
  });
});

describe('audit de coûts', () => {
  const c = (x: Partial<Constat>): Constat => ({ id: 'c', type: 'disque', ressource: '', quantite: 1, fait: false, ...x });
  it('estime chaque type, et le montant de la facture prime', () => {
    expect(economie(c({ disque: 'premium', go: 512, quantite: 2 }), PRIX)).toEqual({ montant: 2 * 83.097125, origine: 'estimé' });
    expect(economie(c({ type: 'ip' }), PRIX).montant).toBeCloseTo(3.42, 2);
    expect(economie(c({ type: 'snapshot', go: 100 }), PRIX).montant).toBeCloseTo(4.97, 2);
    expect(economie(c({ type: 'machine', systeme: 'linux', tailleActuelle: 'D4s v5', tailleVisee: 'D2s v5' }), PRIX).montant).toBeCloseTo((taille('D4s v5').linux - taille('D2s v5').linux) * 730, 6);
    expect(economie(c({ type: 'réservation', cout: 140, usage: 60 }), PRIX).montant).toBeCloseTo(56);
    expect(economie(c({ economie: 12, quantite: 5 }), PRIX)).toEqual({ montant: 12, origine: 'saisi' });
  });
  it('un constat incomplet est signalé, pas compté à zéro', () => {
    const a: Audit = { id: 'a', revendeurId: 'r', clientId: 'x', le: '2027-01-02', constats: [c({}), c({ economie: 10, fait: true }), c({ economie: 5 })] };
    expect(bilan(a, PRIX)).toEqual({ trouve: 15, obtenu: 10, aFaire: 5, incomplets: 1 });
  });
});

describe('partenaire : mêmes résultats que la v0', () => {
  it.each(DOMAINES.map(([d]) => d))('score %s, aujourd’hui et dans un an', (d) => {
    const z = d === 'app' ? 'digital' : d, plus = dansUnAn(r);
    const a = scorePartenaire(r, d), b = v0.scorePartenaire(v0.EXEMPLE, z);
    expect(a.criteres.map((c) => c.points)).toEqual([...b.crit].map((c: any) => c[1])); expect(a.atteint).toBe(b.ok);
    if (!plus) throw new Error();
    expect(scorePartenaire(plus, d).total).toBe(v0.scorePartenaire(v0.dansUnAn(v0.EXEMPLE), z).total);
  });
  it('une réponse absente laisse le score à compléter', () => {
    const { services: _, ...sans } = r; void _;
    expect(scorePartenaire(sans, 'infra')).toMatchObject({ total: undefined, atteint: false, manque: ['services'] });
  });
  it('incentives : 3 % de la consommation, 7 % de la hausse, et le seuil en dollars', () => {
    const i = incentives({ csp: 'ind', desig: '1', h_usd: 1 }, 40_000, 30_000);
    expect(i).toMatchObject({ remplies: true, base: 1200, total: 1900 }); expect(i.acceleration).toBeCloseTo(700);
    expect(incentives({ csp: 'ind', desig: '1', h_usd: 1 }, 20_000, 24_999).remplies).toBe(false);
    expect(incentives({}, 20_000, 24_999).conditions.map((c) => c.remplie)).toEqual([undefined, undefined, true]);
  });
  it("une hypothèse saisie remplace la proposition, qu'on peut toujours relire", () => {
    expect(hypotheses({ ...r, h_mAz: 17 })?.mAz).toBe(17); expect(hypotheses({ ...r, h_mAz: 17 }, false)?.mAz).toBe(10);
  });
});

describe('suivi de projet', () => {
  const d = dossierDe(creerExemple('2027-01-02'), creerExemple('2027-01-02').revendeurs[0]?.id ?? '');
  it('ne montre que les projets ouverts, les retards d’abord', () => {
    if (!d) throw new Error();
    const l = suivi(d, '2027-01-02');
    expect(l).toHaveLength(d.projets.filter((p) => p.statut === 'ouvert').length);
    expect(l.map((x) => x.joursRetard)).toEqual(l.map((x) => x.joursRetard).sort((a, b) => b - a));
  });
  it('compte chaque projet ouvert une seule fois dans les charges', () => {
    if (!d) throw new Error();
    expect(charges(d, '2027-01-02').reduce((s, c) => s + c.projets, 0)).toBe(d.projets.filter((p) => p.statut === 'ouvert').length);
  });
});
