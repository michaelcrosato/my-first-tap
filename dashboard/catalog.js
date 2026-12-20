// Package only a build's own registered screenshots. Exact bytes are pinned
// at capture time, and the deployed URL includes both build and file identity.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { imageSize } from '../src/predict.js';

const lists = {ferry:'ferries',race:'racing',engine:'engine'};
const bytes = path => readFileSync(new URL(path,import.meta.url));
const text = s => typeof s === 'string' && s.trim().length > 0;

export function bundleBuilds(records, load = bytes) {
  const files = new Map(), ids = new Set(), links = new Set(), photos = new Set();
  const catalog = records.map(build => {
    const {id,title,family,model,effort,version,link,buildPath,frames} = build;
    const fail = reason => {throw Error('Check game build '+id+' · '+reason);};
    if (!/^[a-z0-9-]+$/.test(id) || !Object.hasOwn(lists,family) || ids.has(id) || links.has(link)) fail('identity');
    if (!text(title) || !text(model) || !(effort===null || text(effort)) || !(version===null || text(version))) fail('credit');
    if (!/^https:\/\/52in1\.com\/g\/[a-z0-9-]+$/.test(link) || !/^games\/[\w./-]+\.html$/.test(buildPath) || buildPath.includes('..')) fail('source');
    if (!Array.isArray(frames) || frames.length < 2) fail('pictures');
    ids.add(id);
    links.add(link);
    return {id,title,family,model,effort,version,link,frames:frames.map(f => {
      const {label,alt,file,sha256,source} = f;
      const dir = 'images/builds/'+id+'/';
      if (!text(label) || !text(alt) || !file.startsWith(dir) || !/^[\w-]+\.(jpg|png)$/.test(file.slice(dir.length))) fail('image path');
      if (source !== buildPath && source !== 'covers/'+id+'/'+file.slice(dir.length)) fail('wrong source');
      const data = load(file);
      if (createHash('sha256').update(data).digest('hex') !== sha256) fail('file differs from original');
      if (photos.has(sha256)) fail('duplicate image');
      photos.add(sha256);
      const {width,height} = imageSize(data);
      const output = dir + sha256 + (data[0] === 255 ? '.jpg' : '.png');
      files.set(output,data);
      return {file:output,label,alt,width,height};
    })};
  });
  files.set('catalog.json',JSON.stringify(catalog));
  return files;
}

export function buildFiles() {
  const records = Object.entries(lists).flatMap(([family,name]) => {
    const items = JSON.parse(bytes('data/'+name+'.json'));
    if (items.length < 2 || items.some(b=>b.family !== family)) throw Error('Check '+name+' build list.');
    return items;
  });
  return bundleBuilds(records);
}
