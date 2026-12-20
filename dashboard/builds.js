import { startPair } from './pair.js';

// Select the game by the catalogue id. Titles and model names are shared
// across games, and even two builds with the same title can be unrelated.
const names = {ferry:'Ferry Go Rising',race:'Grand Torque',engine:'my-3D2dge'};
const credit = b => [b.model,b.effort].filter(Boolean).join(' · ');
const title = b => b.title + (b.version?' v'+b.version:'');
const option = b => b.family==='engine' ? title(b) : credit(b);

export function selection(items, params) {
  const family = Object.hasOwn(names,params.get('game')) ? params.get('game') : 'ferry';
  const choices = items.filter(b=>b.family===family);
  const a = choices.find(b=>b.id===params.get('a')) ?? choices[0];
  const b = choices.find(b=>b!==a && b.id===params.get('b')) ?? choices.find(item=>item!==a);
  const scene = Number(params.get('scene'))-1;
  return {family,choices,pair:[a,b],scene:Number.isInteger(scene)&&scene>=0&&a.frames[scene]&&b.frames[scene]?scene:0};
}

export function changeBuild(pair, side, next) {
  if (pair[0].family !== next.family) throw Error('Choose a build from the same group.');
  if (pair[1-side].id === next.id) return [pair[1],pair[0]];
  return pair.map((v,i)=>i===side?next:v);
}

const openIcon = '<svg viewBox="0 0 24 24" class="glyph" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>';
const swapIcon = '<svg viewBox="0 0 24 24" class="glyph" aria-hidden="true"><path d="M3 7h17m-5-5 5 5-5 5m6 5H4m5-5-5 5 5 5"/></svg>';
const personIcon = '<svg viewBox="0 0 24 24" class="glyph" aria-hidden="true"><path d="M9 12a4 4 0 1 0-.01 0M2 21v-2q0-4 7-4t7 4v2M16 5q6 3 0 6M18 15q4 1 4 6"/></svg>';

function photo(build,index) {
  const f=build.frames[index];
  const image=document.createElement('img');
  image.alt=title(build)+' · '+credit(build)+' · '+f.alt;
  image.width=f.width;
  image.height=f.height;
  image.onload=()=>{image.classList.add('ready');};
  image.onerror=()=>{
    const warning=document.createElement('span');
    warning.textContent='This picture is unavailable. Try reloading the page.';
    if (image.closest('[data-game]')) image.hidden=true;
    else image.replaceWith(warning);
  };
  image.src=f.file;
  return image;
}

export async function mountBuilds(panel, feedback, current) {
  const res=await fetch('./catalog.json',{cache:'no-cache'});
  if(!res.ok) throw Error('Build list unavailable.');
  const items=await res.json();
  if(!current()) return;
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const group = family=>items.filter(b=>b.family===family);
  let state=selection(items,params), cleanPair;
  const historyByGame = new Map();
  const root = document.createElement('section');
  root.className='builds';
  root.innerHTML=`
    <div class="build-intro">
      <p>Compare real screenshots from each build. Pick two versions, then take turns finding the first tap.</p>
      <button class="btn" data-pair>${personIcon} Test with a teammate</button>
    </div>
    <div class="build-groups" role="group" aria-label="Game">
    ${Object.entries(names).map(([family,name])=>`<button data-game="${family}" aria-label="${name}">
      <img src="${group(family)[0].frames[0].file}" alt="">
      <span><b>${name}</b><small>${family==='engine'?'Engine & standalone':group(family).length+' builds'}</small></span>
    </button>`).join('')}</div>
    <div class="build-actions">
      <div data-scenes class="build-tabs" role="group" aria-label="Screenshot"></div>
      <button class="build-swap" data-swap>${swapIcon} Swap builds</button>
    </div>
    <div class="build-cards">${['A','B'].map((letter,i)=>`
      <article class="build-card panel">
        <label><b>${letter}</b><select aria-label="Build ${letter}" data-index="${i}"></select></label>
        <button class="build-photo" type="button" data-zoom="${i}"></button>
        <div class="build-credit"><h2></h2><p></p><div>
          <span class="build-scene"></span>
          <a target="_blank" rel="noreferrer">Open on 52in1 ↗</a></div></div>
      </article>`).join('')}</div>
    <div class="build-notes"><p data-note></p>
      <div class="build-links"><button class="outline" data-share>Copy comparison link</button>
      <a class="text-link" href="#feedback">Give feedback →</a></div>
      <span role="status" data-status></span>
    </div>
    <details class="build-info"><summary>How to test with two people</summary>
      <p>Choose two builds. One person gets A’s selected picture for five seconds, the other gets B’s. Pass the device between turns. Compare where you tapped and say what you expected. These are practice choices. They never enter the live study.</p>
      <p>Swap builds to reverse the order. Use Give feedback to save an observation with the two build names. Export the note to share it privately with your teammate.</p>
      <p>The pictures are saved with this dashboard. Open on 52in1 takes you to the selected game’s public page, which needs an internet connection.</p>
    </details>
    <dialog class="build-zoom" aria-label="Full screenshot"><div><h2></h2><button type="button" class="outline">Close</button></div><figure></figure></dialog>`;
  panel.replaceChildren(root);
  const get = q=>root.querySelector(q);
  const cards = [...root.querySelectorAll('.build-card')];
  const zoom=get('dialog');
  zoom.querySelector('button').onclick=()=>zoom.close();
  zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close();});
  const status=get('[data-status]');
  function draw(changeGroup=false) {
    const {family,choices,pair,scene}=state;
    root.dataset.family=family;
    for(const button of root.querySelectorAll('[data-game]')) {
      const active = button.dataset.game===family;
      button.setAttribute('aria-pressed',String(active));
      if (active) {
        const preview=button.querySelector('img');
        if (preview.getAttribute('src')!==pair[0].frames[scene].file) {
          const next=photo(pair[0],scene);
          next.alt='';
          preview.replaceWith(next);
        }
      }
    }
    const total=Math.min(...pair.map(b=>b.frames.length));
    const tabs=get('[data-scenes]');
    if(changeGroup || tabs.childElementCount!==total) {
      tabs.replaceChildren(...Array.from({length:total},(_,i)=>{
        const tab=document.createElement('button');
        tab.onclick=()=>{state.scene=i;draw();};
        return tab;
      }));
    }
    [...tabs.children].forEach((tab,i)=>{
      const label=pair[0].frames[i].label;
      tab.textContent=label===pair[1].frames[i].label ? label : 'View '+(i+1);
      tab.setAttribute('aria-pressed',String(i===scene));
    });
    cards.forEach((card,i)=>{
      const b=pair[i], f=b.frames[scene], side=i?'B':'A';
      if(changeGroup) card.querySelector('select').replaceChildren(...choices.map(c=>new Option(option(c),c.id)));
      card.dataset.id=b.id;
      card.querySelector('select').value=b.id;
      const button=card.querySelector('[data-zoom]');
      // Replace the element immediately so a slow earlier request cannot
      // finish under the next build's credit, even on a quick switch back.
      button.replaceChildren(photo(b,scene));
      button.insertAdjacentHTML('beforeend',openIcon);
      button.setAttribute('aria-label','Enlarge '+side+' · '+title(b)+' · '+credit(b)+' · '+f.label);
      card.querySelector('h2').textContent=title(b);
      card.querySelector('p').textContent=credit(b);
      card.querySelector('.build-scene').textContent=f.label;
      const link=card.querySelector('a');
      link.href=b.link;
      link.setAttribute('aria-label','Open '+title(b)+' by '+credit(b)+' on 52in1');
    });
    get('[data-note]').textContent=family==='engine'?
      'The engine and standalone Emberdeep have separate game pages. The standalone credit lists no effort level.':
      'Choosing the other card’s build swaps A and B. Both screenshots follow the selected scene.';
    const summary=pair.map((b,i)=>(i?'B':'A')+' · '+title(b)+' · '+credit(b)+' · '+b.frames[scene].label).join('\n');
    feedback(summary);
    status.textContent='';
    const query=new URLSearchParams({game:family,a:pair[0].id,b:pair[1].id,scene:String(scene+1)});
    history.replaceState(history.state,'','#builds?'+query);
  }
  for(const button of root.querySelectorAll('[data-game]')) button.onclick=()=>{
    if(button.dataset.game===state.family)return;
    historyByGame.set(state.family,state);
    state=historyByGame.get(button.dataset.game) ?? selection(items,new URLSearchParams({game:button.dataset.game}));
    draw(true);
  };
  for(const select of root.querySelectorAll('select')) select.onchange=()=>{
    const b=state.choices.find(b=>b.id===select.value);
    state.pair=changeBuild(state.pair,Number(select.dataset.index),b);
    if(!b.frames[state.scene]) state.scene=0;
    draw();
  };
  function swap() {
    state.pair.reverse();
    draw();
  }
  get('[data-swap]').onclick=swap;
  for(const button of root.querySelectorAll('[data-zoom]')) button.onclick=()=>{
    const b=state.pair[button.dataset.zoom];
    zoom.querySelector('h2').textContent=title(b)+' · '+credit(b)+' · '+b.frames[state.scene].label;
    zoom.querySelector('figure').replaceChildren(photo(b,state.scene));
    zoom.showModal();
  };
  get('[data-share]').onclick=async ()=>{
    try {await navigator.clipboard.writeText(location.href);status.textContent='Comparison link copied.';}
    catch {status.textContent='Copy this page’s address to share the same builds and scene.';}
  };
  function begin() {
    cleanPair=startPair(state.pair.map(b=>({...b,frames:[b.frames[state.scene]]})),swap);
  }
  get('[data-pair]').onclick=begin;
  draw(true);
  // Open the handoff before the first paint for people who haven't
  // looked at the two pictures yet. Reloading goes back to the gallery.
  if (params.get('pair')==='1') begin();
  return ()=>{cleanPair?.();zoom.close();};
}
