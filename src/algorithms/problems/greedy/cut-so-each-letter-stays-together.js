const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const wagons = (n) => (n === 1 ? '1 wagon' : `${n} wagons`)
// First and last place of each letter, in the order of the first places
const spansOf = (train) => [...new Set(train)].map((c) => [train.indexOf(c), train.lastIndexOf(c), c])

export default {
  rank: 361,
  title: 'Cut so that each letter stays in one piece',
  also: ['partition labels', 'split a string into parts without shared letters'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'hash map', 'two pointers'],
  topics: ['greedy-intervals', 'hash-tables'],
  about: 'Cut a goods train into as many parts as possible so that wagons for the same town are never separated.',

  task: [
    'A goods train is written as a text. Each letter is a wagon, and the letter says to which town it goes. The train is cut into parts, and the order of the wagons stays as it is.',
    'All wagons for the same town have to be in the same part. Cut the train into as many parts as this rule allows, and return the lengths of the parts from front to back.',
  ],
  call: {
    name: 'cutTrain',
    takes: { train: { type: 'string', label: 'Train', least: 1, upTo: 30000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { train: 'abacbdedef' }, out: [5, 4, 1], why: '“abacb”, “dede” and “f”. After “aba” no cut is possible, because the last b comes later.' },
    { in: { train: 'noon' }, out: [4], why: 'The first and the last wagon go to the same town, so everything in between stays with them.' },
    { in: { train: 'abc' }, out: [1, 1, 1], why: 'No town occurs twice. Each wagon can be a part of its own.' },
  ],
  limits: [
    { is: '1 to 30,000 wagons', so: 'Reading the rest of the train again for each wagon takes about 450 million looks.' },
    { is: 'Small letters from a to z', so: 'There are at most 26 towns, so a table with one entry for each letter is enough.', met: ({ train }) => new Set(train).size === 26 },
  ],
  hints: [
    'Look at the very first wagon. Up to which wagon must the first part reach at the least?',
    'Everything up to there is in the first part now, other letters as well. What do these letters demand?',
    'If you know the last place of each letter, one walk is enough: carry along how far the current part has to reach. When is it finished?',
  ],
  asks: {
    views: { train: { type: 'row', label: 'train' } },
    *steps({ train }) {
      const draw = (say, tone = {}) => ({ say, train: { cells: train, tone } })
      yield draw('Ten wagons. The letter is the town a wagon goes to.')
      yield draw('Wagons for the same town have to stay in one part. This holds for the two wagons to town a.', { pair: [0, 2] })
      yield draw('A cut after “aba” is not allowed. It would separate the two wagons to town b.', { kept: [0, 2], bad: [1, 4] })
      yield draw('Not cutting at all is allowed, but it gives only one part. As many as possible are wanted.', { pair: range(0, 10) })
      yield draw('“abacb”, “dede” and “f” keep every town together. More than three parts are not possible.', { good: [...range(0, 5), 9], pair: range(5, 9) })
      yield draw('Return the lengths from front to back: 5, 4 and 1.', { good: [...range(0, 5), 9], pair: range(5, 9) })
    },
  },
  cases: [
    { name: 'One wagon', in: { train: 'x' } },
    { name: 'All to the same town', in: { train: 'tttt' } },
    { name: 'Blocks side by side', in: { train: 'aabbbc' } },
    { name: 'One hands over to the next', in: { train: 'abcbdced' } },
    { name: 'One town inside another', in: { train: 'abbbac' } },
    { name: 'The last wagon holds all together', in: { train: 'abcda' } },
    { name: 'A single one at the front', in: { train: 'qwew' } },
    { name: 'The whole alphabet', in: { train: 'abcdefghijklmnopqrstuvwxyz' } },
    { name: 'The alphabet there and back', in: { train: 'abcdefghijklmnopqrstuvwxyzyxwvutsrqponmlkjihgfedcba' } },
  ],
  large: [1000, 30000],
  random(r, n = null) {
    if (!n) return { train: r.word(r.int(1, 10), r.pick(['abc', 'abcde', 'abcdefgh'])) }
    // Each stretch of the train takes its letters from a few of its own
    const all = 'abcdefghijklmnopqrstuvwxyz'
    return { train: range(0, n).map((i) => all[Math.min(25, Math.floor((i * 9) / n) * 3 + r.int(0, 2))]).join('') }
  },
  worst: (n) => ({ train: range(0, n).map((i) => 'abcdefghijklmnopqrstuvwxyz'[Math.floor((i * 26) / n)]).join('') }),

  approaches: [
    {
      id: 'search-the-rest',
      name: 'For each wagon search the rest of the train',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each wagon starts a search through all wagons behind it. For 30,000 wagons that is about 450 million looks. The answer itself is not counted as space.',
      idea: [
        'The first part contains the first wagon, so it also has to contain the last wagon to the same town. Search the whole rest of the train for it. The part must reach at least up to there.',
        'All wagons up to that point belong to the part now, and each makes the same demand. So do the same search for the next one, and stretch the part if its town occurs further behind. When every wagon of the part has been asked, cut.',
      ],
      right: 'The part only grows when it has to, because one of its own towns occurs further behind. So no allowed cut can come earlier. And when all its wagons have been asked, no town of the part occurs behind it, so this cut is allowed. What follows is a train of its own, and the same holds there.',
      use: 'For short texts, or to see what the rule demands before looking for something quicker.',
      views: { train: { type: 'row', label: 'train' } },
      *steps({ train }) {
        const n = train.length, parts = []
        const draw = (at, say, start, end, vars, tone) => ({ at, say, vars, train: { cells: train, span: { part: [start, end] }, tone: { gone: range(0, start), ...tone } } })
        for (let start = 0; start < n;) {
          let end = start
          for (let i = start; i <= end; i++) {
            let last = i
            for (let j = i + 1; j < n; j++) if (train[j] === train[i]) last = j
            const old = end, whole = i + 1 < n ? `Search the ${n - 1 - i === 1 ? 'wagon' : `${n - 1 - i} wagons`} behind it` : 'Nothing is behind it'
            end = Math.max(end, last)
            yield draw(end > old ? ['search', 'stretch'] : 'search', `${i === start ? `A new part begins with ${train[i]}.` : `${train[i]} at place ${i} is in the part too.`} ${last === i ? `${whole}: ${i + 1 < n ? 'no other' : 'no further'} ${train[i]}.` : `${whole}: the last ${train[i]} is at place ${last}.${end > old ? ' The part has to reach up to there.' : ' The part reaches that far already.'}`}`, start, end, { start, i, end }, { now: [i], [last > i ? 'pair' : 'now']: last > i ? [last] : [i] })
          }
          parts.push(end - start + 1)
          yield draw('cut', `All ${train.slice(start, end + 1).length === 1 ? 'of the part has' : `${end - start + 1} wagons of the part have`} been asked. None needs a wagon from further behind, so cut after place ${end}: ${wagons(end - start + 1)}.`, start, end, { start, end, parts }, { good: range(start, end + 1) })
          start = end + 1
        }
        yield { at: 'end', say: `The train is used up. The parts have the lengths ${spoken(parts)}.`, vars: { parts }, train: { cells: train, span: { part: [1, 0] }, tone: { good: range(0, n) } } }
        return parts
      },
      code: {
        python: `
def cut_train(train):
    parts = []
    start = 0
    while start < len(train):
        i, end = start, start
        while i <= end:
            for j in range(i + 1, len(train)):   #@ search
                if train[j] == train[i] and j > end:   #@ search
                    end = j                      #@ stretch
            i += 1
        parts.append(end - start + 1)            #@ cut
        start = end + 1                          #@ cut
    return parts                                 #@ end
`,
        js: `
function cutTrain(train) {
  const parts = [];
  let start = 0;
  while (start < train.length) {
    let end = start;
    for (let i = start; i <= end; i++) {
      for (let j = i + 1; j < train.length; j++) {     //@ search
        if (train[j] === train[i] && j > end) {  //@ search
          end = j;                               //@ stretch
        }
      }
    }
    parts.push(end - start + 1);                 //@ cut
    start = end + 1;                             //@ cut
  }
  return parts;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutTrain(String train) {
    List<Integer> parts = new ArrayList<>();
    int start = 0, n = train.length();
    while (start < n) {
      int end = start;
      for (int i = start; i <= end; i++) {
        for (int j = i + 1; j < n; j++) {        //@ search
          if (train.charAt(j) == train.charAt(i) && j > end) {   //@ search
            end = j;                             //@ stretch
          }
        }
      }
      parts.add(end - start + 1);                //@ cut
      start = end + 1;                           //@ cut
    }
    return parts.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> cutTrain(const string& train) {
  vector<int> parts;
  int start = 0, n = train.size();
  while (start < n) {
    int end = start;
    for (int i = start; i <= end; i++) {
      for (int j = i + 1; j < n; j++) {          //@ search
        if (train[j] == train[i] && j > end) {   //@ search
          end = j;                               //@ stretch
        }
      }
    }
    parts.push_back(end - start + 1);            //@ cut
    start = end + 1;                             //@ cut
  }
  return parts;                                  //@ end
}
`,
      },
    },
    {
      id: 'bars-that-overlap',
      name: 'One bar for each letter, join what overlaps',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to find the bars, and then at most 26 of them to join, however long the train is. That is also why the space does not grow.',
      idea: [
        'Draw a bar for each town, from its first wagon to its last. A cut must not go through a bar, because it would separate the two ends.',
        'So bars that overlap belong to the same part. Take the bars in the order of their beginnings and join each one to the current part if it begins inside of it. If it begins behind it, there is a gap that no bar crosses. That is where to cut.',
      ],
      right: 'Whether a cut is allowed can be read from the bars alone: it is allowed exactly where no bar lies across it. Joining overlapping bars leaves only the places between two groups, and these are all allowed cuts. Making every one of them gives the largest number of parts.',
      use: 'To see the question as one about ranges. If you know how to merge overlapping ranges, there is nothing new to write.',
      views: { train: { type: 'row', label: 'train' }, bars: { type: 'intervals', label: 'from the first to the last wagon of each town' } },
      *steps({ train }) {
        const spans = spansOf(train), bars = [], parts = [], done = []
        const draw = (at, say, vars, tone, look, part) => ({ at, say, vars, train: { cells: train, tone, span: { part: part ?? [1, 0] } }, bars: { bars: spans, tone: look } })
        yield draw('bars', `Draw a bar for each town, from its first to its last wagon. ${spans.length === 1 ? 'There is only one' : `The one for ${spans[0][2]} goes from ${spans[0][0]} to ${spans[0][1]}`}. No cut may go through a bar.`, {}, { now: [...new Set(spans[0].slice(0, 2))] }, { now: [0] })
        let start = 0, end = spans[0][1]
        for (let k = 0; k <= spans.length; k++) {
          const [a, b, c] = spans[k] ?? []
          if (k === spans.length || a > end) {
            parts.push(end - start + 1)
            yield draw(k === spans.length ? 'last' : 'cut', k === spans.length ? `No bar is left, so the last part is done at place ${end}. It has ${wagons(end - start + 1)}.` : `The bar of ${c} begins at ${a}, behind ${end}. No bar crosses this gap, so cut here. The part has ${wagons(end - start + 1)}.`, { start, end, parts }, { good: range(start, end + 1), gone: range(0, start) }, { gone: done.filter((i) => spans[i][1] < start), good: bars.splice(0), ...(k < spans.length && { now: [k] }) }, [start, end])
            if (k === spans.length) break
            start = a
            end = b
          }
          const old = end
          end = Math.max(end, b)
          bars.push(k)
          done.push(k)
          yield draw(k && a === start ? ['new', 'join'] : 'join', a === start ? `A part begins with the bar of ${c}: ${a === b ? `only the place ${a}` : `from ${a} to ${b}`}.` : end > old ? `The bar of ${c} begins at ${a}, inside the part, but ends at ${b}. The part has to reach up to ${b} now.` : `The bar of ${c} ${a === b ? `is only the place ${a}` : `goes from ${a} to ${b}`} and lies inside the part. Nothing changes.`, { start, end }, { gone: range(0, start), pair: range(a, b + 1).filter((i) => train[i] === c) }, { gone: done.filter((i) => spans[i][1] < start), pair: bars.filter((i) => i !== k), now: [k] }, [start, end])
        }
        yield draw('end', `The parts have the lengths ${spoken(parts)}.`, { parts }, { good: range(0, train.length) }, {})
        return parts
      },
      code: {
        python: `
def cut_train(train):
    first, last = {}, {}
    for i, town in enumerate(train):             #@ bars
        first.setdefault(town, i)                #@ bars
        last[town] = i                           #@ bars
    parts = []
    start = end = 0
    for town in first:
        if first[town] > end:                    #@ cut
            parts.append(end - start + 1)        #@ cut
            start = first[town]                  #@ new
        end = max(end, last[town])               #@ join
    parts.append(end - start + 1)                #@ last
    return parts                                 #@ end
`,
        js: `
function cutTrain(train) {
  const first = new Map(), last = new Map();
  for (let i = 0; i < train.length; i++) {       //@ bars
    if (!first.has(train[i])) first.set(train[i], i);   //@ bars
    last.set(train[i], i);                       //@ bars
  }
  const parts = [];
  let start = 0, end = 0;
  for (const [town, begin] of first) {
    if (begin > end) {                           //@ cut
      parts.push(end - start + 1);               //@ cut
      start = begin;                             //@ new
    }
    end = Math.max(end, last.get(town));         //@ join
  }
  parts.push(end - start + 1);                   //@ last
  return parts;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutTrain(String train) {
    Map<Character, Integer> first = new LinkedHashMap<>(), last = new HashMap<>();
    for (int i = 0; i < train.length(); i++) {   //@ bars
      first.putIfAbsent(train.charAt(i), i);     //@ bars
      last.put(train.charAt(i), i);              //@ bars
    }
    List<Integer> parts = new ArrayList<>();
    int start = 0, end = 0;
    for (char town : first.keySet()) {
      if (first.get(town) > end) {               //@ cut
        parts.add(end - start + 1);              //@ cut
        start = first.get(town);                 //@ new
      }
      end = Math.max(end, last.get(town));       //@ join
    }
    parts.add(end - start + 1);                  //@ last
    return parts.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> cutTrain(const string& train) {
  vector<int> last(26, -1);
  vector<pair<int, char>> bars;
  for (int i = 0; i < (int)train.size(); i++) {  //@ bars
    if (last[train[i] - 'a'] < 0) bars.push_back({i, train[i]});   //@ bars
    last[train[i] - 'a'] = i;                    //@ bars
  }
  vector<int> parts;
  int start = 0, end = 0;
  for (auto [begin, town] : bars) {
    if (begin > end) {                           //@ cut
      parts.push_back(end - start + 1);          //@ cut
      start = begin;                             //@ new
    }
    end = max(end, last[town - 'a']);            //@ join
  }
  parts.push_back(end - start + 1);              //@ last
  return parts;                                  //@ end
}
`,
      },
    },
    {
      id: 'last-place-of-each-letter',
      name: 'Note the last places, then walk once',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks along the train. The table of last places has at most 26 entries, one for each letter.',
      idea: [
        'The slow way searches the rest of the train for the same letters again and again. So walk over the train once before you begin and write down for each letter where it occurs last.',
        'Then walk a second time. `end` says how far the current part has to reach: the largest of the last places of all its letters. As long as you are before `end`, some letter of the part is still to come. When you stand exactly on `end`, none is, so cut there.',
      ],
      right: 'At place i, `end` is the last place of all letters seen in this part. If i is smaller than `end`, a cut here would separate a letter from its last place, so it is forbidden. If i equals `end`, no letter of the part comes again, so it is allowed. Every allowed cut is made, and cutting early never does harm: the wagons behind the cut have no letter in common with the part, so they lose nothing.',
      use: 'The usual answer: short, one table, and the cuts come out in order while you walk.',
      views: { train: { type: 'row', label: 'train' }, last: { type: 'map', label: 'last place of each letter' } },
      *steps({ train }) {
        const last = new Map(), parts = []
        for (let i = 0; i < train.length; i++) last.set(train[i], i)
        const draw = (at, say, vars, start, end, tone, look = {}) => ({ at, say, vars: { ...vars, parts: [...parts] }, train: { cells: train, at: { i: vars.i ?? null }, span: { part: [start, end] }, tone: { gone: range(0, vars.i === undefined ? 0 : start), ...tone } }, last: { pairs: last, tone: look } })
        yield draw('note', `Where may the train be cut? Only where none of the letters before the cut comes again. So first note where each letter occurs for the last time.`, {}, 1, 0, {})
        let start = 0, end = 0
        for (let i = 0; i < train.length; i++) {
          const c = train[i], old = end, to = last.get(c), here = i === start
          end = Math.max(end, to)
          const news = here ? `A new part begins with ${c}. The last ${c} is at place ${to}` : end > old ? `The last ${c} is at place ${to}, behind ${old}. The part has to reach up to ${to}` : `The last ${c} is at place ${to}. That is not behind ${end}`
          if (i < end) yield draw('stretch', `${news}${here ? ', so the part reaches at least up to there' : end > old ? ' now' : ', so nothing changes'}.`, { i, start, end }, start, end, { now: [i], pair: [to].filter((x) => x !== i) }, { now: [c] })
          else {
            parts.push(end - start + 1)
            yield draw(['stretch', 'cut'], i === start ? `A new part begins with ${c}, and no ${c} comes behind it. So it is a part of its own. Cut here: ${wagons(1)}.` : `This is the last ${c}, and \`end\` is ${end}, where we stand. So none of the letters of this part comes again. Cut here: ${wagons(end - start + 1)}.`, { i, start, end }, start, end, { good: range(start, end + 1) }, { good: [...new Set(train.slice(start, end + 1))] })
            start = i + 1
          }
        }
        yield draw('end', `The whole train is cut. The parts have the lengths ${spoken(parts)}.`, {}, 1, 0, { good: range(0, train.length) })
        return parts
      },
      code: {
        python: `
def cut_train(train):
    last = {town: i for i, town in enumerate(train)}   #@ note
    parts = []
    start = end = 0
    for i, town in enumerate(train):
        end = max(end, last[town])               #@ stretch
        if i == end:                             #@ cut
            parts.append(end - start + 1)        #@ cut
            start = i + 1                        #@ cut
    return parts                                 #@ end
`,
        js: `
function cutTrain(train) {
  const last = new Map();
  for (let i = 0; i < train.length; i++) last.set(train[i], i);   //@ note
  const parts = [];
  let start = 0, end = 0;
  for (let i = 0; i < train.length; i++) {
    end = Math.max(end, last.get(train[i]));     //@ stretch
    if (i === end) {                             //@ cut
      parts.push(end - start + 1);               //@ cut
      start = i + 1;                             //@ cut
    }
  }
  return parts;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutTrain(String train) {
    int[] last = new int[26];
    for (int i = 0; i < train.length(); i++) last[train.charAt(i) - 'a'] = i;   //@ note
    List<Integer> parts = new ArrayList<>();
    int start = 0, end = 0;
    for (int i = 0; i < train.length(); i++) {
      end = Math.max(end, last[train.charAt(i) - 'a']);   //@ stretch
      if (i == end) {                            //@ cut
        parts.add(end - start + 1);              //@ cut
        start = i + 1;                           //@ cut
      }
    }
    return parts.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> cutTrain(const string& train) {
  int last[26] = {}, n = train.size();
  for (int i = 0; i < n; i++) last[train[i] - 'a'] = i;   //@ note
  vector<int> parts;
  int start = 0, end = 0;
  for (int i = 0; i < n; i++) {
    end = max(end, last[train[i] - 'a']);        //@ stretch
    if (i == end) {                              //@ cut
      parts.push_back(end - start + 1);          //@ cut
      start = i + 1;                             //@ cut
    }
  }
  return parts;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts at the last place of the letter the part began with',
      js: `
function cutTrain(train) {
  const parts = [];
  for (let start = 0; start < train.length;) {
    const end = Math.max(start, train.lastIndexOf(train[start]));
    parts.push(end - start + 1);
    start = end + 1;
  }
  return parts;
}
`,
    },
    {
      name: 'Cuts before a letter that is in the part already',
      js: `
function cutTrain(train) {
  const parts = [];
  let seen = new Set();
  for (const c of train) {
    if (seen.has(c)) { parts.push(seen.size); seen = new Set(); }
    seen.add(c);
  }
  parts.push(seen.size);
  return parts;
}
`,
    },
    {
      name: 'Returns where the cuts are and not how long the parts are',
      js: `
function cutTrain(train) {
  const parts = [];
  let end = 0;
  for (let i = 0; i < train.length; i++) {
    end = Math.max(end, train.lastIndexOf(train[i]));
    if (i === end) parts.push(end + 1);
  }
  return parts;
}
`,
    },
    {
      name: 'Joins only equal letters that stand side by side',
      js: `
function cutTrain(train) {
  return train.match(/(.)\\1*/g).map((x) => x.length);
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only the first letter', text: 'The part has to reach up to the last a, but on the way there it also takes in a b, and that one has a last place of its own. Every letter of the part may stretch it.', wrong: 'Cuts at the last place of the letter the part began with', shows: { train: 'abab' } },
    { title: 'Cutting when a letter comes for the second time', text: 'This is the other way round: a repeated letter is a reason not to cut. The parts may contain letters many times, they only must not share one.', wrong: 'Cuts before a letter that is in the part already', shows: { train: 'aab' } },
    { title: 'Returning places instead of lengths', text: 'The length of a part is `end - start + 1`. For this `start` has to move behind the cut each time. The first part is right by chance even without it.', wrong: 'Returns where the cuts are and not how long the parts are', shows: { train: 'ab' } },
    { title: 'Setting `end` instead of stretching it', text: 'The last place of the current letter may lie before `end`. In “abccba” the c would pull the border back. Always take the larger one of the two.' },
  ],
  questions: [
    { q: 'Why does cutting as early as possible give the most parts?', a: 'Whether a cut is allowed does not depend on the other cuts: no letter may stand on both sides of it. So all allowed cuts can be made at the same time, and making each of them gives the largest number. Walking from the left finds every one.' },
    { q: 'What does this have to do with merging ranges?', a: 'Each letter covers the range from its first to its last place. Ranges that overlap have to stay together, and the parts are the merged ranges. The letters come sorted by their beginnings here, because you walk along the text, so no sorting is needed.' },
    { q: 'Is it still O(1) space with other letters?', a: 'The table has one entry for each different letter. With 26 letters that is a fixed number. With any characters or whole words it can have up to n entries, so the space is O(k) for k different ones.' },
    { q: 'What if I want at most a certain number of parts?', a: 'Find all allowed cuts first and then leave some of them out. Any selection of them is allowed, since each cut is allowed on its own.' },
  ],
  related: ['merge-overlapping-intervals'],
}
