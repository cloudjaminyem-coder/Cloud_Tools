# PARTIE B : CAHIER DES CHARGES

## B1. Mission
Application web en français qui aide un revendeur IT à augmenter son revenu Azure mensuel récurrent. C'est le chiffre central : chaque écran aide à le mesurer, à le faire progresser ou à le protéger.
Réussite : en moins de 30 secondes, l'utilisateur sait où il en est, ce qui manque pour atteindre l'objectif et quelle action faire.

## B2. Utilisateurs
- Dirigeant, cinq minutes le lundi : avance, retard, décisions.
- Commercial, dix minutes avant un rendez-vous, sur téléphone : pitch, questions, objections.
- Avant-vente ou technicien, au bureau : estimation, livraison, certifications.
- Marketing, chaque semaine : campagnes et leads.
- Commercial terrain du distributeur, en rendez-vous : diagnostic et plan de plusieurs revendeurs.
Le rôle choisi au premier lancement ordonne l'accueil. Il se change à tout moment et ne bloque aucun accès.

## B3. Données
- Revendeur : diagnostic, objectifs, équipe. Un utilisateur peut en gérer plusieurs.
- Client : nom, secteur, grossiste, consommation Azure par mois.
- Projet : client, offre, phase, montants, responsable, échéance, prochaine action, estimation liée, risques.
- Achat-vente : mois, grossiste, montant acheté, montant vendu.
- Échéance : projet, certification, incentive ou campagne.
- Action : service, responsable, date, statut, résultat attendu.
Une information est saisie une seule fois et réutilisée partout. Chaque chiffre porte son origine : saisi, importé, estimé ou officiel. Une donnée absente affiche « À compléter » avec un bouton pour le faire, jamais une valeur inventée.

## B4. Navigation
Cinq espaces : Accueil, Projets, Équipes, Outils, Apprendre. Barre en bas sur téléphone, à gauche sur ordinateur. Bouton « Ajouter » et recherche toujours accessibles. Trois gestes au plus pour toute information utile.

## B5. Accueil
Visible sans faire défiler :
1. Revenu Azure mensuel, objectif et écart traduit en action. Exemple : « Il manque 2 400 € par mois, soit 4 projets. 2 sont en cours. »
2. Trois actions prioritaires, avec un bouton pour agir.
3. Prochaine échéance, avec les jours restants.
En dessous, une carte par sujet, avec un chiffre et un lien :
- Objectifs direction, commerce, marketing et technique : réalisé, cible, écart.
- Consommation Azure : total mensuel, évolution, top 5 des clients, alerte si baisse de plus de 20 %.
- Échéances à 90 jours : projets, certifications, incentives.
- Marge par grossiste : TD SYNNEX (ex-Tech Data), ALSO, Ingram Micro, autres. Désactivée par défaut, activée par le revendeur.
- Actualités : voir lot 5.
Ordre des priorités : retards, puis échéances à sept jours, puis actions qui rapportent le plus de revenu récurrent. La raison du classement est affichée.

## B6. Projets
Trois phases, en colonnes sur ordinateur, une à la fois sur téléphone :
- Avant-vente : qualifier, découvrir, auditer, estimer, chercher un financement. Pour avancer : besoin, budget, décideur et date connus.
- Vente : présenter, proposer, traiter les objections, signer. Pour avancer : devis signé, périmètre écrit, responsable de livraison nommé.
- Après-vente : lancer, poser la zone d'accueil, migrer, faire valider, passer en contrat. Puis revue des coûts à 30 jours, revue trimestrielle et vente suivante.
Quatre points obligatoires au plus par phase. On peut passer outre en donnant une raison. Un projet sans prochaine action datée est signalé. Un projet perdu demande un motif.

## B7. Équipes
Direction : écart à l'objectif, marge, décisions à prendre, diagnostic en six étapes (entreprise, trajectoire, équipes, compétences, partenariats, dirigeant), profil business, note sur 100 par service, trajectoire à 3, 6 et 9 ans selon trois scénarios.

Commerce, générateur de pitch en trois choix :
- Le poste donne l'enjeu. Chef d'entreprise : continuité et croissance. DSI : charge de l'équipe et maîtrise. DAF : coût prévisible. RSSI : risque et preuves. Responsable métier : temps gagné. Acheteur : comparaison et conditions.
- Le profil DISC donne la forme. Rouge : bref, résultat d'abord. Jaune : vivant, vision et exemples. Vert : rassurant, étapes et accompagnement. Bleu : chiffres, méthode et sources. Quatre questions aident à le reconnaître.
- Le projet donne le contenu : migration de serveurs, sauvegarde et reprise, postes virtuels, sécurité managée, bases de données, pilotage par la donnée, assistants IA, modernisation d'applications.
Résultat lisible en deux minutes : accroche, trois arguments, preuve à montrer, trois questions, deux objections, mots à éviter, demande finale, e-mail de suivi. Le profil DISC n'est jamais enregistré au nom d'une personne.
Exemple attendu, DAF, bleu, migration : « Vos serveurs arrivent en fin de support. Je vous propose de comparer deux scénarios sur cinq ans, poste par poste, avec les hypothèses écrites. Vous gardez le tableau. »
Commerce comprend aussi les fiches d'offre, les déclics d'achat et le nombre de rendez-vous à tenir.

Marketing : calendrier de campagnes, leads par campagne, e-mails, outils des éditeurs.

Technique : charge et capacité, certifications avec dates d'examen, score partenaire Microsoft estimé, points Azure à mettre en place par offre.

## B8. Outils
Estimation Azure. Entrées : serveurs (processeur, mémoire, disque, système, heures d'usage), sauvegarde, réseau, sécurité, environnement de test. Sortie en trois versions (économique, recommandée, haute disponibilité) : coût mensuel, coût sur trois ans, prix client, marge, hypothèses. Chaque optimisation montre son gain en euros et sa contrepartie. Export CSV et rattachement au projet.

Règles FinOps appliquées et expliquées :
- Machine stable 24 h/24 : réservation d'un ou trois ans. Seuil de rentabilité affiché : avec 40 % de remise, rentable au-delà de 60 % du temps d'usage.
- Usage stable, machines qui peuvent changer : plan d'économies.
- Heures ouvrées seulement : arrêt automatique.
- Production : disque Premium SSD, au coût prévisible, car ses transactions ne sont pas facturées, sauf bursting à la demande.
- Licences Windows Server et SQL Server détenues : vérifier Azure Hybrid Benefit.
- Taille selon l'usage mesuré. Réservation après 30 jours d'observation si l'usage est incertain.
- Toujours prévoir : trafic sortant, sauvegarde, supervision, support, budget, alertes, étiquettes.

Audit FinOps d'un client existant : disques non attachés, adresses IP inutilisées, anciens snapshots, machines surdimensionnées, réservations mal utilisées, économie estimée.

Suivi de projet : tous les projets en tableau, jalons, retards, charge par personne.

Calculateurs : incentives, marge par grossiste, score partenaire, trois scénarios.

Prix : script `npm run prix` qui lit l'API publique Azure Retail Prices (https://prices.azure.com/api/retail/prices, en euros, région France Centre) et enregistre un fichier daté dans le dépôt. L'application affiche la date du relevé. Le prix d'achat réel du revendeur est saisi.

## B9. Apprendre
- Fiches courtes par service Azure : rôle, quand le proposer, ce qui fait son prix, erreurs courantes, lien officiel.
- Parcours par rôle, en modules de dix minutes, avec un exercice sur un vrai projet et le suivi de progression.
- Aide dans le contexte : un projet de migration propose la fiche et la checklist de migration.
- Programmes Microsoft, liens officiels et glossaire.

## B10. Import et échéances
- Import CSV ou Excel de la consommation, des achats et des ventes : choix des colonnes, aperçu, puis validation. Les lignes refusées sont listées avec la raison.
- Dates d'incentives calculées, à confirmer. Repère Microsoft : gain visible 45 à 55 jours après la transaction, paiement au cycle suivant, à partir de 200 USD cumulés.
- Les alertes s'affichent à l'ouverture. Chaque échéance s'ajoute à l'agenda du téléphone par un fichier .ics.

## B11. Direction visuelle
- Rapport annuel moderne : fond blanc, noir, un seul orange vermillon (#ff4a1c), texte noir sur l'orange. Version sombre équivalente.
- Titres en Sofia Sans Condensed très gras, texte en Instrument Sans de 16 px au moins, chiffres clés de 40 px ou plus.
- Un grand chiffre ou un graphique dominant par écran, de l'espace, des filets fins. Pas de mur de cartes identiques.
- Les titres donnent la conclusion : « Deux projets en retard », pas « Projets ».
- Boutons de 44 px au moins, une seule action principale en orange.
- États prévus : vide, chargement, erreur, enregistré, en retard. Un retard s'écrit en toutes lettres.
- Mode rendez-vous : un bouton masque marges, prix d'achat et grossistes.
- Phrases courtes, vouvoiement, sans jargon inexpliqué.

## B12. Règles de contenu
- Toute estimation montre son calcul. Aucune règle Microsoft sans source officielle ni date : vérifie en ligne, et marque « à confirmer » ce que tu ne peux pas vérifier.
- Aucun examen de certification retiré.
- Aucun client, témoignage ou chiffre inventé, sauf dans l'exemple marqué fictif.

## B13. Lots
1. Piloter : navigation, accueil, diagnostic, projets, échéances, import, sauvegarde, mise en ligne. Validé si un projet se crée en moins d'une minute et apparaît sur l'accueil.
2. Vendre : pitchs, fiches d'offre, e-mails, marketing. Validé si un pitch s'obtient en trois choix et sonne juste à voix haute.
3. Chiffrer : estimation, FinOps, audit, calculateurs. Validé si trois cas que je fournirai tombent à moins de 10 % du calculateur Azure officiel.
4. Apprendre : fiches, parcours, glossaire. Validé si chaque lien officiel fonctionne.
5. Connecter, seulement avec mon accord sur le coût et l'accès : comptes utilisateurs, synchronisation entre téléphone et ordinateur, actualités Azure, Microsoft et concurrence avec sources, pitch personnalisé par l'IA. Les clés restent côté serveur et aucun nom de client n'est envoyé dans une recherche.

Hors périmètre : connexion à Partner Center, aux grossistes ou à un CRM, dossier partagé, notifications envoyées sur le téléphone.

