/** Compare adjacent pictures, from an invitation through the first real input.
 * Everything lives in the generated HTML. Photos are embedded once per file.
 * A review stays in memory until its author exports the JSON. */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const verdicts = ['kept', 'partly kept', 'broken'];
const choices = ['none', 'test', 'lead', 'owner'];
const defaults = ['Invitation', 'Page', 'Loading', 'First play'];
const nonempty = s => typeof s === 'string' && s.trim().length > 0;

export function review(input) {
  const audit = structuredClone(input);
  if (!Array.isArray(audit?.routes) || !audit.routes.length) throw Error('Add at least one route.');
  const ids = new Set();
  audit.title ??= 'The promise at first play';
  if (!nonempty(audit.title)) throw Error('Give the review a title.');
  for (const r of audit.routes) {
    if (!nonempty(r?.id) || ids.has(r.id)) throw Error('Give each route a unique id.');
    ids.add(r.id);
    r.title ??= r.id;
    for (const field of ['title','words','url','channel','source','notes','next']) {
      r[field] ??= '';
      if (typeof r[field] !== 'string') throw Error('Use text for ' + field + '.');
    }
    if (!Array.isArray(r.pictures) || r.pictures.length < 4) {
      throw Error('Use at least four pictures, from invitation to first play.');
    }
    r.pictures.forEach((p, i) => {
      if (!nonempty(p?.file) || (p.alternateFile != null && !nonempty(p.alternateFile))) throw Error('Each picture needs a file.');
      p.label ??= r.pictures.length === 4 ? defaults[i] : 'Step ' + (i + 1);
      if (!nonempty(p.label)) throw Error('Name the step shown in each picture.');
    });
    r.disposition ??= 'none';
    if (!choices.includes(r.disposition)) throw Error('Choose none, test, lead or owner.');
    r.handovers ??= Array.from({ length:r.pictures.length - 1 }, () => ({}));
    if (!Array.isArray(r.handovers) || r.handovers.length !== r.pictures.length - 1) throw Error('Give each adjacent pair one handover.');
    for (const h of r.handovers) {
      if (!h || typeof h !== 'object' || Array.isArray(h)) throw Error('Provide a verdict and reason, or an empty object.');
      h.verdict ??= '';
      h.why ??= '';
      if (typeof h.why !== 'string' || (h.verdict !== '' && !verdicts.includes(h.verdict))) throw Error('Use kept, partly kept or broken and explain why.');
    }
  }
  return audit;
}

function embed(base, file) {
  if (isAbsolute(file) || /[:\\]/.test(file)) throw Error('Pictures must be local files beside the review or in its folders.');
  const real = realpathSync(resolve(base, file));
  const name = relative(base, real);
  if (name === '..' || name.startsWith('..' + sep) || isAbsolute(name)) throw Error('Keep the pictures inside the review folder.');
  const bytes = readFileSync(real);
  const mime = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png'
    : bytes.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpeg'
    : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' ? 'webp' : null;
  if (!mime) throw Error('Use PNG, JPEG or WebP for ' + file + '.');
  return 'data:image/' + mime + ';base64,' + bytes.toString('base64');
}

// Register a native leave warning only while the decisions differ from
// the last export. The separate photo payload never enters this snapshot.
export function reviewGuard(audit, target) {
  let saved = JSON.stringify(audit), dirty = false;
  const warn = event => {
    event.preventDefault();
    event.returnValue = true;
  };
  return (exported = false) => {
    const current = JSON.stringify(audit);
    if (exported) saved = current;
    if (dirty !== (current !== saved)) {
      dirty = current !== saved;
      if (dirty) target.addEventListener('beforeunload',warn);
      else target.removeEventListener('beforeunload',warn);
    }
    return dirty;
  };
}

// Keep this viewer and its guard self-contained. Never turn copy, source
// URLs, file names or the reviewer’s words into markup or navigation targets.
function viewer(guard) {
  const el = id => document.getElementById(id);
  const { audit, photos } = JSON.parse(el('data').textContent);
  const { routes } = audit;
  const changed = guard(audit,window);
  function reminder(exported = false) {
    const dirty = changed(exported);
    document.body.toggleAttribute('data-unsaved',dirty);
    const line = dirty ? 'Unsaved changes. Choose Export JSON before leaving.'
      : exported ? 'Export requested. Check that review.json downloaded before leaving.'
      : 'Notes are not saved. Export JSON before leaving.';
    for (const notice of document.querySelectorAll('.export-note')) {
      if (notice.textContent !== line) notice.textContent = line;
    }
  }
  const controls = (id, fn) => el(id).onclick = fn;
  const text = (id, t) => el(id).textContent = t;
  const button = (title, action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = title;
    b.onclick = action;
    return b;
  };
  const image = (file, label) => {
    const img = new Image();
    img.src = photos[file];
    img.alt = label;
    return img;
  };
  const broken = r => r.handovers.some(h => h.verdict === 'broken');
  const incomplete = h => !h.verdict || !h.why.trim();
  const unfinished = r => r.handovers.some(incomplete) || (broken(r) && (r.disposition === 'none' || !r.next.trim()));
  const labels = {test:'Experiment',lead:'Next idea',owner:'For the owner',none:'Next step'};
  let index, pair, route;
  const variants = new Set();
  const file = p => variants.has(p) ? p.alternateFile : p.file;
  function enlarge(p) {
    const photo = image(file(p), p.label);
    el('large').replaceChildren(photo);
    text('caption',p.label);
    el('zoom').showModal();
  }
  function updateStatus() {
    const flagged = routes.filter(broken).length;
    const remaining = routes.filter(unfinished).length;
    text('totals', flagged + ' broken · ' + remaining + ' to review');
    text('status', broken(route) ? 'Broken promise' : unfinished(route) ? 'To review'
      : route.handovers.some(h=>h.verdict === 'partly kept') ? 'Partly kept' : 'Kept');
    el('status').dataset.state = broken(route) ? 'broken' : unfinished(route) ? '' : 'kept';
    el('nextBreak').disabled = !flagged;
    const missing = broken(route) && (!route.next.trim() || route.disposition === 'none');
    text('plan',missing ? 'Choose what to do about this break.' : labels[route.disposition]);
    text('decision',route.next || 'Write down the next step below.');
    el('summary').hidden = !broken(route) && !route.next;
    el('summary').classList.toggle('alert',broken(route));
    el('route').options[index].text = option(route);
    const h = route.handovers[pair];
    text('hint',incomplete(h) ? 'Choose a verdict and add one reason.' : 'Reviewed');
  }
  function option(r) {
    return [r.channel, r.title, broken(r) ? 'Broken' : unfinished(r) ? 'To review' : ''].filter(Boolean).join(' · ');
  }
  function tabs() {
    route.handovers.forEach(({verdict},i) => {
      const b = el('steps').children[i];
      b.dataset.state = verdict;
      b.textContent = (i+1) + ' → ' + (i+2) + '   ' + (verdict || 'Review');
      b.setAttribute('aria-current', String(i === pair));
    });
  }
  function inspect(i) {
    pair = i;
    const h = route.handovers[i];
    const pictures = route.pictures.slice(i,i+2);
    el('pair').replaceChildren(...pictures.map(p => {
      const b = button(p.label,()=>enlarge(p));
      b.title = 'Enlarge ' + p.label;
      b.prepend(image(file(p),''));
      return b;
    }));
    el('strip').replaceChildren(...route.pictures.map((p,k) => {
      const b = button((k+1) + ' · ' + p.label, () => inspect(Math.max(0,k-1)));
      b.prepend(image(file(p),''));
      b.classList.toggle('selected',pictures.includes(p));
      return b;
    }));
    const alt = route.pictures.find(p=>p.alternateFile);
    el('alternate').hidden = !alt;
    if (alt) text('alternate', variants.has(alt) ? 'Showing B · See A' : 'Showing A · See B');
    text('handover', pictures[0].label + ' → ' + pictures[1].label);
    for (const radio of document.querySelectorAll('[name=verdict]')) radio.checked = h.verdict === radio.value;
    el('reason').value = h.why;
    tabs();
    updateStatus();
  }
  function show(k) {
    index = (k + routes.length) % routes.length;
    route = routes[index];
    text('position', 'Path ' + (index+1) + ' of ' + routes.length);
    el('route').selectedIndex = index;
    text('title',route.title);
    text('channel',route.channel || 'First play');
    text('words',route.words);
    text('source',route.source);
    text('url',route.url);
    text('notes',route.notes);
    el('info').hidden = !route.source && !route.url && !route.notes;
    el('info').open = false;
    el('choice').value = route.disposition;
    el('next').value = route.next;
    el('steps').replaceChildren(...route.handovers.map((_,i)=>button('',()=>inspect(i))));
    const brokenPair = route.handovers.findIndex(h=>h.verdict==='broken');
    inspect(brokenPair < 0 ? Math.max(0,route.handovers.findIndex(incomplete)) : brokenPair);
    for (const id of ['steps','strip']) {
      const box = el(id), current = box.children[pair];
      box.scrollLeft = current.offsetLeft - box.offsetLeft - 12;
    }
  }
  document.title = audit.title + ' · First Tap';
  text('review',audit.title);
  for (const r of routes) el('route').add(new Option(option(r)));
  el('route').onchange = e=>show(e.target.selectedIndex);
  controls('prev',()=>show(index-1));
  controls('forward',()=>show(index+1));
  controls('nextBreak',()=>{
    for (let n=1;n<=routes.length;n++) if (broken(routes[(index+n)%routes.length])) return show(index+n);
  });
  controls('alternate',()=>{
    for (const p of route.pictures) if (p.alternateFile) {
      if (variants.has(p)) variants.delete(p);
      else variants.add(p);
    }
    inspect(pair);
  });
  controls('close',()=>el('zoom').close());
  function edit(field,value) {
    if (field === 'verdict' || field === 'why') route.handovers[pair][field]=value;
    else route[field]=value;
    reminder();
    tabs();
    updateStatus();
  }
  el('verdicts').onchange = e=>edit('verdict',e.target.value);
  el('reason').oninput = e=>edit('why',e.target.value);
  el('next').oninput = e=>edit('next',e.target.value);
  el('choice').onchange = e=>edit('disposition',e.target.value);
  controls('export',()=>{
    // Firefox treats a download from the review iframe as a frame
    // navigation. Use its same-origin host document when available.
    const host = window.frameElement?.ownerDocument ?? document;
    const a = host.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(audit,null,2)+'\n'], {type:'application/json'}));
    a.download = 'review.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    reminder(true);
  });
  reminder();
  show(0);
}

const styles = `
:root{--ink:#132e33;--muted:#476368;--green:#006b59;--soft:#e1f4ed;--rule:#d1deda;--paper:#f4f6f3;--red:#952f23;--pink:#ffebe4}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.42 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:1250px;margin:auto;padding:20px clamp(14px,3vw,36px)}
header,nav,.line,.actions,.brand{display:flex;align-items:center;gap:12px}
header,.line{justify-content:space-between}
header{border-bottom:1px solid var(--rule);padding-bottom:12px;flex-wrap:wrap}
.export-note{display:block;font-size:14px;color:var(--muted);line-height:1.35}
#save{flex-basis:100%;order:6;text-align:right}
[data-unsaved] .export-note{color:#854900;font-weight:650}
.brand{font-size:19px;font-weight:780;letter-spacing:-.04em;white-space:nowrap}
.brand:before{content:'';border-radius:50%;border:3px solid var(--green);width:24px;height:24px;box-shadow:inset 0 0 0 4px var(--paper);background:var(--green)}
#review{flex:1;color:var(--muted);font-size:15px}
h1,h2,p{margin:0}
h1{font-size:clamp(29px,3.2vw,44px);line-height:1.08;letter-spacing:-.045em;margin:3px 0 8px}
h2,legend{font-size:19px;line-height:1.3;letter-spacing:-.02em;font-weight:720}
small,details,p{color:var(--muted)}
small,.badge,summary{font-size:14px}
#channel,#position{color:var(--green);font-size:13px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}
#position{white-space:nowrap}
button,select,textarea{font:inherit;color:inherit;max-width:100%;min-width:0;border:1px solid var(--rule);border-radius:10px;background:#fff;padding:9px 13px}
button,select,summary{cursor:pointer}
button,select{font-size:15px;font-weight:650;min-height:42px}
button:hover,select:hover{border-color:var(--green)}
:focus-visible{outline:3px solid #377fcc;outline-offset:3px}
button:disabled{opacity:.5;cursor:auto}
#export{background:var(--green);border:0;color:white}
#totals{font-size:14px}
nav{margin:16px 0 22px}
#route{flex:1;text-overflow:ellipsis;overflow:hidden}
#prev,#forward{font-size:20px;line-height:1}
.badge{border-radius:20px;padding:4px 10px;background:#e7ebe8;font-weight:700}
[data-state=broken]{color:var(--red);background:var(--pink)}
[data-state=kept]{color:var(--green);background:var(--soft)}
[data-state="partly kept"]{color:#714a04;background:#fff2d5}
#words{max-width:94ch}
summary{color:var(--green);font-weight:650}
details{margin:8px 0;font-size:15px}
details p{margin:7px 0}
#summary{margin:12px 0;padding:10px 16px;background:var(--soft);border-left:4px solid var(--green);font-size:15px}
#summary.alert{background:var(--pink);border-color:var(--red)}
#plan{display:block;text-transform:uppercase;letter-spacing:.07em;color:var(--green);font-size:12px;margin-bottom:3px}#summary.alert #plan{color:var(--red)}
#strip,#steps{display:flex;gap:9px;padding:6px 4px;margin:0 -4px;overflow:auto}
#strip button{flex:1 0 130px;display:flex;flex-direction:column;align-items:center;padding:0 0 7px;overflow:hidden;font-size:13px;gap:6px}
#strip img{width:100%;height:clamp(124px,13vw,176px);object-fit:contain;background:#16272c}
#strip .selected{box-shadow:0 0 0 2px var(--green);background:var(--soft)}
#steps button{flex:1 0 auto;white-space:pre;font-size:14px}
#steps [aria-current=true]{border-color:currentColor;box-shadow:0 0 0 1px currentColor}
.actions{margin-top:17px;justify-content:space-between}
.panel{border:1px solid var(--rule);border-radius:16px;background:white;padding:clamp(12px,2vw,22px);margin-top:14px;min-width:0}
#check{display:grid;grid-template-columns:1.25fr 1fr;gap:22px}
#pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#pair button{padding:0 0 9px;cursor:zoom-in;align-self:start;overflow:hidden}
#pair img{background:#132329;display:block;width:100%;height:clamp(240px,36vw,465px);object-fit:contain;margin-bottom:8px}
#check small{display:block;margin-top:6px}
fieldset{min-width:0;padding:0;border:0;margin:0}
#verdicts{display:flex;gap:6px;margin:12px 0;flex-wrap:wrap}
#verdicts label{cursor:pointer;display:flex;align-items:center;gap:4px;border-radius:9px;padding:7px 9px;font-weight:650;font-size:15px;border:1px solid var(--rule)}
#verdicts label:has(:checked){border-color:currentColor;box-shadow:0 0 0 1px currentColor}
#verdicts input{margin:0 4px 0 0;accent-color:currentColor}
textarea{display:block;width:100%;margin-top:6px;resize:vertical;line-height:1.45}
ul{margin:10px 0 0;padding-left:19px;font-size:15px}
li{margin-bottom:4px}
footer{margin-top:8px}
dialog{border:none;border-radius:12px;max-width:96vw;padding:12px;background:white}
dialog::backdrop{background:#071c20dd}
#large img{display:block;max-width:100%;max-height:78vh;margin:12px auto 0;object-fit:contain}
@media(max-width:820px){
 #check{grid-template-columns:1fr;gap:16px}
 #pair img{height:clamp(220px,80vw,400px)}
 header,nav{flex-wrap:wrap;gap:8px}
 #review{order:5;flex-basis:100%}
 #route{order:5;flex-basis:100%}
 #position{flex:1}
 #totals{display:none}
 #save{text-align:left}
 #strip button{flex-basis:111px}
 #strip img{height:116px}
 #steps button{font-size:13px}
 #words,#summary{font-size:14px}
 #nextBreak{font-size:13px}
 #pair button{font-size:14px}
}
@media(max-width:450px){
 #strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
 #strip button{font-size:12px}
 #strip img{height:90px}
 #strip:has(>button:nth-child(4):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
 #steps{flex-wrap:wrap}
 .actions{align-items:start;flex-wrap:wrap}
}
`;

export function gallery(input, folder) {
  const audit = review(input);
  const photos = Object.create(null);
  const base = realpathSync(folder);
  for (const r of audit.routes) for (const p of r.pictures) {
    for (const file of [p.file,p.alternateFile]) if (file) photos[file] ??= embed(base,file);
  }
  const data = JSON.stringify({audit, photos}).replaceAll('<','\\u003c');
  const script = ('(' + viewer + ')(' + reviewGuard + ')').replaceAll('\r\n','\n');
  const digest = createHash('sha256').update(script).digest('base64');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-${digest}'; base-uri 'none'; form-action 'none'">
  <meta name="robots" content="noindex"><title>First Tap · Promise check</title><style>${styles}</style></head>
  <body><main>
  <header><div class="brand">First Tap</div><span id="review"></span><span id="totals"></span><button id="export" aria-describedby="save">Export JSON ↓</button>
  <small id="save" class="export-note" role="status">Notes are not saved. Export JSON before leaving.</small></header>
  <nav aria-label="Paths"><span id="position"></span><button id="prev" aria-label="Previous path">←</button>
  <select id="route" aria-label="Choose a path"></select><button id="forward" aria-label="Next path">→</button>
  <button id="nextBreak">Next break</button></nav>
  <div class="line"><span id="channel"></span><span class="badge" id="status"></span></div>
  <h1 id="title"></h1><p id="words"></p>
  <details id="info"><summary>Source, destination and limits</summary><p id="source"></p><p id="url"></p><p id="notes"></p></details>
  <div id="summary"><b id="plan"></b><span id="decision"></span></div>
  <div id="strip" aria-label="From invitation to first play"></div>
  <div class="actions"><h2>Check each handover</h2><button id="alternate" hidden></button></div>
  <div id="steps" aria-label="Pick two neighboring pictures"></div>
  <section class="panel" id="check">
    <div><div id="pair"></div><small>Select a picture to enlarge it.</small></div>
    <div><fieldset><legend id="handover"></legend>
      <div id="verdicts">${verdicts.map(v=>`<label data-state="${v}"><input type="radio" name="verdict" value="${v}">${v[0].toUpperCase()+v.slice(1)}</label>`).join('')}</div>
    </fieldset>
    <label>Why?<textarea rows="3" id="reason" aria-describedby="hint reminder" placeholder="Give one reason you can see."></textarea></label>
    <small id="hint"></small><small id="reminder" class="export-note"></small>
    <details open><summary>What to check</summary><ul>
      <li>Is it the same game and build?</li>
      <li>Do you start in the scene you saw, or have to find it?</li>
      <li>Does the game look like this on a phone?</li>
      <li>Do the words, price, wait and controls hold up in your language?</li>
      <li>Is the maker the person or AI named earlier?</li>
      <li>Does the next tap go where it says?</li>
    </ul></details></div>
  </section>
  <section class="panel"><div class="line"><h2>What comes next?</h2>
  <select id="choice" aria-label="What comes next"><option value="none">No action</option><option value="test">Test</option>
  <option value="lead">Next idea</option><option value="owner">For the owner</option></select></div>
  <textarea rows="3" id="next" aria-label="Next step" aria-describedby="next-reminder" placeholder="Which change is worth trying?"></textarea></section>
  <footer><small id="next-reminder" class="export-note"></small></footer>
  <dialog id="zoom"><div class="line"><strong id="caption"></strong><button id="close">Close</button></div><div id="large"></div></dialog>
  </main><script type="application/json" id="data">${data}</script><script>${script}</script></body></html>`;
}

export async function promise(args) {
  const { values,positionals } = parseArgs({ args, allowPositionals:true, options:{out:{type:'string'}} });
  if (positionals.length !== 1) throw Error('Use promise REVIEW.json [--out review.html].');
  const file = resolve(positionals[0]);
  const output = resolve(values.out ?? resolve(dirname(file),'promise.html'));
  if (!/\.html?$/i.test(output) || file === output) throw Error('Write the gallery to a separate HTML file.');
  const html = gallery(JSON.parse(readFileSync(file,'utf8')),dirname(file));
  mkdirSync(dirname(output),{recursive:true,mode:0o700});
  writeFileSync(output, html,{mode:0o600});
  console.log('Saved ' + output);
}
