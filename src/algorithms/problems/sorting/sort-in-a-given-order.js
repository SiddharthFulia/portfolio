const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const parcelsOf = (n) => (n === 1 ? '1 parcel' : `${n} parcels`)
const rising = (list) => [...list].sort((a, b) => a - b)

export default {
  rank: 707,
  title: 'Sort in a given order',
  also: ['relative sort array', 'custom sort order', 'sort a list by the order of another list', 'sort by index in a second array'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['sorting', 'hash map', 'counting'],
  topics: ['sorting', 'hash-tables'],
  about: 'A second list says which value comes first, second and third. Sort by it, and put unknown values at the end, rising.',

  task: [
    'A courier drives the same round every morning. `route` holds the house numbers in the order in which the van passes them, each one once. `parcels` holds the house number on each parcel of the day.',
    'Return the parcels in the order in which they are handed out. Parcels for the same house stand side by side. Houses that are not on the route come after all others, the smallest number first. A house on the route without a parcel is passed by.',
  ],
  call: {
    name: 'orderByRoute',
    takes: {
      parcels: { type: 'int[]', label: 'Parcels', min: 1, max: 1000000, least: 0, upTo: 50000, most: 8 },
      route: { type: 'int[]', label: 'Route', min: 1, max: 1000000, least: 0, upTo: 1000, most: 6 },
    },
    gives: 'int[]',
    valid: ({ route }) => (new Set(route).size < route.length ? 'Route: every house may stand there only once.' : undefined),
  },
  examples: [
    { in: { parcels: [9, 4, 12, 7, 4, 25, 7, 2], route: [7, 12, 4] }, out: [7, 7, 12, 4, 4, 2, 9, 25], why: 'The van passes 7 first, then 12, then 4. Nobody drives to 9, 25 and 2, so they follow at the end, rising.' },
    { in: { parcels: [5, 30, 8, 30], route: [8, 6, 30] }, out: [8, 30, 30, 5], why: 'House 6 is on the route but gets nothing today. 5 is the smallest number and still comes last, because it is not on the route.' },
    { in: { parcels: [31, 8, 100], route: [] }, out: [8, 31, 100], why: 'Without a route every house is unknown. What is left is plain sorting.' },
  ],
  limits: [
    { is: '0 to 50,000 parcels', so: 'Sorting them takes about 16 comparisons for each parcel.' },
    { is: '0 to 1,000 different houses on the route', so: 'Walking through all parcels once for every house would be up to 50 million looks.' },
    { is: 'House numbers from 1 to 1,000,000', so: 'No number is negative. That helps when unknown houses need a place behind the route.' },
  ],
  hints: [
    'For two houses on the route, their numbers do not matter at all. What does decide which one comes first?',
    'Sorting works with any number you attach to a thing. Which number would you write on a parcel for the third house of the route?',
    'A parcel for an unknown house needs such a number as well. It has to be larger than every place on the route, and it has to rise with the house number.',
  ],
  asks: {
    views: { route: { type: 'row', label: 'route' }, parcels: { type: 'row', label: 'parcels' } },
    *steps({ parcels, route }) {
      const draw = (say, cells = parcels, tone = {}, way = {}) => ({ say, vars: {}, route: { cells: route, tone: way }, parcels: { cells, tone } })
      yield draw('The van passes house 7 first, then 12, then 4. In the depot lie eight parcels in no order.')
      yield draw('Both parcels for 7 go to the front. They are first because of the route, not because 7 is small.', parcels, { good: [3, 6] }, { good: [0] })
      yield draw('Plain sorting is wrong here: 2 and 4 would stand in front of 7.', rising(parcels), { bad: [0, 1, 2] })
      yield draw('9, 25 and 2 are not on the route. They may not get lost, they come last.', parcels, { pair: [0, 5, 7] })
      yield draw('Among themselves these three rise: 2, 9, 25. This is the answer.', [7, 7, 12, 4, 4, 2, 9, 25], { good: range(0, 5), pair: [5, 6, 7] })
    },
  },
  cases: [
    { name: 'No parcels', in: { parcels: [], route: [3, 1] } },
    { name: 'Nobody on the route', in: { parcels: [40, 6, 6, 13], route: [2, 5] } },
    { name: 'Everybody on the route', in: { parcels: [1, 2, 3, 3, 2, 1], route: [3, 1, 2] } },
    { name: 'All for one house', in: { parcels: [8, 8, 8], route: [9, 8] } },
    { name: 'Unknown numbers of different length', in: { parcels: [100, 9, 31, 10, 1000], route: [31] } },
    { name: 'The route falls', in: { parcels: [1, 5, 3, 4, 2], route: [5, 4, 3, 2, 1] } },
    { name: 'Smallest and largest numbers', in: { parcels: [999999, 1000000, 1, 1000000, 2], route: [1000000, 2] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 8)) {
    const top = n > 8 ? 99999 : r.pick([6, 12, 40]), stops = new Set(), m = n > 8 ? Math.min(1000, n) : r.int(0, 5)
    while (stops.size < m) stops.add(r.int(1, top))
    const route = r.shuffle([...stops])
    return { parcels: Array.from({ length: n }, () => (route.length && r.chance(0.6) ? r.pick(route) : r.int(1, top))), route }
  },
  worst: (n) => ({ parcels: Array.from({ length: n }, (_, i) => 99999 - i), route: Array.from({ length: Math.min(n, 1000) }, (_, i) => i + 1) }),

  approaches: [
    {
      id: 'walk-for-every-stop',
      name: 'Walk through the pile for every house',
      time: 'O(n · m + n log n)', space: 'O(n)',
      cost: 'n parcels and m houses on the route. Each house costs one walk through what is still lying there. At the end the rest is sorted.',
      idea: [
        'Do what a person in the depot would do. Take the first house of the route, walk through the whole pile and load every parcel for it. Then do the same for the second house, and so on.',
        'What still lies there at the end belongs to no house of the route. Sort it and load it last.',
      ],
      right: 'The houses are handled in the order of the route, so their parcels are loaded in that order. A parcel stays in the pile exactly as long as its own house has not been called. After the last house only unknown ones are left, and sorting puts them in the order the task asks for.',
      use: 'For a short route. With one or two houses nothing is quicker to write.',
      views: { route: { type: 'row', label: 'route' }, pile: { type: 'row', label: 'pile' }, load: { type: 'row', label: 'loaded so far' } },
      *steps({ parcels, route }) {
        const taken = new Set(), load = []
        yield { at: 'begin', say: `Nothing is loaded yet. ${parcels.length ? `${parcelsOf(parcels.length)} lie in the pile` : 'The pile is empty'}.`, vars: {}, route: { cells: route }, pile: { cells: parcels }, load: { cells: load } }
        for (const [i, stop] of route.entries()) {
          const found = range(0, parcels.length).filter((j) => parcels[j] === stop), left = range(0, parcels.length).filter((j) => !taken.has(j))
          for (const j of found) { taken.add(j); load.push(stop) }
          yield {
            at: found.length ? ['compare', 'take'] : 'compare', vars: { stop },
            say: found.length ? `Look at all ${left.length} that lie there: ${found.length === 1 ? 'one is' : `${found.length} are`} for house ${stop}. Load ${found.length === 1 ? 'it' : 'them'}.` : `${left.length ? `None of the ${left.length} in the pile is` : 'The pile is empty, so nothing is'} for house ${stop}. The van will pass it by.`,
            route: { cells: route, at: { stop: i }, tone: { gone: range(0, i), now: [i] } }, pile: { cells: parcels, tone: { gone: [...taken].filter((j) => !found.includes(j)), good: found } }, load: { cells: load, tone: { good: range(load.length - found.length, load.length) } },
          }
        }
        const rest = range(0, parcels.length).filter((j) => !taken.has(j)), sorted = rising(rest.map((j) => parcels[j]))
        yield { at: 'rest', say: rest.length ? `The route is done, and ${words(rest.map((j) => parcels[j]))} ${rest.length === 1 ? 'is' : 'are'} left. ${rest.length === 1 ? 'It goes' : `Sorted they go`} to the end.` : 'The route is done and nothing is left over.', vars: {}, route: { cells: route, tone: { gone: range(0, route.length) } }, pile: { cells: parcels, tone: { gone: [...taken], pair: rest } }, load: { cells: [...load, ...sorted], tone: { pair: range(load.length, parcels.length) } } }
        return [...load, ...sorted]
      },
      code: {
        python: `
def order_by_route(parcels, route):
    load, pile = [], parcels                     #@ begin
    for stop in route:
        later = []
        for house in pile:
            if house == stop:                    #@ compare
                load.append(house)               #@ take
            else:
                later.append(house)
        pile = later
    return load + sorted(pile)                   #@ rest
`,
        js: `
function orderByRoute(parcels, route) {
  const load = [];                               //@ begin
  let pile = [...parcels];                       //@ begin
  for (const stop of route) {
    const later = [];
    for (const house of pile) {
      if (house === stop) load.push(house);      //@ compare take
      else later.push(house);
    }
    pile = later;
  }
  return [...load, ...pile.sort((a, b) => a - b)];   //@ rest
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] orderByRoute(int[] parcels, int[] route) {
    int[] load = new int[parcels.length];        //@ begin
    int[] pile = parcels.clone();                //@ begin
    int loaded = 0, left = pile.length;
    for (int stop : route) {
      int later = 0;
      for (int i = 0; i < left; i++) {
        if (pile[i] == stop) {                   //@ compare
          load[loaded++] = stop;                 //@ take
        } else {
          pile[later++] = pile[i];
        }
      }
      left = later;
    }
    Arrays.sort(pile, 0, left);                  //@ rest
    System.arraycopy(pile, 0, load, loaded, left);   //@ rest
    return load;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> orderByRoute(const vector<int>& parcels, const vector<int>& route) {
  vector<int> load, pile = parcels;              //@ begin
  for (int stop : route) {
    vector<int> later;
    for (int house : pile) {
      if (house == stop) load.push_back(house);  //@ compare take
      else later.push_back(house);
    }
    pile = later;
  }
  sort(pile.begin(), pile.end());                //@ rest
  load.insert(load.end(), pile.begin(), pile.end());   //@ rest
  return load;
}
`,
      },
    },
    {
      id: 'count-then-drive',
      name: 'Count the parcels, then drive the route',
      time: 'O(m + n log n)', space: 'O(n)',
      cost: 'One walk to count, one walk along the m houses of the route. Only unknown houses have to be sorted. If all are unknown, that is a sort of n numbers.',
      idea: [
        'Two parcels for house 7 look the same here: both are the number 7. So it is enough to know how many there are. Count the parcels of each house in a map.',
        'Then drive along the route in thought and write each house as often as it was counted. Take its entry out of the map. The houses still in the map at the end are the unknown ones. They are sorted and written in the same way.',
      ],
      right: 'The route gives the order, so no two of its houses are ever compared. Each house is written as often as it was counted, so no parcel is lost and none is added. A house of the route leaves the map when it is written. What stays is exactly what the route does not name.',
      use: 'When the values are plain numbers or words and the second list names nearly all of them.',
      views: { route: { type: 'row', label: 'route' }, counts: { type: 'map', label: 'counts: house and parcels' }, load: { type: 'row', label: 'loaded so far' } },
      *steps({ parcels, route }) {
        const counts = new Map(), load = []
        for (const house of parcels) counts.set(house, (counts.get(house) ?? 0) + 1)
        yield { at: 'count', say: parcels.length ? `Count the parcels of each house. ${parcelsOf(parcels.length)}, ${counts.size === 1 ? 'one house' : `${counts.size} houses`}.` : 'There is nothing to count.', vars: {}, route: { cells: route }, counts: { pairs: counts }, load: { cells: load } }
        for (const [i, stop] of route.entries()) {
          const times = counts.get(stop) ?? 0, way = { cells: route, at: { stop: i }, tone: { gone: range(0, i), now: [i] } }
          load.push(...Array(times).fill(stop))
          yield { at: times ? ['look', 'write'] : 'look', say: times ? `The map says ${times} for house ${stop}. Write ${stop} ${times === 1 ? 'once' : times === 2 ? 'twice' : `${times} times`}, without looking at the pile again.` : `House ${stop} is not in the map, so it gets nothing.`, vars: { stop, times }, route: way, counts: { pairs: counts, tone: times ? { good: [stop] } : {} }, load: { cells: load, tone: { good: range(load.length - times, load.length) } } }
          counts.delete(stop)
        }
        const unknown = rising([...counts.keys()]), before = load.length
        for (const house of unknown) load.push(...Array(counts.get(house)).fill(house))
        yield { at: unknown.length ? ['rest', 'behind'] : 'rest', say: unknown.length ? `${words([...counts.keys()])} ${unknown.length === 1 ? 'is' : 'are'} still in the map, so the route does not name ${unknown.length === 1 ? 'it' : 'them'}. ${unknown.length === 1 ? 'It goes' : 'Sorted they go'} to the end.` : 'The map is empty, so every parcel had a house on the route.', vars: {}, route: { cells: route, tone: { gone: range(0, route.length) } }, counts: { pairs: counts, tone: { pair: unknown } }, load: { cells: load, tone: { pair: range(before, load.length) } } }
        return load
      },
      code: {
        python: `
from collections import Counter

def order_by_route(parcels, route):
    counts = Counter(parcels)                    #@ count
    load = []
    for stop in route:
        times = counts.pop(stop, 0)              #@ look
        load += [stop] * times                   #@ write
    for house in sorted(counts):                 #@ rest
        load += [house] * counts[house]          #@ behind
    return load
`,
        js: `
function orderByRoute(parcels, route) {
  const counts = new Map();
  for (const house of parcels) {
    counts.set(house, (counts.get(house) ?? 0) + 1);   //@ count
  }
  const load = [];
  const write = (house, times) => {
    for (let i = 0; i < times; i++) load.push(house);
  };
  for (const stop of route) {
    const times = counts.get(stop) ?? 0;         //@ look
    write(stop, times);                          //@ write
    counts.delete(stop);
  }
  const left = [...counts].sort((a, b) => a[0] - b[0]);   //@ rest
  for (const [house, times] of left) write(house, times);   //@ behind
  return load;
}
`,
        java: `
import java.util.Arrays;
import java.util.Map;
import java.util.TreeMap;

class Solution {
  static int[] orderByRoute(int[] parcels, int[] route) {
    Map<Integer, Integer> counts = new TreeMap<>();
    for (int house : parcels) counts.merge(house, 1, Integer::sum);   //@ count
    int[] load = new int[parcels.length];
    int loaded = 0;
    for (int stop : route) {
      Integer times = counts.remove(stop);       //@ look
      if (times == null) continue;
      Arrays.fill(load, loaded, loaded + times, stop);   //@ write
      loaded += times;
    }
    for (int house : counts.keySet()) {          //@ rest
      int times = counts.get(house);
      Arrays.fill(load, loaded, loaded + times, house);   //@ behind
      loaded += times;
    }
    return load;
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

vector<int> orderByRoute(const vector<int>& parcels, const vector<int>& route) {
  map<int, int> counts;
  for (int house : parcels) counts[house]++;     //@ count
  vector<int> load;
  for (int stop : route) {
    auto found = counts.find(stop);              //@ look
    if (found == counts.end()) continue;
    load.insert(load.end(), found->second, stop);   //@ write
    counts.erase(found);
  }
  for (auto [house, times] : counts) {           //@ rest
    load.insert(load.end(), times, house);       //@ behind
  }
  return load;
}
`,
      },
    },
    {
      id: 'key-then-sort',
      name: 'Write a key on each parcel, then sort',
      time: 'O(m + n log n)', space: 'O(n + m)',
      cost: 'The map takes m entries. A key costs one look: Python works out one for each parcel, the other languages look up two for each comparison. The sort compares keys instead of house numbers.',
      idea: [
        'Every sort function lets you say what it shall compare. For a house on the route that is its place on the route: 0 for the first one, 1 for the second. A map from house to place answers this at once.',
        'An unknown house has no place, so invent one. All places are smaller than m, the length of the route. So m + house number is behind all of them. It also rises with the house number, just as the task wants it.',
      ],
      right: 'Take any two parcels. If both houses are on the route, the smaller place wins, and that is the order of the van. If only one is, its key is below m and the other one is not, so the known house wins. If neither is, m is added to both and the smaller house number wins. The keys decide every pair as the task does, so sorting by them gives the wanted order.',
      use: 'The usual way. It also works for whole records, such as parcels with names and weights, because only the key is compared.',
      views: { place: { type: 'map', label: 'place: house and its place on the route' }, parcels: { type: 'row', label: 'parcels', index: false }, keys: { type: 'row', label: 'the key on each parcel', index: false } },
      *steps({ parcels, route }) {
        const m = route.length, place = new Map(route.map((house, i) => [house, i])), keys = parcels.map(() => '')
        yield { at: 'place', say: m ? `Give each house of the route its place: ${words(route.slice(0, 3).map((house, i) => `${house} gets ${i}`))}${m > 3 ? ' and so on' : ''}. All places are below ${m}.` : 'The route is empty, so no house has a place.', vars: { m }, place: { pairs: place }, parcels: { cells: parcels }, keys: { cells: keys } }
        for (const [i, house] of parcels.entries()) {
          const known = place.has(house)
          keys[i] = known ? place.get(house) : m + house
          yield { at: 'key', say: known ? `House ${house} is at place ${keys[i]} of the route, so the parcel gets key ${keys[i]}.` : `House ${house} is not on the route. ${m} + ${house} = ${keys[i]} puts it behind every known house.`, vars: { house, key: keys[i] }, place: { pairs: place, tone: known ? { good: [house] } : {} }, parcels: { cells: parcels, tone: { now: [i] } }, keys: { cells: keys, tone: { [known ? 'good' : 'pair']: [i] } } }
        }
        const order = range(0, parcels.length).sort((a, b) => keys[a] - keys[b]), load = order.map((i) => parcels[i]), split = keys.filter((k) => k < m).length
        const ids = (order) => order.map((i) => `p${i}`)
        yield { at: [], say: parcels.length ? `Every parcel has a number to compare now: below ${m} the ones on the route, from ${m} on the unknown ones.` : 'There is no parcel to put a key on.', vars: {}, place: { pairs: place }, parcels: { cells: parcels, ids: ids(range(0, parcels.length)) }, keys: { cells: keys, ids: ids(range(0, parcels.length)), tone: { good: range(0, keys.length).filter((i) => keys[i] < m), pair: range(0, keys.length).filter((i) => keys[i] >= m) } } }
        yield { at: 'sort', say: parcels.length ? 'Sort by the keys. The house numbers were not compared once, and the parcels stand right.' : 'Nothing to sort, the answer is empty.', vars: {}, place: { pairs: place }, parcels: { cells: load, ids: ids(order), tone: { good: range(0, split), pair: range(split, load.length) } }, keys: { cells: order.map((i) => keys[i]), ids: ids(order) } }
        return load
      },
      code: {
        python: `
def order_by_route(parcels, route):
    place = {house: i for i, house in enumerate(route)}   #@ place

    def key(house):
        return place.get(house, len(route) + house)   #@ key

    return sorted(parcels, key=key)              #@ sort
`,
        js: `
function orderByRoute(parcels, route) {
  const place = new Map(route.map((house, i) => [house, i]));   //@ place
  const key = (house) => place.get(house) ?? route.length + house;   //@ key
  return [...parcels].sort((a, b) => key(a) - key(b));   //@ sort
}
`,
        java: `
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.function.ToIntFunction;

class Solution {
  static int[] orderByRoute(int[] parcels, int[] route) {
    Map<Integer, Integer> place = new HashMap<>();
    for (int i = 0; i < route.length; i++) place.put(route[i], i);   //@ place
    ToIntFunction<Integer> key =
        house -> place.getOrDefault(house, route.length + house);   //@ key
    return Arrays.stream(parcels).boxed()
        .sorted(Comparator.comparingInt(key))    //@ sort
        .mapToInt(house -> house).toArray();
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> orderByRoute(vector<int> parcels, const vector<int>& route) {
  unordered_map<int, int> place;
  int m = route.size();
  for (int i = 0; i < m; i++) place[route[i]] = i;   //@ place
  auto key = [&](int house) {
    auto found = place.find(house);              //@ key
    return found == place.end() ? m + house : found->second;   //@ key
  };
  sort(parcels.begin(), parcels.end(),           //@ sort
       [&](int a, int b) { return key(a) < key(b); });   //@ sort
  return parcels;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the unknown houses in the order they came in',
      js: `
function orderByRoute(parcels, route) {
  const load = [];
  for (const stop of route) for (const house of parcels) if (house === stop) load.push(house);
  return [...load, ...parcels.filter((house) => !route.includes(house))];
}
`,
    },
    {
      name: 'Searches the place and gets −1 for unknown houses',
      js: `
function orderByRoute(parcels, route) {
  return [...parcels].sort((a, b) => route.indexOf(a) - route.indexOf(b) || a - b);
}
`,
    },
    {
      name: 'Loads one parcel for each house',
      js: `
function orderByRoute(parcels, route) {
  const pile = new Set(parcels), load = [];
  for (const stop of route) if (pile.delete(stop)) load.push(stop);
  return [...load, ...[...pile].sort((a, b) => a - b)];
}
`,
    },
    {
      name: 'Sorts the unknown houses as text',
      js: `
function orderByRoute(parcels, route) {
  const load = [];
  for (const stop of route) for (const house of parcels) if (house === stop) load.push(house);
  return [...load, ...parcels.filter((house) => !route.includes(house)).sort()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the search result as the key without a check', text: '`indexOf` and similar functions answer −1 when nothing is found. −1 is smaller than every real place, so the unknown houses jump to the front of the load. Test for this answer and give them a key behind the route.', wrong: 'Searches the place and gets −1 for unknown houses', shows: { parcels: [6, 3, 1], route: [3, 6] } },
    { title: 'Forgetting that unknown houses have an order too', text: 'If all unknown houses get the same key, a sort leaves them as they came in, or in any order. The key has to contain the house number.', wrong: 'Leaves the unknown houses in the order they came in', shows: { parcels: [50, 5, 20], route: [5] } },
    { title: 'Using a set for the pile', text: 'A set keeps each number once. Three parcels for one house become a single one, and two people wait in vain.', wrong: 'Loads one parcel for each house', shows: { parcels: [4, 4, 4], route: [4] } },
    { title: 'Sorting numbers as text', text: '`sort()` without a function compares letters in JavaScript, so 100 comes before 31. Give it a function that subtracts.', wrong: 'Sorts the unknown houses as text', shows: { parcels: [31, 100, 8], route: [] } },
  ],
  questions: [
    { q: 'What is a key in sorting?', a: 'A value that is worked out for each thing and compared in its place. People can be sorted by the key age, words by the key length. Here the key is the place in another list. The things themselves are only moved.' },
    { q: 'Why not search the place in the route each time?', a: 'A search looks at up to m houses, and it is needed for every key. For 50,000 parcels the Python solution works out 50,000 keys. The other three can need more than a million, because they look up two for each comparison. The map answers each time with one look. For a route of five houses it makes no difference.' },
    { q: 'How would I sort words by an alphabet of my own?', a: 'In the same way. Give each letter its place in your alphabet and compare two words by the places of their first letters that differ. If none differs, the shorter word comes first. In Python the list of places can be the key, and the sort does all of this.' },
    { q: 'Do parcels for the same house keep their order?', a: 'With a stable sort they do, and the sort functions of Python and JavaScript are stable. In C++ use `stable_sort`. With bare numbers nobody could tell the difference.' },
    { q: 'What if house numbers may be negative?', a: 'Then `m + house` can fall into the range of the real places. Compare a pair instead: first 0 for known and 1 for unknown, then the place or the house number.' },
  ],
  related: ['sort-records-by-two-keys', 'sort-by-how-often-values-occur', 'replace-numbers-by-their-rank'],
}
