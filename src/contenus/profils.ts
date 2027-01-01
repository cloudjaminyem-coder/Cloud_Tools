export interface Profil { nom: string; force: string; risque: string; cap: string }
export type IdProfil = "accel" | "discret" | "vendeur" | "infog" | "explo" | "bascule";
export const PROFILS: Record<IdProfil, Profil> = {
  accel: {nom: "Spécialiste prêt à accélérer",force: "Les fondations sont en place dans les quatre services.",risque: "La croissance dépend de quelques personnes clés.",cap: "Se spécialiser sur un secteur et viser une désignation, puis une spécialisation."},
  discret: {nom: "Technicien à faire connaître",force: "L'équipe sait livrer et rassurer.",risque: "Les compétences restent invisibles et sous-facturées.",cap: "Afficher des prix, publier des cas clients et donner un agenda de prospection aux commerciaux."},
  vendeur: {nom: "Vendeur à outiller",force: "La relation client et le volume d'affaires existent déjà.",risque: "Vendre plus que ce que l'équipe sait livrer.",cap: "Former deux administrateurs avant d'accélérer et sous-traiter les premiers projets complexes."},
  infog: {nom: "Infogéreur à étendre vers Azure",force: "Le revenu récurrent et le contrat sont déjà dans la culture.",risque: "Protéger l'existant au lieu de le faire évoluer.",cap: "Convertir le parc sous contrat vers Azure, client par client."},
  explo: {nom: "Explorateur du cloud",force: "Aucun historique à défaire et une base clients à équiper.",risque: "Se disperser avant d'avoir une première référence.",cap: "Choisir une seule offre simple et signer trois premiers clients."},
  bascule: {nom: "Revendeur en bascule",force: "Une base clients fidèle, avec du matériel à renouveler.",risque: "Le chiffre d'affaires reste lié aux cycles de renouvellement.",cap: "Transformer chaque renouvellement de serveur en abonnement mensuel."},
};
export const STYLES: Record<string, string> = {
  "batisseur": "Présentez-lui la trajectoire à neuf ans et donnez-lui un jalon par trimestre.",
  "gestion": "Présentez-lui la marge récurrente, le scénario prudent et un point de contrôle mensuel.",
  "technicien": "Commencez par un pilote bien exécuté et par la montée en compétence de l'équipe.",
  "vendeur": "Commencez par la liste de clients à appeler et un objectif de signatures à 90 jours."
};
export const HORIZONS: Record<string, string> = {
  "croissance": "Réinvestir la marge récurrente dans l'équipe.",
  "stabilite": "Garder un rythme que l'équipe actuelle peut livrer.",
  "transmission": "Donner la priorité aux contrats récurrents, documentés et transférables, qui rassurent un repreneur."
};
