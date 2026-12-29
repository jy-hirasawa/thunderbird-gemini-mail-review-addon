# Gemini Mail Review - Extension Thunderbird

Une extension Thunderbird qui utilise l'IA Gemini de Google pour vérifier vos e-mails avant de les envoyer. Obtenez des commentaires intelligents sur l'orthographe, la grammaire, le ton, la clarté et les problèmes potentiels.

[English](README.md) | [日本語](README.ja.md) | [Deutsch](README.de.md) | Français | [简体中文](README.zh_CN.md) | [Italiano](README.it.md)

## Fonctionnalités

- 🤖 **Révision alimentée par l'IA**: Utilise l'API Gemini de Google pour analyser vos e-mails
- ✅ **Vérifications complètes**: Vérifie l'orthographe, la grammaire, le ton, le professionnalisme et la clarté
- ⚠️ **Détection de problèmes**: Identifie les problèmes potentiels comme les pièces jointes manquantes ou les messages peu clairs
- 🎯 **Facile à utiliser**: Cliquez simplement sur l'icône de l'extension dans la fenêtre de rédaction
- 🛡️ **Options de confidentialité** : Exclure les destinataires, les citations reconnues ou les signatures ; masquer éventuellement les adresses e-mail et les numéros de téléphone
- 👀 **Aperçu de la requête** : Examiner le prompt traité exact et le modèle sélectionné avant l'envoi
- ✉️ **Actions après révision** : Envoyer le message original via Thunderbird, revenir au brouillon inchangé ou appliquer la révision structurée de Gemini ; les suggestions affectées par les filtres de confidentialité doivent être vérifiées manuellement
- 🔒 **Stockage local** : Les clés API et les données en cache sont stockées localement dans Thunderbird ; voir les limites ci-dessous
- 📦 **Mise en cache intelligente**: Met automatiquement en cache les réponses pour éviter les appels API redondants pour le même contenu d'e-mail

## Installation

### Depuis une version publiée

1. Téléchargez la dernière version depuis https://github.com/jy-hirasawa/thunderbird-gemini-mail-review-addon/releases/
2. Ouvrez Thunderbird
3. Allez dans **Outils** → **Modules complémentaires et thèmes** (ou appuyez sur `Ctrl+Maj+A`)
4. Cliquez sur l'icône d'engrenage ⚙️ et sélectionnez **Installer un module depuis un fichier**
5. Sélectionnez le fichier `.xpi` téléchargé

### Exigences

- Version minimale d’installation : Thunderbird 102.0 (déclaration du manifeste ; cela ne signifie pas que chaque version de Thunderbird a été testée en conditions réelles)
- Recommandé : la dernière mise à jour de maintenance de la série Thunderbird 153 ESR ou la dernière version standard ; voir les [notes de version de Thunderbird](https://www.thunderbird.net/en-US/thunderbird/releases/)
- Manifest Version 2 est conservé
- Une clé API Google Gemini (version gratuite disponible)

## Configuration

1. Obtenez une clé API Gemini:
   - Visitez [Google AI Studio](https://aistudio.google.com/apikey)
   - Connectez-vous avec votre compte Google
   - Cliquez sur **Créer une clé API**
   - Copiez la clé générée

2. Configurez l'extension:
   - Dans Thunderbird, allez dans **Outils** → **Modules complémentaires et thèmes**
   - Trouvez **Gemini Mail Review** dans votre liste d'extensions
   - Cliquez sur **Options** ou **Préférences**
   - Collez votre clé API
   - Sélectionnez un modèle ou saisissez un point de terminaison API personnalisé, puis enregistrez les paramètres
     - Par défaut: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Modèles disponibles : `gemini-3.5-flash-lite` et `gemini-3.8-flash`. L'ancien modèle par défaut `gemini-2.5-flash` est migré une fois lors de la mise à jour; les points de terminaison personnalisés et les autres paramètres sont conservés.
   - (Optionnel) Ajoutez des modèles d'invite personnalisée pour personnaliser la façon dont Gemini analyse vos e-mails
     - Vous pouvez enregistrer jusqu'à 3 modèles d'invite personnalisée avec des noms
     - Chaque modèle sera disponible à la sélection lors de la vérification des e-mails
     - Les invites personnalisées sont ajoutées avant la demande d'analyse
     - **Support multilingue**: Écrivez des invites dans n'importe quelle langue pour obtenir des résultats d'analyse dans cette langue
     - Exemple (anglais): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Exemple (japonais): "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - (Optionnel) Configurez les jours de rétention du cache (1-365 jours)
     - Par défaut: 7 jours
     - Détermine combien de temps les résultats d'analyse mis en cache sont conservés avant d'expirer
   - Examinez les options de **Protection de la confidentialité**. Par défaut, le champ « À », les citations reconnues et les sections de signature reconnues sont exclus ; le masquage des adresses e-mail et des numéros de téléphone est désactivé. L'aperçu et le cache sont activés.
     - Les options non définies dans les installations existantes utilisent ces valeurs par défaut ; les choix enregistrés explicitement sont conservés lors des mises à jour.
     - Désactiver le cache supprime les entrées existantes et les hachages d'onglet.
   - Cliquez sur **Enregistrer les paramètres**
   - (Optionnel) Cliquez sur **Tester la connexion** pour vérifier que votre configuration fonctionne

## Utilisation

1. Rédigez un e-mail comme d'habitude dans Thunderbird
2. Avant d'envoyer, cliquez sur l'icône **Gemini Mail Review** dans la barre d'outils de la fenêtre de rédaction
3. L'extension s'ouvre avec une interface de sélection de modèle:
   - **Sélectionner un modèle d'invite personnalisée**: Choisissez parmi vos modèles enregistrés (Modèle 1, 2 ou 3)
   - **Modifier l'invite personnalisée**: Vérifiez et modifiez l'invite avant l'analyse
   - Cliquez sur **Analyser l'e-mail** pour commencer la vérification
4. L'extension analysera votre e-mail et affichera les résultats
   - Avec l'aperçu activé par défaut, examinez le prompt exact et le modèle, puis choisissez **Envoyer à Gemini** ou **Annuler**. L'annulation n'envoie aucune requête API.
   - La clé API ne figure pas dans l'aperçu ; la requête utilise le prompt affiché sans modification.
   - Si la même requête traitée et le même point de terminaison ont déjà été examinés, le résultat en cache s'affiche instantanément
   - Un indicateur "📦 Affichage de la réponse mise en cache" apparaîtra lors de l'affichage des résultats mis en cache
5. Examinez les commentaires et suggestions de l'IA
6. Choisissez soit:
   - **Demander à nouveau à Gemini**: Obtenez une nouvelle analyse de l'API (affiché uniquement pour les résultats mis en cache ou lorsque le contenu a changé)
   - **Envoyer l’original sans modification** : Envoie le message courant via Thunderbird ; les contrôles d'envoi habituels restent actifs
   - **Modifier l’e-mail** : Ferme la fenêtre de révision et revient au message inchangé
   - **Appliquer la suggestion** : Remplace uniquement le corps par la révision affichée et revient à la rédaction ; aucun envoi automatique

   Si le message a changé après la révision, l'envoi et l'application sont bloqués. Réexaminez le contenu actuel. L'application est désactivée si les filtres ont omis ou modifié le corps, ou si le HTML contient des images ou des liens, afin d'éviter toute perte de contenu.

### Comportement de la mise en cache

L'extension met intelligemment en cache les réponses de Gemini pour:
- **Économiser les appels API**: Éviter les demandes inutiles pour les e-mails déjà analysés
- **Retour plus rapide**: Afficher des résultats instantanés lors de la réouverture du même e-mail
- **Détection intelligente** : Détecte les changements de contenu et n'affiche d'abord une analyse précédente que si le modèle/point de terminaison, le prompt personnalisé et les paramètres de confidentialité sont inchangés

**Comment fonctionne la mise en cache:**
- Chaque révision est identifiée par un hachage du prompt traité exact, du point de terminaison du modèle et d'une empreinte de la configuration de confidentialité et des prompts personnalisés ; les changements de prompt, de modèle ou de ces paramètres ne réutilisent donc pas un résultat différent
- À la première utilisation du cache après cette mise à jour de confidentialité, les anciennes entrées et les hachages d'onglet sont effacés une fois, car les anciennes clés utilisaient un autre format de requête. La révision qui déclenche cette migration n'est volontairement pas mise en cache ; relancez-la pour que son résultat soit enregistré.
- Chaque onglet de rédaction suit le dernier contenu analysé pour détecter les changements
- Si vous analysez à nouveau le même e-mail, la réponse mise en cache est affichée instantanément
- **Si vous modifiez l'e-mail et le vérifiez à nouveau:**
  - L'ancien résultat n'est affiché que si le modèle/point de terminaison, le prompt personnalisé et les paramètres de confidentialité n'ont pas changé ; sinon, aucun ancien résultat n'est présenté comme obsolète.
  - L'analyse précédente est affichée en premier avec un indicateur "⚠️ Le contenu de l'e-mail a changé"
  - Un bouton "Demander à nouveau à Gemini" apparaît pour obtenir une nouvelle analyse du contenu mis à jour
  - Cela vous permet de voir rapidement les commentaires précédents tout en décidant si vous avez besoin d'une nouvelle vérification
- Le cache stocke les 50 dernières analyses d'e-mails (les entrées les plus anciennes sont automatiquement supprimées)
- Les réponses mises en cache sont conservées pendant une période configurable (par défaut: 7 jours) et expirent automatiquement après
- Vous pouvez personnaliser la période de rétention du cache dans les paramètres (1-365 jours)
- Le cache est activé par défaut. Il ne stocke que la réponse Gemini chiffrée et l'horodatage, pas directement le corps du message d'origine ni le prompt personnalisé. La réponse peut néanmoins contenir des informations personnelles ou confidentielles.
- Désactiver le cache supprime les entrées existantes et les hachages d'onglet ; les requêtes en cours ne peuvent pas les enregistrer à nouveau. Sa réactivation repart d'un cache vide. Vous pouvez également utiliser **Effacer toutes les données mises en cache** dans les paramètres.
- Le cache est stocké localement dans votre profil Thunderbird en utilisant browser.storage.local

## Traitement de la confidentialité et données transmises

La requête Gemini contient les instructions de révision de l'extension, le prompt personnalisé sélectionné, le sujet et le corps traité du message. Les pièces jointes ne sont pas incluses. Le champ « À » est omis par défaut ; les adresses reconnues des destinataires sont également retirées du sujet, du corps et du prompt personnalisé. Les citations reconnues dans les réponses/transferts et les sections de signature reconnues sont également supprimées par défaut. Les corps texte et HTML sont convertis en texte. Le masquage des adresses e-mail et des numéros de téléphone probables est désactivé par défaut.

Ces filtres reposent sur des heuristiques : ils peuvent laisser passer des informations personnelles ou confidentielles, ou supprimer du texte involontairement. Ils ne garantissent pas l'anonymisation. Examinez l'aperçu avant approbation et ne vous fiez pas à ces fonctions pour les contenus hautement sensibles.

L'IA vérifie:
- Les erreurs d'orthographe et de grammaire
- Le ton et le professionnalisme
- La clarté et la concision
- Les informations manquantes
- Les problèmes ou préoccupations potentiels

## Avis de confidentialité

Cette extension envoie le contenu de votre e-mail à l'API Gemini de Google pour analyse. Vos e-mails sont traités conformément à la [Politique de confidentialité de Google](https://policies.google.com/privacy).
Selon les [conditions de l'API Gemini](https://ai.google.dev/gemini-api/terms), Google peut utiliser les contenus et réponses des services gratuits pour améliorer ses produits, et des personnes peuvent les examiner. N'envoyez pas d'informations personnelles, confidentielles ou sensibles aux services gratuits. Selon les conditions des services payants, Google n'utilise pas les prompts ni les réponses pour améliorer ses produits, mais peut les journaliser pendant une durée limitée pour prévenir les abus, assurer la sécurité et répondre aux obligations légales ou réglementaires de divulgation. Une participation distincte au [partage des données ou au Contributor Tier](https://aistudio.google.com/docs/logs-policy) peut autoriser l'amélioration des produits selon les conditions des services gratuits. Un service payant ne signifie ni absence de conservation ni autorisation inconditionnelle d'envoyer des informations confidentielles. Les conditions et traitements peuvent varier selon la région, le contrat et la configuration de facturation ; vérifiez les conditions en vigueur et les paramètres de votre compte. Le masquage et l'exclusion des citations ne garantissent pas la suppression complète des informations personnelles ou confidentielles.

**Fonctionnalités de sécurité**:
- Les clés API et les invites personnalisées sont stockées localement avec chiffrement AES-GCM
- Seules les réponses Gemini et les horodatages chiffrés sont mis en cache ; les réponses peuvent toujours contenir des informations personnelles ou confidentielles
- Le cache ne stocke pas directement le corps du message d'origine ni le prompt personnalisé. Sa désactivation supprime les entrées existantes et les hachages d'onglet.
- La clé de cache est stockée dans le profil et permet de dériver la clé de chiffrement ; le chiffrement du cache ne protège donc pas contre l'accès au profil.
- La clé de paramètres est dérivée de l'identifiant fixe de l'extension et d'un sel stocké ; toute personne pouvant lire le profil peut récupérer la clé API
- Utilisez les contrôles d'accès et le chiffrement du disque, limitez la clé API Google et renouvelez-la en cas d'exposition
- Voir [SECURITY.md](doc/fr/SECURITY.md) pour plus de détails

**Important**: N'utilisez pas cette extension pour des e-mails hautement sensibles ou confidentiels, sauf si vous êtes à l'aise avec leur traitement par le service d'IA de Google.

## Développement

### Structure du projet

```
.
├── manifest.json       # Manifeste de l'extension
├── background.js       # Script d'arrière-plan
├── popup.html         # Interface contextuelle principale
├── popup.css          # Styles de la fenêtre contextuelle
├── popup.js           # Logique de la fenêtre contextuelle et intégration API
├── options.html       # Page de paramètres
├── options.css        # Styles de la page de paramètres
├── options.js         # Logique de la page de paramètres
└── icons/             # Icônes de l'extension
```

### Construction

Il s'agit d'une pure WebExtension sans étape de construction requise. Chargez simplement l'extension comme décrit dans la section Installation.

### Tests

1. Installez l'extension (voir la section Installation pour les instructions)
2. Configurez votre clé API dans les paramètres
3. Rédigez un e-mail de test
4. Cliquez sur l'icône de l'extension pour tester la fonctionnalité de vérification

## Dépannage

### "Veuillez configurer votre clé API Gemini"
- Allez dans les paramètres de l'extension et entrez votre clé API
- Assurez-vous que la clé est enregistrée (vous devriez voir un message de succès)

### "Échec de la demande API" ou erreurs de connexion
- Vérifiez que votre clé API est correcte
- Vérifiez votre connexion Internet
- Assurez-vous de ne pas avoir dépassé les limites de taux de l'API (la version gratuite a des limites)
- Essayez de tester la connexion sur la page des paramètres

### La fenêtre contextuelle n'apparaît pas
- Assurez-vous d'être dans une fenêtre de rédaction (pas la fenêtre principale de Thunderbird)
- Essayez de fermer et de rouvrir la fenêtre de rédaction
- Vérifiez la console d'erreurs de Thunderbird pour toute erreur

## Licence

Licence MIT - voir le fichier LICENSE pour plus de détails

## Contribution

Les contributions sont les bienvenues ! N'hésitez pas à soumettre des problèmes ou des demandes de tirage.

## Avertissement

Cette extension n'est pas officiellement affiliée à Google ou Mozilla. À utiliser à vos propres risques.
