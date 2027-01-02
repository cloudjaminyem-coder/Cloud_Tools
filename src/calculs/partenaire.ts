import type { Diagnostic } from '../donnees/modele';
import { USD_DEFAUT, estRempli, hypotheses, planCertifications } from './diagnostic';

/* Converti de docs/v0/engine.js. Une réponse absente laisse le critère « à compléter », au lieu de compter zéro. */
const borner = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const n = (r: Diagnostic, k: string): number => { const v = r[k]; return typeof v === 'number' ? v : 0; };
const entier = (r: Diagnostic, k: string) => Math.floor(n(r, k));
const manquants = (r: Diagnostic, cles: string[]) => cles.filter((k) => !estRempli(r, k));
export const SEUIL_SCORE = 70;
export const DOMAINES = [['infra', 'Infrastructure'], ['data', 'Data et IA'], ['app', 'Applications']] as const;
export type Domaine = (typeof DOMAINES)[number][0];
export const dollar = (r: Diagnostic): number => (n(r, 'h_usd') > 0 ? n(r, 'h_usd') : USD_DEFAUT);

export interface CritereScore { nom: string; points?: number; max: number; manque: string[] }
export interface Score { criteres: CritereScore[]; total?: number; atteint: boolean; manque: string[] }
export function scorePartenaire(r: Diagnostic, domaine: Domaine): Score {
  const c = (nom: string, max: number, cles: string[], points: () => number): CritereScore => { const manque = manquants(r, cles); return { nom, max, manque, points: manque.length ? undefined : borner(points(), 0, max) }; };
  const pme = r.pme === '1', x = (k: string) => entier(r, `c_${k}`), cles = (...l: string[]) => ['pme', ...l.map((k) => `c_${k}`)];
  // Une certification ouvre le critère ; les suivantes ajoutent quatre points par personne.
  const perso = (porte: string, liste: string[]) => { const s = 4 * liste.reduce((t, k) => t + x(k), 0); return pme ? (x(porte) >= 1 ? 4 + s : 0) : x(porte) >= 2 ? s : 0; };
  const competences = domaine === 'infra' ? [c('Compétences intermédiaires', 20, cles('az104', 'az700'), () => perso('az104', ['az700'])), c('Compétences avancées', 20, cles('az305', 'az140'), () => perso('az305', ['az140']))]
    : domaine === 'app' ? [c('Compétences intermédiaires', 20, cles('az104', 'ai200'), () => perso('az104', ['ai200'])), c('Compétences avancées', 20, cles('az305'), () => perso('az305', []))]
      : [c('Compétences', 40, cles('az104', 'az305', 'dp300', 'dp700', 'ai103'), () => {
        const s = 4 * (x('dp300') + x('dp700') + x('ai103'));
        if (!pme) return x('az104') >= 2 && x('az305') >= 2 ? s : 0;
        return (x('az104') ? 4 : 0) + (x('az104') && x('az305') ? 4 + s : 0);
      })];
  const criteres = [
    c('Clients gagnés', 30, ['az', 'az0'], () => Math.floor(n(r, 'az') - n(r, 'az0')) * 10), ...competences,
    c("Croissance d'usage", 20, ['acr', 'acr0'], () => (n(r, 'acr0') && revenu12MoisUsd(r) >= 1000 ? Math.floor(((n(r, 'acr') - n(r, 'acr0')) / n(r, 'acr0')) * 100) : 0)),
    c('Services déployés', 10, ['services'], () => entier(r, 'services') * 2),
  ];
  const manque = [...new Set(criteres.flatMap((k) => k.manque))], total = manque.length ? undefined : criteres.reduce((s, k) => s + (k.points ?? 0), 0);
  return { criteres, manque, total, atteint: total !== undefined && total >= SEUIL_SCORE && criteres.every((k) => (k.points ?? 0) > 0) };
}
/** Douze mois de consommation, en supposant une évolution régulière entre les deux dates connues. */
const revenu12MoisUsd = (r: Diagnostic) => (6 * (n(r, 'acr') + n(r, 'acr0'))) / dollar(r);

/** État dans un an si le plan est tenu : clients, consommation et certifications. */
export function dansUnAn(r: Diagnostic): Diagnostic | undefined {
  const h = hypotheses(r);
  if (!h) return undefined;
  const garde = 1 - h.perte / 100, y = { clients: n(r, 'az') * garde + h.nouveaux, acr: n(r, 'acr') * garde + h.nouveaux * h.acr };
  return { ...r, az0: n(r, 'az'), az: Math.round(y.clients), acr0: n(r, 'acr'), acr: y.acr, services: Math.max(n(r, 'services'), 5), ...Object.fromEntries(planCertifications(r).map((c) => [`c_${c.id}`, c.but])) };
}

export const TAUX_INCENTIVE = { base: 3, acceleration: 7, seuilUsd: 25_000, pointsMin: 25 } as const;
export interface Incentives { conditions: { nom: string; remplie?: boolean; manque: string[] }[]; remplies: boolean; base: number; acceleration: number; total: number }
/** `consommation` : revenu Azure attendu sur douze mois. `avant` : celui des douze mois précédents. */
export function incentives(r: Diagnostic, consommation: number, avant: number): Incentives {
  const scores = DOMAINES.map(([d]) => scorePartenaire(r, d)), best = Math.max(...scores.map((s) => s.total ?? -1)), connu = scores.some((s) => s.total !== undefined);
  const designation = r.desig === '1' ? true : estRempli(r, 'desig') && connu ? best >= TAUX_INCENTIVE.pointsMin : undefined;
  const conditions = [
    { nom: 'Revendeur CSP indirect', remplie: estRempli(r, 'csp') ? r.csp === 'ind' : undefined, manque: manquants(r, ['csp']) },
    { nom: 'Désignation Azure, ou 25 points dans un domaine', remplie: designation, manque: designation === undefined ? [...manquants(r, ['desig']), ...(scores[0]?.manque ?? [])] : [] },
    { nom: '25 000 USD de revenu Azure sur douze mois', remplie: avant / dollar(r) >= TAUX_INCENTIVE.seuilUsd, manque: [] as string[] },
  ];
  const base = (consommation * TAUX_INCENTIVE.base) / 100, acceleration = (Math.max(0, consommation - avant) * TAUX_INCENTIVE.acceleration) / 100;
  return { conditions, remplies: conditions.every((c) => c.remplie === true), base, acceleration, total: base + acceleration };
}
