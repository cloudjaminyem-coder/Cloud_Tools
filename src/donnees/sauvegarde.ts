import { DonneesIllisibles, lireInstantane } from './migrations';
import { VERSION, type Donnees } from './modele';

const FORMAT = 'plan-azure-revendeurs';

export const ecrireSauvegarde = (donnees: Donnees, le: string): string => JSON.stringify({ format: FORMAT, version: VERSION, le, donnees }, null, 1);

export function lireSauvegarde(contenu: string): { donnees: Donnees; le: string } {
  let brut: unknown;
  try { brut = JSON.parse(contenu); } catch { throw new DonneesIllisibles("Ce fichier n'est pas une sauvegarde de l'application."); }
  if (typeof brut !== 'object' || brut === null || !('format' in brut) || brut.format !== FORMAT || !('version' in brut) || !('donnees' in brut))
    throw new DonneesIllisibles("Ce fichier n'est pas une sauvegarde de l'application.");
  const le = 'le' in brut && typeof brut.le === 'string' ? brut.le : '';
  return { donnees: lireInstantane({ version: Number(brut.version), donnees: brut.donnees }), le };
}
