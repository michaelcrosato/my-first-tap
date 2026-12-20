// An offline view of saved answers. Reading a report never asks a model.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkStudy, imageSize } from './predict.js';
import { mostLikely, privatePath } from './volunteer.js';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const point = p => `(${p.x}, ${p.y})`;
const choice = p => (p.action === 'tap' ? 'Tap ' + point(p) : p.action === 'wait' ? 'Wait' : 'Do nothing') + ' · ' + p.chance + ' of 100';

function answers(study, data) {
  checkStudy(study);
  if (data?.kind !== 'predictions' || data.id !== study.id || !Array.isArray(data.predictions)) {
    throw Error('Use predictions from this study.');
  }
  const isolation = new Map(data.isolation?.map(item => [item.model,item.check]));
  const models = new Set([...isolation.keys(), ...data.predictions.map(p => p.model)]);
  if (!models.size || [...models].some(name => typeof name !== 'string' || !name.trim())) throw Error('Check model names.');
  const screens = new Map(study.screens.map(s => [s.id, new Map()]));
  for (const {screen, model, answer} of data.predictions) {
    const entries = screens.get(screen);
    if (!entries || entries.has(model)) throw Error('Use one answer per model and study picture.');
    entries.set(model, answer);
  }
  // A partial file still has one place for each missing answer.
  return study.screens.flatMap(screen => [...models].map(model => {
    const answer = screens.get(screen.id).get(model);
    const best = mostLikely(answer, screen);
    return {screen, model, check:isolation.get(model) || 'Unknown', best,
      answer:best ? answer : null, tap:best ? 100 - answer.wait - answer.nothing : null};
  }));
}

function note(items) {
  const known = items.filter(item => item.best).length;
  return `Each model guesses what 100 new visitors would do in five seconds. ${known} of ${items.length} answers available · ${items.length - known} unknown.`;
}

export function predictionTable(study, predictions) {
  const items = answers(study, predictions);
  return {
    kind:'predictions', title:'What might someone do first?',
    note:note(items) + ' The top choice is a single tap point, waiting or doing nothing. Points use the original pixels.',
    headers:['Picture', 'Model', 'Tap', 'Wait', 'Do nothing', 'Top choice', 'Expected', 'Possible obstacle'],
    rows:items.map(({screen, model, answer, best, tap}) => [screen.id, model, ...(
      answer ? [tap, answer.wait, answer.nothing, choice(best), answer.expected, answer.obstacle] : Array(6).fill('Unknown')
    )]),
  };
}

const style = readFileSync(new URL('./report.css',import.meta.url),'utf8') + `
nav,.models{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
nav{margin-top:18px}
a{color:var(--accent);font-weight:650;text-underline-offset:4px}
nav a,.models>label{font-weight:650;border:1px solid var(--rule);border-radius:8px;padding:9px 14px;text-decoration:none;background:white;cursor:pointer}
nav a:hover,.models>label:hover{border-color:var(--accent)}
h2 a{order:1;letter-spacing:0;text-transform:none}
section{scroll-margin-top:12px}
.models{position:relative}
.predictor{font-size:14px;color:var(--muted)}
@media(max-width:720px){.predictor{flex-basis:100%}}
.models>input{position:absolute;opacity:0;width:1px;height:1px}
.models>input:focus-visible+label{outline:3px solid #2572cd;outline-offset:2px}
.models>input:checked+label{background:var(--accent);color:white;border-color:var(--accent)}
.models>label{max-width:100%}
.models .hide{margin-left:auto;font-size:14px;display:flex;align-items:center;gap:6px;border:none}
.hide input{width:18px;height:18px;margin:0;accent-color:var(--accent)}
.models:has(.hide input:checked) .photo .mark,.guess{display:none}
.panel{display:grid;flex:0 0 100%;min-width:0;margin-top:10px;grid-template-columns:minmax(0,38%) minmax(0,1fr);align-items:start;gap:var(--pad)}
figure{margin:0}
.photo{position:relative}
img{display:block;width:100%;height:auto;box-shadow:0 0 0 1px var(--rule)}
figcaption{color:var(--muted);font-size:14px;margin-top:8px}
.mark{display:inline-grid;place-items:center;min-width:23px;height:23px;border-radius:50%;background:var(--accent);color:white;font:bold 13px system-ui}
.models li .pin{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.pin input{accent-color:var(--accent);width:20px;height:20px;margin:0}
.pin input:not(:checked)+.mark{background:#607572}
.photo .mark{position:absolute;cursor:pointer;transform:translate(-50%,-50%);box-shadow:0 0 0 2px white,0 0 0 3px #0009}
.totals{display:grid;grid-template-columns:repeat(3,1fr);background:var(--soft);padding:14px;border-radius:10px;gap:8px}
.totals b{display:block;font-size:28px;line-height:1.15}
.totals span{font-size:14px}
.panel p{margin:12px 0 0}
.panel p b{display:block;color:var(--ink)}
ul{padding:0;margin:10px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:6px 18px}
li{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--muted);border-bottom:1px solid var(--rule);padding-bottom:6px}
li b{margin-left:auto;color:var(--ink)}
@media(max-width:720px){nav a{font-size:14px;padding:9px}.panel{grid-template-columns:minmax(0,1fr);gap:16px}.models>label{font-size:14px;padding:10px}figure{width:100%;max-width:400px;margin:auto}}
`;

function detail({answer, tap, check, best}, index, model) {
  if (!answer) return '<p><b>Unknown</b>No valid answer for this picture.</p>';
  const items = answer.taps.map((p,i) =>
    `<li><label class="pin"><input id="pin-${index}-${model}-${i}" type="checkbox" checked aria-label="Show marker ${i+1}"><span class="mark">${i+1}</span></label>${point(p)}<b>${p.chance} of 100</b></li>`);
  return `<div class="totals"><span>Tap<b>${tap}</b></span><span>Wait<b>${answer.wait}</b></span>
    <span>Do nothing<b>${answer.nothing}</b></span></div>
    <p><b>Most likely single choice</b>${choice(best)}</p>
    ${items.length ? '<ul>' + items.join('') + '</ul>' : ''}
    <p><b>What might get in the way</b>${escape(answer.obstacle)}</p>
    <p><b>What someone might expect</b>${escape(answer.expected)}</p>
    ${index===0 ? `<p><b>What came next?</b>The model saw only the ad for this question. <a href="#picture-1">Compare it with the next picture.</a></p>
      <details><summary>Model’s comment about the ad</summary><p>${escape(answer.matches)}</p></details>`
      : `<p><b>Does this picture match?</b>${escape(answer.matches)}</p>`}
    <p><b>What’s uncertain</b>${escape(answer.unsure)}</p>
    <p>Confidence ${answer.confidence} of 100 · Isolation ${escape(check)}</p>`;
}

function picture(screen, index, entries, dir) {
  const image = readFileSync(resolve(dir,screen.file));
  const {width,height} = imageSize(image);
  if (width !== screen.width || height !== screen.height) throw Error('Check the original picture dimensions.');
  const src = 'data:image/' + (image[0] === 255 ? 'jpeg' : 'png') + ';base64,' + image.toString('base64');
  const choices = entries.map((item,i) => {
    const id = 'choice-' + index + '-' + i;
    return `<input type="radio" name="screen-${index}" class="model-${i}" id="${id}"${i ? '' : ' checked'}>
      <label for="${id}">${escape(item.model)}</label>`;
  });
  const layers = render => entries.map((item,i) => `<div class="guess view-${i}">${render(item,index,i)}</div>`).join('');
  const markers = (item,screenIndex,model) => item.answer?.taps.map(({x,y},n) =>
    `<label class="mark" for="pin-${screenIndex}-${model}-${n}" aria-hidden="true" style="left:${100*x/width}%;top:${100*y/height}%">${n+1}</label>`).join('') || '';
  return `<section id="picture-${index}"><h2>${index+1} · ${escape(screen.id)}<a href="#top">All pictures</a></h2>
    <article class="models"><b class="predictor">Prediction by</b>${choices.join('')}
      <label class="hide"><input type="checkbox">Hide markers</label>
      <div class="panel"><figure><div class="photo"><img alt="Picture ${index+1}" src="${src}" width="${width}" height="${height}">
        ${layers(markers)}</div>
        <figcaption>${width} × ${height} pixels · ${screen.elapsed===0 ? "Shown as it first appears" : "Already visible for "+screen.elapsed+" s"}</figcaption></figure>
        <div>${layers(detail)}</div></div>
    </article></section>`;
}

export function gallery(study, predictions, dir) {
  const items = answers(study, predictions);
  const title = escape(study.title || study.id);
  // Radio buttons swap the markers and text together. Embed each picture only once.
  const switches = items.filter(item => item.screen === study.screens[0]).map((_,i) =>
    `.model-${i}:checked ~ .panel .view-${i}{display:block}`).join('');
  const links = study.screens.map((s,i) => `<a href="#picture-${i}">${i+1} · ${escape(s.id)}</a>`);
  const words = study.screens[0].words;
  // A point must stay on the original pixel. Let people uncover one
  // label at a time and restore it from the list, including offline.
  const pins = study.screens.map((s,j)=>items.filter(item=>item.screen===s).map((item,i)=>
    (item.answer?.taps || []).map((_,n)=>{
      const id = 'pin-'+j+'-'+i+'-'+n;
      return `#picture-${j}:has(#${id}:not(:checked)) .photo [for="${id}"]{display:none}`;
    }).join('')).join('')).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
    <title>${title} · Predictions · First Tap</title><style>${style}${switches}${pins}</style></head>
    <body><main id="top"><header><div class="brand"><i aria-hidden="true"></i>First Tap · Private predictions</div>
      <h1>${title}</h1><p>${escape(study.task)}</p>
      ${words ? '<p><b>Ad</b> · ' + escape(words) + '</p>' : ''}</header>
    <aside>${note(items)} Switch the predictor to see its guesses on the same picture. Tap a marker to hide it. Use its checkbox to show it again. Coordinates are in pixels from the top left.</aside>
    <nav aria-label="Pictures">${links.join('')}</nav>
    ${study.screens.map((s,i) => picture(s,i,items.filter(item => item.screen === s),dir)).join('')}
    <footer>These are predictions. Check them with volunteers before drawing conclusions.</footer>
    </main></body></html>`;
}

export async function predictionReport(args) {
  const path = {type:'string'};
  const {positionals,values} = parseArgs({args,allowPositionals:true,options:{answers:path,out:path}});
  if (positionals.length !== 1) throw Error('Use predictions private/study.json [--answers FILE] [--out FILE.html].');
  const [name] = positionals, dir = dirname(resolve(name));
  const out = privatePath(resolve(values.out || join(dir,'predictions.html')));
  if (!out.endsWith('.html')) throw Error('Use an HTML file for the private report.');
  const html = gallery(json(name),json(values.answers || join(dir,'predictions.json')),dir);
  mkdirSync(dirname(out),{recursive:true,mode:0o700});
  writeFileSync(out,html,{mode:0o600});
  console.log('Saved ' + out);
}
