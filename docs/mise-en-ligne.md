# Mettre le site en ligne sur Azure

Les intitulés du portail peuvent avoir légèrement changé.

## 1. Créer le service
1. Ouvrez https://portal.azure.com et connectez-vous.
2. En haut, cherchez « Static Web Apps », ouvrez la page, puis cliquez sur **Créer**.
3. Choisissez votre abonnement. Sous « Groupe de ressources », cliquez sur **Créer** et écrivez `plan-azure`.
4. Nom : `plan-azure-revendeurs`. Type d'hébergement : **Gratuit**.
5. Source du déploiement : **Autre**. Ne choisissez pas GitHub : tout est déjà préparé dans le dépôt.
6. Cliquez sur **Vérifier + créer**, puis sur **Créer**, puis sur **Accéder à la ressource**.

## 2. Copier le jeton
Sur la page du service, cliquez sur **Gérer le jeton de déploiement**, puis copiez-le. C'est un mot de passe : ne l'envoyez à personne, pas même dans une conversation.

## 3. Ajouter le secret dans GitHub
1. Ouvrez le dépôt, puis **Settings**, **Secrets and variables**, **Actions**.
2. Cliquez sur **New repository secret**.
3. Nom : `AZURE_STATIC_WEB_APPS_API_TOKEN`. Valeur : collez le jeton. Cliquez sur **Add secret**.

## 4. Lancer la publication
Dans l'onglet **Actions**, ouvrez la dernière ligne, puis cliquez sur **Re-run all jobs**. L'adresse de test s'affiche ensuite dans la pull request.

## À savoir
- L'adresse est publique : toute personne qui a le lien peut ouvrir l'application. Vos données n'y sont pas, elles restent dans chaque navigateur.
- Chaque adresse a ses propres données. Passer de l'adresse de test à l'adresse finale demande une sauvegarde, puis une restauration.
- Offre gratuite : trois adresses de test à la fois, sans garantie de service. Passez à l'offre Standard, payante, quand des revendeurs utilisent l'application au quotidien, ou s'il faut réserver l'accès à certaines personnes. À confirmer sur https://learn.microsoft.com/azure/static-web-apps/plans (consulté le 1er janvier 2027 par résumé de recherche).
