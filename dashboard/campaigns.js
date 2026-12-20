// The preview uses the same four static documents as the standalone
// rehearsal. It never loads a live game until a person asks to play it.
const stages=['Ad','Landing','Game menu','First move'];
const files=['ad.html','index.html','start.html','control.html'];
const names={ferry:'Ferry Go Rising',engine:'my-3D2dge'};
const credit=b=>[b.model,b.effort].filter(Boolean).join(' · ');
const label=b=>b.family==='engine' ? (b.version? b.title+' v'+b.version : b.title+' · Foundry') : credit(b);
const title=b=>b.title+(b.version?' v'+b.version:'');
const stepFor=n=>Math.max(0,files.indexOf(n||'index.html'));
export async function mountCampaigns(panel,params,feedback,current) {
  const response=await fetch('catalog.json');
  if (!response.ok) throw Error('Missing build catalogue.');
  const items=(await response.json()).filter(b=>Object.hasOwn(names,b.family));
  if (!current()) return;
  let build=items.find(b=>b.id===params.get('build'))||items.find(b=>b.family===params.get('game'))||items[0];
  let step=Number(params.get('step'))-1;
  if (!Number.isInteger(step)||step<0||step>=files.length) step=0;
  const historyByGame=new Map(), notes=new Map();
  panel.innerHTML=`<div class="campaigns">
    <p class="lead">Follow a mock ad to the first move. Each version uses its own game pictures. Nothing here is a running ad.</p>
    <section class="panel cp-tools">
      <label>Game<select id="campaign-game"></select></label>
      <label>Build<select id="campaign-build"></select></label>
      <a class="outline" data-speed>Check speed →</a>
    </section>
    <div class="cp-grid">
      <section class="cp-view" aria-label="Phone preview">
        <nav class="cp-stages" aria-label="Campaign steps">${stages.map((v,i)=>`<button type="button" data-step="${i}"><span>${i+1}</span>${v}</button>`).join('')}</nav>
        <div class="cp-frame"></div>
        <p class="cp-credit"></p>
      </section>
      <aside class="cp-aside">
        <section class="panel cp-instructions" aria-live="polite">
          <span class="cp-tag"></span><h2></h2><p data-hint></p>
          <div class="cp-actions"><button class="btn" type="button" data-next></button>
          <a data-page target="_blank" rel="noreferrer">Open full page ↗</a></div>
        </section>
        <section class="panel cp-review">
          <h2>Did the game deliver?</h2>
          <p>Compare the ad with the first playable scene. What changed or took longer than you expected?</p>
          <div class="cp-choices" role="group" aria-label="Match to the ad">
            ${['Matches','Partly','Different'].map(v=>`<button aria-pressed="false">${v}</button>`).join('')}
          </div>
          <a href="#feedback" class="text-link">Write a feedback note →</a>
          <small>Choices stay here until you leave. Save a note to keep the build and your choice in this browser.</small>
        </section>
        <p class="cp-live">Both game screens are real captures. The last step has an optional link to play on 52in1. Normal site activity may count.</p>
        <a class="text-link" data-builds>Compare game builds →</a>
        <a class="text-link" href="#promise">Review the real Grand Torque ad →</a>
      </aside>
    </div>
  </div>`;
  const get=q=>panel.querySelector(q);
  const game=get('#campaign-game'), picker=get('#campaign-build'), box=get('.cp-frame');
  const prompts=()=>{
    const ferry=build.family==='ferry';
    return [
      ['What would you expect?',ferry?'The ad shows a ferry towing a skiff through a flooded market. Tap Play now and see whether the promise carries through.':'The ad shows the Wanderer in Emberhold. Tap Play now and check which game and scene appear next.'],
      ['Is the next tap obvious?','Find Play on the landing page. In this rehearsal it opens a picture of the actual menu, without loading a live game.'],
      ['Can you find the start?',ferry?'Look for Start shift. Which other choices compete with it? Tap the picture for the first playable moment.':'Look for New Game. Is it large enough to spot and tap? Tap the picture to see where the character lands.'],
      ['What can you do now?',ferry?'Find the steering control and the first destination. Can you see how to begin the rescue?':'The Wanderer arrives by the fountain. Can you tell how to move before the first fight?'],
    ];
  };
  const buttons=[...panel.querySelectorAll('.cp-stages button')];
  const choices=[...panel.querySelectorAll('.cp-choices button')];
  function fill(){
    game.value=build.family;
    picker.replaceChildren(...items.filter(b=>b.family===game.value).map(b=>new Option(label(b),b.id)));
    picker.value=build.id;
  }
  function note(){
    const choice=notes.get(build.id);
    for (const b of choices) b.setAttribute('aria-pressed',String(b.textContent===choice));
    feedback(['Mock campaign · '+title(build)+' · '+credit(build),'Screen · '+stages[step],choice && 'Match to ad · '+choice].filter(Boolean).join('\n'));
  }
  function describe(n) {
    step=n;
    const link='campaigns/'+build.id+'/'+files[n];
    const [heading,hint]=prompts()[n];
    get('.cp-tag').textContent='Step '+(n+1)+' of 4 · '+stages[n];
    get('.cp-instructions h2').textContent=heading;
    get('[data-hint]').textContent=hint;
    get('[data-next]').textContent=n===3?'Back to the ad':'Next · '+stages[n+1]+' →';
    get('[data-page]').href=link;
    get('[data-speed]').href='#speed?build='+build.id;
    get('[data-builds]').href='#builds?game='+build.family+'&a='+build.id;
    get('.cp-credit').textContent=title(build)+' · '+credit(build);
    for (const [i,btn] of buttons.entries()) btn.setAttribute('aria-pressed',String(n===i));
    history.replaceState(history.state,'','#campaigns?build='+build.id+'&step='+(n+1));
    note();
    return link;
  }
  function show(n) {
    const frame=document.createElement('iframe');
    const id=build.id;
    const text=()=>title(build)+' · '+credit(build)+' · '+stages[step];
    frame.src=describe(n);
    frame.title=text();
    frame.onload=()=>{
      if (!current() || !frame.isConnected || id!==build.id) return;
      const doc=frame.contentDocument;
      if (doc?.body?.dataset.build!==id) {
        box.textContent='This preview did not load. Check the connection and choose the screen again.';
        return;
      }
      describe(stepFor(frame.contentWindow.location.pathname.split('/').at(-1)));
      frame.title=text();
      frame.contentWindow.scrollTo(0,0);
    };
    box.replaceChildren(frame);
  }
  for (const [name,title] of Object.entries(names)) game.add(new Option(title,name));
  fill();
  game.onchange=()=>{
    historyByGame.set(build.family,build);
    build=historyByGame.get(game.value)||items.find(b=>b.family===game.value);
    fill();show(step);
  };
  picker.onchange=()=>{build=items.find(b=>b.id===picker.value);show(step);};
  for (const [n,b] of buttons.entries()) b.onclick=()=>show(n);
  for (const b of choices) b.onclick=()=>{
    if (notes.get(build.id)===b.textContent) notes.delete(build.id);
    else notes.set(build.id,b.textContent);
    note();
  };
  get('[data-next]').onclick=()=>{
    show((step+1)%files.length);
    if (matchMedia('(max-width:760px)').matches) get('.cp-stages').scrollIntoView({block:'start'});
  };
  show(step);
}
