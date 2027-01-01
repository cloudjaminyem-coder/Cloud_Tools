import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { fEuros, fMois, fMoisCourt } from '../calculs/format';
import { lireNombre } from '../calculs/nombres';
import type { Origine } from '../donnees/modele';
import { useFenetre } from './fenetre';

const TRACES = {
  accueil: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', projets: 'M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v7h-4z', equipes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3M17 4a4 4 0 0 1 0 7M22 21v-3a5 5 0 0 0-3-4.5',
  outils: 'M5 3h14v18H5zM8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 16h0', apprendre: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14',
  plus: 'M12 4v16M4 12h16', loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', fermer: 'M5 5l14 14M19 5 5 19',
  oeil: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', oeilBarre: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 3l16 18',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', agenda: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', fleche: 'M9 5l7 7-7 7',
} as const;
export type NomIcone = keyof typeof TRACES;
export const Icone = ({ nom, taille = 24 }: { nom: NomIcone; taille?: number }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={TRACES[nom]} /></svg>
);

export function Dialogue({ titre, children }: { titre: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), { fermer } = useFenetre(), id = useId();
  useEffect(() => { const d = ref.current; d?.showModal(); return () => { d?.close(); }; }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); fermer(); }}>
      <div className="fen-tete"><h2 id={id}>{titre}</h2><button type="button" className="icone" aria-label="Fermer" onClick={fermer}><Icone nom="fermer" /></button></div>
      <div className="fen-corps">{children}</div>
    </dialog>
  );
}

/** Lit un formulaire et réunit toutes les erreurs, pour les montrer en une fois. */
export class Lecteur {
  erreurs: Record<string, string> = {};
  constructor(private f: FormData) {}
  texte(nom: string): string { const v = this.f.get(nom); return typeof v === 'string' ? v.trim() : ''; }
  requis(nom: string, message: string): string { const v = this.texte(nom); if (!v) this.erreurs[nom] = message; return v; }
  liste(nom: string): string[] { return this.f.getAll(nom).filter((v): v is string => typeof v === 'string'); }
  nombre(nom: string, max = 1e12): number | undefined {
    const n = lireNombre(this.texte(nom));
    if (n === null) this.erreurs[nom] = 'Écrivez un nombre sans point, par exemple 2400 ou 2400,50.';
    else if (n !== undefined && n < 0) this.erreurs[nom] = 'Écrivez un nombre positif.';
    else if (n !== undefined && n > max) this.erreurs[nom] = `Le maximum est ${max}.`;
    return n ?? undefined;
  }
}
const Erreurs = createContext<Record<string, string>>({});

export function Formulaire({ bouton, valider, children, pied }: { bouton: string; valider: (l: Lecteur) => Promise<boolean>; children: ReactNode; pied?: ReactNode }) {
  const [erreurs, setErreurs] = useState<Record<string, string>>({}), [occupe, setOccupe] = useState(false), ref = useRef<HTMLFormElement>(null);
  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (occupe) return;
    const l = new Lecteur(new FormData(e.currentTarget));
    setOccupe(true);
    try { await valider(l); } finally { setOccupe(false); }
    setErreurs(l.erreurs);
    const premier = Object.keys(l.erreurs)[0];
    if (premier) ref.current?.querySelector<HTMLElement>(`[name="${premier}"]`)?.focus();
  };
  return (
    <form ref={ref} className="pile" noValidate onSubmit={(e) => { void envoyer(e); }}>
      <Erreurs value={erreurs}>{children}</Erreurs>
      {Object.keys(erreurs).length > 0 && <p className="erreur" role="alert">À corriger : {Object.values(erreurs)[0]}</p>}
      <div className="fen-pied"><button className="principal" disabled={occupe}>{bouton}</button>{pied}</div>
    </form>
  );
}

interface ProprietesChamp { nom: string; libelle: string; aide?: ReactNode; defaut?: string | number; type?: 'text' | 'date' | 'month' | 'nombre' | 'zone'; unite?: string; liste?: string[]; options?: readonly (readonly [string, string])[]; surChange?: (v: string) => void; valeur?: string; exemple?: string }
export function Champ({ nom, libelle, aide, defaut, type = 'text', unite, liste, options, surChange, valeur, exemple }: ProprietesChamp) {
  const id = useId(), erreur = useContext(Erreurs)[nom];
  const communs = {
    id, name: nom, 'aria-invalid': erreur ? true : undefined, 'aria-describedby': aide || erreur ? `${id}-a` : undefined,
    ...(valeur === undefined ? { defaultValue: typeof defaut === 'number' ? String(defaut).replace('.', ',') : defaut } : { value: valeur }),
    onChange: (e: { target: { value: string } }) => surChange?.(e.target.value),
  };
  const saisie = options
    ? <select {...communs}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    : type === 'zone' ? <textarea {...communs} rows={3} />
      : <input {...communs} type={type === 'nombre' ? 'text' : type} inputMode={type === 'nombre' ? 'decimal' : undefined} list={liste ? `${id}-l` : undefined} autoComplete="off" placeholder={exemple} maxLength={type === 'text' ? 200 : undefined} />;
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      {unite ? <div className="unite">{saisie}<span>{unite}</span></div> : saisie}
      {liste && <datalist id={`${id}-l`}>{liste.map((x) => <option key={x} value={x} />)}</datalist>}
      {(aide || erreur) && <small id={`${id}-a`}>{erreur ? <span className="erreur">{erreur}</span> : aide}</small>}
    </div>
  );
}

/** Chaque chiffre dit d'où il vient. */
export const Source = ({ origine }: { origine: Origine }) => <small className="gris">{origine}</small>;
export const ACompleter = ({ libelle = 'Compléter', agir }: { libelle?: string; agir: () => void }) => (
  <span className="ligne"><span className="gris">À compléter</span><button type="button" onClick={agir}>{libelle}</button></span>
);

/** Suppression en deux temps, sans fenêtre supplémentaire. */
export function Supprimer({ quoi, agir }: { quoi: string; agir: () => void }) {
  const [sur, setSur] = useState(false);
  return sur
    ? <span className="ligne" role="group" aria-label="Confirmer la suppression"><strong>Supprimer {quoi} ?</strong><button type="button" onClick={agir}>Oui, supprimer</button><button type="button" className="discret" onClick={() => { setSur(false); }}>Annuler</button></span>
    : <button type="button" className="discret" onClick={() => { setSur(true); }}>Supprimer</button>;
}

/** Graphique mensuel : survol ou appui pour lire un mois, tableau complet en dessous. */
export function BarresMois({ donnees, titre }: { donnees: { mois: string; total?: number; clients: number }[]; titre: string }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const max = Math.max(1, ...donnees.map((d) => d.total ?? 0)), lu = donnees[survol ?? donnees.length - 1];
  return (
    <figure style={{ margin: 0 }} className="pile serre">
      <figcaption className="ligne entre"><span>{titre}</span><span className="nombre" aria-hidden="true">{lu && `${fMois(lu.mois)} : ${lu.total === undefined ? 'aucun chiffre' : fEuros(lu.total)}`}</span></figcaption>
      <div className="barres" aria-hidden="true" onPointerLeave={() => { setSurvol(null); }}>
        {donnees.map((d, i) => (
          <span key={d.mois} className={survol !== null && survol !== i ? 'estompe' : ''} onPointerEnter={() => { setSurvol(i); }}>
            <i className={d.total === undefined ? 'absent' : ''} style={d.total === undefined ? undefined : { height: `${(Math.max(0, d.total) / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="pieds" aria-hidden="true">{donnees.map((d, i) => <span key={d.mois}>{(donnees.length - 1 - i) % 3 === 0 ? fMoisCourt(d.mois) : ''}</span>)}</div>
      <details><summary>Voir les chiffres</summary>
        <table><thead><tr><th>Mois</th><th className="droite">Clients</th><th className="droite">Total</th></tr></thead>
          <tbody>{donnees.map((d) => <tr key={d.mois}><td>{fMois(d.mois)}</td><td className="droite">{d.clients}</td><td className="droite">{d.total === undefined ? 'Aucun chiffre' : fEuros(d.total)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

export const Onglets = ({ nom, courant, pages }: { nom: string; courant: string; pages: readonly (readonly [string, string])[] }) => (
  <nav className="onglets" aria-label={nom}>{pages.map(([adresse, l]) => <a key={adresse} href={`#/${adresse}`} aria-current={adresse === courant ? 'page' : undefined}>{l}</a>)}</nav>
);
