# Guida all'utilizzo

[English](USAGE.md) | [日本語](USAGE.ja.md) | [Deutsch](USAGE.de.md) | [Français](USAGE.fr.md) | [简体中文](USAGE.zh_CN.md) | Italiano

Le richieste API consentono solo `https://generativelanguage.googleapis.com/v1/models/{model}:generateContent` sulla porta 443, senza informazioni utente, query, frammenti o reindirizzamenti. Il test di connessione invia un prompt generico, non l'e-mail. Le richieste scadono dopo 30 secondi; gli errori sono mostrati senza dettagli del server e la revisione può essere ripetuta. Gli endpoint salvati non consentiti vengono rifiutati senza modificarli. Le chiavi API sono mascherate e salvate localmente; chi può leggere il profilo può recuperarle. Limita le chiavi e ruotale se esposte. Consulta la [sicurezza](doc/it/SECURITY.md).

## Avvio rapido

1. **Installa l'estensione**
   - Installa l'estensione in Thunderbird (vedi README.md per le istruzioni di installazione)

2. **Configura la chiave API e l'endpoint**
   - Vai su **Strumenti** → **Componenti aggiuntivi e temi**
   - Trova **Gemini Mail Review** e clicca su **Preferenze**
   - Inserisci la tua chiave API Gemini
   - Seleziona un modello o inserisci un endpoint API personalizzato, quindi salva le impostazioni
     - Predefinito: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Per usare un altro modello, scegli un ID disponibile nel [catalogo dei modelli dell'API Gemini](https://ai.google.dev/gemini-api/docs/models) di Google.
     - Modelli disponibili: `gemini-3.5-flash-lite` e `gemini-3.8-flash`. Il vecchio modello predefinito `gemini-2.5-flash` viene migrato una sola volta durante l'aggiornamento; endpoint personalizzati e altre impostazioni vengono conservati.
   - (Facoltativo) Aggiungi modelli di prompt personalizzato per personalizzare come Gemini analizza le tue email
     - Puoi salvare fino a 3 modelli di prompt personalizzato con nomi
     - Ogni modello può avere un nome descrittivo e istruzioni personalizzate
     - **Supporto multilingue**: Scrivi il tuo prompt personalizzato in qualsiasi lingua e Gemini risponderà nella stessa lingua
       - Prompt in italiano → Risultati dell'analisi in italiano
       - Prompt in inglese → Risultati dell'analisi in inglese
       - Prompt in giapponese (日本語) → Risultati dell'analisi in giapponese (日本語)
       - Funziona per qualsiasi lingua supportata da Gemini
     - Esempio per la verifica di email aziendali (italiano): "Rivedi questa email per la comunicazione aziendale. Controlla se il linguaggio è educato, appropriato per i clienti e sufficientemente formale. Segnala eventuali espressioni inappropriate, innaturali o fuorvianti."
     - Esempio per la verifica di email aziendali (inglese): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
   - Clicca su **Verifica connessione** per verificare la configurazione
   - Clicca su **Salva impostazioni**
   - La conservazione della cache è di 7 giorni per impostazione predefinita e può essere impostata da 1 a 365 giorni.
   - In **Protezione della privacy**, per impostazione predefinita vengono esclusi il campo A, il testo citato riconosciuto e le sezioni di firma riconosciute. La mascheratura di indirizzi email e numeri di telefono è disattivata; anteprima e cache sono attive. Le opzioni non definite nelle installazioni esistenti usano questi valori predefiniti; le scelte salvate vengono mantenute dopo gli aggiornamenti.
   - Disattivando **Salva i risultati della revisione nella cache** vengono eliminate le voci esistenti e gli hash delle schede.

   ![Settings Page](doc/images/settings-page.png)
   *Pagina delle impostazioni che mostra la configurazione della chiave API, i prompt personalizzati e altre opzioni*

3. **Componi un'email**
   - Crea una nuova email o rispondi a un'email esistente
   - Scrivi la tua email come di consueto

4. **Verifica prima di inviare**
   - Prima di cliccare su Invia, clicca sull'icona **Gemini Mail Review** nella barra degli strumenti della finestra di composizione
   
   ![Compose Window with Icon](doc/images/compose-window-icon.png)
   *L'icona Gemini Mail Review nella barra degli strumenti della finestra di composizione di Thunderbird*
   
   - Il popup si apre con la selezione del modello:
     - Seleziona un modello di prompt personalizzato dal menu a discesa (se ne hai configurati)
     - Rivedi e modifica il prompt personalizzato se necessario
     - Clicca su **Analizza email** per avviare l'analisi
   
   ![Template Selection](doc/images/popup-template-selection.png)
   *Popup che mostra la selezione del modello e l'editor del prompt personalizzato*
   
   - Con l'anteprima attiva per impostazione predefinita, controlla il prompt elaborato esatto e il modello. **Invia a Gemini** approva la richiesta; **Annulla** non invia alcuna richiesta API. La chiave API non viene mostrata e il prompt approvato viene inviato senza modifiche.
   - Attendi l'analisi dell'IA (di solito 2-5 secondi)
   
   ![Analyzing](doc/images/popup-analyzing.png)
   *Analisi in corso*
   
   - Rivedi il feedback
   
   ![Analysis Results](doc/images/popup-results.png)
   *Feedback e suggerimenti dell'IA visualizzati*

5. **Agisci sul feedback**
   - **Invia l’originale senza modifiche**: Invia il messaggio corrente tramite Thunderbird; restano attivi i controlli standard di invio
   - **Modifica email**: Chiude la finestra di revisione e torna al messaggio invariato
   - **Applica la modifica suggerita**: Sostituisce solo il corpo con la revisione visualizzata e torna alla composizione; non invia il messaggio

Se il messaggio cambia dopo la revisione, invio e applicazione vengono bloccati finché non controlli di nuovo il contenuto corrente. L'applicazione è disattivata se i filtri privacy hanno escluso o modificato il corpo oppure se l'HTML contiene immagini o link, per evitare perdite di contenuto. Le risposte di Gemini sono trattate come testo non attendibile; le revisioni HTML vengono sottoposte a escape e non sono mai eseguite.

## Capire i risultati dalla cache

Quando analizzi la stessa email più volte, l'estensione utilizza una cache intelligente per risparmiare chiamate API e fornire feedback istantaneo.

### Risposta dalla cache
Quando rivedi un'email che hai già analizzato, vedrai un indicatore di risposta dalla cache:

![Cached Result](doc/images/popup-cached-result.png)
*Risultato dell'analisi dalla cache mostrato istantaneamente con l'indicatore "📦 Showing cached response"*

### Avviso di contenuto modificato
Se modifichi la tua email dopo averla analizzata, la verifica successiva mostra un'analisi precedente con un avviso solo se modello/endpoint, prompt personalizzato e impostazioni di privacy sono invariati:

![Content Changed](doc/images/popup-content-changed.png)
*Analisi precedente mostrata con l'avviso "⚠️ Email content has changed" e opzione per richiedere una nuova analisi*

Questo ti consente di:
- Vedere rapidamente il tuo feedback precedente
- Decidere se hai bisogno di una nuova analisi per le tue modifiche
- Cliccare su "Request Again from Gemini" se desideri una nuova analisi del contenuto aggiornato

## Privacy, anteprima e cache

La richiesta Gemini contiene le istruzioni di revisione dell'estensione, il prompt personalizzato selezionato, l'oggetto e il corpo elaborato del messaggio. Il campo A è omesso per impostazione predefinita; gli indirizzi riconosciuti dei destinatari vengono inoltre rimossi da oggetto, corpo e prompt personalizzato. Anche le citazioni riconosciute nelle risposte/inoltri e le sezioni di firma riconosciute vengono rimosse per impostazione predefinita. I corpi in testo semplice e HTML vengono convertiti in testo. La mascheratura di indirizzi email e probabili numeri di telefono è disattivata per impostazione predefinita.

Il filtraggio è euristico: può non rilevare informazioni personali o riservate e può rimuovere testo involontariamente. Non garantisce l'anonimizzazione. Esamina l'anteprima prima di approvare e non fare affidamento su questi filtri per contenuti altamente sensibili.

La cache è attiva per impostazione predefinita e memorizza solo la risposta Gemini crittografata e il timestamp, non direttamente il corpo del messaggio originale né il prompt personalizzato. La risposta può comunque contenere informazioni personali o riservate. L'ID della cache include hash del prompt elaborato esatto, dell'endpoint del modello e un'impronta della configurazione privacy/prompt personalizzato; viene memorizzato e usato per derivare la chiave di crittografia. La crittografia quindi non protegge da chi può accedere al profilo Thunderbird.

La cache contiene al massimo 50 risultati recenti ed elimina le voci scadute secondo il periodo configurato (7 giorni per impostazione predefinita, da 1 a 365 giorni). **Cancella tutti i dati dalla cache** nelle impostazioni rimuove le voci della cache e gli hash delle schede. Anche la disattivazione della cache elimina questi dati; le richieste in corso non possono salvarli di nuovo. Riattivandola, la cache è vuota. Al primo utilizzo della cache dopo questo aggiornamento, le vecchie voci e gli hash delle schede vengono eliminati una sola volta perché le chiavi precedenti usavano un formato di richiesta diverso. La revisione che avvia questa migrazione non viene memorizzata intenzionalmente nella cache; ripetila per salvare il risultato.

Gemini elabora i contenuti approvati secondo l'[Informativa sulla privacy di Google](https://policies.google.com/privacy). Non utilizzare l'estensione per contenuti altamente riservati se questa elaborazione non è accettabile.

## Esempi di casi d'uso

### Verifica degli errori grammaticali
**Scenario**: Non sei sicuro se la tua email contenga errori di battitura o grammaticali.

**Azione**: Clicca sul pulsante Gemini Mail Review. L'IA identificherà gli errori di ortografia e grammatica e suggerirà correzioni.

### Verifica del tono professionale
**Scenario**: Stai inviando un'email professionale importante e vuoi assicurarti che sembri professionale.

**Azione**: Usa la funzione di verifica per ottenere feedback sul tono e la professionalità. L'IA ti dirà se il tono è appropriato o se sono necessarie modifiche.

### Rilevamento di allegati mancanti
**Scenario**: Hai menzionato "vedi in allegato" nella tua email ma hai dimenticato di allegare il file.

**Azione**: L'IA può rilevare quando fai riferimento ad allegati e avvisarti se nessuno è allegato (nota: richiede che il contenuto dell'email menzioni gli allegati).

### Verifica della chiarezza
**Scenario**: Hai scritto un'email complessa e vuoi assicurarti che sia chiara.

**Azione**: La verifica identificherà le sezioni poco chiare e suggerirà modi per migliorare la chiarezza e la concisione.

### Verifica di email multilingue
**Scenario**: Scrivi email in lingue diverse dall'italiano e vuoi un'analisi nella tua lingua madre.

**Azione**: Crea un modello di prompt personalizzato nella tua lingua preferita. L'IA analizzerà la tua email e fornirà feedback in quella stessa lingua. Ad esempio:
- Scrivi il tuo prompt personalizzato in italiano → Ottieni risultati dell'analisi in italiano
- Scrivi il tuo prompt personalizzato in inglese → Ottieni risultati dell'analisi in inglese
- Scrivi il tuo prompt personalizzato in giapponese → Ottieni risultati dell'analisi in giapponese

**Esempi di prompt personalizzati per lingua**:

**Italiano**:
```
Analizza questa email e verifica:
- Grammatica e ortografia
- Tono professionale
- Chiarezza del messaggio
- Potenziali problemi
Fornisci commenti e suggerimenti in italiano.
```

**Inglese (English)**:
```
Review this email and check:
- Grammar and spelling
- Professional tone
- Message clarity
- Potential issues
Provide feedback and suggestions in English.
```

**Giapponese (日本語)**:
```
このメールを分析して、以下の点を確認してください：
- 文法とスペルミス
- 敬語の適切な使用
- ビジネスメールとしての適切さ
- 言い回しの自然さ
問題点があれば、理由と修正案を日本語で提示してください。
```

## Capire i risultati della verifica

L'analisi dell'IA include tipicamente:

- **✓ Feedback positivo**: Cosa funziona bene nella tua email
- **⚠️ Avvisi**: Cose che potrebbero essere preoccupanti ma non necessariamente errori
- **❌ Problemi**: Problemi che dovrebbero essere risolti prima dell'invio
- **💡 Suggerimenti**: Raccomandazioni specifiche per il miglioramento

## Consigli per risultati migliori

1. **Scrivi prima, verifica dopo**: Completa la tua email prima di eseguire la verifica per ottenere feedback più completo
2. **Usa oggetti descrittivi**: Includi un oggetto per una migliore analisi contestuale
3. **Verifica regolarmente**: Prendi l'abitudine di verificare le email importanti prima di inviarle
4. **Non affidarti troppo**: Usa l'IA come assistente utile, non come sostituto del tuo giudizio
5. **Consapevolezza della privacy**: Ricorda che la tua email viene inviata all'API di Google per l'analisi

## Risoluzione dei problemi

### Nessun risultato di analisi
- Controlla la tua connessione Internet
- Verifica che la tua chiave API sia configurata correttamente
- Assicurati di non aver superato i limiti di frequenza dell'API

### Risposta lenta
- Le email più grandi richiedono più tempo per essere analizzate
- I tempi di risposta dell'API possono variare in base al carico del server
- Considera di verificare le sezioni separatamente per le email molto lunghe

### Suggerimenti imprecisi
- L'IA è utile ma non perfetta
- Usa il tuo giudizio quando valuti i suggerimenti
- Il contesto è importante - conosci il tuo destinatario meglio dell'IA

### Problemi con la chiave API
- Assicurati che la tua chiave API sia valida e attiva
- Verifica di non aver superato la tua quota
- Genera una nuova chiave se quella vecchia non funziona

## Privacy e sicurezza

- **Cosa viene inviato**: Il prompt approvato con istruzioni di revisione, eventuale prompt personalizzato, oggetto e corpo elaborato; il campo A è escluso per impostazione predefinita.
- **Cosa non viene inviato**: Allegati e chiave API nell'anteprima o nel prompt (la chiave viene inviata separatamente nell'intestazione della richiesta).
- **Archiviazione locale**: La chiave API e la cache sono nel profilo Thunderbird. La cache conserva risposte crittografate e timestamp; l'accesso al profilo resta un rischio.
- **Filtri privacy**: Il rilevamento di citazioni/firme e la mascheratura facoltativa sono euristici e possono non rilevare informazioni o rimuovere testo.
- **Trasmissione**: Tramite HTTPS all'API Gemini di Google; consulta l'[Informativa sulla privacy di Google](https://policies.google.com/privacy).
- **Trattamento dei dati**: Secondo i [termini dell'API Gemini](https://ai.google.dev/gemini-api/terms), Google può usare contenuti e risposte dei servizi gratuiti per migliorare i prodotti e revisori umani possono esaminarli. Non inviare informazioni personali, riservate o sensibili ai servizi gratuiti. Secondo i termini dei servizi a pagamento Google non usa prompt e risposte per migliorare i prodotti, ma può registrarli per un periodo limitato per prevenire abusi, garantire la sicurezza e soddisfare obblighi legali di divulgazione. L'adesione separata alla [condivisione dei dati o al Contributor Tier](https://aistudio.google.com/docs/logs-policy) può consentire il miglioramento dei prodotti secondo i termini dei servizi gratuiti. Il pagamento non significa assenza di conservazione né autorizzazione incondizionata a inviare informazioni riservate. Termini e trattamento possono variare per regione, contratto e fatturazione; verifica i termini aggiornati e le impostazioni del tuo account. La mascheratura e l'esclusione delle citazioni non garantiscono la rimozione completa delle informazioni personali o riservate.

## Utilizzo e limiti dell'API

I limiti di frequenza variano in base al modello e al livello dell'account e possono cambiare. Se una richiesta viene limitata, consulta i [limiti di frequenza attuali dell'API Gemini](https://ai.google.dev/gemini-api/docs/rate-limits) e la quota del tuo account.

## Best practice

1. **Verifica pre-invio**: Verifica sempre prima di inviare email importanti
2. **Verifiche multiple**: Se apporti modifiche significative dopo una verifica, verifica di nuovo
3. **Impara dal feedback**: Presta attenzione ai problemi comuni che l'IA identifica nella tua scrittura
4. **Combina con la revisione manuale**: Usa la verifica dell'IA in aggiunta alla tua revisione personale
5. **Consapevolezza del contesto**: Aggiungi contesto nella tua email se necessario per una migliore analisi

## Richieste di funzionalità e feedback

Se hai suggerimenti o trovi problemi, segnalali nel repository GitHub del progetto.
