# Notes de développement

[English](../en/DEVELOPMENT.md) | [日本語](../ja/DEVELOPMENT.md) | [Deutsch](../de/DEVELOPMENT.md) | Français | [简体中文](../zh_CN/DEVELOPMENT.md)

## Aperçu du projet
Il s'agit d'un module complémentaire Thunderbird qui intègre l'IA Gemini de Google pour examiner les e-mails avant l'envoi.

## Architecture

### Flux d'interaction des composants
1. L'utilisateur rédige un e-mail dans Thunderbird
2. L'utilisateur clique sur le bouton "Gemini Mail Review" dans la barre d'outils de composition
3. `popup.js` ouvre le sélecteur de modèles et l'éditeur de prompt ; l'utilisateur lance explicitement l'analyse
4. Le module prépare la requête avec les filtres de confidentialité configurés et affiche un aperçu avant l'envoi si l'aperçu est activé (par défaut)
5. Après approbation, la requête est envoyée au point de terminaison Gemini configuré et la révision structurée est affichée en texte brut. Ces mesures réduisent les risques, mais n'empêchent pas l'injection de prompt et ne garantissent pas l'exactitude des réponses de l'IA.

Gemini reçoit un schéma JSON (`review`, `revisedBody`, `revisionNeeded`) via `generationConfig.responseSchema` ; la réponse est validée avant affichage et mise en cache. Les actions utilisent les API Thunderbird `compose.sendMessage` et `compose.setComposeDetails` (versions minimales TB 90 et TB 74). Seul le corps est transmis à `setComposeDetails` ; l'envoi nécessite la permission `compose.send`. Un instantané de la composition est comparé avant chaque action. L'application est désactivée si les filtres ont modifié le corps ou si le HTML contient des images ou des liens. Les révisions HTML sont échappées comme texte. La version de schéma 4 efface les anciennes entrées de cache et les hachages d'onglet.

### Structure des fichiers
```
├── manifest.json          # Manifeste de l'extension
├── background.js          # Script d'arrière-plan (minimal)
├── crypto-utils.js        # Utilitaires de chiffrement local
├── popup.html/css/js      # Interface principale de révision
├── options.html/css/js    # Page de paramètres
├── icons/                 # Icônes de l'extension
├── scripts/               # Utilitaires de version et de publication
├── tests/                 # Tests automatisés Node.js
├── package.json           # Métadonnées du projet
├── README.md              # Documentation utilisateur
├── USAGE.md               # Guide d'utilisation
└── DEVELOPMENT.md         # Ce fichier
```

## Considérations de sécurité

### Mesures de sécurité implémentées

1. **Protection de la clé API**
   - Stockée dans browser.storage.local (non accessible aux autres extensions)
   - Envoyée via l'en-tête HTTP, pas le paramètre URL
   - Jamais enregistrée ou transmise sauf à l'API Google
   - Validation du point de terminaison avant utilisation ; Google vérifie finalement la validité de la clé API

2. **Nettoyage du contenu**
   - Longueur de contenu maximale : 10 000 caractères
   - Suppression des motifs d'injection potentiels :
     - Balises d'instruction : `[INST]`, `[/INST]`
     - Balises système : `<<SYS>>`, `<</SYS>>`
     - En-têtes Markdown en début de ligne
     - Délimiteurs de blocs de code
     - Lignes horizontales
   - Prévient les attaques par injection de prompt

3. **Sécurité des types**
   - Gère divers formats de destinataires (tableau/chaîne)
   - Programmation défensive tout au long
   - Gestion complète des erreurs

### Résultats de l'analyse de sécurité
- CodeQL : 0 alerte
- Aucune vulnérabilité XSS
- Aucune vulnérabilité d'injection
- Aucune exposition d'identifiants

## Intégration API

### Point de terminaison API Gemini configurable

Le module complémentaire prend en charge les points de terminaison API configurables, permettant aux utilisateurs de sélectionner différents modèles Gemini :

**Point de terminaison par défaut :**
```
https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent
```

Choisissez un modèle dans les paramètres ou saisissez un point de terminaison personnalisé avec un identifiant disponible dans le [catalogue des modèles de l'API Gemini](https://ai.google.dev/gemini-api/docs/models) de Google. Les choix intégrés sont `gemini-3.5-flash-lite` (par défaut) et `gemini-3.8-flash`; le modèle et le point de terminaison restent synchronisés. `gemini-2.5-flash` n'est reconnu que pour la migration.

Les utilisateurs peuvent configurer le point de terminaison dans la page d'options. Si aucun point de terminaison personnalisé n'est défini, le point par défaut (gemini-3.5-flash-lite) est utilisé automatiquement.
Au démarrage, seul l'ancien point de terminaison par défaut exact (`gemini-2.5-flash`) est migré une fois; les points de terminaison personnalisés et les autres paramètres sont conservés. La clé de cache inclut le point de terminaison afin que les résultats d'un autre modèle ne soient pas réutilisés. Les anciennes entrées de cache sans point de terminaison sont ignorées.

### Modèles de prompt personnalisés

Le module complémentaire prend en charge jusqu'à 3 modèles de prompt personnalisés que les utilisateurs peuvent configurer :

**Fonctionnalités :**
- Chaque modèle a un nom et un contenu
- Les noms de modèles sont affichés dans l'interface utilisateur popup pour une sélection facile
- Les utilisateurs peuvent sélectionner et modifier les modèles avant d'analyser les e-mails
- Les modèles sont stockés dans browser.storage.local
- Les prompts sont ajoutés au début de la demande d'analyse

**Format de stockage :**
```javascript
{
  customPromptTemplates: {
    template1: { name: 'Business Email', content: 'Review this email...' },
    template2: { name: 'Casual Email', content: 'Check if...' },
    template3: { name: '', content: '' }
  }
}
```

**Flux de l'interface utilisateur :**
1. L'utilisateur ouvre le popup → Le sélecteur de modèles apparaît
2. L'utilisateur sélectionne un modèle dans la liste déroulante (affiche les noms de modèles)
3. Le contenu du modèle se charge dans la zone de texte modifiable
4. L'utilisateur peut modifier le prompt avant l'analyse
5. Le prompt modifié est utilisé pour cette révision spécifique
6. Le modèle original dans les paramètres reste inchangé

### Format de la requête
```javascript
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey
  },
  body: JSON.stringify({
    contents: [{
      parts: [{ text: prompt }]
    }]
  })
}
```

### Format de la réponse
```javascript
{
  candidates: [{
    content: {
      parts: [{ text: "Analysis result..." }]
    }
  }]
}
```

## Stratégie de test

### Liste de vérification des tests manuels
- [ ] Installer le module complémentaire dans Thunderbird
- [ ] Configurer la clé API dans les paramètres
- [ ] Tester la vérification de la connexion
- [ ] Composer un e-mail et déclencher la révision
- [ ] Vérifier que l'analyse s'affiche correctement
- [ ] Tester la gestion des erreurs (clé API non valide)
- [ ] Tester avec divers formats d'e-mail
- [ ] Tester avec de longs e-mails (>10k caractères)
- [ ] Vérifier les boutons (Envoyer l’original sans modification, Modifier l’e-mail, Appliquer la suggestion)

### Cas limites gérés
- Sujet/corps/destinataires vides
- E-mails très longs (tronqués à 10k caractères)
- Destinataires dans différents formats (tableau vs chaîne)
- Clé API non valide
- Erreurs réseau
- Limitation du taux de l'API
- Réponses API mal formées

## Améliorations futures (hors du périmètre)

1. **Analyse des pièces jointes** : Détecter les pièces jointes manquantes en fonction du contenu de l'e-mail
2. **Plusieurs modèles d'IA** : Prendre en charge d'autres fournisseurs d'IA (OpenAI, Claude, etc.)
3. **Révision par lots** : Réviser plusieurs brouillons d'e-mails à la fois
4. **Historique** : Suivre l'historique des révisions et les problèmes courants
5. **Application des suggestions** : Appliquer automatiquement les suggestions de l'IA en un clic
6. **Mode hors ligne** : Mettre en cache les vérifications courantes pour une utilisation hors ligne
7. **Support linguistique** : Analyse d'e-mails multilingues
8. **Plus d'emplacements de modèles** : Prendre en charge plus de 3 modèles de prompt personnalisés

## Limitations connues

1. **Dépendance API** : Nécessite une connexion Internet active et une clé API valide
2. **Pas d'analyse des pièces jointes** : Ne peut pas vérifier la présence réelle de pièces jointes
3. **Limites de débit** : Elles varient selon le modèle et le niveau du compte ; consultez les [limites actuelles de l'API Gemini](https://ai.google.dev/gemini-api/docs/rate-limits) de Google.
4. **Texte brut uniquement** : Analyse le corps en texte brut, pas le formatage HTML
5. **Pas en temps réel** : L'analyse se produit à la demande, pas pendant que vous tapez
6. **Axé sur l'anglais** : L'IA fonctionne mieux avec les e-mails en anglais

## Environnement de développement

### Exigences
- Thunderbird 102.0 ou ultérieur
- Node.js (pour la vérification de la syntaxe)
- Python 3 (pour la génération d'icônes, Pillow)
- Connexion Internet pour les tests API

### Commandes de développement
```bash
# Valider la syntaxe JavaScript
for file in *.js; do node --check "$file"; done

# Exécuter tous les tests automatisés
npm test

# Valider JSON
python3 -m json.tool manifest.json

# Empaqueter l'extension (nécessite web-ext)
npm run package

# Exécuter dans Thunderbird (nécessite web-ext)
npm run start
```

### Chargement pour le développement
1. Ouvrir Thunderbird
2. Aller à Outils → Modules complémentaires et thèmes
3. Cliquer sur l'icône d'engrenage → Déboguer les modules complémentaires
4. Cliquer sur "Charger un module complémentaire temporaire"
5. Sélectionner manifest.json dans ce répertoire

## Notes de maintenance

### Mises à jour de version
- Mettre à jour la version dans `manifest.json` et `package.json` ensemble
- Mettre à jour README si les fonctionnalités changent
- Exécuter les analyses de sécurité avant les versions

### Modifications de l'API
Si Google modifie l'API Gemini :
- Mettre à jour le point de terminaison dans `popup.js` et `options.js`
- Mettre à jour le format de requête/réponse si nécessaire
- Mettre à jour la gestion des erreurs pour les nouveaux codes d'erreur
- Tester minutieusement avant la version

### Compatibilité du navigateur
- Version minimale déclarée dans le manifeste : Thunderbird 102.0
- Recommandé : la dernière mise à jour de maintenance de la série Thunderbird 153 ESR ou la dernière version standard
- Manifest Version 2 est conservé. L'analyse statique du code source n'a trouvé aucune dépendance propre à MV3, mais ne prouve pas la compatibilité à l'exécution.
- Thunderbird 102, 153 ESR et la dernière version standard n'ont pas été testés en conditions réelles pour cette vérification. Consultez les [API WebExtension prises en charge par Thunderbird](https://developer.thunderbird.net/add-ons/mailextensions/supported-webextension-api).

## Directives de contribution

1. Maintenir des modifications de code minimales
2. Suivre le style de code existant
3. Ajouter des commentaires uniquement pour la logique complexe
4. Exécuter la validation de syntaxe avant de committer
5. Exécuter l'analyse de sécurité CodeQL
6. Mettre à jour la documentation si le comportement change
7. Tester manuellement dans Thunderbird

## Licence
Licence MIT - Voir le fichier LICENSE
