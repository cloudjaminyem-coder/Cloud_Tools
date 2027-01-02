import { useState } from 'react';
import { plusJours } from '../../calculs/dates';
import { actionsProposees, contratsDe, decisions, hypotheses, notes, profil, reponses, trajectoire, CLES_TRAJECTOIRE, SCENARIOS, type Scenario } from '../../calculs/diagnostic';
import { fEuros, fNombre, pluriel } from '../../calculs/format';
import { avancementChecklist } from '../../calculs/formation';
import { objectifs } from '../../calculs/objectifs';
import { ecart, revenu } from '../../calculs/revenu';
import { etapeDe, nomChamp } from '../../contenus/diagnostic';
import { enPhrase, nomOffre } from '../../contenus/offres';
import { REGLES } from '../../contenus/regles';
import { HORIZONS, STYLES } from '../../contenus/profils';
import { ROLES_DEF, SERVICES } from '../../contenus/roles';
import { poser } from '../../donnees/depot';
import type { Service } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { Onglets } from '../base';
import { useFenetre } from '../fenetre';
import { lien } from '../navigation';
import { Marge } from './Accueil';
import { Campagnes, Courriels, OutilsEditeurs } from './Marketing';
import { ListeActions } from './Projets';
import { ScoreResume } from './Calculateurs';
import { ChargeEquipe } from './Suivi';
import { Declics, OffresCommerce, TeteCommerce } from './Vendre';

/** Sans page demandée, l'espace s'ouvre sur le service du rôle choisi. */
export function EspaceEquipes({ page }: { page?: string }) {
  const { reglages } = useMagasin();
  const service = SERVICES.find(([s]) => s === page)?.[0] ?? ROLES_DEF[reglages.role ?? 'dirigeant'].service;
  return <div className="pile large"><Onglets nom="Espace Équipes" courant={`equipes/${service}`} pages={SERVICES.map(([s, n]) => [`equipes/${s}`, n] as const)} />{service === 'direction' ? <Direction /> : <ServiceSimple service={service} />}</div>;
}

function Manque({ cles, quoi }: { cles: string[]; quoi: string }) {
  const [premiere] = cles;
  return <div className="vide"><p><strong>{quoi} : il manque {pluriel(cles.length, 'réponse')}.</strong> {cles.slice(0, 4).map(nomChamp).join(', ')}{cles.length > 4 && '…'}</p><a className="bouton" href={lien('diagnostic', etapeDe(premiere ?? ''))}>Compléter le diagnostic</a></div>;
}

function Direction() {
  const d = useDossier(), { reglages, modifier } = useMagasin(), { ouvrir } = useFenetre(), r = reponses(d).valeurs, N = notes(r), pr = profil(r, N), total = revenu(d).total, e = ecart(d, total), dec = decisions(d);
  const [scenario, setScenario] = useState<Scenario>('cible'), y = trajectoire(r, contratsDe(d), scenario), h = hypotheses(r), max = Math.max(1, ...(y?.map((a) => a.mensuel) ?? []));
  const a3 = y?.[2];
  return (
    <>
      <div className="pile">
        <h1>{a3 ? `${fEuros(a3.mensuel)} par mois possibles dans trois ans` : 'Complétez le diagnostic pour voir votre trajectoire'}</h1>
        <p>{total === undefined ? <>Revenu Azure actuel à compléter. <button type="button" onClick={() => { ouvrir({ type: 'objectifs' }); }}>Indiquer</button></> : <>Aujourd'hui : <strong>{fEuros(total)}</strong> par mois. {e ? (e.manque > 0 ? `Il manque ${fEuros(e.manque)} pour atteindre l'objectif.` : "L'objectif est atteint.") : 'Aucun objectif fixé.'}</>}</p>
        {y && h ? <>
          <div className="segments" role="group" aria-label="Scénario" style={{ maxWidth: 420 }}>{(Object.keys(SCENARIOS) as Scenario[]).map((s) => <button key={s} type="button" aria-pressed={scenario === s} onClick={() => { setScenario(s); }}>{SCENARIOS[s].nom}</button>)}</div>
          <figure style={{ margin: 0 }} className="pile serre"><figcaption>Revenu Azure mensuel en fin d'année (estimé)</figcaption>
            <div className="barres annees" aria-hidden="true">{y.map((a) => <span key={a.annee} className={a.annee % 3 ? 'estompe' : ''}>{a.annee % 3 === 0 && <em>{fEuros(a.mensuel)}</em>}<i style={{ height: `${(a.mensuel / max) * 82}%` }} /></span>)}</div>
            <div className="pieds" aria-hidden="true">{y.map((a) => <span key={a.annee}>{a.annee % 3 === 0 ? `${a.annee} ans` : ''}</span>)}</div></figure>
          <details><summary>Voir les chiffres et les hypothèses</summary><div className="deux">
            <div className="tableau"><table><thead><tr><th>Année</th><th className="droite">Clients Azure</th><th className="droite">Par mois</th>{!reglages.modeRdv && <th className="droite">Marge annuelle</th>}</tr></thead><tbody>{y.map((a) => <tr key={a.annee}><td>{a.annee}</td><td className="droite">{a.clients}</td><td className="droite">{fEuros(a.mensuel)}</td>{!reglages.modeRdv && <td className="droite">{fEuros(a.marge)}</td>}</tr>)}</tbody></table></div>
            <div className="pile serre"><p><strong>Tout est estimé, à partir du diagnostic :</strong></p><ul className="liste">
              <li>{h.nouveaux} nouveaux clients la première année, puis {h.accel} % de plus chaque année. Scénario {SCENARIOS[scenario].nom.toLowerCase()} : ce nombre est multiplié par {String(SCENARIOS[scenario].facteur).replace('.', ',')}.</li>
              <li>{fEuros(h.acr)} d'Azure par mois et par nouveau client.</li><li>{h.contrat} % des nouveaux clients signent un contrat de {fEuros(h.svc)} par mois.</li><li>{h.perte} % des clients partent chaque année.</li>
              {!reglages.modeRdv && <li>Marges : {h.mAz} % sur Azure, {h.mSvc} % sur les contrats, {h.mPro} % sur les projets.</li>}<li>Point de départ : {fNombre(Number(r.az))} clients, {fEuros(Number(r.acr))} d'Azure et {fEuros(contratsDe(d).montant)} de contrats par mois.</li></ul></div>
          </div><p><a href={lien('outils', 'scenarios')}>Modifier les hypothèses</a></p></details></> : <Manque quoi="Trajectoire" cles={CLES_TRAJECTOIRE.filter((k) => r[k] === undefined || r[k] === '')} />}
      </div>
      <div className="deux">
        <section className="pile"><h2>{dec.length ? `${pluriel(dec.length, 'décision')} à prendre` : 'Aucune décision en attente'}</h2>
          {dec.length > 0 ? <ol className="liste">{dec.map((x) => <li key={x.titre}><h3>{x.titre}</h3><p>{x.pourquoi}</p><p className="gris">Sinon : {x.sinon}</p></li>)}</ol> : <p className="gris">Les décisions viennent de vos réponses au diagnostic.</p>}</section>
        <section className="pile"><h2>{'manque' in pr ? 'Profil à compléter' : pr.nom}</h2>
          {'manque' in pr ? <Manque quoi="Profil" cles={pr.manque} /> : <><p>{pr.pourquoi}</p><dl className="pile serre"><dt><strong>Force</strong></dt><dd>{pr.force}</dd><dt><strong>Risque</strong></dt><dd>{pr.risque}</dd><dt><strong>Cap</strong></dt><dd>{pr.cap}</dd>
            {typeof r.style === 'string' && !reglages.modeRdv && <><dt><strong>Pour convaincre le dirigeant</strong></dt><dd>{STYLES[r.style]}</dd></>}{typeof r.horizon === 'string' && !reglages.modeRdv && <><dt><strong>Selon son horizon</strong></dt><dd>{HORIZONS[r.horizon]}</dd></>}</dl></>}
          <p><a className="bouton" href={lien('diagnostic', 'entreprise')}>Ouvrir le diagnostic</a></p></section>
      </div>
      <section className="pile"><h2>{N.moyenne === undefined ? 'Notes par service' : `${N.moyenne} sur 100 en moyenne`}</h2>
        <ul className="liste">{SERVICES.map(([s, nom]) => <li key={s}><NoteServiceLigne nom={nom} n={N[s]} /></li>)}</ul></section>
      <PlanPropose />
      {!reglages.modeRdv && (d.revendeur.voirMarges ? <Marge /> : <p><button type="button" onClick={() => { void modifier([poser('revendeurs', { ...d.revendeur, voirMarges: true })]); }}>Afficher la marge par grossiste</button></p>)}
    </>
  );
}

function NoteServiceLigne({ nom, n }: { nom: string; n: ReturnType<typeof notes>[Service] }) {
  return (
    <div className="pile serre"><p className="ligne entre"><strong>{nom}</strong>{n.note === undefined ? <span className="gris">À compléter, {pluriel(n.manque.length, 'réponse')}</span> : <span className="nombre">{n.note} sur 100</span>}</p>
      {n.note !== undefined && <div className="jauge fine" aria-hidden="true"><i style={{ width: `${n.note}%` }} /></div>}
      <details><summary>Détail de la note {nom}</summary><table><tbody>{n.criteres.map((c) => <tr key={c.nom}><td>{c.nom}<br /><small className="gris">{c.aide}</small></td><td className="droite">{c.points === undefined ? 'À compléter' : `${c.points} sur ${c.max}`}</td></tr>)}</tbody></table>{n.manque[0] && <p><a href={lien('diagnostic', etapeDe(n.manque[0]))}>Compléter</a></p>}</details></div>
  );
}

function PlanPropose({ service }: { service?: Service }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), ident = (id: string) => `plan-${d.revendeur.id}-${id}`;
  const l = actionsProposees(d).filter((a) => (!service || a.service === service) && !d.actions.some((x) => x.id === ident(a.id)));
  const creer = (liste: typeof l) => { void modifier(liste.map((a) => poser('actions', { id: ident(a.id), revendeurId: d.revendeur.id, service: a.service, titre: a.titre, date: plusJours(auj, 14 + a.mois * 30), statut: 'ouverte', resultat: a.resultat }))); };
  if (!l.length) return null;
  return (
    <section className="pile"><div className="ligne entre"><h2>{pluriel(l.length, 'action proposée', 'actions proposées')} pour 12 mois</h2><button type="button" onClick={() => { creer(l); }}>Tout ajouter à mes actions</button></div>
      <details><summary>Voir les propositions</summary><ul className="liste">{l.map((a) => <li key={a.id} className="ligne entre"><div style={{ flex: '1 1 260px' }}><strong>{a.titre}</strong><p className="gris">{a.pourquoi} Résultat attendu : {a.resultat.toLowerCase()}. {a.mois === 0 ? 'Ce mois-ci.' : `Dans ${a.mois} mois.`}</p></div><button type="button" aria-label={`Ajouter : ${a.titre}`} onClick={() => { creer([a]); }}>Ajouter</button></li>)}</ul></details></section>
  );
}

function PointsAzure() {
  const d = useDossier();
  const l = d.projets.filter((p) => p.statut === 'ouvert').flatMap((p) => { const c = avancementChecklist(p); return c ? [{ p, ...c }] : []; }).sort((a, b) => b.total - b.faits - (a.total - a.faits)), reste = l.reduce((s, x) => s + x.total - x.faits, 0);
  return (
    <section className="pile"><h2>{reste ? `${pluriel(reste, 'point')} Azure à mettre en place` : 'Points Azure à mettre en place'}</h2>
      {l.length > 0 ? <ul className="liste">{l.map(({ p, faits, total }) => <li key={p.id}><a className="rang" href={lien('projet', p.id)}><span><strong>{d.clients.find((c) => c.id === p.clientId)?.nom}</strong>, {enPhrase(nomOffre(p.offre))}</span><span>{faits} sur {total}</span></a></li>)}</ul> : <p className="aide">La checklist de chaque offre apparaît ici dès qu'un projet est ouvert.</p>}</section>
  );
}

function ServiceSimple({ service }: { service: Service }) {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre(), o = objectifs(d, auj).lignes.find((l) => l.service === service), r = reponses(d).valeurs, n = notes(r)[service];
  const certifs = d.echeances.filter((e) => e.type === 'certification' && !e.fait).sort((a, b) => a.date.localeCompare(b.date));
  const nom = o?.nom ?? '', titre = o?.realise === undefined ? `${nom} : à compléter` : o.cible === undefined ? `${nom} : objectif à fixer` : (o.ecart ?? 0) >= 0 ? `${nom} : objectif atteint` : `Il manque ${fNombre(-(o.ecart ?? 0))} ${nom.toLowerCase().replace(' obtenus', '')}`;
  return (
    <>{service === 'commerce' ? <TeteCommerce /> : <div className="pile"><h1>{titre}</h1><p className="ligne"><span className="grand">{o?.realise === undefined ? '–' : fNombre(o.realise)}</span><span>{o?.cible === undefined ? 'Objectif à fixer' : `sur ${fNombre(o.cible)} visés cette année`}</span></p><div><button type="button" onClick={() => { ouvrir({ type: 'objectifs' }); }}>Mettre à jour l'objectif</button></div></div>}
      {service === 'marketing' && <div className="deux"><Campagnes /><OutilsEditeurs /></div>}{service === 'marketing' && <Courriels />}
      <div className="deux"><section className="pile"><div className="ligne entre"><h2>Actions du service</h2><button type="button" onClick={() => { ouvrir({ type: 'action', service }); }}>Ajouter une action</button></div><ListeActions actions={d.actions.filter((a) => a.service === service)} avecProjet />{service === 'commerce' && <div style={{ marginTop: 24 }}><Declics /></div>}</section>
        <div className="pile large">
          {service === 'commerce' && <OffresCommerce />}
          {service === 'technique' && <section className="pile"><h2>{certifs.length ? pluriel(certifs.length, 'examen prévu', 'examens prévus') : 'Aucun examen prévu'}</h2><ul>{certifs.map((c) => <li key={c.id}>{c.titre}</li>)}</ul><p className="aide">{REGLES.examens.texte} <a href={REGLES.examens.lien} target="_blank" rel="noreferrer">{REGLES.examens.source}</a>.</p><div><button type="button" onClick={() => { ouvrir({ type: 'echeance' }); }}>Ajouter une date d'examen</button></div></section>}
          <section><NoteServiceLigne nom={SERVICES.find(([s]) => s === service)?.[1] ?? ''} n={n} /></section></div></div>
      <PlanPropose service={service} />{service === 'technique' && <><div className="deux"><ChargeEquipe /><ScoreResume /></div><PointsAzure /></>}</>
  );
}
