import type { PrixAzure } from '../calculs/prixAzure';
import releve from './prix/france-centre.json';

/** Dernier relevé des prix publics, écrit par `npm run prix`. Ne pas le modifier à la main. */
export const PRIX = releve as PrixAzure;
export const CALCULATEUR = 'https://azure.microsoft.com/fr-fr/pricing/calculator/';
/** Au-delà, les prix affichés sont signalés comme anciens. */
export const PRIX_ANCIENS_JOURS = 60;
