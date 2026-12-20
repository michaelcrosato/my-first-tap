import { compareAsset, loadingPlan } from './src/asset-cost.js';
import { repeatWindow } from './src/performance.js';
import { mountWaitDemo } from './wait-demo.js';

const time=ms=>Number.isFinite(ms)? (ms/1000).toFixed(2)+' s':'Unknown';
const quantity=n=>n.toLocaleString('en-US',n<1?{maximumSignificantDigits:3}:{maximumFractionDigits:1});
// The extra profiles are distinct from the three draw measurements.
// Only these exact builds were profiled during the first trip.
const audioChecks=new Map([
  ['ferrygorising-floodlineferries-claude-opus-5-5-xhigh-20261216-175136',[223,148,226,66,220]],
  ['ferrygorising-floodlineferries-gpt-6-3-astra-xhigh-20261212-213544',[198,26,30,29,199]],
  ['ferrygorising-floodlineferries-gpt-6-3-astra-low-20261213-101702',null],
]);
function musicCheck(id) {
  const gaps=audioChecks.get(id);
  if (!gaps) return '';
  const labels=['Empty cache','Kept · 2nd','Kept · 3rd','Kept · 4th','Cleared'];
  return `<details class="music-check">
    <summary>What did the music check show?</summary>
    <p>Five extra starts on this build. The middle three kept the music cache. We cleared it before the last start.</p>
    <strong>Longest pause between animation callbacks</strong>
    <ol>${gaps.map((gap,i)=>`<li><span>${labels[i]}</span><i aria-hidden="true" style="width:${gap*100/Math.max(...gaps)}%"></i><b>${gap} ms</b></li>`).join('')}</ol>
    <p>These extra runs recorded CPU activity. They are separate from the frame chart above. The pattern points to work worth testing on a phone.</p>
  </details>`;
}
const ferryIdeas = {
  'Claude Opus 5.5 xhigh':'This version starts preparing a second basin just after the title opens. Try waiting until the player chooses it, or until there is spare time. Reuse fixed town geometry and keep the tow line and collision checks live.',
  'GPT-6.3 Astra persistent':'The game already defers alternate modes. Prepare fixed rooftops and banks once, then add distant decoration in small batches. Keep the ferry, passengers and gates live.',
  'GPT-6.3 Astra xhigh':'Reuse fixed banks and rooftops. Delay distant decoration until the first channel is ready. Keep weather, people, gates and the tow line responsive.',
  'GPT-6.3 Astra ultra':'This build prepares two shore layouts. Try loading just the shore needed for the chosen trip. Prepare fixed scenery ahead of time and keep moving water live.',
  'GPT-6.3 Astra max':'The alternate arena and the town are prepared together. Try building the arena only when selected. Keep steering and the rescue trip ready first.',
  'GPT-6.3 Astra high':'This build prepares layers that start out of sight. Try building only the visible layers first and reuse fixed houses as the ferry rounds the bend.',
  'GPT-6.3 Astra medium':'Try a smaller water grid and lower-resolution shadows on older graphics hardware. Reuse fixed geometry before adding more download weight.',
  'GPT-6.3 Astra low':'This version already reuses city layouts by location. Try a lower detail level for distant scenery. Keep changing water and collisions live.',
  'GPT-6.2 Sol ultra':'This build prepares all five districts before the title. Try finishing the shelter and first trip first. Prepare later districts when the phone is idle.',
  'GPT-6.2 Sol max':'This build already caches scenery by area. Check the cost of the first district and compare a smaller prebuilt mesh against its current cache.',
};
function idea({build,arm}) {
  if (build.family==='ferry') {
    const text=ferryIdeas[build.model+' '+build.effort];
    return [text||'Try prebuilding the static town and keeping steering and moving water live.',
      'The page includes translations for many languages. Load the chosen language and a fallback first. Keep the rest available on demand.'];
  }
  if (build.family==='engine') return build.version ? [
    'Try shipping a table of the default attack ranges. Recompute it only for changed characters. Generate later dungeon layouts when needed, after the first town opens.',
    'The engine can begin opening Emberdeep before the whole file arrives. Check when the first town becomes usable. Keep the landing animation separate from loading.',
  ] : [
    'Foundry already prepares much of the game on demand. Try a small reusable atlas for fixed wall and floor tiles on older phones. Keep moving characters and effects live.',
    'Check the size of New Game before adding more artwork. The animated landing is a separate part of the wait for control.',
  ];
  return [
    'Try prebuilding the static road surface and its texture maps. Keep rain, reflections and mirrors live. Compare the wire size and preparation cost on an older phone.',
    arm==='b'?'Prepare the cockpit and its mirrors first. Test delaying the unused garage and other cameras until after the race opens.':'Prepare the garage and chase camera first. Test warming other camera views later, before the player switches.',
  ];
}

function calculator(container) {
  container.innerHTML=`<summary>Build on the phone or download a prebuilt asset?</summary>
    <p>Try one asset, such as a road texture. These costs are examples. Replace them with timings from your device.</p>
    <div class="asset-presets"><button type="button" data-device="slow" aria-pressed="true">Older phone example</button>
      <button type="button" data-device="fast" aria-pressed="false">Faster phone example</button></div>
    <div class="asset-inputs">
      <label>Extra download (compressed kB)<input type="number" min="0" max="1000000" value="600" step="any" inputmode="decimal" name="kb" required></label>
      <label>Connection (Mb/s)<input type="number" min="0.01" max="100000" value="15" step="any" inputmode="decimal" name="mbps" required></label>
      <label>Build on device (ms)<input type="number" min="0" max="600000" value="1200" step="any" inputmode="decimal" name="build" required></label>
      <label>Unpack and send to GPU (ms)<input type="number" min="0" max="600000" value="180" step="any" inputmode="decimal" name="unpack" required></label>
    </div>
    <label class="asset-request"><input type="checkbox" name="request" checked> Add one extra request (70 ms)</label>
    <div class="asset-result" aria-live="polite"></div>
    <p class="asset-fine">Assumes a cold download with no overlap. Compare only the work this asset replaces. Caching, parallel work and memory pressure can change the result. Check the full wait and the first 15 seconds again.</p>`;
  const fields=Object.fromEntries([...container.querySelectorAll('input')].map(n=>[n.name,n]));
  const buttons=container.querySelectorAll('button');
  const output=container.querySelector('.asset-result');
  function refresh() {
    if (!Object.values(fields).every(el=>el.validity.valid)) {
      output.textContent='Check all four values. The connection must be faster than zero.';
      return;
    }
    const inputs=Object.fromEntries(['build','kb','mbps','unpack'].map(k=>[k,fields[k].valueAsNumber]));
    inputs.latency=fields.request.checked?70:0;
    const {prepared,saving,limitKB,breakEven,transfer}=compareAsset(inputs);
    const headline=Math.abs(saving)<1?'Within 1 ms of a tie':(saving>0?'Prebuilding':'Building on the phone')+' saves '+quantity(Math.abs(saving))+' ms';
    const threshold=breakEven==null?'Unpacking and the request already use the available time.':
      'At '+quantity(inputs.mbps)+' Mb/s, keep the extra download under '+quantity(limitKB)+' kB.'+
      (inputs.kb>0?' With this file, prebuilding is quicker above '+quantity(breakEven)+' Mb/s.':'');
    output.innerHTML=`<strong>${headline}</strong><p>On the phone · ${time(inputs.build)}<br>Prebuilt · ${time(prepared)} (${quantity(transfer)} ms transfer + ${quantity(inputs.latency)} ms request + ${quantity(inputs.unpack)} ms unpack)</p><p>${threshold}</p>`;
  }
  for (const button of buttons) button.onclick=()=>{
    const slow=button.dataset.device==='slow';
    fields.build.value=slow?'1200':'300';
    fields.unpack.value=slow?'180':'100';
    for(const b of buttons) b.setAttribute('aria-pressed',String(b===button));
    refresh();
  };
  container.oninput=e=>{
    if (['build','unpack'].includes(e.target.name)) for(const b of buttons) b.setAttribute('aria-pressed','false');
    refresh();
  };
  refresh();
}

export function mountAdvice(container, selected, preparation) {
  const {build,arm}=selected;
  const sizes=preparation.sizes.find(row=>row.id===build.id);
  const {documentMs,waitMs,stages,known,hint,practice}=loadingPlan(selected,preparation);
  const [first,next]=idea(selected);
  const repeat=build.family==='ferry' && repeatWindow(selected.runs);
  const investigate=audioChecks.has(build.id)
    ? 'In a separate test, the longest pause coincided with preparing and saving music. Try converting the audio in a background worker and saving it when the game is idle. Check the same turn again.'
    : 'Trace first-time music preparation and scene work around the highlighted second. A frame gap alone cannot tell us the cause.';
  const consider=hint || selected.times.control.median>5000 || ['Check','Rough'].includes(selected.rating);
  const complete=known && !selected.times.control.unknown && Number.isFinite(selected.times.control.median);
  const explanation=!known?'Some timing information is missing.':stages?
    'Across '+stages.runs+' separate cold starts, loading finished '+time(stages.ready)+' after Play. The track lighting step took '+time(stages.lighting)+' of that wait. These medians exclude the menu choice and countdown.':
    'The game document loaded in '+time(documentMs)+'. That is one stage of startup. Menu choices and animations can take more time.';
  const loading=!known?'Measure the blocked part of the wait before adding a loading screen.':
    !hint?'Keep the path clear. No extra loading prompt is suggested at five seconds or less.':
    practice?'Keep the existing progress display. If loading still exceeds ten seconds, offer optional steering practice while the game prepares. Stop as soon as it is ready.':
    'Check that the screen is still blocked after five seconds. Only then show the current task and a short control hint. Update the existing loader as work finishes. Skip the extra activity.';
  container.innerHTML=`<section class="panel speed-advice">
    <h2>What to try next</h2>
    <p class="asset-context">${explanation}</p>
    ${repeat?`<p class="asset-context"><b>Check the recurring gap.</b> ${investigate}</p>`:''}
    <div class="asset-columns">
      <div><h3>${consider?'Check the work before play':'Keep startup light'}</h3>
        <p>${consider?first:complete?'This opening met the time target. Recheck it before adding more work to the first scene.':'Check the missing measurements before changing the first scene.'}</p>
        ${consider?`<p>${next}</p>`:''}
      </div>
      <div><h3>${practice?'Give a long wait a purpose':hint?'Show progress during loading':'Avoid an extra wait'}</h3>
        <p>${loading}</p>${hint?'<p>Use real progress. If the end time is uncertain, name the next step. Keep any practice separate from active play.</p>':''}
      </div>
    </div>
    ${sizes?`<p class="asset-fine">Whole game HTML · ${quantity(sizes.bytes/1000)} kB on disk, ${quantity(sizes.gzip/1000)} kB with test gzip. Other files and actual network transfer can differ.</p>`:''}
    ${musicCheck(build.id)}
    <div data-demo></div>
    <details class="asset-cost"></details>
  </section>`;
  calculator(container.querySelector('.asset-cost'));
  if (hint) return mountWaitDemo(container.querySelector('[data-demo]'),{family:build.family,arm,waitMs,documentMs,measured:true,allowPractice:practice});
}
