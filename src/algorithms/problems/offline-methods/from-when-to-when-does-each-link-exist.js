const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sorted = ([a, b]) => (a < b ? [a, b] : [b, a])
const same = (x, y) => String(sorted(x)) === String(sorted(y))
const days = (first, last) => (first === last ? `on day ${first} only` : `from day ${first} to day ${last}`)
// All spans as [a, b, first, last], in the order of their first day
function spansOf(work) {
  const spans = []
  work.forEach((pair, day) => {
    if (work.slice(0, day).filter((p) => same(p, pair)).length % 2) return
    const down = range(day + 1, work.length).find((t) => same(work[t], pair))
    spans.push([...sorted(pair), day, down === undefined ? work.length - 1 : down - 1])
  })
  return spans
}
// The work as a table with one column for each day, and under it a row for each span
const plan = (work, tone = {}) => ({ rows: [0, 1].map((end) => work.map((pair) => pair[end])), top: range(0, work.length), left: ['tree', 'tree'], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((d) => [[0, d], [1, d]])])) })
const bars = (spans, tone = {}) => ({ bars: spans.map(([a, b, first, last]) => [first, last, `${a}–${b}`]), row: spans.map((_, s) => s), tone })

// The best way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ key = '`${Math.min(a, b)} ${Math.max(a, b)}`', ends = 'day - 1', last = '', again = '' }) => `
function ropeSpans(work) {
  const spans = [], hangs = new Map(), seen = new Set();
  work.forEach(([a, b], day) => {
    const rope = ${key};
    if (hangs.has(rope)) {
      spans[hangs.get(rope)][3] = ${ends};
      hangs.delete(rope);
    } else {
      ${again}
      hangs.set(rope, spans.length);
      spans.push([Math.min(a, b), Math.max(a, b), day, work.length - 1]);
    }
  });
  ${last}
  return spans;
}
`

export default {
  rank: 29005,
  title: 'From when to when does each link exist',
  known: ['life spans of edges'],
  also: ['edge intervals', 'offline dynamic connectivity preparation', 'lifetime of edges', 'pair open and close events'],
  level: 'easy',
  sections: ['hashing'],
  parts: { 'offline-methods': 'small-steps-first' },
  tags: ['hash map', 'intervals', 'offline queries'],
  topics: ['hash-tables', 'arrays'],
  about: 'Ropes are hung between trees and taken down again. Turn the list of the work into spans: from which day to which was each rope there?',

  task: [
    'In a climbing park a rope can hang between any two trees. Every morning the crew does one piece of work: `work[day] = [a, b]`, days counted from 0. If a rope hangs between the trees `a` and `b`, they take it down. If not, they hang one up. In the beginning there are no ropes, and the two trees may be named in either order.',
    'A rope that is hung up on day 3 and taken down on day 8 was there from day 3 to day 7. One that is never taken down stays until the last day of the list.',
    'Return all such spans as `[a, b, first, last]` with the smaller tree first, in the order of their first day. If a rope is hung up again later, this is a span of its own.',
  ],
  call: {
    name: 'ropeSpans',
    takes: { work: { type: 'int[][]', label: 'Work: two trees for each day', min: 0, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int[][]',
    valid({ work }) {
      if (work.some((p) => p.length !== 2)) return 'Work: each day has two trees, such as [1, 4].'
      if (work.some(([a, b]) => a === b)) return 'Work: a rope needs two different trees.'
    },
  },
  examples: [
    { in: { work: [[2, 5], [1, 3], [5, 2], [3, 4], [2, 5], [3, 1], [1, 2]] }, out: [[2, 5, 0, 1], [1, 3, 1, 4], [3, 4, 3, 6], [2, 5, 4, 6], [1, 2, 6, 6]], why: 'On day 2 the rope between 2 and 5 is taken down, so it was there on days 0 and 1. On day 4 it is hung up again, and that is a new span. Rope 1–3 is taken down on day 5. The other ropes still hang on the last day, day 6.' },
    { in: { work: [[7, 4]] }, out: [[4, 7, 0, 0]], why: 'There is only one day, and the rope hangs on it. The smaller tree comes first.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'Searching the whole list again for each day takes 10 billion steps.' },
    { is: 'Trees are numbered from 0 to 1,000,000', so: 'A table for all pairs of trees would have a trillion cells. Keep only the ropes that hang.' },
  ],
  hints: [
    'You read the list day by day. What do you have to remember about a rope that hangs at the moment?',
    'When a rope is taken down, you need the place of its span. Which kind of list finds it in one step, and how do 2–5 and 5–2 become the same entry?',
    'What could you write as the last day when a rope is hung up, so that nothing is left to do for ropes that are never taken down?',
  ],
  asks: {
    views: { work: { type: 'grid', look: 'table', label: 'work of each day' }, spans: { type: 'intervals', label: 'days on which each rope hangs' } },
    *steps({ work }) {
      const spans = spansOf(work), last = work.length - 1
      for (let day = 0; day < Math.min(work.length, 7); day++) {
        const shown = spans.filter((s) => s[2] <= day).map(([a, b, first, end]) => [a, b, first, Math.min(end, day)])
        const s = shown.findIndex((x) => x[2] === day), [a, b] = sorted(work[day]), ended = spans.findIndex((x) => x[0] === a && x[1] === b && x[3] === day - 1)
        yield { say: s >= 0 ? `Day ${day}: no rope hangs between ${a} and ${b}, so one is hung up.` : `Day ${day}: the rope between ${a} and ${b} hangs, so it is taken down. It was there ${days(spans[ended][2], day - 1)}.`, work: plan(work, { now: [day] }), spans: bars(shown, { now: [s >= 0 ? s : ended] }) }
      }
      yield { say: `The list ends with day ${last}. These are the spans to return, ${spans.length} in all.`, work: plan(work), spans: bars(spans, { good: range(0, spans.length) }) }
    },
  },
  hidden: [
    { name: 'The other way round', in: { work: [[6, 1], [1, 6]] }, breaks: 'Taking 6–1 and 1–6 for two ropes. It is the same one, and on day 1 it is taken down.', catches: ['Takes a–b and b–a for two ropes'] },
    { name: 'Up, down and up again', in: { work: [[0, 1], [0, 1], [0, 1], [0, 1], [0, 1]] }, breaks: 'Keeping only one span for each rope. It hangs on days 0, 2 and 4, and these are three spans.', catches: ['Keeps one span for each rope'] },
    { name: 'Nothing is taken down', in: { work: [[3, 8], [8, 9], [3, 9]] }, breaks: 'Writing down a span only when the rope is taken down. These three hang until the last day.', catches: ['Forgets ropes that still hang'] },
    { name: 'A long one and a short one', in: { work: [[1, 2], [3, 4], [3, 4], [1, 2]] }, breaks: 'Counting the day on which a rope is taken down. In the evening of this day it is gone, and in the list as well.', catches: ['Counts the day it is taken down'] },
    { name: 'The first and the last tree', in: { work: [[1000000, 999999], [999999, 1000000], [0, 1000000]] }, breaks: 'Giving a list of trees one place too few. Both tree 0 and tree 1,000,000 exist, which makes 1,000,001 trees.', catches: ['Takes a–b and b–a for two ropes'] },
    { name: 'Nine ropes that look alike', in: { work: [[1, 5], [4295, 963007], [967301, 4295], [2, 150000], [250000, 1], [1, 2234], [3, 234], [1, 234], [12, 34]] }, breaks: 'Making one key out of two trees that does not tell all pairs apart. In 32 bits 1–5 and 4295–963007 meet, and written without a sign between them 1–234 and 12–34 do.', catches: ['Makes the key in 32 bits'] },
    { name: 'Largest size, all up, then all down', size: 100000, make: (r, n) => { const ropes = r.shuffle(range(0, n >> 1)); return { work: [...ropes.map((i) => [i + 1, i]), ...ropes.map((i) => [i, i + 1])] } }, want: ({ work }) => { const half = work.length / 2; return work.slice(0, half).map(([a, b], day) => [b, a, day, day + half - 1]) }, breaks: 'Searching the list again for each day. Each rope comes down 50,000 days after it was hung up, so every search is long.', catches: ['search-the-list', 'Takes a–b and b–a for two ropes', 'Counts the day it is taken down'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Mixing up the ends. There are 1,770 ropes here, and each is hung up and taken down many times.', catches: ['search-the-list', 'Takes a–b and b–a for two ropes', 'Keeps one span for each rope'] },
  ],
  random(r, size) {
    const trees = size ? 60 : 4
    return { work: r.list(size ?? r.int(1, 8), () => { const a = r.int(0, trees - 1); return [a, (a + r.int(1, trees - 1)) % trees] }) }
  },
  worst: (n) => ({ work: range(0, n).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'search-the-list',
      name: 'Search the list for each day',
      time: 'O(m²)', space: 'O(1)', growth: false,
      cost: 'Each of the m days reads all days before it and then the days after it until the rope turns up again. With 100,000 days and no rope twice that is 10 billion steps.',
      idea: [
        'Take one day. Count how often the same two trees were named before. After an even number of times the rope is not there, so today it is hung up and a span begins.',
        'Then search forwards for the next day with the same two trees. The span ends on the day before, or with the last day of the list if there is none.',
      ],
      right: 'Up and down take turns for each rope, beginning with up. So the count before a day says which of the two it is, and the next day with the same trees is the one on which the rope comes down.',
      use: 'For a list you can look over by eye.',
      views: { work: { type: 'grid', look: 'table', label: 'work of each day' }, spans: { type: 'intervals', label: 'days on which each rope hangs' } },
      *steps({ work }) {
        const spans = [], m = work.length
        yield { at: 'begin', say: 'Ask for each day whether a span begins on it.', vars: {}, work: plan(work), spans: bars([]) }
        for (let day = 0; day < m; day++) {
          const before = range(0, day).filter((d) => same(work[d], work[day])), [a, b] = sorted(work[day])
          if (before.length % 2) {
            yield { at: ['count', 'down'], say: `Day ${day}: ${a}–${b} was named ${before.length === 1 ? 'once' : `${before.length} times`} before, so it hangs. Nothing begins today.`, vars: { day, before: before.length }, work: plan(work, { now: [day], pair: before }), spans: bars([...spans]) }
            continue
          }
          let end = day + 1
          while (end < m && !same(work[end], work[day])) end++
          spans.push([a, b, day, end - 1])
          yield { at: ['count', 'search', 'note'], say: `Day ${day}: ${a}–${b} was ${before.length ? `named ${before.length === 2 ? 'twice' : `${before.length} times`}` : 'never named'} before, so it is hung up. ${end < m ? `On day ${end} it comes down.` : 'No later day names it, so it hangs until the end.'}`, vars: { day, before: before.length, end }, work: plan(work, { now: [day], pair: before, ...(end < m ? { bad: [end] } : {}) }), spans: bars([...spans], { now: [spans.length - 1] }) }
        }
        yield { at: 'end', say: 'Every day has been asked.', vars: {}, work: plan(work), spans: bars([...spans], { good: range(0, spans.length) }) }
        return spans
      },
      code: {
        python: `
def rope_spans(work):
    pairs = [(min(a, b), max(a, b)) for a, b in work] #@ begin
    spans = []                                        #@ begin
    for day, rope in enumerate(pairs):
        before = pairs[:day].count(rope)              #@ count
        if before % 2:                                #@ down
            continue                                  #@ down
        end = day + 1                                 #@ search
        while end < len(pairs) and pairs[end] != rope:  #@ search
            end += 1                                  #@ search
        spans.append([rope[0], rope[1], day, end - 1])  #@ note
    return spans                                      #@ end
`,
        js: `
function ropeSpans(work) {
  const spans = [];                                   //@ begin
  const same = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c);  //@ begin
  for (let day = 0; day < work.length; day++) {
    let before = 0, end = day + 1;
    for (let d = 0; d < day; d++) if (same(work[d], work[day])) before++;  //@ count
    if (before % 2) continue;                         //@ down
    while (end < work.length && !same(work[end], work[day])) end++;  //@ search
    const [a, b] = work[day];                         //@ note
    spans.push([Math.min(a, b), Math.max(a, b), day, end - 1]);  //@ note
  }
  return spans;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean same(int[] p, int[] q) {
    return (p[0] == q[0] && p[1] == q[1]) || (p[0] == q[1] && p[1] == q[0]);
  }

  static int[][] ropeSpans(int[][] work) {
    List<int[]> spans = new ArrayList<>();            //@ begin
    for (int day = 0; day < work.length; day++) {
      int before = 0, end = day + 1, a = work[day][0], b = work[day][1];
      for (int d = 0; d < day; d++) if (same(work[d], work[day])) before++;  //@ count
      if (before % 2 == 1) continue;                  //@ down
      while (end < work.length && !same(work[end], work[day])) end++;  //@ search
      spans.add(new int[] {Math.min(a, b), Math.max(a, b), day, end - 1});  //@ note
    }
    return spans.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> ropeSpans(const vector<vector<int>>& work) {
  const int m = work.size();                          //@ begin
  vector<vector<int>> spans;                          //@ begin
  auto same = [&](int x, int y) {
    const auto &p = work[x], &q = work[y];
    return (p[0] == q[0] && p[1] == q[1]) || (p[0] == q[1] && p[1] == q[0]);
  };
  for (int day = 0; day < m; day++) {
    int before = 0, end = day + 1, a = work[day][0], b = work[day][1];
    for (int d = 0; d < day; d++) if (same(d, day)) before++;  //@ count
    if (before % 2) continue;                         //@ down
    while (end < m && !same(end, day)) end++;         //@ search
    spans.push_back({min(a, b), max(a, b), day, end - 1});  //@ note
  }
  return spans;                                       //@ end
}
`,
      },
    },
    {
      id: 'note-what-hangs',
      name: 'Keep a note of every rope that hangs',
      time: 'O(m)', space: 'O(m)', growth: false,
      cost: 'Each of the m days asks the hash map once and changes it once. All spans together are at most m.',
      idea: [
        'Read the list day by day and keep a hash map of the ropes that hang. The key is the pair with the smaller tree first, so both orders lead to the same entry. The value says where the span of this rope stands in the answer.',
        'If the rope is not in the map, a span begins. Write it into the answer at once, with the last day of the whole list as its end. If the rope is in the map, it comes down: set the end of its span to yesterday and take the entry out.',
        'Ropes that are never taken down need no work at the end, since their span has the right end from the start.',
      ],
      right: 'A rope is in the map exactly as long as it hangs, because each day puts it in or takes it out. So an entry always leads to the span that is open. Spans are added on their first day, so they stand in the order that is asked for.',
      use: 'As the first step before many questions about links that come and go. With spans, each link can be treated as something that lives from one day to another.',
      views: { work: { type: 'grid', look: 'table', label: 'work of each day' }, hangs: { type: 'map', label: 'hanging ropes and their span' }, spans: { type: 'intervals', label: 'spans, open ones reach to the end' } },
      *steps({ work }) {
        const spans = [], hangs = new Map(), m = work.length
        const notes = (now) => ({ pairs: [...hangs].map(([rope, s]) => [rope, s]), tone: now === undefined ? {} : { now: [now] } })
        yield { at: 'begin', say: 'No rope hangs yet.', vars: {}, work: plan(work), hangs: notes(), spans: bars([]) }
        for (let day = 0; day < m; day++) {
          const [a, b] = sorted(work[day]), rope = `${a}–${b}`
          if (hangs.has(rope)) {
            const s = hangs.get(rope)
            spans[s] = [a, b, spans[s][2], day - 1]
            hangs.delete(rope)
            yield { at: ['key', 'down'], say: `Day ${day}: ${rope} hangs, so it comes down. Span ${s} ends on day ${day - 1}, and the note is taken out.`, vars: { day, s }, work: plan(work, { now: [day] }), hangs: notes(), spans: bars([...spans], { now: [s] }) }
          } else {
            hangs.set(rope, spans.length)
            spans.push([a, b, day, m - 1])
            yield { at: ['key', 'up'], say: `Day ${day}: ${rope} is not there, so it is hung up. Span ${spans.length - 1} begins, and for now it ends on day ${m - 1}.`, vars: { day }, work: plan(work, { now: [day] }), hangs: notes(rope), spans: bars([...spans], { now: [spans.length - 1] }) }
          }
        }
        yield { at: 'end', say: hangs.size ? `The list is over. ${hangs.size === 1 ? 'One rope still hangs, and its span has' : `${hangs.size} ropes still hang, and their spans have`} the right end already.` : 'The list is over, and no rope hangs any more.', vars: {}, work: plan(work), hangs: notes(), spans: bars([...spans], { good: range(0, spans.length) }) }
        return spans
      },
      code: {
        python: `
def rope_spans(work):
    spans, hangs = [], {}                             #@ begin
    for day, (a, b) in enumerate(work):
        rope = (min(a, b), max(a, b))                 #@ key
        if rope in hangs:
            spans[hangs.pop(rope)][3] = day - 1       #@ down
        else:
            hangs[rope] = len(spans)                  #@ up
            spans.append([rope[0], rope[1], day, len(work) - 1])  #@ up
    return spans                                      #@ end
`,
        js: `
function ropeSpans(work) {
  const spans = [], hangs = new Map();                //@ begin
  work.forEach(([x, y], day) => {
    const a = Math.min(x, y), b = Math.max(x, y);     //@ key
    const rope = a * 1000001 + b;                     //@ key
    if (hangs.has(rope)) {
      spans[hangs.get(rope)][3] = day - 1;            //@ down
      hangs.delete(rope);                             //@ down
    } else {
      hangs.set(rope, spans.length);                  //@ up
      spans.push([a, b, day, work.length - 1]);       //@ up
    }
  });
  return spans;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] ropeSpans(int[][] work) {
    List<int[]> spans = new ArrayList<>();            //@ begin
    Map<Long, Integer> hangs = new HashMap<>();       //@ begin
    for (int day = 0; day < work.length; day++) {
      int a = Math.min(work[day][0], work[day][1]);   //@ key
      int b = Math.max(work[day][0], work[day][1]);   //@ key
      long rope = a * 1000001L + b;                   //@ key
      Integer s = hangs.remove(rope);
      if (s != null) {
        spans.get(s)[3] = day - 1;                    //@ down
      } else {
        hangs.put(rope, spans.size());                //@ up
        spans.add(new int[] {a, b, day, work.length - 1});  //@ up
      }
    }
    return spans.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> ropeSpans(const vector<vector<int>>& work) {
  vector<vector<int>> spans;                          //@ begin
  unordered_map<long long, int> hangs;                //@ begin
  for (int day = 0; day < (int)work.size(); day++) {
    auto [a, b] = minmax(work[day][0], work[day][1]); //@ key
    long long rope = a * 1000001LL + b;               //@ key
    auto it = hangs.find(rope);
    if (it != hangs.end()) {
      spans[it->second][3] = day - 1;                 //@ down
      hangs.erase(it);                                //@ down
    } else {
      hangs[rope] = spans.size();                     //@ up
      spans.push_back({a, b, day, (int)work.size() - 1});  //@ up
    }
  }
  return spans;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes a–b and b–a for two ropes', js: slip({ key: '`${a} ${b}`' }) },
    { name: 'Counts the day it is taken down', js: slip({ ends: 'day' }) },
    { name: 'Forgets ropes that still hang', js: slip({ last: 'const open = new Set(hangs.values());\n  return spans.filter((_, s) => !open.has(s));' }) },
    { name: 'Makes the key in 32 bits', why: 'Two ropes must meet at the same key by chance, and that is rare. A test for it has to be built on purpose.', js: slip({ key: '(Math.min(a, b) * 1000001 + Math.max(a, b)) | 0' }) },
    { name: 'Keeps one span for each rope', js: slip({ again: 'if (seen.has(rope)) return;\n      seen.add(rope);' }) },
  ],
  mistakes: [
    { title: 'Two names for one rope', text: 'The crew may write 5–2 on one day and 2–5 on another. Put the smaller tree first before you look anything up.', wrong: 'Takes a–b and b–a for two ropes', shows: { work: [[0, 3], [3, 0], [1, 2]] } },
    { title: 'One day too long', text: 'The work is done in the morning. On the day a rope is taken down it is not there any more, so its last day is the one before.', wrong: 'Counts the day it is taken down', shows: { work: [[0, 1], [2, 1], [0, 1]] } },
    { title: 'Ropes without an end', text: 'If a span is written down only when the rope comes down, all ropes that still hang at the end are missing.', wrong: 'Forgets ropes that still hang', shows: { work: [[2, 0], [1, 0], [2, 0]] } },
    { title: 'Two ropes with the same key', text: 'If you make one number out of two trees, multiply the first by more than the largest tree number and use 64 bits. In 32 bits the number wraps round: ropes 1–5 and 4295–963007 share a key, and the second one seems to hang already.' },
    { title: 'Only one span for each rope', text: 'The same two trees can get a rope several times. In between it is gone, so these are separate spans.', wrong: 'Keeps one span for each rope', shows: { work: [[1, 0], [0, 1], [0, 1]] } },
  ],
  questions: [
    { q: 'What are the spans good for?', a: 'Groups of points can take in new links quickly, but they cannot cut one. With spans you can hang each link into a tree over time, at the few nodes that cover its days. Then links are only added and taken back in reverse order.' },
    { q: 'How many spans can there be?', a: 'At most one for each day, since each day begins one span or ends one. A list of m days gives between m / 2 and m spans.' },
    { q: 'Why write the last day at the start?', a: 'It saves the second walk over what is left in the map, and the spans stay in the order of their first day. If you write a span only when it ends, you have to sort them afterwards.' },
  ],
  related: ['links-that-come-and-go', 'longest-time-without-an-odd-circle', 'total-length-that-is-covered'],
}
