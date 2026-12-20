// Use a fresh, routed phone page per cold start. The browser's navigation
// clock includes the request, redirects and download, even on a slow page.
import { join } from 'node:path';
import { local } from '../../src/lab.js';

function trusted(value) {
  const url = new URL(value);
  if (!local(url) || /__u|uploads?/i.test(decodeURIComponent(url.hash))) {
    throw Error('Use only a trusted loopback landing page and game.');
  }
  return url.href;
}

export async function measureLanding(page,url,selector,{href,dir,capture=false}={}) {
  const landing = trusted(url);
  const replacement = href == null ? null : trusted(new URL(href,landing));
  let playAt;
  // Carry the click across a document change without storage, in the same
  // epoch as the game frame's performance.timeOrigin + performance.now().
  await page.exposeBinding('recordLandingPlay',({frame},at) => {
    if (frame === page.mainFrame()) playAt ??= at;
  });
  await page.addInitScript(expected => {
    if (window !== top || location.href !== expected) return;
    const entries = [];
    let observer;
    if (window.PerformanceObserver?.supportedEntryTypes.includes('largest-contentful-paint')) {
      observer = new PerformanceObserver(list => entries.push(...list.getEntries()));
      observer.observe({type:'largest-contentful-paint',buffered:true});
    }
    window.landingPaint = until => {
      if (observer) entries.push(...observer.takeRecords());
      observer?.disconnect();
      return entries.filter(e => e.startTime <= until).at(-1)?.startTime ?? null;
    };
  },landing);

  const response = await page.goto(landing,{waitUntil:'commit'});
  if (!response?.ok() || page.url() !== landing) throw Error('Wrong landing page.');
  await page.waitForFunction(() => !document.hidden && document.body && innerWidth && innerHeight);
  if (!await page.evaluate(() => navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches)) {
    throw Error('The landing page did not open on a touch screen.');
  }
  // A trial tap sends a pointerdown, which stops Chromium's LCP updates.
  // Check two consecutive animation frames without touching or scrolling.
  const play = page.locator(selector).filter({visible:true}).first();
  await page.waitForFunction(selector => {
    const link = [...document.querySelectorAll(selector)].find(el =>
      el.checkVisibility({opacityProperty:true,visibilityProperty:true}));
    const box = link?.getBoundingClientRect();
    const previous = window.previousPlayBox;
    window.previousPlayBox = null;
    if (!link || document.hidden || link.closest('[inert],[disabled],[aria-disabled=true]') ||
        !box.width || !box.height || box.left < 0 || box.top < 0 ||
        box.right > innerWidth || box.bottom > innerHeight ||
        !link.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))) return false;
    window.previousPlayBox = box;
    return previous && ['x','y','width','height'].every(key => previous[key] === box[key]);
  },selector);
  const {usable,lcp} = await page.evaluate(async () => {
    const usable = performance.now();
    const until = Math.max(5000,usable);
    while (performance.now() < until) await new Promise(done => setTimeout(done,until-performance.now()));
    return {usable,lcp:window.landingPaint(until)};
  });
  if (capture) await page.screenshot({path:join(dir,'landing.png')});
  // The race sets the preview on its links after the first paint.
  const destination = trusted(await play.evaluate((link,replacement) => {
    if (!(link instanceof HTMLAnchorElement)) throw Error('Play must be a link.');
    if (replacement) link.href = replacement;
    return link.href;
  },replacement));
  await play.evaluate((link,destination) => {
    if (document.hidden || link.href !== destination) throw Error('The Play link changed before the tap.');
    addEventListener('click',event => {
      if (event.isTrusted && event.pointerType === 'touch' && event.composedPath().includes(link)) {
        window.recordLandingPlay(performance.timeOrigin + event.timeStamp);
      }
    },true);
  },destination);
  await Promise.all([page.waitForURL(destination,{waitUntil:'commit'}),play.tap()]);
  if (!Number.isFinite(playAt)) throw Error('No trusted Play tap.');
  return {lcp,usable,playAt};
}
