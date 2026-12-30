import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const list=(folder,ext)=>readdirSync(new URL('../'+folder,import.meta.url)).filter(name=>name.endsWith(ext)).map(name=>folder+name);

test('no text was saved with the wrong encoding',()=>{
  for(const path of [...list('public/','.mjs'),...list('public/','.css'),...list('src/','.mjs'),'public/index.html']) {
    const broken=read(path).match(/.{0,20}(?:\u00e2\u20ac|\u00e2\u02dc|\u00c3[\u0080-\u00bf]|\ufffd).{0,20}/);
    assert.equal(broken,null,path+': '+broken?.[0]);
  }
});
test('endless animations move only what the compositor can move alone',()=>{
  const css=list('public/','.css').map(read).join('\n').replace(/\/\*[^]*?\*\//g,'');
  const frames={};
  for(const [,name,body] of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g))frames[name]=body;
  const endless=new Set();
  for(const [,value] of css.matchAll(/animation:([^;}]*\binfinite\b[^;}]*)/g))
    for(const part of value.split(','))if(/\binfinite\b/.test(part))for(const word of part.split(/\s+/))if(frames[word])endless.add(word);
  assert.ok(endless.size>0);
  for(const name of endless)for(const [,block] of frames[name].matchAll(/\{([^{}]*)\}/g))
    for(const rule of block.split(';').map(r=>r.trim()).filter(Boolean))
      assert.match(rule,/^(transform|opacity|translate|rotate|scale|animation-timing-function)\s*:/,name+' repaints on every frame: '+rule);
});
test('no :has() rule makes every added node restyle the whole page',()=>{
  // The browser looks up which :has() rules a new node can touch by the names inside them. One that
  // names nothing, like :has(>:nth-child(4)), is touched by all of them, in every game.
  const inside=(text,from)=>{let depth=1,i=from;while(depth)depth+={'(':1,')':-1}[text[i++]]??0;return text.slice(from,i-1);};
  const named=/[.#[]|(?:^|[\s>+~,(])[a-z]/i;
  for(const path of list('public/','.css')) {
    const css=read(path).replace(/\/\*[^]*?\*\//g,'');
    for(const {index} of css.matchAll(/:has\(/g)) {
      const what=inside(css,index+5);
      for(const one of what.replace(/:(?:is|where|not)\(/g,'(').split(/,(?![^(]*\))/))assert.match(one.replace(/:[\w-]+(?:\([^()]*\))?/g,''),named,path+': :has('+what+') names nothing');
    }
    for(const [,selector] of css.matchAll(/(?:^|[{};])([^{};@]*:has\([^{};]*)\{/g))
      for(const one of selector.split(/,(?![^(]*\))/))
        if(one.includes(':has('))assert.doesNotMatch(one,/:has\(.*\)[^()]*[\s>+~]\*(?::[\w-]+)*\s*$/,path+': '+one.trim()+' restyles everything under it');
  }
});
test('the page loads every module at once and does not wait for the font host',()=>{
  const html=read('public/index.html'),needed=new Set();
  (function walk(name) {
    for(const [,a,b] of read('public/'+name).matchAll(/^(?:(?:import|export)[^;]*?from\s*|import\s*)(?:'\.\/([^']+)'|"\.\/([^"]+)")/gm))
      if(!needed.has(a??b)){needed.add(a??b);walk(a??b);}
  })('app.mjs');
  const loaded=new Set([...html.matchAll(/<link rel="modulepreload" href="\/([^"]+)">/g)].map(m=>m[1]));
  assert.deepEqual([...needed].filter(name=>!loaded.has(name)),[],'missing from index.html');
  assert.deepEqual([...loaded].filter(name=>!needed.has(name)),[],'no longer used by the app');
  assert.doesNotMatch(html.replace(/<noscript>[^]*?<\/noscript>/g,''),/<link rel="stylesheet" href="https:/);
});
