# Assistente privato

App tua, senza Claude e senza server da mantenere. Usa quattro cose: il browser, GitHub Pages (ospita i file dell'app), Google Drive (archivio cifrato) e l'API di Gemini (risposte).

**Per ora usa solo dati inventati.**

## 1. Prova subito sul PC (nessun account)

1. Estrai lo zip in `C:\ia\assistente-privato`.
2. Apri `avvia.bat`: si apre `http://localhost:8080`. Lascia aperta la finestra nera.
3. Tocca **È la prima volta: crea l'archivio** e prova qualche frase.

I dati di `localhost` restano separati da quelli dell'indirizzo definitivo.

## 2. Metti l'app online

Il telefono richiede un indirizzo `https`.

1. Crea un account su github.com e un repository **pubblico** chiamato `assistente`.
2. **Add file → Upload files**: carica tutti i file della cartella, poi **Commit**.
3. **Settings → Pages → Deploy from a branch → main / (root) → Save**.
4. Dopo qualche minuto l'app è su `https://TUONOME.github.io/assistente/`.

Nel repository c'è solo il programma: chat, password e chiavi non ci finiscono mai. Non caricarci altri file.

## 3. Collega Google Drive

Su console.cloud.google.com, con il tuo account:

1. Crea un progetto, per esempio "Assistente".
2. **API e servizi → Libreria → Google Drive API → Abilita**.
3. **Google Auth Platform → Inizia**: nome dell'app, la tua email, pubblico **Esterno**.
4. **Pubblico → Pubblica app**.
5. **Client → Crea client → Applicazione web**. In **URI di reindirizzamento autorizzati** aggiungi:
   - `https://TUONOME.github.io/assistente/collega.html`
   - `http://localhost:8080/collega.html`
6. Copia l'**ID client** (il client secret non serve) e incollalo tra gli apici in `config.js`. Su GitHub: apri il file, matita, incolla, **Commit**.

L'app chiede solo il permesso `drive.file`: vede i file creati da lei, non il resto del tuo Drive. Se Google mostra "app non verificata", è perché l'hai creata tu.

L'indirizzo esatto da autorizzare compare anche in **Impostazioni** dentro l'app.

## 4. Collega Gemini

1. Crea una chiave API su aistudio.google.com.
2. Nell'app: **Impostazioni → Chiave API di Gemini**. Va inserita su ogni dispositivo.
3. In **Chi risponde** scegli **Gemini**.

Non scrivere la chiave in `config.js`: il repository è pubblico.

## 5. Installa

- **Android:** apri l'indirizzo in Chrome → menu → **Aggiungi a schermata Home**.
- **Windows:** apri l'indirizzo in Edge o Chrome → icona **Installa** nella barra degli indirizzi.

Sul secondo dispositivo inserisci **la stessa password**, senza creare un nuovo archivio.

## Da sapere

- **Password persa = archivio perso.** Salvala nel gestore di password.
- Il permesso di Drive dura circa un'ora. Quando scade compare **Collega Drive**: le modifiche intanto restano salvate sul dispositivo.
- Senza rete puoi leggere l'archivio e scrivere. Le domande restano in attesa: tocca **Chiedi la risposta** quando torni online.
- Il filtro è più semplice di quello Python: i nomi rari in minuscolo possono passare. Tocca una parola per coprirla.
- I testi sanitari e le password vengono bloccati per parole chiave: l'elenco non è completo.
- Eliminare una chat la toglie dai dispositivi, ma le copie cifrate restano su Drive.
- Se cancelli i dati del browser prima di sincronizzare, perdi ciò che non è ancora su Drive.
- Telefono perso: revoca la chiave su AI Studio e il permesso su myaccount.google.com/connections.
