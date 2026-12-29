# Nutzungsanleitung

[English](USAGE.md) | [日本語](USAGE.ja.md) | Deutsch | [Français](USAGE.fr.md) | [简体中文](USAGE.zh_CN.md) | [Italiano](USAGE.it.md)

API-Anfragen erlauben nur `https://generativelanguage.googleapis.com/v1/models/{model}:generateContent` auf Port 443, ohne Benutzerinformationen, Query, Fragment oder Weiterleitung. Der Verbindungstest sendet einen allgemeinen Testprompt, keine E-Mail. Nach 30 Sekunden erfolgt ein Timeout; Fehler erscheinen ohne Serverdetails und die Prüfung kann erneut gestartet werden. Nicht erlaubte gespeicherte Endpunkte werden nicht überschrieben, aber abgelehnt. API-Schlüssel werden maskiert und lokal gespeichert; wer das Profil lesen kann, kann sie wiederherstellen. Beschränken Sie Schlüssel und erneuern Sie sie bei Offenlegung. Siehe [Sicherheit](doc/de/SECURITY.md).

## Schnellstart

1. **Installieren Sie das Add-on**
   - Installieren Sie das Add-on in Thunderbird (siehe README.md für Installationsanweisungen)

2. **Konfigurieren Sie Ihren API-Schlüssel und Endpunkt**
   - Gehen Sie zu **Extras** → **Add-ons und Themes**
   - Suchen Sie **Gemini Mail Review** und klicken Sie auf **Einstellungen**
   - Geben Sie Ihren Gemini API-Schlüssel ein
   - Wählen Sie ein Modell aus oder geben Sie einen benutzerdefinierten API-Endpunkt ein und speichern Sie die Einstellungen
     - Standard: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Wählen Sie für ein anderes Modell eine verfügbare Modell-ID aus Googles [Gemini-API-Modellkatalog](https://ai.google.dev/gemini-api/docs/models).
     - Verfügbare Auswahl: `gemini-3.5-flash-lite` und `gemini-3.8-flash`. Der alte Standard `gemini-2.5-flash` wird bei der Aktualisierung einmalig migriert; benutzerdefinierte Endpunkte und andere Einstellungen bleiben erhalten.
   - (Optional) Fügen Sie benutzerdefinierte Prompt-Vorlagen hinzu, um anzupassen, wie Gemini Ihre E-Mails analysiert
     - Sie können bis zu 3 benutzerdefinierte Prompt-Vorlagen mit Namen speichern
     - Jede Vorlage kann einen beschreibenden Namen und benutzerdefinierte Anweisungen haben
     - **Mehrsprachige Unterstützung**: Schreiben Sie Ihren benutzerdefinierten Prompt in beliebiger Sprache, und Gemini wird in derselben Sprache antworten
       - Englischer Prompt → Englische Analyseergebnisse
       - Japanischer Prompt (日本語) → Japanische Analyseergebnisse (日本語)
       - Spanischer Prompt (Español) → Spanische Analyseergebnisse (Español)
       - Dies funktioniert für jede von Gemini unterstützte Sprache
     - Beispiel für Geschäfts-E-Mail-Prüfung (Englisch): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Beispiel für Geschäfts-E-Mail-Prüfung (Japanisch): "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - Klicken Sie auf **Verbindung testen**, um Ihre Konfiguration zu überprüfen
   - Klicken Sie auf **Einstellungen speichern**
   - Die Cache-Aufbewahrung beträgt standardmäßig 7 Tage und kann auf 1 bis 365 Tage eingestellt werden.
   - Unter **Datenschutz** sind standardmäßig das An-Feld, erkannte zitierte Texte und erkannte Signaturabschnitte ausgeschlossen. E-Mail- und Telefonnummernmaskierung ist deaktiviert; Vorschau und Cache sind aktiviert. Fehlende Werte bei bestehenden Installationen verwenden diese Standardwerte, gespeicherte Werte bleiben bei Updates erhalten.
   - Wenn Sie **Prüfergebnisse im Cache speichern** deaktivieren, werden bestehende Cache-Einträge und Tab-Hashes gelöscht.

   ![Settings Page](doc/images/settings-page.png)
   *Einstellungsseite mit API-Schlüssel-Konfiguration, benutzerdefinierten Prompts und anderen Optionen*

3. **Verfassen Sie eine E-Mail**
   - Erstellen Sie eine neue E-Mail oder antworten Sie auf eine vorhandene
   - Schreiben Sie Ihre E-Mail wie gewohnt

4. **Überprüfen Sie vor dem Senden**
   - Bevor Sie auf Senden klicken, klicken Sie auf das **Gemini Mail Review**-Symbol in der Symbolleiste des Verfassen-Fensters
   
   ![Compose Window with Icon](doc/images/compose-window-icon.png)
   *Das Gemini Mail Review-Symbol in der Symbolleiste des Thunderbird-Verfassen-Fensters*
   
   - Das Popup öffnet sich mit Vorlagenauswahl:
     - Wählen Sie eine benutzerdefinierte Prompt-Vorlage aus dem Dropdown-Menü aus (falls Sie welche konfiguriert haben)
     - Überprüfen und bearbeiten Sie den benutzerdefinierten Prompt bei Bedarf
     - Klicken Sie auf **E-Mail analysieren**, um die Analyse zu starten
   
   ![Template Selection](doc/images/popup-template-selection.png)
   *Popup mit Vorlagenauswahl und benutzerdefiniertem Prompt-Editor*
   
     - Prüfen Sie bei standardmäßig aktivierter Vorschau den exakten verarbeiteten Prompt und das Modell. **An Gemini senden** genehmigt die Anfrage; **Abbrechen** sendet keine API-Anfrage. Der API-Schlüssel wird nicht angezeigt und der freigegebene Prompt unverändert gesendet.
   - Warten Sie auf die KI-Analyse (normalerweise 2-5 Sekunden)
   
   ![Analyzing](doc/images/popup-analyzing.png)
   *Analyse läuft*
   
   - Überprüfen Sie das Feedback
   
   ![Analysis Results](doc/images/popup-results.png)
   *KI-Feedback und Vorschläge werden angezeigt*

5. **Reagieren Sie auf das Feedback**
   - **Original unverändert senden**: Sendet die aktuelle Nachricht über Thunderbird; die normalen Versandprüfungen gelten weiterhin
   - **E-Mail bearbeiten**: Schließt das Prüffenster und kehrt zur unveränderten Nachricht zurück
   - **Änderungsvorschlag übernehmen**: Ersetzt nur den Nachrichtentext und kehrt zum Verfassen zurück; die Nachricht wird nicht gesendet

Wurde die Nachricht nach der Prüfung geändert, sind Senden und Übernehmen gesperrt, bis Sie den aktuellen Inhalt erneut prüfen. Das Übernehmen ist auch gesperrt, wenn Datenschutzfilter Inhalte ausgelassen oder geändert haben oder der HTML-Text Bilder oder Links enthält, damit keine Nachrichteninhalte verloren gehen. Gemini-Antworten gelten als nicht vertrauenswürdiger Text; HTML-Vorschläge werden maskiert und nicht ausgeführt.

## Zwischengespeicherte Ergebnisse verstehen

Wenn Sie dieselbe E-Mail mehrmals analysieren, verwendet das Add-on intelligente Zwischenspeicherung, um API-Aufrufe zu sparen und sofortiges Feedback zu liefern.

### Zwischengespeicherte Antwort
Wenn Sie eine E-Mail überprüfen, die Sie bereits analysiert haben, sehen Sie einen Indikator für zwischengespeicherte Antworten:

![Cached Result](doc/images/popup-cached-result.png)
*Zwischengespeichertes Analyseergebnis wird sofort mit "📦 Showing cached response"-Indikator angezeigt*

### Warnung bei geändertem Inhalt
Wenn Sie Ihre E-Mail nach der Analyse bearbeiten, zeigt die nächste Überprüfung eine vorherige Analyse mit einer Warnung nur dann an, wenn Modell/Endpunkt, benutzerdefinierter Prompt und Datenschutzeinstellungen unverändert sind:

![Content Changed](doc/images/popup-content-changed.png)
*Vorherige Analyse mit "⚠️ Email content has changed"-Warnung und Option zur Anforderung einer neuen Analyse*

Dies ermöglicht Ihnen:
- Ihr vorheriges Feedback schnell zu sehen
- Zu entscheiden, ob Sie eine neue Analyse für Ihre Änderungen benötigen
- Auf "Request Again from Gemini" zu klicken, wenn Sie eine neue Analyse des aktualisierten Inhalts wünschen

## Datenschutz, Vorschau und Cache

Die Gemini-Anfrage enthält die Prüfanweisungen des Add-ons, den ausgewählten benutzerdefinierten Prompt, den Betreff und den verarbeiteten Nachrichtentext. Das An-Feld wird standardmäßig ausgelassen; erkannte Empfängeradressen werden außerdem aus Betreff, Text und benutzerdefiniertem Prompt entfernt. Erkannte zitierte Antwort-/Weiterleitungsabschnitte und Signaturabschnitte werden standardmäßig entfernt. Klartext- und HTML-Nachrichten werden in Text umgewandelt. E-Mail-Adressen und mutmaßliche Telefonnummern werden standardmäßig nicht maskiert.

Die Filterung ist heuristisch: Persönliche oder vertrauliche Informationen können übersehen und Text kann unbeabsichtigt entfernt werden. Sie garantiert keine Anonymisierung. Prüfen Sie die Vorschau vor der Freigabe und verlassen Sie sich bei hochsensiblen Inhalten nicht auf diese Filter.

Der Cache ist standardmäßig aktiviert und speichert nur die verschlüsselte Gemini-Antwort und den Zeitstempel, nicht direkt den ursprünglichen Nachrichtentext oder den benutzerdefinierten Prompt. Die Antwort kann dennoch persönliche oder vertrauliche Informationen enthalten. Jede Prüfung wird anhand eines Hashes des exakten verarbeiteten Prompts, des Modell-Endpunkts und eines Fingerabdrucks der Datenschutz-/Prompt-Konfiguration identifiziert; der Cache speichert diesen Hash als Schlüssel. Die Verschlüsselung schützt daher nicht vor Personen mit Zugriff auf das Thunderbird-Profil.

Der Cache enthält höchstens 50 aktuelle Ergebnisse und löscht abgelaufene Einträge nach der eingestellten Aufbewahrungsdauer (Standard: 7 Tage, einstellbar von 1 bis 365 Tagen). **Alle Cache-Daten löschen** in den Einstellungen entfernt Cache-Einträge und Tab-Hashes. Das Deaktivieren des Caches löscht diese Daten ebenfalls; laufende Anfragen können sie nicht erneut speichern. Bei erneutem Aktivieren ist der Cache leer. Bei der ersten Cache-Nutzung nach diesem Update werden ältere Einträge und Tab-Hashes einmalig gelöscht, da die vorherigen Schlüssel ein anderes Anfrageformat verwendeten. Die Prüfung, bei der diese Migration stattfindet, wird absichtlich nicht zwischengespeichert; führen Sie die Prüfung erneut aus, damit das Ergebnis im Cache gespeichert werden kann.

Gemini verarbeitet die freigegebenen Anfrageinhalte gemäß [Googles Datenschutzrichtlinie](https://policies.google.com/privacy). Verwenden Sie das Add-on nicht für hochvertrauliche Inhalte, wenn diese Verarbeitung nicht akzeptabel ist.

## Beispiel-Anwendungsfälle

### Prüfung auf Grammatikfehler
**Szenario**: Sie sind sich nicht sicher, ob Ihre E-Mail Tippfehler oder Grammatikfehler enthält.

**Aktion**: Klicken Sie auf die Gemini Mail Review-Schaltfläche. Die KI identifiziert Rechtschreib- und Grammatikfehler und schlägt Korrekturen vor.

### Überprüfung des professionellen Tons
**Szenario**: Sie senden eine wichtige Geschäfts-E-Mail und möchten sicherstellen, dass sie professionell klingt.

**Aktion**: Verwenden Sie die Überprüfungsfunktion, um Feedback zu Ton und Professionalität zu erhalten. Die KI teilt Ihnen mit, ob der Ton angemessen ist oder Anpassungen erforderlich sind.

### Fehlende Anhänge erkennen
**Szenario**: Sie haben "siehe Anhang" in Ihrer E-Mail erwähnt, aber vergessen, die Datei anzuhängen.

**Aktion**: Die KI kann erkennen, wenn Sie Anhänge erwähnen, und Sie warnen, wenn keine angehängt sind (Hinweis: Dies erfordert, dass der E-Mail-Inhalt Anhänge erwähnt).

### Klarheitsprüfung
**Szenario**: Sie haben eine komplexe E-Mail geschrieben und möchten sicherstellen, dass sie klar ist.

**Aktion**: Die Überprüfung identifiziert unklare Abschnitte und schlägt Möglichkeiten zur Verbesserung von Klarheit und Prägnanz vor.

### Mehrsprachige E-Mail-Überprüfung
**Szenario**: Sie schreiben E-Mails in anderen Sprachen als Englisch und möchten eine Analyse in Ihrer Muttersprache.

**Aktion**: Erstellen Sie eine benutzerdefinierte Prompt-Vorlage in Ihrer bevorzugten Sprache. Die KI analysiert Ihre E-Mail und gibt Feedback in derselben Sprache. Zum Beispiel:
- Schreiben Sie Ihren benutzerdefinierten Prompt auf Japanisch → Erhalten Sie Analyseergebnisse auf Japanisch
- Schreiben Sie Ihren benutzerdefinierten Prompt auf Spanisch → Erhalten Sie Analyseergebnisse auf Spanisch
- Schreiben Sie Ihren benutzerdefinierten Prompt auf Französisch → Erhalten Sie Analyseergebnisse auf Französisch

**Beispiel für benutzerdefinierte Prompts nach Sprache**:

**Japanisch (日本語)**:
```
このメールを分析して、以下の点を確認してください：
- 文法とスペルミス
- 敬語の適切な使用
- ビジネスメールとしての適切さ
- 言い回しの自然さ
問題点があれば、理由と修正案を日本語で提示してください。
```

**Spanisch (Español)**:
```
Analiza este correo electrónico y verifica:
- Gramática y ortografía
- Tono profesional
- Claridad del mensaje
- Posibles problemas
Proporciona comentarios y sugerencias en español.
```

**Französisch (Français)**:
```
Analysez cet e-mail et vérifiez:
- La grammaire et l'orthographe
- Le ton professionnel
- La clarté du message
- Les problèmes potentiels
Fournissez des commentaires et des suggestions en français.
```

## Überprüfungsergebnisse verstehen

Die KI-Analyse umfasst typischerweise:

- **✓ Positives Feedback**: Was in Ihrer E-Mail gut funktioniert
- **⚠️ Warnungen**: Dinge, die besorgniserregend sein könnten, aber nicht unbedingt Fehler sind
- **❌ Probleme**: Probleme, die vor dem Senden behoben werden sollten
- **💡 Vorschläge**: Spezifische Empfehlungen zur Verbesserung

## Tipps für beste Ergebnisse

1. **Erst schreiben, dann überprüfen**: Vervollständigen Sie Ihre E-Mail, bevor Sie die Überprüfung für umfassenderes Feedback durchführen
2. **Beschreibende Betreffzeilen verwenden**: Fügen Sie eine Betreffzeile für bessere Kontextanalyse hinzu
3. **Regelmäßig überprüfen**: Machen Sie es sich zur Gewohnheit, wichtige E-Mails vor dem Senden zu überprüfen
4. **Nicht übermäßig verlassen**: Verwenden Sie die KI als hilfreichen Assistenten, nicht als Ersatz für Ihr Urteilsvermögen
5. **Datenschutzbewusstsein**: Denken Sie daran, dass Ihre E-Mail zur Analyse an die API von Google gesendet wird

## Fehlerbehebung

### Keine Analyseergebnisse
- Überprüfen Sie Ihre Internetverbindung
- Stellen Sie sicher, dass Ihr API-Schlüssel korrekt konfiguriert ist
- Stellen Sie sicher, dass Sie die API-Ratenlimits nicht überschritten haben

### Langsame Antwort
- Große E-Mails benötigen länger zur Analyse
- Die Antwortzeiten der API können je nach Serverlast variieren
- Erwägen Sie, Abschnitte separat für sehr lange E-Mails zu überprüfen

### Ungenaue Vorschläge
- Die KI ist hilfreich, aber nicht perfekt
- Verwenden Sie Ihr Urteilsvermögen bei der Bewertung von Vorschlägen
- Kontext ist wichtig - Sie kennen Ihren Empfänger besser als die KI

### API-Schlüssel-Probleme
- Stellen Sie sicher, dass Ihr API-Schlüssel gültig und aktiv ist
- Überprüfen Sie, ob Sie Ihr Kontingent nicht überschritten haben
- Generieren Sie einen neuen Schlüssel, wenn der alte nicht funktioniert

## Datenschutz und Sicherheit

- **Was gesendet wird**: Der freigegebene Prompt mit Prüfanweisungen, optionalem benutzerdefiniertem Prompt, Betreff und verarbeitetem Nachrichtentext; das An-Feld wird standardmäßig ausgelassen.
- **Was nicht gesendet wird**: Anhänge und der API-Schlüssel in der Vorschau oder im Prompt (er wird separat im Anfrage-Header gesendet).
- **Lokale Speicherung**: API-Schlüssel und Cache liegen im Thunderbird-Profil. Der Cache speichert verschlüsselte Antworten und Zeitstempel; Profilzugriff bleibt ein Risiko.
- **Datenschutzfilter**: Zitat-/Signaturerkennung und optionale Maskierung sind heuristisch und können Informationen übersehen oder Text entfernen.
- **Übertragung**: Über HTTPS an Googles Gemini API; siehe [Googles Datenschutzrichtlinie](https://policies.google.com/privacy).
- **Datenverarbeitung**: Laut den [Gemini-API-Bedingungen](https://ai.google.dev/gemini-api/terms) kann Google Eingaben und Antworten kostenloser Dienste zur Produktverbesserung verwenden; menschliche Prüfer können sie einsehen. Senden Sie keine personenbezogenen, vertraulichen oder sensiblen Informationen an kostenlose Dienste. Nach den Bedingungen für kostenpflichtige Dienste verwendet Google Prompts und Antworten nicht zur Produktverbesserung, kann sie aber zur Missbrauchsverhinderung, Sicherheit und für gesetzlich erforderliche Offenlegungen begrenzt protokollieren. Gesonderte Teilnahme an [Datenfreigabe oder Contributor Tier](https://aistudio.google.com/docs/logs-policy) kann die Produktverbesserung nach den Bedingungen für kostenlose Dienste erlauben. Kostenpflichtige Nutzung bedeutet weder null Speicherung noch eine bedingungslose Erlaubnis für vertrauliche Informationen. Bedingungen und Datenverarbeitung können je nach Region, Vertrag und Abrechnung variieren; prüfen Sie die aktuellen Bedingungen und Ihre Kontoeinstellungen. Maskierung und Zitatausschluss garantieren keine vollständige Entfernung personenbezogener oder vertraulicher Informationen.

## API-Nutzung und Limits

Die Ratenlimits variieren je nach Modell und Kontostufe und können sich ändern. Prüfen Sie bei einer Ratenbegrenzung die aktuellen [Ratenlimits der Gemini API](https://ai.google.dev/gemini-api/docs/rate-limits) und das Kontingent Ihres Kontos.

## Best Practices

1. **Vorflug-Check**: Überprüfen Sie immer vor dem Senden wichtiger E-Mails
2. **Mehrfache Überprüfungen**: Wenn Sie nach einer Überprüfung erhebliche Änderungen vornehmen, überprüfen Sie erneut
3. **Aus Feedback lernen**: Achten Sie auf häufige Probleme, die die KI in Ihrem Schreiben identifiziert
4. **Mit Korrekturlesen kombinieren**: Verwenden Sie die KI-Überprüfung zusammen mit Ihrem eigenen Korrekturlesen
5. **Kontextbewusstsein**: Fügen Sie bei Bedarf Kontext in Ihrer E-Mail hinzu, um eine bessere Analyse zu erhalten

## Feature-Anfragen und Feedback

Wenn Sie Vorschläge haben oder Probleme finden, melden Sie diese bitte im GitHub-Repository des Projekts.
