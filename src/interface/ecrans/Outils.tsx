import { useState } from 'react';
import { decoder, ecrireCsv, lireCsv } from '../../calculs/csv';
import { fEuros, fJour, pluriel } from '../../calculs/format';
import { CHAMPS, LIGNES_MAX, devinerColonnes, enTexte, preparerImport, type Cellule, type Colonnes, type TypeImport } from '../../calculs/importation';
import { ecrireSauvegarde, lireSauvegarde } from '../../donnees/sauvegarde';
import type { Donnees } from '../../donnees/modele';
import { nouvelId, useDossier, useMagasin } from '../../etat/Magasin';
import { telecharger } from '../fichiers';
import { lien } from '../navigation';
import { ListeAudits } from './Audit';
import { CalculIncentives, CalculMarge, Scenarios, Score } from './Calculateurs';
import { ListeEstimations } from './Estimation';
import { Suivi } from './Suivi';

export function EspaceOutils({ page }: { page?: string }) {
  switch (page) {
    case 'import': return <Import />;
    case 'sauvegarde': return <Sauvegarde />;
    case 'estimations': return <ListeEstimations />;
    case 'audits': return <ListeAudits />;
    case 'suivi': return <Suivi />;
    case 'score': return <Score />;
    case 'incentives': return <CalculIncentives />;
    case 'marge': return <CalculMarge />;
    case 'scenarios': return <Scenarios />;
    default: return <Outils />;
  }
}

function Outils() {
  const d = useDossier(), { reglages } = useMagasin(), rdv = reglages.modeRdv;
  const groupes: [string, [string, string, string][]][] = [
    ['Chiffrer', [['estimations', 'Estimation Azure', `Trois versions chiffrées, avec les économies possibles${d.estimations.length ? `. ${pluriel(d.estimations.length, 'estimation')}` : ''}`], ['audits', 'Audit de coûts', `Ce qu'un client paie pour rien${d.audits.length ? `. ${pluriel(d.audits.length, 'audit')}` : ''}`]]],
    ['Calculer', [['scenarios', 'Trois scénarios', 'Votre revenu dans trois, six et neuf ans, avec vos hypothèses'], ['score', 'Score partenaire', 'Les points qui manquent pour une désignation Microsoft'], ...(rdv ? [] : [['incentives', 'Incentives', 'Le gain possible et les conditions à remplir'], ['marge', 'Marge par grossiste', 'Qui vous rapporte le plus, à volume égal']] as [string, string, string][])]],
    ['Suivre', [['suivi', 'Suivi des projets', 'Tous les projets, les retards et la charge par personne']]],
    ['Vos données', [['import', 'Importer un fichier', `Consommation Azure${rdv ? '' : ', achats et ventes'}, depuis Excel ou CSV`], ['sauvegarde', 'Sauvegarder et restaurer', "Un fichier pour protéger vos données ou changer d'appareil"]]],
  ];
  return (
    <div className="pile large"><h1>Chiffrez un projet, trouvez des économies</h1><div className="outils">{groupes.map(([titre, l]) => <section key={titre} className="pile serre"><h2>{titre}</h2><ul className="liste">{l.map(([id, nom, aide]) => <li key={id}><a className="rang" href={lien('outils', id)}><span><strong>{nom}</strong><br /><span className="gris">{aide}</span></span></a></li>)}</ul></section>)}</div></div>
  );
}

const MODELES: Record<TypeImport, (string | number)[][]> = { consommation: [['Client', 'Mois', 'Montant'], ['Client exemple', '2026-12', 650]], 'achats-ventes': [['Mois', 'Grossiste', 'Achat', 'Vente'], ['2026-12', 'ALSO', 1000, 1150]] };
function Import() {
  const d = useDossier(), { modifier, auj, reglages } = useMagasin();
  const [choix, setType] = useState<TypeImport>('consommation'), type = reglages.modeRdv ? 'consommation' : choix, [fichier, setFichier] = useState<{ nom: string; lignes: Cellule[][] } | null>(null), [colonnes, setColonnes] = useState<Colonnes>({}), [erreur, setErreur] = useState(''), [occupe, setOccupe] = useState(false), [fini, setFini] = useState('');
  const choisir = (t: TypeImport) => { setType(t); setFini(''); if (fichier) setColonnes(devinerColonnes(t, fichier.lignes[0] ?? [])); };
  const ouvrir = async (f: File | undefined) => {
    setErreur(''); setFini(''); setFichier(null);
    if (!f) return;
    if (f.size > 10_000_000) { setErreur('Ce fichier dépasse 10 Mo. Découpez-le par période.'); return; }
    setOccupe(true);
    try {
      let lignes: Cellule[][];
      if (/\.xlsx$/i.test(f.name)) {
        const { readSheet } = await import('read-excel-file/browser');
        lignes = (await readSheet(f)) as Cellule[][];
      } else if (/\.(csv|txt)$/i.test(f.name)) lignes = lireCsv(decoder(await f.arrayBuffer()));
      else { setErreur('Choisissez un fichier .xlsx ou .csv. Un ancien fichier .xls doit être réenregistré en .xlsx.'); return; }
      lignes = lignes.filter((l) => l.some((c) => enTexte(c)));
      // Les titres peuvent se trouver sous quelques lignes de présentation.
      const notees = lignes.slice(0, 15).map((l) => Object.keys(devinerColonnes(type, l)).length), debut = Math.max(0, notees.indexOf(Math.max(0, ...notees)));
      lignes = lignes.slice(debut);
      if (lignes.length < 2) setErreur('Aucune ligne de données trouvée dans ce fichier.');
      else if (lignes.length > LIGNES_MAX) setErreur(`Ce fichier dépasse ${LIGNES_MAX} lignes. Découpez-le par période.`);
      else { setFichier({ nom: f.name, lignes }); setColonnes(devinerColonnes(type, lignes[0] ?? [])); }
    } catch { setErreur("Ce fichier n'a pas pu être lu. Vérifiez qu'il s'ouvre dans Excel, sans mot de passe."); } finally { setOccupe(false); }
  };
  const champs = CHAMPS[type], entetes = fichier?.lignes[0] ?? [], manque = champs.filter((c) => c.obligatoire && colonnes[c.id] === undefined), ok = fichier && !manque.length && (type === 'consommation' || colonnes.achat !== undefined || colonnes.vente !== undefined);
  const r = ok ? preparerImport(type, fichier.lignes.slice(1), colonnes, { dossier: d, auj, nouvelId }) : null;
  return (
    <div className="pile large" style={{ maxWidth: 860 }}>
      <div className="pile"><p><a href={lien('outils')}>Outils</a> › Importer</p><h1>{fini || (r ? `${pluriel(r.acceptees, 'ligne prête', 'lignes prêtes')} à importer` : 'Importez votre relevé')}</h1>
        {fini && <p className="ligne" role="status"><a className="bouton" href={lien('accueil')}>Voir l'accueil</a></p>}</div>
      <section className="pile"><h2>1. Le fichier</h2>
        {!reglages.modeRdv && <div className="segments" role="group" aria-label="Contenu du fichier" style={{ maxWidth: 480 }}>{([['consommation', 'Consommation Azure'], ['achats-ventes', 'Achats et ventes']] as const).map(([t, n]) => <button key={t} type="button" aria-pressed={type === t} onClick={() => { choisir(t); }}>{n}</button>)}</div>}
        <div className="champ"><label htmlFor="fichier">Fichier Excel (.xlsx) ou CSV, montants en euros</label><input id="fichier" type="file" accept=".xlsx,.csv,.txt" onChange={(e) => { void ouvrir(e.target.files?.[0]); e.target.value = ''; }} /><small>Une ligne par {type === 'consommation' ? 'client et par mois' : 'grossiste et par mois'}. Seule la première feuille est lue. Le fichier reste sur votre appareil.</small></div>
        <div><button type="button" className="discret" onClick={() => { telecharger(`modele-${type}.csv`, ecrireCsv(MODELES[type]), 'text/csv'); }}>Télécharger un modèle</button></div>
        {occupe && <p role="status">Lecture du fichier…</p>}{erreur && <p className="erreur" role="alert">{erreur}</p>}</section>
      {fichier && <section className="pile"><h2>2. Les colonnes de {fichier.nom}</h2><div className="duo">{champs.map((c) => <div key={c.id} className="champ"><label htmlFor={`col-${c.id}`}>{c.nom}{!c.obligatoire && ' (facultatif)'}</label><select id={`col-${c.id}`} value={colonnes[c.id] ?? ''} onChange={(e) => { setColonnes({ ...colonnes, [c.id]: e.target.value === '' ? undefined : Number(e.target.value) }); }}><option value="">Choisir une colonne</option>{entetes.map((h, i) => <option key={i} value={i}>{enTexte(h) || `Colonne ${i + 1}`}</option>)}</select></div>)}</div>
        {!ok && <p>Il reste à choisir : {manque.length ? manque.map((c) => c.nom.toLowerCase()).join(', ') : 'le montant acheté ou le montant vendu'}.</p>}</section>}
      {r && <section className="pile"><h2>3. L'aperçu</h2>
        <ul><li>Total{type === 'achats-ventes' && ' (ventes, sinon achats)'} : <strong>{fEuros(r.total)}</strong></li>{r.regroupees > 0 && <li>{pluriel(r.regroupees, 'ligne')} du même mois additionnée{r.regroupees > 1 && 's'} à une autre</li>}{r.remplaces > 0 && <li><strong>{pluriel(r.remplaces, 'montant')} déjà connu{r.remplaces > 1 && 's'} ser{r.remplaces > 1 ? 'ont' : 'a'} remplacé{r.remplaces > 1 && 's'}</strong></li>}{r.nouveauxClients.length > 0 && <li>{pluriel(r.nouveauxClients.length, 'client')} à créer : {r.nouveauxClients.slice(0, 10).join(', ')}{r.nouveauxClients.length > 10 && '…'}</li>}</ul>
        {r.apercu.length > 0 && <div className="tableau"><table><thead><tr>{(type === 'consommation' ? ['Client', 'Mois', 'Montant'] : ['Grossiste', 'Mois', 'Achat', 'Vente']).map((h, i) => <th key={h} className={i > 1 ? 'droite' : ''}>{h}</th>)}</tr></thead><tbody>{r.apercu.slice(0, 8).map((l, i) => <tr key={i}>{l.map((c, n) => <td key={n} className={n > 1 ? 'droite' : ''}>{c}</td>)}</tr>)}</tbody></table>{r.apercu.length > 8 && <p className="gris">Et {r.apercu.length - 8} de plus.</p>}</div>}
        {r.refus.length > 0 && <div className="pile"><h3>{pluriel(r.refus.length, 'ligne refusée', 'lignes refusées')}</h3><ul className="liste">{r.refus.slice(0, 20).map((x) => <li key={x.ligne}><strong>Ligne {x.ligne} :</strong> {x.raison} <span className="gris">{x.contenu}</span></li>)}</ul>
          <div><button type="button" onClick={() => { telecharger('lignes-refusees.csv', ecrireCsv([['Ligne', 'Raison', 'Contenu'], ...r.refus.map((x) => [x.ligne, x.raison, x.contenu])]), 'text/csv'); }}>Télécharger les lignes refusées</button></div><p className="aide">Le numéro part de la ligne des titres, comptée 1, sans les lignes vides.</p></div>}
        <div className="ligne"><button type="button" className="principal" disabled={!r.acceptees} onClick={() => { void modifier(r.modifications).then((ok2) => { if (ok2) { setFini(`${pluriel(r.acceptees, 'ligne importée', 'lignes importées')}`); setFichier(null); scrollTo(0, 0); } }); }}>Importer {pluriel(r.acceptees, 'ligne')}</button><button type="button" className="discret" onClick={() => { setFichier(null); }}>Annuler</button></div></section>}
    </div>
  );
}

export function useSauvegarder() {
  const { donnees, auj, regler } = useMagasin();
  return () => { telecharger(`sauvegarde-azure-${auj}.json`, ecrireSauvegarde(donnees, auj), 'application/json'); regler({ derniereSauvegarde: auj, modifieDepuis: undefined }); };
}

export function Restaurer({ apres }: { apres?: () => void }) {
  const { remplacerTout, donnees, auj } = useMagasin(), [lu, setLu] = useState<{ donnees: Donnees; le: string } | null>(null), [erreur, setErreur] = useState('');
  const valider = async (x: Donnees) => { if (await remplacerTout(x, { modeRdv: false, derniereSauvegarde: auj })) { setLu(null); apres?.(); } };
  return (
    <div className="pile"><div className="champ"><label htmlFor="restaurer">Fichier de sauvegarde (.json)</label><input id="restaurer" type="file" accept=".json,application/json" onChange={(e) => {
      const f = e.target.files?.[0]; e.target.value = ''; setErreur(''); setLu(null);
      if (f) f.text().then((t) => { setLu(lireSauvegarde(t)); }).catch((x: unknown) => { setErreur(x instanceof Error ? x.message : 'Fichier illisible.'); });
    }} /></div>
      {erreur && <p className="erreur" role="alert">{erreur} Vos données actuelles n'ont pas changé.</p>}
      {lu && <div className="vide"><p><strong>{pluriel(lu.donnees.revendeurs.length, 'revendeur')}, {pluriel(lu.donnees.clients.length, 'client')} et {pluriel(lu.donnees.projets.length, 'projet')}</strong>{/^\d{4}-\d{2}-\d{2}$/.test(lu.le) && `, sauvegardés le ${fJour(lu.le)}`}.</p>{donnees.revendeurs.length > 0 && <p>Tout ce qui est sur cet appareil sera remplacé.</p>}<div className="ligne"><button type="button" className="principal" onClick={() => { void valider(lu.donnees); }}>{donnees.revendeurs.length ? 'Tout remplacer' : 'Restaurer'}</button><button type="button" onClick={() => { setLu(null); }}>Annuler</button></div></div>}</div>
  );
}

function Sauvegarde() {
  const { reglages } = useMagasin(), sauver = useSauvegarder();
  return (
    <div className="pile large" style={{ maxWidth: 760 }}><div className="pile"><p><a href={lien('outils')}>Outils</a> › Sauvegarde</p><h1>{reglages.modifieDepuis ? (reglages.derniereSauvegarde ? 'Des changements ne sont pas sauvegardés' : 'Aucune sauvegarde pour le moment') : 'Votre sauvegarde est à jour'}</h1>
      <p>Vos données vivent seulement dans ce navigateur. Vider ses données, ou perdre l'appareil, les efface. {reglages.derniereSauvegarde && `Dernière copie : ${fJour(reglages.derniereSauvegarde)}.`}</p></div>
      <section className="pile"><h2>Sauvegarder</h2><p>Le fichier contient tous vos revendeurs, clients et marges, en clair. Rangez-le dans un dossier protégé.</p><div><button type="button" className="principal" onClick={sauver}>Télécharger la sauvegarde</button></div></section>
      <section className="pile"><h2>Restaurer</h2><p>Pour changer d'appareil : sauvegardez sur le premier, envoyez-vous le fichier, puis restaurez-le ici.</p><Restaurer /></section></div>
  );
}
