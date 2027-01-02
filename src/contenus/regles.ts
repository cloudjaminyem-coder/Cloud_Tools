export interface Regle { texte: string; source: string; lien: string; consulteLe: string; statut: 'vérifié' | 'à confirmer' }

export const INCENTIVE = { joursMin: 45, joursMax: 55, seuilUsd: 200 } as const;

/** « vérifié » : la page officielle a été ouverte à cette date et dit bien cela. */
export const REGLES: Record<'incentive' | 'examens' | 'windows2016' | 'sql2016' | 'prospection' | 'echange' | 'reservation' | 'planEconomies' | 'hybride' | 'premium' | 'score' | 'tauxIncentives', Regle> = {
  incentive: {
    texte: `Un gain apparaît 45 à 55 jours après la transaction. Il est payé au cycle suivant, à partir de 200 USD cumulés.`,
    source: 'Microsoft Learn, questions fréquentes sur les paiements', lien: 'https://learn.microsoft.com/en-us/partner-center/earnings/troubleshoot-payments-faq',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  examens: {
    texte: "Vérifiez qu'un examen est toujours proposé avant d'engager une formation.",
    source: 'Microsoft Learn, examens retirés', lien: 'https://learn.microsoft.com/en-us/credentials/support/retired-certification-exams',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  windows2016: {
    texte: "Le support de Windows Server 2016 s'arrête le 12 janvier 2027. Des correctifs de sécurité payants restent possibles jusqu'en janvier 2030.",
    source: 'Microsoft, fin de support de Windows Server 2016', lien: 'https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  sql2016: {
    texte: "Le support de SQL Server 2016 s'est terminé en juillet 2026. Des correctifs de sécurité payants restent possibles jusqu'en juillet 2029.",
    source: 'Microsoft, cycle de vie de SQL Server 2016', lien: 'https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2016',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  prospection: {
    texte: "Un professionnel peut recevoir un e-mail de prospection sans accord préalable si le sujet concerne son métier, s'il a été informé de cet usage de son adresse, et s'il peut refuser simplement, dans chaque message.",
    source: 'CNIL, prospection par courrier électronique', lien: 'https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel',
    consulteLe: '2027-01-02', statut: 'à confirmer',
  },
  reservation: {
    texte: "Une réservation convient à une machine allumée jour et nuit. Elle se paie en entier, même inutilisée : avec 40 % de remise, elle est rentable au-delà de 60 % du temps.",
    source: 'Microsoft Learn, réservations Azure', lien: 'https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/save-compute-costs-reservations',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  echange: {
    texte: "Une réservation de machine achetée après le 1er février 2027 ne peut plus être échangée. Le remboursement reste possible, jusqu'à 50 000 USD sur douze mois.",
    source: 'Microsoft Learn, échanges et remboursements de réservations', lien: 'https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/exchange-and-refund-azure-reservations',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  planEconomies: {
    texte: "Un plan d'économies engage sur une dépense horaire, pendant un ou trois ans. Il convient quand les machines peuvent changer. Il ne peut être ni annulé, ni remboursé.",
    source: "Microsoft Learn, plan d'économies Azure", lien: 'https://learn.microsoft.com/en-us/azure/cost-management-billing/savings-plan/savings-plan-overview',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  hybride: {
    texte: 'Azure Hybrid Benefit évite de payer deux fois Windows Server, si les licences sont couvertes par Software Assurance ou par un abonnement. Il faut au moins 8 licences de cœur par machine, même plus petite.',
    source: 'Microsoft Learn, Azure Hybrid Benefit', lien: 'https://learn.microsoft.com/en-us/windows-server/get-started/azure-hybrid-benefit',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  premium: {
    texte: 'Un disque Premium SSD a un coût mensuel fixe : ses transactions ne sont pas facturées, sauf bursting à la demande. Celles du Standard SSD le sont.',
    source: 'Microsoft Learn, types de disques managés', lien: 'https://learn.microsoft.com/en-us/azure/virtual-machines/disks-types',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  score: {
    texte: 'Une désignation demande 70 points sur 100, avec au moins un point dans chaque critère.',
    source: 'Microsoft Learn, désignations Solutions Partner', lien: 'https://learn.microsoft.com/en-us/partner-center/membership/partner-capability-score',
    consulteLe: '2027-01-02', statut: 'vérifié',
  },
  tauxIncentives: {
    texte: "Exercice Microsoft du 1er juillet 2026 au 30 juin 2027 : 3 % sur la consommation, et 7 % au moins sur la croissance. Taux lus dans le guide public d'un distributeur ; le guide officiel est réservé aux partenaires.",
    source: 'ITCloud, incentives CSP FY27', lien: 'https://www.itcloud.ca/en/microsoft-fy27-csp-incentives/',
    consulteLe: '2027-01-01', statut: 'à confirmer',
  },
};
