import { useState } from 'react';
import { fJour } from '../../calculs/format';
import { ROLES_DEF, SERVICES } from '../../contenus/roles';
import { poser, retirer } from '../../donnees/depot';
import { COLLECTIONS, ROLES, type Revendeur } from '../../donnees/modele';
import { nouvelId, useDossier, useMagasin } from '../../etat/Magasin';
import { Supprimer } from '../base';
import { useFenetre } from '../fenetre';
import { lien } from '../navigation';

export function Apprendre() {
  return <div className="pile large"><h1>Cet espace ouvre au lot 4</h1><p>Vous y trouverez des fiches courtes par service Azure, des parcours de dix minutes par rôle, les programmes Microsoft et un glossaire.</p><div><a className="bouton" href={lien('equipes', 'direction')}>En attendant, faire le point avec le diagnostic</a></div></div>;
}

export function EcranReglages() {
  const d = useDossier(), { reglages, regler, modifier, donnees } = useMagasin(), { ouvrir } = useFenetre(), [nom, setNom] = useState(''), [service, setService] = useState<string>('commerce'), r = d.revendeur;
  const maj = (x: Partial<Revendeur>) => { void modifier([poser('revendeurs', { ...r, ...x })], true); };
  const supprimer = () => { void modifier([...COLLECTIONS.filter((c) => c !== 'revendeurs').flatMap((c) => d[c as Exclude<typeof c, 'revendeurs'>].map((x) => retirer(c, x.id))), retirer('revendeurs', r.id)]).then((ok) => { if (ok) regler({ revendeurId: undefined, modeRdv: false }); }); };
  const oter = (id: string) => { void modifier([poser('revendeurs', { ...r, equipe: r.equipe.filter((m) => m.id !== id) }), ...d.projets.filter((p) => p.responsableId === id).map((p) => poser('projets', { ...p, responsableId: undefined })), ...d.actions.filter((a) => a.responsableId === id).map((a) => poser('actions', { ...a, responsableId: undefined }))], true); };
  return (
    <div className="pile large" style={{ maxWidth: 760 }}><h1>Réglages</h1>
      <section className="pile"><h2>Vous</h2><div className="duo">
        <div className="champ"><label htmlFor="role">Votre rôle</label><select id="role" value={reglages.role} onChange={(e) => { regler({ role: ROLES.find((x) => x === e.target.value) }); }}>{ROLES.map((x) => <option key={x} value={x}>{ROLES_DEF[x].nom}</option>)}</select><small>Il change l'ordre de l'accueil, rien d'autre.</small></div>
        <div className="champ"><label htmlFor="theme">Couleurs</label><select id="theme" value={reglages.theme} onChange={(e) => { const t = e.target.value; regler({ theme: t === 'clair' || t === 'sombre' ? t : 'auto' }); }}><option value="auto">Comme l'appareil</option><option value="clair">Clair</option><option value="sombre">Sombre</option></select></div></div></section>
      <section className="pile"><h2>{r.nom}</h2>
        <div className="champ"><label htmlFor="nomr">Nom du revendeur</label><input id="nomr" key={r.id} defaultValue={r.nom} maxLength={200} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== r.nom) maj({ nom: v }); else e.target.value = r.nom; }} /></div>
        {!reglages.modeRdv && <label className="case"><input type="checkbox" checked={r.voirMarges} onChange={() => { maj({ voirMarges: !r.voirMarges }); }} />Afficher la marge par grossiste</label>}
        <h3>{r.equipe.length ? 'Équipe' : 'Équipe à compléter'}</h3>
        <ul className="liste">{r.equipe.map((m) => <li key={m.id} className="ligne entre"><span>{m.nom} <span className="gris">· {SERVICES.find(([s]) => s === m.service)?.[1]}</span></span><button type="button" className="discret" aria-label={`Retirer ${m.nom}`} onClick={() => { oter(m.id); }}>Retirer</button></li>)}</ul>
        <form className="ligne" onSubmit={(e) => { e.preventDefault(); const v = nom.trim(); if (v) { maj({ equipe: [...r.equipe, { id: nouvelId(), nom: v, service: SERVICES.find(([s]) => s === service)?.[0] ?? 'commerce' }] }); setNom(''); } }}>
          <input aria-label="Nom de la personne" placeholder="Prénom" value={nom} maxLength={200} onChange={(e) => { setNom(e.target.value); }} style={{ flex: '2 1 140px', width: 'auto' }} /><select aria-label="Service de la personne" value={service} onChange={(e) => { setService(e.target.value); }} style={{ flex: '1 1 130px', width: 'auto' }}>{SERVICES.map(([s, n]) => <option key={s} value={s}>{n}</option>)}</select><button>Ajouter</button></form></section>
      <section className="pile"><h2>Revendeurs</h2><p>{reglages.modeRdv ? 'La liste est masquée en mode rendez-vous.' : `${donnees.revendeurs.length} sur cet appareil. Le choix se fait en haut de l'écran.`}</p><div className="ligne"><button type="button" onClick={() => { ouvrir({ type: 'revendeur' }); }}>Nouveau revendeur</button><Supprimer key={r.id} quoi={`${r.nom} et toutes ses données`} agir={supprimer} /></div></section>
      <section className="pile"><h2>Vos données</h2><p>Elles restent dans ce navigateur. Rien n'est envoyé sur Internet.{reglages.derniereSauvegarde && ` Dernière sauvegarde : ${fJour(reglages.derniereSauvegarde)}.`}</p><div><a className="bouton" href={lien('outils', 'sauvegarde')}>Sauvegarder ou restaurer</a></div></section>
      <section className="pile"><h2>Installer sur le téléphone</h2><ul className="liste"><li><strong>iPhone :</strong> dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».</li><li><strong>Android :</strong> dans Chrome, ouvrez le menu, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».</li></ul><p className="aide">L'application installée peut avoir ses propres données. Installez-la d'abord, puis restaurez votre sauvegarde dedans.</p></section></div>
  );
}
