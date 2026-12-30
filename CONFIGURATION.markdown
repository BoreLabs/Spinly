# Connecter Spinly à Google Drive sans abonnement

GitHub Pages conserve la version locale. La version connectée utilise une adresse gratuite workers.dev pour le site et son API. Utilise cette adresse sur tous tes appareils. Le compte Google propriétaire est le seul autorisé. Les deux versions gardent leurs données séparées. Les imports locaux existants ne sont pas envoyés automatiquement.

## 1. Créer les comptes

Crée un [compte Google](https://accounts.google.com/signup) et un [compte Cloudflare](https://dash.cloudflare.com/sign-up). Confirme les adresses. Reste sur Workers Free et sur le niveau standard gratuit de Drive. Ne lie aucun compte de facturation, ne souscris pas à Workers Paid, Google One ou à une offre d’essai payante. Aucun domaine personnalisé, R2, KV ou D1 n’est nécessaire. Si un écran demande une carte, quitte ce parcours.

## 2. Déployer la version privée

Sur ce PC, ouvre PowerShell dans le dossier du projet. Les commandes suivantes nécessitent Node.js 22 ou 24. Vérifie que le compte Cloudflare est gratuit et qu’il ne contient pas déjà un autre Worker nommé spinly. Si Cloudflare demande de choisir un sous-domaine workers.dev, choisis un nom disponible.

```powershell
npm.cmd exec --yes --package=wrangler@4.177.0 -- wrangler login
npm.cmd exec --yes --package=wrangler@4.177.0 -- wrangler whoami
node cloud/build.mjs
npm.cmd exec --yes --package=wrangler@4.177.0 -- wrangler deploy
```

Autorise Wrangler dans le navigateur. Relève l’adresse de déploiement, par exemple `https://spinly.mon-espace.workers.dev`. À ce stade la page indique que la configuration est attendue. Ne mets aucun secret dans le code ou dans le chat.

## 3. Préparer Google

1. Dans la [console Google Cloud](https://console.cloud.google.com/projectcreate), crée le projet Spinly puis sélectionne-le. [Active Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
2. Ouvre [Google Auth Platform](https://console.cloud.google.com/auth/overview), puis Premiers pas si nécessaire. Choisis Spinly, ton adresse d’assistance, l’audience Externe et ton adresse de contact.
3. Dans Audience, reste en mode Test et ajoute comme utilisateur test le compte Google dédié.
4. Dans Accès aux données, sélectionne uniquement openid, userinfo.email et `https://www.googleapis.com/auth/drive.file`. Cette dernière autorisation limite l’accès aux fichiers utilisés par Spinly.
5. Dans [Clients](https://console.cloud.google.com/auth/clients), crée un client OAuth de type Application Web. Dans les URI de redirection autorisés, colle l’adresse exacte du Worker suivie de `/api/callback`, sans barre finale. Exemple fictif : `https://spinly.mon-espace.workers.dev/api/callback`. Les origines JavaScript ne sont pas nécessaires.
6. Télécharge le JSON du client dès sa création. Garde-le dans un dossier privé hors du projet, par exemple Téléchargements. Ce fichier contient le secret Google. N’envoie jamais ce fichier sur GitHub ou en message.

## 4. Enregistrer les secrets

Dans le même terminal, exécute la commande suivante.

```powershell
node cloud/configure.mjs
```

Saisis l’URL workers.dev, ton adresse Google et le chemin du fichier JSON. Vérifie le compte Cloudflare avant de confirmer. L’assistant crée une clé aléatoire et transmet les valeurs à Wrangler par l’entrée standard. Chaque exécution remplace la clé et invalide les sessions précédentes.

## 5. Vérifier la connexion

Ouvre l’adresse workers.dev, choisis Continuer avec Google et autorise ton compte dédié. Vérifie la création du dossier Spinly dans Mon Drive. Ajoute un album avec un petit fichier audio personnel. Sur téléphone, ouvre la même adresse avec le même compte puis vérifie la lecture et le déplacement dans la piste. Dans Collection, Actualiser recharge les changements et Déconnexion efface la session sur cet appareil.

## Limites de cette première version

- En mode Test Google, le jeton de renouvellement avec Drive expire généralement après sept jours. Après validation, dans Audience, étudie le passage en production et les exigences affichées par Google. Reconnecte-toi ensuite. Spinly fixe sa propre session à 30 jours maximum. [Règles OAuth](https://developers.google.com/identity/protocols/oauth2#expiration).
- Les fichiers du dossier sont liés par catalogue.json. Ne modifie pas ce fichier à la main. Pas de migration automatique des dossiers Drive existants. Évite les imports simultanés sur plusieurs appareils. Actualise avant une nouvelle modification.
- Un fichier doit peser au plus 95 Mo. Laisse la page ouverte pendant les transferts. Les anciens fichiers remplacés et les transferts partiels peuvent rester dans Drive. Conserve une sauvegarde de tes originaux. Les imports nécessitent encore au moins une piste par nouvel album.
- Le stockage de Google est partagé entre Gmail, Photos et Drive. Surveille [ton espace](https://one.google.com/storage). En cas de quota atteint, attends son renouvellement ou libère de la place. [Limites Workers](https://developers.cloudflare.com/workers/platform/limits/) et [quotas Drive](https://developers.google.com/workspace/drive/api/guides/limits).
- Les fonctionnalités de partage familial et d’écoute hors connexion ne sont pas activées. Pour retirer l’autorisation Drive, utilise les [connexions de ton compte Google](https://myaccount.google.com/connections).

## 6. Mettre à jour la version connectée

Une publication GitHub Pages ne redéploie pas le Worker. Après une modification dans ce projet, vérifie le compte Wrangler, puis exécute les commandes ci-dessous depuis le dossier Spinly. Le déploiement compile les fichiers de l’interface et conserve les secrets existants.

```powershell
node --test cloud/worker.test.mjs
node cloud/build.mjs
npm.cmd exec --yes --package=wrangler@4.177.0 -- wrangler deploy --dry-run
npm.cmd exec --yes --package=wrangler@4.177.0 -- wrangler deploy
```

Ne relance pas la configuration des secrets à chaque mise à jour. Pour vérifier visuellement la platine avant d’importer des morceaux, ouvre « À propos », puis « Aperçu silencieux ».

## 7. Résoudre les problèmes courants

| Symptôme | Vérification |
| --- | --- |
| La connexion attend la configuration | Vérifie que le Worker spinly possède les cinq secrets APP_ORIGIN, OWNER_EMAIL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET et SESSION_KEY. |
| Google affiche `redirect_uri_mismatch` | Compare l’adresse du Worker et l’URI autorisée. Le suffixe doit être exactement `/api/callback`. |
| Google refuse la connexion en mode test | Ajoute le compte propriétaire aux utilisateurs test du projet Google puis réessaie. |
| Spinly refuse le compte | Reconnecte-toi avec l’adresse utilisée lors de la configuration du Worker. |
| Les données diffèrent entre téléphone et PC | Utilise la même adresse workers.dev et le même compte. Choisis « Collection » puis « Actualiser ». |
| Le quota est atteint | Vérifie les tableaux de bord avant de réessayer. Ne valide aucun passage à une offre payante. |

Pour des détails techniques, consulte [les secrets Workers](https://developers.cloudflare.com/workers/configuration/secrets/) et [OAuth pour applications Web](https://developers.google.com/identity/protocols/oauth2/web-server).
