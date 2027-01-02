import { useState } from 'react';
import { plusMois } from '../../calculs/dates';
import { echeancesOuvertes } from '../../calculs/echeances';
import { fDelai, fEuros, fJour, fMois, fPourcent, pluriel } from '../../calculs/format';
import { ecrireIcs } from '../../calculs/ics';
import { detacher } from '../../calculs/formation';
import { enRetard, pointsManquants, prochaineAction, reculer } from '../../calculs/projets';
import { revenu, revenuProjet } from '../../calculs/revenu';
import { SECTEURS, libelle } from '../../contenus/listes';
import { estIdOffre } from '../../contenus/fiches';
import { enPhrase, nomOffre } from '../../contenus/offres';
import { PHASES, defPhase } from '../../contenus/phases';
import { SERVICES } from '../../contenus/roles';
import { poser, retirer } from '../../donnees/depot';
import type { Action, Chiffre, Phase, Projet } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { ACompleter, BarresMois, Icone, Onglets, Source, Supprimer } from '../base';
import { useFenetre } from '../fenetre';
import { telecharger } from '../fichiers';
import { aller, lien } from '../navigation';
import { RangEcheance } from './Accueil';
import { AideProjet } from './Apprendre';
import { montantRetenu } from './Estimation';

const PAGES = [['projets', 'Projets'], ['projets/clients', 'Clients'], ['projets/actions', 'Actions'], ['projets/echeances', 'Échéances']] as const;

export function EspaceProjets({ page }: { page?: string }) {
  return <div className="pile large"><Onglets nom="Espace Projets" courant={page ? `projets/${page}` : 'projets'} pages={PAGES} />
    {page === 'clients' ? <Clients /> : page === 'actions' ? <Actions /> : page === 'echeances' ? <Echeances /> : <Projets />}</div>;
}

function Projets() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre();
  const ouverts = d.projets.filter((p) => p.statut === 'ouvert'), retards = ouverts.filter((p) => enRetard(p, d.actions, auj)).length, finis = d.projets.filter((p) => p.statut !== 'ouvert');
  const sans = ouverts.filter((p) => !prochaineAction(p.id, d.actions)).length, total = ouverts.reduce((s, p) => s + (revenuProjet(p) ?? 0), 0);
  const [phase, setPhase] = useState<Phase>(() => PHASES.find((ph) => ouverts.some((p) => p.phase === ph.id))?.id ?? 'avant-vente');
  const titre = !ouverts.length ? 'Aucun projet en cours' : retards ? `${pluriel(retards, 'projet')} en retard` : sans ? `${pluriel(sans, 'projet')} sans prochaine action` : ouverts.length === 1 ? 'Un projet avance comme prévu' : `${ouverts.length} projets avancent comme prévu`;
  return (
    <>
      <div className="ligne entre"><div className="pile serre"><h1>{titre}</h1>{total > 0 && <p>{pluriel(ouverts.length, 'projet')} en cours, pour {fEuros(total)} de revenu mensuel s'ils aboutissent tous.</p>}</div>
        <button type="button" className="principal" onClick={() => { ouvrir({ type: 'projet' }); }}>Nouveau projet</button></div>
      {!ouverts.length ? <div className="vide"><p>Un client, une offre, une prochaine action : un projet se crée en moins d'une minute.</p></div> : <div className="pile">
        <div className="segments hors-bureau" role="group" aria-label="Phase affichée">{PHASES.map((ph) => <button key={ph.id} type="button" aria-pressed={phase === ph.id} onClick={() => { setPhase(ph.id); }}>{ph.nom} {ouverts.filter((p) => p.phase === ph.id).length}</button>)}</div>
        <div className="colonnes">{PHASES.map((ph) => {
          const l = ouverts.filter((p) => p.phase === ph.id).sort((a, b) => Number(enRetard(b, d.actions, auj)) - Number(enRetard(a, d.actions, auj)) || (revenuProjet(b) ?? 0) - (revenuProjet(a) ?? 0));
          return <section key={ph.id} className={phase === ph.id ? '' : 'hors-tel'} aria-label={ph.nom}><h2 className="hors-tel">{ph.nom} <span className="gris">{l.length}</span></h2><p className="aide">{ph.etapes}</p>
            <div style={{ marginTop: 12 }}>{l.map((p) => <CarteProjet key={p.id} p={p} />)}{!l.length && <p className="projet gris">Aucun projet dans cette phase.</p>}</div></section>;
        })}</div></div>}
      {finis.length > 0 && <details><summary>Projets terminés et perdus ({finis.length})</summary><ul className="liste">{finis.map((p) => <li key={p.id}><a className="rang" href={lien('projet', p.id)}><span><strong>{d.clients.find((c) => c.id === p.clientId)?.nom}</strong>, {enPhrase(nomOffre(p.offre))}</span><span>{p.statut === 'perdu' ? `Perdu. ${p.motifPerte ?? ''}` : 'En contrat'}</span></a></li>)}</ul></details>}
    </>
  );
}

function CarteProjet({ p }: { p: Projet }) {
  const d = useDossier(), { auj } = useMagasin(), a = prochaineAction(p.id, d.actions), r = revenuProjet(p), manque = pointsManquants(p).length, total = defPhase(p.phase).points.length;
  return (
    <a className="projet" href={lien('projet', p.id)}>
      <span className="ligne entre"><h3>{d.clients.find((c) => c.id === p.clientId)?.nom ?? 'Client supprimé'}</h3>{r !== undefined && <span className="nombre">{fEuros(r)} / mois</span>}</span>
      <span>{nomOffre(p.offre)} <span className="gris">· {total - manque} point{total - manque > 1 ? 's' : ''} sur {total}</span></span>
      {p.echeance && p.echeance < auj && <span className="retard">Échéance : {fDelai(p.echeance, auj).toLowerCase()}</span>}
      {a ? <span>{a.titre} : <span className={a.date < auj ? 'retard' : ''}>{fDelai(a.date, auj).toLowerCase()}</span></span> : <span className="retard">Aucune prochaine action datée</span>}
    </a>
  );
}

function Montant({ libelle: l, c, suffixe, agir }: { libelle: string; c?: Chiffre; suffixe: string; agir: () => void }) {
  return <tr><th scope="row">{l}</th><td className="droite">{c ? <>{fEuros(c.valeur)}{suffixe}<br /><Source origine={c.origine} /></> : <ACompleter agir={agir} />}</td></tr>;
}

export function FicheProjet({ id }: { id: string }) {
  const d = useDossier(), { auj, modifier, reglages } = useMagasin(), { ouvrir } = useFenetre(), p = d.projets.find((x) => x.id === id);
  if (!p) return <Introuvable />;
  const c = d.clients.find((x) => x.id === p.clientId), ph = defPhase(p.phase), r = revenuProjet(p), ouvert = p.statut === 'ouvert', a = prochaineAction(p.id, d.actions), manque = pointsManquants(p).length;
  const actions = d.actions.filter((x) => x.projetId === p.id), modif = () => { ouvrir({ type: 'projet', id }); };
  const cocher = (cle: string) => { void modifier([poser('projets', { ...p, points: p.points.includes(cle) ? p.points.filter((x) => x !== cle) : [...p.points, cle] })], true); };
  const estimations = d.estimations.filter((x) => x.projetId === p.id);
  // Une estimation et un exercice survivent à leur projet : ils redeviennent libres.
  const supprimer = async () => { if (await modifier([...actions.map((x) => retirer('actions', x.id)), ...estimations.map((x) => poser('estimations', { ...x, projetId: undefined })), ...detacher(d, [p.id]), retirer('projets', p.id)])) aller('projets'); };
  return (
    <div className="pile large">
      <div className="pile">
        <p><a href={lien('projets')}>Projets</a> › {ouvert ? ph.nom : p.statut === 'perdu' ? 'Perdu' : 'En contrat'}</p>
        <h1>{c?.nom} : {enPhrase(nomOffre(p.offre))}</h1>
        {r !== undefined && <p className="ligne"><span className="grand">{fEuros(r)}</span><span>de revenu Azure par mois</span></p>}
        {p.statut === 'perdu' && <p><strong>Projet perdu.</strong> Motif : {p.motifPerte}</p>}
        {ouvert && p.echeance && p.echeance < auj && <p className="retard">Échéance du projet : {fDelai(p.echeance, auj).toLowerCase()}</p>}
        {ouvert && p.phase !== 'après-vente' && !reglages.modeRdv && estIdOffre(p.offre) && <p className="ligne"><a className="bouton" href={lien('pitch', '-', '-', p.offre)}>Préparer le pitch</a><a href={lien('offre', p.offre)}>Voir la fiche d'offre</a></p>}
      </div>
      <div className="deux">
        <div className="pile large">
          <section className="pile"><div className="ligne entre"><h2>{a ? 'Prochaine action' : ouvert ? 'Planifiez la prochaine action' : 'Actions'}</h2><button type="button" onClick={() => { ouvrir({ type: 'action', projetId: p.id }); }}>Ajouter une action</button></div>
            {ouvert && !a && <p className="retard">Ce projet n'a pas de prochaine action datée.</p>}<ListeActions actions={actions} /></section>
          {ouvert && <section className="pile"><h2>{manque ? `Encore ${pluriel(manque, 'point')} avant la suite` : 'Prêt pour la suite'}</h2><p className="aide">{ph.etapes}</p>
            <div>{ph.points.map(([cle, l]) => <label key={cle} className="case"><input type="checkbox" checked={p.points.includes(cle)} onChange={() => { cocher(cle); }} />{l}</label>)}</div>
            <div className="ligne"><button type="button" className={manque ? '' : 'principal'} onClick={() => { ouvrir({ type: 'avancer', id }); }}>{ph.avancer}</button>
              {p.phase !== 'avant-vente' && <button type="button" className="discret" onClick={() => { void modifier(reculer(p, auj)); }}>Revenir à la phase précédente</button>}</div></section>}
        </div>
        <div className="pile large">
          <section className="pile"><h2>Détails</h2><table><tbody>
            <Montant libelle="Consommation Azure" c={p.consommation} suffixe=" / mois" agir={modif} /><Montant libelle="Contrat managé" c={p.contrat} suffixe=" / mois" agir={modif} /><Montant libelle="Projet initial" c={p.forfait} suffixe="" agir={modif} />
            <tr><th scope="row">Responsable</th><td className="droite">{d.revendeur.equipe.find((e) => e.id === p.responsableId)?.nom ?? <ACompleter agir={modif} />}</td></tr>
            <tr><th scope="row">Échéance</th><td className="droite">{p.echeance ? fJour(p.echeance) : <ACompleter agir={modif} />}</td></tr>
            <tr><th scope="row">Client</th><td className="droite"><a href={lien('client', p.clientId)}>{c?.nom}</a></td></tr></tbody></table>
            <div><strong>Risques</strong><p style={{ whiteSpace: 'pre-wrap' }}>{p.risques || 'Aucun risque noté.'}</p></div>
            <div className="ligne"><button type="button" onClick={modif}>Modifier</button>{ouvert && <button type="button" onClick={() => { ouvrir({ type: 'perdre', id }); }}>Projet perdu</button>}
              {p.statut === 'perdu' && <button type="button" onClick={() => { void modifier([poser('projets', { ...p, statut: 'ouvert', motifPerte: undefined, passages: [...p.passages, { vers: ph.nom, le: auj, raison: 'Projet rouvert' }] })]); }}>Rouvrir</button>}
              <Supprimer quoi="ce projet et ses actions" agir={() => { void supprimer(); }} /></div></section>
          <section className="pile"><h2>{estimations.length ? 'Estimation Azure' : 'Pas encore estimé'}</h2>
            {estimations.length > 0 && <ul className="liste">{estimations.map((x) => { const m = montantRetenu(x); return <li key={x.id}><a className="rang" href={lien('estimation', x.id)}><span><strong>{x.nom}</strong><br /><span className="gris">version {x.version}</span></span><span>{m === undefined ? 'À compléter' : `${fEuros(m)} / mois`}</span></a></li>; })}</ul>}
            <div><button type="button" onClick={() => { ouvrir({ type: 'estimation', projetId: p.id }); }}>{estimations.length ? 'Nouvelle estimation' : 'Estimer ce projet'}</button></div></section>
          <AideProjet p={p} />
          {p.passages.length > 0 && <details><summary>Historique</summary><ul className="liste">{p.passages.map((x, i) => <li key={i}>{fJour(x.le)} : {x.vers}{x.raison && <span className="gris">. {x.raison}</span>}</li>)}</ul></details>}
        </div>
      </div>
    </div>
  );
}

export function ListeActions({ actions, avecProjet = false }: { actions: Action[]; avecProjet?: boolean }) {
  const d = useDossier(), { auj, modifier } = useMagasin(), { ouvrir } = useFenetre();
  const rang = (a: Action) => {
    const p = avecProjet && a.projetId ? d.projets.find((x) => x.id === a.projetId) : undefined, qui = d.revendeur.equipe.find((e) => e.id === a.responsableId)?.nom, faite = a.statut === 'faite';
    return <li key={a.id} className="ligne" style={{ flexWrap: 'nowrap' }}>
      <input type="checkbox" checked={faite} aria-label={`Fait : ${a.titre}`} onChange={() => { void modifier([poser('actions', { ...a, statut: faite ? 'ouverte' : 'faite', faiteLe: faite ? undefined : auj })], true); }} />
      <button type="button" className="rang" onClick={() => { ouvrir({ type: 'action', id: a.id }); }}><span><strong>{a.titre}</strong><br /><span className="gris">{[p && `${d.clients.find((c) => c.id === p.clientId)?.nom ?? ''}, ${enPhrase(nomOffre(p.offre))}`, qui, SERVICES.find(([s]) => s === a.service)?.[1]].filter(Boolean).join(' · ')}</span></span>
        <span className={!faite && a.date < auj ? 'retard' : 'gris'} style={{ textAlign: 'right' }}>{faite ? 'Fait' : fDelai(a.date, auj)}</span></button></li>;
  };
  const o = actions.filter((a) => a.statut === 'ouverte').sort((a, b) => a.date.localeCompare(b.date)), f = actions.filter((a) => a.statut === 'faite').sort((a, b) => (b.faiteLe ?? '').localeCompare(a.faiteLe ?? ''));
  return <>{o.length > 0 ? <ul className="liste">{o.map(rang)}</ul> : <p className="gris">Aucune action ouverte.</p>}{f.length > 0 && <details><summary>Actions faites ({f.length})</summary><ul className="liste">{f.map(rang)}</ul></details>}</>;
}

function Actions() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre(), perdus = new Set(d.projets.filter((p) => p.statut === 'perdu').map((p) => p.id));
  const l = d.actions.filter((a) => !a.projetId || !perdus.has(a.projetId)), o = l.filter((a) => a.statut === 'ouverte'), r = o.filter((a) => a.date < auj).length;
  return <><div className="ligne entre"><h1>{r ? `${pluriel(r, 'action')} en retard` : o.length ? `${pluriel(o.length, 'action')} à faire, aucun retard` : 'Aucune action à faire'}</h1><button type="button" className="principal" onClick={() => { ouvrir({ type: 'action' }); }}>Nouvelle action</button></div><ListeActions actions={l} avecProjet /></>;
}

function Echeances() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre(), l = echeancesOuvertes(d), r = l.filter((e) => e.date < auj).length, v = l.filter((e) => e.date >= auj);
  const agenda = (liste: typeof l) => { telecharger('echeances-azure.ics', ecrireIcs(liste.map((e) => ({ ...e, titre: e.aConfirmer ? `${e.titre} (à confirmer)` : e.titre })), new Date()), 'text/calendar'); };
  return (
    <><div className="ligne entre"><h1>{r ? `${pluriel(r, 'échéance')} en retard` : v[0] ? `Prochaine échéance ${fDelai(v[0].date, auj).toLowerCase()}` : 'Aucune échéance prévue'}</h1><button type="button" className="principal" onClick={() => { ouvrir({ type: 'echeance' }); }}>Nouvelle échéance</button></div>
      {l.length > 0 ? <><ul className="liste">{l.map((e) => <li key={`${e.type}${e.id}`} className="ligne" style={{ flexWrap: 'nowrap' }}><RangEcheance e={e} /><button type="button" className="icone" title="Ajouter à l'agenda" aria-label={`Ajouter à l'agenda : ${e.titre}`} onClick={() => { agenda([e]); }}><Icone nom="agenda" /></button></li>)}</ul>
        {v.length > 1 && <div><button type="button" onClick={() => { agenda(v); }}>Ajouter toutes les dates à venir à l'agenda</button></div>}<p className="aide">Le fichier s'ouvre dans l'agenda de votre téléphone ou dans Outlook. Un rappel est prévu la veille à 9 h.</p></>
        : <div className="vide"><p>Ajoutez une date d'examen, d'incentive ou de campagne. L'échéance d'un projet se fixe dans le projet.</p></div>}</>
  );
}

function Clients() {
  const d = useDossier(), { ouvrir } = useFenetre(), r = revenu(d), baisses = r.lignes.filter((l) => l.baisse).length;
  const lignes = r.lignes.length ? r.lignes : d.clients.map((client) => ({ client, montant: undefined, evolution: undefined, baisse: false }));
  return (
    <><div className="ligne entre"><h1>{!d.clients.length ? 'Aucun client enregistré' : baisses ? `${pluriel(baisses, 'client')} en forte baisse` : r.aCompleter.length || r.source !== 'clients' ? `${pluriel(r.source === 'clients' ? r.aCompleter.length : d.clients.length, 'client')} sans chiffre récent` : `${pluriel(d.clients.length, 'client')}, aucune forte baisse`}</h1><button type="button" className="principal" onClick={() => { ouvrir({ type: 'client' }); }}>Nouveau client</button></div>
      {d.clients.length > 0 ? <ul className="liste">{lignes.map((l) => <li key={l.client.id}><a className="rang" href={lien('client', l.client.id)}><span><strong>{l.client.nom}</strong><br /><span className="gris">{l.client.secteur ? libelle(SECTEURS, l.client.secteur) : 'Secteur à compléter'}{l.client.contrat ? `, contrat de ${fEuros(l.client.contrat.valeur)} par mois` : ''}</span></span>
        <span style={{ textAlign: 'right' }}>{l.montant === undefined ? <span className="gris">À compléter</span> : <span className="nombre">{fEuros(l.montant)}</span>}{l.evolution !== undefined && <><br /><span className={l.baisse ? 'retard' : 'gris'}>{l.baisse && 'Baisse, '}{fPourcent(l.evolution)}</span></>}</span></a></li>)}</ul>
        : <div className="vide"><p>Créez un client, ou importez votre relevé de consommation : les clients seront créés pour vous.</p><a className="bouton" href={lien('outils', 'import')}>Importer un relevé</a></div>}</>
  );
}

export function FicheClient({ id }: { id: string }) {
  const d = useDossier(), { reglages, modifier } = useMagasin(), { ouvrir } = useFenetre(), c = d.clients.find((x) => x.id === id);
  if (!c) return <Introuvable />;
  const l = revenu(d).lignes.find((x) => x.client.id === id), consos = d.consommations.filter((x) => x.clientId === id).sort((a, b) => b.mois.localeCompare(a.mois)), projets = d.projets.filter((p) => p.clientId === id), modif = () => { ouvrir({ type: 'client', id }); };
  const dernier = consos[0]?.mois, serie = dernier ? Array.from({ length: 12 }, (_, i) => { const mois = plusMois(dernier, i - 11), v = consos.find((x) => x.mois === mois); return { mois, total: v?.montant.valeur, clients: v ? 1 : 0 }; }) : [];
  return (
    <div className="pile large">
      <div className="pile"><p><a href={lien('projets', 'clients')}>Clients</a> › Fiche</p><h1>{c.nom}</h1>
        {l?.montant === undefined ? <ACompleter libelle="Saisir la consommation" agir={() => { ouvrir({ type: 'consommation', clientId: id }); }} /> : <p className="ligne"><span className="grand">{fEuros(l.montant)}</span><span>de consommation Azure en {fMois(l.mois ?? '')}{l.evolution !== undefined && <><br /><span className={l.baisse ? 'retard' : ''}>{l.baisse && 'Baisse à comprendre : '}{fPourcent(l.evolution)} sur un mois</span></>}</span></p>}
      </div>
      <div className="deux">
        <section className="pile"><div className="ligne entre"><h2>Consommation</h2><button type="button" onClick={() => { ouvrir({ type: 'consommation', clientId: id }); }}>Saisir un mois</button></div>
          {serie.length > 0 && <BarresMois titre="Par mois" donnees={serie} />}
          {consos.length > 0 && <details><summary>Corriger les relevés</summary><table><thead><tr><th>Mois</th><th className="droite">Montant</th><th><span className="cache">Retirer</span></th></tr></thead><tbody>{consos.map((x) => <tr key={x.id}><td>{fMois(x.mois)}<br /><Source origine={x.montant.origine} /></td><td className="droite">{fEuros(x.montant.valeur)}</td><td className="droite"><button type="button" className="discret" aria-label={`Retirer ${fMois(x.mois)}`} onClick={() => { void modifier([retirer('consommations', x.id)]); }}>Retirer</button></td></tr>)}</tbody></table></details>}
        </section>
        <section className="pile"><h2>Fiche</h2><table><tbody>
          <tr><th scope="row">Contrat managé</th><td className="droite">{c.contrat ? <>{fEuros(c.contrat.valeur)} / mois<br /><Source origine={c.contrat.origine} /></> : <ACompleter agir={modif} />}</td></tr>
          <tr><th scope="row">Secteur</th><td className="droite" style={{ whiteSpace: 'normal' }}>{c.secteur ? libelle(SECTEURS, c.secteur) : <ACompleter agir={modif} />}</td></tr>
          {!reglages.modeRdv && <tr><th scope="row">Grossiste</th><td className="droite" style={{ whiteSpace: 'normal' }}>{c.grossiste || <ACompleter agir={modif} />}</td></tr>}</tbody></table>
          <div><button type="button" onClick={modif}>Modifier</button></div>
          <h2>Audit de coûts</h2>{d.audits.filter((a) => a.clientId === id).map((a) => <p key={a.id}><a href={lien('audit', a.id)}>Audit du {fJour(a.le)}</a>, {pluriel(a.constats.length, 'constat')}</p>)}<div><button type="button" onClick={() => { ouvrir({ type: 'audit', clientId: id }); }}>Commencer un audit</button></div>
          <h2>{projets.length ? pluriel(projets.length, 'projet') : 'Aucun projet'}</h2>{projets.map((p) => p.statut === 'ouvert' ? <CarteProjet key={p.id} p={p} /> : <p key={p.id}><a href={lien('projet', p.id)}>{nomOffre(p.offre)}</a>, {p.statut}</p>)}</section>
      </div>
    </div>
  );
}

export const Introuvable = () => <div className="vide"><h1>Cet élément n'existe plus</h1><p>Il a été supprimé, ou il appartient à un autre revendeur.</p><a className="bouton" href={lien('accueil')}>Retour à l'accueil</a></div>;
