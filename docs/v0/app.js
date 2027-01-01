// Interface : affichage des écrans, saisie et sauvegarde.
{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nb = (x, d = 0) => Number(x || 0).toLocaleString("fr-FR", { maximumFractionDigits: d });
const eur = x => nb(x) + "\u00a0€";
const court = x => x >= 1e6 ? nb(x / 1e6, 1) + "\u00a0M€" : x >= 1000 ? nb(x / 1000) + "\u00a0k€" : nb(x) + "\u00a0€";
const pl = (x, s, p) => `${nb(x)} ${x > 1 ? (p || s + "s") : s}`;
const copie = o => JSON.parse(JSON.stringify(o));
const norm = (o, id) => { const r = { ...copie(VIDE), ...copie(o || {}), id }; for (const k of ["h", "s", "k", "f"]) if (!r[k] || typeof r[k] !== "object") r[k] = {}; for (const k of ["activites", "secteurs", "editeurs"]) if (!Array.isArray(r[k])) r[k] = []; return r; };

const VUES = [["profil", "Profil"], ["plan", "Plan 3-6-9"], ["direction", "Direction"], ["commerce", "Commerce"], ["marketing", "Marketing"], ["technique", "Technique"], ["formation", "Formation"], ["programmes", "Programmes"], ["diagnostic", "Diagnostic"]];
const SERVICES = { direction: "Direction", commerce: "Commerce", marketing: "Marketing", technique: "Technique" };
const STATUTS = ["À faire", "En cours", "Fait"];
let docs = {}, cur = "exemple", vue = "profil", etape = 0, scen = "cible", an = 3, filtre = "tous", confirme = false;
const ouverts = new Set();
const D = () => docs[cur] || (docs.exemple ||= norm(EXEMPLE, "exemple"));
D();

// --- Sauvegarde : espace privé de l'utilisateur, sinon ce navigateur ------------------
const CLE = "plan-azure-revendeurs-v0";
let base = null, chemin = "", mode = "attente", charge = false;
const sales = new Set(), envoi = new Set(), minuteurs = {};
const etat = t => $("etat").textContent = t;
const localLire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
const localEcrire = () => { try { const o = {}; for (const k in docs) if (k !== "exemple" || docs[k].modifie) o[k] = docs[k]; localStorage.setItem(CLE, JSON.stringify(o)); return true; } catch { return false; } };
function change() { const d = D(); d.modifie = true; d.maj = Date.now(); planifier(d.id); }
function planifier(id) {
  sales.add(id); clearTimeout(minuteurs[id]);
  if (mode === "local") { etat(localEcrire() ? "Enregistré sur cet appareil" : "Sauvegarde impossible ici"); sales.delete(id); return; }
  etat("Enregistrement…"); if (mode === "db" && charge) minuteurs[id] = setTimeout(() => envoyer(id), 600);
}
async function envoyer(id) {
  if (envoi.has(id) || !docs[id]) return;
  envoi.add(id); const v = docs[id].maj;
  try { await base.doc(chemin + "/" + id).set(copie(docs[id])); if (docs[id]?.maj === v) sales.delete(id); etat(sales.size ? "Enregistrement…" : "Enregistré"); envoi.delete(id); if (sales.has(id)) planifier(id); }
  catch { envoi.delete(id); etat(localEcrire() ? "Hors ligne : gardé sur cet appareil" : "Non enregistré"); }
}
function passerLocal() {
  mode = "local"; const l = localLire();
  for (const k in l) if (!sales.has(k)) docs[k] = norm(l[k], k);
  etat(localEcrire() ? "Enregistré sur cet appareil" : "Sauvegarde impossible ici"); sales.clear(); choisir(); rendre();
}
function choisir() { const autres = Object.values(docs).filter(d => d.id !== "exemple").sort((a, b) => (b.maj || 0) - (a.maj || 0)); if (cur === "exemple" && !docs.exemple?.modifie && autres.length) cur = autres[0].id; }
async function connecter() {
  if (!window.claude?.use) return passerLocal();
  let user = null; const lent = setTimeout(() => etat("Connexion lente…"), 10000);
  try { [base, user] = await Promise.all([claude.use("db"), claude.use("user")]); } catch { base = null; }
  const id = base && user ? await user.id().catch(() => null) : null;
  if (!id) { clearTimeout(lent); return passerLocal(); }
  mode = "db"; chemin = "data/users/" + id;
  base.collection(chemin).onSnapshot(s => {
    if (s.metadata?.fromCache && !charge && !s.docs.length) return;
    clearTimeout(lent);
    const vus = new Set();
    s.docs.forEach(x => {
      vus.add(x.id);
      if (sales.has(x.id)) {
        if (!charge) { const neuf = "r" + Date.now(); docs[neuf] = { ...docs[x.id], id: neuf, nom: docs[x.id].nom + " (copie)" }; sales.delete(x.id); sales.add(neuf); if (cur === x.id) cur = neuf; }
        else return;
      }
      docs[x.id] = norm(x.data(), x.id);
    });
    const premier = !charge;
    if (!s.metadata?.fromCache) { for (const k in docs) if (k !== "exemple" && !vus.has(k) && !sales.has(k) && !envoi.has(k)) delete docs[k]; charge = true; }
    if (!docs[cur]) cur = "exemple"; D();
    if (premier) choisir();
    if (charge) { if (premier) sales.forEach(planifier); if (!sales.size) etat("Enregistré"); }
    if (!/INPUT|SELECT/.test(document.activeElement?.tagName) || premier) rendre();
  }, () => { clearTimeout(lent); passerLocal(); });
}

// --- Morceaux d'affichage ---------------------------------------------------------
const det = (id, titre, corps) => `<details data-d="${id}"${ouverts.has(id) ? " open" : ""}><summary>${titre}</summary><div>${corps}</div></details>`;
const barre = (p, rep) => `<div class="bar"><i style="width:${clamp(p, 0, 100)}%"></i>${rep == null ? "" : `<u style="left:${clamp(rep, 0, 99.5)}%"></u>`}</div>`;
const liste = (t, a) => `<${t}>${a.map(x => `<li>${esc(x)}</li>`).join("")}</${t}>`;
const suite = (texte, vers, bouton) => `<div class="next"><p>${texte}</p><button data-v="${vers}">${bouton}</button></div>`;
const aller = v => { if (location.hash.slice(1) === v) { vue = v; rendre(); } else location.hash = v; scrollTo(0, 0); };
const selScen = () => `<div class="seg" role="group" aria-label="Scénario">${Object.entries(SCEN).map(([k, v]) => `<button id="sc-${k}" data-scen="${k}" aria-pressed="${k === scen}">${v[0]}</button>`).join("")}</div>`;
const prochaine = (d, svc) => actions(d).find(a => (!svc || a.svc === svc) && d.s[a.id] !== 2);
const bandeau = (d, svc) => { const a = prochaine(d, svc); return a ? suite(`<strong>Prochaine action, ${mois(d, a.m)}</strong><br>${esc(a.t)}`, "plan", "Voir le plan") : suite("<strong>Toutes les actions prévues sont faites.</strong>", "plan", "Voir le plan"); };

function ligneAction(d, a) {
  const s = d.s[a.id] || 0;
  return `<div class="row act${s === 2 ? " done" : ""}"><div><strong>${esc(a.t)}</strong><br><small>${mois(d, a.m)} · ${SERVICES[a.svc]} · Résultat attendu : ${esc(a.kpi)}</small><br>${esc(a.pourquoi)}</div><select id="s-${a.id}" data-s="${a.id}" aria-label="Statut : ${esc(a.t)}">${STATUTS.map((x, i) => `<option value="${i}"${i === s ? " selected" : ""}>${x}</option>`).join("")}</select></div>`;
}
function ligneNotes(d, N, svc) {
  return det("n-" + svc, `<span class="lr"><span>${SERVICES[svc]}</span><strong>${N[svc].note} / 100</strong></span>${barre(N[svc].note)}`,
    N[svc].criteres.map(c => `<div class="lr"><span>${c.l}<br><small>${c.aide}</small></span><strong>${c.pts} / ${c.max}</strong></div>`).join(""));
}

// --- Écrans ------------------------------------------------------------------------
const E = {};
E.profil = d => {
  const N = notes(d), p = profil(d, N), top = offres(d).slice(0, 3), P = projection(d, scen), y = P[an - 1], max = P[8].rec || 1;
  const vide = !n(d.ca) && !n(d.clients);
  return `<section class="hero"><div class="stackv"><h1>${esc(d.nom)} peut viser ${court(P[8].rec)} de revenu récurrent Azure dans neuf ans</h1>
  <p>${vide ? "Ce dossier est presque vide. Remplissez le diagnostic pour obtenir une trajectoire réaliste." : `Aujourd'hui : ${court(n(d.acr) * 12)} de consommation Azure par an. Estimation calculée à partir du diagnostic.`}</p>
  ${selScen()}
  <p id="lecture" aria-live="polite"><strong>Année ${an}</strong> : ${pl(y.clients, "client")} Azure, ${eur(Math.round(y.rec / 100) * 100)} de récurrent, ${eur(Math.round(y.marge / 100) * 100)} de marge brute.</p>
  <div class="acts"><button class="p" data-v="${vide ? "diagnostic" : "plan"}">${vide ? "Remplir le diagnostic" : "Voir le plan"}</button><button data-v="${vide ? "plan" : "diagnostic"}">${vide ? "Voir le plan" : "Modifier le diagnostic"}</button></div>
  ${d.id === "exemple" ? "<small>Exemple fictif. Touchez « Nouveau dossier » pour votre premier revendeur.</small>" : ""}</div>
  <div class="bars" role="group" aria-label="Revenu récurrent Azure par année">${P.map(x => `<button id="an-${x.a}" data-an="${x.a}" aria-pressed="${x.a === an}" aria-label="Année ${x.a} : ${eur(x.rec)}">${[1, 3, 6, 9].includes(x.a) ? `<b>${court(x.rec)}</b>` : ""}<i style="height:${Math.max(4, x.rec / max * 84)}%">${x.a === 1 ? "An 1" : x.a}</i></button>`).join("")}</div></section>
  <section class="band two"><div class="stackv"><h2>${p.nom}</h2><p>Ce profil est retenu car ${esc(p.pourquoi)}.</p>
  <div><strong>Force</strong><p>${p.force}</p></div><div><strong>Risque</strong><p>${p.risque}</p></div><div><strong>Cap à suivre</strong><p>${p.cap}</p></div>
  <div><strong>Convaincre le dirigeant</strong><p>${STYLES[d.style] || ""} ${HORIZONS[d.horizon] || ""}</p></div></div>
  <div><h2 style="margin-bottom:14px">Notes par service</h2>${Object.keys(SERVICES).map(s => ligneNotes(d, N, s)).join("")}<p class="m" style="margin-top:10px">Barème propre à l'application. Touchez un service pour voir ce qui manque.</p></div></section>
  <section class="band soft stackv"><h2>Trois offres à vendre en priorité</h2><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">${top.map(o => `<div class="stackv" style="gap:8px;align-content:start"><h3>${o.nom}</h3><p>${o.promesse}</p><p class="m">Adéquation ${o.score} / 100${o.raisons.length ? " : " + o.raisons.slice(0, 3).join(", ") : ""}.${o.manque.length ? " À acquérir : " + o.manque.join(", ") + "." : ""}</p></div>`).join("")}</div><div><button data-v="commerce">Ouvrir les fiches de vente</button></div></section>
  <section class="band stackv"><h2>Gérer ce dossier</h2><div class="acts"><button data-a="dupliquer">Dupliquer</button><button data-a="supprimer">${confirme ? "Confirmer : effacer définitivement" : d.id === "exemple" ? "Réinitialiser l'exemple" : "Supprimer"}</button>${confirme ? '<button data-a="annuler">Annuler</button>' : ""}</div></section>`;
};

E.plan = d => {
  const A = actions(d), P = projection(d, scen), h = hyp(d), fait = A.filter(a => d.s[a.id] === 2).length;
  const L = A.filter(a => filtre === "tous" || a.svc === filtre), trim = [0, 1, 2, 3].map(q => L.filter(a => a.q === q + 1));
  const sc = scorePartenaire(dansUnAn(d), "infra"), etp = y => nb(Math.max(.1, y.etp), 1);
  const jal = [[1, "Prouver", ["Une offre avec un prix affiché", "Un premier cas client publié", sc.ok ? "Désignation Infrastructure à portée" : `Score Infrastructure visé : ${sc.total} points sur 70`]],
    [3, "Installer", ["Deux offres vendues ensemble au même client", "Contrat managé proposé par défaut", "Une désignation Solutions Partner tenue dans la durée"]],
    [6, "Se spécialiser", ["Un secteur de référence, avec trois cas publiés", "Une spécialisation Microsoft avancée à étudier", "Un responsable de service dédié à Azure"]],
    [9, "Capitaliser", [d.horizon === "transmission" ? "Des contrats transférables, prêts pour une cession" : "Des solutions maison revendues en abonnement", "La marge récurrente finance les recrutements", "Le dirigeant n'est plus indispensable à la vente"]]];
  return `<section class="band stackv"><h1>${fait ? `${fait} ${fait > 1 ? "actions faites" : "action faite"} sur ${A.length}` : `${A.length} actions pour lancer l'année, à partir de ${mois(d, 0)}`}</h1>${barre(A.length ? fait / A.length * 100 : 0)}
  <div class="acts"><button data-a="copierPlan">Copier le plan</button><button data-a="csv">Exporter vers Excel</button></div>
  <div class="lab" style="max-width:320px"><label for="filtre">Service</label><select id="filtre">${[["tous", "Tous les services"], ...Object.entries(SERVICES)].map(x => `<option value="${x[0]}"${x[0] === filtre ? " selected" : ""}>${x[1]}</option>`).join("")}</select></div>
  <div class="two">${trim.map((q, i) => `<div><h2 style="padding-bottom:12px">Trimestre ${i + 1}</h2>${q.map(a => ligneAction(d, a)).join("") || '<p class="m">Rien de prévu pour ce service.</p>'}</div>`).join("")}</div></section>
  <section class="band soft stackv"><div class="lr"><h2>La trajectoire à 3, 6 et 9 ans</h2>${selScen()}</div><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))">${jal.map(([a, t, l]) => { const y = P[a - 1]; return `<div class="stackv" style="gap:10px;align-content:start"><h3>Année ${a} : ${t.toLowerCase()}</h3><div class="big" style="font-size:44px">${court(y.rec)}</div><p>de récurrent par an, ${pl(y.clients, "client")} Azure, ${court(y.marge)} de marge brute et environ ${etp(y)} technicien à temps plein.</p>${liste("ul", l)}</div>`; }).join("")}</div>
  ${det("annees", "Voir le détail année par année", `<div class="scroll"><table><thead><tr><th class="name">Année</th><th>Nouveaux clients</th><th>Clients</th><th>Azure revendu</th><th>Contrats managés</th><th>Projets</th><th>Marge brute</th></tr></thead><tbody>${P.map(y => `<tr><td class="name">${y.a}</td><td>${nb(y.nouv)}</td><td>${nb(y.clients)}</td><td>${eur(y.azure)}</td><td>${eur(y.svc)}</td><td>${eur(y.projets)}</td><td>${eur(y.marge)}</td></tr>`).join("")}</tbody></table></div>`)}</section>
  <section class="band stackv"><h2>Ajuster les hypothèses</h2><p>Ces valeurs de départ sont des estimations, pas des tarifs. Remplacez-les par vos chiffres : tout le dossier se recalcule.</p>
  <div class="form">${HYP.map(([k, l, u]) => `<label for="h-${k}">${l}<input id="h-${k}" data-h="${k}" type="number" inputmode="decimal" min="0" step="any" value="${esc(h[k])}"><small>${u}${d.h[k] !== undefined && d.h[k] !== "" ? ", modifié" : ""}</small></label>`).join("")}</div>
  <div><button data-a="hypo">Revenir aux valeurs proposées</button></div>
  ${det("calcul", "Comment c'est calculé", liste("ul", ["Nouveaux clients : la plus petite valeur entre ce que l'équipe peut vendre, ce qu'elle peut livrer et ce que la base clients peut absorber (10 %).", "Prix et volumes : moyenne des trois offres prioritaires.", "Prudent retire 30 % aux signatures, Ambitieux en ajoute 30 %.", "Récurrent : revente Azure et nouveaux contrats managés. Les contrats existants ne sont pas comptés.", "Marge brute : avant salaires commerciaux, frais généraux et incentives.", "Charge technique : jours de projet, plus une demi-journée par contrat et par mois."]))}</section>`;
};

E.direction = d => {
  const N = notes(d), I = indicateurs(d), av = avancement(d), A = actions(d), dec = decisions(d), y = projection(d)[0], besoin = Math.max(0, n(d.cible) - n(d.ca)), apport = Math.max(0, y.total - 12 * n(d.acr)), part = besoin ? Math.min(100, apport / besoin * 100) : 0;
  const statut = (r, c) => { if (!av) return "Démarre en " + mois(d, 0); const p = c ? r / c : 1; return p >= 1 ? "Objectif atteint" : p >= av ? "En avance" : p >= av * .85 ? "Dans le rythme" : "En retard"; };
  return `<section class="band stackv"><h1>${besoin ? `Azure peut couvrir ${nb(part)} % de la croissance visée` : "Fixez un chiffre d'affaires cible pour mesurer l'apport d'Azure"}</h1>
  ${besoin ? `<div class="two"><div class="stackv"><p>L'objectif demande ${eur(besoin)} de chiffre d'affaires en plus. Le plan Azure en apporterait environ ${eur(Math.round(apport / 100) * 100)} la première année. ${part < 100 ? `Il reste ${eur(Math.round((besoin - apport) / 100) * 100)} à trouver dans les autres activités.` : ""}</p>${barre(part)}</div><div class="kpi"><div><div class="big">${court(y.marge)}</div><small>marge brute Azure, année 1</small></div><div><div class="big">${eur(n(d.budget))}</div><small>budget prévu</small></div></div></div>${n(d.budget) > y.marge ? `<p><strong>À savoir :</strong> le budget dépasse la marge brute de la première année. Le retour se construit sur le récurrent des années suivantes.</p>` : ""}` : ""}
  ${bandeau(d, "direction")}</section>
  <section class="band soft stackv"><h2>Décisions à prendre, par impact</h2><div>${dec.slice(0, 5).map(x => `<div class="row"><div class="lr dec"><h3>${esc(x.t)}</h3><button data-v="${x.vue}">Ouvrir</button></div><p>${esc(x.pq)}</p><p class="m">Si rien ne change : ${esc(x.sinon.charAt(0).toLowerCase() + x.sinon.slice(1))}</p></div>`).join("")}</div></section>
  <section class="band stackv"><h2>Activité des quatre services</h2><p>Saisissez le réalisé depuis le début de l'exercice. Le trait vertical marque le niveau attendu à ce jour.</p>
  <div class="two">${Object.keys(SERVICES).map(s => { const a = A.filter(x => x.svc === s), f = a.filter(x => d.s[x.id] === 2).length; return `<div class="stackv" style="gap:12px;align-content:start"><div class="lr"><h3>${SERVICES[s]}</h3><small>Note ${N[s].note} / 100 · ${f} ${f > 1 ? "actions faites" : "action faite"} sur ${a.length}</small></div>${I[s].map(([k, l, c, u]) => { const r = n(d.k[k]); return `<div class="row"><label for="k-${k}" class="lr"><span>${l}</span><strong>${statut(r, c)}</strong></label>${barre(c ? r / c * 100 : 0, av * 100)}<div class="lr" style="align-items:center"><small>Objectif : ${nb(c)} ${u}</small><input id="k-${k}" data-k="${k}" type="number" inputmode="decimal" min="0" step="any" placeholder="Réalisé" value="${esc(d.k[k] ?? "")}" style="width:140px"></div></div>`; }).join("")}</div>`; }).join("")}</div></section>`;
};

E.commerce = d => {
  const O = offres(d), e = entonnoir(d), h = hyp(d);
  return `<section class="band stackv"><h1>${pl(Math.ceil(e.rdv / 11), "rendez-vous", "rendez-vous")} par mois pour signer ${pl(e.signatures, "client")} dans l'année</h1>
  <div class="kpi"><div><div class="big">${nb(e.leads)}</div><small>leads qualifiés sur l'année</small></div><div><div class="big">${nb(e.rdv)}</div><small>rendez-vous, si ${nb(h.tRdv)} % des leads acceptent</small></div><div><div class="big">${nb(e.signatures)}</div><small>signatures, si ${nb(h.tSign)} % des rendez-vous aboutissent</small></div></div>${bandeau(d, "commerce")}</section>
  <section class="band soft stackv"><h2>Appeler maintenant</h2><div class="two"><div class="stackv" style="gap:8px"><h3>Windows Server 2016</h3><p>Le support étendu s'arrête mi-janvier 2027. Demandez à chaque client combien de serveurs sont concernés, puis proposez une migration ou les mises à jour étendues.</p></div><div class="stackv" style="gap:8px"><h3>SQL Server 2016</h3><p>Le support étendu s'est terminé en juillet 2026. Cherchez d'abord les clients avec un ERP ou une application métier ancienne.</p></div></div></section>
  <section class="band stackv"><h2>Fiches de vente</h2><p>Classées par adéquation avec ce revendeur. Prix indicatifs, à remplacer par votre grille.</p><div>${O.map((o, i) => det("o-" + o.id, `<span class="lr"><span>${o.nom}</span><strong>${o.score} / 100</strong></span>`,
    `<p>${o.promesse}</p><div class="kpi"><div><div class="big">${eur(o.projet)}</div><small>projet initial</small></div><div><div class="big">${eur(o.acr)}</div><small>Azure par mois</small></div><div><div class="big">${eur(o.svc)}</div><small>contrat managé par mois</small></div></div>
    <div class="two"><div class="stackv"><div><strong>Clients à cibler</strong><p>${o.cible}</p></div><div><strong>Déclics d'achat</strong>${liste("ul", o.declics)}</div></div><div><strong>Questions de découverte</strong>${liste("ol", o.questions)}</div></div>
    ${o.objections.map(x => `<div><strong>« ${x[0]} »</strong><p>${x[1]}</p></div>`).join("")}<div><button data-cf="${o.id}">Copier la fiche</button></div>`)).join("")}</div></section>
  <section class="band"><button data-v="formation">Ouvrir la formation commerce</button></section>`;
};

function mail(d, o) {
  return `Objet : ${o.nom} : une question sur votre organisation\n\nBonjour,\n\n${o.questions[0]}\n\nNous accompagnons des entreprises comme la vôtre sur ce sujet. L'objectif : ${o.promesse.charAt(0).toLowerCase() + o.promesse.slice(1)}\n\nJe vous propose un échange de 30 minutes pour regarder votre situation. Vous repartez avec un premier constat écrit, sans engagement.\n\nQuel jour vous conviendrait ?\n\nBien cordialement,\n${d.nom}\n\nPour ne plus recevoir nos messages, répondez simplement « stop ».`;
}
E.marketing = d => {
  const O = offres(d).slice(0, 4), e = entonnoir(d), tx = n(d.contacts) ? e.leads / n(d.contacts) * 100 : 0;
  const cal = [[1, O[0], "E-mail, puis appel des clients existants"], [3, O[0], "Webinaire de 30 minutes avec un client témoin"], [4, O[1], "E-mail et publications LinkedIn des commerciaux"], [6, O[1], "Atelier en présentiel pour dix clients"], [7, O[2], "Campagne Partner Marketing Center adaptée à votre secteur"], [9, O[0], "Cas client publié et relance des leads"], [10, O[3], "Petit-déjeuner avec le distributeur"]];
  return `<section class="band stackv"><h1>${nb(e.leads)} leads qualifiés à fournir au commerce cette année</h1><p>${n(d.contacts) ? `Cela représente ${nb(tx, 1)} % de vos ${nb(d.contacts)} contacts. ${tx > 10 ? "C'est beaucoup : élargissez la base avant d'augmenter la cadence." : "C'est atteignable avec des campagnes régulières et des relances."}` : "Commencez par constituer une base de contacts que vous avez le droit de solliciter."}</p>${bandeau(d, "marketing")}</section>
  <section class="band soft stackv"><h2>Calendrier des campagnes</h2><table class="stack"><thead><tr><th>Mois</th><th>Offre</th><th>Format</th></tr></thead><tbody>${cal.map(c => `<tr><td data-l="Mois">${mois(d, c[0])}</td><td data-l="Offre"><strong>${c[1].nom}</strong></td><td data-l="Format">${c[2]}</td></tr>`).join("")}</tbody></table></section>
  <section class="band stackv"><h2>E-mails prêts à copier</h2><div>${O.slice(0, 3).map(o => det("e-" + o.id, o.nom, `<blockquote>${esc(mail(d, o))}</blockquote><div><button data-cm="${o.id}">Copier l'e-mail</button></div>`)).join("")}</div></section>
  <section class="band soft stackv"><h2>Outils pour générer des leads</h2><div class="two">${OUTILS.map(o => `<div class="stackv" style="gap:6px;align-content:start"><h3>${o[0]}</h3><p>${o[1]}</p><p class="m">Accès : ${o[2]}</p>${o[3] ? `<a href="${o[3]}">Ouvrir la page Microsoft</a>` : ""}</div>`).join("")}</div></section>
  <section class="band"><button data-v="formation">Ouvrir la formation marketing</button></section>`;
};

E.technique = d => {
  const cp = capacite(d), C = planCertifs(d), O = offres(d).slice(0, 3), f = dansUnAn(d), S = Object.keys(SCORES).map(z => ({ z, a: scorePartenaire(d, z), b: scorePartenaire(f, z) })).sort((x, y) => y.b.total - x.b.total), m = S[0];
  return `<section class="band stackv"><h1>${cp.ok ? "L'équipe peut absorber le plan" : "Le plan dépasse le temps de l'équipe"} : ${nb(cp.besoin)} jours prévus, ${nb(cp.dispo)} disponibles</h1>${barre(cp.dispo ? cp.besoin / cp.dispo * 100 : 100)}<p>${nb(cp.projets)} jours de projets et d'exploitation, et ${nb(cp.form)} jours de préparation aux certifications. Le temps disponible suppose que ${nb(hyp(d).dispo)} % du temps technique va à Azure.</p>${bandeau(d, "technique")}</section>
  <section class="band soft stackv"><h2>Désignation Microsoft : ${m.a.ok ? `les 70 points sont atteints en ${SCORES[m.z]}` : `${m.a.total} points aujourd'hui en ${SCORES[m.z]}, 70 requis`}</h2><p>${m.b.ok ? `Avec les clients et certifications du plan, le score atteindrait ${m.b.total} points dans un an.` : `Avec le plan actuel, le score atteindrait ${m.b.total} points dans un an. Il faudra davantage de certifications ou de clients.`} Le trait vertical marque les 70 points.</p>
  <div>${S.map(s => det("z-" + s.z, `<span class="lr"><span>${SCORES[s.z]}</span><strong>${s.a.total} aujourd'hui, ${s.b.total} dans un an</strong></span>${barre(s.a.total, 70)}`, `<table><thead><tr><th>Critère</th><th>Aujourd'hui</th><th>Dans un an</th><th>Maximum</th></tr></thead><tbody>${s.a.crit.map((c, i) => `<tr><td>${c[0]}</td><td>${c[1]}</td><td>${s.b.crit[i][1]}</td><td>${c[2]}</td></tr>`).join("")}</tbody></table>${s.a.complet ? "" : "<p><strong>Attention :</strong> chaque critère doit valoir au moins un point.</p>"}`)).join("")}</div>
  <p class="m">Estimation faite avec le total Azure du revendeur et cinq services déployés dans un an. Microsoft calcule le score par domaine, avec ses propres critères d'éligibilité. Le score officiel se lit dans Partner Center.</p></section>
  <section class="band stackv"><h2>${C.length ? "Certifications à obtenir, dans l'ordre" : "Les certifications du plan sont acquises"}</h2>${C.length ? `<table class="stack"><thead><tr><th>Trimestre</th><th>Examen</th><th>Pour qui</th><th>À certifier</th><th>Préparation</th></tr></thead><tbody>${C.map(c => `<tr><td data-l="Trimestre">${c.tri > 3 ? 3 : c.tri}</td><td data-l="Examen"><a href="${EXAM(c.nom.toLowerCase())}"><strong>${c.nom}</strong></a>, ${c.titre}</td><td data-l="Pour qui">${c.qui}</td><td data-l="À certifier">${pl(c.manque, "personne")}</td><td data-l="Préparation">${c.jours} jours</td></tr>`).join("")}</tbody></table><p class="m">Jours de préparation estimés, au total pour les personnes à certifier. Aucun examen retiré n'est proposé.</p>` : ""}</section>
  <section class="band soft stackv"><h2>Livrer les offres prioritaires</h2><div>${O.map(o => det("l-" + o.id, `<span class="lr"><span>${o.nom}</span><strong>${o.jours} jours environ</strong></span>`, liste("ol", o.etapes))).join("")}</div></section>
  <section class="band"><button data-v="formation">Ouvrir la formation technique</button></section>`;
};

E.formation = d => {
  const tot = Object.values(FORMATIONS).flat().length, f = Object.entries(FORMATIONS).reduce((s, [k, l]) => s + l.filter((_, i) => d.f[k + i]).length, 0);
  return `<section class="band stackv"><h1>${f ? `${f} ${f > 1 ? "modules terminés" : "module terminé"} sur ${tot}` : `${tot} modules courts pour les quatre services`}</h1>${barre(f / tot * 100)}<p>Cochez un module quand l'équipe sait faire ce qui est décrit. Vous pouvez les animer vous-même avec les fiches de l'application, ou demander l'appui du distributeur.</p></section>
  <section class="band two">${Object.entries(FORMATIONS).map(([k, l]) => `<div><h2 style="padding-bottom:12px">${SERVICES[k]}</h2>${l.map((m, i) => `<label class="tick" for="f-${k}${i}"><input type="checkbox" id="f-${k}${i}" data-f="${k}${i}"${d.f[k + i] ? " checked" : ""}><span><strong>${m[0]}</strong>, ${m[1]}<br><small>${m[2]}</small></span></label>`).join("")}</div>`).join("")}</section>
  <section class="band soft stackv"><h2>Préparer les examens</h2><p>Chaque page Microsoft Learn présente le programme et les ressources gratuites de l'examen.</p><div class="acts">${CERTS.map(c => `<a href="${EXAM(c.nom.toLowerCase())}">${c.nom}</a>`).join("")}</div></section>`;
};

E.programmes = d => {
  const i = incentives(d), ko = i.conds.filter(c => !c[1]).length;
  return `<section class="band stackv"><h1>${ko ? `${pl(ko, "condition")} à remplir avant de toucher les incentives` : "Les incentives Azure semblent accessibles"}</h1>
  <div class="two"><div>${i.conds.map(c => `<div class="row lr"><span>${c[0]}</span><strong>${c[1] ? "Remplie" : "À remplir"}</strong></div>`).join("")}</div><div class="stackv" style="gap:8px"><div class="big" style="font-size:52px">${eur(Math.round(i.total / 100) * 100)}</div><p>${ko ? "potentiel" : "estimés"} la première année : ${eur(i.base)} sur la consommation (3 %) et ${eur(i.accel)} sur la croissance (7 %, palier le plus bas).</p><p class="m">Estimation à confirmer avec votre distributeur. L'inscription à Microsoft Commerce Incentives est aussi requise. Montant non compté dans la marge du plan.</p></div></div>${bandeau(d)}</section>
  <section class="band soft stackv"><h2>Règles Microsoft utiles</h2><p>Vérifiées le ${VERIF}. Les programmes changent souvent : relisez la source avant de vous engager.</p><div>${PROGRAMMES.map((p, k) => det("p-" + k, p.t, `${liste("ul", p.r)}<p class="m">Source${p.src.length > 1 ? "s" : ""}${p.dist ? ", dont des distributeurs" : ""} : ${p.src.map(s => `<a href="${s[1]}">${s[0]}</a>`).join(", ")}</p>`)).join("")}</div></section>`;
};

function champ(d, c) {
  const id = "c-" + c.k, v = d[c.k];
  if (c.t === "m") return `<fieldset><legend>${c.l}</legend><div class="chips">${c.o.map(o => `<label for="${id}-${o[0]}"><input type="checkbox" id="${id}-${o[0]}" data-m="${c.k}" value="${o[0]}"${has(d, c.k, o[0]) ? " checked" : ""}>${o[1]}</label>`).join("")}</div></fieldset>`;
  const bas = [c.u, c.a].filter(Boolean).join(". ");
  const inp = c.t === "s" ? `<select id="${id}" data-c="${c.k}">${c.o.map(o => `<option value="${o[0]}"${String(v) === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`
    : `<input id="${id}" data-c="${c.k}" value="${esc(v)}" ${c.t === "n" ? `type="number" inputmode="decimal" min="0"${c.max ? ` max="${c.max}"` : ""} step="${c.step || 1}" placeholder="0"` : c.t === "d" ? 'type="month" placeholder="2027-01"' : 'type="text" maxlength="80"'}>`;
  return `<label for="${id}">${c.l}${inp}${bas ? `<small>${bas}</small>` : ""}</label>`;
}
E.diagnostic = d => {
  const e = ETAPES[etape]; let g = "";
  return `<section class="band stackv"><h1>Étape ${etape + 1} sur ${ETAPES.length} : ${e.nom.toLowerCase()}</h1><p>Une valeur approchée suffit. Tout est enregistré au fur et à mesure et reste modifiable.</p>
  <div class="steps">${ETAPES.map((x, i) => `<button id="et-${i}" data-et="${i}"${i === etape ? ' aria-current="step"' : ""}>${x.nom}</button>`).join("")}</div>
  <div class="form">${e.champs.map(c => { const t = c.g && c.g !== g ? `<h3>${c.g}</h3>` : ""; if (c.g) g = c.g; return t + champ(d, c); }).join("")}</div>
  <div class="acts">${etape ? `<button data-et="${etape - 1}">Précédent</button>` : ""}<button class="p" ${etape < ETAPES.length - 1 ? `data-et="${etape + 1}">Continuer` : 'data-v="profil">Voir le profil'}</button></div></section>`;
};

// --- Rendu et événements --------------------------------------------------------------
function menus() {
  const l = Object.values(docs).sort((a, b) => (a.id === "exemple") - (b.id === "exemple") || String(a.nom).localeCompare(b.nom));
  $("dossier").innerHTML = l.map(d => `<option value="${esc(d.id)}"${d.id === cur ? " selected" : ""}>${esc(d.nom || "Sans nom")}${d.id === "exemple" ? " (exemple fictif)" : ""}</option>`).join("");
  $("nav").innerHTML = VUES.map(v => `<a href="#${v[0]}"${v[0] === vue ? ' aria-current="page"' : ""}>${v[1]}</a>`).join("");
}
function rendre() {
  const f = document.activeElement?.id; menus(); $("vue").innerHTML = E[vue](D());
  if (f && document.activeElement?.id !== f) $(f)?.focus({ preventScroll: true });
}
const recentrer = () => { const a = $("nav").querySelector("[aria-current]"); if (a) $("nav").scrollLeft = a.offsetLeft - 60; };
function route() { const v = location.hash.slice(1); vue = VUES.some(x => x[0] === v) ? v : "profil"; confirme = false; rendre(); recentrer(); }
let tt; const toast = t => { $("toast").textContent = t; clearTimeout(tt); tt = setTimeout(() => $("toast").textContent = "", 3500); };
const copier = t => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Copié"), () => toast("La copie est bloquée ici. Sélectionnez le texte à la main."));

function textePlan(d) {
  const P = projection(d, scen), p = profil(d);
  return `${d.nom} : plan Azure\n\nProfil : ${p.nom}. ${p.cap}\nOffres prioritaires : ${offres(d).slice(0, 3).map(o => o.nom).join(", ")}\n\nTrajectoire (scénario ${SCEN[scen][0].toLowerCase()}, estimation)\n${[1, 3, 6, 9].map(a => { const y = P[a - 1]; return `Année ${a} : ${nb(y.clients)} clients, ${eur(y.rec)} de récurrent, ${eur(y.marge)} de marge brute`; }).join("\n")}\n\nActions\n${actions(d).map(a => `- ${mois(d, a.m)}, ${SERVICES[a.svc]} : ${a.t} (${STATUTS[d.s[a.id] || 0].toLowerCase()})`).join("\n")}`;
}
function csv(d) {
  const c = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const L = [["Mois", "Trimestre", "Service", "Action", "Pourquoi", "Résultat attendu", "Statut"], ...actions(d).map(a => [mois(d, a.m), a.q, SERVICES[a.svc], a.t, a.pourquoi, a.kpi, STATUTS[d.s[a.id] || 0]]), [], ["Année", "Nouveaux clients", "Clients Azure", "Azure revendu (€)", "Contrats managés (€)", "Projets (€)", "Marge brute (€)"], ...projection(d, scen).map(y => [y.a, y.nouv, y.clients, Math.round(y.azure), Math.round(y.svc), Math.round(y.projets), Math.round(y.marge)])];
  return "\ufeff" + L.map(l => l.map(c).join(";")).join("\r\n");
}
const ACT = {
  nouveau() { const id = "r" + Date.now(); docs[id] = norm(VIDE, id); const t = new Date(); docs[id].exo = `${t.getFullYear() + (t.getMonth() === 11 ? 1 : 0)}-${String((t.getMonth() + 1) % 12 + 1).padStart(2, "0")}`; cur = id; etape = 0; change(); aller("diagnostic"); setTimeout(() => { $("c-nom")?.focus(); $("c-nom")?.select(); }, 60); },
  dupliquer() { const id = "r" + Date.now(); docs[id] = norm({ ...D(), nom: D().nom + " (copie)" }, id); cur = id; change(); rendre(); toast("Dossier dupliqué"); },
  annuler() { confirme = false; rendre(); },
  async supprimer() {
    if (!confirme) { confirme = true; return rendre(); }
    confirme = false; const id = cur, sauve = docs[id]; clearTimeout(minuteurs[id]); sales.delete(id); delete docs[id]; cur = "exemple"; D(); 
    if (mode === "db") { try { await base.doc(chemin + "/" + id).delete(); } catch { docs[id] = sauve; cur = id; toast("Suppression impossible, réessayez"); rendre(); return; } } else localEcrire();
    if (id !== "exemple") choisir(); rendre(); toast(id === "exemple" ? "Exemple réinitialisé" : "Dossier supprimé");
  },
  hypo() { D().h = {}; change(); rendre(); },
  copierPlan() { copier(textePlan(D())); },
  async csv() {
    const data = csv(D()), nom = "plan-azure-" + (String(D().nom).normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase().replace(/^-|-$/g, "") || "revendeur") + ".csv";
    try { const dl = window.claude?.use ? await claude.use("downloads") : null; if (!dl) { copier(data); return; } await dl.save({ filename: nom, data }); toast("Fichier prêt, il s'ouvre avec Excel"); } catch { toast("Export annulé"); }
  }
};
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return; const s = b.dataset;
  if (s.v) aller(s.v);
  else if (s.a) ACT[s.a]();
  else if (s.scen) { scen = s.scen; rendre(); }
  else if (s.an) { an = +s.an; rendre(); }
  else if (s.et) { etape = +s.et; rendre(); scrollTo(0, 0); }
  else if (s.cm) copier(mail(D(), OFFRES.find(o => o.id === s.cm)));
  else if (s.cf) { const o = OFFRES.find(x => x.id === s.cf); copier(`${o.nom}\n${o.promesse}\n\nCible : ${o.cible}\n\nQuestions\n${o.questions.map(q => "- " + q).join("\n")}\n\nObjections\n${o.objections.map(x => `« ${x[0]} » ${x[1]}`).join("\n")}`); }
});
document.addEventListener("input", ev => {
  const t = ev.target, s = t.dataset, d = D();
  if (s.c) { d[s.c] = t.value; change(); if (s.c === "nom") menus(); }
  else if (s.h) { d.h[s.h] = t.value; change(); }
  else if (s.k) { d.k[s.k] = t.value; change(); }
});
document.addEventListener("change", ev => {
  const t = ev.target, s = t.dataset, d = D();
  if (t.id === "dossier") { cur = t.value; confirme = false; return rendre(); }
  if (t.id === "filtre") { filtre = t.value; return rendre(); }
  if (s.m) { d[s.m] = t.checked ? [...new Set([...d[s.m], t.value])] : d[s.m].filter(x => x !== t.value); return change(); }
  if (s.s) { d.s[s.s] = +t.value; change(); return setTimeout(rendre); }
  if (s.f) { d.f[s.f] = t.checked; change(); return setTimeout(rendre); }
  if (s.h || s.k) setTimeout(rendre, 150); // laisse le clic ou la tabulation en cours se terminer
});
document.addEventListener("toggle", ev => { const k = ev.target.dataset?.d; if (k) ouverts[ev.target.open ? "add" : "delete"](k); }, true);
addEventListener("hashchange", route);

const demarrer = h => {
  if (h && h.docs) { h.docs.forEach(d => { docs[d.id] = norm(d, d.id); sales.add(d.id); }); if (docs[h.cur]) cur = h.cur; etape = h.etape || 0; scen = SCEN[h.scen] ? h.scen : "cible"; an = h.an || 3; }
  route(); connecter();
};
window.claude?.hot?.snapshot?.(() => ({ cur, etape, scen, an, docs: [...sales].map(k => docs[k]).filter(Boolean).map(copie) }));
if (window.claude?.hot?.ready) window.claude.hot.ready(demarrer); else demarrer(window.claude?.hot?.data);
}
