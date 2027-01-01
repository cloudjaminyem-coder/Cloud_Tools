import { createContext, useContext } from 'react';

export type Fenetre =
  | { type: 'ajouter' | 'recherche' | 'objectifs' | 'revendeur' }
  | { type: 'projet' | 'client' | 'echeance'; id?: string }
  | { type: 'action'; id?: string; projetId?: string; service?: 'direction' | 'commerce' | 'marketing' | 'technique' }
  | { type: 'achat' }
  | { type: 'avancer' | 'perdre'; id: string }
  | { type: 'consommation'; clientId: string };

export const ContexteFenetre = createContext<{ ouvrir: (f: Fenetre) => void; fermer: () => void }>({ ouvrir: () => undefined, fermer: () => undefined });
export const useFenetre = () => useContext(ContexteFenetre);
