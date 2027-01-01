export interface Regle { texte: string; source: string; lien: string; consulteLe: string; statut: 'vérifié' | 'à confirmer' }

export const INCENTIVE = { joursMin: 45, joursMax: 55, seuilUsd: 200 } as const;

/** Le 1er janvier 2027, les pages officielles ont été lues par un moteur de recherche, pas ouvertes directement : elles restent à confirmer. */
export const REGLES: Record<'incentive' | 'examens', Regle> = {
  incentive: {
    texte: `Un gain apparaît 45 à 55 jours après la transaction. Il est payé au cycle suivant, à partir de 200 USD cumulés.`,
    source: 'Microsoft Learn, questions fréquentes sur les paiements', lien: 'https://learn.microsoft.com/en-us/partner-center/troubleshoot-payments-faq',
    consulteLe: '2027-01-01', statut: 'à confirmer',
  },
  examens: {
    texte: "Vérifiez qu'un examen est toujours proposé avant d'engager une formation.",
    source: 'Microsoft Learn, examens retirés', lien: 'https://learn.microsoft.com/en-us/credentials/retired-certification-exams',
    consulteLe: '2027-01-01', statut: 'à confirmer',
  },
};
