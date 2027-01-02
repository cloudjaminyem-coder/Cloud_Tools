import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { jourLocal } from '../calculs/dates';
import { ouvrirDepot } from '../donnees';
import { appliquerEnMemoire, type Depot, type Modification } from '../donnees/depot';
import { donneesVides, dossierDe, reglagesInitiaux, type Donnees, type Dossier, type Reglages } from '../donnees/modele';

export type Etat = 'chargement' | 'prêt' | 'enregistrement' | 'enregistré' | 'erreur' | 'illisible';
interface Magasin {
  etat: Etat; erreur: string; donnees: Donnees; reglages: Reglages; dossier: Dossier | undefined; auj: string;
  /**
   * Enregistre, puis affiche. Rend vrai quand tout est enregistré sur l'appareil.
   * `aussitot` affiche sans attendre : réservé aux cases et réponses, où deux gestes peuvent se suivre de près.
   */
  modifier(m: Modification[], aussitot?: boolean): Promise<boolean>;
  regler(r: Partial<Reglages>): void;
  remplacerTout(d: Donnees, r?: Partial<Reglages>): Promise<boolean>;
  brut(): Promise<unknown>;
  effacerErreur(): void;
}
const Contexte = createContext<Magasin | null>(null);
export const nouvelId = (): string => crypto.randomUUID();

export function FournisseurMagasin({ children }: { children: ReactNode }) {
  const depot = useRef<Depot | null>(null);
  const [etat, setEtat] = useState<Etat>('chargement');
  const [erreur, setErreur] = useState('');
  const [donnees, setDonnees] = useState(donneesVides);
  const [reglages, setReglages] = useState(reglagesInitiaux);
  const [auj, setAuj] = useState(() => jourLocal(new Date()));
  const courantes = useRef(donnees), reglagesCourants = useRef(reglages), enCours = useRef(0);

  const poserDonnees = useCallback((d: Donnees) => { courantes.current = d; setDonnees(d); }, []);
  const poserReglages = useCallback((r: Reglages) => { reglagesCourants.current = r; setReglages(r); }, []);
  const relire = useCallback(async () => {
    if (!depot.current) return;
    const r = await depot.current.charger();
    poserDonnees(r.donnees);
    return r;
  }, [poserDonnees]);

  useEffect(() => {
    let arreter: (() => void) | undefined, actif = true;
    (async () => {
      depot.current = await ouvrirDepot();
      const r = await relire();
      if (!actif || !r) return;
      poserReglages(r.reglages);
      setEtat('prêt');
      arreter = depot.current.ecouter(() => { void relire().catch(() => undefined); });
    })().catch((e: unknown) => { if (actif) { setErreur(e instanceof Error ? e.message : 'Erreur inconnue.'); setEtat('illisible'); } });
    // Une application installée peut rester ouverte plusieurs jours.
    const jour = () => { setAuj(jourLocal(new Date())); };
    document.addEventListener('visibilitychange', jour);
    return () => { actif = false; arreter?.(); document.removeEventListener('visibilitychange', jour); };
  }, [relire, poserReglages]);

  const regler = useCallback((r: Partial<Reglages>) => {
    const suite = { ...reglagesCourants.current, ...r };
    poserReglages(suite);
    depot.current?.enregistrerReglages(suite).catch(() => { setErreur("Ce réglage n'a pas pu être enregistré."); setEtat('erreur'); });
  }, [poserReglages]);

  // Fermer pendant une écriture ferait perdre la saisie : le navigateur demande confirmation.
  useEffect(() => {
    const retenir = (e: BeforeUnloadEvent) => { if (enCours.current > 0) e.preventDefault(); };
    window.addEventListener('beforeunload', retenir);
    return () => { window.removeEventListener('beforeunload', retenir); };
  }, []);

  const executer = useCallback(async (suite: () => Donnees, ecrire: (d: Depot) => Promise<void>, aussitot = false) => {
    if (!depot.current) return false;
    if (aussitot) poserDonnees(suite());
    setEtat('enregistrement'); enCours.current += 1;
    try {
      await ecrire(depot.current);
      if (!aussitot) poserDonnees(suite());
      // Deux modifications rapprochées : « Enregistré » attend la dernière.
      if (enCours.current === 1) setEtat('enregistré');
      setErreur('');
      if (!reglagesCourants.current.modifieDepuis) regler({ modifieDepuis: jourLocal(new Date()) });
      return true;
    } catch {
      // L'écran ne doit jamais montrer comme acquis ce qui n'est pas enregistré.
      await relire().catch(() => undefined);
      setErreur("L'enregistrement a échoué. L'espace de l'appareil est peut-être plein. Votre dernière modification n'est pas gardée."); setEtat('erreur');
      return false;
    } finally { enCours.current -= 1; }
  }, [poserDonnees, regler, relire]);

  const modifier = useCallback((m: Modification[], aussitot?: boolean) => executer(() => appliquerEnMemoire(courantes.current, m), (d) => d.appliquer(m), aussitot), [executer]);
  const remplacerTout = useCallback(async (d: Donnees, r: Partial<Reglages> = {}) => {
    const ok = await executer(() => d, (x) => x.remplacerTout(d));
    if (ok) { regler({ modifieDepuis: undefined, revendeurId: d.revendeurs[0]?.id, ...r }); setEtat('enregistré'); }
    return ok;
  }, [executer, regler]);

  useEffect(() => {
    if (etat !== 'enregistré') return;
    const t = setTimeout(() => { setEtat('prêt'); }, 2500);
    return () => { clearTimeout(t); };
  }, [etat, donnees]);

  const dossier = useMemo(() => dossierDe(donnees, reglages.revendeurId) ?? dossierDe(donnees, donnees.revendeurs[0]?.id), [donnees, reglages.revendeurId]);
  const valeur = useMemo<Magasin>(() => ({
    etat, erreur, donnees, reglages, dossier, auj, modifier, regler, remplacerTout,
    brut: async () => depot.current?.brut(), effacerErreur: () => { setErreur(''); setEtat('prêt'); },
  }), [etat, erreur, donnees, reglages, dossier, auj, modifier, regler, remplacerTout]);
  return <Contexte value={valeur}>{children}</Contexte>;
}

export function useMagasin(): Magasin {
  const m = useContext(Contexte);
  if (!m) throw new Error('Magasin absent');
  return m;
}
/** À utiliser dans les écrans, affichés seulement quand un revendeur existe. */
export function useDossier(): Dossier {
  const { dossier } = useMagasin();
  if (!dossier) throw new Error('Aucun revendeur ouvert');
  return dossier;
}
