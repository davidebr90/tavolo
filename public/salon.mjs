export const faces='Alba Bruno Cora Dario Elsa Fabio Gaia Ivo Lea Milo Nora Omar Pia Remo Sara Teo'.split(' ');
export const traits=['Porta gli occhiali?','Indossa un cappello?','Ha i capelli scuri?','Ha una sciarpa?','Ha gli orecchini?','Sorride?'];
export function has(id,q){
  const flags=id|(((id^(id>>2))&1)<<4)|(((id^(id>>1))&1)<<5);
  return Boolean(flags&(1<<q));
}
export function candidates(history,side){
  return faces.map((_,i)=>i).filter(i=>history.every(h=>h.side!==side||has(i,h.q)===h.yes));
}
function portrait(i){
  const t=q=>has(i,q),hair=t(2)?'#402438':'#ffb83f';
  return '<svg viewBox="0 0 70 66" aria-hidden="true"><rect width="70" height="66" rx="10" fill="'+['#a4dad1','#bfb7ed','#ffcead','#a4cced'][i%4]+'"/><path fill="'+hair+'" d="M11 46V30a24 24 0 1 1 48 0v16Z"/><path fill="#28536a" d="M7 66Q35 36 63 66"/><g fill="'+['#ffcca1','#b96e50','#e89d73'][i%3]+'"><circle cx="15" cy="37" r="5"/><circle cx="55" cy="37" r="5"/><rect x="16" y="13" width="38" height="42" rx="18"/></g><path fill="'+hair+'" d="M14 30Q15 7 35 9T56 30L42 18Q31 28 14 30"/><g fill="#291d31"><circle cx="27" cy="35" r="2"/><circle cx="43" cy="35" r="2"/></g><path stroke="#562437" stroke-width="2" fill="none" d="'+(t(5)?'M29 43q6 8 12 0':'M31 46h8')+'"/>'+
    (t(0)?'<g stroke="#192438" stroke-width="2.4" fill="none"><circle cx="26" cy="35" r="7"/><circle cx="44" cy="35" r="7"/><path d="M33 35h4"/></g>':'')+
    (t(1)?'<path fill="#116357" d="M7 20h56v4H7zm11 0 4-17h26l4 17"/><path stroke="#fff4c9" stroke-width="4" d="M20 15h30"/>':'')+
    (t(3)?'<path stroke="#da334a" stroke-width="8" fill="none" d="M16 53Q35 64 54 53"/>':'')+
    (t(4)?'<g fill="#fff280" stroke="#99640a"><circle cx="13" cy="43" r="4"/><circle cx="57" cy="43" r="4"/></g>':'')+'</svg>';
}
export const salonArt=id=>id==='volti'?portrait(11):'<b>G</b><b>I</b><b>O</b>';
export function salonTable(g,side,active){
  const disabled=active?'':' disabled';
  if(g.id==='volti'){
    const left=candidates(g.history,side),last=g.history.at(-1);
    const canAsk=left.length>1&&active&&g.mine!=null;
    const info=last?(last.side===side?'Tu':'Avversario')+' · '+traits[last.q]+' '+(last.yes?'Sì':'No'):'Fai una domanda o scegli un volto';
    return '<section class="salon"><div class="salon-line">'+(g.mine!=null?'Il tuo segreto · '+faces[g.mine]:'Spettatore')+' · '+left.length+' in gioco</div><div class="faces">'+faces.map((name,i)=>
      '<button data-face="'+i+'" class="'+(left.includes(i)?'':'excluded')+'" '+(left.includes(i)?disabled:'disabled')+' aria-label="'+name+' · '+traits.filter((_,q)=>has(i,q)).join(' ').replaceAll('?','.')+'">'+portrait(i)+name+'</button>').join('')+'</div><p role="status">'+(g.reveal?'Segreti · '+g.reveal.map(i=>faces[i]).join(' e '):info)+'</p><div class="salon-row"><button class="primary" data-ask="" '+(canAsk?'':'disabled')+'>Fai una domanda</button><button class="outline" data-clues="">Indizi</button></div></section>';
  }
  return '<section class="salon"><div class="salon-line">Punti · '+g.points.join(' – ')+' · Mossa '+Math.min(10,g.round+1)+'/10</div><div class="cross">'+g.cells.map((c,i)=>'<span class="'+(g.recent.includes(i)?'fresh':c?'set':'')+'">'+c+'</span>').join('')+'</div><p role="status">'+(g.result!==null?'Griglia conclusa':active?'Scegli una parola, poi il punto di incrocio':'L’avversario sceglie una parola')+'</p><div class="word-list">'+g.options.map((o,i)=>'<button class="outline" data-word="'+i+'"'+disabled+'>'+o.word+'</button>').join('')+'</div></section>';
}
