// Made-up feedback, in two isolated browser profiles. Run npm start first.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const url = new URL(process.env.FEEDBACK_URL || 'http://127.0.0.1:7300/#feedback');
assert.ok(['localhost','127.0.0.1'].includes(url.hostname) && url.protocol === 'http:');
const folder = 'private/feedback';
mkdirSync(folder,{recursive:true});
const storageKey = 'first-tap:feedback:v1';

async function exercise(browser, name) {
  const errors = [];
  async function open(mobile) {
    const width = mobile ? 390 : 1366;
    const page = await browser.newPage({viewport:{width,height:mobile ? 844 : 940},hasTouch:mobile,acceptDownloads:true});
    page.setDefaultTimeout(5000);
    page.on('pageerror',error => errors.push(error.message));
    await page.route('**/*', route => {
      const req = route.request();
      if (new URL(req.url()).origin === url.origin && req.method() === 'GET') return route.continue();
      errors.push('Unexpected request');
      return route.abort();
    });
    await page.goto(url.href);
    const panel = page.locator('.feedback');
    await panel.waitFor();
    assert.equal(await page.evaluate(() => innerWidth),width);
    if (mobile) assert.ok(await page.evaluate(() => matchMedia('(pointer:coarse)').matches));
    const button = text => panel.getByRole('button',{name:text,exact:true});
    const saved = () => page.evaluate(key => localStorage.getItem(key),storageKey);
    assert.equal(await saved(),null);
    const shot = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (name === 'chromium') await panel.screenshot({path:folder + (mobile ? '/phone.png' : '/desktop.png')});
    };
    const exportFile = async () => {
      const [download] = await Promise.all([page.waitForEvent('download'),button('Export JSON').click()]);
      assert.equal(download.suggestedFilename(),'first-tap-feedback.json');
      return readFileSync(await download.path());
    };
    const importFile = async (buffer, result, choice) => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'),button('Import JSON').click()]);
      await chooser.setFiles({name:'test.json',mimeType:'application/json',buffer});
      if (choice) {
        const dialog = panel.locator('dialog.fb-review');
        await dialog.locator('select').selectOption(choice);
        await dialog.getByText('Apply import',{exact:true}).click();
      }
      await panel.getByRole('status').filter({hasText:result}).waitFor();
    };
    return {page,panel,button,shot,saved,exportFile,importFile,rows:panel.locator('.fb-entry'),
      text:panel.locator('[name=text]'),save:panel.locator('[type=submit]')};
  }

  const a = await open(false), b = await open(true);
  async function visibleMessage(profile, message) {
    const notice = profile.panel.getByRole('status').filter({hasText:message});
    await notice.waitFor();
    assert.ok(await notice.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= Math.max(0,document.getElementById('bar').getBoundingClientRect().bottom)
        && box.bottom <= innerHeight;
    }), 'Confirmation visible above the fold after ' + message);
  }
  await a.page.goto(new URL('#guide',url).href);
  await a.page.locator('#give').click();
  assert.equal(await a.panel.locator('[name=feature]').inputValue(),'Testing guide');
  const publicIssue = a.panel.getByRole('link',{name:'Report a public issue on GitHub'});
  const issueUrl = 'https://github.com/michaelcrosato/my-first-tap/issues/new?template=feedback.md';
  assert.equal(await publicIssue.getAttribute('href'),issueUrl);
  assert.equal(await publicIssue.getAttribute('target'),'_blank');
  assert.ok((await publicIssue.getAttribute('rel')).includes('noreferrer'));
  await a.text.fill('The last tile is hard to see.');
  await a.panel.locator('[name=feature]').selectOption('Night Lights');
  await a.panel.locator('[name=priority]').selectOption('High');
  await a.panel.locator('[name=steps]').fill('Tap a corner tile.');
  await a.panel.locator('[name=expected]').fill('A brighter tile.');
  assert.equal(await publicIssue.getAttribute('href'),issueUrl);
  assert.equal(await a.saved(),null);
  await a.save.click();
  await a.rows.waitFor();
  await a.page.reload();
  await a.rows.waitFor();
  assert.match(await a.rows.innerText(),/brighter tile/);
  const first = await a.exportFile();
  assert.equal(JSON.parse(first).notes[0].feature,'Night Lights');
  assert.equal(await b.saved(),null);
  await b.importFile(first,'1 added');
  await b.importFile(first,'1 unchanged');
  assert.equal(await b.rows.count(),1);
  await b.panel.getByRole('button',{name:/^Edit note 1 .*Night Lights.*tile/}).tap();
  await b.text.fill('Dim corner tile on the final turn.');
  const status = b.rows.getByRole('combobox',{name:/^Status for note 1 .*Night Lights.*tile/});
  await status.focus();
  await status.selectOption('Verified');
  await b.button('Verified 1').waitFor();
  await visibleMessage(b,'Saved in this browser.');
  assert.ok(await status.evaluate(el => el === document.activeElement));
  assert.equal(await b.text.inputValue(),'Dim corner tile on the final turn.');
  await b.button('Save changes').tap();
  await b.panel.getByRole('radio',{name:'Idea'}).tap();
  await b.panel.locator('[name=feature]').selectOption('Report');
  await b.panel.locator('[name=priority]').selectOption('Low');
  await b.text.fill('Show the xhigh build beside the total.');
  await b.save.tap();
  await visibleMessage(b,'Saved in this browser.');
  assert.equal(await b.panel.getByRole('button',{name:/^Delete note 1 .*Report/}).count(),1);
  assert.equal(await b.panel.getByRole('button',{name:/^Delete note 2 .*Night Lights/}).count(),1);
  const priority = b.panel.getByLabel('Filter by priority');
  await priority.selectOption('High');
  assert.equal(await b.rows.count(),1);
  assert.match(await b.rows.innerText(),/Dim corner/);
  await priority.selectOption('Low');
  assert.equal(await b.rows.count(),1);
  assert.match(await b.rows.innerText(),/xhigh/);
  await priority.selectOption('');
  await b.shot();
  await b.button('Verified 1').tap();
  assert.equal(await b.rows.count(),1);
  const latest = await b.exportFile();
  assert.equal(JSON.parse(latest).notes.length,2);
  await a.importFile(latest,'1 added · 1 updated','file');
  await a.importFile(first,'1 unchanged');
  await a.shot();
  await a.panel.getByRole('searchbox').fill('CORNER');
  assert.equal(await a.rows.count(),1);
  assert.match(await a.rows.innerText(),/final turn/);
  await a.rows.locator('select').selectOption('Fixed');
  await a.button('Fixed 1').waitFor();
  assert.ok(await a.rows.locator('select').evaluate(el => el === document.activeElement));
  await a.button('Fixed 1').click();
  await a.rows.locator('select').selectOption('Open');
  await a.button('Fixed 0').waitFor();
  assert.ok(await a.button('Fixed 0').evaluate(el => el === document.activeElement));
  await a.button('All 1').click();
  await a.panel.getByLabel('Filter by feature').selectOption('Report');
  await a.button('Clear filters').click();
  assert.equal(await a.rows.count(),2);
  assert.equal(await publicIssue.getAttribute('href'),issueUrl);

  const bad = JSON.parse(latest);
  bad.notes[0].status = 'Invalid';
  const before = await a.saved();
  await a.importFile(Buffer.from(JSON.stringify(bad)),'Choose a complete');
  assert.equal(await a.saved(),before);
  const hostile = '<img src="https://invalid.example/" onerror="alert(1)">';
  bad.notes = [{...bad.notes[0],status:'Open',type:'Comment',key:'a'.repeat(32),text:hostile}];
  await a.importFile(Buffer.from(JSON.stringify(bad)),'1 added');
  const entry = a.rows.filter({hasText:hostile});
  assert.equal(await entry.count(),1);
  assert.equal(await entry.locator('img').count(),0);
  for (const action of ['dismiss','accept']) {
    a.page.once('dialog',dialog => dialog[action]());
    await entry.getByRole('button',{name:'Delete'}).click();
    if (action === 'accept') await entry.waitFor({state:'detached'});
    assert.equal(await entry.count(),action === 'dismiss' ? 1 : 0);
  }
  assert.equal(await a.rows.count(),2);
  b.page.once('dialog',dialog=>dialog.accept());
  await b.rows.getByRole('button',{name:/^Delete note/}).tap();
  await visibleMessage(b,'Deleted from this browser.');
  const existing = await b.saved();
  await b.page.evaluate(key => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k,v) {
      if (k === key) throw new DOMException('Full','QuotaExceededError');
      return write.call(this,k,v);
    };
  },storageKey);
  await b.text.fill('Keep this draft if the browser is full.');
  await b.save.tap();
  await visibleMessage(b,'Could not save');
  assert.equal(await b.saved(),existing);
  assert.match(await b.text.inputValue(),/Keep this draft/);
  assert.deepEqual(errors,[]);
  console.log(name + ' passed feedback persistence, transfer, updates, filters, validation and deletion.');
}

for (const engine of process.argv.includes('--all') ? [chromium,firefox,webkit] : [chromium]) {
  const browser = await engine.launch();
  try { await exercise(browser,engine.name()); } finally { await browser.close(); }
}
