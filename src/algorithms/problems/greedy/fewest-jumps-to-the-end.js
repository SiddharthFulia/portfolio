const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const stops = (a, b) => (a === b ? `stop ${a}` : `the stops ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const sold = (n) => (n === 1 ? '1 ticket' : `${n} tickets`)
// The first stop that nobody can get to, or -1
const gapIn = (tickets) => { let far = 0; for (let i = 0; i < tickets.length; i++) { if (i > far) return i; far = Math.max(far, i + tickets[i]) } return -1 }

export default {
  rank: 359,
  title: 'Fewest jumps to the end',
  also: ['jump game II', 'minimum number of jumps', 'fewest tickets'],
  level: 'medium',
  tags: ['greedy', 'dynamic programming', 'breadth-first search'],
  topics: [],
  about: 'Every stop of a line sells one kind of ticket, good for a certain number of stops. Get to the last stop with as few as possible.',

  task: [
    'A bus line has stops numbered from 0. Each stop sells only one kind of ticket: with the one from stop `i` you may ride up to `tickets[i]` stops further. You can get off earlier, but then the ticket is used up, and you have to buy the one that is sold where you stand.',
    'You are at stop 0 and want to go to the last stop. Return the smallest number of tickets you need. The last stop can always be reached somehow. If the line has only one stop, the answer is 0.',
  ],
  call: {
    name: 'fewestTickets',
    takes: { tickets: { type: 'int[]', label: 'Stops each ticket is good for', min: 0, max: 100000, least: 1, upTo: 20000, most: 9 } },
    gives: 'int',
    valid({ tickets }) {
      const gap = gapIn(tickets)
      if (gap >= 0) return `Nobody can get to stop ${gap}. Make a ticket before it good for more stops.`
    },
  },
  examples: [
    { in: { tickets: [4, 4, 1, 3, 1, 1, 2, 1, 0] }, out: 3, why: 'Ride to stop 3, from there to stop 6, and from there to stop 8. Riding to stop 4 at once looks better, but costs 4 tickets in all.' },
    { in: { tickets: [2, 3, 1, 1, 4] }, out: 2, why: 'Get off at stop 1, although the first ticket would go on to stop 2. The ticket sold at stop 1 leads to the end.' },
    { in: { tickets: [5, 1, 1, 0] }, out: 1, why: 'The first ticket is good for more stops than there are.' },
  ],
  limits: [
    { is: '1 to 20,000 stops', so: 'Comparing each stop with all stops before it is 200 million steps. One walk along the line is enough.' },
    { is: 'A ticket is good for 0 to 100,000 stops', so: 'It may go far past the end of the line, so cut it off at the last stop.' },
  ],
  hints: [
    'Which stops can you get to with one ticket? They lie side by side. And which ones with two?',
    'Write the smallest number of tickets above each stop. How do these numbers change from left to right?',
    'All stops that need the same number form a zone. To know where the next zone ends you need just one thing from the current one: how far its best ticket goes.',
  ],
  asks: {
    views: { tickets: { type: 'row', label: 'tickets: how many stops each one is good for' } },
    *steps({ tickets }) {
      const draw = (say, tone = {}) => ({ say, tickets: { cells: tickets, tone } })
      yield draw('Nine stops, numbered 0 to 8. The number at a stop is how many stops you can ride with the ticket sold there.', { now: [0] })
      yield draw('At stop 0 you buy a 4. You may get off at stop 1, 2, 3 or 4, as you like.', { now: [0], pair: [1, 2, 3, 4] })
      yield draw('Getting off at stop 1 does not leave 3 stops on the ticket. It is used up, and you buy the next one there.', { gone: [0], now: [1], bad: [2, 3, 4] })
      yield draw('0, 4, 5, 6, 8 arrives. A ticket at each of 0, 4, 5 and 6 makes 4. That is not the smallest number.', { pair: [0, 4, 5, 6, 8] })
      yield draw('0, 3, 6, 8 arrives with 3 tickets, and 2 are never enough. Return 3, only the number.', { good: [0, 3, 6, 8] })
    },
  },
  cases: [
    { name: 'Only one stop', in: { tickets: [0] } },
    { name: 'Two stops', in: { tickets: [1, 0] } },
    { name: 'One stop at a time', in: { tickets: [1, 1, 1, 1, 0] } },
    { name: 'The zone ends on the last stop', in: { tickets: [2, 1, 2, 0, 0] } },
    { name: 'One stop too far for one ticket', in: { tickets: [3, 1, 1, 1, 0] } },
    { name: 'A large number that is far behind', in: { tickets: [5, 3, 0, 0, 1, 2, 0, 0] } },
    { name: 'Far past the end', in: { tickets: [1, 100000, 1, 1, 1] } },
    { name: 'The best ticket is in the middle', in: { tickets: [4, 1, 5, 1, 1, 1, 1, 0] } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 9)) {
    const most = n > 9 ? r.pick([30, 200]) : r.pick([2, 3, 4]), tickets = range(0, n).map(() => r.int(0, most))
    let far = 0
    for (let i = 0; i < n; i++) { if (far <= i && !tickets[i]) tickets[i] = r.int(1, 2); far = Math.max(far, i + tickets[i]) }
    return { tickets }
  },
  worst: (n) => ({ tickets: range(0, n).map(() => 1) }),

  approaches: [
    {
      id: 'fewest-for-each-stop',
      name: 'The fewest tickets for each stop',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each stop all stops before it are looked at. For 20,000 stops that makes 200 million looks. The table has one entry for each stop.',
      idea: [
        'Ask the question for every stop and not only for the last one: `fewest[i]` is the smallest number of tickets that brings you to stop `i`. Stop 0 needs none.',
        'For the ticket on which you arrive at stop `i`, look at all stops before it. Each one whose ticket is good for the way to `i` is a place where you might have bought it. Take the one with the smallest number, and add 1.',
      ],
      right: 'The last ticket was bought somewhere, at a stop j from which it reaches i. The tickets up to j must be as few as possible, or they could be exchanged for fewer. So the answer for i is `fewest[j]` + 1 for some j, and as all j are compared, the best one is among them. Buses only go forward, so all these entries are filled in already.',
      use: 'When tickets have different prices. The table can take them in, the walk by zones cannot. Closed stops are no problem for either way: let them sell a 0.',
      views: { tickets: { type: 'row', label: 'tickets' }, fewest: { type: 'row', label: 'fewest: tickets needed to get to this stop' } },
      *steps({ tickets }) {
        const n = tickets.length, fewest = [0], from = []
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, tickets: { cells: tickets, tone }, fewest: { cells: fewest, tone: marks } })
        yield draw('begin', `${n > 1 ? `Wanted is the smallest number of tickets for stop ${n - 1}. Work it out for every stop on the way. ` : ''}You are at stop 0 already, so \`fewest\` begins with 0.`, {}, { now: [0] }, { good: [0] })
        for (let i = 1; i < n; i++) {
          const fits = range(0, i).filter((j) => j + tickets[j] >= i), j = fits.reduce((a, b) => (fewest[b] < fewest[a] ? b : a))
          fewest.push(fewest[j] + 1)
          from[i] = j
          yield draw(['look', 'write'], fits.length === 1 ? `Stop ${i}: only the ticket from stop ${j} gets this far. ${fewest[j]} tickets up to there and one more: ${fewest[i]}.` : `Stop ${i}: the tickets from the stops ${spoken(fits)} get this far. Fewest are needed for stop ${j}, that is ${fewest[j]}. One more makes ${fewest[i]}.`, { i, 'fewest[i]': fewest[i] }, { now: [i], pair: fits }, { pair: fits.filter((k) => k !== j), kept: [j], good: [i] })
        }
        const way = [n - 1]
        while (way[0] > 0) way.unshift(from[way[0]])
        yield draw('end', n > 1 ? `The last entry is the answer: ${fewest[n - 1]}. Going back from it to the stops that were chosen gives the ride ${way.join(', ')}.` : 'There is no other stop. The answer is 0.', { answer: fewest[n - 1] }, { good: way }, { good: [n - 1] })
        if (n > 2) yield draw('end', 'Look along the row: the numbers never fall. Equal ones stand together and form zones, one for each further ticket.', { answer: fewest[n - 1] }, {}, { kept: range(0, n).filter((i) => fewest[i] % 2 === 0), pair: range(0, n).filter((i) => fewest[i] % 2) })
        return fewest[n - 1]
      },
      code: {
        python: `
def fewest_tickets(tickets):
    fewest = [0]                                     #@ begin
    for i in range(1, len(tickets)):
        best = len(tickets)
        for j in range(i):                           #@ look
            if j + tickets[j] >= i and fewest[j] < best:   #@ look
                best = fewest[j]
        fewest.append(best + 1)                      #@ write
    return fewest[-1]                                #@ end
`,
        js: `
function fewestTickets(tickets) {
  const fewest = [0];                                //@ begin
  for (let i = 1; i < tickets.length; i++) {
    let best = tickets.length;
    for (let j = 0; j < i; j++) {                    //@ look
      if (j + tickets[j] >= i && fewest[j] < best) { //@ look
        best = fewest[j];
      }
    }
    fewest.push(best + 1);                           //@ write
  }
  return fewest[tickets.length - 1];                 //@ end
}
`,
        java: `
class Solution {
  static int fewestTickets(int[] tickets) {
    int n = tickets.length;
    int[] fewest = new int[n];                       //@ begin
    for (int i = 1; i < n; i++) {
      int best = n;
      for (int j = 0; j < i; j++) {                  //@ look
        if (j + tickets[j] >= i && fewest[j] < best) {   //@ look
          best = fewest[j];
        }
      }
      fewest[i] = best + 1;                          //@ write
    }
    return fewest[n - 1];                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestTickets(const vector<int>& tickets) {
  int n = tickets.size();
  vector<int> fewest(n, 0);                          //@ begin
  for (int i = 1; i < n; i++) {
    int best = n;
    for (int j = 0; j < i; j++) {                    //@ look
      if (j + tickets[j] >= i && fewest[j] < best) { //@ look
        best = fewest[j];
      }
    }
    fewest[i] = best + 1;                            //@ write
  }
  return fewest[n - 1];                              //@ end
}
`,
      },
    },
    {
      id: 'zone-after-zone',
      name: 'Zone after zone, one for each ticket',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every stop is looked at once, and three numbers are kept.',
      idea: [
        'With one ticket you get to all stops up to some point. Call them zone 1. Zone 2 are the stops behind it that need a second ticket, and so on. The answer is the number of the zone in which the last stop lies.',
        'Walk through the current zone and note in `far` how far the best of its tickets goes. `zoneEnd` is the last stop of the zone. When the walk arrives there, everything up to `far` can be reached with one ticket more. That is the next zone.',
      ],
      right: 'Nobody has to decide where to get off. The zone holds every stop that `count` tickets can reach, so one of its tickets is the best to go on with, and `far` is where that one leads. A stop behind `far` cannot be reached with one more ticket, whatever you did before. A rule that decides at once can go wrong: riding as far as possible leads to stop 4 in the first example, and its ticket is good for one stop only.',
      use: 'When all tickets cost the same. The usual answer.',
      views: { tickets: { type: 'row', label: 'tickets, with this zone and the next one' }, zones: { type: 'row', label: 'number of the zone each stop lies in', index: false } },
      *steps({ tickets }) {
        const n = tickets.length, zones = tickets.map(() => '')
        let count = 0, zoneEnd = 0, far = 0, start = 0
        zones[0] = 0
        const draw = (at, say, tone = {}, marks = {}, ahead = false) => ({ at, say, vars: { count, zoneEnd, far }, tickets: { cells: tickets, tone, span: ahead ? { zone: [start, Math.min(zoneEnd, n - 1)], next: far > zoneEnd ? [zoneEnd + 1, Math.min(far, n - 1)] : [1, 0] } : { zone: [start, Math.min(zoneEnd, n - 1)], next: [1, 0] } }, zones: { cells: zones, tone: marks } })
        yield draw('begin', n > 1 ? 'Which stops can be reached with 0 tickets? Only stop 0, so that is zone 0. `far` will say how far one ticket more can lead.' : 'There is only stop 0, and it needs no ticket.', { now: [0] }, { good: [0] })
        for (let i = 0; i < n - 1; i++) {
          const to = i + tickets[i], more = to > far, old = far
          far = Math.max(far, to)
          yield draw('look', more ? `The ticket at stop ${i} leads up to ${i} + ${tickets[i]} = ${to}${old > zoneEnd ? `, farther than ${old}` : ''}. So \`far\` is ${to}.` : `The ticket at stop ${i} leads to ${to} at most. That is no farther than ${far}, so it is not needed.`, { gone: range(start, i), [more ? 'good' : 'now']: [i] }, {}, true)
          if (i === zoneEnd) {
            count++
            start = zoneEnd + 1
            zoneEnd = far
            const end = Math.min(far, n - 1)
            for (let k = start; k <= end; k++) zones[k] = count
            yield draw('next', `Zone ${count - 1} is done. Its best ticket goes to stop ${far}, so ${sold(count)} ${count === 1 ? 'leads' : 'lead'} to ${stops(start, end)}: zone ${count}.`, { pair: range(start, end + 1) }, { good: range(start, end + 1) })
            if (zoneEnd >= n - 1) break
          }
        }
        yield draw('end', `Stop ${n - 1} lies in zone ${count}. So ${count === 1 ? '1 ticket is' : `${count} tickets are`} needed, and fewer are not enough.`, { good: [n - 1] }, { good: [n - 1] })
        return count
      },
      code: {
        python: `
def fewest_tickets(tickets):
    count = zone_end = far = 0                   #@ begin
    for i in range(len(tickets) - 1):
        far = max(far, i + tickets[i])           #@ look
        if i == zone_end:                        #@ next
            count += 1                           #@ next
            zone_end = far                       #@ next
            if zone_end >= len(tickets) - 1:
                break
    return count                                 #@ end
`,
        js: `
function fewestTickets(tickets) {
  const last = tickets.length - 1;
  let count = 0, zoneEnd = 0, far = 0;           //@ begin
  for (let i = 0; i < last; i++) {
    far = Math.max(far, i + tickets[i]);         //@ look
    if (i === zoneEnd) {                         //@ next
      count++;                                   //@ next
      zoneEnd = far;                             //@ next
      if (zoneEnd >= last) break;
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestTickets(int[] tickets) {
    int last = tickets.length - 1;
    int count = 0, zoneEnd = 0, far = 0;         //@ begin
    for (int i = 0; i < last; i++) {
      far = Math.max(far, i + tickets[i]);       //@ look
      if (i == zoneEnd) {                        //@ next
        count++;                                 //@ next
        zoneEnd = far;                           //@ next
        if (zoneEnd >= last) break;
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestTickets(const vector<int>& tickets) {
  int last = (int)tickets.size() - 1;
  int count = 0, zoneEnd = 0, far = 0;           //@ begin
  for (int i = 0; i < last; i++) {
    far = max(far, i + tickets[i]);              //@ look
    if (i == zoneEnd) {                          //@ next
      count++;                                   //@ next
      zoneEnd = far;                             //@ next
      if (zoneEnd >= last) break;
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rides as far as each ticket allows',
      js: `
function fewestTickets(tickets) {
  let i = 0, count = 0;
  while (i < tickets.length - 1) {
    let step = tickets[i];
    while (step > 1 && i + step < tickets.length - 1 && tickets[i + step] === 0) step--;
    i += Math.max(1, step);
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Gets off where the largest number is sold',
      js: `
function fewestTickets(tickets) {
  const last = tickets.length - 1;
  let i = 0, count = 0;
  while (i < last) {
    count++;
    if (i + tickets[i] >= last) break;
    let best = i + 1;
    for (let j = i + 1; j <= i + tickets[i]; j++) if (tickets[j] > tickets[best]) best = j;
    i = best;
  }
  return count;
}
`,
    },
    {
      name: 'Walks to the last stop itself and counts one zone too many',
      js: `
function fewestTickets(tickets) {
  let count = 0, zoneEnd = 0, far = 0;
  for (let i = 0; i < tickets.length; i++) {
    far = Math.max(far, i + tickets[i]);
    if (i === zoneEnd) { count++; zoneEnd = far; }
  }
  return count;
}
`,
    },
    {
      name: 'Buys a new ticket whenever one goes farther',
      js: `
function fewestTickets(tickets) {
  let count = 0, far = 0;
  for (let i = 0; i < tickets.length - 1 && far < tickets.length - 1; i++) {
    if (i + tickets[i] > far) { count++; far = i + tickets[i]; }
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Riding as far as possible each time', text: 'What counts is not where you get off but how far the next ticket leads from there. One stop earlier there may be a much better one.', wrong: 'Rides as far as each ticket allows', shows: { tickets: [2, 3, 1, 1, 0] } },
    { title: 'Looking for the largest number', text: 'A 3 at stop 1 leads to stop 4, a 2 at stop 3 leads to stop 5. Compare `i + tickets[i]`, the stop you get to, and not the number on the ticket.', wrong: 'Gets off where the largest number is sold', shows: { tickets: [3, 3, 0, 2, 1, 0] } },
    { title: 'Letting the loop run up to the last stop', text: 'With a single stop, the walk would buy a ticket that nobody needs. Without the `break` that happens whenever a zone ends on the last stop. Stop one place earlier.', wrong: 'Walks to the last stop itself and counts one zone too many', shows: { tickets: [0] } },
    { title: 'Counting each time `far` grows', text: 'That a better ticket was seen does not mean that you buy it. Within a zone `far` may grow several times, and only one ticket is bought.', wrong: 'Buys a new ticket whenever one goes farther', shows: { tickets: [2, 2, 2, 0, 0] } },
  ],
  questions: [
    { q: 'What do the zones have to do with breadth-first search?', a: 'They are its levels. See each stop as a point with an edge to every stop its ticket reaches. A breadth-first search finds first all points one edge away, then all that are two away. Here each level is a stretch of the line, so two borders replace the whole queue.' },
    { q: 'How do I find out where to get off?', a: 'Keep the table from the first way and note for each stop where the last ticket was bought. Or, in the walk by zones, remember the stop at which `far` got its value: when the zone ends, that is where the next ticket is bought.' },
    { q: 'What if the last stop cannot be reached?', a: 'Then at some zone end `far` is still equal to `zoneEnd`: no ticket leads out of the zone. Test for that and return -1, or the walk opens zones that do not exist.' },
    { q: 'What if the tickets have prices?', a: 'Then few tickets need not be cheap. Take the table, and store the smallest price for each stop instead of the smallest number. This is a shortest way in a graph in which all edges lead forward.' },
    { q: 'Could I start at the end and look for the earliest stop that gets there?', a: 'Yes, that is right too: the stop farthest away whose ticket reaches the goal can never be a worse choice than a nearer one. But each search begins at stop 0 again, so with many short tickets it takes n² steps.' },
  ],
  related: ['can-the-end-be-reached'],
}
