// Repris de la version v0. Montants et jours : hypothèses de départ du projet, pas des prix Microsoft.
export interface Offre {
  id: string; nom: string; promesse: string;
  /** Proximité avec chaque métier du revendeur, de 1 à 5. */
  fit: Record<string, number>;
  sect: string[]; certs: string[]; projets: string[]; edit: string[];
  /** Consommation Azure mensuelle de repère, en euros. */
  acr: number;
  /** Contrat managé mensuel de repère, en euros. */
  svc: number;
  /** Projet initial de repère, en euros. */
  projet: number;
  jours: number;
}

export const OFFRES: Offre[] = [
  {id: "migration",nom: "Migration de serveurs",promesse: "Sortir les serveurs vieillissants du local technique, sans interrompre l'activité.",fit: {infra: 5,msp: 5,reseau: 3,secu: 2,erp: 4,dev: 2,bureau: 3,conseil: 3},sect: ["industrie","services","commerce","btp"],certs: ["az104","az305"],projets: ["migration","sauvegarde"],edit: ["virtualisation","materiel"],acr: 650,svc: 350,projet: 9000,jours: 11},
  {id: "pra",nom: "Sauvegarde et reprise d'activité",promesse: "Redémarrer en quelques heures après une panne ou une cyberattaque.",fit: {infra: 5,msp: 5,reseau: 4,secu: 4,erp: 3,dev: 1,bureau: 4,conseil: 2},sect: ["sante","services","industrie","public"],certs: ["az104"],projets: ["sauvegarde","migration"],edit: ["sauvegarde"],acr: 220,svc: 190,projet: 3200,jours: 4},
  {id: "avd",nom: "Postes virtuels Azure",promesse: "Donner accès au bureau et aux applications métier depuis n'importe où.",fit: {infra: 3,msp: 5,reseau: 3,secu: 3,erp: 5,dev: 2,bureau: 4,conseil: 3},sect: ["services","sante","btp","asso"],certs: ["az104","az140"],projets: ["avd"],edit: ["m365","erp"],acr: 900,svc: 420,projet: 7500,jours: 9},
  {id: "secu",nom: "Sécurité managée",promesse: "Détecter les attaques et prouver sa conformité avec un service mensuel.",fit: {infra: 3,msp: 4,reseau: 4,secu: 5,erp: 1,dev: 2,bureau: 3,conseil: 4},sect: ["public","sante","industrie"],certs: ["sc500"],projets: ["securite"],edit: ["securite","m365"],acr: 300,svc: 600,projet: 4800,jours: 6},
  {id: "bdd",nom: "Bases de données managées",promesse: "Moderniser la base de l'ERP et supprimer sa maintenance.",fit: {infra: 2,msp: 3,reseau: 1,secu: 1,erp: 5,dev: 4,bureau: 1,conseil: 3},sect: ["industrie","commerce","transport"],certs: ["dp300"],projets: ["data","app"],edit: ["erp"],acr: 750,svc: 300,projet: 8500,jours: 10},
  {id: "data",nom: "Pilotage par la donnée",promesse: "Un tableau de bord fiable, alimenté chaque nuit, au lieu de dix fichiers Excel.",fit: {infra: 1,msp: 2,reseau: 1,secu: 1,erp: 5,dev: 4,bureau: 2,conseil: 5},sect: ["commerce","industrie","transport"],certs: ["dp700"],projets: ["data"],edit: ["erp","m365"],acr: 500,svc: 350,projet: 11000,jours: 13},
  {id: "ia",nom: "Assistants IA métier",promesse: "Un assistant qui répond à partir des documents de l'entreprise, avec les bons droits d'accès.",fit: {infra: 1,msp: 2,reseau: 1,secu: 1,erp: 4,dev: 5,bureau: 3,conseil: 5},sect: ["services","public","industrie"],certs: ["ai103"],projets: ["ia","app"],edit: ["m365"],acr: 400,svc: 300,projet: 12000,jours: 14},
  {id: "app",nom: "Modernisation d'applications",promesse: "Faire évoluer une application métier sans tout réécrire.",fit: {infra: 1,msp: 1,reseau: 1,secu: 1,erp: 4,dev: 5,bureau: 1,conseil: 3},sect: ["transport","commerce","services"],certs: ["ai200","az305"],projets: ["app"],edit: [],acr: 600,svc: 450,projet: 16000,jours: 20},
];

export const nomOffre = (id: string): string => OFFRES.find((o) => o.id === id)?.nom ?? "Autre projet";
/** Un titre au milieu d'une phrase : seule la première lettre change, « Azure » garde sa majuscule. */
export const enPhrase = (titre: string): string => titre.charAt(0).toLowerCase() + titre.slice(1);
