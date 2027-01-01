// Moteur de calcul : fonctions pures, sans accès à la page. Chaque règle est affichée à l'utilisateur dans l'application.
const n = v => { const x = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(x) && x > 0 ? x : 0; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const has = (d, k, v) => Array.isArray(d[k]) && d[k].includes(v);
const lib = (liste, k) => (liste.find(x => x[0] === k) || ["", ""])[1];

// --- Notes sur 100 par service -------------------------------------------------
function notes(d) {
  const c = (l, max, part, aide) => ({ l, max, pts: Math.round(max * clamp(part, 0, 1)), aide });
  const packOk = d.pack === "1" || d.desig === "1" || d.desig === "2";
  const spec = ["az700", "az140", "sc500", "dp300", "dp700", "ai103", "ai200"].reduce((s, k) => s + n(d["c_" + k]), 0);
  const projets = PROJETS.reduce((s, p) => s + n(d["p_" + p[0]]), 0);
  const o = {
    direction: [
      c("Revenu récurrent", 25, n(d.rec) / 40, "Le maximum est atteint à 40 % du chiffre d'affaires."),
      c("Objectif et budget fixés", 20, (n(d.cible) > n(d.ca) ? .5 : 0) + (n(d.budget) ? .5 : 0), "Fixer un chiffre d'affaires en hausse et un budget."),
      c("Temps du dirigeant", 20, n(d.temps) / 4, "Le maximum est atteint à 4 jours par mois."),
      c("Appétit pour investir", 15, n(d.risque) / 5, "Selon le profil déclaré du dirigeant."),
      c("Compte partenaire en règle", 20, d.csp !== "non" && d.regle === "1" ? 1 : 0, "Être revendeur CSP, inscrit et sécurisé par MFA.")],
    commerce: [
      c("Force de vente", 20, n(d.com) / 2, "Au moins deux commerciaux."),
      c("Commerciaux certifiés AZ-900", 20, n(d.com) ? n(d.c_az900) / n(d.com) : 0, "Un certifié par commercial."),
      c("Offre packagée", 20, n(d.offre) / 2, "Une offre avec un prix affiché."),
      c("Base clients équipée", 20, n(d.clients) ? n(d.az) / n(d.clients) / .2 : 0, "Le maximum est atteint à 20 % de clients Azure."),
      c("Affaires en cours", 20, n(d.pipe) / 10, "Le maximum est atteint à 10 projets qualifiés.")],
    marketing: [
      c("Temps marketing", 25, n(d.mkt), "Une personne à temps plein."),
      c("Régularité des campagnes", 25, n(d.camp) / 4, "Une campagne par trimestre."),
      c("Base de contacts", 20, n(d.contacts) / 1000, "Le maximum est atteint à 1 000 contacts."),
      c("Cas clients", 15, n(d.cas) / 3, "Trois cas publiés."),
      c("Accès aux outils Microsoft", 15, packOk ? 1 : 0, "Un pack d'avantages ou une désignation.")],
    technique: [
      c("Administrateurs AZ-104", 25, n(d.c_az104) / 2, "Deux personnes, pour couvrir les absences."),
      c("Architecte AZ-305", 20, n(d.c_az305), "Une personne."),
      c("Certifications de spécialité", 15, spec / 3, "Trois certifications."),
      c("Projets livrés", 25, projets / 8, "Le maximum est atteint à huit projets."),
      c("Support sous contrat", 15, n(d.support) / 2, "Contrat avec astreinte.")]
  };
  const r = {};
  for (const k in o) r[k] = { criteres: o[k], note: o[k].reduce((s, x) => s + x.pts, 0) };
  r.moyenne = Math.round((r.direction.note + r.commerce.note + r.marketing.note + r.technique.note) / 4);
  return r;
}

function profil(d, N = notes(d)) {
  const t = N.technique.note, c = N.commerce.note, m = N.moyenne;
  let id, pourquoi;
  if (Math.min(t, c, N.marketing.note, N.direction.note) >= 50 && m >= 65) { id = "accel"; pourquoi = `la moyenne des services atteint ${m} sur 100 et aucun n'est sous 50`; }
  else if (!n(d.az)) { id = "explo"; pourquoi = "aucun client n'utilise encore Azure"; }
  else if (n(d.rec) >= 35 || (d.metier === "msp" && n(d.rec) >= 25)) { id = "infog"; pourquoi = `le récurrent pèse déjà ${n(d.rec)} % du chiffre d'affaires`; }
  else if (t >= 55 && c < 45) { id = "discret"; pourquoi = `la technique (${t}) devance nettement le commerce (${c})`; }
  else if (c >= 50 && t < 45) { id = "vendeur"; pourquoi = `le commerce (${c}) devance la technique (${t})`; }
  else { id = "bascule"; pourquoi = `le récurrent pèse ${n(d.rec)} % du chiffre d'affaires et ${n(d.az)} clients utilisent déjà Azure`; }
  return { id, pourquoi, ...PROFILS[id] };
}

// --- Offres prioritaires --------------------------------------------------------
function offres(d) {
  return OFFRES.map(o => {
    const autres = (d.activites || []).filter(a => a !== d.metier).map(a => o.fit[a] || 0);
    const metier = (o.fit[d.metier] || 0) * 8 + (autres.length ? Math.max(...autres) * 2 : 0);          // 50
    const comp = 20 * o.certs.filter(k => n(d["c_" + k])).length / o.certs.length;                       // 20
    const exp = clamp(o.projets.reduce((s, p) => s + n(d["p_" + p]), 0), 0, 4) * 4;                       // 16
    const sect = (d.secteurs || []).some(s => o.sect.includes(s)) ? 8 : 0;                                // 8
    const ed = o.edit.some(e => has(d, "editeurs", e)) ? 6 : 0;                                          // 6
    const raisons = [];
    if (metier >= 36) raisons.push("proche de votre métier");
    if (exp >= 8) raisons.push("déjà livrée");
    if (comp >= 10) raisons.push("compétence présente");
    if (sect) raisons.push("adaptée à vos secteurs");
    if (ed) raisons.push("prolonge un partenariat existant");
    const manque = o.certs.filter(k => !n(d["c_" + k])).map(k => CERTS.find(c => c.id === k).nom);
    return { ...o, score: Math.round(metier + comp + exp + sect + ed), raisons, manque };
  }).sort((a, b) => b.score - a.score);
}

// --- Hypothèses du simulateur ----------------------------------------------------
const HYP = [
  ["nouveaux", "Nouveaux clients Azure, année 1", "clients"], ["accel", "Hausse annuelle des signatures", "%"],
  ["acr", "Consommation Azure par client", "€ par mois"], ["contrat", "Clients sous contrat managé", "%"],
  ["svc", "Contrat managé par client", "€ par mois"], ["projet", "Projet initial par client", "€"],
  ["perte", "Clients perdus chaque année", "%"], ["mAz", "Marge sur la revente Azure", "%"],
  ["mSvc", "Marge sur le contrat managé", "%"], ["mPro", "Marge sur les projets", "%"],
  ["tRdv", "Leads devenant un rendez-vous", "%"], ["tSign", "Rendez-vous devenant une signature", "%"],
  ["dispo", "Temps technique disponible pour Azure", "%"], ["usd", "Valeur d'un dollar", "€"]];
function hypAuto(d, N = notes(d), top = offres(d).slice(0, 3)) {
  const moy = k => top.reduce((s, o) => s + o[k], 0) / top.length;
  const arr = (x, p) => Math.round(x / p) * p;
  const parVente = Math.max(n(d.com), .5) * 3 * (.5 + N.commerce.note / 100);
  const parTech = Math.max(n(d.tech), .5) * 210 * .2 / moy("jours");
  const parBase = Math.max(3, n(d.clients) * .1);
  return { nouveaux: Math.max(1, Math.round(Math.min(parVente, parTech, parBase))), accel: 15, acr: arr(moy("acr"), 10), contrat: 70, svc: arr(moy("svc"), 10), projet: arr(moy("projet"), 100), perte: 6, mAz: 10, mSvc: 45, mPro: 35, tRdv: 35, tSign: 25, dispo: 20, usd: .9 };
}
function hyp(d) {
  const a = hypAuto(d), r = { ...a };
  for (const [k] of HYP) if (d.h && d.h[k] !== undefined && d.h[k] !== "") r[k] = n(d.h[k]);
  return r;
}
const SCEN = { prudent: ["Prudent", .7], cible: ["Cible", 1], ambitieux: ["Ambitieux", 1.3] };

function projection(d, scen = "cible") {
  const h = hyp(d), f = SCEN[scen][1], garde = 1 - clamp(h.perte, 0, 100) / 100, p = k => h[k] / 100;
  const jours = offres(d).slice(0, 3).reduce((s, o) => s + o.jours, 0) / 3;
  let cl = n(d.az), acr = n(d.acr), ctr = 0; const out = [];
  for (let a = 1; a <= 9; a++) {
    const nouv = h.nouveaux * f * Math.pow(1 + p("accel"), a - 1);
    const cl1 = cl * garde + nouv, acr1 = acr * garde + nouv * h.acr, ctr1 = ctr * garde + nouv * p("contrat");
    const azure = 6 * (acr + acr1), svc = 6 * (ctr + ctr1) * h.svc, projets = nouv * h.projet;
    const marge = azure * p("mAz") + svc * p("mSvc") + projets * p("mPro");
    const margeRec = azure * p("mAz") + svc * p("mSvc");
    const charge = nouv * jours + 6 * (ctr + ctr1) * .5; // une demi-journée d'exploitation par client et par mois
    out.push({ a, nouv: Math.round(nouv), clients: Math.round(cl1), contrats: Math.round(ctr1), acr: acr1, azure, svc, projets, rec: azure + svc, total: azure + svc + projets, marge, margeRec, charge, etp: charge / 210 });
    cl = cl1; acr = acr1; ctr = ctr1;
  }
  return out;
}

// --- Score partenaire Microsoft (règles publiées sur Microsoft Learn) --------------
const SCORES = { infra: "Infrastructure", data: "Data et IA", digital: "Applications" };
function scorePartenaire(d, zone) {
  const pme = d.pme === "1", c = k => Math.floor(n(d["c_" + k]));
  const perso = (porte, liste, maxPts) => { // porte : certification exigée d'abord
    if (pme) return c(porte) >= 1 ? Math.min(maxPts, 4 + 4 * liste.reduce((s, k) => s + c(k), 0)) : 0;
    return c(porte) >= 2 ? Math.min(maxPts, 4 * liste.reduce((s, k) => s + c(k), 0)) : 0;
  };
  const crit = [["Clients gagnés", clamp(Math.floor(n(d.az) - n(d.az0)) * 10, 0, 30), 30]];
  if (zone === "infra") crit.push(["Compétences intermédiaires", perso("az104", ["az700"], 20), 20], ["Compétences avancées", perso("az305", ["az140"], 20), 20]);
  if (zone === "digital") crit.push(["Compétences intermédiaires", perso("az104", ["ai200"], 20), 20], ["Compétences avancées", perso("az305", [], 20), 20]);
  if (zone === "data") {
    const sp = c("dp300") + c("dp700") + c("ai103") + c("ai200") * 0;
    const ok = pme ? c("az104") >= 1 && c("az305") >= 1 : c("az104") >= 2 && c("az305") >= 2;
    crit.push(["Compétences", pme ? Math.min(40, (c("az104") ? 4 : 0) + (c("az104") && c("az305") ? 4 : 0) + (ok ? 4 * sp : 0)) : ok ? Math.min(40, 4 * sp) : 0, 40]);
  }
  const ttmUsd = 6 * (n(d.acr) + n(d.acr0)) / hyp(d).usd;
  const cr = n(d.acr0) && ttmUsd >= 1000 ? (n(d.acr) - n(d.acr0)) / n(d.acr0) * 100 : 0;
  crit.push(["Croissance d'usage", clamp(Math.floor(cr), 0, 20), 20], ["Services déployés", clamp(Math.floor(n(d.services)) * 2, 0, 10), 10]);
  const total = crit.reduce((s, x) => s + x[1], 0);
  return { crit, total, complet: crit.every(x => x[1] > 0), ok: total >= 70 && crit.every(x => x[1] > 0) };
}

function planCertifs(d) {
  const top = offres(d).slice(0, 3), pme = d.pme === "1";
  const cible = { az900: Math.ceil(n(d.com)) + Math.ceil(n(d.mkt)), az104: 2, az305: pme ? 1 : 2, az700: 1 };
  if (!pme) cible.az140 = 1;
  top.forEach(o => o.certs.forEach(k => cible[k] = Math.max(cible[k] || 0, 1)));
  const tri = { az900: 1, az104: 1, az305: 2, az700: 3 };
  return Object.entries(cible).map(([id, but]) => {
    const c = CERTS.find(x => x.id === id), a = Math.floor(n(d["c_" + id]));
    return { ...c, a, but, manque: Math.max(0, but - a), tri: tri[id] || 4, jours: c.jours * Math.max(0, but - a) };
  }).filter(c => c.manque).sort((a, b) => a.tri - b.tri);
}
// État projeté dans un an si le plan cible est tenu
function dansUnAn(d) {
  const y = projection(d)[0], r = { ...d, az0: n(d.az), az: y.clients, acr0: n(d.acr), acr: y.acr, services: Math.max(n(d.services), 5) };
  planCertifs(d).forEach(c => r["c_" + c.id] = c.but);
  return r;
}

function incentives(d) {
  const h = hyp(d), y = projection(d)[0], ttm = 6 * (n(d.acr) + n(d.acr0)) / h.usd;
  const best = Math.max(...Object.keys(SCORES).map(z => scorePartenaire(d, z).total));
  const conds = [["Revendeur CSP indirect", d.csp === "ind"], ["Désignation Azure, ou 25 points dans un domaine", d.desig === "1" || best >= 25], ["25 000 USD de revenu Azure sur 12 mois", ttm >= 25000]];
  const base = y.azure * .03, accel = Math.max(0, y.azure - 12 * n(d.acr)) * .07;
  return { conds, ok: conds.every(c => c[1]), base, accel, total: base + accel, ttm };
}

function entonnoir(d) {
  const h = hyp(d), s = projection(d)[0].nouv, rdv = Math.ceil(s / Math.max(.01, h.tSign / 100)), leads = Math.ceil(rdv / Math.max(.01, h.tRdv / 100));
  return { signatures: s, rdv, leads };
}
function capacite(d) {
  const h = hyp(d), y = projection(d)[0], dispo = n(d.tech) * 210 * h.dispo / 100, form = planCertifs(d).filter(c => c.id !== "az900").reduce((s, c) => s + c.jours, 0);
  return { dispo, projets: y.charge, form, besoin: y.charge + form, ok: dispo >= y.charge + form };
}

// --- Calendrier --------------------------------------------------------------------
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function debut(d) { const m = /^(\d{4})-(\d{2})/.exec(d.exo || ""); if (m && +m[2] >= 1 && +m[2] <= 12) return [+m[1], +m[2] - 1]; const t = new Date(); return [t.getFullYear(), t.getMonth()]; }
function mois(d, i) { const [a, m] = debut(d); return MOIS[(m + i) % 12] + " " + (a + Math.floor((m + i) / 12)); }
function avancement(d, auj = new Date()) { const [a, m] = debut(d); return clamp((auj - new Date(a, m, 1)) / (new Date(a + 1, m, 1) - new Date(a, m, 1)), 0, 1); }

// --- Actions des 12 mois --------------------------------------------------------------
function actions(d) {
  const top = offres(d), [o1, o2] = top, e = entonnoir(d), cp = capacite(d), certs = planCertifs(d), L = [];
  const add = (si, id, svc, m, t, pourquoi, kpi) => { if (si) L.push({ id, svc, m, q: Math.floor(m / 3) + 1, t, pourquoi, kpi }); };
  const pk = d.pack === "1" || d.desig !== "0";
  add(1, "d1", "direction", 0, "Nommer un responsable Azure et fixer un comité mensuel", "Sans pilote, le quotidien reprend le dessus.", "Un nom et douze dates au calendrier");
  add(d.csp === "non", "d2", "direction", 0, "Signer comme revendeur CSP avec un distributeur", "C'est la condition pour facturer Azure chaque mois.", "Compte CSP actif");
  add(d.regle !== "1", "d3", "direction", 0, "Mettre le compte partenaire en règle", "Un compte non conforme peut perdre son autorisation CSP.", "Aucune alerte dans Partner Center");
  add(1, "d4", "direction", 1, "Adapter les primes commerciales au récurrent", "Un commercial vend ce qui le rémunère.", "Règle de prime écrite");
  add(!cp.ok, "d5", "direction", 2, "Choisir entre recruter et sous-traiter la livraison", "La charge prévue dépasse le temps technique disponible.", "Décision prise et budgétée");
  add(1, "d6", "direction", 6, "Faire la revue de mi-année et réallouer le budget", "Renforcer ce qui signe, arrêter le reste.", "Compte rendu d'une page");
  add(1, "d7", "direction", 11, "Fixer le plan de l'année suivante", "Les objectifs se construisent sur le réalisé.", "Plan validé");
  add(d.offre !== "2", "c1", "commerce", 0, `Afficher un prix pour l'offre « ${o1.nom} »`, "Une offre avec un prix raccourcit la décision.", "Fiche d'une page avec prix");
  add(1, "c2", "commerce", 0, "Classer les clients selon les déclics d'achat", "Les premières signatures viennent des clients existants.", `${Math.min(Math.round(n(d.clients)) || 30, 30)} comptes classés`);
  add(1, "c3", "commerce", 1, `Tenir ${Math.max(1, Math.ceil(e.rdv / 11))} rendez-vous de découverte par mois`, `Il faut ${e.rdv} rendez-vous pour ${e.signatures} signatures.`, `${e.rdv} rendez-vous sur l'année`);
  add(1, "c4", "commerce", 4, `Proposer « ${o2.nom} » aux premiers clients signés`, "Un second service fidélise et augmente la consommation.", "Une proposition par client équipé");
  add(1, "c5", "commerce", 8, "Convertir les projets en contrats managés", "Le contrat sécurise la marge mensuelle.", `${Math.round(hyp(d).contrat)} % des clients sous contrat`);
  add(!pk, "m1", "marketing", 0, "Souscrire un pack d'avantages partenaire", "Il ouvre Partner Marketing Center Pro et des crédits Azure.", "Accès activé");
  add(1, "m2", "marketing", 1, `Lancer la campagne « ${o1.nom} »`, "Un seul message, pour une seule cible.", `${Math.ceil(e.leads / 4)} leads sur le trimestre`);
  add(n(d.contacts) < 1000, "m3", "marketing", 2, "Nettoyer et compléter la base de contacts", "La taille de la base limite le nombre de leads.", "1 000 contacts joignables");
  add(n(d.cas) < 3, "m4", "marketing", 5, "Publier un cas client Azure", "La preuve locale rassure plus qu'une brochure.", "Un cas chiffré, validé par le client");
  add(1, "m5", "marketing", 6, `Organiser un atelier client sur « ${o2.nom} »`, "Un petit format en présentiel crée des rendez-vous.", "Dix clients présents");
  add(1, "m6", "marketing", 9, "Relancer les leads restés sans suite", "Un lead froid peut mûrir en six mois.", "Tous les leads relancés");
  certs.forEach(c => { const m = { 1: 1, 2: 4, 3: 6, 4: 7 }[c.tri]; add(1, "t_" + c.id, c.id === "az900" ? "commerce" : "technique", m, `Certifier ${c.manque} personne${c.manque > 1 ? "s" : ""} ${c.nom}`, `${c.titre}. Profil : ${c.qui.toLowerCase()}.`, `${c.but} certifié${c.but > 1 ? "s" : ""} au total`); });
  add(1, "t1", "technique", 0, "Écrire le modèle de zone d'accueil Azure", "Réutiliser le même socle réduit le temps et les erreurs.", "Modèle testé en interne");
  add(1, "t2", "technique", 2, `Livrer un pilote « ${o1.nom} »`, "Un premier projet cadré sert de référence.", "Pilote accepté par le client");
  add(1, "t3", "technique", 5, "Standardiser le contrat d'exploitation", "Même rapport, mêmes tests, pour tous les clients.", "Rapport mensuel type");
  add(1, "t4", "technique", 9, "Optimiser les coûts des clients en place", "Un client qui paie le juste prix reste.", "Une revue par client");
  return L.sort((a, b) => a.m - b.m);
}

function indicateurs(d) {
  const y = projection(d)[0], e = entonnoir(d), nbC = planCertifs(d).reduce((s, c) => s + c.manque, 0);
  return {
    direction: [["rec", "Revenu récurrent Azure", y.rec, "€"], ["marge", "Marge brute Azure", y.marge, "€"]],
    commerce: [["rdv", "Rendez-vous de découverte", e.rdv, ""], ["sign", "Nouveaux clients signés", y.nouv, ""]],
    marketing: [["leads", "Leads qualifiés", e.leads, ""], ["camp", "Campagnes lancées", 4, ""]],
    technique: [["certs", "Certifications obtenues", nbC, ""], ["proj", "Projets livrés", y.nouv, ""]]
  };
}

function decisions(d) {
  const L = [], cp = capacite(d), y = projection(d), N = notes(d), inc = incentives(d), top = offres(d);
  const add = (si, p, t, pq, sinon, vue) => si && L.push({ p, t, pq, sinon, vue });
  add(d.csp === "non", 100, "Devenir revendeur CSP", "Azure ne peut pas être facturé en abonnement sans ce statut.", "Aucun revenu récurrent Azure possible.", "programmes");
  add(d.regle !== "1", 95, "Régulariser le compte partenaire", "Inscription et MFA sont contrôlées par Microsoft.", "L'autorisation CSP peut être retirée.", "programmes");
  add(!cp.ok, 90, "Recruter, former ou sous-traiter", `Le plan demande ${Math.round(cp.besoin)} jours techniques, pour ${Math.round(cp.dispo)} disponibles.`, "Des projets signés mais livrés en retard.", "technique");
  add(n(d.temps) < 4, 80, "Réserver quatre jours par mois au projet", `Le dirigeant y consacre ${n(d.temps)} jour${n(d.temps) > 1 ? "s" : ""} aujourd'hui.`, "Les arbitrages attendent et l'élan retombe.", "plan");
  add(d.offre !== "2", 75, `Commencer par une seule offre : ${top[0].nom.toLowerCase()}`, `Elle obtient ${top[0].score} sur 100 pour ce revendeur.`, "Chaque devis repart de zéro.", "commerce");
  add(!n(d.budget), 72, "Fixer un budget de développement", "Formation et campagnes doivent être financées avant les premiers revenus.", "Le plan reste une intention.", "plan");
  add(!inc.ok && d.csp === "ind", 65, "Atteindre les conditions des incentives", `Potentiel estimé à ${Math.round(inc.total / 100) * 100} € la première année.`, "Ce montant n'est pas perçu.", "programmes");
  add(N.marketing.note < 50, 60, "Donner un temps fixe au marketing", `La note marketing est de ${N.marketing.note} sur 100.`, "Les commerciaux prospectent sans leads.", "marketing");
  add(d.horizon === "transmission", 58, "Documenter les contrats récurrents", "Un repreneur valorise des revenus prouvés et transférables.", "Une valeur de cession plus difficile à défendre.", "plan");
  add(1, 40, "Valider la trajectoire à trois ans", `Elle vise ${y[2].clients} clients Azure en année 3.`, "Les services avancent sans cap commun.", "plan");
  return L.sort((a, b) => b.p - a.p);
}
if (typeof module !== "undefined") module.exports = {};
