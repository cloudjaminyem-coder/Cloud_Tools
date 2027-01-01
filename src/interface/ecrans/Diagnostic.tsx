import { useId, useState } from 'react';
import { estRempli, reponses } from '../../calculs/diagnostic';
import { fNombre } from '../../calculs/format';
import { lireMois } from '../../calculs/importation';
import { lireNombre } from '../../calculs/nombres';
import { ETAPES, type ChampDiag } from '../../contenus/diagnostic';
import { poser } from '../../donnees/depot';
import type { Reponse } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { lien } from '../navigation';

export function EcranDiagnostic({ etape = 'entreprise' }: { etape?: string }) {
  const d = useDossier(), { modifier } = useMagasin(), i = Math.max(0, ETAPES.findIndex((e) => e.id === etape)), e = ETAPES[i], r = reponses(d);
  if (!e) return null;
  const faits = (champs: ChampDiag[]) => champs.filter((c) => estRempli(r.valeurs, c.cle)).length, tous = ETAPES.flatMap((x) => x.champs), reste = tous.length - faits(tous);
  const repondre = (valeurs: Record<string, Reponse | undefined>) => {
    const diagnostic = { ...d.revendeur.diagnostic };
    for (const [k, v] of Object.entries(valeurs)) { if (v === undefined) Reflect.deleteProperty(diagnostic, k); else diagnostic[k] = v; }
    void modifier([poser('revendeurs', { ...d.revendeur, diagnostic })], true);
  };
  const vides = e.champs.filter((c) => c.type === 'nombre' && !estRempli(r.valeurs, c.cle));
  return (
    <div className="pile large" style={{ maxWidth: 760 }}>
      <div className="pile"><p><a href={lien('equipes', 'direction')}>Direction</a> › Diagnostic</p><h1>{reste === 0 ? 'Le diagnostic est complet' : `Encore ${reste} réponse${reste > 1 ? 's' : ''} sur ${tous.length}`}</h1>
        <div className="jauge fine" aria-hidden="true"><i style={{ width: `${((tous.length - reste) / tous.length) * 100}%` }} /></div><p className="gris">Chaque réponse est enregistrée aussitôt. Laissez vide ce que vous ne savez pas.</p></div>
      <nav className="onglets" aria-label="Étapes du diagnostic">{ETAPES.map((x, n) => <a key={x.id} href={lien('diagnostic', x.id)} aria-current={x.id === e.id ? 'step' : undefined}>{n + 1}. {x.nom} <span className="gris">{faits(x.champs)}/{x.champs.length}</span></a>)}</nav>
      <section className="pile" key={`${d.revendeur.id}${e.id}`}><h2>{e.nom}</h2>
        {e.id === 'competences' && vides.length > 1 && <p><button type="button" onClick={() => { repondre(Object.fromEntries(vides.map((c) => [c.cle, 0]))); }}>Mettre zéro dans les {vides.length} cases vides</button></p>}
        {e.champs.map((c, n) => <div key={c.cle} className="pile">{c.groupe && c.groupe !== e.champs[n - 1]?.groupe && <h3 style={{ marginTop: 12 }}>{c.groupe}</h3>}
          {r.deduites.includes(c.cle) ? <div className="champ"><strong>{c.nom}</strong><span>{fNombre(Number(r.valeurs[c.cle]))} {c.type === 'nombre' && c.unite} <span className="gris">· calculé depuis vos clients et vos projets</span></span></div>
            // La clé remonte le champ quand sa valeur change hors de la saisie.
            : <Question key={`${c.cle}${String(r.valeurs[c.cle])}`} c={c} v={r.valeurs[c.cle]} repondre={(v) => { repondre({ [c.cle]: v }); }} />}</div>)}
      </section>
      <p className="ligne">{ETAPES[i - 1] && <a className="bouton" href={lien('diagnostic', ETAPES[i - 1]?.id ?? '')}>Précédent</a>}{ETAPES[i + 1] ? <a className="bouton principal" href={lien('diagnostic', ETAPES[i + 1]?.id ?? '')}>Suivant : {ETAPES[i + 1]?.nom.toLowerCase()}</a> : <a className="bouton principal" href={lien('equipes', 'direction')}>Voir le résultat</a>}</p>
    </div>
  );
}

function Question({ c, v, repondre }: { c: ChampDiag; v: Reponse | undefined; repondre: (v: Reponse | undefined) => void }) {
  const id = useId(), [erreur, setErreur] = useState(''), aide = erreur || c.aide;
  const communs = { id, 'aria-describedby': aide ? `${id}-a` : undefined, 'aria-invalid': erreur ? true : undefined };
  const note = aide && <small id={`${id}-a`}>{erreur ? <span className="erreur">{erreur}</span> : aide}</small>;
  if (c.type === 'multiple') {
    const l = Array.isArray(v) ? v : [], aucun = Array.isArray(v) && !v.length;
    return <fieldset className="champ"><legend>{c.nom}</legend><div className="duo" style={{ gap: '0 16px' }}>{c.options.map(([k, nom]) => <label key={k} className="case"><input type="checkbox" checked={l.includes(k)} onChange={() => { repondre(l.includes(k) ? l.filter((x) => x !== k) : [...l, k]); }} />{nom}</label>)}
      <label className="case"><input type="checkbox" checked={aucun} onChange={() => { repondre(aucun ? undefined : []); }} />Aucun</label></div>{note}</fieldset>;
  }
  if (c.type === 'choix') return <div className="champ"><label htmlFor={id}>{c.nom}</label><select {...communs} value={typeof v === 'string' ? v : ''} onChange={(e) => { repondre(e.target.value || undefined); }}><option value="">À compléter</option>{c.options.map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}</select>{note}</div>;
  const quitter = (t: string) => {
    if (c.type === 'mois') {
      const m = t ? lireMois(t) : undefined;
      if (t && !m) { setErreur('Écrivez le mois sous la forme 2027-01.'); return; }
      setErreur(''); if (m !== v) repondre(m); return;
    }
    const n = lireNombre(t), max = c.type === 'nombre' ? c.max : undefined;
    if (n === null || (n !== undefined && n < 0)) { setErreur('Écrivez un nombre positif, sans point. Cette réponse n’est pas enregistrée.'); return; }
    if (n !== undefined && max !== undefined && n > max) { setErreur(`Le maximum est ${max}. Cette réponse n’est pas enregistrée.`); return; }
    setErreur(''); if (n !== v) repondre(n);
  };
  const defaut = v === undefined ? '' : String(v).replace('.', ',');
  return <div className="champ"><label htmlFor={id}>{c.nom}</label><div className="unite"><input {...communs} type={c.type === 'mois' ? 'month' : 'text'} inputMode={c.type === 'mois' ? undefined : 'decimal'} defaultValue={defaut} autoComplete="off" onBlur={(e) => { quitter(e.target.value.trim()); }} />{c.type === 'nombre' && c.unite && <span>{c.unite}</span>}</div>{note}</div>;
}
