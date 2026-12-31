const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pathFrom = (next, at) => { const path = []; for (; at !== -1; at = next[at]) path.push(at); return path }
// The stops in the order asked for, or fewer if something is wrong with the arrows.
function order(next, side) {
  const out = [], pile = [0], seen = new Set()
  while (pile.length) {
    const at = pile.pop()
    if (at === -1 || at >= next.length) continue
    if (seen.has(at)) return []
    seen.add(at); out.push(at); pile.push(next[at], side[at])
  }
  return out
}
// The way stands in the first line, a detour one line lower and never left of its beginning.
function map(next, side) {
  const pos = [], free = [], pile = [[0, 0, 0]]
  while (pile.length) {
    const [at, x, y] = pile.pop(), mine = Math.max(x, free[y] ?? 0)
    pos[at] = [mine, y]
    free[y] = mine + 1
    if (next[at] !== -1) pile.push([next[at], mine + 1, y])
    if (side[at] !== -1) pile.push([side[at], mine, y + 1])
  }
  return pos
}
const arrows = (list) => list.flatMap((to, i) => (to === -1 ? [] : [[i, to]]))
// n stops, each one hung on at a free arrow. `off` is the chance for a detour.
function town(r, n, off) {
  const names = [0, ...r.shuffle(from(1, n))], next = names.map(() => -1), side = names.map(() => -1), ends = [0], plain = []
  for (let i = 1; i < n; i++) {
    const to = names[i]
    if (plain.length && r.chance(off)) {
      const k = r.int(0, plain.length - 1), at = plain[k]
      plain[k] = plain.at(-1); plain.pop()
      side[at] = to
      ends.push(to)
    } else {
      const k = r.int(0, ends.length - 1)
      next[ends[k]] = to
      plain.push(ends[k])
      ends[k] = to
    }
  }
  return { next, side }
}

export default {
  rank: 728,
  title: 'Flatten a list with side lists',
  known: ['depth-first order'],
  also: ['flatten a multilevel linked list', 'linked list with child pointers', 'list with branches in one line'],
  level: 'medium',
  tags: ['linked list', 'stack', 'depth-first search'],
  topics: ['linked-lists', 'stacks'],
  about: 'Some nodes of a linked list have a list of their own. Push each of them in at its place, until one single line is left.',

  task: [
    'An audio guide leads through an old town. The stops have the numbers 0 to n − 1, and the walk begins at stop 0. After stop `i` comes stop `next[i]`. At some stops a detour begins, and `side[i]` is its first stop. A −1 means that there is none.',
    'Whoever comes to a stop with a detour takes the detour first, to its very end. Then the walk goes on with `next[i]`. A detour is a list like the main way, so it can have detours of its own.',
    'Return the numbers of all stops in the order in which they are heard. Every stop is reached in exactly one way.',
  ],
  call: {
    name: 'inOneLine',
    takes: {
      next: { type: 'int[]', label: 'Next stop', min: -1, max: 99999, least: 1, upTo: 100000, most: 9 },
      side: { type: 'int[]', label: 'First stop of the detour', min: -1, max: 99999, least: 1, upTo: 100000, most: 9 },
    },
    gives: 'int[]',
    valid({ next, side }) {
      const n = next.length
      if (side.length !== n) return 'Both lists need one number for each stop.'
      if ([...next, ...side].some((x) => x >= n)) return `There are only stops 0 to ${n - 1}.`
      if (order(next, side).length !== n || [...next, ...side].filter((x) => x !== -1).length !== n - 1) return 'Every stop but 0 has to be reached by exactly one arrow, and no way may lead back.'
      return undefined
    },
  },
  examples: [
    { in: { next: [1, 2, 3, -1, 5, 6, -1, -1], side: [-1, 4, -1, -1, -1, 7, -1, -1] }, out: [0, 1, 4, 5, 7, 6, 2, 3], why: 'At stop 1 the detour 4, 5, 6 begins, and at stop 5 the detour 7. After 7 comes 6, and only then 2 and 3.' },
    { in: { next: [3, -1, -1, 1], side: [2, -1, -1, -1] }, out: [0, 2, 3, 1], why: 'The detour at the beginning has only one stop, the 2. Then the way goes on with 3.' },
    { in: { next: [2, -1, -1, -1], side: [-1, 3, 1, -1] }, out: [0, 2, 1, 3], why: 'The last stop of the main way has a detour, and this one has a detour too. Nothing is left to come back to.' },
    { in: { next: [1, 2, -1], side: [-1, -1, -1] }, out: [0, 1, 2], why: 'Without a detour the list is one line already.' },
  ],
  limits: [
    { is: '1 to 100,000 stops', so: 'Beginning again at stop 0 for each detour can take billions of steps.' },
    { is: 'Detours can lie deep inside each other', so: 'With 100,000 of them inside each other, a function that calls itself for each one runs out of room.', met: ({ side }) => { let deep = 0; for (let at = 0; at !== -1; at = side[at]) deep++; return deep > 5000 } },
  ],
  hints: [
    'You turn off into a detour. Which single number do you have to remember to be able to go on afterwards?',
    'Now a second detour begins inside the first. Which of the two remembered stops is needed first?',
    'Look at the last stop of a detour: its arrow leads nowhere. Where should it lead, so that nobody has to remember anything?',
  ],
  asks: {
    views: { town: { type: 'graph', directed: true, label: 'the town, blue arrows are detours' } },
    *steps({ next, side }) {
      const look = { nodes: from(0, 8), edges: [...arrows(next), ...arrows(side)], pos: map(next, side) }, pair = arrows(side)
      const draw = (say, tone = {}, good = []) => ({ say, town: { ...look, tone, paths: { pair, good } } })
      yield draw('The main way leads over the stops 0, 1, 2 and 3.', { now: [0, 1, 2, 3] })
      yield draw('At stop 1 a detour begins: 4, 5 and 6.', { now: [1], pair: [4, 5, 6] })
      yield draw('At stop 5 there is a detour again, with the single stop 7.', { now: [5], pair: [7] })
      yield draw('First come 0 and 1. Then the detour begins with 4 and 5, and there the inner detour comes first: 7.', { good: [0, 1, 4, 5, 7] })
      yield draw('After 7 the outer detour goes on with 6. Then it is over, and the main way goes on with 2 and 3.', { kept: [0, 1, 4, 5, 7], good: [6, 2, 3] })
      yield draw('The answer is the order in which the stops are heard: 0, 1, 4, 5, 7, 6, 2, 3.', { good: from(0, 8) })
    },
  },
  cases: [
    { name: 'A single stop', in: { next: [-1], side: [-1] } },
    { name: 'Two stops, the second one is a detour', in: { next: [-1, -1], side: [1, -1] } },
    { name: 'A detour at every stop of the way', in: { next: [2, -1, 4, -1, -1, -1], side: [1, -1, 3, -1, 5, -1] } },
    { name: 'Detours inside each other, all go on', in: { next: [5, 4, 3, -1, -1, -1], side: [1, 2, -1, -1, -1, -1] } },
    { name: 'A long detour with one at its end', in: { next: [6, 2, 3, -1, -1, -1, -1], side: [1, -1, -1, 4, 5, -1, -1] } },
    { name: 'Detours at the first and the last stop', in: { next: [1, 2, -1, 4, -1, 6, -1], side: [3, -1, 5, -1, -1, -1, -1] } },
    { name: 'Two detours, each with one of its own', in: { next: [1, -1, 3, -1, 5, -1, -1, -1], side: [2, 4, -1, 6, 7, -1, -1, -1] } },
    { name: '600 stops, a detour at every third one', in: { next: from(0, 600).map((i) => (i % 3 === 2 || i === 597 ? -1 : i % 3 ? i + 1 : i + 3)), side: from(0, 600).map((i) => (i % 3 ? -1 : i + 1)) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => town(r, n, r.pick([0.2, 0.4, 0.6])),
  worst(n) {
    // Half of the stops: detours inside each other, all of which go on. The rest: one long way.
    const deep = Math.floor(n / 4)
    return {
      next: from(0, n).map((i) => (i < deep ? deep + i : i < 2 * deep ? (i === deep ? 2 * deep : -1) : i + 1 < n ? i + 1 : -1)),
      side: from(0, n).map((i) => (i + 1 < deep ? i + 1 : -1)),
    }
  },

  approaches: [
    {
      id: 'again',
      name: 'Push in one detour, begin again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each detour the line is searched from stop 0 and written anew. With n / 2 detours these are up to n² / 2 steps.',
      idea: [
        'Write down the main way as a line. Then look from the front for the first stop with a detour that was not pushed in yet.',
        'Push all stops of this detour in behind it. The stops that came next move back. Then begin again at the front, because the new stops may have detours too.',
        'When no stop with an open detour is left, the line is complete.',
      ],
      right: 'A detour has to come right behind the stop where it begins, and before all that came next. That is where it is pushed in. Later detours are pushed in right behind the stops where they begin, and the order of the others stays as it was. Each round closes one detour, so the rounds come to an end.',
      use: 'To see on paper what the task means. It does the same search again and again, although nothing can be open any more in front of the last place.',
      views: { town: { type: 'graph', directed: true, label: 'the town, blue arrows are detours' }, line: { type: 'row', label: 'the line so far' } },
      *steps({ next, side }) {
        const open = side.slice(), pos = map(next, side), edges = [...arrows(next), ...arrows(side)]
        let line = pathFrom(next, 0)
        const draw = (at, say, tone = {}, fresh = []) => ({ at, say, town: { nodes: next.map((_, i) => i), edges, pos, tone: { kept: line, ...tone }, paths: { pair: arrows(open) } }, line: { cells: line, tone: Object.fromEntries(Object.entries({ ...tone, good: fresh }).map(([k, l]) => [k, l.map((s) => line.indexOf(s))])) } })
        yield draw('start', `Write down the main way: ${line.length > 9 ? `${line.length} stops` : line.join(', ')}.`)
        for (;;) {
          const i = line.findIndex((s) => open[s] !== -1)
          if (i < 0) break
          const at = line[i], path = pathFrom(next, open[at])
          yield draw('look', `Search from the front. Stop ${at} is the first one with an open detour.`, { now: [at] })
          line = [...line.slice(0, i + 1), ...path, ...line.slice(i + 1)]
          open[at] = -1
          yield draw('push', `Push its detour in behind the ${at}: ${path.join(', ')}. ${i + path.length + 1 < line.length ? 'What came next moves back.' : 'Nothing came next here.'}`, { now: [at] }, path)
        }
        yield draw('end', `No open detour is left. The line has all ${line.length} stops, so it is the answer.`, { good: line }, line)
        return line
      },
      code: {
        python: `
def in_one_line(next, side):
    def path_from(at):
        path = []
        while at != -1:
            path.append(at)
            at = next[at]
        return path

    line = path_from(0)                                          #@ start
    side = list(side)
    while True:
        i = 0
        while i < len(line) and side[line[i]] == -1:             #@ look
            i += 1                                               #@ look
        if i == len(line):
            return line                                          #@ end
        detour = path_from(side[line[i]])                        #@ push
        side[line[i]] = -1
        line = line[:i + 1] + detour + line[i + 1:]              #@ push
`,
        js: `
function inOneLine(next, side) {
  const pathFrom = (at) => {
    const path = [];
    for (; at !== -1; at = next[at]) path.push(at);
    return path;
  };
  const open = side.slice();
  let line = pathFrom(0);                                        //@ start
  for (;;) {
    const i = line.findIndex((stop) => open[stop] !== -1);       //@ look
    if (i < 0) return line;                                      //@ end
    const detour = pathFrom(open[line[i]]);                      //@ push
    open[line[i]] = -1;
    line = [...line.slice(0, i + 1), ...detour, ...line.slice(i + 1)];  //@ push
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> pathFrom(int at, int[] next) {
    List<Integer> path = new ArrayList<>();
    for (; at != -1; at = next[at]) path.add(at);
    return path;
  }

  static int[] inOneLine(int[] next, int[] side) {
    int[] open = side.clone();
    List<Integer> line = pathFrom(0, next);                      //@ start
    while (true) {
      int i = 0;
      while (i < line.size() && open[line.get(i)] == -1) i++;    //@ look
      if (i == line.size()) break;
      List<Integer> detour = pathFrom(open[line.get(i)], next);  //@ push
      open[line.get(i)] = -1;
      line.addAll(i + 1, detour);                                //@ push
    }
    return line.stream().mapToInt(Integer::intValue).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> pathFrom(int at, const vector<int>& next) {
  vector<int> path;
  for (; at != -1; at = next[at]) path.push_back(at);
  return path;
}

vector<int> inOneLine(vector<int> next, vector<int> side) {
  vector<int> line = pathFrom(0, next);                          //@ start
  while (true) {
    size_t i = 0;
    while (i < line.size() && side[line[i]] == -1) i++;          //@ look
    if (i == line.size()) return line;                           //@ end
    vector<int> detour = pathFrom(side[line[i]], next);          //@ push
    side[line[i]] = -1;
    line.insert(line.begin() + i + 1, detour.begin(), detour.end());  //@ push
  }
}
`,
      },
    },
    {
      id: 'pile',
      name: 'Remember where to come back to',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each stop is visited once. The pile holds one stop for each detour that is not finished yet.',
      idea: [
        'Walk as the listeners do. At a stop with a detour, note the stop that would have come next, and turn off.',
        'When a way ends, go on at the stop that was noted last. For this the notes lie on a pile, called a stack: the newest one is on top and comes off first.',
        'When a way ends and the pile is empty, the walk is over.',
      ],
      right: 'The detour begun last lies inside all others, so it is the first one to end. That is why the newest note is the right one. Each note is taken off once, when its detour is finished, so every stop is heard once and in its place.',
      use: 'When the arrows must not be changed, for example because others use the list too.',
      views: { town: { type: 'graph', directed: true, label: 'the town, blue arrows are detours' }, pile: { type: 'row', label: 'come back to, the last one first' } },
      *steps({ next, side }) {
        const pos = map(next, side), look = { nodes: next.map((_, i) => i), edges: [...arrows(next), ...arrows(side)], pos }, heard = [], pile = []
        let at = 0
        const draw = (mark, say, top = null) => ({ at: mark, say, vars: { heard: heard.join(', ') }, town: { ...look, tone: { kept: heard, pair: pile, now: [at] }, paths: { pair: arrows(side) } }, pile: { cells: pile, tone: { now: top === null ? [] : [top] } } })
        for (;;) {
          heard.push(at)
          const hear = `Stop ${at} is heard.`, on = next[at], off = side[at]
          if (off !== -1) {
            if (on !== -1) pile.push(on)
            yield draw(on === -1 ? ['hear', 'into'] : ['hear', 'keep', 'into'], `${hear} A detour begins here. ${on === -1 ? 'Nothing would come next, so there is nothing to note.' : `Note the ${on} for later.`} Turn off to ${off}.`, on === -1 ? null : pile.length - 1)
            at = off
          } else if (on !== -1) {
            yield draw(['hear', 'on'], `${hear} No detour here, so go on to ${on}.`)
            at = on
          } else if (pile.length) {
            const back = pile.at(-1)
            yield draw(['hear', 'back'], `${hear} This way ends here. The last note says ${back}, so go on there and take the note off.`, pile.length - 1)
            at = pile.pop()
          } else {
            yield draw(['hear', 'end'], `${hear} The way ends and no note is left. ${next.length === 1 ? 'That was the only stop.' : `All ${next.length} stops were heard.`}`)
            return heard
          }
        }
      },
      code: {
        python: `
def in_one_line(next, side):
    heard, pile, at = [], [], 0
    while True:
        heard.append(at)               #@ hear
        if side[at] != -1:
            if next[at] != -1:
                pile.append(next[at])  #@ keep
            at = side[at]              #@ into
        elif next[at] != -1:
            at = next[at]              #@ on
        elif pile:
            at = pile.pop()            #@ back
        else:
            return heard               #@ end
`,
        js: `
function inOneLine(next, side) {
  const heard = [], pile = [];
  let at = 0;
  for (;;) {
    heard.push(at);                          //@ hear
    if (side[at] !== -1) {
      if (next[at] !== -1)
        pile.push(next[at]);                 //@ keep
      at = side[at];                         //@ into
    } else if (next[at] !== -1) {
      at = next[at];                         //@ on
    } else if (pile.length) {
      at = pile.pop();                       //@ back
    } else {
      return heard;                          //@ end
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] inOneLine(int[] next, int[] side) {
    int[] heard = new int[next.length];
    Deque<Integer> pile = new ArrayDeque<>();
    int count = 0, at = 0;
    while (true) {
      heard[count++] = at;                   //@ hear
      if (side[at] != -1) {
        if (next[at] != -1)
          pile.push(next[at]);               //@ keep
        at = side[at];                       //@ into
      } else if (next[at] != -1) {
        at = next[at];                       //@ on
      } else if (!pile.isEmpty()) {
        at = pile.pop();                     //@ back
      } else {
        return heard;                        //@ end
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> inOneLine(vector<int> next, vector<int> side) {
  vector<int> heard, pile;
  int at = 0;
  while (true) {
    heard.push_back(at);                     //@ hear
    if (side[at] != -1) {
      if (next[at] != -1)
        pile.push_back(next[at]);            //@ keep
      at = side[at];                         //@ into
    } else if (next[at] != -1) {
      at = next[at];                         //@ on
    } else if (!pile.empty()) {
      at = pile.back();                      //@ back
      pile.pop_back();                       //@ back
    } else {
      return heard;                          //@ end
    }
  }
}
`,
      },
    },
    {
      id: 'hang',
      name: 'Lead the end of the detour back',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each stop is visited once by `at`, and passed by `last` at most once more. Besides the answer only two names are needed. The copy of `next` only leaves the input as it was.',
      idea: [
        'At a stop with a detour go ahead to the last stop of this detour. Its arrow leads nowhere. Let it lead to the stop that would have come next.',
        'Then let the arrow of the stop itself lead into the detour. So the detour is part of the way now, and nothing has to be remembered: the end of the detour knows where to go on.',
        'Take one step along the arrow and do the same there. Detours inside the detour are met later, and they are hung in just like this one.',
      ],
      right: [
        'After two arrows were bent, the stop is followed by its detour, and the detour by what came next before. That is the order asked for, only that detours further along are still open. They all lie ahead of the walker, so none is forgotten.',
        '`last` only runs along the detour itself, not into detours of it. So no stop is passed by it twice, and all these walks together have at most n steps.',
      ],
      use: 'When the list may be changed. The note of where to go on is kept in the arrow that led nowhere before.',
      views: { town: { type: 'graph', directed: true, label: 'the town, blue arrows are detours' } },
      *steps({ next: before, side: branch }) {
        const next = before.slice(), side = branch.slice(), pos = map(before, branch), heard = []
        const draw = (at, say, tone = {}, notes = {}, fresh = []) => ({ at, say, town: { nodes: next.map((_, i) => i), edges: [...arrows(next), ...arrows(side)], pos, notes: next.map((_, i) => notes[i]), tone: { kept: heard, ...tone }, paths: { pair: arrows(side), now: fresh } } })
        for (let at = 0; at !== -1; at = next[at]) {
          if (side[at] !== -1) {
            const first = side[at], last = pathFrom(next, first).at(-1), on = next[at]
            yield draw('last', `Stop ${at} has a detour. ${last === first ? `Its only stop is the ${last}` : `Go ahead to its last stop, the ${last}`}. The arrow of the ${last} leads nowhere.`, { now: [at], pair: [last] }, { [at]: 'at', [last]: 'last' })
            next[last] = on
            next[at] = first
            side[at] = -1
            yield draw('hang', on === -1 ? `Nothing comes after the ${at}, so the ${last} stays the end. The ${at} leads into the detour now, to ${first}.` : `Bend two arrows: the ${last} leads to the ${on} now, and the ${at} leads into the detour, to ${first}.`, { now: [at], pair: [last] }, { [at]: 'at', [last]: 'last' }, on === -1 ? [[at, first]] : [[last, on], [at, first]])
          }
          heard.push(at)
          yield draw('go', next[at] === -1 ? `Stop ${at} is heard, and its arrow leads nowhere. The end is reached.` : `Stop ${at} is heard. Follow its arrow to the ${next[at]}.`, { now: [at] }, { [at]: 'at' })
        }
        yield draw('end', next.length > 9 ? 'All detours are hung in. One single line is left.' : `One single line is left. Along the arrows it reads ${heard.join(', ')}.`, { good: heard }, {}, arrows(next))
        return heard
      },
      code: {
        python: `
def in_one_line(next, side):
    next = list(next)
    heard, at = [], 0
    while at != -1:
        if side[at] != -1:
            last = side[at]
            while next[last] != -1:  #@ last
                last = next[last]    #@ last
            next[last] = next[at]    #@ hang
            next[at] = side[at]      #@ hang
        heard.append(at)             #@ go
        at = next[at]                #@ go
    return heard                     #@ end
`,
        js: `
function inOneLine(next, side) {
  const heard = [];
  let at = 0;
  while (at !== -1) {
    if (side[at] !== -1) {
      let last = side[at];
      while (next[last] !== -1)  //@ last
        last = next[last];       //@ last
      next[last] = next[at];     //@ hang
      next[at] = side[at];       //@ hang
    }
    heard.push(at);              //@ go
    at = next[at];               //@ go
  }
  return heard;                  //@ end
}
`,
        java: `
class Solution {
  static int[] inOneLine(int[] next, int[] side) {
    int[] heard = new int[next.length];
    int count = 0, at = 0;
    while (at != -1) {
      if (side[at] != -1) {
        int last = side[at];
        while (next[last] != -1)  //@ last
          last = next[last];      //@ last
        next[last] = next[at];    //@ hang
        next[at] = side[at];      //@ hang
      }
      heard[count++] = at;        //@ go
      at = next[at];              //@ go
    }
    return heard;                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> inOneLine(vector<int> next, vector<int> side) {
  vector<int> heard;
  int at = 0;
  while (at != -1) {
    if (side[at] != -1) {
      int last = side[at];
      while (next[last] != -1)  //@ last
        last = next[last];      //@ last
      next[last] = next[at];    //@ hang
      next[at] = side[at];      //@ hang
    }
    heard.push_back(at);        //@ go
    at = next[at];              //@ go
  }
  return heard;                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hears the detours only after the whole way',
      js: `
function inOneLine(next, side) {
  const heard = [], later = [0];
  for (let k = 0; k < later.length; k++) {
    for (let at = later[k]; at !== -1; at = next[at]) {
      heard.push(at);
      if (side[at] !== -1) later.push(side[at]);
    }
  }
  return heard;
}
`,
    },
    {
      name: 'Hangs the rest behind the first stop of the detour',
      js: `
function inOneLine(next, side) {
  const heard = [];
  for (let at = 0; at !== -1; at = next[at]) {
    if (side[at] !== -1) {
      next[side[at]] = next[at];
      next[at] = side[at];
    }
    heard.push(at);
  }
  return heard;
}
`,
    },
    {
      name: 'Remembers only one stop to come back to',
      js: `
function inOneLine(next, side) {
  const heard = [];
  let back = -1, at = 0;
  while (at !== -1) {
    heard.push(at);
    if (side[at] !== -1) { back = next[at]; at = side[at]; }
    else if (next[at] !== -1) at = next[at];
    else { at = back; back = -1; }
  }
  return heard;
}
`,
    },
    {
      name: 'Takes the oldest note first',
      js: `
function inOneLine(next, side) {
  const heard = [], notes = [];
  let at = 0;
  while (at !== -1) {
    heard.push(at);
    if (side[at] !== -1) { if (next[at] !== -1) notes.push(next[at]); at = side[at]; }
    else if (next[at] !== -1) at = next[at];
    else at = notes.length ? notes.shift() : -1;
  }
  return heard;
}
`,
    },
  ],
  mistakes: [
    { title: 'Bending the wrong stop back', text: 'The last stop of the detour has to lead on to the main way. If the first one is bent, its old arrow is overwritten, and all other stops of the detour are lost.', wrong: 'Hangs the rest behind the first stop of the detour', shows: { next: [3, 2, -1, -1], side: [1, -1, -1, -1] } },
    { title: 'Saving the detours for the end', text: 'A list of detours that are done later gives another order: first the whole main way, then the detours. Here each detour comes at its own place, before the way goes on.', wrong: 'Hears the detours only after the whole way', shows: { next: [2, -1, -1], side: [1, -1, -1] } },
    { title: 'One name for the way back', text: 'With a detour inside a detour two places wait at the same time. A single variable forgets the outer one as soon as the inner one begins, and the rest of the main way is never heard.', wrong: 'Remembers only one stop to come back to', shows: { next: [4, 3, -1, -1, -1], side: [1, 2, -1, -1, -1] } },
    { title: 'Coming back in the wrong order', text: 'The detour begun last ends first. Whoever takes the oldest note goes back to the main way at once and hears the rest of the outer detour too late.', wrong: 'Takes the oldest note first', shows: { next: [3, 4, -1, -1, -1], side: [1, 2, -1, -1, -1] } },
  ],
  questions: [
    { q: 'Is this a binary tree in disguise?', a: 'Yes. Every node has at most two arrows, and no two ways meet again. Take `side` for the left child and `next` for the right child, and the order asked for is “node, left part, right part”. So everything that works for that walk works here too.' },
    { q: 'Two loops inside each other, and still O(n)?', a: 'The inner loop runs along one detour, and only once, when this detour is hung in. Each stop lies on one path only. So all inner loops together take at most n steps, however the detours are shared out.' },
    { q: 'What changes if the nodes have arrows back as well?', a: 'For each arrow you bend, the arrow back has to be bent too: the first stop of the detour leads back to the fork, and the stop that comes next leads back to the last one of the detour.' },
    { q: 'What if all detours should come after the main way?', a: 'Then hang each detour behind the last stop of the whole line, instead of behind the fork. The line itself remembers what is still to come, and one pointer to its end is enough.' },
  ],
  related: ['flatten-a-tree-into-a-line', 'preorder-walk-of-a-tree', 'copy-a-list-with-extra-arrows'],
}
