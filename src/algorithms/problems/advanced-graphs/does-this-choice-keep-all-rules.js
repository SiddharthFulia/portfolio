const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const word = (x) => `${Math.abs(x)} ${x > 0 ? 'on' : 'off'}`
const holdsIn = (on) => (x) => on[Math.abs(x) - 1] === x > 0
const SWITCHES = { type: 'grid', look: 'table', label: 'switches' }
const RULES = { type: 'grid', look: 'table', label: 'rules: one half or the other' }
const switches = (on, tone = {}) => ({ rows: [on.map((x) => (x ? 'on' : 'off'))], top: upTo(on.length).map((i) => `${i + 1}`), left: ['is'], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((x) => [0, Math.abs(x) - 1])])) })
const table = (rules, tone = {}) => ({ rows: rules.length ? rules.map((r) => r.map(word)) : [['–', '–']], left: upTo(Math.max(1, rules.length)).map((i) => `${i + 1}`), tone })

export default {
  rank: 17013,
  title: 'Which rule does this setting break',
  known: ['checking a 2-SAT assignment'],
  also: ['does this choice keep all rules', 'verify a 2-SAT solution', 'first unsatisfied clause', 'two-literal clauses'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'advanced-graphs': 'is-it-right', bits: 'bit-basics' },
  tags: ['strong components', 'graph'],
  topics: ['graphs'],
  about: 'The switches of a greenhouse are set, and there is a list of rules with an “or” in each. Find the first rule that is broken.',

  task: [
    'A greenhouse has switches for heating, window, lamps and more, numbered from 1. `on[i]` tells whether switch `i + 1` is on.',
    'Each rule `[a, b]` has two halves with an **or** between them. A number above 0 says that this switch is on, one below 0 that it is off: `[-4, 2]` means “switch 4 is off **or** switch 2 is on”. A rule is kept if **at least one** half is true. Both halves may name the same switch.',
    'Return the number of the first rule that is broken, counted from 1. If all are kept, return `0`.',
  ],
  call: {
    name: 'firstBrokenRule',
    takes: {
      on: { type: 'bool[]', label: 'Is it on?', least: 1, upTo: 100000, most: 6 },
      rules: { type: 'int[][]', label: 'Rules', min: -100000, max: 100000, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ on, rules }) {
      for (const rule of rules) {
        if (rule.length !== 2) return 'Each rule needs two halves, such as [-4, 2].'
        for (const x of rule) if (x === 0 || Math.abs(x) > on.length) return `There is no switch ${Math.abs(x)}. They have the numbers 1 to ${on.length}.`
      }
    },
  },
  examples: [
    { in: { on: [true, false, true, true, false], rules: [[2, 4], [-5, 1], [-1, 3], [5, -2], [-4, 2], [5, 5]] }, out: 5, why: 'Rule 5 wants switch 4 off or switch 2 on. But 4 is on and 2 is off, so neither half is true. Rule 6 is broken as well, but it comes later.' },
    { in: { on: [false, true, true], rules: [[3, 2], [1, -1], [-1, 3]] }, out: 0, why: 'In rule 1 both halves are true, and that is fine. Rule 2 is always kept: switch 1 is on or off.' },
    { in: { on: [false, true], rules: [[-2, -2], [1, 2]] }, out: 1, why: 'Rule 1 says twice that switch 2 is off. It is on, so the rule is broken.' },
  ],
  limits: [
    { is: '1 to 100,000 switches', so: 'Look up the state of a switch by its number. Do not search for it.' },
    { is: '0 to 100,000 rules', so: 'Look at each rule once and stop at the first broken one.' },
    { is: 'Halves from -100,000 to 100,000, never 0', so: 'There is no switch 0, because you could not tell its “on” from its “off”.' },
  ],
  hints: [
    'When is “this or that” wrong? There is only one of the four cases.',
    'Write a small function that says for a number such as `-4` whether it is true. It needs the sign and the switch.',
    'The switches are counted from 1 and the list from 0. And the answer is counted from 1 again. At which two places do you have to think of that?',
  ],
  asks: {
    views: { on: SWITCHES, rules: RULES },
    *steps({ on, rules }) {
      yield { say: 'Five switches: 1, 3 and 4 are on. And six rules. Each is kept if one of its halves is true.', on: switches(on), rules: table(rules) }
      yield { say: 'Rule 1: switch 2 is not on, but 4 is. One half is enough, so the rule is kept.', on: switches(on, { now: [2, 4] }), rules: table(rules, { bad: [[0, 0]], good: [[0, 1]] }) }
      yield { say: 'Rule 2: switch 5 is off and 1 is on. Both halves are true. That is fine too, “or” does not mean “only one”.', on: switches(on, { now: [5, 1] }), rules: table(rules, { good: [[1, 0], [1, 1]] }) }
      yield { say: 'Rule 5: switch 4 is not off, and 2 is not on. Nothing is true here, so this is the first broken rule.', on: switches(on, { now: [4, 2] }), rules: table(rules, { bad: [[4, 0], [4, 1]] }) }
    },
  },
  hidden: [
    { name: 'No rule at all', in: { on: [false], rules: [] }, breaks: 'Code that looks at the first rule without asking. Without rules nothing can be broken.' },
    { name: 'The very first rule', in: { on: [false, false, true], rules: [[1, 2], [3, 1]] }, breaks: 'Counting rules from 0. Then this would be the same answer as “all kept”.', catches: ['Counts the rules from 0'] },
    { name: 'Both halves are true', in: { on: [true, true, false], rules: [[1, 2], [-3, 2], [-3, -3]] }, breaks: 'Asking for exactly one true half. In all three rules both are true.', catches: ['Wants exactly one half to be true'] },
    { name: 'Only one half is true', in: { on: [false, true, false, true], rules: [[1, 2], [4, 3], [-4, -3]] }, breaks: 'Asking for both halves. In each rule only one is true, and that is enough.', catches: ['Wants both halves to be true'] },
    { name: 'The sign decides', in: { on: [true, false, true], rules: [[-2, 2], [-2, -3], [3, -1], [-1, -3]] }, breaks: 'Forgetting the minus. With -2 and -3 the rule asks for switches that are off.', catches: ['Overlooks the minus'] },
    { name: 'The same switch twice', in: { on: [true, false, true], rules: [[1, 1], [2, 2], [-3, -3]] }, breaks: 'Taking a rule with the same switch twice for one that is always kept. `[2, 2]` says that 2 has to be on.', catches: ['Skips rules with one switch only'] },
    { name: 'Three broken rules', in: { on: [false, true, false, false], rules: [[2, 4], [4, 3], [-2, 2], [1, -2], [4, 1]] }, breaks: 'Going on after the first hit and keeping the last one, or counting how many are broken.', catches: ['Returns the last broken rule', 'Returns how many are broken'] },
    { name: 'The last switch', in: { on: [false, false, false, true], rules: [[4, 1], [-3, 4], [3, -4]] }, breaks: 'Looking one place too far in the list. Switch 4 stands at place 3.', catches: ['Looks one place too far'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const on = r.list(n, () => r.chance(0.5)); return { on, rules: [...r.list(n - 9, () => kept(r, on)), ...r.list(9, () => broken(r, on))] } }, want: ({ rules }) => rules.length - 8, breaks: 'Searching the switches for each rule. And only the ninth rule from the end is the first one that is broken.', catches: ['Wants exactly one half to be true', 'Returns the last broken rule'] },
    { name: 'Largest size, all are kept', size: 100000, make: (r, n) => { const on = r.list(n, () => r.chance(0.5)); return { on, rules: r.list(n, () => kept(r, on)) } }, want: () => 0, breaks: 'Asking for too much. In about half of these rules both halves are true, in the others only one is.', catches: ['Wants both halves to be true', 'Overlooks the minus'] },
    { name: 'Largest size, only the last one', size: 100000, make: (r, n) => { const on = r.list(n, () => r.chance(0.5)); on[n - 1] = false; on[0] = true; return { on, rules: [...r.list(n - 2, () => kept(r, on)), [-n, 1], [n, n]] } }, want: ({ rules }) => rules.length, breaks: 'Stopping one rule too early, or counting from 0.', catches: ['Counts the rules from 0', 'Skips rules with one switch only'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 5), on = r.list(size, () => r.chance(0.5)), half = () => (r.chance(0.5) ? 1 : -1) * r.int(1, size)
    return { on, rules: r.list(n ?? r.int(0, 7), () => (n || r.chance(0.5) ? kept(r, on) : [half(), half()])) }
  },
  worst: (n) => ({ on: Array(n).fill(true), rules: upTo(n).map((i) => [-1 - i, n - i]) }),

  approaches: [
    {
      id: 'ask-both-halves',
      name: 'Ask each rule whether one half is true',
      time: 'O(m)', space: 'O(1)',
      cost: 'For each of the m rules at most two switches are looked up. With 100,000 rules that makes 200,000 looks, and it ends at the first broken one.',
      idea: [
        'A small function says whether a half is true. If the number is above 0, its switch has to be on, otherwise off. Switch `s` stands at place `s - 1` of the list.',
        'Go through the rules from the front. “This or that” is wrong in one case only: when both halves are wrong. At the first rule with two wrong halves return its number, counted from 1. If none is found, return 0.',
      ],
      right: 'A rule is broken exactly when neither half is true, and this is what the check asks. The rules are read in their order, so the first hit is the first broken rule.',
      use: 'Always, if all you want is a yes or no, or the number of the rule.',
      views: { on: SWITCHES, rules: RULES },
      *steps({ on, rules }) {
        const holds = holdsIn(on), done = []
        for (const [i, [a, b]] of rules.entries()) {
          const yes = [a, b].map(holds), tone = { good: yes.flatMap((y, k) => (y ? [[i, k]] : [])), bad: yes.flatMap((y, k) => (y ? [] : [[i, k]])), kept: [...done] }
          const fact = (x) => `switch ${Math.abs(x)} is ${on[Math.abs(x) - 1] ? 'on' : 'off'}`
          if (!yes[0] && !yes[1]) { yield { at: ['check', 'broken'], say: `Rule ${i + 1} wants ${word(a)} or ${word(b)}. But ${fact(a)}${Math.abs(a) === Math.abs(b) ? '' : ` and ${fact(b)}`}. It is broken, return ${i + 1}.`, vars: {}, on: switches(on, { now: [a, b] }), rules: table(rules, tone) }; return i + 1 }
          yield { at: 'check', say: `Rule ${i + 1} wants ${word(a)} or ${word(b)}. ${yes[0] && yes[1] ? 'Both are true' : `${yes[0] ? 'The first' : 'The second'} half is true`}, so it is kept.`, vars: {}, on: switches(on, { now: [a, b] }), rules: table(rules, tone) }
          done.push([i, 0], [i, 1])
        }
        yield { at: 'end', say: rules.length ? 'No rule was broken. Return 0.' : 'There is no rule, so none is broken. Return 0.', vars: {}, on: switches(on), rules: table(rules, { kept: done }) }
        return 0
      },
      code: {
        python: `
def first_broken_rule(on, rules):
    def holds(half):
        return on[half - 1] if half > 0 else not on[-half - 1]

    for i, (a, b) in enumerate(rules):
        if not holds(a) and not holds(b):      #@ check
            return i + 1                       #@ broken
    return 0                                   #@ end
`,
        js: `
function firstBrokenRule(on, rules) {
  const holds = (half) => (half > 0 ? on[half - 1] : !on[-half - 1]);

  for (let i = 0; i < rules.length; i++) {
    const [a, b] = rules[i];
    if (!holds(a) && !holds(b)) {              //@ check
      return i + 1;                            //@ broken
    }
  }
  return 0;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean holds(boolean[] on, int half) {
    return half > 0 ? on[half - 1] : !on[-half - 1];
  }

  static int firstBrokenRule(boolean[] on, int[][] rules) {
    for (int i = 0; i < rules.length; i++) {
      int a = rules[i][0], b = rules[i][1];
      if (!holds(on, a) && !holds(on, b)) {    //@ check
        return i + 1;                          //@ broken
      }
    }
    return 0;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstBrokenRule(const vector<bool>& on, const vector<vector<int>>& rules) {
  auto holds = [&](int half) { return half > 0 ? on[half - 1] : !on[-half - 1]; };

  for (size_t i = 0; i < rules.size(); i++) {
    int a = rules[i][0], b = rules[i][1];
    if (!holds(a) && !holds(b)) {              //@ check
      return i + 1;                            //@ broken
    }
  }
  return 0;                                    //@ end
}
`,
      },
    },
    {
      id: 'read-it-as-an-if',
      name: 'Read each rule as “if not this, then that”',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Two entries are written for each of the n switches, and for each of the m rules two are read. That makes 400,000 looks for the largest input.',
      idea: [
        'For each switch there are two statements, “it is on” and “it is off”. Number them: switch `s` has `2 · s - 2` for on and `2 · s - 1` for off. So the two belong together as 0 and 1, 2 and 3, and so on. `^ 1` turns the last bit round and leads from a statement to its opposite.',
        'Write down once for each statement whether it is true.',
        'Now read “a or b” in another way: **if a is wrong, b must be true**. That is an arrow from the opposite of `a` to `b`. The rule is broken if the arrow begins at something true and ends at something wrong.',
      ],
      right: 'If `a` is true, the rule is kept, and the arrow asks for nothing. If `a` is wrong, its opposite is true, and everything depends on `b`. So the arrow is broken in just the case in which both halves are wrong.',
      use: 'When you go on from here. To find a setting that keeps all rules, you draw these arrows and the ones for “if not b, then a”, and then look for groups that lead round in a circle.',
      views: { rules: RULES, holds: { type: 'grid', look: 'table', label: 'statement and whether it is true' } },
      *steps({ on, rules }) {
        const n = on.length, truth = upTo(2 * n).map((c) => on[c >> 1] === (c % 2 === 0)), code = (x) => 2 * (Math.abs(x) - 1) + (x < 0 ? 1 : 0), name = (c) => word(c % 2 ? -(c >> 1) - 1 : (c >> 1) + 1)
        const draw = (tone = {}) => ({ rows: upTo(n).map((s) => [`${2 * s}: ${truth[2 * s] ? 'yes' : 'no'}`, `${2 * s + 1}: ${truth[2 * s + 1] ? 'yes' : 'no'}`]), top: ['on', 'off'], left: upTo(n).map((s) => `${s + 1}`), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((c) => [c >> 1, c % 2])])) })
        const done = []
        yield { at: 'table', say: 'Two statements for each switch, each with a number. One of the two is always true, and the number of the opposite differs only in the last bit.', vars: {}, rules: table(rules), holds: draw({ good: upTo(2 * n).filter((c) => truth[c]) }) }
        for (const [i, [a, b]] of rules.entries()) {
          const p = code(a), q = code(b), starts = truth[p ^ 1]
          if (starts && !truth[q]) { yield { at: ['arrow', 'broken'], say: `Rule ${i + 1}: if ${name(p ^ 1)}, then ${name(q)}. ${p ^ 1} is true, but ${q} is not. Broken, return ${i + 1}.`, vars: { p, q }, rules: table(rules, { bad: [[i, 0], [i, 1]], kept: [...done] }), holds: draw({ now: [p ^ 1], bad: [q] }) }; return i + 1 }
          yield { at: 'arrow', say: starts ? `Rule ${i + 1}: if ${name(p ^ 1)}, then ${name(q)}. ${p ^ 1} is true, and so is ${q}. Kept.` : `Rule ${i + 1}: if ${name(p ^ 1)}, then ${name(q)}. ${p ^ 1} is not true, so the rule asks for nothing.`, vars: { p, q }, rules: table(rules, { now: [[i, 0], [i, 1]], kept: [...done] }), holds: draw(starts ? { now: [p ^ 1], ...(q === (p ^ 1) ? {} : { good: [q] }) } : { gone: [p ^ 1] }) }
          done.push([i, 0], [i, 1])
        }
        yield { at: 'end', say: 'No arrow leads from something true to something wrong. All rules are kept, return 0.', vars: {}, rules: table(rules, { kept: done }), holds: draw({ good: upTo(2 * n).filter((c) => truth[c]) }) }
        return 0
      },
      code: {
        python: `
def first_broken_rule(on, rules):
    holds = [False] * (2 * len(on))
    for s, is_on in enumerate(on):
        holds[2 * s] = is_on                   #@ table
        holds[2 * s + 1] = not is_on           #@ table

    def code(half):
        return 2 * (abs(half) - 1) + (1 if half < 0 else 0)

    for i, (a, b) in enumerate(rules):
        p, q = code(a), code(b)
        if holds[p ^ 1] and not holds[q]:      #@ arrow
            return i + 1                       #@ broken
    return 0                                   #@ end
`,
        js: `
function firstBrokenRule(on, rules) {
  const holds = Array(2 * on.length).fill(false);
  for (let s = 0; s < on.length; s++) {
    holds[2 * s] = on[s];                      //@ table
    holds[2 * s + 1] = !on[s];                 //@ table
  }
  const code = (half) => 2 * (Math.abs(half) - 1) + (half < 0 ? 1 : 0);

  for (let i = 0; i < rules.length; i++) {
    const p = code(rules[i][0]), q = code(rules[i][1]);
    if (holds[p ^ 1] && !holds[q]) {           //@ arrow
      return i + 1;                            //@ broken
    }
  }
  return 0;                                    //@ end
}
`,
        java: `
class Solution {
  static int code(int half) {
    return 2 * (Math.abs(half) - 1) + (half < 0 ? 1 : 0);
  }

  static int firstBrokenRule(boolean[] on, int[][] rules) {
    boolean[] holds = new boolean[2 * on.length];
    for (int s = 0; s < on.length; s++) {
      holds[2 * s] = on[s];                    //@ table
      holds[2 * s + 1] = !on[s];               //@ table
    }
    for (int i = 0; i < rules.length; i++) {
      int p = code(rules[i][0]), q = code(rules[i][1]);
      if (holds[p ^ 1] && !holds[q]) {         //@ arrow
        return i + 1;                          //@ broken
      }
    }
    return 0;                                  //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int code(int half) {
  return 2 * (abs(half) - 1) + (half < 0 ? 1 : 0);
}

int firstBrokenRule(const vector<bool>& on, const vector<vector<int>>& rules) {
  vector<bool> holds(2 * on.size());
  for (size_t s = 0; s < on.size(); s++) {
    holds[2 * s] = on[s];                      //@ table
    holds[2 * s + 1] = !on[s];                 //@ table
  }
  for (size_t i = 0; i < rules.size(); i++) {
    int p = code(rules[i][0]), q = code(rules[i][1]);
    if (holds[p ^ 1] && !holds[q]) {           //@ arrow
      return i + 1;                            //@ broken
    }
  }
  return 0;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Wants exactly one half to be true', js: ruleWith({ broken: 'holds(a) === holds(b)' }) },
    { name: 'Wants both halves to be true', js: ruleWith({ broken: '!holds(a) || !holds(b)' }) },
    { name: 'Overlooks the minus', js: ruleWith({ holds: 'on[Math.abs(half) - 1]' }) },
    { name: 'Looks one place too far', js: ruleWith({ holds: 'half > 0 ? on[half] : !on[-half]' }) },
    { name: 'Counts the rules from 0', js: ruleWith({ then: 'return i;' }) },
    { name: 'Skips rules with one switch only', js: ruleWith({ broken: 'Math.abs(a) !== Math.abs(b) && !holds(a) && !holds(b)' }) },
    { name: 'Returns the last broken rule', js: ruleWith({ then: 'found = i + 1;' }) },
    { name: 'Returns how many are broken', js: ruleWith({ then: 'found++;' }) },
  ],
  mistakes: [
    { title: 'Or is not “either or”', text: 'In daily life “tea or coffee” often means only one of them. Here it means at least one. A rule in which both halves are true is kept twice over, so to speak, but it is kept.', wrong: 'Wants exactly one half to be true', shows: { on: [true, true], rules: [[1, 2]] } },
    { title: 'One place too far', text: 'Switch 1 stands at place 0. Whoever looks up `on[half]` reads the state of the neighbour, and for the last switch nothing at all.', wrong: 'Looks one place too far', shows: { on: [true, false], rules: [[1, 1]] } },
    { title: 'The first rule has the number 1', text: 'If you return the place in the list, a broken first rule gives 0. But 0 means that all is well. That is why the rules are counted from 1.', wrong: 'Counts the rules from 0', shows: { on: [false], rules: [[1, 1]] } },
    { title: 'The same switch in both halves', text: '`[2, -2]` is always kept, but `[2, 2]` is a strict rule: switch 2 must be on. Nothing special is needed for either of them. The normal check is right for both.', wrong: 'Skips rules with one switch only', shows: { on: [true, false], rules: [[2, 2]] } },
  ],
  questions: [
    { q: 'What is this check good for?', a: 'To find a setting that keeps all such rules, you need a longer program with groups of arrows. Whether its answer is right, these few lines tell you. Checking is much easier than finding.' },
    { q: 'How do I write “switch 3 must be on” as a rule?', a: 'As `[3, 3]`. And “3 and 5 must not both be on” is `[-3, -5]`, “3 needs 5” is `[-3, 5]`. “Exactly one of the two” takes two rules: `[3, 5]` and `[-3, -5]`.' },
    { q: 'Can there be rules that no setting keeps?', a: 'Yes, for example `[1, 1]` together with `[-1, -1]`. Then every setting breaks one of them. Whether that is so, this check cannot tell, as it knows only one setting.' },
    { q: 'What changes with three halves in a rule?', a: 'Here nearly nothing, you ask for three. But finding a setting becomes very hard then. For two halves there is a quick way, for three nobody knows one.' },
  ],
  related: ['statements-with-either-or', 'is-the-colouring-allowed', 'do-the-chosen-points-touch-every-link', 'strongly-connected-groups'],
}

/** A rule that the switches keep: one half is true, the other one is anything. */
function kept(r, on) {
  const s = r.int(1, on.length), t = r.int(1, on.length), pair = [on[s - 1] ? s : -s, r.chance(0.5) ? t : -t]
  return r.chance(0.5) ? pair : [pair[1], pair[0]]
}
/** A rule that they break: both halves are wrong. */
function broken(r, on) {
  const wrong = () => { const s = r.int(1, on.length); return on[s - 1] ? -s : s }
  return [wrong(), wrong()]
}
// The good way with one thing changed, for the answers that are wrong
function ruleWith({ holds = 'half > 0 ? on[half - 1] : !on[-half - 1]', broken: when = '!holds(a) && !holds(b)', then = 'return i + 1;' }) {
  return `
function firstBrokenRule(on, rules) {
  const holds = (half) => Boolean(${holds});
  let found = 0;
  for (let i = 0; i < rules.length; i++) {
    const [a, b] = rules[i];
    if (${when}) { ${then} }
  }
  return found;
}
`
}
