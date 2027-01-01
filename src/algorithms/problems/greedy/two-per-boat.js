const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const boatsAre = (n) => `${n} ${n === 1 ? 'boat' : 'boats'}`

export default {
  rank: 151,
  title: 'Two per boat',
  also: ['boats to save people', 'pairs under a weight limit'],
  level: 'medium',
  sections: ['two-pointers'],
  tags: ['greedy', 'sorting', 'two pointers'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'A boat takes two people at most and only a certain weight. How few boats bring a whole group across the river?',

  task: [
    'A group stands at a river. `people` names the weight of each person, and every boat carries at most `limit`. Besides that a boat has only two seats, so a third person never gets in, however light.',
    'All cross at the same time. Return the smallest number of boats that is enough. Nobody is heavier than `limit`, so everyone can cross at least alone. For an empty group the answer is 0.',
  ],
  call: {
    name: 'fewestBoats',
    takes: {
      people: { type: 'int[]', label: 'Weights', min: 1, max: 1000000, least: 0, upTo: 20000, most: 7 },
      limit: { type: 'int', label: 'A boat carries', min: 1, max: 1000000, most: 999 },
    },
    gives: 'int',
    valid({ people, limit }) {
      const heavy = people.find((x) => x > limit)
      if (heavy !== undefined) return `A person of ${heavy} is too heavy for a boat that carries ${limit}.`
    },
  },
  examples: [
    { in: { people: [50, 80, 60, 70, 90, 35], limit: 120 }, out: 4, why: '80 with 35 and 70 with 50. For 90 and for 60 nobody is left who would fit beside them.' },
    { in: { people: [40, 40, 40], limit: 120 }, out: 2, why: 'By weight all three could go together, but there are only two seats.' },
    { in: { people: [30, 90, 70, 10], limit: 100 }, out: 2, why: '90 with 10 and 70 with 30. Both boats carry exactly what they can.' },
  ],
  limits: [
    { is: '0 to 20,000 people', so: 'Searching the shore for each person is up to 400 million looks. Sorting takes about 300,000 steps.' },
    { is: 'Weights from 1 up to the limit, which is 1,000,000 at most', so: 'Two weights together are 2,000,000 at most, so an `int` is enough.', met: ({ people, limit }) => limit === 1000000 && people.includes(1000000) && people.includes(1) },
  ],
  hints: [
    'Think of the heaviest person. They need a boat in any case. Who can sit beside them?',
    'If not even the lightest person fits beside the heaviest, what does that mean for everyone else?',
    'And if the lightest one does fit, can it ever be a mistake to put these two together? Sort the weights and look at both ends.',
  ],
  asks: {
    views: { people: { type: 'row', label: 'people on the shore' }, boats: { type: 'grid', label: 'boats' } },
    *steps({ people }) {
      const draw = (say, tone = {}, boats = [], mark = {}) => ({ say, people: { cells: people, tone }, boats: { rows: boats, tone: mark } })
      yield draw('Six people with their weights. A boat carries 120 and has two seats.')
      yield draw('50 and 70 weigh exactly 120. They can share a boat.', { good: [0, 3] }, [[50, 70]], { good: [[0, 0], [0, 1]] })
      yield draw('90 and 35 cannot. Together they weigh 125.', { kept: [0, 3], bad: [4, 5] }, [[50, 70], [90, 35]], { kept: [[0, 0], [0, 1]], bad: [[1, 0], [1, 1]] })
      yield draw('A boat for each one works, but six are more than needed.', { gone: range(0, 6) }, people.map((x) => [x]))
      yield draw('Four boats are enough: 50 with 70, 80 with 35, and 90 and 60 each alone.', { good: range(0, 6) }, [[50, 70], [80, 35], [90], [60]], { good: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0]] })
      yield draw('Three boats would have to be full with two people each, and 90 has no partner. So the answer is 4.', { now: [4] }, [[50, 70], [80, 35], [90], [60]], { now: [[2, 0]] })
    },
  },
  cases: [
    { name: 'An empty group', in: { people: [], limit: 50 } },
    { name: 'One person', in: { people: [50], limit: 50 } },
    { name: 'Everyone needs a boat', in: { people: [6, 7, 9, 8], limit: 10 } },
    { name: 'Neighbours by weight are a bad match', in: { people: [1, 2, 3, 4], limit: 5 } },
    { name: 'One heavy person, many light ones', in: { people: [9, 1, 1, 1, 1], limit: 10 } },
    { name: 'The middle one is left over', in: { people: [2, 5, 8], limit: 10 } },
    { name: 'One, two and three digits', in: { people: [9, 100, 101, 10], limit: 110 } },
    { name: 'As heavy as possible', in: { people: [1000000, 1, 999999], limit: 1000000 } },
    { name: 'Everybody fills a boat alone', in: { people: [1, 1, 1], limit: 1 } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    const limit = n ? 1000000 : r.int(8, 20)
    return { people: r.ints(n ?? r.int(0, 7), 1, limit), limit }
  },
  worst: (n) => ({ people: range(0, n).map((i) => 1 + ((i * 7919) % n)), limit: n }),

  approaches: [
    {
      id: 'heaviest-with-best-partner',
      name: 'Find the best partner for the heaviest',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For every boat the shore is searched twice, once for the heaviest person and once for a partner. There are at most n boats.',
      idea: [
        'The heaviest person is the hardest to place, so they go first. Put them into a boat and see how much weight is left for the second seat.',
        'Now look for the heaviest among the others who still fits. That uses the boat as well as possible. If nobody fits, the boat leaves with one person. Go on like this until the shore is empty.',
      ],
      right: 'Take any best plan and call the partner found here P. If P sits elsewhere in that plan, let P swap with the person who sits beside the heaviest. That person weighs no more than P, so the other boat does not get heavier, and the first one is allowed. If the heaviest sat alone, P moves over, and the other boat only gets lighter. The number of boats stays the same.',
      use: 'For small groups, or when the heaviest person should get the heaviest partner who still fits. The boats are few then, but not filled evenly.',
      views: { people: { type: 'row', label: 'people on the shore' }, boats: { type: 'grid', label: 'boats' } },
      *steps({ people, limit }) {
        const away = [], boats = []
        const heaviest = (room) => { let best = -1; for (let i = 0; i < people.length; i++) if (!away.includes(i) && people[i] <= room && (best < 0 || people[i] > people[best])) best = i; return best }
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars: { boats: boats.length, ...vars }, people: { cells: people, tone: { gone: away.filter((i) => !Object.values(tone).flat().includes(i)), ...tone } }, boats: { rows: boats, tone: { now: boats.length && at !== 'end' ? boats.at(-1).map((_, k) => [boats.length - 1, k]) : [] } } })
        while (away.length < people.length) {
          const first = heaviest(limit), room = limit - people[first]
          away.push(first)
          boats.push([people[first]])
          const last = away.length === people.length
          yield draw(last ? ['first', 'count'] : 'first', last ? `Only one person is left, with ${people[first]}. They take a boat alone.` : `The heaviest on the shore weighs ${people[first]}. In this boat there is room for ${room} more.`, { room, boats: boats.length - (last ? 0 : 1) }, { now: [first] })
          const second = heaviest(room)
          if (second >= 0) {
            away.push(second)
            boats.at(-1).push(people[second])
            yield draw(['second', 'count'], `The heaviest who fits beside them weighs ${people[second]}. Together that is ${people[first] + people[second]} of ${limit}.`, { room }, { now: [first], good: [second] })
          } else if (away.length < people.length) {
            yield draw(['search', 'count'], `Nobody on the shore weighs ${room} or less. The boat leaves with one person.`, { room }, { now: [first], bad: range(0, people.length).filter((i) => !away.includes(i)) })
          }
        }
        yield draw('end', people.length ? `The shore is empty. It took ${boatsAre(boats.length)}.` : 'Nobody wants to cross, so no boat is needed.')
        return boats.length
      },
      code: {
        python: `
def fewest_boats(people, limit):
    away = [False] * len(people)

    def heaviest(room):
        best = -1
        for i, weight in enumerate(people):       #@ search
            if not away[i] and weight <= room:    #@ search
                if best < 0 or weight > people[best]:       #@ search
                    best = i
        return best

    boats = seated = 0
    while seated < len(people):
        first = heaviest(limit)                   #@ first
        away[first] = True                        #@ first
        second = heaviest(limit - people[first])  #@ second
        if second >= 0:                           #@ second
            away[second] = True                   #@ second
        seated += 2 if second >= 0 else 1
        boats += 1                                #@ count
    return boats                                  #@ end
`,
        js: `
function fewestBoats(people, limit) {
  const away = people.map(() => false);
  let boats = 0, seated = 0;
  while (seated < people.length) {
    const first = heaviest(people, away, limit);  //@ first
    away[first] = true;                           //@ first
    const second = heaviest(people, away, limit - people[first]);   //@ second
    if (second >= 0) away[second] = true;         //@ second
    seated += second >= 0 ? 2 : 1;
    boats++;                                      //@ count
  }
  return boats;                                   //@ end
}

function heaviest(people, away, room) {
  let best = -1;
  for (let i = 0; i < people.length; i++) {       //@ search
    if (!away[i] && people[i] <= room) {          //@ search
      if (best < 0 || people[i] > people[best]) best = i;           //@ search
    }
  }
  return best;
}
`,
        java: `
class Solution {
  static int fewestBoats(int[] people, int limit) {
    boolean[] away = new boolean[people.length];
    int boats = 0, seated = 0;
    while (seated < people.length) {
      int first = heaviest(people, away, limit);  //@ first
      away[first] = true;                         //@ first
      int second = heaviest(people, away, limit - people[first]);   //@ second
      if (second >= 0) away[second] = true;       //@ second
      seated += second >= 0 ? 2 : 1;
      boats++;                                    //@ count
    }
    return boats;                                 //@ end
  }

  static int heaviest(int[] people, boolean[] away, int room) {
    int best = -1;
    for (int i = 0; i < people.length; i++) {     //@ search
      if (!away[i] && people[i] <= room) {        //@ search
        if (best < 0 || people[i] > people[best]) best = i;         //@ search
      }
    }
    return best;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int heaviest(const vector<int>& people, const vector<bool>& away, int room) {
  int best = -1, n = people.size();
  for (int i = 0; i < n; i++) {                   //@ search
    if (!away[i] && people[i] <= room) {          //@ search
      if (best < 0 || people[i] > people[best]) best = i;           //@ search
    }
  }
  return best;
}

int fewestBoats(const vector<int>& people, int limit) {
  int n = people.size(), boats = 0, seated = 0;
  vector<bool> away(n, false);
  while (seated < n) {
    int first = heaviest(people, away, limit);    //@ first
    away[first] = true;                           //@ first
    int second = heaviest(people, away, limit - people[first]);     //@ second
    if (second >= 0) away[second] = true;         //@ second
    seated += second >= 0 ? 2 : 1;
    boats++;                                      //@ count
  }
  return boats;                                   //@ end
}
`,
      },
    },
    {
      id: 'heaviest-with-lightest',
      name: 'Heaviest with lightest, from both ends',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting costs n log n. After that every boat moves one or both pointers, so there are at most n more steps. The space is for the sorted copy.',
      idea: [
        'Sort the people by weight. One pointer stands at the lightest, one at the heaviest person who is still on the shore.',
        'For each boat ask one thing: do these two fit together? If so, both go. If not, the heaviest goes alone. Either way one more boat leaves, and you are done when the pointers have passed each other.',
      ],
      right: 'If even the lightest does not fit beside the heaviest, nobody does, so this boat with one person is needed in every plan. If the lightest fits, look at a best plan in which the two sit apart. Let their partners share a boat instead: the partner of the heaviest fitted beside the heaviest, so they also fit beside the partner of the lightest, who weighs no more. No boat is added.',
      use: 'As a rule. It needs no search for the best partner, only the two ends of the sorted list.',
      views: { people: { type: 'row', label: 'people, by weight' }, boats: { type: 'grid', label: 'boats' } },
      *steps({ people, limit }) {
        const sorted = [...people].sort((a, b) => a - b), boats = []
        let light = 0, heavy = sorted.length - 1
        const draw = (at, say, tone = {}, pointers = {}) => ({ at, say, vars: { boats: boats.length }, people: { cells: sorted, at: pointers, tone }, boats: { rows: boats, tone: { now: boats.length && at !== 'end' ? boats.at(-1).map((_, k) => [boats.length - 1, k]) : [] } } })
        yield draw('sort', sorted.length ? 'Sort by weight. The pointers stand at the lightest and at the heaviest person.' : 'There is nobody to sort.', {}, sorted.length ? { light, heavy } : {})
        while (light <= heavy) {
          const a = sorted[light], b = sorted[heavy], gone = [...range(0, light), ...range(heavy + 1, sorted.length)], at = { light, heavy }
          if (light === heavy) {
            boats.push([b])
            yield draw('alone', `Only the one of ${b} is left. They take the last boat.`, { gone, now: [heavy] }, at)
          } else if (a + b <= limit) {
            boats.push([b, a])
            yield draw('both', `${b} + ${a} = ${a + b}, and ${limit} are allowed. The two go together.`, { gone, good: [light, heavy] }, at)
            light++
          } else {
            boats.push([b])
            yield draw('alone', `${b} + ${a} = ${a + b} is more than ${limit}. If the lightest does not fit, nobody does. ${b} goes alone.`, { gone, bad: [light], now: [heavy] }, at)
          }
          heavy--
        }
        yield draw('end', `Everyone is on the water, in ${boatsAre(boats.length)}.`.replace('Everyone is on the water, in 0 boats', 'Nobody has to cross, so the answer is 0'), { gone: range(0, sorted.length) })
        return boats.length
      },
      code: {
        python: `
def fewest_boats(people, limit):
    weights = sorted(people)                      #@ sort
    light, heavy = 0, len(weights) - 1            #@ sort
    boats = 0
    while light <= heavy:
        if weights[light] + weights[heavy] <= limit:        #@ both
            light += 1                            #@ both
        heavy -= 1                                #@ alone
        boats += 1                                #@ alone
    return boats                                  #@ end
`,
        js: `
function fewestBoats(people, limit) {
  const weights = [...people].sort((a, b) => a - b);        //@ sort
  let light = 0, heavy = weights.length - 1;      //@ sort
  let boats = 0;
  while (light <= heavy) {
    if (weights[light] + weights[heavy] <= limit) {         //@ both
      light++;                                    //@ both
    }
    heavy--;                                      //@ alone
    boats++;                                      //@ alone
  }
  return boats;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBoats(int[] people, int limit) {
    int[] weights = people.clone();
    Arrays.sort(weights);                         //@ sort
    int light = 0, heavy = weights.length - 1;    //@ sort
    int boats = 0;
    while (light <= heavy) {
      if (weights[light] + weights[heavy] <= limit) {       //@ both
        light++;                                  //@ both
      }
      heavy--;                                    //@ alone
      boats++;                                    //@ alone
    }
    return boats;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestBoats(vector<int> people, int limit) {
  sort(people.begin(), people.end());             //@ sort
  int light = 0, heavy = (int)people.size() - 1;  //@ sort
  int boats = 0;
  while (light <= heavy) {
    if (people[light] + people[heavy] <= limit) {           //@ both
      light++;                                    //@ both
    }
    heavy--;                                      //@ alone
    boats++;                                      //@ alone
  }
  return boats;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts people together as they stand in the list',
      js: `
function fewestBoats(people, limit) {
  let boats = 0;
  for (let i = 0; i < people.length; i++) {
    if (i + 1 < people.length && people[i] + people[i + 1] <= limit) i++;
    boats++;
  }
  return boats;
}
`,
    },
    {
      name: 'Pairs neighbours in the sorted list',
      js: `
function fewestBoats(people, limit) {
  const sorted = [...people].sort((a, b) => a - b);
  let boats = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (i + 1 < sorted.length && sorted[i] + sorted[i + 1] <= limit) i++;
    boats++;
  }
  return boats;
}
`,
    },
    {
      name: 'Divides the whole weight by the limit',
      js: `
function fewestBoats(people, limit) {
  return Math.ceil(people.reduce((a, b) => a + b, 0) / limit);
}
`,
    },
    {
      name: 'Lets in as many as the weight allows',
      js: `
function fewestBoats(people, limit) {
  const room = [];
  for (const x of [...people].sort((a, b) => b - a)) {
    const i = room.findIndex((free) => free >= x);
    if (i < 0) room.push(limit - x); else room[i] -= x;
  }
  return room.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Seating neighbours of the sorted list together', text: 'Two light people in one boat waste a chance: they were the only ones who could have sat beside somebody heavy. With 1, 2, 3, 4 and a limit of 5 this rule needs three boats, and two are enough.', wrong: 'Pairs neighbours in the sorted list', shows: { people: [1, 2, 3, 4], limit: 5 } },
    { title: 'Taking people as they stand', text: 'Whoever happens to stand side by side need not be a good match. The order of the list says nothing about the weights, so sort first.', wrong: 'Puts people together as they stand in the list', shows: { people: [80, 60, 40, 20], limit: 100 } },
    { title: 'Calculating with the whole weight', text: 'The total divided by the limit only tells you how many boats are needed **at least**. People cannot be split, and a boat with one heavy person may leave half empty.', wrong: 'Divides the whole weight by the limit', shows: { people: [60, 60, 60], limit: 100 } },
    { title: 'Forgetting the second rule', text: 'A boat has two seats. A third person must not get in, even if there is plenty of weight left.', wrong: 'Lets in as many as the weight allows', shows: { people: [40, 40, 40], limit: 120 } },
  ],
  questions: [
    { q: 'Is it not a waste to put the lightest with the heaviest?', a: 'It looks like one, because somebody heavier might fit too. But every seat counts the same here, however much weight is left. Whoever fits beside the heaviest also fits beside everyone lighter, so they find a place later.' },
    { q: 'Why do both approaches give the same number?', a: 'They may seat people differently, but each of them never uses more boats than a best plan. So both are best, only the pairs differ.' },
    { q: 'What happens when both pointers stand on the same person?', a: 'Then only one is left. The code may compare this person with themselves, and whatever comes out, exactly one boat is added and the loop ends.' },
    { q: 'What changes with three seats?', a: 'Then the exchange no longer works, and no quick way is known. Already with any number of seats and only the weight as a limit it is bin packing, a hard problem.' },
    { q: 'Can it be done without comparing weights to sort them?', a: 'If the limit is small, count how many people there are of each weight. The pointers then walk over the weights instead of over the people, in about n + limit steps.' },
  ],
}
