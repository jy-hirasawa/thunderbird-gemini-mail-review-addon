# Gemini Mail Review - Estensione per Thunderbird

Un'estensione per Thunderbird che utilizza l'IA Gemini di Google per revisionare le tue email prima di inviarle. Ricevi feedback intelligente su ortografia, grammatica, tono, chiarezza e potenziali problemi.

[English](README.md) | [日本語](README.ja.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | [简体中文](README.zh_CN.md) | Italiano

## Funzionalità

- 🤖 **Revisione basata su IA**: Utilizza l'API Gemini di Google per analizzare le tue email
- ✅ **Controlli completi**: Verifica ortografia, grammatica, tono, professionalità e chiarezza
- ⚠️ **Rilevamento problemi**: Identifica potenziali problemi come allegati mancanti o messaggi poco chiari
- 🎯 **Facile da usare**: Clicca semplicemente sull'icona dell'estensione nella finestra di composizione
- 🛡️ **Opzioni privacy**: Escludi destinatari, citazioni riconosciute o firme; maschera facoltativamente indirizzi email e numeri di telefono
- 👀 **Anteprima della richiesta**: Esamina il prompt elaborato esatto e il modello selezionato prima dell'invio
- ✉️ **Azioni dopo la revisione**: Invia il messaggio originale tramite Thunderbird, torna alla bozza invariata o applica la revisione strutturata di Gemini; le revisioni influenzate dai filtri privacy vanno controllate manualmente
- 🔒 **Archiviazione locale**: le chiavi API e i dati della cache sono salvati localmente in Thunderbird; vedere i limiti sotto
- 📦 **Cache intelligente**: Memorizza automaticamente le risposte per evitare chiamate API ridondanti per lo stesso contenuto email

## Installazione

### Da una release

1. Scarica l'ultima versione da https://github.com/jy-hirasawa/thunderbird-gemini-mail-review-addon/releases/
2. Apri Thunderbird
3. Vai su **Strumenti** → **Componenti aggiuntivi e temi** (oppure premi `Ctrl+Shift+A`)
4. Clicca sull'icona dell'ingranaggio ⚙️ e seleziona **Installa componente aggiuntivo da file**
5. Seleziona il file `.xpi` scaricato

### Requisiti

- Versione minima di installazione: Thunderbird 102.0 (dichiarazione del manifest; non significa che ogni versione di Thunderbird sia stata testata realmente)
- Consigliato: l'ultimo aggiornamento di manutenzione della serie Thunderbird 153 ESR oppure l'ultima versione regolare; consulta le [note di rilascio di Thunderbird](https://www.thunderbird.net/en-US/thunderbird/releases/)
- Si mantiene Manifest Version 2
- Una chiave API Google Gemini (disponibile gratuitamente)

## Configurazione

1. Ottieni una chiave API Gemini:
   - Visita [Google AI Studio](https://aistudio.google.com/apikey)
   - Accedi con il tuo account Google
   - Clicca su **Crea chiave API**
   - Copia la chiave generata

2. Configura l'estensione:
   - In Thunderbird, vai su **Strumenti** → **Componenti aggiuntivi e temi**
   - Trova **Gemini Mail Review** nella tua lista di estensioni
   - Clicca su **Opzioni** o **Preferenze**
   - Incolla la tua chiave API
   - Seleziona un modello o inserisci un endpoint API personalizzato, quindi salva le impostazioni
     - Predefinito: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Modelli disponibili: `gemini-3.5-flash-lite` e `gemini-3.8-flash`. Il vecchio modello predefinito `gemini-2.5-flash` viene migrato una sola volta durante l'aggiornamento; endpoint personalizzati e altre impostazioni vengono conservati.
   - (Facoltativo) Aggiungi modelli di prompt personalizzato per personalizzare come Gemini analizza le tue email
     - Puoi salvare fino a 3 modelli di prompt personalizzato con nomi
     - Ogni modello sarà disponibile per la selezione durante la revisione delle email
     - I prompt personalizzati vengono anteposti alla richiesta di analisi
     - **Supporto multilingue**: Scrivi prompt in qualsiasi lingua per ottenere risultati di analisi in quella lingua
     - Esempio (italiano): "Rivedi questa email per la comunicazione professionale. Controlla se il linguaggio è educato, appropriato per i clienti e sufficientemente formale. Segnala eventuali espressioni inappropriate, innaturali o fuorvianti."
     - Esempio (inglese): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
   - (Facoltativo) Configura i giorni di conservazione della cache (1-365 giorni)
     - Predefinito: 7 giorni
     - Determina per quanto tempo vengono conservati i risultati dell'analisi nella cache prima della scadenza
   - Controlla le opzioni di **Protezione della privacy**. Per impostazione predefinita vengono esclusi il campo A, il testo citato riconosciuto e le sezioni di firma riconosciute; la mascheratura di indirizzi email e numeri di telefono è disattivata. Anteprima e cache sono attive.
     - Le impostazioni non definite nelle installazioni esistenti usano questi valori predefiniti; le scelte salvate esplicitamente vengono mantenute dopo gli aggiornamenti.
     - Disattivando la cache vengono eliminate le voci esistenti e gli hash delle schede.
   - Clicca su **Salva impostazioni**
   - (Facoltativo) Clicca su **Verifica connessione** per verificare che la configurazione funzioni

## Utilizzo

1. Componi un'email come di consueto in Thunderbird
2. Prima di inviare, clicca sull'icona **Gemini Mail Review** nella barra degli strumenti della finestra di composizione
3. L'estensione si apre con un'interfaccia di selezione del modello:
   - **Seleziona modello di prompt personalizzato**: Scegli tra i modelli salvati (Modello 1, 2 o 3)
   - **Modifica prompt personalizzato**: Rivedi e modifica il prompt prima dell'analisi
   - Clicca su **Analizza email** per avviare la revisione
4. L'estensione analizzerà la tua email e mostrerà i risultati
   - Con l'anteprima attiva per impostazione predefinita, controlla il prompt esatto e il modello, quindi scegli **Invia a Gemini** o **Annulla**. Annullando non viene inviata alcuna richiesta API.
   - La chiave API non viene mostrata nell'anteprima; la richiesta usa il prompt visualizzato senza modificarlo.
   - Se la stessa richiesta elaborata e lo stesso endpoint sono già stati esaminati, il risultato nella cache viene mostrato subito
   - Apparirà un indicatore "📦 Visualizzazione risposta dalla cache" quando vengono mostrati i risultati dalla cache
5. Rivedi i feedback e i suggerimenti dell'IA
6. Scegli tra:
   - **Richiedi di nuovo a Gemini**: Ottieni una nuova analisi dall'API (mostrato solo per i risultati dalla cache o quando il contenuto è cambiato)
   - **Invia l’originale senza modifiche**: Invia il messaggio corrente tramite Thunderbird; restano attivi i controlli standard di invio
   - **Modifica email**: Chiude la finestra di revisione e torna al messaggio invariato
   - **Applica la modifica suggerita**: Sostituisce solo il corpo con la revisione visualizzata e torna alla composizione; non invia il messaggio

   Se il messaggio cambia dopo la revisione, l'invio e l'applicazione vengono bloccati: controlla di nuovo il contenuto corrente. L'applicazione è disattivata se i filtri privacy hanno escluso o modificato il corpo, oppure se l'HTML contiene immagini o link, per evitare perdite di contenuto.

### Comportamento della cache

L'estensione memorizza intelligentemente le risposte di Gemini per:
- **Risparmiare chiamate API**: Evitare richieste non necessarie per email già analizzate
- **Feedback più veloce**: Mostrare risultati istantanei alla riapertura della stessa email
- **Rilevamento intelligente**: Rileva le modifiche del contenuto e mostra prima un'analisi precedente solo se modello/endpoint, prompt personalizzato e impostazioni di privacy sono invariati

**Come funziona la cache:**
- Ogni revisione è identificata da un hash del prompt elaborato esatto, dell'endpoint del modello e di un'impronta della configurazione privacy e dei prompt personalizzati; modifiche al prompt, al modello o a queste impostazioni non riutilizzano quindi un risultato non pertinente
- Al primo utilizzo della cache dopo questo aggiornamento privacy, le vecchie voci e gli hash delle schede vengono eliminati una sola volta perché le chiavi precedenti usavano un formato di richiesta diverso. La revisione che avvia questa migrazione non viene volutamente memorizzata nella cache; ripetila per salvare il risultato.
- Ogni scheda di composizione tiene traccia dell'ultimo contenuto analizzato per rilevare le modifiche
- Se analizzi di nuovo la stessa email, viene mostrata istantaneamente la risposta dalla cache
- **Se modifichi l'email e la controlli di nuovo:**
  - Il risultato precedente viene mostrato solo se modello/endpoint, prompt personalizzato e impostazioni di privacy non sono cambiati; altrimenti non viene mostrato come risultato non aggiornato.
  - Viene mostrata prima l'analisi precedente con un indicatore "⚠️ Il contenuto dell'email è cambiato"
  - Appare un pulsante "Richiedi di nuovo a Gemini" per ottenere una nuova analisi del contenuto aggiornato
  - Questo ti permette di vedere rapidamente il feedback precedente mentre decidi se hai bisogno di una nuova revisione
- La cache memorizza le ultime 50 analisi email (le voci più vecchie vengono rimosse automaticamente)
- Le risposte nella cache vengono conservate per un periodo configurabile (predefinito: 7 giorni) e scadono automaticamente dopo
- Puoi personalizzare il periodo di conservazione della cache nelle impostazioni (1-365 giorni)
- La cache è attiva per impostazione predefinita. Memorizza solo la risposta Gemini crittografata e il timestamp, non direttamente il corpo del messaggio originale né il prompt personalizzato. La risposta può comunque contenere informazioni personali o riservate.
- Disattivando la cache si eliminano le voci esistenti e gli hash delle schede; le richieste in corso non possono salvarli di nuovo. Riattivandola, la cache è vuota. Puoi anche usare **Cancella tutti i dati dalla cache** nelle impostazioni.
- La cache è memorizzata localmente nel tuo profilo Thunderbird usando browser.storage.local

## Elaborazione della privacy e dati inviati

La richiesta Gemini contiene le istruzioni di revisione dell'estensione, l'eventuale prompt personalizzato selezionato, l'oggetto e il corpo elaborato del messaggio. Gli allegati non vengono inclusi. Il campo A è omesso per impostazione predefinita; gli indirizzi riconosciuti dei destinatari vengono inoltre rimossi da oggetto, corpo e prompt personalizzato. Anche le citazioni riconosciute nelle risposte/inoltri e le sezioni di firma riconosciute vengono rimosse per impostazione predefinita. I corpi in testo semplice e HTML vengono convertiti in testo. La mascheratura di indirizzi email e probabili numeri di telefono è disattivata per impostazione predefinita.

Questi filtri si basano su euristiche e possono non rilevare informazioni personali o riservate oppure rimuovere testo involontariamente. Non garantiscono l'anonimizzazione. Esamina l'anteprima prima di approvare e non fare affidamento su queste funzioni per contenuti altamente sensibili.

L'IA controlla:
- Errori di ortografia e grammatica
- Tono e professionalità
- Chiarezza e concisione
- Informazioni mancanti
- Potenziali problemi o preoccupazioni

## Informativa sulla privacy

Questa estensione invia il contenuto delle tue email all'API Gemini di Google per l'analisi. Le tue email vengono elaborate secondo l'[Informativa sulla privacy di Google](https://policies.google.com/privacy).
Secondo i [termini dell'API Gemini](https://ai.google.dev/gemini-api/terms), Google può usare contenuti e risposte dei servizi gratuiti per migliorare i propri prodotti e revisori umani possono esaminarli. Non inviare informazioni personali, riservate o sensibili ai servizi gratuiti. Secondo i termini dei servizi a pagamento Google non usa prompt e risposte per migliorare i prodotti, ma può registrarli per un periodo limitato per prevenire abusi, garantire la sicurezza e soddisfare obblighi legali o normativi di divulgazione. L'adesione separata alla [condivisione dei dati o al Contributor Tier](https://aistudio.google.com/docs/logs-policy) può consentire il miglioramento dei prodotti secondo i termini dei servizi gratuiti. Il pagamento non significa assenza di conservazione né autorizzazione incondizionata a inviare informazioni riservate. Termini e trattamento dei dati possono variare in base a regione, contratto e configurazione della fatturazione; verifica i termini aggiornati e le impostazioni del tuo account. La mascheratura e l'esclusione delle citazioni non garantiscono la rimozione completa delle informazioni personali o riservate.

**Funzionalità di sicurezza**:
- Le chiavi API e i prompt personalizzati sono memorizzati localmente con crittografia AES-GCM
- Nella cache vengono memorizzate solo le risposte Gemini e i timestamp crittografati; le risposte possono comunque contenere informazioni personali o riservate
- La cache non memorizza direttamente il corpo del messaggio originale né il prompt personalizzato. Disattivandola vengono eliminate le voci esistenti e gli hash delle schede.
- L'ID della cache è memorizzato nel profilo e consente di derivare la chiave di crittografia; la crittografia della cache quindi non protegge dall'accesso al profilo.
- La chiave delle impostazioni deriva dall'ID fisso dell'add-on e da un salt salvato; chi può leggere il profilo può recuperare la chiave API
- Usa i controlli di accesso del sistema e la crittografia del disco, limita la chiave API Google e ruotala se esposta
- Consulta [SECURITY.md](doc/it/SECURITY.md) per i dettagli

**Importante**: Non utilizzare questa estensione per email altamente sensibili o riservate a meno che tu non sia a tuo agio con la loro elaborazione da parte del servizio IA di Google.

## Sviluppo

### Struttura del progetto

```
.
├── manifest.json       # Manifest dell'estensione
├── background.js       # Script in background
├── popup.html         # Interfaccia popup principale
├── popup.css          # Stili del popup
├── popup.js           # Logica del popup e integrazione API
├── options.html       # Pagina delle impostazioni
├── options.css        # Stili della pagina delle impostazioni
├── options.js         # Logica della pagina delle impostazioni
└── icons/             # Icone dell'estensione
```

### Build

Questa è una pura WebExtension senza passaggi di build richiesti. Carica semplicemente l'estensione come descritto nella sezione Installazione.

### Test

1. Installa l'estensione (vedi la sezione Installazione per le istruzioni)
2. Configura la tua chiave API nelle impostazioni
3. Componi un'email di test
4. Clicca sull'icona dell'estensione per testare la funzionalità di revisione

## Risoluzione dei problemi

### "Configura la tua chiave API Gemini"
- Vai alle impostazioni dell'estensione e inserisci la tua chiave API
- Assicurati che la chiave sia salvata (dovresti vedere un messaggio di successo)

### "Richiesta API non riuscita" o errori di connessione
- Verifica che la tua chiave API sia corretta
- Controlla la tua connessione Internet
- Assicurati di non aver superato i limiti di frequenza dell'API (il piano gratuito ha dei limiti)
- Prova a testare la connessione nella pagina delle impostazioni

### Il popup non appare
- Assicurati di essere in una finestra di composizione (non nella finestra principale di Thunderbird)
- Prova a chiudere e riaprire la finestra di composizione
- Controlla la console degli errori di Thunderbird per eventuali errori

## Licenza

Licenza MIT - vedi il file LICENSE per i dettagli

## Contributi

I contributi sono benvenuti! Sentiti libero di segnalare problemi o inviare pull request.

## Disclaimer

Questa estensione non è ufficialmente affiliata a Google o Mozilla. Utilizzare a proprio rischio.
