import type { Phase } from '../donnees/modele';

export interface DefPhase { id: Phase; nom: string; etapes: string; points: readonly (readonly [string, string])[]; avancer: string }

export const PHASES: readonly DefPhase[] = [
  {
    id: 'avant-vente', nom: 'Avant-vente', etapes: 'Qualifier, découvrir, auditer, estimer, chercher un financement.', avancer: 'Passer en vente',
    points: [['besoin', 'Besoin connu'], ['budget', 'Budget connu'], ['decideur', 'Décideur identifié'], ['date', 'Date de décision connue']],
  },
  {
    id: 'vente', nom: 'Vente', etapes: 'Présenter, proposer, traiter les objections, signer.', avancer: 'Passer en après-vente',
    points: [['devis', 'Devis signé'], ['perimetre', 'Périmètre écrit'], ['livreur', 'Responsable de livraison nommé']],
  },
  {
    id: 'après-vente', nom: 'Après-vente', etapes: "Lancer, poser la zone d'accueil, migrer, faire valider, passer en contrat.", avancer: 'Passer en contrat',
    points: [['accueil', "Zone d'accueil posée"], ['migration', 'Migration terminée'], ['validation', 'Validation écrite du client'], ['contrat', "Contrat d'exploitation signé"]],
  },
];
export const defPhase = (id: Phase): DefPhase => PHASES.find((p) => p.id === id) as DefPhase;

/** Suite automatique après le passage en contrat, en jours. */
export const SUITES = [
  { jours: 30, service: 'technique', titre: 'Faire la revue des coûts à 30 jours', resultat: 'Machines ajustées et économies chiffrées' },
  { jours: 90, service: 'commerce', titre: 'Tenir la revue trimestrielle', resultat: "Compte rendu d'une page, validé par le client" },
  { jours: 90, service: 'commerce', titre: 'Proposer la vente suivante', resultat: 'Une proposition remise' },
] as const;
