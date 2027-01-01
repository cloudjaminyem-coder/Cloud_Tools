import type { Collection, Donnees, Reglages } from './modele';

export type Modification =
  | { [C in Collection]: { type: 'poser'; collection: C; objet: Donnees[C][number] } }[Collection]
  | { type: 'retirer'; collection: Collection; id: string };

/**
 * Seule porte d'entrée vers les données. Le lot 5 pourra fournir une autre
 * version, reliée à un serveur, sans changer les écrans.
 */
export interface Depot {
  charger(): Promise<{ donnees: Donnees; reglages: Reglages }>;
  /** Enregistre toutes les modifications, ou aucune. */
  appliquer(modifications: Modification[]): Promise<void>;
  remplacerTout(donnees: Donnees): Promise<void>;
  enregistrerReglages(reglages: Reglages): Promise<void>;
  /** Contenu brut, pour sauver les données même si elles sont illisibles. */
  brut(): Promise<unknown>;
  /** Prévient quand un autre onglet a modifié les données. */
  ecouter(rappel: () => void): () => void;
}

export function poser<C extends Collection>(collection: C, objet: Donnees[C][number]): Modification {
  return { type: 'poser', collection, objet } as Modification;
}
export const retirer = (collection: Collection, id: string): Modification => ({ type: 'retirer', collection, id });

/** Applique des modifications en mémoire, sans toucher à l'original. */
export function appliquerEnMemoire(donnees: Donnees, modifications: Modification[]): Donnees {
  const r: Record<Collection, { id: string }[]> = { ...donnees };
  for (const m of modifications) {
    const liste = r[m.collection];
    if (m.type === 'retirer') r[m.collection] = liste.filter((x) => x.id !== m.id);
    else {
      const i = liste.findIndex((x) => x.id === m.objet.id);
      r[m.collection] = i < 0 ? [...liste, m.objet] : liste.with(i, m.objet);
    }
  }
  return r as unknown as Donnees;
}
