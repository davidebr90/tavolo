const entries = {
  klondike:{name:'Solitario Klondike',solo:true,category:'Carte',color:'mint',players:['Tu'],seats:[1],
    desc:'Alterna i colori e porta i quattro semi dall’asso al re.',source:['Klondike · Regole','https://bicyclecards.com/how-to-play/solitaire']},
  golf:{name:'Solitario Golf',solo:true,category:'Carte',color:'blue',players:['Tu'],seats:[1],
    desc:'Sali o scendi di un valore per liberare le sette colonne.',source:['Golf · Regole','https://en.wikipedia.org/wiki/Golf_(patience)']},
  'sette-mezzo':{name:'Sette e mezzo',category:'Carte',color:'peach',players:['Punta','Banco'],seats:[2,3,4,5,6],
    desc:'Sfida il banco, chiedi carta e fermati prima di sballare.',source:['Sette e mezzo · Regole','https://www.agimeg.it/guida-gratta-e-vinci/sette-e-mezzo/']},
  stoppa:{name:'Stoppa',category:'Carte',color:'sand',players:['Posto 1','Posto 2'],seats:[4,3],
    desc:'Rilancia sul punto e chiudi la stoppata. Pugliese o classica.',source:['La Stoppa di Andria','https://it.scribd.com/document/8630302/La-Stoppa']},
  volti:{name:'Volti segreti',category:'Deduzione',color:'mint',players:['Primo','Secondo'],desc:'Fai domande e scopri il volto segreto tra sedici ritratti.'},
  intrecci:{name:'Intrecci',category:'Parole',color:'sand',players:['Primo','Secondo'],desc:'Incrocia le parole e cerca i punti doppi sulla griglia.'},
  tressette:{name:'Tressette',category:'Carte',color:'sand',players:['Posto 1','Posto 2'],seats:[4],
    desc:'Rispondi al seme e porta la coppia a 21 punti.',source:['Sisal · Tressette','https://www.sisal.it/content/dam/new-dam/italy/canali/sisal-it/doc-pdf/giochi-di-carte/regolamenti-giochi/tressette.pdf']},
  burraco:{name:'Burraco',category:'Carte',color:'mint',players:['Posto 1','Posto 2'],seats:[2,4],
    desc:'Conquista il pozzetto e forma un burraco.',source:['Burraco · Regole','https://www.burraco.com/regoleburraco']},
  scala40:{name:'Scala 40',category:'Carte',color:'peach',players:['Posto 1','Posto 2'],seats:[2,3,4,5,6],
    desc:'Apri con 40 punti e chiudi con lo scarto.',source:['Sisal · Scala 40','https://www.sisal.it/content/dam/new-dam/italy/canali/sisal-it/doc-pdf/giochi-di-carte/regolamenti-giochi/scala40.pdf']},
  memory: {
    name:'Memory',category:'Carte',color:'mint',players:['Posto 1','Posto 2'],seats:[2,3,4],
    desc:'Ritrova le dodici coppie di uccelli dell’atlante illustrato.',
    source:['National Gallery of Art · Le illustrazioni','https://www.nga.gov/artworks/free-images-and-open-access']
  },
  chess: {
    name:'Scacchi', category:'Strategia', art:'♞', color:'lavender', players:['Bianco','Nero'],
    desc:'Proteggi il re, costruisci il tuo attacco.',
    source:['FIDE · Laws of Chess','https://handbook.fide.com/chapter/e012023']
  },
  naval: {
    name:'Battaglia navale',category:'Tattica',art:'✦',color:'blue',players:['Flotta 1','Flotta 2'],
    desc:'Schiera la flotta e trova le navi avversarie.',
    source:['Hasbro · Battleship Classic','https://instructions.hasbro.com/en-us/instruction/Battleship-Classic-Board-Game-Strategy-Game']
  },
  four: {
    name:'Forza 4',category:'Partita veloce',art:'●',color:'rose',players:['Corallo','Oro'],
    desc:'Fai cadere le pedine. Allineane quattro.',
    source:['Hasbro · Connect 4, modalità classica','https://instructions.hasbro.com/en-us/instruction/connect-4-game-instructions']
  },
  reversi: {
    name:'Reversi',category:'Strategia',art:'◐',color:'mint',players:['Nero','Bianco'],
    desc:'Chiudi le linee e ribalta i dischi.',
    source:['World Othello Federation · Regole ufficiali','https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english']
  },
  tris: {
    name:'Tris',category:'Partita veloce',art:'×',color:'sand',players:['X','O'],
    desc:'Tre simboli in fila e la partita è tua.',
    source:['Wolfram MathWorld · Tic-Tac-Toe','https://mathworld.wolfram.com/Tic-Tac-Toe.html']
  },
  scopa: {
    name:'Scopa',category:'Carte',art:'✷',color:'sand',players:['Posto 1','Posto 2'], seats:[2,4],
    desc:'Scopa a due o Scopone scientifico a coppie.',
    source:['Pagat · Scopa','https://www.pagat.com/fishing/scopa.html']
  },
  uno: {
    name:'UNO',category:'Carte',art:'✦',color:'rose',players:['Posto 1','Posto 2'], seats:[2,3,4,5,6,7,8,9,10],
    desc:'Finisci le carte prima del tuo avversario.',
    source:['Mattel · Regole UNO','https://service.mattel.com/instruction_sheets/42001.pdf']
  },
  briscola: {
    name:'Briscola',category:'Carte',art:'✷',color:'mint',players:['Posto 1','Posto 2'],seats:[2,4],
    desc:'Conquista assi e tre, in duello o in coppia.',
    source:['Sisal · Regole della Briscola','https://www.sisal.it/content/dam/new-dam/italy/canali/sisal-it/doc-pdf/giochi-di-carte/regolamenti-giochi/briscola.pdf']
  },
  'poker-italiano': {
    name:'Poker italiano',category:'Carte',art:'♦',color:'peach',players:['Posto 1','Posto 2'],seats:[2,3,4,5,6],
    desc:'Apri il gioco e scegli quali delle cinque carte cambiare.',
    source:['Sisal · Poker all’italiana','https://www.sisal.it/content/dam/new-dam/italy/canali/sisal-it/doc-pdf/giochi-di-carte/regolamenti-giochi/pokeritaliana.pdf']
  },
  'texas-holdem': {
    name:'Poker Texas Hold’em',category:'Carte',art:'♠',color:'blue',players:['Posto 1','Posto 2'],seats:[2,3,4,5,6,7,8,9,10],
    desc:'Combina due carte personali con le cinque comuni.',
    source:['Poker TDA · Regole da torneo','https://www.pokertda.com/view-poker-tda-rules/']
  },
  backgammon: {
    name:'Backgammon',art:'⚄',color:'peach',players:['Chiaro','Scuro'],desc:'Corri verso casa e porta fuori le pedine.',
    source:['US Backgammon Federation','https://usbgf.org/wp-content/uploads/2023/08/USBGF-rules-2024.pdf']
  },
  go: {
    name:'Go',art:'◌',color:'mint',players:['Nero','Bianco'],desc:'Circonda le pietre e controlla le intersezioni.',
    source:['British Go Association · Regole di gioco','https://www.britgo.org/files/rules/rulesofplay.pdf']
  },
  nim: {
    name:'Nim',art:'⋮',color:'lavender',players:['Posto 1','Posto 2'],desc:'Scegli un mucchio e calcola quante togliere.',
    source:['Wolfram MathWorld · Nim','https://mathworld.wolfram.com/Nim.html']
  },
  dots: {
    name:'Punti e quadrati',art:'▦',color:'blue',players:['Viola','Blu'],desc:'Chiudi più quadrati del tuo avversario.',
    source:['Wolfram MathWorld · Dots and Boxes','https://mathworld.wolfram.com/DotsandBoxes.html']
  },
  dama: {
    name:'Dama',category:'Dama italiana',art:'◉',color:'peach',players:['Bianco','Nero'],
    desc:'Calcola le prese e raggiungi il lato opposto.',
    source:['Federazione Italiana Dama · Regolamento','https://www.fid.it/regolamenti/capo1.htm']
  }
};

// From trick-taking to betting, then boards with pieces, then the other games.
const order=[
  'scopa','briscola','tressette','scala40','burraco','uno','sette-mezzo','stoppa','poker-italiano','texas-holdem','memory','klondike','golf',
  'chess','dama','reversi','go','backgammon','four','nim',
  'naval','tris','dots','volti','intrecci'
];
export const gameRank=id=>Object.hasOwn(entries,id)?order.indexOf(id):order.length;
export const gameTitle=(id,count,variant)=>id==='scopa'&&count===4?'Scopone scientifico':
  id==='stoppa'&&variant?'Stoppa · '+(variant==='classica'?'Classica':'Pugliese'):entries[id]?.name??'Partita';
export const catalog=Object.fromEntries(order.map(id=>[id,entries[id]]));
