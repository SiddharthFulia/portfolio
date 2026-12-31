const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const stopsOf = (n) => `${n} ${n === 1 ? 'stop' : 'stops'}`
const zonesOf = (n) => `${n} ${n === 1 ? 'zone' : 'zones'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 205,
  title: 'Longest stretch with at most k kinds',
  also: ['longest substring with at most k distinct characters', 'fruit into baskets', 'longest subarray with k distinct values'],
  level: 'medium',
  tags: ['sliding window', 'hash map'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find the length of the longest run of neighbours in a list that holds no more than k different values.',

  task: [
    'A tram line winds through a town that is divided into fare zones. `zones` gives the zone of each stop, in the order of the line. The tram may leave a zone and come back to it later.',
    'Your ticket is good for `k` zones, whichever you like, and in these zones you may ride as often as you want. Return the largest number of stops in a row that lie in at most `k` different zones.',
  ],
  call: {
    name: 'longestRide',
    takes: {
      zones: { type: 'int[]', label: 'Zone of each stop', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Zones on the ticket k', min: 1, max: 100000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { zones: [1, 2, 1, 3, 1, 3, 3, 4, 3], k: 2 }, out: 5, why: 'The stops at the places 2 to 6 lie in the zones 1 and 3. That the tram changes between them three times does not matter.' },
    { in: { zones: [6, 6, 8, 6], k: 3 }, out: 4, why: 'The whole line has only two zones. A ticket for three covers it, and one zone stays unused.' },
    { in: { zones: [5, 4, 4, 9, 9, 9, 4], k: 1 }, out: 3, why: 'With a single zone, the longest run of equal numbers counts: the three stops in zone 9.' },
  ],
  limits: [
    { is: '1 to 100,000 stops', so: 'If each start rides on as far as the ticket goes, that can be billions of stops in all.' },
    { is: 'Zone numbers from 0 to 1,000,000,000', so: 'A list with one place for every possible zone would be far too long. A map holds only the zones that occur.' },
    { is: 'k from 1 to 100,000', so: 'The ticket may cover more zones than the line has. Then the answer is the whole line.' },
  ],
  hints: [
    'You ride and the ticket is full. Now the tram enters a new zone. Which stops at the beginning would you have to give up?',
    'Giving up one stop is often not enough: its zone may occur again further on. When is a zone really gone?',
    'Keep a window and count for each zone how many stops of it are inside. A zone whose count falls to 0 is off the ticket.',
  ],
  asks: {
    views: { zones: { type: 'row', label: 'zone of each stop' }, ticket: { type: 'set', label: 'zones on the ticket' } },
    *steps({ zones }) {
      const draw = (say, tone = {}, ride, ticket = [], chips = {}) => ({ say, zones: { cells: zones, tone, span: ride ? { ride } : {} }, ticket: { cells: ticket, tone: chips } })
      yield draw('Nine stops of a tram line, each number is a fare zone. Your ticket is good for two zones, and you want to ride as far as possible.')
      yield draw('From place 0 you can ride three stops, through the zones 1 and 2. Zone 3 would be the third one.', { pair: [0, 1, 2], bad: [3] }, [0, 2], [1, 2])
      yield draw('Coming back to a zone costs nothing: from place 2 the tram goes from 1 to 3, back to 1, and to 3 again.', { good: [2, 3, 4, 5, 6] }, [2, 6], [1, 3])
      yield draw('A ride cannot leave stops out. Zone 4 lies in the way to the last stop in zone 3.', { pair: [2, 3, 4, 5, 6], bad: [7], gone: [8] }, [2, 6], [1, 3])
      yield draw('These six stops lie in three zones, 2, 1 and 3. One too many, so the ride does not count.', { bad: [1, 2, 3, 4, 5, 6] }, [1, 6], [2, 1, 3], { bad: [2, 1, 3] })
      yield draw('Five stops are the most. Return this number, not the zones.', { good: [2, 3, 4, 5, 6] }, [2, 6], [1, 3], { good: [1, 3] })
    },
  },
  cases: [
    { name: 'One stop', in: { zones: [7], k: 1 } },
    { name: 'One zone and a ticket for two', in: { zones: [5, 5, 5, 5], k: 2 } },
    { name: 'Each stop in a zone of its own', in: { zones: [1, 2, 3, 4, 5, 6], k: 3 } },
    { name: 'To and fro between two zones', in: { zones: [1, 2, 1, 2, 1, 2, 3], k: 2 } },
    { name: 'The first zone comes back later', in: { zones: [1, 2, 2, 1, 3, 1, 3, 3], k: 2 } },
    { name: 'Seen again just before a new zone', in: { zones: [2, 3, 2, 1, 1, 1], k: 2 } },
    { name: 'The best ride is the last one', in: { zones: [1, 2, 3, 4, 4, 3, 4, 4], k: 2 } },
    { name: 'Two stops of the zone that has to go', in: { zones: [2, 2, 1, 3, 1, 4, 1], k: 2 } },
    { name: 'A ticket for everything', in: { zones: [3, 1, 2, 1], k: 100000 } },
    { name: 'Very large zone numbers', in: { zones: [1000000000, 0, 1000000000, 999999999], k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => (n > 10 ? { zones: r.ints(n, 0, n >> 3), k: Math.max(1, n >> 4) } : { zones: r.ints(n, 1, r.pick([2, 3, 4, 5])), k: r.int(1, 3) }),
  worst: (n) => ({ zones: Array.from({ length: n }, (_, i) => i % ((n >> 1) + 1)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'ride-from-each-stop',
      name: 'Ride from each stop',
      time: 'O(n²)', space: 'O(k)',
      cost: 'With a ticket for many zones, each of the n rides goes on for a large part of the line. The set holds at most k zones.',
      idea: [
        'Get on at the first stop with an empty ticket. At each stop, write its zone on the ticket if it is not there yet. If that would be one zone too many, the ride ends before this stop.',
        'Note its length, then start again one stop further along the line.',
      ],
      right: 'From a fixed first stop, the ride stops only where the zones really no longer fit. Riding on cannot help, because a zone that has been visited stays on the ticket. So each start gives its longest ride, and the best one is among them.',
      use: 'For short lines, or when k is so small that every ride ends soon.',
      views: { zones: { type: 'row', label: 'zone of each stop' }, ticket: { type: 'set', label: 'zones on the ticket' } },
      *steps({ zones, k }) {
        const n = zones.length
        let best = 0
        for (let start = 0; start < n; start++) {
          const ticket = new Set()
          let end = start
          while (end < n && (ticket.has(zones[end]) || ticket.size < k)) ticket.add(zones[end++])
          const long = end - start, more = long > best
          best = Math.max(best, long)
          yield { at: ['ride', 'best'], say: `Get on at place ${start}: ${stopsOf(long)} through ${ticket.size === 1 ? 'zone' : 'the zones'} ${listed([...ticket])}. ${end < n ? `Zone ${zones[end]} at place ${end} is one too many.` : 'The line ends here.'} ${more ? 'The best so far.' : `The best stays ${best}.`}`, vars: { start, best }, zones: { cells: zones, at: { start }, span: { ride: [start, end - 1] }, tone: { gone: range(0, start), [more ? 'good' : 'pair']: range(start, end), bad: end < n ? [end] : [] } }, ticket: { cells: ticket } }
        }
        yield { at: 'end', say: `You have got on at every stop once. The longest ride has ${stopsOf(best)}.`, vars: { best }, zones: { cells: zones }, ticket: { cells: [] } }
        return best
      },
      code: {
        python: `
def longest_ride(zones, k):
    best = 0
    for start in range(len(zones)):
        ticket = set()
        end = start
        while end < len(zones) and (zones[end] in ticket or len(ticket) < k):   #@ ride
            ticket.add(zones[end])                 #@ ride
            end += 1                               #@ ride
        best = max(best, end - start)              #@ best
    return best                                    #@ end
`,
        js: `
function longestRide(zones, k) {
  let best = 0;
  for (let start = 0; start < zones.length; start++) {
    const ticket = new Set();
    let end = start;
    while (end < zones.length && (ticket.has(zones[end]) || ticket.size < k)) {   //@ ride
      ticket.add(zones[end]);                      //@ ride
      end++;                                       //@ ride
    }
    best = Math.max(best, end - start);            //@ best
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRide(int[] zones, int k) {
    int best = 0, n = zones.length;
    for (int start = 0; start < n; start++) {
      Set<Integer> ticket = new HashSet<>();
      int end = start;
      while (end < n && (ticket.contains(zones[end]) || ticket.size() < k)) {   //@ ride
        ticket.add(zones[end]);                    //@ ride
        end++;                                     //@ ride
      }
      best = Math.max(best, end - start);          //@ best
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int longestRide(const vector<int>& zones, int k) {
  int best = 0, n = zones.size();
  for (int start = 0; start < n; start++) {
    unordered_set<int> ticket;
    int end = start;
    while (end < n && (ticket.count(zones[end]) || (int)ticket.size() < k)) {   //@ ride
      ticket.insert(zones[end]);                   //@ ride
      end++;                                       //@ ride
    }
    best = max(best, end - start);                 //@ best
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-stops-per-zone',
      name: 'A window that counts stops per zone',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each stop comes into the window once and leaves it at most once. The map never holds more than k + 1 zones.',
      idea: [
        'Keep a window of neighbouring stops, and in a map how many stops of each zone lie in it. The number of entries is the number of zones you need.',
        'Let the next stop in on the right. If the map now has more than k entries, let stops go on the left and lower their counts. When a count comes to 0, take the entry out: only then is this zone gone.',
        'As soon as k entries are left, the window is a valid ride again. Measure it.',
      ],
      right: 'If a stretch has too many zones, so has every longer one that contains it. A first stop that had to be given up is therefore of no use for any later end. For each last stop the window begins as early as the ticket allows, so the longest ride is measured when `right` stands at its last stop.',
      use: 'The usual way. The same loop fits other rules, such as “each value at most twice”, you only change the condition.',
      views: { zones: { type: 'row', label: 'zone of each stop' }, count: { type: 'map', label: 'stops per zone in the window' } },
      *steps({ zones, k }) {
        const n = zones.length, count = new Map()
        let left = 0, best = 0
        yield { at: 'begin', say: `The window is empty. It may hold ${k === 1 ? 'a single zone' : `up to ${zonesOf(k)}`}.`, vars: { left, best, k }, zones: { cells: zones }, count: { pairs: [] } }
        for (let right = 0; right < n; right++) {
          const zone = zones[right], known = count.has(zone)
          count.set(zone, (count.get(zone) ?? 0) + 1)
          const over = count.size > k
          if (over) {
            yield { at: 'take', say: `Zone ${zone} is new, and that makes ${count.size} zones. The ticket covers only ${k}, so a zone has to go.`, vars: { left, right, best }, zones: { cells: zones, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), pair: range(left, right), bad: [right] } }, count: { pairs: count, tone: { bad: [zone] } } }
            while (count.size > k) {
              const out = zones[left], rest = count.get(out) - 1
              if (rest) count.set(out, rest)
              else count.delete(out)
              left++
              yield { at: rest ? 'drop' : ['drop', 'gone'], say: rest ? `The stop at place ${left - 1} leaves. Zone ${out} still has ${stopsOf(rest)} in the window, so it stays on the ticket.` : `The stop at place ${left - 1} leaves. It was the last one of zone ${out}, so the zone is off the ticket.`, vars: { left, right, best }, zones: { cells: zones, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left - 1), bad: [left - 1], pair: range(left, right + 1) } }, count: { pairs: count, tone: rest ? { bad: [out] } : {} } }
            }
          }
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          yield { at: over ? 'best' : ['take', 'best'], say: `${over ? `The window fits the ticket again, with ${stopsOf(long)}` : known ? `Zone ${zone} is on the ticket already. The window has ${stopsOf(long)}` : `Zone ${zone} is new and still fits. The window has ${stopsOf(long)}`}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { left, right, best }, zones: { cells: zones, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), [more ? 'good' : 'pair']: range(left, right + 1) } }, count: { pairs: count, tone: { now: [zone] } } }
        }
        yield { at: 'end', say: `The last stop has been in the window. The longest ride has ${stopsOf(best)}.`, vars: { best }, zones: { cells: zones }, count: { pairs: count } }
        return best
      },
      code: {
        python: `
def longest_ride(zones, k):
    count = {}                                     #@ begin
    left = best = 0                                #@ begin
    for right, zone in enumerate(zones):
        count[zone] = count.get(zone, 0) + 1       #@ take
        while len(count) > k:
            count[zones[left]] -= 1                #@ drop
            if count[zones[left]] == 0:            #@ drop
                del count[zones[left]]             #@ gone
            left += 1                              #@ drop
        best = max(best, right - left + 1)         #@ best
    return best                                    #@ end
`,
        js: `
function longestRide(zones, k) {
  const count = new Map();                         //@ begin
  let left = 0, best = 0;                          //@ begin
  for (let right = 0; right < zones.length; right++) {
    count.set(zones[right], (count.get(zones[right]) ?? 0) + 1);   //@ take
    while (count.size > k) {
      const zone = zones[left++], rest = count.get(zone) - 1;   //@ drop
      if (rest > 0) count.set(zone, rest);         //@ drop
      else count.delete(zone);                     //@ gone
    }
    best = Math.max(best, right - left + 1);       //@ best
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRide(int[] zones, int k) {
    Map<Integer, Integer> count = new HashMap<>(); //@ begin
    int left = 0, best = 0;                        //@ begin
    for (int right = 0; right < zones.length; right++) {
      count.merge(zones[right], 1, Integer::sum);  //@ take
      while (count.size() > k) {
        int zone = zones[left++], rest = count.get(zone) - 1;   //@ drop
        if (rest > 0) count.put(zone, rest);       //@ drop
        else count.remove(zone);                   //@ gone
      }
      best = Math.max(best, right - left + 1);     //@ best
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int longestRide(const vector<int>& zones, int k) {
  unordered_map<int, int> count;                   //@ begin
  int left = 0, best = 0, n = zones.size();        //@ begin
  for (int right = 0; right < n; right++) {
    count[zones[right]]++;                         //@ take
    while ((int)count.size() > k) {
      int zone = zones[left++];                    //@ drop
      if (--count[zone] == 0) count.erase(zone);   //@ drop gone
    }
    best = max(best, right - left + 1);            //@ best
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'zone-not-seen-for-longest',
      name: 'Drop the zone not seen for longest',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each stop moves one entry to the end of the map, and at most one entry is taken off the front. Both take the same short time, however many zones there are.',
      idea: [
        'The window above gives up stop after stop until a zone is gone. Which one it will be can be known in advance: the zone whose last stop lies furthest to the left.',
        'So keep for each zone only the place of its last stop, and keep the entries in the order of these places. A zone that is met again moves to the end.',
        'If there is one zone too many, take the entry at the front. The window begins right behind the last stop of this zone.',
      ],
      right: 'To get rid of a zone, `left` has to pass its last stop. For the entry at the front that is the shortest way, for any other zone more stops would be lost. All other zones have a stop further right, so they stay, and exactly k zones are left. The window therefore begins as early as the ticket allows.',
      use: 'When the stops come in one after the other and are not kept: this way never looks back at an old stop, it needs only k + 1 entries.',
      views: { zones: { type: 'row', label: 'zone of each stop' }, last: { type: 'map', label: 'last place of each zone, oldest first' } },
      *steps({ zones, k }) {
        const n = zones.length, last = new Map()
        let left = 0, best = 0
        yield { at: 'begin', say: `Wanted is the longest ride through at most ${zonesOf(k)}. The map will hold the last stop of each zone, the oldest in front. It is still empty.`, vars: { left, best, k }, zones: { cells: zones }, last: { pairs: [] } }
        for (let right = 0; right < n; right++) {
          const zone = zones[right], before = last.get(zone)
          last.delete(zone)
          last.set(zone, right)
          const over = last.size > k
          if (over) {
            const [old, place] = [...last][0]
            yield { at: 'move', say: `Zone ${zone} goes to the end of the map as number ${last.size}, one too many. Zone ${old} stands in front: last seen at place ${place}, it is the first one that a window can lose.`, vars: { left, right, best }, zones: { cells: zones, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), pair: range(left, right), now: [right], bad: [place] } }, last: { pairs: last, tone: { now: [zone], bad: [old] } } }
            last.delete(old)
            left = place + 1
          }
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          const what = over ? `Zone ${zones[left - 1]} is taken out. The window begins at place ${left}, right behind that stop, and has ${stopsOf(long)}` : before === undefined ? `Zone ${zone} is new and there is room. Write down place ${right}. The window has ${stopsOf(long)}` : `Zone ${zone} was last seen at place ${before}, now at ${right}, so it moves to the end. The window has ${stopsOf(long)}`
          yield { at: over ? ['jump', 'best'] : ['move', 'best'], say: `${what}${more ? ', the best so far.' : `, the best stays ${best}.`}`, vars: { left, right, best }, zones: { cells: zones, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), [more ? 'good' : 'pair']: range(left, right + 1) } }, last: { pairs: last, tone: { now: [zone] } } }
        }
        yield { at: 'end', say: `Every stop was looked at once. The longest ride has ${stopsOf(best)}.`, vars: { best }, zones: { cells: zones }, last: { pairs: last } }
        return best
      },
      code: {
        python: `
from collections import OrderedDict

def longest_ride(zones, k):
    last = OrderedDict()                           #@ begin
    left = best = 0                                #@ begin
    for right, zone in enumerate(zones):
        last[zone] = right                         #@ move
        last.move_to_end(zone)                     #@ move
        if len(last) > k:
            _, place = last.popitem(last=False)    #@ jump
            left = place + 1                       #@ jump
        best = max(best, right - left + 1)         #@ best
    return best                                    #@ end
`,
        js: `
function longestRide(zones, k) {
  const last = new Map();                          //@ begin
  const front = last.entries();   // goes on to the oldest entry that is still there
  let left = 0, best = 0;                          //@ begin
  for (let right = 0; right < zones.length; right++) {
    last.delete(zones[right]);                     //@ move
    last.set(zones[right], right);                 //@ move
    if (last.size > k) {
      const [zone, place] = front.next().value;    //@ jump
      last.delete(zone);                           //@ jump
      left = place + 1;                            //@ jump
    }
    best = Math.max(best, right - left + 1);       //@ best
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRide(int[] zones, int k) {
    Map<Integer, Integer> last = new LinkedHashMap<>();   //@ begin
    int left = 0, best = 0;                        //@ begin
    for (int right = 0; right < zones.length; right++) {
      last.remove(zones[right]);                   //@ move
      last.put(zones[right], right);               //@ move
      if (last.size() > k) {
        int zone = last.keySet().iterator().next();   //@ jump
        left = last.remove(zone) + 1;              //@ jump
      }
      best = Math.max(best, right - left + 1);     //@ best
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <list>
#include <unordered_map>
#include <vector>
using namespace std;

int longestRide(const vector<int>& zones, int k) {
  list<int> order;                                 //@ begin
  unordered_map<int, list<int>::iterator> last;    //@ begin
  int left = 0, best = 0, n = zones.size();        //@ begin
  for (int right = 0; right < n; right++) {
    if (last.count(zones[right])) order.erase(last[zones[right]]);   //@ move
    last[zones[right]] = order.insert(order.end(), right);           //@ move
    if ((int)last.size() > k) {
      int place = order.front();                   //@ jump
      order.pop_front();                           //@ jump
      last.erase(zones[place]);
      left = place + 1;                            //@ jump
    }
    best = max(best, right - left + 1);            //@ best
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with an empty ticket at the zone that is one too many',
      js: `
function longestRide(zones, k) {
  let ticket = new Set(), run = 0, best = 0;
  for (const zone of zones) {
    if (!ticket.has(zone) && ticket.size === k) { ticket = new Set(); run = 0; }
    ticket.add(zone);
    run++;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Counts a zone again each time the tram comes back to it',
      js: `
function longestRide(zones, k) {
  let best = 0;
  for (let start = 0; start < zones.length; start++) {
    let parts = 1, end = start + 1;
    while (end < zones.length && parts + (zones[end] !== zones[end - 1]) <= k) { if (zones[end] !== zones[end - 1]) parts++; end++; }
    best = Math.max(best, end - start);
  }
  return best;
}
`,
    },
    {
      name: 'Crosses a zone out as soon as one of its stops leaves',
      js: `
function longestRide(zones, k) {
  const ticket = new Set();
  let left = 0, best = 0;
  for (let right = 0; right < zones.length; right++) {
    ticket.add(zones[right]);
    while (ticket.size > k) ticket.delete(zones[left++]);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Measures only rides that use up the whole ticket',
      js: `
function longestRide(zones, k) {
  const count = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < zones.length; right++) {
    count.set(zones[right], (count.get(zones[right]) ?? 0) + 1);
    while (count.size > k) {
      const zone = zones[left++], rest = count.get(zone) - 1;
      if (rest) count.set(zone, rest); else count.delete(zone);
    }
    if (count.size === k) best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Tearing up the ticket at the new zone', text: 'The last stops before the new zone often lie in a zone that may stay. Whoever begins again at the new zone gives them away. Only the stops up to the end of one old zone have to go.', wrong: 'Begins with an empty ticket at the zone that is one too many', shows: { zones: [2, 1, 1, 3, 3], k: 2 } },
    { title: 'Taking a set instead of counts', text: 'When a stop leaves the window, its zone may still have other stops inside. A set does not know that and lets the zone go too early. The window then holds more zones than allowed.', wrong: 'Crosses a zone out as soon as one of its stops leaves', shows: { zones: [2, 2, 1, 3, 3], k: 2 } },
    { title: 'Counting the changes and not the zones', text: 'Going from 1 to 3 and back to 1 are two changes, but still only two zones. What counts is how many different values the stretch has.', wrong: 'Counts a zone again each time the tram comes back to it', shows: { zones: [1, 3, 1, 3], k: 2 } },
    { title: 'Waiting until the ticket is full', text: 'At most k means that fewer are allowed. If the whole line has fewer zones than the ticket, a solution that only measures at exactly k zones answers 0.', wrong: 'Measures only rides that use up the whole ticket', shows: { zones: [6, 6, 8, 6], k: 3 } },
  ],
  questions: [
    { q: 'How do I get the longest stretch with exactly k different values?', a: 'Measure only when the map has exactly k entries, and say what to return if that never happens. For the longest one this small change is enough. Counting all such stretches is harder, because then more than one start belongs to each end.' },
    { q: 'What does the window do when k is 1?', a: 'It finds the longest run of equal values. Each change of the value empties the window up to the new one, and the map never holds more than one entry for long.' },
    { q: 'Does the window have to shrink in a loop?', a: 'For the length alone it does not. One step on the left for each step on the right is enough: the window then keeps its best length until a longer ride turns up. With the loop, the window is a valid ride at every moment, and that is easier to understand.' },
    { q: 'What do Map, dict and LinkedHashMap have to do with the order?', a: 'In JavaScript and Python a map remembers the order in which keys were put in, in Java the LinkedHashMap does. If a key is taken out and put in again, it stands at the end. That is all the last way needs. In C++ a list holds the order.' },
    { q: 'Can the answer be smaller than k?', a: 'Only if the line itself has fewer than k stops. Any k stops in a row lie in at most k zones, so a ride of k stops is always possible.' },
  ],
  related: ['longest-stretch-without-repeats', 'longest-stretch-of-one-letter-after-k-changes', 'store-that-forgets-what-was-used-longest-ago'],
}
