import { useState } from 'react';
import { clientsAAppeler, rythme } from '../../calculs/commerce';
import { offresPrioritaires, reponses } from '../../calculs/diagnostic';
import { fEuros, fJour, fNombre, pluriel } from '../../calculs/format';
import { composerPitch, nomCouleur, nomPoste, reconnaitre, texteDuPitch, type Courriel } from '../../calculs/pitch';
import { soigner } from '../../calculs/typographie';
import { CERTIFICATIONS } from '../../contenus/certifications';
import { CHECKLISTS } from '../../contenus/checklists';
import { FICHES, ID_OFFRES, estIdOffre, type IdOffre } from '../../contenus/fiches';
import { OFFRES, enPhrase, nomOffre } from '../../contenus/offres';
import { COULEURS, POSTES, QUESTIONS_DISC, type Couleur, type Poste } from '../../contenus/pitchs';
import { REGLES, type Regle } from '../../contenus/regles';
import { servicesDeLOffre } from '../../contenus/services';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { useFenetre } from '../fenetre';
import { aller, lien } from '../navigation';
import { Introuvable } from './Projets';

const Fil = ({ page }: { page: string }) => <p><a href={lien('equipes', 'commerce')}>Commerce</a> › {page}</p>;

/** Copie un texte. Si le navigateur refuse, l'utilisateur est prévenu et peut le sélectionner. */
export function Copier({ texte, children, principal }: { texte: string; children: string; principal?: boolean }) {
  const [etat, setEtat] = useState<{ texte: string; ok: boolean }>(), vu = etat?.texte === texte ? etat : undefined;
  const copier = async () => { try { await navigator.clipboard.writeText(texte); setEtat({ texte, ok: true }); } catch { setEtat({ texte, ok: false }); } };
  return <><button type="button" className={principal ? 'principal' : ''} onClick={() => { void copier(); }}>{children}</button><span role="status" className="gris">{vu && (vu.ok ? 'Copié' : 'La copie est bloquée. Sélectionnez le texte à la main.')}</span></>;
}

export function BlocCourriel({ c }: { c: Courriel }) {
  return (
    <div className="pile"><div className="lettre"><p><strong>Objet : {c.objet}</strong></p><p style={{ whiteSpace: 'pre-line' }}>{c.corps}</p></div>
      <div className="ligne"><Copier texte={`Objet : ${c.objet}\n\n${c.corps}`}>Copier l'e-mail</Copier><a className="bouton" href={`mailto:?subject=${encodeURIComponent(c.objet)}&body=${encodeURIComponent(c.corps.replaceAll('\n', '\r\n'))}`}>Ouvrir dans ma messagerie</a></div></div>
  );
}

export const SourceRegle = ({ r }: { r: Pick<Regle, 'source' | 'lien' | 'consulteLe' | 'statut'> }) => <small className="gris">Source : <a href={r.lien} target="_blank" rel="noreferrer">{r.source}</a>, consultée le {fJour(r.consulteLe)}, {r.statut}.</small>;

const Objections = ({ l }: { l: [string, string][] }) => <ul className="liste">{l.map(([o, r]) => <li key={o}><strong>{`«\u00a0${o}\u00a0»`}</strong><p>{r}</p></li>)}</ul>;

/* Pitch en trois choix */

const unPoste = (p: Poste) => `un ${p === 'chef' || p === 'metier' || p === 'achat' ? nomPoste(p).toLowerCase() : nomPoste(p)}`;

export function EcranPitch({ choix }: { choix: string[] }) {
  const { reglages, regler } = useMagasin();
  const poste = POSTES.find(([p]) => p === choix[0])?.[0], couleur = COULEURS.find(([c]) => c === choix[1])?.[0], offre = estIdOffre(choix[2]) ? choix[2] : undefined;
  if (reglages.modeRdv) return <div className="vide"><h1>Le pitch est masqué en mode rendez-vous</h1><p>Il contient des notes que votre interlocuteur ne doit pas voir.</p><button type="button" onClick={() => { regler({ modeRdv: false }); }}>Quitter le mode rendez-vous</button></div>;
  const ouvrir = (p?: Poste, c?: Couleur, o?: IdOffre) => { aller('pitch', p ?? '-', c ?? '-', o ?? '-'); };
  const faits: [string, string, () => void][] = [];
  if (poste) faits.push(['le poste', nomPoste(poste), () => { ouvrir(undefined, couleur, offre); }]);
  if (couleur) faits.push(['le profil', `Profil ${nomCouleur(couleur).toLowerCase()}`, () => { ouvrir(poste, undefined, offre); }]);
  if (offre) faits.push(['le projet', nomOffre(offre), () => { ouvrir(poste, couleur); }]);
  const rappel = faits.length > 0 && <div className="ligne">{faits.map(([quoi, l, changer]) => <button key={quoi} type="button" aria-label={`${l}. Changer ${quoi}`} onClick={changer}>{l}<span aria-hidden="true" className="gris">Changer</span></button>)}</div>;
  if (poste && couleur && offre) return <Resultat poste={poste} couleur={couleur} offre={offre} rappel={rappel} />;
  const tete = (titre: string) => <div className="pile"><Fil page={`Pitch, choix ${faits.length + 1} sur 3`} /><h1>{titre}</h1>{rappel}</div>;
  const liste = (l: readonly { id: string; nom: string; aide: string; choisir: () => void }[]) => <div className="choix">{l.map((x) => <button key={x.id} type="button" onClick={x.choisir}><span><strong>{x.nom}</strong><br /><span className="gris" style={{ fontWeight: 400 }}>{x.aide}</span></span></button>)}</div>;
  return (
    <div className="pile large" style={{ maxWidth: 760 }}>
      {!poste ? <>{tete('À qui parlez-vous ?')}{liste(POSTES.map(([id, nom, aide]) => ({ id, nom, aide, choisir: () => { ouvrir(id, couleur, offre); } })))}</>
        : !couleur ? <>{tete('Comment se comporte cette personne ?')}{liste(COULEURS.map(([id, nom, aide]) => ({ id, nom, aide, choisir: () => { ouvrir(poste, id, offre); } })))}<Reconnaitre choisir={(c) => { ouvrir(poste, c, offre); }} /></>
          : <>{tete('De quel projet parlez-vous ?')}{liste(OFFRES.filter((o) => estIdOffre(o.id)).map((o) => ({ id: o.id, nom: o.nom, aide: o.promesse, choisir: () => { if (estIdOffre(o.id)) ouvrir(poste, couleur, o.id); } })))}</>}
    </div>
  );
}

function Reconnaitre({ choisir }: { choisir: (c: Couleur) => void }) {
  const [rep, setRep] = useState<(Couleur | undefined)[]>([]), trouve = reconnaitre(rep), fini = QUESTIONS_DISC.every((_, i) => rep[i]);
  return (
    <details><summary>Je ne sais pas : répondre à quatre questions</summary>
      <div className="pile" style={{ marginTop: 12 }}>
        {QUESTIONS_DISC.map((q, i) => <fieldset key={q.question}><legend>{q.question}</legend>{COULEURS.map(([c]) => <label key={c} className="case"><input type="radio" name={`disc-${i}`} checked={rep[i] === c} onChange={() => { const s = [...rep]; s[i] = c; setRep(s); }} />{q.reponses[c]}</label>)}</fieldset>)}
        <div role="status" className="pile">{fini && <p><strong>{trouve.length === 1 ? `Plutôt ${nomCouleur(trouve[0] ?? 'bleu').toLowerCase()}.` : `Plusieurs profils à égalité : ${trouve.map((c) => nomCouleur(c).toLowerCase()).join(', ')}.`}</strong> C'est une indication, fiez-vous à votre ressenti.</p>}</div>
        {fini && <div className="ligne">{trouve.map((c) => <button key={c} type="button" onClick={() => { choisir(c); }}>Continuer avec {nomCouleur(c).toLowerCase()}</button>)}</div>}
        <p className="aide">Un comportement n'est pas une étiquette : vos réponses ne sont pas enregistrées, et aucun nom n'est demandé.</p></div></details>
  );
}

function Resultat({ poste, couleur, offre, rappel }: { poste: Poste; couleur: Couleur; offre: IdOffre; rappel: React.ReactNode }) {
  const p = composerPitch(poste, couleur, offre), titre = `Pitch ${enPhrase(nomOffre(offre))} pour ${unPoste(poste)}, profil ${nomCouleur(couleur).toLowerCase()}`;
  return (
    <div className="pile large">
      <div className="pile"><Fil page="Pitch" /><h1>Votre pitch pour {unPoste(poste)}</h1>{rappel}</div>
      <section className="pile"><h2 className="cache">Accroche</h2><p className="accroche" data-test="accroche">{`«\u00a0${p.accroche}\u00a0»`}</p>
        <p><strong>À vérifier avant :</strong> {p.verifier}</p><p><strong>Le ton :</strong> {p.conseil}</p>
        <div className="ligne"><Copier principal texte={texteDuPitch(p, titre)}>Copier le pitch</Copier><a href={lien('offre', offre)}>Voir la fiche d'offre</a></div></section>
      <div className="deux">
        <div className="pile large">
          <section className="pile"><h2>Trois arguments</h2><ol className="liste">{p.arguments.map((a) => <li key={a}>{a}</li>)}</ol></section>
          <section className="pile"><h2>La preuve à montrer</h2><p>{p.preuve}</p></section>
          <section className="pile"><h2>Trois questions</h2><ol className="liste">{p.questions.map((q) => <li key={q}>{q}</li>)}</ol></section>
        </div>
        <div className="pile large">
          <section className="pile"><h2>Deux objections</h2><Objections l={p.objections} /></section>
          <section className="pile"><h2>Mots à éviter</h2><table><thead><tr><th>Évitez</th><th>Dites plutôt</th></tr></thead><tbody>{p.eviter.map(([mot, plutot]) => <tr key={mot}><td>{mot}</td><td>{plutot}</td></tr>)}</tbody></table></section>
          <section className="pile"><h2>Pour conclure</h2><p className="demande">{`«\u00a0${p.demande}\u00a0»`}</p></section>
        </div>
      </div>
      <section className="pile"><h2>L'e-mail à envoyer ensuite</h2><p>Complétez les passages entre crochets avant l'envoi.</p><BlocCourriel c={p.courriel} /></section>
    </div>
  );
}

/* Fiche d'offre */

export function FicheOffre({ id }: { id: string }) {
  const d = useDossier(), { reglages } = useMagasin(), { ouvrir } = useFenetre(), o = OFFRES.find((x) => x.id === id);
  if (!estIdOffre(id) || !o) return <Introuvable />;
  const f = soigner(FICHES[id]), interne = !reglages.modeRdv, clients = clientsAAppeler(d, id), l = (t: string, x: string[]) => `${t}\n${x.map((y) => `- ${y}`).join('\n')}`;
  const texte = [o.nom, o.promesse, `CLIENTS À CIBLER\n${f.cible}`, l("DÉCLICS D'ACHAT", f.declics), l('QUESTIONS', f.questions), l('OBJECTIONS', f.objections.map(([a, b]) => `«\u00a0${a}\u00a0» ${b}`)), l('ÉTAPES', f.etapes)].join('\n\n');
  const etapes = <section className="pile"><h2>Comment cela se passe</h2><ol className="liste etapes">{f.etapes.map((e) => <li key={e}>{e}</li>)}</ol></section>;
  return (
    <div className="pile large">
      <div className="pile"><Fil page={o.nom} /><h1>{o.promesse}</h1>
        {interne && <div className="ligne"><a className="bouton principal" href={lien('pitch', '-', '-', id)}>Préparer le pitch</a><button type="button" onClick={() => { ouvrir({ type: 'projet', offre: id }); }}>Créer un projet</button><Copier texte={texte}>Copier la fiche</Copier></div>}</div>
      {!interne ? etapes : <>
        <section className="pile"><div className="reperes">{([['Azure par mois', o.acr], ['contrat managé par mois', o.svc], ['projet initial', o.projet]] as const).map(([t, v]) => <p key={t}><span className="chiffre">{fEuros(v)}</span><br />{t}</p>)}</div><p className="aide">Repères estimés par l'application, pas des prix Microsoft. Remplacez-les par vos chiffres dans chaque projet.</p></section>
        <div className="deux">
          <div className="pile large">
            <section className="pile"><h2>Questions à poser</h2><ol className="liste">{f.questions.map((q) => <li key={q}>{q}</li>)}</ol></section>
            <section className="pile"><h2>Objections fréquentes</h2><Objections l={f.objections} /></section>{etapes}
          </div>
          <div className="pile large">
            <section className="pile"><h2>{clients.length ? `${pluriel(clients.length, 'client')} à appeler` : 'Aucun client repéré'}</h2>{clients.length ? <><ul className="liste">{clients.slice(0, 8).map((c) => <li key={c.id}><a href={lien('client', c.id)}>{c.nom}</a></li>)}</ul><p className="aide">{clients.length > 8 && `Et ${clients.length - 8} de plus. `}Leur secteur correspond à l'offre, et ils n'ont pas ce projet en cours.</p></> : <p className="aide">Le repérage utilise le secteur de vos clients. Complétez-le sur leur fiche.</p>}</section>
            <section className="pile"><h2>À qui la proposer</h2><p>{f.cible}</p><h3>Déclics d'achat</h3><ul className="liste">{f.declics.map((x) => <li key={x}>{x}</li>)}</ul>{id === 'migration' && <SourceRegle r={REGLES.windows2016} />}{id === 'bdd' && <SourceRegle r={REGLES.sql2016} />}</section>
            <section className="pile"><h2>Certifications utiles</h2><ul>{o.certs.map((k) => CERTIFICATIONS.find((c) => c.id === k)).map((c) => c && <li key={c.id}><a href={c.lien} target="_blank" rel="noreferrer">{c.nom}</a>, {c.titre}</li>)}</ul><small className="gris">{REGLES.examens.texte}</small></section>
            <section className="pile"><h2>Dans Azure</h2><details><summary>Points à mettre en place ({CHECKLISTS[id].length})</summary><ul className="liste">{soigner(CHECKLISTS[id]).map(([cle, t]) => <li key={cle}>{t}</li>)}</ul><p className="aide">Ils se cochent dans la fiche de chaque projet.</p></details>
              <ul className="liens">{servicesDeLOffre(id).map((s) => <li key={s.id}><a href={lien('fiche', s.id)}>{s.nom}</a></li>)}</ul></section>
          </div>
        </div></>}
    </div>
  );
}

/* Service commerce */

export function TeteCommerce() {
  const d = useDossier(), { auj, reglages } = useMagasin(), { ouvrir } = useFenetre(), r = rythme(d, auj), objectif = <button type="button" onClick={() => { ouvrir({ type: 'objectifs' }); }}>{r ? "Mettre à jour l'objectif" : 'Fixer un objectif'}</button>;
  return (
    <div className="pile"><h1>{!r ? 'Fixez un objectif de signatures pour connaître votre rythme' : r.reste === 0 ? "L'objectif de signatures est atteint" : `${fNombre(r.parMois)} rendez-vous par mois pour signer ${pluriel(r.reste, 'projet')}`}</h1>
      {r && r.reste > 0 && <p className="ligne"><span className="grand">{fNombre(r.parMois)}</span><span>rendez-vous par mois,<br />jusqu'au {fJour(r.fin)}</span></p>}
      <div className="ligne">{!reglages.modeRdv && <a className="bouton principal" href={lien('pitch')}>Préparer un pitch</a>}{objectif}</div>
      {r && <details><summary>Voir le calcul</summary><ul className="liste">
        <li>Objectif : {pluriel(r.cible, 'projet')} à signer sur l'année{r.origine === 'diagnostic' && ', proposé par le diagnostic (estimé)'}. {r.signes >= 2 ? `${fNombre(r.signes)} sont déjà signés.` : r.signes === 1 ? 'Un est déjà signé.' : 'Aucun n’est encore signé.'}</li>
        {r.reste > 0 && <><li>{fNombre(r.reste)} ÷ {r.tauxSignature} % de rendez-vous gagnés = {fNombre(r.rendezVous)} rendez-vous, sur {fNombre(r.mois)} mois.</li><li>{fNombre(r.rendezVous)} ÷ {r.tauxRdv} % de leads qui acceptent un rendez-vous = {pluriel(r.leads, 'lead')}.</li></>}
        <li className="gris">Ces deux taux sont des hypothèses de départ, pas vos résultats mesurés.</li></ul></details>}</div>
  );
}

export function OffresCommerce() {
  const d = useDossier(), r = reponses(d).valeurs, connu = !!r.metier, l = offresPrioritaires(r), ordre = connu ? l : ID_OFFRES.flatMap((id) => l.find((o) => o.id === id) ?? []);
  return (
    <section className="pile"><h2>{connu ? `À vendre en premier : ${enPhrase(ordre[0]?.nom ?? '')}` : 'Huit offres à proposer'}</h2>
      {!connu && <p className="aide">Indiquez votre métier dans le <a href={lien('diagnostic', 'entreprise')}>diagnostic</a> pour les classer.</p>}
      <ol className="liste">{ordre.map((x, i) => <li key={x.id}><a className="rang" href={lien('offre', x.id)}><span><strong>{x.nom}</strong>{connu && i < 3 && <><br /><span className="gris">{x.raisons.length ? x.raisons.join(', ') : x.promesse}</span></>}</span>{connu && <span className="nombre">{x.score} sur 100</span>}</a></li>)}</ol></section>
  );
}

export function Declics() {
  return (
    <section className="pile"><h2>Deux raisons d'appeler maintenant</h2>
      <ul className="liste">{([['windows2016', 'Windows Server 2016', 'migration'], ['sql2016', 'SQL Server 2016', 'bdd']] as const).map(([k, t, o]) => <li key={k} className="pile serre"><h3>{t}</h3><p>{REGLES[k].texte}</p><SourceRegle r={REGLES[k]} /><p><a href={lien('offre', o)}>Voir l'offre {enPhrase(nomOffre(o))}</a></p></li>)}</ul></section>
  );
}
