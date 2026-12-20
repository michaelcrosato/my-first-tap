// Two practice turns on one device. The only surviving output is the
// comparison on screen. It is cleared when the dialog closes.
const limit = 5000;
const person = i => 'Person ' + (i + 1);

export function pairScreens(builds) {
  if (!Array.isArray(builds) || builds.length !== 2 || builds[0]?.id === builds[1]?.id) {
    throw Error('Choose two different builds.');
  }
  const screens = builds.map(build => {
    const frame = build?.frames?.[0];
    if (!/^[a-z0-9-]+$/.test(build?.id) || !frame?.file?.startsWith('images/builds/' + build.id + '/') ||
      !/^images\/builds\/[a-z0-9-]+\/[a-z0-9_-]+\.(?:png|jpg|jpeg|webp)$/i.test(frame.file)) {
      throw Error('Check the first picture for each build.');
    }
    return {title:build.title, credit:[build.model,build.effort,build.version].filter(Boolean).join(' · '), frame};
  });
  if (screens[0].frame.sha256 && screens[0].frame.sha256 === screens[1].frame.sha256) {
    throw Error('Choose two different pictures.');
  }
  return screens;
}

export function firstChoice(ms, point) {
  if (ms >= limit) return {action:'Timed out'};
  if (!point) return {action:'Waited'};
  const clamp = value => Math.max(0,Math.min(1,value));
  return {action:'Tapped', x:clamp(point.x), y:clamp(point.y)};
}

function element(tag, text, css) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (css) el.className = css;
  return el;
}
function action(text, onClick, css='btn') {
  const button = element('button',text,css);
  button.type = 'button';
  button.onclick = onClick;
  return button;
}
function position(marker, point) {
  marker.style.left = (point.x * 100) + '%';
  marker.style.top = (point.y * 100) + '%';
}

export function startPair(builds, onSwap = () => {}) {
  const screens = pairScreens(builds);
  document.querySelector('dialog.pair[open]')?.close();
  const dialog = element('dialog',null,'pair');
  const heading = element('h2');
  const content = element('div',null,'pair-body');
  const header = element('header');
  const answers = [];
  const images = [];
  let tick, enlarged;
  function close() {
    clearInterval(tick);
    answers.length = images.length = 0;
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', close);
    if (dialog.open) dialog.close();
    content.replaceChildren();
    dialog.replaceChildren();
    dialog.remove();
  }
  function onHide() { if (document.hidden) close(); }
  header.append(element('b','Two-person test'),action('Stop & clear',close,'pair-stop'));
  heading.id = 'pair-heading';
  heading.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.append(header,heading,content);
  document.body.append(dialog);
  dialog.addEventListener('cancel',event=>{
    if (dialog.dataset.mode !== 'zoom') return close();
    event.preventDefault();
    compare(enlarged);
  });
  dialog.addEventListener('close',close,{once:true});
  dialog.onkeydown = event => { if (event.key === 'Escape') event.stopPropagation(); };
  document.addEventListener('visibilitychange',onHide);
  window.addEventListener('pagehide',close);

  function show(mode,title,...items) {
    dialog.dataset.mode = mode;
    heading.textContent = title;
    content.replaceChildren(...items);
    dialog.scrollTop = 0;
    heading.focus({preventScroll:true});
  }

  function consent(i) {
    const label = element('label');
    const box = element('input');
    box.type = 'checkbox';
    box.autocomplete = 'off';
    label.append(box,'I’m 18 or older and agree to take this turn.');
    const begin = action('Start my turn',event => {
      if (!box.checked || begin.disabled) return;
      begin.disabled = box.disabled = true;
      begin.textContent = 'Loading picture…';
      play(i,event.detail === 0);
    });
    begin.disabled = true;
    box.onchange = () => { begin.disabled = !box.checked; };
    show('consent', i ? 'Pass to person 2' : 'Person 1, ready?',
      element('p','Tap where you would act next, choose to wait, or let five seconds pass. Take turns without watching each other.'),
      element('p',i ? 'Person 1’s choice is kept for this comparison only. You’ll see both choices after your turn.' :
        'This is a practice run. Each person sees a different build. You’ll see both choices after the second turn.','pair-note'),
      label, begin,
      element('small','Nothing leaves this device. Hiding or closing the test clears both turns. On a keyboard, use the arrow keys and Enter.'));
  }

  async function play(i,keyboard) {
    const image = element('img');
    image.alt = 'Game screen';
    image.draggable = false;
    image.src = screens[i].frame.file;
    try {
      await image.decode();
    } catch {
      if (dialog.open) show('error','Picture unavailable',element('p','This turn did not start. Check your connection and try again.'),
        action('Try again',()=>consent(i)));
      return;
    }
    if (!dialog.open || document.hidden) return close();
    images[i] = image;
    const clock = element('span','5 seconds');
    const footer = element('footer');
    const pointer = element('i',null,'pair-pointer');
    const target = action('',event=>{
      if (!event.detail) return finish(cursor);
      const rect = image.getBoundingClientRect();
      finish({x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height});
    },'pair-image');
    target.setAttribute('aria-label','Choose a point on the game screen. Move with arrow keys, then press Enter.');
    const cursor = {x:.5,y:.5};
    pointer.hidden = !keyboard;
    target.append(image,pointer);
    position(pointer,cursor);
    target.onkeydown = event=>{
      const key = event.key;
      if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) return;
      event.preventDefault();
      pointer.hidden = false;
      const dim = key === 'ArrowLeft' || key === 'ArrowRight' ? 'x' : 'y';
      cursor[dim] = Math.max(0, Math.min(1, cursor[dim] + (key === 'ArrowLeft' || key === 'ArrowUp' ? -.05 : .05)));
      position(pointer,cursor);
    };
    footer.append(clock,action('I’d wait',()=>finish(null),'outline'));
    show('turn',person(i)+' · Where would you tap?',target,footer);
    target.focus({preventScroll:true});
    const started = performance.now();
    function finish(point) {
      if (!dialog.open || !target.isConnected) return;
      clearInterval(tick);
      answers.push(firstChoice(performance.now()-started,point));
      if (i===0) consent(1);
      else compare();
    }
    tick = setInterval(()=>{
      const left = Math.ceil((limit - (performance.now()-started))/1000);
      if (left<=0) return finish(null);
      clock.textContent = left === 1 ? '1 second' : left + ' seconds';
    },50);
  }

  // Use the exact image from the turn. The marker always sits inside a
  // wrapper the size of the displayed image, with no caption or padding.
  function resultPhoto(i) {
    const photo = element('span',null,'pair-image');
    const img = images[i];
    img.alt = screens[i].frame.alt;
    photo.append(img);
    if (answers[i].action === 'Tapped') {
      const marker = element('i',String(i+1),'pair-marker');
      marker.setAttribute('aria-hidden','true');
      position(marker,answers[i]);
      photo.append(marker);
    }
    return photo;
  }

  function zoom(i) {
    enlarged = i;
    const {title,credit,frame} = screens[i];
    const choice = answers[i];
    const photo = resultPhoto(i);
    photo.style.setProperty('--aspect',images[i].naturalWidth / images[i].naturalHeight);
    const controls = element('div',null,'pair-tools');
    controls.append(action('Back to results',()=>compare(i),'outline'));
    const marker = photo.querySelector('.pair-marker');
    if (marker) {
      controls.append(action('Hide marker',event=>{
        marker.hidden = !marker.hidden;
        event.currentTarget.textContent = marker.hidden ? 'Show marker' : 'Hide marker';
      },'outline'));
    }
    show('zoom',person(i)+' · '+choice.action,controls,
      element('p',[title,credit,frame.label].filter(Boolean).join(' · ')),photo);
    if (marker) content.append(element('small','Tap position · '+Math.round(100*choice.x)+'% from the left, '+
      Math.round(100*choice.y)+'% from the top.'));
  }

  function compare(returnTo) {
    const cards = element('div',null,'pair-cards');
    screens.forEach(({title,credit,frame},i)=>{
      const card = element('article');
      const button = action('',()=>zoom(i),'pair-enlarge');
      button.setAttribute('aria-label',['Enlarge '+person(i),title,credit,frame.label].filter(Boolean).join(' · '));
      button.append(resultPhoto(i),element('span','Enlarge','pair-open'));
      card.append(element('b',person(i)+' · '+answers[i].action),button,element('h3',title),element('p',credit));
      cards.append(card);
    });
    const buttons = element('footer');
    buttons.append(action('Swap builds and retry',()=>{
      screens.reverse();
      onSwap();
      answers.length = images.length = 0;
      consent(0);
    },'outline'),action('Finish & clear',close));
    show('results','Compare first choices',cards,
      element('p','What did you expect? What was hard to find?'),
      element('small','Two practice turns can reveal confusion. They cannot tell you which build is better.'),buttons);
    if (returnTo != null) cards.children[returnTo].querySelector('button').focus();
  }
  dialog.showModal();
  consent(0);
  return close;
}
