import { useSyncExternalStore } from 'react';

const lire = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'accueil';
const ecouter = (f: () => void) => { addEventListener('hashchange', f); return () => { removeEventListener('hashchange', f); }; };
/** Adresse affichée, découpée : « projet/123 » devient ['projet', '123']. */
export function useAdresse(): string[] { return useSyncExternalStore(ecouter, lire).split('/'); }
export const lien = (...morceaux: string[]): string => `#/${morceaux.map(encodeURIComponent).join('/')}`;
export const aller = (...morceaux: string[]): void => { location.hash = lien(...morceaux); };
