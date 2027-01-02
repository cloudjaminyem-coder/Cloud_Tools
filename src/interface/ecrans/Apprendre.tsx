import { useState } from 'react';
import { avancementChecklist, etatParcours, projetsPourExercice } from '../../calculs/formation';
import { fJour, pluriel } from '../../calculs/format';
import { soigner } from '../../calculs/typographie';
import { CERTIFICATIONS } from '../../contenus/certifications';
import { CHECKLISTS } from '../../contenus/checklists';
import { estIdOffre } from '../../contenus/fiches';
import { GLOSSAIRE } from '../../contenus/glossaire';
import { enPhrase, nomOffre } from '../../contenus/offres';
import { MINUTES, moduleDe } from '../../contenus/parcours';
import { LIENS_OFFICIELS, PROGRAMMES } from '../../contenus/programmes';
import { ROLES_DEF } from '../../contenus/roles';
import { FAMILLES, LIENS_VERIFIES, SERVICES_AZURE, ficheService, servicesDeLOffre } from '../../contenus/services';
import { poser } from '../../donnees/depot';
import { ROLES, type Projet, type Role } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { Champ, Formulaire, Onglets } from '../base';
import { useFenetre } from '../fenetre';
import { lien } from '../navigation';
import { Introuvable } from './Projets';
import { SourceRegle } from './Vendre';

const PAGES = [['apprendre', 'Parcours'], ['apprendre/fiches', 'Fiches'], ['apprendre/programmes', 'Programmes'], ['apprendre/glossaire', 'Glossaire']] as const;
/** Écrans ouverts en mode rendez-vous : ni conseils de vente, ni programmes partenaires. */
const PUBLIQUES = ['apprendre/fiches', 'apprendre/glossaire'];
const Externe = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;
const Fil = ({ vers, nom, page }: { vers: string[]; nom: string; page: string }) => <p><a href={lien(...vers)}>{nom}</a> › {page}</p>;
const LiensFiches = ({ ids }: { ids: readonly string[] }) => <ul className="liens">{ids.map((id) => ficheService(id)).map((s) => s && <li key={s.id}><a href={lien('fiche', s.id)}>{s.nom}</a></li>)}</ul>;

export function EspaceApprendre({ page, terme }: { page?: string; terme?: string }) {
  const { reglages } = useMagasin(), rdv = reglages.modeRdv, courant = page === 'glossaire' ? page : page === 'fiches' || rdv ? 'fiches' : page === 'programmes' ? page : undefined;
  return (
    <div className="pile large"><Onglets nom="Espace Apprendre" courant={courant ? `apprendre/${courant}` : 'apprendre'} pages={rdv ? PAGES.filter(([a]) => PUBLIQUES.includes(a)) : PAGES} />
      {courant === 'fiches' ? <Fiches /> : courant === 'glossaire' ? <Glossaire key={terme} depart={terme ?? ''} /> : courant === 'programmes' ? <Programmes /> : <Parcours />}</div>
  );
}

/* Parcours */

function Parcours() {
  const d = useDossier(), { reglages } = useMagasin(), [role, setRole] = useState<Role>(reglages.role ?? 'dirigeant'), e = etatParcours(d, role), n = e.modules.length;
  return (
    <>
      <div className="pile"><h1>{!e.suivant ? 'Ce parcours est terminé' : e.faits === 0 ? 'Commencez par dix minutes' : e.faits === n - 1 ? 'Plus qu’un module à faire' : `Encore ${n - e.faits} modules de dix minutes`}</h1>
        <p className="ligne"><span className="grand">{e.faits}</span><span>{e.faits > 1 ? 'modules terminés' : 'module terminé'} sur {n}</span></p>
        <div className="jauge" aria-hidden="true" style={{ maxWidth: 560 }}><i style={{ width: `${(e.faits / n) * 100}%` }} /></div>
        {e.suivant && <div><a className="bouton principal" href={lien('module', e.suivant.id)}>{e.faits ? 'Continuer' : 'Commencer'} : {enPhrase(e.suivant.titre)}</a></div>}</div>
      <section className="pile" style={{ maxWidth: 760 }}>
        <div className="champ"><label htmlFor="parcours">Parcours affiché</label><select id="parcours" value={role} onChange={(x) => { setRole(ROLES.find((r) => r === x.target.value) ?? role); }}>{ROLES.map((r) => <option key={r} value={r}>{ROLES_DEF[r].nom}</option>)}</select></div>
        <ol className="liste">{e.modules.map(({ module: m, fait }) => <li key={m.id}><a className="rang" href={lien('module', m.id)}><span><strong>{m.titre}</strong><br /><span className="gris">{m.but}</span></span><span className={fait ? '' : 'gris'}>{fait ? 'Terminé' : `${MINUTES} min`}</span></a></li>)}</ol>
        <p className="aide">Trois minutes de lecture, puis un exercice sur un de vos projets. Un module commun à plusieurs parcours ne se fait qu'une fois.</p></section>
    </>
  );
}

export function EcranModule({ id }: { id?: string }) {
  const d = useDossier(), { reglages, regler, modifier, auj } = useMagasin(), { ouvrir } = useFenetre(), brut = moduleDe(id), [refaire, setRefaire] = useState(false);
  if (!brut) return <Introuvable />;
  if (reglages.modeRdv) return <div className="vide"><h1>Les modules sont masqués en mode rendez-vous</h1><p>Ils contiennent des conseils de vente et vos notes.</p><button type="button" onClick={() => { regler({ modeRdv: false }); }}>Quitter le mode rendez-vous</button></div>;
  const m = soigner(brut), x = m.exercice, fait = d.progressions.find((p) => p.module === m.id), projets = projetsPourExercice(d, m), nomProjet = (p: Projet) => `${d.clients.find((c) => c.id === p.clientId)?.nom ?? 'Client supprimé'}, ${enPhrase(nomOffre(p.offre))}`;
  const suivant = etatParcours(d, reglages.role ?? 'dirigeant').suivant, projet = d.projets.find((p) => p.id === fait?.projetId), saisie = !fait || refaire;
  return (
    <div className="pile large">
      <div className="pile"><Fil vers={['apprendre']} nom="Parcours" page={fait ? `Terminé le ${fJour(fait.le)}` : `${MINUTES} minutes`} /><h1>{m.titre}</h1><p>{m.but}</p></div>
      <div className="deux">
        <section className="pile"><h2>À retenir</h2><ul className="liste">{m.lire.map(([t, texte]) => <li key={t}><h3>{t}</h3><p>{texte}</p></li>)}</ul>
          {m.fiches.length > 0 && <><h3>Fiches utiles</h3><LiensFiches ids={m.fiches} /></>}</section>
        <section className="pile"><h2>{saisie ? 'À vous' : 'Votre réponse'}</h2><p><strong>{x.consigne}</strong></p>
          {saisie ? <><ol className="liste etapes">{x.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
            <div className="ligne">{x.ecran && <a className="bouton" href={lien(...x.ecran[0].split('/'))}>{x.ecran[1]}</a>}{!projets.length && <button type="button" onClick={() => { ouvrir({ type: 'projet' }); }}>Créer un projet</button>}</div>
            <Formulaire bouton="Terminer le module" valider={async (l) => {
              const reponse = l.requis('reponse', 'Notez votre réponse, même courte.'), projetId = l.texte('projet') || undefined;
              if (!reponse) return false;
              const ok = await modifier([poser('progressions', { id: `${d.revendeur.id}|${m.id}`, revendeurId: d.revendeur.id, module: m.id, le: auj, projetId, reponse: reponse.slice(0, 5000) })]);
              if (ok) { setRefaire(false); scrollTo(0, 0); }
              return ok;
            }} pied={fait && <button type="button" onClick={() => { setRefaire(false); }}>Annuler</button>}>
              <Champ nom="projet" libelle="Projet choisi" defaut={fait?.projetId ?? projets[0]?.id ?? ''} options={[...projets.map((p) => [p.id, nomProjet(p)] as const), ['', 'Sans projet pour le moment'] as const]} />
              <Champ nom="reponse" libelle={x.champ} type="zone" defaut={fait?.reponse} aide="Votre réponse reste sur cet appareil. Vous pourrez la relire avant un rendez-vous." /></Formulaire></>
            : <><div className="lettre"><p><strong>{x.champ}</strong></p><p style={{ whiteSpace: 'pre-wrap' }}>{fait.reponse}</p></div>{projet && <p>Projet : <a href={lien('projet', projet.id)}>{nomProjet(projet)}</a></p>}
              <div className="ligne">{suivant ? <a className="bouton principal" href={lien('module', suivant.id)}>Module suivant</a> : <a className="bouton principal" href={lien('apprendre')}>Voir mon parcours</a>}<button type="button" onClick={() => { setRefaire(true); }}>Modifier ma réponse</button></div></>}</section>
      </div>
    </div>
  );
}

/* Fiches */

function Fiches() {
  return (
    <><div className="pile"><h1>{SERVICES_AZURE.length} services Azure, une page chacun</h1><p>Le rôle, ce qui fait le prix et le lien officiel.</p></div>
      <div className="outils">{FAMILLES.map((f) => <section key={f} className="pile"><h2>{f}</h2><ul className="liste">{soigner(SERVICES_AZURE).filter((s) => s.famille === f).map((s) => <li key={s.id}><a className="rang" href={lien('fiche', s.id)}><span><strong>{s.nom}</strong><br /><span className="gris">{s.role}</span></span></a></li>)}</ul></section>)}</div></>
  );
}

const Puces = ({ titre, l }: { titre: string; l: string[] }) => <section className="pile"><h2>{titre}</h2><ul className="liste">{l.map((x) => <li key={x}>{x}</li>)}</ul></section>;
export function EcranFiche({ id }: { id?: string }) {
  const { reglages } = useMagasin(), brut = ficheService(id);
  if (!brut) return <Introuvable />;
  const s = soigner(brut), interne = !reglages.modeRdv;
  return (
    <div className="pile large">
      <div className="pile"><Fil vers={['apprendre', 'fiches']} nom="Fiches Azure" page={s.famille} /><h1>{s.nom}</h1><p className="demande">{s.role}</p></div>
      <div className="deux">
        <div className="pile large">{interne && <Puces titre="Quand le proposer" l={s.quand} />}<Puces titre="Ce qui fait son prix" l={s.prix} /></div>
        <div className="pile large">{interne && <Puces titre="Erreurs courantes" l={s.erreurs} />}
          <section className="pile"><h2>Pour aller plus loin</h2><p><Externe href={s.lien}>Page officielle Microsoft</Externe><br /><small className="gris">Lien vérifié le {fJour(LIENS_VERIFIES)}.</small></p><p><Externe href="https://azure.microsoft.com/fr-fr/pricing/calculator/">Calculateur de prix officiel</Externe></p></section>
          {interne && <section className="pile"><h2>Offres concernées</h2><ul className="liens">{s.offres.map((o) => <li key={o}><a href={lien('offre', o)}>{nomOffre(o)}</a></li>)}</ul></section>}</div>
      </div>
    </div>
  );
}

/* Programmes */

function Programmes() {
  return (
    <><div className="pile"><h1>{PROGRAMMES.length} règles Microsoft à connaître</h1><p>Les programmes changent souvent. Ouvrez la source avant de vous engager.</p></div>
      <section><h2 className="cache">Règles</h2>{soigner(PROGRAMMES).map((p) => <details key={p.id}><summary>{p.titre}{p.regle.statut === 'à confirmer' && ' (à confirmer)'}</summary><div className="pile serre" style={{ paddingBottom: 20 }}><ul className="liste">{p.points.map((x) => <li key={x}>{x}</li>)}</ul><SourceRegle r={p.regle} /></div></details>)}</section>
      <div className="deux">
        <section className="pile"><h2>Préparer un examen</h2><ul className="liste">{CERTIFICATIONS.map((c) => <li key={c.id}><Externe href={c.lien}>{`${c.nom}, ${c.titre}`}</Externe><br /><span className="gris">{c.qui}, {pluriel(c.jours, 'jour')} de préparation environ</span></li>)}</ul><p className="aide">Durées estimées par l'application, pas par Microsoft.</p></section>
        <section className="pile"><h2>Liens officiels</h2><ul className="liste">{LIENS_OFFICIELS.map((l) => <li key={l.lien}><Externe href={l.lien}>{l.nom}</Externe><br /><span className="gris">{l.utile}</span></li>)}</ul></section>
      </div></>
  );
}

/* Glossaire */

const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function Glossaire({ depart }: { depart: string }) {
  const { reglages } = useMagasin(), [q, setQ] = useState(depart), tous = soigner(GLOSSAIRE).filter((t) => !reglages.modeRdv || !t.interne), c = normal(q.trim());
  // Un mot trouvé dans son titre passe avant un mot trouvé dans une définition.
  const rang = (mot: string) => (normal(mot).startsWith(c) ? 0 : normal(mot).includes(c) ? 1 : 2), l = tous.filter((t) => normal(`${t.mot} ${t.sens}`).includes(c)).sort((a, b) => (c ? rang(a.mot) - rang(b.mot) : 0) || a.mot.localeCompare(b.mot, 'fr'));
  return (
    <div className="pile large" style={{ maxWidth: 760 }}><div className="pile"><h1>{tous.length} mots expliqués simplement</h1>
      <div className="champ"><label htmlFor="mot">Chercher un mot</label><input id="mot" type="search" value={q} autoComplete="off" onChange={(e) => { setQ(e.target.value); }} /></div><p role="status" className="gris">{c && (l.length ? pluriel(l.length, 'résultat') : 'Aucun résultat. Essayez un autre mot.')}</p></div>
      <dl className="glossaire">{l.map((t) => <div key={t.mot}><dt>{t.mot}</dt><dd>{t.sens}{t.fiche && <> <a href={lien('fiche', t.fiche)}>Voir la fiche<span className="cache"> pour {t.mot}</span></a></>}</dd></div>)}</dl></div>
  );
}

/* Aide dans un projet */

/** Checklist et fiches de l'offre, dans la fiche du projet. */
export function AideProjet({ p }: { p: Projet }) {
  const { modifier } = useMagasin(), a = avancementChecklist(p), [ouverte, setOuverte] = useState(p.phase === 'après-vente');
  if (!a || !estIdOffre(p.offre)) return null;
  const cocher = (cle: string) => { const l = p.checklist ?? []; void modifier([poser('projets', { ...p, checklist: l.includes(cle) ? l.filter((x) => x !== cle) : [...l, cle] })], true); };
  return (
    <section className="pile"><h2>{a.faits === a.total ? 'Checklist Azure terminée' : `Checklist Azure : ${a.faits} sur ${a.total}`}</h2>
      <div className="jauge fine" aria-hidden="true"><i style={{ width: `${(a.faits / a.total) * 100}%` }} /></div>
      <details open={ouverte} onToggle={(e) => { setOuverte(e.currentTarget.open); }}><summary>Points à mettre en place</summary><div>{soigner(CHECKLISTS[p.offre]).map(([cle, t]) => <label key={cle} className="case"><input type="checkbox" checked={p.checklist?.includes(cle) ?? false} onChange={() => { cocher(cle); }} /><span>{t}</span></label>)}</div></details>
      <h3>Fiches pour ce projet</h3><ul className="liens">{servicesDeLOffre(p.offre).map((s) => <li key={s.id}><a href={lien('fiche', s.id)}>{s.nom}</a></li>)}</ul></section>
  );
}
