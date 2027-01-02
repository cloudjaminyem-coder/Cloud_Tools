import { describe, expect, it } from 'vitest';
import { clientsAAppeler, rythme } from '../../src/calculs/commerce';
import { campagnesProposees, courrielCampagne, leadsObtenus, meilleure, sansResultat } from '../../src/calculs/marketing';
import { composerPitch, reconnaitre, texteDuPitch } from '../../src/calculs/pitch';
import { ID_OFFRES } from '../../src/contenus/fiches';
import { MODELES_COURRIEL } from '../../src/contenus/marketing';
import { OFFRES } from '../../src/contenus/offres';
import { COULEURS, POSTES, QUESTIONS_DISC } from '../../src/contenus/pitchs';
import { creerExemple } from '../../src/donnees/exemple';
import { dossierDe, donneesVides, type Dossier } from '../../src/donnees/modele';

const auj = '2027-04-15';
const exemple = () => dossierDe(creerExemple(auj), 'exemple') as Dossier;
const vide = (objectifs: Dossier['revendeur']['objectifs'] = {}) => dossierDe({ ...donneesVides(), revendeurs: [{ id: 'r', nom: 'R', fictif: false, creeLe: auj, diagnostic: {}, objectifs, equipe: [], voirMarges: false }] }, 'r') as Dossier;
const tous = POSTES.flatMap(([p]) => COULEURS.flatMap(([c]) => ID_OFFRES.map((o) => ({ p, c, o, pitch: composerPitch(p, c, o) }))));
const mots = (t: string) => t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length;

describe('pitch', () => {
  it("rend l'exemple attendu du cahier des charges, mot pour mot", () => {
    expect(composerPitch('daf', 'bleu', 'migration').accroche).toBe('Vos serveurs arrivent en fin de support. Je vous propose de comparer deux scénarios sur cinq ans, poste par poste, avec les hypothèses écrites. Vous gardez le tableau.');
  });
  it('couvre les huit offres', () => { expect([...ID_OFFRES].sort()).toEqual(OFFRES.map((o) => o.id).sort()); });
  it('les 192 pitchs sont complets, lisibles en deux minutes et tous différents', () => {
    expect(tous).toHaveLength(192);
    for (const { p, c, o, pitch: x } of tous) {
      const nom = `${p} ${c} ${o}`;
      expect(x.arguments, nom).toHaveLength(3); expect(new Set(x.questions).size, nom).toBe(3); expect(new Set(x.objections.map(([a]) => a)).size, nom).toBe(2); expect(x.eviter, nom).toHaveLength(3);
      // 200 mots par minute en lecture, 150 à voix haute.
      expect(mots(texteDuPitch(x, '')), nom).toBeLessThanOrEqual(400);
      expect(mots([x.accroche, ...x.arguments, x.demande].join(' ')), nom).toBeLessThanOrEqual(150);
    }
    expect(new Set(tous.map((x) => x.pitch.accroche)).size).toBe(192);
    expect(new Set(tous.map((x) => texteDuPitch(x.pitch, ''))).size).toBe(192);
  });
  it('se dit facilement : phrases courtes, sans sigle inexpliqué ni mot à éviter', () => {
    for (const { p, c, o, pitch: x } of tous) {
      const parle = [x.accroche, ...x.arguments, x.demande, ...x.questions];
      for (const phrase of parle.join(' ').split(/(?<=[.?!])\s+/)) expect(mots(phrase), `${p} ${c} ${o} : ${phrase}`).toBeLessThanOrEqual(32);
      expect(parle.join(' ')).not.toMatch(/undefined|\[|landing zone|tenant|garanti|100 %|ACR|PRA\b/);
    }
  });
  it('adapte les questions au poste et l’ordre au profil', () => {
    expect(composerPitch('dsi', 'bleu', 'migration').questions[0]).toContain('Windows Server 2016');
    expect(composerPitch('daf', 'bleu', 'migration').questions.join()).not.toContain('Windows Server');
    expect(composerPitch('chef', 'jaune', 'pra').accroche).toMatch(/^Imaginez/);
  });
  it('reconnaît un profil et montre une égalité', () => {
    expect(QUESTIONS_DISC).toHaveLength(4);
    expect(reconnaitre(['bleu', 'bleu', 'vert', 'rouge'])).toEqual(['bleu']);
    expect(reconnaitre(['bleu', 'vert', 'vert', 'bleu'])).toEqual(['vert', 'bleu']);
    expect(reconnaitre([])).toEqual([]);
  });
});

it('chaque e-mail de campagne nomme l’expéditeur et permet de refuser', () => {
  for (const [m] of MODELES_COURRIEL) for (const o of ID_OFFRES) for (const [p] of POSTES) {
    const c = courrielCampagne(m, o, p, 'Horizon IT');
    expect(c.corps).toContain('Horizon IT'); expect(c.corps).toMatch(/«\u00a0stop\u00a0»/); expect(c.objet.length).toBeLessThanOrEqual(70); expect(mots(c.corps)).toBeLessThanOrEqual(150);
  }
});

describe('rythme de rendez-vous', () => {
  it('part de ce qui reste à signer et des mois restants', () => {
    // 12 signatures ÷ 25 % = 48 rendez-vous, sur neuf mois (avril à décembre).
    expect(rythme(vide({ signatures: 12 }), auj)).toMatchObject({ origine: 'objectif', reste: 12, rendezVous: 48, mois: 9, parMois: 6, leads: 138, fin: '2027-12-31' });
  });
  it('se tait sans objectif ni diagnostic, et s’arrête une fois atteint', () => {
    expect(rythme(vide(), auj)).toBeUndefined();
    expect(rythme(vide({ signatures: 0 }), auj)).toMatchObject({ reste: 0, parMois: 0 });
  });
  it('utilise la proposition du diagnostic à défaut', () => { const d = exemple(); d.revendeur.objectifs = {}; expect(rythme(d, auj)?.origine).toBe('diagnostic'); });
  it('suit un exercice décalé', () => { const d = vide({ signatures: 4 }); d.revendeur.diagnostic.exo = '2026-07'; expect(rythme(d, auj)).toMatchObject({ mois: 3, fin: '2027-06-30' }); });
});

it('les clients à appeler ont le bon secteur et pas déjà le projet', () => {
  const d = exemple();
  expect(clientsAAppeler(d, 'migration').map((c) => c.id).sort()).toEqual(['ex-c1', 'ex-c2']); // ex-c3 a déjà ce projet
  for (const p of d.projets) if (p.id === 'ex-p1') p.statut = 'perdu';
  expect(clientsAAppeler(d, 'migration').map((c) => c.id)).toContain('ex-c3');
});

describe('campagnes', () => {
  it("additionne les leads de l'exercice, sans inventer de zéro", () => {
    expect(leadsObtenus(vide(), '2027-01-01')).toBeUndefined();
    const d = exemple();
    expect(leadsObtenus(d, '2027-01-01')).toBe(34);
    expect(leadsObtenus(d, '2027-03-01')).toBe(20);
    expect(meilleure(d.campagnes)?.id).toBe('ex-m1');
  });
  it('signale une campagne passée sans résultat', () => {
    const c = exemple().campagnes[2];
    expect(c && sansResultat(c, auj)).toBe(false);
    expect(c && sansResultat(c, '2027-12-01')).toBe(true);
  });
  it('propose un calendrier, sans reproposer ce qui est ajouté', () => {
    const d = exemple(), l = campagnesProposees(d, auj);
    expect(l).toHaveLength(7); expect(l[0]?.cible).toBe(18);
    const { revendeur } = d; d.campagnes.push(...l.slice(0, 2).map((c) => ({ ...c, revendeurId: revendeur.id, faite: false, note: '' })));
    expect(campagnesProposees(d, auj)).toHaveLength(5);
    expect(campagnesProposees(vide(), auj)[0]?.cible).toBeUndefined();
  });
});
