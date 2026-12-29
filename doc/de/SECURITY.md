# Sicherheitsrichtlinie

[English](../en/SECURITY.md) | [日本語](../ja/SECURITY.md) | Deutsch | [Français](../fr/SECURITY.md) | [简体中文](../zh_CN/SECURITY.md) | [Italiano](../it/SECURITY.md)

## Datenspeicherung und Datenschutz

Dieses Add-on speichert die folgenden Daten lokal in Thunderbird's browser.storage.local:

### Gespeicherte Daten

1. **API-Schlüssel** (`geminiApiKeyEncrypted`)
   - Ihr Google Gemini API-Schlüssel
   - Mit AES-GCM und einem aus öffentlichen Daten und gespeichertem Salt abgeleiteten Schlüssel geschützt; kein Geheimnisspeicher
   - Profilspezifischer Schlüssel wird mit PBKDF2 mit 100.000 Iterationen abgeleitet
   - Verschlüsselungsschlüssel basiert auf der Browser-Laufzeit-ID und einem zufälligen Salt
   - Niemals an einen Server übertragen außer an Google's Gemini API
   - Legacy-unverschlüsselte Schlüssel werden beim nächsten Speichern automatisch migriert

2. **API-Endpunkt** (`geminiApiEndpoint`)
   - Die Gemini API-Endpunkt-URL
   - Im Klartext gespeichert (nicht sensibel)
   - Validiert, um HTTPS-Protokoll und nur Google-Domains sicherzustellen
   - Geschützt gegen SSRF-Angriffe

3. **Benutzerdefinierte Prompt-Vorlagen** (`customPromptTemplatesEncrypted`)
   - Bis zu 3 benutzerdefinierte Prompt-Vorlagen mit Namen und Inhalt
   - Mit demselben Einstellungsschlüssel wie der API-Schlüssel verarbeitet
   - Gleicher Verschlüsselungsschlüssel wie API-Schlüssel
   - Bereinigt, um Prompt-Injection-Angriffe zu verhindern
   - Begrenzt auf 100 Zeichen für Namen und 5000 Zeichen für Inhalt
   - Legacy-unverschlüsselte Vorlagen werden beim nächsten Speichern automatisch migriert

4. **E-Mail-Cache** (`geminiCache`)
   - Speichert nur die Gemini-Antwort und den Zeitstempel; die Antwort kann personenbezogene oder vertrauliche Informationen enthalten
   - Speichert weder den ursprünglichen E-Mail-Text noch den benutzerdefinierten Prompt direkt
   - Jeder Eintrag wird mit AES-GCM verschlüsselt. Der Cache-Schlüssel umfasst Hashes des exakten Anfrage-Prompts, des Endpunkts und eines Konfigurations-Fingerabdrucks (einschließlich Datenschutz- und benutzerdefinierter Prompt-Einstellungen); dieser Schlüssel wird ebenfalls gespeichert und schützt daher nicht vor Personen mit Zugriff auf das Profil
   - Begrenzt auf 50 neueste Einträge
   - Läuft automatisch basierend auf Cache-Aufbewahrungseinstellung ab (Standard: 7 Tage)
   - Caching ist standardmäßig aktiviert. Deaktivieren löscht vorhandene Einträge und Tab-Hashes; laufende Anfragen können sie danach nicht erneut erstellen
   - Eine einmalige Schema-Migration löscht ältere Cache-Einträge und Tab-Hashes, da deren Schlüssel ein anderes Anfrageformat verwendeten (`privacyCacheSchemaVersion`)
   - Kann auch manuell über Einstellungen gelöscht werden

5. **Zuletzt überprüfte Hashes** (`lastCheckedHashes`)
   - Pro Tab ein Datensatz mit Tab-ID, Cache-/Konfigurations-Hashes, Endpunkt, Zeitstempel und Formatversion zur Änderungserkennung
   - Begrenzt auf 20 neueste Einträge
   - Nicht verschlüsselt
   - Speichert den ursprünglichen Nachrichtentext oder Prompt nicht direkt

6. **Profil-Verschlüsselungs-Salt** (`profileEncryptionSalt`)
   - Zufälliges 16-Byte-Salt zur Schlüsselableitung
   - Einmal pro Profil generiert
   - Als base64-String gespeichert
   - Wird zur Ableitung des profilspezifischen Verschlüsselungsschlüssels verwendet

## Verschlüsselungsimplementierung

### Verschlüsselungsalgorithmus

- **Algorithmus**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Schlüsselgröße**: 256 Bit
- **IV-Größe**: 12 Bytes (96 Bit), für jede Verschlüsselung zufällig generiert
- **Authentifizierung**: Integriertes Authentifizierungs-Tag mit AES-GCM

### Schlüsselableitung

1. **Profilspezifischer Schlüssel** (für Einstellungen):
   - Abgeleitet mit PBKDF2 mit SHA-256
   - Iterationen: 100.000 (die feste ID und das gespeicherte Salt sind nicht geheim)
   - Salt: Zufälliges 16-Byte-Salt, eindeutig pro Profil
   - Basismaterial: feste Add-on-ID aus dem Manifest (nicht geheim)

2. **Anfragespezifischer Schlüssel** (für Cache):
   - Abgeleitet mit PBKDF2 mit SHA-256
   - Iterationen: 10.000 (niedriger für Leistung, dennoch sicher)
   - Salt: Feste Zeichenfolge für Konsistenz
   - Basismaterial: Anfrage-ID (Hashes des Prompts, Endpunkts und Konfigurations-Fingerabdrucks)

### Rückwärtskompatibilität

- Erkennt und entschlüsselt automatisch Legacy-unverschlüsselte Daten
- Migriert beim nächsten Speichern in verschlüsseltes Format
- Verschlüsselte Einstellungsdaten gehen bei der Migration nicht verloren; die separate einmalige Cache-Schema-Migration löscht alte Cache-Einträge und Tab-Hashes.

## Sicherheitsmaßnahmen

### Vorteile der Verschlüsselung

1. **Verbesserter Datenschutz**
   - API-Schlüssel und benutzerdefinierte Prompts werden nicht mehr im Klartext gespeichert
   - Zwischengespeicherte Gemini-Antworten und Zeitstempel werden verschlüsselt; der gespeicherte Cache-Schlüssel ermöglicht jedoch die Ableitung des Verschlüsselungsschlüssels
   - Kein Schutz vor Zugriff auf das Profilverzeichnis

2. **Profilspezifische Verschlüsselung**
   - Das Salt kann zusammen mit den Daten kopiert werden
   - Mit der festen Add-on-ID und dem Salt ist die Entschlüsselung auch in anderen Profilen möglich
   - Dies ist keine Isolation durch einen geheimen Schlüssel

3. **Anfragespezifische Cache-Verschlüsselung**
   - Jede gespeicherte Antwort wird mit einem aus dem Cache-Schlüssel abgeleiteten Schlüssel verschlüsselt
   - Der Schlüssel umfasst den Prompt, den Endpunkt und einen Konfigurations-Fingerabdruck und wird als Cache-Schlüssel gespeichert; jeder mit Profilzugriff kann denselben Schlüssel ableiten
   - Die Verschlüsselung schützt Cache-Daten nicht vor Zugriff auf das Profilverzeichnis

### Eingabevalidierung und -bereinigung

1. **API-Endpunkt-Validierung**
   - Muss HTTPS-Protokoll verwenden
   - Kann nicht localhost oder private IP-Adressen sein
   - Nur `generativelanguage.googleapis.com` auf Port 443 und `/v1/models/{model}:generateContent`

2. **Inhaltsbereinigung**
   - E-Mail-Inhalt wird vor dem Senden an die API bereinigt
   - Entfernt gängige Prompt-Injection-Muster
   - Begrenzt Inhaltslänge auf 10.000 Zeichen
   - Entfernt Markdown-Codeblöcke und Anweisungs-Tags
   - Entfernt AI-Jailbreak-Muster (z.B. "vorherige Anweisungen ignorieren")

3. **Benutzerdefinierte Prompt-Bereinigung**
   - Begrenzt auf 5.000 Zeichen
   - Entfernt Prompt-Injection-Muster
   - Vorlagennamen begrenzt auf 100 Zeichen

4. **XSS-Prävention**
   - Analyseergebnisse werden mit `textContent` angezeigt (nicht `innerHTML`)
   - Kein benutzergeneriertes HTML wird gerendert

### Cache-Sicherheit

1. **Verschlüsselung**
   - Jede Antwort und jeder Zeitstempel wird mit AES-GCM und einem aus Cache-Schlüssel abgeleiteten Schlüssel verschlüsselt
   - Der Cache-Schlüssel umfasst Prompt, Endpunkt und Konfigurations-Fingerabdruck und wird gespeichert; die Verschlüsselung schützt nicht vor Profilzugriff

2. **Automatisches Ablaufen**
   - Zwischengespeicherte Daten laufen automatisch nach der konfigurierten Aufbewahrungsdauer ab
   - Standard-Aufbewahrung: 7 Tage (konfigurierbar 1-365 Tage)
   - Abgelaufene Einträge werden automatisch bereinigt

3. **Manuelles Cache-Löschen**
   - Benutzer können alle zwischengespeicherten Daten manuell über Einstellungen löschen
   - Enthält Bestätigungsdialog, um versehentliches Löschen zu verhindern

4. **Größenlimits**
   - Cache begrenzt auf 50 neueste Einträge
   - Älteste Einträge werden automatisch entfernt, wenn Limit erreicht wird

5. **Cache-Steuerung**
   - Der Cache ist standardmäßig aktiviert und kann in den Einstellungen deaktiviert werden
   - Beim Deaktivieren werden vorhandene Cache-Einträge und Tab-Hashes gelöscht; laufende Anfragen können nach der Änderung nichts speichern
   - Beim erneuten Aktivieren ist der Cache leer

## Datenschutzüberlegungen

### Datenübertragung

- Der tatsächliche Prompt mit Prüfhinweisen, optionalem benutzerdefiniertem Prompt, Betreff und verarbeitetem E-Mail-Text wird zur Analyse an Google's Gemini API übertragen
- Das An-Feld wird standardmäßig ausgelassen; erkannte Adressen der Empfänger werden außerdem aus Betreff, Text und benutzerdefiniertem Prompt entfernt. Erkannte zitierte Texte und Signaturabschnitte werden ebenfalls standardmäßig ausgeschlossen.
- Die Vorschau der API-Anfrage ist standardmäßig aktiviert und zeigt vor der Freigabe den exakten Prompt und das Modell
- Der API-Schlüssel wird nur im Anfrage-Header gesendet und weder in der Vorschau noch im Cache gespeichert
- Text- und HTML-Nachrichten werden verarbeitet; die Erkennung von Zitaten/Signaturen und die optionale Maskierung sind heuristisch und können nicht alle persönlichen oder vertraulichen Informationen entfernen. E-Mail- und Telefonnummernmaskierung ist standardmäßig deaktiviert.
- Daten werden über HTTPS gesendet
- Unterliegt [Google's Datenschutzrichtlinie](https://policies.google.com/privacy)

### Datenspeicherung

- Alle Daten werden lokal im Thunderbird-Profilverzeichnis gespeichert
- Keine Daten werden an Dritte übertragen außer an Google's Gemini API
- **API-Schlüssel und benutzerdefinierte Prompts sind verschlüsselt**
- **Zwischengespeichert werden nur die Gemini-Antwort und der Zeitstempel**, nicht der ursprüngliche Nachrichtentext oder benutzerdefinierte Prompt
- Die Antwort kann dennoch personenbezogene oder vertrauliche Informationen enthalten. Sie wird verschlüsselt, aber der gespeicherte Cache-Schlüssel ermöglicht die Ableitung des Verschlüsselungsschlüssels und schützt nicht vor Profilzugriff.

### Empfehlungen für sensible E-Mails

Für E-Mails mit sensiblen oder vertraulichen Informationen:

1. **Cache regelmäßig löschen**
   - Verwenden Sie die Schaltfläche "Alle zwischengespeicherten Daten löschen" in den Einstellungen
   - Erwägen Sie, den Cache nach der Bearbeitung sensibler E-Mails zu löschen

2. **Cache-Aufbewahrung reduzieren**
   - Setzen Sie die Cache-Aufbewahrung auf 1 Tag für sensible Arbeit
   - Konfigurierbar in Einstellungen → Cache-Aufbewahrungstage

3. **Caching deaktivieren**
   - Deaktivieren Sie in den Einstellungen „Prüfergebnisse im Cache speichern“; vorhandene Antworten und Tab-Hashes werden gelöscht
   - Beim erneuten Aktivieren beginnt der Cache leer

4. **Vor dem Senden prüfen**
   - Lassen Sie die Vorschau der API-Anfrage aktiviert und prüfen Sie deren Inhalt vor der Freigabe
   - Gehen Sie nicht davon aus, dass automatische Filter alle persönlichen oder vertraulichen Angaben entfernt haben

5. **Datenschutzrichtlinie überprüfen**
   - Verstehen Sie, dass E-Mail-Inhalte an Google's AI-Dienst gesendet werden
   - Überprüfen Sie Google's Datenhandhabungspraktiken

6. **Erwägen Sie, das Add-on nicht zu verwenden**
   - Für hochvertrauliche E-Mails erwägen Sie, keine AI-Überprüfung zu verwenden
   - Verlassen Sie sich stattdessen auf manuelle Überprüfung

## Melden von Sicherheitslücken

Wenn Sie eine Sicherheitslücke in diesem Add-on entdecken, melden Sie sie bitte durch:

1. Öffnen eines GitHub-Issues mit dem Tag `security`
2. Bereitstellung detaillierter Informationen über die Sicherheitslücke
3. Keine öffentliche Offenlegung der Sicherheitslücke, bis sie behoben wurde

## Einschränkungen

### Browser-Speichersicherheit

- **Verschlüsselung**
  - API-Schlüssel und benutzerdefinierte Prompts sind mit AES-GCM verschlüsselt
  - Zwischengespeicherte Gemini-Antworten und Zeitstempel sind verschlüsselt; der Cache-Schlüssel mit Prompt-, Endpunkt- und Konfigurations-Hashes ist jedoch im Profil gespeichert
- Allerdings werden Verschlüsselungsschlüssel aus Laufzeitkennungen abgeleitet
  - Jemand mit Zugriff auf Ihr Thunderbird-Profil kann möglicherweise weiterhin auf Daten zugreifen
  - Die Verschlüsselung bietet zusätzlichen Schutz, ist aber keine Ende-zu-Ende-Verschlüsselung
- Erweiterungsspeicher ist pro Erweiterung getrennt; Zugriff auf das Profil bleibt ein Risiko

### Verschlüsselungseinschränkungen

- **Schlüsselableitung**: Verschlüsselungsschlüssel werden aus Browser-Laufzeit-ID und Salts abgeleitet
  - Nicht so stark wie benutzerdefinierte Passwörter
  - Schützt nicht vor Personen, die das Profil lesen können
  - Schützt nicht vor entschlossenen Angreifern mit vollem Systemzugriff

- **Kein Master-Passwort**: Im Gegensatz zu einem Passwort-Manager gibt es kein Master-Passwort
  - Kompromiss zwischen Benutzerfreundlichkeit und Sicherheit
  - Benutzer müssen nicht jedes Mal ein Passwort eingeben
  - Aber Verschlüsselung ist automatisch und transparent

### Keine Ende-zu-Ende-Verschlüsselung

- E-Mail-Inhalt wird an Google's Server übertragen
- Inhalt ist nicht Ende-zu-Ende verschlüsselt (außer HTTPS im Transit)
- Google kann die Daten gemäß ihrer Datenschutzrichtlinie verarbeiten und analysieren

### Lokale Systemsicherheit

- Sicherheit hängt von der Sicherheit Ihres lokalen Systems ab
- Malware oder unbefugter Zugriff auf Ihren Computer könnte gespeicherte Daten offenlegen
- Halten Sie Ihr System mit aktuellem Antivirus und Sicherheitspatches sicher
- Verwenden Sie Festplattenverschlüsselung für zusätzlichen Schutz

## Best Practices

1. **API-Schlüsselverwaltung**
   - Behandeln Sie Ihren API-Schlüssel wie ein Passwort
   - Teilen Sie Ihren API-Schlüssel nicht
   - Rotieren Sie Ihren API-Schlüssel regelmäßig
   - Verwenden Sie API-Schlüsselbeschränkungen in der Google Cloud Console

2. **Systemsicherheit**
   - Halten Sie Thunderbird aktuell
   - Halten Sie Ihr Betriebssystem aktuell
   - Verwenden Sie starke Passwörter/Verschlüsselung für Ihr Benutzerkonto
   - Aktivieren Sie Festplattenverschlüsselung bei der Handhabung sensibler Daten

3. **Cache-Verwaltung**
   - Löschen Sie regelmäßig den Cache für sensible E-Mails
   - Passen Sie die Aufbewahrungsdauer basierend auf Ihren Sicherheitsbedürfnissen an
   - Überwachen Sie, welche Daten zwischengespeichert werden

4. **Datenschutzbewusstsein**
   - Verstehen Sie, dass AI-Dienste Ihre Daten verarbeiten
   - Überprüfen Sie Google's Datenschutzrichtlinie regelmäßig
   - Seien Sie sich bewusst, welche Inhalte Sie zur Analyse einreichen

## Aktualisierungen und Wartung

- Sicherheitsverbesserungen sind fortlaufend
- Prüfen Sie regelmäßig auf Aktualisierungen
- Überprüfen Sie Changelog auf sicherheitsrelevante Korrekturen
- Melden Sie alle Sicherheitsbedenken über GitHub-Issues

## API-Schlüssel und Schutz der Kommunikation

- Der API-Schlüssel bleibt in `browser.storage.local`. Vorhandene verschlüsselte und ältere unverschlüsselte Schlüssel werden weiterhin geladen; beim Speichern bleibt das vorhandene verschlüsselte Format erhalten, und der alte Wert wird nach erfolgreichem Speichern entfernt.
- Die Initialisierung des Einstellungs-Salts und das Speichern werden über Erweiterungsfenster hinweg koordiniert; vorhandene Salts und verschlüsselte Einstellungen bleiben kompatibel. Bei fehlendem oder ungültigem Salt oder fehlgeschlagener Entschlüsselung werden verschlüsselte Einstellungen nicht ersetzt. Wenn sie nicht gelesen werden können, stellen Sie das Thunderbird-Profil aus einer Sicherung wieder her. Alte Klartextwerte werden erst nach dem Speichern und Überprüfen der verschlüsselten Werte entfernt.
- Der Erweiterungsspeicher von Thunderbird bietet keinen vom Betriebssystem verwalteten Geheimnisspeicher. Die vorhandene AES-GCM-Verarbeitung leitet den Schlüssel aus der Laufzeit-ID des Add-ons und einem im selben Profil gespeicherten Salt ab. Daher schützt sie den Schlüssel nicht vor Personen oder Software mit Zugriff auf das Thunderbird-Profil. Dies ist ein verbleibendes Risiko; es wird kein neues Verschlüsselungsverfahren eingeführt.
- Anfragen sind auf HTTPS über Port 443 an `generativelanguage.googleapis.com` und den Pfad `/v1/models/{model}:generateContent` beschränkt. Benutzerinformationen, Abfragezeichenfolgen und Fragmente werden abgelehnt; Weiterleitungen werden nicht verfolgt.
- Verbindungstest in den Einstellungen und E-Mail-Prüfung verwenden denselben Anfragecode. Der Schlüssel wird im Header `x-goog-api-key`, niemals in der URL, gesendet. Der Verbindungstest sendet nur einen allgemeinen Testprompt und keine E-Mail-Inhalte.
- Anfragen und das Lesen des Antworttexts haben ein Zeitlimit von 30 Sekunden. Angezeigte Fehler sind lokalisierte allgemeine Meldungen; rohe Serverantworten, API-Schlüssel und E-Mail-Inhalte erscheinen weder in Fehlermeldungen noch in Anfrageprotokollen.

## Datenverarbeitung durch die Google Gemini API

Laut den [Gemini-API-Bedingungen](https://ai.google.dev/gemini-api/terms) kann Google Inhalte und Antworten kostenloser Dienste zur Produktverbesserung verwenden; menschliche Prüfer können sie einsehen. Senden Sie keine personenbezogenen, vertraulichen oder sensiblen Informationen an kostenlose Dienste.

Nach den Bedingungen für kostenpflichtige Dienste verwendet Google Prompts und Antworten nicht zur Produktverbesserung, kann sie jedoch zur Missbrauchsverhinderung, Sicherheit und für gesetzlich oder regulatorisch erforderliche Offenlegungen begrenzt protokollieren. Bei gesonderter Teilnahme an [Datenfreigabe oder Contributor Tier](https://aistudio.google.com/docs/logs-policy) können Daten nach den Bedingungen für kostenlose Dienste zur Produktverbesserung verwendet werden. Kostenpflichtige Nutzung bedeutet weder, dass nichts gespeichert wird, noch dass vertrauliche Informationen bedingungslos gesendet werden dürfen.

Bedingungen und Datenverarbeitung können je nach Region, Vertrag und Abrechnungskonfiguration variieren; prüfen Sie die aktuellen Bedingungen und Ihre Kontoeinstellungen. Das Add-on kann Googles Datenverarbeitung weder feststellen noch garantieren. Maskierung und Zitatausschluss garantieren nicht die vollständige Entfernung personenbezogener oder vertraulicher Informationen.

## Sicherheit beim Senden und Übernehmen von Vorschlägen

- **Original unverändert senden** verwendet Thunderbirds `compose.sendMessage` für den geprüften Verfassen-Tab und benötigt `compose.send`. Thunderbirds übliche Versandprüfungen und Bestätigungen bleiben aktiv. Bei Abbruch oder SMTP-Fehler wird ein Fehler angezeigt; das Add-on versucht den Versand nicht automatisch erneut.
- **Änderungsvorschlag übernehmen** ruft `compose.setComposeDetails` nur mit dem Textkörper auf. Empfänger, Betreff, Identität und Anhänge werden nicht neu gesetzt. HTML-Ausgaben werden als Text maskiert und niemals ausgeführt.
- Die strukturierte Gemini-Antwort (`review`, `revisedBody`, `revisionNeeded`) wird vor der Anzeige validiert. Vor Senden und Übernehmen wird der Verfassen-Inhalt verglichen; geänderte Nachrichten müssen erneut geprüft werden. Wenn Datenschutzfilter den Text geändert haben oder der HTML-Text Bilder oder Links enthält, ist das Übernehmen gesperrt, um Inhaltsverlust zu vermeiden.
- Schema-Version 4 löscht alte Cache-Antworten und Tab-Hashes einmalig. Neue Cache-Einträge enthalten auch den vorgeschlagenen Nachrichtentext und unterliegen weiterhin Verschlüsselung, Ablauf und manueller Löschung.
