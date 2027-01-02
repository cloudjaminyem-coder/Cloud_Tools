import { createContext, useContext } from 'react';

export type Fenetre =
  | { type: 'ajouter' | 'recherche' | 'objectifs' | 'revendeur' }
  | { type: 'projet'; id?: string; offre?: string }
  | { type: 'client' | 'echeance' | 'campagne'; id?: string }
  | { type: 'action'; id?: string; projetId?: string; service?: 'direction' | 'commerce' | 'marketing' | 'technique' }
  | { type: 'achat' }
  | { type: 'estimation'; id?: string; projetId?: string }
  | { type: 'serveur'; estimationId: string; id?: string }
  | { type: 'options' | 'tarif'; id: string }
  | { type: 'audit'; clientId?: string }
  | { type: 'constat'; auditId: string; id?: string }
  | { type: 'avancer' | 'perdre'; id: string }
  | { type: 'consommation'; clientId: string };

export const ContexteFenetre = createContext<{ ouvrir: (f: Fenetre) => void; fermer: () => void }>({ ouvrir: () => undefined, fermer: () => undefined });
export const useFenetre = () => useContext(ContexteFenetre);
