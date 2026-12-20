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
    await shot('task');
    await tap('ready');
    await page.locator('#picture').waitFor({state:'visible'});
  }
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
    await shot('screen-' + i);
    if (i === 1) await tap('wait');
    else if (i !== 2) await image.tap();
    await page.locator('#questions').waitFor({state:'visible'});
    assert.equal(await image.getAttribute('src'),null);
    if (i === 0) {
      await shot('question');
      await page.locator('#questions textarea').first().fill('Made up • 雨 & <sample>');
    }
    await tap('next');
  }
  await shot('finish');
  assert.equal(await page.locator('#make').isDisabled(),true);
  await page.locator('[name=match][value=partly]').tap();
  await page.locator('[name=familiar][value=no]').tap();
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
  await shot('done');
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
