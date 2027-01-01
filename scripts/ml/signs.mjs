// Does a value shown under a formula belong there? Its sign stands in the formula, or `signs` explains it. A filled-in index is fine: z_1 under z_k.
//   strange(key, formula) → null, or the letter or word that stands nowhere. formula: { tex, signs } of page.js
import { marked, plain, signsOf } from '../../src/ml/stage/tex.js';

const GREEK = 'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega ell nabla'.split(' ');
const spelled = new RegExp(`^(d?)(${[...GREEK].sort((a, b) => b.length - a.length).join('|')})$`);
const WORD = /\\(?:text|textbf|textit|mathrm|operatorname\*?)\s*\{([^{}]*)\}/g;

/** The names in a piece of TeX: Greek ones, single letters, and words that are written as one (\mathrm{KL}). */
function namesOf(tex) {
  const words = [], rest = tex.replace(WORD, (_, w) => { words.push(w.trim()); return ' '; });
  const greek = [...rest.matchAll(/\\([a-zA-Z]+)/g)].map((m) => m[1]).filter((c) => GREEK.includes(c));
  return { greek, words, runs: [...rest.replace(/\\[a-zA-Z]+/g, ' ').matchAll(/[a-zA-Z]+/g)].map((m) => m[0]) };
}
const withoutIndex = (tex) => tex.replace(/[_^]\s*(\{(?:[^{}]|\{[^{}]*\})*\}|\\[a-zA-Z]+|[^\s{}])/g, ' ');

export function strange(key, { tex, signs = [] }) {
  if (signs.some(([s]) => plain(s) === plain(key))) return null;                            // explained beside the formula
  const [sign] = signsOf({ [key]: 0 }, signs);
  if (marked(tex, [sign]).includes('\\htmlData')) return null;                              // stands there as it is
  const there = namesOf(tex), letters = new Set(there.runs.join('')), mine = namesOf(withoutIndex(sign.tex)), at = (word) => there.words.some((w) => w === word || w.split(/\s+/).includes(word)) || there.runs.some((r) => r.includes(word));
  for (const w of mine.words) if (!at(w)) return w;
  for (const g of mine.greek) if (!there.greek.includes(g)) return g;
  for (const run of mine.runs) {
    const [, , name] = run.match(spelled) ?? [];                                            // mu, and dmu for a derivative
    if (name) { if (!there.greek.includes(name)) return name; continue; }
    const d = run.match(/^d([a-zA-Z])$/)?.[1];                                              // dL, du: the letter counts
    if (d && !at(run)) { if (!letters.has(d)) return d; continue; }
    if (run.length > 1 ? !at(run) : !letters.has(run) && !at(run)) return run;
  }
  return null;
}
