import { useState } from 'react';
import { ecrireCsv } from '../../calculs/csv';
import { fDelai, fEuros, fJour, fNombre, pluriel } from '../../calculs/format';
import { charges, suivi } from '../../calculs/suivi';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { useFenetre } from '../fenetre';
import { telecharger } from '../fichiers';
import { lien } from '../navigation';

export function Suivi() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre(), [qui, setQui] = useState(''), tout = suivi(d, auj), l = tout.filter((x) => !qui || x.projet.responsableId === qui), retards = tout.filter((x) => x.retard).length;
  const exporter = () => { telecharger(`suivi-projets-${auj}.csv`, ecrireCsv([['Client', 'Projet', 'Phase', 'Responsable', 'Points faits', 'Points', 'Échéance', 'Prochaine action', "Date de l'action", 'Jours de retard', 'Revenu mensuel en euros'], ...l.map((x) => [x.client, x.offre, x.phase, x.responsable ?? '', x.faits, x.points, x.echeance ?? '', x.action?.titre ?? '', x.action?.date ?? '', x.joursRetard, x.mensuel ?? ''])]), 'text/csv'); };
  return (
    <div className="pile large"><div className="pile"><p><a href={lien('outils')}>Outils</a> › Suivi des projets</p><div className="ligne entre"><h1>{!tout.length ? 'Aucun projet en cours' : retards ? `${pluriel(retards, 'projet')} en retard sur ${tout.length}` : `${pluriel(tout.length, 'projet')}, aucun retard`}</h1>{tout.length > 0 && <button type="button" onClick={exporter}>Exporter en CSV</button>}</div>
      {d.revendeur.equipe.length > 0 && tout.length > 0 && <div className="champ" style={{ maxWidth: 320 }}><label htmlFor="suivi-qui">Responsable</label><select id="suivi-qui" value={qui} onChange={(e) => { setQui(e.target.value); }}><option value="">Toute l'équipe</option>{d.revendeur.equipe.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select></div>}</div>
      {!tout.length ? <div className="vide"><p>Créez un projet pour le suivre ici.</p><button type="button" className="principal" onClick={() => { ouvrir({ type: 'projet' }); }}>Nouveau projet</button></div>
        : <><div className="hors-tel"><table><thead><tr><th>Client et projet</th><th>Phase</th><th>Responsable</th><th>Échéance</th><th>Prochaine action</th><th className="droite">Par mois</th></tr></thead><tbody>{l.map((x) => <tr key={x.projet.id}><td><a href={lien('projet', x.projet.id)}>{x.client}</a><br /><span className="gris">{x.offre}</span></td><td>{x.phase}<br /><span className="gris">{x.faits} sur {x.points}</span></td><td>{x.responsable ?? <span className="gris">À nommer</span>}</td>
          <td>{x.echeance ? <>{fJour(x.echeance)}{x.echeance < auj && <><br /><span className="retard">{fDelai(x.echeance, auj)}</span></>}</> : <span className="gris">À fixer</span>}</td><td>{x.action ? <>{x.action.titre}<br /><span className={x.action.date < auj ? 'retard' : 'gris'}>{fDelai(x.action.date, auj)}</span></> : <span className="retard">Aucune</span>}</td><td className="droite">{x.mensuel === undefined ? <span className="gris">À compléter</span> : fEuros(x.mensuel)}</td></tr>)}</tbody></table></div>
          <ul className="liste hors-bureau">{l.map((x) => <li key={x.projet.id}><a className="rang" href={lien('projet', x.projet.id)}><span><strong>{x.client}</strong><br />{x.offre}<br /><span className="gris">{x.phase}, {x.faits} sur {x.points}. {x.responsable ?? 'Responsable à nommer'}</span></span><span style={{ textAlign: 'right' }} className={x.retard ? 'retard' : 'gris'}>{x.retard ? `En retard de ${pluriel(x.joursRetard, 'jour')}` : x.echeance ? fDelai(x.echeance, auj) : 'Sans échéance'}</span></a></li>)}</ul>{!l.length && <p>Aucun projet en cours pour cette personne.</p>}</>}
      <ChargeEquipe /></div>
  );
}

export function ChargeEquipe() {
  const d = useDossier(), { auj } = useMagasin(), l = charges(d, auj), plus = l.find((c) => c.nom && c.jours + c.joursPossibles > 0);
  return (
    <section className="pile"><h2>{plus ? `${plus.nom ?? ''} porte la plus grosse charge` : 'Charge par personne'}</h2>
      {l.length ? <div className="tableau"><table><thead><tr><th>Personne</th><th className="droite">Jours signés</th><th className="droite">Actions</th></tr></thead><tbody>{l.map((c, i) => <tr key={i}><td>{c.nom ?? 'Sans responsable'}<br /><span className="gris">{pluriel(c.projets, 'projet')}</span></td><td className="droite">{fNombre(c.jours)}{c.joursPossibles > 0 && <><br /><span className="gris">{fNombre(c.jours + c.joursPossibles)} si tout signe</span></>}</td><td className="droite">{c.actions}{c.retards > 0 && <><br /><span className="retard">{c.retards} en retard</span></>}</td></tr>)}</tbody></table></div> : <p className="gris">Ajoutez votre équipe dans les réglages.</p>}
      <p className="aide">Jours de livraison estimés avec les repères de chaque offre, pas avec vos temps réels.</p></section>
  );
}
