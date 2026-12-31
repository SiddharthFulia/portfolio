const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sign = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0')
const shown = (f) => (f < 0 ? sign(f) : f)
const level = (f) => (f < 0 ? `floor −${-f}` : `floor ${f}`)
// The floor before the first ride and after each one
const floorsOf = (rides) => rides.reduce((all, v) => [...all, all.at(-1) + v], [0])
// Node 0 is a leader, node i is ride i. It stands as high as the floor the lift comes to.
function shaft(rides) {
  const floors = floorsOf(rides), nodes = ['L', ...rides.map(sign)], pos = floors.map((f, i) => [i, -f])
  return (next, out = []) => ({ nodes, pos, edges: next.flatMap((to, i) => (to === null || out.includes(i) ? [] : [[i, to]])) })
}
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const listed = (values) => (values.length > 9 ? `${values.length} rides` : values.map(sign).join(', '))

export default {
  rank: 730,
  title: 'Remove runs that add up to zero',
  known: ['prefix sums', 'loop erasure'],
  also: ['remove zero sum consecutive nodes from linked list', 'delete sublists with sum zero', 'nodes that cancel out'],
  level: 'medium',
  tags: ['linked list', 'prefix sums', 'hash map'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Take out of a linked list every run of nodes whose values add up to zero, with running totals and one bent arrow for each run.',

  task: [
    'A lift writes down every ride: +4 means four floors up, −5 means five floors down. If a few rides in a row end on the floor where they began, they were for nothing. Their numbers add up to 0.',
    'The rides are a linked list, `head` is the first one. Go through it from the front. Where a run with the sum 0 begins, take out the longest run that begins there, and go on behind it. Return the first node of what is left, or an empty list.',
  ],
  call: {
    name: 'usefulRides',
    takes: { head: { type: 'list', label: 'Floors up or down', min: -50, max: 50, least: 0, upTo: 100000, most: 8 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [4, -6, 2, 3, -5, 5, -4] }, out: [3, -4], why: 'After +4, −6, +2 the lift is where it began, so these three go. Later −5 and +5 bring it back to the same floor.' },
    { in: { head: [1, 2, -3, 1, 4, -4] }, out: [1], why: 'The first three go, and so do +4 and −4. The +1 between them stays.' },
    { in: { head: [5, -2, -3] }, out: [], why: 'The lift ends where it began, so the whole list was for nothing.' },
    { in: { head: [6, 0, -1] }, out: [6, -1], why: 'A ride of 0 floors is a run with the sum 0 all by itself.' },
  ],
  limits: [
    { is: '0 to 100,000 rides', so: 'Adding up from each ride to the end would be about 5 billion additions.' },
    { is: 'Rides from −50 to 50 floors', so: 'The totals stay below 5,000,001, up and down. They can be negative, so a map is easier than an array.' },
  ],
  hints: [
    'The lift begins at floor 0. Write down the floor after each ride. What do you see where a run adds up to 0?',
    'You take out a run with the sum 0. Do you have to work out the floors of the later rides again?',
    'For each floor, note the last ride that ended there. Where may the arrow of the first ride to this floor lead then?',
  ],
  asks: {
    views: { lift: { type: 'graph', directed: true, label: 'each ride as high as its last floor' } },
    *steps({ head }) {
      const look = shaft(head), next = chain(8)
      const draw = (say, tone = {}, to = next, out = []) => ({ say, lift: { ...look(to, out), tone } })
      yield draw('L is the start at floor 0. Each ride stands as high as the floor where it ends.', { now: [0] })
      yield draw('The rides +4, −6 and +2 end at floor 0 again, as high as L. Their sum is 0.', { bad: [1, 2, 3], now: [0] })
      yield draw('+3 goes to floor 3. The rides −5 and +5 lead away from there and back again.', { now: [4], bad: [5, 6] })
      yield draw('What comes behind a ride, up to the last one of the same height, was for nothing. All of that goes.', { gone: [1, 2, 3, 5, 6] })
      yield draw('What is left leads to the same last floor: +3, −4.', { good: [4, 7], gone: [1, 2, 3, 5, 6] }, [4, null, null, null, 7, null, null, null], [1, 2, 3, 5, 6])
    },
  },
  cases: [
    { name: 'No ride', in: { head: [] } },
    { name: 'One ride of 0 floors', in: { head: [0] } },
    { name: 'Only up', in: { head: [1, 2, 3] } },
    { name: 'Two floors up, then up and down twice', in: { head: [2, 2, -2, 2, -2] } },
    { name: 'A run inside a longer one', in: { head: [3, 4, -4, -3, 5] } },
    { name: 'A floor comes again after it was cut', in: { head: [2, 1, -3, 2, 4, -4, 7] } },
    { name: 'The run at the very end', in: { head: [8, 3, -1, -2] } },
    { name: 'Below the ground', in: { head: [-2, -1, 1, -6, 6] } },
    { name: '900 rides up and down', in: { head: from(0, 900).map((i) => ((i * i + 3 * i) % 11) - 4) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 8)) => ({ head: n > 8 ? r.ints(n, -50, 50) : r.ints(n, -3, 3) }),
  worst: (n) => ({ head: from(0, n).map((i) => (i < 0.6 * n ? 1 : i < 0.9 * n ? -1 : 2)) }),

  approaches: [
    {
      id: 'search',
      name: 'Add up from every ride to the end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each node that stays the rest of the list is added up once. If nothing goes, these are about n² / 2 additions.',
      idea: [
        'Put a leader in front of the first ride, a node of your own with the value 0. Stand on it and add up the rides behind it, one after the other, to the end.',
        'Remember the last ride at which the sum was 0. Everything up to there is the longest run that begins here. Let the arrow lead behind it.',
        'Step on to the next node that is left and do the same.',
      ],
      right: 'From each node the whole rest is added up, so no run that begins there is missed, and the last 0 belongs to the longest one. Behind it no other run begins at the same place, or it would have been part of the longer one. So the next node stays.',
      use: 'For short lists. It needs no extra memory, but it adds up the same numbers over and over.',
      views: { lift: { type: 'graph', directed: true, label: 'each ride as high as its last floor' }, sums: { type: 'row', label: 'sums from here on' } },
      *steps({ head }) {
        const n = head.length, look = shaft(head), next = chain(n + 1), out = []
        const name = (i) => (i ? sign(head[i - 1]) : 'the leader')
        const draw = (mark, say, at, tone = {}, sums = [], zero = null) => ({ at: mark, say, lift: { ...look(next, out), at: { at }, tone: { gone: out, ...tone } }, sums: { cells: sums.map(shown), tone: { good: zero === null ? [] : [zero] } } })
        for (let at = 0; at !== null; at = next[at]) {
          const sums = floorsOf(head.slice(at)).slice(1), zero = sums.lastIndexOf(0), to = at + 1 + zero
          if (zero < 0) yield draw(sums.length ? ['stand', 'run'] : 'stand', sums.length ? `Stand on ${name(at)} and add up the rides behind. The sum is never 0, so no run begins here.` : `Stand on ${name(at)}. No ride comes behind it.`, at, { now: [at] }, sums)
          else {
            yield draw(['stand', 'run'], `Stand on ${name(at)} and add up the rides behind. The last time the sum is 0 is after ${name(to)}.`, at, { now: [at], pair: from(at + 1, to + 1) }, sums, zero)
            out.push(...from(at + 1, to + 1))
            next[at] = to < n ? to + 1 : null
            yield draw('bend', `Take the run out: the arrow of ${name(at)} leads ${next[at] === null ? 'nowhere' : `to ${name(next[at])}`} now.`, at, { now: [at] }, sums, zero)
          }
        }
        const stay = from(1, n + 1).filter((i) => !out.includes(i)), left = stay.map((i) => head[i - 1])
        yield draw('end', left.length ? `The end is reached. Behind the leader hangs ${listed(left)}.` : 'The end is reached. Nothing hangs behind the leader, so the list is empty.', null, { good: stay })
        return left
      },
      code: {
        python: `
def useful_rides(head):
    leader = ListNode(0, head)
    at = leader
    while at:
        total, back = 0, at      #@ stand
        node = at.next
        while node:
            total += node.value  #@ run
            if total == 0:       #@ run
                back = node
            node = node.next
        at.next = back.next      #@ bend
        at = at.next
    return leader.next           #@ end
`,
        js: `
function usefulRides(head) {
  const leader = new ListNode(0, head);
  for (let at = leader; at; at = at.next) {
    let sum = 0, back = at;                   //@ stand
    for (let node = at.next; node; node = node.next) {
      sum += node.value;                      //@ run
      if (sum === 0) back = node;             //@ run
    }
    at.next = back.next;                      //@ bend
  }
  return leader.next;                         //@ end
}
`,
        java: `
class Solution {
  static ListNode usefulRides(ListNode head) {
    ListNode leader = new ListNode(0, head);
    for (ListNode at = leader; at != null; at = at.next) {
      int sum = 0;                            //@ stand
      ListNode back = at;                     //@ stand
      for (ListNode node = at.next; node != null; node = node.next) {
        sum += node.value;                    //@ run
        if (sum == 0) back = node;            //@ run
      }
      at.next = back.next;                    //@ bend
    }
    return leader.next;                       //@ end
  }
}
`,
        cpp: `
ListNode* usefulRides(ListNode* head) {
  ListNode leader(0, head);
  for (ListNode* at = &leader; at; at = at->next) {
    int sum = 0;                              //@ stand
    ListNode* back = at;                      //@ stand
    for (ListNode* node = at->next; node; node = node->next) {
      sum += node->value;                     //@ run
      if (sum == 0) back = node;              //@ run
    }
    at->next = back->next;                    //@ bend
  }
  return leader.next;                         //@ end
}
`,
      },
    },
    {
      id: 'cut-back',
      name: 'Cut back when a floor comes again',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each ride is noted once in the map, and it is struck out at most once. The map holds the rides that are left so far.',
      idea: [
        'Keep the floor the lift is at. For each floor on the way so far, a map holds the ride that ended there. At the start this is floor 0 with a leader in front of the list.',
        'If a ride ends at a new floor, note it. If the floor is in the map already, all rides since then were for nothing. Let the arrow of the noted ride lead behind the present one.',
        'The floors of the rides that went out must be struck from the map. The lift was there, but nothing on the way that is left leads there any more.',
      ],
      right: [
        'The map always describes the way that is left: each of its floors occurs once on it. If a floor comes a second time, the run between is cut out at once, and it holds again.',
        'Is it the longest run? If the same floor comes a third time, the next run is cut out at the same place. So in the end everything up to the last visit is gone.',
      ],
      use: 'When the rides come in one by one and the short list is needed at any moment. A route with detours can be shortened this way while somebody walks it.',
      views: { lift: { type: 'graph', directed: true, label: 'each ride as high as its last floor' }, map: { type: 'map', label: 'floor and the ride to it' } },
      *steps({ head }) {
        const n = head.length, look = shaft(head), floors = floorsOf(head), next = chain(n + 1), out = [], on = new Map([[0, 0]])
        const name = (i) => (i ? sign(head[i - 1]) : 'the leader')
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, lift: { ...look(next, out), tone: { gone: out, ...tone } }, map: { pairs: [...on].map(([f, i]) => [shown(f), i ? name(i) : 'L']), tone: lit } })
        yield draw('start', n ? 'The lift is at floor 0. Note the leader L for it.' : 'There is no ride. Only the leader is there.', { now: [0] }, { now: [0] })
        for (let i = 1; i <= n; i++) {
          const f = floors[i]
          if (!on.has(f)) { on.set(f, i); yield draw(['ride', 'fresh'], `${name(i)} goes to ${level(f)}. It is not in the map, so note it.`, { now: [i] }, { now: [shown(f)] }); continue }
          const before = on.get(f), run = from(before + 1, i + 1).filter((j) => !out.includes(j)), struck = run.filter((j) => j !== i)
          yield draw(['ride', 'known'], `${name(i)} goes to ${level(f)}. ${before ? `${name(before)} ended there too` : 'The lift began there'}, so ${run.length === 1 ? 'this ride was' : `the last ${run.length} rides were`} for nothing.`, { now: [i], pair: [before], bad: struck }, { pair: [shown(f)] })
          for (const j of struck) on.delete(floors[j])
          out.push(...run)
          next[before] = i < n ? i + 1 : null
          yield draw(struck.length ? ['strike', 'bend'] : 'bend', `${struck.length ? `Strike ${struck.map((j) => level(floors[j])).join(' and ')} from the map. ` : ''}The arrow of ${name(before)} leads ${i < n ? `to ${name(i + 1)}` : 'nowhere'} now.`, { now: [before] }, { now: [shown(f)] })
        }
        const stay = from(1, n + 1).filter((i) => !out.includes(i)), left = stay.map((i) => head[i - 1])
        yield draw('end', left.length ? `No ride is left. Behind the leader hangs ${listed(left)}.` : 'Nothing hangs behind the leader. Return an empty list.', { good: stay })
        return left
      },
      code: {
        python: `
def useful_rides(head):
    leader = ListNode(0, head)
    noted = {0: leader}                #@ start
    floor, node = 0, head
    while node:
        floor += node.value            #@ ride
        if floor not in noted:
            noted[floor] = node        #@ fresh
        else:
            before = noted[floor]      #@ known
            gone, at = before.next, floor
            while gone is not node:
                at += gone.value
                del noted[at]          #@ strike
                gone = gone.next
            before.next = node.next    #@ bend
        node = node.next
    return leader.next                 #@ end
`,
        js: `
function usefulRides(head) {
  const leader = new ListNode(0, head);
  const noted = new Map([[0, leader]]);       //@ start
  let floor = 0;
  for (let node = head; node; node = node.next) {
    floor += node.value;                      //@ ride
    if (!noted.has(floor)) {
      noted.set(floor, node);                 //@ fresh
      continue;
    }
    const before = noted.get(floor);          //@ known
    let at = floor;
    for (let gone = before.next; gone !== node; gone = gone.next) {
      at += gone.value;
      noted.delete(at);                       //@ strike
    }
    before.next = node.next;                  //@ bend
  }
  return leader.next;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode usefulRides(ListNode head) {
    ListNode leader = new ListNode(0, head);
    Map<Integer, ListNode> noted = new HashMap<>();
    noted.put(0, leader);                     //@ start
    int floor = 0;
    for (ListNode node = head; node != null; node = node.next) {
      floor += node.value;                    //@ ride
      if (!noted.containsKey(floor)) {
        noted.put(floor, node);               //@ fresh
        continue;
      }
      ListNode before = noted.get(floor);     //@ known
      int at = floor;
      for (ListNode gone = before.next; gone != node; gone = gone.next) {
        at += gone.value;
        noted.remove(at);                     //@ strike
      }
      before.next = node.next;                //@ bend
    }
    return leader.next;                       //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

ListNode* usefulRides(ListNode* head) {
  ListNode leader(0, head);
  unordered_map<int, ListNode*> noted;
  noted[0] = &leader;                         //@ start
  int floor = 0;
  for (ListNode* node = head; node; node = node->next) {
    floor += node->value;                     //@ ride
    if (!noted.count(floor)) {
      noted[floor] = node;                    //@ fresh
      continue;
    }
    ListNode* before = noted[floor];          //@ known
    int at = floor;
    for (ListNode* gone = before->next; gone != node; gone = gone->next) {
      at += gone->value;
      noted.erase(at);                        //@ strike
    }
    before->next = node->next;                //@ bend
  }
  return leader.next;                         //@ end
}
`,
      },
    },
    {
      id: 'last-visit',
      name: 'Jump to the last visit of each floor',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks, with one look into the map for each node. The map holds one node for each different floor.',
      idea: [
        'Walk along the list once and work out the floor after each ride. For each floor note the ride that ended there. A later one overwrites an earlier one, so in the end the map knows the last visit.',
        'On the second walk you come to a floor for the first time. Whatever happens until the last visit is for nothing. So let the arrow lead to the ride behind the last visit, and go on there.',
        'If a floor is visited only once, the arrow stays as it is. No question is needed.',
      ],
      right: [
        'Taking out a run with the sum 0 changes no floor behind it. That is why the floors of the first walk are still right in the second one, however much was taken out.',
        'From the first to the last visit of a floor is the longest run that begins there. After the jump this floor does not come again, so in the end every floor occurs once, and no run with the sum 0 is left.',
      ],
      use: 'The one to remember. It is short because nothing is ever struck out: overwriting does all the work.',
      views: { lift: { type: 'graph', directed: true, label: 'each ride as high as its last floor' }, map: { type: 'map', label: 'floor and the last ride to it' } },
      *steps({ head }) {
        const n = head.length, look = shaft(head), floors = floorsOf(head), next = chain(n + 1), out = [], last = new Map()
        const name = (i) => (i ? sign(head[i - 1]) : 'the leader')
        const draw = (at, say, tone = {}, lit = {}) => ({ at, say, lift: { ...look(next, out), tone: { gone: out, ...tone } }, map: { pairs: [...last].map(([f, i]) => [shown(f), i ? name(i) : 'L']), tone: lit } })
        for (let i = 0; i <= n; i++) {
          const f = floors[i], old = last.get(f)
          last.set(f, i)
          yield draw('note', !i ? 'First walk. The leader L stands for the start at floor 0. Note it.' : old === undefined ? `${name(i)} goes to ${level(f)}. Note it for this floor.` : `${name(i)} goes to ${level(f)} again. It takes the place of ${name(old)} in the map.`, { now: [i], pair: old === undefined ? [] : [old] }, { now: [shown(f)] })
        }
        for (let at = 0; at !== null; at = next[at]) {
          const f = floors[at], to = last.get(f), run = from(at + 1, to + 1), start = at ? '' : 'Second walk. '
          out.push(...run)
          next[at] = to < n ? to + 1 : null
          const goal = next[at] === null ? 'nowhere' : `to ${name(next[at])}`
          yield draw('bend', run.length ? `${start}At ${name(at)} the lift is at ${level(f)}. Its last visit is ${name(to)}. So ${name(at)} leads ${goal} now.` : `${start}At ${name(at)} the lift is at ${level(f)}, for the last time. So the arrow stays and leads ${goal}.`, { now: [at] }, { pair: [shown(f)] })
        }
        const stay = from(1, n + 1).filter((i) => !out.includes(i)), left = stay.map((i) => head[i - 1])
        yield draw('end', left.length ? `The end is reached. Behind the leader hangs ${listed(left)}.` : 'Nothing hangs behind the leader. Return an empty list.', { good: stay })
        return left
      },
      code: {
        python: `
def useful_rides(head):
    leader = ListNode(0, head)
    last, floor, node = {}, 0, leader
    while node:
        floor += node.value           #@ note
        last[floor] = node            #@ note
        node = node.next
    floor, node = 0, leader
    while node:
        floor += node.value           #@ bend
        node.next = last[floor].next  #@ bend
        node = node.next
    return leader.next                #@ end
`,
        js: `
function usefulRides(head) {
  const leader = new ListNode(0, head), last = new Map();
  let floor = 0;
  for (let node = leader; node; node = node.next) {
    floor += node.value;                //@ note
    last.set(floor, node);              //@ note
  }
  floor = 0;
  for (let node = leader; node; node = node.next) {
    floor += node.value;                //@ bend
    node.next = last.get(floor).next;   //@ bend
  }
  return leader.next;                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode usefulRides(ListNode head) {
    ListNode leader = new ListNode(0, head);
    Map<Integer, ListNode> last = new HashMap<>();
    int floor = 0;
    for (ListNode node = leader; node != null; node = node.next) {
      floor += node.value;                //@ note
      last.put(floor, node);              //@ note
    }
    floor = 0;
    for (ListNode node = leader; node != null; node = node.next) {
      floor += node.value;                //@ bend
      node.next = last.get(floor).next;   //@ bend
    }
    return leader.next;                   //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

ListNode* usefulRides(ListNode* head) {
  ListNode leader(0, head);
  unordered_map<int, ListNode*> last;
  int floor = 0;
  for (ListNode* node = &leader; node; node = node->next) {
    floor += node->value;                 //@ note
    last[floor] = node;                   //@ note
  }
  floor = 0;
  for (ListNode* node = &leader; node; node = node->next) {
    floor += node->value;                 //@ bend
    node->next = last[floor]->next;       //@ bend
  }
  return leader.next;                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes out only two neighbours that cancel out',
      js: `
function usefulRides(head) {
  const left = [];
  for (let node = head; node; node = node.next) {
    if (node.value === 0) continue;
    if (left.length && left.at(-1) + node.value === 0) left.pop();
    else left.push(node.value);
  }
  let made = null;
  for (let i = left.length - 1; i >= 0; i--) made = new ListNode(left[i], made);
  return made;
}
`,
    },
    {
      name: 'Forgets the start at floor 0',
      js: `
function usefulRides(head) {
  const last = new Map();
  let floor = 0;
  for (let node = head; node; node = node.next) last.set((floor += node.value), node);
  floor = 0;
  for (let node = head; node; node = node.next) node.next = last.get((floor += node.value)).next;
  return head;
}
`,
    },
    {
      name: 'Leaves the floors of the removed rides in the map',
      js: `
function usefulRides(head) {
  const leader = new ListNode(0, head), noted = new Map([[0, leader]]);
  let floor = 0;
  for (let node = head; node; node = node.next) {
    floor += node.value;
    if (noted.has(floor)) noted.get(floor).next = node.next;
    else noted.set(floor, node);
  }
  return leader.next;
}
`,
    },
    {
      name: 'Leads to the last visit, not behind it',
      js: `
function usefulRides(head) {
  const leader = new ListNode(0, head), last = new Map();
  let floor = 0;
  for (let node = leader; node; node = node.next) last.set((floor += node.value), node);
  floor = 0;
  for (let node = leader; node; node = node.next) {
    const to = last.get((floor += node.value));
    if (to !== node) { node.next = to; node = to; }
  }
  return leader.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at two neighbours only', text: 'A run can have any length. +3, −1, −2 adds up to 0 although no two neighbours cancel out. Only the running total shows such a run.', wrong: 'Takes out only two neighbours that cancel out', shows: { head: [3, -1, -2, 9] } },
    { title: 'Forgetting floor 0', text: 'A run can begin with the very first ride. Its floor before that is 0, and no ride has ended there. The leader stands for it, so the map has to begin with it.', wrong: 'Forgets the start at floor 0', shows: { head: [7, -7, 2] } },
    { title: 'Keeping floors that were cut out', text: 'Whoever cuts back right away has to strike the floors of the removed rides. Otherwise the map leads to a ride that is no longer in the list, and bending its arrow has no effect.', wrong: 'Leaves the floors of the removed rides in the map', shows: { head: [1, 1, -2, 1, 5, -5] } },
    { title: 'Off by one ride', text: 'The last visit of a floor is the ride that ends the run, so it has to go as well. The arrow leads to the ride behind it.', wrong: 'Leads to the last visit, not behind it', shows: { head: [4, 2, -2, 6] } },
  ],
  questions: [
    { q: 'What is new here beside sums of stretches in an array?', a: 'Finding the runs is the same: equal totals mean a sum of 0 between them. New is that something is taken out. In a list that is one bent arrow, however long the run is, and all totals behind it stay right.' },
    { q: 'Does the order in which runs go out make a difference?', a: 'It can. In 1, 2, −3, 3 either the first three or the last two can go. The first way leaves 3, the other one 1, 2. That is why the task says to go from the front and to take the longest run.' },
    { q: 'Why does the map not need a check in the second walk?', a: 'Every floor of the second walk was seen in the first one, so there is always an entry. If it is the present node itself, its arrow is set to where it leads already, and nothing changes.' },
    { q: 'What if the sum should be k instead of 0?', a: 'Then a run ends where the total is k more than at its start. But taking it out changes all totals behind it, so the idea of the last visit breaks. The nice behaviour belongs to the 0.' },
  ],
  related: ['count-stretches-with-given-sum', 'remove-every-value-that-repeats', 'longest-stretch-with-as-many-zeros-as-ones'],
}
