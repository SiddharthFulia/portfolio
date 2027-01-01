// What a model's code reaches for outside itself. Read from the parsed code, so words in comments, texts and names of
// fields don't count: “a window. Then” in a sentence is no use of window, `window.scrollTo(0)` is one.
import { createRequire } from 'node:module';

const need = createRequire(import.meta.url), espree = need('espree'), { analyze } = need('eslint-scope');

/** Every name that the code takes from its surroundings, as [name, line]: `Math` too, and for a field of Math, Date, performance and globalThis the field with it: `Math.random`. */
export function taken(source) {
  const tree = espree.parse(source, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true }), list = [];
  const above = new Map();                                 // the node around a name, to see the field that is read
  (function walk(node) {
    for (const key in node) {
      if (key === 'loc' || key === 'range') continue;
      for (const kid of Array.isArray(node[key]) ? node[key] : [node[key]]) if (kid && typeof kid.type === 'string') { above.set(kid, node); walk(kid); }
    }
  })(tree);
  const { globalScope } = analyze(tree, { ecmaVersion: 2022, sourceType: 'module' });
  for (const { identifier: id } of globalScope.through) {
    const up = above.get(id), field = up?.type === 'MemberExpression' && up.object === id ? (up.computed ? up.property.value : up.property.name) : null;
    list.push([field && ['Math', 'Date', 'performance', 'globalThis', 'self'].includes(id.name) ? `${id.name}.${field}` : id.name, id.loc.start.line]);
  }
  return list;
}

const ELSEWHERE = /^(document|window|self|navigator|location|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|postMessage|importScripts|alert|requestAnimationFrame|process|require|module|exports|Buffer|__dirname|__filename)\b|^globalThis\b/;
/** What is wrong with it, as sentences for the test. */
export function outside(source, file = 'model.js') {
  const wrong = [];
  for (const [name, line] of taken(source)) {
    const why = name === 'Math.random' || name === 'crypto' ? 'take rng, so that the same seed gives the same run' : /^(Date|performance)\b/.test(name) ? 'run.js watches the time' : ELSEWHERE.test(name) ? 'not every place has it: a model also runs in a worker and on the server' : null;
    if (why) wrong.push(`${file}, line ${line}, uses ${name}: ${why}`);
  }
  return wrong;
}
