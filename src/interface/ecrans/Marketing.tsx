import { useState } from 'react';
import { fDelai, fJour, pluriel } from '../../calculs/format';
import { campagnesProposees, courrielCampagne, meilleure, sansResultat, type CampagneProposee } from '../../calculs/marketing';
import { ID_OFFRES, estIdOffre, type IdOffre } from '../../contenus/fiches';
import { libelle } from '../../contenus/listes';
import { FORMATS, MODELES_COURRIEL, OUTILS_EDITEURS, type ModeleCourriel } from '../../contenus/marketing';
import { nomOffre } from '../../contenus/offres';
import { POSTES, type Poste } from '../../contenus/pitchs';
import { REGLES } from '../../contenus/regles';
import { poser } from '../../donnees/depot';
import type { Campagne } from '../../donnees/modele';
import { useDossier, useMagasin } from '../../etat/Magasin';
import { Champ } from '../base';
import { useFenetre } from '../fenetre';
import { BlocCourriel, SourceRegle } from './Vendre';

export function Campagnes() {
  const d = useDossier(), { auj } = useMagasin(), { ouvrir } = useFenetre();
  const attente = d.campagnes.filter((c) => sansResultat(c, auj)), m = meilleure(d.campagnes), avenir = d.campagnes.filter((c) => c.date >= auj).sort((a, b) => a.date.localeCompare(b.date)), passees = d.campagnes.filter((c) => c.date < auj).sort((a, b) => b.date.localeCompare(a.date));
  const titre = attente.length ? `${pluriel(attente.length, 'campagne')} sans résultat noté` : m ? `«\u00a0${m.titre}\u00a0» a rapporté le plus de leads` : avenir[0] ? `Prochaine campagne ${fDelai(avenir[0].date, auj).toLowerCase()}` : 'Aucune campagne prévue';
  const rang = (c: Campagne) => (
    <li key={c.id}><button type="button" className="rang" onClick={() => { ouvrir({ type: 'campagne', id: c.id }); }}>
      <span><strong>{c.titre}</strong><br /><span className="gris">{[c.format && libelle(FORMATS, c.format), fJour(c.date)].filter(Boolean).join(', ')}</span></span>
      <span style={{ textAlign: 'right', whiteSpace: 'normal' }}>{c.leads !== undefined ? <><span className="nombre">{pluriel(c.leads, 'lead')}</span><br /><span className="gris">{[c.cible !== undefined && `${c.cible} visés`, c.rendezVous !== undefined && `${c.rendezVous} rendez-vous`].filter(Boolean).join(', ')}</span></> : c.date < auj ? <span className="retard">Résultat à noter</span> : fDelai(c.date, auj)}</span></button></li>);
  return (
    <section className="pile"><div className="ligne entre"><h2>{titre}</h2><button type="button" className="principal" onClick={() => { ouvrir({ type: 'campagne' }); }}>Nouvelle campagne</button></div>
      {avenir.length > 0 && <><h3>À venir</h3><ul className="liste">{avenir.map(rang)}</ul></>}
      {passees.length > 0 && <><h3>Passées</h3><ul className="liste">{passees.map(rang)}</ul></>}
      <Calendrier /></section>
  );
}

function Calendrier() {
  const d = useDossier(), { auj, modifier } = useMagasin(), l = campagnesProposees(d, auj);
  const ajouter = (x: CampagneProposee[]) => { void modifier(x.map((c) => poser('campagnes', { ...c, revendeurId: d.revendeur.id, faite: false, note: '' }))); };
  if (!l.length) return null;
  return (
    <details open={!d.campagnes.length}><summary>Calendrier proposé : {pluriel(l.length, 'campagne')} sur l'année</summary>
      <div className="pile"><ul className="liste">{l.map((c) => <li key={c.id} className="ligne entre"><div style={{ flex: '1 1 220px' }}><strong>{c.titre}</strong><p className="gris">{fJour(c.date)}{c.cible !== undefined && `, ${pluriel(c.cible, 'lead')} à viser`}</p></div><button type="button" aria-label={`Ajouter : ${c.titre}`} onClick={() => { ajouter([c]); }}>Ajouter</button></li>)}</ul>
        <div><button type="button" onClick={() => { ajouter(l); }}>Ajouter tout le calendrier</button></div><p className="aide">Dates et cibles sont des propositions. Tout se modifie après l'ajout, et s'affiche dans vos échéances.</p></div></details>
  );
}

export function Courriels() {
  const d = useDossier(), [modele, setModele] = useState<ModeleCourriel>('premier'), [offre, setOffre] = useState<IdOffre>('migration'), [poste, setPoste] = useState<Poste>('chef');
  return (
    <section className="pile"><h2>Un e-mail prêt en trois choix</h2>
      <div className="duo">
        <Champ nom="modele" libelle="Type d'e-mail" options={MODELES_COURRIEL} valeur={modele} surChange={(v) => { setModele(MODELES_COURRIEL.find(([m]) => m === v)?.[0] ?? 'premier'); }} />
        <Champ nom="offre" libelle="Projet" options={ID_OFFRES.map((id) => [id, nomOffre(id)] as const)} valeur={offre} surChange={(v) => { if (estIdOffre(v)) setOffre(v); }} />
        <Champ nom="poste" libelle="Destinataire" options={POSTES.map(([p, n]) => [p, n] as const)} valeur={poste} surChange={(v) => { setPoste(POSTES.find(([p]) => p === v)?.[0] ?? 'chef'); }} /></div>
      <BlocCourriel c={courrielCampagne(modele, offre, poste, d.revendeur.nom)} />
      <div><p>{REGLES.prospection.texte}</p><SourceRegle r={REGLES.prospection} /></div></section>
  );
}

export function OutilsEditeurs() {
  return (
    <section className="pile"><h2>Trois aides pour vos campagnes</h2><ul className="liste">{OUTILS_EDITEURS.map((o) => <li key={o.nom} className="pile serre"><h3>{o.nom}</h3><p>{o.role}</p><p className="gris">{o.acces}</p>{o.lien && o.consulteLe && <small className="gris"><a href={o.lien} target="_blank" rel="noreferrer">Page Microsoft</a>, consultée le {fJour(o.consulteLe)}, à confirmer.</small>}</li>)}</ul></section>
  );
}
