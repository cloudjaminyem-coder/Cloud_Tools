import type { Estimation, IdVersion, Serveur } from '../donnees/modele';
import { fNombre, pluriel } from './format';
import { HEURES_MOIS, palier, parTranches, type PrixAzure, type Serie, type Taille } from './prixAzure';

export const VERSIONS: readonly IdVersion[] = ['économique', 'recommandée', 'haute disponibilité'];
/** Données utiles d'un disque, puis copies gardées 30 jours avec 2 % de changement par jour. */
const REMPLISSAGE = 0.7, RETENTION = 1.6, COEURS_SQL_MIN = 4;

export type Famille = 'Machines' | 'Licences' | 'Disques' | 'Sauvegarde' | 'Réseau' | 'Sécurité et supervision';
export interface Poste { famille: Famille; nom: string; detail: string; mensuel: number }
export interface Optimisation { nom: string; gain: number; contrepartie: string; appliquee: boolean }
export interface VersionChiffree {
  id: IdVersion; postes: Poste[];
  /** Absent si un serveur n'a pas pu être chiffré. */
  mensuel?: number; troisAns?: number; sansOptimisation?: number;
  optimisations: Optimisation[]; hypotheses: string[]; problemes: string[];
}

type Engagement = { nom: string; horaire: number };
interface Config { taille: Taille; heures: number; engagement?: Engagement; licenceWindows: boolean; licenceSql: boolean; disque: 'premium' | 'standard' }

export function choisirTaille(prix: PrixAzure, s: Serveur, petites: boolean): Taille | undefined {
  if (s.taille) return prix.tailles.find((t) => t.nom === s.taille);
  const series: Serie[] = petites ? ['B', 'Dl', 'D', 'E'] : ['Dl', 'D', 'E'];
  const cle = s.systeme === 'windows' ? 'windows' : 'linux';
  return prix.tailles.filter((t) => series.includes(t.serie) && t.vcpu >= s.vcpu && t.memoire >= s.memoire).sort((a, b) => a[cle] - b[cle] || a.vcpu - b.vcpu)[0];
}

export interface OffreEngagement extends Engagement { remise: number; /** Part du temps d'usage au-delà de laquelle l'engagement est rentable. */ seuil: number; rentable: boolean }
/** Réservation si les machines sont stables, plan d'économies si elles peuvent changer. */
export function offreEngagement(t: Taille, usage: Serveur['usage'], annees: 1 | 3, heures: number): OffreEngagement | undefined {
  const plan = usage === 'évolutif', horaire = plan ? (annees === 1 ? t.plan1 : t.plan3) : annees === 1 ? t.reservation1 : t.reservation3;
  if (horaire === undefined || t.linux <= 0) return undefined;
  const seuil = horaire / t.linux;
  return { nom: `${plan ? "plan d'économies" : 'réservation'} ${annees === 1 ? 'un an' : 'trois ans'}`, horaire, remise: 1 - seuil, seuil, rentable: heures / HEURES_MOIS > seuil };
}

const disquesDe = (s: Serveur) => [s.disqueSysteme, ...(s.disqueDonnees ? [s.disqueDonnees] : [])];
const coeursSql = (t: Taille) => Math.max(COEURS_SQL_MIN, t.vcpu);

/** Coût mensuel d'une machine, séparé par nature. */
function cout(prix: PrixAzure, s: Serveur, c: Config) {
  const machine = c.engagement ? c.engagement.horaire * HEURES_MOIS : c.taille.linux * c.heures;
  const windows = s.systeme === 'windows' && !c.licenceWindows ? (c.taille.windows - c.taille.linux) * c.heures : 0;
  const sql = s.sql && !c.licenceSql ? prix.sqlCoeurHeure * coeursSql(c.taille) * c.heures : 0;
  const disques = disquesDe(s).reduce((t, go) => t + (palier(go, prix.disques[c.disque])?.mois ?? 0), 0);
  return { machine, windows, sql, disques, total: machine + windows + sql + disques };
}

/** Une instance protégée compte pour moitié jusqu'à 50 Go, pour une jusqu'à 500 Go, puis une de plus par tranche de 500 Go. */
export const instancesProtegees = (go: number): number => (go <= 50 ? 0.5 : Math.max(1, Math.ceil(go / 500)));

const CONTREPARTIES = {
  taille: 'La puissance maximale ne tient que par pointes. À éviter si le processeur travaille en continu.',
  arret: "La machine est éteinte hors des heures prévues. Il faut programmer l'arrêt et le démarrage.",
  reservation: "Le montant est dû chaque mois, même si la machine est éteinte ou supprimée. Une réservation achetée après le 1er février 2027 ne peut plus être échangée.",
  plan: 'Une dépense horaire minimale est due pendant toute la durée, sans annulation ni remboursement. En revanche, les machines peuvent changer.',
  windows: "Il faut des licences Windows Server avec Software Assurance, ou en abonnement : 8 licences de cœur au moins par machine. Vérifiez-les avant de signer.",
  sql: 'Il faut des licences SQL Server avec Software Assurance, ou en abonnement. Vérifiez-les avant de signer.',
  disque: 'Disque moins rapide, et ses transactions sont facturées en plus. Elles ne sont pas comptées ici.',
  observer: "À décider après 30 jours d'observation, quand l'usage est connu.",
} as const;

export function chiffrer(e: Estimation, prix: PrixAzure, id: IdVersion): VersionChiffree {
  const eco = id === 'économique', double = id === 'haute disponibilité', postes: Poste[] = [], problemes: string[] = [], opt = new Map<string, Optimisation>();
  const ajouter = (famille: Famille, nom: string, detail: string, mensuel: number) => { if (mensuel > 0) postes.push({ famille, nom, detail, mensuel }); };
  const noter = (nom: string, gain: number, contrepartie: string, appliquee: boolean) => {
    if (gain <= 0.005) return;
    const o = opt.get(`${nom}${appliquee}`);
    opt.set(`${nom}${appliquee}`, { nom, contrepartie, appliquee, gain: (o?.gain ?? 0) + gain });
  };
  if (!e.serveurs.length) problemes.push('Ajoutez au moins un serveur.');
  let machines = 0, instances = 0, volume = 0;
  for (const s of e.serveurs) {
    const petites = s.charge === 'légère' || eco, taille = choisirTaille(prix, s, petites), base = s.charge === 'légère' ? taille : choisirTaille(prix, s, false);
    const disque = eco || s.environnement === 'test' ? 'standard' : 'premium', nom = s.nom || 'Serveur';
    if (!taille || !base) { problemes.push(s.taille ? `${nom} : la taille ${s.taille} n'est plus dans le relevé de prix.` : `${nom} : aucune taille du relevé ne va jusqu'à ${fNombre(s.vcpu)} processeurs et ${fNombre(s.memoire)} Go.`); continue; }
    if (disquesDe(s).some((go) => !palier(go, prix.disques[disque]))) { problemes.push(`${nom} : ce disque dépasse la plus grande taille du relevé. Répartissez-le sur plusieurs serveurs.`); continue; }
    const n = s.nombre * (double && s.environnement === 'production' ? 2 : 1);
    machines += n;

    // Chaque levier est appliqué à la suite du précédent : la somme des gains est exacte.
    let c: Config = { taille: base, heures: HEURES_MOIS, licenceWindows: false, licenceSql: false, disque: s.environnement === 'test' ? 'standard' : 'premium' };
    const passer = (suite: Partial<Config>, nomLevier: string, contrepartie: string) => { const apres = { ...c, ...suite }; noter(nomLevier, n * (cout(prix, s, c).total - cout(prix, s, apres).total), contrepartie, true); c = apres; };
    passer({ taille }, 'Machines à puissance variable (série B)', CONTREPARTIES.taille);
    if (s.heures < HEURES_MOIS) passer({ heures: s.heures }, "Arrêt automatique hors des heures d'usage", CONTREPARTIES.arret);
    const engagement = offreEngagement(taille, s.usage, eco ? 3 : 1, s.heures);
    if (engagement?.rentable) {
      const sur3 = offreEngagement(taille, s.usage, 3, s.heures), contrepartie = s.usage === 'évolutif' ? CONTREPARTIES.plan : CONTREPARTIES.reservation;
      const titre = (o: OffreEngagement) => `${o.nom.charAt(0).toUpperCase()}${o.nom.slice(1)}`;
      if (s.usage === 'incertain') noter(titre(engagement), n * (taille.linux * s.heures - engagement.horaire * HEURES_MOIS), CONTREPARTIES.observer, false);
      else {
        passer({ engagement }, titre(engagement), contrepartie);
        if (!eco && sur3) noter(`${titre(sur3)}, au lieu d'un an`, n * (engagement.horaire - sur3.horaire) * HEURES_MOIS, contrepartie, false);
      }
    }
    const sans = cout(prix, s, c);
    if (e.licenceWindows) passer({ licenceWindows: true }, 'Azure Hybrid Benefit, Windows Server', CONTREPARTIES.windows); else noter('Azure Hybrid Benefit, Windows Server', n * sans.windows, CONTREPARTIES.windows, false);
    if (e.licenceSql) passer({ licenceSql: true }, 'Azure Hybrid Benefit, SQL Server', CONTREPARTIES.sql); else noter('Azure Hybrid Benefit, SQL Server', n * sans.sql, CONTREPARTIES.sql, false);
    passer({ disque }, 'Disques Standard SSD en production', CONTREPARTIES.disque);

    const final = cout(prix, s, c), fois = n > 1 ? `${n} × ` : '';
    ajouter('Machines', nom, `${fois}${taille.nom} (${taille.vcpu} processeurs, ${fNombre(taille.memoire)} Go), ${c.engagement ? c.engagement.nom : `à l'usage, ${fNombre(s.heures)} h par mois`}`, n * final.machine);
    ajouter('Licences', nom, `${fois}Windows Server inclus dans la machine, ${fNombre(s.heures)} h par mois`, n * final.windows);
    ajouter('Licences', nom, `${fois}SQL Server Standard, ${coeursSql(taille)} cœurs, ${fNombre(s.heures)} h par mois`, n * final.sql);
    for (const go of disquesDe(s)) { const p = palier(go, prix.disques[disque]); if (p) ajouter('Disques', nom, `${fois}${disque === 'premium' ? 'Premium' : 'Standard'} SSD ${p.nom}, ${fNombre(p.go)} Go`, n * p.mois); }
    const utile = disquesDe(s).reduce((a, b) => a + b, 0) * REMPLISSAGE;
    // La seconde machine d'une paire contient les mêmes données : une seule est sauvegardée.
    instances += s.nombre * instancesProtegees(utile); volume += s.nombre * utile * RETENTION;
  }
  const copie = eco ? 'LRS' : 'GRS', go = e.sauvegarde.volume ?? volume;
  if (e.sauvegarde.active && machines) {
    ajouter('Sauvegarde', 'Azure Backup, machines protégées', `${String(instances).replace('.', ',')} instance${instances >= 2 ? 's' : ''} facturée${instances >= 2 ? 's' : ''}`, instances * prix.sauvegarde.instanceMois);
    ajouter('Sauvegarde', 'Azure Backup, stockage', `${fNombre(go)} Go, ${eco ? 'copies dans un seul centre (LRS)' : 'copies dans deux régions (GRS)'}`, go * (eco ? prix.sauvegarde.lrsGo : prix.sauvegarde.grsGo));
  }
  const r = e.reseau, x = prix.reseau, h = HEURES_MOIS;
  ajouter('Réseau', 'Trafic sortant', `${fNombre(r.sortie)} Go par mois vers Internet`, parTranches(r.sortie, x.sortie));
  ajouter('Réseau', 'Adresses IP publiques', `${fNombre(r.ip)} × Standard statique`, r.ip * x.ipHeure * h);
  if (r.vpn) ajouter('Réseau', 'Passerelle VPN', 'VpnGw1AZ, allumée en continu', x.vpnHeure * h);
  if (r.pareFeu) ajouter('Réseau', 'Azure Firewall', 'Basic, allumé en continu, hors volume traité', x.pareFeuHeure * h);
  if (r.bastion) ajouter('Réseau', 'Azure Bastion', 'Basic, allumé en continu', x.bastionHeure * h);
  if (double && e.serveurs.some((s) => s.environnement === 'production')) ajouter('Réseau', "Répartiteur de charge", "Standard, jusqu'à 5 règles, hors volume traité", x.equilibreurHeure * h);
  const heuresServeurs = e.serveurs.reduce((t, s) => t + s.heures * s.nombre * (double && s.environnement === 'production' ? 2 : 1), 0);
  if (e.securite.defender !== 'aucun') ajouter('Sécurité et supervision', 'Defender for Servers', `${e.securite.defender === 'p1' ? 'Plan 1' : 'Plan 2'}, ${pluriel(machines, 'serveur')}`, heuresServeurs * (e.securite.defender === 'p1' ? prix.securite.p1Heure : prix.securite.p2Heure));
  ajouter('Sécurité et supervision', 'Azure Monitor, journaux', `${fNombre(machines * e.securite.journaux)} Go par mois`, parTranches(machines * e.securite.journaux, prix.securite.journaux));

  const optimisations = [...opt.values()].sort((a, b) => b.gain - a.gain), appliquees = optimisations.filter((o) => o.appliquee).reduce((s, o) => s + o.gain, 0);
  const mensuel = problemes.length ? undefined : postes.reduce((s, p) => s + p.mensuel, 0);
  const hypotheses = [
    // Un prix majoré n'est plus un prix public : le client ne doit pas lire le contraire.
    `${e.majoration > 0 ? 'Prix proposés, établis à partir des prix Azure' : 'Prix publics Azure'}, hors taxes, région ${prix.region}. Un mois compte 730 heures.`,
    'Le coût sur trois ans suppose des prix constants, et des engagements renouvelés au même prix.',
    eco ? 'Engagement de trois ans pour les machines qui le justifient, disques Standard SSD, sauvegarde dans un seul centre.'
      : double ? 'Chaque serveur de production est doublé dans une autre zone, avec un répartiteur de charge. Vos applications doivent accepter ce fonctionnement. Engagement d\'un an.'
        : "Engagement d'un an pour les machines qui le justifient, disques Premium SSD en production, sauvegarde dans deux régions.",
    ...(e.sauvegarde.active && machines ? [e.sauvegarde.volume === undefined ? `Volume de sauvegarde estimé (${copie}) : disques remplis à 70 %, copies gardées 30 jours, 2 % de changement par jour.` : `Volume de sauvegarde saisi (${copie}).`] : []),
    `Non compris : support Microsoft payant, migration, licences d'accès des utilisateurs${e.reseau.vpn ? ', abonnement Internet du site' : ''}.`,
  ];
  return { id, postes, mensuel, troisAns: mensuel === undefined ? undefined : mensuel * 36, sansOptimisation: mensuel === undefined ? undefined : mensuel + appliquees, optimisations, hypotheses, problemes };
}

export interface Tarif { client: number; achat?: number; marge?: number; taux?: number }
/** Sans remise connue chez le grossiste, l'achat et la marge restent à compléter. */
export function tarif(mensuel: number, majoration: number, remise: number | undefined): Tarif {
  const client = mensuel * (1 + majoration / 100), achat = remise === undefined ? undefined : mensuel * (1 - remise / 100), marge = achat === undefined ? undefined : client - achat;
  return { client, achat, marge, taux: marge === undefined || client <= 0 ? undefined : (marge / client) * 100 };
}

/** Ce qu'un projet Azure doit toujours prévoir, et ce que l'estimation couvre déjà. */
export function aPrevoir(e: Estimation): { nom: string; fait: boolean; conseil: string }[] {
  return [
    { nom: 'Trafic sortant', fait: e.reseau.sortie > 0, conseil: 'Indiquez les Go envoyés vers Internet ou vers vos sites.' },
    { nom: 'Sauvegarde', fait: e.sauvegarde.active, conseil: 'Activez-la, ou notez par écrit que le client la refuse.' },
    { nom: 'Supervision', fait: e.securite.journaux > 0, conseil: 'Prévoyez quelques Go de journaux par serveur.' },
    { nom: 'Support', fait: (e.contrat ?? 0) > 0, conseil: 'Ajoutez votre contrat managé, qui porte le support.' },
    { nom: 'Budget et alertes', fait: false, conseil: 'À créer au démarrage : un budget par client, avec alertes à 80 % et 100 %.' },
    { nom: 'Étiquettes', fait: false, conseil: 'À poser dès le premier jour : client, application, environnement, responsable.' },
  ];
}

export function csvEstimation(e: Estimation, versions: VersionChiffree[], prix: PrixAzure, interne: { remise?: number } | undefined): (string | number)[][] {
  const arrondi = (n: number) => Math.round(n * 100) / 100, f = interne ? 1 : 1 + e.majoration / 100;
  const l: (string | number)[][] = [['Estimation', e.nom], ['Prix relevés le', prix.releveLe], ['Région', prix.region], [], ['Version', 'Famille', 'Poste', 'Détail', 'Euros par mois']];
  for (const v of versions) {
    for (const p of v.postes) l.push([v.id, p.famille, p.nom, p.detail, arrondi(p.mensuel * f)]);
    if (v.mensuel === undefined) { l.push([v.id, 'Total', 'Incomplet', v.problemes.join(' '), '']); continue; }
    const t = tarif(v.mensuel, e.majoration, interne?.remise);
    if (interne) l.push([v.id, 'Total', 'Prix public', '', arrondi(v.mensuel)]);
    l.push([v.id, 'Total', 'Prix client', '', arrondi(t.client)], [v.id, 'Total', 'Prix client sur trois ans', '', arrondi(t.client * 36)]);
    if (interne && t.achat !== undefined && t.marge !== undefined) l.push([v.id, 'Total', "Prix d'achat", '', arrondi(t.achat)], [v.id, 'Total', 'Marge', '', arrondi(t.marge)]);
  }
  l.push([], ['Hypothèses']);
  for (const v of versions) for (const h of v.hypotheses) l.push([v.id, h]);
  return l;
}
