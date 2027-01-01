export interface Certification { id: string; nom: string; titre: string; qui: string; jours: number }

/** Jours : temps de préparation estimé par le projet, pas une durée Microsoft. Examens à confirmer, voir REGLES.examens. */
export const CERTIFICATIONS: readonly Certification[] = [
  { id: 'az900', nom: 'AZ-900', titre: 'Azure Fundamentals', qui: 'Commerce et marketing', jours: 2 },
  { id: 'az104', nom: 'AZ-104', titre: 'Azure Administrator', qui: 'Technicien systèmes', jours: 12 },
  { id: 'az305', nom: 'AZ-305', titre: 'Azure Solutions Architect', qui: 'Avant-vente ou référent technique', jours: 15 },
  { id: 'az700', nom: 'AZ-700', titre: 'Azure Network Engineer', qui: 'Technicien réseau', jours: 10 },
  { id: 'az140', nom: 'AZ-140', titre: 'Azure Virtual Desktop', qui: 'Technicien poste de travail', jours: 8 },
  { id: 'sc500', nom: 'SC-500', titre: 'Cloud and AI Security Engineer', qui: 'Référent sécurité', jours: 12 },
  { id: 'dp300', nom: 'DP-300', titre: 'Azure Database Administrator', qui: 'Administrateur de bases', jours: 10 },
  { id: 'dp700', nom: 'DP-700', titre: 'Fabric Data Engineer', qui: 'Profil data', jours: 10 },
  { id: 'ai103', nom: 'AI-103', titre: 'Azure AI Apps and Agents Developer', qui: 'Développeur', jours: 10 },
  { id: 'ai200', nom: 'AI-200', titre: 'Azure AI Cloud Developer', qui: 'Développeur', jours: 12 },
];
export const SPECIALITES = ['az700', 'az140', 'sc500', 'dp300', 'dp700', 'ai103', 'ai200'];
