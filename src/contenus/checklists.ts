import type { IdOffre } from './fiches';

/** Points Azure à mettre en place : clé enregistrée dans le projet, texte, fiche utile. */
export type Point = readonly [cle: string, texte: string, fiche: string];
const COMPTES: Point = ['comptes', 'Double authentification active pour tous les administrateurs', 'entra'];
const BUDGET: Point = ['budget', 'Budget et alerte de dépense créés', 'couts'];
const ALERTES: Point = ['alertes', 'Alertes utiles envoyées à une personne nommée', 'surveillance'];

export const CHECKLISTS: Record<IdOffre, readonly Point[]> = {
  migration: [
    ['mesure', "Usage réel mesuré pendant un mois, fin de mois comprise", 'catalyst'], COMPTES,
    ['regles', 'Abonnement, étiquettes et règles communes en place', 'accueil'],
    ['liaison', 'Liaison avec les bureaux testée', 'reseau'], BUDGET,
    ['copie', 'Sauvegarde active et une restauration réussie', 'sauvegarde'],
    ['pilote', 'Serveur pilote validé par les utilisateurs', 'machines'],
    ['retour', "Retour arrière écrit et anciens serveurs gardés jusqu'à validation", 'machines'],
    ['menage', 'Disques et adresses inutiles supprimés', 'disques'],
    ['reserve', 'Tailles ajustées après 30 jours, puis réservation étudiée', 'engagements'],
  ],
  pra: [
    ['delais', 'Délai de reprise et perte de données acceptés, écrits par application', 'reprise'], COMPTES,
    ['coffre', 'Coffre de sauvegarde créé, avec une copie non modifiable', 'sauvegarde'],
    ['duree', 'Durées de conservation validées par le client', 'sauvegarde'],
    ['replique', 'Serveurs critiques répliqués', 'reprise'],
    ['essai', 'Restauration testée devant le client', 'sauvegarde'],
    ['procedure', 'Procédure écrite : qui décide, qui bascule, qui prévient', 'reprise'], ALERTES, BUDGET,
  ],
  avd: [
    ['licences', 'Licences éligibles vérifiées pour chaque utilisateur', 'avd'], COMPTES,
    ['simultane', 'Nombre de connexions simultanées mesuré', 'avd'],
    ['image', 'Image du bureau construite, avec les applications métier', 'avd'],
    ['profils', 'Stockage des profils utilisateurs en place', 'fichiers'],
    ['essai', 'Pilote de dix personnes validé', 'avd'],
    ['arret', 'Allumage et extinction automatiques réglés', 'avd'], BUDGET,
    ['departs', "Procédure de fin d'accès écrite pour les prestataires", 'entra'],
  ],
  secu: [
    COMPTES, ['exposition', 'Liste des serveurs exposés sur Internet, et accès inutiles fermés', 'bastion'],
    ['ecarts', 'Écarts critiques corrigés', 'defender'],
    ['sursite', 'Serveurs restés sur place raccordés', 'arc'],
    ['journaux', 'Journaux utiles choisis, avec leur volume estimé', 'sentinel'],
    ['reponse', 'Qui réagit, quand et comment : écrit et signé', 'sentinel'],
    ['rapport', "Premier rapport mensuel d'une page remis", 'defender'], BUDGET,
  ],
  bdd: [
    ['compatible', 'Compatibilité de la base évaluée', 'catalyst'],
    ['editeur', "Accord écrit de l'éditeur de l'application", 'sql'],
    ['forme', 'Forme choisie : base, instance ou machine virtuelle', 'sql'], COMPTES,
    ['essai', 'Copie migrée et résultats comparés', 'sql'],
    ['retour', 'Retour arrière prêt avant la bascule', 'sql'],
    ['copie', 'Restauration de la base testée', 'sauvegarde'], ALERTES, BUDGET,
  ],
  data: [
    ['indicateurs', 'Trois indicateurs définis et signés par la direction', 'fabric'],
    ['sources', 'Accès aux sources obtenus, avec un responsable par source', 'fabric'], COMPTES,
    ['droits', 'Droits de lecture réglés par profil', 'entra'],
    ['controle', 'Contrôle de qualité automatique chaque nuit', 'fabric'],
    ['pause', 'Pause de la capacité programmée', 'fabric'], BUDGET,
    ['validation', 'Chiffres comparés avec le dernier arrêté comptable', 'fabric'],
  ],
  ia: [
    ['cas', "Un seul cas d'usage, avec un résultat mesurable", 'foundry'],
    ['droits', "Droits d'accès aux documents vérifiés", 'entra'],
    ['interdits', 'Données interdites listées par le client', 'foundry'], COMPTES,
    ['sources', 'Documents à jour, et sources citées dans les réponses', 'foundry'],
    ['essai', 'Bonnes réponses mesurées avec dix utilisateurs', 'foundry'],
    ['charte', "Règles d'usage écrites et présentées aux salariés", 'foundry'], BUDGET,
  ],
  app: [
    ['carte', 'Application et dépendances cartographiées', 'appservice'],
    ['code', 'Code source et accès récupérés par le client', 'appservice'], COMPTES,
    ['environnements', "Environnement de test séparé de la production", 'appservice'],
    ['livraison', 'Mise en ligne automatique, avec retour arrière', 'appservice'],
    ['donnees', 'Base de données et documents sauvegardés', 'sql'], ALERTES, BUDGET,
  ],
};
