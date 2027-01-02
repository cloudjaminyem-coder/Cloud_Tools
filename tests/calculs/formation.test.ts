import { enPhrase } from '../../src/contenus/offres';
import { describe, expect, it } from 'vitest';
import { avancementChecklist, detacher, etatParcours, projetsPourExercice } from '../../src/calculs/formation';
import { CERTIFICATIONS } from '../../src/contenus/certifications';
import { CHECKLISTS } from '../../src/contenus/checklists';
import { ID_OFFRES } from '../../src/contenus/fiches';
import { GLOSSAIRE } from '../../src/contenus/glossaire';
import { MODULES, PARCOURS, moduleDe } from '../../src/contenus/parcours';
import { LIENS_OFFICIELS, PROGRAMMES } from '../../src/contenus/programmes';
import { SERVICES_AZURE, ficheService, servicesDeLOffre } from '../../src/contenus/services';
import { creerExemple } from '../../src/donnees/exemple';
import { ROLES, dossierDe } from '../../src/donnees/modele';

const d = dossierDe(creerExemple('2027-01-15'), 'exemple');
if (!d) throw new Error('exemple absent');
const uniques = (l: string[]) => { expect(new Set(l).size).toBe(l.length); };

describe('contenus', () => {
  it('chaque renvoi mène quelque part, sans doublon', () => {
    for (const l of [MODULES, SERVICES_AZURE, PROGRAMMES]) uniques(l.map((x) => x.id));
    uniques(GLOSSAIRE.map((t) => t.mot));
    for (const id of [...MODULES.flatMap((m) => m.fiches), ...GLOSSAIRE.flatMap((t) => t.fiche ?? []), ...Object.values(CHECKLISTS).flat().map((p) => p[2])]) expect(ficheService(id), id).toBeDefined();
    for (const r of ROLES) for (const id of PARCOURS[r]) expect(moduleDe(id), id).toBeDefined();
    for (const m of MODULES) expect(ROLES.some((r) => PARCOURS[r].includes(m.id)), m.id).toBe(true);
  });
  it('chaque offre a ses fiches et sa checklist', () => {
    for (const o of ID_OFFRES) { expect(servicesDeLOffre(o).length, o).toBeGreaterThanOrEqual(3); expect(CHECKLISTS[o].length).toBeGreaterThanOrEqual(7); uniques(CHECKLISTS[o].map((p) => p[0])); }
  });
  it('un module se lit en trois minutes environ', () => {
    for (const m of MODULES) { const mots = m.lire.flat().join(' ').split(/\s+/).length; expect(mots, m.id).toBeGreaterThan(40); expect(mots, m.id).toBeLessThan(450); expect(m.exercice.etapes).toHaveLength(3); }
  });
  it('les liens sont officiels et aucun examen retiré n’est conseillé', () => {
    for (const l of [...SERVICES_AZURE, ...LIENS_OFFICIELS, ...CERTIFICATIONS, ...PROGRAMMES.filter((p) => p.regle.statut === 'vérifié').map((p) => p.regle)]) expect(l.lien).toMatch(/^https:\/\/(learn|azure)\.microsoft\.com\/\S+$/);
    expect(JSON.stringify([MODULES, SERVICES_AZURE, CERTIFICATIONS])).not.toMatch(/AZ-(204|400|500|800|801)|AI-(102|900)|DP-100/);
  });
});

describe('progression', () => {
  it('compte les modules du rôle et propose le suivant', () => {
    expect(etatParcours(d, 'commercial')).toMatchObject({ faits: 2, suivant: { id: 'decouverte' } });
    expect(etatParcours({ ...d, progressions: [] }, 'technique')).toMatchObject({ faits: 0, suivant: { id: 'accueil' } });
    const tous = { ...d, progressions: MODULES.map((m) => ({ id: m.id, revendeurId: 'exemple', module: m.id, le: '2027-01-15', reponse: 'x' })) };
    for (const r of ROLES) expect(etatParcours(tous, r).suivant).toBeUndefined();
  });
  it('propose d’abord un projet adapté à l’exercice, jamais un projet perdu', () => {
    const m = moduleDe('restaurer'); if (!m) throw new Error('module absent');
    expect(projetsPourExercice(d, m).slice(0, 2).map((p) => p.offre).sort()).toEqual(['migration', 'pra']);
    expect(projetsPourExercice({ ...d, projets: d.projets.map((p) => ({ ...p, statut: 'perdu' as const })) }, m)).toEqual([]);
  });
  it('compte les points de la checklist, sans les points inconnus', () => {
    const p = d.projets.find((x) => x.offre === 'migration'); if (!p) throw new Error('projet absent');
    expect(avancementChecklist({ ...p, checklist: ['budget', 'disparu'] })).toEqual({ faits: 1, total: CHECKLISTS.migration.length });
    expect(avancementChecklist({ ...p, offre: 'autre' })).toBeUndefined();
  });
  it('garde un exercice quand son projet est supprimé', () => {
    expect(detacher(d, ['ex-p1'])).toMatchObject([{ type: 'poser', objet: { module: 'bases', projetId: undefined } }]);
  });
});

it('un titre au milieu d\'une phrase garde le nom Azure', () => {
  expect(enPhrase('Postes virtuels Azure')).toBe('postes virtuels Azure');
});
