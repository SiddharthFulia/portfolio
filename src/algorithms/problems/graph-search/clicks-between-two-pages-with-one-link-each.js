const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const FIRST = [5, 6, 6, 1, 7, 1, 4, 2, 8]
const PLACES = [[0, 0.1], [2, 1.3], [4.1, 2.4], [1, 2.1], [4.1, 0.2], [1, 0.7], [3.1, 1.3], [5, 1.3], [2.1, 2.9]]
const spots = (links) => (String(links) === String(FIRST) ? { pos: PLACES } : {})
const arrows = (links) => links.map((y, x) => [x, y])
// Everything that can be known about the pages before the first question
function study(links) {
  const n = links.length, incoming = Array(n).fill(0), fill = (v) => Array(n).fill(v), outside = []
  for (const y of links) incoming[y]++
  for (let x = 0; x < n; x++) if (!incoming[x]) outside.push(x)
  for (const x of outside) if (--incoming[links[x]] === 0) outside.push(links[x])
  const wheel = fill(-1), place = fill(0), size = fill(0), depth = fill(0), entrance = fill(-1), count = fill(1), low = fill(0), free = fill(0)
  for (let x = 0; x < n; x++) if (incoming[x] > 0 && wheel[x] < 0) for (let y = x; wheel[y] < 0; y = links[y]) { wheel[y] = x; place[y] = size[x]++ }
  for (const x of outside) count[links[x]] += count[x]
  let next = 0
  for (let x = 0; x < n; x++) if (wheel[x] >= 0) { entrance[x] = x; low[x] = next; free[x] = next + 1; next += count[x] }
  for (const x of [...outside].reverse()) { const y = links[x]; depth[x] = depth[y] + 1; entrance[x] = entrance[y]; low[x] = free[y]; free[y] += count[x]; free[x] = low[x] + 1 }
  return { n, outside, wheel, place, size, depth, entrance, count, low }
}
const way = (links, x, steps) => { const pages = [x]; for (let i = 0; i < steps; i++) pages.push(links[pages.at(-1)]); return pages }
const pairsOf = (pages) => pages.slice(1).map((y, i) => [pages[i], y])
// Gives every page another number, so that the order of the numbers says nothing
function renamed(r, links) {
  const name = r.shuffle(range(0, links.length)), out = []
  links.forEach((y, x) => { out[name[x]] = name[y] })
  return { links: out, name }
}

const STUDY = `
function fewestClicks(links, questions) {
  const n = links.length, incoming = new Int32Array(n), outside = [];
  for (const y of links) incoming[y]++;
  for (let x = 0; x < n; x++) if (incoming[x] === 0) outside.push(x);
  for (let i = 0; i < outside.length; i++) if (--incoming[links[outside[i]]] === 0) outside.push(links[outside[i]]);
  const wheel = new Int32Array(n).fill(-1), place = new Int32Array(n), size = new Int32Array(n), depth = new Int32Array(n), entrance = new Int32Array(n), count = new Int32Array(n).fill(1), low = new Int32Array(n), free = new Int32Array(n);
  for (let x = 0; x < n; x++) if (incoming[x] > 0 && wheel[x] < 0) for (let y = x; wheel[y] < 0; y = links[y]) { wheel[y] = x; place[y] = size[x]++; }
  for (const x of outside) count[links[x]] += count[x];
  let next = 0;
  for (let x = 0; x < n; x++) if (wheel[x] >= 0) { entrance[x] = x; low[x] = next; free[x] = next + 1; next += count[x]; }
  for (let i = outside.length - 1; i >= 0; i--) { const x = outside[i], y = links[x]; depth[x] = depth[y] + 1; entrance[x] = entrance[y]; low[x] = free[y]; free[y] += count[x]; free[x] = low[x] + 1; }
  return questions.map(([x, y]) => {
    const e = entrance[x], round = size[wheel[e]];
    if (wheel[y] < 0) return TREE;
    if (OTHER) return -1;
    return RIDE;
  });
}
`
// The best way with one line changed, for the wrong answers
const changed = ({ tree = 'low[y] <= low[x] && low[x] < low[y] + count[y] ? depth[x] - depth[y] : -1', other = 'wheel[e] !== wheel[y]', ride = 'depth[x] + (place[y] - place[e] + round) % round' }) => STUDY.replace('TREE', tree).replace('OTHER', other).replace('RIDE', ride)

export default {
  rank: 15025,
  title: 'Clicks between two pages with one link each',
  known: ['functional graph', 'binary lifting'],
  also: ['successor graph distance queries', 'graph where every node has one outgoing edge', 'distance between nodes on a rho shape'],
  level: 'very hard',
  sections: ['tree-techniques'],
  parts: { 'graph-search': 'cycles', 'tree-techniques': 'ancestors' },
  tags: ['graph', 'cycle finding', 'binary lifting', 'tree'],
  topics: ['graph-traversal', 'graphs', 'trees'],
  about: 'An old website on which every page has exactly one link. How many clicks is it from one page to another, for many pairs at once?',

  task: [
    'On an old website every page has exactly one link. `links[i]` is the page to which the link on page `i` leads. Pages are numbered from 0, and a link may also lead to its own page.',
    'Each entry `[a, b]` in `questions` asks: you are on page `a`, how many clicks does it take at least to get to page `b`? There is no way back but by links.',
    'Return the list of all answers, in the order of the questions. If `b` can never be reached from `a`, the answer is -1. If `a` and `b` are the same page, it is 0.',
  ],
  call: {
    name: 'fewestClicks',
    takes: {
      links: { type: 'int[]', label: 'Page to which each page leads', min: 0, max: 99999, least: 1, upTo: 100000, most: 9 },
      questions: { type: 'int[][]', label: 'From page, to page', min: 0, max: 99999, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ links, questions }) {
      const n = links.length, far = links.find((y) => y >= n)
      if (far !== undefined) return `There is no page ${far}. With ${some(n, 'page')} the last one is ${n - 1}.`
      if (questions.some((q) => q.length !== 2)) return 'Each question needs two pages, such as [0, 3].'
      const lost = questions.flat().find((y) => y >= n)
      if (lost !== undefined) return `A question asks for page ${lost}, but the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { links: FIRST, questions: [[0, 7], [0, 1], [4, 5], [7, 6]] }, out: [5, 2, -1, 2], why: 'From 0 the clicks lead to 5, 1, 6, 4 and 7. That is page 1 after 2 clicks and page 7 after 5. From 4 you go round and round by 7, 2 and 6, and never see 5.' },
    { in: { links: [1, 2, 2, 2], questions: [[0, 2], [2, 2], [0, 3]] }, out: [2, 0, -1], why: 'The link on page 2 leads to page 2. Everybody ends there, and no link leads to page 3.' },
    { in: { links: [3, 0, 1, 2, 5, 4], questions: [[2, 3], [5, 4], [1, 5]] }, out: [3, 1, -1], why: 'From 2 by 1 and 0 to 3, although 3 leads straight to 2. Pages 4 and 5 lead only to each other.' },
  ],
  limits: [
    { is: '1 to 100,000 pages', met: ({ links }) => links.length === 100000, so: 'One way can have up to 99,999 clicks.' },
    { is: '1 to 100,000 questions', met: ({ questions }) => questions.length === 100000, so: 'Clicking through the pages for each question could be 10 billion clicks. The pages have to be studied once, before the first question.' },
    { is: 'A link may lead to its own page', met: ({ links }) => links.some((y, x) => y === x) },
  ],
  hints: [
    'Start anywhere and click on and on. What has to happen sooner or later, when there are only n pages?',
    'So the pages make wheels, and trees whose arrows lead to a wheel. Which goals can you still reach when you are on a wheel? And which ones from deep inside a tree?',
    'For each page in a tree note how many clicks it is away from its wheel. If the goal lies in the same tree, this tells you how many clicks it would have to be. How do you check quickly that you really get there, and not to a page beside it?',
  ],
  asks: {
    views: { site: { type: 'graph', directed: true, label: 'an arrow: the link on this page' } },
    *steps({ links }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, site: { nodes: range(0, links.length), edges: arrows(links), ...spots(links), tone, paths } })
      yield draw('Nine pages with one link each. The link on page 8 leads to page 8.')
      yield draw('From 0 to 7: the clicks lead to 5, 1, 6, 4 and 7. There is no choice on the way. That makes 5.', { now: [0], good: [7] }, { now: pairsOf(way(links, 0, 5)) })
      yield draw('From 0 to 1 it is the same way, only shorter: 2 clicks.', { now: [0], good: [1] }, { now: pairsOf(way(links, 0, 2)) })
      yield draw('From 4 to 5: 7, 2, 6, and 4 again. You go round and round and never get to 5. The answer is −1.', { now: [4], bad: [5] }, { bad: pairsOf(way(links, 4, 4)) })
      yield draw('From 7 to 6 it is 2 clicks, by 2. The answers are 5, 2, −1 and 2.', { now: [7], good: [6] }, { now: pairsOf(way(links, 7, 2)) })
    },
  },
  hidden: [
    { name: 'One page with a link to itself', in: { links: [0], questions: [[0, 0]] }, breaks: 'Counting a click where none is needed. You are there already.', catches: ['Goes round once when it is there already'] },
    { name: 'Start and goal are the same', in: { links: [2, 0, 1, 1], questions: [[1, 1], [3, 3], [0, 0]] }, breaks: 'Going once around the wheel to come back to the start. Zero clicks are enough, on a wheel and in a tree.', catches: ['Goes round once when it is there already'] },
    { name: 'From the wheel out into a tree', in: { links: [1, 2, 0, 1, 3], questions: [[1, 3], [0, 4], [3, 4]] }, breaks: 'Following a link backwards. Trees lead to the wheel, and from there no link leads back into a tree.' },
    { name: 'The goal is in another branch', in: { links: [0, 0, 1, 0, 3, 4], questions: [[5, 1], [2, 3], [5, 3], [4, 2]] }, breaks: 'Comparing only how far both are from the wheel. 5 is two clicks further away than 1, but its way leads through 3.', catches: ['Compares only the depths'] },
    { name: 'Nearly all the way round', in: { links: [1, 2, 3, 4, 0], questions: [[3, 2], [4, 0], [1, 0]] }, breaks: 'Taking the short way round against the arrows. From 3 to 2 it is 4 clicks, not 1.', catches: ['Takes the shorter way round', 'Gives up when the goal lies behind'] },
    { name: 'Two wheels of the same size', in: { links: [1, 2, 0, 4, 5, 3, 0], questions: [[0, 4], [6, 5], [6, 2], [3, 1]] }, breaks: 'Comparing places without asking for the wheel. 4 is the second page of its wheel, as 1 is on the other, but no link joins the two.', catches: ['Mixes up two wheels'] },
    { name: 'Page 0 is a wheel of its own', in: { links: [0, 2, 1, 1, 0, 4], questions: [[5, 0], [3, 0], [5, 3], [2, 0]] }, breaks: 'Overlooking a wheel with one page. Page 0 leads to itself, 4 and 5 lead to it, and from 1, 2 and 3 there is no way to it.' },
    { name: 'From deep in a tree round the wheel', in: { links: [3, 0, 1, 4, 5, 6, 3], questions: [[2, 6], [2, 3], [1, 5]] }, breaks: 'Forgetting the way to the wheel. From 2 it takes 3 clicks to get to the entrance 3, and 3 more to 6.', catches: ['Forgets the way to the wheel'] },
    { name: 'The entrance lies behind the goal', in: { links: [1, 2, 3, 0, 3, 4], questions: [[5, 1], [5, 3], [4, 0]] }, breaks: 'Subtracting places without going round. The entrance has a larger place than the goal here.', catches: ['Gives up when the goal lies behind', 'Forgets the way to the wheel'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Clicking through the pages for each question. Whenever the goal is never reached, that takes 100,000 clicks.', catches: ['click-by-click'] },
    { name: 'Largest size, one wheel', size: 100000, make(r, n) { const { links } = renamed(r, range(0, n).map((x) => (x + 1) % n)); return { links, questions: r.list(n, () => [r.int(0, n - 1), r.int(0, n - 1)]) } }, breaks: 'Going around the wheel. On average 50,000 clicks lie between the two pages.', catches: ['click-by-click', 'Takes the shorter way round'] },
    { name: 'Largest size, one long line', size: 100000, make(r, n) { const { links, name } = renamed(r, range(0, n).map((x) => Math.min(n - 1, x + 1))); return { links, questions: r.list(n, () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return r.chance(0.8) ? [name[Math.min(a, b)], name[Math.max(a, b)]] : [name[a], name[b]] }) } }, breaks: 'A function that calls itself once for each page. The line to the last page is 99,999 clicks long.', catches: ['click-by-click'] },
    { name: 'Largest size, a comb', size: 100000, make(r, n) { const half = n >> 1, { links, name } = renamed(r, range(0, n).map((x) => (x < half ? Math.max(0, x - 1) : Math.min(half - 1, x - half)))); return { links, questions: r.list(n, () => [name[r.int(0, n - 1)], name[r.chance(0.7) ? r.int(0, half - 1) : r.int(half, n - 1)]]) } }, breaks: 'Comparing only the depths in a large tree. At each page of a long line hangs one more, and many goals lie beside the way.', catches: ['click-by-click', 'Compares only the depths'] },
    { name: 'Largest size, many small wheels', size: 100000, make(r, n) { const at = range(0, n).map((x) => x - (x % 7)), { links, name } = renamed(r, at.map((low, x) => { const size = Math.min(7, n - low); return x - low < 4 ? low + ((x - low + 1) % Math.min(4, size)) : r.int(low, x - 1) })); return { links, questions: r.list(n, () => { const x = r.int(0, n - 1), low = at[x]; return [name[x], name[r.chance(0.8) ? r.int(low, Math.min(n, low + 7) - 1) : r.int(0, n - 1)]] }) } }, breaks: 'Mixing up wheels of the same size. There are over 14,000 of them, each with up to three more pages.', catches: ['click-by-click', 'Mixes up two wheels', 'Forgets the way to the wheel'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 8), near = r.chance(0.5)
    const raw = range(0, n).map((x) => (size ? r.int(Math.max(0, x - 40), Math.min(n - 1, x + 20)) : near ? r.int(Math.max(0, x - 2), Math.min(n - 1, x + 1)) : r.int(0, n - 1)))
    const { links } = renamed(r, raw)
    return { links, questions: r.list(size ?? r.int(3, 5), () => { const a = r.int(0, n - 1); if (r.chance(0.35)) return [a, r.int(0, n - 1)]; let b = a; for (let i = r.int(0, size ? 60 : n); i > 0; i--) b = links[b]; return [a, b] }) }
  },
  worst: (n) => ({ links: range(0, n).map((x) => Math.min(n - 1, x + 1)), questions: range(0, n).map((x) => [n - 1 - x, x]) }),

  approaches: [
    {
      id: 'click-by-click',
      name: 'Click until you are there',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'Each of the q questions takes up to n clicks. With 100,000 pages and 100,000 questions that is up to 10 billion.',
      idea: [
        'There is no choice: from each page only one link leads on. So put your finger on the first page and click, until the goal turns up.',
        'When may you give up? After n - 1 clicks you have seen n pages. If one of them came twice, you are going round and round, and nothing new will come.',
      ],
      right: 'The pages come in a fixed order, so the first time the goal turns up is the answer. Within the first n pages there is either the goal or a page that has been there before, and after that the same pages repeat.',
      use: 'For a few questions. With one single question it is the best way.',
      views: { site: { type: 'graph', directed: true, label: 'an arrow: the link on this page' }, answers: { type: 'row', label: 'answers' } },
      *steps({ links, questions }) {
        const n = links.length, answers = []
        const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, site: { nodes: range(0, n), edges: arrows(links), ...spots(links), tone, paths }, answers: { cells: questions.map((_, i) => answers[i] ?? null) } })
        for (const [x, y] of questions) {
          const pages = way(links, x, n - 1), clicks = pages.indexOf(y), seen = new Set()
          answers.push(clicks)
          if (clicks >= 0) yield draw(['begin', ...(clicks ? ['click'] : []), 'there'], clicks ? `From ${x} to ${y}: the clicks lead to ${list(pages.slice(1, clicks + 1))}. That is ${some(clicks, 'click')}.` : `From ${x} to ${y}: you are there already, so the answer is 0.`, { y, clicks }, { good: [y], ...(clicks ? { now: [x] } : {}) }, { now: pairsOf(pages.slice(0, clicks + 1)) })
          else { const loop = pages.findIndex((z) => seen.has(z) || !seen.add(z)); yield draw(['begin', ...(n > 1 ? ['click'] : []), 'never'], loop > 0 ? `From ${x} to ${y}: after ${some(loop, 'click')} page ${pages[loop]} comes again, so you go round and round. After ${some(n - 1, 'click')} the code gives up: −1.` : `From ${x} to ${y}: after ${some(n - 1, 'click')} ${y} did not turn up. The answer is −1.`, { y }, { now: [x], bad: [y] }, { bad: pairsOf(loop > 0 ? pages.slice(0, loop + 1) : pages) }) }
        }
        yield draw('end', `All questions are answered: ${answers.join(', ').replaceAll('-', '−')}.`, {})
        return answers
      },
      code: {
        python: `
def fewest_clicks(links, questions):
    answers = []
    for x, y in questions:                       #@ begin
        answer = -1                              #@ never
        for clicks in range(len(links)):
            if x == y:
                answer = clicks                  #@ there
                break
            x = links[x]                         #@ click
        answers.append(answer)
    return answers                               #@ end
`,
        js: `
function fewestClicks(links, questions) {
  const answers = [];
  for (let [x, y] of questions) {                //@ begin
    let answer = -1;                             //@ never
    for (let clicks = 0; clicks < links.length; clicks++) {
      if (x === y) {
        answer = clicks;                         //@ there
        break;
      }
      x = links[x];                              //@ click
    }
    answers.push(answer);
  }
  return answers;                                //@ end
}
`,
        java: `
class Solution {
  static int[] fewestClicks(int[] links, int[][] questions) {
    int[] answers = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int x = questions[i][0], y = questions[i][1];    //@ begin
      answers[i] = -1;                           //@ never
      for (int clicks = 0; clicks < links.length; clicks++) {
        if (x == y) {
          answers[i] = clicks;                   //@ there
          break;
        }
        x = links[x];                            //@ click
      }
    }
    return answers;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> fewestClicks(const vector<int>& links, const vector<vector<int>>& questions) {
  vector<int> answers;
  for (const auto& question : questions) {
    int x = question[0], y = question[1];        //@ begin
    int answer = -1;                             //@ never
    for (int clicks = 0; clicks < (int)links.size(); clicks++) {
      if (x == y) {
        answer = clicks;                         //@ there
        break;
      }
      x = links[x];                              //@ click
    }
    answers.push_back(answer);
  }
  return answers;                                //@ end
}
`,
      },
    },
    {
      id: 'doubling-jumps',
      name: 'Jumps of doubling length',
      time: 'O((n + q) · log n)', space: 'O(n · log n)',
      growth: false,
      cost: 'For 100,000 pages there are at most 17 lengths of jumps, so the table has up to 1.7 million entries. A question needs at most 17 jumps.',
      idea: [
        'Whoever clicks on and on ends on a **wheel** of pages. All other pages make trees whose arrows lead to a wheel. To find the wheels, take away pages to which no link leads, again and again. What is left are the wheels. Give each page of a wheel its place on it, and each page in a tree its depth, which is the number of clicks to the wheel.',
        'The depths tell how many clicks it must be to a goal in the same tree: the difference of both. But is the goal on the way at all? Jump exactly so many clicks and look. For that, note for every page where 1, 2, 4, 8 … clicks lead. Two jumps of 4 are a jump of 8, so each line of the table comes from the one before.',
        'If the goal is on a wheel, jump down to the entrance. If it is the same wheel, the two places tell how far the ride is, with a full round added when the goal lies behind.',
      ],
      right: 'Each click in a tree lowers the depth by one. So a goal in a tree can only be reached with exactly as many clicks as the depths differ by, and after these the page is either the goal or the goal is never met. On a wheel the way is always forward, which is the remainder by its size.',
      use: 'When the question is also where you are after k clicks, or for the largest value on the way: the same table answers that.',
      views: { site: { type: 'graph', directed: true, label: 'numbers: depth in a tree, place on a wheel' }, table: { type: 'grid', look: 'table', label: 'where 1, 2, 4 … clicks lead from each page' } },
      *steps({ links, questions }) {
        const { n, outside, wheel, place, size, depth } = study(links), rim = range(0, n).filter((x) => wheel[x] >= 0), deepest = Math.max(...depth), jumps = [], answers = []
        let noted = [], known = []
        const draw = (at, say, vars, tone = {}, paths = {}, cells = {}) => ({ at, say, vars, site: { nodes: range(0, n), edges: arrows(links), ...spots(links), notes: range(0, n).map((x) => (noted.includes(x) ? place[x] : known.includes(x) ? depth[x] : '')), tone, paths }, table: { top: range(0, n), left: jumps.length ? jumps.map((_, k) => 2 ** k) : [1], rows: jumps.length ? jumps.map((row) => [...row]) : [range(0, n).map(() => null)], tone: cells } })
        yield draw(outside.length ? ['peel'] : ['left'], outside.length ? `Take away each page to which no link leads, again and again: ${outside.join(', ')}. What is left are the wheels, violet.` : 'To every page a link leads, so there are no trees, only wheels.', {}, { gone: outside, kept: rim })
        noted = rim
        const wheels = rim.filter((x) => wheel[x] === x)
        yield draw('wheel', `Number the pages of each wheel from 0: ${wheels.slice(0, 2).map((x) => way(links, x, size[x] - 1).join(', ')).join(' on one, ')}${wheels.length > 2 ? ', and so on' : wheels.length === 2 ? ' on the other' : ''}.`, {}, { kept: rim }, { kept: rim.map((x) => [x, links[x]]) })
        if (outside.length) { known = outside; yield draw('depth', `Go back out again. Each page in a tree is one click further from the wheel than the page it leads to. The deepest has ${deepest}.`, {}, { now: outside, kept: rim }) }
        jumps.push(links)
        yield draw('table', 'The first line of the table is the links themselves: where 1 click leads.', {}, { kept: rim }, {}, { now: range(0, n).map((x) => [0, x]) })
        while (2 ** jumps.length <= deepest) { const prev = jumps.at(-1), k = jumps.length, x = depth.indexOf(deepest); jumps.push(prev.map((y) => prev[y])); yield draw('double', `${2 ** k} clicks are two jumps of ${2 ** (k - 1)}. From ${x}: first to ${prev[x]}, and from there to ${prev[prev[x]]}.`, {}, { now: [x], pair: [prev[x]], good: [prev[prev[x]]] }, {}, { now: [[k, x]], pair: [[k - 1, x], [k - 1, prev[x]]] }) }
        for (const [x, y] of questions) {
          const steps = depth[x] - depth[y]
          if (steps < 0) { answers.push(-1); yield draw(['ask', 'deeper'], `From ${x} to ${y}: ${y} has depth ${depth[y]} and ${x} only ${depth[x]}. Clicks never lead away from a wheel, so the answer is −1.`, { x, y }, { now: [x], bad: [y] }); continue }
          const used = jumps.map((_, k) => k).filter((k) => (steps >> k) & 1)
          let z = x
          const cells = used.map((k) => { const cell = [k, z]; z = jumps[k][z]; return cell }), ride = wheel[y] >= 0, words = used.length ? `Jump ${list(used.map((k) => 2 ** k))}, and you are on ${z}.` : `No jump is needed, you stay on ${z}.`
          if (!ride) { answers.push(z === y ? steps : -1); yield draw(['ask', ...(used.length ? ['jump'] : []), z === y ? 'tree' : 'beside'], `From ${x} to ${y}, in a tree: the depths differ by ${steps}. ${words} ${z === y ? `That is the goal, after ${some(steps, 'click')}.` : 'That is not the goal. −1.'}`, { x, y, steps }, z === y ? { now: z === x ? [] : [x], good: [y] } : { now: [x], pair: z === x ? [] : [z], bad: [y] }, { now: pairsOf(way(links, x, steps)) }, { now: cells }); continue }
          if (steps) yield draw(['ask', 'jump'], `From ${x} to ${y}, which is on a wheel. So first ${some(steps, 'click')} down to the entrance. ${words}`, { x, y, steps }, { now: [x], pair: z === y ? [] : [z], good: [y] }, { now: pairsOf(way(links, x, steps)) }, { now: cells })
          const from = steps ? '' : `From ${x} to ${y}, both without a tree: `
          if (wheel[z] !== wheel[y]) { answers.push(-1); yield draw([...(steps ? [] : ['ask']), 'beside'], `${from}${z} and ${y} are on two different wheels. The answer is −1.`, { x, y, steps }, { now: [z], bad: [y] }); continue }
          const round = size[wheel[y]], far = (place[y] - place[z] + round) % round
          answers.push(steps + far)
          yield draw([...(steps ? [] : ['ask']), 'ride'], `${from}${steps ? 'Ride' : 'ride'} from place ${place[z]} to place ${place[y]} on a wheel of ${round}: ${some(far, 'click')}.${steps ? ` With the ${steps} before, ${steps + far}.` : ''}`, { x, y, steps }, { now: z === y ? [] : [z], good: [y] }, { now: pairsOf(way(links, x, steps)), good: pairsOf(way(links, z, far)) })
        }
        yield draw('end', `The answers are ${answers.join(', ').replaceAll('-', '−')}.`, {}, { kept: rim })
        return answers
      },
      code: {
        python: `
def fewest_clicks(links, questions):
    n = len(links)
    incoming = [0] * n
    for y in links:
        incoming[y] += 1
    outside = [x for x in range(n) if incoming[x] == 0]    #@ left
    for x in outside:                            # the list grows while we go
        y = links[x]
        incoming[y] -= 1                         #@ peel
        if incoming[y] == 0:
            outside.append(y)
    wheel, place, size = [-1] * n, [0] * n, [0] * n
    for x in range(n):
        if incoming[x] > 0 and wheel[x] < 0:
            y = x
            while wheel[y] < 0:
                wheel[y], place[y] = x, size[x]  #@ wheel
                size[x] += 1                     #@ wheel
                y = links[y]
    depth = [0] * n
    for x in reversed(outside):
        depth[x] = depth[links[x]] + 1           #@ depth
    jumps = [links]                              #@ table
    while 2 ** len(jumps) <= max(depth):
        half = jumps[-1]
        jumps.append([half[y] for y in half])    #@ double

    answers = []
    for x, y in questions:
        steps = depth[x] - depth[y]              #@ ask
        if steps < 0:
            answers.append(-1)                   #@ deeper
            continue
        for k in range(steps.bit_length()):
            if steps >> k & 1:
                x = jumps[k][x]                  #@ jump
        if wheel[y] >= 0 and wheel[x] == wheel[y]:
            far = (place[y] - place[x]) % size[wheel[y]]    #@ ride
            answers.append(steps + far)          #@ ride
        elif x == y:
            answers.append(steps)                #@ tree
        else:
            answers.append(-1)                   #@ beside
    return answers                               #@ end
`,
        js: `
function fewestClicks(links, questions) {
  const n = links.length, incoming = new Int32Array(n), outside = [];
  for (const y of links) incoming[y]++;
  for (let x = 0; x < n; x++) {
    if (incoming[x] === 0) outside.push(x);      //@ left
  }
  for (let i = 0; i < outside.length; i++) {
    const y = links[outside[i]];
    incoming[y]--;                               //@ peel
    if (incoming[y] === 0) outside.push(y);
  }
  const wheel = new Int32Array(n).fill(-1);
  const place = new Int32Array(n), size = new Int32Array(n), depth = new Int32Array(n);
  for (let x = 0; x < n; x++) {
    if (incoming[x] === 0 || wheel[x] >= 0) continue;
    for (let y = x; wheel[y] < 0; y = links[y]) {
      wheel[y] = x;                              //@ wheel
      place[y] = size[x]++;                      //@ wheel
    }
  }
  let deepest = 0;
  for (let i = outside.length - 1; i >= 0; i--) {
    const x = outside[i];
    depth[x] = depth[links[x]] + 1;              //@ depth
    if (depth[x] > deepest) deepest = depth[x];
  }
  const jumps = [Int32Array.from(links)];        //@ table
  while (2 ** jumps.length <= deepest) {
    const half = jumps[jumps.length - 1];
    jumps.push(half.map((y) => half[y]));        //@ double
  }

  return questions.map(([x, y]) => {
    const steps = depth[x] - depth[y];           //@ ask
    if (steps < 0) {
      return -1;                                 //@ deeper
    }
    for (let k = 0; steps >> k > 0; k++) {
      if ((steps >> k) & 1) {
        x = jumps[k][x];                         //@ jump
      }
    }
    if (wheel[y] >= 0 && wheel[x] === wheel[y]) {
      const round = size[wheel[y]];              //@ ride
      return steps + ((place[y] - place[x] + round) % round);    //@ ride
    }
    if (x === y) {
      return steps;                              //@ tree
    }
    return -1;                                   //@ beside
  });                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fewestClicks(int[] links, int[][] questions) {
    int n = links.length, count = 0, deepest = 0;
    int[] incoming = new int[n], outside = new int[n];
    for (int y : links) incoming[y]++;
    for (int x = 0; x < n; x++) {
      if (incoming[x] == 0) outside[count++] = x;    //@ left
    }
    for (int i = 0; i < count; i++) {
      int y = links[outside[i]];
      incoming[y]--;                             //@ peel
      if (incoming[y] == 0) outside[count++] = y;
    }
    int[] wheel = new int[n], place = new int[n], size = new int[n], depth = new int[n];
    Arrays.fill(wheel, -1);
    for (int x = 0; x < n; x++) {
      if (incoming[x] == 0 || wheel[x] >= 0) continue;
      for (int y = x; wheel[y] < 0; y = links[y]) {
        wheel[y] = x;                            //@ wheel
        place[y] = size[x]++;                    //@ wheel
      }
    }
    for (int i = count - 1; i >= 0; i--) {
      int x = outside[i];
      depth[x] = depth[links[x]] + 1;            //@ depth
      deepest = Math.max(deepest, depth[x]);
    }
    List<int[]> jumps = new ArrayList<>();
    jumps.add(links);                            //@ table
    while (1 << jumps.size() <= deepest) {
      int[] half = jumps.get(jumps.size() - 1), twice = new int[n];
      for (int x = 0; x < n; x++) twice[x] = half[half[x]];    //@ double
      jumps.add(twice);                          //@ double
    }

    int[] answers = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int x = questions[i][0], y = questions[i][1];
      int steps = depth[x] - depth[y];           //@ ask
      if (steps < 0) {
        answers[i] = -1;                         //@ deeper
        continue;
      }
      for (int k = 0; steps >> k > 0; k++) {
        if ((steps >> k & 1) == 1) {
          x = jumps.get(k)[x];                   //@ jump
        }
      }
      if (wheel[y] >= 0 && wheel[x] == wheel[y]) {
        int round = size[wheel[y]];              //@ ride
        answers[i] = steps + (place[y] - place[x] + round) % round;    //@ ride
      } else if (x == y) {
        answers[i] = steps;                      //@ tree
      } else {
        answers[i] = -1;                         //@ beside
      }
    }
    return answers;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> fewestClicks(const vector<int>& links, const vector<vector<int>>& questions) {
  const int n = links.size();
  vector<int> incoming(n, 0), outside;
  for (int y : links) incoming[y]++;
  for (int x = 0; x < n; x++) {
    if (incoming[x] == 0) outside.push_back(x);  //@ left
  }
  for (int i = 0; i < (int)outside.size(); i++) {
    const int y = links[outside[i]];
    incoming[y]--;                               //@ peel
    if (incoming[y] == 0) outside.push_back(y);
  }
  vector<int> wheel(n, -1), place(n, 0), size(n, 0), depth(n, 0);
  for (int x = 0; x < n; x++) {
    if (incoming[x] == 0 || wheel[x] >= 0) continue;
    for (int y = x; wheel[y] < 0; y = links[y]) {
      wheel[y] = x;                              //@ wheel
      place[y] = size[x]++;                      //@ wheel
    }
  }
  int deepest = 0;
  for (int i = (int)outside.size() - 1; i >= 0; i--) {
    const int x = outside[i];
    depth[x] = depth[links[x]] + 1;              //@ depth
    deepest = max(deepest, depth[x]);
  }
  vector<vector<int>> jumps = {links};           //@ table
  while ((1 << jumps.size()) <= deepest) {
    const vector<int>& half = jumps.back();
    vector<int> twice(n);
    for (int x = 0; x < n; x++) twice[x] = half[half[x]];    //@ double
    jumps.push_back(twice);                      //@ double
  }

  vector<int> answers;
  for (const auto& question : questions) {
    int x = question[0], y = question[1];
    const int steps = depth[x] - depth[y];       //@ ask
    if (steps < 0) {
      answers.push_back(-1);                     //@ deeper
      continue;
    }
    for (int k = 0; steps >> k > 0; k++) {
      if (steps >> k & 1) {
        x = jumps[k][x];                         //@ jump
      }
    }
    if (wheel[y] >= 0 && wheel[x] == wheel[y]) {
      const int round = size[wheel[y]];          //@ ride
      answers.push_back(steps + (place[y] - place[x] + round) % round);    //@ ride
    } else if (x == y) {
      answers.push_back(steps);                  //@ tree
    } else {
      answers.push_back(-1);                     //@ beside
    }
  }
  return answers;                                //@ end
}
`,
      },
    },
    {
      id: 'numbers-in-one-piece',
      name: 'New numbers, each branch in one piece',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'Every page is looked at a few times while the trees are taken apart and put together again. After that a question is a handful of comparisons, without a loop.',
      idea: [
        'Wheels, places and depths are found as before. What took so long was only the check whether the goal lies on the way down from the start.',
        'Turn it around: the goal is on the way exactly when the start hangs somewhere **behind** the goal. So number the pages anew, in such a way that a page and everything behind it get numbers in one piece, without a gap. Then one look at two bounds is enough.',
        'For this, count how many pages hang behind each one, from the outside inwards. Then hand out the numbers from the wheel outwards: each page takes the first number of its piece and deals out the rest to the branches behind it.',
        'For a goal on a wheel, note for each page at which entrance its tree ends. Then only the ride is left to be counted.',
      ],
      right: 'A page deals out its piece among the branches behind it without overlap, and every branch gets as many numbers as it has pages. So a number lies in the piece of the goal exactly when its page hangs behind the goal or is the goal itself. The rest is the same as with the jumps.',
      use: 'When trees do not change and many questions ask who hangs behind whom.',
      views: { site: { type: 'graph', directed: true, label: 'numbers: depth in a tree, place on a wheel' }, line: { type: 'row', label: 'the pages in the order of their new numbers' } },
      *steps({ links, questions }) {
        const { n, outside, wheel, place, size, depth, entrance, count, low } = study(links), rim = range(0, n).filter((x) => wheel[x] >= 0), answers = [], inLine = []
        low.forEach((k, x) => { inLine[k] = x })
        let noted = [], shown = []
        const piece = (x) => [low[x], low[x] + count[x] - 1]
        const draw = (at, say, vars, tone = {}, paths = {}, row = {}) => ({ at, say, vars, site: { nodes: range(0, n), edges: arrows(links), ...spots(links), notes: range(0, n).map((x) => (!noted.includes(x) ? '' : wheel[x] >= 0 ? place[x] : depth[x])), tone, paths }, line: { cells: inLine.map((x) => (shown.includes(x) ? x : null)), ...row } })
        yield draw(outside.length ? ['peel'] : ['left'], outside.length ? `Take away the pages to which no link leads, one after the other: ${outside.join(', ')}. The wheels are left.` : 'No page is without a link that leads to it. So there are only wheels.', {}, { gone: outside, kept: rim })
        noted = rim
        yield draw('wheel', `Each page on a wheel gets its place, counted from 0. ${rim.length === 1 ? 'Here the wheel is a single page.' : `${some(rim.length, 'page')} lie on wheels.`}`, {}, { kept: rim }, { kept: rim.map((x) => [x, links[x]]) })
        if (outside.length) {
          const most = rim.reduce((a, x) => (count[x] > count[a] ? x : a), rim[0])
          yield draw('count', `From the outside inwards, count what hangs behind each page. Behind ${most} there are ${count[most] - 1}, so its piece has ${some(count[most], 'number')}.`, {}, { good: [most], now: outside.filter((x) => entrance[x] === most), kept: rim.filter((x) => x !== most) })
        }
        shown = rim
        yield draw('base', `Hand out the pieces, one for each page on a wheel. Each takes the first number of its own piece.`, {}, { kept: rim }, {}, { tone: { kept: rim.map((x) => low[x]) } })
        for (const x of [...outside].reverse()) {
          shown = [...shown, x]; noted = [...noted, x]
          yield draw('deal', `${x} leads to ${links[x]}, so its depth is ${depth[x]}. It gets ${count[x] === 1 ? `the number ${low[x]}` : `the numbers ${low[x]} to ${low[x] + count[x] - 1}`} from the piece of ${links[x]}.`, {}, { now: [x], pair: [links[x]] }, { now: [[x, links[x]]] }, { tone: { now: [low[x]], pair: [low[links[x]]] }, span: { piece: piece(x) } })
        }
        for (const [x, y] of questions) {
          if (wheel[y] < 0) {
            const inside = low[y] <= low[x] && low[x] < low[y] + count[y]
            answers.push(inside ? depth[x] - depth[y] : -1)
            yield draw(['ask', inside ? 'tree' : 'beside'], `From ${x} to ${y}: the piece of ${y} is ${count[y] === 1 ? `only ${low[y]}` : `${low[y]} to ${low[y] + count[y] - 1}`}, and ${x} has ${low[x]}. ${inside ? `So ${y} is on the way. ${depth[x]} less ${depth[y]} is ${some(depth[x] - depth[y], 'click')}.` : 'That is outside, so the answer is −1.'}`, { x, y }, inside ? { now: x === y ? [] : [x], good: [y] } : { now: [x], bad: [y] }, inside ? { now: pairsOf(way(links, x, depth[x] - depth[y])) } : {}, { tone: { now: [low[x]] }, span: { piece: piece(y) } })
            continue
          }
          const door = entrance[x], round = size[wheel[y]]
          if (wheel[door] !== wheel[y]) { answers.push(-1); yield draw(['ask', 'other'], `From ${x} to ${y}: the entrance of ${x} is ${door}, and ${y} is on another wheel. The answer is −1.`, { x, y }, { now: [x], bad: [y] }, {}, { tone: { now: [low[x]], bad: [low[y]] } }); continue }
          const far = (place[y] - place[door] + round) % round
          answers.push(depth[x] + far)
          yield draw(['ask', 'ride'], `From ${x} to ${y}: ${depth[x] ? `${some(depth[x], 'click')} to the entrance ${door}, then` : `${x} is on the wheel itself,`} from place ${place[door]} to ${place[y]} on a wheel of ${round}. That is ${depth[x] ? `${depth[x]} + ${far} = ${depth[x] + far}` : some(far, 'click')}.`, { x, y }, { now: x === y ? [] : [x], good: [y] }, { now: pairsOf(way(links, x, depth[x])), good: pairsOf(way(links, door, far)) }, { tone: { now: x === y ? [] : [low[x]], good: [low[y]] } })
        }
        yield draw('end', `Every question took a few comparisons. The answers are ${answers.join(', ').replaceAll('-', '−')}.`, {}, { kept: rim })
        return answers
      },
      code: {
        python: `
def fewest_clicks(links, questions):
    n = len(links)
    incoming = [0] * n
    for y in links:
        incoming[y] += 1
    outside = [x for x in range(n) if incoming[x] == 0]    #@ left
    for x in outside:                            # the list grows while we go
        y = links[x]
        incoming[y] -= 1                         #@ peel
        if incoming[y] == 0:
            outside.append(y)
    wheel, place, size = [-1] * n, [0] * n, [0] * n
    for x in range(n):
        if incoming[x] > 0 and wheel[x] < 0:
            y = x
            while wheel[y] < 0:
                wheel[y], place[y] = x, size[x]  #@ wheel
                size[x] += 1                     #@ wheel
                y = links[y]

    count = [1] * n
    for x in outside:
        count[links[x]] += count[x]              #@ count
    depth, entrance = [0] * n, list(range(n))
    low, free, given = [0] * n, [0] * n, 0
    for x in range(n):
        if wheel[x] >= 0:
            low[x], free[x] = given, given + 1   #@ base
            given += count[x]                    #@ base
    for x in reversed(outside):
        y = links[x]
        depth[x], entrance[x] = depth[y] + 1, entrance[y]    #@ deal
        low[x], free[x] = free[y], free[y] + 1   #@ deal
        free[y] += count[x]                      #@ deal

    answers = []
    for x, y in questions:                       #@ ask
        door, round_ = entrance[x], size[wheel[y]]
        if wheel[y] < 0:
            if low[y] <= low[x] < low[y] + count[y]:
                answers.append(depth[x] - depth[y])    #@ tree
            else:
                answers.append(-1)               #@ beside
        elif wheel[door] != wheel[y]:
            answers.append(-1)                   #@ other
        else:
            answers.append(depth[x] + (place[y] - place[door]) % round_)    #@ ride
    return answers                               #@ end
`,
        js: `
function fewestClicks(links, questions) {
  const n = links.length, incoming = new Int32Array(n), outside = [];
  for (const y of links) incoming[y]++;
  for (let x = 0; x < n; x++) {
    if (incoming[x] === 0) outside.push(x);      //@ left
  }
  for (let i = 0; i < outside.length; i++) {
    const y = links[outside[i]];
    incoming[y]--;                               //@ peel
    if (incoming[y] === 0) outside.push(y);
  }
  const wheel = new Int32Array(n).fill(-1);
  const place = new Int32Array(n), size = new Int32Array(n);
  for (let x = 0; x < n; x++) {
    if (incoming[x] === 0 || wheel[x] >= 0) continue;
    for (let y = x; wheel[y] < 0; y = links[y]) {
      wheel[y] = x;                              //@ wheel
      place[y] = size[x]++;                      //@ wheel
    }
  }

  const count = new Int32Array(n).fill(1), depth = new Int32Array(n);
  for (const x of outside) count[links[x]] += count[x];    //@ count
  const entrance = Int32Array.from(links.keys());
  const low = new Int32Array(n), free = new Int32Array(n);
  let given = 0;
  for (let x = 0; x < n; x++) {
    if (wheel[x] < 0) continue;
    low[x] = given;                              //@ base
    free[x] = given + 1;                         //@ base
    given += count[x];                           //@ base
  }
  for (let i = outside.length - 1; i >= 0; i--) {
    const x = outside[i], y = links[x];
    depth[x] = depth[y] + 1;                     //@ deal
    entrance[x] = entrance[y];                   //@ deal
    low[x] = free[y];                            //@ deal
    free[x] = low[x] + 1;                        //@ deal
    free[y] += count[x];                         //@ deal
  }

  const answers = [];
  for (const [x, y] of questions) {              //@ ask
    const door = entrance[x], round = size[wheel[y]];
    if (wheel[y] < 0) {
      if (low[y] <= low[x] && low[x] < low[y] + count[y]) {
        answers.push(depth[x] - depth[y]);       //@ tree
      } else {
        answers.push(-1);                        //@ beside
      }
    } else if (wheel[door] !== wheel[y]) {
      answers.push(-1);                          //@ other
    } else {
      answers.push(depth[x] + ((place[y] - place[door] + round) % round));    //@ ride
    }
  }
  return answers;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fewestClicks(int[] links, int[][] questions) {
    int n = links.length, total = 0;
    int[] incoming = new int[n], outside = new int[n];
    for (int y : links) incoming[y]++;
    for (int x = 0; x < n; x++) {
      if (incoming[x] == 0) outside[total++] = x;    //@ left
    }
    for (int i = 0; i < total; i++) {
      int y = links[outside[i]];
      incoming[y]--;                             //@ peel
      if (incoming[y] == 0) outside[total++] = y;
    }
    int[] wheel = new int[n], place = new int[n], size = new int[n];
    Arrays.fill(wheel, -1);
    for (int x = 0; x < n; x++) {
      if (incoming[x] == 0 || wheel[x] >= 0) continue;
      for (int y = x; wheel[y] < 0; y = links[y]) {
        wheel[y] = x;                            //@ wheel
        place[y] = size[x]++;                    //@ wheel
      }
    }

    int[] count = new int[n], depth = new int[n], entrance = new int[n];
    int[] low = new int[n], free = new int[n];
    Arrays.fill(count, 1);
    for (int i = 0; i < total; i++) {
      count[links[outside[i]]] += count[outside[i]];    //@ count
    }
    for (int x = 0, given = 0; x < n; x++) {
      if (wheel[x] < 0) continue;
      entrance[x] = x;
      low[x] = given;                            //@ base
      free[x] = given + 1;                       //@ base
      given += count[x];                         //@ base
    }
    for (int i = total - 1; i >= 0; i--) {
      int x = outside[i], y = links[x];
      depth[x] = depth[y] + 1;                   //@ deal
      entrance[x] = entrance[y];                 //@ deal
      low[x] = free[y];                          //@ deal
      free[x] = low[x] + 1;                      //@ deal
      free[y] += count[x];                       //@ deal
    }

    int[] answers = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int x = questions[i][0], y = questions[i][1];    //@ ask
      int door = entrance[x];
      if (wheel[y] < 0) {
        if (low[y] <= low[x] && low[x] < low[y] + count[y]) {
          answers[i] = depth[x] - depth[y];      //@ tree
        } else {
          answers[i] = -1;                       //@ beside
        }
      } else if (wheel[door] != wheel[y]) {
        answers[i] = -1;                         //@ other
      } else {
        int round = size[wheel[y]];              //@ ride
        answers[i] = depth[x] + (place[y] - place[door] + round) % round;    //@ ride
      }
    }
    return answers;                              //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> fewestClicks(const vector<int>& links, const vector<vector<int>>& questions) {
  const int n = links.size();
  vector<int> incoming(n, 0), outside;
  for (int y : links) incoming[y]++;
  for (int x = 0; x < n; x++) {
    if (incoming[x] == 0) outside.push_back(x);  //@ left
  }
  for (int i = 0; i < (int)outside.size(); i++) {
    const int y = links[outside[i]];
    incoming[y]--;                               //@ peel
    if (incoming[y] == 0) outside.push_back(y);
  }
  vector<int> wheel(n, -1), place(n, 0), size(n, 0);
  for (int x = 0; x < n; x++) {
    if (incoming[x] == 0 || wheel[x] >= 0) continue;
    for (int y = x; wheel[y] < 0; y = links[y]) {
      wheel[y] = x;                              //@ wheel
      place[y] = size[x]++;                      //@ wheel
    }
  }

  vector<int> behind(n, 1), depth(n, 0), entrance(n), low(n, 0), free(n, 0);
  iota(entrance.begin(), entrance.end(), 0);
  for (int x : outside) behind[links[x]] += behind[x];    //@ count
  for (int x = 0, given = 0; x < n; x++) {
    if (wheel[x] < 0) continue;
    low[x] = given;                              //@ base
    free[x] = given + 1;                         //@ base
    given += behind[x];                          //@ base
  }
  for (int i = (int)outside.size() - 1; i >= 0; i--) {
    const int x = outside[i], y = links[x];
    depth[x] = depth[y] + 1;                     //@ deal
    entrance[x] = entrance[y];                   //@ deal
    low[x] = free[y];                            //@ deal
    free[x] = low[x] + 1;                        //@ deal
    free[y] += behind[x];                        //@ deal
  }

  vector<int> answers;
  for (const auto& question : questions) {
    const int x = question[0], y = question[1];  //@ ask
    const int door = entrance[x];
    if (wheel[y] < 0) {
      if (low[y] <= low[x] && low[x] < low[y] + behind[y]) {
        answers.push_back(depth[x] - depth[y]);  //@ tree
      } else {
        answers.push_back(-1);                   //@ beside
      }
    } else if (wheel[door] != wheel[y]) {
      answers.push_back(-1);                     //@ other
    } else {
      const int round = size[wheel[y]];          //@ ride
      answers.push_back(depth[x] + (place[y] - place[door] + round) % round);    //@ ride
    }
  }
  return answers;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Compares only the depths', js: changed({ tree: 'depth[x] >= depth[y] && entrance[x] === entrance[y] ? depth[x] - depth[y] : -1' }) },
    { name: 'Takes the shorter way round', js: changed({ ride: 'depth[x] + Math.min((place[y] - place[e] + round) % round, (place[e] - place[y] + round) % round)' }) },
    { name: 'Gives up when the goal lies behind', js: changed({ ride: 'place[y] < place[e] ? -1 : depth[x] + place[y] - place[e]' }) },
    { name: 'Mixes up two wheels', js: changed({ other: 'size[wheel[e]] !== size[wheel[y]]' }) },
    { name: 'Forgets the way to the wheel', js: changed({ ride: '(place[y] - place[e] + round) % round' }) },
    { name: 'Goes round once when it is there already', js: changed({ ride: 'x === y ? round : depth[x] + (place[y] - place[e] + round) % round' }) },
  ],
  mistakes: [
    { title: 'The difference of the depths is taken as the answer', text: 'It tells how many clicks it would have to be, but not whether the goal is on the way. Two branches of a tree have pages with the same depths.', wrong: 'Compares only the depths', shows: { links: [0, 0, 1, 0], questions: [[2, 3]] } },
    { title: 'The wheel is used in both directions', text: 'Links lead one way only. If the goal lies one place behind you, you have to go nearly all the way round.', wrong: 'Takes the shorter way round', shows: { links: [1, 2, 3, 0], questions: [[2, 1]] } },
    { title: 'A negative remainder', text: 'In JavaScript, Java and C++ the remainder of −1 by 4 is −1 and not 3. Add the size of the wheel before you take the remainder.', wrong: 'Gives up when the goal lies behind', shows: { links: [1, 2, 0], questions: [[2, 0]] } },
    { title: 'Places without their wheel', text: 'Every wheel has a place 0. Two places may be compared only after you have checked that both pages are on the same wheel.', wrong: 'Mixes up two wheels', shows: { links: [1, 0, 3, 2], questions: [[0, 3]] } },
  ],
  questions: [
    { q: 'Why does taking away pages leave exactly the wheels?', a: 'A page on a wheel always has the link of the page before it, so it is never taken away. Every other page has only finitely many pages behind it. The outermost go first, and then it is its turn.' },
    { q: 'How does it work if a page may have several links?', a: 'Then there is a choice on the way, and you need a search in rings for each start. The quick answers here come from the fact that the way is fixed.' },
    { q: 'What if links change between the questions?', a: 'Then depths and numbers of whole branches change at once. There are trees that can be cut and joined in about log n steps, but they are a good deal longer to write.' },
    { q: 'How do I find the page where two readers meet first?', a: 'If both are in the same tree, lift the deeper one to the depth of the other with the jumps, and then both together as long as they are on different pages. Else the meeting is on the wheel, or there is none.' },
  ],
  related: ['where-am-i-after-k-steps', 'longest-loop-of-single-arrows', 'is-one-node-above-the-other', 'k-th-node-above', 'points-that-never-run-in-a-circle'],
}
