# Tavolo

### Burraco e livelli del computer · 3.3.0

In Burraco puoi scegliere una smazzata oppure una partita a 1.005, 1.505 o 2.005 punti. Il punteggio si accumula tra le mani. A parità oltre il traguardo si continua. Le partite precedenti restano a smazzata singola.

In Burraco e Scala 40 la strategia riceve solo la vista del giocatore. Facile preferisce giocate immediate, Normale valuta scale e raccolta degli scarti, Difficile confronta anche combinazioni successive e scarti utili agli avversari. Nel Tressette Difficile considera chi sta vincendo la presa e chi deve ancora giocare.

Il test `node --test test/strategy-levels.test.mjs` confronta le decisioni a parità di informazioni visibili e sequenza casuale, cambiando le carte nascoste. Copre posizioni campione in dieci giochi.

Ventuno giochi da fare con gli amici negli Uffici, oppure contro il computer. La sala carte comprende Memory, Scopa e Scopone scientifico, UNO, Briscola, Tressette, Burraco, Scala 40, Poker italiano e Poker Texas Hold’em. Gli altri tavoli sono Volti segreti, Intrecci, Scacchi, Battaglia navale, Forza 4, Reversi, Tris, Dama italiana, Backgammon, Go, Nim e Punti e quadrati. Ogni partita include la scheda **Regole**, la chat e il ripristino della partita.

In **Memory · Atlante degli uccelli** da due a quattro giocatori cercano dodici coppie illustrate. Le carte si girano con un tocco o con Invio e Spazio. Le frecce spostano il fuoco tra le carte e il pulsante **Aa** mostra i nomi degli uccelli. Le incisioni di Robert Havell su disegno di John James Audubon provengono dalla National Gallery of Art di Washington. [Opere e attribuzioni](THIRD_PARTY_NOTICES.md#memory)

**Volti segreti** e **Intrecci** sono due giochi originali per due posti, anche contro il computer. Nel primo si fanno domande sui tratti di sedici personaggi. Nel secondo si sceglie una delle parole proposte e si confrontano gli incroci possibili su una griglia 8×8. Il repertorio è chiuso e la partita dura al massimo dieci mosse.

Su telefono, usa l’icona della chat per scrivere senza uscire dalla partita. **Dettagli** raccoglie le informazioni sui giocatori e sui punteggi dei tavoli di carte. In Scopa tocca una pila delle prese per esaminarla. In Battaglia navale la vista segue il turno e puoi cambiare campo manualmente in qualsiasi momento. Sul computer il clic destro sul tavolo apre i comandi disponibili.

## Uffici e accesso

Il Worker chiede una password comune prima di servire il sito, le risorse o le API. La sessione dura 24 ore. Usa **Esci dal portale** sui dispositivi condivisi. Il server di sviluppo su loopback è separato e non usa la password.

Scegli un Ufficio o creane uno. Ogni Ufficio ha un nome obbligatorio e univoco, un elenco dei membri recenti e più partite simultanee. Il primo membro ne è amministratore sul browser usato per entrare. Nome e partite sono visibili agli altri utenti del portale. Le vecchie partite restano nei salvataggi personali.

Per subentrare scegli un computer nella lista delle partite in corso. L’amministratore dell’Ufficio o chi ha creato la partita può autorizzarti direttamente. Vale anche il consenso unanime dei giocatori umani. Dopo cinque minuti la richiesta scade. Chi entra conserva le carte, il punteggio e il turno di quel posto. Il ripristino della vecchia partita individuale si disattiva.

Per ingrandire una carta lascia il puntatore sulla figura o tieni premuto sul telefono. Un tocco breve continua a giocare o selezionare la carta.

## Menu di gioco

- **Nuova partita** apre il catalogo. **Apri un invito** accetta il link o il codice di invito.
- **Partite aperte** elenca le tue partite attive, con i posti liberi in cima. **Le mie partite** include anche le partite concluse.
- **Salva partita** conserva una posizione per partita se giochi da solo contro il computer. Un nuovo salvataggio sostituisce il precedente. Una rivincita azzera la posizione. Nei tavoli condivisi il salvataggio è un riferimento personale allo stato aggiornato della partita.
- **Carica partita** mostra i salvataggi manuali e le partite in corso. Contro il computer puoi confermare il ripristino della posizione. Per proseguire senza ripristino usa **Le mie partite**. Le partite scadono dopo sette giorni di inattività.

## Gioca a Tavolo

Sul telefono la barra in alto tiene a portata di mano audio e **Menu**. Invita gli amici dalla sala di attesa. Dal menu puoi leggere le regole e aprire la chat. Negli scacchi e nella dama trovi anche le mosse. Chiudi il pannello per tornare allo stesso punto della partita.

In **Battaglia navale** lo scontro si apre sulle acque nemiche. Scorri il campo lateralmente o usa i due pulsanti per passare alla tua flotta. Il campo cambia automaticamente al cambio del turno.

Sui tavoli con i posti disposti intorno al tappeto puoi selezionare la targhetta di un giocatore per leggere il nickname completo e il suo stato. Da tastiera, raggiungi la targhetta con Tab, aprila con Invio e torna al posto con Esc.

Negli **Scacchi** il pulsante **Stile scacchi** cambia insieme la scacchiera e i pezzi per tutta la partita. Entrambi i giocatori possono scegliere Classico, Intarsio, Art Déco o Nordico anche durante il turno dell’altro. Nel pannello **Mosse**, le due colonne distinguono Bianco e Nero e una piccola figura accanto alla notazione indica il pezzo catturato.

Crea una partita, copia il link d'invito e mandalo agli altri giocatori. Se vuoi giocare subito, scegli **Computer** sulla scheda del gioco. In **Partite in corso** trovi le partite, i nickname e il turno. Per giocare online serve un'istanza di Tavolo pubblicata come indicato sotto.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fdavidebr90%2Ftavolo)

Il pulsante consente a chi ha un account Cloudflare di pubblicare una propria istanza. GitHub ospita il codice. Il server di gioco gestisce partite, chat e mosse su Cloudflare Workers.

## Avvio locale su Windows

Apri PowerShell nella cartella estratta e avvia il server di sviluppo con Node.js 22 o successivo.

```powershell
node dev.mjs
```

Apri [http://127.0.0.1:8788](http://127.0.0.1:8788), crea una partita e apri l’invito in una finestra InPrivate o in un altro browser per simulare il secondo giocatore. Lo stesso browser conserva il posto già occupato; su un altro dispositivo lo ritrovi con il link personale del profilo. In locale gli aggiornamenti arrivano via Server-Sent Events, con richieste periodiche come ripiego.

## Pubblicazione su Cloudflare

Per una nuova installazione genera una coppia ECDSA P-256 locale. Imposta solo la chiave pubblica JWK in `setupPublicKey` in `src/access.mjs` prima del deploy. Firma localmente la stringa UTF-8 composta da `initialize:v1:` e password, con SHA-256 e formato IEEE P1363. Dopo la pubblicazione inizializza una sola volta `/initialize` via POST HTTPS dallo stesso origin con i campi form `password` e `signature` (esadecimale minuscolo). Il Worker genera il salt casuale nel Durable Object. La chiave privata resta locale. Password e firma non vanno pubblicate.

Servono un account Cloudflare Workers e l'accesso al relativo ambiente da Wrangler. Dalla cartella estratta:

```powershell
npx wrangler login
npx wrangler dev
npx wrangler deploy
```

Apri l'indirizzo HTTPS restituito da Wrangler per giocare. Puoi aggiungerlo al campo **Website** del repository GitHub così chi visita il progetto trova subito l'app. Se necessario, scegli un nome per il Worker in `wrangler.jsonc` prima del primo deploy.

Worker, asset e Durable Object SQLite sono configurati nello stesso progetto. Ogni partita è gestita da un oggetto distinto. Le mosse viaggiano via HTTPS e gli aggiornamenti arrivano via WebSocket con ibernazione. Quando il WebSocket non è raggiungibile, il browser recupera lo stato via HTTPS. La scrittura della mossa, della versione e della ricevuta per i tentativi ripetuti avviene in una singola operazione SQLite. La flotta avversaria resta nel backend, che pubblica uno stato diverso per ciascun posto.

Dopo il login si può entrare anche tramite un invito diretto se ci sono posti liberi. Il tuo posto è legato al tuo **profilo**.

## Profilo e link personale

Il profilo raccoglie le tue partite e il tuo nickname, senza password. Si crea da solo con la prima partita, e chi aveva già partite le ritrova raccolte in un profilo al primo avvio. Dal menu **Profilo** in alto copi il **link personale**: aprendolo su un altro dispositivo, browser o app ritrovi le stesse partite e partite in corso. Funziona anche dopo aver cancellato i dati del browser.

- La chiave del profilo sta dopo `#profilo=` nel link. Il browser non la invia al server e Tavolo la toglie dalla barra degli indirizzi appena aperta. Il server conserva il profilo sotto un'impronta SHA-256 della chiave.
- Chi apre il link entra nel profilo e gioca al tuo posto: tienilo per te.
- Dal menu puoi dare un nome al profilo, crearne un altro, passare a mano tra i profili ricordati sul dispositivo, aprirne uno incollando il link o dimenticarlo sul dispositivo. Il link continua a funzionare.
- Le partite rimosse su un dispositivo spariscono anche dagli altri. Le partite scadono comunque dopo 7 giorni senza attività; il profilo dopo 90 giorni senza utilizzo.
- Su Cloudflare ogni profilo è un Durable Object `PlayerProfile` (migrazione `v2` in `wrangler.jsonc`). In locale i profili stanno nella cartella `profili` accanto alle partite.

Da **Home → Partite in corso** puoi controllare e riprendere più partite. **Chiudi partita** chiude subito se l’altra persona non ha ancora fatto una mossa. Altrimenti la partita resta attiva finché l’altro giocatore accetta. Se rifiuta, si continua a giocare. Gli avvisi si aggiornano mentre Tavolo resta aperto. In locale le partite sono salvate sotto la cartella temporanea del sistema, in Tavolo. Un riavvio di Node dalla stessa installazione permette di riprendere la partita dallo stesso link e dallo stesso browser, o dal link personale del profilo. Per scegliere una cartella diversa, imposta TAVOLO_ROOM_DIR prima di avviare il server.

Ogni partita mantiene gli ultimi 50 messaggi, con un massimo di 280 caratteri per messaggio. La partita scade dopo 7 giorni senza mosse, ingressi o messaggi. A partita conclusa compare **Rivincita**: quando tutti i giocatori la chiedono, nella stessa partita parte una nuova partita e i posti ruotano, così apre chi prima muoveva per secondo. Il server locale rimuove i file scaduti e il Worker pianifica la rimozione della riga di stato.

## Contro il computer

Ogni gioco si può giocare contro il computer. Nella finestra di creazione scegli quanti posti affidargli e il livello: facile, normale o difficile. Nei giochi a più posti puoi mescolare persone e computer, per esempio un tavolo di poker da sei con due amici e tre computer.

Nella **sala d’attesa** chi crea la partita può scegliere **Aggiungi PC** accanto a ogni posto libero o completare il tavolo in un colpo solo. **Libera** riapre il posto agli amici. In Scopone e Briscola a quattro i posti 1 e 3 sono compagni, come il 2 e il 4. La partita parte appena si riempie l’ultimo posto. I PC aggiunti in sala usano il livello scelto alla creazione, oppure il livello normale.

- Il computer gioca sul server e vede solo ciò che vedrebbe una persona a quel posto: non conosce le carte degli altri né la flotta avversaria.
- Scacchi, Dama, Reversi e Forza 4 cercano la mossa migliore qualche mossa in avanti. Nim e Tris, al livello difficile, non sbagliano. Go gioca da principiante.
- A carte e a Battaglia navale segue le regole pratiche di un buon giocatore: a Scopa conta denari, sette e scope, a Briscola dosa carichi e briscole, a poker stima le probabilità della propria mano.
- Le sue mosse arrivano quando chi è al tavolo le chiede, con una breve pausa, così le animazioni restano leggibili. Anche da **Partite in corso** le partite contro il computer avanzano da sole fino al tuo turno.
- La rivincita parte subito e la partita si chiude senza chiedere conferma, perché non c'è nessun altro da aspettare.

Le strategie sono in `src/bots.mjs`. Se l'host concede pochissimo tempo di calcolo, il client chiede una risposta più rapida e il computer gioca più semplice invece di fermarsi.

## Spettatori

Chi apre il link di una partita può scegliere **Guarda soltanto**. Dalla partita, il pulsante **Spettatori** copia un link che apre direttamente la partita in sola lettura. Chi guarda vede tavolo, mosse e chat, ma non le carte in mano ai giocatori né le flotte, e non può muovere né scrivere.

## Suoni

Carte, fiches, pedine, dadi e colpi in mare hanno un suono generato dal browser. Un clic sull’altoparlante in alto interrompe tutti i suoni, anche quelli già programmati. Un secondo clic li riattiva. Le schede aperte condividono la scelta e il browser la ricorda alla riapertura. I suoni partono dopo il primo clic o tasto.

## Verifica

```powershell
node --test
```

Il test visivo dei testi lunghi usa Chromium attraverso Playwright. Se Playwright e il suo browser sono installati, abilitalo con `$env:TAVOLO_BROWSER_TEST='1'`. Puoi usare un Chrome già presente indicando il percorso dell’eseguibile in `TAVOLO_CHROME`, oppure un’installazione esterna di Playwright indicando l’URL del modulo in `TAVOLO_PLAYWRIGHT_MODULE`.

Con lo stesso ambiente, `test/every-screen.browser.test.mjs` apre ogni gioco su un telefono piccolo, un telefono in orizzontale, un portatile e un monitor grande, e fallisce se qualcosa esce dallo schermo. `test/shipped-files.test.mjs` non richiede un browser: controlla la codifica dei testi, i moduli precaricati e che le animazioni continue muovano solo `transform` e `opacity`. Rifiuta anche le regole `:has()` che non nominano una classe, un attributo o un elemento, perché farebbero ricalcolare lo stile di tutta la pagina a ogni nodo aggiunto.

I test coprono motori, accesso ai posti, mosse concorrenti e duplicate e isolamento delle partite. Per includere l'integrazione HTTP/SSE su un PC con loopback disponibile, esegui `$env:TAVOLO_HTTP_TEST='1'; node --test`. Il runtime Cloudflare e la rete aziendale vanno verificati dopo il deploy. Il test concorrente è funzionale e non misura la capacità in produzione.

## Varianti amichevoli

| Gioco di carte | Posti | Come si conclude |
| --- | --- | --- |
| Tressette | 4 | Coppie alternate, obbligo di rispondere al seme, 21 punti senza accusi. |
| Burraco | 2 o 4 | Una smazzata, pozzetti, burraco pulito o sporco. Senza semipulito né recupero della matta. |
| Scala 40 | da 2 a 6 | Una smazzata. Apertura anche con più gruppi, raccolta dopo l’apertura, senza sostituzione del jolly. |
| Scopa | 2 | Ogni mazzo comprende sei distribuzioni di tre carte a testa. Dopo l’ultima si contano i punti. La partita termina a 11 o più con un vantaggio. |
| Scopone scientifico | 4, a coppie | Dieci carte per posto in una sola distribuzione. A fine mazzo vince chi è in vantaggio con almeno 21 punti (oppure 11 a scelta). In parità si continua. |
| Briscola | 2 oppure 4 a coppie | Si giocano tutte le quaranta carte. Vince chi prende almeno 61 dei 120 punti. A 60 pari si pareggia. |
| Poker italiano | 2–6 | Cinque carte coperte, invito di una fiche, apertura e un cambio fino a quattro carte. Vince chi raccoglie le fiches del tavolo. |
| Poker Texas Hold’em | 2–10 | Due carte personali, cinque comuni, bui 1/2, puntate no-limit e piatti laterali. Vince l’ultimo giocatore con fiches. |
| UNO | 2–10 | Si gioca una mano. Vince chi finisce le carte per primo. |

Entrambi i poker usano 100 fiches virtuali per posto, senza acquisti né premi. Ogni giocatore riceve soltanto la propria mano. Allo scontro si scoprono le mani ancora in gioco. Dopo l’assegnazione dei piatti, il giocatore indicato dal turno può avviare la mano successiva.

Scacchi riconosce le comuni posizioni di materiale insufficiente. La richiesta di patta si basa sulla posizione già raggiunta. Dama usa il conteggio automatico delle 40 mosse per lato di sole dame senza catture. Battaglia navale usa un colpo per turno. UNO usa una mano singola con dichiarazione automatica e validazione server del +4. Backgammon usa una partita singola senza cubo. Go usa la griglia 9×9 e conta l'area dopo due passaggi consecutivi. I gruppi morti vanno catturati sulla griglia prima di passare. Le schede Regole riportano queste scelte.

## Struttura

- `public/` contiene lobby, interfaccia di partita, schede Regole ed effetti animati.
- `src/games.mjs` definisce il contratto dei giochi e i motori. Scacchi ha un modulo dedicato.
- `src/room.mjs` gestisce posti, turni, versioni e ricevute.
- `src/bots.mjs` contiene i giocatori al computer.
- `public/sound.mjs` genera i suoni del tavolo.
- `src/worker.mjs` e `wrangler.jsonc` descrivono il deployment gestito.
- `dev.mjs` avvia la versione locale.
## Versione

Accanto al logo compaiono il numero di versione e la data dell'ultimo aggiornamento del core. Il pallino verde segnala un aggiornamento nelle ultime 24 ore. Il numero è in `public/version.mjs`: aggiornalo a ogni rilascio. La data la fornisce il server tramite `/api/config`. Su Cloudflare è l'ora di creazione della versione del Worker, letta dal binding `CF_VERSION_METADATA` e aggiornata a ogni `wrangler deploy`. In locale è l'ultima modifica dei file in `src/`.

## Interfaccia ed effetti

Tavolo usa un tema scuro da sala da gioco: feltro, noce e ottone, con Bodoni Moda per i titoli e Schibsted Grotesk per i testi. Ogni mossa ha un'animazione propria. I pezzi degli scacchi e della dama scivolano o saltano fino alla destinazione, i dischi di Reversi si girano in sequenza e le pedine di Forza 4 cadono nella colonna. In Battaglia navale i colpi a segno esplodono e quelli in acqua sollevano schizzi. Le carte volano dal mazzo alla mano e si girano. Vittorie, scope, UNO e scacchi hanno un annuncio a tutto schermo, con coriandoli quando vinci.

Il pulsante ✦ in alto riduce gli effetti al minimo e la scelta resta in questo browser. Con l'impostazione di sistema *riduci movimento* gli effetti restano ridotti. Gli effetti non partono quando la scheda è in background. Il titolo della scheda mostra ● quando tocca a te.

- `public/effects.mjs` confronta due stati della partita e descrive cosa è cambiato. È testato in `test/effects.test.mjs`.
- `public/motion.mjs` disegna particelle, voli delle carte, spostamenti dei pezzi e annunci.

## Il tavolo da carte

Scopa, Scopone, Briscola, UNO, Poker italiano e Texas Hold'em si giocano a un tavolo ovale. Tu siedi in basso e gli altri giocatori sono disposti attorno, in senso orario a partire dalla tua sinistra, ognuno con le sue carte coperte. Un segnalino d'ottone sul feltro indica chi è di turno; nel poker al suo posto c'è il bottone del mazziere, che scivola al giocatore successivo a ogni mano.

- Chi gioca una carta la lancia con la mano: la carta scivola ruotando fino al suo posto. In una presa la mano del giocatore raccoglie le carte e le porta al suo mazzetto.
- In Scopa i punti sono fiches. A fine smazzata il banco paga una fiche per ogni punto, e ogni scopa vale subito una fiche d'oro.
- In Briscola la carta di briscola resta scoperta sotto il tallone. La presa finita rimane sul feltro finché chi l'ha vinta non la raccoglie per aprire la successiva.
- In UNO chi pesca allunga la mano sul mazzo. Puoi pescare cliccando il mazzo, e le frecce sul feltro mostrano il verso del giro.
- Nel poker ogni giocatore ha le sue fiches sulla targhetta, in pile per valore (1 avorio, 5 rosse, 25 verdi, 100 nere). Chi punta spinge le fiches davanti a sé, chi passa bussa sul feltro, chi lascia getta le carte verso il mazzo. A giro chiuso le puntate scivolano nel piatto, e allo showdown il piatto va al vincitore con le mani scoperte accanto ai nomi.
- Nei giochi a due l'avversario siede sopra la plancia e tu sotto, o ai due angoli quando c'è spazio a lato.

Le animazioni seguono il tavolo anche mentre la pagina scorre. `public/poker-table.mjs` disegna il tavolo da poker e `public/briscola.mjs` quello di Briscola; mani, carte e fiches in movimento sono in `public/motion.mjs`.

## Chat, mosse e nickname

Mosse e Chat si aprono in una colonna a destra della partita, alta quanto il tavolo, con la cronologia sopra e la chat sotto. Su schermi stretti la colonna scende sotto il tavolo.

Il campo della chat e quello del nickname mostrano il testo già formattato: seleziona una parte e scegli grassetto, corsivo, sottolineato, barrato o un colore. Con il cursore fermo, lo stile vale per le lettere che scrivi dopo. Ctrl+B, Ctrl+I e Ctrl+U sono le scorciatoie, Maiusc+Invio va a capo nella chat. Il pulsante </> passa alla modalità codice, dove scrivi e vedi i tag come [b]testo[/b] o [red]testo[/red], con l'anteprima sotto. La scelta resta in questo browser.

## Grafica delle carte

In Scopa e Briscola scegli Napoletane, Piacentine o Bergamasche dal menu **Mazzo**. L'app usa le scansioni dei fronti e un dorso comune per le carte coperte. La scelta del mazzo resta in questo browser. La distribuzione scopre ogni carta all’arrivo. Riprendendo una partita già avviata si vede la posizione corrente. Il poker usa carte francesi disegnate con testo e CSS.

## Licenza

Codice e documentazione originali con licenza [MIT](LICENSE). Per provenienza, licenze dei singoli asset e marchi, consulta le [attribuzioni](THIRD_PARTY_NOTICES.md).
