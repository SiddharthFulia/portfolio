const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// A name of letters for each number: a, b, ... z, ba, bb ...
const word = (i) => { let out = ''; do { out = String.fromCharCode(97 + (i % 26)) + out; i = Math.floor(i / 26) } while (i > 0); return out }
function shelf(folders) {
  const place = new Map(folders.map(([name], i) => [name, i])), up = folders.map(([, inside]) => (inside === '-' ? -1 : place.get(inside) ?? -2)), kids = folders.map(() => [])
  up.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  return { place, up, kids, top: up.indexOf(-1), chain: (i) => { const out = []; for (; i >= 0; i = up[i]) out.push(i); return out } }
}
const drawn = (folders) => { const { kids, top } = shelf(folders), cells = folders.map(([name]) => (name.length > 6 ? `${name.slice(0, 2)}…${name.slice(-2)}` : name)); return (tone = {}) => ({ cells, kids, root: top, tone }) }
// n folders: on(i) says in which earlier one the i-th lies
const filed = (names, on) => names.map((name, i) => [name, i ? names[on(i)] : '-'])
const TREE = { type: 'tree', label: 'each folder lies in the one above it' }

export default {
  rank: 14006,
  title: 'The way from the top to a folder',
  also: ['path from the root to a node', 'build a breadcrumb trail', 'list all ancestors of a node in order'],
  level: 'easy',
  sections: ['linked-lists'],
  parts: { 'tree-techniques': 'ancestors' },
  tags: ['tree', 'hash map', 'simulation'],
  topics: ['trees', 'hash-tables'],
  about: 'Each folder knows only the one it lies in. Write the line that shows the whole way from the top down to the open folder.',

  task: [
    'In a programme for photos there are folders inside folders. For each one the programme has noted two words: its own name and the name of the folder it lies in. Only one folder lies in no other. It is the top one, and there a `-` is noted. Every name occurs once.',
    'Above the pictures there should be a line that says where you are, such as `all > trips > lake`. For that you need the names of all folders on the way.',
    'Return these names, beginning with the top folder and ending with the folder `open` itself. If `open` is not in the list at all, return an empty list.',
  ],
  call: {
    name: 'wayToFolder',
    takes: {
      folders: { type: 'string[][]', label: 'Folder and where it lies', least: 1, upTo: 100000, most: 9, chars: 'abcdefghijklmnopqrstuvwxyz-' },
      open: { type: 'string', label: 'Open folder', least: 1, upTo: 10, most: 10, chars: 'abcdefghijklmnopqrstuvwxyz' },
    },
    gives: 'string[]',
    valid({ folders, open }) {
      const name = /^[a-z]{1,10}$/
      if (folders.some((f) => f.length !== 2)) return 'Each folder needs two words: its name and the name of the one it lies in.'
      if (folders.some(([a, b]) => !name.test(a) || (b !== '-' && !name.test(b)))) return 'Names have 1 to 10 small letters. Only the top folder has `-` as its second word.'
      if (!name.test(open)) return 'The open folder needs a name of 1 to 10 small letters.'
      const { place, up, kids, top } = shelf(folders)
      if (place.size < folders.length) return 'Each name may occur only once.'
      if (up.filter((p) => p === -1).length !== 1) return 'Exactly one folder is the top one. Write `-` there.'
      if (up.includes(-2)) return 'A folder lies in one that is not in the list.'
      const met = [top]
      for (const v of met) for (const w of kids[v]) met.push(w)
      if (met.length < folders.length) return 'Some folders lie inside each other in a circle.'
      return undefined
    },
  },
  examples: [
    { in: { folders: [['lake', 'trips'], ['dog', 'home'], ['all', '-'], ['boat', 'lake'], ['trips', 'all'], ['home', 'all'], ['alps', 'trips']], open: 'boat' }, out: ['all', 'trips', 'lake', 'boat'], why: 'The folder boat lies in lake, lake lies in trips, and trips lies in all. Written from the top, these are four names.' },
    { in: { folders: [['cats', 'zoo'], ['zoo', '-']], open: 'zoo' }, out: ['zoo'], why: 'The top folder itself is open. The way has just this one name.' },
    { in: { folders: [['cats', 'zoo'], ['zoo', '-']], open: 'dogs' }, out: [], why: 'There is no folder with this name.' },
  ],
  limits: [
    { is: '1 to 100,000 folders', so: 'They may all lie inside each other. Searching the list anew for every step up then takes billions of comparisons.' },
    { is: 'Names have 1 to 10 small letters', so: 'Comparing two names costs next to nothing. What counts is how often you do it.' },
  ],
  hints: [
    'From the open folder you know only one direction. Which one, and where does it end?',
    'You come by the names in the wrong order. Do you have to go the way a second time, or can you mend that at the end?',
    'For every step up you need the line of the list that belongs to a name. What can you prepare so that you find it without a search?',
  ],
  asks: {
    views: { tree: TREE, way: { type: 'row', label: 'the line above the pictures' } },
    *steps({ folders, open }) {
      const tree = drawn(folders), { place, chain, kids, top } = shelf(folders), way = chain(place.get(open)).reverse()
      yield { say: 'Seven folders. On top lies the folder all, and the others lie inside of it.', tree: tree({ now: [top] }), way: { cells: [] } }
      yield { say: 'The list only says for each folder in which one it lies. For lake that is trips.', tree: tree({ now: [place.get('lake')], pair: [place.get('trips')] }), way: { cells: [] } }
      yield { say: 'Which folders lie in trips is written nowhere. You would have to look through the list.', tree: tree({ pair: [place.get('trips')], bad: kids[place.get('trips')] }), way: { cells: [] } }
      yield { say: 'Now boat is open. Return the names on the way, from the top down.', tree: tree({ good: way }), way: { cells: way.map((i) => folders[i][0]), tone: { good: range(0, way.length) } } }
    },
  },
  hidden: [
    { name: 'The top folder alone', in: { folders: [['all', '-']], open: 'all' }, breaks: 'Going one step up first. Above the top folder there is only the `-`, and that is no name.', catches: ['Writes the sign of the top folder too'] },
    { name: 'A name that does not exist', in: { folders: [['a', '-'], ['b', 'a'], ['bb', 'b']], open: 'ba' }, breaks: 'Writing down the name before looking whether there is such a folder.', catches: ['Does not notice an unknown folder'] },
    { name: 'Right below the top', in: { folders: [['all', '-'], ['trips', 'all'], ['lake', 'trips']], open: 'trips' }, breaks: 'Writing the folders inside as well. The way ends at trips, lake is not on it.', catches: ['Turns the list round wrongly'] },
    { name: 'The top folder stands first', in: { folders: [['a', '-'], ['b', 'a'], ['c', 'b'], ['d', 'c']], open: 'd' }, breaks: 'One round through the list from the front. When it has come to c, the line of b is long past.', catches: ['Goes through the list once'] },
    { name: 'Names of ten letters', in: { folders: [['photoalbum', '-'], ['photoalbun', 'photoalbum']], open: 'photoalbuk' }, breaks: 'Comparing only the beginning of a name. Here just the last letter is different, and the folder does not exist.', catches: ['Does not notice an unknown folder'] },
    { name: 'Names that begin alike', in: { folders: [['a', '-'], ['aa', 'a'], ['aaa', 'aa'], ['ab', 'a'], ['aab', 'ab']], open: 'aab' }, breaks: 'Guessing from the letters. aab begins like aa but lies in ab.' },
    { name: 'Two long arms', in: { folders: [['s', '-'], ['p', 's'], ['q', 's'], ['r', 'q'], ['t', 'p'], ['u', 'r'], ['v', 't']], open: 'u' }, breaks: 'Mixing two ways. Folder t lies as deep as r but on the other side.', catches: ['Leaves out the open folder', 'Goes through the list once'] },
    { name: 'Largest size, one inside the other', size: 100000, make: (r, n) => { const names = range(0, n).map(word); return { folders: filed(names, (i) => i - 1), open: names[n - 1] } }, want: ({ folders }) => folders.map(([name]) => name), breaks: 'A search through the list for every step, 5 billion comparisons. And putting each name in front of all others.', catches: ['search-the-list'] },
    { name: 'Largest size, mixed', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)).map(word); return { folders: r.shuffle(filed(names, (i) => Math.max(0, i - r.int(1, 2)))), open: names[n - 1] } }, breaks: 'Long ways again, now with names and lines in no order at all.', catches: ['search-the-list', 'Goes through the list once'] },
    { name: 'Largest size, near the top', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)).map(word); return { folders: r.shuffle(filed(names, (i) => r.int(0, i - 1))), open: names[n - 1] } }, breaks: 'Many folders and a short way. Whoever writes the way in the wrong order is found here as well.', catches: ['Writes the way upside down'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.6), names = r.shuffle(range(0, n > 8 ? n : 26)).slice(0, n).map(word), folders = filed(names, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1))
    return { folders: r.shuffle(folders), open: r.chance(0.1) && n < 20 ? word(r.int(26, 90)) : r.chance(0.5) ? names[n - 1] : r.pick(names) }
  },
  worst: (n) => { const names = range(0, n).map(word); return { folders: filed(names, (i) => i - 1).reverse(), open: names[n - 1] } },

  approaches: [
    {
      id: 'search-the-list',
      name: 'Search the list for every step up',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each step up reads half of the list on average. If 100,000 folders lie inside each other, these are 5 billion lines.',
      idea: [
        'Begin at the open folder. Find its line in the list, write the name down, and read in which folder it lies. Then find the line of that one, and so on, until the second word is the `-`.',
        'The names come from the inside outwards. So turn the row round at the end.',
      ],
      right: 'Each line names the one folder that is next on the way up, so no step can go wrong. The folders do not lie in a circle, so each one comes only once, and the way has to end at the top. If the very first search finds nothing, there is no such folder, and the row stays empty.',
      use: 'For one question and a short list. It needs nothing but the list itself.',
      views: { tree: TREE, list: { type: 'grid', label: 'the list: folder and where it lies' }, way: { type: 'row', label: 'names so far' } },
      *steps({ folders, open }) {
        const tree = drawn(folders), { place, up } = shelf(folders), way = [], list = (tone) => ({ rows: folders.map((f) => [...f]), tone })
        let now = open
        yield { at: 'begin', say: `Begin with the open folder, ${open}.`, vars: { now }, tree: tree(place.has(open) ? { now: [place.get(open)] } : {}), list: list({}), way: { cells: [] } }
        while (now !== '-') {
          const i = place.get(now) ?? -1
          if (i < 0) { yield { at: 'none', say: `None of the ${folders.length} lines begins with ${now}. There is no such folder.`, vars: { now }, tree: tree(), list: list({ bad: folders.map((_, r) => [r, 0]) }), way: { cells: [] } }; return [] }
          way.push(folders[i][0])
          const next = folders[i][1]
          yield { at: ['find', 'step'], say: `${i ? `Read ${i + 1} lines until one begins with ${now}` : `The first line begins with ${now} already`}. ${next === '-' ? 'It lies in no other folder, so this is the top.' : `It lies in ${next}.`}`, vars: { now: next }, tree: tree({ good: way.map((name) => place.get(name)), ...(up[i] >= 0 ? { pair: [up[i]] } : {}) }), list: list({ bad: range(0, i).map((r) => [r, 0]), now: [[i, 0]], pair: [[i, 1]] }), way: { cells: [...way] } }
          now = next
        }
        way.reverse()
        yield { at: 'end', say: 'Turn the row round, and it begins at the top.', vars: { now }, tree: tree({ good: way.map((name) => place.get(name)) }), list: list({}), way: { cells: [...way], tone: { good: range(0, way.length) } } }
        return way
      },
      code: {
        python: `
def way_to_folder(folders, open):
    way, now = [], open                           #@ begin
    while now != "-":
        for name, inside in folders:
            if name == now:
                way.append(name)                  #@ find
                now = inside                      #@ step
                break
        else:
            return []                             #@ none
    return way[::-1]                              #@ end
`,
        js: `
function wayToFolder(folders, open) {
  const way = [];
  let now = open;                                 //@ begin
  while (now !== '-') {
    const line = folders.find(([name]) => name === now);
    if (!line) return [];                         //@ none
    way.push(now);                                //@ find
    now = line[1];                                //@ step
  }
  return way.reverse();                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] wayToFolder(String[][] folders, String open) {
    List<String> way = new ArrayList<>();
    String now = open;                            //@ begin
    while (!now.equals("-")) {
      int i = 0;
      while (i < folders.length && !folders[i][0].equals(now)) i++;
      if (i == folders.length) return new String[0];         //@ none
      way.add(now);                               //@ find
      now = folders[i][1];                        //@ step
    }
    Collections.reverse(way);                     //@ end
    return way.toArray(new String[0]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> wayToFolder(const vector<vector<string>>& folders, const string& open) {
  vector<string> way;
  string now = open;                              //@ begin
  while (now != "-") {
    size_t i = 0;
    while (i < folders.size() && folders[i][0] != now) i++;
    if (i == folders.size()) return {};           //@ none
    way.push_back(now);                           //@ find
    now = folders[i][1];                          //@ step
  }
  reverse(way.begin(), way.end());                //@ end
  return way;
}
`,
      },
    },
    {
      id: 'look-up-and-turn-round',
      name: 'Look up the folder above, turn round at the end',
      time: 'O(n)', space: 'O(n)',
      cost: 'One round fills the map, then each step up is one look. That is 100,000 entries and at most 100,000 steps.',
      idea: [
        'The search is the same work again and again: a name is given, and you want the folder it lies in. Put exactly that into a map once, for all folders.',
        'Then go up from the open folder, from name to name, until you come to the `-`. Put each new name at the end of the row. That costs one step, while putting it in front would push all others along. At the end turn the row round once.',
      ],
      right: 'Every name occurs once, so the map holds exactly the one folder above for each. The row therefore has the open folder, the one around it, the one around that, up to the top. Turned round, each name stands right behind the folder it lies in, and the top is first, as asked.',
      use: 'For every line of this kind above a page, and wherever something only knows its parent: folders, groups of goods, answers to a message.',
      views: { tree: TREE, above: { type: 'map', label: 'folder: lies in' }, way: { type: 'row', label: 'names so far' } },
      *steps({ folders, open }) {
        const tree = drawn(folders), { place, up } = shelf(folders), pairs = folders.map(([a, b]) => [a, b]), way = []
        yield { at: 'map', say: `Write all ${folders.length} ${folders.length === 1 ? 'folder' : 'folders'} into a map. Now each name leads at once to the folder it lies in.`, vars: {}, tree: tree(), above: { pairs }, way: { cells: [] } }
        if (!place.has(open)) { yield { at: 'none', say: `The map has no entry for ${open}. There is no such folder, so the row is empty.`, vars: {}, tree: tree(), above: { pairs }, way: { cells: [] } }; return [] }
        for (let i = place.get(open); i >= 0; i = up[i]) {
          const name = folders[i][0]
          way.push(name)
          yield { at: ['push', 'up'], say: `${way.length === 1 ? `Begin with ${name}.` : `Then ${name}.`} ${up[i] < 0 ? 'The map says `-`, so this is the top.' : `The map says: it lies in ${folders[i][1]}.`}`, vars: {}, tree: tree({ good: way.map((w) => place.get(w)), ...(up[i] >= 0 ? { pair: [up[i]] } : {}) }), above: { pairs, tone: { now: [name] } }, way: { cells: [...way], tone: { now: [way.length - 1] } } }
        }
        way.reverse()
        yield { at: 'turn', say: `Turn the row round. ${way.length > 1 ? `The way is ${said(way)}.` : 'With one name nothing changes.'}`, vars: {}, tree: tree({ good: way.map((w) => place.get(w)) }), above: { pairs }, way: { cells: [...way], tone: { good: range(0, way.length) } } }
        return way
      },
      code: {
        python: `
def way_to_folder(folders, open):
    above = {name: inside for name, inside in folders}       #@ map
    if open not in above:
        return []                                 #@ none
    way, now = [], open
    while now != "-":
        way.append(now)                           #@ push
        now = above[now]                          #@ up
    return way[::-1]                              #@ turn
`,
        js: `
function wayToFolder(folders, open) {
  const above = new Map(folders);                 //@ map
  if (!above.has(open)) return [];                //@ none
  const way = [];
  let now = open;
  while (now !== '-') {
    way.push(now);                                //@ push
    now = above.get(now);                         //@ up
  }
  return way.reverse();                           //@ turn
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] wayToFolder(String[][] folders, String open) {
    Map<String, String> above = new HashMap<>();
    for (String[] f : folders) above.put(f[0], f[1]);        //@ map
    if (!above.containsKey(open)) return new String[0];      //@ none
    List<String> way = new ArrayList<>();
    String now = open;
    while (!now.equals("-")) {
      way.add(now);                               //@ push
      now = above.get(now);                       //@ up
    }
    Collections.reverse(way);                     //@ turn
    return way.toArray(new String[0]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> wayToFolder(const vector<vector<string>>& folders, const string& open) {
  unordered_map<string, string> above;
  for (const vector<string>& f : folders) above[f[0]] = f[1];          //@ map
  if (!above.count(open)) return {};              //@ none
  vector<string> way;
  string now = open;
  while (now != "-") {
    way.push_back(now);                           //@ push
    now = above[now];                             //@ up
  }
  reverse(way.begin(), way.end());                //@ turn
  return way;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Writes the way upside down',
      js: `
function wayToFolder(folders, open) {
  const above = new Map(folders), way = [];
  if (!above.has(open)) return way;
  for (let now = open; now !== '-'; now = above.get(now)) way.push(now);
  return way;
}
`,
    },
    {
      name: 'Leaves out the open folder',
      js: `
function wayToFolder(folders, open) {
  const above = new Map(folders), way = [];
  if (!above.has(open)) return way;
  for (let now = above.get(open); now !== '-'; now = above.get(now)) way.push(now);
  return way.reverse();
}
`,
    },
    {
      name: 'Writes the sign of the top folder too',
      js: `
function wayToFolder(folders, open) {
  const above = new Map(folders), way = [];
  if (!above.has(open)) return way;
  for (let now = open; now !== undefined; now = above.get(now)) way.push(now);
  return way.reverse();
}
`,
    },
    {
      name: 'Does not notice an unknown folder',
      js: `
function wayToFolder(folders, open) {
  const above = new Map(folders), way = [];
  for (let now = open; now !== undefined && now !== '-'; now = above.get(now)) way.push(now);
  return way.reverse();
}
`,
    },
    {
      name: 'Goes through the list once',
      js: `
function wayToFolder(folders, open) {
  const ways = new Map();
  for (const [name, inside] of folders) ways.set(name, { inside, name });
  const line = ways.get(open);
  if (!line) return [];
  const way = [open];
  let now = line.inside;
  for (const [name, inside] of folders) if (name === now) { way.push(name); now = inside; }
  return way.reverse();
}
`,
    },
    {
      name: 'Turns the list round wrongly',
      js: `
function wayToFolder(folders, open) {
  const inner = new Map(folders.map(([name, inside]) => [inside, name])), names = new Set(folders.map((f) => f[0])), way = [];
  if (!names.has(open)) return way;
  for (let now = inner.get('-'); now !== undefined; now = inner.get(now)) way.push(now);
  return way;
}
`,
    },
  ],
  mistakes: [
    { title: 'Returning the way upside down', text: 'You walk from the open folder to the top, but the line is read from the top. Either turn the row round once at the end, or fill it from the back if you know its length.', wrong: 'Writes the way upside down', shows: { folders: [['a', '-'], ['b', 'a']], open: 'b' } },
    { title: 'Putting each name in front', text: 'That saves the turning but moves all names written so far by one place, every time. For 100,000 folders inside each other these are 5 billion moves. Put them at the end and turn round once.' },
    { title: 'Taking the sign for a folder', text: 'The `-` only says that nothing comes above. Stop before you write it down. The open folder itself belongs to the way, also if it is the top one.', wrong: 'Writes the sign of the top folder too', shows: { folders: [['all', '-']], open: 'all' } },
    { title: 'Beginning at the top', text: 'From the top you would have to guess which of the folders inside leads to the open one. If you keep only one folder inside each, you end anywhere. Upwards there is always exactly one way.', wrong: 'Turns the list round wrongly', shows: { folders: [['all', '-'], ['trips', 'all'], ['home', 'all']], open: 'trips' } },
  ],
  questions: [
    { q: 'A page shows many folders. Should I build the map each time?', a: 'No. Build it once and keep it. After that every way costs as many steps as it has names, and that is usually a handful.' },
    { q: 'Could each folder store its whole way?', a: 'Yes, then reading it is quick. But if somebody moves a folder, the ways of everything inside have to be written anew. Storing only the folder above makes moving cheap and reading a little longer.' },
    { q: 'What happens if the data has a circle by mistake?', a: 'Then the walk never ends. In real programs count the steps and stop after as many as there are folders. Or keep a set of the names seen, and report the first one that comes a second time.' },
    { q: 'How do I find the folder in which two others both lie?', a: 'Write both ways from the top. They begin alike and part somewhere. The last name they have in common is the smallest folder that holds both.' },
  ],
  related: ['k-th-node-above', 'is-one-node-above-the-other', 'common-ancestor-for-many-pairs'],
}
