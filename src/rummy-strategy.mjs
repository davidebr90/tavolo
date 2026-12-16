import {rank,suit,wild,value,meld} from '../public/melds.mjs';

// Enumerate rank groups and suited intervals, including a single gap. Never
// enumerate subsets of a large discard pile. Physical copies remain distinct.
function candidates(hand,b,level){
  const out=[],seen=new Set(),jokers=hand.filter(c=>wild(c,b));
  const add=cards=>{
    const key=[...cards].sort((a,c)=>a-c).join(',');
    if(seen.has(key))return;
    seen.add(key);
    const m=meld(cards,b);
    if(m)out.push(m);
  };
  const max=level===0&&b?3:14;
  for(let n=1;n<=13;n++){
    if(b&&n===2)continue;
    const set=hand.filter(c=>rank(c)===n);
    const cards=b?set:[...new Map(set.map(c=>[suit(c),c])).values()];
    for(let k=2;k<=Math.min(max,cards.length);k++){
      if(k>=3)add(cards.slice(0,k));
      if(k<max&&jokers.length&&(b||k<4))add([...cards.slice(0,k),jokers[0]]);
    }
  }
  for(let color=0;color<4;color++){
    const byRank=new Map(hand.filter(c=>rank(c)&&suit(c)===color).map(c=>[rank(c),c]));
    if(byRank.size<2)continue;
    for(let lo=1;lo<=12;lo++){
      const cards=[];
      let gap=false;
      for(let n=lo;n<=14&&n<lo+max;n++){
        const c=byRank.get(n===14?1:n);
        if(c==null||cards.includes(c)){
          if(gap||!jokers.length)break;
          gap=true;
        }else cards.push(c);
        if(n-lo<2)continue;
        if(!gap)add([...cards]);
        else{
          const j=jokers.find(x=>!cards.includes(x));
          if(j!=null)add([...cards,j]);
        }
      }
    }
  }
  return out;
}
const sum=(cards,b)=>cards.reduce((n,c)=>n+value(c,b),0);
const without=(cards,used)=>cards.filter(c=>!used.includes(c));
const bonus=m=>m.cards.length<7?0:m.joker===null?200:100;
function affinity(c,hand){
  let score=0;
  for(const x of hand){
    if(x===c||!rank(x))continue;
    if(rank(c)===rank(x))score+=6;
    else if(suit(c)===suit(x)){
      const d=Math.abs(rank(x)-rank(c));
      score+=d===1||d===12?9:d===2||d===11?4:0;
    }
  }
  return score;
}

export function decide(v,i,level){
  const b=v.id==='burraco',team=b?i%2:i,hard=level===2;
  const mine=v.melds.filter(m=>m.owner===team);
  const completed=mine.some(m=>m.cards.length>=7);
  const hand=v.hand,draw=v.phase==='draw';
  if(draw&&(!level||!v.collect||v.pile.length>(hard?14:6)))return {type:'draw'};
  const cards=draw?[...hand,...v.pile]:hand;
  const forbidden=draw?(v.pile.length===1?v.pile[0]:null):hand.find(c=>!v.discards.includes(c)&&hand.length>1);
  const urgent=hard&&v.handCounts.some((n,j)=>j!==i&&(!b||j%2!==team)&&n<=2);
  const options=candidates(cards,b,level);
  // Score a second independent meld without reusing a physical card.
  const follow=hard&&!draw?options.map(m=>({cards:m.cards,score:sum(m.cards,b)+m.cards.length*7+(b?bonus(m):0)}))
    .sort((a,c)=>c.score-a.score).slice(0,32):[];
  let top=-Infinity,action;
  function consider(move,used,m,old){
    const left=without(cards,used),seven=completed||m.cards.length>=7;
    if(!left.length&&(!b||v.taken[team]))return;
    if(left.length===1&&(left[0]===forbidden||b&&v.taken[team]&&(!seven||wild(left[0],true))))return;
    const gained=draw?used.filter(c=>v.pile.includes(c)):[];
    if(draw&&!gained.length)return;
    const length=m.cards.length;
    let score=sum(used,b)+used.length*6;
    if(level){
      score+=m.kind==='run'?length*3:0;
      if(b)score+=bonus(m)-(old?bonus(old):0);
      if(m.joker!==null&&used.includes(m.joker))score-=hard&&!urgent?36:14;
      if(hard){
        if(b&&!completed){
          score+=Math.min(length,7)**2;
          // Look ahead to a seventh card across successive attachments.
          if(length>=5&&length<7&&left.length<=20){
            let path=m;
            for(const x of left){
              const next=meld([...path.cards,x],true);
              if(next?.kind===path.kind)path=next;
              if(path.cards.length>=7)break;
            }
            score+=bonus(path);
          }
        }
        if(left.length<=1)score+=300;
        const second=follow.find(p=>p.cards.length<left.length&&p.cards.every(c=>left.includes(c)));
        score+=(second?.score??0)*.8;
        if(b&&!urgent&&left.length>3&&m.joker!==null&&used.includes(m.joker)&&length<6&&v.remaining>6)
          score-=m.kind==='set'?100:65;
        if(!urgent&&left.length>1){
          // Preserve links that can form another run and avoid dirtying a clean burraco.
          for(const c of used)if(!wild(c,b))score-=Math.min(14,affinity(c,left));
          if(b&&old?.joker===null&&m.joker!==null&&old.cards.length>=5&&length<7)score-=50;
        }
      }
    }
    if(draw){
      const extra=without(v.pile,gained);
      score=12*gained.length+used.length*3-extra.length*8-(hard?sum(extra,b)*.5:0);
      if(hard&&b){
        score+=bonus(m)-(old?bonus(old):0);
        if(m.joker!==null&&used.includes(m.joker)&&!gained.includes(m.joker)&&length<6)score-=35;
        for(const c of extra)if(wild(c,b))score+=35;
      }
    }
    if(score>top){top=score;action=move;}
  }
  if(b||v.opened){
    for(const [index,old] of v.melds.entries()){
      if(b&&old.owner!==team)continue;
      for(const c of cards){
        const m=meld([...old.cards,c],b);
        if(m?.kind===old.kind)consider({type:'attach',index,cards:[c]},[c],m,old);
      }
    }
  }

  for(const m of options){
    if(!b&&!v.opened&&m.points<40)continue;
    consider({type:'meld',groups:[m.cards]},m.cards,m);
  }
  if(!b&&!v.opened&&!draw){
    const sorted=options.sort((a,c)=>c.points-a.points).slice(0,hard?28:level?12:5);
    for(const m of sorted){
      const groups=[m.cards],used=[...m.cards];
      let points=m.points;
      for(const other of sorted){
        if(points>=40)break;
        if(other.cards.some(c=>used.includes(c))||used.length+other.cards.length>=cards.length)continue;
        groups.push(other.cards);used.push(...other.cards);points+=other.points;
      }
      if(points>=40)consider({type:'meld',groups},used,m);
    }
  }
  if(draw&&hard&&b&&hand.length>=3&&v.pile.length<=3&&v.pile.some(c=>wild(c,b)))return {type:'collect'};
  if(draw)return {type:top>0?'collect':'draw'};
  if(action&&(!hard||top>0||urgent||hand.length<=4||v.remaining<=4))return action;
  function discardScore(c){
    if(!level)return wild(c,b)?-10:0;
    let score=value(c,b)-(wild(c,b)?150:0)-affinity(c,hand)*(hard?1.6:.6);
    if(hard){
      for(const m of v.melds){
        if(m.owner===team)continue;
        const next=meld([...m.cards,c],b);
        if(next?.kind===m.kind)score-=m.cards.length===6?80:24;
      }
    }
    return score;
  }
  return {type:'discard',card:[...v.discards].sort((a,c)=>discardScore(c)-discardScore(a))[0]};
}
