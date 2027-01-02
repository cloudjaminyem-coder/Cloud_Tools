import { CERTIFICATIONS, SPECIALITES, type Certification } from '../contenus/certifications';
import { TYPES_PROJETS } from '../contenus/listes';
import { OFFRES, type Offre } from '../contenus/offres';
import { PROFILS, type IdProfil, type Profil } from '../contenus/profils';
import type { Diagnostic, Dossier, Service } from '../donnees/modele';
import { plusMois } from './dates';
import { revenu } from './revenu';

/*
 * Converti de docs/v0/engine.js. Différence volontaire : une réponse absente rend le
 * résultat « à compléter », alors que la v0 la comptait comme un zéro.
 */
const borner = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const num = (r: Diagnostic, k: string): number | undefined => { const v = r[k]; return typeof v === 'number' ? v : undefined; };
const n = (r: Diagnostic, k: string): number => num(r, k) ?? 0;
const contient = (r: Diagnostic, k: string, v: string): boolean => { const l = r[k]; return Array.isArray(l) && l.includes(v); };
export const estRempli = (r: Diagnostic, k: string): boolean => { const v = r[k]; return v !== undefined && v !== ''; };
const manquants = (r: Diagnostic, cles: string[]): string[] => [...new Set(cles)].filter((k) => !estRempli(r, k));

/** Réponses du diagnostic, complétées par ce que les clients et projets disent déjà. */
export function reponses(d: Dossier): { valeurs: Diagnostic; deduites: string[] } {
  const calcule: Diagnostic = {};
  const r = revenu(d);
  if (r.source === 'clients' && r.mois) {
    calcule.acr = Math.round(r.azure ?? 0);
    calcule.az = r.lignes.filter((l) => (l.montant ?? 0) > 0).length;
    const ilYaUnAn = d.consommations.filter((c) => c.mois === plusMois(r.mois ?? '', -12));
    if (ilYaUnAn.length) {
      calcule.acr0 = Math.round(ilYaUnAn.reduce((s, c) => s + c.montant.valeur, 0));
      calcule.az0 = ilYaUnAn.filter((c) => c.montant.valeur > 0).length;
    }
  }
  if (d.projets.length) calcule.pipe = d.projets.filter((p) => p.statut === 'ouvert' && p.phase !== 'après-vente').length;
  return { valeurs: { ...d.revendeur.diagnostic, ...calcule }, deduites: Object.keys(calcule) };
}

export interface Critere { nom: string; max: number; points?: number; aide: string; manque: string[] }
export interface NoteService { criteres: Critere[]; note?: number; manque: string[] }
export type Notes = Record<Service, NoteService> & { moyenne?: number };

export function notes(r: Diagnostic): Notes {
  const c = (nom: string, max: number, cles: string[], part: () => number, aide: string): Critere => {
    const manque = manquants(r, cles);
    return { nom, max, aide, manque, points: manque.length ? undefined : Math.round(max * borner(part(), 0, 1)) };
  };
  const service = (criteres: Critere[]): NoteService => {
    const manque = [...new Set(criteres.flatMap((x) => x.manque))];
    return { criteres, manque, note: manque.length ? undefined : criteres.reduce((s, x) => s + (x.points ?? 0), 0) };
  };
  const projets = TYPES_PROJETS.map(([id]) => `p_${id}`), specialites = SPECIALITES.map((id) => `c_${id}`);
  const somme = (cles: string[]) => cles.reduce((s, k) => s + n(r, k), 0);
  const s: Record<Service, NoteService> = {
    direction: service([
      c('Revenu récurrent', 25, ['rec'], () => n(r, 'rec') / 40, "Le maximum est atteint à 40 % du chiffre d'affaires."),
      c('Objectif et budget fixés', 20, ['ca', 'cible', 'budget'], () => (n(r, 'cible') > n(r, 'ca') ? 0.5 : 0) + (n(r, 'budget') ? 0.5 : 0), "Un chiffre d'affaires visé en hausse et un budget."),
      c('Temps du dirigeant', 20, ['temps'], () => n(r, 'temps') / 4, 'Le maximum est atteint à quatre jours par mois.'),
      c('Appétit pour investir', 15, ['risque'], () => Number(r.risque) / 5, 'Selon le profil déclaré du dirigeant.'),
      c('Compte partenaire en règle', 20, ['csp', 'regle'], () => (r.csp !== 'non' && r.regle === '1' ? 1 : 0), 'Être revendeur CSP, avec un compte inscrit et protégé.'),
    ]),
    commerce: service([
      c('Force de vente', 20, ['com'], () => n(r, 'com') / 2, 'Au moins deux commerciaux.'),
      c('Commerciaux certifiés AZ-900', 20, ['com', 'c_az900'], () => (n(r, 'com') ? n(r, 'c_az900') / n(r, 'com') : 0), 'Un certifié par commercial.'),
      c('Offre au catalogue', 20, ['offre'], () => Number(r.offre) / 2, 'Une offre avec un prix affiché.'),
      c('Base clients équipée', 20, ['clients', 'az'], () => (n(r, 'clients') ? n(r, 'az') / n(r, 'clients') / 0.2 : 0), 'Le maximum est atteint à 20 % de clients Azure.'),
      c('Affaires en cours', 20, ['pipe'], () => n(r, 'pipe') / 10, 'Le maximum est atteint à dix projets qualifiés.'),
    ]),
    marketing: service([
      c('Temps marketing', 25, ['mkt'], () => n(r, 'mkt'), 'Une personne à temps plein.'),
      c('Régularité des campagnes', 25, ['camp'], () => n(r, 'camp') / 4, 'Une campagne par trimestre.'),
      c('Base de contacts', 20, ['contacts'], () => n(r, 'contacts') / 1000, 'Le maximum est atteint à 1 000 contacts.'),
      c('Cas clients', 15, ['cas'], () => n(r, 'cas') / 3, 'Trois cas publiés.'),
      c('Accès aux outils Microsoft', 15, ['pack', 'desig'], () => (r.pack === '1' || r.desig !== '0' ? 1 : 0), "Un pack d'avantages ou une désignation."),
    ]),
    technique: service([
      c('Administrateurs AZ-104', 25, ['c_az104'], () => n(r, 'c_az104') / 2, 'Deux personnes, pour couvrir les absences.'),
      c('Architecte AZ-305', 20, ['c_az305'], () => n(r, 'c_az305'), 'Une personne.'),
      c('Certifications de spécialité', 15, specialites, () => somme(specialites) / 3, 'Trois certifications.'),
      c('Projets livrés', 25, projets, () => somme(projets) / 8, 'Le maximum est atteint à huit projets.'),
      c('Support sous contrat', 15, ['support'], () => Number(r.support) / 2, 'Contrat avec astreinte.'),
    ]),
  };
  const v = Object.values(s).map((x) => x.note);
  return { ...s, moyenne: v.every((x) => x !== undefined) ? Math.round(v.reduce<number>((a, x) => a + (x ?? 0), 0) / 4) : undefined };
}

export type ResultatProfil = { manque: string[] } | (Profil & { id: IdProfil; pourquoi: string });
export function profil(r: Diagnostic, N = notes(r)): ResultatProfil {
  const d = N.direction.note, c = N.commerce.note, m = N.marketing.note, t = N.technique.note, moyenne = N.moyenne;
  const manque = [...new Set([...(['direction', 'commerce', 'marketing', 'technique'] as const).flatMap((s) => N[s].manque), ...manquants(r, ['metier'])])];
  if (manque.length || d === undefined || c === undefined || m === undefined || t === undefined || moyenne === undefined) return { manque };
  const rendre = (id: IdProfil, pourquoi: string) => ({ id, pourquoi, ...PROFILS[id] });
  const rec = n(r, 'rec');
  if (Math.min(t, c, m, d) >= 50 && moyenne >= 65) return rendre('accel', `La moyenne des services atteint ${moyenne} sur 100 et aucun n'est sous 50.`);
  if (!n(r, 'az')) return rendre('explo', "Aucun client n'utilise encore Azure.");
  if (rec >= 35 || (r.metier === 'msp' && rec >= 25)) return rendre('infog', `Les abonnements pèsent déjà ${rec} % du chiffre d'affaires.`);
  if (t >= 55 && c < 45) return rendre('discret', `La technique (${t} sur 100) devance nettement le commerce (${c} sur 100).`);
  if (c >= 50 && t < 45) return rendre('vendeur', `Le commerce (${c} sur 100) devance la technique (${t} sur 100).`);
  return rendre('bascule', `Les abonnements pèsent ${rec} % du chiffre d'affaires, et des clients utilisent déjà Azure.`);
}

export interface OffreNotee extends Offre { score: number; raisons: string[]; certifsManquantes: string[] }
export function offresPrioritaires(r: Diagnostic): OffreNotee[] {
  const activites = Array.isArray(r.activites) ? r.activites : [];
  return OFFRES.map((o) => {
    const autres = activites.filter((a) => a !== r.metier).map((a) => o.fit[a] ?? 0);
    const metier = (o.fit[String(r.metier)] ?? 0) * 8 + (autres.length ? Math.max(...autres) * 2 : 0); // sur 50
    const competence = (20 * o.certs.filter((k) => n(r, `c_${k}`)).length) / o.certs.length; // sur 20
    const experience = borner(o.projets.reduce((s, p) => s + n(r, `p_${p}`), 0), 0, 4) * 4; // sur 16
    const secteur = o.sect.some((s) => contient(r, 'secteurs', s)) ? 8 : 0;
    const editeur = o.edit.some((e) => contient(r, 'editeurs', e)) ? 6 : 0;
    const raisons = [metier >= 36 && 'proche de votre métier', experience >= 8 && 'déjà livrée', competence >= 10 && 'compétence présente', secteur && 'adaptée à vos secteurs', editeur && 'prolonge un partenariat existant'].filter((x): x is string => typeof x === 'string');
    return { ...o, score: Math.round(metier + competence + experience + secteur + editeur), raisons, certifsManquantes: o.certs.filter((k) => !n(r, `c_${k}`)) };
  }).sort((a, b) => b.score - a.score);
}

/** Hypothèses de la trajectoire, déduites du diagnostic. Toutes sont montrées à l'écran. */
export interface Hypotheses { nouveaux: number; accel: number; acr: number; contrat: number; svc: number; projet: number; perte: number; mAz: number; mSvc: number; mPro: number; tRdv: number; tSign: number; dispo: number }
export const CLES_TRAJECTOIRE = ['metier', 'com', 'tech', 'clients', 'c_az900', 'offre', 'pipe', 'az', 'acr'];

/** Hypothèses que l'utilisateur peut remplacer. Ses valeurs sont gardées avec le diagnostic, sous la clé « h_… ». */
export const HYPOTHESES: readonly { cle: keyof Hypotheses; nom: string; unite: string; max?: number; min?: number; interne?: boolean }[] = [
  { cle: 'nouveaux', nom: 'Nouveaux clients Azure, première année', unite: 'clients' }, { cle: 'accel', nom: 'Hausse annuelle des signatures', unite: '%', max: 200 },
  { cle: 'acr', nom: 'Consommation Azure par nouveau client', unite: '€ / mois' }, { cle: 'contrat', nom: 'Nouveaux clients sous contrat managé', unite: '%', max: 100 },
  { cle: 'svc', nom: 'Contrat managé par client', unite: '€ / mois' }, { cle: 'projet', nom: 'Projet initial par client', unite: '€' },
  { cle: 'perte', nom: 'Clients perdus chaque année', unite: '%', max: 100 }, { cle: 'tRdv', nom: 'Leads qui donnent un rendez-vous', unite: '%', min: 1, max: 100 },
  { cle: 'tSign', nom: 'Rendez-vous qui donnent une signature', unite: '%', min: 1, max: 100 }, { cle: 'dispo', nom: 'Temps technique disponible pour Azure', unite: '%', max: 100 },
  { cle: 'mAz', nom: 'Marge sur la revente Azure', unite: '%', max: 100, interne: true }, { cle: 'mSvc', nom: 'Marge sur les contrats managés', unite: '%', max: 100, interne: true }, { cle: 'mPro', nom: 'Marge sur les projets', unite: '%', max: 100, interne: true },
];
/** Valeur d'un dollar en euros, tant que l'utilisateur n'a pas saisi la sienne. */
export const USD_DEFAUT = 0.9;

export function hypotheses(r: Diagnostic, corriger = true): Hypotheses | undefined {
  const commerce = notes(r).commerce.note;
  if (manquants(r, CLES_TRAJECTOIRE).length || commerce === undefined) return undefined;
  const top = offresPrioritaires(r).slice(0, 3);
  const moyenne = (k: 'acr' | 'svc' | 'projet' | 'jours') => top.reduce((s, o) => s + o[k], 0) / top.length;
  const arrondir = (x: number, pas: number) => Math.round(x / pas) * pas;
  const parVente = Math.max(n(r, 'com'), 0.5) * 3 * (0.5 + commerce / 100);
  const parTechnique = (Math.max(n(r, 'tech'), 0.5) * 210 * 0.2) / moyenne('jours');
  const parBase = Math.max(3, n(r, 'clients') * 0.1);
  const auto: Hypotheses = {
    nouveaux: Math.max(1, Math.round(Math.min(parVente, parTechnique, parBase))), accel: 15, acr: arrondir(moyenne('acr'), 10), contrat: 70,
    svc: arrondir(moyenne('svc'), 10), projet: arrondir(moyenne('projet'), 100), perte: 6, mAz: 10, mSvc: 45, mPro: 35, tRdv: 35, tSign: 25, dispo: 20,
  };
  if (!corriger) return auto;
  for (const { cle } of HYPOTHESES) { const v = num(r, `h_${cle}`); if (v !== undefined) auto[cle] = v; }
  return auto;
}

export type Scenario = 'prudent' | 'cible' | 'ambitieux';
export const SCENARIOS: Record<Scenario, { nom: string; facteur: number }> = { prudent: { nom: 'Prudent', facteur: 0.7 }, cible: { nom: 'Cible', facteur: 1 }, ambitieux: { nom: 'Ambitieux', facteur: 1.3 } };

export interface Annee { annee: number; nouveaux: number; clients: number; contrats: number; mensuel: number; marge: number; charge: number }

/** Neuf ans de trajectoire. `mensuel` est le revenu récurrent par mois à la fin de l'année : consommation et contrats. */
export function trajectoire(r: Diagnostic, contratsActuels: { nombre: number; montant: number }, scenario: Scenario = 'cible'): Annee[] | undefined {
  const h = hypotheses(r);
  if (!h) return undefined;
  const garde = 1 - h.perte / 100, jours = offresPrioritaires(r).slice(0, 3).reduce((s, o) => s + o.jours, 0) / 3;
  let clients = n(r, 'az'), acr = n(r, 'acr'), nb = contratsActuels.nombre, svc = contratsActuels.montant;
  return Array.from({ length: 9 }, (_, i) => {
    const nouveaux = h.nouveaux * SCENARIOS[scenario].facteur * (1 + h.accel / 100) ** i;
    const signes = (nouveaux * h.contrat) / 100;
    const clients1 = clients * garde + nouveaux, acr1 = acr * garde + nouveaux * h.acr, nb1 = nb * garde + signes, svc1 = svc * garde + signes * h.svc;
    // Moyenne entre le début et la fin d'année, sur douze mois.
    const marge = (6 * (acr + acr1) * h.mAz + 6 * (svc + svc1) * h.mSvc + nouveaux * h.projet * h.mPro) / 100;
    // Une demi-journée d'exploitation par contrat et par mois.
    const charge = nouveaux * jours + 6 * (nb + nb1) * 0.5;
    clients = clients1; acr = acr1; nb = nb1; svc = svc1;
    return { annee: i + 1, nouveaux: Math.round(nouveaux), clients: Math.round(clients1), contrats: Math.round(nb1), mensuel: acr1 + svc1, marge, charge };
  });
}

export const contratsDe = (d: Dossier) => {
  const l = d.clients.filter((c) => (c.contrat?.valeur ?? 0) > 0);
  return { nombre: l.length, montant: l.reduce((s, c) => s + (c.contrat?.valeur ?? 0), 0) };
};

export interface CertifPrevue extends Certification { obtenues: number; but: number; manque: number; ordre: number; joursTotal: number }
export function planCertifications(r: Diagnostic): CertifPrevue[] {
  const pme = r.pme === '1';
  const but: Record<string, number> = { az900: Math.ceil(n(r, 'com')) + Math.ceil(n(r, 'mkt')), az104: 2, az305: pme ? 1 : 2, az700: 1, ...(!pme && { az140: 1 }) };
  for (const o of offresPrioritaires(r).slice(0, 3)) for (const k of o.certs) but[k] = Math.max(but[k] ?? 0, 1);
  const ordre: Record<string, number> = { az900: 1, az104: 1, az305: 2, az700: 3 };
  return CERTIFICATIONS.filter((c) => but[c.id]).map((c) => {
    const obtenues = Math.floor(n(r, `c_${c.id}`)), b = but[c.id] ?? 0, manque = Math.max(0, b - obtenues);
    return { ...c, obtenues, but: b, manque, ordre: ordre[c.id] ?? 4, joursTotal: c.jours * manque };
  }).filter((c) => c.manque).sort((a, b) => a.ordre - b.ordre);
}

export function entonnoir(h: Hypotheses): { signatures: number; rdv: number; leads: number } {
  const rdv = Math.ceil(h.nouveaux / (h.tSign / 100));
  return { signatures: h.nouveaux, rdv, leads: Math.ceil(rdv / (h.tRdv / 100)) };
}

export function capacite(r: Diagnostic, h: Hypotheses, charge: number): { disponible: number; besoin: number; suffisante: boolean } {
  const disponible = (n(r, 'tech') * 210 * h.dispo) / 100;
  const besoin = charge + planCertifications(r).filter((c) => c.id !== 'az900').reduce((s, c) => s + c.joursTotal, 0);
  return { disponible, besoin, suffisante: disponible >= besoin };
}

export interface Decision { priorite: number; titre: string; pourquoi: string; sinon: string }
export function decisions(d: Dossier): Decision[] {
  const r = reponses(d).valeurs, N = notes(r), h = hypotheses(r), y = trajectoire(r, contratsDe(d)), L: Decision[] = [];
  const ajouter = (si: boolean, priorite: number, titre: string, pourquoi: string, sinon: string) => { if (si) L.push({ priorite, titre, pourquoi, sinon }); };
  ajouter(r.csp === 'non', 100, 'Devenir revendeur CSP', 'Ce statut est nécessaire pour facturer Azure en abonnement.', 'Aucun revenu récurrent Azure possible.');
  ajouter(r.regle === '0', 95, 'Mettre le compte partenaire en règle', "L'inscription et la double authentification sont contrôlées par Microsoft.", "L'autorisation de revente peut être retirée.");
  if (h && y?.[0]) {
    const c = capacite(r, h, y[0].charge);
    ajouter(!c.suffisante, 90, 'Recruter, former ou sous-traiter', `Le plan demande ${Math.round(c.besoin)} jours techniques, pour ${Math.round(c.disponible)} disponibles.`, 'Des projets signés mais livrés en retard.');
  }
  const temps = num(r, 'temps');
  ajouter(temps !== undefined && temps < 4, 80, 'Réserver quatre jours par mois à Azure', `Le dirigeant y consacre ${String(temps).replace('.', ',')} jour${(temps ?? 0) >= 2 ? 's' : ''} par mois aujourd'hui.`, "Les arbitrages attendent et l'élan retombe.");
  const top = estRempli(r, 'metier') ? offresPrioritaires(r)[0] : undefined;
  ajouter(!!top && (r.offre === '0' || r.offre === '1'), 75, `Commencer par une seule offre : ${top?.nom.toLowerCase() ?? ''}`, `Elle obtient ${top?.score ?? 0} sur 100 pour ce revendeur.`, 'Chaque devis repart de zéro.');
  ajouter(num(r, 'budget') === 0, 72, 'Fixer un budget de développement', 'La formation et les campagnes se financent avant les premiers revenus.', 'Le plan reste une intention.');
  ajouter((N.marketing.note ?? 100) < 50, 60, 'Donner un temps fixe au marketing', `La note marketing est de ${N.marketing.note ?? ''} sur 100.`, 'Les commerciaux prospectent sans leads.');
  ajouter(r.horizon === 'transmission', 58, 'Documenter les contrats récurrents', 'Un repreneur valorise des revenus prouvés et transférables.', 'Une valeur de cession plus difficile à défendre.');
  if (y?.[2]) ajouter(true, 40, 'Valider la trajectoire à trois ans', `Elle vise ${y[2].clients} clients Azure en année 3.`, 'Les services avancent sans cap commun.');
  return L.sort((a, b) => b.priorite - a.priorite);
}

export interface ActionProposee { id: string; service: Service; mois: number; titre: string; pourquoi: string; resultat: string }
/** Plan de douze mois tiré du diagnostic. Rien n'est ajouté sans l'accord de l'utilisateur. */
export function actionsProposees(d: Dossier): ActionProposee[] {
  const r = reponses(d).valeurs, h = hypotheses(r), y = trajectoire(r, contratsDe(d))?.[0], L: ActionProposee[] = [];
  if (!h || !y) return L;
  const [o1, o2] = offresPrioritaires(r), e = entonnoir(h);
  if (!o1 || !o2) return L;
  const a = (si: boolean, id: string, service: Service, mois: number, titre: string, pourquoi: string, resultat: string) => { if (si) L.push({ id, service, mois, titre, pourquoi, resultat }); };
  a(true, 'd1', 'direction', 0, 'Nommer un responsable Azure et fixer un comité mensuel', 'Sans pilote, le quotidien reprend le dessus.', 'Un nom et douze dates au calendrier');
  a(r.csp === 'non', 'd2', 'direction', 0, 'Signer comme revendeur CSP avec un distributeur', 'Ce statut est nécessaire pour facturer Azure chaque mois.', 'Compte CSP actif');
  a(r.regle === '0', 'd3', 'direction', 0, 'Mettre le compte partenaire en règle', "Un compte non conforme peut perdre son autorisation de revente.", 'Aucune alerte dans Partner Center');
  a(true, 'd4', 'direction', 1, 'Adapter les primes commerciales au récurrent', 'Un commercial vend ce qui le rémunère.', 'Règle de prime écrite');
  a(!capacite(r, h, y.charge).suffisante, 'd5', 'direction', 2, 'Choisir entre recruter et sous-traiter la livraison', 'La charge prévue dépasse le temps technique disponible.', 'Décision prise et budgétée');
  a(true, 'd6', 'direction', 6, 'Faire la revue de mi-année et réallouer le budget', 'Renforcer ce qui signe, arrêter le reste.', "Compte rendu d'une page");
  a(r.offre !== '2', 'c1', 'commerce', 0, `Afficher un prix pour l'offre « ${o1.nom} »`, 'Une offre avec un prix raccourcit la décision.', "Fiche d'une page avec prix");
  a(true, 'c2', 'commerce', 0, "Classer les clients selon les déclics d'achat", 'Les premières signatures viennent des clients existants.', '30 comptes classés au plus');
  a(true, 'c3', 'commerce', 1, `Tenir ${Math.max(1, Math.ceil(e.rdv / 11))} rendez-vous de découverte par mois`, `Il faut ${e.rdv} rendez-vous pour ${e.signatures} signatures.`, `${e.rdv} rendez-vous sur l'année`);
  a(true, 'c4', 'commerce', 4, `Proposer « ${o2.nom} » aux premiers clients signés`, 'Un second service fidélise et augmente la consommation.', 'Une proposition par client équipé');
  a(true, 'm2', 'marketing', 1, `Lancer la campagne « ${o1.nom} »`, 'Un seul message, pour une seule cible.', `${Math.ceil(e.leads / 4)} leads sur le trimestre`);
  a(num(r, 'contacts') !== undefined && n(r, 'contacts') < 1000, 'm3', 'marketing', 2, 'Nettoyer et compléter la base de contacts', 'La taille de la base limite le nombre de leads.', '1 000 contacts joignables');
  a(num(r, 'cas') !== undefined && n(r, 'cas') < 3, 'm4', 'marketing', 5, 'Publier un cas client Azure', "La preuve locale rassure plus qu'une brochure.", 'Un cas chiffré, validé par le client');
  for (const c of planCertifications(r)) a(true, `t_${c.id}`, c.id === 'az900' ? 'commerce' : 'technique', { 1: 1, 2: 4, 3: 6 }[c.ordre] ?? 7, `Certifier ${c.manque} personne${c.manque > 1 ? 's' : ''} ${c.nom}`, `${c.titre}. Profil : ${c.qui.toLowerCase()}.`, `${c.but} certifié${c.but > 1 ? 's' : ''} au total`);
  a(true, 't1', 'technique', 0, "Écrire le modèle de zone d'accueil Azure", 'Réutiliser le même socle réduit le temps et les erreurs.', 'Modèle testé en interne');
  a(true, 't2', 'technique', 2, `Livrer un pilote « ${o1.nom} »`, 'Un premier projet cadré sert de référence.', 'Pilote accepté par le client');
  a(true, 't3', 'technique', 5, "Standardiser le contrat d'exploitation", 'Même rapport et mêmes tests pour tous les clients.', 'Rapport mensuel type');
  return L.sort((p, q) => p.mois - q.mois);
}
