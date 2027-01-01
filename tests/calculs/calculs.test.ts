import { describe, expect, it } from 'vitest';
import { lireCsv, ecrireCsv, decoder } from '../../src/calculs/csv';
import { debutExercice, estJour, joursEntre, plusJours, plusMois } from '../../src/calculs/dates';
import { fDelai } from '../../src/calculs/format';
import { ecrireIcs } from '../../src/calculs/ics';
import { devinerColonnes, lireMois, preparerImport } from '../../src/calculs/importation';
import { margeParGrossiste } from '../../src/calculs/marge';
import { lireNombre } from '../../src/calculs/nombres';
import { objectifs } from '../../src/calculs/objectifs';
import { priorites } from '../../src/calculs/priorites';
import { avancer, reculer } from '../../src/calculs/projets';
import { rechercher } from '../../src/calculs/recherche';
import { ecart, evolutionMensuelle, historique, revenu } from '../../src/calculs/revenu';
import { echeancesOuvertes, fenetreIncentive } from '../../src/calculs/echeances';
import { appliquerEnMemoire } from '../../src/donnees/depot';
import { creerExemple } from '../../src/donnees/exemple';
import { donneesVides, dossierDe, type Donnees, type Dossier, type Projet } from '../../src/donnees/modele';

const AUJ = '2027-01-15';
const c = (valeur: number) => ({ valeur, origine: 'saisi' as const, le: AUJ });
function dossier(f: (d: Donnees) => void = () => undefined): Dossier {
  const d = donneesVides();
  d.revendeurs.push({ id: 'r', nom: 'R', fictif: true, creeLe: AUJ, diagnostic: {}, objectifs: {}, equipe: [], voirMarges: false });
  f(d);
  return dossierDe(d, 'r') as Dossier;
}
const client = (id: string, contrat?: number) => ({ id, revendeurId: 'r', nom: `Client ${id}`, secteur: '', grossiste: '', ...(contrat && { contrat: c(contrat) }) });
const conso = (clientId: string, mois: string, v: number) => ({ id: `${clientId}|${mois}`, revendeurId: 'r', clientId, mois, montant: c(v) });
const projet = (id: string, plus: Partial<Projet> = {}): Projet => ({ id, revendeurId: 'r', clientId: 'a', offre: 'migration', phase: 'avant-vente', statut: 'ouvert', points: [], passages: [], risques: '', creeLe: AUJ, ...plus });
let compteur = 0;
const nouvelId = () => `n${++compteur}`;

describe('dates', () => {
  it('compte les jours et les mois, années bissextiles comprises', () => {
    expect(plusJours('2028-02-28', 1)).toBe('2028-02-29');
    expect(joursEntre('2027-03-27', '2027-03-29')).toBe(2);
    expect(plusMois('2027-01', -1)).toBe('2026-12');
    expect(plusMois('2026-11', 14)).toBe('2028-01');
    expect(estJour('2027-02-30')).toBe(false);
  });
  it("trouve l'exercice en cours, même déclaré dans le futur", () => {
    expect(debutExercice('2027-04', AUJ)).toBe('2026-04-01');
    expect(debutExercice('2025-01', AUJ)).toBe('2027-01-01');
    expect(debutExercice(undefined, AUJ)).toBe('2027-01-01');
  });
  it('écrit les retards en toutes lettres', () => {
    expect(fDelai('2027-01-13', AUJ)).toBe('En retard de 2 jours');
    expect(fDelai(AUJ, AUJ)).toBe("Aujourd'hui");
  });
});

describe('nombres', () => {
  it.each([['1 234,56 €', 1234.56], ['1\u202f234', 1234], ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['-12,5', -12.5], ['(300)', -300], ['1.234.567', 1234567], ['0.125', 0.125], ['12 EUR', 12]])('lit %s', (s, n) => { expect(lireNombre(s, 'import')).toBe(n); });
  it.each(['abc', '12 $', '1,2,3', '--3', '1.2.3,4,5'])('refuse %s', (s) => { expect(lireNombre(s, 'import')).toBeNull(); });
  it('distingue vide et ambigu', () => { expect(lireNombre(' ')).toBeUndefined(); expect(lireNombre('2.400')).toBeNull(); expect(lireNombre('2 400')).toBe(2400); });
});

describe('revenu', () => {
  it("n'invente rien quand la consommation manque", () => {
    const d = dossier((x) => { x.clients.push(client('a', 300)); });
    expect(revenu(d)).toMatchObject({ total: undefined, contrats: 300, source: 'aucune' });
    d.revendeur.objectifs.revenu = 1000;
    expect(ecart(d)).toBeUndefined();
  });
  it('additionne consommation et contrats', () => {
    const d = dossier((x) => { x.clients.push(client('a', 300), client('b')); x.consommations.push(conso('a', '2026-12', 500), conso('b', '2026-12', 200)); });
    expect(revenu(d).total).toBe(1000);
  });
  it('garde le dernier chiffre connu deux mois, puis demande à compléter', () => {
    const d = dossier((x) => { x.clients.push(client('a'), client('b'), client('z')); x.consommations.push(conso('a', '2026-12', 500), conso('b', '2026-10', 200), conso('z', '2026-09', 900)); });
    const r = revenu(d);
    expect(r.total).toBe(700);
    expect(r.plusAnciens.map((x) => x.id)).toEqual(['b']);
    expect(r.aCompleter.map((x) => x.id)).toEqual(['z']);
  });
  it('signale une baisse de plus de 20 %, pas de 20 % pile', () => {
    const d = dossier((x) => { x.clients.push(client('a'), client('b')); x.consommations.push(conso('a', '2026-11', 100), conso('a', '2026-12', 79), conso('b', '2026-11', 100), conso('b', '2026-12', 80)); });
    expect(revenu(d).lignes.filter((l) => l.baisse).map((l) => l.client.id)).toEqual(['a']);
  });
  it("compare les mêmes clients d'un mois à l'autre", () => {
    const d = dossier((x) => { x.clients.push(client('a'), client('b')); x.consommations.push(conso('a', '2026-11', 100), conso('a', '2026-12', 110), conso('b', '2026-11', 900)); });
    expect(evolutionMensuelle(d)).toBeCloseTo(10);
    expect(historique(d)).toHaveLength(12);
    expect(historique(d)[0]?.total).toBeUndefined();
  });
  it("traduit l'écart en projets, comme l'exemple du cahier des charges", () => {
    const d = dossier((x) => {
      x.projets.push(projet('1', { consommation: c(400), contrat: c(200) }), projet('2', { consommation: c(600) }), projet('3', { statut: 'perdu', consommation: c(9000) }));
    });
    d.revendeur.diagnostic.acr = 2600; d.revendeur.objectifs.revenu = 5000;
    expect(ecart(d)).toMatchObject({ manque: 2400, projets: 4, enCours: 2, base: 'projets', enCoursMontant: 1200 });
  });
  it('utilise un repère annoncé quand aucun projet n’est chiffré', () => {
    const d = dossier(); d.revendeur.diagnostic.acr = 0; d.revendeur.objectifs.revenu = 900;
    expect(ecart(d)).toMatchObject({ base: 'repère', projets: 1 });
  });
});

describe('projets', () => {
  const a = client('a', 100);
  it('exige une raison quand un point manque', () => {
    expect(() => avancer(projet('1'), a, AUJ, nouvelId)).toThrow('raison');
    expect(avancer(projet('1'), a, AUJ, nouvelId, 'Client pressé')[0]).toMatchObject({ objet: { phase: 'vente', passages: [{ raison: 'Client pressé' }] } });
  });
  it('date la signature, et l’efface en cas de retour', () => {
    const [m] = avancer(projet('1', { phase: 'vente', points: ['devis', 'perimetre', 'livreur'] }), a, AUJ, nouvelId);
    expect(m).toMatchObject({ objet: { phase: 'après-vente', signeLe: AUJ } });
    expect(reculer(projet('1', { phase: 'après-vente', signeLe: AUJ }), AUJ)[0]).toMatchObject({ objet: { phase: 'vente', signeLe: undefined } });
  });
  it('passe en contrat : revenu du client augmenté une seule fois et trois revues planifiées', () => {
    const p = projet('1', { phase: 'après-vente', contrat: c(350), points: ['accueil', 'migration', 'validation', 'contrat'] });
    const m = avancer(p, a, AUJ, nouvelId);
    expect(m[1]).toMatchObject({ collection: 'clients', objet: { contrat: { valeur: 450 } } });
    expect(m.filter((x) => x.collection === 'actions')).toHaveLength(3);
    expect(m[2]).toMatchObject({ objet: { date: '2027-02-14' } });
    expect(() => avancer({ ...p, statut: 'en contrat' }, a, AUJ, nouvelId)).toThrow();
  });
});

describe('priorités', () => {
  it('classe retards, puis sept jours, puis revenu récurrent, avec la raison', () => {
    const act = (id: string, date: string, projetId?: string) => ({ id, revendeurId: 'r', projetId, service: 'commerce' as const, titre: id, date, statut: 'ouverte' as const, resultat: '' });
    const d = dossier((x) => {
      x.clients.push(client('a'));
      x.projets.push(projet('petit', { consommation: c(100) }), projet('gros', { consommation: c(900) }), projet('perdu', { statut: 'perdu' }));
      x.actions.push(act('loin-petit', '2027-02-10', 'petit'), act('loin-gros', '2027-03-10', 'gros'), act('semaine', '2027-01-22'), act('retard', '2027-01-10'), act('abandon', '2026-01-10', 'perdu'));
    });
    const p = priorites(d, AUJ, 4);
    expect(p.map((x) => x.titre)).toEqual(['retard', 'semaine', 'loin-gros', 'loin-petit']);
    expect(p[0]).toMatchObject({ raison: 'En retard de 5 jours', retard: true });
    expect(p[2]?.raison).toMatch(/Rapporte 900/);
  });
  it('signale un projet sans prochaine action, et guide un dossier vide', () => {
    expect(priorites(dossier((x) => { x.clients.push(client('a')); x.projets.push(projet('1')); }), AUJ)[0]?.titre).toBe('Fixer la prochaine action de Client a');
    expect(priorites(dossier(), AUJ)).toHaveLength(3);
  });
});

describe('import', () => {
  const contexte = (d = dossier()) => ({ dossier: d, auj: AUJ, nouvelId });
  it.each([['2026-12', '2026-12'], ['12/2026', '2026-12'], ['01/12/2026', '2026-12'], ['2026-12-31', '2026-12'], ['déc. 2026', '2026-12'], ['Juillet 2026', '2026-07'], ['12/25/2026', undefined], ['2026-13', undefined], ['bientôt', undefined]])('lit le mois %s', (s, m) => { expect(lireMois(s)).toBe(m); });
  it('reconnaît les colonnes', () => {
    expect(devinerColonnes('consommation', ['Nom du client', 'Période', 'Coût total'])).toEqual({ client: 0, mois: 1, montant: 2 });
    expect(devinerColonnes('achats-ventes', ['Mois', 'Distributeur', 'Achat HT', 'Vente HT'])).toEqual({ mois: 0, grossiste: 1, achat: 2, vente: 3 });
  });
  it('regroupe, crée les clients une fois et liste les refus avec leur ligne', () => {
    const d = dossier((x) => { x.clients.push({ ...client('a'), nom: 'Société Démo' }); x.consommations.push(conso('a', '2026-12', 1)); });
    const r = preparerImport('consommation', [['societe demo', '2026-12', '100,50'], ['Société Démo', '12/2026', 50], ['Nouveau', '2026-12', '10'], ['NOUVEAU', '2026-11', '5'], ['', '2026-12', '1'], ['X', 'hier', '1'], ['X', '2026-12', 'douze'], ['Total', '2026-12', '160'], ['X', '2027-06', '1']], { client: 0, mois: 1, montant: 2 }, contexte(d));
    expect(r).toMatchObject({ acceptees: 4, regroupees: 1, remplaces: 1, nouveauxClients: ['Nouveau'], total: 165.5 });
    expect(r.refus.map((x) => x.ligne)).toEqual([6, 7, 8, 9, 10]);
    const apres = r.modifications.filter((m) => m.collection === 'consommations');
    expect(apres).toHaveLength(3);
    expect(apres[0]).toMatchObject({ objet: { id: 'a|2026-12', montant: { valeur: 150.5, origine: 'importé' } } });
  });
  it('complète un achat déjà connu sans effacer la vente', () => {
    const d = dossier((x) => { x.achatsVentes.push({ id: 'r|2026-12|ALSO', revendeurId: 'r', mois: '2026-12', grossiste: 'ALSO', vente: c(120) }); });
    const r = preparerImport('achats-ventes', [['2026-12', 'ALSO France', 100]], { mois: 0, grossiste: 1, achat: 2 }, contexte(d));
    expect(r.modifications[0]).toMatchObject({ objet: { achat: { valeur: 100 }, vente: { valeur: 120 } } });
  });
});

describe('fichiers', () => {
  it('lit un CSV français avec guillemets', () => { expect(lireCsv('\uFEFFa;b\r\n"x;1";"dit ""oui"""\n\n')).toEqual([['a', 'b'], ['x;1', 'dit "oui"']]); });
  it('devine les autres séparateurs', () => { expect(lireCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]); expect(lireCsv('a\tb')).toEqual([['a', 'b']]); });
  it("lit l'ancien encodage d'Excel", () => { expect(decoder(new Uint8Array([0x63, 0x6f, 0xfb, 0x74]).buffer)).toBe('coût'); });
  it('neutralise les formules', () => {
    const t = ecrireCsv([['=1+1', '+33', '@x', ' =A1', '-2', 'normal', 'a;b', 3.5]]);
    expect(t).toBe('\uFEFF\'=1+1;\'+33;\'@x;\' =A1;\'-2;normal;"a;b";3,5\r\n');
  });
  it("écrit un agenda valide, sans injection ni ligne trop longue", () => {
    const t = ecrireIcs([{ id: '1', titre: `Réunion, budget; suite\nBEGIN:VEVENT ${'é'.repeat(80)}`, date: '2026-12-31' }], new Date('2027-01-01T10:00:00Z'));
    expect(t.match(/^BEGIN:VEVENT/gm)).toHaveLength(1);
    expect(t).toContain('DTEND;VALUE=DATE:20270101');
    expect(t).toContain('DTSTAMP:20270101T100000Z');
    for (const l of t.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(t.replaceAll('\r\n ', '')).toContain('Réunion\\, budget\\; suite\\nBEGIN');
  });
});

describe('marge, échéances, objectifs, recherche', () => {
  it('ne suppose jamais un achat nul', () => {
    const l = [{ id: '1', revendeurId: 'r', mois: '2026-12', grossiste: 'ALSO', achat: c(100), vente: c(125) }, { id: '2', revendeurId: 'r', mois: '2026-11', grossiste: 'ALSO', vente: c(500) }];
    expect(margeParGrossiste(l)[0]).toMatchObject({ marge: 25, taux: 20, incomplets: 1 });
  });
  it('calcule la période de gain d’un incentive', () => { expect(fenetreIncentive('2027-01-01')).toEqual({ debut: '2027-02-15', fin: '2027-02-25' }); });
  it('réunit les échéances de projets et les autres', () => {
    const d = dossier((x) => { x.clients.push(client('a')); x.projets.push(projet('1', { echeance: '2027-02-01' })); x.echeances.push({ id: 'e', revendeurId: 'r', type: 'campagne', titre: 'C', date: '2027-01-20', aConfirmer: false, fait: false, note: '' }); });
    expect(echeancesOuvertes(d).map((e) => e.type)).toEqual(['campagne', 'projet']);
  });
  it("compte les signatures de l'exercice seulement", () => {
    const d = dossier((x) => { x.projets.push(projet('1', { signeLe: '2027-01-02' }), projet('2', { signeLe: '2026-12-30' })); });
    expect(objectifs(d, AUJ).lignes[1]).toMatchObject({ realise: 1, cible: undefined });
  });
  it('cherche sans accents', () => {
    const d = dossierDe(creerExemple(AUJ), 'exemple') as Dossier;
    expect(rechercher(d, 'bati demo', []).map((r) => r.type)).toContain('client');
    expect(rechercher(d, '  ', [])).toEqual([]);
  });
});

it('les modifications en mémoire ne touchent pas à l’original', () => {
  const d = donneesVides();
  const suite = appliquerEnMemoire(d, [{ type: 'poser', collection: 'clients', objet: client('a') }]);
  expect(d.clients).toHaveLength(0);
  expect(appliquerEnMemoire(suite, [{ type: 'retirer', collection: 'clients', id: 'a' }]).clients).toHaveLength(0);
});
