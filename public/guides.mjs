// Rule cards for the Regole tab. Each section is [title, text or list, kind].
// kind 'warn' marks penalties and special cases, 'tip' marks strategy advice.
export const guides={
  klondike:[
    ['Le quattro basi','Porta ogni seme dall’asso al re. Tocca una carta e la destinazione, trascina anche una scala intera o tocca due volte una carta per mandarla alla base.'],
    ['Le colonne','Disponi le carte in ordine decrescente alternando rosso e nero. Su uno spazio vuoto entra solo un re. Le carte coperte si girano da sole. Puoi riportare in gioco una carta dalle basi.'],
    ['La pesca','Gira una carta alla volta e ripassa gli scarti quando finisci il mazzo. Puoi annullare fino a 50 mosse. Non tutte le distribuzioni sono risolvibili.'],
    ['Versione italiana','Usa 40 carte. Denari e coppe sono rossi, bastoni e spade neri. Dopo il 7 vengono fante, cavallo e re. Il dorso si cambia anche a partita iniziata.']
  ],
  golf:[
    ['Il percorso','Libera le sette colonne. Tocca la carta libera al fondo di una colonna se vale uno in più o uno in meno della carta centrale. Il seme è indifferente.'],
    ['Gli estremi','L’asso si collega solo al 2, il re solo alla figura che lo precede. Con il mazzo italiano dopo il 7 vengono fante, cavallo e re.'],
    ['Il tallone','Se non puoi giocare, pesca dal mazzo. Nessun riciclo. A mazzo esaurito puoi ancora calare carte, annullare o iniziare una nuova partita.']
  ],
  'sette-mezzo':[
    ['Il banco gira','Parti con un saldo virtuale di 100. Ogni giocatore tiene il banco una volta. Al termine vince il saldo più alto.'],
    ['Carta o sto','Punta da 1 a 3 contro il banco. Solo la prima carta è coperta. Puoi chiedere altre carte oppure fermarti. A 7½ ti fermi automaticamente.'],
    ['La Matta','Le figure valgono mezzo punto, le altre carte il loro numero. Il Re di denari da solo vale mezzo. Con altre carte sceglie il miglior valore fra mezzo e gli interi da 1 a 7.'],
    ['Il confronto','Il banco gioca per ultimo. Chi supera 7½ perde subito il confronto. A parità vince il banco. Ogni vincita vale la puntata, anche con due carte.']
  ],
  stoppa:[
    ['I quattro giri','Si gioca in quattro o in tre senza spade. Ognuno riceve tre carte per tre volte, poi una. Ogni giro vale 3 dei 24 iniziali. Le puntate si aggiungono al premio. Se tutti passano vince il mazziere.'],
    ['La primiera','Conta le carte dello stesso seme. Il 7 vale 21, il 6 vale 18, l’asso 16, dal 2 al 5 aggiungi 10 al numero. Ogni figura vale 10. A parità prevale chi è prima di mano.'],
    ['Punto grosso','Con tutte e dieci le carte vale la miglior combinazione fino a tre carte di un seme. Le puntate raddoppiano e si assegna il piatto rimasto. Il confronto è automatico.'],
    ['Pugliese · Andria','Vince la somma maggiore. Passare al punto grosso costa 3. Quattro Re chiudono con premio pieno. Senza figure o con almeno tre 2 puoi annullare la stoppata. I quartetti si calano insieme, così come gli assi se hai il 2 o sei primo di mano.'],
    ['Classica','Conta prima il numero di carte del seme e poi la somma. Passo gratuito, una carta per volta e nessuna chiusura speciale.'],
    ['Stoppata','Apri da un valore a scelta, poi sali di uno senza vincoli di seme. Dopo il 7 vengono Fante, Cavallo e Re. Dopo il Re o un valore esaurito riapri liberamente. Chi non può rispondere viene saltato.'],
    ['Chiusura','Chi finisce le carte incassa 3 per ogni coppia rimasta a ciascun avversario. Vince chi ha il saldo più alto dopo la stoppata.']
  ],
  volti:[
    ['Il segreto','Ognuno riceve un personaggio segreto. Scopri quello dell’avversario prima che scopra il tuo. Potreste avere lo stesso volto.'],
    ['Un indizio per turno','Scegli una domanda. La risposta è automatica e i volti incompatibili si oscurano. In Indizi trovi anche le domande dell’avversario.'],
    ['La soluzione','Tocca un ritratto e conferma per tentare la soluzione. Se sbagli, vince l’avversario.']
  ],
  intrecci:[
    ['La griglia','Il tavolo propone fino a sei parole italiane per turno da un repertorio chiuso. Scegline una e guarda le posizioni possibili.'],
    ['Incroci','Le parole vanno a destra o in basso. Si sovrappongono solo su lettere uguali e aggiungono almeno una lettera. Sono ammessi contatti laterali. Ogni parola si usa una sola volta.'],
    ['Punti','Ogni lettera vale un punto, più due per ciascuna lettera già presente. Vince chi ha più punti dopo dieci mosse o quando finiscono gli incroci.']
  ],
  tressette:[
    ['A coppie','I posti 1 e 3 sfidano 2 e 4. Dieci carte a testa, senza briscola né accusi.'],
    ['La presa','Rispondi al seme iniziale se lo possiedi. In ordine di forza contano tre, due, asso, re, cavallo, fante, sette, sei, cinque e quattro. Chi prende apre la presa successiva.'],
    ['Traguardo','Un asso vale tre terzi, figure, due e tre valgono un terzo ciascuno. L’ultima presa vale un punto. A fine mazzo si sommano solo i punti interi. Vince la coppia in vantaggio a 21 o più.']
  ],
  burraco:[
    ['Durata e squadre','In due o a coppie alternate. Scegli una smazzata o un traguardo di 1.005, 1.505 o 2.005 punti. A fine mano si sommano i punteggi e ruota il primo giocatore. Vince chi è in vantaggio raggiunto il traguardo. In parità si continua. Pesca o raccogli tutti gli scarti. Se raccogli una sola carta non puoi scartarla subito.'],
    ['Cala o allunga','Seleziona almeno tre carte di valore uguale o consecutive dello stesso seme. Premi Cala, oppure tocca una combinazione della tua squadra per allungarla. Una matta per gioco, jolly o due. Il due del seme al suo posto è naturale.'],
    ['Contro il computer','Facile cerca giochi brevi e pesca dal mazzo. Normale valuta scale e scarti. Difficile confronta più combinazioni, conserva le matte e valuta cosa può aiutare gli avversari. Usa la propria mano e le informazioni visibili al tavolo.'],
    ['Pozzetto e chiusura','Finita la mano prendi il pozzetto, subito se non hai scartato. Per chiudere serve un gioco di almeno sette carte e uno scarto diverso da jolly o due. La smazzata finisce anche con due carte nel mazzo.'],
    ['Punti','Conta le carte calate e sottrai quelle in mano. Dal 3 al 7 valgono 5, da 8 a re 10, asso 15, due 20 e jolly 30. Burraco pulito 200, con matta 100, chiusura 100, pozzetto non preso −100. Variante senza semipulito né recupero della matta.']
  ],
  scala40:[
    ['Una smazzata','Tredici carte a testa. Pesca dal mazzo. In questa variante puoi prendere l’ultimo scarto solo dopo l’apertura. Non puoi riscartarlo subito.'],
    ['Apri a 40','Seleziona almeno tre valori uguali di semi diversi o una scala dello stesso seme. Un jolly per gioco. Usa Gruppo + per tenere da parte più giochi, poi Cala per aprire con almeno 40 punti complessivi.'],
    ['Chiudi','Dopo l’apertura puoi legare le carte selezionate toccando un gioco sul tavolo. In questa versione il jolly non si recupera. Conserva uno scarto finale. Se il mazzo finisce vince chi ha meno punti in mano. Figure 10, asso 11, jolly 25.']
  ],
  memory:[
    ['Le carte','Da due a quattro giocatori cercano dodici coppie di uccelli su un tavolo di ventiquattro carte coperte. Puoi giocare anche contro il computer.'],
    ['Il tuo turno','Gira una carta e poi una seconda. Due figure uguali restano scoperte, valgono un punto e ti danno un altro turno. Due figure diverse restano visibili per un momento, poi si ricoprono e il turno passa al posto successivo.'],
    ['Fine partita','Quando tutte le coppie sono scoperte, vince chi ne ha raccolte di più. Chi condivide il punteggio più alto chiude a pari merito. La rivincita rimescola tutte le carte.'],
    ['Le illustrazioni','L’Atlante degli uccelli raccoglie dettagli delle incisioni di Robert Havell su disegno di John James Audubon, dalla collezione Open Access della National Gallery of Art di Washington. Premi Aa per leggere i nomi sulle carte scoperte.']
  ],
  briscola:[
    ['Il mazzo e la briscola','Ricevi tre carte da un mazzo italiano di quaranta. La carta scoperta sotto il mazzo indica il seme di briscola e viene pescata per ultima. In quattro, i posti 1 e 3 giocano contro i posti 2 e 4.'],
    ['Come si prende','Gioca una carta qualsiasi. Vince la briscola più alta o, se nessuno gioca briscola, la carta più alta del seme di uscita. In ordine di forza vengono asso, tre, re, cavallo, fante, sette, sei, cinque, quattro e due. Chi prende pesca per primo e apre la presa successiva.'],
    ['Ultime prese e punti','Esaurito il mazzo, giocate le carte rimaste in mano. L’asso vale 11 punti, il tre 10, il re 4, il cavallo 3 e il fante 2. Gli altri valori valgono zero. Tavolo conta tutti i 120 punti a fine smazzata. Con almeno 61 vinci, sul 60 pari la partita termina in pareggio.']
  ],
  'poker-italiano':[
    ['Invito e apertura','Ognuno parte con un saldo virtuale di 100. Ogni mano comincia con un invito di 1 e cinque carte personali. In due il mazzo va dal nove all’asso. Ogni posto in più aggiunge un valore più basso. Per aprire basta una coppia di fanti o un punto superiore, oppure quattro carte consecutive dello stesso seme completabili a entrambe le estremità. Se tutti passano, il piatto resta e si ridistribuisce. L’apertura sale alle donne e poi ai re.'],
    ['Accomodo e puntate','Dopo il primo giro, seleziona fino a quattro carte e conferma il cambio. Puoi anche tenere tutte e cinque le carte. Segue un secondo giro di puntate. Il totale del rilancio include quanto hai già messo nel giro.'],
    ['Punti e vittoria','Allo scontro contano le tue cinque carte. In ordine crescente valgono carta alta, coppia, doppia coppia, tris, scala, full, colore, poker e scala reale. Tra due colori prevale il seme più forte, nell’ordine cuori, quadri, fiori, picche. Tra due scale reali prevale quella più alta, poi decide il seme. Tavolo assegna ciascun piatto ai giocatori che vi hanno contribuito e sono ancora in gioco. Vince la partita chi raccoglie l’intero saldo del tavolo.']
  ],
  'texas-holdem':[
    ['Buio e controbuio','Da 2 a 10 giocatori partono con un saldo virtuale di 100. I bui sono 1 e 2. Il bottone indica il mazziere e si sposta a ogni mano. Nel testa a testa il mazziere paga il piccolo buio e parla per primo prima del flop.'],
    ['Le cinque carte comuni','Ricevi due carte personali. Dopo il primo giro di puntate si scoprono tre carte sul flop, una sul turn e una sul river. Ogni fase prevede un giro di puntate. Per il tuo punto usa le cinque carte migliori tra le sette disponibili, anche tutte e cinque le comuni.'],
    ['Azioni e piatti','Con check resti in gioco senza puntare altro. Vedi copre la puntata, rilancia aumenta il totale da raggiungere, lascia abbandona la mano. Puoi impegnare tutto il tuo saldo. Ogni piatto laterale spetta a chi lo ha coperto. Mani della stessa forza dividono il piatto. Chi rimane con l’intero saldo del tavolo vince la partita.']
  ],
  chess:[
    ['Obiettivo e turno','Il Bianco apre. Si alterna una mossa a testa. Lo scacco è un attacco al re: puoi allontanare il re, catturare il pezzo che attacca o bloccare la linea, quando possibile. Se nessuna risposta legale elimina lo scacco, è scacco matto e la partita finisce.'],
    ['Come si muovono i pezzi','La torre segue righe e colonne, l’alfiere le diagonali, la donna entrambe. Il cavallo salta a L, anche sopra altre pedine. Il re si sposta di una casella senza entrare sotto attacco. Il pedone avanza di una casella, oppure due dalla partenza se entrambe sono libere. Cattura in diagonale in avanti. Valori indicativi: pedone 1, cavallo e alfiere 3, torre 5, donna 9.'],
    ['Arrocco, presa al varco e promozione','Per arroccare seleziona il re e spostalo di due caselle verso la torre. Re e torre devono essere alla posizione iniziale e mai mossi. La strada deve essere libera, e il re non può partire sotto scacco, attraversarlo o finirci. Un pedone che avanza di due e termina di fianco a un pedone avversario può essere catturato come se fosse avanzato di una sola, esclusivamente nella mossa successiva. All’ultima traversa scegli donna, torre, alfiere o cavallo.'],
    ['Patta','Se il giocatore di turno ha il re al sicuro ma non ha mosse legali, è stallo. Tavolo riconosce anche le comuni posizioni di materiale insufficiente, come re contro re o re e alfiere contro re. Puoi richiedere patta dopo tre ripetizioni della posizione attuale o 50 mosse a testa senza catture o avanzamenti di pedoni. Dopo cinque ripetizioni o 75 mosse a testa nelle stesse condizioni, il pareggio è automatico, salvo matto.'],
    ['Mosse non consentite',['Tavolo accetta solo mosse legali: non puoi lasciare il re sotto scacco.','Se un pezzo non mostra destinazioni è inchiodato, cioè protegge il re da un attacco, oppure sei sotto scacco e devi pararlo.','Non vale la regola del pezzo toccato: con <strong>Annulla selezione</strong> cambi idea finché non hai mosso.','Non c’è orologio e non ci sono penalità di tempo.'],'warn'],
    ['Comandi di Tavolo','Seleziona un tuo pezzo. I punti dorati indicano caselle libere, gli anelli rossi le prese. Clicca la destinazione o trascina il pezzo. Accanto al tuo nome vedi i pezzi catturati e il vantaggio di materiale. In Mosse trovi la notazione: x indica una presa, + uno scacco e # un matto. Puoi copiare la cronologia.'],
    ['Trucchi',['Nelle prime mosse occupa il centro (e4, d4, e5, d5) con pedoni e pezzi.','Sviluppa cavalli e alfieri prima della donna. Una donna uscita presto subisce attacchi che fanno guadagnare tempo all’avversario.','Arrocca presto: il re è al sicuro e le torri si collegano.','Prima di ogni mossa controlla scacchi, catture e minacce dell’avversario. Un pezzo non difeso è un bersaglio.','Forchetta: un cavallo che attacca due pezzi insieme, magari re e donna, vince materiale.','Inchiodatura: un pezzo davanti al re non può spostarsi. Attaccalo con un pedone.','Nel finale il re diventa un pezzo attivo: portalo verso il centro.'],'tip']
  ],
  dama:[
    ['Posizione iniziale e movimento','Si gioca sulle caselle scure della damiera 8×8, con 12 pedine per parte. Il Bianco apre. Una pedina avanza in diagonale di una casa. Quando raggiunge il fondo si promuove a dama. La dama si muove di una casa diagonale in entrambi i sensi.'],
    ['Come si cattura','Salta un pezzo avversario adiacente se la casa immediatamente oltre è libera. La pedina cattura solo pedine e solo in avanti: non può prendere una dama. La dama cattura pedine e dame, avanti e indietro. Se la presa continua, seleziona in ordine le case di arrivo dei salti.'],
    ['Priorità obbligatorie','Se puoi prendere, devi farlo. Scegli la sequenza con più pezzi. A parità ha precedenza una dama che cattura, poi la sequenza che prende più dame, poi quella che incontra prima una dama. Con priorità uguali puoi scegliere liberamente.'],
    ['Penalità e casi particolari',['Nel gioco dal vivo chi dimentica una presa subisce il <em>soffio</em>: l’avversario toglie il pezzo che doveva catturare. Su Tavolo non serve, perché le prese obbligatorie sono imposte.','Quando devi catturare, un avviso sotto il banner lo dice e solo i pezzi che possono prendere sono evidenziati in rosso.','Una pedina che arriva in fondo durante una presa si ferma lì e diventa dama.','Patta dopo 40 mosse a testa di sole dame senza prese.'],'warn'],
    ['Fine partita e notazione','Vinci se l’altro rimane senza pezzi o senza mosse legali. Nella cronologia le case usano il righello a lettere e numeri. Un trattino indica lo spostamento, × collega i salti di una presa. Accanto ai nomi vedi quante pedine e dame restano.'],
    ['Trucchi',['Tieni il più a lungo possibile le pedine dell’ultima fila: impediscono all’avversario di andare a dama.','Sfrutta la presa obbligatoria: offrire una pedina costringe l’avversario a una presa che può aprirti un colpo multiplo.','Avanza in gruppi compatti. Le pedine isolate si catturano facilmente.','Il centro della damiera lascia più strade aperte.','Nel finale una dama vale circa tre pedine: non rischiarla per una sola.'],'tip']
  ],
  scopa:[
    ['Mazzo, mano e partita','Una smazzata è un mazzo intero di 40 carte. A due giocatori comprende sei mani da tre carte a testa, nello Scopone una sola distribuzione da dieci. Quando il mazzo da pescare è vuoto si giocano ancora le carte in mano. Dopo l’ultima giocata si assegnano i punti. Se la partita prosegue, si mescola un nuovo mazzo e il punteggio totale resta.'],
    ['Scopone scientifico · 4 giocatori','I posti 1 e 3 giocano contro 2 e 4. Dieci carte a testa, nessuna sul tavolo. Le prese e i punti sono della coppia. Si gioca a 21 punti, oppure a 11 se chi crea la partita sceglie la partita breve.'],
    ['Scopa classica · 2 giocatori','Tavolo distribuisce tre carte a testa e dispone quattro carte scoperte. Quando entrambi finiscono le carte in mano, distribuisce altre tre a testa finché c’è mazzo. Asso vale 1, le carte numeriche il proprio numero, fante 8, cavallo 9 e re 10.'],
    ['Prese e priorità','Se giochi un 7 e sul tavolo c’è un 7, devi prendere un solo 7, anche con un 3 e un 4 disponibili. Se manca il 7 puoi prendere il 3 e il 4, o un’altra combinazione che faccia 7. Quando ci sono più prese valide, Tavolo ti fa scegliere e ti mostra in anteprima le carte di ogni presa.'],
    ['Scopa e ultime carte','Svuotare il tavolo con una presa vale un punto, salvo nell’ultima giocata della smazzata. Le carte rimaste sul tavolo vanno a chi ha fatto l’ultima presa.'],
    ['Punteggio della smazzata','Oltre alle scope vale un punto ciascuno per maggioranza di carte, maggioranza di denari, settebello (7 di denari) e primiera. Con 20 carte a testa, 5 denari a testa o primiera pari, quel punto non si assegna. I punti sicuri sotto le prese sono quelli che l’avversario non può più toglierti.'],
    ['Come si calcola la primiera','Si sceglie la miglior carta presa di ciascuno dei quattro semi. Valori: 7 = 21, 6 = 18, asso = 16, 5 = 15, 4 = 14, 3 = 13, 2 = 12, figure = 10. Vince la somma maggiore. Serve almeno una carta per seme.'],
    ['Penalità e casi particolari',['Se la carta che giochi può prendere, la presa è obbligatoria: Tavolo non ti lascia posarla sul tavolo.','Se nella distribuzione iniziale escono tre o più re sul tavolo, Tavolo rimescola e ridistribuisce.','La scopa fatta con l’ultima carta della smazzata non vale punto.','Non esistono errori di conteggio: prese e punti sono calcolati in automatico.'],'warn'],
    ['Fine partita e mazzi','Vince chi, a fine smazzata, raggiunge la soglia prevista (11 nella Scopa a due) e supera l’avversario. Se siete pari si gioca ancora. Il menu Mazzo cambia l’aspetto delle carte.'],
    ['Trucchi',['Conta le carte uscite: sapere quanti 7 e quanti denari mancano ti dice cosa conviene prendere.','I 7 valgono doppio: per la primiera e, quello di denari, per il settebello.','Dopo la tua giocata somma le carte rimaste: se il totale è 10 o meno, l’avversario potrebbe prenderle tutte con una carta e fare scopa.','Se puoi, lascia sul tavolo carte che sommano più di 10: nessuna carta singola può spazzarle.','Tieni una carta alta per la fine: l’ultima presa porta via tutto ciò che resta.','Nello Scopone gioca per il compagno: lascia prese facili a lui e mai una scopa agli avversari.'],'tip']
  ],
  uno:[
    ['Preparazione e abbinamenti','Inizi con sette carte. Si gioca su una carta scoperta abbinandone colore, numero o azione. Per esempio, sopra un 5 rosso puoi giocare un altro 5 o una carta rossa. Il jolly cambia il colore attivo e il tavolo prende quel colore.'],
    ['Pesca o passa','Puoi pescare anche se hai una carta giocabile, con il pulsante Pesca o cliccando il mazzo. Se la carta pescata è valida, puoi giocare solo quella oppure passare. Se non è valida, il turno passa automaticamente.'],
    ['Da 3 a 10 giocatori','Inverti cambia il verso di gioco: le frecce sul feltro mostrano se il giro è orario o antiorario. I giocatori siedono attorno al tavolo in ordine di turno, in senso orario a partire dalla tua sinistra. Salta, +2 e +4 colpiscono il giocatore successivo nel verso corrente.'],
    ['Azioni in due','Salta e Inverti ti fanno giocare ancora. Con +2 o +4 l’avversario pesca e il turno torna a te. Tavolo ti chiede quale colore impostare dopo un jolly.'],
    ['Penalità e casi particolari',['+2: il giocatore successivo pesca due carte e salta il turno. +4: ne pesca quattro e salta il turno.','I +2 e i +4 non si accumulano: la penalità si applica subito a chi segue.','Il +4 si può giocare solo senza carte del colore attivo. Tavolo lo disattiva negli altri casi, quindi non serve contestarlo.','UNO viene dichiarato da Tavolo in automatico: non esiste la penalità per averlo dimenticato.','Quando il mazzo finisce, gli scarti vengono rimescolati, tranne la carta in cima.'],'warn'],
    ['Vittoria','Vince chi finisce per primo le carte. Si gioca una mano singola, con una carta numerica iniziale. Le carte che puoi giocare sono illuminate, le altre restano in ombra.'],
    ['Trucchi',['Tieni i jolly per il finale: ti salvano quando nessun colore va bene.','Quando un avversario pesca, probabilmente non ha quel colore: impostalo con il prossimo jolly.','Con un jolly scegli il colore di cui hai più carte.','Quando chi gioca dopo di te ha UNO!, usa Salta, +2 o +4 per fermarlo.','Libera presto le carte azione se rischi di restare con quelle: alla fine sono difficili da abbinare.'],'tip']
  ],
  naval:[
    ['Configura e schiera','Nella creazione puoi scegliere una griglia 8×8, 10×10 o 12×12 e da tre a sei navi. Ogni nuova flotta include una nave da una casella. La configurazione predefinita è 10×10 con navi da 5, 4, 3, 2 e 1 caselle. Disponi le navi in orizzontale o verticale. Possono toccarsi, senza sovrapporsi.'],
    ['Comandi di schieramento',['Scegli una nave nell’elenco e clicca la casella di prua, oppure usa <strong>Trascina nave</strong>. L’anteprima verde indica una posizione valida, quella rossa una non valida.','Per spostare una nave posata, cliccala e poi clicca la nuova posizione.','Ruota con ↺ e ↻ sulla nave, con <strong>Ruota nave</strong> o con il tasto <strong>R</strong>, anche mentre trascini.','Se la casella scelta non lascia spazio, la nave ruota attorno a un’altra delle sue caselle. Tavolo ti avvisa solo se nessuna rotazione entra.','<strong>Disponi a caso</strong> sistema la flotta, <strong>Svuota</strong> libera la griglia. <strong>Conferma flotta</strong> si attiva quando anche l’altro giocatore è entrato.']],
    ['Attacco e vittoria','Sulla griglia Bersaglio scegli una casella ancora inesplorata. Nella tua flotta vedi le navi e i colpi avversari. Quando tutte le caselle di una nave sono colpite, è affondata e le sue caselle vengono segnate. Accanto ai nomi vedi quante navi restano a galla. Vince chi affonda tutta la flotta avversaria.'],
    ['Regole di Tavolo',['Hai un colpo per turno anche quando colpisci.','Non puoi sparare due volte sulla stessa casella.','Le navi possono toccarsi, anche di lato.','La flotta confermata non si può più spostare.'],'warn'],
    ['Trucchi',['Spara a scacchiera, su caselle alternate: trovi ogni nave lunga almeno due caselle con metà dei colpi. La nave da una casella sfugge allo schema, cercala alla fine.','Dopo un colpo a segno prova le quattro caselle vicine, poi prosegui nella direzione che conferma la nave.','Le navi possono toccarsi: attorno a una nave affondata può esserci un’altra nave.','Schierando, evita schemi prevedibili come tutte le navi lungo i bordi o tutte parallele.','La nave da una casella è la più difficile da trovare: tienila lontana dalle altre.'],'tip']
  ],
  four:[
    ['Griglia e turno','La griglia ha sette colonne e sei righe. Clicca una colonna: la pedina scende nella casa libera più in basso. Passando sopra una colonna vedi dove atterrerà. Una colonna piena non accetta altre pedine.'],
    ['Allinea quattro','Contano gli allineamenti orizzontali, verticali e diagonali consecutivi. Una diagonale crescente, ad esempio, può partire in basso a sinistra e salire di una riga e una colonna per pedina.'],
    ['Difesa e pareggio','Guarda dove finirà la prossima pedina dell’avversario: una casella in alto può diventare accessibile solo dopo averla sostenuta da sotto. A griglia piena senza un allineamento, è pareggio.'],
    ['Trucchi',['La colonna centrale partecipa a più allineamenti di ogni altra: occupala presto.','Crea due minacce nello stesso momento: l’avversario può bloccarne una sola.','Non giocare sotto la casella che serve all’avversario per vincere: gli daresti l’appoggio.','Contando le righe dal basso, a chi apre conviene preparare minacce sulle righe dispari, a chi risponde su quelle pari. A fine partita le colonne si riempiono in quell’ordine.'],'tip']
  ],
  reversi:[
    ['Avvio','Si parte con quattro dischi al centro. Il Nero inizia. Una mossa deve racchiudere almeno un disco avversario tra il nuovo disco e uno già tuo. Le mosse disponibili sono segnate con un punto dorato.'],
    ['Come si ribalta','Controlla tutte le direzioni orizzontali, verticali e diagonali. Si ribaltano tutte le sequenze avversarie racchiuse, anche su più direzioni con una sola mossa. Un buco o il bordo senza un tuo disco interrompe la linea.'],
    ['Turni saltati e fine',['Senza una mossa legale il turno passa automaticamente e un avviso lo segnala.','Quando nessuno può più muovere la partita finisce, anche con caselle vuote.','Vince chi ha più dischi. Con lo stesso numero è pareggio. Il conteggio è sempre visibile accanto ai nomi.'],'warn'],
    ['Trucchi',['Gli angoli non si possono ribaltare: sono le caselle migliori.','Evita le caselle in diagonale accanto agli angoli (b2, g2, b7, g7) finché l’angolo è libero: lo regalano all’avversario.','A inizio partita conta la mobilità, non il numero di dischi. Pochi dischi e molte mosse disponibili sono spesso un vantaggio.','I bordi sono utili quando l’avversario non può chiuderli.'],'tip']
  ],
  tris:[
    ['Preparazione e turno','X apre sulla griglia 3×3. Si alterna un simbolo per turno cliccando una casella libera.'],
    ['Vittoria o pareggio','Vince chi allinea tre simboli identici di fila, in orizzontale, verticale o diagonale. La griglia piena senza vincitore è patta.'],
    ['Trucchi',['Prima controlla sempre se l’avversario può vincere al prossimo turno e bloccalo.','Doppia minaccia: se minacci due linee con due caselle finali diverse, l’avversario può bloccarne soltanto una.','Aprire in un angolo lascia all’avversario più occasioni di sbagliare. Se l’avversario apre in un angolo, rispondi al centro.','Con gioco perfetto da entrambe le parti il tris finisce sempre pari.'],'tip']
  ],
  backgammon:[
    ['Dadi e direzione','Il primo tiro assegna a ciascuno un dado. Chi ottiene il maggiore apre usando entrambi. Le pedine dei due giocatori avanzano in direzioni opposte verso casa: le chiare verso la punta 1, le scure verso la 24. In seguito lancia due dadi per turno. Un doppio dà quattro spostamenti dello stesso valore.'],
    ['Distribuire le mosse','Ogni dado è uno spostamento separato. Puoi muovere la stessa pedina più volte passando da punte legali, oppure usare pedine diverse. Devi usare il massimo numero possibile di dadi e, se puoi usarne uno solo, il maggiore quando possibile.'],
    ['Punte bloccate e barra','Una punta con due o più pedine avversarie è bloccata. Se ne ha una sola puoi colpirla e mandarla sulla barra. Prima di muovere le altre pedine, fai rientrare quelle sulla barra secondo i dadi disponibili.'],
    ['Comandi e conteggio','Clicca la punta di partenza: le destinazioni possibili si illuminano. Usa <strong>Barra</strong> per far rientrare una pedina e <strong>Porta fuori</strong> quando puoi uscire. Accanto ai nomi vedi il conteggio dei pip, cioè la distanza totale che ogni giocatore deve ancora percorrere. Chi ne ha meno è avanti nella corsa. Una pedina sulla barra conta 25.'],
    ['Penalità e casi particolari',['Una pedina colpita va sulla barra e riparte dall’inizio del percorso.','Se tutte le punte d’ingresso sono bloccate, perdi il turno.','Se i dadi non permettono mosse legali devi passare, anche con pedine libere.','Tavolo usa una partita singola senza cubo: gammon e backgammon non valgono punti extra.'],'warn'],
    ['Uscita e vittoria','Puoi far uscire le pedine solo quando tutte sono nelle ultime sei punte. Un dado esatto fa uscire la pedina dalla punta corrispondente. Un dado più alto si può usare sulla pedina più lontana se non hai pedine oltre. Vinci facendo uscire le 15 pedine.'],
    ['Trucchi',['Costruisci punte con almeno due pedine: sono al sicuro e bloccano l’avversario.','Le punte più preziose sono la 5 del tuo campo interno e la 7, accanto alla barra.','Evita di lasciare pedine singole a sei punte o meno da una pedina avversaria: sono le distanze più facili da colpire.','Sei punte consecutive formano un primo: l’avversario dietro non può superarlo.','Se sei avanti nel conteggio dei pip, corri verso casa. Se sei indietro, tieni punte nel campo avversario e aspetta l’occasione per colpire.'],'tip']
  ],
  go:[
    ['Intersezioni e gruppi','Si gioca sulle intersezioni del tavoliere 9×9. Il Nero apre. Pietre dello stesso colore confinanti in orizzontale o verticale formano un gruppo. Le intersezioni vuote adiacenti sono libertà, condivise da tutto il gruppo.'],
    ['Presa e ripetizione','Quando un gruppo perde l’ultima libertà viene rimosso. Una mossa che lascia il proprio gruppo senza libertà è vietata, salvo quando una cattura libera spazio. Tavolo vieta di ricreare una posizione già giocata.'],
    ['Fine e punteggio','Due passaggi consecutivi chiudono la partita. Si contano pietre rimaste sulla griglia e intersezioni libere controllate da un solo colore. Il Bianco riceve 7,5 punti di komi per compensare il vantaggio di chi apre, quindi non può esserci pareggio.'],
    ['Penalità e casi particolari',['Suicidio vietato: non puoi togliere l’ultima libertà a un tuo gruppo senza catturare.','Ko: se l’avversario cattura una tua pietra e riprenderla subito ricreerebbe la posizione precedente, devi prima giocare altrove. Una mossa che minaccia qualcosa di grosso costringe l’avversario a rispondere e ti permette poi di riprendere.','Tavolo conta lo stato reale della griglia: i gruppi morti vanno catturati prima di passare, altrimenti contano per chi li ha.','Passare non costa punti.'],'warn'],
    ['Trucchi',['Prima gli angoli, poi i bordi, infine il centro: negli angoli bastano meno pietre per fare territorio.','Un gruppo è al sicuro con due occhi separati, cioè due punti vuoti interni che l’avversario non può riempire.','Atari: quando un tuo gruppo ha una sola libertà, allungalo subito oppure lascialo andare se è perso.','Scala: una pietra in atari che fugge a zigzag muore contro il bordo, salvo che una tua pietra la interrompa. Controlla prima di scappare.','Non giocare troppo vicino ai gruppi forti dell’avversario: lì le tue pietre fanno poco.'],'tip']
  ],
  nim:[
    ['Le file','Si parte con 1, 3, 5 e 7 fiammiferi. A ogni turno scegli una sola fila. Puoi togliere anche tutti i fiammiferi di quella fila, ma almeno uno.'],
    ['Come cliccare','Clicca il fiammifero a partire dal quale vuoi rimuovere il resto della fila. Per esempio, su una fila di cinque, scegliendo il terzo togli il terzo, il quarto e il quinto. Passando sopra vedi quali fiammiferi stai per togliere.'],
    ['Fine partita','Vince chi prende l’ultimo fiammifero dell’intera griglia. Sotto le file vedi quanti ne restano.'],
    ['Trucchi',['Scrivi ogni fila in binario e sommale senza riporto (XOR, o somma nim). Se il risultato è 0, chi deve muovere perde contro un avversario perfetto.','La mossa vincente riporta la somma nim a 0. Esempio: con file 1, 3, 5 e 7 la somma è già 0, quindi chi apre è svantaggiato.','Due file uguali si annullano: con due file da 3, copia nell’altra fila ogni mossa dell’avversario.','Quando resta una sola fila con più fiammiferi, prendili tutti.'],'tip']
  ],
  dots:[
    ['Traccia un lato','Clicca uno spazio libero fra due punti adiacenti per tracciare un segmento orizzontale o verticale. Le diagonali non contano.'],
    ['Chiudi e continua','Se il tuo segmento è il quarto lato di un quadrato, segni un punto e giochi ancora: un avviso sotto il banner te lo ricorda. Un segmento condiviso può chiudere due quadrati insieme. Con una mossa che non chiude quadrati il turno passa.'],
    ['Fine partita','Vince chi possiede più quadrati quando tutti i lati sono tracciati. Il conteggio è sempre visibile accanto ai nomi.'],
    ['Trucchi',['Evita di tracciare il terzo lato di un quadrato: l’avversario lo chiude e gioca ancora.','Verso la fine restano catene di quadrati collegati. Chi è costretto ad aprirne una le regala tutte.','Doppio sacrificio: quando prendi una catena lunga, lascia gli ultimi due quadrati all’avversario tracciando il lato che li separa. Lui li prende, ma poi deve aprirti la catena successiva.','Conta presto le catene di tre o più quadrati: chi le deve aprire per primo di solito perde.'],'tip']
  ]
};
