// Runs in the selected, trusted local game frame only. As on 52in1,
// count a canvas draw at most once per animation frame, never idle RAFs.
// A draw is an estimate of rendering cadence, not proof of presentation.
export function observeGame({path, family, phaseEvent, hold}) {
  if (window === top || location.pathname !== path) return;
  if (family === 'race') {
    const url = new URL(location.href);
    url.searchParams.set('inspect','1');
    history.replaceState(null,'',url);
  }
  const stamps = window.firstTapLab = {};
  // The game may use its own replay clock. Keep the browser's original
  // monotonic time so a pause in drawing cannot disappear from the sample.
  const clock = performance.now.bind(performance);
  const origin = performance.timeOrigin;
  const now = () => origin + clock();
  addEventListener('load', () => stamps.pageLoaded = now());
  addEventListener(phaseEvent,e=>{
    if (['loaded','countdown','control','pause'].includes(e.detail)) stamps[e.detail] ??= now();
  });
  const data = {draws:[],hidden:false};
  let armed = false, surface, last, nextCheck = 0;
  const visible = canvas => canvas?.isConnected && canvas.clientWidth >= innerWidth*.45 &&
    canvas.clientHeight >= innerHeight*.25 &&
    canvas.checkVisibility({visibilityProperty:true, opacityProperty:true});
  window.probeFrames = {
    arm() {
      if (document.hidden || !navigator.maxTouchPoints || !matchMedia('(pointer:coarse)').matches ||
          !/Android|iPhone/.test(navigator.userAgent)) throw Error('Expected a visible phone game.');
      armed = true;
      // Some builds replace their document while booting, which also
      // removes window listeners. Reattach to the playable document.
      addEventListener('visibilitychange', visibility);
      addEventListener('pointerdown', touch, true);
      const load=performance.getEntriesByType('navigation')[0]?.loadEventStart;
      const pageLoaded=load>0?origin+load:stamps.pageLoaded;
      return {ready:now(),pageLoaded,control:family==='race'?stamps.control:undefined};
    },
    finish() {
      armed = false;
      if (!visible(surface) || document.hidden) data.hidden=true;
      return {...data,elapsed:clock()-data.start};
    },
  };
  function visibility() { if (armed && document.hidden) data.hidden=true; }
  function touch(e) {
    if (!e.isTrusted || e.pointerType !== 'touch') return;
    stamps.input ??= now();
    if (stamps.control && e.target.closest(hold)) stamps.active ??= now();
    if (armed) data.start ??= clock();
  }
  addEventListener('pointerdown', touch, true);
  function see(canvas, kind) {
    if (!armed || data.start == null || (surface && surface !== canvas)) return;
    const stamp = document.timeline.currentTime;
    if (stamp == null || last === stamp) return;
    if (!surface) {
      if ((family==='engine' && canvas.id!=='screen') || !visible(canvas)) return;
      surface = canvas;
      data.renderer=kind;
    }
    if (!surface.isConnected || data.draws.length>=12000) return;
    last = stamp;
    const elapsed = clock() - data.start;
    if (elapsed >= nextCheck) {
      if (!visible(surface)) data.hidden=true;
      nextCheck=elapsed+1000;
    }
    if (elapsed<15000) data.draws.push(elapsed);
  }
  function watch(proto, method, kind) {
    const draw = proto?.[method];
    if (!draw) return;
    proto[method] = function(...args) {
      const value = draw.apply(this,args);
      if (armed) see(this.canvas,kind);
      return value;
    };
  }
  watch(window.GPUCanvasContext?.prototype,'getCurrentTexture','WebGPU');
  for (const [proto,name] of [[window.WebGL2RenderingContext?.prototype,'WebGL2'],[window.WebGLRenderingContext?.prototype,'WebGL']]) {
    for (const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) watch(proto,key,name);
  }
  if (family==='engine') watch(window.CanvasRenderingContext2D?.prototype,'drawImage','Canvas 2D');
}

export function frameStats({draws, elapsed, hidden, renderer}) {
  if (hidden || !Number.isFinite(elapsed) || elapsed < 15000 || !draws?.length || !renderer) {
    throw Error('Expected a complete visible 15-second draw sample. '+JSON.stringify({duration:elapsed,hidden,draws:draws?.length,renderer}));
  }
  const frames=Array(15).fill(0), gaps=[];
  let previous=0;
  for (const value of draws) {
    if (!Number.isFinite(value) || value < previous || value>=15000) throw Error('Invalid draw timing.');
    frames[Math.floor(value/1000)]++;
    gaps.push(value-previous);
    previous=value;
  }
  gaps.push(15000-previous);
  gaps.sort((a,b)=>a-b);
  return {renderer,frames,worst:gaps.at(-1),p95:gaps[Math.ceil(.95*gaps.length)-1],
    stalls:gaps.filter(v=>v>100.5).length};
}
