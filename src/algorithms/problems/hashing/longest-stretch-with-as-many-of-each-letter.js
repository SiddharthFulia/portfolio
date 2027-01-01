const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const sign = (x) => `${x}`.replace('-', '−')
const jarsOf = (n) => (n === 1 ? '1 jar' : `${n} jars`)
const KINDS = 'abcdefghijklmnopqrstuvwxyz'
// What each kind is ahead of the rarest one after 0, 1, 2 … jars
function leadsOf(jars, k) {
  const count = Array(k).fill(0), out = [[...count]]
  for (const jar of jars) { count[KINDS.indexOf(jar)]++; const low = Math.min(...count); out.push(count.map((x) => x - low)) }
  return out
}
const totalsOf = (jars, number) => [...jars].reduce((all, jar) => [...all, all.at(-1) + number[KINDS.indexOf(jar)]], [0])
// Small numbers for the picture that add up to 0, other ones as long as two different leads would meet in one total
const POOL = [37, 64, 15, 82, 29, 53, 91, 46, 78]
function rolled(jars, k) {
  const leads = leadsOf(jars, k).map(String)
  for (let shift = 0; ; shift++) {
    const some = range(0, k - 1).map((i) => POOL[(i * 2 + shift) % 9] + 7 * Math.floor(shift / 9) * (i + 1)), number = [...some, 0 - some.reduce((a, b) => a + b, 0)], totals = totalsOf(jars, number)
    if (totals.every((x, i) => totals.every((y, j) => (x === y) === (leads[i] === leads[j])))) return number
  }
}

export default {
  rank: 2007,
  title: 'Longest stretch with as many of each letter',
  also: ['longest balanced substring', 'longest substring with equal frequency of every letter', 'equal count of all characters'],
  level: 'hard',
  sections: ['strings', 'arrays'],
  parts: { hashing: 'longest-runs', arrays: 'prefix-sums' },
  tags: ['prefix sums', 'hash map', 'counting', 'randomness'],
  topics: ['hash-tables', 'arrays'],
  about: 'Jars of k kinds of jam roll along a belt. Find the longest run of neighbours that holds every kind equally often.',

  task: [
    'Jars of jam stand one behind the other on a belt. There are `k` kinds, named by the first `k` small letters, and the text `jars` holds the kind of each jar in this order.',
    'A mixed box is filled with neighbouring jars, straight from the belt. It can be sold only if **every one of the `k` kinds** is in it equally often. A kind that is missing counts as zero times, so then the box would have to be empty.',
    'Return how many jars the largest box has that can be sold. If there is none, return 0.',
  ],
  call: {
    name: 'largestMixedBox',
    takes: {
      jars: { type: 'string', label: 'Kinds of the jars', least: 1, upTo: 100000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Number of kinds', min: 1, max: 26, most: 4 },
    },
    gives: 'int',
    valid: ({ jars, k }) => { for (const jar of jars) if (KINDS.indexOf(jar) >= k) return `There are only the kinds up to ${KINDS[k - 1]}.`; return undefined },
  },
  examples: [
    { in: { jars: 'abbcacca', k: 3 }, out: 6, why: 'The first six jars abbcac hold every kind twice. One or two jars more bring only c and a, and no further b comes with them.' },
    { in: { jars: 'baabb', k: 3 }, out: 0, why: 'There are three kinds, and no jar of kind c. So no box holds all of them equally often.' },
    { in: { jars: 'baabb', k: 2 }, out: 4, why: 'The same jars with two kinds. Now baab and aabb can be sold, each with two a and two b.' },
    { in: { jars: 'aaaaa', k: 1 }, out: 5, why: 'With a single kind every box is fine, so take all jars.' },
  ],
  limits: [
    { is: '1 to 100,000 jars', so: 'There are 5 billion possible boxes. Even one step for each of them is too much.' },
    { is: '1 to 26 kinds', so: 'A few steps for each kind and jar are fine. That is 2.6 million in all.' },
  ],
  hints: [
    'Count the jars of each kind from the beginning of the belt. What do the counts at the front and at the back of a good box have to do with each other?',
    'In a good box every count grows by the same number. So the counts change, but the differences between the kinds stay as they were. Look for two places with the same differences, as far apart as possible.',
    'The first place for each picture of differences belongs into a map. The differences can even be pressed into one number, if each kind adds a number of its own and one jar of every kind together adds 0.',
  ],
  asks: {
    views: { jars: { type: 'row', label: 'jars' } },
    *steps({ jars, k }) {
      const draw = (say, tone = {}, span = {}) => ({ say, jars: { cells: [...jars], tone, span } })
      yield draw(`Eight jars on the belt, with ${k} kinds of jam: a, b and c.`)
      yield draw('This box holds each kind once. It can be sold.', { good: [2, 3, 4] }, { box: [2, 4] })
      yield draw('Here are two b and two c, but only one a. That does not work.', { bad: [4] }, { box: [1, 5] })
      yield draw('And here the b is missing altogether. Zero is not as often as once.', { bad: [3, 4] }, { box: [3, 4] })
      yield draw('The first six jars hold each kind twice. No larger box works, so the answer is 6.', { good: range(0, 6) }, { box: [0, 5] })
    },
  },
  hidden: [
    { name: 'One jar, one kind', in: { jars: 'a', k: 1 }, breaks: 'Code that expects at least two kinds. With one kind a single jar already is a mixed box.' },
    { name: 'One jar, two kinds', in: { jars: 'b', k: 2 }, breaks: 'Returning at least 1. The box with one b lacks the a, so nothing can be sold.', catches: ['Is content when a kind is missing'] },
    { name: 'A kind that never comes', in: { jars: 'abab', k: 3 }, breaks: 'Comparing only the kinds that are in the box. The c is missing everywhere, and that is zero times.', catches: ['Is content when a kind is missing'] },
    { name: 'All of it', in: { jars: 'cabbca', k: 3 }, breaks: 'Forgetting the place in front of the first jar. Only from there the whole belt is a box.', catches: ['Forgets the empty beginning'] },
    { name: 'The same picture three times', in: { jars: 'abbaab', k: 2 }, breaks: 'Writing down the last place of a picture instead of the first. The differences are 0 after 0, 2, 4 and 6 jars.', catches: ['Keeps the last place instead of the first'] },
    { name: 'Letters that cancel out', in: { jars: 'aaacb', k: 3 }, breaks: 'Small numbers that add up to 0, such as 1, 2 and −3. Three a and one c make 0 as well.', catches: ['Takes the numbers 1, 2, 3 and so on'] },
    { name: 'Counts that only grow', in: { jars: 'bcadbcad', k: 4 }, breaks: 'Comparing the counts as they are. They grow with every jar, so they never come back.', catches: ['Compares the counts as they are'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Filling a box from every jar on. There are 5 billion boxes to look at.', catches: ['every-start'] },
    { name: 'Largest size, 26 kinds in shuffled sets', size: 100000, make: (r, n) => { const k = Math.min(26, n), out = range(0, n % k).map(() => 'a'); while (out.length < n) out.push(...r.shuffle([...KINDS.slice(0, k)])); return { jars: out.join(''), k } }, want: ({ jars, k }) => jars.length - (jars.length % k), breaks: 'Filling a box from every jar on. All 26 kinds are there, and the largest box takes nearly the whole belt.', catches: ['every-start', 'Compares the counts as they are'] },
    { name: 'Largest size, one kind missing', size: 100000, make: (r, n) => ({ jars: r.word(n, KINDS.slice(0, 25)), k: 26 }), want: () => 0, breaks: 'Trying box after box until one fits. No jar of kind z is there, so none ever will.', catches: ['every-start'] },
    { name: 'Largest size, one kind after the other', size: 100000, make: (r, n) => ({ jars: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), k: 2 }), want: ({ jars }) => jars.length - (jars.length & 1), breaks: 'Beginning a new box when one kind gets too far ahead. All the a come first, and the whole belt is the answer.', catches: ['every-start'] },
  ],
  random: (r, n = 0) => {
    const k = n ? 3 : r.pick([1, 2, 2, 3, 3, 3, 4]), size = n || r.int(1, 8)
    return { jars: r.word(size, KINDS.slice(0, !n && k > 1 && r.chance(0.15) ? k - 1 : k)), k }
  },
  worst: (n) => ({ jars: range(0, n).map((i) => KINDS[(i * i + 2 * i) % 7 % 4]).join(''), k: 4 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Fill a box from every jar on',
      time: 'O(n²)', space: 'O(k)',
      cost: 'Each of the n · (n + 1) / 2 boxes costs one step. For 1,000 jars that is half a million, for 100,000 jars 5 billion.',
      idea: [
        'Begin at every jar once and put in one neighbour after the other. Keep count of each kind, and remember the largest count.',
        'The box can be sold when the largest count times `k` is exactly the number of jars in it. Then no kind can have less.',
      ],
      right: 'Every box is looked at once, at its last jar. No count is above the largest one, so k times the largest is reached only if all k kinds have it. A missing kind would leave a gap, and the product would be too large.',
      use: 'For a few thousand jars, and to check the quick ways.',
      views: { jars: { type: 'row', label: 'jars' }, count: { type: 'map', label: 'kind → jars in the box' } },
      *steps({ jars, k }) {
        const cells = [...jars], n = jars.length
        let best = 0
        yield { at: 'begin', say: `There ${k === 1 ? 'is 1 kind' : `are ${k} kinds`}. Try each jar as the first one of a box. The places count from 0.`, vars: { k, best }, jars: { cells }, count: { pairs: [] } }
        const boxes = range(0, n).map((left) => {
          const count = new Map(range(0, k).map((i) => [KINDS[i], 0]))
          const inside = new Map()
          let most = 0, longest = 0
          for (const right of range(left, n)) { count.set(jars[right], count.get(jars[right]) + 1); most = Math.max(most, count.get(jars[right])); if (most * k === right - left + 1) { longest = right - left + 1; for (const [kind, many] of count) inside.set(kind, many) } }
          return { inside, longest }
        })
        for (let left = 0; left < n; left++) {
          const { longest } = boxes[left], better = longest > best
          let last = left
          while (!longest && last + 1 < n && !boxes[last + 1].longest) last++
          best = Math.max(best, longest)
          yield { at: ['start', 'fill', ...(better ? ['best'] : [])], say: longest ? `From place ${left} the largest good box has ${jarsOf(longest)}. ${better ? 'That is the best so far' : `The best stays ${best}`}.` : last > left ? `None of the ${last - left + 1} beginnings from place ${left} to ${last} leads to a box with every kind equally often.` : `From place ${left} on no box has every kind equally often.`, vars: { left: last, best }, jars: { cells, tone: { gone: range(0, left), good: range(left, left + longest), bad: longest ? [] : range(left, last + 1) }, span: longest ? { box: [left, left + longest - 1] } : {} }, count: { pairs: [...boxes[last].inside] } }
          left = last
        }
        yield { at: 'end', say: `All beginnings are done. The answer is ${best}.`, vars: { best }, jars: { cells }, count: { pairs: [] } }
        return best
      },
      code: {
        python: `
def largest_mixed_box(jars, k):
    best = 0                                       #@ begin
    for left in range(len(jars)):
        count, most = {}, 0                        #@ start
        for right in range(left, len(jars)):       #@ fill
            kind = jars[right]                     #@ fill
            count[kind] = count.get(kind, 0) + 1   #@ fill
            most = max(most, count[kind])          #@ fill
            size = right - left + 1                #@ fill
            if most * k == size and size > best:
                best = size                        #@ best
    return best                                    #@ end
`,
        js: `
function largestMixedBox(jars, k) {
  const kinds = [...jars].map((c) => c.charCodeAt(0) - 97);        //@ begin
  let best = 0;                                    //@ begin
  for (let left = 0; left < kinds.length; left++) {
    const count = new Int32Array(k);               //@ start
    let most = 0;                                  //@ start
    for (let right = left; right < kinds.length; right++) {        //@ fill
      const many = ++count[kinds[right]];          //@ fill
      if (many > most) most = many;                //@ fill
      const size = right - left + 1;               //@ fill
      if (most * k === size && size > best) best = size;   //@ best
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int largestMixedBox(String jars, int k) {
    char[] kinds = jars.toCharArray();             //@ begin
    int best = 0;                                  //@ begin
    for (int left = 0; left < kinds.length; left++) {
      int[] count = new int[k];                    //@ start
      int most = 0;                                //@ start
      for (int right = left; right < kinds.length; right++) {      //@ fill
        most = Math.max(most, ++count[kinds[right] - 'a']);        //@ fill
        int size = right - left + 1;               //@ fill
        if (most * k == size && size > best) best = size;  //@ best
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int largestMixedBox(const string& jars, int k) {
  int n = jars.size(), best = 0;                   //@ begin
  for (int left = 0; left < n; left++) {
    vector<int> count(k);                          //@ start
    int most = 0;                                  //@ start
    for (int right = left; right < n; right++) {   //@ fill
      most = max(most, ++count[jars[right] - 'a']);        //@ fill
      int size = right - left + 1;                 //@ fill
      if ((long long)most * k == size && size > best) best = size; //@ best
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'leads',
      name: 'Keep only what each kind is ahead',
      time: 'O(k · n)', space: 'O(k · n)',
      growth: false,
      cost: 'After each jar the k numbers are mended and written down as a key. With 26 kinds and 100,000 jars that is a few million steps, and the map holds up to 100,001 keys.',
      idea: [
        'Count the jars of each kind from the beginning. In front of a good box and behind it the counts differ, but by the same number for every kind.',
        'So take away what all kinds have in common: as soon as every count is at least 1, subtract 1 from all. What is left says how far each kind is ahead of the rarest one.',
        'The same leads at two places mean a good box in between. A map keeps the first place for each picture of leads.',
      ],
      right: 'If the leads are equal at two places, each kind grew by the same number in between, so the box is even. The other way round, an even box leaves all differences as they were, and so the leads too. The first place of a picture gives the longest box that ends here.',
      use: 'When there are few kinds, and when no chance may be involved.',
      views: { jars: { type: 'row', label: 'jars' }, leads: { type: 'grid', label: 'lead of each kind after 0, 1, 2 … jars' } },
      *steps({ jars, k }) {
        const cells = [...jars], n = jars.length, leads = leadsOf(jars, k), names = range(0, k).map((i) => KINDS[i]), first = new Map()
        let best = 0
        const draw = (known, tone) => ({ top: range(0, n + 1), left: names, rows: names.map((_, row) => leads.map((lead, i) => (i < known ? lead[row] : ''))), tone })
        const column = (i) => range(0, k).map((row) => [row, i])
        first.set(String(leads[0]), 0)
        yield { at: 'begin', say: 'Before the first jar no kind is ahead. This picture belongs to 0 jars.', vars: { best }, jars: { cells }, leads: draw(1, { now: column(0) }) }
        for (const i of range(1, n + 1)) {
          const key = String(leads[i]), kind = jars[i - 1], before = leads[i - 1].map((x, row) => x + (KINDS[row] === kind ? 1 : 0)), cut = before.every((x) => x > 0), from = first.get(key), better = from !== undefined && i - from > best
          if (from === undefined) first.set(key, i)
          else best = Math.max(best, i - from)
          const change = k === 1 ? 'Another a, and there is nobody it could be ahead of' : cut ? `${kind} comes, now every kind has one. Take 1 off all` : `${kind} gets 1 more`
          yield {
            at: ['add', ...(cut ? ['cut'] : []), from === undefined ? 'note' : 'box'], say: `${change}. ${from === undefined ? 'This picture is new' : `The same as after ${jarsOf(from)}: a box of ${i - from}${better ? '' : `, the best stays ${best}`}`}.`, vars: { best },
            jars: { cells, tone: from === undefined ? { now: [i - 1] } : { good: range(from, i) }, span: from === undefined ? {} : { box: [from, i - 1] } }, leads: draw(i + 1, from === undefined ? { now: column(i) } : { good: [...column(from), ...column(i)] }),
          }
        }
        yield { at: 'end', say: `Two equal columns are never further apart than ${best}. That is the answer.`, vars: { best }, jars: { cells }, leads: draw(n + 1, {}) }
        return best
      },
      code: {
        python: `
def largest_mixed_box(jars, k):
    lead, best = [0] * k, 0                        #@ begin
    first = {tuple(lead): 0}                       #@ begin
    for i, jar in enumerate(jars, 1):
        lead[ord(jar) - 97] += 1                   #@ add
        if min(lead) > 0:
            lead = [x - 1 for x in lead]           #@ cut
        key = tuple(lead)                          #@ add
        if key in first:
            best = max(best, i - first[key])       #@ box
        else:
            first[key] = i                         #@ note
    return best                                    #@ end
`,
        js: `
function largestMixedBox(jars, k) {
  const lead = Array(k).fill(0);                   //@ begin
  const first = new Map([[lead.join(" "), 0]]);    //@ begin
  let best = 0;                                    //@ begin
  for (let i = 1; i <= jars.length; i++) {
    lead[jars.charCodeAt(i - 1) - 97]++;           //@ add
    if (!lead.includes(0)) {
      for (let kind = 0; kind < k; kind++) lead[kind]--;   //@ cut
    }
    const key = lead.join(" ");                    //@ add
    if (first.has(key)) best = Math.max(best, i - first.get(key));         //@ box
    else first.set(key, i);                        //@ note
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestMixedBox(String jars, int k) {
    int[] lead = new int[k];                       //@ begin
    Map<String, Integer> first = new HashMap<>();  //@ begin
    first.put(Arrays.toString(lead), 0);           //@ begin
    int best = 0;                                  //@ begin
    for (int i = 1; i <= jars.length(); i++) {
      lead[jars.charAt(i - 1) - 'a']++;            //@ add
      int low = lead[0];                           //@ add
      for (int x : lead) low = Math.min(low, x);   //@ add
      if (low > 0) {
        for (int kind = 0; kind < k; kind++) lead[kind]--; //@ cut
      }
      String key = Arrays.toString(lead);          //@ add
      Integer from = first.get(key);               //@ add
      if (from != null) best = Math.max(best, i - from);   //@ box
      else first.put(key, i);                      //@ note
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

int largestMixedBox(const string& jars, int k) {
  u32string lead(k, 0);                            //@ begin
  unordered_map<u32string, int> first = {{lead, 0}};       //@ begin
  int best = 0;                                    //@ begin
  for (int i = 1; i <= (int)jars.size(); i++) {
    lead[jars[i - 1] - 'a']++;                     //@ add
    if (*min_element(lead.begin(), lead.end()) > 0) {
      for (char32_t& x : lead) x--;                //@ cut
    }
    auto found = first.find(lead);                 //@ add
    if (found != first.end()) best = max(best, i - found->second); //@ box
    else first[lead] = i;                          //@ note
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'sum-of-zero',
      name: 'Numbers that add up to 0 for one of each kind',
      time: 'O(n)', space: 'O(n)',
      cost: 'One addition and one look into the map for each jar, no matter how many kinds there are. The map holds at most 100,001 numbers.',
      idea: [
        'Press the leads into a single number. Give each kind a large random number and carry a running total along the belt. What a jar adds depends only on its kind.',
        'One thing has to hold: a set with one jar of every kind must add nothing. So roll the numbers of all kinds but the last, and let the last one be minus their sum.',
        'Then an even box adds 0, and the total behind it is the total in front of it. Keep the first place of each total in a map.',
      ],
      right: 'An even box is made of whole sets, and each of them adds 0. If a box is not even, take off as many sets as it has jars of the last kind. Some other kinds are left over or lacking, and random numbers cancel out there only by a chance so small that you will never see it.',
      use: 'The best way here, above all with many kinds. Wherever a certain mixture should count as nothing, choose the numbers so that it adds 0.',
      views: { jars: { type: 'row', label: 'jars' }, number: { type: 'map', label: 'kind → its number, together 0' }, totals: { type: 'grid', label: 'total after 0, 1, 2 … jars' } },
      *steps({ jars, k }) {
        const cells = [...jars], n = jars.length, number = rolled(jars, k), totals = totalsOf(jars, number), first = new Map([[0, 0]]), kinds = range(0, k).map((i) => [KINDS[i], sign(number[i])])
        let best = 0
        const draw = (known, tone) => ({ top: range(0, n + 1), rows: [totals.map((x, i) => (i < known ? sign(x) : ''))], tone })
        const rest = k === 1 ? 'With a single kind its number has to be 0' : k === 2 ? `Roll a number for a. So that both add up to 0, b gets ${sign(number[1])}` : `Roll small numbers for ${join(range(0, k - 1).map((i) => KINDS[i]))}. So that all ${k} add up to 0, ${KINDS[k - 1]} gets ${sign(number[k - 1])}`
        yield { at: 'roll', say: `${rest}.`, vars: {}, jars: { cells }, number: { pairs: kinds, tone: { now: [KINDS[k - 1]] } }, totals: draw(0, {}) }
        yield { at: 'begin', say: 'Before the first jar the total is 0. That belongs to 0 jars.', vars: { total: 0, best }, jars: { cells }, number: { pairs: kinds }, totals: draw(1, { now: [[0, 0]] }) }
        for (const i of range(1, n + 1)) {
          const kind = jars[i - 1], from = first.get(totals[i]), better = from !== undefined && i - from > best
          if (from === undefined) first.set(totals[i], i)
          else best = Math.max(best, i - from)
          yield {
            at: ['add', from === undefined ? 'note' : 'box'], say: `${kind} adds ${sign(number[KINDS.indexOf(kind)])}, the total is ${sign(totals[i])}. ${from === undefined ? `New, so note it for ${jarsOf(i)}` : `So it was after ${jarsOf(from)}: a box of ${i - from}${better ? '' : `, no better than ${best}`}`}.`, vars: { total: totals[i], best },
            jars: { cells, tone: from === undefined ? { now: [i - 1] } : { good: range(from, i) }, span: from === undefined ? {} : { box: [from, i - 1] } }, number: { pairs: kinds, tone: { now: [kind] } }, totals: draw(i + 1, from === undefined ? { now: [[0, i]] } : { good: [[0, from], [0, i]] }),
          }
        }
        yield { at: 'end', say: `The belt is at its end. The largest box has ${jarsOf(best)}.`, vars: { best }, jars: { cells }, number: { pairs: kinds }, totals: draw(n + 1, {}) }
        return best
      },
      code: {
        python: `
import random

def largest_mixed_box(jars, k):
    number = [random.getrandbits(64) for _ in range(k - 1)]        #@ roll
    number.append(-sum(number))                    #@ roll
    total = best = 0                               #@ begin
    first = {0: 0}                                 #@ begin
    for i, jar in enumerate(jars, 1):
        total += number[ord(jar) - 97]             #@ add
        if total in first:
            best = max(best, i - first[total])     #@ box
        else:
            first[total] = i                       #@ note
    return best                                    #@ end
`,
        js: `
function largestMixedBox(jars, k) {
  const LIMIT = 2 ** 52, number = [];              //@ roll
  let rest = 0;                                    //@ roll
  for (let kind = 0; kind < k - 1; kind++) {
    number.push(Math.floor(Math.random() * LIMIT));        //@ roll
    rest = (rest + number[kind]) % LIMIT;          //@ roll
  }
  number.push((LIMIT - rest) % LIMIT);             //@ roll
  const first = new Map([[0, 0]]);                 //@ begin
  let total = 0, best = 0;                         //@ begin
  for (let i = 1; i <= jars.length; i++) {
    total = (total + number[jars.charCodeAt(i - 1) - 97]) % LIMIT;         //@ add
    const from = first.get(total);                 //@ add
    if (from !== undefined) best = Math.max(best, i - from);       //@ box
    else first.set(total, i);                      //@ note
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestMixedBox(String jars, int k) {
    SplittableRandom random = new SplittableRandom();      //@ roll
    long[] number = new long[k];                   //@ roll
    for (int kind = 0; kind < k - 1; kind++) {
      number[kind] = random.nextLong();            //@ roll
      number[k - 1] -= number[kind];               //@ roll
    }
    Map<Long, Integer> first = new HashMap<>();    //@ begin
    first.put(0L, 0);                              //@ begin
    long total = 0;                                //@ begin
    int best = 0;                                  //@ begin
    for (int i = 1; i <= jars.length(); i++) {
      total += number[jars.charAt(i - 1) - 'a'];   //@ add
      Integer from = first.get(total);             //@ add
      if (from != null) best = Math.max(best, i - from);   //@ box
      else first.put(total, i);                    //@ note
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdint>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int largestMixedBox(const string& jars, int k) {
  mt19937_64 random(random_device{}());            //@ roll
  vector<uint64_t> number(k);                      //@ roll
  for (int kind = 0; kind < k - 1; kind++) {
    number[kind] = random();                       //@ roll
    number[k - 1] -= number[kind];                 //@ roll
  }
  unordered_map<uint64_t, int> first = {{0, 0}};   //@ begin
  uint64_t total = 0;                              //@ begin
  int best = 0;                                    //@ begin
  for (int i = 1; i <= (int)jars.size(); i++) {
    total += number[jars[i - 1] - 'a'];            //@ add
    auto found = first.find(total);                //@ add
    if (found != first.end()) best = max(best, i - found->second); //@ box
    else first[total] = i;                         //@ note
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the empty beginning',
      js: `
function largestMixedBox(jars, k) {
  const lead = Array(k).fill(0), first = new Map();
  let best = 0;
  for (let i = 1; i <= jars.length; i++) {
    lead[jars.charCodeAt(i - 1) - 97]++;
    const low = Math.min(...lead), key = lead.map((x) => x - low).join(" ");
    if (first.has(key)) best = Math.max(best, i - first.get(key));
    else first.set(key, i);
  }
  return best;
}
`,
    },
    {
      name: 'Is content when a kind is missing',
      js: `
function largestMixedBox(jars, k) {
  let best = 0;
  for (let left = 0; left < jars.length && best < jars.length - left; left++) {
    const count = new Map();
    let most = 0;
    for (let right = left; right < jars.length; right++) {
      const many = (count.get(jars[right]) ?? 0) + 1;
      count.set(jars[right], many);
      most = Math.max(most, many);
      if (most * count.size === right - left + 1) best = Math.max(best, right - left + 1);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the last place instead of the first',
      js: `
function largestMixedBox(jars, k) {
  const lead = Array(k).fill(0), last = new Map([[lead.join(" "), 0]]);
  let best = 0;
  for (let i = 1; i <= jars.length; i++) {
    lead[jars.charCodeAt(i - 1) - 97]++;
    const low = Math.min(...lead), key = lead.map((x) => x - low).join(" ");
    if (last.has(key)) best = Math.max(best, i - last.get(key));
    last.set(key, i);
  }
  return best;
}
`,
    },
    {
      name: 'Compares the counts as they are',
      js: `
function largestMixedBox(jars, k) {
  const count = Array(k).fill(0), first = new Map([[count.join(" "), 0]]);
  let best = k === 1 ? jars.length : 0;
  for (let i = 1; i <= jars.length; i++) {
    count[jars.charCodeAt(i - 1) - 97]++;
    const key = count.join(" ");
    if (first.has(key)) best = Math.max(best, i - first.get(key));
    else first.set(key, i);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the numbers 1, 2, 3 and so on',
      js: `
function largestMixedBox(jars, k) {
  const first = new Map([[0, 0]]);
  let total = 0, best = 0;
  for (let i = 1; i <= jars.length; i++) {
    const kind = jars.charCodeAt(i - 1) - 96;
    total += kind < k ? kind : (-k * (k - 1)) / 2;
    if (first.has(total)) best = Math.max(best, i - first.get(total));
    else first.set(total, i);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the place in front of the first jar', text: 'A box may begin with the very first jar. Its front is the picture with no jar counted yet, so that one has to be in the map from the start, with the place 0.', wrong: 'Forgets the empty beginning', shows: { jars: 'ba', k: 2 } },
    { title: 'Leaving out kinds that are missing', text: 'In the box abab two kinds are there twice each. With three kinds that is not even, because there are zero c. Zero is a count like any other.', wrong: 'Is content when a kind is missing', shows: { jars: 'abab', k: 3 } },
    { title: 'Comparing the counts themselves', text: 'With every jar a count goes up, so the same counts never come twice. What comes back is the distance between the kinds. Take off what all have in common before you look into the map.', wrong: 'Compares the counts as they are', shows: { jars: 'ab', k: 2 } },
    { title: 'Writing down the newest place', text: 'When a picture comes back, leave the old place in the map. The older it is, the longer the box. Overwriting it turns the longest box into the shortest one.', wrong: 'Keeps the last place instead of the first', shows: { jars: 'abab', k: 2 } },
    { title: 'Taking numbers that are easy to cancel', text: 'The numbers 1, 2 and −3 add up to 0, but so do 1, 1, 1 and −3. Large random numbers add up to 0 only in the way they were made for.', wrong: 'Takes the numbers 1, 2, 3 and so on', shows: { jars: 'aaac', k: 3 } },
  ],
  questions: [
    { q: 'How is this related to equally many zeros and ones?', a: 'That is the case of two kinds. There one number is enough, the lead of one kind over the other, and +1 and −1 are the numbers that add up to 0. With more kinds one small number no longer tells all cases apart.' },
    { q: 'Why does one kind need no special case?', a: 'With k = 1 the only number has to be 0, because all numbers together make 0. So the total is always 0, and the box reaches back to the very first jar.' },
    { q: 'Can I subtract the count of the first kind instead of the smallest?', a: 'Yes. The differences to kind a say the same as the leads. They can be negative, which does not matter for a key in a map.' },
    { q: 'Why does the JavaScript solution take a remainder?', a: 'Its numbers are exact only up to 2⁵³. Random numbers below 2⁵² and a remainder after each addition keep every step exact, and one set of all kinds still makes 0. Java and C++ do the same by themselves when 64 bits overflow.' },
  ],
  related: ['longest-stretch-with-as-many-zeros-as-ones', 'stretches-in-which-each-value-occurs-exactly-three-times', 'longest-stretch-with-a-tie-at-the-top', 'count-stretches-with-given-sum', 'count-pairs-of-pieces-with-the-same-letters'],
}
