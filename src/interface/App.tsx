import { useEffect, useMemo, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { joursEntre } from '../calculs/dates';
import { rechercher, type Resultat } from '../calculs/recherche';
import { GLOSSAIRE } from '../contenus/glossaire';
import { OFFRES } from '../contenus/offres';
import { MODULES } from '../contenus/parcours';
import { ROLES_DEF } from '../contenus/roles';
import { SERVICES_AZURE } from '../contenus/services';
import { poser } from '../donnees/depot';
import { creerExemple } from '../donnees/exemple';
import { ROLES, type Role } from '../donnees/modele';
import { useDossier, useMagasin } from '../etat/Magasin';
import { Champ, Dialogue, Formulaire, Icone, type NomIcone } from './base';
import { ContexteFenetre, useFenetre, type Fenetre } from './fenetre';
import { telecharger } from './fichiers';
import { FormAchat, FormAction, FormAvancer, FormCampagne, FormClient, FormConsommation, FormEcheance, FormObjectifs, FormPerdre, FormProjet, FormRevendeur, nouveauRevendeur } from './formulaires';
import { FormAudit, FormConstat, FormEstimation, FormOptions, FormServeur, FormTarif } from './formulairesChiffrage';
import { aller, lien, useAdresse } from './navigation';
import { Accueil } from './ecrans/Accueil';
import { FicheAudit } from './ecrans/Audit';
import { FicheEstimation } from './ecrans/Estimation';
import { EcranDiagnostic } from './ecrans/Diagnostic';
import { EspaceEquipes } from './ecrans/Equipes';
import { EspaceOutils, Restaurer, useSauvegarder } from './ecrans/Outils';
import { EspaceProjets, FicheClient, FicheProjet, Introuvable } from './ecrans/Projets';
import { EcranFiche, EcranModule, EspaceApprendre } from './ecrans/Apprendre';
import { EcranReglages } from './ecrans/Reglages';
import { EcranPitch, FicheOffre } from './ecrans/Vendre';

const ESPACES: [string, string, NomIcone, string[]][] = [
  ['accueil', 'Accueil', 'accueil', ['accueil']], ['projets', 'Projets', 'projets', ['projets', 'projet', 'client']], ['equipes', 'Équipes', 'equipes', ['equipes', 'diagnostic', 'pitch', 'offre']],
  ['outils', 'Outils', 'outils', ['outils', 'estimation', 'audit']], ['apprendre', 'Apprendre', 'apprendre', ['apprendre', 'fiche', 'module']],
];

export function App() {
  const m = useMagasin(), { etat, reglages, dossier } = m;
  useEffect(() => { if (reglages.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = reglages.theme; }, [reglages.theme]);
  if (etat === 'chargement') return <main className="accueil-1" role="status">Ouverture de vos données…</main>;
  if (etat === 'illisible') return <Illisible />;
  return <>{dossier && reglages.role ? <Coque /> : <Bienvenue />}<Statut /></>;
}

function Statut() {
  const { etat, erreur, effacerErreur } = useMagasin();
  if (etat === 'erreur') return <div className="statut" role="alert" style={{ pointerEvents: 'auto' }}>{erreur} <button type="button" style={{ color: 'inherit', borderColor: 'currentcolor' }} onClick={effacerErreur}>Fermer</button></div>;
  return <div role="status">{etat === 'enregistré' && <span className="statut">Enregistré</span>}</div>;
}

function Illisible() {
  const { erreur, brut } = useMagasin();
  return <main className="accueil-1 pile"><h1>Vos données n'ont pas pu être ouvertes</h1><p>{erreur}</p><p>Rien n'a été effacé. Téléchargez une copie de secours, puis rechargez la page. Si l'erreur revient, restaurez votre dernière sauvegarde.</p>
    <div className="ligne"><button type="button" className="principal" onClick={() => { location.reload(); }}>Recharger la page</button><button type="button" onClick={() => { void brut().then((b) => { telecharger('copie-de-secours.json', JSON.stringify(b), 'application/json'); }); }}>Télécharger une copie de secours</button></div><Restaurer /></main>;
}

function Bienvenue() {
  const { regler, modifier, remplacerTout, auj, reglages, donnees, dossier } = useMagasin(), [role, setRole] = useState<Role | undefined>(reglages.role);
  const finir = (r: Role) => { regler({ role: r }); void navigator.storage?.persist?.(); aller('accueil'); };
  if (!role || dossier) return (
    <main className="accueil-1 pile"><h1>Pilotez votre revenu Azure mensuel</h1><p>Où vous en êtes, ce qui manque, quoi faire. Pour commencer, quel est votre rôle ?</p>
      <div className="choix">{ROLES.map((r) => <button key={r} type="button" onClick={() => { if (dossier) finir(r); else setRole(r); }}><span><strong>{ROLES_DEF[r].nom}</strong><br /><span className="gris" style={{ fontWeight: 400 }}>{ROLES_DEF[r].aide}</span></span></button>)}</div><p className="gris">Ce choix ordonne l'accueil. Il se change à tout moment.</p></main>
  );
  return (
    <main className="accueil-1 pile large"><div className="pile"><p><button type="button" className="discret" onClick={() => { setRole(undefined); }}>Changer de rôle</button></p><h1>{role === 'distributeur' ? 'Quel revendeur suivez-vous ?' : "Comment s'appelle votre entreprise ?"}</h1>
      <Formulaire bouton="Commencer" valider={async (l) => { const nom = l.requis('nom', 'Indiquez un nom.'); if (!nom) return false; const r = nouveauRevendeur(nom, auj), ok = await modifier([poser('revendeurs', r)]); if (ok) { regler({ revendeurId: r.id }); finir(role); } return ok; }}><Champ nom="nom" libelle="Nom du revendeur" /></Formulaire></div>
      <section className="pile"><h2>Ou découvrez avec un exemple</h2><p>Un revendeur, des clients et des chiffres entièrement fictifs.</p><div><button type="button" onClick={() => { void remplacerTout({ ...creerExemple(auj), revendeurs: [...donnees.revendeurs, ...creerExemple(auj).revendeurs] }).then((ok) => { if (ok) finir(role); }); }}>Ouvrir l'exemple fictif</button></div></section>
      <section className="pile"><h2>Ou reprenez une sauvegarde</h2><Restaurer apres={() => { finir(role); }} /></section><p className="gris">Vos données restent dans ce navigateur. Rien n'est envoyé sur Internet.</p></main>
  );
}

function Coque() {
  const [fenetre, setFenetre] = useState<Fenetre | null>(null), adresse = useAdresse(), [page = 'accueil', sous] = adresse, { reglages, regler, donnees, auj } = useMagasin(), d = useDossier(), principal = useRef<HTMLElement>(null), cle = adresse.join('/'), precedente = useRef(cle), sauver = useSauvegarder();
  const contexte = useMemo(() => ({ ouvrir: setFenetre, fermer: () => { setFenetre(null); } }), []);
  const espace = ESPACES.find(([, , , pages]) => pages.includes(page));
  useEffect(() => {
    document.title = `${espace?.[1] ?? 'Réglages'} · Plan Azure`;
    document.querySelector('.onglets [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    if (precedente.current === cle) return;
    precedente.current = cle; scrollTo(0, 0); principal.current?.focus({ preventScroll: true });
  }, [cle, espace]);
  const { needRefresh: [miseAJour], updateServiceWorker } = useRegisterSW();
  const rappel = !reglages.modeRdv && !d.revendeur.fictif && reglages.modifieDepuis && joursEntre(reglages.modifieDepuis, auj) >= 7;
  return (
    <ContexteFenetre value={contexte}>
      <nav className="nav" aria-label="Espaces">{ESPACES.map(([id, nom, icone]) => <a key={id} href={lien(id)} aria-current={espace?.[0] === id ? 'page' : undefined}><Icone nom={icone} />{nom}</a>)}</nav>
      <div className="cadre">
        <header className="tete">
          {reglages.modeRdv ? <span className="qui">{d.revendeur.nom}</span> : <select className="qui" aria-label="Revendeur affiché" value={d.revendeur.id} onChange={(e) => { if (e.target.value === '+') setFenetre({ type: 'revendeur' }); else { regler({ revendeurId: e.target.value }); aller('accueil'); } }}>{donnees.revendeurs.map((r) => <option key={r.id} value={r.id}>{r.nom}</option>)}<option value="+">+ Nouveau revendeur</option></select>}
          <button type="button" className="icone vers-droite" aria-label="Rechercher" title="Rechercher" onClick={() => { setFenetre({ type: 'recherche' }); }}><Icone nom="loupe" /></button>
          <button type="button" className="icone" aria-label="Mode rendez-vous" title="Mode rendez-vous : masquer marges, prix d'achat et grossistes" aria-pressed={reglages.modeRdv} onClick={() => { regler({ modeRdv: !reglages.modeRdv }); }}><Icone nom={reglages.modeRdv ? 'oeilBarre' : 'oeil'} /></button>
          <a className="bouton icone" aria-label="Réglages" title="Réglages" href={lien('reglages')}><Icone nom="reglages" /></a>
          <button type="button" className="icone" aria-label="Ajouter" title="Ajouter" style={{ borderColor: 'var(--encre)', marginLeft: 4 }} onClick={() => { setFenetre({ type: 'ajouter' }); }}><Icone nom="plus" /></button>
        </header>
        {miseAJour && <div className="bandeau"><span>Une nouvelle version est prête.</span><button type="button" onClick={() => { void updateServiceWorker(true); }}>Mettre à jour</button></div>}
        {reglages.modeRdv && <div className="bandeau"><span>Mode rendez-vous<span className="hors-tel"> : marges, prix d'achat et grossistes masqués</span></span></div>}
        {d.revendeur.fictif && <div className="bandeau exemple"><span>Exemple fictif<span className="hors-tel"> : aucun de ces chiffres n'est réel</span></span>{donnees.revendeurs.length === 1 && <button type="button" className="discret" style={{ color: 'inherit', minHeight: 32, padding: 0, borderColor: 'transparent' }} onClick={() => { setFenetre({ type: 'revendeur' }); }}>Créer mon revendeur</button>}</div>}
        {rappel && <div className="bandeau"><span>Des changements attendent une sauvegarde depuis plus d'une semaine.</span><button type="button" onClick={sauver}>Sauvegarder</button></div>}
        <main ref={principal} tabIndex={-1} key={d.revendeur.id}>
          {page === 'accueil' ? <Accueil /> : page === 'projets' ? <EspaceProjets page={sous} /> : page === 'projet' ? <FicheProjet id={sous ?? ''} /> : page === 'client' ? <FicheClient id={sous ?? ''} /> : page === 'equipes' ? <EspaceEquipes page={sous} />
            : page === 'pitch' ? <EcranPitch choix={adresse.slice(1)} /> : page === 'offre' ? <FicheOffre id={sous ?? ''} /> : page === 'diagnostic' ? <EcranDiagnostic etape={sous} /> : page === 'outils' ? <EspaceOutils page={sous} /> : page === 'estimation' ? <FicheEstimation id={sous ?? ''} /> : page === 'audit' ? <FicheAudit id={sous ?? ''} /> : page === 'apprendre' ? <EspaceApprendre page={sous} terme={adresse[2]} /> : page === 'fiche' ? <EcranFiche id={sous} /> : page === 'module' ? <EcranModule key={sous} id={sous} /> : page === 'reglages' ? <EcranReglages /> : <Introuvable />}
        </main>
      </div>
      {fenetre && <Fenetres key={JSON.stringify(fenetre)} f={fenetre} />}
    </ContexteFenetre>
  );
}

function Fenetres({ f }: { f: Fenetre }) {
  switch (f.type) {
    case 'ajouter': return <Ajouter />;
    case 'recherche': return <Recherche />;
    case 'objectifs': return <FormObjectifs />;
    case 'revendeur': return <FormRevendeur />;
    case 'projet': return <FormProjet id={f.id} offre={f.offre} />;
    case 'client': return <FormClient id={f.id} />;
    case 'echeance': return <FormEcheance id={f.id} />;
    case 'action': return <FormAction id={f.id} projetId={f.projetId} service={f.service} />;
    case 'campagne': return <FormCampagne id={f.id} />;
    case 'achat': return <FormAchat />;
    case 'estimation': return <FormEstimation id={f.id} projetId={f.projetId} />;
    case 'serveur': return <FormServeur estimationId={f.estimationId} id={f.id} />;
    case 'options': return <FormOptions id={f.id} />;
    case 'tarif': return <FormTarif id={f.id} />;
    case 'audit': return <FormAudit clientId={f.clientId} />;
    case 'constat': return <FormConstat auditId={f.auditId} id={f.id} />;
    case 'avancer': return <FormAvancer id={f.id} />;
    case 'perdre': return <FormPerdre id={f.id} />;
    case 'consommation': return <FormConsommation clientId={f.clientId} />;
  }
}

function Ajouter() {
  const { ouvrir, fermer } = useFenetre(), { reglages } = useMagasin();
  const choix: [string, string, Fenetre][] = [['Un projet', 'Client, offre et prochaine action', { type: 'projet' }], ['Une action', 'Qui fait quoi, et quand', { type: 'action' }], ['Un client', 'Nom, secteur, contrat', { type: 'client' }], ['Une estimation Azure', 'Trois versions chiffrées', { type: 'estimation' }], ['Un audit de coûts', 'Ce que le client paie pour rien', { type: 'audit' }], ['Une échéance', 'Examen ou incentive', { type: 'echeance' }], ['Une campagne', 'Date, offre et leads visés', { type: 'campagne' }], ...(reglages.modeRdv ? [] : [['Un achat et une vente', 'Pour suivre la marge par grossiste', { type: 'achat' }] as [string, string, Fenetre]])];
  return <Dialogue titre="Ajouter"><div className="choix">{choix.map(([t, a, f]) => <button key={t} type="button" onClick={() => { ouvrir(f); }}><span><strong>{t}</strong><br /><span className="gris" style={{ fontWeight: 400 }}>{a}</span></span></button>)}<a href={lien('outils', 'import')} onClick={fermer}><span><strong>Un fichier Excel ou CSV</strong><br /><span className="gris">Consommation{reglages.modeRdv ? '' : ', achats et ventes'}</span></span></a></div></Dialogue>;
}

const PAGES: [string, string, string][] = [['diagnostic/entreprise', 'Diagnostic', 'Direction'], ['equipes/direction', 'Trajectoire, décisions et notes', 'Direction'], ['projets/clients', 'Clients', 'Liste'], ['projets/actions', 'Actions', 'Liste'], ['projets/echeances', 'Échéances et agenda', 'Liste'], ['outils/import', 'Importer un fichier Excel ou CSV', 'Outils'], ['outils/sauvegarde', 'Sauvegarder et restaurer', 'Outils'], ['outils/estimations', 'Estimations Azure', 'Outils'], ['outils/audits', 'Audits de coûts', 'Outils'], ['outils/suivi', 'Suivi des projets et charge', 'Outils'], ['outils/score', 'Score partenaire Microsoft', 'Outils'], ['outils/scenarios', 'Trois scénarios et hypothèses', 'Outils'], ['outils/incentives', 'Calcul des incentives', 'Outils'], ['outils/marge', 'Marge par grossiste', 'Outils'], ['reglages', 'Réglages, rôle et équipe', 'Réglages'],
  ['pitch', 'Préparer un pitch', 'Commerce'], ['equipes/marketing', 'Campagnes, leads et e-mails', 'Marketing'], ...OFFRES.map((o): [string, string, string] => [`offre/${o.id}`, o.nom, "Fiche d'offre"]),
  ['apprendre', 'Parcours de formation', 'Apprendre'], ['apprendre/fiches', 'Fiches des services Azure', 'Apprendre'], ['apprendre/programmes', 'Programmes Microsoft et liens officiels', 'Apprendre'], ['apprendre/glossaire', 'Glossaire', 'Apprendre'],
  ...SERVICES_AZURE.map((s): [string, string, string] => [`fiche/${s.id}`, s.nom, 'Fiche Azure']), ...MODULES.map((m): [string, string, string] => [`module/${m.id}`, m.titre, 'Module de dix minutes']), ...GLOSSAIRE.map((t): [string, string, string] => [`apprendre/glossaire/${t.mot}`, t.mot, `Glossaire${t.interne ? ' partenaire' : ''}`])];
/** Écrans fermés en mode rendez-vous. */
const INTERNES = new Set(['outils/incentives', 'outils/marge', 'apprendre', 'apprendre/programmes', ...MODULES.map((m) => `module/${m.id}`), ...GLOSSAIRE.filter((t) => t.interne).map((t) => `apprendre/glossaire/${t.mot}`)]);
function Recherche() {
  const d = useDossier(), { reglages } = useMagasin(), { ouvrir, fermer } = useFenetre(), [q, setQ] = useState(''), r = rechercher(d, q, PAGES.filter(([id]) => !reglages.modeRdv || !INTERNES.has(id)).map(([id, titre, detail]): Resultat => ({ type: 'page', id, titre, detail })));
  const choisir = (x: Resultat) => { if (x.type === 'action') ouvrir({ type: 'action', id: x.id }); else if (x.type === 'echeance' || x.type === 'campagne') ouvrir({ type: x.type, id: x.id }); else { fermer(); if (x.type === 'page') aller(...x.id.split('/')); else aller(x.type, x.id); } };
  return <Dialogue titre="Rechercher"><div className="champ"><label htmlFor="recherche">Client, projet, action, écran ou mot Azure</label><input id="recherche" type="search" value={q} autoComplete="off" onChange={(e) => { setQ(e.target.value); }} /></div><p role="status" className="gris">{q.trim() ? (r.length ? `${r.length} résultat${r.length > 1 ? 's' : ''}` : 'Aucun résultat. Essayez un autre mot.') : ''}</p><div className="choix">{r.map((x) => <button key={x.type + x.id} type="button" onClick={() => { choisir(x); }}><span><strong>{x.titre}</strong><br /><span className="gris" style={{ fontWeight: 400 }}>{x.detail}</span></span></button>)}</div></Dialogue>;
}
