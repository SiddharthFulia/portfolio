const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (seats) => [...seats].sort((a, b) => a - b)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/** Lets one more person sit down on a bench (a set of taken seats). Gives the nearest free seats and the seat that gets free, or null. */
function sit(taken, seat) {
  if (!taken.has(seat)) { taken.add(seat); return null }
  let left = seat, right = seat
  while (taken.has(left)) left--
  while (taken.has(right)) right++
  const gap = left + right - seat
  taken.add(left).add(right).delete(gap)
  return { left, right, gap }
}

/** The bench as a table: a column for each seat that is ever used and one free seat on both sides. Far rows are cut out with "…". */
function bench(people) {
  const taken = new Set(), used = new Set(people)
  for (const seat of people) { const way = sit(taken, seat); if (way) used.add(way.left).add(way.right) }
  const near = rising(new Set([...used].flatMap((seat) => [seat - 1, seat, seat + 1])))
  const top = near.flatMap((seat, i) => (i && near[i - 1] < seat - 1 ? ['…', seat] : [seat])), at = (seat) => [0, top.indexOf(seat)]
  return (count, tone = {}, arrow) => ({
    top, rows: [top.map((seat) => (seat === '…' ? '' : count(seat) || ''))],
    tone: Object.fromEntries(Object.entries(tone).map(([name, seats]) => [name, seats.map(at)])),
    arrows: arrow && arrow[0] !== arrow[1] ? [arrow.map(at)] : [],
  })
}

export default {
  rank: 9038,
  title: 'Two on one seat slide apart until all sit alone',
  known: ['Chip-firing game'],
  also: ['chips on a line', 'abelian sandpile in one dimension', 'split pairs to both sides'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { 'linked-lists': 'lists-inside-structures', 'stacks-and-queues': 'collisions-and-removals' },
  tags: ['linked list', 'stack', 'simulation', 'maths'],
  topics: ['linked-lists', 'stacks'],
  about: 'Where two share a seat, one slides to the left and one to the right. Find all taken seats at the end, without playing it.',

  task: [
    'A bench has no end on either side. Its seats have whole numbers, also below 0. `people[i]` is the seat on which person `i` sits down, and several may choose the same one.',
    'As long as a seat holds two people or more, two of them get up. One slides to the seat on the left, the other one to the seat on the right.',
    'Return all taken seats from left to right when everybody sits alone. This moment always comes, and the seats are the same in whichever order the crowded ones are cleared.',
  ],
  call: {
    name: 'takenSeats',
    takes: { people: { type: 'int[]', label: 'Seat of each person', min: -1000000, max: 1000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { people: [5, 7, 6, 6, 7] }, out: [4, 5, 6, 7, 9], why: 'Six times two people slide apart. In the end five seats are taken, and 8 stays free between them.' },
    { in: { people: [-1, 2, -1, 2, 2] }, out: [-2, 0, 1, 2, 3], why: 'Two people on -1 end up on -2 and 0. Three people on 2 end up on 1, 2 and 3.' },
    { in: { people: [30, -8, 11] }, out: [-8, 11, 30], why: 'Nobody shares a seat, so nobody moves.' },
  ],
  limits: [
    { is: '1 to 200,000 people', so: 'If they all choose the same seat, about 333 trillion moves follow.' },
    { is: 'Seats from -1,000,000 to 1,000,000', so: 'The bench goes on behind them. A crowd on the last seat ends up on both sides of it.' },
  ],
  hints: [
    'The order of the moves does not change the end. So you may let people sit down one after the other, and wait each time until all sit alone again.',
    'Somebody sits down in the middle of a full row. Play it with paper for a row of five. Which seats are taken afterwards, and where is the one free seat?',
    'The numbers of both seats that two people move to add up to twice the old one. So the sum of all seats never changes, and that tells you where the free seat is. Then ask in which order people should sit down, so that you never have to look for their row.',
  ],
  asks: {
    views: { people: { type: 'row', label: 'people' }, seats: { type: 'grid', label: 'how many sit on each seat' } },
    *steps({ people }) {
      const draw = bench(people), now = new Map()
      for (const seat of people) now.set(seat, (now.get(seat) ?? 0) + 1)
      const count = (seat) => now.get(seat), slide = (seat) => { now.set(seat, now.get(seat) - 2); for (const side of [seat - 1, seat + 1]) now.set(side, (now.get(side) ?? 0) + 1) }
      yield { say: 'Five people sit down. Two of them want seat 6, and two want seat 7.', people: { cells: people }, seats: draw(count, { bad: [6, 7] }) }
      slide(6)
      yield { say: 'Two get up from 6. One slides to 5 and one to 7, where others sit already.', people: { cells: people }, seats: draw(count, { now: [5, 7], bad: [] }, null) }
      slide(7)
      yield { say: 'Two get up from 7, and one stays. They slide to 6 and 8.', people: { cells: people }, seats: draw(count, { now: [6, 8], bad: [5] }) }
      slide(5); slide(6); slide(7); slide(8)
      yield { say: 'After four more moves everybody sits alone. Seat 8 is free again.', people: { cells: people }, seats: draw(count, { bad: [8] }) }
      yield { say: 'The answer is the list of taken seats: 4, 5, 6, 7 and 9.', people: { cells: people }, seats: draw(count, { good: [4, 5, 6, 7, 9] }) }
    },
  },
  hidden: [
    { name: 'One person', in: { people: [-4] }, breaks: 'Reading the bench only from seat 0 on. The only person sits to the left of it.', catches: ['Reads the bench only from seat 0 on'] },
    { name: 'Somebody joins the end of a row', in: { people: [1, 2, 3, 3] }, breaks: 'Leaving the gap where the last one sat down. Seat 1 gets free, at the other end of the row.', catches: ['Leaves the gap where the last one sat down'] },
    { name: 'Two rows that meet', in: { people: [0, 0, 3, 3, 2] }, breaks: 'Keeping two rows apart that touch. 1 and 2 belong together when the last one sits down on 2.', catches: ['Leaves rows apart that touch'] },
    { name: 'Six on one seat', in: { people: [5, 5, 5, 5, 5, 5] }, breaks: 'Clearing each seat once. The neighbours get crowded, and then the middle does again.', catches: ['Clears every seat only once'] },
    { name: 'Three on one seat', in: { people: [8, 8, 8] }, breaks: 'Filling both free seats without freeing one. Then more seats are taken than there are people.', catches: ['Fills both free seats and frees none'] },
    { name: 'A free seat farther away', in: { people: [2, 3, 4, 5, 3] }, breaks: 'Sending the last one to the nearest free seat. Everybody in the row moves, and the row gets longer on both sides.', catches: ['Takes the nearest free seat'] },
    { name: 'All alone already, backwards', in: { people: [9, 7, 2, -1, -5] }, breaks: 'Giving the seats back in the order of the people. They are asked for from left to right.' },
    { name: 'A crowd just below seat 0', in: { people: [-1, -1, -1, -1, 0] }, breaks: 'Believing that the bench begins at 0. Three of the five end up on seats below it.', catches: ['Reads the bench only from seat 0 on'] },
    { name: 'The same row three times', in: { people: [1, 2, 3, 1, 2, 3, 1, 2, 3] }, breaks: 'Any rule for the gap that is right once only. Here it changes its place five times, and the last person fills it.', catches: ['Leaves the gap where the last one sat down', 'Leaves rows apart that touch'] },
    { name: 'Largest size, all on the last seat', size: 200000, make: (r, n) => ({ people: Array(n).fill(1000000) }), want: ({ people }) => range(1000000 - people.length / 2, 1000001 + people.length / 2).filter((seat) => seat !== 1000000), breaks: 'Playing the moves, 333 trillion of them, or walking to the ends of the row for every person.', catches: ['play-every-move', 'walk-to-both-edges'] },
    { name: 'Largest size, a crowd at each end', size: 200000, make: (r, n) => ({ people: range(0, n).map((i) => (i % 2 ? 1000000 : -1000000)) }), want: ({ people }) => [-1000000, 1000000].flatMap((seat) => range(seat - people.length / 4, seat + people.length / 4 + 1).filter((s) => s !== seat)), breaks: 'A list with room for the seats from -1,000,000 to 1,000,000 and no more. Both crowds reach 50,000 seats beyond.', catches: ['play-every-move', 'walk-to-both-edges'] },
    { name: 'Largest size, three crowds that meet', size: 200000, make: (r, n) => ({ people: range(0, n).map((i) => (i % 3) * (n >> 2) - 7) }), breaks: 'Walking through a row that is longer than any single crowd, because the three grow into each other.', catches: ['play-every-move', 'walk-to-both-edges'] },
    { name: 'Largest size, a row and a crowd', size: 200000, make: (r, n) => ({ people: [...r.shuffle(range(0, n >> 1)), ...Array(n - (n >> 1)).fill(3)] }), breaks: 'Looking for the nearest free seat step by step. 100,000 people fall into a row of 100,000 and more.', catches: ['play-every-move', 'walk-to-both-edges'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Any search from the first row on: there are more than 150,000 short rows here.' },
  ],
  random(r, n = r.int(1, 8)) {
    if (n > 20) return { people: r.ints(n, -1000000, 1000000) }
    const wide = r.pick([1, 3, 3, 6]), left = r.int(-9, 9)
    return { people: r.list(n, () => left + r.int(0, wide) + (r.chance(0.06) ? 20 : 0)) }
  },
  worst: (n) => ({ people: Array(n).fill(0) }),

  approaches: [
    {
      id: 'play-every-move',
      name: 'Play every move',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Each move raises the sum of the squares of all seats, counted from the middle, by exactly 2. For n people who begin on one seat that adds up to about n³ / 24 moves.',
      idea: [
        'Count how many people sit on each seat, and keep a pile of crowded seats. Take the one on top, send one person to the left and one to the right, and put a neighbour on the pile when it gets crowded by that.',
        'When the pile is empty, every seat holds one person at most.',
      ],
      right: 'It ends, because every move makes the sum of the squares larger by 2, and people who begin near each other never get far apart. The order does not matter either: a seat that somebody clears early would have to be cleared in any other order as well, since people only ever come to it until then. So every order clears each seat equally often and ends in the same way.',
      use: 'For a few hundred people, and to check a quicker way.',
      views: { seats: { type: 'grid', label: 'how many sit on each seat' }, crowded: { type: 'row', label: 'seats to look at, the last one first', index: false } },
      *steps({ people }) {
        const draw = bench(people), now = new Map()
        for (const seat of people) now.set(seat, (now.get(seat) ?? 0) + 1)
        const count = (seat) => now.get(seat) ?? 0, pile = [...now.keys()].filter((seat) => count(seat) > 1)
        yield { at: 'count', say: pile.length ? `Count who sits where. Crowded ${pile.length === 1 ? `is only seat ${pile[0]}` : `are the seats ${listed(pile)}`}.` : 'Count who sits where. No seat is crowded.', vars: {}, seats: draw(count, { bad: [...pile] }), crowded: { cells: [...pile] } }
        while (pile.length) {
          const seat = pile.at(-1)
          if (count(seat) < 2) { pile.pop(); continue }
          const held = count(seat), fresh = []
          now.set(seat, held - 2)
          for (const side of [seat - 1, seat + 1]) { now.set(side, count(side) + 1); if (count(side) === 2) { pile.push(side); fresh.push(side) } }
          yield { at: ['move', ...(fresh.length ? ['crowd'] : [])], say: `Seat ${seat} holds ${held}. One slides to ${seat - 1}, one to ${seat + 1}${fresh.length ? `, and ${listed(fresh)} ${fresh.length === 1 ? 'gets' : 'get'} crowded` : ''}.`, vars: { seat }, seats: draw(count, { now: [seat - 1, seat + 1].filter((s) => !fresh.includes(s)), bad: fresh }), crowded: { cells: [...pile] } }
        }
        const out = rising([...now.keys()].filter(count))
        yield { at: 'done', say: 'No seat holds two any more. Return the taken ones from left to right.', vars: {}, seats: draw(count, { good: out }), crowded: { cells: [] } }
        return out
      },
      code: {
        python: `
from collections import Counter

def taken_seats(people):
    count = Counter(people)                            #@ count
    crowded = [s for s in count if count[s] > 1]       #@ count
    while crowded:
        seat = crowded[-1]
        if count[seat] < 2:
            crowded.pop()
            continue
        count[seat] -= 2                               #@ move
        for side in (seat - 1, seat + 1):              #@ move
            count[side] += 1                           #@ move
            if count[side] == 2:
                crowded.append(side)                   #@ crowd
    return sorted(s for s in count if count[s])        #@ done
`,
        js: `
function takenSeats(people) {
  const count = new Map();                             //@ count
  for (const s of people) count.set(s, (count.get(s) ?? 0) + 1);   //@ count
  const crowded = [...count.keys()].filter((s) => count.get(s) > 1);   //@ count
  while (crowded.length > 0) {
    const seat = crowded[crowded.length - 1];
    if (count.get(seat) < 2) {
      crowded.pop();
      continue;
    }
    count.set(seat, count.get(seat) - 2);              //@ move
    for (const side of [seat - 1, seat + 1]) {         //@ move
      count.set(side, (count.get(side) ?? 0) + 1);     //@ move
      if (count.get(side) === 2) crowded.push(side);   //@ crowd
    }
  }
  const taken = [...count.keys()].filter((s) => count.get(s) > 0);   //@ done
  return taken.sort((a, b) => a - b);                  //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takenSeats(int[] people) {
    Map<Integer, Integer> count = new HashMap<>();     //@ count
    ArrayDeque<Integer> crowded = new ArrayDeque<>();  //@ count
    for (int s : people) {
      if (count.merge(s, 1, Integer::sum) == 2) crowded.push(s);   //@ count
    }
    while (!crowded.isEmpty()) {
      int seat = crowded.peek();
      if (count.get(seat) < 2) {
        crowded.pop();
        continue;
      }
      count.merge(seat, -2, Integer::sum);             //@ move
      for (int side = seat - 1; side <= seat + 1; side += 2) {   //@ move
        int now = count.merge(side, 1, Integer::sum);  //@ move
        if (now == 2) crowded.push(side);              //@ crowd
      }
    }
    int[] taken = new int[people.length];              //@ done
    int size = 0;
    for (int s : count.keySet()) if (count.get(s) > 0) taken[size++] = s;   //@ done
    Arrays.sort(taken);                                //@ done
    return taken;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> takenSeats(const vector<int>& people) {
  unordered_map<int, int> count;                       //@ count
  vector<int> crowded, taken;                          //@ count
  for (int s : people) {
    if (++count[s] == 2) crowded.push_back(s);         //@ count
  }
  while (!crowded.empty()) {
    int seat = crowded.back();
    if (count[seat] < 2) {
      crowded.pop_back();
      continue;
    }
    count[seat] -= 2;                                  //@ move
    for (int side : {seat - 1, seat + 1}) {            //@ move
      if (++count[side] == 2) {                        //@ move
        crowded.push_back(side);                       //@ crowd
      }
    }
  }
  for (auto [s, held] : count) if (held) taken.push_back(s);   //@ done
  sort(taken.begin(), taken.end());                    //@ done
  return taken;
}
`,
      },
    },
    {
      id: 'walk-to-both-edges',
      name: 'One by one, and mirror the gap',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A person who falls into a row walks to both of its ends. If all choose the same seat, the row gets longer each time, and 200,000 people take 20 billion steps.',
      idea: [
        'Let people sit down one after the other, and wait until all sit alone again. Then there is only one question: what does a single person change?',
        'On a free seat, nothing else. In a full row a wave runs from the seat to both sides, and it stops at the nearest free seats, `left` and `right`. In the end both are taken, and exactly one seat between them is free.',
        'The sum of all seats stays the same in every move. So the gap is at `left + right - seat`, the mirror image of the seat where the person sat down.',
      ],
      right: 'Look from `left` to `right` and write down only the seats that do not hold exactly one person. First that is free, crowded, free. A move clears a crowded seat and gives one person to each neighbour, and after it free and crowded ones still take turns, with a free one at both ends. So when no crowded one is left, exactly one free seat remains, and nobody has slid beyond `left` or `right`. Where it is follows from the sum.',
      use: 'When people come one at a time and the rows stay short. The rule is all you need to remember.',
      views: { people: { type: 'row', label: 'people' }, seats: { type: 'grid', label: 'taken seats' } },
      *steps({ people }) {
        const draw = bench(people), taken = new Set(), on = (seat) => (taken.has(seat) ? 1 : 0)
        const who = (i) => ({ cells: people, tone: { now: [i], gone: range(0, i) } })
        let fresh = []
        for (const [i, seat] of people.entries()) {
          const before = new Set(taken), way = sit(taken, seat)
          if (!way) {
            fresh.push(i)
            if (i + 1 < people.length && !taken.has(people[i + 1])) continue
            const seats = fresh.map((k) => people[k])
            yield { at: 'free', say: seats.length === 1 ? `Seat ${seat} is free, so nobody else has to move.` : `The seats ${listed(seats)} are free, so nobody has to move yet.`, vars: { seat }, people: { cells: people, tone: { now: fresh, gone: range(0, fresh[0]) } }, seats: draw(on, { now: seats }) }
            fresh = []
            continue
          }
          const { left, right, gap } = way
          yield { at: ['walk', 'edges'], say: `Seat ${seat} is taken. The nearest free seats are ${left} and ${right}, and the wave reaches both.`, vars: { seat, left, right }, people: who(i), seats: draw((s) => (s === seat ? 2 : before.has(s) ? 1 : 0), { now: [seat], pair: [left, right] }) }
          yield { at: 'gap', say: `${left} and ${right} are taken now, and the gap is at ${left} + ${right} - ${seat} = ${gap}${gap === seat ? '. That is the same seat, because it lies in the middle' : ', the mirror image'}.`.replaceAll('+ -', '- ').replaceAll('- -', '+ '), vars: { seat, left, right }, people: who(i), seats: draw(on, { pair: [left, right], bad: [gap] }, [seat, gap]) }
        }
        const out = rising(taken)
        yield { at: 'done', say: 'Everybody has sat down. Return the taken seats from left to right.', vars: {}, people: { cells: people, tone: { gone: range(0, people.length) } }, seats: draw(on, { good: out }) }
        return out
      },
      code: {
        python: `
def taken_seats(people):
    taken = set()
    for seat in people:
        if seat not in taken:
            taken.add(seat)                     #@ free
            continue
        left = right = seat                     #@ walk
        while left in taken:
            left -= 1                           #@ walk
        while right in taken:
            right += 1                          #@ walk
        taken.add(left)                         #@ edges
        taken.add(right)                        #@ edges
        taken.remove(left + right - seat)       #@ gap
    return sorted(taken)                        #@ done
`,
        js: `
function takenSeats(people) {
  const taken = new Set();
  for (const seat of people) {
    if (!taken.has(seat)) {
      taken.add(seat);                          //@ free
      continue;
    }
    let left = seat, right = seat;              //@ walk
    while (taken.has(left)) left--;             //@ walk
    while (taken.has(right)) right++;           //@ walk
    taken.add(left);                            //@ edges
    taken.add(right);                           //@ edges
    taken.delete(left + right - seat);          //@ gap
  }
  return [...taken].sort((a, b) => a - b);      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takenSeats(int[] people) {
    Set<Integer> taken = new HashSet<>();
    for (int seat : people) {
      if (!taken.contains(seat)) {
        taken.add(seat);                        //@ free
        continue;
      }
      int left = seat, right = seat;            //@ walk
      while (taken.contains(left)) left--;      //@ walk
      while (taken.contains(right)) right++;    //@ walk
      taken.add(left);                          //@ edges
      taken.add(right);                         //@ edges
      taken.remove(left + right - seat);        //@ gap
    }
    return taken.stream().mapToInt(s -> s).sorted().toArray();   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> takenSeats(const vector<int>& people) {
  unordered_set<int> taken;
  for (int seat : people) {
    if (!taken.count(seat)) {
      taken.insert(seat);                       //@ free
      continue;
    }
    int left = seat, right = seat;              //@ walk
    while (taken.count(left)) left--;           //@ walk
    while (taken.count(right)) right++;         //@ walk
    taken.insert(left);                         //@ edges
    taken.insert(right);                        //@ edges
    taken.erase(left + right - seat);           //@ gap
  }
  vector<int> seats(taken.begin(), taken.end());   //@ done
  sort(seats.begin(), seats.end());             //@ done
  return seats;
}
`,
      },
    },
    {
      id: 'from-left-to-right',
      name: 'From left to right, with a chain of rows',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n. After that each person takes at most two rows off the end of the chain and hangs at most three on, however long these rows are.',
      idea: [
        'The gap only needs the two ends of a row, not the seats in it. So keep a chain of full rows, each with its first and its last seat.',
        'The order is free, so let people sit down from left to right. Then nobody has to look for a row: it is the last one of the chain, or the one before, when a gap of earlier people lies farther right.',
        'Take the row off, work out the gap, and hang on what lies left and right of it. Rows that touch become one.',
      ],
      right: 'To the right of the current seat there is never more than one gap in the full part of the bench. A new gap comes only from a person who falls into a row, and then the free seat at the right end of this row is filled, which was the old gap if there was one. People who come later sit farther right, so no gap gets in front of them either. That is why the last two rows are all that can change.',
      use: 'When all people are known before the first one sits down. The rows may be as long as they like.',
      views: { order: { type: 'row', label: 'people from left to right' }, seats: { type: 'grid', label: 'taken seats' }, rows: { type: 'row', label: 'chain of full rows, first to last seat', index: false } },
      *steps({ people }) {
        const draw = bench(people), order = rising(people), rows = [], on = (seat) => (rows.some(([a, b]) => a <= seat && seat <= b) ? 1 : 0)
        const said = ([a, b]) => (a === b ? `${a}` : a < 0 || b < 0 ? `${a}…${b}` : `${a}-${b}`), chain = (tone = {}) => ({ cells: rows.map(said), tone })
        const add = (first, last) => { const before = rows.at(-1), joins = before && before[1] + 1 === first; if (joins) before[1] = last; else rows.push([first, last]); return joins ? 'join' : 'new' }
        const who = (i) => ({ cells: order, tone: { now: [i], gone: range(0, i) } })
        yield { at: 'sort', say: `Sort the people. The one farthest to the left sits down first, on seat ${order[0]}.`, vars: {}, order: { cells: order }, seats: draw(on), rows: chain() }
        for (const [i, seat] of order.entries()) {
          const after = rows.length && rows.at(-1)[0] > seat ? rows.pop() : null, aside = after ? ['aside'] : []
          if (!rows.length || rows.at(-1)[1] < seat) {
            const marks = [add(seat, seat), ...(after ? [add(...after)] : [])]
            yield { at: [...aside, 'free', ...marks, ...(after ? ['back'] : [])], say: after ? `Seat ${seat} is the gap between the last two rows. Now it is taken, and they become one.` : `Seat ${seat} is free${marks[0] === 'join' ? ' and right behind the last row, which gets longer' : '. A new row begins'}.`, vars: { seat }, order: who(i), seats: draw(on, { now: [seat] }), rows: chain({ now: [rows.length - 1] }) }
            continue
          }
          const [first, last] = rows.at(-1), gap = first + last - seat
          if (after) rows.push(after)
          const shown = { at: [...aside, 'gap'], say: `Seat ${seat} lies in the row from ${first} to ${last}. The gap goes to the mirror place, ${first} + ${last} - ${seat} = ${gap}.`.replaceAll('+ -', '- ').replaceAll('- -', '+ '), vars: { seat, first, last, gap }, order: who(i), seats: draw((s) => (s === seat ? 2 : on(s)), { now: [seat], pair: [first - 1, last + 1] }, [seat, gap]), rows: chain({ now: [rows.length - (after ? 2 : 1)] }) }
          yield shown
          if (after) rows.pop()
          rows.pop()
          const marks = [add(first - 1, gap - 1), add(gap + 1, last + 1), ...(after ? [add(...after)] : [])]
          yield { at: ['split', ...new Set(marks), ...(after ? ['back'] : [])], say: `One row ends before ${gap}, the next one begins behind it${marks.includes('join') ? '. Where rows touch, they become one' : ''}.`, vars: { seat, first, last, gap }, order: who(i), seats: draw(on, { pair: [first - 1, last + 1], bad: [gap] }), rows: chain({ now: range(Math.max(0, rows.length - 2), rows.length) }) }
        }
        const out = rows.flatMap(([a, b]) => range(a, b + 1))
        yield { at: 'done', say: `All have sat down. Write out the ${rows.length === 1 ? 'row' : `${rows.length} rows`} seat by seat.`, vars: {}, order: { cells: order, tone: { gone: range(0, order.length) } }, seats: draw(on, { good: out }), rows: chain({ good: range(0, rows.length) }) }
        return out
      },
      code: {
        python: `
def taken_seats(people):
    rows = []                                           #@ sort

    def add(first, last):
        if rows and rows[-1][1] + 1 == first:
            rows[-1][1] = last                          #@ join
        else:
            rows.append([first, last])                  #@ new

    for seat in sorted(people):                         #@ sort
        after = None
        if rows and rows[-1][0] > seat:
            after = rows.pop()                          #@ aside
        if rows and rows[-1][1] >= seat:
            first, last = rows.pop()                    #@ gap
            gap = first + last - seat                   #@ gap
            add(first - 1, gap - 1)                     #@ split
            add(gap + 1, last + 1)                      #@ split
        else:
            add(seat, seat)                             #@ free
        if after:
            add(after[0], after[1])                     #@ back
    return [s for a, b in rows for s in range(a, b + 1)]   #@ done
`,
        js: `
function takenSeats(people) {
  const rows = [];                                      //@ sort

  function add(first, last) {
    const before = rows[rows.length - 1];
    if (before && before[1] + 1 === first) before[1] = last;   //@ join
    else rows.push([first, last]);                      //@ new
  }

  for (const seat of [...people].sort((a, b) => a - b)) {   //@ sort
    let after = null;
    if (rows.length && rows[rows.length - 1][0] > seat) after = rows.pop();   //@ aside
    if (rows.length && rows[rows.length - 1][1] >= seat) {
      const [first, last] = rows.pop();                 //@ gap
      const gap = first + last - seat;                  //@ gap
      add(first - 1, gap - 1);                          //@ split
      add(gap + 1, last + 1);                           //@ split
    } else {
      add(seat, seat);                                  //@ free
    }
    if (after) add(after[0], after[1]);                 //@ back
  }
  const taken = [];                                     //@ done
  for (const [a, b] of rows) for (let s = a; s <= b; s++) taken.push(s);   //@ done
  return taken;                                         //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] from, to;
  static int rows;

  static void add(int first, int last) {
    if (rows > 0 && to[rows - 1] + 1 == first) {
      to[rows - 1] = last;                              //@ join
    } else {
      from[rows] = first;                               //@ new
      to[rows++] = last;                                //@ new
    }
  }

  static int[] takenSeats(int[] people) {
    int n = people.length, size = 0;
    int[] order = people.clone(), taken = new int[n];
    from = new int[n + 1];                              //@ sort
    to = new int[n + 1];                                //@ sort
    rows = 0;                                           //@ sort
    Arrays.sort(order);                                 //@ sort
    for (int seat : order) {
      boolean after = rows > 0 && from[rows - 1] > seat;
      int afterFrom = 0, afterTo = 0;
      if (after) {
        afterFrom = from[--rows];                       //@ aside
        afterTo = to[rows];                             //@ aside
      }
      if (rows > 0 && to[rows - 1] >= seat) {
        int first = from[--rows], last = to[rows];      //@ gap
        int gap = first + last - seat;                  //@ gap
        add(first - 1, gap - 1);                        //@ split
        add(gap + 1, last + 1);                         //@ split
      } else {
        add(seat, seat);                                //@ free
      }
      if (after) add(afterFrom, afterTo);               //@ back
    }
    for (int i = 0; i < rows; i++) {                    //@ done
      for (int s = from[i]; s <= to[i]; s++) taken[size++] = s;   //@ done
    }
    return taken;                                       //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Row {
  int first, last;
};

vector<int> takenSeats(const vector<int>& people) {
  vector<int> order = people, taken;
  vector<Row> rows;                                     //@ sort
  sort(order.begin(), order.end());                     //@ sort

  auto add = [&](int first, int last) {
    if (!rows.empty() && rows.back().last + 1 == first) {
      rows.back().last = last;                          //@ join
    } else {
      rows.push_back({first, last});                    //@ new
    }
  };

  for (int seat : order) {
    Row after{1, 0};
    if (!rows.empty() && rows.back().first > seat) {
      after = rows.back();                              //@ aside
      rows.pop_back();                                  //@ aside
    }
    if (!rows.empty() && rows.back().last >= seat) {
      auto [first, last] = rows.back();                 //@ gap
      int gap = first + last - seat;                    //@ gap
      rows.pop_back();
      add(first - 1, gap - 1);                          //@ split
      add(gap + 1, last + 1);                           //@ split
    } else {
      add(seat, seat);                                  //@ free
    }
    if (after.first <= after.last) add(after.first, after.last);   //@ back
  }
  for (auto [a, b] : rows) {                            //@ done
    for (int s = a; s <= b; s++) taken.push_back(s);    //@ done
  }
  return taken;                                         //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves the gap where the last one sat down',
      js: `
function takenSeats(people) {
  const taken = new Set();
  for (const seat of people) {
    if (!taken.has(seat)) { taken.add(seat); continue; }
    let left = seat, right = seat;
    while (taken.has(left)) left--;
    while (taken.has(right)) right++;
    taken.add(left);
    taken.add(right);
    taken.delete(seat);
  }
  return [...taken].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Takes the nearest free seat',
      js: `
function takenSeats(people) {
  const taken = new Set();
  for (const seat of people) {
    let away = 0;
    while (taken.has(seat - away) && taken.has(seat + away)) away++;
    taken.add(taken.has(seat - away) ? seat + away : seat - away);
  }
  return [...taken].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Clears every seat only once',
      js: `
function takenSeats(people) {
  const count = new Map();
  for (const seat of people) count.set(seat, (count.get(seat) ?? 0) + 1);
  const last = Math.max(...people.slice(0, 1000)) + 1;
  for (const seat of [...count.keys()].sort((a, b) => a - b)) {
    while (count.get(seat) > 1) {
      count.set(seat, count.get(seat) - 2);
      for (const side of [seat - 1, seat + 1]) count.set(side, (count.get(side) ?? 0) + 1);
    }
  }
  return [...count.keys()].filter((seat) => count.get(seat) > 0).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Fills both free seats and frees none',
      js: `
function takenSeats(people) {
  const taken = new Set();
  for (const seat of people) {
    let left = seat, right = seat;
    while (taken.has(left)) left--;
    while (taken.has(right)) right++;
    taken.add(left);
    taken.add(right);
  }
  return [...taken].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Leaves rows apart that touch',
      js: `
function takenSeats(people) {
  const rows = [];
  for (const seat of people) {
    const at = rows.findIndex(([first, last]) => first <= seat && seat <= last);
    if (at < 0) { rows.push([seat, seat]); continue; }
    const [first, last] = rows[at], gap = first + last - seat;
    rows.splice(at, 1, [first - 1, gap - 1], [gap + 1, last + 1]);
  }
  const taken = new Set();
  for (const [first, last] of rows) for (let seat = first; seat <= last; seat++) taken.add(seat);
  return [...taken].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Reads the bench only from seat 0 on',
      js: `
function takenSeats(people) {
  const taken = [], out = [];
  for (const seat of people) {
    if (!taken[seat]) { taken[seat] = true; continue; }
    let left = seat, right = seat;
    while (taken[left]) left--;
    while (taken[right]) right++;
    taken[left] = taken[right] = true;
    taken[left + right - seat] = false;
  }
  for (let seat = 0; seat < taken.length; seat++) if (taken[seat]) out.push(seat);
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the gap on the wrong side', text: 'The seat where somebody sits down gets a new owner when the wave comes back. What stays free is its mirror image: as far from the right edge as the person is from the left one.', wrong: 'Leaves the gap where the last one sat down', shows: { people: [1, 2, 3, 3] } },
    { title: 'Sending only the last person away', text: 'One person who sits down in a row moves everybody in it. The row grows at both ends, so looking for one free seat is not enough.', wrong: 'Takes the nearest free seat', shows: { people: [2, 3, 4, 5, 3] } },
    { title: 'Forgetting to join rows', text: 'The seat left of a row may touch the next row. If both stay apart, the next person finds an edge that is no edge, and lands on a seat that is taken.', wrong: 'Leaves rows apart that touch', shows: { people: [0, 0, 3, 3, 2] } },
    { title: 'Walking through the seats once', text: 'A seat that was cleared gets people back from its neighbours. One walk from left to right is never enough for a larger crowd.', wrong: 'Clears every seat only once', shows: { people: [5, 5, 5, 5, 5, 5] } },
  ],
  questions: [
    { q: 'Why does the order of the moves not matter?', a: 'People leave a seat only when it is cleared, and until then others can only come to it. So a move that is possible now stays possible until somebody makes it. Two players who begin in the same way can differ in when they clear a seat, but not in how often.' },
    { q: 'Why does the sum of the seats stay the same?', a: 'Two people leave seat `s`, which counts 2 · s. They arrive on `s - 1` and `s + 1`, and that is 2 · s again. So the average place of all people never moves either.' },
    { q: 'What happens with n people on one seat?', a: 'They end up around it. If n is odd, they fill a row with the old seat in the middle. If n is even, the row has one seat more, and the old seat stays free.' },
    { q: 'Can I let people sit down in the order they come?', a: 'Yes, but then any row may be hit, so you have to find it. A balanced tree or a sorted set with the first seat of each row does that in log n steps, and the rule for the gap is the same.' },
    { q: 'Where does such a game come up elsewhere?', a: 'It is the simplest form of a pile of sand in which a place that is too full gives something to its neighbours. In a grid the same rule draws surprising patterns, and there no short formula for the end is known.' },
  ],
  related: ['drops-that-flow-together', 'numbers-that-run-into-each-other', 'last-in-a-ring-of-a-billion-people'],
}
