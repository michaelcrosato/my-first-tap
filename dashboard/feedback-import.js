// Imports may combine two offline copies of the same note. A later
// status change on an old copy does not establish which wording to keep.
const fields = {text:'Note',steps:'Steps',expected:'Expected',feature:'Feature',type:'Type',priority:'Priority',status:'Status'};
export function conflicts(saved, incoming) {
  const local = new Map(saved.map(note => [note.key,note]));
  const result = [];
  for (const file of incoming) {
    const mine = local.get(file.key);
    if (!mine || file.updated < mine.updated) continue;
    const changes = Object.keys(fields).filter(k => mine[k] !== file[k]);
    if (changes.some(k => k !== 'status') || (changes.length && file.updated === mine.updated)) {
      result.push({mine,file,changes});
    }
  }
  return result;
}

export function resolveEdits(saved, incoming, decisions, now=Date.now()) {
  const replacements = new Map();
  for (const {mine,file} of conflicts(saved,incoming)) {
    const choice = decisions.get(file.key);
    if (choice==='local') replacements.set(file.key,mine);
    else if (choice==='status' && mine.status!==file.status) {
      replacements.set(file.key,{...mine,status:file.status,updated:Math.max(now,file.updated+1)});
    } else if (choice==='file') {
      // An explicit choice breaks a tie and keeps a stale editor stale.
      replacements.set(file.key, file.updated===mine.updated ? {...file,updated:Math.max(now,file.updated+1)} : file);
    } else throw Error('Check both versions of each changed note.');
  }
  return incoming.map(note=>replacements.get(note.key) ?? note);
}

function append(parent,tag,text) {
  const child=document.createElement(tag);
  child.textContent=text ?? '';
  parent.append(child);
  return child;
}

// The dialog never stores file contents. Cancelling leaves the entire
// batch unapplied. No web lock is held while a person reviews changes.
export function reviewEdits(root, changes) {
  const dialog=append(root,'dialog');
  dialog.className='fb-review';
  dialog.setAttribute('aria-labelledby','fb-review-title');
  const header=append(dialog,'header');
  append(header,'h2','Review changed notes').id='fb-review-title';
  append(header,'p','Choose what to keep. Cancel leaves all your notes as they are.');
  const form=append(dialog,'form');
  const region=append(form,'div');
  region.className='fb-conflicts';
  region.tabIndex=0;
  const selectors=changes.map(({mine,file,changes:diff},index)=>{
    const article=append(region,'article');
    append(article,'h3','Note '+(index+1)+' of '+changes.length);
    const columns=append(article,'div');
    columns.className='fb-versions';
    for(const [label,note] of [['This browser',mine],['Imported file',file]]) {
      const section=append(columns,'section');
      append(section,'h4',label);
      const list=append(section,'dl');
      for(const k of ['text',...diff.filter(k=>k!=='text')]) {
        append(list,'dt',fields[k]);
        append(list,'dd',note[k]||'Empty').dir='auto';
      }
    }
    const field=append(article,'label','Keep for note '+(index+1));
    const select=append(field,'select');
    select.required=true;
    select.add(new Option('Choose a version',''));
    select.add(new Option('Keep this browser’s note','local'));
    select.add(new Option('Use the file’s note','file'));
    if (diff.includes('status')) select.add(new Option('Keep local wording and mark '+file.status,'status'));
    return [file.key,select];
  });
  const footer=append(form,'footer');
  const cancel=append(footer,'button','Cancel');
  cancel.className='fb-cancel-import';
  cancel.type='button';
  const apply=append(footer,'button','Apply import');
  apply.type='submit';
  apply.className='fb-primary';
  return new Promise(resolve=>{
    let decisions=null;
    cancel.onclick=()=>dialog.close();
    form.onsubmit=e=>{
      e.preventDefault();
      decisions=new Map(selectors.map(([key,select])=>[key,select.value]));
      dialog.close();
    };
    dialog.onclose=()=>{dialog.remove();resolve(decisions);};
    dialog.showModal();
  });
}
