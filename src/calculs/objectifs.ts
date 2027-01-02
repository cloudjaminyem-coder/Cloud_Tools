import type { Dossier, Service } from '../donnees/modele';
import { debutExercice } from './dates';
import { leadsObtenus } from './marketing';
import { entonnoir, hypotheses, reponses } from './diagnostic';
import { revenu } from './revenu';

export type CleObjectif = 'revenu' | 'signatures' | 'leads' | 'livraisons';
export interface Objectif { service: Service; cle: CleObjectif; nom: string; euros: boolean; realise?: number; cible?: number; ecart?: number; propose?: number }

export function objectifs(d: Dossier, auj: string): { depuis: string; lignes: Objectif[] } {
  const o = d.revendeur.objectifs, r = reponses(d).valeurs, h = hypotheses(r);
  const depuis = debutExercice(typeof r.exo === 'string' ? r.exo : undefined, auj);
  const e = h && entonnoir(h);
  const ligne = (service: Service, cle: CleObjectif, nom: string, realise?: number, propose?: number): Objectif => {
    const cible = o[cle];
    return { service, cle, nom, euros: cle === 'revenu', realise, cible, propose, ecart: cible === undefined || realise === undefined ? undefined : realise - cible };
  };
  return { depuis, lignes: [
    ligne('direction', 'revenu', 'Revenu Azure mensuel', revenu(d).total),
    ligne('commerce', 'signatures', 'Projets signés', d.projets.filter((p) => p.signeLe && p.signeLe >= depuis).length, e?.signatures),
    ligne('marketing', 'leads', 'Leads obtenus', leadsObtenus(d, depuis), e?.leads),
    ligne('technique', 'livraisons', 'Projets livrés', d.projets.filter((p) => p.livreLe && p.livreLe >= depuis).length, e?.signatures),
  ] };
}
