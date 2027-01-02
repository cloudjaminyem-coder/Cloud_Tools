import { FICHES, type IdOffre } from '../contenus/fiches';
import { nomOffre } from '../contenus/offres';
import { soigner } from './typographie';
import { COULEURS, PAR_COULEUR, PAR_POSTE, PAR_PROJET, POSTES, PROPOSITIONS, type Couleur, type Poste } from '../contenus/pitchs';

export interface Pitch {
  accroche: string; verifier: string; conseil: string; arguments: string[]; preuve: string; questions: string[];
  objections: [string, string][]; eviter: [string, string][]; demande: string; courriel: Courriel;
}
export interface Courriel { objet: string; corps: string }

export const nomPoste = (p: Poste): string => POSTES.find(([x]) => x === p)?.[1] ?? '';
export const nomCouleur = (c: Couleur): string => COULEURS.find(([x]) => x === c)?.[1] ?? '';
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const minuscule = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Le poste donne l'enjeu, le profil la forme, le projet le contenu. */
export function composerPitch(poste: Poste, couleur: Couleur, offre: IdOffre): Pitch {
  const x = PAR_PROJET[offre], p = PAR_POSTE[poste], c = PAR_COULEUR[couleur], enjeu = x.enjeux[poste], demande = c.demande(x.pas);
  // Un DSI ou un RSSI répond aux questions techniques, les autres aux questions d'activité.
  const questions = poste === 'dsi' || poste === 'rssi' ? x.technique : x.direction;
  return soigner({
    accroche: `${couleur === 'jaune' ? x.vision : x.constat} ${PROPOSITIONS[poste][couleur]}`,
    verifier: x.verifier, conseil: c.conseil,
    // Un profil rouge ou bleu attend le concret d'abord ; les autres, ce que cela change pour eux.
    arguments: couleur === 'rouge' || couleur === 'bleu' ? [enjeu, x.benefice[couleur], p.argument] : [x.benefice[couleur], enjeu, p.argument],
    preuve: `${x.preuve} ${c.preuve}`, questions: [...questions, p.question],
    objections: [...FICHES[offre].objections.slice(0, 1), p.objection], eviter: [...p.eviter, c.eviter], demande,
    courriel: {
      objet: `${nomOffre(offre)} : suite de notre échange`,
      corps: ['Bonjour,', 'Merci pour votre temps.', 'Ce que je retiens : [à compléter avec ses mots].', `L'intérêt pour vous : ${minuscule(enjeu)}`, `${c.courriel}\n- ${majuscule(x.pas)}\n- Date proposée : [à compléter]`, 'Cette date vous convient-elle ?', 'Bien cordialement,\n[Votre nom]'].join('\n\n'),
    },
  });
}

export function texteDuPitch(p: Pitch, titre: string): string {
  const l = (t: string, x: string[]) => `${t}\n${x.map((y) => `- ${y}`).join('\n')}`;
  return [titre, `ACCROCHE\n${p.accroche}`, l('TROIS ARGUMENTS', p.arguments), `PREUVE À MONTRER\n${p.preuve}`, l('TROIS QUESTIONS', p.questions), l('DEUX OBJECTIONS', p.objections.map(([o, r]) => `«\u00a0${o}\u00a0» ${r}`)),
    l('MOTS À ÉVITER', p.eviter.map(([mot, plutot]) => `${mot}. Dites plutôt : ${plutot}`)), `DEMANDE FINALE\n${p.demande}`].join('\n\n');
}

/** Profil le plus cité. Une égalité rend plusieurs profils : c'est à l'utilisateur de trancher. */
export function reconnaitre(reponses: (Couleur | undefined)[]): Couleur[] {
  const voix = COULEURS.map(([c]) => [c, reponses.filter((r) => r === c).length] as const), max = Math.max(...voix.map(([, n]) => n));
  return max ? voix.filter(([, n]) => n === max).map(([c]) => c) : [];
}
