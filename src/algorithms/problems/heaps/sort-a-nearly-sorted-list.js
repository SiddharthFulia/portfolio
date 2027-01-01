const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`
const places = (n) => `${n} ${n === 1 ? 'place' : 'places'}`
const inOrder = (nums) => [...nums].sort((a, b) => a - b)
// The right place of the person at each place. Of equal tickets the one in front stays in front.
const rightPlaces = (nums) => { const to = []; range(0, nums.length).sort((a, b) => nums[a] - nums[b] || a - b).forEach((from, place) => { to[from] = place }); return to }
function rise(heap, i) {
  while (i && heap[i] < heap[(i - 1) >> 1]) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function sink(heap) {
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[first]) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 559,
  title: 'Sort a nearly sorted list',
  known: ['insertion sort', 'k-sorted list'],
  also: ['sort a k-sorted array', 'sort an almost sorted array', 'nearly sorted array'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['heap', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'In this list no number is more than k places away from where it belongs. Use that to sort it with less work.',

  task: [
    'People queue for a ferry in the order of their ticket numbers. On the way to the gate some have overtaken others, but not by much: nobody is more than `k` places away from the place where they belong. `tickets` holds the numbers as the people stand now.',
    'Bring the row back into order and return the numbers from the smallest to the largest. Families share a number, so the same one can occur several times. You may change the list you were given.',
  ],
  call: {
    name: 'putInOrder',
    takes: {
      tickets: { type: 'int[]', label: 'Tickets', min: 1, max: 1000000, least: 1, upTo: 50000, most: 10 },
      k: { type: 'int', label: 'Places away, k', min: 0, max: 1000, most: 6 },
    },
    gives: 'int[]',
    valid({ tickets, k }) {
      const to = rightPlaces(tickets), i = to.findIndex((p, from) => Math.abs(p - from) > k)
      return i < 0 ? undefined : `${tickets[i]} stands at place ${i} and belongs at place ${to[i]}. That is more than ${places(k)} away.`
    },
  },
  examples: [
    { in: { tickets: [12, 10, 15, 11, 17, 14, 16], k: 2 }, out: [10, 11, 12, 14, 15, 16, 17], why: 'The person with 11 stands at place 3 and belongs at place 1. Two places away is as far as it gets here.' },
    { in: { tickets: [3, 2, 1, 6, 5, 4], k: 2 }, out: [1, 2, 3, 4, 5, 6], why: 'Swapping 3 with 2 and then 3 with 1 is not enough. Even then 2 stands before 1.' },
    { in: { tickets: [8, 9, 9, 40], k: 0 }, out: [8, 9, 9, 40], why: 'With k = 0 everybody stands right already. Two people share the ticket 9.' },
  ],
  limits: [
    { is: '1 to 50,000 people', so: 'Sorted from scratch, as if nothing were known about them, they take about 780,000 comparisons.' },
    { is: 'k between 0 and 1,000', so: 'Whoever belongs at the front is one of the first 1,001 people. The other 48,999 need not be asked.' },
    { is: 'Ticket numbers from 1 to 1,000,000', so: 'Compare them as numbers. As texts, 1000 would come before 9.' },
  ],
  hints: [
    'Who can be the person that belongs at place 0? How far behind can this person stand at most?',
    'So the first one is the smallest among only a few. When this one has gone to the gate, among whom is the next one?',
    'From one step to the next, one person leaves the small group and one comes in. Which store gives you the smallest of a group without looking at everybody again?',
  ],
  asks: {
    views: { now: { type: 'row', label: 'tickets as the people stand', bars: true }, done: { type: 'row', label: 'the row afterwards', bars: true } },
    *steps({ tickets, k }) {
      const sorted = inOrder(tickets), draw = (say, tone = {}, end = {}, cells = []) => ({ say, vars: { k }, now: { cells: tickets, tone }, done: { cells, tone: end } })
      yield draw('Seven people in a row, each bar is a ticket number. They should stand from the smallest to the largest.')
      yield draw('In order, 11 is the second person. Now it stands at place 3 and belongs at place 1: two places away.', { now: [3] }, { good: [1] }, sorted)
      yield draw('17 stands at place 4 and belongs at place 6, two places away as well. Nobody is further away, that is what k = 2 promises.', { now: [4] }, { good: [6] }, sorted)
      yield draw('Going along the row once and swapping wrong neighbours gives the row below. That is not enough: 12 still stands before 11.', { pair: [0, 3] }, { bad: [1, 2] }, [10, 12, 11, 15, 14, 16, 17])
      yield draw('Wanted is the whole row in order. How it gets there is up to you, but the promise saves work.', {}, { good: range(0, sorted.length) }, sorted)
    },
  },
  cases: [
    { name: 'One person', in: { tickets: [5], k: 0 } },
    { name: 'Everybody stands right', in: { tickets: [2, 4, 6, 8, 10], k: 3 } },
    { name: 'k is larger than the row', in: { tickets: [3, 1, 2], k: 6 } },
    { name: 'The first belongs k places back', in: { tickets: [9, 1, 2, 3, 12], k: 3 } },
    { name: 'The last belongs k places forward', in: { tickets: [2, 5, 6, 7, 1], k: 4 } },
    { name: 'Neighbours have swapped', in: { tickets: [2, 1, 4, 3, 6, 5], k: 1 } },
    { name: 'Two and three digits', in: { tickets: [9, 100, 10, 101, 20], k: 2 } },
    { name: 'All with the same ticket', in: { tickets: [7, 7, 7, 7], k: 2 } },
    { name: 'Families, and four people inside', in: { tickets: [5, 1, 5, 3, 8, 8, 8], k: 3 } },
    { name: 'Smallest and largest tickets', in: { tickets: [1000000, 1, 1000000], k: 1 } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const size = n ?? r.int(1, 10), k = n ? Math.min(1000, n >> 1) : r.int(0, 4), high = n ? 1000000 : r.pick([9, 30, 120])
    const sorted = r.ints(size, 1, high).sort((a, b) => a - b), key = sorted.map((_, i) => i + r.int(0, k))
    return { tickets: range(0, size).sort((a, b) => key[a] - key[b] || b - a).map((i) => sorted[i]), k }
  },
  worst(n) {
    const k = Math.min(1000, n - 1), size = k + 1
    return { tickets: range(0, n).map((i) => { const from = i - (i % size), to = Math.min(n, from + size); return from + to - i }), k }
  },

  approaches: [
    {
      id: 'walk-back',
      name: 'Let everybody walk back to their place',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'n people, and none of them walks back more than k places. In a completely mixed row it would be up to n places.',
      idea: [
        'Go through the row from the front. Everybody before the current person is in order already. So let this person walk back past all with a larger number, and stop behind the first one whose number is not larger.',
        'This is the usual **insertion sort**, without any change. It notices by itself that the row is nearly right, because the walks are short.',
      ],
      right: [
        'After each person the front part of the row is in order, and at the end this part is the whole row.',
        'Why is no walk longer than k? Somebody stands at place i and belongs at i − k or later. So the i − k people with the smallest tickets are not larger. All of them stand before place i, because they are at most k places too far back. Of the i people in front, only k are left who can be larger.',
      ],
      use: 'When k is small, up to about 20. There is hardly anything simpler, and it needs no second list. Many sort functions switch to it for short pieces.',
      views: { tickets: { type: 'row', label: 'tickets', bars: true } },
      *steps({ tickets, k }) {
        yield { at: 'begin', say: `One person alone is always in order. ${tickets.length > 1 ? `Now one after the other comes, and nobody has to walk back more than ${places(k)}.` : 'And nobody else is there.'}`, vars: { k }, tickets: { cells: tickets, tone: { kept: [0] } } }
        for (let i = 1; i < tickets.length; i++) {
          const x = tickets[i]
          let to = i
          while (to && tickets[to - 1] > x) to--
          if (to === i) { yield { at: 'look', say: `${x} is not smaller than ${tickets[i - 1]} in front of it. So it stays where it is.`, vars: { k, i, ticket: x }, tickets: { cells: tickets, at: { i }, tone: { kept: range(0, i), now: [i] } } }; continue }
          yield { at: 'look', say: `${x} stands behind ${i - to > 3 ? `${people(i - to)} with larger tickets` : `${words(tickets.slice(to, i))}, and ${i - to === 1 ? 'that is' : 'both are'.replace('both', i - to === 2 ? 'both' : 'all three')} larger`}. It has to walk back ${places(i - to)}.`, vars: { k, i, ticket: x }, tickets: { cells: tickets, at: { i }, tone: { kept: range(0, to), pair: range(to, i), now: [i] } } }
          tickets.splice(i, 1); tickets.splice(to, 0, x)
          yield { at: ['walk', 'stop'], say: `The larger ones move up, and ${x} goes to place ${to}${to ? `, behind ${tickets[to - 1]}` : ', to the very front'}.`, vars: { k, i, ticket: x }, tickets: { cells: tickets, tone: { kept: range(0, i + 1).filter((j) => j !== to), now: [to] } } }
        }
        yield { at: 'end', say: 'Everybody has had a turn, so the whole row is in order.', vars: { k }, tickets: { cells: tickets, tone: { good: range(0, tickets.length) } } }
        return tickets
      },
      code: {
        python: `
def put_in_order(tickets, k):
    for i in range(1, len(tickets)):                #@ begin
        ticket, place = tickets[i], i
        while place > 0 and tickets[place - 1] > ticket:      #@ look
            tickets[place] = tickets[place - 1]     #@ walk
            place -= 1                              #@ walk
        tickets[place] = ticket                     #@ stop
    return tickets                                  #@ end
`,
        js: `
function putInOrder(tickets, k) {
  for (let i = 1; i < tickets.length; i++) {        //@ begin
    const ticket = tickets[i];
    let place = i;
    while (place > 0 && tickets[place - 1] > ticket) {        //@ look
      tickets[place] = tickets[place - 1];          //@ walk
      place--;                                      //@ walk
    }
    tickets[place] = ticket;                        //@ stop
  }
  return tickets;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] putInOrder(int[] tickets, int k) {
    for (int i = 1; i < tickets.length; i++) {      //@ begin
      int ticket = tickets[i], place = i;
      while (place > 0 && tickets[place - 1] > ticket) {      //@ look
        tickets[place] = tickets[place - 1];        //@ walk
        place--;                                    //@ walk
      }
      tickets[place] = ticket;                      //@ stop
    }
    return tickets;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> putInOrder(vector<int>& tickets, int k) {
  for (int i = 1; i < (int)tickets.size(); i++) {   //@ begin
    int ticket = tickets[i], place = i;
    while (place > 0 && tickets[place - 1] > ticket) {        //@ look
      tickets[place] = tickets[place - 1];          //@ walk
      place--;                                      //@ walk
    }
    tickets[place] = ticket;                        //@ stop
  }
  return tickets;                                   //@ end
}
`,
      },
    },
    {
      id: 'ask-the-next-few',
      name: 'Ask only the next k + 1 people',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: 'For each of the n places up to k + 1 people are asked for their ticket, though only one of them is new.',
      idea: [
        'Who belongs at place 0 stands at most k places away, so this person is among the first `k + 1`. Let these k + 1 into a small waiting room and send the smallest ticket through the gate.',
        'Then let the next person of the row in. Now the one for place 1 has to be inside, for the same reason. Go on like this. When the row outside is empty, the room empties step by step.',
      ],
      right: 'When the person for place p is wanted, everybody from the places 0 to p + k has been let in. The person who belongs at p is one of them, or has already left, and only p people have left: exactly those with smaller tickets, who belong further in front. So the smallest one inside is the right one.',
      use: 'To see what the promise is worth. It does not matter how long the row is, a small room is enough. For a large k, the next way asks fewer people.',
      views: { tickets: { type: 'row', label: 'row outside' }, room: { type: 'row', label: 'waiting room', index: false }, out: { type: 'row', label: 'through the gate' } },
      *steps({ tickets, k }) {
        const n = tickets.length, room = tickets.slice(0, k + 1), out = []
        let next = room.length
        const draw = (at, say, tone = {}, outTone = {}) => ({ at, say, vars: { k, next }, tickets: { cells: tickets, tone: { gone: range(0, next) } }, room: { cells: room, tone }, out: { cells: out, tone: outTone } })
        yield draw('fill', `Who belongs at place 0 stands at most ${places(k)} away. So let ${room.length === n ? 'everybody' : `the first ${people(k + 1)}`} in, the right one is among them.`)
        while (room.length) {
          let least = 0
          for (let i = 1; i < room.length; i++) if (room[i] < room[least]) least = i
          const x = room[least]
          yield draw('ask', room.length === 1 ? `Only ${x} is left inside.` : `Place ${out.length}: ask all ${room.length} inside. ${x} is the smallest ticket.`, { pair: range(0, room.length), good: [least] })
          out.push(x)
          if (next < n) {
            room[least] = tickets[next++]
            yield draw('enter', `${x} goes through the gate, and ${room[least]} comes in from the row.`, { now: [least] }, { good: [out.length - 1] })
          } else {
            const last = room.pop()
            if (least < room.length) room[least] = last
            yield draw('leave', `${x} goes through the gate. Nobody is left outside, so ${room.length ? `${people(room.length)} remain${room.length === 1 ? 's' : ''} inside` : 'the room is empty now'}.`, {}, { good: [out.length - 1] })
          }
        }
        yield draw('end', `All ${n === 1 ? 'is' : `${n} are`} through the gate, in order.`, {}, { good: range(0, n) })
        return out
      },
      code: {
        python: `
def put_in_order(tickets, k):
    room = tickets[:k + 1]                          #@ fill
    upcoming, out = len(room), []                   #@ fill
    while room:
        least = 0                                   #@ ask
        for i in range(1, len(room)):               #@ ask
            if room[i] < room[least]:               #@ ask
                least = i
        out.append(room[least]) #@ enter leave
        if upcoming < len(tickets):
            room[least] = tickets[upcoming]         #@ enter
            upcoming += 1                           #@ enter
        else:
            room[least] = room[-1]                  #@ leave
            room.pop()                              #@ leave
    return out                                      #@ end
`,
        js: `
function putInOrder(tickets, k) {
  const room = tickets.slice(0, k + 1), out = [];   //@ fill
  let next = room.length;                           //@ fill
  while (room.length > 0) {
    let least = 0;                                  //@ ask
    for (let i = 1; i < room.length; i++) {         //@ ask
      if (room[i] < room[least]) least = i;         //@ ask
    }
    out.push(room[least]); //@ enter leave
    if (next < tickets.length) {
      room[least] = tickets[next++];                //@ enter
    } else {
      room[least] = room[room.length - 1];          //@ leave
      room.pop();                                   //@ leave
    }
  }
  return out;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] putInOrder(int[] tickets, int k) {
    int n = tickets.length, inside = Math.min(k + 1, n);     //@ fill
    int[] room = Arrays.copyOf(tickets, inside), out = new int[n];     //@ fill
    int next = inside;
    for (int place = 0; place < n; place++) {
      int least = 0;                                //@ ask
      for (int i = 1; i < inside; i++) {            //@ ask
        if (room[i] < room[least]) least = i;       //@ ask
      }
      out[place] = room[least]; //@ enter leave
      if (next < n) {
        room[least] = tickets[next++];              //@ enter
      } else {
        room[least] = room[inside - 1];             //@ leave
        inside--;                                   //@ leave
      }
    }
    return out;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> putInOrder(const vector<int>& tickets, int k) {
  int n = tickets.size(), next = min(k + 1, n);     //@ fill
  vector<int> room(tickets.begin(), tickets.begin() + next), out;      //@ fill
  while (!room.empty()) {
    int least = 0;                                  //@ ask
    for (int i = 1; i < (int)room.size(); i++) {    //@ ask
      if (room[i] < room[least]) least = i;         //@ ask
    }
    out.push_back(room[least]); //@ enter leave
    if (next < n) {
      room[least] = tickets[next++];                //@ enter
    } else {
      room[least] = room.back();                    //@ leave
      room.pop_back();                              //@ leave
    }
  }
  return out;                                       //@ end
}
`,
      },
    },
    {
      id: 'heap-of-k-plus-one',
      name: 'Keep the next k + 1 people in a heap',
      time: 'O(n log k)', space: 'O(k)', growth: false,
      cost: 'Each person enters the heap once and leaves it once. It never holds more than k + 1 people, so it has about log k levels.',
      idea: [
        'The room is the same: k + 1 people, and the smallest ticket goes through the gate. But asking everybody again each time is a waste, because all but one have been asked before.',
        'So let them stand in a **heap**: a tree in which nobody is larger than the two below. Then the smallest is always on top. When it leaves, the new person takes the top and sinks, always changing places with the smaller one below, until nobody below is smaller.',
      ],
      right: 'A heap has the smallest of its values on top, so the same people go through the gate as if everybody were asked. And the promise says that the next one is always among the k + 1 inside. Only one branch of the tree is touched per person, the order of the others does not matter yet.',
      use: 'When k is larger than about 20 and still much smaller than the row. It also works when people keep coming and nobody knows how many there will be.',
      views: { tickets: { type: 'row', label: 'row outside' }, heap: { type: 'heap', label: 'inside, the smallest ticket on top' }, out: { type: 'row', label: 'through the gate' } },
      *steps({ tickets, k }) {
        const n = tickets.length, heap = [], out = []
        let next = Math.min(k + 1, n)
        for (const x of tickets.slice(0, next)) rise(heap, heap.push(x) - 1)
        const draw = (at, say, tone = {}, outTone = {}) => ({ at, say, vars: { k, next }, tickets: { cells: tickets, tone: { gone: range(0, next) } }, heap: { cells: heap, tone }, out: { cells: out, tone: outTone } })
        yield draw('fill', `Who belongs at place 0 is among the first ${k + 1 > n ? n : k + 1}. Let ${next === 1 ? 'this one' : 'them'} into the heap, and the smallest ticket comes to the top: ${heap[0]}.`, { good: [0] })
        while (next < n) {
          const top = heap[0], x = tickets[next]
          out.push(top)
          yield draw('out', `${top} is on top. Everybody up to place ${next - 1} has been let in, and nobody from further back can belong here. So ${top} goes to place ${out.length - 1}.`, { good: [0] }, { good: [out.length - 1] })
          heap[0] = x; next++
          sink(heap)
          const at = heap.lastIndexOf(x)
          yield draw('swap', `${x} comes in and takes the top. ${heap.length === 1 ? 'It is alone there.' : heap[0] === x ? 'Nobody below is smaller, so it stays there.' : `It sinks below ${heap[0]}, and only this branch was looked at.`}`, { now: [at] }, {})
        }
        yield draw('rest', `Nobody is left outside. ${heap.length === 1 ? 'The last one goes' : `The ${heap.length} inside go`} through the gate now, always the top first.`)
        while (heap.length) {
          const top = heap[0], last = heap.pop()
          if (heap.length) { heap[0] = last; sink(heap) }
          out.push(top)
          yield draw('rest', `${top} goes to place ${out.length - 1}. ${heap.length ? `${last === heap[0] ? `${last} takes the top and stays there` : `${last} takes the top and sinks below ${heap[0]}`}.` : 'The heap is empty.'}`, heap.length ? { now: [heap.lastIndexOf(last)] } : {}, { good: [out.length - 1] })
        }
        yield draw('end', `The row is in order, and never were more than ${people(Math.min(k + 1, n))} inside.`, {}, { good: range(0, n) })
        return out
      },
      code: {
        python: `
import heapq

def put_in_order(tickets, k):
    heap = tickets[:k + 1]                          #@ fill
    heapq.heapify(heap)                             #@ fill
    out = []
    for ticket in tickets[k + 1:]:
        out.append(heap[0])                         #@ out
        heapq.heapreplace(heap, ticket)             #@ swap
    while heap:                                     #@ rest
        out.append(heapq.heappop(heap))             #@ rest
    return out                                      #@ end
`,
        js: `
function putInOrder(tickets, k) {
  const heap = tickets.slice(0, k + 1).sort((a, b) => a - b);   // sorted is a heap   //@ fill
  const out = [];
  for (let next = k + 1; next < tickets.length; next++) {
    out.push(heap[0]);                              //@ out
    heap[0] = tickets[next];                        //@ swap
    sink(heap);                                     //@ swap
  }
  while (heap.length > 0) {                         //@ rest
    out.push(heap[0]);                              //@ rest
    const last = heap.pop();                        //@ rest
    if (heap.length > 0) {
      heap[0] = last;
      sink(heap);
    }
  }
  return out;                                       //@ end
}

// The top is new: it changes places with the smaller one below, until it fits
function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] putInOrder(int[] tickets, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    int n = tickets.length, place = 0;
    int[] out = new int[n];
    for (int next = 0; next < n; next++) {
      if (next > k) out[place++] = heap.poll();     //@ out
      heap.add(tickets[next]);                      //@ fill swap
    }
    while (!heap.isEmpty()) {                       //@ rest
      out[place++] = heap.poll();                   //@ rest
    }
    return out;                                     //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> putInOrder(const vector<int>& tickets, int k) {
  priority_queue<int, vector<int>, greater<int>> heap;
  vector<int> out;
  for (int next = 0; next < (int)tickets.size(); next++) {
    if (next > k) {
      out.push_back(heap.top());                    //@ out
      heap.pop();                                   //@ out
    }
    heap.push(tickets[next]);                       //@ fill swap
  }
  while (!heap.empty()) {                           //@ rest
    out.push_back(heap.top());                      //@ rest
    heap.pop();                                     //@ rest
  }
  return out;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks through once and swaps neighbours that stand wrong',
      js: `
function putInOrder(tickets, k) {
  for (let i = 1; i < tickets.length; i++) {
    if (tickets[i - 1] > tickets[i]) [tickets[i - 1], tickets[i]] = [tickets[i], tickets[i - 1]];
  }
  return tickets;
}
`,
    },
    {
      name: 'Keeps only k people in the room, not k + 1',
      js: `
function putInOrder(tickets, k) {
  const size = Math.max(1, k), room = tickets.slice(0, size), out = [];
  for (let next = size; room.length; next++) {
    const at = room.indexOf(Math.min(...room));
    out.push(room[at]);
    if (next < tickets.length) room[at] = tickets[next]; else room.splice(at, 1);
  }
  return out;
}
`,
    },
    {
      name: 'Sorts each block of k + 1 people for itself',
      js: `
function putInOrder(tickets, k) {
  const out = [];
  for (let i = 0; i < tickets.length; i += k + 1) out.push(...tickets.slice(i, i + k + 1).sort((a, b) => a - b));
  return out;
}
`,
    },
    {
      name: 'Sorts the numbers as if they were texts',
      js: `
function putInOrder(tickets, k) {
  return tickets.sort();
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting in one person too few', text: 'Somebody who is k places away stands at place k, and that is the person number k + 1. With a room for k people the right one is still outside, and somebody else goes through the gate first.', wrong: 'Keeps only k people in the room, not k + 1', shows: { tickets: [2, 3, 1], k: 2 } },
    { title: 'Sorting block by block', text: 'The people do not stay inside the blocks. Somebody from the beginning of the second block may belong into the first one. The group has to move on person by person.', wrong: 'Sorts each block of k + 1 people for itself', shows: { tickets: [1, 3, 2], k: 1 } },
    { title: 'Swapping neighbours only once', text: 'In one walk a small number comes forward by a single place. That is enough for k = 1 and for nothing more.', wrong: 'Walks through once and swaps neighbours that stand wrong', shows: { tickets: [3, 2, 1], k: 2 } },
    { title: 'Forgetting who is still inside', text: 'When the row outside is empty, up to k + 1 people are left in the heap. They have to go through the gate too, always the top first and not in the order in which the heap stores them.' },
    { title: 'Calling sort without saying how', text: 'In JavaScript `sort()` without a rule compares numbers as texts, so 100 comes before 9. Give it `(a, b) => a - b`.', wrong: 'Sorts the numbers as if they were texts', shows: { tickets: [9, 100, 10], k: 1 } },
  ],
  questions: [
    { q: 'Why not call the sort function and be done?', a: 'For a row that lies in memory this is fine and often the quickest to write. The heap is worth it when the row is very long, k is small, or the numbers come in one after another and you cannot wait for the last one.' },
    { q: 'Where do nearly sorted lists come from?', a: 'From things that were in order once and then travelled: messages that take different ways through a network, or notes of several machines whose clocks are a little apart. Each is late by a moment, but not by hours.' },
    { q: 'What if I do not know k?', a: 'Then take the walk back. It needs no k and is quick by itself when everybody is near the right place. A k that is too large does no harm to the heap either, it only gets a few levels higher.' },
    { q: 'Do sort functions notice that a list is nearly sorted?', a: 'Some do. The one of Python, and the one of Java for objects, looks for stretches that are in order already and merges them. With many small swaps these stretches are short. Even so it gains a lot: with a small k it needs only about a third of the comparisons of a mixed row.' },
    { q: 'Why is the smallest of k + 1 people never too early?', a: 'Because everybody outside stands more than k places behind the next free place, so they belong further back. If somebody smaller stood outside, this person would be more than k places away, and the promise rules that out.' },
  ],
  related: ['three-simple-ways-to-sort', 'k-th-largest-in-a-stream'],
}
