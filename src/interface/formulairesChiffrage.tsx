import { useState } from 'react';
import { TYPES_CONSTAT } from '../calculs/audit';
import { fNombre } from '../calculs/format';
import { HEURES_MOIS } from '../calculs/prixAzure';
import { GROSSISTES } from '../contenus/grossistes';
import { enPhrase, nomOffre } from '../contenus/offres';
import { PRIX } from '../contenus/prix';
import { poser, type Modification } from '../donnees/depot';
import type { Audit, Constat, Estimation, Serveur } from '../donnees/modele';
import { nouvelId, useDossier, useMagasin } from '../etat/Magasin';
import { Champ, Dialogue, Formulaire, Supprimer, type Lecteur } from './base';
import { useFenetre } from './fenetre';
import { aller } from './navigation';

const bon = (l: Lecteur) => Object.keys(l.erreurs).length === 0;
const positif = (l: Lecteur, nom: string, message: string, max?: number) => {
  const v = l.nombre(nom, max);
  if (!v) l.erreurs[nom] ??= message;
  return v ?? 0;
};
const entier = (l: Lecteur, nom: string, message: string) => { const v = positif(l, nom, message, 1000); if (!Number.isInteger(v)) l.erreurs[nom] ??= 'Écrivez un nombre entier.'; return v; };

export function FormEstimation({ id, projetId }: { id?: string; projetId?: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer } = useFenetre(), e = d.estimations.find((x) => x.id === id);
  const nomProjet = (pid?: string) => { const p = d.projets.find((x) => x.id === pid); return p ? `${d.clients.find((c) => c.id === p.clientId)?.nom ?? ''} : ${enPhrase(nomOffre(p.offre))}` : ''; };
  const valider = async (l: Lecteur) => {
    const nom = l.requis('nom', "Donnez un nom à l'estimation.");
    if (!bon(l)) return false;
    const neuve: Estimation = {
      id: nouvelId(), revendeurId: d.revendeur.id, nom, creeLe: auj, serveurs: [], licenceWindows: false, licenceSql: false, sauvegarde: { active: true },
      reseau: { sortie: 100, ip: 1, vpn: true, pareFeu: false, bastion: false }, securite: { defender: 'p2', journaux: 5 }, majoration: 0, grossiste: '', version: 'recommandée',
    };
    const objet: Estimation = { ...(e ?? neuve), nom, projetId: l.texte('projet') || undefined }, ok = await modifier([poser('estimations', objet)]);
    if (ok) { fermer(); aller('estimation', objet.id); }
    return ok;
  };
  const choix = d.projets.filter((p) => p.statut === 'ouvert' || p.id === e?.projetId);
  return (
    <Dialogue titre={e ? "Modifier l'estimation" : 'Nouvelle estimation'}>
      <Formulaire bouton={e ? 'Enregistrer' : 'Créer puis ajouter les serveurs'} valider={valider}>
        <Champ nom="nom" libelle="Nom de l'estimation" defaut={e?.nom ?? nomProjet(projetId)} exemple="Migration de trois serveurs" />
        <Champ nom="projet" libelle="Projet lié (facultatif)" defaut={e?.projetId ?? projetId ?? ''} options={[['', 'Aucun pour le moment'], ...choix.map((p) => [p.id, nomProjet(p.id)] as const)]} aide="Le montant pourra être reporté dans ce projet." />
      </Formulaire>
    </Dialogue>
  );
}

export function FormServeur({ estimationId, id }: { estimationId: string; id?: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), e = d.estimations.find((x) => x.id === estimationId), s = e?.serveurs.find((x) => x.id === id);
  if (!e) return null;
  const enregistrer = async (serveurs: Serveur[]) => { const ok = await modifier([poser('estimations', { ...e, serveurs })]); if (ok) fermer(); return ok; };
  const valider = async (l: Lecteur) => {
    const nom = l.requis('nom', 'Donnez un nom au serveur.'), nombre = entier(l, 'nombre', 'Indiquez au moins un serveur.');
    const vcpu = positif(l, 'vcpu', 'Indiquez le nombre de processeurs.', 1000), memoire = positif(l, 'memoire', 'Indiquez la mémoire en Go.', 10_000), disqueSysteme = positif(l, 'systemeGo', 'Indiquez la taille du disque.', 32_767);
    const donnees = l.nombre('donneesGo', 32_767), heures = l.nombre('heures', HEURES_MOIS);
    if (heures === undefined) l.erreurs.heures ??= 'Indiquez les heures, 730 pour une machine toujours allumée.';
    if (!bon(l) || heures === undefined) return false;
    const objet: Serveur = {
      id: s?.id ?? nouvelId(), nom, nombre, vcpu, memoire, disqueSysteme, disqueDonnees: donnees || undefined, heures, environnement: l.texte('environnement') === 'test' ? 'test' : 'production',
      systeme: l.texte('systeme') === 'linux' ? 'linux' : 'windows', sql: l.texte('sql') === 'oui', charge: l.texte('charge') === 'légère' ? 'légère' : 'soutenue',
      usage: l.texte('usage') === 'évolutif' ? 'évolutif' : l.texte('usage') === 'incertain' ? 'incertain' : 'stable', taille: l.texte('taille') || undefined,
    };
    return enregistrer(s ? e.serveurs.map((x) => (x.id === s.id ? objet : x)) : [...e.serveurs, objet]);
  };
  return (
    <Dialogue titre={s ? 'Modifier le serveur' : 'Ajouter un serveur'}>
      <Formulaire bouton={s ? 'Enregistrer' : 'Ajouter ce serveur'} valider={valider} pied={s && <Supprimer quoi="ce serveur" agir={() => { void enregistrer(e.serveurs.filter((x) => x.id !== s.id)); }} />}>
        <div className="duo"><Champ nom="nom" libelle="Rôle du serveur" defaut={s?.nom} exemple="Fichiers" /><Champ nom="nombre" libelle="Nombre identique" type="nombre" defaut={s?.nombre ?? 1} /></div>
        <div className="duo"><Champ nom="vcpu" libelle="Processeurs (vCPU)" type="nombre" defaut={s?.vcpu ?? 2} /><Champ nom="memoire" libelle="Mémoire" type="nombre" unite="Go" defaut={s?.memoire ?? 8} /></div>
        <div className="duo"><Champ nom="systemeGo" libelle="Disque système" type="nombre" unite="Go" defaut={s?.disqueSysteme ?? 128} /><Champ nom="donneesGo" libelle="Disque de données (facultatif)" type="nombre" unite="Go" defaut={s?.disqueDonnees} /></div>
        <div className="duo"><Champ nom="systeme" libelle="Système" defaut={s?.systeme ?? 'windows'} options={[['windows', 'Windows Server'], ['linux', 'Linux']]} /><Champ nom="sql" libelle="SQL Server Standard" defaut={s?.sql ? 'oui' : 'non'} options={[['non', 'Non'], ['oui', 'Oui']]} /></div>
        <div className="duo"><Champ nom="environnement" libelle="Environnement" defaut={s?.environnement ?? 'production'} options={[['production', 'Production'], ['test', 'Test']]} /><Champ nom="heures" libelle="Heures allumées" type="nombre" unite="h / mois" defaut={s?.heures ?? HEURES_MOIS} aide="730 : jour et nuit. 217 : dix heures par jour, cinq jours sur sept." /></div>
        <Champ nom="charge" libelle="Travail du processeur" defaut={s?.charge ?? 'soutenue'} options={[['soutenue', 'Régulier ou soutenu, ou inconnu'], ['légère', 'Léger, avec des pointes courtes']]} aide="Un usage mesuré vaut mieux que la taille du serveur actuel." />
        <Champ nom="usage" libelle="Dans les trois ans, cette machine" defaut={s?.usage ?? 'stable'} options={[['stable', 'Reste la même : réservation'], ['évolutif', "Peut changer : plan d'économies"], ['incertain', "À observer 30 jours : pas d'engagement"]]} />
        <details open={!!s?.taille}><summary>Imposer une taille Azure (facultatif)</summary><Champ nom="taille" libelle="Taille" defaut={s?.taille ?? ''} options={[['', 'Choisie selon processeurs et mémoire'], ...PRIX.tailles.map((t) => [t.nom, `${t.nom}, ${t.vcpu} vCPU, ${fNombre(t.memoire)} Go`] as const)]} aide="Utile pour comparer avec un devis existant." /></details>
      </Formulaire>
    </Dialogue>
  );
}

export function FormOptions({ id }: { id: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), e = d.estimations.find((x) => x.id === id);
  if (!e) return null;
  const ouiNon = [['oui', 'Oui'], ['non', 'Non']] as const, on = (b: boolean) => (b ? 'oui' : 'non');
  const valider = async (l: Lecteur) => {
    const sortie = l.nombre('sortie') ?? 0, ip = l.nombre('ip', 1000) ?? 0, volume = l.nombre('volume'), journaux = l.nombre('journaux', 10_000) ?? 0, oui = (n: string) => l.texte(n) === 'oui', def = l.texte('defender');
    if (!Number.isInteger(ip)) l.erreurs.ip ??= 'Écrivez un nombre entier.';
    if (!bon(l)) return false;
    const ok = await modifier([poser('estimations', {
      ...e, licenceWindows: oui('windows'), licenceSql: oui('licenceSql'), sauvegarde: { active: oui('sauvegarde'), volume }, reseau: { sortie, ip, vpn: oui('vpn'), pareFeu: oui('pareFeu'), bastion: oui('bastion') },
      securite: { defender: def === 'p1' || def === 'p2' ? def : 'aucun', journaux },
    })]);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre="Réseau, sauvegarde et licences">
      <Formulaire bouton="Enregistrer" valider={valider}>
        <h3>Licences déjà détenues par le client</h3>
        <div className="duo"><Champ nom="windows" libelle="Windows Server" defaut={on(e.licenceWindows)} options={ouiNon} /><Champ nom="licenceSql" libelle="SQL Server" defaut={on(e.licenceSql)} options={ouiNon} /></div>
        <p className="aide">Répondez « Oui » seulement si elles sont couvertes par Software Assurance ou par un abonnement.</p>
        <h3>Sauvegarde</h3>
        <div className="duo"><Champ nom="sauvegarde" libelle="Azure Backup" defaut={on(e.sauvegarde.active)} options={ouiNon} /><Champ nom="volume" libelle="Volume stocké (facultatif)" type="nombre" unite="Go" defaut={e.sauvegarde.volume} aide="Vide : calculé à partir des disques." /></div>
        <h3>Réseau</h3>
        <div className="duo"><Champ nom="sortie" libelle="Trafic sortant" type="nombre" unite="Go / mois" defaut={e.reseau.sortie} /><Champ nom="ip" libelle="Adresses IP publiques" type="nombre" defaut={e.reseau.ip} /></div>
        <div className="duo"><Champ nom="vpn" libelle="Passerelle VPN vers le site" defaut={on(e.reseau.vpn)} options={ouiNon} /><Champ nom="pareFeu" libelle="Azure Firewall Basic" defaut={on(e.reseau.pareFeu)} options={ouiNon} /></div>
        <Champ nom="bastion" libelle="Azure Bastion, pour administrer sans ouvrir de port" defaut={on(e.reseau.bastion)} options={ouiNon} />
        <h3>Sécurité et supervision</h3>
        <div className="duo"><Champ nom="defender" libelle="Defender for Servers" defaut={e.securite.defender} options={[['aucun', 'Aucun'], ['p1', 'Plan 1'], ['p2', 'Plan 2']]} /><Champ nom="journaux" libelle="Journaux par serveur" type="nombre" unite="Go / mois" defaut={e.securite.journaux} /></div>
      </Formulaire>
    </Dialogue>
  );
}

/** Jamais ouvert en mode rendez-vous. */
export function FormTarif({ id }: { id: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), e = d.estimations.find((x) => x.id === id);
  const [grossiste, setGrossiste] = useState(e?.grossiste ?? ''), [remises, setRemises] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(d.revendeur.remises ?? {}).map(([g, v]) => [g, String(v).replace('.', ',')])));
  if (!e) return null;
  const valider = async (l: Lecteur) => {
    const majoration = l.nombre('majoration', 500) ?? 0, contrat = l.nombre('contrat'), remise = grossiste ? l.nombre('remise', 100) : undefined;
    if (!bon(l)) return false;
    const m: Modification[] = [poser('estimations', { ...e, majoration, contrat, grossiste })];
    if (grossiste && remise !== d.revendeur.remises?.[grossiste]) {
      const suite = Object.fromEntries(Object.entries(d.revendeur.remises ?? {}).filter(([g]) => g !== grossiste));
      m.push(poser('revendeurs', { ...d.revendeur, remises: remise === undefined ? suite : { ...suite, [grossiste]: remise } }));
    }
    const ok = await modifier(m);
    if (ok) fermer();
    return ok;
  };
  return (
    <Dialogue titre="Prix client et marge">
      <Formulaire bouton="Enregistrer" valider={valider}>
        <div className="duo"><Champ nom="majoration" libelle="Ajouté au prix public" type="nombre" unite="%" defaut={e.majoration} aide="0 : vous vendez Azure au prix public." /><Champ nom="contrat" libelle="Contrat managé proposé" type="nombre" unite="€ / mois" defaut={e.contrat} /></div>
        <Champ nom="grossiste" libelle="Grossiste" valeur={grossiste} surChange={setGrossiste} options={[['', 'Non précisé'], ...GROSSISTES.map((g) => [g, g] as const)]} />
        {grossiste && <Champ nom="remise" libelle={`Votre remise sur le prix public chez ${grossiste}`} type="nombre" unite="%" valeur={remises[grossiste] ?? ''} surChange={(v) => { setRemises({ ...remises, [grossiste]: v }); }} aide="Saisie une seule fois, reprise dans toutes vos estimations." />}
      </Formulaire>
    </Dialogue>
  );
}

export function FormAudit({ clientId }: { clientId?: string }) {
  const d = useDossier(), { modifier, auj } = useMagasin(), { fermer, ouvrir } = useFenetre();
  const valider = async (l: Lecteur) => {
    const client = l.requis('client', 'Choisissez un client.');
    if (!bon(l)) return false;
    const a: Audit = { id: nouvelId(), revendeurId: d.revendeur.id, clientId: client, le: auj, constats: [] }, ok = await modifier([poser('audits', a)]);
    if (ok) { fermer(); aller('audit', a.id); }
    return ok;
  };
  return (
    <Dialogue titre="Nouvel audit de coûts">
      {d.clients.length ? <Formulaire bouton="Commencer l'audit" valider={valider}><Champ nom="client" libelle="Client" defaut={clientId ?? ''} options={[['', 'Choisir un client'], ...d.clients.map((c) => [c.id, c.nom] as const)]} /></Formulaire>
        : <><p>Un audit porte sur un client. Créez-le d'abord.</p><div><button type="button" className="principal" onClick={() => { ouvrir({ type: 'client' }); }}>Nouveau client</button></div></>}
    </Dialogue>
  );
}

export function FormConstat({ auditId, id }: { auditId: string; id?: string }) {
  const d = useDossier(), { modifier } = useMagasin(), { fermer } = useFenetre(), a = d.audits.find((x) => x.id === auditId), c = a?.constats.find((x) => x.id === id);
  const [type, setType] = useState<Constat['type']>(c?.type ?? 'disque'), def = TYPES_CONSTAT.find((t) => t.id === type);
  if (!a) return null;
  const enregistrer = async (constats: Constat[]) => { const ok = await modifier([poser('audits', { ...a, constats })]); if (ok) fermer(); return ok; };
  const valider = async (l: Lecteur) => {
    const quantite = entier(l, 'quantite', 'Indiquez au moins un élément.'), economie = l.nombre('economie');
    const base: Constat = { id: c?.id ?? nouvelId(), type, ressource: l.texte('ressource'), quantite, economie, fait: c?.fait ?? false };
    if (type === 'disque') { base.disque = l.texte('disque') === 'standard' ? 'standard' : 'premium'; base.go = l.nombre('go', 32_767); }
    if (type === 'snapshot') base.go = l.nombre('go');
    if (type === 'machine') { base.tailleActuelle = l.texte('actuelle') || undefined; base.tailleVisee = l.texte('visee') || undefined; base.systeme = l.texte('systeme') === 'linux' ? 'linux' : 'windows'; }
    if (type === 'réservation') { base.cout = l.nombre('cout'); base.usage = l.nombre('usage', 100); }
    if (!bon(l)) return false;
    return enregistrer(c ? a.constats.map((x) => (x.id === c.id ? base : x)) : [...a.constats, base]);
  };
  const tailles = [['', 'Choisir'], ...PRIX.tailles.map((t) => [t.nom, `${t.nom}, ${t.vcpu} vCPU, ${fNombre(t.memoire)} Go`] as const)] as const;
  return (
    <Dialogue titre={c ? 'Modifier le constat' : 'Ajouter un constat'}>
      <Formulaire bouton="Enregistrer" valider={valider} pied={c && <Supprimer quoi="ce constat" agir={() => { void enregistrer(a.constats.filter((x) => x.id !== c.id)); }} />}>
        <Champ nom="type" libelle="Ce que vous avez trouvé" valeur={type} surChange={(v) => { setType(TYPES_CONSTAT.find((t) => t.id === v)?.id ?? 'disque'); }} options={TYPES_CONSTAT.map((t) => [t.id, t.nom] as const)} aide={`Où regarder : ${def?.ou ?? ''}`} />
        <div className="duo"><Champ nom="ressource" libelle="Nom de la ressource" defaut={c?.ressource} /><Champ nom="quantite" libelle="Nombre" type="nombre" defaut={c?.quantite ?? 1} /></div>
        {type === 'disque' && <div className="duo"><Champ nom="disque" libelle="Type de disque" defaut={c?.disque ?? 'premium'} options={[['premium', 'Premium SSD'], ['standard', 'Standard SSD']]} /><Champ nom="go" libelle="Taille de chaque disque" type="nombre" unite="Go" defaut={c?.go} /></div>}
        {type === 'snapshot' && <Champ nom="go" libelle="Volume de chaque copie" type="nombre" unite="Go" defaut={c?.go} />}
        {type === 'machine' && <><div className="duo"><Champ nom="actuelle" libelle="Taille actuelle" defaut={c?.tailleActuelle ?? ''} options={tailles} /><Champ nom="visee" libelle="Taille suffisante" defaut={c?.tailleVisee ?? ''} options={tailles} /></div><Champ nom="systeme" libelle="Système" defaut={c?.systeme ?? 'windows'} options={[['windows', 'Windows Server'], ['linux', 'Linux']]} /></>}
        {type === 'réservation' && <div className="duo"><Champ nom="cout" libelle="Coût mensuel de la réservation" type="nombre" unite="€" defaut={c?.cout} /><Champ nom="usage" libelle="Taux d'utilisation" type="nombre" unite="%" defaut={c?.usage} /></div>}
        <Champ nom="economie" libelle="Économie lue sur la facture (facultatif)" type="nombre" unite="€ / mois" defaut={c?.economie} aide="Montant total. S'il est vide, l'économie est estimée au prix public, sans engagement." />
      </Formulaire>
    </Dialogue>
  );
}
