export const amount=({cents,currency})=>new Intl.NumberFormat('it-IT',{
  style:'currency',currency,currencyDisplay:'narrowSymbol'
}).format(cents/100);

export function fundForm(form){
  form.insertAdjacentHTML('afterend',`<div class="fund-setup">
    <label><input type="checkbox" id="fund-enable"> Fondo cassa virtuale</label>
    <div hidden class="fund-fields">
      <label>Totale<input inputmode="decimal" id="fund-value" value="100,00" maxlength="9" autocomplete="off"></label>
      <label>Valuta<select id="fund-currency"><option value="EUR">Euro (€)</option><option value="USD">Dollari USA ($)</option></select></label>
      <small>Solo denaro finto. Il fondo va a chi vince la partita. In squadra o a pari merito si divide tra i vincitori, computer inclusi.</small>
    </div></div>`);
  const box=form.nextElementSibling;
  box.querySelector('#fund-enable').onchange=e=>{
    box.querySelector('.fund-fields').hidden=!e.target.checked;
    if(e.target.checked)box.scrollIntoView({block:'center',behavior:'instant'});
  };
}
export function fundInput(modal){
  if(!modal.querySelector('#fund-enable')?.checked)return;
  const raw=modal.querySelector('#fund-value').value.trim();
  const cents=Math.round(Number(raw.replace(',','.'))*100);
  if(!/^\d{1,6}([.,]\d{1,2})?$/.test(raw)||!cents)throw Error('Inserisci un importo tra 0,01 e 999999,99 senza separatori delle migliaia.');
  return {cents,currency:modal.querySelector('#fund-currency').value};
}
export function fundButton(s){
  if(!s.fund)return '';
  const label=s.fund.awards.length?'Premi assegnati':'Fondo virtuale';
  return '<button class="outline fund-button" data-fund title="'+label+'" aria-label="'+label+' '+amount(s.fund)+'"><span>'+label+'</span>'+amount(s.fund)+'</button>';
}
export function fundDetails(s,escape){
  const f=s.fund;
  const rows=f.awards.map(a=>'<li>'+escape(s.players[a.side])+'<strong>'+amount({...f,cents:a.cents})+'</strong></li>').join('');
  return '<h2>Fondo cassa virtuale</h2><p class="fund-total">'+amount(f)+' · '+f.currency+'</p>'+
    (rows?'<h3>Premi assegnati</h3><ul class="fund-awards">'+rows+'</ul>':s.closed?'<p>Partita chiusa senza premi.</p>':
    '<p>Il totale va a chi vince la partita. In squadra o a pari merito viene diviso tra i vincitori, inclusi i computer.</p>')+
    '<p>Importi di fantasia, senza valore reale. Le puntate e i punti del gioco restano separati. Ogni rivincita riparte con lo stesso fondo.</p>';
}
