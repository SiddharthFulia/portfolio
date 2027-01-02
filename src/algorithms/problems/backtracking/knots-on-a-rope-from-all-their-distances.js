const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const rising = (a, b) => a - b
const notesOf = (rope) => rope.flatMap((a, i) => rope.slice(0, i).map((b) => Math.abs(a - b)))
const inARow = (n) => Array.from({ length: n }, (_, i) => i)
// Notes for a rope, mixed up. `worn` is a distance that gets one too long.
const mixed = (r, rope, worn) => {
  const notes = notesOf(rope).sort(rising)
  if (worn !== undefined) notes[notes.indexOf(worn)]++
  return { knots: rope.length, distances: r.shuffle(notes) }
}
const LONG = 10000000
// Pairs of knots, one as far from the left end as the other from the right end
const bothSides = (places) => places.flatMap((x) => [x, LONG - x])
// The third knot fits on both sides, but on the left one a distance is missing in the end, after 27 pairs
const lateFault = (pairs) => [0, 1000, LONG - 900000, LONG, ...bothSides(inARow(pairs).map((i) => 900001 + i * 37 + ((i * i * 7) % 19))), ...bothSides([(LONG - 899000) / 2])].sort(rising)
const evenPairs = (pairs) => inARow(pairs).map((i) => 160000 * (i + 1) + ((i * i * 7919) % 100003))
// Found by a climb over ropes of this size: the one with the most work for the last way
const TANGLED = [0, 4, 12, 15, 16, 18, 19, 19, 20, 22, 25, 25, 27, 31, 31, 32, 39, 75, 76, 77, 78, 84, 86, 87, 89, 91, 93, 94, 95, 100]
const ROPE = { type: 'line', label: 'the rope, with the knots so far' }
const BAG = { type: 'row', label: 'the notes, pale ones are explained' }
// The bag as a row: `used` are the distances between the knots on the rope, `now` the ones of the last knot
function bagView(notes, rope, fresh) {
  const cells = [...notes].sort(rising), gone = [], now = [], free = cells.map(() => true)
  const mark = (d, list) => { const i = cells.findIndex((c, j) => c === d && free[j]); if (i >= 0) { free[i] = false; list.push(i) } }
  const old = fresh === undefined ? rope : rope.filter((_, i) => i !== rope.lastIndexOf(fresh))
  for (const d of notesOf(old)) mark(d, gone)
  if (fresh !== undefined) for (const p of old) mark(Math.abs(p - fresh), now)
  return { cells, tone: { gone, now } }
}
const ropeView = (length, rope, tone = {}, extra = []) => ({ from: 0, to: Math.max(1, length), points: [...new Set([...rope, ...extra])].sort(rising), tone: { kept: rope.filter((p) => !Object.values(tone).flat().includes(p)), ...tone } })

// The two searches from the largest distance differ in one rule only
function twoPlaces(rule) {
  return function* steps({ knots, distances }) {
    if (knots === 1) {
      yield { at: 'single', say: 'One knot has no distance to any other. It lies at 0.', vars: {}, rope: ropeView(1, [0], { now: [0] }), bag: { cells: [] } }
      return [0]
    }
    const bag = new Map(), rope = [0], events = [], length = Math.max(...distances)
    for (const d of distances) bag.set(d, (bag.get(d) ?? 0) + 1)
    const values = [...bag.keys()].sort(rising)
    const missing = (place) => {
      const taken = []
      for (const other of rope) {
        const gap = Math.abs(place - other)
        if (!bag.get(gap)) { for (const t of taken) bag.set(t, bag.get(t) + 1); return gap }
        bag.set(gap, bag.get(gap) - 1)
        taken.push(gap)
      }
      rope.push(place)
      return undefined
    }
    const takeOff = () => { const place = rope.pop(); for (const other of rope) bag.set(Math.abs(place - other), bag.get(Math.abs(place - other)) + 1); return place }
    missing(length)
    const search = (top, tried, banned) => {
      if (rope.length === knots) return true
      while (!bag.get(values[top])) top--
      const far = values[top], left = length - far
      let first = true
      const attempt = (place, next, nowBanned) => {
        const gap = missing(place), side = place === left ? 'left' : 'right'
        events.push({ far, left, place, gap, side, first, rope: [...rope], banned: nowBanned, only: left === far })
        first = false
        if (gap !== undefined) return false
        if (search(top, next, nowBanned)) return true
        const off = takeOff()
        events.push({ off, rope: [...rope], banned })
        return false
      }
      if (rule && far === tried) events.push({ skip: left, far, rope: [...rope], banned })
      else if (attempt(left, -1, banned)) return true
      return left !== far && attempt(far, rule ? far : -1, rule ? [...banned, left] : banned)
    }
    const found = search(values.length - 1, -1, []), all = [0, length]
    yield { at: 'ends', say: `The largest distance is ${length}. It lies between the two ends, so there are knots at 0 and at ${length}.`, vars: {}, rope: ropeView(length, [0, length], { now: [0, length] }), bag: bagView(distances, all, length) }
    const MOST = 30
    for (const [i, e] of events.entries()) {
      if (events.length > MOST + 3 && i >= MOST && i < events.length - 1) continue
      const later = events.length > MOST + 3 && i === events.length - 1 ? `${events.length - 1 - MOST} steps later. ` : '', ban = (e.banned ?? []).filter((p) => !e.rope.includes(p))
      if (e.off !== undefined) { yield { at: 'back', say: `${later}What is left in the bag fits nowhere. Take the knot at ${e.off} off again and put its distances back.`, vars: {}, rope: ropeView(length, e.rope, { bad: e.rope.includes(e.off) ? [] : [e.off], gone: ban.filter((p) => p !== e.off) }, [e.off, ...ban]), bag: bagView(distances, e.rope) }; continue }
      if (e.skip !== undefined) { yield { at: 'far', say: `${later}${e.far} is the largest again. Its left place ${e.skip} was tried before, so do not look there a second time.`, vars: {}, rope: ropeView(length, e.rope, { gone: ban }, ban), bag: bagView(distances, e.rope) }; continue }
      const head = e.first ? `The largest one left is ${e.far}, so a knot is ${e.only ? `at ${e.far}, in the middle` : `at ${e.left} or at ${e.far}`}. ` : ''
      if (e.gap !== undefined) yield { at: [...(e.first ? ['far'] : []), 'missing'], say: `${later}${head}At ${e.place} it would need ${e.gap}, ${distances.includes(e.gap) ? 'and that is not in the bag any more' : 'and there is no such note'}.`, vars: {}, rope: ropeView(length, e.rope, { bad: e.rope.includes(e.place) ? [] : [e.place], gone: ban.filter((p) => p !== e.place) }, [e.place, ...ban]), bag: bagView(distances, e.rope) }
      else { const needs = e.rope.slice(0, -1).map((p) => Math.abs(p - e.place)).sort(rising); yield { at: [...(e.first ? ['far'] : []), 'put'], say: `${later}${head}At ${e.place} it needs ${needs.length > 5 ? `${needs.length} distances` : listed(needs)}, all there.${rule && e.side === 'right' && ban.length ? ` From now on no knot may come to ${ban.at(-1)}.` : ''}`, vars: {}, rope: ropeView(length, e.rope.slice(0, -1), { now: [e.place], gone: ban.filter((p) => p !== e.place) }, [e.place, ...ban]), bag: bagView(distances, e.rope, e.place) } }
    }
    if (!found) {
      yield { at: 'none', say: 'Both places have failed for the first knot as well. No rope fits these notes, so return an empty list.', vars: {}, rope: ropeView(length, [0, length]), bag: bagView(distances, all) }
      return []
    }
    const answer = [...rope].sort(rising)
    yield { at: 'end', say: `All ${knots} knots are on the rope and the bag is empty. Return ${answer.join(', ')}.`, vars: {}, rope: ropeView(length, answer, { good: answer }), bag: bagView(distances, answer) }
    return answer
  }
}

// The code of these two, too. `again` says what the right side passes on.
const searchCode = {
  python: (rule) => `
from collections import Counter


def places_of_knots(knots, distances):
    if knots == 1:
        return [0]                                        #@ single
    bag = Counter(distances)
    values = sorted(bag)
    rope = [0]

    def put(place):
        for i, other in enumerate(rope):
            gap = abs(place - other)
            if bag[gap] == 0:
                for before in rope[:i]:
                    bag[abs(place - before)] += 1
                return False                              #@ missing
            bag[gap] -= 1
        rope.append(place)                                #@ put ends
        return True

    def take_off():
        place = rope.pop()                                #@ back
        for other in rope:
            bag[abs(place - other)] += 1                  #@ back
${rule ? `
    # tried: the distance whose left place was looked at before, or -1
    def search(top, tried):` : `
    def search(top):`}
        if len(rope) == knots:
            return True
        while bag[values[top]] == 0:
            top -= 1
        far = values[top]                                 #@ far
        left = length - far
${rule ? `        if far != tried and put(left):
            if search(top, -1):
                return True
            take_off()
        if far != left and put(far):
            if search(top, far):
                return True
            take_off()` : `        if put(left):
            if search(top):
                return True
            take_off()
        if far != left and put(far):
            if search(top):
                return True
            take_off()`}
        return False

    length = values[-1]
    put(length)
    if search(len(values) - 1${rule ? ', -1' : ''}):
        return sorted(rope)                               #@ end
    return []                                             #@ none
`,
  js: (rule) => `
function placesOfKnots(knots, distances) {
  if (knots === 1) return [0];                            //@ single
  const bag = new Map();
  for (const d of distances) bag.set(d, (bag.get(d) || 0) + 1);
  const values = [...bag.keys()].sort((a, b) => a - b);
  const length = values[values.length - 1];
  const rope = [0];
  const change = (gap, by) => bag.set(gap, bag.get(gap) + by);

  function put(place) {
    for (let i = 0; i < rope.length; i++) {
      const gap = Math.abs(place - rope[i]);
      if (!bag.get(gap)) {
        while (i-- > 0) change(Math.abs(place - rope[i]), 1);
        return false;                                     //@ missing
      }
      change(gap, -1);
    }
    rope.push(place);                                     //@ put ends
    return true;
  }

  function takeOff() {
    const place = rope.pop();                             //@ back
    for (const other of rope) change(Math.abs(place - other), 1);   //@ back
  }
${rule ? `
  // tried: the distance whose left place was looked at before, or -1
  function search(top, tried) {` : `
  function search(top) {`}
    if (rope.length === knots) return true;
    while (bag.get(values[top]) === 0) top--;
    const far = values[top], left = length - far;         //@ far
${rule ? `    if (far !== tried && put(left)) {
      if (search(top, -1)) return true;
      takeOff();
    }
    if (far !== left && put(far)) {
      if (search(top, far)) return true;
      takeOff();
    }` : `    if (put(left)) {
      if (search(top)) return true;
      takeOff();
    }
    if (far !== left && put(far)) {
      if (search(top)) return true;
      takeOff();
    }`}
    return false;
  }

  put(length);
  if (!search(values.length - 1${rule ? ', -1' : ''})) return [];${rule ? '    ' : '        '}                 //@ none
  return rope.sort((a, b) => a - b);                      //@ end
}
`,
  java: (rule) => `
${'import'} java.util.*;

class Solution {
  static Map<Integer, Integer> bag;
  static int[] values, rope;
  static int size, length;

  static boolean put(int place) {
    for (int i = 0; i < size; i++) {
      int gap = Math.abs(place - rope[i]);
      if (bag.getOrDefault(gap, 0) == 0) {
        while (i-- > 0) bag.merge(Math.abs(place - rope[i]), 1, Integer::sum);
        return false;                                     //@ missing
      }
      bag.merge(gap, -1, Integer::sum);
    }
    rope[size++] = place;                                 //@ put ends
    return true;
  }

  static void takeOff() {
    int place = rope[--size];                             //@ back
    for (int i = 0; i < size; i++) {
      bag.merge(Math.abs(place - rope[i]), 1, Integer::sum);   //@ back
    }
  }
${rule ? `
  // tried: the distance whose left place was looked at before, or -1
  static boolean search(int top, int tried) {` : `
  static boolean search(int top) {`}
    if (size == rope.length) return true;
    while (bag.get(values[top]) == 0) top--;
    int far = values[top], left = length - far;           //@ far
${rule ? `    if (far != tried && put(left)) {
      if (search(top, -1)) return true;
      takeOff();
    }
    if (far != left && put(far)) {
      if (search(top, far)) return true;
      takeOff();
    }` : `    if (put(left)) {
      if (search(top)) return true;
      takeOff();
    }
    if (far != left && put(far)) {
      if (search(top)) return true;
      takeOff();
    }`}
    return false;
  }

  static int[] placesOfKnots(int knots, int[] distances) {
    if (knots == 1) return new int[]{0};                  //@ single
    bag = new HashMap<>();
    for (int d : distances) bag.merge(d, 1, Integer::sum);
    values = bag.keySet().stream().sorted().mapToInt(d -> d).toArray();
    length = values[values.length - 1];
    rope = new int[knots];
    size = 1;
    put(length);
    if (!search(values.length - 1${rule ? ', -1' : ''})) return new int[0];${rule ? '' : '    '}       //@ none
    Arrays.sort(rope);
    return rope;                                          //@ end
  }
}
`,
  cpp: (rule) => `
#include <algorithm>
#include <cstdlib>
#include <map>
#include <unordered_map>
#include <vector>
using namespace std;

unordered_map<int, int> bag;
vector<int> values, rope;
int knots_, length_;

bool put(int place) {
  for (int i = 0; i < (int)rope.size(); i++) {
    auto note = bag.find(abs(place - rope[i]));
    if (note == bag.end() || note->second == 0) {
      while (i-- > 0) bag[abs(place - rope[i])]++;
      return false;                                       //@ missing
    }
    note->second--;
  }
  rope.push_back(place);                                  //@ put ends
  return true;
}

void takeOff() {
  int place = rope.back();                                //@ back
  rope.pop_back();
  for (int other : rope) bag[abs(place - other)]++;       //@ back
}
${rule ? `
// tried: the distance whose left place was looked at before, or -1
bool search(int top, int tried) {` : `
bool search(int top) {`}
  if ((int)rope.size() == knots_) return true;
  while (bag[values[top]] == 0) top--;
  int far = values[top], left = length_ - far;            //@ far
${rule ? `  if (far != tried && put(left)) {
    if (search(top, -1)) return true;
    takeOff();
  }
  if (far != left && put(far)) {
    if (search(top, far)) return true;
    takeOff();
  }` : `  if (put(left)) {
    if (search(top)) return true;
    takeOff();
  }
  if (far != left && put(far)) {
    if (search(top)) return true;
    takeOff();
  }`}
  return false;
}

vector<int> placesOfKnots(int knots, const vector<int>& distances) {
  if (knots == 1) return {0};                             //@ single
  map<int, int> sorted;
  for (int d : distances) sorted[d]++;
  bag = unordered_map<int, int>(sorted.begin(), sorted.end());
  values.clear();
  for (auto& [d, many] : sorted) values.push_back(d);
  knots_ = knots;
  length_ = values.back();
  rope = {0};
  put(length_);
  if (!search(values.size() - 1${rule ? ', -1' : ''})) return {};${rule ? '' : '    '}              //@ none
  sort(rope.begin(), rope.end());
  return rope;                                            //@ end
}
`,
}
const codeOf = (rule) => Object.fromEntries(Object.entries(searchCode).map(([language, write]) => [language, write(rule)]))

export default {
  rank: 18024,
  title: 'Knots on a rope from all their distances',
  known: ['turnpike reconstruction'],
  also: ['turnpike problem', 'partial digest', 'points from pairwise distances', 'golomb ruler'],
  level: 'very hard',
  sections: ['two-pointers', 'sorting'],
  parts: { backtracking: 'subsets', 'two-pointers': 'from-both-ends' },
  tags: ['backtracking', 'recursion', 'hash map', 'sorting'],
  topics: ['hash-tables'],
  about: 'The distances between every two knots of a rope are written on notes, and the notes are mixed up. Put the knots back in their places.',

  task: [
    'Somebody has pulled a rope tight and measured the distance between every two of its `knots` knots. Each distance stands on a note of its own, and now the notes lie mixed up in a bag. `distances` holds them in any order.',
    'Return the places of all knots, measured from the left end, in rising order. The first knot is at 0. Two knots may be so close that their distance is 0.',
    'Often several ropes fit, at least each one turned round. Then return the list that comes first in a dictionary: compare the first places that differ, and take the list with the smaller one. If no rope fits, return an empty list.',
  ],
  call: {
    name: 'placesOfKnots',
    takes: {
      knots: { type: 'int', label: 'Number of knots', min: 1, max: 60, most: 6 },
      distances: { type: 'int[]', label: 'Distances, mixed up', min: 0, max: 10000000, least: 0, upTo: 1770, most: 15 },
    },
    gives: 'int[]',
    valid: ({ knots, distances }) => (distances.length === (knots * (knots - 1)) / 2 ? undefined : `${knots} ${knots === 1 ? 'knot has' : 'knots have'} ${(knots * (knots - 1)) / 2} distances, and there are ${distances.length} notes.`),
  },
  examples: [
    { in: { knots: 5, distances: [7, 3, 14, 5, 9, 2, 11, 7, 4, 6] }, out: [0, 3, 7, 9, 14], why: 'From 0 to the others: 3, 7, 9, 14. From 3: 4, 6, 11. From 7: 2, 7. From 9: 5. These are the ten notes. Turned round it is 0, 5, 7, 11, 14, which comes later.' },
    { in: { knots: 6, distances: [5, 17, 3, 12, 8, 20, 9, 5, 14, 3, 17, 5, 9, 12, 8] }, out: [], why: 'With a 4 in place of one 5 it would be 0, 3, 8, 12, 17, 20. As it is, nothing fits.' },
    { in: { knots: 4, distances: [5, 0, 9, 4, 5, 4] }, out: [0, 4, 4, 9], why: 'Two knots lie at 4, with distance 0. The other way round would be 0, 5, 5, 9.' },
  ],
  limits: [
    { is: '1 to 60 knots, so up to 1,770 notes', so: 'For each knot between the ends there may be two places. That makes 2 to the power of 58 ropes, if nothing is cut.' },
    { is: 'Distances from 0 to 10,000,000', so: 'The same distance can come up many times. Count the notes, do not only look whether there is one.' },
  ],
  hints: [
    'The largest distance belongs to the two ends. Now look at the largest one that is left. Between which knots can it lie?',
    'It reaches from a knot to one of the two ends. So there are only two places for this knot. Put it at one of them and take all its distances out of the bag. What does it mean if one is missing?',
    'Say the left place has failed, and the right one is tried. Could a knot still come to the left place later on? You have looked at all those ropes already.',
  ],
  asks: {
    views: { rope: ROPE, bag: BAG },
    *steps({ distances }) {
      const length = 14, view = (rope, tone, fresh) => ({ rope: ropeView(length, rope, tone), bag: bagView(distances, rope, fresh) })
      yield { say: 'Ten notes, sorted here. They belong to five knots, but nobody knows which note belongs to which two.', rope: ropeView(length, []), bag: bagView(distances, []) }
      yield { say: 'Knots at 0, 3, 7 and 14 would explain six notes: 3, 4, 7, 7, 11 and 14.', ...view([0, 3, 7, 14], { kept: [0, 3, 7, 14] }) }
      yield { say: 'A knot at 5 does not go with them. It needs 2 twice, from 3 and from 7, and there is only one note with a 2.', rope: ropeView(length, [0, 3, 7, 14], { bad: [5] }, [5]), bag: bagView(distances, [0, 3, 7, 14]) }
      yield { say: 'A knot at 9 takes 2, 5, 6 and 9. All notes are explained. Return 0, 3, 7, 9, 14.', ...view([0, 3, 7, 9, 14], { good: [0, 3, 7, 9, 14] }, 9) }
    },
  },
  hidden: [
    { name: 'A single knot', in: { knots: 1, distances: [] }, breaks: 'Looking for the largest note in an empty bag. One knot has no distances, and it lies at 0.' },
    { name: 'All in one place', in: { knots: 4, distances: [0, 0, 0, 0, 0, 0] }, breaks: 'Taking a distance of 0 for no note at all, or allowing each place only once.', catches: ['Allows each place only once'] },
    { name: 'A double knot', in: { knots: 5, distances: [6, 0, 10, 4, 6, 6, 10, 0, 6, 4] }, breaks: 'Forbidding a second knot at the same place. Here two places hold two knots each, and one of them is an end.', catches: ['Allows each place only once'] },
    { name: 'The same distance again and again', in: { knots: 5, distances: [5, 5, 5, 5, 10, 10, 10, 15, 15, 20] }, breaks: 'Small slips with equal notes. Five knots in equal steps have four times the same distance.' },
    { name: 'One note too few', in: { knots: 5, distances: [6, 6, 12, 18, 6, 12, 24, 12, 18, 12] }, breaks: 'Asking only whether there is such a note. Every distance of an even rope is there, but one 6 has turned into a 12.', catches: ['Does not count the notes'] },
    { name: 'The ends fit, the rest does not', in: { knots: 4, distances: [13, 9, 9, 4, 4, 6] }, breaks: 'Checking a new knot only against the two ends. Knots at 4 and 9 need a 5, and there is a 6.', catches: ['Checks only the two ends'] },
    { name: 'Several wrong turns', in: { knots: 6, distances: [3, 9, 1, 6, 4, 2, 8, 3, 1, 7, 4, 3, 5, 6, 2] }, breaks: 'Deciding for a side and never going back. The left place looks right twice and is wrong both times.', catches: ['Never goes back', 'Loses notes on the way back'] },
    { name: 'Sixty knots in equal steps', make: (r) => mixed(r, inARow(60).map((i) => i * 169491)), want: () => inARow(60).map((i) => i * 169491), breaks: 'Going from left to right is lucky here. But 59 notes carry the same number, and each one has to be used exactly once.' },
    { name: 'Sixty knots in one place', make: () => ({ knots: 60, distances: Array(1770).fill(0) }), want: () => Array(60).fill(0), breaks: 'The smallest numbers at the largest size. All 1,770 notes are zeros.', catches: ['Allows each place only once'] },
    { name: 'Sixty knots by chance', size: 60, make: 'random', breaks: 'Going from left to right. Any knots of the rope that follow each other look right for a long time, and there are far too many choices of them.', catches: ['left-to-right', 'Starts with the right side'] },
    { name: 'The left side fails late', make: (r) => mixed(r, lateFault(27)), want: () => lateFault(27), breaks: 'Trying the same ropes again and again. The third knot belongs to the right. On the left the fault shows only after 27 pairs, which can come in 134 million orders.', catches: ['left-to-right', 'two-places', 'Never goes back'] },
    { name: 'One note is off by one', make: (r) => mixed(r, [0, LONG, ...bothSides(evenPairs(29))], LONG - 2 * Math.max(...evenPairs(29))), want: () => [], breaks: 'Hoping for a lucky start. No rope fits, and the two knots in the middle are the first that show it. So everything has to fail.', catches: ['left-to-right', 'two-places'] },
    { name: 'A tangle of equal distances', make: (r) => mixed(r, TANGLED), want: () => TANGLED, breaks: 'Wasting time on each knot. The rope is short, so wrong knots find their distances again and again, and 29,000 of them have to be taken off.', catches: ['left-to-right', 'Never goes back'] },
  ],
  random: (r, n = r.int(r.chance(0.2) ? 1 : 3, 6)) => {
    const far = n > 6 ? LONG : r.int(1, r.pick([6, 12, 30])), rope = [0, ...Array.from({ length: n - 1 }, () => r.int(0, far))].sort(rising)
    const input = mixed(r, rope)
    if (n <= 6 && n > 2 && r.chance(0.3)) input.distances[r.int(0, input.distances.length - 1)]++
    return input
  },

  approaches: [
    {
      id: 'left-to-right',
      name: 'Knot after knot, from left to right',
      time: 'O(2ⁿ · d)', space: 'O(n + d)',
      cost: 'For n knots and d different distances. On an ordinary rope every choice of knots that begins with the right two looks right for a while, and 58 further knots can be taken or left out in 2 to the power of 58 ways.',
      idea: [
        'The first knot is at 0. So the distance from it to any other knot is the place of that knot, and no place has to be considered that does not stand on a note.',
        'Go from left to right. Try the distances in rising order as the place of the next knot. A place fits if the distances to all knots before it are still in the bag. Then take them out and look for the next knot. If nothing fits any more, take the last knot off, put its distances back and try the next larger place.',
      ],
      right: 'Each place is tried in the order of its size, and each rope that fits is made of such places. So no rope is missed. And because smaller places come first at every knot, the first rope that is complete is the first one in the dictionary.',
      use: 'For up to about ten knots, and as a check for the quicker ways.',
      views: { rope: ROPE, bag: BAG },
      *steps({ knots, distances }) {
        const length = Math.max(0, ...distances), bag = new Map(), rope = [0], events = []
        for (const d of distances) bag.set(d, (bag.get(d) ?? 0) + 1)
        const values = [...bag.keys()].sort(rising)
        const put = (place) => {
          const taken = []
          for (const other of rope) { const gap = place - other; if (!bag.get(gap)) { for (const t of taken) bag.set(t, bag.get(t) + 1); return false } bag.set(gap, bag.get(gap) - 1); taken.push(gap) }
          rope.push(place)
          return true
        }
        const search = (first) => {
          if (rope.length === knots) return true
          let failed = []
          for (let i = first; i < values.length; i++) {
            if (!put(values[i])) { failed.push(values[i]); continue }
            events.push({ rope: [...rope], failed })
            failed = []
            if (search(i)) return true
            const off = rope.pop()
            for (const other of rope) bag.set(off - other, bag.get(off - other) + 1)
            events.push({ off, rope: [...rope] })
          }
          return false
        }
        const found = search(0), MOST = 14
        // A knot that is taken off at once makes one step together with its arrival
        for (let i = events.length - 1; i > 0; i--) if (events[i].off !== undefined && events[i - 1].off === undefined) { events[i - 1].dead = true; events.splice(i, 1) }
        yield { at: 'begin', say: 'The first knot is at 0. Every other place must stand on a note, because it is the distance to this knot.', vars: {}, rope: ropeView(length, [0], { now: [0] }), bag: bagView(distances, [0]) }
        for (const [i, e] of events.entries()) {
          if (events.length > MOST + 4 && i >= MOST && i < events.length - 2) continue
          const later = events.length > MOST + 4 && i === events.length - 2 ? `${events.length - 2 - MOST} steps later. ` : ''
          if (e.off !== undefined) yield { at: 'back', say: `${later}No further knot fits. Take the one at ${e.off} off and put its distances back.`, vars: {}, rope: ropeView(length, e.rope, { bad: e.rope.includes(e.off) ? [] : [e.off] }, [e.off]), bag: bagView(distances, e.rope) }
          else { const place = e.rope.at(-1), fits = `A knot at ${place} needs ${listed(e.rope.slice(0, -1).map((p) => place - p).sort(rising))}`; yield { at: e.dead ? ['put', 'back'] : 'put', say: `${later}${e.failed.length ? `${listed(e.failed.slice(0, 5))}${e.failed.length > 5 ? ' and so on' : ''} ${e.failed.length === 1 ? 'does' : 'do'} not fit. ` : ''}${fits}, and that is in the bag.${e.dead ? ' But then nothing else fits. Take it off again.' : ''}`, vars: {}, rope: ropeView(length, e.rope.slice(0, -1).filter((p) => p !== place || !e.dead), { [e.dead ? 'bad' : 'now']: [place] }, [place]), bag: bagView(distances, e.rope, place) } }
        }
        yield found
          ? { at: 'end', say: `All knots are on the rope. Return ${rope.join(', ')}.`, vars: {}, rope: ropeView(length, rope, { good: [...new Set(rope)] }), bag: bagView(distances, rope) }
          : { at: 'none', say: 'Every place for the second knot has failed. Return an empty list.', vars: {}, rope: ropeView(length, [0]), bag: bagView(distances, [0]) }
        return found ? rope : []
      },
      code: {
        python: `
from collections import Counter


def places_of_knots(knots, distances):
    bag = Counter(distances)
    values = sorted(bag)
    rope = [0]                                            #@ begin

    def put(place):
        for i, other in enumerate(rope):
            gap = place - other
            if bag[gap] == 0:
                for before in rope[:i]:
                    bag[place - before] += 1
                return False
            bag[gap] -= 1
        rope.append(place)                                #@ put
        return True

    def take_off():
        place = rope.pop()                                #@ back
        for other in rope:
            bag[place - other] += 1                       #@ back

    def search(first):
        if len(rope) == knots:
            return True
        for i in range(first, len(values)):
            if put(values[i]):
                if search(i):
                    return True
                take_off()
        return False

    if search(0):
        return rope                                       #@ end
    return []                                             #@ none
`,
        js: `
function placesOfKnots(knots, distances) {
  const bag = new Map();
  for (const d of distances) bag.set(d, (bag.get(d) || 0) + 1);
  const values = [...bag.keys()].sort((a, b) => a - b);
  const rope = [0];                                       //@ begin
  const change = (gap, by) => bag.set(gap, bag.get(gap) + by);

  function put(place) {
    for (let i = 0; i < rope.length; i++) {
      const gap = place - rope[i];
      if (!bag.get(gap)) {
        while (i-- > 0) change(place - rope[i], 1);
        return false;
      }
      change(gap, -1);
    }
    rope.push(place);                                     //@ put
    return true;
  }

  function takeOff() {
    const place = rope.pop();                             //@ back
    for (const other of rope) change(place - other, 1);   //@ back
  }

  function search(first) {
    if (rope.length === knots) return true;
    for (let i = first; i < values.length; i++) {
      if (!put(values[i])) continue;
      if (search(i)) return true;
      takeOff();
    }
    return false;
  }

  if (!search(0)) return [];                              //@ none
  return rope;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<Integer, Integer> bag;
  static int[] values, rope;
  static int size;

  static boolean put(int place) {
    for (int i = 0; i < size; i++) {
      int gap = place - rope[i];
      if (bag.getOrDefault(gap, 0) == 0) {
        while (i-- > 0) bag.merge(place - rope[i], 1, Integer::sum);
        return false;
      }
      bag.merge(gap, -1, Integer::sum);
    }
    rope[size++] = place;                                 //@ put
    return true;
  }

  static void takeOff() {
    int place = rope[--size];                             //@ back
    for (int i = 0; i < size; i++) bag.merge(place - rope[i], 1, Integer::sum);   //@ back
  }

  static boolean search(int first) {
    if (size == rope.length) return true;
    for (int i = first; i < values.length; i++) {
      if (!put(values[i])) continue;
      if (search(i)) return true;
      takeOff();
    }
    return false;
  }

  static int[] placesOfKnots(int knots, int[] distances) {
    bag = new HashMap<>();
    for (int d : distances) bag.merge(d, 1, Integer::sum);
    values = bag.keySet().stream().sorted().mapToInt(d -> d).toArray();
    rope = new int[knots];
    size = 1;                                             //@ begin
    if (!search(0)) return new int[0];                    //@ none
    return rope;                                          //@ end
  }
}
`,
        cpp: `
#include <map>
#include <unordered_map>
#include <vector>
using namespace std;

unordered_map<int, int> bag;
vector<int> values, rope;
int knots_;

bool put(int place) {
  for (int i = 0; i < (int)rope.size(); i++) {
    auto note = bag.find(place - rope[i]);
    if (note == bag.end() || note->second == 0) {
      while (i-- > 0) bag[place - rope[i]]++;
      return false;
    }
    note->second--;
  }
  rope.push_back(place);                                  //@ put
  return true;
}

void takeOff() {
  int place = rope.back();                                //@ back
  rope.pop_back();
  for (int other : rope) bag[place - other]++;            //@ back
}

bool search(int first) {
  if ((int)rope.size() == knots_) return true;
  for (int i = first; i < (int)values.size(); i++) {
    if (!put(values[i])) continue;
    if (search(i)) return true;
    takeOff();
  }
  return false;
}

vector<int> placesOfKnots(int knots, const vector<int>& distances) {
  map<int, int> sorted;
  for (int d : distances) sorted[d]++;
  bag = unordered_map<int, int>(sorted.begin(), sorted.end());
  values.clear();
  for (auto& [d, many] : sorted) values.push_back(d);
  knots_ = knots;
  rope = {0};                                             //@ begin
  if (!search(0)) return {};                              //@ none
  return rope;                                            //@ end
}
`,
      },
    },
    {
      id: 'two-places',
      name: 'The largest distance leaves two places',
      time: 'O(2ⁿ · n)', space: 'O(n + d)',
      cost: 'For n knots and d different distances. Mostly one of the two places fails at once, and it stays near n · n. But if the rope looks nearly the same from both ends and the fault lies in the middle, all 2 to the power of 29 orders of 29 pairs are tried.',
      idea: [
        'Begin from the outside. The largest distance of all lies between the two ends, so one knot is at 0 and one at that length. Take this note out of the bag.',
        'Now look at the largest note that is left. Whichever knot it belongs to, the far end of it must be one of the two ends, because every other knot is nearer. So this knot lies exactly so far from the left end, or exactly so far from the right end. Two places, and no others.',
        'Try the left one first. Look for the distances to all knots that are on the rope already. If one is not in the bag, the place is wrong. Otherwise take them all out and go on with the largest one that is left. When both places fail, the mistake was made earlier: take the last knot off and put its distances back.',
      ],
      right: 'The knot of the largest note is at one of the two places, so a rope that fits is never lost. As for the order: with far as the largest note that is left, all knots that are missing lie between length - far and far. So a rope with a knot at the left place has a smaller number there than any rope without one, and it comes first in the dictionary. That holds at every step, so the first rope found is the right answer.',
      use: 'When the measured distances are long and hardly ever equal. Then nearly every wrong place shows at once.',
      views: { rope: ROPE, bag: BAG },
      steps: twoPlaces(false),
      code: codeOf(false),
    },
    {
      id: 'no-rope-twice',
      name: 'Two places, and no rope looked at twice',
      time: 'O(2ⁿ · n)', space: 'O(n + d)',
      cost: 'For n knots and d different distances. Ropes exist that still take very long, but the nearly even ones are gone: 29 pairs with a fault in the middle need 87 calls instead of 2 to the power of 29. Most ropes stay near n · n steps.',
      idea: [
        'Think of a rope with a knot at 3 and one at 11, and 14 long. The note 11 is there twice, and the two knots can be put up in two orders: first 3, then 11, or the other way round. After both steps the rope is the same, and so is the bag. With ten such pairs the same rope comes up in 1,024 ways. If it leads nowhere, it does so 1,024 times.',
        'So use what is known. When the left place of a note has failed, all ropes with a knot there have been looked at, given the knots so far. When the right place is tried afterwards, a knot at the left place is no longer allowed. That only matters as long as the same note is the largest: any later place lies further inside.',
        'In the code this is a single number. Whoever goes to the right passes on the note whose left place is done. If the next largest note is the same one, its left place is skipped.',
      ],
      right: 'What is skipped are ropes that have a knot at the left place. All of them were searched just before, in the branch that began with this very knot, and none of them worked. So nothing is lost. And nothing comes twice any more: of two branches that part at a note, the left one always has a knot at the left place, and the right one never gets one there.',
      use: 'Always here. The same idea helps in every search where several choices can be made in any order: after a choice has failed, forbid it for its neighbours.',
      views: { rope: ROPE, bag: BAG },
      steps: twoPlaces(true),
      code: codeOf(true),
    },
  ],
  wrong: [
    ...[
      ['Starts with the right side', { turn: true }],
      ['Never goes back', { greedy: true }],
      ['Does not count the notes', { set: true }],
      ['Checks only the two ends', { ends: true }],
      ['Allows each place only once', { once: true }],
      ['Loses notes on the way back', { lose: true }],
    ].map(([name, { turn, greedy, set, ends, once, lose }]) => ({
      name,
      js: `
function placesOfKnots(knots, distances) {
  if (knots === 1) return [0];
  const bag = new Map();
  for (const d of distances) bag.set(d, (bag.get(d) || 0) + 1);
  const values = [...bag.keys()].sort((a, b) => a - b);
  const length = values[values.length - 1];
  const rope = [0];
${ends ? `  const gaps = (place) => rope.length < 2 ? [length] : [place, length - place];
` : `  const gaps = (place) => rope.map((other) => Math.abs(place - other));
`}  function put(place) {
${once ? '    if (rope.includes(place)) return false;\n' : ''}    const taken = [];
    for (const gap of gaps(place)) {
      if (!bag.${set ? 'has' : 'get'}(gap)) {
${lose ? '' : '        for (const t of taken) bag.set(t, bag.get(t) + 1);\n'}        return false;
      }
      bag.set(gap, bag.get(gap) - 1);
      taken.push(gap);
    }
    rope.push(place);
    return true;
  }
  function takeOff() {
    const place = rope.pop();
    for (const gap of gaps(place)) bag.set(gap, bag.get(gap) + 1);
  }
  function search(top, tried) {
    if (rope.length === knots) return true;
    while (top > 0 && ${set ? '!(bag.get(values[top]) > 0)' : 'bag.get(values[top]) === 0'}) top--;
    const far = values[top];
    for (const place of ${turn ? '[far, length - far]' : '[length - far, far]'}) {
      const first = place === ${turn ? 'far' : 'length - far'};
      if ((first ? far === tried : far === length - far) || !put(place)) continue;
      if (search(top, first ? -1 : far)) return true;
${greedy ? '      return false;' : '      takeOff();'}
    }
    return false;
  }
  put(length);
  return search(values.length - 1, -1) ? rope.sort((a, b) => a - b) : [];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Beginning with the other side', text: 'Turned round, every rope fits as well. Both are ropes with the right distances, but only one comes first in the dictionary. The side nearer to 0 has to be tried first, at every knot.', wrong: 'Starts with the right side', shows: { knots: 3, distances: [8, 2, 6] } },
    { title: 'Deciding for a side once and for all', text: 'A wrong place can look right for a long time, because its distances happen to be in the bag. The fault shows when other knots need them. Then the decision has to be taken back.', wrong: 'Never goes back', shows: { knots: 5, distances: [8, 1, 3, 14, 5, 7, 2, 9, 7, 6] } },
    { title: 'Asking only whether a note is there', text: 'The same distance can be needed five times and be there only twice. Count how many notes carry each number, and take one away whenever it is used.', wrong: 'Does not count the notes', shows: { knots: 4, distances: [3, 6, 9, 6, 3, 6] } },
    { title: 'Putting back too little', text: 'If the third distance is missing, the first two have been taken out already. They must go back into the bag before the next place is tried, or they are gone for good.', wrong: 'Loses notes on the way back', shows: { knots: 4, distances: [1, 3, 10, 7, 9, 6] } },
  ],
  questions: [
    { q: 'Why can the largest note not lie between two inner knots?', a: 'If a knot is not on the rope yet, both its distances to the ends are still in the bag. All other knots lie between the ends, so one of these two is at least as large as its distance to any of them. So the largest note that is left always reaches to an end.' },
    { q: 'Does it help to begin with the smallest note?', a: 'No. The smallest distance lies between some two neighbours, and there may be 59 pairs of neighbours. The largest note is the one that says most about its place.' },
    { q: 'Can two different ropes have the same notes?', a: 'Yes, and not only a rope and the same one turned round. For example 0, 1, 4, 10, 12, 17 and 0, 1, 8, 11, 13, 17 have the same 15 distances.' },
    { q: 'Is there a way that is always quick?', a: 'Nobody knows one that is quick for every number of knots and every length. Ropes have been built on which this search takes exponential time. With short whole numbers there is another way, through the factors of a polynomial.' },
    { q: 'Could I remember the ropes that failed instead?', a: 'Yes. Keep the sets of places that led nowhere, and stop when one comes up again. It saves the same work, but the sets need memory, and the single number does it for free.' },
  ],
  related: ['numbers-from-the-sums-of-all-selections', 'split-into-k-equal-groups', 'selections-that-can-be-halved', 'times-that-respect-all-distances'],
}
