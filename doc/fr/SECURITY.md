# Politique de sécurité

[English](../en/SECURITY.md) | [日本語](../ja/SECURITY.md) | [Deutsch](../de/SECURITY.md) | Français | [简体中文](../zh_CN/SECURITY.md)

## Stockage de données et confidentialité

Ce module complémentaire stocke les données suivantes localement dans browser.storage.local de Thunderbird :

### Données stockées

1. **Clé API** (`geminiApiKeyEncrypted`)
   - Votre clé API Google Gemini
   - Chiffrée avec AES-GCM et une clé dérivée d'informations publiques et d'un sel stocké ; ce n'est pas un coffre de secrets
   - La clé spécifique au profil est dérivée à l'aide de PBKDF2 avec 100 000 itérations
   - La clé de chiffrement est basée sur l'ID d'exécution du navigateur et un sel aléatoire
   - Jamais transmise à aucun serveur sauf l'API Gemini de Google
   - Les clés non chiffrées héritées sont automatiquement migrées lors de la prochaine sauvegarde

2. **Point de terminaison API** (`geminiApiEndpoint`)
   - L'URL du point de terminaison de l'API Gemini
   - Stockée en texte brut (non sensible)
   - Validée pour garantir le protocole HTTPS et uniquement les domaines Google
   - Protégée contre les attaques SSRF

3. **Modèles de prompt personnalisés** (`customPromptTemplatesEncrypted`)
   - Jusqu'à 3 modèles de prompt personnalisés avec noms et contenu
   - Chiffrés avec la même clé de paramètres que la clé API
   - Même clé de chiffrement que la clé API
   - Un filtrage limité de motifs connus est appliqué ; cela ne prévient pas toutes les attaques par injection de prompt
   - Limités à 100 caractères pour les noms et 5000 caractères pour le contenu
   - Les modèles non chiffrés hérités sont automatiquement migrés lors de la prochaine sauvegarde

4. **Cache d'e-mails** (`geminiCache`)
   - Stocke uniquement la réponse Gemini et l'horodatage ; la réponse peut contenir des informations personnelles ou confidentielles
   - Ne stocke directement ni le corps du message d'origine ni le prompt personnalisé
   - Chaque entrée est chiffrée avec AES-GCM. La clé de cache comprend des hachages du prompt exact de la requête, du point de terminaison et d'une empreinte de configuration (y compris les paramètres de confidentialité et de prompts personnalisés) ; cette clé est également stockée et ne protège donc pas contre une personne ayant accès au profil
   - Limité à 50 entrées les plus récentes
   - Expire automatiquement en fonction du paramètre de rétention du cache (par défaut : 7 jours)
   - Le cache est activé par défaut. Le désactiver supprime les entrées existantes et les hachages d'onglet ; les requêtes en cours ne peuvent pas les recréer ensuite
   - Une migration unique du schéma efface les anciennes entrées de cache et les hachages d'onglet, car leurs clés utilisaient un autre format de requête (`privacyCacheSchemaVersion`)
   - Peut également être effacé manuellement via les paramètres

5. **Derniers hachages vérifiés** (`lastCheckedHashes`)
   - Pour chaque onglet, un enregistrement comprenant l'identifiant de l'onglet, les hachages du cache/de configuration, le point de terminaison, l'horodatage et la version du format pour détecter les changements
   - Limité à 20 entrées les plus récentes
   - Non chiffré
   - Ne stocke pas directement le texte du message d'origine ni le prompt

6. **Sel de chiffrement du profil** (`profileEncryptionSalt`)
   - Sel aléatoire de 16 octets utilisé pour la dérivation de clé
   - Généré une fois par profil
   - Stocké sous forme de chaîne base64
   - Utilisé pour dériver la clé de chiffrement spécifique au profil

## Implémentation du chiffrement

### Algorithme de chiffrement

- **Algorithme** : AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Taille de clé** : 256 bits
- **Taille IV** : 12 octets (96 bits), générés aléatoirement pour chaque chiffrement
- **Authentification** : Balise d'authentification intégrée avec AES-GCM

### Dérivation de clé

1. **Clé spécifique au profil** (pour les paramètres) :
   - Dérivée à l'aide de PBKDF2 avec SHA-256
   - Itérations : 100 000 (l'identifiant fixe et le sel stocké ne sont pas secrets)
   - Sel : Sel aléatoire de 16 octets, unique par profil
   - Matériau de base : identifiant fixe de l'extension dans le manifeste (non secret)

2. **Clé spécifique à la requête** (pour le cache) :
   - Dérivée à l'aide de PBKDF2 avec SHA-256
   - Itérations : 10 000 (inférieur pour les performances, toujours sécurisé)
   - Sel : Chaîne fixe pour la cohérence
   - Matériau de base : ID de requête (hachages du prompt, du point de terminaison et de l'empreinte de configuration)

### Rétrocompatibilité

- Détecte et déchiffre automatiquement les données non chiffrées héritées
- Migre vers le format chiffré lors de la prochaine sauvegarde
- Les données de paramètres chiffrées ne sont pas perdues pendant la migration ; la migration distincte et unique du schéma du cache supprime les anciennes entrées et les hachages d'onglet.

## Mesures de sécurité

### Avantages du chiffrement

1. **Protection améliorée des données**
   - Les clés API et les prompts personnalisés ne sont plus stockés en texte brut
   - Les réponses Gemini et horodatages mis en cache sont chiffrés ; la clé de cache enregistrée permet toutefois de dériver la clé de chiffrement
   - Ne protège pas contre l'accès au répertoire du profil

2. **Chiffrement spécifique au profil**
   - Le sel peut être copié avec les données
   - Avec l'identifiant fixe et le sel, les données peuvent être déchiffrées dans un autre profil
   - Ce n'est pas une isolation par clé secrète

3. **Chiffrement du cache spécifique à la requête**
   - Chaque réponse stockée est chiffrée avec une clé dérivée de la clé de cache
   - La clé comprend le prompt, le point de terminaison et une empreinte de configuration, et est stockée comme clé du cache ; toute personne ayant accès au profil peut dériver la même clé
   - Le chiffrement ne protège pas les données du cache contre l'accès au répertoire du profil

### Validation et nettoyage des entrées

1. **Validation du point de terminaison API**
   - Doit utiliser le protocole HTTPS
   - Ne peut pas être localhost ou des adresses IP privées
   - Seulement `generativelanguage.googleapis.com` sur le port 443 et `/v1/models/{model}:generateContent`

2. **Nettoyage du contenu**
   - Le contenu de l'e-mail est nettoyé avant d'être envoyé à l'API
   - Supprime les motifs d'injection de prompt courants
   - Limite la longueur du contenu à 10 000 caractères
   - Supprime les blocs de code Markdown et les balises d'instruction
   - Supprime les motifs de jailbreak de l'IA (par exemple, "ignorer les instructions précédentes")

3. **Nettoyage des prompts personnalisés**
   - Limité à 5 000 caractères
   - Supprime les motifs d'injection de prompt
   - Noms de modèles limités à 100 caractères

4. **Prévention XSS**
   - Les résultats d'analyse sont affichés en utilisant `textContent` (pas `innerHTML`)
   - Aucun HTML généré par l'utilisateur n'est rendu

### Sécurité du cache

1. **Chiffrement**
   - Chaque réponse et horodatage est chiffré avec AES-GCM à l'aide d'une clé dérivée de la clé de cache
   - La clé de cache comprend le prompt, le point de terminaison et l'empreinte de configuration, et est stockée ; le chiffrement ne protège pas contre l'accès au profil

2. **Expiration automatique**
   - Les données mises en cache expirent automatiquement après la période de rétention configurée
   - Rétention par défaut : 7 jours (configurable de 1 à 365 jours)
   - Les entrées expirées sont automatiquement nettoyées

3. **Effacement manuel du cache**
   - Les utilisateurs peuvent effacer manuellement toutes les données mises en cache via les paramètres
   - Inclut une boîte de dialogue de confirmation pour éviter la suppression accidentelle

4. **Limites de taille**
   - Cache limité à 50 entrées les plus récentes
   - Les entrées les plus anciennes sont automatiquement supprimées lorsque la limite est atteinte

5. **Contrôle du cache**
   - Le cache est activé par défaut et peut être désactivé dans les paramètres
   - Sa désactivation supprime les entrées existantes et les hachages d'onglet ; les requêtes en cours ne peuvent plus enregistrer de données après ce changement
   - Sa réactivation repart d'un cache vide

## Considérations de confidentialité

### Transmission de données

- Le prompt réel, qui contient les instructions de révision, le prompt personnalisé éventuel, le sujet et le corps traité du message, est transmis à l'API Gemini de Google
- Le champ « À » est omis par défaut ; les adresses reconnues des destinataires sont aussi retirées du sujet, du corps et du prompt personnalisé. Les citations reconnues et les sections de signature reconnues sont également exclues par défaut.
- L'aperçu de la requête API est activé par défaut et affiche le prompt exact et le modèle avant approbation
- La clé API est envoyée uniquement dans l'en-tête de la requête et ne figure ni dans l'aperçu ni dans le cache
- Les corps texte et HTML sont traités ; la détection des citations/signatures et le masquage facultatif sont heuristiques et ne garantissent pas la suppression de toutes les informations personnelles ou confidentielles. Le masquage des adresses e-mail et des numéros de téléphone est désactivé par défaut.
- Les données sont envoyées via HTTPS
- Soumis à la [Politique de confidentialité de Google](https://policies.google.com/privacy)

### Stockage de données

- Toutes les données sont stockées localement dans le répertoire de profil de Thunderbird
- Aucune donnée n'est transmise à des tiers sauf l'API Gemini de Google
- **La clé API et les prompts personnalisés sont chiffrés**
- **Seuls la réponse Gemini et l'horodatage sont mis en cache**, pas le corps du message d'origine ni le prompt personnalisé
- La réponse peut néanmoins contenir des informations personnelles ou confidentielles. Elle est chiffrée, mais la clé de cache enregistrée permet de dériver la clé de chiffrement et ne protège pas contre l'accès au profil.

### Recommandations pour les e-mails sensibles

Pour les e-mails contenant des informations sensibles ou confidentielles :

1. **Effacer régulièrement le cache**
   - Utiliser le bouton "Effacer toutes les données mises en cache" dans les paramètres
   - Envisager d'effacer le cache après avoir traité des e-mails sensibles

2. **Réduire la rétention du cache**
   - Définir la rétention du cache sur 1 jour pour un travail sensible
   - Configurable dans Paramètres → Jours de rétention du cache

3. **Désactiver la mise en cache**
   - Désactiver « Enregistrer les résultats de révision dans le cache » dans les paramètres ; les réponses existantes et les hachages d'onglet seront supprimés
   - La réactivation repart d'un cache vide

4. **Vérifier avant l'envoi**
   - Laisser l'aperçu de la requête API activé et en vérifier le contenu avant approbation
   - Ne pas supposer que les filtres automatiques ont supprimé toutes les informations personnelles ou confidentielles

5. **Consulter la politique de confidentialité**
   - Comprendre que le contenu des e-mails est envoyé au service d'IA de Google
   - Consulter les pratiques de traitement des données de Google

6. **Envisager de ne pas utiliser le module complémentaire**
   - Pour les e-mails hautement confidentiels, envisager de ne pas utiliser la révision par IA
   - S'appuyer plutôt sur une révision manuelle

## Signalement des vulnérabilités de sécurité

Si vous découvrez une vulnérabilité de sécurité dans ce module complémentaire, veuillez la signaler en :

1. Ouvrant un problème GitHub avec la balise `security`
2. Fournissant des informations détaillées sur la vulnérabilité
3. Ne divulguant pas publiquement la vulnérabilité jusqu'à ce qu'elle ait été corrigée

## Limitations

### Sécurité du stockage du navigateur

- **Chiffrement**
  - Les clés API et les prompts personnalisés sont chiffrés avec AES-GCM
  - Les réponses Gemini et horodatages mis en cache sont chiffrés, mais la clé de cache contenant les hachages du prompt, du point de terminaison et de configuration est stockée dans le profil
- Cependant, les clés de chiffrement sont dérivées d'identifiants d'exécution
  - Quelqu'un ayant accès à votre profil Thunderbird peut potentiellement accéder aux données
  - Le chiffrement fournit une protection supplémentaire mais n'est pas un chiffrement de bout en bout
- Le stockage est propre à chaque extension ; l'accès au profil reste un risque

### Limitations du chiffrement

- **Dérivation de clé** : Les clés de chiffrement sont dérivées de l'ID d'exécution du navigateur et des sels
  - Pas aussi fort que les mots de passe fournis par l'utilisateur
  - Ne protège pas contre une personne pouvant lire le profil
  - Ne protège pas contre les attaquants déterminés avec un accès système complet

- **Pas de mot de passe principal** : Contrairement à un gestionnaire de mots de passe, il n'y a pas de mot de passe principal
  - Compromis entre convivialité et sécurité
  - Les utilisateurs n'ont pas besoin d'entrer un mot de passe à chaque fois
  - Mais le chiffrement est automatique et transparent

### Pas de chiffrement de bout en bout

- Le contenu de l'e-mail est transmis aux serveurs de Google
- Le contenu n'est pas chiffré de bout en bout (au-delà de HTTPS en transit)
- Google peut traiter et analyser les données selon sa politique de confidentialité

### Sécurité du système local

- La sécurité dépend de la sécurité de votre système local
- Les logiciels malveillants ou l'accès non autorisé à votre ordinateur pourraient exposer les données stockées
- Gardez votre système sécurisé avec un antivirus à jour et des correctifs de sécurité
- Utilisez le chiffrement de disque pour une protection supplémentaire

## Meilleures pratiques

1. **Gestion de la clé API**
   - Traitez votre clé API comme un mot de passe
   - Ne partagez pas votre clé API
   - Faites pivoter votre clé API périodiquement
   - Utilisez les restrictions de clé API dans Google Cloud Console

2. **Sécurité du système**
   - Gardez Thunderbird à jour
   - Gardez votre système d'exploitation à jour
   - Utilisez des mots de passe/chiffrement forts pour votre compte utilisateur
   - Activez le chiffrement de disque si vous traitez des données sensibles

3. **Gestion du cache**
   - Effacez régulièrement le cache pour les e-mails sensibles
   - Ajustez la période de rétention en fonction de vos besoins de sécurité
   - Surveillez les données mises en cache

4. **Sensibilisation à la confidentialité**
   - Comprenez que les services d'IA traitent vos données
   - Consultez régulièrement la politique de confidentialité de Google
   - Soyez conscient du contenu que vous soumettez pour analyse

## Mises à jour et maintenance

- Les améliorations de sécurité sont en cours
- Vérifiez régulièrement les mises à jour
- Consultez le journal des modifications pour les correctifs liés à la sécurité
- Signalez toute préoccupation de sécurité via les problèmes GitHub

## Clé API et protection des requêtes

- La clé API reste stockée dans `browser.storage.local`. Les clés chiffrées existantes et les anciennes clés non chiffrées restent prises en charge ; l'enregistrement conserve le format chiffré existant et supprime l'ancienne valeur après réussite.
- L'initialisation du sel des paramètres et leur enregistrement sont coordonnés entre les fenêtres de l'extension ; les sels et paramètres chiffrés existants restent compatibles. Un sel manquant ou invalide ou un échec de déchiffrement ne remplace pas les paramètres chiffrés. S'ils sont illisibles, restaurez le profil Thunderbird à partir d'une sauvegarde. Les anciennes valeurs en clair ne sont supprimées qu'après l'enregistrement et la vérification des valeurs chiffrées.
- Le stockage des extensions Thunderbird ne fournit pas de coffre de secrets géré par le système d'exploitation. Le mécanisme AES-GCM existant dérive sa clé de l'identifiant d'exécution de l'extension et d'un sel conservé dans le même profil ; il ne protège donc pas la clé contre une personne ou un logiciel pouvant lire le profil Thunderbird. Il s'agit d'un risque résiduel ; aucun nouveau mécanisme de chiffrement n'est ajouté.
- Les requêtes sont limitées à HTTPS sur le port 443 vers `generativelanguage.googleapis.com` et au chemin `/v1/models/{model}:generateContent`. Les informations utilisateur, paramètres de requête et fragments sont refusés ; les redirections ne sont pas suivies.
- Le test de connexion des paramètres et la révision des e-mails utilisent le même code de requête. La clé est envoyée dans l'en-tête `x-goog-api-key`, jamais dans l'URL. Le test de connexion envoie uniquement une invite de test générique, pas le contenu d'un e-mail.
- Les requêtes et la lecture du corps de réponse expirent après 30 secondes. Les erreurs affichées sont des messages génériques localisés ; les réponses brutes du serveur, les clés API et le contenu des e-mails ne figurent ni dans les messages d'erreur ni dans les journaux de requêtes.

## Traitement des données par l'API Gemini de Google

Selon les [conditions de l'API Gemini](https://ai.google.dev/gemini-api/terms), Google peut utiliser les contenus et réponses des services gratuits pour améliorer ses produits, et des personnes peuvent les examiner. N'envoyez pas d'informations personnelles, confidentielles ou sensibles aux services gratuits.

Selon les conditions des services payants, Google n'utilise pas les prompts ni les réponses pour améliorer ses produits, mais peut les journaliser pendant une durée limitée pour prévenir les abus, assurer la sécurité et répondre aux obligations légales ou réglementaires de divulgation. Une participation distincte au [partage des données ou au Contributor Tier](https://aistudio.google.com/docs/logs-policy) peut autoriser l'amélioration des produits selon les conditions des services gratuits. Un service payant ne signifie ni absence de conservation ni autorisation inconditionnelle d'envoyer des informations confidentielles.

Les conditions et traitements peuvent varier selon la région, le contrat et la configuration de facturation ; vérifiez les conditions en vigueur et les paramètres de votre compte. Ce module ne peut ni déterminer ni garantir le traitement par Google. Le masquage et l'exclusion des citations ne garantissent pas la suppression complète des informations personnelles ou confidentielles.

## Sécurité de l'envoi et des suggestions

- **Envoyer l’original sans modification** utilise `compose.sendMessage` de Thunderbird pour l'onglet de rédaction révisé et nécessite `compose.send`. Les contrôles et confirmations habituels de Thunderbird restent actifs. Une annulation ou une erreur SMTP est signalée ; le module ne réessaie pas automatiquement.
- **Appliquer la suggestion** appelle `compose.setComposeDetails` avec le corps uniquement : les destinataires, l'objet, l'identité et les pièces jointes ne sont pas réécrits. La sortie HTML est échappée comme du texte et n'est jamais exécutée.
- La réponse Gemini structurée (`review`, `revisedBody`, `revisionNeeded`) est validée avant affichage. Un instantané du message est vérifié avant l'envoi ou l'application ; un message modifié doit être réexaminé. L'application est désactivée si les filtres ont changé le corps ou si le HTML contient des images ou des liens, afin d'éviter toute perte de contenu.
- La version de schéma 4 efface une fois les anciennes réponses en cache et les hachages d'onglet. Les nouvelles entrées incluent le corps suggéré et restent soumises au chiffrement, à l'expiration et aux contrôles de suppression existants.
