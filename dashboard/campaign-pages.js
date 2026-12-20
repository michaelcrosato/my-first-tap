// Static practice pages. The pictures always belong to this edition.
// No trackers, third-party resources or requests to the game on opening.
const escape = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const arrow = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg>';
const icon = '<svg viewBox="0 0 25 25" width="25" height="25" fill="currentColor" aria-hidden="true"><path d="M6 2 22 12.5 6 23z"/></svg>';
const credit = b => [b.model,b.effort,b.version && 'v'+b.version].filter(Boolean).join(' · ');
export const pathFor = id => 'campaigns/'+id+'/';

export function campaign(build) {
  const ferry = build.family === 'ferry';
  if ((!ferry && build.family !== 'engine') || !/^[a-z0-9-]+$/.test(build.id)) throw Error('Choose an example game.');
  const title = ferry ? build.title : 'Emberdeep';
  const edition = ferry ? credit(build) : (build.version ? build.title+' v'+build.version : 'Standalone · Foundry');
  const images = '../../images/screens/'+build.id+'/';
  const play = 'https://52in1.com/#/play/'+build.id;
  const label = ferry ? 'Market rescue' : 'The last lit town';
  const art = ferry ? '../../'+build.frames[1].file : images+'control.png';
  const alt = ferry ? build.frames[1].alt : 'The Wanderer at the blue fountain in Emberhold.';
  const headline = ferry ? 'Can you make<br>the turn?' : 'One last town.<br>One blade.';
  const copy = ferry ? 'The streets are flooded. Tow a stranded skiff through the market without catching it on a corner.' :
    'Take up your blade in Emberhold. Find your first skill and explore a town on the edge of the dark.';
  const key = ferry ? 'Start shift' : 'New Game';
  const summary = ferry ? 'Take the helm. Rescue the skiff.' : 'Step into Emberhold as the Wanderer.';
  const bar = `<div class="mark"><span>52<span>in</span>1</span><small>${escape(edition)}</small></div>`;
  const picture = `<img class="art" src="${art}" fetchpriority="high" alt="${escape(alt)}">`;
  const page = (kind, label, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'">
<title>${escape(title)} · ${label} · First Tap</title><link rel="stylesheet" href="../../campaign.css"></head>
<body class="${ferry?'ferry':'ember'} ${kind}" data-build="${build.id}"><div class="draft">First Tap &nbsp; / &nbsp; ${label}</div>${body}</body></html>`;
  const ad = page('ad','Mock ad',`<main class="post">
    <header>${bar}</header>
    <p>${copy}</p>
    <a href="./" class="creative" aria-label="View the ${escape(title)} mock landing page">
      ${picture}<span class="shade"></span><div class="slogan"><b>${label}</b><h1>${headline}</h1></div>
    </a>
    <a class="ad-button" href="./"><span><small>52in1 · Browser game</small><strong>${escape(title)}</strong></span>
      <span class="pill">Play now ${arrow}</span></a>
    <div class="by">Game by ${escape(credit(build))}</div>
  </main>`);
  const landing = page('landing','Mock landing page',`<main class="site">
    <header>${bar}</header>
    <div class="cover">${picture}<span>${label}</span></div>
    <div class="sell"><h1>${escape(title)}</h1>
      <p>${summary}</p>
      <a class="cta" id="mock-play" href="start.html">${icon} Play ${escape(title)}</a>
      <p class="small">Browser game · Touch controls</p>
      <div class="instruction"><b>First move</b><p>${ferry ? 'Choose Start shift. Drag the stick to steer the ferry. Leave room for the boat behind you.' : 'Choose New Game. When you land by the fountain, drag on the left to move the Wanderer.'}</p></div>
      <p class="by">${escape(credit(build))} · This rehearsal opens a screenshot first.</p>
    </div>
  </main>`);
  function still(control) {
    const choice = control ? 'Open game on 52in1 ↗' : 'Show first move '+arrow;
    const hint = control ? (ferry ? 'Look for the steering stick. The route may still be on screen.' : 'Look for the fountain. In the game, drag on the left to walk.') :
      'Look for '+key+'. This is the actual first menu.';
    const href = control ? play : 'control.html';
    return page('still',control?'First control · Screenshot':'Game menu · Screenshot',`<main>
      <p>${hint}</p>
      <a class="still-image" href="${control?images+'control.png':href}" ${control?'target="_blank" rel="noreferrer"':''}><img width="412" height="839" src="${images}${control?'control':'entry'}.png" alt="${escape(title)} · ${control?'First playable scene':'First menu'} · ${escape(edition)}"></a>
      <a class="cta" href="${href}" ${control?'target="_blank" rel="noreferrer"':''}>${choice}</a>
      <div class="still-links"><a class="back" target="_blank" rel="noreferrer" href="${images}${control?'control':'entry'}.png">Full screenshot ↗</a><a class="back" href="ad.html">Restart mock ad</a></div>
    </main>`);
  }
  return {'ad.html':ad,'index.html':landing,'start.html':still(false),'control.html':still(true)};
}
