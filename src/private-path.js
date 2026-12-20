import { lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Check the written path and any symlink in the part that already
// exists. A private folder must not point back into the public tree.
const root = fileURLToPath(new URL('../',import.meta.url));
export function privatePath(file) {
  const full = resolve(file);
  let parent = full;
  while (parent !== dirname(parent) && !lstatSync(parent,{throwIfNoEntry:false})) parent = dirname(parent);
  const physical = resolve(realpathSync(parent),relative(parent,full));
  for (const candidate of [full,physical]) {
    const rel = relative(root,candidate);
    if (!isAbsolute(rel) && !rel.startsWith('private' + sep) && !rel.startsWith('..' + sep)) {
      throw Error('Use a private/ folder for responses and reports.');
    }
  }
  return full;
}
