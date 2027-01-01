const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const swapsOf = (n) => (n === 1 ? '1 swap' : `${n} swaps`)
// The coats that come an odd number of times
const lonelyOf = (row) => [...new Set(row)].filter((c) => row.split(c).length % 2 === 0)
// The partners: first with last, second with second to last. Sorted by the one on the left.
const couplesOf = (row) => {
  const arcs = []
  for (const c of new Set(row)) {
    const spots = range(0, row.length).filter((i) => row[i] === c)
    for (let a = 0, b = spots.length - 1; a < b; a++, b--) arcs.push([spots[a], spots[b]])
  }
  return arcs.sort((x, y) => x[0] - y[0])
}
// The place of the coat that has no partner: the middle one of its colour
const placeAlone = (row, c) => { const spots = range(0, row.length).filter((i) => row[i] === c); return spots[spots.length >> 1] }
const arcsSaid = (n) => (n === 1 ? '1 arc' : `${n} arcs`)

export default {
  rank: 5008,
  title: 'Fewest neighbour swaps to a palindrome',
  also: ['minimum adjacent swaps to make a palindrome', 'minimum moves to make a palindrome', 'bubble a word into a palindrome'],
  level: 'hard',
  sections: ['two-pointers', 'greedy'],
  parts: { strings: 'rearrange-letters', 'two-pointers': 'from-both-ends' },
  tags: ['greedy', 'two pointers', 'fenwick tree'],
  topics: ['fenwick-trees', 'arrays'],
  about: 'People in coloured coats stand in a row and only neighbours may swap. Find the fewest swaps to a row that mirrors itself.',

  task: [
    'A brass band lines up for a photo. Each small letter of `row` is the colour of one coat. The photo should look the same from the left and from the right, so the colours have to form a palindrome.',
    'In one swap two people who stand side by side change places. Return the fewest swaps that are needed. If the coats cannot form such a row in any order, return -1. A row that mirrors itself already needs 0 swaps.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: { row: { type: 'string', label: 'Colours of the coats', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { row: 'rgrrbrb' }, out: 5, why: 'Five swaps lead to “rrbgbrr”. Green is there only once, so it has to end up in the middle. But whoever walks it there first needs more.' },
    { in: { row: 'byybgg' }, out: 4, why: 'Blue and yellow mirror each other already. One green coat walks past all four of them to the front: “gbyybg”.' },
    { in: { row: 'rggb' }, out: -1, why: 'Red and blue come only once each. Just one coat can stand in the middle, so the other one has nobody opposite.' },
  ],
  limits: [
    { is: '1 to 200,000 people', so: 'The answer can be more than 9 billion. So swaps cannot be carried out one by one, and the number does not fit into 32 bits.' },
    { is: 'Small letters from a to z', so: 'With 26 colours each one can come thousands of times.' },
  ],
  hints: [
    'Two people with the same colour never have to change places with each other. So who stands opposite the first red coat in the end?',
    'The partners are fixed with that. Look at only two couples: what does it cost if one stands inside the other, if they cross, or if they stand side by side?',
    'Give each person the place they should have in the photo. Then the fewest swaps are the pairs of people who stand in the wrong order, and these can be counted without looking at each pair.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'row' } },
    *steps({ row }) {
      const n = row.length, draw = (say, cells, ids, tone = {}) => ({ say, row: { cells, ids, tone } }), first = range(0, n)
      yield draw('Seven people stand in a row, in red, green and blue coats.', row, first)
      yield draw('From the left it begins r, g, from the right b, r. The photo would not look the same from both sides.', row, first, { bad: [0, 1, 5, 6] })
      yield draw('Two people side by side may change places. That is one swap.', 'grrrbrb', [1, 0, 2, 3, 4, 5, 6], { now: [0, 1] })
      yield draw('Two people who do not stand side by side may not.', row, first, { bad: [0, 4] })
      yield draw('This row mirrors itself. It can be reached with 5 swaps and not with fewer, so the answer is 5.', 'rrbgbrr', [0, 2, 4, 1, 6, 3, 5], { good: first })
    },
  },
  hidden: [
    { name: 'One person', in: { row: 'k' }, breaks: 'Looking for a partner for everybody. One coat alone is a finished row.' },
    { name: 'Two different coats', in: { row: 'xy' }, breaks: 'Giving a number when there is no such row. Neither coat has a partner, and two people leave no middle.', catches: ['Does not look whether it can work'] },
    { name: 'The lonely coat stands in front', in: { row: 'wrrbb' }, breaks: 'Walking the white coat to the middle first. It passes both red ones, and one of them has to come back: 6 swaps, not 4.', catches: ['Walks the lonely coat to the middle first', 'Leaves out the way of the lonely coat'] },
    { name: 'The lonely coat is third', in: { row: 'aaxbbcc' }, breaks: 'The same mistake, not at the very front. Walking the x to the middle at once leads to 11 swaps, and 9 are enough.', catches: ['Walks the lonely coat to the middle first'] },
    { name: 'Finished before it begins', in: { row: 'rbrbr' }, breaks: 'Taking the nearest coat of the same colour as the partner. Then the first two red ones are pulled apart without need.', catches: ['Takes the nearest partner, not the last one'] },
    { name: 'Everybody in the same coat', in: { row: 'zzzzzz' }, breaks: 'Counting swaps between equal coats. Nobody has to move here.' },
    { name: 'Three colours, side by side', in: { row: 'aabbcc' }, breaks: 'Distances measured in the first row. Everybody who walks moves others along, and the sum comes out as 10, not 6.', catches: ['Measures in the row as it was at first', 'Counts opposite coats that differ'] },
    { name: 'Three lonely coats, odd length', in: { row: 'abcdd' }, breaks: 'Allowing any number of lonely coats as soon as the length is odd. The middle has room for one of the three.', catches: ['Does not look whether it can work'] },
    { name: 'Mirrored already, ten colours', in: { row: 'jihgfedcbaabcdefghij' }, breaks: 'Sorting or moving somebody without need. Every couple stands inside the one before.' },
    { name: 'Largest odd size, the lonely one first', size: 199999, make: (r, n) => { const half = r.word((n - 1) >> 1, 'bcdefghij'); return { row: `a${half}${[...half].reverse().join('')}`.slice(0, 2 * half.length + 1) } }, want: ({ row }) => (row.length - 1) / 2, breaks: 'Searching the whole row in every round for the partner of the one coat that has none.', catches: ['move-by-move', 'every-two-couples'] },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ row: 'q'.repeat(n) }), want: () => 0, breaks: 'Comparing 100,000 couples with each other, 5 billion times, only to find that nobody has to move.', catches: ['every-two-couples'] },
    { name: 'Largest size, two blocks', size: 200000, make: (r, n) => ({ row: 'a'.repeat(2 * (n >> 2)) + 'b'.repeat(n - 2 * (n >> 2)) }), want: ({ row }) => { const a = row.lastIndexOf('a') + 1, b = row.length - a; return 2 * (a / 2) * (b >> 1) + (b % 2 ? a / 2 : 0) }, breaks: 'Carrying out the swaps one by one. There are 5 billion of them, which is also more than 32 bits hold.', catches: ['move-by-move', 'every-two-couples', 'Counts in 32 bits'] },
    { name: 'Largest size, sorted by colour', size: 200000, make: 'worst', want: ({ row }) => { const halves = [...new Set(row)].map((c) => (row.lastIndexOf(c) - row.indexOf(c) + 1) >> 1), all = halves.reduce((s, x) => s + x, 0); return all * all - halves.reduce((s, x) => s + x * x, 0) + (row.length % 2 ? all - halves.at(-1) : 0) }, breaks: 'The most swaps there can be, over 9.6 billion. Nearly every couple stands beside nearly every other one.', catches: ['move-by-move', 'every-two-couples', 'Counts in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing every two couples, 5 billion times, although fewer than 70 million swaps are needed. Python cannot even carry out those in time.', catches: ['every-two-couples', 'move-by-move: python', 'Counts opposite coats that differ'] },
  ],
  // Mostly rows that can work: couples and at most one lonely coat, shuffled.
  random(r, n = r.int(1, 9)) {
    if (n < 10 && r.chance(0.12)) return { row: r.word(n, 'abc') }
    const half = r.word(n >> 1, n > 9 ? 'abcdefghijklmnopqrstuvwxyz' : r.pick(['ab', 'abc', 'abcd']))
    return { row: r.shuffle([...half, ...half, ...(n % 2 ? r.pick(['a', 'b', 'x']) : '')]).join('') }
  },
  // All of one colour side by side, so that the couples stand beside each other.
  worst(n) {
    const half = n >> 1
    return { row: Array.from({ length: half }, (_, i) => String.fromCharCode(97 + Math.floor((i * 26) / half)).repeat(2)).join('') + (n % 2 ? 'z' : '') }
  },

  approaches: [
    {
      id: 'move-by-move',
      name: 'Walk the partners to the ends',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each place from outside in, the partner is searched and then walked outwards. Both can take n steps, and every single swap is carried out. The copy of the row takes n places.',
      idea: [
        'Look at the two ends. Who can stand opposite the first person? Somebody in the same colour, and the last one of them has the shortest way to the right end. Walk that one there, swap by swap.',
        'Now both ends are done for good. Go on with the row between them.',
        'If the first person has no partner left, this is the coat for the middle. Do not walk it there at once. Let only the next person pass, and go on.',
      ],
      right: 'Equal coats never pass each other in a shortest way, so the first and the last of a colour are partners in every good plan. Somebody has to stand at the outer places, and putting the partners of the first person there costs no more than any other choice: for any two couples, it is never cheaper to put the one outside that begins later. And the lonely coat only changes places with people who have to get past it anyway.',
      use: 'For short rows, or when the swaps themselves are wanted, one after the other.',
      views: { people: { type: 'row', label: 'people' } },
      *steps({ row }) {
        const people = [...row], ids = people.map((_, i) => i), lonely = lonelyOf(row)
        let left = 0, right = row.length - 1, swaps = 0
        const show = (tone = {}) => ({ cells: people, ids, at: left < right ? { left, right } : {}, tone: { kept: [...range(0, left), ...range(right + 1, row.length)], ...tone } })
        const swap = (i) => { [people[i], people[i + 1]] = [people[i + 1], people[i]]; [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]]; swaps++ }
        if (lonely.length > 1) {
          yield { at: 'check', say: `${listed(lonely)} come an odd number of times. Each of them has one coat without a partner.`, people: { cells: people, ids, tone: { bad: range(0, row.length).filter((i) => lonely.includes(row[i])) } } }
          yield { at: 'stuck', say: 'Only one coat can stand in the middle. No order works, so the answer is -1.' }
          return -1
        }
        yield { at: 'check', say: lonely.length ? `Only ${lonely[0]} comes an odd number of times. One coat may stand in the middle, so it can work.` : 'Every colour comes an even number of times, so everybody has a partner.', vars: { swaps }, people: show() }
        while (left < right) {
          const coat = people[left]
          let partner = right
          while (people[partner] !== coat) partner--
          if (partner === left) {
            swap(left)
            yield { at: ['find', 'search', 'alone'], say: `This ${coat} has no partner left, so it belongs in the middle. For now it only lets the ${people[left]} beside it pass.`, vars: { swaps }, people: show({ now: [left + 1], pair: [left] }) }
            continue
          }
          if (partner === right) yield { at: ['find', 'done'], say: `${coat} stands at both ends already. These two are done.`, vars: { swaps }, people: show({ good: [left, right] }) }
          else {
            yield { at: ['find', 'search'], say: `Who can stand opposite this ${coat}? The last ${coat} has the shortest way: ${right - partner} ${right - partner === 1 ? 'place' : 'places'}.`, vars: { swaps }, people: show({ now: [left], pair: [partner] }) }
            const way = right - partner
            for (; partner < right; partner++) swap(partner)
            yield { at: ['walk', 'done'], say: `It walks to the end with ${swapsOf(way)}. Both ends are done, ${swapsOf(swaps)} so far.`, vars: { swaps }, people: show({ good: [left, right] }) }
          }
          left++; right--
        }
        yield { at: 'end', say: `The row mirrors itself after ${swapsOf(swaps)}.`, vars: { swaps }, people: { cells: people, ids, tone: { good: range(0, row.length) } } }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(row):
    if sum(row.count(coat) % 2 for coat in set(row)) > 1:    #@ check
        return -1                                            #@ stuck
    people, swaps = list(row), 0
    left, right = 0, len(row) - 1
    while left < right:
        partner = right                                      #@ find
        while people[partner] != people[left]:               #@ find
            partner -= 1                                     #@ search
        if partner == left:
            people[left], people[left + 1] = people[left + 1], people[left]   #@ alone
            swaps += 1                                       #@ alone
            continue
        while partner < right:                               #@ walk
            people[partner], people[partner + 1] = people[partner + 1], people[partner]   #@ walk
            partner += 1                                     #@ walk
            swaps += 1                                       #@ walk
        left += 1                                            #@ done
        right -= 1                                           #@ done
    return swaps                                             #@ end
`,
        js: `
function fewestSwaps(row) {
  const counts = new Array(26).fill(0), people = [...row];
  for (const coat of row) counts[coat.charCodeAt(0) - 97]++;
  if (counts.filter((count) => count % 2).length > 1) {      //@ check
    return -1;                                               //@ stuck
  }
  let left = 0, right = row.length - 1, swaps = 0;
  while (left < right) {
    let partner = right;                                     //@ find
    while (people[partner] !== people[left]) {               //@ find
      partner--;                                             //@ search
    }
    if (partner === left) {
      [people[left], people[left + 1]] = [people[left + 1], people[left]];   //@ alone
      swaps++;                                               //@ alone
      continue;
    }
    while (partner < right) {                                //@ walk
      people[partner] = people[partner + 1];                 //@ walk
      people[partner + 1] = people[left];                    //@ walk
      partner++;                                             //@ walk
      swaps++;                                               //@ walk
    }
    left++;                                                  //@ done
    right--;                                                 //@ done
  }
  return swaps;                                              //@ end
}
`,
        java: `
class Solution {
  static void swap(char[] people, int i) {
    char coat = people[i];
    people[i] = people[i + 1];
    people[i + 1] = coat;
  }

  static long fewestSwaps(String row) {
    char[] people = row.toCharArray();
    int[] counts = new int[26];
    for (char coat : people) counts[coat - 'a']++;
    int odd = 0;
    for (int count : counts) odd += count % 2;               //@ check
    if (odd > 1) return -1;                                  //@ stuck
    int left = 0, right = people.length - 1;
    long swaps = 0;
    while (left < right) {
      int partner = right;                                   //@ find
      while (people[partner] != people[left]) {              //@ find
        partner--;                                           //@ search
      }
      if (partner == left) {
        swap(people, left);                                  //@ alone
        swaps++;                                             //@ alone
        continue;
      }
      while (partner < right) {                              //@ walk
        swap(people, partner);                               //@ walk
        partner++;                                           //@ walk
        swaps++;                                             //@ walk
      }
      left++;                                                //@ done
      right--;                                               //@ done
    }
    return swaps;                                            //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

long long fewestSwaps(const string& row) {
  string people = row;
  vector<int> counts(26, 0);
  for (char coat : row) counts[coat - 'a']++;
  int odd = 0;
  for (int count : counts) odd += count % 2;                 //@ check
  if (odd > 1) return -1;                                    //@ stuck
  int left = 0, right = (int)row.size() - 1;
  long long swaps = 0;
  while (left < right) {
    int partner = right;                                     //@ find
    while (people[partner] != people[left]) {                //@ find
      partner--;                                             //@ search
    }
    if (partner == left) {
      swap(people[left], people[left + 1]);                  //@ alone
      swaps++;                                               //@ alone
      continue;
    }
    while (partner < right) {                                //@ walk
      swap(people[partner], people[partner + 1]);            //@ walk
      partner++;                                             //@ walk
      swaps++;                                               //@ walk
    }
    left++;                                                  //@ done
    right--;                                                 //@ done
  }
  return swaps;                                              //@ end
}
`,
      },
    },
    {
      id: 'every-two-couples',
      name: 'Compare every two couples',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / 2 couples make about n² / 8 pairs of couples, and each pair is looked at once. At 200,000 people that is 5 billion. No swap is carried out.',
      idea: [
        'The partners are known from the start: the first and the last of a colour, the second and the second to last, and so on. Draw an arc from one partner to the other.',
        'In the finished photo all arcs lie inside each other. So take any two arcs and ask what is missing. One lies inside the other: 0 swaps. They cross: 1 swap. They stand side by side: 2 swaps, because one person has to pass both ends of the other arc.',
        'The lonely coat has to lie under every arc. Each arc that it is not under costs 1 more.',
      ],
      right: 'One swap changes the order of two neighbours only. So it concerns two arcs, or one arc and the lonely coat, and brings them one step closer at best. The sum is therefore a number no plan can beat. It can also be reached: put the arc that begins first outside, then the next one. Then any two arcs pass exactly the 0, 1 or 2 ends that were counted for them.',
      use: 'For up to a few thousand people. Above all it shows why the answer does not depend on the order of the work.',
      views: { row: { type: 'row', label: 'row' }, arcs: { type: 'intervals', label: 'from partner to partner' } },
      *steps({ row }) {
        const arcs = couplesOf(row), lonely = lonelyOf(row), alone = lonely.length === 1 ? placeAlone(row, lonely[0]) : -1, bars = arcs.map(([a, b]) => [a, b, row[a]])
        if (lonely.length > 1) {
          yield { at: ['arcs', 'single'], say: `Connect first with last of each colour. ${listed(lonely)} each leave one coat over.`, row: { cells: row, tone: { bad: lonely.map((c) => placeAlone(row, c)) } }, arcs: { bars } }
          yield { at: 'stuck', say: 'Only one coat may stand in the middle, so the answer is -1.' }
          return -1
        }
        let swaps = 0
        yield { at: alone >= 0 ? ['arcs', 'single'] : 'arcs', say: `Connect the first with the last of each colour, then the second with the second to last.${alone >= 0 ? ` ${row[alone]} at place ${alone} stays alone.` : ''}`, vars: { swaps }, row: { cells: row, tone: alone >= 0 ? { now: [alone] } : {} }, arcs: { bars } }
        for (const [i, [left, right]] of arcs.entries()) {
          const beside = range(0, i).filter((j) => left > arcs[j][1]), cross = range(0, i).filter((j) => left < arcs[j][1] && right > arcs[j][1]), inside = range(0, i).filter((j) => right < arcs[j][1])
          const out = alone >= 0 && !(left < alone && alone < right)
          swaps += 2 * beside.length + cross.length + (out ? 1 : 0)
          const parts = [inside.length && `lies inside ${arcsSaid(inside.length)}`, cross.length && `crosses ${arcsSaid(cross.length)} (${swapsOf(cross.length)})`, beside.length && `stands beside ${arcsSaid(beside.length)} (${swapsOf(2 * beside.length)})`].filter(Boolean)
          yield {
            at: [...(i ? ['compare'] : []), ...(beside.length ? ['beside'] : []), ...(cross.length ? ['cross'] : []), ...(alone >= 0 ? ['lonely'] : []), ...(out ? ['missed'] : [])],
            say: `Arc ${row[left]}, ${left} to ${right}${i ? `, ${listed(parts)}` : ', is the first one'}.${alone >= 0 ? (out ? ` ${row[alone]} does not stand under it (1 swap).` : ` ${row[alone]} stands under it.`) : ''} Together ${swaps}.`,
            vars: { left, right, swaps }, row: { cells: row, tone: { now: [left, right], ...(out ? { bad: [alone] } : alone >= 0 ? { good: [alone] } : {}) } },
            arcs: { bars, tone: { now: [i], good: inside, pair: cross, bad: beside, gone: range(i + 1, arcs.length) } },
          }
        }
        yield { at: 'end', say: `Every two arcs are compared. It takes ${swapsOf(swaps)}, in whatever order they are made.`, vars: { swaps }, row: { cells: row }, arcs: { bars } }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(row):
    arcs, alone = [], -1
    for coat in set(row):
        spots = [i for i in range(len(row)) if row[i] == coat]
        half = len(spots) // 2
        for k in range(half):                                #@ arcs
            arcs.append((spots[k], spots[-1 - k]))           #@ arcs
        if len(spots) % 2:
            if alone >= 0:
                return -1                                    #@ stuck
            alone = spots[half]                              #@ single
    arcs.sort()                                              #@ arcs
    swaps = 0
    for i, (left, right) in enumerate(arcs):
        for j in range(i):                                   #@ compare
            end = arcs[j][1]                                 #@ compare
            if left > end:                                   #@ compare
                swaps += 2                                   #@ beside
            elif right > end:
                swaps += 1                                   #@ cross
        if alone >= 0 and not left < alone < right:          #@ lonely
            swaps += 1                                       #@ missed
    return swaps                                             #@ end
`,
        js: `
function fewestSwaps(row) {
  const places = new Map(), arcs = [];
  for (let i = 0; i < row.length; i++) {
    if (!places.has(row[i])) places.set(row[i], []);
    places.get(row[i]).push(i);
  }
  let alone = -1, swaps = 0;
  for (const spots of places.values()) {
    const half = spots.length >> 1;
    for (let k = 0; k < half; k++) {                         //@ arcs
      arcs.push([spots[k], spots[spots.length - 1 - k]]);    //@ arcs
    }
    if (spots.length % 2) {
      if (alone >= 0) return -1;                             //@ stuck
      alone = spots[half];                                   //@ single
    }
  }
  arcs.sort((a, b) => a[0] - b[0]);                          //@ arcs
  for (let i = 0; i < arcs.length; i++) {
    const [left, right] = arcs[i];
    for (let j = 0; j < i; j++) {                            //@ compare
      const end = arcs[j][1];                                //@ compare
      if (left > end) {                                      //@ compare
        swaps += 2;                                          //@ beside
      } else if (right > end) {
        swaps += 1;                                          //@ cross
      }
    }
    if (alone >= 0 && !(left < alone && alone < right)) {    //@ lonely
      swaps += 1;                                            //@ missed
    }
  }
  return swaps;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestSwaps(String row) {
    List<List<Integer>> places = new ArrayList<>();
    for (int c = 0; c < 26; c++) places.add(new ArrayList<>());
    for (int i = 0; i < row.length(); i++) places.get(row.charAt(i) - 'a').add(i);
    List<int[]> arcs = new ArrayList<>();
    int alone = -1;
    for (List<Integer> spots : places) {
      int half = spots.size() / 2;
      for (int k = 0; k < half; k++) {                       //@ arcs
        arcs.add(new int[] {spots.get(k), spots.get(spots.size() - 1 - k)});   //@ arcs
      }
      if (spots.size() % 2 == 1) {
        if (alone >= 0) return -1;                           //@ stuck
        alone = spots.get(half);                             //@ single
      }
    }
    arcs.sort((a, b) -> a[0] - b[0]);                        //@ arcs
    long swaps = 0;
    for (int i = 0; i < arcs.size(); i++) {
      int left = arcs.get(i)[0], right = arcs.get(i)[1];
      for (int j = 0; j < i; j++) {                          //@ compare
        int end = arcs.get(j)[1];                            //@ compare
        if (left > end) {                                    //@ compare
          swaps += 2;                                        //@ beside
        } else if (right > end) {
          swaps += 1;                                        //@ cross
        }
      }
      if (alone >= 0 && !(left < alone && alone < right)) {  //@ lonely
        swaps += 1;                                          //@ missed
      }
    }
    return swaps;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

long long fewestSwaps(const string& row) {
  vector<vector<int>> places(26);
  for (int i = 0; i < (int)row.size(); i++) places[row[i] - 'a'].push_back(i);
  vector<pair<int, int>> arcs;
  int alone = -1;
  for (const auto& spots : places) {
    int size = spots.size(), half = size / 2;
    for (int k = 0; k < half; k++) {                         //@ arcs
      arcs.push_back({spots[k], spots[size - 1 - k]});       //@ arcs
    }
    if (size % 2) {
      if (alone >= 0) return -1;                             //@ stuck
      alone = spots[half];                                   //@ single
    }
  }
  sort(arcs.begin(), arcs.end());                            //@ arcs
  long long swaps = 0;
  for (size_t i = 0; i < arcs.size(); i++) {
    int left = arcs[i].first, right = arcs[i].second;
    for (size_t j = 0; j < i; j++) {                         //@ compare
      int end = arcs[j].second;                              //@ compare
      if (left > end) {                                      //@ compare
        swaps += 2;                                          //@ beside
      } else if (right > end) {
        swaps += 1;                                          //@ cross
      }
    }
    if (alone >= 0 && !(left < alone && alone < right)) {    //@ lonely
      swaps += 1;                                            //@ missed
    }
  }
  return swaps;                                              //@ end
}
`,
      },
    },
    {
      id: 'goal-places',
      name: 'Give goals, count the wrong order',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The goals take one walk. For each person a Fenwick tree answers in about log n steps how many goals up to theirs have come already. At 200,000 people that is at most 18 steps, twice.',
      idea: [
        'Go through the row and give out places in the photo, from outside in. Whoever has none yet takes the next free place on the left, and the last one in the same colour who has none gets the place opposite. The coat without a partner gets the middle.',
        'Now each person has a number, and the row has to be sorted by these numbers. The fewest swaps of neighbours that sort a row are the pairs who stand in the wrong order, the larger number in front of the smaller one.',
        'A Fenwick tree counts them during one walk: of all who have gone by, how many have a goal further right than this one? So many have to be passed.',
      ],
      right: 'Two people whose goals are in the wrong order must pass each other, and one swap settles one such pair at most. As long as a pair is wrong, two neighbours are wrong too, and swapping these settles exactly one. So the count is the right number for these goals. And no other goals are cheaper: equal coats keep their order, and of two couples the one that begins first goes outside, which costs them the 0, 1 or 2 passes they need in any case.',
      use: 'For long rows, and as the last step whenever the goal of each item is known.',
      views: { row: { type: 'row', label: 'row' }, goal: { type: 'row', label: 'place in the photo', index: false }, photo: { type: 'row', label: 'photo' } },
      *steps({ row }) {
        const n = row.length, goal = Array(n).fill(''), photo = Array(n).fill(''), last = {}, before = []
        ;[...row].forEach((c, i) => { before[i] = last[c]; last[c] = i })
        let left = 0, lonely = false
        yield { at: 'last', say: 'Remember for each colour where its last coat stands. From there a link leads to the one before.', row: { cells: row, tone: { pair: Object.values(last) } }, goal: { cells: goal }, photo: { cells: photo } }
        for (let i = 0; i < n; i++) {
          if (goal[i] !== '') continue
          const coat = row[i], partner = last[coat]
          last[coat] = before[partner]
          if (partner > i) {
            goal[i] = left; goal[partner] = n - 1 - left; photo[left] = photo[n - 1 - left] = coat; left++
            yield { at: ['partner', 'pair'], say: `${coat} at place ${i}: the last ${coat} without a goal stands at ${partner}. The two get the places ${goal[i]} and ${goal[partner]}.`, vars: { left }, row: { cells: row, tone: { now: [i, partner], kept: range(0, n).filter((j) => j !== i && j !== partner && goal[j] !== '') } }, goal: { cells: goal, tone: { now: [i, partner] } }, photo: { cells: photo, tone: { now: [goal[i], goal[partner]] } } }
          } else if (lonely) {
            yield { at: ['partner', 'stuck'], say: `${coat} at place ${i} has no partner either, and the middle is taken. The answer is -1.`, vars: { left }, row: { cells: row, tone: { bad: [i] } }, photo: { cells: photo, tone: { bad: [n >> 1] } } }
            return -1
          } else {
            goal[i] = n >> 1; photo[n >> 1] = coat; lonely = true
            yield { at: ['partner', 'middle'], say: `${coat} at place ${i} has no partner left. It gets the place in the middle, ${n >> 1}.`, vars: { left }, row: { cells: row, tone: { now: [i], kept: range(0, n).filter((j) => j !== i && goal[j] !== '') } }, goal: { cells: goal, tone: { now: [i] } }, photo: { cells: photo, tone: { now: [n >> 1] } } }
          }
        }
        let swaps = 0, free = []
        const seen = (i, tone) => ({ row: { cells: row, tone: { kept: range(0, i), ...tone } }, goal: { cells: goal, tone: { kept: range(0, i), ...tone } }, photo: { cells: photo } })
        for (let i = 0; i < n; i++) {
          const wrong = range(0, i).filter((j) => goal[j] > goal[i])
          if (!wrong.length) free.push(i)
          if (free.length && (wrong.length || i === n - 1)) { yield { at: 'count', say: `Going to ${listed(free.map((j) => goal[j]))}: nobody in front has to go further right. Nothing to pass.`, vars: { swaps }, ...seen(free[0], { good: free }) }; free = [] }
          if (!wrong.length) continue
          swaps += wrong.length
          yield { at: 'count', say: `${row[i]} goes to ${goal[i]}. In front of it ${wrong.length === 1 ? 'stands' : 'stand'} ${listed(wrong.map((j) => goal[j]))}, who ${wrong.length === 1 ? 'goes' : 'go'} further right: ${swapsOf(wrong.length)}.`, vars: { swaps }, ...seen(i, { now: [i], bad: wrong }) }
        }
        yield { at: 'end', say: `Together that makes ${swapsOf(swaps)}, and nobody had to be moved to find out.`, vars: { swaps }, row: { cells: row }, goal: { cells: goal }, photo: { cells: photo, tone: { good: range(0, n) } } }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(row):
    n, coats = len(row), [ord(coat) - 97 for coat in row]
    last, before = [-1] * 26, [-1] * n                       #@ last
    for i, coat in enumerate(coats):                         #@ last
        before[i], last[coat] = last[coat], i                #@ last
    goal, left, lonely = [-1] * n, 0, False
    for i, coat in enumerate(coats):
        if goal[i] >= 0:
            continue
        partner = last[coat]                                 #@ partner
        last[coat] = before[partner]                         #@ partner
        if partner > i:
            goal[i], goal[partner] = left, n - 1 - left      #@ pair
            left += 1                                        #@ pair
        elif lonely:
            return -1                                        #@ stuck
        else:
            goal[i], lonely = n // 2, True                   #@ middle
    tree, swaps = [0] * (n + 1), 0
    for i, place in enumerate(goal):
        swaps += i                                           #@ count
        at = place + 1                                       #@ count
        while at > 0:                                        #@ count
            swaps -= tree[at]                                #@ count
            at -= at & -at                                   #@ count
        at = place + 1                                       #@ count
        while at <= n:                                       #@ count
            tree[at] += 1                                    #@ count
            at += at & -at                                   #@ count
    return swaps                                             #@ end
`,
        js: `
function fewestSwaps(row) {
  const n = row.length, coats = new Array(n);
  const last = new Array(26).fill(-1), before = new Array(n);   //@ last
  for (let i = 0; i < n; i++) {                              //@ last
    coats[i] = row.charCodeAt(i) - 97;
    before[i] = last[coats[i]];                              //@ last
    last[coats[i]] = i;                                      //@ last
  }
  const goal = new Array(n).fill(-1);
  let left = 0, lonely = false;
  for (let i = 0; i < n; i++) {
    if (goal[i] >= 0) continue;
    const partner = last[coats[i]];                          //@ partner
    last[coats[i]] = before[partner];                        //@ partner
    if (partner > i) {
      goal[i] = left;                                        //@ pair
      goal[partner] = n - 1 - left;                          //@ pair
      left++;                                                //@ pair
    } else if (lonely) {
      return -1;                                             //@ stuck
    } else {
      goal[i] = n >> 1;                                      //@ middle
      lonely = true;                                         //@ middle
    }
  }
  const tree = new Array(n + 1).fill(0);
  let swaps = 0;
  for (let i = 0; i < n; i++) {
    swaps += i;                                              //@ count
    for (let at = goal[i] + 1; at > 0; at -= at & -at) swaps -= tree[at];   //@ count
    for (let at = goal[i] + 1; at <= n; at += at & -at) tree[at]++;         //@ count
  }
  return swaps;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long fewestSwaps(String row) {
    int n = row.length();
    int[] last = new int[26], before = new int[n];           //@ last
    Arrays.fill(last, -1);                                   //@ last
    for (int i = 0; i < n; i++) {                            //@ last
      int coat = row.charAt(i) - 'a';
      before[i] = last[coat];                                //@ last
      last[coat] = i;                                        //@ last
    }
    int[] goal = new int[n];
    Arrays.fill(goal, -1);
    int left = 0;
    boolean lonely = false;
    for (int i = 0; i < n; i++) {
      if (goal[i] >= 0) continue;
      int coat = row.charAt(i) - 'a';
      int partner = last[coat];                              //@ partner
      last[coat] = before[partner];                          //@ partner
      if (partner > i) {
        goal[i] = left;                                      //@ pair
        goal[partner] = n - 1 - left;                        //@ pair
        left++;                                              //@ pair
      } else if (lonely) {
        return -1;                                           //@ stuck
      } else {
        goal[i] = n / 2;                                     //@ middle
        lonely = true;                                       //@ middle
      }
    }
    int[] tree = new int[n + 1];
    long swaps = 0;
    for (int i = 0; i < n; i++) {
      swaps += i;                                            //@ count
      for (int at = goal[i] + 1; at > 0; at -= at & -at) swaps -= tree[at];   //@ count
      for (int at = goal[i] + 1; at <= n; at += at & -at) tree[at]++;         //@ count
    }
    return swaps;                                            //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long fewestSwaps(const string& row) {
  int n = row.size();
  vector<int> last(26, -1), before(n);                       //@ last
  for (int i = 0; i < n; i++) {                              //@ last
    before[i] = last[row[i] - 'a'];                          //@ last
    last[row[i] - 'a'] = i;                                  //@ last
  }
  vector<int> goal(n, -1);
  int left = 0;
  bool lonely = false;
  for (int i = 0; i < n; i++) {
    if (goal[i] >= 0) continue;
    int partner = last[row[i] - 'a'];                        //@ partner
    last[row[i] - 'a'] = before[partner];                    //@ partner
    if (partner > i) {
      goal[i] = left;                                        //@ pair
      goal[partner] = n - 1 - left;                          //@ pair
      left++;                                                //@ pair
    } else if (lonely) {
      return -1;                                             //@ stuck
    } else {
      goal[i] = n / 2;                                       //@ middle
      lonely = true;                                         //@ middle
    }
  }
  vector<int> tree(n + 1, 0);
  long long swaps = 0;
  for (int i = 0; i < n; i++) {
    swaps += i;                                              //@ count
    for (int at = goal[i] + 1; at > 0; at -= at & -at) swaps -= tree[at];   //@ count
    for (int at = goal[i] + 1; at <= n; at += at & -at) tree[at]++;         //@ count
  }
  return swaps;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks the lonely coat to the middle first',
      js: `
function fewestSwaps(row) {
  const people = [...row], counts = {};
  for (const coat of row) counts[coat] = (counts[coat] ?? 0) + 1;
  if (Object.values(counts).filter((count) => count % 2).length > 1) return -1;
  const swap = (i) => { [people[i], people[i + 1]] = [people[i + 1], people[i]]; swaps++; };
  let left = 0, right = row.length - 1, swaps = 0;
  while (left < right) {
    let partner = right;
    while (people[partner] !== people[left]) partner--;
    if (partner === left) {
      const middle = row.length >> 1;
      for (let i = left; i < middle; i++) swap(i);
      continue;
    }
    for (; partner < right; partner++) swap(partner);
    left++;
    right--;
  }
  return swaps;
}
`,
    },
    {
      name: 'Takes the nearest partner, not the last one',
      js: `
function fewestSwaps(row) {
  const people = [...row], counts = {};
  for (const coat of row) counts[coat] = (counts[coat] ?? 0) + 1;
  if (Object.values(counts).filter((count) => count % 2).length > 1) return -1;
  const swap = (i) => { [people[i], people[i + 1]] = [people[i + 1], people[i]]; swaps++; };
  let left = 0, right = row.length - 1, swaps = 0;
  while (left < right) {
    let partner = left + 1;
    while (partner <= right && people[partner] !== people[left]) partner++;
    if (partner > right) {
      swap(left);
      continue;
    }
    for (; partner < right; partner++) swap(partner);
    left++;
    right--;
  }
  return swaps;
}
`,
    },
    {
      name: 'Leaves out the way of the lonely coat',
      js: `
function fewestSwaps(row) {
  const places = new Map(), arcs = [];
  for (let i = 0; i < row.length; i++) places.set(row[i], [...(places.get(row[i]) ?? []), i]);
  let odd = 0, swaps = 0;
  for (const spots of places.values()) {
    for (let a = 0, b = spots.length - 1; a < b; a++, b--) arcs.push([spots[a], spots[b]]);
    odd += spots.length % 2;
  }
  if (odd > 1) return -1;
  arcs.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < arcs.length; i++) {
    for (let j = 0; j < i; j++) {
      if (arcs[i][0] > arcs[j][1]) swaps += 2;
      else if (arcs[i][1] > arcs[j][1]) swaps += 1;
    }
  }
  return swaps;
}
`,
    },
    {
      name: 'Measures in the row as it was at first',
      js: `
function fewestSwaps(row) {
  const n = row.length, done = new Array(n).fill(false), counts = {};
  for (const coat of row) counts[coat] = (counts[coat] ?? 0) + 1;
  if (Object.values(counts).filter((count) => count % 2).length > 1) return -1;
  let left = 0, swaps = 0;
  for (let i = 0; i < n; i++) {
    if (done[i]) continue;
    let partner = n - 1;
    while (done[partner] || row[partner] !== row[i]) partner--;
    done[i] = done[partner] = true;
    if (partner === i) swaps += Math.abs((n >> 1) - i);
    else {
      swaps += Math.abs(i - left) + Math.abs(n - 1 - left - partner);
      left++;
    }
  }
  return swaps;
}
`,
    },
    {
      name: 'Counts opposite coats that differ',
      js: `
function fewestSwaps(row) {
  const counts = {};
  for (const coat of row) counts[coat] = (counts[coat] ?? 0) + 1;
  if (Object.values(counts).filter((count) => count % 2).length > 1) return -1;
  let swaps = 0;
  for (let i = 0, j = row.length - 1; i < j; i++, j--) if (row[i] !== row[j]) swaps++;
  return swaps;
}
`,
    },
    {
      name: 'Does not look whether it can work',
      js: `
function fewestSwaps(row) {
  const people = [...row];
  let left = 0, right = row.length - 1, swaps = 0;
  while (left < right) {
    let partner = right;
    while (people[partner] !== people[left]) partner--;
    if (partner === left) {
      swaps += (right - left) >> 1;
      left++;
      continue;
    }
    for (; partner < right; partner++) {
      [people[partner], people[partner + 1]] = [people[partner + 1], people[partner]];
      swaps++;
    }
    left++;
    right--;
  }
  return swaps;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'Only many thousand people, sorted by colour or nearly so, need more than 2 billion swaps.',
      js: `
function fewestSwaps(row) {
  const n = row.length, last = {}, before = [], goal = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    before[i] = last[row[i]];
    last[row[i]] = i;
  }
  let left = 0, lonely = false, swaps = 0;
  for (let i = 0; i < n; i++) {
    if (goal[i] >= 0) continue;
    const partner = last[row[i]];
    last[row[i]] = before[partner];
    if (partner > i) {
      goal[i] = left;
      goal[partner] = n - 1 - left++;
    } else if (lonely) return -1;
    else {
      goal[i] = n >> 1;
      lonely = true;
    }
  }
  const tree = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    swaps = (swaps + i) | 0;
    for (let at = goal[i] + 1; at > 0; at -= at & -at) swaps = (swaps - tree[at]) | 0;
    for (let at = goal[i] + 1; at <= n; at += at & -at) tree[at]++;
  }
  return swaps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Bringing the lonely coat to the middle first', text: 'In “wrrbb” the white coat would pass both red ones. Then a red one has to walk back past it. If everybody else goes first, white lets only one red and one blue coat pass, and the whole takes 4 swaps.', wrong: 'Walks the lonely coat to the middle first', shows: { row: 'wrrbb' } },
    { title: 'Taking the nearest coat as partner', text: '“rbrbr” is finished. Whoever takes the red coat in the middle for the partner of the first one walks it to the end, past others that stood right. The last coat of the colour has the shortest way.', wrong: 'Takes the nearest partner, not the last one', shows: { row: 'rbrbr' } },
    { title: 'Measuring all ways in the first row', text: 'When somebody walks, everybody on the way moves up by one place. Distances from the first row count these places again. Carry out the swaps, or count pairs in the wrong order.', wrong: 'Measures in the row as it was at first', shows: { row: 'aabbcc' } },
    { title: 'Forgetting that no such row may exist', text: 'With two colours that come an odd number of times, two coats want the middle. Count first, or stop at the second coat without a partner.', wrong: 'Does not look whether it can work', shows: { row: 'rggb' } },
  ],
  questions: [
    { q: 'Does it matter with which colour I begin?', a: 'Not for the number. Any two couples need 0, 1 or 2 swaps with each other, depending only on how they stand at the start. The finished row can look different, though: “rrbb” can become “rbbr” or “brrb”, both with 2 swaps.' },
    { q: 'How many swaps can it be at most?', a: 'With n people there are n / 2 couples, and two couples cost 2 at most. If all colours stand in blocks, one after the other, that comes close to n² / 4. For 200,000 people it is more than 9.6 billion.' },
    { q: 'Can I use merge sort instead of the Fenwick tree?', a: 'Yes. Write down the goal places as a list and count the pairs in the wrong order while merging. That takes O(n log n) too.' },
    { q: 'What if any two people may swap, not only neighbours?', a: 'Then it is another problem. One swap can mend two opposite places at once, and the answer comes from groups of colours that are linked by such places.' },
  ],
  related: ['count-the-inversions', 'can-a-piece-become-a-palindrome-with-k-changes', 'longest-palindrome-from-given-letters', 'fewest-swaps-to-sort', 'palindrome-after-one-deletion'],
}
