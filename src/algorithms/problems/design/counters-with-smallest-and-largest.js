const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const votes = (n) => (n === 1 ? 'one vote' : `${n} votes`)
const called = (name) => (name ? `“${name}”` : '“”, nobody has a vote')

export default {
  rank: 643,
  title: 'Counters with smallest and largest',
  known: ['doubly linked list of groups', 'hash map'],
  also: ['all o(1) data structure', 'most and least frequent key', 'increment and decrement with max and min key'],
  level: 'medium',
  sections: ['linked-lists'],
  tags: ['design', 'hash map', 'linked list', 'counting'],
  topics: ['hash-tables', 'linked-lists'],
  about: 'Votes for ice cream come and go one at a time. Name the flavour with the most and the one with the fewest, at once.',

  task: [
    'An ice cream shop lets its guests vote for flavours. Build a class `VoteBoard`. `up(name)` gives the flavour one more vote, and a flavour without votes comes onto the board with one. `down(name)` takes one vote back. At 0 votes the flavour leaves the board. For a flavour that is not on the board, `down` does nothing.',
    '`most()` returns the flavour with the most votes, `least()` the one with the fewest votes on the board. If several are equal, it is the one that has had its present number of votes the longest. On an empty board both return an empty text.',
  ],
  call: {
    kind: 'class',
    name: 'VoteBoard',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 20000, most: 12 } },
    does: { up: { takes: { name: 'string' } }, down: { takes: { name: 'string' } }, most: { gives: 'string' }, least: { gives: 'string' } },
    valid({ calls }) {
      if (calls.some(([, name]) => name !== undefined && !/^[a-z]{1,8}$/.test(name))) return 'A flavour has 1 to 8 small letters from a to z.'
    },
  },
  examples: [
    { in: { calls: [['up', 'mint'], ['up', 'fig'], ['up', 'mint'], ['up', 'mint'], ['least'], ['most'], ['down', 'fig'], ['least'], ['up', 'plum'], ['up', 'plum'], ['down', 'mint'], ['most']] }, out: [null, null, null, null, 'fig', 'mint', null, 'mint', null, null, null, 'plum'], why: 'When fig loses its only vote, mint is alone on the board, with 3 votes. At the end mint and plum both have 2, but plum has had them for longer.' },
    { in: { calls: [['least'], ['up', 'kiwi'], ['down', 'kiwi'], ['most'], ['down', 'kiwi'], ['up', 'kiwi'], ['most']] }, out: ['', null, null, '', null, null, 'kiwi'], why: 'The second down finds no kiwi on the board and does nothing. So one up is enough to bring it back.' },
    { in: { calls: [['up', 'lime'], ['up', 'nut'], ['most'], ['least'], ['up', 'lime'], ['down', 'lime'], ['most']] }, out: [null, null, 'lime', 'lime', null, null, 'nut'], why: 'Both have one vote, and lime was first. Then lime goes up and comes back down, so by now nut has had its one vote for longer.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'With thousands of flavours on the board you cannot go through all of them for every question.' },
    { is: 'Names have 1 to 8 letters', so: 'A map finds a flavour by its name in one step.', met: ({ calls }) => calls.some(([, name]) => name?.length === 8) },
    { is: 'One call changes one flavour by one vote', so: 'A flavour never jumps. That is what the quick way lives on.' },
  ],
  hints: [
    'Put all flavours with the same number of votes together in a group. How far does a flavour move when it gets one more vote?',
    'The last flavour with one vote leaves the board. Which group has the fewest votes now? Must that be the one with two?',
    'Keep only groups that hold a flavour, and let each of them know the next one above and below. What has to happen in this chain when a flavour moves?',
  ],
  asks: {
    views: { board: { type: 'map', label: 'flavours and their votes' } },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, board: { pairs, tone } })
      yield draw('The guests have voted three times for mint and once for fig.', [['mint', 3], ['fig', 1]])
      yield draw('least returns fig, most returns mint.', [['mint', 3], ['fig', 1]], { good: ['fig'], pair: ['mint'] }, { least: 'fig', most: 'mint' })
      yield draw('Someone takes back the vote for fig. With 0 votes it leaves the board.', [['mint', 3], ['fig', 0]], { bad: ['fig'] })
      yield draw('Now least has to return mint. From 1 the smallest number has jumped to 3, although only one vote has changed.', [['mint', 3]], { good: ['mint'] }, { least: 'mint' })
      yield draw('plum gets two votes, one after the other.', [['mint', 3], ['plum', 2]], { now: ['plum'] })
      yield draw('mint loses one. Both have 2 votes, but plum has had 2 for longer. So most returns plum.', [['mint', 2], ['plum', 2]], { good: ['plum'] }, { most: 'plum' })
    },
  },
  hidden: [
    { name: 'An empty board', in: { calls: [['most'], ['least'], ['down', 'fig'], ['least']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The largest comes down', in: { calls: [['up', 'fig'], ['up', 'fig'], ['up', 'fig'], ['up', 'nut'], ['down', 'fig'], ['down', 'fig'], ['most'], ['down', 'fig'], ['most']] }, breaks: 'Code that takes the flavour that came onto the board first.', catches: ['Takes the flavour that came onto the board first'] },
    { name: 'A wide gap', in: { calls: [['up', 'a'], ['up', 'a'], ['up', 'a'], ['up', 'a'], ['up', 'b'], ['least'], ['down', 'b'], ['least'], ['up', 'b'], ['least']] }, breaks: 'Code that expects the fewest votes to change by one only.', catches: ['Expects the fewest votes to change by one only', 'Leaves flavours with 0 votes on the board'] },
    { name: 'The smallest goes up', in: { calls: [['up', 'a'], ['up', 'a'], ['up', 'b'], ['least'], ['up', 'b'], ['least'], ['up', 'b'], ['least'], ['most']] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Into the middle of the chain', in: { calls: [['up', 'a'], ['up', 'a'], ['up', 'a'], ['up', 'b'], ['up', 'c'], ['up', 'c'], ['down', 'a'], ['down', 'a'], ['most'], ['least']] }, breaks: 'Code that takes the flavour that came onto the board first.', catches: ['Takes the flavour that came onto the board first'] },
    { name: 'Down out of a full group', in: { calls: [['up', 'nut'], ['up', 'fig'], ['up', 'fig'], ['up', 'nut'], ['down', 'nut'], ['least'], ['most'], ['up', 'nut'], ['least'], ['most']] }, breaks: 'Code that takes the flavour that came onto the board first.', catches: ['Takes the flavour that came onto the board first'] },
    { name: 'Taken back too often', in: { calls: [['up', 'fig'], ['down', 'fig'], ['down', 'fig'], ['down', 'fig'], ['up', 'fig'], ['least']] }, breaks: 'Code that counts below 0 for a flavour without votes.', catches: ['Counts below 0 for a flavour without votes'] },
    { name: 'Equal for longest', in: { calls: [['up', 'b'], ['up', 'a'], ['up', 'c'], ['least'], ['up', 'b'], ['least'], ['up', 'c'], ['up', 'a'], ['most'], ['least']] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Nobody has voted yet', in: { calls: [['most']] }, breaks: 'Code that looks for the best flavour and does not ask whether there is any.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that leaves flavours with 0 votes on the board.', catches: ['Leaves flavours with 0 votes on the board', 'Counts below 0 for a flavour without votes', 'Takes the flavour that came onto the board first'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that expects the fewest votes to change by one only, or that leaves flavours with 0 votes on the board.', catches: ['Expects the fewest votes to change by one only', 'Leaves flavours with 0 votes on the board'], near: ['look-at-all-flavours: python'] },
  ],
  random(r, n = r.int(5, 9)) {
    const big = n > 12, names = big ? r.list(Math.ceil(n / 8), () => r.word(r.int(1, 8), 'abcdefghijklmnopqrstuvwxyz')) : ['fig', 'nut', 'kiwi']
    return { calls: r.list(n, () => { const verb = r.pick(['up', 'up', 'up', 'down', 'down', 'most', 'least']); return verb === 'up' || verb === 'down' ? [verb, r.pick(names)] : [verb] }) }
  },
  worst(n) {
    const word = (i) => [...String(i)].map((d) => 'abcdefghij'[d]).join('')
    return { calls: Array.from({ length: n }, (_, i) => (i < n / 8 ? ['up', 'mint'] : i < n / 4 ? [['up', 'fig'], ['least'], ['down', 'fig'], ['least']][i % 4] : i % 2 ? ['up', word(i)] : [i % 4 ? 'most' : 'least'])) }
  },

  approaches: [
    {
      id: 'look-at-all-flavours',
      name: 'Look at all flavours for each question',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. A vote changes one entry in the map, that is quick. The slow calls are `most` and `least`: they look at every flavour on the board to find one.',
      idea: 'Keep a map from the name to the number of votes. Beside it write down since when the flavour has had this number, taken from a clock that moves on by one with each vote. For `most` go through all flavours and keep the best so far. Between equal ones take the one that has had its number since the smaller time. `least` works the same way.',
      right: 'The map always holds the votes as they are now, and a walk through all of them misses no flavour. No two flavours have the same time, because the clock moves on with each vote. So there is exactly one answer.',
      use: 'If a few dozen flavours are on the board, or if hardly anybody asks. It has nothing that could go wrong.',
      views: { board: { type: 'grid', label: 'flavours on the board' } },
      *steps({ calls }) {
        const board = new Map(), out = []
        let time = 0
        const draw = (at, say, tone = {}, vars = {}) => {
          const all = [...board], col = (name) => all.findIndex(([k]) => k === name)
          return { at, say, vars, board: { rows: ['votes', 'since'].map((f) => all.map(([, x]) => x[f])), top: all.map(([k]) => k), left: ['votes', 'since'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((k) => [[0, col(k)], [1, col(k)]])])) } }
        }
        yield draw('begin', 'The board is empty. Each flavour will get its votes and the time since when it has had them.')
        for (const [verb, name] of calls) {
          if (verb === 'up') {
            const x = board.get(name)
            board.set(name, { votes: (x?.votes ?? 0) + 1, since: ++time })
            out.push(null)
            yield draw('up', `up ${name}: ${x ? `it has ${votes(x.votes + 1)} now` : 'it comes onto the board with one vote'}, since time ${time}.`, { now: [name] }, { time })
          } else if (verb === 'down') {
            const x = board.get(name)
            out.push(null)
            if (!x) { yield draw('down', `down ${name}: it is not on the board, so nothing happens.`, {}, { time }); continue }
            board.set(name, { votes: x.votes - 1, since: ++time })
            yield draw(['down', x.votes === 1 ? 'leave' : 'fewer'], `down ${name}: ${x.votes === 1 ? 'that was its last vote, so it leaves the board' : `it has ${votes(x.votes - 1)} now, since time ${time}`}.`, { [x.votes === 1 ? 'bad' : 'now']: [name] }, { time })
            if (x.votes === 1) board.delete(name)
          } else {
            const sign = verb === 'most' ? -1 : 1, all = [...board].sort(([, a], [, b]) => sign * (a.votes - b.votes) || a.since - b.since), best = all[0]?.[0] ?? '', same = all.filter(([, x]) => x.votes === all[0][1].votes)
            out.push(best)
            yield draw(verb, best ? `${verb}: look at ${all.length === 1 ? 'the only flavour' : all.length === 2 ? 'both flavours' : `all ${all.length} flavours`}. ${same.length > 1 ? `${all.length === 2 ? 'Both' : same.length} have ${votes(all[0][1].votes)}, and ${best} has had them ${same.length === 2 ? 'longer' : 'the longest'}.` : `${best} has the ${verb === 'most' ? 'most' : 'fewest'}, ${votes(all[0][1].votes)}.`}` : `${verb}: the board is empty, so the answer is an empty text.`, best ? { good: [best], pair: all.slice(1).map(([k]) => k) } : {}, { time, answer: best ? called(best) : '“”' })
          }
        }
        return out
      },
      code: {
        python: `
class VoteBoard:
    def __init__(self):
        self.board = {}                             #@ begin
        self.time = 0                               #@ begin

    def up(self, name):
        self.time += 1
        votes, _ = self.board.get(name, (0, 0))
        self.board[name] = (votes + 1, self.time)   #@ up

    def down(self, name):
        if name not in self.board:                  #@ down
            return
        self.time += 1
        votes, _ = self.board.pop(name)             #@ leave fewer
        if votes > 1:                               #@ leave fewer
            self.board[name] = (votes - 1, self.time)   #@ fewer

    def most(self):
        board = self.board
        return min(board, key=lambda name: (-board[name][0], board[name][1]), default="")   #@ most

    def least(self):
        return min(self.board, key=self.board.get, default="")   #@ least
`,
        js: `
class VoteBoard {
  constructor() {
    this.board = new Map();                         //@ begin
    this.time = 0;                                  //@ begin
  }
  up(name) {
    const votes = this.board.has(name) ? this.board.get(name).votes : 0;
    this.board.set(name, { votes: votes + 1, since: ++this.time });   //@ up
  }
  down(name) {
    const entry = this.board.get(name);
    if (!entry) return;                             //@ down
    this.time++;
    if (entry.votes === 1) this.board.delete(name); //@ leave
    else this.board.set(name, { votes: entry.votes - 1, since: this.time });   //@ fewer
  }
  most() {
    let best = '', top = { votes: 0, since: 0 };
    for (const [name, x] of this.board) {           //@ most
      if (x.votes > top.votes || (x.votes === top.votes && x.since < top.since)) {
        best = name;
        top = x;
      }
    }
    return best;
  }
  least() {
    let best = '', low = { votes: Infinity, since: 0 };
    for (const [name, x] of this.board) {           //@ least
      if (x.votes < low.votes || (x.votes === low.votes && x.since < low.since)) {
        best = name;
        low = x;
      }
    }
    return best;
  }
}
`,
        java: `
import java.util.*;

class VoteBoard {
  private final Map<String, int[]> board = new HashMap<>();   //@ begin
  private int time = 0;                             //@ begin

  void up(String name) {
    int votes = board.containsKey(name) ? board.get(name)[0] : 0;
    board.put(name, new int[]{votes + 1, ++time});   //@ up
  }

  void down(String name) {
    int[] entry = board.get(name);
    if (entry == null) return;                      //@ down
    time++;
    if (entry[0] == 1) board.remove(name);          //@ leave
    else board.put(name, new int[]{entry[0] - 1, time});   //@ fewer
  }

  private String first(int sign) {
    String best = "";
    int[] top = null;
    for (String name : board.keySet()) {
      int[] x = board.get(name);
      int more = top == null ? 1 : sign * (x[0] - top[0]);
      if (more > 0 || (more == 0 && x[1] < top[1])) {
        best = name;
        top = x;
      }
    }
    return best;
  }

  String most() {
    return first(1);                                //@ most
  }

  String least() {
    return first(-1);                               //@ least
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <utility>
using namespace std;

class VoteBoard {
  unordered_map<string, pair<int, int>> board;      //@ begin
  int time = 0;                                     //@ begin

  string first(int sign) {
    string best;
    pair<int, int> top;
    for (auto& [name, x] : board) {
      int more = best.empty() ? 1 : sign * (x.first - top.first);
      if (more > 0 || (more == 0 && x.second < top.second)) {
        best = name;
        top = x;
      }
    }
    return best;
  }

 public:
  void up(const string& name) {
    int votes = board.count(name) ? board[name].first : 0;
    board[name] = {votes + 1, ++time};              //@ up
  }

  void down(const string& name) {
    if (!board.count(name)) return;                 //@ down
    int votes = board[name].first;
    time++;
    if (votes == 1) board.erase(name);              //@ leave
    else board[name] = {votes - 1, time};           //@ fewer
  }

  string most() {
    return first(1);                                //@ most
  }

  string least() {
    return first(-1);                               //@ least
  }
};
`,
      },
    },
    {
      id: 'chain-of-groups',
      name: 'Groups of equal votes in a chain',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. A vote moves one flavour to the group next door, and makes or removes at most one group each. A question reads one end of the chain. No call goes through all flavours or all groups.',
      idea: [
        'Put all flavours with the same number of votes into one group, in the order in which they came in. Only groups that hold a flavour exist, and they form a chain by their votes. Each group knows the one above and the one below. A map says for each flavour in which group it is.',
        'One vote more leads to the number right above. Either the group next door has just this number, or it has a larger one. Then a new group belongs exactly in between, so nobody has to search for the place. One vote less works the same way downwards.',
        'If the old group is empty now, take it out of the chain and join its two neighbours. The groups at the two ends always have the most and the fewest votes, and their first flavour is the answer.',
      ],
      right: 'A flavour with v votes that gets one more belongs between group v and all groups above v + 1. The chain is sorted, so this place is right behind group v. Therefore the chain stays sorted. Empty groups are taken out at once, so each end always holds a flavour. In a group new ones stand at the back, so the first has been there the longest.',
      use: 'When counts change by one and both ends are asked for all the time, as with the most and the least used things in a store.',
      views: { chain: { type: 'grid', label: 'chain of groups by votes, the most on top' } },
      *steps({ calls }) {
        let chain = []
        const out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, chain: { rows: chain.map((g) => g.names), left: chain.map((g) => g.votes), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, chain.flatMap((g, r) => g.names.flatMap((k, c) => (list.includes(k) ? [[r, c]] : [])))])) } })
        yield draw('begin', 'There is no group yet. The map from the flavour to its group is empty too.')
        for (const [verb, name] of calls) {
          if (verb === 'most' || verb === 'least') {
            const g = verb === 'most' ? chain[0] : chain.at(-1), best = g?.names[0] ?? ''
            out.push(best)
            yield draw(verb, g ? `${verb}: go to the ${verb === 'most' ? 'top' : 'bottom'} end of the chain, the group with ${votes(g.votes)}. ${g.names.length > 1 ? `Its first flavour is ${best}.` : `Only ${best} is in it.`}` : `${verb}: there is no group, so the answer is an empty text.`, best ? { good: [best] } : {}, { answer: called(best).split(',')[0] })
            continue
          }
          out.push(null)
          const i = chain.findIndex((g) => g.names.includes(name)), from = chain[i], step = verb === 'up' ? 1 : -1
          if (!from && verb === 'down') { yield draw('down', `down ${name}: the map does not know it, so nothing happens.`); continue }
          const goal = (from?.votes ?? 0) + step, next = from ? chain[i - step] : chain.at(-1), there = next?.votes === goal
          if (from) from.names = from.names.filter((k) => k !== name)
          if (goal && there) next.names = [...next.names, name]
          else if (goal) chain.splice(!from ? chain.length : verb === 'up' ? i : i + 1, 0, { votes: goal, names: [name] })
          const low = (s) => s[0].toLowerCase() + s.slice(1), how = !goal ? 'It had one vote, so it leaves the board.'
            : there ? `The group with ${votes(goal)} is next door. ${name} goes to its back.`
              : !next ? `No group is ${verb === 'up' && from ? 'above' : 'below'}${from ? '' : ' or anywhere'}, so make one for ${votes(goal)}.`
                : `Next door is the group with ${next.votes}, not ${goal}. So a new group for ${goal} goes in ${from ? 'between' : 'below it'}.`
          yield draw([verb, ...(goal ? (there ? ['move'] : ['make', 'move']) : ['leave'])], `${verb} ${name}: ${!from ? `it is new. ${!next ? 'No group exists yet, so make one for one vote.' : how}` : how.startsWith(name) ? how : low(how)}`, { now: [name] })
          if (from && !from.names.length) {
            const at = chain.indexOf(from), alone = chain.length === 1
            yield draw('empty', `The group with ${votes(from.votes)} is empty now. Take it out${at > 0 && at < chain.length - 1 ? ' and join its two neighbours' : ''}.${alone ? ' The board is empty.' : at === chain.length - 1 ? ` The group with ${chain[at - 1].votes} is at the bottom end now, without any search.` : ''}`, {})
            chain = chain.filter((g) => g !== from)
          }
        }
        return out
      },
      code: {
        python: `
class Group:
    def __init__(self, votes, below=None, above=None):
        self.votes, self.names = votes, {}          # a dict keeps the order
        self.below, self.above = below or self, above or self

class VoteBoard:
    def __init__(self):
        self.ends = Group(0)                        #@ begin
        self.home = {}                              #@ begin

    def make(self, votes, below):
        group = Group(votes, below, below.above)    #@ make
        below.above = group.above.below = group     #@ make
        return group

    def move(self, name, old, new):
        if new is self.ends:
            del self.home[name]                     #@ leave
        else:
            new.names[name] = True                  #@ move
            self.home[name] = new
        old.names.pop(name, None)
        if old is not self.ends and not old.names:
            old.below.above = old.above             #@ empty
            old.above.below = old.below             #@ empty

    def up(self, name):
        old = self.home.get(name, self.ends)        #@ up
        new = old.above
        if new.votes != old.votes + 1:              #@ up
            new = self.make(old.votes + 1, old)
        self.move(name, old, new)

    def down(self, name):
        old = self.home.get(name)                   #@ down
        if old:
            new = old.below
            if new.votes != old.votes - 1:          #@ down
                new = self.make(old.votes - 1, new)
            self.move(name, old, new)

    def most(self):
        return next(iter(self.ends.below.names), "")   #@ most

    def least(self):
        return next(iter(self.ends.above.names), "")   #@ least
`,
        js: `
class VoteBoard {
  constructor() {
    this.ends = { votes: 0, names: new Set() };     //@ begin
    this.ends.below = this.ends.above = this.ends;  // both ends meet here
    this.home = new Map();                          //@ begin
  }
  make(votes, below) {
    const group = { votes, names: new Set(), below, above: below.above };   //@ make
    below.above = group.above.below = group;        //@ make
    return group;
  }
  move(name, old, next) {
    if (next === this.ends) this.home.delete(name);   //@ leave
    else {
      next.names.add(name);                         //@ move
      this.home.set(name, next);
    }
    old.names.delete(name);
    if (old !== this.ends && old.names.size === 0) {
      old.below.above = old.above;                  //@ empty
      old.above.below = old.below;                  //@ empty
    }
  }
  up(name) {
    const old = this.home.get(name) || this.ends;   //@ up
    let next = old.above;
    if (next.votes !== old.votes + 1) next = this.make(old.votes + 1, old);   //@ up
    this.move(name, old, next);
  }
  down(name) {
    const old = this.home.get(name);                //@ down
    if (!old) return;
    let next = old.below;
    if (next.votes !== old.votes - 1) next = this.make(old.votes - 1, next);   //@ down
    this.move(name, old, next);
  }
  most() {
    const [name = ''] = this.ends.below.names;      //@ most
    return name;
  }
  least() {
    const [name = ''] = this.ends.above.names;      //@ least
    return name;
  }
}
`,
        java: `
import java.util.*;

class VoteBoard {
  private static class Group {
    int votes;
    Group below = this, above = this;
    Set<String> names = new LinkedHashSet<>();      // keeps the order
    Group(int votes) { this.votes = votes; }
  }

  private final Group ends = new Group(0);          //@ begin
  private final Map<String, Group> home = new HashMap<>();   //@ begin

  private Group make(int votes, Group below) {
    Group group = new Group(votes);                 //@ make
    group.below = below;
    group.above = below.above;
    below.above = group.above.below = group;        //@ make
    return group;
  }

  private void move(String name, Group old, Group next) {
    if (next == ends) home.remove(name);            //@ leave
    else {
      next.names.add(name);                         //@ move
      home.put(name, next);
    }
    old.names.remove(name);
    if (old != ends && old.names.isEmpty()) {
      old.below.above = old.above;                  //@ empty
      old.above.below = old.below;                  //@ empty
    }
  }

  void up(String name) {
    Group old = home.getOrDefault(name, ends);      //@ up
    Group next = old.above;
    if (next.votes != old.votes + 1) next = make(old.votes + 1, old);   //@ up
    move(name, old, next);
  }

  void down(String name) {
    Group old = home.get(name);                     //@ down
    if (old == null) return;
    Group next = old.below;
    if (next.votes != old.votes - 1) next = make(old.votes - 1, next);   //@ down
    move(name, old, next);
  }

  private String first(Group group) {
    return group == ends ? "" : group.names.iterator().next();
  }

  String most() {
    return first(ends.below);                       //@ most
  }

  String least() {
    return first(ends.above);                       //@ least
  }
}
`,
        cpp: `
#include <iterator>
#include <list>
#include <string>
#include <unordered_map>
using namespace std;

class VoteBoard {
  struct Group { int votes; list<string> names; };
  struct Place { list<Group>::iterator group; list<string>::iterator name; };
  list<Group> chain = {{0, {}}};                    //@ begin
  unordered_map<string, Place> home;                //@ begin

  list<Group>::iterator make(int votes, list<Group>::iterator above) {
    return chain.insert(above, {votes, {}});        //@ make
  }

  void move(const string& name, list<Group>::iterator next) {
    auto [old, here] = home[name];
    if (next == chain.begin()) {
      old->names.erase(here);
      home.erase(name);                             //@ leave
    } else {
      next->names.splice(next->names.end(), old->names, here);   //@ move
      home[name].group = next;
    }
    if (old != chain.begin() && old->names.empty()) {
      chain.erase(old);                             //@ empty
    }
  }

 public:
  void up(const string& name) {
    if (!home.count(name)) {                        // a new one begins at 0 votes
      chain.front().names.push_front(name);
      home[name] = {chain.begin(), chain.front().names.begin()};
    }
    auto old = home[name].group, next = std::next(old);   //@ up
    if (next == chain.end() || next->votes != old->votes + 1) {   //@ up
      next = make(old->votes + 1, next);
    }
    move(name, next);
  }

  void down(const string& name) {
    if (!home.count(name)) return;                  //@ down
    auto old = home[name].group, next = prev(old);
    if (next->votes != old->votes - 1) {            //@ down
      next = make(old->votes - 1, old);
    }
    move(name, next);
  }

  string most() {
    auto& names = chain.back().names;               //@ most
    return names.empty() ? "" : names.front();
  }

  string least() {
    return chain.size() < 2 ? "" : next(chain.begin())->names.front();   //@ least
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Expects the fewest votes to change by one only',
      js: `
class VoteBoard {
  constructor() { this.votes = new Map(); this.groups = new Map(); this.low = 0; this.high = 0; }
  group(v) { if (!this.groups.has(v)) this.groups.set(v, new Set()); return this.groups.get(v); }
  shift(name, step) {
    const old = this.votes.get(name) || 0, now = old + step;
    this.group(old).delete(name);
    if (now) { this.votes.set(name, now); this.group(now).add(name); } else this.votes.delete(name);
    if (now > this.high) this.high = now;
    if (this.high === old && !this.group(old).size) this.high = now;
    if (now && (!this.low || now < this.low)) this.low = now;
    else if (this.low === old && !this.group(old).size) this.low = old + 1;
    if (!this.votes.size) this.low = this.high = 0;
  }
  up(name) { this.shift(name, 1); }
  down(name) { if (this.votes.has(name)) this.shift(name, -1); }
  most() { return this.high ? [...this.group(this.high)][0] || '' : ''; }
  least() { return this.low ? [...this.group(this.low)][0] || '' : ''; }
}
`,
    },
    {
      name: 'Leaves flavours with 0 votes on the board',
      js: `
class VoteBoard {
  constructor() { this.board = new Map(); }
  change(name, votes) { this.board.delete(name); this.board.set(name, votes); }
  up(name) { this.change(name, (this.board.get(name) || 0) + 1); }
  down(name) { if (this.board.get(name) > 0) this.change(name, this.board.get(name) - 1); }
  most() { let best = '', top = -1; for (const [k, v] of this.board) if (v > top) { best = k; top = v; } return best; }
  least() { let best = '', low = Infinity; for (const [k, v] of this.board) if (v < low) { best = k; low = v; } return best; }
}
`,
    },
    {
      name: 'Counts below 0 for a flavour without votes',
      js: `
class VoteBoard {
  constructor() { this.board = new Map(); }
  change(name, votes) { this.board.delete(name); if (votes) this.board.set(name, votes); }
  up(name) { this.change(name, (this.board.get(name) || 0) + 1); }
  down(name) { this.change(name, (this.board.get(name) || 0) - 1); }
  most() { let best = '', top = 0; for (const [k, v] of this.board) if (v > top) { best = k; top = v; } return best; }
  least() { let best = '', low = Infinity; for (const [k, v] of this.board) if (v > 0 && v < low) { best = k; low = v; } return best; }
}
`,
    },
    {
      name: 'Takes the flavour that came onto the board first',
      js: `
class VoteBoard {
  constructor() { this.board = new Map(); }
  up(name) { this.board.set(name, (this.board.get(name) || 0) + 1); }
  down(name) { const v = this.board.get(name); if (v > 1) this.board.set(name, v - 1); else this.board.delete(name); }
  most() { let best = '', top = 0; for (const [k, v] of this.board) if (v > top) { best = k; top = v; } return best; }
  least() { let best = '', low = Infinity; for (const [k, v] of this.board) if (v < low) { best = k; low = v; } return best; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the fewest votes as a number', text: 'When the last flavour with one vote leaves, the next group can have 2 votes or 2,000. A number cannot tell you which. The chain can, because the group knows its neighbour.', wrong: 'Expects the fewest votes to change by one only', shows: { calls: [['up', 'fig'], ['up', 'nut'], ['up', 'nut'], ['up', 'nut'], ['down', 'fig'], ['least']] } },
    { title: 'A flavour with no votes', text: 'At 0 votes the flavour has to leave the board and the map. Otherwise `least` finds it for ever.', wrong: 'Leaves flavours with 0 votes on the board', shows: { calls: [['up', 'fig'], ['up', 'nut'], ['down', 'fig'], ['least']] } },
    { title: 'Taking back what is not there', text: '`down` for a flavour that is not on the board does nothing. If you count to -1, the next vote for it gets lost.', wrong: 'Counts below 0 for a flavour without votes', shows: { calls: [['down', 'fig'], ['up', 'fig'], ['most']] } },
    { title: 'The wrong order between equals', text: 'What counts is since when the flavour has had this number, not when it was first voted for. So at each vote it goes to the back of its new group.', wrong: 'Takes the flavour that came onto the board first', shows: { calls: [['up', 'fig'], ['up', 'nut'], ['up', 'fig'], ['down', 'fig'], ['least']] } },
    { title: 'Leaving empty groups in the chain', text: 'If an empty group stays, one end of the chain may hold no flavour at all, and the question finds nothing. Take the group out in the same call that empties it.' },
  ],
  questions: [
    { q: 'Would it do to keep the largest and the smallest number of votes?', a: 'For the largest, yes: when the last flavour leaves the top group, it goes to the number right below, so the top is one lower. The smallest is different. At one vote a flavour leaves the board altogether, and then the next smallest number can be anywhere.' },
    { q: 'Why not a heap or a sorted map?', a: 'Both work, with about log n steps for each vote. A heap needs one for each end and has to deal with entries that are out of date. The chain is quicker because the way to go is only ever one group long.' },
    { q: 'How many groups can there be?', a: 'Few. For 5 groups you need at least 1 + 2 + 3 + 4 + 5 = 15 votes. So with 20,000 votes there are never more than 199 groups at the same time.' },
    { q: 'What if a call can bring many votes at once?', a: 'Then the flavour may have to pass many groups to find its place, and the chain loses its point. Take a search tree or a heap in that case.' },
    { q: 'What is the group with 0 votes in the code?', a: 'Between two calls it never holds a flavour. It joins the two ends of the chain, so every real group has a neighbour above and below. A new flavour comes from it and a flavour without votes goes back to it, and no special case is needed for the ends. Only the C++ list has an end of its own, and `up` asks for it.' },
  ],
  related: ['store-that-forgets-what-was-used-least', 'most-frequent-goes-first', 'leaderboard-with-changing-points', 'store-that-forgets-what-was-used-longest-ago'],
}
