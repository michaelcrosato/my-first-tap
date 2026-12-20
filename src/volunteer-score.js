// These checks run unchanged in the command line and the offline report.
// Keep the function self-contained so the report can embed it without a bundler.
export function scoring() {
  const percentage = n => Number.isInteger(n) && n >= 0 && n <= 100;
  const validText = s => typeof s === 'string' && s.trim() && s.length <= 1500;

  function checkAnswer(answer, {width, height}) {
    if (!answer || !shape(answer, ['taps','wait','nothing','expected','matches','obstacle','confidence','unsure']) || !Array.isArray(answer.taps) || !percentage(answer.wait) || !percentage(answer.nothing)
        || !percentage(answer.confidence) || !['expected','matches','obstacle','unsure'].every(k => validText(answer[k]))) return false;
    let sum = answer.wait + answer.nothing;
    const points = new Set();
    for (const point of answer.taps) {
      if (!point || Object.keys(point).length !== 3) return false;
      const {x,y,chance} = point;
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= width || y < 0 || y >= height
        || !percentage(chance) || !chance || points.has(x+','+y)) return false;
      sum += chance;
      points.add(x+','+y);
    }
    return sum === 100;
  }

  const fail = () => { throw Error('Check the complete volunteer code, study version, date and consent.'); };
  const shape = (obj, keys) => obj && Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k));
  const within = (n, upper) => Number.isInteger(n) && n >= 0 && n < upper;

  function validate(study, row) {
    if (!shape(row,['kind','id','consent','date','familiar','match','quote','answers']) ||
        row.kind !== 'volunteers' || row.id !== study.id || row.consent !== true || typeof row.quote !== 'boolean' ||
        !['yes','no','unsure'].includes(row.familiar) || !['yes','partly','no','unsure'].includes(row.match) ||
        !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0,10) !== row.date ||
        !Array.isArray(row.answers) || row.answers.length !== study.screens.length) fail();
    row.answers.forEach((answer,i) => {
      const {width,height} = study.screens[i];
      const tap = answer?.action === 'tap';
      if (!shape(answer,tap ? ['action','ms','words','x','y'] : ['action','ms','words']) ||
          !['tap','wait','nothing'].includes(answer.action) ||
          (tap && (!within(answer.x,width) || !within(answer.y,height))) ||
          (answer.action === 'nothing' ? answer.ms !== 5000 : !within(answer.ms,5000)) ||
          !Array.isArray(answer.words) || answer.words.length !== 3 ||
          answer.words.some(w => typeof w !== 'string' || w.length > 180)) fail();
    });
    return row;
  }

  function decode(study, code, now = new Date().toISOString().slice(0,10)) {
    if (typeof code !== 'string' || code.length > 150000 || !/^FT1\.[a-zA-Z0-9_-]+$/.test(code)) fail();
    let row;
    try {
      const binary = atob(code.slice(4).replaceAll('-', '+').replaceAll('_', '/'));
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      row = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
    } catch { fail(); }
    validate(study,row);
    const age = (Date.parse(now) - Date.parse(row.date)) / 86_400_000;
    if (age < 0 || age >= 90) fail();
    return row;
  }

  function mostLikely(answer, screen) {
    if (!checkAnswer(answer,screen)) return null;
    const choices = [
      ...answer.taps.map(p => ({ action:'tap', ...p })),
      {action:'wait',chance:answer.wait}, {action:'nothing',chance:answer.nothing},
    ];
    return choices.sort((a,b) => b.chance - a.chance)[0];
  }

  // Fix a hit rule before volunteers arrive. Two points on the same named
  // control match. Elsewhere allow a finger's width, scaled to the screen.
  function agrees(screen, prediction, actual) {
    if (!prediction) return null;
    if (prediction.action !== actual.action) return false;
    if (actual.action !== 'tap') return true;
    const t = screen.target;
    const inTarget = p => t && p.x >= t.x && p.x < t.x + t.width && p.y >= t.y && p.y < t.y + t.height;
    if (inTarget(prediction) || inTarget(actual)) return inTarget(prediction) && inTarget(actual);
    return Math.hypot(prediction.x - actual.x, prediction.y - actual.y) <= Math.min(screen.width,screen.height) * .05;
  }

  return { validate, decode, checkAnswer, validText, mostLikely, agrees };
}

export const { validate, decode, checkAnswer, validText, mostLikely, agrees } = scoring();
