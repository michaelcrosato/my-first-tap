import { conflicts, resolveEdits, reviewEdits } from './feedback-import.js';

// Notes stay out of the visit, volunteer and prediction reports. A key links
// revisions of one note across exports. It identifies no person or device.
const features = ['Overview','Night Lights','Report','Promise','Predictions','Volunteers','Split test','Game builds','Mock campaigns','Speed checks','Testing guide','Other'];
const types = ['Issue','Idea','Comment'];
const priorities = ['Normal','High','Low'];
const statuses = ['Open','Verified','Fixed'];
const store = 'first-tap:feedback:v1';
const maxBytes = 2_000_000;
const message = 'Choose a complete First Tap feedback JSON file.';
const keys = 'key updated feature type priority status text steps expected'.split(' ');
const shape = (o, fields) => o && Object.keys(o).length === fields.length && fields.every(f => Object.hasOwn(o,f));

function valid(note) {
  return shape(note, keys) && typeof note.key === 'string' && /^[a-f0-9]{32}$/.test(note.key)
    && Number.isSafeInteger(note.updated) && note.updated > 0 && note.updated < 8640000000000000
    && features.includes(note.feature) && types.includes(note.type)
    && priorities.includes(note.priority) && statuses.includes(note.status)
    && ['text','steps','expected'].every(k => typeof note[k] === 'string' && note[k].length <= 1200)
    && note.text.trim().length > 0;
}

export function parseFeedback(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw Error(message); }
  if (!shape(file,['kind','version','notes']) || file.kind !== 'first-tap-feedback' || file.version !== 1 ||
    !Array.isArray(file.notes) || !file.notes.every(valid)) throw Error(message);
  // Allow older exports with multiple revisions of one note. Two
  // different versions at exactly the same time in one file are ambiguous.
  const versions = new Map();
  for (const note of file.notes) {
    const id = note.key + ':' + note.updated;
    const other = versions.get(id);
    if (other && keys.some(field => other[field]!==note[field])) throw Error(message);
    versions.set(id,note);
  }
  return mergeFeedback([],file.notes);
}

export function mergeFeedback(notes, incoming) {
  const byKey = new Map();
  for (const note of [...notes,...incoming]) {
    const old = byKey.get(note.key);
    if (!old || note.updated > old.updated) byKey.set(note.key, note);
  }
  return [...byKey.values()].sort((a,b) => b.updated - a.updated);
}

const encode = notes => JSON.stringify({kind:'first-tap-feedback',version:1,notes});
const noteKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
const options = values => values.map(v => `<option>${v}</option>`).join('');
const paths = {
  export:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  import:'M12 16V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  search:'M17 17l4 4M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0',
  note:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2ZM8 9h8M8 13h5',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;

// Only this fixed template and the closed lists above become markup.
// The form, file and storage contents always go into text or value.
const template = `
  <div class="fb-head">
    <div><h1>Team feedback</h1><p>Saved in this browser. Export includes all notes, even hidden ones.</p></div>
    <div class="fb-actions">
      <button class="fb-export">${icon('export')}Export JSON</button>
      <button class="fb-import">${icon('import')}Import JSON</button>
      <input type="file" accept=".json,application/json" hidden aria-label="Feedback file">
    </div>
  </div>
  <p class="fb-public">
    <a href="https://github.com/michaelcrosato/my-first-tap/issues/new?template=feedback.md" target="_blank" rel="noopener noreferrer">Report a public issue on GitHub</a>
    <span>Opens a new tab. Your notes stay here. Submit only a summary you can share publicly.</span>
  </p>
  <div class="fb-message" role="status" aria-live="polite"></div>
  <div class="fb-layout">
    <form class="fb-card" autocomplete="off">
      <div class="fb-actions"><h2>Add feedback</h2><button type="button" class="fb-view">Saved notes</button></div>
      <fieldset><legend>Type</legend><div class="fb-type">${types.map(t => `<label><input type="radio" name="type" value="${t}" ${t === 'Issue' ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <div class="fb-pair">
        <label>Feature<select name="feature">${options(features)}</select></label>
        <label>Priority<select name="priority">${options(priorities)}</select></label>
      </div>
      <label>What did you notice?<textarea name="text" maxlength="1200" rows="3" required placeholder="Describe one thing the team can check."></textarea></label>
      <details open><summary>Steps and expected result <span>Optional</span></summary>
        <label>How to repeat it<textarea name="steps" maxlength="1200" rows="2"></textarea></label>
        <label>What did you expect?<textarea name="expected" maxlength="1200" rows="2"></textarea></label>
      </details>
      <p>Leave out names, contact details, player IDs and private numbers.</p>
      <div class="fb-actions"><button class="fb-primary" type="submit">Save feedback</button><button type="button" class="fb-cancel" hidden>Cancel</button></div>
    </form>
    <div class="fb-saved">
      <div class="fb-card fb-controls">
        <div class="fb-tabs" role="group" aria-label="Filter by status">${['All',...statuses].map(s => `<button data-status="${s}">${s} <span>0</span></button>`).join('')}</div>
        <div class="fb-pair">
          <label class="fb-search">${icon('search')}<input type="search" placeholder="Search feedback" aria-label="Search feedback"></label>
          <select class="fb-feature" aria-label="Filter by feature"><option value="">All features</option>${options(features)}</select>
          <select class="fb-level" aria-label="Filter by priority"><option value="">All priorities</option>${options(priorities)}</select>
        </div>
      </div>
      <div class="fb-list" aria-label="Saved feedback" role="list"></div>
      <button class="fb-more" hidden>Show more notes</button>
      <details class="fb-exchange"><summary>How to exchange feedback</summary>
        <p>Export all notes, even those hidden by filters. Send the file privately. A teammate can import the file, make changes and export it back.</p>
        <p>Import skips older copies. Review changed wording before replacing it. You can keep your wording and take only the new status. Deleting only removes this browser’s copy. Importing an older file can bring it back.</p>
      </details>
    </div>
  </div>
  <template>
    <article class="fb-card fb-entry" role="listitem">
      <div class="fb-meta"><b></b><span></span><span class="fb-priority"></span></div>
      <p class="fb-text" dir="auto"></p>
      <dl></dl>
      <div class="fb-foot">
        <select aria-label="Status">${options(statuses)}</select>
        <time></time>
        <div class="fb-actions"><button class="fb-edit">Edit</button><button class="fb-delete">Delete</button></div>
      </div>
    </article>
  </template>`;

export function mountFeedback(container,{context,steps} = {}) {
  const root = document.createElement('div');
  root.className = 'feedback';
  root.innerHTML = template;
  container.replaceChildren(root);
  const find = selector => root.querySelector(selector);
  const form = find('form'), fields = form.elements;
  const file = find('[type=file]'), search = find('[type=search]');
  const feature = find('.fb-feature'), priority = find('.fb-level');
  const list = find('.fb-list'), tabs = root.querySelectorAll('[data-status]');
  const defaults = features.find(f => f.toLowerCase() === String(context).toLowerCase().replaceAll('-',' ')) || 'Overview';
  let notes = [], status = 'All', editing = null, limit = 25, autoSteps = false;

  // Two tabs can read the same old array before either has written it.
  // Keep the entire read/modify/write together, including import and delete.
  async function exclusive(action) {
    let failure;
    const run = () => {
      if (!root.isConnected) return;
      try { action(); } catch (err) { failure=err; }
    };
    if (navigator.locks?.request) await navigator.locks.request(store,run);
    else run();
    if (failure) throw failure;
  }

  const notice = find('.fb-message');
  function notify(text, error = false, anchor) {
    if (anchor === form) form.append(notice);
    else (anchor || find('.fb-public')).after(notice);
    notice.classList.toggle('fb-error',error);
    notice.textContent = text;
    if (anchor) notice.scrollIntoView({block:'nearest'});
  }

  // A status change can move a note, even out of the current filter.
  // Put the receipt next to the action, wherever it ended up.
  function receipt(note, patch, text, error = false) {
    render();
    const foot = note && find('[data-note="' + note.key + '"] .fb-foot');
    if (patch?.status) (foot?.querySelector('select') || find('[data-status][aria-pressed=true]')).focus();
    notify(text, error, patch?.text ? form : foot || find('.fb-controls'));
  }

  function clearFilters() {
    status = 'All';
    search.value = feature.value = priority.value = '';
  }

  function read() {
    let text;
    try { text = localStorage.getItem(store); }
    catch { throw Error('Allow local storage in this browser to read and save feedback.'); }
    return text === null ? [] : parseFeedback(text);
  }

  function save(next) {
    if (!next.every(valid)) throw Error('Check the note fields and dates. Nothing was changed.');
    const data = encode(next);
    if (new Blob([data]).size > maxBytes) throw Error('Feedback exceeds 2 MB. Export a backup before removing older notes.');
    try {
      if (next.length) localStorage.setItem(store,data);
      else localStorage.removeItem(store);
    } catch { throw Error('Could not save feedback. Check storage space and browser permissions.'); }
    notes = next;
  }

  function reset(note) {
    editing = note ?? null;
    form.reset();
    fields.feature.value = note?.feature ?? defaults;
    autoSteps = !note && ['Game builds','Mock campaigns','Speed checks'].includes(defaults) && !!steps;
    if (autoSteps) fields.steps.value = steps;
    if (note) for (const k of ['type','priority','text','steps','expected']) fields[k].value = note[k];
    find('form details').open = fields.type.value === 'Issue' || !!(note?.steps || note?.expected);
    // Both build credits should be readable without scrolling the field.
    fields.steps.style.height = '';
    if (fields.steps.value) fields.steps.style.height = Math.min(190,fields.steps.scrollHeight + 2) + 'px';
    find('form h2').textContent = note ? 'Edit feedback' : 'Add feedback';
    find('[type=submit]').textContent = note ? 'Save changes' : 'Save feedback';
    find('.fb-cancel').hidden = !note;
    fields.text.setCustomValidity('');
  }

  async function change(note, patch) {
    try { await exclusive(()=>writeChange(note,patch)); }
    catch (error) { receipt(note,patch,error.message,true); }
  }
  function writeChange(note, patch) {
    const latest = read();
    if (note && !latest.some(n => n.key === note.key && n.updated === note.updated)) {
      notes = latest;
      throw Error('This note changed elsewhere. Check the latest copy before editing again.');
    }
    const rest = latest.filter(n => n.key !== note?.key);
    const updated = Math.max(Date.now(),(note?.updated ?? 0) + 1);
    const entry = patch && {key:note?.key ?? noteKey(),status:'Open',...note,...patch,updated};
    save(entry ? [entry,...rest] : rest);
    if (editing && editing.key === note?.key && editing.updated === note.updated) {
      if (!entry) reset();
      else editing = entry; // A quick status change keeps an unfinished edit.
    }
    if (patch?.text) {
      reset();
      clearFilters();
    }
    receipt(note,patch,entry ? 'Saved in this browser.' : 'Deleted from this browser.');
  }

  function card(note, index) {
    const row = find('template').content.firstElementChild.cloneNode(true);
    const get = selector => row.querySelector(selector);
    row.dataset.note = note.key;
    const description = 'note ' + (index + 1) + ' · ' + note.feature + ' · ' + note.text.slice(0,60);
    get('select').setAttribute('aria-label','Status for ' + description);
    get('.fb-edit').setAttribute('aria-label','Edit ' + description);
    get('.fb-delete').setAttribute('aria-label','Delete ' + description);
    get('b').textContent = note.type;
    get('span').textContent = note.feature;
    get('.fb-priority').textContent = note.priority + ' priority';
    get('.fb-priority').classList.toggle('fb-high',note.priority === 'High');
    get('.fb-text').textContent = note.text;
    for (const [key,title] of [['steps','Steps'],['expected','Expected result']]) {
      if (!note[key]) continue;
      const label = document.createElement('dt'), value = document.createElement('dd');
      label.textContent = title;
      value.textContent = note[key];
      value.dir = 'auto';
      get('dl').append(label,value);
    }
    const date = new Date(note.updated);
    get('time').dateTime = date.toISOString();
    get('time').textContent = date.toLocaleDateString(undefined,{day:'numeric',month:'short'});
    get('time').title = date.toLocaleString();
    get('select').value = note.status;
    get('select').onchange = event => change(note,{status:event.target.value});
    get('.fb-edit').onclick = () => {
      reset(note);
      notify('');
      fields.text.focus();
    };
    get('.fb-delete').onclick = () => {
      if (confirm('Delete this note from this browser? Exported copies will stay.')) change(note,null);
    };
    return row;
  }

  function render(more = false) {
    // Reuse the same live region when replacing the list.
    if (list.contains(notice)) notify('');
    limit = more === true ? limit + 25 : 25;
    const query = search.value.trim().toLowerCase();
    const matches = notes.filter(n => (!feature.value || feature.value === n.feature) &&
      (!priority.value || priority.value === n.priority) &&
      [n.type,n.feature,n.priority + ' priority',n.text,n.steps,n.expected].some(v => v.toLowerCase().includes(query)));
    for (const tab of tabs) {
      const name = tab.dataset.status;
      tab.setAttribute('aria-pressed',String(status === name));
      tab.querySelector('span').textContent = matches.filter(n => name === 'All' || n.status === name).length;
    }
    const shown = matches.filter(n => status === 'All' || status === n.status);
    find('.fb-export').disabled = !notes.length;
    find('.fb-view').textContent = 'Saved notes (' + notes.length + ')';
    find('.fb-more').hidden = shown.length <= limit;
    list.replaceChildren(...shown.slice(0,limit).map(card));
    if (!shown.length) {
      list.innerHTML = notes.length
        ? '<div class="fb-card fb-empty" role="listitem"><h2>No matching feedback</h2><button>Clear filters</button></div>'
        : `<div class="fb-card fb-empty" role="listitem">${icon('note')}<h2>No feedback yet</h2><p>Save a note or import a teammate’s file.</p></div>`;
      if (notes.length) find('.fb-empty button').onclick = () => {
        clearFilters();
        render();
      };
    }
  }

  for (const tab of tabs) tab.onclick = () => { status = tab.dataset.status; render(); };
  find('.fb-more').onclick = () => render(true);
  find('.fb-view').onclick = () => {
    const selected = find('[aria-pressed=true]');
    selected.focus({preventScroll:true});
    selected.scrollIntoView({block:'center'});
  };
  search.oninput = feature.onchange = priority.onchange = render;
  form.oninput = event => {
    if (event.target===fields.steps) autoSteps=false;
    fields.text.setCustomValidity('');
    if (form.contains(notice)) notify('');
  };
  form.onchange = event => {
    if (event.target===fields.feature && autoSteps) {
      fields.steps.value=fields.feature.value===defaults ? steps : '';
      fields.steps.style.height=fields.steps.value ? Math.min(190,fields.steps.scrollHeight + 2)+'px' : '';
    }
    if (event.target.name === 'type' && !fields.steps.value && !fields.expected.value)
      find('form details').open = fields.type.value === 'Issue';
  };
  find('.fb-cancel').onclick = () => reset();
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([k,v]) => [k,v.trim()]));
    if (!values.text) {
      fields.text.setCustomValidity('Describe the feedback.');
      fields.text.reportValidity();
      return;
    }
    change(editing,values);
  };

  find('.fb-export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([encode(notes)],{type:'application/json'}));
    link.download = 'first-tap-feedback.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),10000);
    notify('Exported all ' + notes.length + (notes.length === 1 ? ' note.' : ' notes.') + ' Share the file privately.');
  };
  find('.fb-import').onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    try {
      if (selected.size > maxBytes) throw Error('Choose a feedback file up to 2 MB.');
      const incoming = parseFeedback(await selected.text());
      if (!root.isConnected) return;
      const changes=conflicts(read(),incoming);
      const choices=changes.length ? await reviewEdits(root,changes) : new Map();
      if (!choices) return notify('Import cancelled. Your notes are unchanged.');
      await exclusive(()=>{
        const latest=read();
        if (JSON.stringify(conflicts(latest,incoming))!==JSON.stringify(changes)) {
          throw Error('A note changed in another tab. Import the file again to review it.');
        }
        const old=new Set(latest);
        const next=mergeFeedback(old,resolveEdits(latest,incoming,choices));
        const added=next.length-old.size;
        const updated=next.filter(n=>!old.has(n)).length-added;
        if (added || updated) save(next);
        else notes=next;
        clearFilters();
        render();
        notify(`${added} added · ${updated} updated · ${incoming.length - added - updated} unchanged`);
      });
    } catch (error) { notify(error.message,true); }
  };

  function refresh() {
    try { notes = read(); }
    catch { notify('Cannot read saved feedback. Check storage permission and the saved data in this browser.',true); }
    render();
  }
  const storage = event => { if (event.key === store || event.key === null) refresh(); };
  window.addEventListener('storage',storage);
  reset();
  refresh();
  return () => { window.removeEventListener('storage',storage); find('dialog.fb-review')?.close(); root.remove(); };
}
