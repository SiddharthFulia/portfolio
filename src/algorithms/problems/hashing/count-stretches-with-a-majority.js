const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const sign = (x) => `${x}`.replace('-', '−')
const sectionsOf = (k) => (k === 1 ? '1 section' : `${k} sections`)
// The balance of one club after 0, 1, 2 … fans: +1 for its shirt, −1 for any other
const balancesOf = (shirts, club) => shirts.reduce((all, shirt) => [...all, all.at(-1) + (shirt === club ? 1 : -1)], [0])
const lowerBefore = (balances, end) => range(0, end).filter((i) => balances[i] < balances[end])

export default {
  rank: 2018,
  title: 'Count stretches with a majority',
  also: ['subarrays where one value has more than half', 'number of subarrays where an element appears more than half', 'majority in every subarray'],
  level: 'very hard',
  sections: ['arrays', 'range-queries'],
  parts: { hashing: 'frequency-counting', arrays: 'all-stretches', 'range-queries': 'count-and-rank' },
  tags: ['hash map', 'prefix sums', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'In how many sections of a line of fans does one club have more than half of the shirts? Count them without looking at each one.',

  task: [
    'Fans of many clubs stand in one long line in front of a stadium. `shirts` holds the number of the club on each shirt, from the first fan to the last.',
    'A section of the line, that is some neighbours, is in firm hands if a single club has **more than half** of its shirts. Exactly half is not enough: a section of four needs three equal shirts.',
    'Return how many sections are in firm hands. A single fan is a section too, and always in firm hands.',
  ],
  call: {
    name: 'firmSections',
    takes: { shirts: { type: 'int[]', label: 'Clubs on the shirts', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { shirts: [7, 7, 4, 7, 2, 4, 4] }, out: 15, why: 'All 7 single fans, 2 sections of two, 3 of three, 1 of four and 2 of five. In the first five fans club 7 has three shirts. The whole line has three 7, three 4 and one 2, and nobody has more than half.' },
    { in: { shirts: [3, 3, 3] }, out: 6, why: 'Every section is in firm hands: three single fans, two pairs and the whole line.' },
    { in: { shirts: [1, 2, 1, 2] }, out: 6, why: 'The four single fans, and the two sections of three. In an even section both clubs have exactly half.' },
  ],
  limits: [
    { is: '1 to 100,000 fans', so: 'There are 5 billion sections, and all of them can count. So neither a look at each one nor a number of 32 bits will do.' },
    { is: 'Club numbers from 1 to 1,000,000,000', so: 'The places of each club have to be found with a map, and there can be 100,000 different clubs.' },
  ],
  hints: [
    'Two clubs cannot both have more than half of the same section. So you may count for each club on its own and add up.',
    'For one club write +1 for its shirt and −1 for any other, and keep the running balance. A section is in its hands when the balance behind it is higher than the one in front of it. How many earlier balances are lower?',
    'That number changes little from fan to fan, as the balance moves by 1. And when the balance falls to a new low, no section can end there. So a club has to look only at places close to its own shirts.',
  ],
  asks: {
    views: { shirts: { type: 'row', label: 'shirts' } },
    *steps({ shirts }) {
      const draw = (say, tone = {}, span = {}) => ({ say, shirts: { cells: shirts, tone, span } })
      yield draw('Seven fans in a line, with the number of their club.')
      yield draw('Two of these three shirts are from club 7. That is more than half.', { good: [0, 1] }, { section: [0, 2] })
      yield draw('Here 7 has two of four. Exactly half is not enough.', { bad: [1, 3] }, { section: [1, 4] })
      yield draw('Three of five is enough again, this time for club 4.', { good: [2, 5, 6] }, { section: [2, 6] })
      yield draw('In the whole line 7 and 4 have three of seven each. Nobody has more than half.', { bad: [0, 1, 3] }, { section: [0, 6] })
      yield draw('Each fan alone counts as well. Together there are 15 such sections.', { good: range(0, 7) })
    },
  },
  hidden: [
    { name: 'One fan', in: { shirts: [6] }, breaks: 'Code that begins with sections of two. A single fan is a section too.' },
    { name: 'Two and two', in: { shirts: [1, 1, 2, 2] }, breaks: 'Asking for at least half. 1 2, and the whole line, belong to nobody.', catches: ['Counts exactly half as well'] },
    { name: 'All different', in: { shirts: [1, 2, 3, 4, 5] }, breaks: 'Cancelling different shirts in pairs and trusting what is left over. In 1 2 3 the 3 is left and has only one of three.', catches: ['Trusts what is left after cancelling'] },
    { name: 'In the lead, but not with half', in: { shirts: [1, 1, 2, 3, 1, 4, 5] }, breaks: 'Asking which club has the most shirts. 1 leads in the whole line with three of seven, and that is too little.', catches: ['Takes the club with the most shirts'] },
    { name: 'Strangers in between', in: { shirts: [5, 1, 2, 5, 5] }, breaks: 'Starting over when the balance falls to a new low. The section 2 5 5 begins with a stranger.', catches: ['Starts over behind strangers'] },
    { name: 'One club in front, another behind', in: { shirts: [1, 1, 1, 2, 2, 2, 2] }, breaks: 'Counting only for the club that is there most often. The front belongs to club 1.', catches: ['Counts only for the largest club'] },
    { name: 'The largest number twice', in: { shirts: [1000000000, 1, 1000000000, 999999999] }, breaks: 'Using the club number as an index. Club 1,000,000,000 lies far behind the end of any array with one cell for each fan.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A walk over the whole line for each club. There are tens of thousands of clubs.', catches: ['every-start', 'each-club', 'Counts only for the largest club'] },
    { name: 'Largest size, one club', size: 100000, make: (r, n) => ({ shirts: Array(n).fill(1000000000) }), want: ({ shirts }) => (shirts.length * (shirts.length + 1)) / 2, breaks: 'Counting in 32 bits. All 5,000,050,000 sections are in firm hands.', catches: ['every-start', 'Counts in 32 bits'] },
    { name: 'Largest size, two clubs in turns', size: 100000, make: (r, n) => ({ shirts: range(0, n).map((i) => 1 + (i % 2)) }), want: ({ shirts }) => { const even = Math.ceil(shirts.length / 2), odd = Math.floor(shirts.length / 2); return (even * (even + 1) + odd * (odd + 1)) / 2 }, breaks: 'Anything that is off by one at exactly half. 2.5 billion sections are even, and there both clubs have half.', catches: ['every-start', 'Counts only for the largest club', 'Counts in 32 bits'] },
    { name: 'Largest size, all different', size: 100000, make: (r, n) => ({ shirts: r.shuffle(range(1, n + 1)) }), want: ({ shirts }) => shirts.length, breaks: 'Passing over all strangers of each club one by one. That is 100,000 clubs with 99,999 strangers each.', catches: ['every-start', 'each-club'] },
    { name: 'Largest size, one club, then strangers', size: 100000, make: (r, n) => { const own = Math.floor(n / 2); return { shirts: range(0, n).map((i) => (i < own ? 1 : i + 1)) } }, want: ({ shirts }) => { const own = Math.floor(shirts.length / 2); return own * own + shirts.length - own }, breaks: 'Ending the walk of a club behind its last shirt. Club 1 stays ahead far into the strangers.', catches: ['every-start', 'each-club', 'Stops behind the last shirt'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), shirts = []
    // Groups in which one club is strong, with strangers from everywhere in between
    while (shirts.length < size) { const club = r.int(1, n ? 1000000000 : 3), strong = r.pick([0.4, 0.6, 0.9]); for (let i = r.int(1, n ? 400 : 5); i > 0; i--) shirts.push(r.chance(strong) ? club : r.int(1, n ? 1000000000 : 4)) }
    shirts.length = size
    return { shirts }
  },
  worst: (n) => ({ shirts: range(0, n).map((i) => (i % 3 ? 1 + (i % 2) : i + 10)) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk from each fan and count the shirts',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n · (n + 1) / 2 sections takes one step. For 1,000 fans that is about half a million, for 100,000 it is 5 billion.',
      idea: [
        'Begin at every fan once and take in one neighbour after the other. Count the shirts of each club, and remember the largest count.',
        'The section is in firm hands when twice the largest count is more than its length.',
      ],
      right: 'Every section is looked at once, at its last fan. Only the club with the largest count can have more than half, so no other one has to be checked.',
      use: 'For a few thousand fans at most, and to check the quick ways.',
      views: { shirts: { type: 'row', label: 'shirts' }, count: { type: 'map', label: 'club → shirts from this start to the end' } },
      *steps({ shirts }) {
        let sections = 0
        yield { at: 'begin', say: 'Try each fan as the first one of a section. The places count from 0.', vars: { sections }, shirts: { cells: shirts }, count: { pairs: [] } }
        for (const left of range(0, shirts.length)) {
          const count = new Map(), ends = []
          let largest = 0
          for (const r of range(left, shirts.length)) { count.set(shirts[r], (count.get(shirts[r]) ?? 0) + 1); largest = Math.max(largest, count.get(shirts[r])); if (2 * largest > r - left + 1) ends.push(r) }
          sections += ends.length
          yield { at: ['start', 'walk', 'found'], say: `From place ${left} on: one club has more than half when the section ends at ${ends.length > 1 ? 'the places' : 'place'} ${join(ends)}. That is ${ends.length}.`, vars: { left, sections }, shirts: { cells: shirts, at: { left }, tone: { good: ends, gone: range(0, left) } }, count: { pairs: [...count] } }
        }
        yield { at: 'end', say: `Together there are ${sectionsOf(sections)} in firm hands.`, vars: { sections }, shirts: { cells: shirts }, count: { pairs: [] } }
        return sections
      },
      code: {
        python: `
def firm_sections(shirts):
    sections = 0                                   #@ begin
    for left in range(len(shirts)):
        count, largest = {}, 0                     #@ start
        for r in range(left, len(shirts)):         #@ walk
            club = shirts[r]                       #@ walk
            count[club] = count.get(club, 0) + 1   #@ walk
            largest = max(largest, count[club])    #@ walk
            if 2 * largest > r - left + 1:
                sections += 1                      #@ found
    return sections                                #@ end
`,
        js: `
function firmSections(shirts) {
  let sections = 0;                                //@ begin
  for (let left = 0; left < shirts.length; left++) {
    const count = new Map();                       //@ start
    let largest = 0;                               //@ start
    for (let r = left; r < shirts.length; r++) {   //@ walk
      const many = (count.get(shirts[r]) ?? 0) + 1;        //@ walk
      count.set(shirts[r], many);                  //@ walk
      largest = Math.max(largest, many);           //@ walk
      if (2 * largest > r - left + 1) sections++;  //@ found
    }
  }
  return sections;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long firmSections(int[] shirts) {
    long sections = 0;                             //@ begin
    for (int left = 0; left < shirts.length; left++) {
      Map<Integer, Integer> count = new HashMap<>();       //@ start
      int largest = 0;                             //@ start
      for (int r = left; r < shirts.length; r++) { //@ walk
        int many = count.merge(shirts[r], 1, Integer::sum);        //@ walk
        largest = Math.max(largest, many);         //@ walk
        if (2 * largest > r - left + 1) sections++;        //@ found
      }
    }
    return sections;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

long long firmSections(const vector<int>& shirts) {
  long long sections = 0;                          //@ begin
  for (int left = 0; left < (int)shirts.size(); left++) {
    unordered_map<int, int> count;                 //@ start
    int largest = 0;                               //@ start
    for (int r = left; r < (int)shirts.size(); r++) {      //@ walk
      largest = max(largest, ++count[shirts[r]]);  //@ walk
      if (2 * largest > r - left + 1) sections++;  //@ found
    }
  }
  return sections;                                 //@ end
}
`,
      },
    },
    {
      id: 'each-club',
      name: 'One walk over the line for each club',
      time: 'O(k · n)', space: 'O(n)',
      growth: false,
      cost: 'With k clubs the whole line is walked k times, and each step is a few additions. Two clubs are done at once, but 100,000 clubs would take 10 billion steps.',
      idea: [
        'No section can belong to two clubs, so count for one club after the other and add up. For a club its shirt counts +1 and any other −1. The running sum of these is its balance.',
        'A section is in its hands when the balance behind it is higher than the balance in front of it. So for each end ask how many earlier balances are lower.',
        'Keep that number in `lower`, and for each balance how often it came. When the balance goes up by 1, the earlier balances equal to the old one become lower too. When it goes down by 1, those equal to the new one stop being lower.',
      ],
      right: 'The balance changes over a section by the shirts of the club minus all others. It grows exactly when the club has more than half. Each pair of a lower earlier balance and a later one is such a section, and each section is exactly one pair.',
      use: 'When there are few clubs, such as two parties or yes and no. No sorting and no tree are needed.',
      views: { shirts: { type: 'row', label: 'shirts' }, walk: { type: 'grid', label: 'balance of the club after 0, 1, 2 … fans' } },
      *steps({ shirts }) {
        const n = shirts.length, clubs = [...new Set(shirts)]
        let sections = 0
        const draw = (club, balances, lowers, known, tone = {}) => ({ shirts: { cells: shirts, tone: club === null ? {} : { pair: range(0, n).filter((i) => shirts[i] === club) } }, walk: { top: range(0, n + 1), left: ['balance', 'lower'], rows: [balances.map((b, i) => (i < known ? sign(b) : '')), lowers.map((b, i) => (i < known && i ? b : ''))], tone } })
        const empty = range(0, n + 1).map(() => 0)
        yield { at: 'begin', say: `${clubs.length === 1 ? 'There is one club' : `There are ${clubs.length} clubs: ${join(clubs)}`}. Each gets a walk over the whole line. The places count from 0.`, vars: { sections }, ...draw(null, empty, empty, 0) }
        for (const [k, club] of clubs.entries()) {
          const balances = balancesOf(shirts, club), lowers = balances.map((_, i) => lowerBefore(balances, i).length)
          if (k === 0) {
            yield { at: 'club', say: `Club ${club} begins with the balance 0, before the first fan.`, vars: { club, sections }, ...draw(club, balances, lowers, 1, { now: [[0, 0]] }) }
            for (const r of range(0, n)) {
              const up = shirts[r] === club, good = lowerBefore(balances, r + 1)
              sections += good.length
              yield { at: [up ? 'up' : 'down', 'count'], say: `Place ${r} is ${up ? `a ${club}, up` : 'a stranger, down'} to ${sign(balances[r + 1])}. ${good.length ? `Below that ${good.length === 1 ? 'was 1 earlier balance, so 1 section ends' : `were ${good.length} earlier balances, so ${good.length} sections end`} here` : 'No earlier balance was below that'}.`, vars: { club, lower: good.length, sections }, ...draw(club, balances, lowers, r + 2, { now: [[0, r + 1], [1, r + 1]], good: good.map((i) => [0, i]) }) }
            }
          } else {
            const sum = lowers.reduce((a, b) => a + b, 0)
            sections += sum
            yield { at: ['club', 'up', 'down', 'count'], say: `The same walk for club ${club}. The numbers of lower balances add up to ${sum}.`, vars: { club, lower: lowers.at(-1), sections }, ...draw(club, balances, lowers, n + 1, { good: range(1, n + 1).filter((i) => lowers[i]).map((i) => [1, i]) }) }
          }
        }
        yield { at: 'end', say: `All clubs together have ${sectionsOf(sections)}.`, vars: { sections }, ...draw(null, empty, empty, 0) }
        return sections
      },
      code: {
        python: `
def firm_sections(shirts):
    n, sections = len(shirts), 0                   #@ begin
    for club in dict.fromkeys(shirts):             # each club once, in the order of the line
        many = [0] * (2 * n + 1)                   #@ club
        balance, lower = n, 0                      #@ club
        many[balance] = 1                          #@ club
        for shirt in shirts:
            if shirt == club:
                lower += many[balance]             #@ up
                balance += 1                       #@ up
            else:
                balance -= 1                       #@ down
                lower -= many[balance]             #@ down
            many[balance] += 1                     #@ count
            sections += lower                      #@ count
    return sections                                #@ end
`,
        js: `
function firmSections(shirts) {
  const n = shirts.length;                         //@ begin
  let sections = 0;                                //@ begin
  for (const club of new Set(shirts)) {
    const many = new Int32Array(2 * n + 1);        //@ club
    let balance = n, lower = 0;                    //@ club
    many[balance] = 1;                             //@ club
    for (const shirt of shirts) {
      if (shirt === club) {
        lower += many[balance];                    //@ up
        balance++;                                 //@ up
      } else {
        balance--;                                 //@ down
        lower -= many[balance];                    //@ down
      }
      many[balance]++;                             //@ count
      sections += lower;                           //@ count
    }
  }
  return sections;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long firmSections(int[] shirts) {
    int n = shirts.length;                         //@ begin
    long sections = 0;                             //@ begin
    Set<Integer> clubs = new LinkedHashSet<>();    //@ begin
    for (int shirt : shirts) clubs.add(shirt);     //@ begin
    for (int club : clubs) {
      int[] many = new int[2 * n + 1];             //@ club
      int balance = n, lower = 0;                  //@ club
      many[balance] = 1;                           //@ club
      for (int shirt : shirts) {
        if (shirt == club) {
          lower += many[balance];                  //@ up
          balance++;                               //@ up
        } else {
          balance--;                               //@ down
          lower -= many[balance];                  //@ down
        }
        many[balance]++;                           //@ count
        sections += lower;                         //@ count
      }
    }
    return sections;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

long long firmSections(const vector<int>& shirts) {
  int n = shirts.size();                           //@ begin
  long long sections = 0;                          //@ begin
  unordered_set<int> done;                         //@ begin
  for (int club : shirts) {
    if (!done.insert(club).second) continue;
    vector<int> many(2 * n + 1);                   //@ club
    int balance = n, lower = 0;                    //@ club
    many[balance] = 1;                             //@ club
    for (int shirt : shirts) {
      if (shirt == club) {
        lower += many[balance];                    //@ up
        balance++;                                 //@ up
      } else {
        balance--;                                 //@ down
        lower -= many[balance];                    //@ down
      }
      many[balance]++;                             //@ count
      sections += lower;                           //@ count
    }
  }
  return sections;                                 //@ end
}
`,
      },
    },
    {
      id: 'skip-new-lows',
      name: 'Walk only near the own shirts, skip new lows',
      time: 'O(n)', space: 'O(n)',
      cost: 'A club with c shirts makes c steps up and at most c single steps down, all the rest is jumped over. All clubs together have n shirts, so there are at most 2 · n steps and n jumps.',
      idea: [
        'Most of a walk is wasted: strangers, one after the other, and the balance falls to one new low after the other. Behind a new low no section ends, for no earlier balance is lower.',
        'So write down the places of each club. Between two of its shirts go down step by step only as long as the balance is above its lowest point so far. From there on jump over all remaining strangers at once.',
        'The balances in the jump are still needed as beginnings of later sections. But nobody has to note them: from the lowest point up to 0 each balance was a new low exactly once. Count that one in, and write down only the visits that were not a new low.',
      ],
      right: 'The jump leaves out only ends with no lower balance before them, and they add 0. Every balance between the lowest and 0 was reached first as a new low, since the walk begins at 0 and falls by 1 at a time. So its visits are that one and those written down, and `lower` is always the true number. A step down above the lowest point takes back a step up, so there are never more of them than shirts.',
      use: 'The best way here. Jumping over parts that cannot change the result makes many walks as cheap as one.',
      views: { shirts: { type: 'row', label: 'shirts' }, walk: { type: 'grid', label: 'balance of the club after 0, 1, 2 … fans' } },
      *steps({ shirts }) {
        const n = shirts.length, places = new Map()
        let sections = 0
        shirts.forEach((club, i) => places.set(club, [...(places.get(club) ?? []), i]))
        const draw = (club, balances, known, tone = {}, span = {}) => ({ shirts: { cells: shirts, span, tone: club === null ? {} : { pair: places.get(club) } }, walk: { top: range(0, n + 1), left: ['balance'], rows: [balances.map((b, i) => (i < known ? sign(b) : ''))], tone } })
        yield { at: 'places', say: `Write down the places of each club, counted from 0: ${[...places].slice(0, 3).map(([club, own]) => `${club} at ${join(own)}`).join('; ')}${places.size > 3 ? ' …' : ''}.`, vars: { sections }, ...draw(null, balancesOf(shirts, null), 0) }
        for (const [club, own] of places) {
          const balances = balancesOf(shirts, club)
          let low = 0, last = -1, lead = `Now club ${club}. `
          const step = (r, at) => {
            const good = lowerBefore(balances, r + 1), up = at === 'up'
            sections += good.length
            const out = { at: [...(lead ? ['club'] : []), at], say: `${lead}Place ${r} is ${up ? `a ${club}, up` : 'a stranger, down'} to ${sign(balances[r + 1])}. ${good.length ? `Below that ${good.length === 1 ? 'was 1 earlier one: 1 section' : `were ${good.length} earlier ones: ${good.length} sections`} more` : 'No earlier one was below that, so nothing ends here'}.`, vars: { balance: balances[r + 1], low, lower: good.length, sections }, ...draw(club, balances, r + 2, { now: [[0, r + 1]], good: good.map((i) => [0, i]) }) }
            lead = ''
            return out
          }
          for (const place of [...own, n]) {
            let r = last + 1
            for (; r < place && balances[r] > low; r++) yield step(r, 'down')
            if (r < place) {
              low = balances[place]
              yield { at: [...(lead ? ['club'] : []), 'jump'], say: `${lead}${place - r === 1 ? `Place ${r} is a stranger and brings` : `Places ${r} ${place - r === 2 ? 'and' : 'to'} ${place - 1} are strangers and bring`} only new lows, down to ${sign(low)}. ${place - r === 1 ? 'Jump over it' : 'Jump over them'}, no section ends there.`, vars: { balance: low, low, lower: 0, sections }, ...draw(club, balances, place + 1, { gone: range(r + 1, place + 1).map((i) => [0, i]) }, { jump: [r, place - 1] }) }
              lead = ''
            }
            if (place < n) yield step(place, 'up')
            last = place
          }
        }
        yield { at: 'end', say: `All clubs are done: ${sectionsOf(sections)} in firm hands.`, vars: { sections }, ...draw(null, balancesOf(shirts, null), 0) }
        return sections
      },
      code: {
        python: `
def firm_sections(shirts):
    places, sections = {}, 0                       #@ places
    for i, club in enumerate(shirts):
        places.setdefault(club, []).append(i)      #@ places
    for own in places.values():
        extra = {}                                 #@ club
        balance = low = lower = 0                  #@ club
        last = -1                                  #@ club
        for place in own + [len(shirts)]:
            strangers = place - last - 1
            while strangers > 0 and balance > low:
                balance -= 1                       #@ down
                lower -= extra.get(balance, 0) + (balance <= 0)            #@ down
                extra[balance] = extra.get(balance, 0) + 1                 #@ down
                sections += lower                  #@ down
                strangers -= 1                     #@ down
            if strangers > 0:
                low -= strangers                   #@ jump
                balance = low                      #@ jump
            if place < len(shirts):
                lower += extra.get(balance, 0) + (balance <= 0)            #@ up
                balance += 1                       #@ up
                extra[balance] = extra.get(balance, 0) + 1                 #@ up
                sections += lower                  #@ up
            last = place
    return sections                                #@ end
`,
        js: `
function firmSections(shirts) {
  const places = new Map();                        //@ places
  let sections = 0;                                //@ places
  for (let i = 0; i < shirts.length; i++) {
    if (!places.has(shirts[i])) places.set(shirts[i], []);         //@ places
    places.get(shirts[i]).push(i);                 //@ places
  }
  for (const own of places.values()) {
    const extra = new Map();                       //@ club
    let balance = 0, low = 0, lower = 0, last = -1;        //@ club
    const visits = (x) => (extra.get(x) ?? 0) + (x <= 0 ? 1 : 0);
    for (const place of [...own, shirts.length]) {
      let strangers = place - last - 1;
      while (strangers > 0 && balance > low) {
        balance--;                                 //@ down
        lower -= visits(balance);                  //@ down
        extra.set(balance, (extra.get(balance) ?? 0) + 1);         //@ down
        sections += lower;                         //@ down
        strangers--;                               //@ down
      }
      if (strangers > 0) {
        low -= strangers;                          //@ jump
        balance = low;                             //@ jump
      }
      if (place < shirts.length) {
        lower += visits(balance);                  //@ up
        balance++;                                 //@ up
        extra.set(balance, (extra.get(balance) ?? 0) + 1);         //@ up
        sections += lower;                         //@ up
      }
      last = place;
    }
  }
  return sections;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int visits(Map<Integer, Integer> extra, int x) {
    return extra.getOrDefault(x, 0) + (x <= 0 ? 1 : 0);
  }

  static long firmSections(int[] shirts) {
    Map<Integer, List<Integer>> places = new HashMap<>();          //@ places
    long sections = 0;                             //@ places
    for (int i = 0; i < shirts.length; i++) {
      places.computeIfAbsent(shirts[i], club -> new ArrayList<>()).add(i);     //@ places
    }
    for (List<Integer> own : places.values()) {
      Map<Integer, Integer> extra = new HashMap<>();       //@ club
      int balance = 0, low = 0, lower = 0, last = -1;      //@ club
      own.add(shirts.length);
      for (int place : own) {
        int strangers = place - last - 1;
        while (strangers > 0 && balance > low) {
          balance--;                               //@ down
          lower -= visits(extra, balance);         //@ down
          extra.merge(balance, 1, Integer::sum);   //@ down
          sections += lower;                       //@ down
          strangers--;                             //@ down
        }
        if (strangers > 0) {
          low -= strangers;                        //@ jump
          balance = low;                           //@ jump
        }
        if (place < shirts.length) {
          lower += visits(extra, balance);         //@ up
          balance++;                               //@ up
          extra.merge(balance, 1, Integer::sum);   //@ up
          sections += lower;                       //@ up
        }
        last = place;
      }
    }
    return sections;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long firmSections(const vector<int>& shirts) {
  unordered_map<int, vector<int>> places;          //@ places
  long long sections = 0;                          //@ places
  int n = shirts.size();
  for (int i = 0; i < n; i++) places[shirts[i]].push_back(i);      //@ places
  for (auto& entry : places) {
    vector<int>& own = entry.second;
    own.push_back(n);
    unordered_map<int, int> extra;                 //@ club
    int balance = 0, low = 0, lower = 0, last = -1;        //@ club
    for (int place : own) {
      int strangers = place - last - 1;
      while (strangers > 0 && balance > low) {
        balance--;                                 //@ down
        lower -= extra[balance]++ + (balance <= 0);        //@ down
        sections += lower;                         //@ down
        strangers--;                               //@ down
      }
      if (strangers > 0) {
        low -= strangers;                          //@ jump
        balance = low;                             //@ jump
      }
      if (place < n) {
        lower += extra[balance] + (balance <= 0);  //@ up
        balance++;                                 //@ up
        extra[balance]++;                          //@ up
        sections += lower;                         //@ up
      }
      last = place;
    }
  }
  return sections;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts exactly half as well',
      js: `
function firmSections(shirts) {
  let sections = 0;
  for (let left = 0; left < shirts.length; left++) {
    const count = new Map();
    let largest = 0;
    for (let r = left; r < shirts.length; r++) {
      count.set(shirts[r], (count.get(shirts[r]) ?? 0) + 1);
      largest = Math.max(largest, count.get(shirts[r]));
      if (2 * largest >= r - left + 1) sections++;
    }
  }
  return sections;
}
`,
    },
    {
      name: 'Takes the club with the most shirts',
      js: `
function firmSections(shirts) {
  let sections = 0;
  for (let left = 0; left < shirts.length; left++) {
    const count = new Map();
    for (let r = left; r < shirts.length; r++) {
      count.set(shirts[r], (count.get(shirts[r]) ?? 0) + 1);
      const sorted = [...count.values()].sort((a, b) => b - a);
      if (sorted[0] > (sorted[1] ?? 0)) sections++;
    }
  }
  return sections;
}
`,
    },
    {
      name: 'Counts only for the largest club',
      js: `
function firmSections(shirts) {
  const count = new Map(), n = shirts.length;
  for (const shirt of shirts) count.set(shirt, (count.get(shirt) ?? 0) + 1);
  const club = [...count].sort((a, b) => b[1] - a[1])[0][0], many = new Int32Array(2 * n + 1);
  let balance = n, lower = 0, sections = n - count.get(club);
  many[n] = 1;
  for (const shirt of shirts) {
    if (shirt === club) lower += many[balance++];
    else lower -= many[--balance];
    many[balance]++;
    sections += lower;
  }
  return sections;
}
`,
    },
    {
      name: 'Trusts what is left after cancelling',
      js: `
function firmSections(shirts) {
  let sections = 0;
  for (let left = 0; left < shirts.length; left++) {
    let club = 0, over = 0;
    for (let r = left; r < shirts.length; r++) {
      if (over === 0) club = shirts[r];
      over += shirts[r] === club ? 1 : -1;
      if (over > 0) sections++;
    }
  }
  return sections;
}
`,
    },
    {
      name: 'Starts over behind strangers',
      js: `
function firmSections(shirts) {
  const places = new Map();
  let sections = 0;
  shirts.forEach((club, i) => { if (!places.has(club)) places.set(club, []); places.get(club).push(i); });
  for (const own of places.values()) {
    let many = new Map([[0, 1]]), balance = 0, lower = 0, last = -1;
    for (const place of [...own, shirts.length]) {
      let strangers = place - last - 1;
      for (; strangers > 0 && lower > 0; strangers--) {
        balance--;
        lower -= many.get(balance) ?? 0;
        many.set(balance, (many.get(balance) ?? 0) + 1);
        sections += lower;
      }
      if (strangers > 0) {
        many = new Map([[0, 1]]);
        balance = 0;
      }
      if (place < shirts.length) {
        lower += many.get(balance) ?? 0;
        balance++;
        many.set(balance, (many.get(balance) ?? 0) + 1);
        sections += lower;
      }
      last = place;
    }
  }
  return sections;
}
`,
    },
    {
      name: 'Stops behind the last shirt',
      js: `
function firmSections(shirts) {
  const places = new Map();
  let sections = 0;
  shirts.forEach((club, i) => { if (!places.has(club)) places.set(club, []); places.get(club).push(i); });
  for (const own of places.values()) {
    const extra = new Map(), visits = (x) => (extra.get(x) ?? 0) + (x <= 0 ? 1 : 0);
    let balance = 0, low = 0, lower = 0, last = -1;
    for (const place of own) {
      let strangers = place - last - 1;
      for (; strangers > 0 && balance > low; strangers--) {
        lower -= visits(--balance);
        extra.set(balance, (extra.get(balance) ?? 0) + 1);
        sections += lower;
      }
      low -= strangers;
      if (strangers > 0) balance = low;
      lower += visits(balance++);
      extra.set(balance, (extra.get(balance) ?? 0) + 1);
      sections += lower;
      last = place;
    }
  }
  return sections;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function firmSections(shirts) {
  const places = new Map();
  let sections = 0;
  shirts.forEach((club, i) => { if (!places.has(club)) places.set(club, []); places.get(club).push(i); });
  for (const own of places.values()) {
    const extra = new Map(), visits = (x) => (extra.get(x) ?? 0) + (x <= 0 ? 1 : 0);
    let balance = 0, low = 0, lower = 0, last = -1;
    for (const place of [...own, shirts.length]) {
      let strangers = place - last - 1;
      for (; strangers > 0 && balance > low; strangers--) {
        lower -= visits(--balance);
        extra.set(balance, (extra.get(balance) ?? 0) + 1);
        sections = (sections + lower) | 0;
      }
      low -= strangers;
      if (strangers > 0) balance = low;
      if (place < shirts.length) {
        lower += visits(balance++);
        extra.set(balance, (extra.get(balance) ?? 0) + 1);
        sections = (sections + lower) | 0;
      }
      last = place;
    }
  }
  return sections;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking half for more than half', text: 'In 1 2 each club has half, and nobody has the majority. So compare twice the count with the length, and ask for more, not for at least. With balances it means: the later one is higher, not equal.', wrong: 'Counts exactly half as well', shows: { shirts: [1, 2] } },
    { title: 'Counting for one club only', text: 'The largest club of the whole line can be weak in many places, and there others hold the majority. Every club needs its own count.', wrong: 'Counts only for the largest club', shows: { shirts: [1, 1, 2, 2, 2] } },
    { title: 'Forgetting what lies in the jump', text: 'No section ends among the strangers that are jumped over, but some begin there. Whoever starts again with an empty map behind them loses a section like 2 5 5.', wrong: 'Starts over behind strangers', shows: { shirts: [5, 1, 2, 5, 5] } },
    { title: 'Stopping behind the last shirt of a club', text: 'Three shirts of a club are still a majority when one or two strangers follow. So the walk goes on behind the last shirt until the balance is back at its lowest point.', wrong: 'Stops behind the last shirt', shows: { shirts: [5, 5, 1] } },
  ],
  questions: [
    { q: 'Why can no section be counted for two clubs?', a: 'If one club has more than half of the shirts, less than half is left for all others together. So the sections of the clubs never overlap, and the numbers can be added.' },
    { q: 'Could a tree do the counting as well?', a: 'Yes. Put the balances into a Fenwick tree and ask for the number of lower ones. That costs a factor of about 17 for 100,000 fans. It is not needed here, because the balance moves by 1 and the number can be carried along.' },
    { q: 'Is there a way by halving?', a: 'Yes. For the sections across the middle only clubs with a majority in some part that touches the middle can win, and these are at most about 2 · log n. Count for each of them across the middle, then treat both halves in the same way. That is a little slower, but needs no jump.' },
  ],
  related: ['value-that-fills-more-than-half', 'value-that-fills-more-than-half-of-a-range', 'longest-stretch-with-more-good-days-than-bad'],
}
