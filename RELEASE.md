# Sipario Aperto · 14 dicembre 2026

Il sito istituzionale e la biglietteria restano due applicazioni distinte. La home usa il video originale hero.mp4. Mostra due titoli fino a 760 pixel di larghezza e tre sugli schermi più grandi. Le tre notizie pubblicate più recenti seguono gli spettacoli. La sezione notizie compare quando esiste almeno una notizia pubblicata.

## Aggiornare gli spettacoli

1. Nel pannello amministrativo di sipario-aperto-zero crea o modifica lo spettacolo e le sue repliche. Controlla il titolo, la sede, il prezzo, la data, la locandina e i crediti.
2. Mantieni lo stesso titolo sulle repliche della medesima produzione. Per l’Auditorium conserva la dicitura tra parentesi che identifica la sede nella piattaforma.
3. Salva e apri «Scheda sul sito» dalla replica selezionata. Dopo la distribuzione delle due applicazioni il collegamento porta alla scheda pubblica con quella data evidenziata.
4. Le repliche attive con prenotazioni chiuse restano consultabili senza il pulsante Prenota. Le repliche disattivate spariscono. All’ultima data trascorsa, il titolo passa nell’archivio finché i documenti pubblici restano attivi. Eliminare o disattivare tutte le repliche rimuove anche la scheda dinamica.

Il sito legge i campi pubblici della raccolta spettacoli di sipario-aperto-online mediante una query Firestore REST. Legge il programma entrando nelle sezioni che lo richiedono e tornando alla scheda del browser dopo oltre due minuti. Per vedere subito una modifica ricarica la pagina. La disponibilità dei singoli posti, i pagamenti e la conferma restano in biglietteria. Il sito non legge le prenotazioni degli spettatori. In caso di errore propone Riprova e un collegamento diretto alla biglietteria.

## Redazione

Apri **Redazione** dal fondo del sito o dal menu amministrativo della biglietteria. L’indirizzo è /redazione.html. Sul computer di sviluppo la modalità locale salva una copia privata nel browser. In produzione si accede con un account Firebase con ruolo admin o siteEditor. Le credenziali appartengono alla piattaforma. La sessione del sito va aperta separatamente.

1. Scegli **Scrivi una notizia** oppure **Aggiungi alla rassegna**. Inserisci il titolo, il testo, la data ed eventualmente la testata, la firma e le immagini. Aggiungi un testo alternativo alle foto di copertina.
2. **Salva bozza** mantiene le modifiche in redazione. **Anteprima bozza** apre la scheda prima della pubblicazione.
3. Attiva **Mostra sul sito alla prossima pubblicazione** per i contenuti pronti. Il comando **Pubblica sul sito** aggiorna insieme tutti i contenuti visibili. In locale si chiama **Pubblica nell’anteprima** e non scrive in Firebase.
4. Controlla il risultato locale tramite **Apri la prova locale**. La voce **Apri il sito** nel pannello locale consulta la pubblicazione remota. I contenuti locali rimangono nel browser e non vengono trasferiti sul dominio con la build.
5. Le notizie sono ordinate per data decrescente. L’evidenza apre una notizia dopo il sipario e può avere una scadenza. La cronologia consente di riprendere una delle ultime otto pubblicazioni come bozza. Dopo la prima pubblicazione online si può programmare l’uscita di nuove schede.
6. La galleria nasce vuota. Pubblica una foto singola o un album per popolarla. La redazione gestisce anche ritratti e ruoli, copertine delle pagine, sezioni aggiuntive, guide e contenuti dietro le quinte. I 17 nominativi iniziali provengono dal sito precedente.
7. I video pubblici del canale YouTube sono recuperati automaticamente dopo il consenso. La redazione può aggiungere anche file MP4 e WebM, fino a 300 MB ciascuno, in una sezione separata. Il catalogo YouTube non richiede questi caricamenti.

La programmazione teatrale resta nel pannello della biglietteria. Le schede editoriali dell’archivio servono per approfondimenti e produzioni storiche. Il laboratorio annuale L’arte dell’attore, le pagine istituzionali e i recapiti si trovano nei componenti del sito.

## File principali

- src/lib/programma.js gestisce la lettura, i raggruppamenti e i collegamenti.
- src/components/Programme.jsx contiene calendario, archivio, prossima data e schede.
- src/components/Theatre.jsx contiene home, menu, pagine della compagnia, teatro, galleria e ricerca.
- src/data/season.js conserva il materiale editoriale precedente per locandine, testi di riserva e compatibilità con i vecchi indirizzi. Le sue date non alimentano le prenotazioni.
- src/data/events.js conserva il repertorio storico. public/cms-shared.js contiene il profilo iniziale della compagnia. Dopo la prima pubblicazione i nomi si aggiornano in Redazione → Staff.
- src/components/Editorial.jsx visualizza notizie, rassegna stampa, galleria e pagine pubblicate. I file public/redazione.html, public/pannello.js, public/cms-desk.js e public/cms-config.js gestiscono il pannello.
- src/identity.css e src/styles.css definiscono lo stile e i movimenti. Il video di apertura è public/hero.mp4 e il logo è public/logo-sipario.jpg.
- src/data/videos.js usa le variabili YouTube esistenti solo dopo il consenso. Il modulo contatti usa l’integrazione Formspree esistente.
- Nel progetto sipario-aperto-zero, src/lib/institutional.js costruisce i collegamenti al sito.

## Avvio e pubblicazione

In ciascun progetto usa `npm run dev` per lo sviluppo, `npm test` per i test e `npm run build` per generare la rispettiva cartella dist. Nel progetto di biglietteria i test del client si eseguono anche con `node --test src/lib/*.test.mjs`.

### 1. Preparare Firebase

Usa il progetto **sipario-aperto-online**. Per la programmazione verifica il [piano Blaze](https://firebase.google.com/docs/functions/get-started) e [Cloud Scheduler](https://firebase.google.com/docs/functions/schedule-functions). Questi servizi possono comportare costi a consumo.

- In [Authentication](https://console.firebase.google.com/project/sipario-aperto-online/authentication/providers) controlla che sia abilitato [Email/Password](https://firebase.google.com/docs/auth/web/password-auth). Nelle impostazioni verifica i domini autorizzati `teatrolalocandina.it` e `www.teatrolalocandina.it`.
- Puoi usare l’account amministratore della piattaforma con il permesso Firebase `admin: true`. Per un collaboratore che deve gestire solo i contenuti, assegna tramite Firebase Admin SDK il [permesso personalizzato](https://firebase.google.com/docs/auth/admin/custom-claims) `siteEditor: true` preservando gli altri permessi. Dopo una variazione esci e rientra. La semplice creazione di un utente non assegna il ruolo.
- Confronta il file `firestore.rules` della biglietteria con le [regole Firestore online](https://console.firebase.google.com/project/sipario-aperto-online/firestore/rules). Integra prima eventuali modifiche presenti soltanto online. [La CLI sostituisce le regole pubblicate](https://firebase.google.com/docs/rules/manage-deploy).

### 2. Pubblicare le modifiche della redazione

Apri PowerShell. Se la CLI Firebase non è autenticata esegui `firebase.cmd login`. Su un’installazione nuova usa Node.js 22 ed esegui `npm.cmd --prefix functions ci` dalla cartella della piattaforma prima del deploy.

```powershell
Set-Location -LiteralPath 'C:\Users\marco\OneDrive\Desktop\sipario-aperto-zero'
firebase.cmd deploy --only "firestore:rules,functions:publishEditorialSchedule" --project sipario-aperto-online
```

Questo comando distribuisce le regole di tutto il database Firestore e [una singola funzione](https://firebase.google.com/docs/functions/manage-functions). La funzione controlla ogni cinque minuti se ci sono contenuti da pubblicare. Le altre funzioni della biglietteria restano invariate.

### 3. Preparare e pubblicare i due siti

Da PowerShell, con le dipendenze già presenti, esegui i due comandi di compilazione. Su una copia nuova esegui prima `npm.cmd ci` in ciascuna cartella. Per YouTube mantieni disponibile `VITE_YOUTUBE_API_KEY` durante la compilazione del sito.

```powershell
Set-Location -LiteralPath 'C:\Users\marco\OneDrive\Desktop\progetti studio code\sipario-aperto'
npm.cmd run build

Set-Location -LiteralPath 'C:\Users\marco\OneDrive\Desktop\sipario-aperto-zero'
npm.cmd run build
```

Il progetto non configura Firebase Hosting. Dopo una compilazione riuscita, pubblica con il provider attuale i contenuti delle due cartelle, in questo ordine.

| Cartella | Destinazione | Contenuto |
| --- | --- | --- |
| `sipario-aperto\dist` | teatrolalocandina.it | Sito, footer e redazione |
| `sipario-aperto-zero\dist` | booking.teatrolalocandina.it | Biglietteria con collegamenti al sito e alla redazione |

Mantieni il file `_redirects` e il fallback delle rotte verso `index.html`. Escludi i file `.env` dal caricamento. Se il provider compila da Git, verifica che sia impostata `dist` come cartella di pubblicazione.

### 4. Abilitare i caricamenti diretti MP4 e WebM

Questo passaggio serve solo per i video caricati dal pannello. Notizie, immagini editoriali e scansioni della stampa usano Firestore. Il catalogo YouTube funziona separatamente.

1. In [Cloud Storage](https://console.firebase.google.com/project/sipario-aperto-online/storage) seleziona il bucket `sipario-aperto-online.firebasestorage.app` e salva una copia delle regole in uso. Conserva le regole delle locandine.
2. Dal file `sipario-aperto-zero\storage-editorial.rules` integra le due funzioni `isSiteEditor` e `published` e il blocco `match /editorialVideos/{id}/{file}` dentro il blocco esistente `match /b/{bucket}/o`. Verifica eventuali conflitti di nomi e regole generiche. Pubblica le regole e consenti, se richiesto, [la lettura da Firestore](https://firebase.google.com/docs/storage/security/rules-conditions).
3. Per verificare la [configurazione CORS](https://docs.cloud.google.com/storage/docs/using-cors) usa un account Google Cloud autorizzato. Se il comando restituisce un errore, risolvi prima il problema di accesso.

```powershell
Set-Location -LiteralPath 'C:\Users\marco\OneDrive\Desktop\sipario-aperto-zero'
gcloud.cmd storage buckets describe gs://sipario-aperto-online.firebasestorage.app --format="default(cors_config)"
```

**Solo se la lettura riesce e non ci sono regole CORS esistenti**, applica il file fornito.

```powershell
gcloud.cmd storage buckets update gs://sipario-aperto-online.firebasestorage.app --cors-file=".\storage-editorial-cors.json"
```

Se ci sono regole CORS, l’aggiornamento le sostituisce. Conserva le voci esistenti e aggiungi quelle necessarie da `storage-editorial-cors.json` in un unico array JSON. Usa il file unificato come valore di `--cors-file`. Ripeti la lettura per verificare il risultato.

### 5. Verifica finale

- Apri [Redazione](https://teatrolalocandina.it/redazione.html) sul dominio e accedi con l’account amministratore. Su localhost la redazione conserva i dati nel browser.
- Salva una bozza e controlla l’anteprima. Per la prima uscita seleziona una notizia pronta, attiva la visibilità e scegli **Pubblica sul sito**. Verifica la home da una finestra privata. Dopo la prima pubblicazione puoi programmare le uscite successive.
- Dal pannello della piattaforma verifica il collegamento a Redazione e apri una scheda spettacolo. Controlla la data selezionata e il ritorno alla biglietteria.
- Se hai attivato i video diretti, verifica la riproduzione di un video pubblicato anche da una finestra privata.


Per domini di collaudo si possono impostare VITE_BOOKING_URL nel sito e VITE_SITE_URL nella biglietteria prima della compilazione. Il progetto Firestore del sito è configurabile con VITE_FIREBASE_PROJECT_ID. La configurazione predefinita usa i domini reali.

Il collaudo ha usato dati pubblici in lettura, un browser di prova ed emulazione Firestore. Nessuna pubblicazione sul dominio, modifica al database di produzione, prenotazione, operazione di pagamento o invio di messaggi è stato effettuato. I test automatici hanno superato 14 verifiche del sito, 6 del client di biglietteria e 105 delle funzioni con emulatore.
