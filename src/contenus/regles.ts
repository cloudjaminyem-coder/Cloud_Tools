export interface Regle { texte: string; source: string; lien: string; consulteLe: string; statut: 'vérifié' | 'à confirmer' }

export const INCENTIVE = { joursMin: 45, joursMax: 55, seuilUsd: 200 } as const;

/** Le 1er janvier 2027, les pages officielles ont été lues par un moteur de recherche, pas ouvertes directement : elles restent à confirmer. */
export const REGLES: Record<'incentive' | 'examens' | 'windows2016' | 'sql2016' | 'prospection', Regle> = {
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
  windows2016: {
    texte: "Le support de Windows Server 2016 s'arrête le 12 janvier 2027. Des correctifs de sécurité payants restent possibles jusqu'en janvier 2030.",
    source: 'Microsoft, fin de support de Windows Server 2016', lien: 'https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016',
    consulteLe: '2027-01-02', statut: 'à confirmer',
  },
  sql2016: {
    texte: "Le support de SQL Server 2016 s'est terminé en juillet 2026. Des correctifs de sécurité payants restent possibles jusqu'en juillet 2029.",
    source: 'Microsoft, cycle de vie de SQL Server 2016', lien: 'https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2016',
    consulteLe: '2027-01-02', statut: 'à confirmer',
  },
  prospection: {
    texte: "Un professionnel peut recevoir un e-mail de prospection sans accord préalable si le sujet concerne son métier, s'il a été informé de cet usage de son adresse, et s'il peut refuser simplement, dans chaque message.",
    source: 'CNIL, prospection par courrier électronique', lien: 'https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel',
    consulteLe: '2027-01-02', statut: 'à confirmer',
  },
};
