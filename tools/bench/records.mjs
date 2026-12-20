// Only this subset of completed local game measurements can go into the
// public demo. Drop all paths, movement proofs, draw times and browser logs.
import { frameStats } from './frames.mjs';
import { isDeepStrictEqual } from 'node:util';

export const runKey = b=>b.id+(b.arm?'-'+b.arm:'');
const number = n => Number.isFinite(n) && n>=0;
const renderers = ['WebGL','WebGL2','WebGPU','Canvas 2D'];

export function checkedRun(raw, build, digest, profile) {
  if (raw?.key!==runKey(build) || raw.digest!==digest || raw.capture!==false ||
      raw.hidden!==false || !isDeepStrictEqual(raw.profile,profile) ||
      !Number.isFinite(Date.parse(raw.date)) || !Array.isArray(raw.proof) ||
      raw.proof.length!==2 || !raw.proof.every(s=>typeof s==='string' && s.length>0)) {
    throw Error('Expected a completed run on this exact local build and profile.');
  }
  const {lcp,usable,loaded,control,renderer}=raw.metrics ?? {};
  if ((lcp!==null && !number(lcp)) || ![usable,loaded,control].every(number) || control<loaded ||
      !renderers.includes(renderer)) throw Error('Check the game timing and renderer.');
  const sample=frameStats({draws:raw.draws,elapsed:raw.elapsed,hidden:raw.hidden,renderer});
  for (const [k,v] of Object.entries(sample)) {
    if (!isDeepStrictEqual(v,raw.metrics[k])) throw Error('The draw trace disagrees with '+k+'.');
  }
  // Locate the start of the longest interruption in this measured run.
  // It may begin before the first frame or end at the 15-second cutoff.
  const times=[0,...raw.draws,15000];
  const at=times.findIndex((time,i)=>i>0 && time-times[i-1]===sample.worst);
  return {lcp,usable,loaded,control,...sample,worstAt:times[at-1]};
}

export function publicProfile(profile,site){
  const {device,width,height,cpu,mbps,latency,browser} = profile;
  if (device!=='Pixel 7' || width!==412 || height!==839 || cpu!==site.cpu || mbps!==site.mbps ||
      latency!==site.latency || typeof browser!=='string' || !/^Chromium \d+(\.\d+){1,3}$/.test(browser)) {
    throw Error('The cold start device or browser profile changed.');
  }
  return {device,width,height,cpu,mbps,latency,browser};
}
