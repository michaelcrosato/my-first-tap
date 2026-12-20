import { readFileSync } from 'node:fs';

// Use the same puzzle and measurement code in a checkout and on Pages.
// All addresses resolve from play/, even inside a repository subdirectory.
export function gamePages() {
  const example = file => readFileSync(new URL('../examples/site/' + file, import.meta.url), 'utf8');
  return {
    '/play/': example('index.html')
      .replace('<html lang="en">', '<html lang="en" data-demo>')
      .replace('src="/examples/site/game.js"', 'src="./game.js"'),
    '/play/game.js': example('game.js').replace('../../first-tap.js', '../first-tap.js'),
  };
}
