# Gemini Mail Review - Thunderbird Add-on

Ein Thunderbird-Add-on, das Google's Gemini AI verwendet, um Ihre E-Mails vor dem Senden zu überprüfen. Erhalten Sie intelligentes Feedback zu Rechtschreibung, Grammatik, Tonfall, Klarheit und potenziellen Problemen.

[English](README.md) | [日本語](README.ja.md) | Deutsch | [Français](README.fr.md) | [简体中文](README.zh_CN.md) | [Italiano](README.it.md)

## Funktionen

- 🤖 **KI-gestützte Überprüfung**: Verwendet Googles Gemini API zur Analyse Ihrer E-Mails
- ✅ **Umfassende Prüfungen**: Überprüft Rechtschreibung, Grammatik, Tonfall, Professionalität und Klarheit
- ⚠️ **Problemerkennung**: Identifiziert potenzielle Probleme wie fehlende Anhänge oder unklare Nachrichten
- 🎯 **Einfach zu bedienen**: Klicken Sie einfach auf das Add-on-Symbol im Verfassen-Fenster
- 🛡️ **Datenschutzoptionen**: Empfänger, erkannte Zitate und Signaturen ausschließen; E-Mail-Adressen und Telefonnummern optional maskieren
- 👀 **Anfragevorschau**: Exakten verarbeiteten Prompt und das ausgewählte Modell vor dem Senden prüfen
- ✉️ **Aktionen nach der Prüfung**: Die ursprüngliche Nachricht über Thunderbird senden, zum unveränderten Entwurf zurückkehren oder Geminis strukturierte Textänderung übernehmen; bei Datenschutzfiltern muss der Vorschlag manuell geprüft werden
- 🔒 **Lokale Speicherung**: API-Schlüssel und Cache-Daten werden lokal in Thunderbird gespeichert; Einschränkungen siehe unten
- 📦 **Intelligentes Caching**: Speichert automatisch Antworten zwischen, um redundante API-Aufrufe für denselben E-Mail-Inhalt zu vermeiden

## Installation

### Aus einer Release-Version

1. Laden Sie die neueste Version von https://github.com/jy-hirasawa/thunderbird-gemini-mail-review-addon/releases/ herunter
2. Öffnen Sie Thunderbird
3. Gehen Sie zu **Extras** → **Add-ons und Themes** (oder drücken Sie `Strg+Umschalt+A`)
4. Klicken Sie auf das Zahnradsymbol ⚙️ und wählen Sie **Add-on aus Datei installieren**
5. Wählen Sie die heruntergeladene `.xpi`-Datei aus

### Anforderungen

- Mindestversion für die Installation: Thunderbird 102.0 (Angabe im Manifest; keine Aussage, dass jede Thunderbird-Version praktisch getestet wurde)
- Empfohlen: das neueste Wartungsupdate der Thunderbird-153-ESR-Reihe oder die neueste reguläre Version; siehe [Thunderbird-Versionshinweise](https://www.thunderbird.net/en-US/thunderbird/releases/)
- Manifest Version 2 wird beibehalten
- Ein Google Gemini API-Schlüssel (kostenlose Version verfügbar)

## Einrichtung

1. Holen Sie sich einen Gemini API-Schlüssel:
   - Besuchen Sie [Google AI Studio](https://aistudio.google.com/apikey)
   - Melden Sie sich mit Ihrem Google-Konto an
   - Klicken Sie auf **API-Schlüssel erstellen**
   - Kopieren Sie den generierten Schlüssel

2. Konfigurieren Sie das Add-on:
   - Gehen Sie in Thunderbird zu **Extras** → **Add-ons und Themes**
   - Finden Sie **Gemini Mail Review** in Ihrer Add-on-Liste
   - Klicken Sie auf **Einstellungen** oder **Optionen**
   - Fügen Sie Ihren API-Schlüssel ein
   - Wählen Sie ein Modell aus oder geben Sie einen benutzerdefinierten API-Endpunkt ein und speichern Sie die Einstellungen
     - Standard: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Verfügbare Auswahl: `gemini-3.5-flash-lite` und `gemini-3.8-flash`. Der alte Standard `gemini-2.5-flash` wird bei der Aktualisierung einmalig migriert; benutzerdefinierte Endpunkte und andere Einstellungen bleiben erhalten.
   - (Optional) Fügen Sie benutzerdefinierte Eingabeaufforderungsvorlagen hinzu, um anzupassen, wie Gemini Ihre E-Mails analysiert
     - Sie können bis zu 3 benutzerdefinierte Eingabeaufforderungsvorlagen mit Namen speichern
     - Jede Vorlage ist bei der Überprüfung von E-Mails zur Auswahl verfügbar
     - Benutzerdefinierte Eingabeaufforderungen werden der Analyseanfrage vorangestellt
     - **Mehrsprachige Unterstützung**: Schreiben Sie Eingabeaufforderungen in jeder Sprache für Analyseergebnisse in dieser Sprache
     - Beispiel (Englisch): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Beispiel (Japanisch): "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - (Optional) Konfigurieren Sie die Cache-Aufbewahrungstage (1-365 Tage)
     - Standard: 7 Tage
     - Bestimmt, wie lange zwischengespeicherte Analyseergebnisse aufbewahrt werden, bevor sie ablaufen
   - Prüfen Sie die Optionen unter **Datenschutz**. Standardmäßig werden das An-Feld, erkannte zitierte Texte und erkannte Signaturabschnitte ausgeschlossen; E-Mail- und Telefonnummernmaskierung ist deaktiviert. Vorschau und Cache sind aktiviert.
     - Fehlende Einstellungen bei bestehenden Installationen verwenden diese Standardwerte; ausdrücklich gespeicherte Einstellungen bleiben bei Updates erhalten.
     - Beim Deaktivieren des Caches werden vorhandene Cache-Einträge und Tab-Hashes gelöscht.
   - Klicken Sie auf **Einstellungen speichern**
   - (Optional) Klicken Sie auf **Verbindung testen**, um zu überprüfen, ob Ihre Konfiguration funktioniert

## Verwendung

1. Verfassen Sie wie gewohnt eine E-Mail in Thunderbird
2. Klicken Sie vor dem Senden auf das **Gemini Mail Review**-Symbol in der Symbolleiste des Verfassen-Fensters
3. Das Add-on öffnet sich mit einer Vorlagenauswahlschnittstelle:
   - **Benutzerdefinierte Eingabeaufforderungsvorlage auswählen**: Wählen Sie aus Ihren gespeicherten Vorlagen (Vorlage 1, 2 oder 3)
   - **Benutzerdefinierte Eingabeaufforderung bearbeiten**: Überprüfen und ändern Sie die Eingabeaufforderung vor der Analyse
   - Klicken Sie auf **E-Mail analysieren**, um die Überprüfung zu starten
4. Das Add-on analysiert Ihre E-Mail und zeigt die Ergebnisse an
   - Mit der standardmäßig aktivierten Vorschau prüfen Sie den exakten Prompt und das Modell und wählen dann **An Gemini senden** oder **Abbrechen**. Abbrechen sendet keine API-Anfrage.
   - Der API-Schlüssel wird nicht in der Vorschau angezeigt; die Anfrage verwendet den unveränderten angezeigten Prompt.
   - Wenn dieselbe verarbeitete Anfrage und derselbe Endpunkt bereits geprüft wurden, wird das Cache-Ergebnis sofort angezeigt
   - Ein Indikator "📦 Zwischengespeicherte Antwort wird angezeigt" erscheint bei der Anzeige zwischengespeicherter Ergebnisse
5. Überprüfen Sie das KI-Feedback und die Vorschläge
6. Wählen Sie entweder:
   - **Erneut von Gemini anfordern**: Holen Sie eine neue Analyse von der API (wird nur für zwischengespeicherte Ergebnisse oder bei geändertem Inhalt angezeigt)
   - **Original unverändert senden**: Sendet die aktuelle Nachricht über Thunderbird; die normalen Versandprüfungen gelten weiterhin
   - **E-Mail bearbeiten**: Schließt das Prüffenster und kehrt zur unveränderten Nachricht zurück
   - **Änderungsvorschlag übernehmen**: Ersetzt nur den Nachrichtentext und kehrt zum Verfassen zurück; die Nachricht wird nicht gesendet

   Wenn die Nachricht nach der Prüfung geändert wurde, sind Senden und Übernehmen gesperrt. Prüfen Sie den aktuellen Inhalt erneut. Wurden Inhalte durch Datenschutzfilter ausgelassen oder geändert oder enthält HTML Bilder oder Links, ist das Übernehmen gesperrt, damit keine Nachrichteninhalte verloren gehen.

### Caching-Verhalten

Das Add-on speichert Gemini-Antworten intelligent zwischen, um:
- **API-Aufrufe zu sparen**: Unnötige Anfragen für bereits analysierte E-Mails vermeiden
- **Schnelleres Feedback**: Sofortige Ergebnisse beim erneuten Öffnen derselben E-Mail anzeigen
- **Intelligente Erkennung**: Erkennt Inhaltsänderungen und zeigt eine vorherige Analyse nur dann zuerst an, wenn Modell/Endpunkt, benutzerdefinierter Prompt und Datenschutzeinstellungen unverändert sind

**Wie Caching funktioniert:**
- Jede Prüfung wird anhand eines Hashes des exakten verarbeiteten Prompts, des Modell-Endpunkts und eines Fingerabdrucks der Datenschutz-/Prompt-Konfiguration identifiziert; geänderte Prompts, Modelle oder diese Einstellungen verwenden daher nicht versehentlich ein anderes Ergebnis
- Bei der ersten Cache-Nutzung nach diesem Datenschutzupdate werden alte Cache-Einträge und Tab-Hashes einmalig gelöscht, da die vorherigen Schlüssel ein anderes Anfrageformat verwendeten. Die Prüfung, bei der diese Migration stattfindet, wird absichtlich nicht zwischengespeichert; führen Sie die Prüfung erneut aus, damit das Ergebnis im Cache gespeichert werden kann.
- Jede Verfassen-Registerkarte verfolgt den zuletzt analysierten Inhalt, um Änderungen zu erkennen
- Wenn Sie dieselbe E-Mail erneut analysieren, wird die zwischengespeicherte Antwort sofort angezeigt
- **Wenn Sie die E-Mail bearbeiten und erneut überprüfen:**
  - Das vorherige Ergebnis wird nur angezeigt, wenn Modell/Endpunkt, benutzerdefinierter Prompt und Datenschutzeinstellungen unverändert sind; andernfalls wird kein altes Ergebnis als veraltet angezeigt.
  - Die vorherige Analyse wird zuerst mit einem Indikator "⚠️ E-Mail-Inhalt hat sich geändert" angezeigt
  - Eine Schaltfläche "Erneut von Gemini anfordern" erscheint, um eine neue Analyse für den aktualisierten Inhalt zu erhalten
  - Dies ermöglicht es Ihnen, schnell das vorherige Feedback zu sehen, während Sie entscheiden, ob Sie eine neue Überprüfung benötigen
- Der Cache speichert die letzten 50 E-Mail-Analysen (älteste Einträge werden automatisch entfernt)
- Zwischengespeicherte Antworten werden für einen konfigurierbaren Zeitraum (Standard: 7 Tage) aufbewahrt und laufen danach automatisch ab
- Sie können den Cache-Aufbewahrungszeitraum in den Einstellungen anpassen (1-365 Tage)
- Der Cache ist standardmäßig aktiviert. Er speichert nur die verschlüsselte Gemini-Antwort und den Zeitstempel, nicht direkt den ursprünglichen E-Mail-Text oder den benutzerdefinierten Prompt. Die Antwort selbst kann personenbezogene oder vertrauliche Informationen enthalten.
- Deaktivieren des Caches löscht vorhandene Cache-Einträge und Tab-Hashes; laufende Anfragen können sie nicht erneut speichern. Bei erneutem Aktivieren ist der Cache leer. Sie können auch **Alle zwischengespeicherten Daten löschen** in den Einstellungen verwenden.
- Der Cache wird lokal in Ihrem Thunderbird-Profil mit browser.storage.local gespeichert

## Datenschutzverarbeitung und übermittelte Daten

Die Gemini-Anfrage enthält die Prüfanweisungen des Add-ons, einen ausgewählten benutzerdefinierten Prompt, den Betreff und den verarbeiteten Nachrichtentext. Anhänge werden nicht einbezogen. Das An-Feld wird standardmäßig ausgelassen; erkannte Adressen der Empfänger werden außerdem aus Betreff, Text und benutzerdefiniertem Prompt entfernt. Erkannte zitierte Antwort-/Weiterleitungsabschnitte und Signaturabschnitte werden ebenfalls standardmäßig entfernt. Klartext- und HTML-Nachrichten werden in Text umgewandelt. E-Mail-Adressen und mutmaßliche Telefonnummern werden standardmäßig nicht maskiert.

Diese Filter verwenden Heuristiken und können persönliche oder vertrauliche Informationen übersehen oder unbeabsichtigt Text entfernen. Sie garantieren keine Anonymisierung. Prüfen Sie die Vorschau vor der Freigabe und verlassen Sie sich bei hochsensiblen Inhalten nicht auf diese Funktionen.

Die KI überprüft auf:
- Rechtschreib- und Grammatikfehler
- Tonfall und Professionalität
- Klarheit und Prägnanz
- Fehlende Informationen
- Potenzielle Probleme oder Bedenken

## Datenschutzhinweis

Dieses Add-on sendet Ihren E-Mail-Inhalt zur Analyse an Google's Gemini API. Ihre E-Mails werden gemäß [Google's Datenschutzerklärung](https://policies.google.com/privacy) verarbeitet.
Laut den [Gemini-API-Bedingungen](https://ai.google.dev/gemini-api/terms) kann Google Inhalte und Antworten kostenloser Dienste zur Produktverbesserung verwenden; menschliche Prüfer können sie einsehen. Senden Sie keine personenbezogenen, vertraulichen oder sensiblen Informationen an kostenlose Dienste. Nach den Bedingungen für kostenpflichtige Dienste verwendet Google Prompts und Antworten nicht zur Produktverbesserung, kann sie jedoch zur Missbrauchsverhinderung, Sicherheit und für gesetzlich oder regulatorisch erforderliche Offenlegungen begrenzt protokollieren. Bei gesonderter Teilnahme an [Datenfreigabe oder Contributor Tier](https://aistudio.google.com/docs/logs-policy) können Daten nach den Bedingungen für kostenlose Dienste zur Produktverbesserung verwendet werden. Kostenpflichtige Nutzung bedeutet weder, dass nichts gespeichert wird, noch dass vertrauliche Informationen bedingungslos gesendet werden dürfen. Bedingungen und Datenverarbeitung können je nach Region, Vertrag und Abrechnungskonfiguration variieren; prüfen Sie die aktuellen Bedingungen und Ihre Kontoeinstellungen. Maskierung und Zitatausschluss garantieren nicht die vollständige Entfernung personenbezogener oder vertraulicher Informationen.

**Sicherheitsfunktionen**:
- API-Schlüssel und benutzerdefinierte Eingabeaufforderungen werden lokal mit AES-GCM-Verschlüsselung gespeichert
- Nur verschlüsselte Gemini-Antworten und Zeitstempel werden zwischengespeichert; Antworten können weiterhin personenbezogene oder vertrauliche Informationen enthalten
- Der Cache speichert den ursprünglichen Nachrichtentext oder den benutzerdefinierten Prompt nicht direkt. Beim Deaktivieren werden bestehende Einträge und Tab-Hashes gelöscht.
- Der Cache-Schlüssel wird im Profil gespeichert und ermöglicht die Ableitung des Verschlüsselungsschlüssels; die Cache-Verschlüsselung schützt daher nicht vor Profilzugriff.
- Der Einstellungsschlüssel wird aus der festen Add-on-ID und einem gespeicherten Salt abgeleitet; wer das Profil lesen kann, kann den API-Schlüssel wiederherstellen
- Verwenden Sie Betriebssystem-Zugriffsschutz und Festplattenverschlüsselung, beschränken Sie den Google-API-Schlüssel und erneuern Sie ihn bei Offenlegung
- Details finden Sie unter [SECURITY.md](doc/de/SECURITY.md)

**Wichtig**: Verwenden Sie dieses Add-on nicht für hochsensible oder vertrauliche E-Mails, es sei denn, Sie sind damit einverstanden, dass sie von Google's KI-Dienst verarbeitet werden.

## Entwicklung

### Projektstruktur

```
.
├── manifest.json       # Add-on-Manifest
├── background.js       # Hintergrundskript
├── popup.html         # Haupt-Popup-Oberfläche
├── popup.css          # Popup-Stile
├── popup.js           # Popup-Logik und API-Integration
├── options.html       # Einstellungsseite
├── options.css        # Einstellungsseitenstile
├── options.js         # Einstellungsseitenlogik
└── icons/             # Add-on-Symbole
```

### Erstellen

Dies ist eine reine WebExtension ohne erforderlichen Build-Schritt. Laden Sie einfach die Erweiterung wie im Installationsabschnitt beschrieben.

### Testen

1. Installieren Sie das Add-on (siehe Installationsabschnitt für Anweisungen)
2. Konfigurieren Sie Ihren API-Schlüssel in den Einstellungen
3. Verfassen Sie eine Test-E-Mail
4. Klicken Sie auf das Add-on-Symbol, um die Überprüfungsfunktion zu testen

## Fehlerbehebung

### "Bitte konfigurieren Sie Ihren Gemini API-Schlüssel"
- Gehen Sie zu den Add-on-Einstellungen und geben Sie Ihren API-Schlüssel ein
- Stellen Sie sicher, dass der Schlüssel gespeichert ist (Sie sollten eine Erfolgsmeldung sehen)

### "API-Anfrage fehlgeschlagen" oder Verbindungsfehler
- Überprüfen Sie, ob Ihr API-Schlüssel korrekt ist
- Prüfen Sie Ihre Internetverbindung
- Stellen Sie sicher, dass Sie die API-Ratenlimits nicht überschritten haben (kostenlose Version hat Limits)
- Versuchen Sie, die Verbindung auf der Einstellungsseite zu testen

### Das Popup erscheint nicht
- Stellen Sie sicher, dass Sie sich in einem Verfassen-Fenster befinden (nicht im Haupt-Thunderbird-Fenster)
- Versuchen Sie, das Verfassen-Fenster zu schließen und erneut zu öffnen
- Überprüfen Sie die Thunderbird-Fehlerkonsole auf Fehler

## Lizenz

MIT-Lizenz - siehe LICENSE-Datei für Details

## Mitwirken

Beiträge sind willkommen! Bitte zögern Sie nicht, Probleme oder Pull-Requests einzureichen.

## Haftungsausschluss

Dieses Add-on ist nicht offiziell mit Google oder Mozilla verbunden. Nutzung auf eigene Gefahr.
