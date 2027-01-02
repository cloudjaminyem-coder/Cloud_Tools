import { plusJours, plusMois, moisDe } from '../calculs/dates';
import { donneesVides, type Chiffre, type Donnees, type Projet, type Serveur } from './modele';

/** Revendeur, clients et chiffres entièrement fictifs. Les dates suivent le jour d'ouverture. */
export function creerExemple(auj: string): Donnees {
  const rid = 'exemple', d = donneesVides(), dernier = plusMois(moisDe(auj), -1);
  const c = (valeur: number, origine: Chiffre['origine'] = 'saisi'): Chiffre => ({ valeur, origine, le: auj });
  const dans = (n: number) => plusJours(auj, n);
  d.revendeurs.push({
    id: rid, nom: 'Horizon IT', fictif: true, creeLe: auj, voirMarges: true, remises: { 'Ingram Micro': 12, ALSO: 11.5, 'TD SYNNEX (ex-Tech Data)': 11 },
    diagnostic: {
      metier: 'infra', activites: ['msp', 'bureau'], ca: 4200000, effectif: 24, clients: 180, rec: 18, pme: '1', secteurs: ['industrie', 'services', 'btp'],
      exo: `${auj.slice(0, 4)}-01`, cible: 4800000, budget: 45000, offre: '0', com: 4, av: 1, tech: 9, mkt: 0.5, support: '1', camp: 2, contacts: 650, cas: 1,
      c_az900: 1, c_az104: 1, c_az305: 0, c_az700: 0, c_az140: 0, c_sc500: 0, c_dp300: 0, c_dp700: 0, c_ai103: 0, c_ai200: 0,
      p_migration: 3, p_sauvegarde: 5, p_avd: 1, p_securite: 1, p_data: 0, p_ia: 0, p_app: 0,
      csp: 'ind', regle: '1', desig: '0', pack: '0', services: 3, editeurs: ['m365', 'sauvegarde', 'virtualisation', 'materiel'],
      style: 'gestion', risque: '3', temps: 2, horizon: 'croissance',
    },
    objectifs: { revenu: 7000, echeance: dans(270), signatures: 12, leads: 120, leadsObtenus: 12, livraisons: 10 },
    equipe: [
      { id: 'ex-e1', nom: 'Camille (fictif)', service: 'commerce' }, { id: 'ex-e2', nom: 'Sacha (fictif)', service: 'technique' },
      { id: 'ex-e3', nom: 'Noa (fictif)', service: 'marketing' },
    ],
  });
  const clients: [string, string, string, string, number, number, number?][] = [
    ['ex-c1', 'Ateliers Fictifs du Nord', 'industrie', 'Ingram Micro', 620, 1040, 350], ['ex-c2', 'Cabinet Exemple', 'services', 'TD SYNNEX (ex-Tech Data)', 430, 690, 190],
    ['ex-c3', 'Bâti Démo', 'btp', 'ALSO', 380, 540], ['ex-c4', 'Clinique Modèle', 'sante', 'Ingram Micro', 300, 520, 190],
    ['ex-c5', 'Transports Témoin', 'transport', 'ALSO', 260, 410], ['ex-c6', 'Mairie Imaginaire', 'public', 'Ingram Micro', 210, 300],
  ];
  clients.forEach(([id, nom, secteur, grossiste, debut, fin, contrat], i) => {
    d.clients.push({ id, revendeurId: rid, nom, secteur, grossiste, ...(contrat && { contrat: c(contrat) }) });
    for (let m = 12; m >= 0; m--) {
      const mois = plusMois(dernier, -m);
      let v = Math.round(debut + ((fin - debut) * (12 - m)) / 12 + ((m * 7 + i * 13) % 5) * 6);
      if (id === 'ex-c5' && m === 0) v = 270; // baisse à signaler
      d.consommations.push({ id: `${id}|${mois}`, revendeurId: rid, clientId: id, mois, montant: c(v, 'importé') });
    }
  });
  const projet = (id: string, clientId: string, offre: string, phase: Projet['phase'], conso: number, contrat: number, forfait: number, echeance: number, points: string[], resp: string, plus: Partial<Projet> = {}) =>
    d.projets.push({ id, revendeurId: rid, clientId, offre, phase, statut: 'ouvert', points, passages: [], consommation: c(conso, 'estimé'), contrat: c(contrat, 'estimé'), forfait: c(forfait, 'estimé'), responsableId: resp, echeance: dans(echeance), risques: '', creeLe: auj, ...plus });
  projet('ex-p1', 'ex-c3', 'migration', 'vente', 650, 350, 9000, 12, ['perimetre'], 'ex-e1', { risques: 'Le devis attend la validation du comptable.' });
  projet('ex-p2', 'ex-c6', 'pra', 'avant-vente', 220, 190, 3200, 45, ['besoin', 'decideur'], 'ex-e1');
  projet('ex-p3', 'ex-c1', 'secu', 'après-vente', 300, 600, 4800, -3, ['accueil'], 'ex-e2', { signeLe: auj });
  projet('ex-p4', 'ex-c2', 'avd', 'avant-vente', 900, 420, 7500, 75, ['besoin'], 'ex-e1');
  const action = (id: string, titre: string, n: number, service: 'commerce' | 'technique' | 'marketing' | 'direction', projetId: string | undefined, responsableId: string, resultat: string) =>
    d.actions.push({ id, revendeurId: rid, titre, date: dans(n), service, projetId, responsableId, statut: 'ouverte', resultat });
  action('ex-a1', 'Relancer le devis de migration', -2, 'commerce', 'ex-p1', 'ex-e1', 'Devis signé');
  action('ex-a2', 'Tester la restauration avec le client', 5, 'technique', 'ex-p3', 'ex-e2', 'Validation écrite');
  action('ex-a3', 'Rencontrer le directeur des services', 9, 'commerce', 'ex-p2', 'ex-e1', 'Budget connu');
  action('ex-a4', 'Préparer la campagne sauvegarde', 16, 'marketing', undefined, 'ex-e3', 'Trente leads');
  d.echeances.push(
    { id: 'ex-h1', revendeurId: rid, type: 'certification', titre: 'Examen AZ-104 de Sacha', date: dans(28), aConfirmer: false, fait: false, note: '' },
    { id: 'ex-h2', revendeurId: rid, type: 'incentive', titre: 'Gain attendu sur la consommation', date: dans(40), aConfirmer: true, fait: false, note: 'Date calculée, à confirmer dans Partner Center.' },
  );
  const campagne = (id: string, titre: string, offre: string, format: string, n: number, cible: number, resultat: { leads?: number; rendezVous?: number } = {}) =>
    d.campagnes.push({ id, revendeurId: rid, titre, offre, format, date: dans(n), faite: n < 0, note: '', cible, ...resultat });
  campagne('ex-m1', 'Testez votre sauvegarde', 'pra', 'email', -60, 15, { leads: 14, rendezVous: 5 });
  campagne('ex-m2', 'Serveurs en fin de support', 'migration', 'webinaire', -25, 15, { leads: 8, rendezVous: 2 });
  campagne('ex-m3', 'Atelier sauvegarde', 'pra', 'atelier', 21, 10);
  const serveur = (id: string, nom: string, vcpu: number, memoire: number, donnees: number | undefined, plus: Partial<Serveur> = {}): Serveur => ({ id, nom, nombre: 1, environnement: 'production', vcpu, memoire, disqueSysteme: 128, disqueDonnees: donnees, systeme: 'windows', sql: false, heures: 730, charge: 'soutenue', usage: 'stable', ...plus });
  d.estimations.push({
    id: 'ex-e10', revendeurId: rid, nom: 'Migration de quatre serveurs', projetId: 'ex-p1', creeLe: auj, licenceWindows: true, licenceSql: false, sauvegarde: { active: true },
    reseau: { sortie: 200, ip: 1, vpn: true, pareFeu: false, bastion: false }, securite: { defender: 'p2', journaux: 5 }, majoration: 0, grossiste: 'ALSO', contrat: 350, version: 'recommandée',
    serveurs: [serveur('s1', 'Annuaire', 2, 4, undefined, { charge: 'légère' }), serveur('s2', 'Fichiers', 2, 8, 1024), serveur('s3', 'Application métier', 4, 16, 256, { usage: 'évolutif' }), serveur('s4', 'Recette', 2, 8, undefined, { environnement: 'test', heures: 217, charge: 'légère' })],
  });
  d.audits.push({ id: 'ex-u1', revendeurId: rid, clientId: 'ex-c5', le: auj, constats: [
    { id: 'k1', type: 'disque', ressource: 'Anciens disques de test', quantite: 2, disque: 'premium', go: 512, fait: false },
    { id: 'k2', type: 'ip', ressource: 'Adresses sans machine', quantite: 3, fait: true },
    { id: 'k3', type: 'réservation', ressource: 'Réservation de 2025', quantite: 1, cout: 140, usage: 60, fait: false },
    { id: 'k4', type: 'snapshot', ressource: 'Copies avant migration', quantite: 1, fait: false },
  ] });
  const fini = (module: string, projetId: string, reponse: string) => d.progressions.push({ id: `${rid}|${module}`, revendeurId: rid, module, le: auj, projetId, reponse });
  fini('bases', 'ex-p1', 'Vos serveurs quittent le local. Vos équipes ouvrent les mêmes applications. Nous surveillons et nous sauvegardons chaque nuit.');
  fini('declics', 'ex-p2', "Questionnaire d'assurance reçu. Première question : à quand remonte votre dernier test de restauration ?");
  for (let m = 5; m >= 0; m--) for (const [g, a] of [['Ingram Micro', 1500], ['ALSO', 800], ['TD SYNNEX (ex-Tech Data)', 590]] as const) {
    const mois = plusMois(dernier, -m), achat = a + (5 - m) * 20;
    d.achatsVentes.push({ id: `${rid}|${mois}|${g}`, revendeurId: rid, mois, grossiste: g, achat: c(achat, 'importé'), vente: c(Math.round(achat * (g === 'ALSO' ? 1.14 : 1.11)), 'importé') });
  }
  return d;
}
