import { FICHES, type IdOffre } from '../contenus/fiches';
import { ANNEE_TYPE, FORMATS, type ModeleCourriel } from '../contenus/marketing';
import { libelle } from '../contenus/listes';
import { OFFRES, nomOffre } from '../contenus/offres';
import { PAR_PROJET, type Poste } from '../contenus/pitchs';
import type { Campagne, Dossier } from '../donnees/modele';
import { plusJours } from './dates';
import { entonnoir, hypotheses, offresPrioritaires, reponses } from './diagnostic';
import { minuscule, type Courriel } from './pitch';
import { soigner } from './typographie';

/** Leads de l'exercice : ceux des campagnes, plus ceux notés hors campagne. Absent si rien n'est connu. */
export function leadsObtenus(d: Dossier, depuis: string): number | undefined {
  const l = [d.revendeur.objectifs.leadsObtenus, ...d.campagnes.filter((c) => c.date >= depuis).map((c) => c.leads)].filter((x) => x !== undefined);
  return l.length ? l.reduce((s, x) => s + x, 0) : undefined;
}

export const sansResultat = (c: Campagne, auj: string): boolean => c.date < auj && c.leads === undefined;
export const meilleure = (l: Campagne[]): Campagne | undefined => l.filter((c) => c.leads).sort((a, b) => (b.leads ?? 0) - (a.leads ?? 0))[0];

export type CampagneProposee = Omit<Campagne, 'revendeurId' | 'faite' | 'note'>;
/** Une année de campagnes, à partir des offres prioritaires. Celles déjà ajoutées ne sont plus proposées. */
export function campagnesProposees(d: Dossier, auj: string): CampagneProposee[] {
  const r = reponses(d).valeurs, h = hypotheses(r), offres = r.metier ? offresPrioritaires(r) : OFFRES;
  const leads = d.revendeur.objectifs.leads ?? (h && entonnoir(h).leads), cible = leads === undefined ? undefined : Math.ceil(leads / ANNEE_TYPE.length);
  return ANNEE_TYPE.flatMap(([mois, rang, format]) => {
    const offre = offres[rang], id = `campagne-${d.revendeur.id}-${mois}-${format}`;
    return offre && !d.campagnes.some((c) => c.id === id) ? [{ id, titre: `${offre.nom} : ${minuscule(libelle(FORMATS, format))}`, offre: offre.id, format, date: plusJours(auj, mois * 30), cible }] : [];
  });
}

/** E-mail de prospection. Chaque modèle identifie l'expéditeur et permet de refuser, comme le demande la CNIL. */
export function courrielCampagne(modele: ModeleCourriel, offre: IdOffre, poste: Poste, expediteur: string): Courriel {
  const x = PAR_PROJET[offre], question = poste === 'dsi' || poste === 'rssi' ? x.technique[0] : x.direction[0], enjeu = x.enjeux[poste], nom = nomOffre(offre);
  const promesse = OFFRES.find((o) => o.id === offre)?.promesse ?? '';
  const fin = [`Bien cordialement,\n[Votre nom]\n${expediteur}`, 'Vous recevez ce message à votre adresse professionnelle. Pour ne plus en recevoir, répondez « stop ».'];
  const corps: Record<ModeleCourriel, { objet: string; texte: string[] }> = {
    premier: { objet: `${nom} : une question`, texte: [question, `Si la réponse vous fait hésiter, parlons-en. L'idée tient en une phrase : ${minuscule(promesse)}`, `L'intérêt pour vous : ${minuscule(enjeu)}`, 'Je vous propose un échange de 30 minutes. Vous repartez avec un premier constat écrit, sans engagement.', 'Quel jour vous conviendrait ?'] },
    relance: { objet: `${nom} : je reviens vers vous`, texte: ['Je reviens vers vous au sujet de mon message précédent.', `Le sujet vous concerne peut-être, si vous vivez l'une de ces situations : ${FICHES[offre].declics.map(minuscule).slice(1).join(', ou ')}.`, `Si c'est votre cas, commençons par ${x.pas}.`, 'Si ce n’est pas le bon moment, dites-moi simplement quand vous recontacter.'] },
    invitation: { objet: `Webinaire de 30 minutes : ${nom.toLowerCase()}`, texte: ['Je vous invite à un webinaire de 30 minutes, le [date] à [heure].', `Au programme :\n- ${question}\n- Par où commencer : ${x.pas}\n- Vos questions`, `L'intérêt pour vous : ${minuscule(enjeu)}`, 'Pour recevoir le lien, répondez simplement « oui » à ce message.'] },
  };
  return soigner({ objet: corps[modele].objet, corps: ['Bonjour,', ...corps[modele].texte, ...fin].join('\n\n') });
}
