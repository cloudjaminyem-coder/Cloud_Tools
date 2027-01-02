import { objectifs } from '../../calculs/objectifs';
import { joursEntre, moisDe } from '../../calculs/dates';
import { echeancesOuvertes, type LigneEcheance } from '../../calculs/echeances';
import { fDelai, fEuros, fJour, fMois, fNombre, fPourcent, pluriel } from '../../calculs/format';
import { margeParGrossiste } from '../../calculs/marge';
import { priorites, type Cible } from '../../calculs/priorites';
import { ecart, evolutionMensuelle, historique, revenu, type Ecart } from '../../calculs/revenu';
import { ROLES_DEF, SERVICES, type Sujet } from '../../contenus/roles';
import { poser } from '../../donnees/depot';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { BarresMois } from '../base';
import { useFenetre } from '../fenetre';
import { aller, lien } from '../navigation';

function conclusion(total: number | undefined, e: Ecart | undefined): string {
  if (total === undefined) return 'Indiquez votre revenu Azure pour savoir où vous en êtes.';
  if (!e) return 'Fixez un objectif pour voir ce qui manque.';
  if (e.manque <= 0) return "L'objectif est atteint. Protégez ce revenu.";
  const cours = e.enCours === 0 ? "Aucun n'est en cours." : e.enCours === 1 ? 'Un est en cours.' : `${e.enCours} sont en cours.`;
  return `Il manque ${fEuros(e.manque)} par mois, soit ${pluriel(e.projets, 'projet')}. ${cours}`;
}

export function useAgir() {
  const { ouvrir } = useFenetre();
  return (c: Cible) => {
    if (c.type === 'projet') aller('projet', c.id);
    else if (c.type === 'action') ouvrir({ type: 'action', id: c.id });
    else if (c.type === 'echeance' || c.type === 'campagne') ouvrir({ type: c.type, id: c.id });
    else if (c.quoi === 'objectif') ouvrir({ type: 'objectifs' });
    else if (c.quoi === 'projet') ouvrir({ type: 'projet' });
    else if (c.quoi === 'consommation') aller('outils', 'import');
    else aller('diagnostic', 'entreprise');
  };
}

export function Accueil() {
  const d = useDossier(), { auj, reglages } = useMagasin(), { ouvrir } = useFenetre(), agir = useAgir();
  const r = revenu(d), e = ecart(d, r.total), cible = d.revendeur.objectifs.revenu, part = (v: number) => (cible ? Math.min(100, Math.max(0, (v / cible) * 100)) : 0);
  const prochaine = echeancesOuvertes(d).find((x) => x.date >= auj), role = ROLES_DEF[reglages.role ?? 'dirigeant'];
  const visibles = role.sujets.filter((s) => s !== 'marge' || (d.revendeur.voirMarges && !reglages.modeRdv));
  return (
    <>
      <section className="une">
        <div className="pile tetiere">
          <div>
            <p>Revenu Azure mensuel{r.mois && <span className="gris">, {fMois(r.mois)}</span>}</p>
            {r.total === undefined ? <p className="grand gris" style={{ fontSize: 44, lineHeight: 1.25 }}>À compléter</p> : <p className="grand" data-test="revenu">{fEuros(r.total)}</p>}
          </div>
          {cible !== undefined && r.total !== undefined && <div className="pile serre">
            <div className="jauge" aria-hidden="true"><b style={{ width: `${part(r.total + (e?.enCoursMontant ?? 0))}%` }} /><i style={{ width: `${part(r.total)}%` }} /></div>
            <p className="ligne entre"><span>Objectif {fEuros(cible)}{d.revendeur.objectifs.echeance && <span className="hors-tel">, avant le {fJour(d.revendeur.objectifs.echeance)}</span>}</span><span className="gris">{Math.round((r.total / cible) * 100)} % atteints</span></p>
          </div>}
          <h1>{conclusion(r.total, e)}</h1>
          {(r.total === undefined || cible === undefined) && <div><button type="button" className="principal" onClick={() => { ouvrir({ type: 'objectifs' }); }}>{r.total === undefined ? 'Indiquer mon revenu' : 'Fixer un objectif'}</button></div>}
          <div className="hors-tel"><CalculRevenu /></div>
        </div>
        <div className="pile serre">
          <h2 className="cache">À faire en premier</h2>
          <ol>{priorites(d, auj).map((p, i) => (
            <li key={`${p.cible.type}-${i}`} className="prio">
              <div><strong>{p.titre}</strong><p className="raison"><span className={p.retard ? 'retard' : ''}>{p.raison}</span><span className="gris hors-tel"> · {p.detail}</span></p></div>
              <button type="button" className={i === 0 && r.total !== undefined && cible !== undefined ? 'principal' : ''} aria-label={`${p.bouton} : ${p.titre}`} onClick={() => { agir(p.cible); }}>{p.bouton}</button>
            </li>))}
          </ol>
          {prochaine
            ? <a className="proche" href={lien('projets', 'echeances')} data-test="echeance"><span><span className="gris">Prochaine échéance</span><br /><strong>{prochaine.titre}</strong></span><span className="chiffre">{joursEntre(auj, prochaine.date) === 0 ? "Aujourd'hui" : <>{joursEntre(auj, prochaine.date)} <small>{joursEntre(auj, prochaine.date) > 1 ? 'jours' : 'jour'}</small></>}<span className="cache"> restants</span></span></a>
            : <p className="proche" data-test="echeance"><span>Aucune échéance à venir</span><button type="button" onClick={() => { ouvrir({ type: 'echeance' }); }}>Ajouter</button></p>}
        </div>
      </section>
      <div className="hors-bureau" style={{ marginTop: 16 }}><CalculRevenu /></div>
      <div className="sujets">{[0, 1].map((c) => <div key={c}>{visibles.map((s, i) => i % 2 === c && <div key={s} style={{ order: i }}><SujetAccueil sujet={s} /></div>)}</div>)}</div>
    </>
  );
}

function CalculRevenu() {
  const d = useDossier(), r = revenu(d), e = ecart(d, r.total);
  if (r.total === undefined) return null;
  const origine = r.source === 'clients' ? `dernier relevé de ${pluriel(r.lignes.length - r.aCompleter.length, 'client')}` : 'montant saisi dans vos objectifs';
  return (
    <details><summary>Voir le calcul</summary>
      <ul className="liste">
        <li>Consommation Azure : <span className="nombre">{fEuros(r.azure ?? 0)}</span> <span className="gris">({origine})</span></li>
        <li>Contrats managés : <span className="nombre">{fEuros(r.contrats)}</span></li>
        {r.plusAnciens.length > 0 && <li>{pluriel(r.plusAnciens.length, 'client')} avec un chiffre plus ancien d'un ou deux mois : {r.plusAnciens.map((c) => c.nom).join(', ')}.</li>}
        {r.aCompleter.length > 0 && <li>{pluriel(r.aCompleter.length, 'client')} sans chiffre récent, non compté{r.aCompleter.length > 1 ? 's' : ''} : {r.aCompleter.map((c, i) => <span key={c.id}>{i > 0 && ', '}<a href={lien('client', c.id)}>{c.nom}</a></span>)}.</li>}
        {e && e.manque > 0 && <li>Un projet rapporte {fEuros(e.moyenne)} par mois en moyenne, {e.base === 'projets' ? `d'après ${e.nombreBase === 1 ? 'votre projet chiffré' : `vos ${e.nombreBase} projets chiffrés`}` : 'd’après les repères de nos offres (estimé)'}. {fEuros(e.manque)} ÷ {fEuros(e.moyenne)} = {pluriel(e.projets, 'projet')}.</li>}
        {e && e.enCours > 0 && <li>Les projets en cours pèsent {fEuros(e.enCoursMontant)} par mois s'ils aboutissent tous. C'est la partie hachurée.</li>}
      </ul>
    </details>
  );
}

function SujetAccueil({ sujet }: { sujet: Sujet }) {
  return sujet === 'objectifs' ? <Objectifs /> : sujet === 'consommation' ? <Consommation /> : sujet === 'echeances' ? <Echeances /> : <Marge />;
}

function Objectifs() {
  const d = useDossier(), { auj, reglages } = useMagasin(), { ouvrir } = useFenetre(), { lignes, depuis } = objectifs(d, auj);
  const premier = ROLES_DEF[reglages.role ?? 'dirigeant'].service;
  const tri = [...lignes].sort((a, b) => Number(b.service === premier) - Number(a.service === premier));
  const fixes = lignes.filter((l) => l.cible !== undefined), atteints = fixes.filter((l) => (l.ecart ?? -1) >= 0).length;
  const f = (euros: boolean, v: number) => (euros ? fEuros(v) : fNombre(v));
  return (
    <section className="sujet pile">
      <h2>{fixes.length && !atteints ? (fixes.length === 1 ? "L'objectif n'est pas encore atteint" : `Aucun des ${fixes.length} objectifs n'est encore atteint`) : fixes.length ? `${atteints} objectif${atteints > 1 ? 's' : ''} sur ${fixes.length} atteint${atteints > 1 ? 's' : ''}` : 'Aucun objectif fixé'}</h2>
      <ul className="liste">{tri.map((l) => (
        <li key={l.cle} className="pile serre">
          <p className="ligne entre"><strong><a href={lien('equipes', l.service)}>{SERVICES.find(([s]) => s === l.service)?.[1]}</a></strong><span>{l.realise === undefined ? <span className="gris">À compléter</span> : <span className="nombre">{f(l.euros, l.realise)}</span>}{l.cible !== undefined && <span className="gris"> sur {f(l.euros, l.cible)}</span>}</span></p>
          {l.cible !== undefined && l.realise !== undefined && <div className="jauge fine" aria-hidden="true"><i style={{ width: `${Math.min(100, (l.realise / Math.max(1, l.cible)) * 100)}%` }} /></div>}
          <p className="gris">{l.nom}{l.cible === undefined ? ' : objectif à fixer' : l.ecart === undefined ? '' : l.ecart >= 0 ? ' : atteint' : ` : il manque ${f(l.euros, -l.ecart)}`}</p>
        </li>))}
      </ul>
      <p className="ligne entre"><button type="button" onClick={() => { ouvrir({ type: 'objectifs' }); }}>Mettre à jour</button><span className="gris">Depuis le {fJour(depuis)}</span></p>
    </section>
  );
}

function Consommation() {
  const d = useDossier(), r = revenu(d), ev = evolutionMensuelle(d), baisses = r.lignes.filter((l) => l.baisse);
  if (r.source !== 'clients') return (
    <section className="sujet pile"><h2>Suivez la consommation de vos clients</h2><div className="vide"><p>Importez un relevé pour voir l'évolution, vos cinq premiers clients et les baisses.</p><a className="bouton" href={lien('outils', 'import')}>Importer un fichier</a></div></section>
  );
  const titre = baisses.length ? `La consommation baisse chez ${baisses.length === 1 ? (baisses[0]?.client.nom ?? '') : pluriel(baisses.length, 'client')}` : ev === undefined ? 'Consommation Azure du mois' : Math.round(ev) === 0 ? 'La consommation est stable' : ev > 0 ? 'La consommation progresse' : 'La consommation recule';
  return (
    <section className="sujet pile">
      <h2>{titre}</h2>
      <p className="ligne"><span className="chiffre">{fEuros(r.azure ?? 0)}</span><span>{ev === undefined ? 'Mois précédent à compléter' : `${fPourcent(ev)} sur un mois, à clients identiques`}</span></p>
      {baisses.map((l) => <p key={l.client.id}><span className="retard">Baisse de plus de 20 % :</span> <a href={lien('client', l.client.id)}>{l.client.nom}</a>, {fPourcent(l.evolution ?? 0)} en {fMois(l.mois ?? '')}.</p>)}
      <BarresMois titre="Consommation Azure par mois" donnees={historique(d)} />
      <div className="tableau"><table><thead><tr><th>Cinq premiers clients</th><th className="droite">Par mois</th><th className="droite">Sur un mois</th></tr></thead>
        <tbody>{r.lignes.filter((l) => l.montant !== undefined).slice(0, 5).map((l) => <tr key={l.client.id}><td><a href={lien('client', l.client.id)}>{l.client.nom}</a></td><td className="droite">{fEuros(l.montant ?? 0)}</td><td className="droite">{l.evolution === undefined ? '–' : fPourcent(l.evolution)}</td></tr>)}</tbody></table></div>
      <p><a href={lien('projets', 'clients')}>Voir tous les clients</a></p>
    </section>
  );
}

const TYPES: Record<LigneEcheance['type'], string> = { projet: 'Projet', certification: 'Certification', incentive: 'Incentive', campagne: 'Campagne' };
export function RangEcheance({ e }: { e: LigneEcheance }) {
  const { auj } = useMagasin(), { ouvrir } = useFenetre();
  return (
    <button type="button" className="rang" onClick={() => { if (e.projetId) aller('projet', e.projetId); else ouvrir({ type: e.campagneId ? 'campagne' : 'echeance', id: e.id }); }}>
      <span><strong>{e.titre}</strong><br /><span className="gris">{TYPES[e.type]}, {fJour(e.date)}{e.aConfirmer && ', à confirmer'}</span></span>
      <span className={e.date < auj ? 'retard' : 'nombre'} style={{ textAlign: 'right', whiteSpace: 'normal' }}>{fDelai(e.date, auj)}</span>
    </button>
  );
}
function Echeances() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre(), l = echeancesOuvertes(d).filter((e) => joursEntre(auj, e.date) <= 90), retard = l.filter((e) => e.date < auj).length;
  return (
    <section className="sujet pile">
      <h2>{retard ? `${pluriel(retard, 'échéance')} en retard` : l.length ? `${pluriel(l.length, 'échéance')} à 90 jours` : 'Rien de prévu à 90 jours'}</h2>
      {l.length > 0 && <ul className="liste">{l.slice(0, 5).map((e) => <li key={`${e.type}${e.id}`}><RangEcheance e={e} /></li>)}</ul>}
      <p className="ligne"><button type="button" onClick={() => { ouvrir({ type: 'echeance' }); }}>Ajouter une échéance</button><a href={lien('projets', 'echeances')}>Tout voir</a></p>
    </section>
  );
}

export function Marge() {
  const d = useDossier(), { auj, modifier } = useMagasin(), { ouvrir } = useFenetre();
  const depuis = objectifs(d, auj).depuis, l = margeParGrossiste(d.achatsVentes, moisDe(depuis)), toutes = l.length ? l : margeParGrossiste(d.achatsVentes), total = toutes.reduce((s, x) => s + x.marge, 0);
  const complets = toutes.some((x) => x.vente > 0);
  return (
    <section className="sujet pile">
      <h2>{complets ? `${toutes[0]?.grossiste ?? ''} vous rapporte le plus` : 'Marge par grossiste à compléter'}</h2>
      {complets && <p className="ligne"><span className="chiffre">{fEuros(total)}</span><span>{l.length ? `de marge depuis le ${fJour(depuis)}` : 'de marge, toutes périodes connues'}</span></p>}
      {toutes.length > 0 && <div className="tableau"><table><thead><tr><th>Grossiste</th><th className="droite">Marge</th><th className="droite">Taux</th></tr></thead>
        <tbody>{toutes.map((x) => <tr key={x.grossiste}><td>{x.grossiste}{x.incomplets > 0 && <><br /><small className="gris">{x.incomplets} mois sans achat ou sans vente, non compté{x.incomplets > 1 && 's'}</small></>}</td><td className="droite">{x.vente ? fEuros(x.marge) : '–'}</td><td className="droite">{x.taux === undefined ? '–' : `${x.taux.toFixed(1).replace('.', ',')} %`}</td></tr>)}</tbody></table></div>}
      <p className="aide">Marge = montant vendu moins montant acheté. Taux calculé sur le montant vendu.</p>
      <p className="ligne"><button type="button" onClick={() => { ouvrir({ type: 'achat' }); }}>Ajouter un mois</button><button type="button" className="discret" onClick={() => { void modifier([poser('revendeurs', { ...d.revendeur, voirMarges: false })]); }}>Masquer cette rubrique</button></p>
    </section>
  );
}
