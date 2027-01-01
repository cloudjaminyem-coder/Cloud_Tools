export const METIERS: readonly (readonly [string, string])[] = [
  ["infra","Matériel et infrastructure"],
  ["msp","Infogérance"],
  ["reseau","Réseau et télécom"],
  ["secu","Cybersécurité"],
  ["erp","ERP et applications métier"],
  ["dev","Développement logiciel"],
  ["bureau","Bureautique et Microsoft 365"],
  ["conseil","Conseil"],
];

export const SECTEURS: readonly (readonly [string, string])[] = [
  ["industrie","Industrie"],
  ["sante","Santé et social"],
  ["public","Secteur public"],
  ["services","Services et professions libérales"],
  ["commerce","Commerce et distribution"],
  ["btp","BTP et immobilier"],
  ["transport","Transport et logistique"],
  ["asso","Associations et éducation"],
];

export const EDITEURS: readonly (readonly [string, string])[] = [
  ["m365","Microsoft 365"],
  ["sauvegarde","Éditeur de sauvegarde"],
  ["virtualisation","Éditeur de virtualisation"],
  ["securite","Éditeur de sécurité"],
  ["erp","Éditeur d'ERP"],
  ["aws","AWS"],
  ["google","Google Cloud"],
  ["materiel","Constructeur de serveurs"],
];

export const TYPES_PROJETS: readonly (readonly [string, string])[] = [
  ["migration","Migration de serveurs"],
  ["sauvegarde","Sauvegarde ou reprise"],
  ["avd","Postes virtuels"],
  ["securite","Sécurité"],
  ["data","Données et bases"],
  ["ia","IA"],
  ["app","Applications"],
];

export const libelle = (liste: readonly (readonly [string, string])[], cle: string): string => liste.find((x) => x[0] === cle)?.[1] ?? cle;
