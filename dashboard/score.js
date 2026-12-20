// The same short scorer runs on the command line and in a downloaded page.
// Only the picture choices enter the result. Discard the code and free text.
export function score(code, study, forecasts, rules) {
  code = code.trim();
  const practice = code.startsWith('PRACTICE1.');
  let row;
  if (practice) {
    // A separate prefix, row kind and study ID prevent practice codes
    // from being imported into the study, even if the prefix is changed.
    if (code.length > 150000 || !/^PRACTICE1\.[a-zA-Z0-9_-]+$/.test(code)) throw Error('Check the practice code.');
    const bytes = atob(code.slice('PRACTICE1.'.length).replaceAll('-', '+').replaceAll('_', '/'));
    row = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes,c=>c.charCodeAt(0))));
    if (row.kind !== 'practice' || row.quote !== false) throw Error('Check the practice code.');
    rules.validate({...study,id:'practice-'+study.id}, {...row,kind:'volunteers'});
    const today = new Date().toISOString().slice(0,10);
    const age = (Date.parse(today) - Date.parse(row.date)) / 86400000;
    if (age < 0 || age >= 90 || row.answers.some(a=>a.words.some(Boolean))) throw Error('Check the practice code.');
  } else row = rules.decode(study,code);
  if (!practice && row.familiar !== 'no') return {
    practice, familiar:row.familiar, scores:[],
    html:'<article><h3>Left out of scoring</h3><p>Only someone who answered that they had never seen this game enters the comparison.</p></article>',
  };
  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const action = a => !a ? 'Unknown' : a.action === 'tap' ? 'Tap (' + a.x + ', ' + a.y + ')' : a.action;
  const scores = [], cards = [];
  for (const [model, guesses] of Object.entries(forecasts)) {
    let correct = 0, unknown = 0;
    const rows = study.screens.map((screen, i) => {
      const best = rules.mostLikely(guesses[i], screen);
      const actual = row.answers[i];
      const match = rules.agrees(screen,best,actual);
      if (match === null) unknown++;
      if (match) correct++;
      return '<tr><th scope="row">' + escape(screen.label) + '</th><td>' + action(best)
        + '</td><td>' + action(actual) + '</td><td>' + (match === null ? 'Unknown' : match ? 'Yes' : 'No') + '</td></tr>';
    });
    const known = study.screens.length - unknown;
    scores.push({ model, correct, known, unknown });
    cards.push('<article><h3>' + escape(model) + '</h3><p><b>' + correct + ' of ' + known
      + ' known choices matched</b> · ' + unknown + ' unknown</p><div class="scroll"><table>'
      + '<thead><tr><th>Picture</th><th>Prediction</th><th>Choice</th><th>Match</th></tr></thead><tbody>'
      + rows.join('') + '</tbody></table></div></article>');
  }
  return { practice, html:cards.join(''), scores, familiar:row.familiar };
}

export function localReview(score, rules) {
  const el = id => document.getElementById(id);
  const { study, forecasts } = JSON.parse(el('scores').textContent);
  function clear() {
    el('code').value = '';
    el('output').replaceChildren();
    el('example').hidden = false;
    el('message').textContent = '';
  }
  clear();
  el('clear').onclick = clear;
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',clear);
  el('compare').onclick = () => {
    const code = el('code').value;
    clear();
    try {
      const result = score(code,study,forecasts,rules);
      el('example').hidden = true;
      el('message').textContent = (result.practice ? 'Team practice only. These choices stay out of the study.' :
        'Volunteer code. Free text is hidden.') + ' Clear to return to the example.';
      el('output').innerHTML = result.html;
    } catch {
      el('message').textContent = 'Check the complete code, consent and date. Use this six-picture test within 90 days.';
    }
  };
}
