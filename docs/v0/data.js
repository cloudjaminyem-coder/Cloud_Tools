// Contenus de l'application : offres, certifications, champs du diagnostic, campagnes, formation, programmes.
// Les prix et volumes des offres sont des hypothèses de départ, modifiables dans le simulateur.
const VERIF = "28 décembre 2026";

const METIERS = [["infra","Matériel et infrastructure"],["msp","Infogérance"],["reseau","Réseau et télécom"],["secu","Cybersécurité"],["erp","ERP et applications métier"],["dev","Développement logiciel"],["bureau","Bureautique et Microsoft 365"],["conseil","Conseil"]];
const SECTEURS = [["industrie","Industrie"],["sante","Santé et social"],["public","Secteur public"],["services","Services et professions libérales"],["commerce","Commerce et distribution"],["btp","BTP et immobilier"],["transport","Transport et logistique"],["asso","Associations et éducation"]];
const EDITEURS = [["m365","Microsoft 365"],["sauvegarde","Éditeur de sauvegarde"],["virtualisation","Éditeur de virtualisation"],["securite","Éditeur de sécurité"],["erp","Éditeur d'ERP"],["aws","AWS"],["google","Google Cloud"],["materiel","Constructeur de serveurs"]];

// tier : palier du Growth Accelerator Azure FY27 (%)
const OFFRES = [
 {id:"migration",nom:"Migration de serveurs",promesse:"Sortir les serveurs vieillissants du local technique, sans interrompre l'activité.",
  fit:{infra:5,msp:5,reseau:3,secu:2,erp:4,dev:2,bureau:3,conseil:3},sect:["industrie","services","commerce","btp"],certs:["az104","az305"],projets:["migration","sauvegarde"],edit:["virtualisation","materiel"],
  acr:650,svc:350,projet:9000,jours:11,tier:7,
  cible:"PME de 20 à 250 postes, avec 3 à 15 serveurs de plus de quatre ans.",
  declics:["Fin de support de Windows Server 2016 mi-janvier 2027","Renouvellement de baie ou d'hyperviseur","Déménagement, sinistre ou audit d'assurance"],
  questions:["Quand vos serveurs ont-ils été achetés, et qui décide de leur remplacement ?","Que se passe-t-il pour vos équipes si le serveur principal s'arrête une journée ?","Lesquels tournent encore sous Windows Server 2016 ou SQL Server 2016 ?","Que vous coûte chaque année l'hébergement, l'énergie et la maintenance ?"],
  objections:[["Le cloud coûte plus cher.","Comparons sur cinq ans : matériel, énergie, licences, maintenance et temps d'arrêt. On dimensionne au réel, puis on réserve les machines stables pour réduire la facture."],["Je veux garder mes données ici.","On choisit ensemble la région d'hébergement, France Centre par exemple, et on écrit noir sur blanc qui accède à quoi."]],
  etapes:["Inventorier et mesurer avec Azure Migrate","Poser la zone d'accueil : réseau, identités, budgets, sauvegarde","Migrer un serveur pilote et valider avec les utilisateurs","Basculer par lots, hors heures ouvrées","Ajuster la taille des machines et réserver après 30 jours","Passer en contrat d'exploitation"]},
 {id:"pra",nom:"Sauvegarde et reprise d'activité",promesse:"Redémarrer en quelques heures après une panne ou une cyberattaque.",
  fit:{infra:5,msp:5,reseau:4,secu:4,erp:3,dev:1,bureau:4,conseil:2},sect:["sante","services","industrie","public"],certs:["az104"],projets:["sauvegarde","migration"],edit:["sauvegarde"],
  acr:220,svc:190,projet:3200,jours:4,tier:7,
  cible:"Tout client dont la sauvegarde reste dans le même bâtiment que le serveur.",
  declics:["Questionnaire de cyberassurance","Attaque chez un confrère ou un fournisseur","Fin de contrat de sauvegarde"],
  questions:["À quand remonte votre dernier test de restauration complet ?","Combien d'heures d'arrêt pouvez-vous accepter ?","Où se trouve la copie qui survivrait à un incendie ou à un rançongiciel ?"],
  objections:[["J'ai déjà une sauvegarde.","Très bien, gardons-la. Vérifions seulement qu'une copie est hors site, non modifiable, et qu'elle se restaure."],["C'est du budget pour rien.","Mettons en face le coût d'une journée d'arrêt. L'abonnement mensuel se compare à cette journée."]],
  etapes:["Classer les applications par délai de reprise accepté","Activer la sauvegarde Azure avec copie non modifiable","Configurer la reprise sur les applications critiques","Tester la restauration devant le client","Remettre la procédure écrite et planifier un test annuel"]},
 {id:"avd",nom:"Postes virtuels Azure",promesse:"Donner accès au bureau et aux applications métier depuis n'importe où.",
  fit:{infra:3,msp:5,reseau:3,secu:3,erp:5,dev:2,bureau:4,conseil:3},sect:["services","sante","btp","asso"],certs:["az104","az140"],projets:["avd"],edit:["m365","erp"],
  acr:900,svc:420,projet:7500,jours:9,tier:7,
  cible:"Organisations multisites, saisonnières ou avec une application métier ancienne.",
  declics:["Ouverture d'un site ou rachat","Ferme de bureaux à distance à renouveler","Prestataires externes à sécuriser"],
  questions:["Quelles applications bloquent aujourd'hui le travail à distance ?","Combien de personnes se connectent vraiment en même temps ?","Comment coupez-vous l'accès d'un prestataire en fin de mission ?"],
  objections:[["Ce sera lent.","On le prouve sur un pilote de dix utilisateurs avec votre vraie application avant de décider."],["C'est payé même quand personne ne travaille.","Les machines s'éteignent la nuit et le week-end. On vous montre la courbe de coût."]],
  etapes:["Recenser applications et profils d'usage","Vérifier les licences déjà détenues","Construire l'image et le pilote de dix utilisateurs","Automatiser l'allumage et l'extinction","Déployer par service et former les utilisateurs"]},
 {id:"secu",nom:"Sécurité managée",promesse:"Détecter les attaques et prouver sa conformité avec un service mensuel.",
  fit:{infra:3,msp:4,reseau:4,secu:5,erp:1,dev:2,bureau:3,conseil:4},sect:["public","sante","industrie"],certs:["sc500"],projets:["securite"],edit:["securite","m365"],
  acr:300,svc:600,projet:4800,jours:6,tier:10,
  cible:"Clients soumis à NIS2, à un donneur d'ordre exigeant ou à une cyberassurance.",
  declics:["Exigence NIS2 ou d'un grand donneur d'ordre","Incident récent","Renouvellement d'assurance"],
  questions:["Qui reçoit l'alerte si un compte est piraté un samedi soir ?","Quel client ou assureur vous demande des preuves de sécurité ?","Savez-vous lister vos machines exposées sur Internet ?"],
  objections:[["Nous avons un antivirus.","Il protège le poste. Ici on surveille aussi les identités, les serveurs et le cloud, avec quelqu'un qui réagit."],["Nous sommes trop petits.","Les attaques sont automatisées. L'offre est dimensionnée pour votre taille, avec un prix mensuel fixe."]],
  etapes:["Évaluer l'exposition avec Defender for Cloud","Corriger les écarts critiques et imposer la MFA","Connecter les journaux utiles à Microsoft Sentinel","Définir qui réagit, quand et comment","Remettre un rapport mensuel lisible par la direction"]},
 {id:"bdd",nom:"Bases de données managées",promesse:"Moderniser la base de l'ERP et supprimer sa maintenance.",
  fit:{infra:2,msp:3,reseau:1,secu:1,erp:5,dev:4,bureau:1,conseil:3},sect:["industrie","commerce","transport"],certs:["dp300"],projets:["data","app"],edit:["erp"],
  acr:750,svc:300,projet:8500,jours:10,tier:12,
  cible:"Clients avec un ERP ou une application métier sous SQL Server.",
  declics:["Fin de support de SQL Server 2016, passée depuis juillet 2026","Lenteurs en clôture ou en inventaire","Changement de version d'ERP"],
  questions:["Quelle version de SQL Server fait tourner votre ERP ?","Qui intervient quand la base ralentit ?","L'éditeur de votre application valide-t-il une base managée ?"],
  objections:[["L'éditeur ne supporte pas.","On vérifie avec lui avant tout engagement. À défaut, la base reste sur une machine virtuelle Azure."],["C'est risqué de toucher à la base.","On migre une copie, on compare les résultats, et le retour arrière est prêt avant la bascule."]],
  etapes:["Évaluer la compatibilité et la charge","Obtenir l'accord écrit de l'éditeur de l'application","Migrer une copie et comparer les résultats","Basculer avec retour arrière prêt","Suivre performance et coût chaque mois"]},
 {id:"data",nom:"Pilotage par la donnée",promesse:"Un tableau de bord fiable, alimenté chaque nuit, au lieu de dix fichiers Excel.",
  fit:{infra:1,msp:2,reseau:1,secu:1,erp:5,dev:4,bureau:2,conseil:5},sect:["commerce","industrie","transport"],certs:["dp700"],projets:["data"],edit:["erp","m365"],
  acr:500,svc:350,projet:11000,jours:13,tier:12,
  cible:"Dirigeants et DAF qui consolident encore leurs chiffres à la main.",
  declics:["Nouveau DAF ou nouvel actionnaire","Plusieurs logiciels à consolider","Marge en baisse sans explication"],
  questions:["Combien de temps pour obtenir la marge par client du mois dernier ?","Quels chiffres se contredisent en réunion ?","Quelle décision prendriez-vous plus vite avec un chiffre du jour ?"],
  objections:[["Excel nous suffit.","Gardons Excel pour l'analyse. On automatise seulement la collecte et les contrôles."],["Nos données ne sont pas propres.","On commence par un seul indicateur. C'est lui qui montre quoi nettoyer."]],
  etapes:["Choisir trois indicateurs avec la direction","Connecter les sources à Microsoft Fabric","Construire et faire valider le premier tableau de bord","Automatiser les contrôles de qualité","Former les utilisateurs et fixer un rendez-vous mensuel"]},
 {id:"ia",nom:"Assistants IA métier",promesse:"Un assistant qui répond à partir des documents de l'entreprise, avec les bons droits d'accès.",
  fit:{infra:1,msp:2,reseau:1,secu:1,erp:4,dev:5,bureau:3,conseil:5},sect:["services","public","industrie"],certs:["ai103"],projets:["ia","app"],edit:["m365"],
  acr:400,svc:300,projet:12000,jours:14,tier:10,
  cible:"Clients déjà équipés de Microsoft 365, avec beaucoup de demandes répétitives.",
  declics:["Usage non encadré d'outils IA par les salariés","Service client saturé","Départ d'experts"],
  questions:["Quelle question vos équipes posent-elles dix fois par semaine ?","Où se trouvent les réponses aujourd'hui, et sont-elles à jour ?","Quelles données ne doivent jamais sortir ?"],
  objections:[["L'IA se trompe.","L'assistant cite ses sources et un humain valide. On mesure le taux de bonnes réponses avant d'élargir."],["On verra plus tard.","Vos équipes l'utilisent sans doute déjà. Un premier cas cadré vaut mieux qu'un usage caché."]],
  etapes:["Choisir un seul cas d'usage mesurable","Vérifier les droits d'accès aux documents","Construire un prototype avec Microsoft Foundry","Mesurer les réponses avec dix utilisateurs","Encadrer l'usage, puis élargir"]},
 {id:"app",nom:"Modernisation d'applications",promesse:"Faire évoluer une application métier sans tout réécrire.",
  fit:{infra:1,msp:1,reseau:1,secu:1,erp:4,dev:5,bureau:1,conseil:3},sect:["transport","commerce","services"],certs:["ai200","az305"],projets:["app"],edit:[],
  acr:600,svc:450,projet:16000,jours:20,tier:7,
  cible:"Éditeurs locaux et entreprises avec une application développée sur mesure.",
  declics:["Départ du développeur historique","Demande d'accès mobile ou client","Hébergeur qui augmente ses prix"],
  questions:["Combien de temps entre une demande et sa mise en ligne ?","Qui sait encore modifier l'application ?","Que perdez-vous quand elle est indisponible ?"],
  objections:[["Une refonte est trop chère.","On déplace d'abord l'existant, puis on améliore morceau par morceau."],["Nous dépendrons de vous.","Le code et la documentation vous appartiennent. C'est écrit au contrat."]],
  etapes:["Cartographier l'application et ses dépendances","Déplacer vers un hébergement managé","Automatiser les mises en ligne","Moderniser la fonction la plus demandée","Passer en maintenance mensuelle"]}
];

const EXAM = c => `https://learn.microsoft.com/en-us/credentials/certifications/exams/${c}/`;
const CERTS = [
 {id:"az900",nom:"AZ-900",titre:"Azure Fundamentals",qui:"Commerce et marketing",jours:2},
 {id:"az104",nom:"AZ-104",titre:"Azure Administrator",qui:"Technicien systèmes",jours:12},
 {id:"az305",nom:"AZ-305",titre:"Azure Solutions Architect",qui:"Avant-vente ou référent technique",jours:15},
 {id:"az700",nom:"AZ-700",titre:"Azure Network Engineer",qui:"Technicien réseau",jours:10},
 {id:"az140",nom:"AZ-140",titre:"Azure Virtual Desktop",qui:"Technicien poste de travail",jours:8},
 {id:"sc500",nom:"SC-500",titre:"Cloud and AI Security Engineer",qui:"Référent sécurité",jours:12},
 {id:"dp300",nom:"DP-300",titre:"Azure Database Administrator",qui:"Administrateur de bases",jours:10},
 {id:"dp700",nom:"DP-700",titre:"Fabric Data Engineer",qui:"Profil data",jours:10},
 {id:"ai103",nom:"AI-103",titre:"Azure AI Apps and Agents Developer",qui:"Développeur",jours:10},
 {id:"ai200",nom:"AI-200",titre:"Azure AI Cloud Developer",qui:"Développeur",jours:12}
];
const PROJETS = [["migration","Migration de serveurs"],["sauvegarde","Sauvegarde ou reprise"],["avd","Postes virtuels"],["securite","Sécurité"],["data","Données et bases"],["ia","IA"],["app","Applications"]];

// Étapes du diagnostic. t: n nombre, s choix, m choix multiples, x texte, d mois
const ETAPES = [
 {nom:"Entreprise",champs:[
  {k:"nom",l:"Nom du revendeur",t:"x"},
  {k:"metier",l:"Cœur de métier",t:"s",o:METIERS},
  {k:"activites",l:"Autres activités",t:"m",o:METIERS},
  {k:"ca",l:"Chiffre d'affaires annuel",t:"n",u:"€"},
  {k:"effectif",l:"Effectif total",t:"n",u:"personnes"},
  {k:"clients",l:"Clients actifs",t:"n"},
  {k:"rec",l:"Part de revenu récurrent",t:"n",u:"% du CA",max:100},
  {k:"pme",l:"Part de PME parmi les clients",t:"s",o:[["1","80 % ou plus"],["0","Moins de 80 %"]],a:"Ce seuil détermine le parcours de désignation Microsoft, PME ou grands comptes."},
  {k:"secteurs",l:"Secteurs des clients",t:"m",o:SECTEURS}]},
 {nom:"Trajectoire",champs:[
  {k:"exo",l:"Début de la prochaine année fiscale",t:"d"},
  {k:"cible",l:"Chiffre d'affaires visé",t:"n",u:"€"},
  {k:"budget",l:"Budget de développement Azure",t:"n",u:"€ sur l'année",a:"Formation, marketing et recrutement compris."},
  {k:"pipe",l:"Affaires Azure en cours",t:"n",u:"projets qualifiés"},
  {k:"offre",l:"Offre Azure packagée",t:"s",o:[["0","Aucune, tout est sur devis"],["1","En préparation"],["2","Oui, avec un prix affiché"]]}]},
 {nom:"Équipes",champs:[
  {k:"com",l:"Commerciaux",t:"n",u:"personnes"},
  {k:"av",l:"Avant-vente",t:"n",u:"personnes"},
  {k:"tech",l:"Techniciens et ingénieurs",t:"n",u:"personnes"},
  {k:"mkt",l:"Marketing",t:"n",u:"équivalent temps plein",step:"0.1"},
  {k:"support",l:"Support proposé aux clients",t:"s",o:[["0","À la demande"],["1","Contrat, heures ouvrées"],["2","Contrat avec astreinte"]]},
  {k:"camp",l:"Campagnes marketing par an",t:"n"},
  {k:"contacts",l:"Contacts joignables par e-mail",t:"n",a:"Uniquement les contacts que vous avez le droit de solliciter."},
  {k:"cas",l:"Cas clients publiés",t:"n"}]},
 {nom:"Compétences",champs:[
  ...CERTS.map(c=>({k:"c_"+c.id,l:c.nom+", "+c.titre,t:"n",u:"certifiés",g:"Personnes certifiées"})),
  ...PROJETS.map(p=>({k:"p_"+p[0],l:p[1],t:"n",u:"projets",g:"Projets livrés depuis trois ans"}))]},
 {nom:"Partenariats",champs:[
  {k:"csp",l:"Statut CSP",t:"s",o:[["non","Pas encore revendeur CSP"],["ind","Revendeur indirect, via un distributeur"],["dir","Facturation directe avec Microsoft"]]},
  {k:"regle",l:"Compte partenaire en règle",t:"s",o:[["1","Oui, inscrit et MFA active partout"],["0","Non, ou je ne sais pas"]]},
  {k:"desig",l:"Désignation Solutions Partner",t:"s",o:[["0","Aucune"],["1","Une désignation Azure"],["2","Une désignation hors Azure"]]},
  {k:"pack",l:"Pack d'avantages partenaire payant",t:"s",o:[["0","Non"],["1","Oui"]]},
  {k:"az",l:"Clients Azure aujourd'hui",t:"n"},
  {k:"az0",l:"Clients Azure il y a un an",t:"n"},
  {k:"acr",l:"Consommation Azure ce mois-ci",t:"n",u:"€ par mois"},
  {k:"acr0",l:"Consommation Azure il y a un an",t:"n",u:"€ par mois"},
  {k:"services",l:"Services Azure différents utilisés",t:"n",a:"Hors machines virtuelles et licences associées."},
  {k:"editeurs",l:"Autres partenariats",t:"m",o:EDITEURS}]},
 {nom:"Dirigeant",champs:[
  {k:"style",l:"Ce qui le décrit le mieux",t:"s",o:[["batisseur","Bâtisseur : veut grandir vite"],["gestion","Gestionnaire : veut des chiffres sûrs"],["technicien","Technicien : veut un travail bien fait"],["vendeur","Vendeur : veut signer"]]},
  {k:"risque",l:"Appétit au risque",t:"s",o:[["1","Très prudent"],["2","Prudent"],["3","Équilibré"],["4","Offensif"],["5","Très offensif"]]},
  {k:"temps",l:"Temps consacré au projet Azure",t:"n",u:"jours par mois"},
  {k:"horizon",l:"Horizon personnel",t:"s",o:[["croissance","Croissance"],["stabilite","Stabilité et rentabilité"],["transmission","Transmission ou cession"]]}]}
];

const EXEMPLE = {id:"exemple",nom:"Horizon IT",metier:"infra",activites:["msp","bureau"],ca:4200000,effectif:24,clients:180,rec:18,pme:"1",secteurs:["industrie","services","btp"],
 exo:"2027-01",cible:4800000,budget:45000,pipe:4,offre:"0",com:4,av:1,tech:9,mkt:0.5,support:"1",camp:2,contacts:650,cas:1,
 c_az900:1,c_az104:1,c_az305:0,c_az700:0,c_az140:0,c_sc500:0,c_dp300:0,c_dp700:0,c_ai103:0,c_ai200:0,
 p_migration:3,p_sauvegarde:5,p_avd:1,p_securite:1,p_data:0,p_ia:0,p_app:0,
 csp:"ind",regle:"1",desig:"0",pack:"0",az:8,az0:5,acr:3100,acr0:2200,services:3,editeurs:["m365","sauvegarde","virtualisation","materiel"],
 style:"gestion",risque:"3",temps:2,horizon:"croissance",h:{},s:{},k:{},f:{}};
const VIDE = {nom:"Nouveau revendeur",metier:"infra",activites:[],pme:"1",secteurs:[],offre:"0",support:"0",csp:"non",regle:"0",desig:"0",pack:"0",editeurs:[],style:"gestion",risque:"3",horizon:"croissance",h:{},s:{},k:{},f:{}};

const PROFILS = {
 accel:{nom:"Spécialiste prêt à accélérer",force:"Les fondations sont en place dans les quatre services.",risque:"La croissance dépend de quelques personnes clés.",cap:"Se spécialiser sur un secteur et viser une désignation, puis une spécialisation."},
 discret:{nom:"Technicien à faire connaître",force:"L'équipe sait livrer et rassurer.",risque:"Les compétences restent invisibles et sous-facturées.",cap:"Afficher des prix, publier des cas clients et donner un agenda de prospection aux commerciaux."},
 vendeur:{nom:"Vendeur à outiller",force:"La relation client et le volume d'affaires existent déjà.",risque:"Vendre plus que ce que l'équipe sait livrer.",cap:"Former deux administrateurs avant d'accélérer et sous-traiter les premiers projets complexes."},
 infog:{nom:"Infogéreur à étendre vers Azure",force:"Le revenu récurrent et le contrat sont déjà dans la culture.",risque:"Protéger l'existant au lieu de le faire évoluer.",cap:"Convertir le parc sous contrat vers Azure, client par client."},
 explo:{nom:"Explorateur du cloud",force:"Aucun historique à défaire et une base clients à équiper.",risque:"Se disperser avant d'avoir une première référence.",cap:"Choisir une seule offre simple et signer trois premiers clients."},
 bascule:{nom:"Revendeur en bascule",force:"Une base clients fidèle, avec du matériel à renouveler.",risque:"Le chiffre d'affaires reste lié aux cycles de renouvellement.",cap:"Transformer chaque renouvellement de serveur en abonnement mensuel."}
};
const STYLES = {batisseur:"Présentez-lui la trajectoire à neuf ans et donnez-lui un jalon par trimestre.",gestion:"Présentez-lui la marge récurrente, le scénario prudent et un point de contrôle mensuel.",technicien:"Commencez par un pilote bien exécuté et par la montée en compétence de l'équipe.",vendeur:"Commencez par la liste de clients à appeler et un objectif de signatures à 90 jours."};
const HORIZONS = {croissance:"Réinvestir la marge récurrente dans l'équipe.",stabilite:"Garder un rythme que l'équipe actuelle peut livrer.",transmission:"Donner la priorité aux contrats récurrents, documentés et transférables, qui rassurent un repreneur."};

const FORMATIONS = {
 direction:[["Lire le modèle économique du cloud","1 h","Expliquer la différence entre marge de revente, services et incentives."],["Conduire un comité Azure mensuel","45 min","Décider en trente minutes à partir de quatre indicateurs."],["Adapter la rémunération commerciale au récurrent","1 h","Proposer une prime qui récompense l'abonnement autant que le projet."]],
 commerce:[["Repérer un client prêt pour Azure","45 min","Citer cinq déclics et les retrouver dans son portefeuille."],["Conduire un rendez-vous de découverte","1 h 30","Mener l'entretien avec les fiches de cette application."],["Présenter un coût sur cinq ans","1 h","Comparer serveur local et Azure sans jargon."],["Traiter les objections prix, données et dépendance","1 h","Répondre à voix haute aux objections des trois offres prioritaires."],["Préparer l'AZ-900","2 jours","Passer la certification Azure Fundamentals."]],
 marketing:[["Choisir une cible et un message","1 h","Écrire une phrase de promesse par offre."],["Lancer une campagne avec Partner Marketing Center","1 h 30","Adapter et diffuser une première campagne."],["Écrire un cas client en une page","1 h","Interviewer un client et publier son résultat, avec son accord."],["Mesurer du lead à la signature","45 min","Tenir un tableau partagé avec le commerce."]],
 technique:[["Poser une zone d'accueil Azure","1 jour","Déployer réseau, identités, budgets et sauvegarde."],["Estimer un projet avec Azure Migrate","1 jour","Produire une évaluation chiffrée."],["Maîtriser les coûts","0,5 jour","Mettre en place budgets, alertes et réservations."],["Préparer l'AZ-104","12 jours","Passer la certification Azure Administrator."],["Exploiter un client en contrat","1 jour","Tenir le rapport mensuel et les tests de restauration."]]
};

const OUTILS = [
 ["Partner Marketing Center","Campagnes Microsoft à personnaliser, traduire et diffuser.","Bibliothèque ouverte aux partenaires. Version Pro avec un pack d'avantages, une désignation ou Frontier Accelerate for Marketplace.","https://partner.microsoft.com/en-US/blog/article/partner-marketing-center"],
 ["Frontier Accelerate for Azure","Financements de missions, crédits et aide technique de Microsoft.","Les financements visent surtout les partenaires avec une désignation Azure.","https://partner.microsoft.com/en-US/partnership/azure-offerings"],
 ["Packs d'avantages partenaire","Crédits Azure, licences et conseil technique pour se former et faire des démonstrations.","Achat annuel. Tarif et contenu à confirmer dans Partner Center.","https://learn.microsoft.com/en-us/partner-center/benefits/benefits-at-a-glance"],
 ["Votre distributeur CSP","Avant-vente, formations, webinaires et fonds marketing selon ses programmes.","À demander à votre commercial terrain.",""]
];

const PROGRAMMES = [
 {t:"Rester autorisé comme revendeur CSP indirect",r:["Au moins 1 000 USD de revenu CSP sur 12 mois glissants, vérifié par compte de localisation.","Être inscrit au Microsoft AI Cloud Partner Program et respecter les exigences de sécurité de Partner Center.","Si une condition manque à la date anniversaire, Microsoft laisse 30 jours pour corriger avant de lancer le retrait."],src:[["Microsoft Learn","https://learn.microsoft.com/en-us/partner-center/new-indirect-reseller-requirement"],["Exigences CSP","https://partner.microsoft.com/en-US/partnership/cloud-solution-provider-requirements"]]},
 {t:"Passer en facturation directe",r:["Au moins 1 million USD de revenu CSP sur 12 mois et 12 mois d'activité comme revendeur indirect.","Une désignation Solutions Partner et un contrat de support Microsoft avancé ou Premier."],src:[["Exigences CSP","https://partner.microsoft.com/en-US/partnership/cloud-solution-provider-requirements"]]},
 {t:"Obtenir une désignation Solutions Partner Azure",r:["70 points sur 100, avec au moins un point dans chaque critère.","Parcours PME si 80 % des clients ou plus sont des PME. Un client compte alors à partir de 500 USD de consommation mensuelle, contre 1 000 USD en parcours grands comptes.","Points : clients gagnés (30), compétences (40), croissance d'usage (20), services déployés (10)."],src:[["Microsoft Learn","https://learn.microsoft.com/en-us/partner-center/pci-azure"]]},
 {t:"Toucher les incentives Azure de l'exercice Microsoft FY27",r:["Du 1er juillet 2026 au 30 juin 2027 : 3 % sur la consommation, 3 % sur les réservations et plans d'économies.","Accélérateur sur la croissance : 7 %, 10 % ou 12 % selon le service.","Conditions : une désignation ou 25 points dans un domaine, et 25 000 USD de revenu sur 12 mois.","Ces taux viennent de guides publics de distributeurs. Le guide officiel est réservé aux partenaires inscrits."],src:[["ITCloud","https://www.itcloud.ca/en/microsoft-fy27-csp-incentives/"],["Crayon","https://apac.crayonchannel.com/app/uploads/2026/07/Slides_-Webinar-FY27-Microsoft-Partner-Briefing.pdf"],["Pax8","https://www.pax8.com/blog/microsoft-incentives-fy27-updates/"]],dist:1},
 {t:"Faire financer un projet client",r:["Frontier Accelerate for Azure remplace Azure Accelerate en FY27.","Parcours PME, plafonds annoncés par un distributeur : 12 000 USD pour une migration, 24 000 USD pour des bases de données, 13 800 USD pour la sécurité, 21 000 USD pour une plateforme IA.","Ces montants concernent l'après-vente et demandent une désignation. À confirmer avant toute promesse au client."],src:[["Microsoft","https://partner.microsoft.com/en-US/partnership/azure-offerings"],["Crayon","https://apac.crayonchannel.com/app/uploads/2026/07/Slides_-Webinar-FY27-Microsoft-Partner-Briefing.pdf"]],dist:1},
 {t:"Choisir les bons examens",r:["Retirés en 2026 : AZ-204, AZ-500, AI-102, AI-900, DP-100, AZ-800 et AZ-801.","Leurs remplaçants respectifs : AI-200, SC-500, AI-103, AI-901, AI-300, puis AZ-802.","AZ-400 est annoncé pour un retrait le 1er février 2027 : ne le lancez pas maintenant."],src:[["Examens retirés, Microsoft Learn","https://learn.microsoft.com/en-us/credentials/retired-certification-exams"],["Remplaçants, blog indépendant","https://cloudwithsingh.ca/field-notes/azure-certification-roadmap-2027"]]},
 {t:"Utiliser les fins de support",r:["Windows Server 2016 : le support étendu s'arrête mi-janvier 2027. Des mises à jour de sécurité étendues existent jusqu'en janvier 2030.","SQL Server 2016 : le support étendu s'est terminé en juillet 2026."],src:[["Cycle de vie Windows Server 2016","https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016"],["Mises à jour étendues","https://www.microsoft.com/en-us/windows-server/extended-security-updates"]]}
];
