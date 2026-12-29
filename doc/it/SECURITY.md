# Politica di sicurezza

[English](../en/SECURITY.md) | [日本語](../ja/SECURITY.md) | [Deutsch](../de/SECURITY.md) | [Français](../fr/SECURITY.md) | [简体中文](../zh_CN/SECURITY.md) | Italiano

## Archiviazione dei dati e privacy

Questo componente aggiuntivo memorizza i seguenti dati localmente in browser.storage.local di Thunderbird:

### Dati memorizzati

1. **Chiave API** (`geminiApiKeyEncrypted`)
   - La tua chiave API Google Gemini
   - Crittografata con AES-GCM e una chiave derivata da dati pubblici e un salt salvato; non è un archivio di segreti
   - La chiave specifica per profilo è derivata utilizzando PBKDF2 con 100.000 iterazioni
   - La chiave di crittografia è basata sull'ID di esecuzione del browser e un salt casuale
   - Mai trasmessa a nessun server tranne l'API Gemini di Google
   - Le chiavi non crittografate legacy vengono automaticamente migrate al prossimo salvataggio

2. **Endpoint API** (`geminiApiEndpoint`)
   - L'URL dell'endpoint dell'API Gemini
   - Memorizzato in testo normale (non sensibile)
   - Validato per garantire il protocollo HTTPS e solo i domini Google
   - Protetto contro attacchi SSRF

3. **Modelli di prompt personalizzato** (`customPromptTemplatesEncrypted`)
   - Fino a 3 modelli di prompt personalizzato con nomi e contenuto
   - Crittografati con la stessa chiave delle impostazioni usata per la chiave API
   - Stessa chiave di crittografia della chiave API
   - Vengono filtrati alcuni pattern noti; questo non previene tutti gli attacchi di prompt injection
   - Limitati a 100 caratteri per i nomi e 5.000 caratteri per il contenuto
   - I modelli non crittografati legacy vengono automaticamente migrati al prossimo salvataggio

4. **Cache email** (`geminiCache`)
   - Memorizza solo la risposta di Gemini e il timestamp; la risposta può contenere informazioni personali o riservate
   - Non memorizza direttamente il corpo del messaggio originale né il prompt personalizzato
   - Ogni voce è crittografata con AES-GCM. L'ID della cache include hash del prompt esatto della richiesta, dell'endpoint e un'impronta della configurazione (comprese le impostazioni privacy e dei prompt personalizzati); l'ID è memorizzato e quindi non protegge da chi può accedere al profilo
   - Limitato alle ultime 50 voci
   - Scade automaticamente in base all'impostazione di conservazione della cache (predefinito: 7 giorni)
   - La cache è abilitata per impostazione predefinita. Disabilitandola si eliminano le voci esistenti e gli hash delle schede; le richieste in corso non possono ricrearli successivamente
   - Una migrazione una tantum dello schema cancella le vecchie voci della cache e gli hash delle schede perché le relative chiavi usavano un formato di richiesta diverso (`privacyCacheSchemaVersion`)
   - Può anche essere cancellata manualmente tramite le impostazioni

5. **Ultimi hash verificati** (`lastCheckedHashes`)
   - Per ogni scheda, un record con ID della scheda, hash della cache/configurazione, endpoint, timestamp e versione del formato per rilevare le modifiche
   - Limitato alle ultime 20 voci
   - Non crittografato
   - Non memorizza direttamente il testo del messaggio originale né il prompt

6. **Salt di crittografia del profilo** (`profileEncryptionSalt`)
   - Salt casuale di 16 byte utilizzato per la derivazione della chiave
   - Generato una volta per profilo
   - Memorizzato come stringa base64
   - Utilizzato per derivare la chiave di crittografia specifica per profilo

## Implementazione della crittografia

### Algoritmo di crittografia

- **Algoritmo**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Dimensione chiave**: 256 bit
- **Dimensione IV**: 12 byte (96 bit), generati casualmente per ogni crittografia
- **Autenticazione**: Tag di autenticazione integrato con AES-GCM

### Derivazione della chiave

1. **Chiave specifica per profilo** (per le impostazioni):
   - Derivata usando PBKDF2 con SHA-256
   - Iterazioni: 100.000 (l'ID fisso e il salt salvato non sono segreti)
   - Salt: Salt casuale di 16 byte, unico per profilo
   - Materiale base: ID fisso dell'add-on nel manifest (non segreto)

2. **Chiave specifica per richiesta** (per la cache):
   - Derivata usando PBKDF2 con SHA-256
   - Iterazioni: 10.000 (inferiore per le prestazioni, ancora sicuro)
   - Salt: Stringa fissa per la coerenza
   - Materiale base: ID della richiesta (hash del prompt, dell'endpoint e dell'impronta della configurazione)

### Retrocompatibilità

- Rileva e decrittografa automaticamente i dati legacy non crittografati
- Migra al formato crittografato al prossimo salvataggio
- I dati delle impostazioni crittografati non vengono persi durante la migrazione; la migrazione separata e una tantum dello schema della cache elimina le vecchie voci e gli hash delle schede.

## Misure di sicurezza

### Vantaggi della crittografia

1. **Protezione dei dati migliorata**
   - Le chiavi API e i prompt personalizzati non sono più memorizzati in testo normale
   - Le risposte Gemini e i timestamp nella cache sono crittografati; tuttavia, l'ID della cache memorizzato consente di derivare la chiave di crittografia
   - Non protegge dall'accesso alla directory del profilo

2. **Crittografia specifica per profilo**
   - Il salt può essere copiato insieme ai dati
   - Con l'ID fisso e il salt, i dati possono essere decifrati anche in un altro profilo
   - Non è un isolamento tramite chiave segreta

3. **Crittografia della cache specifica per richiesta**
   - Ogni risposta memorizzata è crittografata con una chiave derivata dall'ID della cache
   - L'ID comprende il prompt, l'endpoint e un'impronta della configurazione ed è memorizzato come chiave della cache; chiunque abbia accesso al profilo può derivare la stessa chiave
   - La crittografia non protegge i dati della cache dall'accesso alla directory del profilo

### Validazione e sanificazione degli input

1. **Validazione dell'endpoint API**
   - Deve utilizzare il protocollo HTTPS
   - Non può essere localhost o indirizzi IP privati
   - Solo `generativelanguage.googleapis.com` sulla porta 443 e `/v1/models/{model}:generateContent`

2. **Sanificazione del contenuto**
   - Il contenuto dell'email viene sanificato prima di essere inviato all'API
   - Rimuove i pattern di iniezione di prompt comuni
   - Limita la lunghezza del contenuto a 10.000 caratteri
   - Rimuove i blocchi di codice Markdown e i tag di istruzione
   - Rimuove i pattern di jailbreak dell'IA (es. "ignora le istruzioni precedenti")

3. **Sanificazione dei prompt personalizzati**
   - Limitati a 5.000 caratteri
   - Rimuove i pattern di iniezione di prompt
   - Nomi dei modelli limitati a 100 caratteri

4. **Prevenzione XSS**
   - I risultati dell'analisi vengono mostrati usando `textContent` (non `innerHTML`)
   - Nessun HTML generato dall'utente viene renderizzato

### Sicurezza della cache

1. **Crittografia**
   - Ogni risposta e timestamp è crittografato con AES-GCM usando una chiave derivata dall'ID della cache
   - L'ID della cache comprende prompt, endpoint e impronta della configurazione ed è memorizzato; la crittografia non protegge dall'accesso al profilo

2. **Scadenza automatica**
   - I dati nella cache scadono automaticamente dopo il periodo di conservazione configurato
   - Conservazione predefinita: 7 giorni (configurabile da 1 a 365 giorni)
   - Le voci scadute vengono automaticamente eliminate

3. **Cancellazione manuale della cache**
   - Gli utenti possono cancellare manualmente tutti i dati nella cache tramite le impostazioni
   - Include una finestra di dialogo di conferma per evitare l'eliminazione accidentale

4. **Limiti di dimensione**
   - Cache limitata alle ultime 50 voci
   - Le voci più vecchie vengono automaticamente rimosse quando viene raggiunto il limite

5. **Controllo della cache**
   - La cache è abilitata per impostazione predefinita e può essere disabilitata nelle impostazioni
   - La disabilitazione elimina le voci esistenti e gli hash delle schede; le richieste in corso non possono salvare dati dopo la modifica
   - Riabilitandola, la cache riparte vuota

## Considerazioni sulla privacy

### Trasmissione dei dati

- Il prompt effettivo, con le istruzioni di revisione, l'eventuale prompt personalizzato, l'oggetto e il corpo elaborato del messaggio, viene trasmesso all'API Gemini di Google
- Il campo A viene omesso per impostazione predefinita; gli indirizzi riconosciuti dei destinatari vengono inoltre rimossi da oggetto, corpo e prompt personalizzato. Anche il testo citato riconosciuto e le sezioni di firma riconosciute vengono esclusi per impostazione predefinita.
- L'anteprima della richiesta API è abilitata per impostazione predefinita e mostra il prompt esatto e il modello prima dell'approvazione
- La chiave API viene inviata solo nell'intestazione della richiesta e non compare nell'anteprima né nella cache
- I corpi in testo semplice e HTML vengono elaborati; il rilevamento di citazioni/firme e l'occultamento facoltativo sono euristici e non garantiscono la rimozione di tutte le informazioni personali o riservate. L'occultamento di indirizzi email e numeri di telefono è disabilitato per impostazione predefinita.
- I dati vengono inviati tramite HTTPS
- Soggetto all'[Informativa sulla privacy di Google](https://policies.google.com/privacy)

### Archiviazione dei dati

- Tutti i dati sono memorizzati localmente nella directory del profilo di Thunderbird
- Nessun dato viene trasmesso a terze parti tranne l'API Gemini di Google
- **La chiave API e i prompt personalizzati sono crittografati**
- **Nella cache sono memorizzati solo la risposta Gemini e il timestamp**, non il corpo del messaggio originale né il prompt personalizzato
- La risposta può comunque contenere informazioni personali o riservate. È crittografata, ma l'ID della cache memorizzato consente di derivare la chiave di crittografia e non protegge dall'accesso al profilo.

### Raccomandazioni per le email sensibili

Per le email contenenti informazioni sensibili o riservate:

1. **Cancellare regolarmente la cache**
   - Usa il pulsante "Cancella tutti i dati dalla cache" nelle impostazioni
   - Considera di cancellare la cache dopo aver elaborato email sensibili

2. **Ridurre la conservazione della cache**
   - Imposta la conservazione della cache a 1 giorno per lavoro sensibile
   - Configurabile in Impostazioni → Giorni di conservazione della cache

3. **Disabilitare la cache**
   - Disabilita "Salva i risultati della revisione nella cache" nelle impostazioni; le risposte esistenti e gli hash delle schede vengono eliminati
   - Riabilitandola, la cache riparte vuota

4. **Controllare prima dell'invio**
   - Lascia abilitata l'anteprima della richiesta API e controllane il contenuto prima di approvare
   - Non presumere che i filtri automatici abbiano rimosso tutti i dati personali o riservati

5. **Consultare l'informativa sulla privacy**
   - Comprendi che il contenuto delle email viene inviato al servizio IA di Google
   - Consulta le pratiche di gestione dei dati di Google

6. **Considerare di non utilizzare il componente aggiuntivo**
   - Per email altamente riservate, considera di non utilizzare la revisione IA
   - Affidati invece alla revisione manuale

## Segnalazione di vulnerabilità di sicurezza

Se scopri una vulnerabilità di sicurezza in questo componente aggiuntivo, segnalala:

1. Aprendo un problema GitHub con il tag `security`
2. Fornendo informazioni dettagliate sulla vulnerabilità
3. Non divulgando pubblicamente la vulnerabilità fino a quando non è stata risolta

## Limitazioni

### Sicurezza dell'archiviazione del browser

- **Crittografia**
  - Le chiavi API e i prompt personalizzati sono crittografati con AES-GCM
  - Le risposte Gemini e i timestamp nella cache sono crittografati, ma l'ID della cache con hash di prompt, endpoint e configurazione è memorizzato nel profilo
- Tuttavia, le chiavi di crittografia sono derivate da identificatori di esecuzione
  - Qualcuno con accesso al tuo profilo Thunderbird potrebbe potenzialmente accedere ai dati
  - La crittografia fornisce protezione aggiuntiva ma non è crittografia end-to-end
- L'archiviazione è separata per estensione; l'accesso al profilo rimane un rischio

### Limitazioni della crittografia

- **Derivazione della chiave**: Le chiavi di crittografia sono derivate dall'ID di esecuzione del browser e dai salt
  - Non altrettanto forte delle password fornite dall'utente
  - Non protegge da chi può leggere il profilo
  - Non protegge contro aggressori determinati con accesso completo al sistema

- **Nessuna password principale**: A differenza di un gestore di password, non c'è una password principale
  - Compromesso tra usabilità e sicurezza
  - Gli utenti non devono inserire una password ogni volta
  - Ma la crittografia è automatica e trasparente

### Nessuna crittografia end-to-end

- Il contenuto dell'email viene trasmesso ai server di Google
- Il contenuto non è crittografato end-to-end (oltre a HTTPS in transito)
- Google può elaborare e analizzare i dati in base alla sua informativa sulla privacy

### Sicurezza del sistema locale

- La sicurezza dipende dalla sicurezza del tuo sistema locale
- Malware o accesso non autorizzato al tuo computer potrebbe esporre i dati memorizzati
- Mantieni il tuo sistema sicuro con un antivirus aggiornato e patch di sicurezza
- Usa la crittografia del disco per una protezione aggiuntiva

## Best practice

1. **Gestione della chiave API**
   - Tratta la tua chiave API come una password
   - Non condividere la tua chiave API
   - Ruota la tua chiave API periodicamente
   - Usa le restrizioni della chiave API nella Google Cloud Console

2. **Sicurezza del sistema**
   - Mantieni Thunderbird aggiornato
   - Mantieni il tuo sistema operativo aggiornato
   - Usa password/crittografia forti per il tuo account utente
   - Abilita la crittografia del disco se elabori dati sensibili

3. **Gestione della cache**
   - Cancella regolarmente la cache per le email sensibili
   - Regola il periodo di conservazione in base alle tue esigenze di sicurezza
   - Monitora i dati nella cache

4. **Consapevolezza della privacy**
   - Comprendi che i servizi IA elaborano i tuoi dati
   - Consulta regolarmente l'informativa sulla privacy di Google
   - Sii consapevole del contenuto che invii per l'analisi

## Aggiornamenti e manutenzione

- I miglioramenti alla sicurezza sono in corso
- Controlla regolarmente gli aggiornamenti
- Consulta il changelog per le correzioni relative alla sicurezza
- Segnala eventuali preoccupazioni sulla sicurezza tramite i problemi GitHub

## Chiave API e protezione delle richieste

- La chiave API resta in `browser.storage.local`. Le chiavi già cifrate e quelle legacy non cifrate continuano a essere caricate; il salvataggio mantiene il formato cifrato esistente e rimuove il valore legacy dopo il completamento corretto del salvataggio.
- L'inizializzazione del salt delle impostazioni e il salvataggio sono coordinati tra le finestre dell'estensione; i salt e le impostazioni cifrate esistenti restano compatibili. Se il salt è assente o non valido o la decifratura fallisce, le impostazioni cifrate non vengono sostituite. Se non sono leggibili, ripristina il profilo Thunderbird da un backup. I valori legacy in chiaro vengono rimossi solo dopo il salvataggio e la verifica dei valori cifrati.
- L'archiviazione delle estensioni Thunderbird non offre un archivio di segreti gestito dal sistema operativo. Il meccanismo AES-GCM esistente deriva la chiave dall'ID runtime dell'add-on e da un salt salvato nello stesso profilo; pertanto non protegge la chiave da persone o software in grado di leggere il profilo Thunderbird. Questo è un rischio residuo; non viene introdotto un nuovo metodo di cifratura.
- Le richieste sono limitate a HTTPS sulla porta 443 verso `generativelanguage.googleapis.com` e al percorso `/v1/models/{model}:generateContent`. Informazioni utente, parametri di query e frammenti vengono rifiutati; i reindirizzamenti non vengono seguiti.
- Il test di connessione nelle impostazioni e la revisione delle e-mail usano lo stesso codice di richiesta. La chiave viene inviata nell'intestazione `x-goog-api-key`, mai nell'URL. Il test di connessione invia solo un prompt di prova generico, non il contenuto delle e-mail.
- Le richieste e la lettura del corpo della risposta scadono dopo 30 secondi. Gli errori mostrati sono messaggi generici localizzati; le risposte grezze del server, le chiavi API e il contenuto delle e-mail non vengono inclusi nei messaggi di errore o nei log delle richieste.

## Trattamento dei dati dell'API Gemini di Google

Secondo i [termini dell'API Gemini](https://ai.google.dev/gemini-api/terms), Google può usare contenuti e risposte dei servizi gratuiti per migliorare i propri prodotti e revisori umani possono esaminarli. Non inviare informazioni personali, riservate o sensibili ai servizi gratuiti.

Secondo i termini dei servizi a pagamento Google non usa prompt e risposte per migliorare i prodotti, ma può registrarli per un periodo limitato per prevenire abusi, garantire la sicurezza e soddisfare obblighi legali o normativi di divulgazione. L'adesione separata alla [condivisione dei dati o al Contributor Tier](https://aistudio.google.com/docs/logs-policy) può consentire il miglioramento dei prodotti secondo i termini dei servizi gratuiti. Il pagamento non significa assenza di conservazione né autorizzazione incondizionata a inviare informazioni riservate.

Termini e trattamento dei dati possono variare in base a regione, contratto e configurazione della fatturazione; verifica i termini aggiornati e le impostazioni del tuo account. L'estensione non può determinare né garantire il trattamento dei dati da parte di Google. La mascheratura e l'esclusione delle citazioni non garantiscono la rimozione completa delle informazioni personali o riservate.

## Sicurezza dell'invio e delle revisioni

- **Invia l’originale senza modifiche** usa `compose.sendMessage` di Thunderbird per la scheda di composizione revisionata e richiede `compose.send`. Restano attivi i normali controlli e le conferme di invio di Thunderbird. Annullamenti ed errori SMTP vengono segnalati; l'estensione non riprova automaticamente.
- **Applica la modifica suggerita** chiama `compose.setComposeDetails` indicando solo il corpo, senza riscrivere destinatari, oggetto, identità o allegati. L'output HTML viene sottoposto a escape come testo e non viene mai eseguito.
- La risposta strutturata di Gemini (`review`, `revisedBody`, `revisionNeeded`) viene convalidata prima di essere mostrata. Prima dell'invio o dell'applicazione si confronta una snapshot del messaggio; i messaggi modificati vanno revisionati di nuovo. L'applicazione viene disattivata se i filtri privacy hanno modificato il corpo o se l'HTML contiene immagini o link, per evitare perdite di contenuto.
- La versione schema 4 elimina una volta le vecchie risposte in cache e gli hash delle schede. Le nuove voci includono anche il corpo suggerito e restano protette dalle funzioni esistenti di cifratura, scadenza e cancellazione.
