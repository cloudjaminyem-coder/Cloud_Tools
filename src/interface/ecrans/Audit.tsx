import { TYPES_CONSTAT, bilan, economie } from '../../calculs/audit';
import { ecrireCsv } from '../../calculs/csv';
import { fEuros, fJour, pluriel } from '../../calculs/format';
import { PRIX } from '../../contenus/prix';
import { poser, retirer } from '../../donnees/depot';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { Supprimer } from '../base';
import { useFenetre } from '../fenetre';
import { telecharger } from '../fichiers';
import { aller, lien } from '../navigation';
import { DatePrix } from './Estimation';
import { Introuvable } from './Projets';

export function ListeAudits() {
  const d = useDossier(), { ouvrir } = useFenetre(), l = [...d.audits].sort((a, b) => b.le.localeCompare(a.le)), total = l.reduce((s, a) => s + bilan(a, PRIX).aFaire, 0);
  return (
    <div className="pile large"><div className="pile"><p><a href={lien('outils')}>Outils</a> › Audits de coûts</p><div className="ligne entre"><h1>{total > 0 ? `${fEuros(total)} par mois à faire économiser` : l.length ? 'Aucune économie en attente' : 'Trouvez ce que vos clients paient pour rien'}</h1><button type="button" className="principal" onClick={() => { ouvrir({ type: 'audit' }); }}>Nouvel audit</button></div></div>
      {l.length > 0 ? <ul className="liste">{l.map((a) => { const b = bilan(a, PRIX); return <li key={a.id}><a className="rang" href={lien('audit', a.id)}><span><strong>{d.clients.find((c) => c.id === a.clientId)?.nom}</strong><br /><span className="gris">{fJour(a.le)}, {pluriel(a.constats.length, 'constat')}</span></span><span className="nombre" style={{ textAlign: 'right' }}>{fEuros(b.trouve)} / mois</span></a></li>; })}</ul>
        : <div className="vide"><p>Un audit tient en une heure, avec le portail Azure du client ouvert. Notez ce que vous trouvez : l'économie est calculée pour vous.</p></div>}</div>
  );
}

export function FicheAudit({ id }: { id: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { ouvrir } = useFenetre(), a = d.audits.find((x) => x.id === id);
  if (!a) return <Introuvable />;
  const client = d.clients.find((c) => c.id === a.clientId), b = bilan(a, PRIX), type = (t: string) => TYPES_CONSTAT.find((x) => x.id === t);
  const lignes = a.constats.map((c) => ({ c, t: type(c.type), ...economie(c, PRIX) })).sort((x, y) => Number(x.c.fait) - Number(y.c.fait) || (y.montant ?? -1) - (x.montant ?? -1));
  const exporter = () => { telecharger(`audit-azure-${a.le}.csv`, ecrireCsv([['Client', client?.nom ?? ''], ['Date', a.le], [], ['Constat', 'Ressource', 'Nombre', 'Économie par mois en euros', 'Origine', 'Action', 'Statut'], ...lignes.map((l) => [l.t?.nom ?? '', l.c.ressource, l.c.quantite, l.montant === undefined ? 'À compléter' : Math.round(l.montant * 100) / 100, l.origine, l.t?.agir ?? '', l.c.fait ? 'Fait' : 'À faire'])]), 'text/csv'); };
  return (
    <div className="pile large">
      <div className="pile"><p><a href={lien('outils', 'audits')}>Audits de coûts</a> › <a href={lien('client', a.clientId)}>{client?.nom}</a></p>
        <h1>{!a.constats.length ? 'Parcourez ces cinq points avec le client' : b.trouve > 0 ? `${client?.nom ?? 'Ce client'} peut économiser ${fEuros(b.trouve * 12)} par an` : 'Économies à compléter'}</h1>
        {b.trouve > 0 && <p className="ligne"><span className="grand" data-test="audit">{fEuros(b.trouve)}</span><span>par mois, dont {fEuros(b.obtenu)} déjà obtenus</span></p>}
        {b.incomplets > 0 && <p>{pluriel(b.incomplets, 'constat')} sans montant, non compté{b.incomplets > 1 && 's'}.</p>}
        <div className="ligne"><button type="button" className="principal" onClick={() => { ouvrir({ type: 'constat', auditId: id }); }}>Ajouter un constat</button>{a.constats.length > 0 && <button type="button" onClick={exporter}>Exporter en CSV</button>}</div></div>
      {lignes.length > 0 && <section className="pile"><h2>Constats</h2><ul className="liste">{lignes.map(({ c, t, montant, origine }) => <li key={c.id} className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'start' }}>
        <input type="checkbox" checked={c.fait} style={{ marginTop: 10 }} aria-label={`Corrigé : ${t?.nom ?? ''} ${c.ressource}`} onChange={() => { void modifier([poser('audits', { ...a, constats: a.constats.map((x) => (x.id === c.id ? { ...x, fait: !x.fait } : x)) })], true); }} />
        <div style={{ flex: 1 }}><button type="button" className="rang" onClick={() => { ouvrir({ type: 'constat', auditId: id, id: c.id }); }}><span><strong>{c.quantite > 1 && `${c.quantite} × `}{t?.nom}</strong>{c.ressource && <><br /><span className="gris">{c.ressource}</span></>}</span><span style={{ textAlign: 'right' }}>{montant === undefined ? <span className="gris">À compléter</span> : <><span className="nombre">{fEuros(montant)} / mois</span><br /><small className="gris">{origine}</small></>}</span></button>{!c.fait && <p className="gris">{t?.agir}</p>}</div></li>)}</ul></section>}
      <section className="pile"><h2>{lignes.length ? 'Les cinq points à vérifier' : 'Où regarder'}</h2><ul className="liste">{TYPES_CONSTAT.map((t) => <li key={t.id}><h3>{t.nom}</h3><p>{t.pourquoi}</p><p className="gris">{t.ou}</p></li>)}</ul><p>Économies estimées au prix public, sans engagement ni remise. La facture du client fait foi.</p><DatePrix /></section>
      <p><Supprimer quoi="cet audit" agir={() => { void modifier([retirer('audits', id)]).then((ok) => { if (ok) aller('outils', 'audits'); }); }} /></p>
    </div>
  );
}
