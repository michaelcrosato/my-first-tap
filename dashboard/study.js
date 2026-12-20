// Rebuild from the six public test pictures and two saved model answers.
// Never read a response file, a campaign account or the live arcade.
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gallery as promiseGallery } from '../src/promise.js';
import { gallery as predictionGallery } from '../src/prediction-report.js';
import { scoring } from '../src/volunteer-score.js';
import { volunteerTables } from '../src/volunteer.js';
import { report } from '../src/report.js';
import { score, localReview } from './score.js';

const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
const forecasts = JSON.parse(read('data/predictions.json'));
const rules = scoring();
const control = (label,x,y,width,height) => ({label,x,y,width,height});
const phone = {width:412,height:839};
const scoringKey = { id:'rain-1', screens:[
  {id:'ad',label:'Ad',width:1080,height:1080},
  {id:'landing',label:'Landing page',...phone,target:control('Play Grand Torque free',18,590,376,63)},
  {id:'boot',label:'Loading',...phone},
  {id:'loaded',label:'Garage',...phone,target:control('Drive',21,461,370,51)},
  {id:'countdown',label:'Countdown',...phone},
  {id:'control',label:'First control',...phone,target:control('Steer',12,697,182,117)},
] };

export function scoreVolunteer(code) {
  return score(code,scoringKey,forecasts,rules);
}

function extract(dir) {
  const data = read('../docs/try/index.html').split('id="study">')[1]?.split('</script>')[0];
  const {id,task,screens,words,credit} = JSON.parse(data);
  if (id !== scoringKey.id || screens.length !== scoringKey.screens.length) throw Error('Check the published study version.');
  const pictures = screens.map(({src,width,height,elapsed},i) => {
    const meta = scoringKey.screens[i];
    if (width !== meta.width || height !== meta.height) throw Error('Check the dimensions for ' + meta.label);
    const file = meta.id + (src.startsWith('data:image/jpeg;') ? '.jpg' : '.png');
    writeFileSync(join(dir,file),Buffer.from(src.split(',')[1],'base64'),{mode:0o600});
    return { ...meta,file,elapsed,...(i === 0 ? {words} : {}) };
  });
  return { id, title:'Grand Torque · First choices', task, credit, screens:pictures };
}

function promisePage(study,dir) {
  const route = {
    id:'rain', channel:'Grand Torque · Phone', title:'Pit now or stay out?', words:study.screens[0].words.replace(/^Pit now or stay out\?\s*/,''),
    source:study.credit,
    notes:'These are the six pictures in the volunteer test. The ad shows rain partway through the film. The original game lets you set up a wet race in Club. These pictures cannot tell us why anyone left.',
    pictures:study.screens.map(({label,file})=>({label,file})),
    handovers:[
      {verdict:'kept',why:'The cockpit, rain and question about tyres match the ad.'},
      {verdict:'kept',why:'Play opens the named build and shows progress while the road loads.'},
      {verdict:'partly kept',why:'The garage asks for another choice and gives no hint which one leads to the rain.'},
      {verdict:'broken',why:'Drive opens on a dry grid outside the car, with no Pit button.'},
      {verdict:'kept',why:'The same cars and track stay in view, and the game tells the driver to touch Steer.'},
    ],
    disposition:'test',
    next:'Try opening the first race directly in a wet cockpit with a Pit button. Compare how many new visitors reach 15 seconds of active play.',
  };
  return promiseGallery({title:'A promise from ad to first drive',routes:[route]},dir)
    .replace('</style>', 'nav[aria-label=Paths]{display:none}header{margin-bottom:18px}</style>');
}

function answers(study) {
  const predictions = [];
  for (const [model,guesses] of Object.entries(forecasts)) {
    study.screens.forEach((screen,i)=>{
      if (!rules.checkAnswer(guesses[i],screen)) throw Error('Check the saved prediction for ' + screen.label);
      predictions.push({model,screen:screen.id,answer:guesses[i]});
    });
  }
  return {id:study.id,kind:'predictions',predictions};
}

// A made-up response demonstrates the comparison. No consenting person's
// answers are needed for the example or added to it on import.
function example(study) {
  const choose = (action,ms,x,y) => ({action,ms,words:['','',''],...(action === 'tap' ? {x,y} : {})});
  return { id:study.id,kind:'volunteers',consent:true,date:'2026-01-01',familiar:'no',match:'partly',quote:false,
    answers:[choose('tap',1200,535,480),choose('tap',860,210,608),choose('wait',1500),
      choose('tap',920,148,485),choose('nothing',5000),choose('tap',2100,205,189)] };
}

function volunteers(study, predictions) {
  const built = volunteerTables(study,predictions,[example(study)]);
  const tables = built.slice(1,3).map(t=>({...t,title:'Made-up example · ' + t.title,
    note:'One fictional response. ' + t.note}));
  const html = report({
    title:'Do the predictions match?',
    subtitle:'Compare a volunteer’s first choice on each picture with two model predictions. This is a screen test. It measures no gameplay.',
    tables,
  });
  const data = JSON.stringify({study:scoringKey, forecasts}).replaceAll('<','\\u003c');
  const script = ('(' + localReview + ')(' + score + ',(' + scoring + ')());').replaceAll('\\r\\n','\\n');
  const hash = createHash('sha256').update(script).digest('base64');
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">`;
  const prompt = `<article><h3>Check one code on this device</h3>
    <p>Paste a code shared with permission. This page scores it in your browser and never sends or saves it.</p>
    <label for="code">Volunteer code</label>
    <textarea id="code" placeholder="FT1.…" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="150000" rows="2"></textarea>
    <button id="compare">Score this code</button> <button id="clear">Clear</button>
    <p id="message" role="status"></p></article>
    <details><summary>How a match works</summary><p>Use the most likely single action. Two taps match on the same marked control or, elsewhere, within 5% of the shorter side of the picture. Waiting differs from doing nothing. Only someone new to the game counts.</p></details>
    <div id="output"></div><div id="example">
    <aside><b>Made-up example</b> The actions below are fictional. No volunteer or player records are included.</aside>`;
  const style = `<style>
    label,button,summary{font-weight:650}button,textarea{font:inherit;border:1px solid var(--rule);border-radius:9px;padding:10px 14px;background:white;color:var(--ink)}
    label{display:block;margin-top:14px}textarea{display:block;width:100%;margin:6px 0 14px;resize:vertical}
    button,summary{cursor:pointer;font-weight:650}summary{color:var(--accent)}
    #compare{background:var(--accent);color:white;border-color:var(--accent)}
    details{margin:0 0 16px}#message{color:var(--accent)}#message:empty{display:none}
    #output table{min-width:310px}#output article{margin-top:16px}
  </style>`;
  return html.replace('</head>',csp+style+'</head>').replace('</header>','</header>'+prompt)
    .replace('<footer>', '</div><footer>').replace('</body>',()=>`<script id="scores" type="application/json">${data}</script><script>${script}</script></body>`);
}

export function buildStudyPages() {
  const dir = mkdtempSync(join(tmpdir(),'first-tap-review-'));
  try {
    const study = extract(dir), predictions = answers(study);
    const page = predictionGallery(study,predictions,dir)
      .replace('Private predictions','Model predictions')
      .replaceAll(' · Isolation Unknown','')
      .replace('<aside>','<aside><b>Predictions only.</b> No player or volunteer results are shown. ');
    return {
      '/review/promise':promisePage(study,dir),
      '/review/predictions':page,
      '/review/volunteers':volunteers(study,predictions),
    };
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
