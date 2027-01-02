import { useState } from 'react';
import { moisDe, estJour, plusJours } from '../calculs/dates';
import { entonnoir, hypotheses, reponses } from '../calculs/diagnostic';
import { fenetreIncentive } from '../calculs/echeances';
import { fEuros, fJour } from '../calculs/format';
import { detacher } from '../calculs/formation';
import { lireMois } from '../calculs/importation';
import { avancer, pointsManquants, prochaineAction } from '../calculs/projets';
import { revenu } from '../calculs/revenu';
import { GROSSISTES } from '../contenus/grossistes';
import { SECTEURS } from '../contenus/listes';
import { FORMATS } from '../contenus/marketing';
import { OFFRES, enPhrase, nomOffre } from '../contenus/offres';
import { defPhase } from '../contenus/phases';
import { REGLES } from '../contenus/regles';
import { SERVICES } from '../contenus/roles';
import { poser, retirer, type Modification } from '../donnees/depot';
import type { Chiffre, Client, Dossier, Revendeur, Service } from '../donnees/modele';
import { nouvelId, useDossier, useMagasin } from '../etat/Magasin';
import { Champ, Dialogue, Formulaire, Supprimer, type Lecteur } from './base';
import { useFenetre } from './fenetre';
import { aller } from './navigation';

const memeNom = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

/** Garde l'origine d'un chiffre tant que sa valeur n'a pas changé. */
function chiffre(valeur: number | undefined, avant: Chiffre | undefined, le: string, repere?: number): Chiffre | undefined {
  if (valeur === undefined) return undefined;
  if (avant?.valeur === valeur) return avant;
  return { valeur, origine: valeur === repere ? 'estimé' : 'saisi', le };
}
/** Un nom nouveau rejoint l'équipe : l'utilisateur ne le saisit qu'une fois. */
function responsable(d: Dossier, nom: string, service: Service): { id?: string; revendeur: Revendeur; nouveau: boolean } {
  if (!nom) return { revendeur: d.revendeur, nouveau: false };
  const connu = d.revendeur.equipe.find((m) => memeNom(m.nom, nom));
  if (connu) return { id: connu.id, revendeur: d.revendeur, nouveau: false };
  const id = nouvelId();
  return { id, nouveau: true, revendeur: { ...d.revendeur, equipe: [...d.revendeur.equipe, { id, nom, service }] } };
}
const lireJour = (l: Lecteur, nom: string, message?: string) => {
  const v = message ? l.requis(nom, message) : l.texte(nom);
  if (v && !estJour(v)) l.erreurs[nom] = 'Choisissez une date valide.';
  return v || undefined;
};
const bon = (l: Lecteur) => Object.keys(l.erreurs).length === 0;

export function FormProjet({ id, offre: depart }: { id?: string; offre?: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre();
  const p = d.projets.find((x) => x.id === id), prochaine = p && prochaineAction(p.id, d.actions);
  const [offre, setOffre] = useState(p?.offre ?? depart ?? OFFRES[0]?.id ?? '');
  const [montants, setMontants] = useState(() => { const t = (c?: Chiffre) => (c ? String(c.valeur).replace('.', ',') : ''); return { conso: t(p?.consommation), contrat: t(p?.contrat), forfait: t(p?.forfait) }; });
  const o = OFFRES.find((x) => x.id === offre);
  const valider = async (l: Lecteur) => {
    const nomClient = l.requis('client', 'Indiquez le client.'), titre = p ? '' : l.texte('action');
    const date = titre ? lireJour(l, 'date', "Choisissez la date de l'action.") : undefined;
    const echeance = lireJour(l, 'echeance'), conso = l.nombre('conso'), contrat = l.nombre('contrat'), forfait = l.nombre('forfait');
    if (!bon(l)) return false;
    const m: Modification[] = [], pid = p?.id ?? nouvelId();
    let client = d.clients.find((c) => memeNom(c.nom, nomClient));
    if (!client) { client = { id: nouvelId(), revendeurId: d.revendeur.id, nom: nomClient, secteur: '', grossiste: '' }; m.push(poser('clients', client)); }
    const r = responsable(d, l.texte('responsable'), 'commerce');
    if (r.nouveau) m.push(poser('revendeurs', r.revendeur));
    m.push(poser('projets', {
      ...(p ?? { id: pid, revendeurId: d.revendeur.id, phase: 'avant-vente' as const, statut: 'ouvert' as const, points: [], passages: [], creeLe: auj, risques: '' }),
      clientId: client.id, offre: l.texte('offre'), responsableId: r.id, echeance, risques: p ? l.texte('risques') : '',
      consommation: chiffre(conso, p?.consommation, auj, o?.acr), contrat: chiffre(contrat, p?.contrat, auj, o?.svc), forfait: chiffre(forfait, p?.forfait, auj, o?.projet),
    }));
    if (titre && date) m.push(poser('actions', { id: nouvelId(), revendeurId: d.revendeur.id, projetId: pid, service: 'commerce', titre, date, responsableId: r.id, statut: 'ouverte', resultat: '' }));
    const ok = await modifier(m);
    if (ok) { fermer(); if (p) aller('projet', pid); }
    return ok;
  };
  return (
    <Dialogue titre={p ? 'Modifier le projet' : 'Nouveau projet'}>
      <Formulaire bouton={p ? 'Enregistrer' : 'Créer le projet'} valider={valider}>
        <Champ nom="client" libelle="Client" liste={d.clients.map((c) => c.nom)} defaut={d.clients.find((c) => c.id === p?.clientId)?.nom} aide="Un nouveau nom crée le client." />
        <Champ nom="offre" libelle="Projet" options={OFFRES.map((x) => [x.id, x.nom] as const)} valeur={offre} surChange={setOffre} />
        {o && <p className="ligne aide"><span>Repère pour ce projet : {fEuros(o.acr)} d'Azure et {fEuros(o.svc)} de contrat par mois. C'est une estimation.</span>
          <button type="button" onClick={() => { setMontants({ conso: String(o.acr), contrat: String(o.svc), forfait: String(o.projet) }); }}>Utiliser ce repère</button></p>}
        <div className="duo">
          <Champ nom="conso" libelle="Consommation Azure" type="nombre" unite="€ / mois" valeur={montants.conso} surChange={(v) => { setMontants({ ...montants, conso: v }); }} />
          <Champ nom="contrat" libelle="Contrat managé" type="nombre" unite="€ / mois" valeur={montants.contrat} surChange={(v) => { setMontants({ ...montants, contrat: v }); }} />
        </div>
        {!p && <div className="duo">
          <Champ nom="action" libelle="Prochaine action" exemple="Appeler le décideur" />
          <Champ nom="date" libelle="Date de l'action" type="date" defaut={plusJours(auj, 7)} />
        </div>}
        {p && !prochaine && p.statut === 'ouvert' && <p className="retard">Ce projet n'a pas de prochaine action datée.</p>}
        <details open={!!p}><summary>{p ? 'Détails' : 'Plus de détails (facultatif)'}</summary>
          <div className="pile">
            <div className="duo">
              <Champ nom="responsable" libelle="Responsable" liste={d.revendeur.equipe.map((e) => e.nom)} defaut={d.revendeur.equipe.find((e) => e.id === p?.responsableId)?.nom} />
              <Champ nom="echeance" libelle="Échéance du projet" type="date" defaut={p?.echeance} />
            </div>
            <Champ nom="forfait" libelle="Projet initial, facturé une fois" type="nombre" unite="€" valeur={montants.forfait} surChange={(v) => { setMontants({ ...montants, forfait: v }); }} />
            {p && <Champ nom="risques" libelle="Risques" type="zone" defaut={p.risques} />}
          </div>
        </details>
      </Formulaire>
    </Dialogue>
  );
}

export function FormClient({ id }: { id?: string }) {
  const d = useDossier(), { modifier, auj, reglages } = useMagasin(), { fermer } = useFenetre(), c = d.clients.find((x) => x.id === id);
  const valider = async (l: Lecteur) => {
    const nom = l.requis('nom', 'Indiquez le nom du client.'), contrat = l.nombre('contrat');
    if (nom && d.clients.some((x) => x.id !== id && memeNom(x.nom, nom))) l.erreurs.nom = 'Ce client existe déjà.';
    if (!bon(l)) return false;
    const objet: Client = { id: c?.id ?? nouvelId(), revendeurId: d.revendeur.id, nom, secteur: l.texte('secteur'), grossiste: reglages.modeRdv ? (c?.grossiste ?? '') : l.texte('grossiste'), contrat: chiffre(contrat, c?.contrat, auj) };
    const ok = await modifier([poser('clients', objet)]);
    if (ok) { fermer(); aller('client', objet.id); }
    return ok;
  };
  const supprimer = async () => {
    if (!c) return;
    const projets = d.projets.filter((p) => p.clientId === c.id);
    const ok = await modifier([
      ...d.actions.filter((a) => projets.some((p) => p.id === a.projetId)).map((a) => retirer('actions', a.id)), ...detacher(d, projets.map((p) => p.id)), ...projets.map((p) => retirer('projets', p.id)),
      ...d.estimations.filter((e) => projets.some((p) => p.id === e.projetId)).map((e) => poser('estimations', { ...e, projetId: undefined })), ...d.audits.filter((a) => a.clientId === c.id).map((a) => retirer('audits', a.id)),
      ...d.consommations.filter((x) => x.clientId === c.id).map((x) => retirer('consommations', x.id)), retirer('clients', c.id)]);
    if (ok) { fermer(); aller('projets', 'clients'); }
  };
  return (
    <Dialogue titre={c ? 'Modifier le client' : 'Nouveau client'}>
      <Formulaire bouton="Enregistrer" valider={valider} pied={c && <Supprimer quoi="ce client, ses projets, ses audits et sa consommation" agir={() => { void supprimer(); }} />}>
        <Champ nom="nom" libelle="Nom du client" defaut={c?.nom} />
        <Champ nom="secteur" libelle="Secteur" defaut={c?.secteur} options={[['', 'Non précisé'], ...SECTEURS]} />
        {!reglages.modeRdv && <Champ nom="grossiste" libelle="Grossiste" defaut={c?.grossiste} options={[['', 'Non précisé'], ...GROSSISTES.map((g) => [g, g] as const)]} />}
        <Champ nom="contrat" libelle="Contrat managé en cours" type="nombre" unite="€ / mois" defaut={c?.contrat?.valeur} aide="Ce que ce client vous paie chaque mois pour vos services. Compté dans votre revenu Azure." />
      </Formulaire>
    </Dialogue>
  );
}

export function FormConsommation({ clientId }: { clientId: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre(), c = d.clients.find((x) => x.id === clientId);
  const valider = async (l: Lecteur) => {
    const mois = lireMois(l.requis('mois', 'Indiquez le mois.')), v = l.nombre('montant');
    if (!mois) l.erreurs.mois ??= 'Écrivez le mois sous la forme 2026-12.';
    else if (mois > moisDe(auj)) l.erreurs.mois = 'Ce mois est dans le futur.';
    if (v === undefined) l.erreurs.montant ??= 'Indiquez le montant, zéro compris.';
    if (!bon(l) || !mois || v === undefined) return false;
    const ok = await modifier([poser('consommations', { id: `${clientId}|${mois}`, revendeurId: d.revendeur.id, clientId, mois, montant: { valeur: v, origine: 'saisi', le: auj } })]);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre={`Consommation de ${c?.nom ?? ''}`}>
      <Formulaire bouton="Enregistrer" valider={valider}>
        <div className="duo"><Champ nom="mois" libelle="Mois" type="month" defaut={moisDe(auj)} /><Champ nom="montant" libelle="Consommation Azure facturée" type="nombre" unite="€" /></div>
        <p className="aide">Un montant déjà connu pour ce mois sera remplacé.</p>
      </Formulaire>
    </Dialogue>
  );
}

export function FormAction({ id, projetId, service }: { id?: string; projetId?: string; service?: Service }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre(), a = d.actions.find((x) => x.id === id);
  const nom = new Map(d.clients.map((c) => [c.id, c.nom]));
  const enregistrer = async (l: Lecteur) => {
    const titre = l.requis('titre', "Décrivez l'action."), date = lireJour(l, 'date', 'Choisissez une date.'), s = SERVICES.find(([x]) => x === l.texte('service'))?.[0] ?? 'commerce';
    if (!bon(l) || !date) return false;
    const r = responsable(d, l.texte('responsable'), s), m: Modification[] = r.nouveau ? [poser('revendeurs', r.revendeur)] : [];
    const faite = l.texte('faite') === 'oui';
    m.push(poser('actions', { id: a?.id ?? nouvelId(), revendeurId: d.revendeur.id, projetId: l.texte('projet') || undefined, service: s, titre, date, responsableId: r.id, resultat: l.texte('resultat'), statut: faite ? 'faite' : 'ouverte', faiteLe: faite ? (a?.faiteLe ?? auj) : undefined }));
    const ok = await modifier(m);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre={a ? 'Action' : 'Nouvelle action'}>
      <Formulaire bouton="Enregistrer" valider={enregistrer} pied={a && <Supprimer quoi="cette action" agir={() => { void modifier([retirer('actions', a.id)]).then((ok) => { if (ok) fermer(); }); }} />}>
        {a && <label className="case"><input type="checkbox" name="faite" value="oui" defaultChecked={a.statut === 'faite'} /><strong>C'est fait</strong></label>}
        <Champ nom="titre" libelle="Action" defaut={a?.titre} />
        <div className="duo">
          <Champ nom="date" libelle="Date" type="date" defaut={a?.date ?? plusJours(auj, 7)} />
          <Champ nom="responsable" libelle="Responsable" liste={d.revendeur.equipe.map((e) => e.nom)} defaut={d.revendeur.equipe.find((e) => e.id === a?.responsableId)?.nom} />
          <Champ nom="service" libelle="Service" defaut={a?.service ?? service ?? 'commerce'} options={SERVICES} />
          <Champ nom="projet" libelle="Projet" defaut={a?.projetId ?? projetId ?? ''} options={[['', 'Aucun projet'], ...d.projets.filter((p) => p.statut !== 'perdu' || p.id === a?.projetId).map((p) => [p.id, `${nom.get(p.clientId) ?? ''}, ${enPhrase(nomOffre(p.offre))}`] as const)]} />
        </div>
        <Champ nom="resultat" libelle="Résultat attendu" defaut={a?.resultat} />
      </Formulaire>
    </Dialogue>
  );
}

const TYPES = [['certification', 'Certification'], ['incentive', 'Incentive Microsoft'], ['projet', 'Autre']] as const;
export function FormEcheance({ id }: { id?: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), e = d.echeances.find((x) => x.id === id);
  const [type, setType] = useState<string>(e?.type ?? 'certification'), [transaction, setTransaction] = useState('');
  const calcul = type === 'incentive' && !e, periode = calcul && estJour(transaction) ? fenetreIncentive(transaction) : undefined;
  const valider = async (l: Lecteur) => {
    const titre = l.requis('titre', "Nommez l'échéance.");
    const date = calcul ? (lireJour(l, 'transaction', 'Choisissez la date de la transaction.'), periode?.fin) : lireJour(l, 'date', 'Choisissez une date.');
    if (!bon(l) || !date) return false;
    const ok = await modifier([poser('echeances', {
      id: e?.id ?? nouvelId(), revendeurId: d.revendeur.id, type: TYPES.find(([t]) => t === type)?.[0] ?? 'projet', titre, date, fait: l.texte('faite') === 'oui', aConfirmer: l.texte('confirmer') === 'oui' || calcul,
      note: periode ? `Gain attendu entre le ${fJour(periode.debut)} et le ${fJour(periode.fin)}, calculé depuis la transaction du ${fJour(transaction)}. À confirmer dans Partner Center.` : l.texte('note'),
    })]);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre={e ? 'Échéance' : 'Nouvelle échéance'}>
      <Formulaire bouton="Enregistrer" valider={valider} pied={e && <Supprimer quoi="cette échéance" agir={() => { void modifier([retirer('echeances', e.id)]).then((ok) => { if (ok) fermer(); }); }} />}>
        {e && <label className="case"><input type="checkbox" name="faite" value="oui" defaultChecked={e.fait} /><strong>C'est passé, ne plus l'afficher</strong></label>}
        <Champ nom="type" libelle="Type" options={TYPES} valeur={type} surChange={setType} />
        <Champ nom="titre" libelle="Nom" defaut={e?.titre} />
        {calcul ? <>
          <Champ nom="transaction" libelle="Date de la transaction" type="date" valeur={transaction} surChange={setTransaction} />
          {periode && <p><strong>Gain attendu entre le {fJour(periode.debut)} et le {fJour(periode.fin)}.</strong> Date à confirmer.</p>}
          <p className="aide">{REGLES.incentive.texte} Source : <a href={REGLES.incentive.lien} target="_blank" rel="noreferrer">{REGLES.incentive.source}</a>, consultée le {fJour(REGLES.incentive.consulteLe)}, {REGLES.incentive.statut}.</p>
        </> : <>
          <Champ nom="date" libelle="Date" type="date" defaut={e?.date} />
          <label className="case"><input type="checkbox" name="confirmer" value="oui" defaultChecked={e?.aConfirmer} />Date à confirmer</label>
          <Champ nom="note" libelle="Note" type="zone" defaut={e?.note} />
        </>}
      </Formulaire>
    </Dialogue>
  );
}

export function FormCampagne({ id }: { id?: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre(), c = d.campagnes.find((x) => x.id === id);
  const valider = async (l: Lecteur) => {
    const titre = l.requis('titre', 'Nommez la campagne.'), date = lireJour(l, 'date', 'Choisissez une date.'), cible = l.nombre('cible'), leads = l.nombre('leads'), rendezVous = l.nombre('rendezVous');
    if (!bon(l) || !date) return false;
    const ok = await modifier([poser('campagnes', { id: c?.id ?? nouvelId(), revendeurId: d.revendeur.id, titre, offre: l.texte('offre'), format: l.texte('format'), date, faite: l.texte('faite') === 'oui', note: l.texte('note'), cible, leads, rendezVous })]);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre={c ? 'Campagne' : 'Nouvelle campagne'}>
      <Formulaire bouton="Enregistrer" valider={valider} pied={c && <Supprimer quoi="cette campagne" agir={() => { void modifier([retirer('campagnes', c.id)]).then((ok) => { if (ok) fermer(); }); }} />}>
        {c && <label className="case"><input type="checkbox" name="faite" value="oui" defaultChecked={c.faite} /><strong>La campagne a eu lieu</strong></label>}
        <Champ nom="titre" libelle="Nom" defaut={c?.titre} />
        <div className="duo">
          <Champ nom="offre" libelle="Offre" defaut={c?.offre} options={[['', 'Non précisée'], ...OFFRES.map((o) => [o.id, o.nom] as const)]} />
          <Champ nom="format" libelle="Format" defaut={c?.format} options={[['', 'Non précisé'], ...FORMATS]} />
          <Champ nom="date" libelle="Date" type="date" defaut={c?.date ?? plusJours(auj, 30)} />
          <Champ nom="cible" libelle="Leads visés" type="nombre" defaut={c?.cible} />
        </div>
        <details open={!!c}><summary>Résultats et note</summary><div className="pile">
          <div className="duo"><Champ nom="leads" libelle="Leads obtenus" type="nombre" defaut={c?.leads} aide="Ajoutés à votre total de l'année." /><Champ nom="rendezVous" libelle="Rendez-vous obtenus" type="nombre" defaut={c?.rendezVous} /></div>
          <Champ nom="note" libelle="Note" type="zone" defaut={c?.note} /></div></details>
      </Formulaire>
    </Dialogue>
  );
}

export function FormAchat() {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre();
  const valider = async (l: Lecteur) => {
    const mois = lireMois(l.requis('mois', 'Indiquez le mois.')), achat = l.nombre('achat'), vente = l.nombre('vente'), grossiste = l.texte('grossiste');
    if (!mois) l.erreurs.mois ??= 'Écrivez le mois sous la forme 2026-12.';
    if (achat === undefined && vente === undefined) l.erreurs.achat ??= 'Indiquez au moins un montant.';
    if (!bon(l) || !mois) return false;
    const id = `${d.revendeur.id}|${mois}|${grossiste}`, avant = d.achatsVentes.find((x) => x.id === id);
    const ok = await modifier([poser('achatsVentes', { id, revendeurId: d.revendeur.id, mois, grossiste, achat: chiffre(achat, avant?.achat, auj) ?? avant?.achat, vente: chiffre(vente, avant?.vente, auj) ?? avant?.vente })]);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre="Achat et vente du mois">
      <Formulaire bouton="Enregistrer" valider={valider}>
        <div className="duo"><Champ nom="mois" libelle="Mois" type="month" defaut={moisDe(auj)} /><Champ nom="grossiste" libelle="Grossiste" options={GROSSISTES.map((g) => [g, g] as const)} /></div>
        <div className="duo"><Champ nom="achat" libelle="Montant acheté" type="nombre" unite="€" /><Champ nom="vente" libelle="Montant vendu" type="nombre" unite="€" /></div>
        <p className="aide">Un montant déjà connu pour ce mois et ce grossiste sera remplacé.</p>
      </Formulaire>
    </Dialogue>
  );
}

export function FormObjectifs() {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), o = d.revendeur.objectifs, h = hypotheses(reponses(d).valeurs), e = h && entonnoir(h);
  const parClients = revenu(d).source === 'clients', acr = d.revendeur.diagnostic.acr;
  const valider = async (l: Lecteur) => {
    const n = (k: string) => l.nombre(k), conso = parClients ? undefined : n('acr');
    const objectifs = { revenu: n('revenu'), echeance: lireJour(l, 'echeance'), signatures: n('signatures'), leads: n('leads'), leadsObtenus: n('leadsObtenus'), livraisons: n('livraisons') };
    if (objectifs.revenu === 0) l.erreurs.revenu = 'Indiquez un objectif supérieur à zéro.';
    if (!bon(l)) return false;
    const diagnostic = { ...d.revendeur.diagnostic };
    if (!parClients) { if (conso === undefined) delete diagnostic.acr; else diagnostic.acr = conso; }
    const ok = await modifier([poser('revendeurs', { ...d.revendeur, objectifs, diagnostic })]);
    if (ok) fermer();
    return ok;
  };
  const propose = (v?: number) => (v === undefined ? undefined : `Proposition tirée du diagnostic : ${v}.`);
  return (
    <Dialogue titre="Revenu et objectifs">
      <Formulaire bouton="Enregistrer" valider={valider}>
        {parClients
          ? <p className="aide">Votre consommation Azure est calculée depuis vos clients. Elle se modifie sur la fiche de chaque client ou par un import.</p>
          : <Champ nom="acr" libelle="Consommation Azure facturée à vos clients ce mois-ci" type="nombre" unite="€ / mois" defaut={typeof acr === 'number' ? acr : undefined} aide="Écrivez 0 si vous n'avez pas encore de client Azure. Les contrats managés s'ajoutent sur chaque fiche client." />}
        <Champ nom="revenu" libelle="Revenu Azure mensuel visé" type="nombre" unite="€ / mois" defaut={o.revenu} aide="Consommation Azure et contrats managés réunis." />
        <Champ nom="echeance" libelle="À atteindre avant le" type="date" defaut={o.echeance} />
        <details><summary>Objectifs commerce, marketing et technique</summary>
          <div className="duo">
            <Champ nom="signatures" libelle="Projets à signer sur l'année" type="nombre" defaut={o.signatures} aide={propose(e?.signatures)} />
            <Champ nom="livraisons" libelle="Projets à livrer sur l'année" type="nombre" defaut={o.livraisons} aide={propose(e?.signatures)} />
            <Champ nom="leads" libelle="Leads à obtenir sur l'année" type="nombre" defaut={o.leads} aide={propose(e?.leads)} />
            <Champ nom="leadsObtenus" libelle="Leads obtenus hors campagne" type="nombre" defaut={o.leadsObtenus} aide="Les leads d'une campagne se notent sur la campagne, et s'ajoutent à ce nombre." />
          </div>
        </details>
      </Formulaire>
    </Dialogue>
  );
}

export function FormRevendeur() {
  const { modifier, regler, auj, donnees } = useMagasin(), { fermer } = useFenetre();
  const valider = async (l: Lecteur) => {
    const nom = l.requis('nom', 'Indiquez le nom du revendeur.');
    if (donnees.revendeurs.some((r) => memeNom(r.nom, nom))) l.erreurs.nom = 'Ce revendeur existe déjà.';
    if (!bon(l)) return false;
    const r = nouveauRevendeur(nom, auj), ok = await modifier([poser('revendeurs', r)]);
    if (ok) { regler({ revendeurId: r.id, modeRdv: false }); fermer(); aller('accueil'); }
    return ok;
  };
  return <Dialogue titre="Nouveau revendeur"><Formulaire bouton="Créer" valider={valider}><Champ nom="nom" libelle="Nom du revendeur" /></Formulaire></Dialogue>;
}
export const nouveauRevendeur = (nom: string, auj: string): Revendeur => ({ id: nouvelId(), nom, fictif: false, creeLe: auj, diagnostic: {}, objectifs: {}, equipe: [], voirMarges: false });

export function FormAvancer({ id }: { id: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre();
  const p = d.projets.find((x) => x.id === id), c = d.clients.find((x) => x.id === p?.clientId);
  if (!p || !c) return null;
  const manque = pointsManquants(p), ph = defPhase(p.phase), fin = p.phase === 'après-vente';
  const valider = async (l: Lecteur) => {
    const raison = manque.length ? l.requis('raison', 'Indiquez la raison pour passer outre.') : '';
    if (!bon(l)) return false;
    const ok = await modifier(avancer(p, c, auj, nouvelId, raison));
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre={ph.avancer}>
      <Formulaire bouton={manque.length ? 'Passer outre' : ph.avancer} valider={valider}>
        {manque.length > 0 && <><div><p><strong>Il manque {manque.length === 1 ? 'un point obligatoire' : `${manque.length} points obligatoires`} :</strong></p><ul>{manque.map((m) => <li key={m}>{m}</li>)}</ul></div>
          <Champ nom="raison" libelle="Pourquoi avancer quand même ?" type="zone" /></>}
        {fin && <p>{p.contrat ? `${fEuros(p.contrat.valeur)} par mois s'ajoutent au contrat de ${c.nom}. ` : 'Aucun contrat managé n’est chiffré : le revenu ne changera pas. '}La consommation Azure sera comptée avec vos prochains relevés. Trois rendez-vous sont planifiés : revue des coûts à 30 jours, revue trimestrielle et vente suivante.</p>}
        {!fin && !manque.length && <p>Tous les points obligatoires sont validés.</p>}
      </Formulaire>
    </Dialogue>
  );
}

const MOTIFS = ['Prix', 'Projet reporté ou annulé', 'Concurrent choisi', 'Solution sur site conservée', 'Plus de contact', 'Autre'];
export function FormPerdre({ id }: { id: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre(), p = d.projets.find((x) => x.id === id);
  if (!p) return null;
  const valider = async (l: Lecteur) => {
    const motif = l.requis('motif', 'Choisissez un motif.'), detail = l.texte('detail');
    if (!bon(l)) return false;
    const ok = await modifier([poser('projets', { ...p, statut: 'perdu', motifPerte: detail ? `${motif} : ${detail}` : motif, passages: [...p.passages, { vers: 'Perdu', le: auj, raison: motif }] })]);
    if (ok) { fermer(); aller('projets'); }
    return ok;
  };
  return (
    <Dialogue titre="Projet perdu"><Formulaire bouton="Classer comme perdu" valider={valider}>
      <Champ nom="motif" libelle="Motif" options={[['', 'Choisir'], ...MOTIFS.map((m) => [m, m] as const)]} /><Champ nom="detail" libelle="Précision (facultatif)" />
    </Formulaire></Dialogue>
  );
}
