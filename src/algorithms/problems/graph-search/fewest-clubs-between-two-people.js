const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const know = (xs) => `${list(xs)} ${xs.length > 1 ? 'know' : 'knows'}`
// Different card numbers, spread over the whole range
const cards = (r, k) => { const seen = new Set([0, 1000000000].slice(0, k)); while (seen.size < k) seen.add(r.int(1, 999999999)); return r.shuffle([...seen]) }
// n clubs in a row: each shares one member with the next one
const row = (r, n, each, mix) => {
  const people = cards(r, n * (each - 1) + 1), clubs = range(0, n).map((c) => r.shuffle(people.slice(c * (each - 1), (c + 1) * (each - 1) + 1)))
  return { clubs: mix ? r.shuffle(clubs) : clubs, teller: people[0], listener: people.at(-1) }
}

// The best way with one line changed, for the wrong answers
const changed = ({ same = 'if (teller === listener) return 0;', index = 'clubsOf.has(p) ? clubsOf.get(p).push(c) : clubsOf.set(p, [c])', answer = 'count' }) => `
function fewestClubs(clubs, teller, listener) {
  ${same}
  const clubsOf = new Map();
  clubs.forEach((members, c) => members.forEach((p) => { ${index}; }));
  const known = new Set([teller]), entered = new Set();
  let ring = [teller];
  for (let count = 1; ring.length > 0; count++) {
    const later = [];
    for (const person of ring) for (const c of clubsOf.get(person) ?? []) {
      if (entered.has(c)) continue;
      entered.add(c);
      for (const other of clubs[c]) {
        if (other === listener) return ${answer};
        if (!known.has(other)) { known.add(other); later.push(other); }
      }
    }
    ring = later;
  }
  return -1;
}
`

export default {
  rank: 15010,
  title: 'Fewest clubs between two people',
  known: ['breadth-first search', 'bipartite graph'],
  also: ['bus routes', 'fewest bus lines between two stops', 'hypergraph breadth-first search', 'six degrees of separation'],
  level: 'hard',
  sections: ['shortest-paths', 'hashing'],
  parts: { 'graph-search': 'fewest-steps' },
  tags: ['breadth-first search', 'graph', 'hash map', 'queue'],
  topics: ['graph-traversal', 'hash-tables', 'graphs'],
  about: 'News travels only at club evenings, where everybody hears what one member knows. Through how few clubs does it reach a certain person?',

  task: [
    'In a small town people talk only in their clubs. `clubs[i]` lists the card numbers of the members of club `i`. What one member knows, all members of this club know after the next club evening.',
    'The person `teller` has some news for the person `listener`. Return the fewest clubs through which it has to go until `listener` knows it. If it can never get there, return -1.',
    'Somebody may be in many clubs or in none at all. If `teller` and `listener` are the same person, no club is needed and the answer is 0.',
  ],
  call: {
    name: 'fewestClubs',
    takes: {
      clubs: { type: 'int[][]', label: 'Members of each club', min: 0, max: 1000000000, least: 1, upTo: 10000, most: 7 },
      teller: { type: 'int', label: 'Who knows it', min: 0, max: 1000000000, most: 1000000000 },
      listener: { type: 'int', label: 'Who should hear it', min: 0, max: 1000000000, most: 1000000000 },
    },
    gives: 'int',
    valid({ clubs }) {
      if (clubs.some((members) => members.length === 0)) return 'Each club needs at least one member.'
      if (clubs.some((members) => new Set(members).size < members.length)) return 'Nobody can be in the same club twice.'
      if (clubs.reduce((sum, members) => sum + members.length, 0) > 100000) return 'All clubs together may have 100,000 entries at most.'
    },
  },
  examples: [
    { in: { clubs: [[35, 11, 24], [42, 35], [42, 58, 63], [70, 24], [63, 70, 89]], teller: 11, listener: 89 }, out: 3, why: 'In club 0 person 24 hears it, in club 3 person 70, and in club 4 person 89. The way by 35, 42 and 63 goes through four clubs.' },
    { in: { clubs: [[5, 6], [7, 8], [6, 9]], teller: 9, listener: 7 }, out: -1, why: 'From 9 the news gets to 6 and then to 5. Nobody of these three is in the club of 7 and 8.' },
    { in: { clubs: [[3, 4]], teller: 12, listener: 12 }, out: 0, why: 'This person knows it already, and it does not matter that 12 is in no club.' },
  ],
  limits: [
    { is: '1 to 10,000 clubs', so: 'There are 50 million pairs of clubs. Comparing the members of each pair takes too long.' },
    { is: 'All clubs together have up to 100,000 entries', met: ({ clubs }) => clubs.reduce((sum, members) => sum + members.length, 0) === 100000, so: 'One look at every entry costs nothing worth mentioning. Looking at all of them for each club is a billion.' },
    { is: 'Card numbers from 0 to 1,000,000,000', met: ({ clubs }) => { const all = clubs.flat(); return all.includes(0) && all.includes(1000000000) }, so: 'They are too far apart to be places in a list. Use a map.' },
  ],
  hints: [
    'Who knows it after one club, and who after two? Do you have to know more about these people than that they know it?',
    'You often need the clubs of one person. Turn the lists round once at the beginning, so that you need not search for them.',
    'Somebody in the town choir hears the news, and so do the other 500 singers. Do you have to go through the choir again for each of them?',
  ],
  asks: {
    views: { clubs: { type: 'grid', look: 'table', label: 'the clubs and their members' } },
    *steps({ clubs }) {
      const draw = (say, tone = {}) => ({ say, clubs: { rows: clubs, left: clubs.map((_, c) => `club ${c}`), tone } })
      yield draw('Five clubs. Person 11 has news for person 89, but they are in no club together.', { now: [[0, 1]], good: [[4, 2]] })
      yield draw('After one evening everybody in club 0 knows it: 35 and 24 as well.', { now: [[0, 1]], kept: [[0, 0], [0, 2]], good: [[4, 2]] })
      yield draw('35 takes it to club 1, from there 42 to club 2, and 63 to club 4. That makes four clubs.', { bad: [[0, 0], [1, 1], [1, 0], [2, 0], [2, 2], [4, 0]], good: [[4, 2]] })
      yield draw('24 takes it to club 3, and 70 from there to club 4. That makes three clubs.', { pair: [[0, 2], [3, 1], [3, 0], [4, 1]], good: [[4, 2]] })
      yield draw('With two clubs it does not work, so the answer is 3. Clubs are counted, not people.', { good: [[4, 2]] })
    },
  },
  hidden: [
    { name: 'One club with one member', in: { clubs: [[7]], teller: 7, listener: 7 }, breaks: 'Going to a club first and looking afterwards. That gives 1, although the news has nowhere to go.', catches: ['Forgets that both may be the same person'] },
    { name: 'The same person, in no club', in: { clubs: [[1, 2]], teller: 5, listener: 5 }, breaks: 'Looking for the clubs of person 5 and returning -1 as there are none. This person knows it already.', catches: ['Forgets that both may be the same person'] },
    { name: 'Nobody can tell the listener', in: { clubs: [[1, 2], [2, 3]], teller: 1, listener: 4 }, breaks: 'Expecting everybody to be in some club. Person 4 is in none, and the answer is -1.' },
    { name: 'Together in one club', in: { clubs: [[8, 2], [6, 2, 9]], teller: 9, listener: 6 }, breaks: 'Counting people instead of clubs. Two people know it in the end, but it went through one club.', catches: ['Counts people instead of clubs'] },
    { name: 'The clubs stand in a good order', in: { clubs: [[1, 2], [2, 3], [3, 4]], teller: 1, listener: 4 }, breaks: 'Going through the list once and letting the news run on at once. Everybody would know it after one round, but it takes three clubs.', catches: ['Lets the news run on in the same round'] },
    { name: 'The clubs stand in the worst order', in: { clubs: [[3, 4], [2, 3], [1, 2]], teller: 1, listener: 4 }, breaks: 'Going through the list only once. Club 0 meets first, and at that time nobody there knows anything.' },
    { name: 'Member of three clubs', in: { clubs: [[1, 2], [3, 9], [2, 3], [2, 8]], teller: 1, listener: 9 }, breaks: 'Keeping only one club for each person. 2 is in three of them, and only club 2 leads on.', catches: ['Keeps only one club for each person'] },
    { name: 'A long way and a short one', in: { clubs: [[1, 2, 3], [2, 4], [3, 4], [4, 5], [5, 9], [2, 9]], teller: 1, listener: 9 }, breaks: 'Following one trail to its end and believing it. By 3, 4 and 5 it takes more clubs than the two by 2.', catches: ['Takes the first trail that gets there'] },
    { name: 'Five clubs in a ring', in: { clubs: [[1, 2], [2, 9], [1, 3], [3, 4], [4, 9]], teller: 1, listener: 9 }, breaks: 'Going deep first. The trail by 3 and 4 gets to 9 as well, but it goes through three clubs instead of two.', catches: ['Takes the first trail that gets there'] },
    { name: 'The smallest and the largest number', in: { clubs: [[0, 1000000000]], teller: 1000000000, listener: 0 }, breaks: 'Taking the number 0 for nobody, as in `if (!listener)`. Person 0 is a member like all others.', catches: ['Counts people instead of clubs'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Letting the news run on within one round. Here it makes a few rounds look like one or two.', catches: ['Lets the news run on in the same round'] },
    { name: 'Largest size, 10,000 clubs in a row', size: 10000, make: 'worst', want: ({ clubs }) => clubs.length, breaks: 'Asking all clubs again in every round. Each round reaches one more club, so there are 10,000 rounds with 100,000 looks each.', catches: ['round-by-round'] },
    { name: 'Largest size, everybody in one club', size: 100000, make: (r, n) => { const people = cards(r, n - 2); return { clubs: [people.slice(0, n >> 1), [people[0]], people.slice(n >> 1).concat(people[(n >> 1) - 1])], teller: people[0], listener: people.at(-1) } }, want: () => 2, breaks: 'Linking each member with each other one. A club of 50,000 would make more than a billion links.', catches: ['Counts people instead of clubs'] },
    { name: 'Largest size, one person in all clubs', size: 10000, make: (r, n) => { const people = cards(r, 9 * n + 1); return { clubs: range(0, n).map((c) => [people[9 * n], ...people.slice(9 * c, 9 * c + 9)]), teller: people[0], listener: people[9 * (n >> 1)] } }, want: () => 2, breaks: 'Linking clubs that share a member. One person is in all 10,000, so each club is linked with each other: 50 million links.', catches: ['Keeps only one club for each person'] },
    { name: 'Largest size, nobody can help', size: 10000, make: (r, n, half = Math.max(1, n >> 1)) => { const one = row(r, half, 11, true), people = cards(r, 20), taken = new Set(one.clubs.flat()); return { clubs: [...one.clubs, ...range(0, n - half).map((c) => range(0, 9).map((i) => people[(c + i) % 20])).map((xs) => xs.filter((p) => !taken.has(p))).filter((xs) => xs.length)], teller: one.teller, listener: people[3] === one.teller ? people[4] : [...people].find((p) => !taken.has(p)) } }, want: () => -1, breaks: 'Waiting for a listener who never hears it. The news runs through 5,000 clubs, and then nobody new is left.', catches: ['round-by-round'] },
  ],
  random(r, n) {
    if (n) {
      const people = cards(r, n * 6), clubs = range(0, n).map(() => [...new Set(r.list(Math.min(10, people.length), () => r.pick(people)))])
      return { clubs, teller: clubs[0][0], listener: r.pick(clubs.at(-1)) }
    }
    const last = r.int(3, 12)
    return { clubs: range(0, r.int(1, 7)).map(() => [...new Set(r.ints(r.pick([1, 2, 2, 3, 3, 4]), 1, last))]), teller: r.int(1, last), listener: r.int(1, last) }
  },
  worst: (n) => ({ clubs: range(0, n).map((c) => range(0, 10).map((i) => (c === n - 1 && i === 9 ? 1000000000 : 9 * c + i))), teller: 0, listener: 1000000000 }),

  approaches: [
    {
      id: 'round-by-round',
      name: 'All clubs meet again in every round',
      time: 'O(c · n)', space: 'O(n)',
      growth: false,
      cost: 'Every round looks at all n entries, and there may be as many rounds as there are clubs, c. With 10,000 clubs in a row that is 10,000 times 100,000, so a billion looks into the set.',
      idea: [
        'Play it through. In one round every club meets once. If somebody there knew the news **before this round**, all members know it afterwards.',
        'Write down who has heard it only when the round is over. Else the news would run through several clubs in the same round, depending on the order of the list.',
        'The number of the first round in which the listener hears it is the answer. If a round brings nobody new, no later round will either.',
      ],
      right: 'After round k exactly those people know the news who can be reached through at most k clubs. For one club that is clear. And whoever can be reached through k + 1 clubs shares the last one with somebody who knew it after k, so this person hears it in round k + 1. So the first round in which the listener knows it is the smallest number of clubs.',
      use: 'For a small town, or to check a faster way. It needs no lists besides the set of people who know it.',
      views: { clubs: { type: 'grid', look: 'table', label: 'violet: knew it before this round' }, known: { type: 'set', label: 'known' } },
      *steps({ clubs, teller, listener }) {
        const known = new Set([teller]), left = clubs.map((_, c) => `club ${c}`)
        const draw = (at, say, vars, old, fresh = [], done = false) => ({ at, say, vars, clubs: { rows: clubs, left, tone: { kept: clubs.flatMap((m, c) => m.flatMap((p, i) => (old.has(p) ? [[c, i]] : []))), now: fresh.filter(([, , p]) => !(done && p === listener)).map(([c, i]) => [c, i]), good: fresh.filter(([, , p]) => done && p === listener).map(([c, i]) => [c, i]) } }, known: { cells: [...known], tone: { now: fresh.map(([, , p]) => p) } } })
        if (teller === listener) { yield draw('same', `${teller} is both the teller and the listener. No club is needed.`, {}, known); return 0 }
        yield draw('begin', `At first only ${teller} knows it. ${listener} should hear it.`, {}, known)
        for (let round = 1; ; round++) {
          const fresh = [], old = new Set(known), met = []
          clubs.forEach((members, c) => { if (members.some((p) => old.has(p))) { met.push(c); members.forEach((p, i) => { if (!old.has(p)) fresh.push([c, i, p]) }) } })
          const people = [...new Set(fresh.map(([, , p]) => p))]
          if (!people.length) { yield draw(['round', 'end'], `Round ${round}: ${met.length ? `in ${met.length > 1 ? 'clubs' : 'club'} ${list(met)} everybody knows it already` : `${teller} is in no club`}. Nobody new hears it, so the answer is −1.`, { round }, old); return -1 }
          people.forEach((p) => known.add(p))
          const done = known.has(listener)
          yield draw(['round', 'hear', 'learn', ...(done ? ['done'] : [])], done ? `Round ${round}: ${list(people)} ${people.length > 1 ? 'hear' : 'hears'} it. That includes ${listener}, so ${some(round, 'club')} ${round > 1 ? 'are' : 'is'} enough.` : `Round ${round}: somebody knows it in ${met.length > 1 ? 'clubs' : 'club'} ${list(met)}. Now ${know(people)} it too.`, { round }, old, fresh, done)
          if (done) return round
        }
      },
      code: {
        python: `
def fewest_clubs(clubs, teller, listener):
    if teller == listener:
        return 0                                 #@ same
    known, count = {teller}, 0                   #@ begin
    while True:
        count += 1                               #@ round
        fresh = []
        for members in clubs:
            if any(p in known for p in members):
                fresh += [p for p in members if p not in known]    #@ hear
        if not fresh:
            return -1                            #@ end
        known.update(fresh)                      #@ learn
        if listener in known:
            return count                         #@ done
`,
        js: `
function fewestClubs(clubs, teller, listener) {
  if (teller === listener) return 0;             //@ same
  const known = new Set([teller]);               //@ begin
  for (let round = 1; ; round++) {               //@ round
    const fresh = [];
    for (const members of clubs) {
      if (!members.some((p) => known.has(p))) continue;
      for (const p of members) if (!known.has(p)) fresh.push(p);    //@ hear
    }
    if (fresh.length === 0) return -1;           //@ end
    for (const p of fresh) known.add(p);         //@ learn
    if (known.has(listener)) return round;       //@ done
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestClubs(int[][] clubs, int teller, int listener) {
    if (teller == listener) return 0;            //@ same
    Set<Integer> known = new HashSet<>(List.of(teller));    //@ begin
    for (int round = 1; ; round++) {             //@ round
      List<Integer> fresh = new ArrayList<>();
      for (int[] members : clubs) {
        boolean heard = false;
        for (int p : members) heard |= known.contains(p);
        if (!heard) continue;
        for (int p : members) if (!known.contains(p)) fresh.add(p);    //@ hear
      }
      if (fresh.isEmpty()) return -1;            //@ end
      known.addAll(fresh);                       //@ learn
      if (known.contains(listener)) return round;    //@ done
    }
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int fewestClubs(const vector<vector<int>>& clubs, int teller, int listener) {
  if (teller == listener) return 0;              //@ same
  unordered_set<int> known = {teller};           //@ begin
  for (int round = 1; ; round++) {               //@ round
    vector<int> fresh;
    for (const auto& members : clubs) {
      bool heard = false;
      for (int p : members) heard |= known.count(p) > 0;
      if (!heard) continue;
      for (int p : members) if (!known.count(p)) fresh.push_back(p);    //@ hear
    }
    if (fresh.empty()) return -1;                //@ end
    known.insert(fresh.begin(), fresh.end());    //@ learn
    if (known.count(listener)) return round;     //@ done
  }
}
`,
      },
    },
    {
      id: 'people-and-clubs',
      name: 'Rings of people, each club entered once',
      time: 'O(n)', space: 'O(n)',
      cost: 'Here n counts the entries of all clubs. The lists are turned round once. Then each club is entered a single time and each of its entries looked at once. For 100,000 entries that is a few hundred thousand steps.',
      idea: [
        'Two kinds of points take turns here, people and clubs. A person leads to all clubs they are in, and a club leads to all its members. So walk in **rings**: the teller, then all who hear it through one club, then all who need two.',
        'To find the clubs of a person, go through the lists once beforehand and write down for each person in which clubs they are.',
        'When a club is entered, all its members know the news. It can never bring anybody new again, so cross it out. This one cross is what makes it fast: without it, a club of 50,000 people would be read 50,000 times.',
      ],
      right: 'The rings come in the order of the number of clubs. Whoever is in ring k + 1 shares a club with somebody in ring k, and this club cannot have been entered before, or the person would be in an earlier ring. So nobody gets too large a number, and crossing out a club loses nothing: from its first visit on, all its members have their number.',
      use: 'For groups of any size: bus lines and stops, films and actors, words that share a pattern.',
      views: { clubs: { type: 'grid', look: 'table', label: 'clubs, faded once entered' }, ring: { type: 'queue', label: 'ring: whose clubs are asked now' } },
      *steps({ clubs, teller, listener }) {
        const left = clubs.map((_, c) => `club ${c}`), known = new Set([teller]), entered = new Set()
        let ring = [teller]
        const draw = (at, say, vars, c = -1, fresh = [], cells = ring, lit = {}) => ({ at, say, vars, clubs: { rows: clubs, left, tone: { gone: [...entered].filter((x) => x !== c).flatMap((x) => clubs[x].map((_, i) => [x, i])), ...(c < 0 ? { now: clubs.flatMap((m, x) => m.flatMap((p, i) => (p === teller && !entered.size ? [[x, i]] : []))) } : { kept: clubs[c].flatMap((p, i) => (fresh.includes(p) ? [] : [[c, i]])), now: clubs[c].flatMap((p, i) => (fresh.includes(p) && p !== listener ? [[c, i]] : [])), good: clubs[c].flatMap((p, i) => (fresh.includes(p) && p === listener ? [[c, i]] : [])) }) } }, ring: { cells: [...cells], tone: lit } })
        if (teller === listener) { yield draw('same', `${teller} is both the teller and the listener. No club is needed.`, {}); return 0 }
        yield draw(['index', 'begin'], `Write down for each person in which clubs they are. The first ring is ${teller} alone.`, {})
        for (let count = 1; ring.length; count++) {
          const later = []
          let first = true
          for (let i = 0; i < ring.length; i++) {
            const person = ring[i], mine = range(0, clubs.length).filter((c) => clubs[c].includes(person))
            for (const c of mine) {
              if (entered.has(c)) continue
              entered.add(c)
              const fresh = clubs[c].filter((p) => !known.has(p))
              fresh.forEach((p) => { known.add(p); later.push(p) })
              const hit = fresh.includes(listener)
              yield draw([...(first ? ['round'] : []), 'enter', ...(fresh.length ? ['tell'] : []), ...(hit ? ['done'] : [])], `${person} takes it to club ${c}. ${hit ? `There ${listener} hears it, after ${some(count, 'club')}.` : fresh.length ? `Now ${know(fresh)} it, after ${some(count, 'club')}.` : 'Everybody there knows it already.'}`, { count }, c, fresh, ring, { now: [i] })
              first = false
              if (hit) return count
            }
          }
          ring = later
          if (!ring.length) { yield draw('end', `Nobody new has heard it, and ${listener} does not know it. The answer is −1.`, {}, -1, [], []); return -1 }
          yield draw('next', `The next ring: ${list(ring)}. All of them needed ${some(count, 'club')}.`, { count })
        }
        return -1
      },
      code: {
        python: `
def fewest_clubs(clubs, teller, listener):
    if teller == listener:
        return 0                                 #@ same
    clubs_of = {}
    for c, members in enumerate(clubs):
        for person in members:
            clubs_of.setdefault(person, []).append(c)    #@ index

    known, entered = {teller}, set()             #@ begin
    ring, count = [teller], 0                    #@ begin
    while ring:
        count += 1                               #@ round
        later = []
        for person in ring:
            for c in clubs_of.get(person, []):
                if c in entered:
                    continue
                entered.add(c)                   #@ enter
                for other in clubs[c]:
                    if other in known:
                        continue
                    known.add(other)             #@ tell
                    later.append(other)          #@ tell
                    if other == listener:
                        return count             #@ done
        ring = later                             #@ next
    return -1                                    #@ end
`,
        js: `
function fewestClubs(clubs, teller, listener) {
  if (teller === listener) return 0;             //@ same
  const clubsOf = new Map();
  clubs.forEach((members, c) => {
    for (const person of members) {
      if (!clubsOf.has(person)) clubsOf.set(person, []);
      clubsOf.get(person).push(c);               //@ index
    }
  });

  const known = new Set([teller]), entered = Array(clubs.length).fill(false);    //@ begin
  let ring = [teller];                           //@ begin
  for (let count = 1; ring.length > 0; count++) {    //@ round
    const later = [];
    for (const person of ring) {
      for (const c of clubsOf.get(person) ?? []) {
        if (entered[c]) continue;
        entered[c] = true;                       //@ enter
        for (const other of clubs[c]) {
          if (known.has(other)) continue;
          known.add(other);                      //@ tell
          later.push(other);                     //@ tell
          if (other === listener) return count;  //@ done
        }
      }
    }
    ring = later;                                //@ next
  }
  return -1;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestClubs(int[][] clubs, int teller, int listener) {
    if (teller == listener) return 0;            //@ same
    Map<Integer, List<Integer>> clubsOf = new HashMap<>();
    for (int c = 0; c < clubs.length; c++) {
      for (int person : clubs[c]) {
        clubsOf.computeIfAbsent(person, k -> new ArrayList<>()).add(c);    //@ index
      }
    }

    Set<Integer> known = new HashSet<>(List.of(teller));    //@ begin
    boolean[] entered = new boolean[clubs.length];          //@ begin
    List<Integer> ring = new ArrayList<>(List.of(teller));  //@ begin
    for (int count = 1; !ring.isEmpty(); count++) {         //@ round
      List<Integer> later = new ArrayList<>();
      for (int person : ring) {
        for (int c : clubsOf.getOrDefault(person, List.of())) {
          if (entered[c]) continue;
          entered[c] = true;                     //@ enter
          for (int other : clubs[c]) {
            if (known.contains(other)) continue;
            known.add(other);                    //@ tell
            later.add(other);                    //@ tell
            if (other == listener) return count; //@ done
          }
        }
      }
      ring = later;                              //@ next
    }
    return -1;                                   //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestClubs(const vector<vector<int>>& clubs, int teller, int listener) {
  if (teller == listener) return 0;              //@ same
  unordered_map<int, vector<int>> clubsOf;
  for (int c = 0; c < (int)clubs.size(); c++) {
    for (int person : clubs[c]) clubsOf[person].push_back(c);    //@ index
  }

  unordered_set<int> known = {teller};           //@ begin
  vector<bool> entered(clubs.size(), false);     //@ begin
  vector<int> ring = {teller};                   //@ begin
  for (int count = 1; !ring.empty(); count++) {  //@ round
    vector<int> later;
    for (int person : ring) {
      for (int c : clubsOf[person]) {
        if (entered[c]) continue;
        entered[c] = true;                       //@ enter
        for (int other : clubs[c]) {
          if (known.count(other)) continue;
          known.insert(other);                   //@ tell
          later.push_back(other);                //@ tell
          if (other == listener) return count;   //@ done
        }
      }
    }
    ring = later;                                //@ next
  }
  return -1;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the news run on in the same round',
      js: `
function fewestClubs(clubs, teller, listener) {
  const known = new Set([teller]);
  for (let round = 0, before = 0; before < known.size; round++) {
    if (known.has(listener)) return round;
    before = known.size;
    for (const members of clubs) if (members.some((p) => known.has(p))) for (const p of members) known.add(p);
  }
  return -1;
}
`,
    },
    { name: 'Counts people instead of clubs', js: changed({ answer: 'count + 1' }) },
    { name: 'Forgets that both may be the same person', js: changed({ same: '' }) },
    { name: 'Keeps only one club for each person', js: changed({ index: 'clubsOf.set(p, [c])' }) },
    {
      name: 'Takes the first trail that gets there',
      js: `
function fewestClubs(clubs, teller, listener) {
  const clubsOf = new Map(), known = new Set([teller]), entered = new Set(), waiting = [[teller, 0]];
  clubs.forEach((members, c) => members.forEach((p) => { clubsOf.has(p) ? clubsOf.get(p).push(c) : clubsOf.set(p, [c]); }));
  while (waiting.length > 0) {
    const [person, count] = waiting.pop();
    if (person === listener) return count;
    for (const c of clubsOf.get(person) ?? []) {
      if (entered.has(c)) continue;
      entered.add(c);
      for (const p of clubs[c]) if (!known.has(p)) { known.add(p); waiting.push([p, count + 1]); }
    }
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'The news runs on too early', text: 'If somebody counts as informed in the middle of a round, the next club on the list hears it in the same round. Then the answer depends on the order of the list. Collect the new people and add them at the end.', wrong: 'Lets the news run on in the same round', shows: { clubs: [[1, 2], [2, 3]], teller: 1, listener: 3 } },
    { title: 'A club for each person, not a list', text: 'A map from person to club keeps only the last one written. But the people in several clubs are exactly those who carry news from one to another.', wrong: 'Keeps only one club for each person', shows: { clubs: [[1, 2], [2, 3], [2, 4]], teller: 1, listener: 3 } },
    { title: 'Nobody has to go anywhere', text: 'If teller and listener are the same person, the answer is 0, even for somebody without a club. Check this before the walk begins.', wrong: 'Forgets that both may be the same person', shows: { clubs: [[1, 2]], teller: 2, listener: 2 } },
    { title: 'Reading a club again for each member', text: 'It is not enough to mark the people. If a club is not crossed out, each of its members reads the whole list again. With 50,000 members that is 2.5 billion looks, all for nothing.' },
  ],
  questions: [
    { q: 'Could the clubs be the points, with a link between two that share a member?', a: 'Yes, and the walk would be right. But somebody who is in all 10,000 clubs makes 50 million links. With people and clubs as two kinds of points there are only as many links as entries.' },
    { q: 'How do I find out which clubs they are?', a: 'Remember for each person from whom and in which club they heard it. When the listener is reached, go back along these notes to the teller and turn the list round.' },
    { q: 'Would it help to begin at both ends?', a: 'Often. The rings of teller and listener grow until they meet, and two small rings hold fewer people than one large one. The number of steps in the worst case stays the same.' },
    { q: 'What if some clubs meet only once a month?', a: 'Then a club has a length, and rings are no longer enough. Give each club its waiting time and always go on from the person who hears it soonest, as in the search for shortest ways with a heap.' },
    { q: 'Why does the count not need the number of people?', a: 'Between two clubs on the way there is exactly one person. So k clubs always mean k − 1 people between teller and listener, and the fewest clubs are the fewest people as well.' },
  ],
  related: ['word-ladder', 'fewest-links-between-two-points', 'join-groups-that-share-a-member', 'walk-a-graph-in-rings'],
}
