# Guide d'utilisation

[English](USAGE.md) | [日本語](USAGE.ja.md) | [Deutsch](USAGE.de.md) | Français | [简体中文](USAGE.zh_CN.md) | [Italiano](USAGE.it.md)

Les requêtes API autorisent uniquement `https://generativelanguage.googleapis.com/v1/models/{model}:generateContent` sur le port 443, sans informations utilisateur, requête, fragment ni redirection. Le test de connexion envoie une invite générique, pas d'e-mail. Les requêtes expirent après 30 secondes ; les erreurs sont affichées sans détails du serveur et la révision peut être relancée. Les endpoints enregistrés non autorisés sont refusés sans être modifiés. Les clés API sont masquées et stockées localement ; toute personne pouvant lire le profil peut les récupérer. Limitez les clés et renouvelez-les si elles sont exposées. Voir la [sécurité](doc/fr/SECURITY.md).

## Démarrage rapide

1. **Installer l'extension**
   - Installez l'extension dans Thunderbird (voir README.md pour les instructions d'installation)

2. **Configurer votre clé API et le point de terminaison**
   - Allez dans **Outils** → **Modules complémentaires et thèmes**
   - Trouvez **Gemini Mail Review** et cliquez sur **Préférences**
   - Entrez votre clé API Gemini
   - Sélectionnez un modèle ou saisissez un point de terminaison API personnalisé, puis enregistrez les paramètres
     - Par défaut : `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Pour utiliser un autre modèle, choisissez un identifiant disponible dans le [catalogue des modèles de l'API Gemini](https://ai.google.dev/gemini-api/docs/models) de Google.
     - Modèles disponibles : `gemini-3.5-flash-lite` et `gemini-3.8-flash`. L'ancien modèle par défaut `gemini-2.5-flash` est migré une fois lors de la mise à jour; les points de terminaison personnalisés et les autres paramètres sont conservés.
   - (Optionnel) Ajoutez des modèles de prompt personnalisés pour personnaliser la façon dont Gemini analyse vos e-mails
     - Vous pouvez enregistrer jusqu'à 3 modèles de prompt personnalisés avec des noms
     - Chaque modèle peut avoir un nom descriptif et des instructions personnalisées
     - **Support multilingue** : Écrivez votre prompt personnalisé dans n'importe quelle langue, et Gemini répondra dans cette même langue
       - Prompt en anglais → Résultats d'analyse en anglais
       - Prompt en japonais (日本語) → Résultats d'analyse en japonais (日本語)
       - Prompt en espagnol (Español) → Résultats d'analyse en espagnol (Español)
       - Cela fonctionne pour toute langue prise en charge par Gemini
     - Exemple pour la vérification d'e-mails professionnels (anglais) : "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Exemple pour la vérification d'e-mails professionnels (japonais) : "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - Cliquez sur **Tester la connexion** pour vérifier votre configuration
   - Cliquez sur **Enregistrer les paramètres**
   - La rétention du cache est de 7 jours par défaut et peut être réglée de 1 à 365 jours.
   - Dans **Protection de la confidentialité**, le champ « À », les citations reconnues et les sections de signature reconnues sont exclus par défaut. Le masquage des adresses e-mail et des numéros de téléphone est désactivé ; l'aperçu et le cache sont activés. Les options non définies dans les installations existantes utilisent ces valeurs par défaut ; les choix enregistrés sont conservés lors des mises à jour.
   - Désactiver **Enregistrer les résultats de révision dans le cache** supprime les entrées existantes et les hachages d'onglet.

   ![Settings Page](doc/images/settings-page.png)
   *Page de paramètres montrant la configuration de la clé API, les prompts personnalisés et d'autres options*

3. **Rédiger un e-mail**
   - Créez un nouvel e-mail ou répondez à un e-mail existant
   - Écrivez votre e-mail comme d'habitude

4. **Vérifier avant d'envoyer**
   - Avant de cliquer sur Envoyer, cliquez sur l'icône **Gemini Mail Review** dans la barre d'outils de la fenêtre de rédaction
   
   ![Compose Window with Icon](doc/images/compose-window-icon.png)
   *L'icône Gemini Mail Review dans la barre d'outils de la fenêtre de rédaction de Thunderbird*
   
   - La fenêtre contextuelle s'ouvre avec la sélection de modèle :
     - Sélectionnez un modèle de prompt personnalisé dans le menu déroulant (si vous en avez configuré)
     - Examinez et modifiez le prompt personnalisé si nécessaire
     - Cliquez sur **Analyser l'e-mail** pour démarrer l'analyse
   
   ![Template Selection](doc/images/popup-template-selection.png)
   *Fenêtre contextuelle montrant la sélection de modèle et l'éditeur de prompt personnalisé*
   
     - Avec l'aperçu activé par défaut, examinez le prompt traité exact et le modèle. **Envoyer à Gemini** approuve la requête ; **Annuler** n'envoie aucune requête API. La clé API n'est pas affichée et le prompt approuvé est envoyé sans modification.
   - Attendez l'analyse de l'IA (généralement 2 à 5 secondes)
   
   ![Analyzing](doc/images/popup-analyzing.png)
   *Analyse en cours*
   
   - Examinez les retours
   
   ![Analysis Results](doc/images/popup-results.png)
   *Retours et suggestions de l'IA affichés*

5. **Agir sur les retours**
   - **Envoyer l’original sans modification** : Envoie le message courant via Thunderbird ; les contrôles d'envoi habituels restent actifs
   - **Modifier l’e-mail** : Ferme la fenêtre de révision et revient au message inchangé
   - **Appliquer la suggestion** : Remplace uniquement le corps par la révision affichée et revient à la rédaction ; aucun envoi automatique

Si le message change après la révision, l'envoi et l'application sont bloqués jusqu'à ce que vous réexaminiez le contenu actuel. L'application est également désactivée si les filtres ont omis ou modifié le corps ou si le HTML contient des images ou des liens, afin d'éviter toute perte de contenu. Les réponses de Gemini sont traitées comme du texte non fiable ; les suggestions HTML sont échappées et jamais exécutées.

## Comprendre les résultats en cache

Lorsque vous analysez le même e-mail plusieurs fois, l'extension utilise une mise en cache intelligente pour économiser les appels API et fournir des retours instantanés.

### Réponse en cache
Lorsque vous examinez un e-mail que vous avez déjà analysé, vous verrez un indicateur de réponse en cache :

![Cached Result](doc/images/popup-cached-result.png)
*Résultat d'analyse en cache affiché instantanément avec l'indicateur "📦 Showing cached response"*

### Avertissement de contenu modifié
Si vous modifiez votre e-mail après l'avoir analysé, la vérification suivante n'affiche une ancienne analyse avec un avertissement que si le modèle/point de terminaison, le prompt personnalisé et les paramètres de confidentialité sont inchangés :

![Content Changed](doc/images/popup-content-changed.png)
*Analyse précédente affichée avec l'avertissement "⚠️ Email content has changed" et option pour demander une nouvelle analyse*

Cela vous permet de :
- Voir rapidement vos retours précédents
- Décider si vous avez besoin d'une nouvelle analyse pour vos modifications
- Cliquer sur "Request Again from Gemini" si vous souhaitez une nouvelle analyse du contenu mis à jour

## Confidentialité, aperçu et cache

La requête Gemini contient les instructions de révision de l'extension, le prompt personnalisé sélectionné, le sujet et le corps traité du message. Le champ « À » est omis par défaut ; les adresses reconnues des destinataires sont également retirées du sujet, du corps et du prompt personnalisé. Les citations reconnues dans les réponses/transferts et les sections de signature reconnues sont également supprimées par défaut. Les corps texte et HTML sont convertis en texte. Le masquage des adresses e-mail et des numéros de téléphone probables est désactivé par défaut.

Le filtrage est heuristique : des informations personnelles ou confidentielles peuvent passer et du texte peut être supprimé involontairement. Il ne garantit pas l'anonymisation. Examinez l'aperçu avant approbation et ne vous fiez pas à ces filtres pour les contenus hautement sensibles.

Le cache est activé par défaut et ne stocke que la réponse Gemini chiffrée et l'horodatage, pas directement le corps du message d'origine ni le prompt personnalisé. La réponse peut néanmoins contenir des informations personnelles ou confidentielles. Chaque révision est identifiée par un hachage du prompt traité exact, du point de terminaison du modèle et d'une empreinte de la configuration de confidentialité et des prompts personnalisés ; ce hachage est stocké comme clé du cache. Le chiffrement ne protège donc pas contre une personne ayant accès au profil Thunderbird.

Le cache contient au maximum 50 résultats récents et supprime les entrées expirées selon la période de rétention définie (7 jours par défaut, réglable de 1 à 365 jours). **Effacer toutes les données mises en cache** dans les paramètres supprime les entrées et les hachages d'onglet. Désactiver le cache supprime également ces données ; les requêtes en cours ne peuvent pas les enregistrer à nouveau. Sa réactivation repart d'un cache vide. À la première utilisation du cache après cette mise à jour, les anciennes entrées et les hachages d'onglet sont supprimés une fois, car les anciennes clés utilisaient un autre format de requête. La révision qui déclenche cette migration n'est volontairement pas mise en cache ; relancez-la pour enregistrer son résultat.

Gemini traite le contenu approuvé conformément à la [Politique de confidentialité de Google](https://policies.google.com/privacy). N'utilisez pas l'extension pour des contenus hautement confidentiels si ce traitement n'est pas acceptable.

## Exemples de cas d'utilisation

### Vérification des erreurs de grammaire
**Scénario** : Vous n'êtes pas sûr que votre e-mail contienne des fautes de frappe ou des erreurs de grammaire.

**Action** : Cliquez sur le bouton Gemini Mail Review. L'IA identifiera les erreurs d'orthographe et de grammaire et suggérera des corrections.

### Vérification du ton professionnel
**Scénario** : Vous envoyez un e-mail professionnel important et voulez vous assurer qu'il semble professionnel.

**Action** : Utilisez la fonction de vérification pour obtenir des retours sur le ton et le professionnalisme. L'IA vous dira si le ton est approprié ou si des ajustements sont nécessaires.

### Détection des pièces jointes manquantes
**Scénario** : Vous avez mentionné "voir ci-joint" dans votre e-mail mais avez oublié de joindre le fichier.

**Action** : L'IA peut détecter lorsque vous faites référence à des pièces jointes et vous alerter si aucune n'est jointe (remarque : cela nécessite que le contenu de l'e-mail mentionne des pièces jointes).

### Vérification de la clarté
**Scénario** : Vous avez écrit un e-mail complexe et voulez vous assurer qu'il est clair.

**Action** : La vérification identifiera les sections peu claires et suggérera des moyens d'améliorer la clarté et la concision.

### Vérification d'e-mails multilingues
**Scénario** : Vous écrivez des e-mails dans des langues autres que l'anglais et souhaitez une analyse dans votre langue maternelle.

**Action** : Créez un modèle de prompt personnalisé dans votre langue préférée. L'IA analysera votre e-mail et fournira des retours dans cette même langue. Par exemple :
- Écrivez votre prompt personnalisé en japonais → Obtenez des résultats d'analyse en japonais
- Écrivez votre prompt personnalisé en espagnol → Obtenez des résultats d'analyse en espagnol
- Écrivez votre prompt personnalisé en français → Obtenez des résultats d'analyse en français

**Exemples de prompts personnalisés par langue** :

**Japonais (日本語)** :
```
このメールを分析して、以下の点を確認してください：
- 文法とスペルミス
- 敬語の適切な使用
- ビジネスメールとしての適切さ
- 言い回しの自然さ
問題点があれば、理由と修正案を日本語で提示してください。
```

**Espagnol (Español)** :
```
Analiza este correo electrónico y verifica:
- Gramática y ortografía
- Tono profesional
- Claridad del mensaje
- Posibles problemas
Proporciona comentarios y sugerencias en español.
```

**Français (Français)** :
```
Analysez cet e-mail et vérifiez:
- La grammaire et l'orthographe
- Le ton professionnel
- La clarté du message
- Les problèmes potentiels
Fournissez des commentaires et des suggestions en français.
```

## Comprendre les résultats de la vérification

L'analyse de l'IA comprend généralement :

- **✓ Retours positifs** : Ce qui fonctionne bien dans votre e-mail
- **⚠️ Avertissements** : Des choses qui pourraient être préoccupantes mais ne sont pas nécessairement des erreurs
- **❌ Problèmes** : Des problèmes qui devraient être résolus avant l'envoi
- **💡 Suggestions** : Des recommandations spécifiques pour l'amélioration

## Conseils pour de meilleurs résultats

1. **Écrivez d'abord, vérifiez ensuite** : Terminez votre e-mail avant d'exécuter la vérification pour obtenir des retours plus complets
2. **Utilisez des sujets descriptifs** : Incluez une ligne d'objet pour une meilleure analyse contextuelle
3. **Vérifiez régulièrement** : Prenez l'habitude de vérifier les e-mails importants avant de les envoyer
4. **Ne comptez pas trop dessus** : Utilisez l'IA comme un assistant utile, pas comme un remplacement de votre jugement
5. **Conscience de la confidentialité** : N'oubliez pas que votre e-mail est envoyé à l'API de Google pour analyse

## Dépannage

### Aucun résultat d'analyse
- Vérifiez votre connexion Internet
- Vérifiez que votre clé API est correctement configurée
- Assurez-vous de ne pas avoir dépassé les limites de débit de l'API

### Réponse lente
- Les grands e-mails prennent plus de temps à analyser
- Les temps de réponse de l'API peuvent varier en fonction de la charge du serveur
- Envisagez de vérifier les sections séparément pour les très longs e-mails

### Suggestions inexactes
- L'IA est utile mais pas parfaite
- Utilisez votre jugement lors de l'évaluation des suggestions
- Le contexte compte - vous connaissez votre destinataire mieux que l'IA

### Problèmes de clé API
- Assurez-vous que votre clé API est valide et active
- Vérifiez que vous n'avez pas dépassé votre quota
- Générez une nouvelle clé si l'ancienne ne fonctionne pas

## Confidentialité et sécurité

- **Ce qui est envoyé** : Le prompt approuvé avec les instructions de révision, le prompt personnalisé éventuel, le sujet et le corps traité ; le champ « À » est omis par défaut.
- **Ce qui n'est pas envoyé** : Les pièces jointes et la clé API dans l'aperçu ou le prompt (elle est envoyée séparément dans l'en-tête de la requête).
- **Stockage local** : La clé API et le cache se trouvent dans le profil Thunderbird. Le cache conserve les réponses chiffrées et les horodatages ; l'accès au profil reste un risque.
- **Filtres de confidentialité** : La détection des citations/signatures et le masquage facultatif sont heuristiques et peuvent laisser passer des informations ou supprimer du texte.
- **Transmission** : Via HTTPS à l'API Gemini de Google ; consultez la [Politique de confidentialité de Google](https://policies.google.com/privacy).
- **Traitement des données** : Selon les [conditions de l'API Gemini](https://ai.google.dev/gemini-api/terms), Google peut utiliser les contenus et réponses des services gratuits pour améliorer ses produits, et des personnes peuvent les examiner. N'envoyez pas d'informations personnelles, confidentielles ou sensibles aux services gratuits. Selon les conditions des services payants, Google n'utilise pas les prompts ni les réponses pour améliorer ses produits, mais peut les journaliser pendant une durée limitée pour prévenir les abus, assurer la sécurité et répondre aux obligations légales de divulgation. Une participation distincte au [partage des données ou au Contributor Tier](https://aistudio.google.com/docs/logs-policy) peut autoriser l'amélioration des produits selon les conditions des services gratuits. Un service payant ne signifie ni absence de conservation ni autorisation inconditionnelle d'envoyer des informations confidentielles. Les conditions et traitements peuvent varier selon la région, le contrat et la facturation ; vérifiez les conditions en vigueur et les paramètres de votre compte. Le masquage et l'exclusion des citations ne garantissent pas la suppression complète des informations personnelles ou confidentielles.

## Utilisation et limites de l'API

Les limites de débit varient selon le modèle et le niveau du compte et peuvent changer. En cas de limitation, consultez les [limites de débit actuelles de l’API Gemini](https://ai.google.dev/gemini-api/docs/rate-limits) et le quota de votre compte.

## Meilleures pratiques

1. **Vérification avant le vol** : Vérifiez toujours avant d'envoyer des e-mails importants
2. **Vérifications multiples** : Si vous apportez des modifications importantes après une vérification, vérifiez à nouveau
3. **Apprenez des retours** : Faites attention aux problèmes courants que l'IA identifie dans votre écriture
4. **Combinez avec la relecture** : Utilisez la vérification de l'IA en plus de votre propre relecture
5. **Conscience du contexte** : Ajoutez du contexte dans votre e-mail si nécessaire pour une meilleure analyse

## Demandes de fonctionnalités et retours

Si vous avez des suggestions ou trouvez des problèmes, veuillez les signaler sur le dépôt GitHub du projet.
