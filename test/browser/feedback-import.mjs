// Two isolated profiles and made-up notes. Only the loopback demo may load.
// Run npm start first, then node test/browser/feedback-import.mjs --all.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const url = new URL(process.env.FEEDBACK_URL || 'http://127.0.0.1:7300/#feedback');
assert.ok(url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname));
const folder = 'private/feedback-recheck-a';
mkdirSync(folder,{recursive:true});

async function profile(browser,width,errors) {
  const page = await browser.newPage({viewport:{width,height:width<600?844:940},hasTouch:width<600,acceptDownloads:true});
  page.setDefaultTimeout(6000);
  page.on('pageerror',error => errors.push(error.message));
  await page.route('**/*',route=>{
    const req = route.request();
    if (req.method()==='GET' && new URL(req.url()).origin===url.origin) return route.continue();
    errors.push('Unexpected request');
    return route.abort();
  });
  await page.goto(url.href);
  const form = page.locator('.feedback form').first();
  await form.waitFor();
  const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('first-tap:feedback:v1'))?.notes ?? []);
  const byKey = async key => (await read()).find(row=>row.key===key);
  const card = key => page.locator('.fb-entry[data-note="'+key+'"]');
  const field = name => form.locator('[name="'+name+'"]');
  const notice=pattern=>page.locator('.fb-message').filter({hasText:pattern}).waitFor();
  const save = async (message=/Saved in this browser/)=>{
    await form.locator('[type=submit]').click();
    await notice(message);
  };
  const status = async (key,value)=>{
    await card(key).locator('select').selectOption(value);
    await page.waitForFunction(([key,status]) =>
      JSON.parse(localStorage.getItem('first-tap:feedback:v1')).notes.find(n=>n.key===key)?.status===status,[key,value]);
  };
  const add = async text=>{
    await field('text').fill(text);
    await save();
    return (await read()).find(note=>note.text===text);
  };
  const download = async ()=>{
    const [file] = await Promise.all([page.waitForEvent('download'),page.locator('.fb-export').click()]);
    return JSON.parse(readFileSync(await file.path(),'utf8'));
  };
  const upload = async data=>{
    const [picker] = await Promise.all([page.waitForEvent('filechooser'),page.locator('.fb-import').click()]);
    await picker.setFiles({name:'made-up.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  };
  const review = page.locator('dialog.fb-review');
  const choose = async (choice,action='Apply import')=>{
    await review.waitFor();
    assert.equal(await review.locator('select').count(),1);
    await review.locator('select').selectOption(choice);
    await review.getByRole('button',{name:action,exact:true}).click();
    await review.waitFor({state:'detached'});
    await notice(action==='Cancel'? /cancelled/ : /updated/);
  };
  return {page,field,save,card,read,byKey,add,download,upload,review,choose,status};
}

async function check(browser,name){
  const errors=[];
  const a=await profile(browser,390,errors), b=await profile(browser,1366,errors);
  const first=await a.add('The puzzle opens slowly.');
  const original=await a.download();
  await b.upload(original);
  await b.card(first.key).waitFor();
  const extra=await b.add('A separate suggestion.');

  // A corrects the report. B updates the status on an earlier copy.
  await a.card(first.key).locator('.fb-edit').click();
  await a.field('text').fill('The tiles load late after switching tabs.');
  await a.field('steps').fill('Return to a paused puzzle.');
  await a.field('priority').selectOption('High');
  await a.save();
  const corrected=await a.byKey(first.key);
  await b.status(first.key,'Fixed');
  const returned=await b.download();
  const olderText=returned.notes.find(n=>n.key===first.key);
  assert.ok(olderText.updated>=corrected.updated);
  assert.equal(olderText.status,'Fixed');
  await a.upload(returned);
  await a.review.waitFor();
  assert.deepEqual(await a.read(),[corrected]);
  assert.ok(await a.review.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(name==='chromium') await a.page.screenshot({path:folder+'/phone-conflict.png'});
  await a.choose('file','Cancel');
  assert.deepEqual(await a.read(),[corrected],'Cancel must discard the unrelated addition too.');

  await a.upload(returned);
  await a.choose('status');
  const fixed=await a.byKey(first.key);
  assert.deepEqual(fixed,{...corrected,status:'Fixed',updated:fixed.updated});
  assert.deepEqual(await a.byKey(extra.key),extra);
  assert.equal((await a.read()).length,2);

  // Changed text with a tied timestamp requires review, even if the
  // sender's note is otherwise valid. All fields are untrusted text.
  const literal='<em data-note-test>Teammate correction</em>';
  const tied={...fixed,text:literal,expected:'Ready on return.'};
  const bundle = note => ({...original,notes:[note]});
  await a.upload(bundle(tied));
  await a.review.waitFor();
  assert.ok((await a.review.innerText()).includes(literal));
  assert.equal(await a.review.locator('[data-note-test]').count(),0);
  await a.choose('local');
  assert.equal((await a.byKey(first.key)).text,corrected.text);

  // An open draft must not silently overwrite a teammate's accepted
  // correction when the user changes status from the card before saving.
  await a.card(first.key).locator('.fb-edit').click();
  await a.field('steps').fill('Unsaved draft steps.');
  const incoming={...tied,updated:(await a.byKey(first.key)).updated+1};
  await a.upload(bundle(incoming));
  await a.choose('file');
  assert.equal(await a.field('steps').inputValue(),'Unsaved draft steps.');
  assert.equal(await a.card(first.key).locator('.fb-text').innerText(),literal);
  assert.equal(await a.card(first.key).locator('[data-note-test]').count(),0);
  await a.status(first.key,'Verified');
  await a.save(/changed elsewhere/);
  await a.page.locator('.fb-message.fb-error').waitFor();
  const protectedNote=await a.byKey(first.key);
  assert.equal(protectedNote.text,literal);
  assert.equal(protectedNote.expected,incoming.expected);
  assert.equal(protectedNote.steps,incoming.steps);
  assert.equal(protectedNote.status,'Verified');
  assert.equal(await a.field('steps').inputValue(),'Unsaved draft steps.');

  // A fresh page clears prior notices, so an old message cannot make
  // a pending import look like a successful no-op.
  const latest=await a.download();
  for(const file of [original,latest]) {
    await a.page.reload();
    await a.card(first.key).waitFor();
    await a.upload(file);
    await a.page.locator('.fb-message').filter({hasText:/unchanged|older/i}).waitFor();
    assert.equal(await a.review.isVisible(),false);
    assert.deepEqual((await a.download()).notes,latest.notes);
  }
  const tiedStatus={...protectedNote,status:'Open'};
  await a.upload(bundle(tiedStatus));
  await a.choose('local');
  const retained=await a.byKey(first.key);
  assert.equal(retained.status,'Verified');
  await a.upload(bundle({...retained,status:'Fixed',updated:retained.updated+1}));
  await a.page.waitForFunction(key=>JSON.parse(localStorage.getItem('first-tap:feedback:v1')).notes.find(n=>n.key===key).status==='Fixed',first.key);
  assert.equal(await a.review.isVisible(),false);
  assert.equal((await a.byKey(first.key)).text,literal);
  assert.equal((await a.download()).notes.length,2);
  assert.deepEqual(errors,[]);
  console.log(name+' passed two-person import, cancel, status only, tie, safe text, stale draft and reimport checks.');
}

for (const engine of process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium]) {
  const browser = await engine.launch();
  try { await check(browser,engine.name()); } finally { await browser.close(); }
}
