// Made-up renderer calls and times only. No browser or game checkout.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { frameStats, observeGame } from '../tools/bench/frames.mjs';
import { performanceSummary } from '../src/performance.js';

const sample = {renderer:'Canvas 2D',elapsed:15000,hidden:false,draws:[10,999,1000,14999]};

test('draw bins include the edges of play and keep empty seconds', () => {
  const run = frameStats(sample);
  assert.deepEqual(run.frames,[2,1,...Array(12).fill(0),1]);
  assert.equal(run.worst,13999);
  assert.equal(run.stalls,2);
  const draws = Array.from({length:19},(_,i)=>(i+1)*500.25);
  const edges = frameStats({...sample,draws});
  assert.equal(edges.p95,500.25);
  assert.equal(edges.worst,15000-draws.at(-1));
});

test('use the unrounded gap both for stalls and for the motion rating', () => {
  for (const [gap,stalls,rating] of [[100.5,0,'Smooth'],[100.51,1,'Check'],[249.99,1,'Check'],[250,1,'Rough']]) {
    const draws = Array.from({length:850},(_,i)=>gap+(15000-gap)*i/850);
    const run = frameStats({...sample,draws});
    assert.equal(run.worst,gap);
    assert.equal(run.stalls,stalls);
    assert.equal(performanceSummary([run]).rating,rating);
  }
});

test('a partial, hidden, empty or mistimed trace cannot produce a reading', () => {
  for (const patch of [{elapsed:14999},{elapsed:NaN},{hidden:true},{renderer:null},{draws:[]},
    {draws:[-1]},{draws:[0,15000]},{draws:[1,0]},{draws:[NaN]}]) {
    assert.throws(()=>frameStats({...sample,...patch}));
  }
});

// Model the engine replacing its document at startup. Window listeners
// disappear. The renderer prototype, time origin and navigation entry survive.
function engine() {
  const events = new Map();
  const screen = {id:'screen',isConnected:true,clientWidth:412,clientHeight:839,checkVisibility:()=>true};
  class Canvas {
    constructor(canvas) { this.canvas = canvas; }
    drawImage() { return true; }
  }
  const page = {
    top:{}, location:{pathname:'/games/example.html'}, innerWidth:412, innerHeight:839,
    document:{hidden:false,timeline:{currentTime:0}},
    navigator:{userAgent:'Android',maxTouchPoints:1}, matchMedia:()=>({matches:true}),
    performance:{timeOrigin:5000,now:()=>page.time,getEntriesByType:()=>[{loadEventStart:90}]},
    addEventListener:(name,listener)=>events.set(name,listener),
    CanvasRenderingContext2D:Canvas,
  };
  page.window = page;
  runInNewContext('('+observeGame+')({path:location.pathname,family:"engine"})',page);
  events.clear();
  page.time = 100;
  page.performance.now = ()=>0; // a game replay clock cannot conceal a stall
  assert.equal(page.probeFrames.arm().pageLoaded,5090);
  const touch = (isTrusted=true,pointerType='touch') => events.get('pointerdown')({isTrusted,pointerType});
  const draw = (elapsed,stamp,other) => {
    page.time = 100+elapsed;
    page.document.timeline.currentTime = stamp;
    assert.ok(new Canvas(other ? {...screen,...other} : screen).drawImage());
  };
  const finish = () => { page.time = 15100; return page.probeFrames.finish(); };
  return {page,events,screen,touch,draw,finish};
}

test('after document replacement count one game draw per refresh from the trusted game touch', () => {
  const {touch,draw,finish} = engine();
  touch(false);
  touch(true,'mouse');
  draw(0,0);
  touch();
  draw(12,1);
  draw(17,1);
  draw(1020,2);
  draw(15000,3);
  const trace = finish();
  assert.deepEqual([...trace.draws],[12,1020]);
  assert.equal(trace.elapsed,15000);
  assert.deepEqual(frameStats(trace).frames,[1,1,...Array(13).fill(0)]);
});

test('offscreen buffers, hidden canvases and a hidden tab cannot stand in for gameplay', () => {
  const {draw,touch,finish} = engine();
  touch();
  draw(5,1,{id:'minimap'});
  draw(10,2,{clientWidth:20});
  draw(15,3,{isConnected:false});
  draw(20,4,{checkVisibility:()=>false});
  assert.throws(()=>frameStats(finish()),/complete visible/);
  const hidden = engine();
  hidden.touch();
  hidden.draw(20,1);
  hidden.page.document.hidden = true;
  hidden.events.get('visibilitychange')();
  hidden.page.document.hidden = false;
  assert.throws(()=>frameStats(hidden.finish()),/complete visible/);
});

test('a connected canvas drawing at 60 fps still fails if it disappears during play or at the end', () => {
  for (const lastOnly of [false,true]) {
    const {screen,touch,draw,finish} = engine();
    touch();
    for (let i=0; i<900; i++) {
      screen.checkVisibility = () => lastOnly || i<60 || i>=180;
      draw(i*1000/60,i);
    }
    // Isolate the recurring check from the final check.
    screen.checkVisibility = () => !lastOnly;
    const sample = finish();
    assert.equal(sample.hidden,true);
    assert.throws(()=>frameStats(sample),/complete visible/);
  }
});
