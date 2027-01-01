import type { Depot } from './depot';
import { creerDepotIndexedDB } from './depotIndexedDB';

/** Le seul endroit à changer pour brancher un serveur au lot 5. */
export const ouvrirDepot = (): Promise<Depot> => creerDepotIndexedDB();
