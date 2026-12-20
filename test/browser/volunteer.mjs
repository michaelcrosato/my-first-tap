// Only the generated local page. Made-up answers never go into a real study.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium,firefox,webkit } from 'playwright';
import { buildPage, decode } from '../../src/volunteer.js';

const name = process.argv[2];
const published = readFileSync('docs/try/index.html','utf8');
const study = name ? JSON.parse(readFileSync(name)) : JSON.parse(published.split('id="study">')[1].split('</script>')[0]);
const dir = resolve('private/check-volunteer');
mkdirSync(dir,{recursive:true});
const file = dir + '/index.html';
writeFileSync(file,name ? buildPage(study,dirname(resolve(name))) : published);
const url = pathToFileURL(file).href;

async function run(browser, engine, width) {
  const phone = width < 700;
  const page = await browser.newPage({viewport:{width,height:phone?844:900},hasTouch:true});
  page.setDefaultTimeout(8000);
  const requests = [], errors = [];
  page.on('request', req => { if (req.url() !== url) requests.push(req.url().slice(0,50)); });
  page.on('pageerror', err => errors.push(err.message));
  const tap = id => page.locator('#' + id).tap();
  const empty = async () => assert.ok(await page.evaluate(() =>
    !sessionStorage.length && !localStorage.length && !document.cookie &&
    [...document.querySelectorAll('textarea')].every(field => !field.value)));
  const hidden = async () => {
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await empty();
    assert.ok(await page.locator('#stopped').isVisible());
    assert.equal(await page.locator('#picture').getAttribute('src'),null);
  };
  const shot = async label => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (engine === 'chromium') await page.screenshot({path:dir + '/' + width + '-' + label + '.png',fullPage:true});
  };
  async function consent() {
    await page.goto(url);
    assert.equal(await page.locator('#start').isDisabled(),true);
    await empty();
    await shot('intro');
    await tap('agree');
    await tap('start');
    assert.match(await page.locator('#instructions').innerText(),/ends the test and clears all your answers/);
    await shot('task');
    await tap('ready');
    await page.locator('#picture').waitFor({state:'visible'});
  }
  await consent();
  await hidden();
  await consent();
  await tap('wait');
  await page.locator('#questions textarea').first().fill('Discard me');
  await tap('stop');
  await empty();
  assert.ok(await page.locator('#stopped').isVisible());
  await consent();
  for (const [i,screen] of study.screens.entries()) {
    const image = page.locator('#picture');
    await image.waitFor({state:'visible'});
    assert.ok(await page.locator('#questions').isHidden());
    const box = await image.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.y + box.height <= (phone ? 844 : 900));
    assert.ok(Math.abs(box.width/box.height-screen.width/screen.height) < .01);
    const wait = await page.locator('#wait').boundingBox();
    const warning = await page.locator('#stay').boundingBox();
    assert.ok(box.y + box.height <= warning.y && warning.y + warning.height <= wait.y);
    assert.ok(wait.y + wait.height <= (phone ? 844 : 900));
    assert.ok(await page.locator('#stay').isVisible());
    assert.match(await page.locator('#stay').innerText(),/clears all answers/);
    await shot('screen-' + i);
    if (i === 1) await tap('wait');
    else if (i !== 2) await image.tap();
    await page.locator('#questions').waitFor({state:'visible'});
    assert.equal(await image.getAttribute('src'),null);
    const expected = i === 1 ? 'You chose to wait.' : i === 2 ? 'Time ran out.' : 'You tapped the picture.';
    assert.equal(await page.locator('#recorded').innerText(),expected);
    if (i === 0) {
      await shot('question');
      await page.locator('#questions textarea').first().fill('Made up • 雨 & <sample>');
    }
    await tap('next');
  }
  await shot('finish');
  assert.equal(await page.locator('#make').isDisabled(),true);
  assert.match(await page.locator('#required').innerText(),/both questions/);
  await page.locator('[name=match][value=partly]').tap();
  assert.ok(await page.locator('#make').isDisabled());
  assert.match(await page.locator('#required').innerText(),/One more answer/);
  await page.locator('[name=familiar][value=no]').tap();
  assert.ok(await page.locator('#make').isEnabled());
  await tap('make');
  const row = decode(study,await page.locator('#code').inputValue());
  assert.deepEqual(row.answers[0].words,['Made up • 雨 & <sample>','','']);
  assert.equal(row.familiar,'no');
  assert.equal(row.match,'partly');
  assert.equal(row.quote,false);
  for (const [i,answer] of row.answers.entries()) {
    if (i === 1) assert.equal(answer.action,'wait');
    else if (i === 2) assert.deepEqual(answer,{action:'nothing',ms:5000,words:['','','']});
    else {
      const {width,height} = study.screens[i];
      assert.equal(answer.action,'tap');
      assert.ok(Math.abs(answer.x - width/2) < 4 && Math.abs(answer.y - height/2) < 4);
    }
  }
  const code = page.locator('#code');
  const fits = () => code.evaluate(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1);
  assert.ok(await fits());
  await shot('done');
  // Exercise both clipboard paths without writing the tester’s clipboard.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,
    value:{writeText:async value=>{ window.testCopied=value; }}}));
  await tap('copy');
  assert.equal(await page.evaluate(()=>window.testCopied),await code.inputValue());
  assert.match(await page.locator('#copied').innerText(),/full code is on your clipboard/);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await tap('copy');
  assert.ok(await code.evaluate(el=>el.selectionStart===0 && el.selectionEnd===el.value.length));
  assert.match(await page.locator('#copied').innerText(),/full code is selected/);
  assert.equal(await page.locator('#clear').innerText(),'Stop & clear');
  await tap('clear');
  await empty();
  assert.deepEqual(requests,[]);
  assert.deepEqual(errors,[]);
  console.log(engine + ' ' + width + 'px · consent, withdrawal, all ' + study.screens.length +
    ' pictures, tap pixels, wait, timeout, private code, clear and zero extra requests passed.');
}

await Promise.all([chromium,firefox,webkit].map(async engine => {
  const b = await engine.launch();
  try {
    await Promise.all((engine === chromium ? [390,1280] : [390]).map(width => run(b,engine.name(),width)));
  } finally { await b.close(); }
}));
