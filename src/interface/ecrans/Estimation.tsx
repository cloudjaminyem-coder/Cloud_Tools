import { joursEntre } from '../../calculs/dates';
import { ecrireCsv } from '../../calculs/csv';
import { VERSIONS, aPrevoir, chiffrer, choisirTaille, csvEstimation, offreEngagement, tarif, type Famille, type VersionChiffree } from '../../calculs/estimation';
import { fEuros, fJour, fNombre, pluriel } from '../../calculs/format';
import { enPhrase, nomOffre } from '../../contenus/offres';
import { CALCULATEUR, PRIX, PRIX_ANCIENS_JOURS } from '../../contenus/prix';
import { REGLES } from '../../contenus/regles';
import { poser, retirer } from '../../donnees/depot';
import type { Estimation, Serveur } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { ACompleter, Supprimer } from '../base';
import { useFenetre } from '../fenetre';
import { telecharger } from '../fichiers';
import { aller, lien } from '../navigation';
import { Introuvable } from './Projets';

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (n: number) => `${Math.round(n * 100)}\u00a0%`;

/** Montant mensuel au prix client de la version retenue. Absent si l'estimation est incomplète. */
export function montantRetenu(e: Estimation): number | undefined {
  const m = chiffrer(e, PRIX, e.version).mensuel;
  return m === undefined ? undefined : tarif(m, e.majoration, undefined).client;
}

export function DatePrix({ majore = false }: { majore?: boolean }) {
  const { auj } = useMagasin(), vieux = joursEntre(PRIX.releveLe, auj) > PRIX_ANCIENS_JOURS;
  return <p className="aide">{majore ? 'Prix proposés, établis à partir des prix Azure' : 'Prix publics Azure'}, région {PRIX.region}, relevés le {fJour(PRIX.releveLe)}, hors taxes.{vieux && <strong className="retard"> Ce relevé a plus de {PRIX_ANCIENS_JOURS} jours : vérifiez dans le calculateur avant de remettre un prix.</strong>} <a href={CALCULATEUR} target="_blank" rel="noreferrer">Calculateur officiel</a></p>;
}

export function ListeEstimations() {
  const d = useDossier(), { ouvrir } = useFenetre(), n = d.estimations.length;
  return (
    <div className="pile large"><div className="pile"><p><a href={lien('outils')}>Outils</a> › Estimations</p><div className="ligne entre"><h1>{n ? `${pluriel(n, 'estimation')} Azure` : 'Chiffrez votre premier projet'}</h1><button type="button" className="principal" onClick={() => { ouvrir({ type: 'estimation' }); }}>Nouvelle estimation</button></div><DatePrix /></div>
      {n > 0 ? <ul className="liste">{d.estimations.map((e) => { const m = montantRetenu(e); return <li key={e.id}><a className="rang" href={lien('estimation', e.id)}><span><strong>{e.nom}</strong><br /><span className="gris">{pluriel(e.serveurs.reduce((s, x) => s + x.nombre, 0), 'serveur')}, version {e.version}</span></span><span style={{ textAlign: 'right' }}>{m === undefined ? <span className="gris">À compléter</span> : <span className="nombre">{fEuros(m)} / mois</span>}</span></a></li>; })}</ul>
        : <div className="vide"><p>Décrivez les serveurs du client. Vous obtenez trois versions chiffrées, avec les économies possibles et leurs contreparties.</p></div>}</div>
  );
}

const FAMILLES: Famille[] = ['Machines', 'Licences', 'Disques', 'Sauvegarde', 'Réseau', 'Sécurité et supervision'];

export function FicheEstimation({ id }: { id: string }) {
  const d = useDossier(), { modifier, reglages, auj } = useMagasin(), { ouvrir } = useFenetre(), e = d.estimations.find((x) => x.id === id), rdv = reglages.modeRdv;
  if (!e) return <Introuvable />;
  const versions = VERSIONS.map((v) => chiffrer(e, PRIX, v)), v = versions.find((x) => x.id === e.version) as VersionChiffree;
  // En rendez-vous, tout est montré au prix client : l'écart avec le prix public ne se voit pas.
  const f = 1 + e.majoration / 100, prix = (n: number) => fEuros(n * f), remise = d.revendeur.remises?.[e.grossiste], t = v.mensuel === undefined ? undefined : tarif(v.mensuel, e.majoration, remise);
  const projet = d.projets.find((p) => p.id === e.projetId), client = d.clients.find((c) => c.id === projet?.clientId), vide = !e.serveurs.length;
  const reporte = projet && t && projet.consommation?.valeur === Math.round(t.client) && (e.contrat === undefined || projet.contrat?.valeur === e.contrat);
  return (
    <div className="pile large">
      <div className="pile">
        <p><a href={lien('outils', 'estimations')}>Estimations</a> › {client ? client.nom : 'Sans projet'}</p>
        <h1>{e.nom}</h1>
        {!vide && <div className="segments" role="group" aria-label="Version" style={{ maxWidth: 560 }}>{VERSIONS.map((x) => <button key={x} type="button" aria-pressed={x === e.version} onClick={() => { void modifier([poser('estimations', { ...e, version: x })], true); }}>{x === 'haute disponibilité' ? <><span className="hors-tel">Haute disponibilité</span><span className="hors-bureau">Haute dispo.</span></> : majuscule(x)}</button>)}</div>}
        {t ? <>
          <p className="ligne"><span className="grand" data-test="estimation">{fEuros(t.client)}</span><span>par mois, hors taxes<br /><span className="gris">{fEuros(t.client * 36)} sur trois ans</span></span></p>
          {v.sansOptimisation !== undefined && v.mensuel !== undefined && v.sansOptimisation - v.mensuel > 1 && <p><strong>{prix(v.sansOptimisation - v.mensuel)} économisés par mois</strong> grâce aux optimisations. Sans elles : {prix(v.sansOptimisation)}.</p>}
        </> : vide ? <div className="vide"><p>Ajoutez un serveur : processeur, mémoire, disque. Le prix apparaît aussitôt, en trois versions.</p></div>
          : <div className="vide" role="alert"><p><strong>Cette version ne peut pas être chiffrée.</strong></p><ul>{v.problemes.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        <div className="ligne">
          <button type="button" className={vide ? 'principal' : ''} onClick={() => { ouvrir({ type: 'serveur', estimationId: id }); }}>Ajouter un serveur</button>
          {t && projet && !reporte && <button type="button" className="principal" onClick={() => { void modifier([poser('projets', { ...projet, consommation: { valeur: Math.round(t.client), origine: 'estimé', le: auj }, ...(e.contrat !== undefined && { contrat: { valeur: e.contrat, origine: 'estimé' as const, le: auj } }) })]); }}>Reporter dans le projet</button>}
          {t && !projet && <button type="button" onClick={() => { ouvrir({ type: 'estimation', id }); }}>Rattacher à un projet</button>}
          {!vide && <button type="button" onClick={() => { telecharger(`estimation-${e.nom.replace(/[^\p{L}\d]+/gu, '-').slice(0, 60)}.csv`, ecrireCsv(csvEstimation(e, versions, PRIX, rdv ? undefined : { remise })), 'text/csv'); }}>Exporter en CSV</button>}
        </div>
        {reporte && projet && <p role="status">Ce montant est reporté dans le projet <a href={lien('projet', projet.id)}>{client?.nom}, {enPhrase(nomOffre(projet.offre))}</a>.</p>}
      </div>
      {!vide && <div className="deux">
        <div className="pile large">
          <section className="pile"><h2>Les trois versions</h2><div className="tableau"><table><thead><tr><th>Version</th><th className="droite">Par mois</th><th className="droite">Trois ans</th></tr></thead>
            <tbody>{versions.map((x) => <tr key={x.id}><td>{x.id === e.version ? <strong>{majuscule(x.id)}</strong> : majuscule(x.id)}</td>{x.mensuel === undefined ? <td className="droite gris" colSpan={2}>À compléter</td> : <><td className="droite nombre">{prix(x.mensuel)}</td><td className="droite">{prix(x.mensuel * 36)}</td></>}</tr>)}</tbody></table></div></section>
          <Optimisations v={v} prix={prix} />
          {t && <section className="pile"><h2>Le détail, poste par poste</h2><div className="tableau"><table><tbody>{FAMILLES.map((fam) => { const l = v.postes.filter((p) => p.famille === fam); return l.length ? [
            <tr key={fam}><th scope="col" style={{ paddingTop: 20 }}>{fam}</th><td className="droite nombre" style={{ paddingTop: 20 }}>{prix(l.reduce((s, p) => s + p.mensuel, 0))}</td></tr>,
            ...l.map((p, i) => <tr key={`${fam}${i}`}><td>{p.nom}<br /><small className="gris">{p.detail}</small></td><td className="droite">{prix(p.mensuel)}</td></tr>)] : null; })}</tbody></table></div><DatePrix majore={e.majoration > 0} /></section>}
        </div>
        <div className="pile large">
          <section className="pile"><h2>{pluriel(e.serveurs.reduce((s, x) => s + x.nombre, 0), 'serveur')}</h2><ul className="liste">{e.serveurs.map((s) => <LigneServeur key={s.id} s={s} e={e} />)}</ul></section>
          <section className="pile"><div className="ligne entre"><h2>À toujours prévoir</h2><button type="button" onClick={() => { ouvrir({ type: 'options', id }); }}>Modifier les options</button></div>
            <ul className="liste">{aPrevoir(e).map((x) => <li key={x.nom}><p className="ligne entre"><strong>{x.nom}</strong><span className={x.fait ? 'gris' : ''}>{x.fait ? 'Compté' : 'À prévoir'}</span></p>{!x.fait && <p className="gris">{x.conseil}</p>}</li>)}</ul></section>
          {!rdv && <section className="pile"><div className="ligne entre"><h2>Votre marge</h2><button type="button" onClick={() => { ouvrir({ type: 'tarif', id }); }}>Modifier le prix</button></div>
            {t && <table><tbody>
              <tr><th scope="row">Prix public</th><td className="droite">{fEuros(v.mensuel ?? 0)}</td></tr><tr><th scope="row">Prix client</th><td className="droite">{fEuros(t.client)}{e.majoration > 0 && <><br /><small className="gris">prix public + {String(e.majoration).replace('.', ',')} %</small></>}</td></tr>
              <tr><th scope="row">Prix d'achat</th><td className="droite">{t.achat === undefined ? <ACompleter agir={() => { ouvrir({ type: 'tarif', id }); }} /> : <>{fEuros(t.achat)}<br /><small className="gris">{e.grossiste}</small></>}</td></tr>
              <tr><th scope="row">Marge Azure</th><td className="droite">{t.marge === undefined ? 'À compléter' : <strong>{fEuros(t.marge)} / mois</strong>}{t.taux !== undefined && <><br /><small className="gris">{t.taux.toFixed(1).replace('.', ',')} % du prix client</small></>}</td></tr>
              {e.contrat !== undefined && <tr><th scope="row">Contrat managé, en plus</th><td className="droite">{fEuros(e.contrat)} / mois</td></tr>}</tbody></table>}</section>}
          <details><summary>Hypothèses de cette version</summary><ul className="liste">{v.hypotheses.map((h) => <li key={h}>{h}</li>)}</ul></details>
        </div>
      </div>}
      <p className="ligne"><button type="button" onClick={() => { ouvrir({ type: 'estimation', id }); }}>Renommer ou changer de projet</button><Supprimer quoi="cette estimation" agir={() => { void modifier([retirer('estimations', id)]).then((ok) => { if (ok) aller('outils', 'estimations'); }); }} /></p>
    </div>
  );
}

function LigneServeur({ s, e }: { s: Serveur; e: Estimation }) {
  const { ouvrir } = useFenetre(), eco = e.version === 'économique', t = choisirTaille(PRIX, s, s.charge === 'légère' || eco), o = t && offreEngagement(t, s.usage, eco ? 3 : 1, s.heures);
  return <li><button type="button" className="rang" onClick={() => { ouvrir({ type: 'serveur', estimationId: e.id, id: s.id }); }}><span><strong>{s.nombre > 1 && `${s.nombre} × `}{s.nom}</strong>{s.environnement === 'test' && ' (test)'}<br /><span className="gris">{fNombre(s.vcpu)} vCPU, {fNombre(s.memoire)} Go, {s.systeme === 'windows' ? 'Windows' : 'Linux'}{s.sql && ', SQL Server'}</span></span><span style={{ textAlign: 'right' }}>{t?.nom ?? 'À corriger'}</span></button>
    {o && <p className="aide">{majuscule(o.nom)} : {pct(o.remise)} de moins sur la machine, rentable au-delà de {pct(o.seuil)} du temps. {s.usage === 'incertain' ? 'À décider après 30 jours.' : o.rentable ? 'Appliqué.' : `Non appliqué : elle tourne ${pct(s.heures / 730)} du temps.`}</p>}</li>;
}

function Optimisations({ v, prix }: { v: VersionChiffree; prix: (n: number) => string }) {
  const groupe = (titre: string, appliquee: boolean) => { const l = v.optimisations.filter((o) => o.appliquee === appliquee); return l.length > 0 && <section className="pile"><h2>{titre}</h2><ul className="liste">{l.map((o) => <li key={o.nom}><p className="ligne entre"><strong>{o.nom}</strong><span className="nombre">{prix(o.gain)} / mois</span></p><p className="gris">En échange : {o.contrepartie.charAt(0).toLowerCase() + o.contrepartie.slice(1)}</p></li>)}</ul></section>; };
  return <>{groupe('Économies déjà comptées', true)}{groupe('Économies encore possibles', false)}
    <details><summary>Les règles appliquées</summary><ul className="liste">{([REGLES.reservation, REGLES.echange, REGLES.planEconomies, REGLES.hybride, REGLES.premium] as const).map((r) => <li key={r.texte}><p>{r.texte}</p><p className="aide"><a href={r.lien} target="_blank" rel="noreferrer">{r.source}</a>, consulté le {fJour(r.consulteLe)}, {r.statut}.</p></li>)}</ul></details></>;
}
