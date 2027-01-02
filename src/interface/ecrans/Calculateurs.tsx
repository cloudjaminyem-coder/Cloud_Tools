import { useState } from 'react';
import { contratsDe, HYPOTHESES, hypotheses, reponses, trajectoire, CLES_TRAJECTOIRE, SCENARIOS, type Scenario } from '../../calculs/diagnostic';
import { tarif } from '../../calculs/estimation';
import { fEuros, fNombre, pluriel } from '../../calculs/format';
import { lireNombre } from '../../calculs/nombres';
import { DOMAINES, SEUIL_SCORE, TAUX_INCENTIVE, dansUnAn, dollar, incentives, scorePartenaire, type Domaine } from '../../calculs/partenaire';
import { revenu } from '../../calculs/revenu';
import { etapeDe, nomChamp } from '../../contenus/diagnostic';
import { GROSSISTES } from '../../contenus/grossistes';
import { REGLES, type Regle } from '../../contenus/regles';
import { poser } from '../../donnees/depot';
import type { Diagnostic } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { Champ, Formulaire, type Lecteur } from '../base';
import { lien } from '../navigation';

const Fil = ({ nom }: { nom: string }) => <p><a href={lien('outils')}>Outils</a> › {nom}</p>;
const Officiel = ({ r }: { r: Regle }) => <p className="aide">{r.texte} <a href={r.lien} target="_blank" rel="noreferrer">{r.source}</a>, {r.statut}.</p>;
const Masque = () => <div className="vide"><h1>Calcul masqué en rendez-vous</h1><p>Quittez le mode rendez-vous pour l'ouvrir.</p></div>;

export function Score() {
  const d = useDossier(), r = reponses(d).valeurs, plus = dansUnAn(r), l = DOMAINES.map(([id, nom]) => ({ id, nom, a: scorePartenaire(r, id), b: plus && scorePartenaire(plus, id) })).sort((x, y) => (y.a.total ?? -1) - (x.a.total ?? -1)), m = l[0];
  const [choix, setChoix] = useState<Domaine>(), s = l.find((x) => x.id === choix) ?? m;
  if (!m || !s) return null;
  return (
    <div className="pile large"><div className="pile"><Fil nom="Score partenaire" />
      <h1>{m.a.total === undefined ? 'Score à compléter' : m.a.atteint ? `Les ${SEUIL_SCORE} points sont atteints en ${m.nom}` : `Il manque ${Math.max(1, SEUIL_SCORE - m.a.total)} points pour la désignation ${m.nom}`}</h1>
      <div className="segments" role="group" aria-label="Domaine" style={{ maxWidth: 480 }}>{DOMAINES.map(([id, nom]) => <button key={id} type="button" aria-pressed={s.id === id} onClick={() => { setChoix(id); }}>{nom}</button>)}</div>
      {s.a.total !== undefined && <><p className="ligne"><span className="grand">{s.a.total}</span><span>points sur 100 en {s.nom}<br /><span className="gris">{s.b?.total !== undefined && `${s.b.total} dans un an si le plan est tenu`}</span></span></p><div className="jauge" aria-hidden="true"><i style={{ width: `${s.a.total}%` }} /></div></>}</div>
      <section className="pile"><h2>Critère par critère</h2><table><thead><tr><th>Critère</th><th className="droite">Aujourd'hui</th><th className="droite">Dans un an</th></tr></thead><tbody>{s.a.criteres.map((c, i) => <tr key={c.nom}><td>{c.nom}{c.points === 0 && <><br /><small className="retard">Un point au moins est exigé</small></>}</td><td className="droite">{c.points === undefined ? <a href={lien('diagnostic', etapeDe(c.manque[0] ?? ''))}>À compléter</a> : `${c.points} sur ${c.max}`}</td><td className="droite">{s.b?.criteres[i]?.points ?? '–'}</td></tr>)}</tbody></table>
        {s.a.manque.length > 0 && <p>Il manque {pluriel(s.a.manque.length, 'réponse')} : {s.a.manque.slice(0, 4).map(nomChamp).join(', ')}{s.a.manque.length > 4 && '…'}</p>}
        <p>Estimation faite avec tout votre revenu Azure. Microsoft calcule par domaine, avec ses propres critères. Le score officiel se lit dans Partner Center.</p><Officiel r={REGLES.score} /></section></div>
  );
}

export function ScoreResume() {
  const r = reponses(useDossier()).valeurs;
  return <section className="pile"><h2>Score partenaire Microsoft</h2><ul className="liste">{DOMAINES.map(([id, nom]) => { const s = scorePartenaire(r, id); return <li key={id} className="pile serre"><p className="ligne entre"><strong>{nom}</strong>{s.total === undefined ? <span className="gris">À compléter, {pluriel(s.manque.length, 'réponse')}</span> : <span className="nombre">{s.total} sur {SEUIL_SCORE} requis</span>}</p>{s.total !== undefined && <div className="jauge fine" aria-hidden="true"><i style={{ width: `${Math.min(100, (s.total / SEUIL_SCORE) * 100)}%` }} /></div>}</li>; })}</ul><p className="aide">Estimation. Le score officiel se lit dans Partner Center.</p><div><a className="bouton" href={lien('outils', 'score')}>Voir le détail</a></div></section>;
}

export function CalculIncentives() {
  const d = useDossier(), { modifier, reglages } = useMagasin(), r = reponses(d).valeurs, h = hypotheses(r), plus = dansUnAn(r), n = (k: string) => (typeof r[k] === 'number' ? r[k] : undefined), acr = n('acr') ?? revenu(d).azure;
  const avant = acr === undefined ? undefined : 6 * (acr + (n('acr0') ?? acr)), propose = acr === undefined ? undefined : Math.round(6 * (acr + (typeof plus?.acr === 'number' ? plus.acr : acr)));
  const [saisi, setSaisi] = useState<string>();
  if (reglages.modeRdv) return <Masque />;
  const lu = saisi === undefined ? propose : lireNombre(saisi), attendu = typeof lu === 'number' && lu >= 0 ? lu : undefined, i = attendu !== undefined && avant !== undefined ? incentives(r, attendu, avant) : undefined, ko = i?.conditions.filter((c) => c.remplie !== true).length ?? 0;
  return (
    <div className="pile large"><div className="pile"><Fil nom="Incentives" /><h1>{!i ? 'Incentives à compléter' : ko ? `${pluriel(ko, 'condition')} à remplir avant de toucher les incentives` : 'Les incentives Azure semblent accessibles'}</h1>
      {i && <p className="ligne"><span className="grand">{fEuros(i.total)}</span><span>{ko ? 'possibles' : 'estimés'} sur douze mois<br /><span className="gris">{fEuros(i.base)} sur la consommation, {fEuros(i.acceleration)} sur la croissance</span></span></p>}</div>
      <div className="deux"><section className="pile"><h2>Le calcul</h2>
        <div className="champ" style={{ maxWidth: 360 }}><label htmlFor="attendu">Revenu Azure attendu sur douze mois</label><div className="unite"><input id="attendu" inputMode="decimal" autoComplete="off" value={saisi ?? (propose === undefined ? '' : String(propose))} onChange={(e) => { setSaisi(e.target.value); }} /><span>€</span></div><small>{saisi === undefined && propose !== undefined ? (h ? 'Proposé selon votre trajectoire.' : 'Proposé selon votre consommation actuelle.') : lu === null ? <span className="erreur">Écrivez un nombre sans point.</span> : 'Votre chiffre.'}</small></div>
        {avant !== undefined ? <ul className="liste"><li>{TAUX_INCENTIVE.base} % de toute la consommation.</li><li>{TAUX_INCENTIVE.acceleration} % de la hausse, par rapport aux {fEuros(avant)} estimés sur les douze derniers mois{n('acr0') === undefined && ', faute de chiffre il y a un an'}.</li><li>Un dollar vaut {String(dollar(r)).replace('.', ',')} €. <a href={lien('outils', 'scenarios')}>Modifier</a></li></ul> : <p><a href={lien('diagnostic', 'partenariats')}>Indiquer la consommation actuelle</a></p>}</section>
        <section className="pile"><h2>Les conditions</h2>{!i && <p>Indiquez d'abord votre consommation Azure.</p>}<ul className="liste">{(i?.conditions ?? []).map((c) => <li key={c.nom} className="ligne entre"><span style={{ flex: '1 1 200px' }}>{c.nom}</span>{c.remplie === undefined ? <a href={lien('diagnostic', etapeDe(c.manque[0] ?? 'csp'))}>À compléter</a> : <strong className={c.remplie ? '' : 'retard'}>{c.remplie ? 'Remplie' : 'À remplir'}</strong>}</li>)}</ul><Officiel r={REGLES.tauxIncentives} /><Officiel r={REGLES.incentive} /></section></div>
      {d.revendeur.diagnostic.h_usd !== undefined && <p><button type="button" onClick={() => { const { h_usd: _, ...reste } = d.revendeur.diagnostic; void _; void modifier([poser('revendeurs', { ...d.revendeur, diagnostic: reste })]); }}>Revenir au dollar par défaut</button></p>}</div>
  );
}

export function CalculMarge() {
  const d = useDossier(), { modifier, reglages } = useMagasin(), azure = revenu(d).azure, [volume, setVolume] = useState<string>(), [majoration, setMajoration] = useState('0');
  if (reglages.modeRdv) return <Masque />;
  const remises = d.revendeur.remises ?? {}, v = volume === undefined ? (azure === undefined ? undefined : Math.round(azure)) : lireNombre(volume), m = lireNombre(majoration) ?? 0, ok = typeof v === 'number' && v >= 0;
  const l = GROSSISTES.map((g) => ({ g, t: ok ? tarif(v, m, remises[g]) : undefined })).sort((a, b) => (b.t?.marge ?? -Infinity) - (a.t?.marge ?? -Infinity)), [un, deux] = l.filter((x) => x.t?.marge !== undefined);
  const valider = async (f: Lecteur) => {
    const lues = GROSSISTES.map((g, i) => [g, f.nombre(`r${i}`, 100)] as const);
    if (Object.keys(f.erreurs).length) return false;
    return modifier([poser('revendeurs', { ...d.revendeur, remises: Object.fromEntries(lues.filter((x): x is readonly [typeof x[0], number] => x[1] !== undefined)) })]);
  };
  const gain = un?.t?.marge !== undefined && deux?.t?.marge !== undefined ? (un.t.marge - deux.t.marge) * 12 : 0;
  return (
    <div className="pile large"><div className="pile"><Fil nom="Marge par grossiste" /><h1>{un ? (gain > 0.5 ? `${un.g} rapporte ${fEuros(gain)} de plus par an` : deux ? 'Vos conditions se valent' : `${fEuros((un.t?.marge ?? 0) * 12)} de marge par an chez ${un.g}`) : 'Comparez vos grossistes'}</h1>
      <div className="duo" style={{ maxWidth: 620 }}><div className="champ"><label htmlFor="volume">Azure au prix public</label><div className="unite"><input id="volume" inputMode="decimal" autoComplete="off" value={volume ?? (azure === undefined ? '' : String(Math.round(azure)))} onChange={(e) => { setVolume(e.target.value); }} /><span>€ / mois</span></div><small>{volume === undefined && azure !== undefined ? 'Votre consommation actuelle.' : v === null ? <span className="erreur">Écrivez un nombre sans point.</span> : 'Votre chiffre.'}</small></div>
        <div className="champ"><label htmlFor="majoration">Ajouté au prix public</label><div className="unite"><input id="majoration" inputMode="decimal" autoComplete="off" value={majoration} onChange={(e) => { setMajoration(e.target.value); }} /><span>%</span></div></div></div></div>
      <div className="deux"><section className="pile"><h2>Le résultat</h2><table><thead><tr><th>Grossiste</th><th className="droite">Achat</th><th className="droite">Marge</th></tr></thead><tbody>{l.map(({ g, t }) => <tr key={g}><td>{g}</td><td className="droite">{t?.achat === undefined ? <span className="gris">À compléter</span> : fEuros(t.achat)}</td><td className="droite">{t?.marge === undefined ? '–' : <><strong>{fEuros(t.marge)}</strong>{t.taux !== undefined && <><br /><small className="gris">{t.taux.toFixed(1).replace('.', ',')} %</small></>}</>}</td></tr>)}</tbody></table><p className="aide">Montants par mois. Marge = prix client moins prix d'achat. Taux calculé sur le prix client.</p></section>
        <section className="pile"><h2>Vos remises</h2><Formulaire bouton="Enregistrer mes remises" valider={valider}>{GROSSISTES.map((g, i) => <Champ key={`${g}${remises[g] ?? ''}`} nom={`r${i}`} libelle={g} type="nombre" unite="% du prix public" defaut={remises[g]} />)}</Formulaire><p className="aide">Lisez-les dans vos conditions. Elles ne sont jamais montrées en mode rendez-vous.</p></section></div></div>
  );
}

export function Scenarios() {
  const d = useDossier(), { modifier, reglages } = useMagasin(), r = reponses(d).valeurs, auto = hypotheses(r, false), h = hypotheses(r), c = contratsDe(d);
  if (!auto || !h) { const manque = CLES_TRAJECTOIRE.filter((k) => r[k] === undefined || r[k] === ''); return <div className="pile large"><div className="pile"><Fil nom="Trois scénarios" /><h1>Scénarios à compléter</h1></div><div className="vide"><p>Il manque {pluriel(manque.length, 'réponse')} au diagnostic : {manque.slice(0, 4).map(nomChamp).join(', ')}{manque.length > 4 && '…'}</p><a className="bouton" href={lien('diagnostic', etapeDe(manque[0] ?? ''))}>Compléter le diagnostic</a></div></div>; }
  const noms = Object.keys(SCENARIOS) as Scenario[], y = Object.fromEntries(noms.map((s) => [s, trajectoire(r, c, s) ?? []])) as Record<Scenario, NonNullable<ReturnType<typeof trajectoire>>>;
  const visibles = HYPOTHESES.filter((x) => !reglages.modeRdv || !x.interne), corrigees = HYPOTHESES.filter((x) => r[`h_${x.cle}`] !== undefined).length + (r.h_usd === undefined ? 0 : 1);
  const garder = (suite: Diagnostic) => modifier([poser('revendeurs', { ...d.revendeur, diagnostic: suite })]);
  const sans = (cles: string[]) => Object.fromEntries(Object.entries(d.revendeur.diagnostic).filter(([k]) => !cles.includes(k)));
  const valider = async (l: Lecteur) => {
    const lues = visibles.map((x) => { const v = l.nombre(x.cle, x.max); if (v !== undefined && x.min !== undefined && v < x.min) l.erreurs[x.cle] ??= `Le minimum est ${x.min}.`; return [x, v] as const; }), usd = l.nombre('usd', 10);
    if (usd === 0) l.erreurs.usd ??= 'Indiquez une valeur supérieure à zéro.';
    if (Object.keys(l.erreurs).length) return false;
    // Une valeur égale à la proposition n'est pas figée : elle suivra le diagnostic.
    return garder({ ...sans([...visibles.map((x) => `h_${x.cle}`), 'h_usd']), ...Object.fromEntries(lues.filter(([x, v]) => v !== undefined && v !== auto[x.cle]).map(([x, v]) => [`h_${x.cle}`, v as number])), ...(usd !== undefined && usd !== 0.9 && { h_usd: usd }) });
  };
  return (
    <div className="pile large"><div className="pile"><Fil nom="Trois scénarios" /><h1>Entre {fEuros(y.prudent[2]?.mensuel ?? 0)} et {fEuros(y.ambitieux[2]?.mensuel ?? 0)} par mois dans trois ans</h1>
      <div className="tableau"><table><thead><tr><th>Scénario</th><th className="droite">3 ans</th><th className="droite">6 ans</th><th className="droite">9 ans</th></tr></thead><tbody>{noms.map((s) => <tr key={s}><td>{SCENARIOS[s].nom}<br /><small className="gris">+ {fNombre(y[s][0]?.nouveaux ?? 0)} clients en un an</small></td>{[2, 5, 8].map((a) => <td key={a} className="droite">{fEuros(y[s][a]?.mensuel ?? 0)}</td>)}</tr>)}</tbody></table></div><p className="aide">Revenu Azure mensuel estimé en fin d'année : consommation et contrats managés.</p></div>
      <section className="pile" style={{ maxWidth: 760 }}><h2>{corrigees ? `${pluriel(corrigees, 'hypothèse')} à votre main` : 'Ajustez les hypothèses'}</h2><p>Les valeurs proposées viennent de votre diagnostic et des repères des offres. Remplacez-les par vos chiffres : toute l'application se recalcule.</p>
        <Formulaire key={JSON.stringify(h)} bouton="Recalculer" valider={valider} pied={corrigees > 0 && <button type="button" className="discret" onClick={() => { void garder(sans([...HYPOTHESES.map((x) => `h_${x.cle}`), 'h_usd'])); }}>Revenir aux valeurs proposées</button>}>
          <div className="duo">{visibles.map((x) => <Champ key={x.cle} nom={x.cle} libelle={x.nom} type="nombre" unite={x.unite} defaut={h[x.cle]} aide={h[x.cle] === auto[x.cle] ? 'estimé' : `saisi, ${fNombre(auto[x.cle])} proposé`} />)}<Champ nom="usd" libelle="Valeur d'un dollar" type="nombre" unite="€" defaut={dollar(r)} aide="Sert aux seuils de Microsoft, en dollars." /></div></Formulaire></section></div>
  );
}
