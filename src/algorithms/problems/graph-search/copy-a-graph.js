const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// Where the pages of the first sample stand: what can be reached on the left, the rest on the right
const SPOTS = { '[[2,1],[],[5,0],[5],[3],[0,1]]': [[1, 2], [2.1, 1.1], [0, 1], [2.1, 0], [3.1, 0], [1, 0]] }
const spotsOf = (links) => SPOTS[JSON.stringify(links)]
const arrowsOf = (rows) => rows.flatMap((row, a) => row.map((b) => [a, b]))

// Walks through the old and the new pages side by side: each new page has to stand for one old page.
function isCopy(got, { links, home }) {
  const newOf = new Map([[home, 0]]), oldOf = new Map([[0, home]]), waiting = [0]
  while (waiting.length) {
    const page = waiting.pop(), before = links[oldOf.get(page)], after = got[page]
    if (!Array.isArray(after) || after.length !== before.length) return false
    for (const [i, to] of before.entries()) {
      if (!newOf.has(to) && !oldOf.has(after[i])) { newOf.set(to, after[i]); oldOf.set(after[i], to); waiting.push(after[i]) }
      if (newOf.get(to) !== after[i]) return false
    }
  }
  return oldOf.size === got.length
}

export default {
  rank: 295,
  title: 'Copy a graph',
  known: ["Cheney's algorithm"],
  also: ['clone graph', 'deep copy of a graph', 'copy a network of nodes'],
  level: 'medium',
  tags: ['graph', 'hash map', 'breadth-first search', 'queue'],
  topics: ['graphs', 'graph-traversal', 'hash-tables'],
  about: 'An old website moves to a new server. Copy every page that can be reached, once each, and let the copies link to copies.',

  task: [
    'An old website has pages with the numbers 0, 1, 2 and so on. `links[p]` lists the pages that page `p` links to. Some pages can no longer be reached: no chain of links leads to them from the page `home`.',
    'Build a copy with only those pages that can be reached from `home`. The copies get new numbers without gaps, beginning with 0. The copy of `home` is page 0, all other numbers you may give out as you like.',
    'Return for each new page the list of its links, in the same order as on the old page, but with the new numbers.',
  ],
  call: {
    name: 'copyPages',
    takes: {
      links: { type: 'int[][]', label: 'Links of each page', min: 0, max: 9999, least: 1, upTo: 10000, most: 7 },
      home: { type: 'int', label: 'Home page', min: 0, max: 9999, most: 6 },
    },
    gives: 'int[][]',
    valid({ links, home }) {
      const far = links.flat().find((p) => p >= links.length)
      if (far !== undefined) return `There is no page ${far}. With ${links.length} ${links.length === 1 ? 'page' : 'pages'} the last one is ${links.length - 1}.`
      if (home >= links.length) return `The home page has to be one of the pages, 0 to ${links.length - 1}.`
    },
  },
  examples: [
    { in: { links: [[2, 1], [], [5, 0], [5], [3], [0, 1]], home: 2 }, out: [[1, 2], [2, 3], [0, 3], []], why: 'Here 2 became 0, 5 became 1, 0 became 2 and 1 became 3. Page 0 links back to the home page, so its copy does so too. Pages 3 and 4 cannot be reached.' },
    { in: { links: [[1, 1], [0], [0]], home: 1 }, out: [[1], [0, 0]], why: 'Page 1 becomes 0 and page 0 becomes 1. Page 0 has two links to the same page, and both are copied. Nothing leads to page 2.' },
    { in: { links: [[1], [2], [2]], home: 2 }, out: [[0]], why: 'Page 2 only links to itself, so its copy links to itself as well. The other two pages are left out.' },
  ],
  limits: [
    { is: '1 to 10,000 pages', so: 'Going through all copied pages at each link could take 10,000 comparisons, and that for every link.' },
    { is: 'Up to 30,000 links in all', met: ({ links }) => links.flat().length === 30000, so: 'About three for each page, so walking over every link once is quick.' },
    { is: 'A page may link to itself, or twice to the same page', met: ({ links }) => links.some((row, p) => row.includes(p) || new Set(row).size < row.length) },
  ],
  hints: [
    'Begin with `home`. Its links lead to old pages, but in the copy they need new numbers. Where could these numbers come from?',
    'You come to the same page over several links. What must you be able to tell at once, so that it is not copied twice?',
    'A page can get its new number long before its own links are copied. Keep the pages with a number in a line and copy the links of one after the other.',
  ],
  asks: {
    views: { site: { type: 'graph', label: 'the old website', directed: true }, copy: { type: 'graph', label: 'the copy', directed: true } },
    *steps({ links }) {
      const nodes = links.map((_, i) => i), edges = arrowsOf(links), pos = spotsOf(links), spots = pos && [2, 5, 0, 1].map((p) => pos[p])
      const copy = (n, arrows, tone = {}) => ({ nodes: [0, 1, 2, 3].slice(0, n), edges: arrows, pos: spots?.slice(0, n), tone })
      const draw = (say, tone, paths, made) => ({ say, site: { nodes, edges, pos, tone, paths }, copy: made })
      yield draw('An old website with 6 pages. An arrow leads from a page to one it links to. Page 2 is the home page.', { now: [2] }, {}, copy(0, []))
      yield draw('Wanted is a copy of all pages that you can reach from 2 by clicking: 2, 5, 0 and 1.', { good: [2, 5, 0, 1] }, { good: [[2, 5], [2, 0], [5, 0], [5, 1], [0, 1], [0, 2]] }, copy(0, []))
      yield draw('3 and 4 stay behind. 3 has a link to 5, but no arrow leads the other way.', { good: [2, 5, 0, 1], bad: [3, 4] }, { bad: [[4, 3], [3, 5]] }, copy(0, []))
      yield draw('The copies get new numbers without gaps. The home page 2 becomes 0. The other numbers are yours to choose.', { now: [2] }, {}, copy(1, [], { now: [0] }))
      yield draw('Say 5 becomes 1, and 0 becomes 2. Page 2 linked to 5 and 0, so its copy links to 1 and 2.', { now: [2], pair: [5, 0] }, { now: [[2, 5], [2, 0]] }, copy(3, [[0, 1], [0, 2]], { now: [0], pair: [1, 2] }))
      yield draw('Two arrows lead to 1. It is copied once all the same, as page 3, and both links lead to this one copy.', { now: [1] }, { now: [[5, 1], [0, 1]] }, copy(4, [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 0]], { now: [3] }))
      yield draw('Asked for is the list of links of each new page: [1, 2], [2, 3], [0, 3] and an empty one.', { good: [2, 5, 0, 1] }, {}, copy(4, [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 0]], { good: [0, 1, 2, 3] }))
    },
  },
  cases: [
    { name: 'One page without links', in: { links: [[]], home: 0 } },
    { name: 'The home page has no links', in: { links: [[1], [], [0, 1]], home: 1 } },
    { name: 'A circle through all pages', in: { links: [[3], [0], [1], [2]], home: 1 } },
    { name: 'A chain against the numbers', in: { links: [[], [0], [1], [2], [3]], home: 4 } },
    { name: 'Two ways to the same page', in: { links: [[], [3, 2], [0], [0]], home: 1 } },
    { name: 'Everybody links to everybody', in: { links: [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]], home: 3 } },
    { name: 'A page that waits twice', in: { links: [[4], [2, 3], [4, 3], [4, 0], [1]], home: 1 } },
  ],
  large: [500, 10000],
  random(r, n) {
    if (n) return { links: r.list(n, () => r.list(r.int(0, 4), () => r.int(0, n - 1))), home: r.int(0, n - 1) }
    n = r.int(1, 7)
    return { links: r.list(n, () => r.shuffle(r.list(n, (i) => i)).slice(0, r.int(0, Math.min(2, n)))), home: r.int(0, n - 1) }
  },
  worst: (n) => ({ links: Array.from({ length: n }, (_, i) => [(i + n - 1) % n, (i * 7 + 3) % n, (i * 11 + 5) % n]), home: n - 1 }),
  same: (got, want, input) => Array.isArray(got) && isCopy(got, input),

  approaches: [
    {
      id: 'search-the-list-of-copies',
      name: 'Search the list of copied pages',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'With m links in all: for each link the list of copied pages is searched, and it holds up to n pages.',
      idea: [
        'Keep a list `old` with the pages that have a new number. The place in this list is the new number: `old[1] = 5` says that the new page 1 is the old page 5. In the beginning only the home page stands there, at place 0.',
        'Go through this list from the front. For the page at place `i`, look at its links. Search each target in the list. If it is there, its place is the number you need. If not, append it, and it gets the next free number.',
        'The list grows while you go through it. When you come to its end, every page that can be reached is copied.',
      ],
      right: 'A page is appended only when it is missing in the list, so it never gets two numbers. And nothing is forgotten: whatever a copied page links to is in the list after its turn, and everybody in the list has a turn. So link after link the list takes in all that can be reached from the home page, and nothing else.',
      use: 'For a few hundred pages, or when all you can do with a node is to compare it with another one.',
      views: {
        site: { type: 'graph', label: 'the old website', directed: true },
        old: { type: 'row', label: 'old: the place is the new number' },
        copy: { type: 'graph', label: 'the copy', directed: true },
      },
      *steps({ links, home }) {
        const nodes = links.map((_, i) => i), edges = arrowsOf(links), pos = spotsOf(links), old = [home], copy = []
        let open = []
        const draw = (at, say, tone = {}, paths = {}, extra = {}) => ({
          at, say, vars: extra.vars ?? {},
          site: { nodes, edges, pos, tone: { good: old.slice(0, copy.length), pair: old.slice(copy.length), ...tone }, paths },
          old: { cells: old, at: extra.at ?? {}, tone: { good: copy.map((_, i) => i), pair: old.map((_, i) => i).slice(copy.length), ...extra.row } },
          copy: { nodes: old.map((_, i) => i), edges: [...arrowsOf(copy), ...open], pos: pos && old.map((p) => pos[p]), tone: { good: copy.map((_, i) => i), pair: old.map((_, i) => i).slice(copy.length), ...(extra.now === undefined ? {} : { now: [extra.now] }) } },
        })
        yield draw('begin', `Wanted is a copy of all that can be reached from ${home}. The list \`old\` holds the pages with a new number. ${home} stands at place 0, so it becomes page 0.`)
        for (let i = 0; i < old.length; i++) {
          const page = old[i], row = []
          yield draw('take', links[page].length ? `Now the page at place i = ${i}, the old ${page}. It links to ${list(links[page])}. In the copy these links need new numbers.` : `Now the page at place i = ${i}, the old ${page}. It has no links, so the list of its copy stays empty.`, { now: [page] }, { now: links[page].map((b) => [page, b]) }, { at: { i }, now: i, vars: { i } })
          for (const to of links[page]) {
            const place = old.indexOf(to), known = place >= 0, before = old.length
            if (!known) old.push(to)
            const number = known ? place : before
            row.push(number)
            open = row.map((b) => [i, b])
            yield draw(known ? 'search' : ['search', 'add'], known
              ? `Search ${to} in the list: it stands at place ${place}, so it has a copy. No second one, the link leads to page ${number}.`
              : `Search ${to} in the list, ${before === 1 ? 'one comparison' : `${before} comparisons`}: it is not there. Append it. Its place ${number} is its new number.`,
            { now: [page, to] }, { now: [[page, to]] }, { at: { i }, now: number, row: { now: [number] }, vars: { i } })
          }
          copy.push(row)
          open = []
        }
        yield draw('end', `The end of the list is reached, so no copied page has a link left to follow. ${old.length === 1 ? 'One page is' : `${old.length} pages are`} copied.`)
        return copy
      },
      code: {
        python: `
def copy_pages(links, home):
    old = [home]                         #@ begin
    copy = []                            #@ begin
    for page in old:                     #@ take
        row = []
        for to in links[page]:           #@ take
            place = 0                    #@ search
            while place < len(old) and old[place] != to:   #@ search
                place += 1               #@ search
            if place == len(old):
                old.append(to)           #@ add
            row.append(place)
        copy.append(row)
    return copy                          #@ end
`,
        js: `
function copyPages(links, home) {
  const old = [home];                    //@ begin
  const copy = [];                       //@ begin
  for (let i = 0; i < old.length; i++) {
    const row = [];
    for (const to of links[old[i]]) {    //@ take
      let place = old.indexOf(to);       //@ search
      if (place < 0) {
        place = old.length;              //@ add
        old.push(to);                    //@ add
      }
      row.push(place);
    }
    copy.push(row);
  }
  return copy;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] copyPages(int[][] links, int home) {
    List<Integer> old = new ArrayList<>(List.of(home));   //@ begin
    List<int[]> copy = new ArrayList<>();                 //@ begin
    for (int i = 0; i < old.size(); i++) {
      int[] row = links[old.get(i)].clone();              //@ take
      for (int k = 0; k < row.length; k++) {              //@ take
        int place = old.indexOf(row[k]);                  //@ search
        if (place < 0) {
          place = old.size();                             //@ add
          old.add(row[k]);                                //@ add
        }
        row[k] = place;
      }
      copy.add(row);
    }
    return copy.toArray(new int[0][]);                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> copyPages(const vector<vector<int>>& links, int home) {
  vector<int> old{home};                 //@ begin
  vector<vector<int>> copy;              //@ begin
  for (size_t i = 0; i < old.size(); i++) {
    vector<int> row;
    for (int to : links[old[i]]) {       //@ take
      size_t place = find(old.begin(), old.end(), to) - old.begin();   //@ search
      if (place == old.size()) old.push_back(to);   //@ add
      row.push_back(place);
    }
    copy.push_back(row);
  }
  return copy;                           //@ end
}
`,
      },
    },
    {
      id: 'look-up-the-new-number',
      name: 'Look the new number up in a map',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each page has its turn once, and each of the m links costs one look into the map, however many pages are copied already.',
      idea: [
        'The list `old` answers the question “which page is number 1?” at once. The other question, “which number has page 5?”, takes a search. So keep the answers to that one too, in a map `newOf` from the old number to the new one.',
        'For each link, look its target up in the map. If there is an entry, take the number. If there is none, the page is new: give it the next free number, write that into the map and append the page to the list.',
        'The entry is made when a page is **seen** for the first time, not when its turn comes. Until then other pages may link to it as well, and they need the same number.',
      ],
      right: 'The map holds exactly the pages that have a copy, each with one number, because an entry is only made where there was none. A link of the copy therefore always leads to the copy of the page the old link led to. A circle does no harm either: when it comes back to a page, there is an entry, and the page does not get in line again.',
      use: 'The usual way, and not only for websites: with real node objects the map leads from each old object to its new one. The same map tells you which pages were seen.',
      views: {
        site: { type: 'graph', label: 'the old website', directed: true },
        newOf: { type: 'map', label: 'newOf: old number, new number' },
        copy: { type: 'graph', label: 'the copy', directed: true },
      },
      *steps({ links, home }) {
        const nodes = links.map((_, i) => i), edges = arrowsOf(links), pos = spotsOf(links), old = [home], newOf = new Map([[home, 0]]), copy = []
        let open = []
        const draw = (at, say, tone = {}, paths = {}, extra = {}) => ({
          at, say, vars: extra.vars ?? {},
          site: { nodes, edges, pos, tone: { good: old.slice(0, copy.length), pair: old.slice(copy.length), ...tone }, paths },
          newOf: { pairs: newOf, tone: { good: old.slice(0, copy.length), pair: old.slice(copy.length), ...(extra.key === undefined ? {} : { now: [extra.key] }) } },
          copy: { nodes: old.map((_, i) => i), edges: [...arrowsOf(copy), ...open], pos: pos && old.map((p) => pos[p]), tone: { good: copy.map((_, i) => i), pair: old.map((_, i) => i).slice(copy.length), ...(extra.now === undefined ? {} : { now: [extra.now] }) } },
        })
        yield draw('begin', `Wanted is a copy of all that can be reached from ${home}. The map \`newOf\` tells the new number of an old page. ${home} is the home page, so it becomes 0.`)
        for (let i = 0; i < old.length; i++) {
          const page = old[i], row = []
          yield draw('take', links[page].length ? `Now new page ${i}, the old ${page}. It links to ${list(links[page])}. Which new numbers are that? The map knows.` : `Now new page ${i}, the old ${page}. It has no links, so the list of its copy stays empty.`, { now: [page] }, { now: links[page].map((b) => [page, b]) }, { now: i, vars: { i, page } })
          for (const to of links[page]) {
            const known = newOf.has(to)
            if (!known) { newOf.set(to, old.length); old.push(to) }
            const number = newOf.get(to)
            row.push(number)
            open = row.map((b) => [i, b])
            yield draw(known ? 'link' : ['add', 'link'], known
              ? `Look up ${to}: it has the number ${number} already. So no second copy${number < copy.length ? `, and its own links are done` : `, it only waits for its turn`}. The new link leads to ${number}.`
              : `Look up ${to}: no entry, so it was never seen. It gets the next free number, ${number}, and waits until its own links are copied.`,
            { now: [page, to] }, { now: [[page, to]] }, { key: to, now: number, vars: { i, page, to } })
          }
          copy.push(row)
          open = []
        }
        yield draw('end', `Nobody waits any more. ${old.length === 1 ? 'One page is' : `${old.length} pages are`} copied, each of them once.${nodes.length > old.length ? ' The others never turned up, so nothing was done for them.' : ''}`)
        return copy
      },
      code: {
        python: `
def copy_pages(links, home):
    new_of = {home: 0}                   #@ begin
    old = [home]                         #@ begin
    copy = []
    for page in old:                     #@ take
        row = []
        for to in links[page]:           #@ take
            if to not in new_of:         #@ add
                new_of[to] = len(old)    #@ add
                old.append(to)           #@ add
            row.append(new_of[to])       #@ link
        copy.append(row)
    return copy                          #@ end
`,
        js: `
function copyPages(links, home) {
  const newOf = new Map([[home, 0]]);    //@ begin
  const old = [home];                    //@ begin
  const copy = [];
  for (let i = 0; i < old.length; i++) {
    const row = [];
    for (const to of links[old[i]]) {    //@ take
      if (!newOf.has(to)) {              //@ add
        newOf.set(to, old.length);       //@ add
        old.push(to);                    //@ add
      }
      row.push(newOf.get(to));           //@ link
    }
    copy.push(row);
  }
  return copy;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] copyPages(int[][] links, int home) {
    Map<Integer, Integer> newOf = new HashMap<>();   //@ begin
    newOf.put(home, 0);                              //@ begin
    List<Integer> old = new ArrayList<>(List.of(home));   //@ begin
    List<int[]> copy = new ArrayList<>();
    for (int i = 0; i < old.size(); i++) {
      int[] row = links[old.get(i)].clone();         //@ take
      for (int k = 0; k < row.length; k++) {         //@ take
        if (!newOf.containsKey(row[k])) {            //@ add
          newOf.put(row[k], old.size());             //@ add
          old.add(row[k]);                           //@ add
        }
        row[k] = newOf.get(row[k]);                  //@ link
      }
      copy.add(row);
    }
    return copy.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> copyPages(const vector<vector<int>>& links, int home) {
  unordered_map<int, int> newOf{{home, 0}};   //@ begin
  vector<int> old{home};                 //@ begin
  vector<vector<int>> copy;
  for (size_t i = 0; i < old.size(); i++) {
    vector<int> row;
    for (int to : links[old[i]]) {       //@ take
      if (!newOf.count(to)) {            //@ add
        newOf[to] = old.size();          //@ add
        old.push_back(to);               //@ add
      }
      row.push_back(newOf[to]);          //@ link
    }
    copy.push_back(row);
  }
  return copy;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Copies the links with their old numbers',
      js: `
function copyPages(links, home) {
  const old = [home], seen = new Set(old);
  for (const page of old) for (const to of links[page]) if (!seen.has(to)) { seen.add(to); old.push(to); }
  return old.map((page) => [...links[page]]);
}
`,
    },
    {
      name: 'Makes a new copy for every link',
      js: `
function copyPages(links, home) {
  const copy = [];
  const make = (page) => {
    const number = copy.length;
    copy.push([]);
    for (const to of links[page]) copy[number].push(make(to));
    return number;
  };
  make(home);
  return copy;
}
`,
    },
    {
      name: 'Copies the pages that cannot be reached as well',
      js: `
function copyPages(links, home) {
  const old = [home], newOf = new Map([[home, 0]]);
  links.forEach((_, page) => { if (page !== home) { newOf.set(page, old.length); old.push(page); } });
  return old.map((page) => links[page].map((to) => newOf.get(to)));
}
`,
    },
    {
      name: 'Gives a page its number only when its turn comes',
      js: `
function copyPages(links, home) {
  const newOf = new Map(), line = [home], old = [];
  for (const page of line) {
    if (old.length > 2 * links.length) break;
    newOf.set(page, old.length);
    old.push(page);
    for (const to of links[page]) if (!newOf.has(to)) line.push(to);
  }
  return old.map((page) => links[page].map((to) => newOf.get(to)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking over the old numbers', text: 'A copied list of links still points to the old pages. This is what a shallow copy does: the page is new, but all it leads to is the original. Every single link has to be translated.', wrong: 'Copies the links with their old numbers', shows: { links: [[], [0]], home: 1 } },
    { title: 'Copying a page once for each link to it', text: 'If you copy the target of a link without asking whether it has a copy, a page with two links to it appears twice. And on a circle you copy for ever.', wrong: 'Makes a new copy for every link', shows: { links: [[1, 2], [2], []], home: 0 } },
    { title: 'Entering a page into the map too late', text: 'Between the moment a page is seen and the moment its turn comes, others can link to it. If the map does not know it by then, it gets in line twice and is copied twice.', wrong: 'Gives a page its number only when its turn comes', shows: { links: [[1, 2], [3], [3], []], home: 0 } },
    { title: 'Copying everything there is', text: 'Pages that link to others, but cannot be reached themselves, do not belong to the copy. Walk from the home page instead of going through all numbers.', wrong: 'Copies the pages that cannot be reached as well', shows: { links: [[1], [0], [0]], home: 0 } },
  ],
  questions: [
    { q: 'What is the difference between a shallow and a deep copy?', a: 'A shallow copy makes a new node, but its links still lead to the old neighbours. In a deep copy the neighbours are copied as well, and their neighbours, so that no link leads back into the original.' },
    { q: 'How does this look with real node objects?', a: 'The same, only that the map leads from an old object to its new one. When a node is seen for the first time, make an empty copy and enter it into the map. When its turn comes, fill in the neighbours by looking them up.' },
    { q: 'Can I copy depth first instead?', a: 'Yes. The numbers come out differently, which is allowed here. Enter a page into the map before you go on to its links, otherwise a circle never ends. On a long chain deep recursion can fail, a stack of your own cannot.' },
    { q: 'Why does the copied graph not need the pages nobody can reach?', a: 'Nobody could ever get to them from the home page, so the copy behaves the same without them. Memory managers use this: they copy what the program can still reach, and the rest disappears by itself.' },
    { q: 'What is Cheney’s algorithm?', a: 'A way to tidy up memory. Everything that is still in use is copied to a fresh area in just this order, with a line of copied objects whose links are still old. The new address is written into the old object, which saves the map.' },
  ],
  related: ['walk-a-graph-in-rings', 'neighbour-lists-from-links', 'is-there-a-way-between-two-points'],
}
