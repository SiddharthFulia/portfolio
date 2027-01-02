const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const PEOPLE = 'ABCDEFGHIJ'
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const named = (set) => [...PEOPLE].filter((_, i) => set >> i & 1).join('') || '–'
const hatsOf = (likes) => [...new Set(likes.flat())].sort((a, b) => a - b)
const fansOf = (likes, hat) => upTo(likes.length).filter((i) => likes[i].includes(hat))
// Who likes which hat: a row for each person, a column for each hat that anybody likes. Of many hats, six around the one in question.
const TABLE = { type: 'grid', label: 'who likes which hat, hats from left to right' }
const table = (likes, tone = {}) => {
  const all = hatsOf(likes), last = all.indexOf(Object.values(tone).flat().at(-1)?.[1]), from = Math.max(0, Math.min(last - 2, all.length - 6)), hats = all.slice(from, from + 6)
  const at = ([i, hat]) => [i, hats.indexOf(hat)], seen = ([, hat]) => hats.includes(hat)
  return { rows: likes.map((list) => hats.map((hat) => (list.includes(hat) ? hat : ''))), top: hats, left: likes.map((_, i) => PEOPLE[i]), tone: Object.fromEntries(Object.entries(tone).map(([look, pairs]) => [look, pairs.filter(seen).map(at)])) }
}
// All ways in which the people of a set wear hats up to a number, each as a list of [person, hat]
const outfits = (likes, set, most) => {
  let list = [[]]
  for (const i of upTo(likes.length)) if (set >> i & 1) list = list.flatMap((way) => likes[i].filter((hat) => hat <= most && !way.some(([, h]) => h === hat)).map((hat) => [...way, [i, hat]]))
  return list
}
const told = (way) => spoken(way.map(([i, hat]) => `${PEOPLE[i]} with hat ${hat}`))

export default {
  rank: 748,
  title: 'Different hats for everyone',
  also: ['number of ways to wear different hats to each other', 'count matchings with a bitmask', 'permanent of a matrix'],
  level: 'hard',
  sections: ['bits'],
  tags: ['dynamic programming', 'bitmask', 'counting', 'matching'],
  topics: [],
  about: 'Every actor names the hats that suit them, and no hat can be worn twice. Count the ways to dress them all, by asking the hats instead of the actors.',

  task: [
    'In the wardrobe of a theatre up to 40 hats hang on hooks, numbered from 1 to 40. In the next play everybody on the stage wears one. `likes[i]` holds the numbers of the hats that suit person i. In the examples these people are called A, B, C and so on, in this order.',
    'In how many ways can everybody get a hat that suits them, with no hat given to two people? Two ways are different if at least one person wears another hat. Hats may be left over. If it cannot be done, return 0. The number can have 16 digits, so it needs 64 bits in Java and C++.',
  ],
  call: {
    name: 'waysToDress',
    takes: { likes: { type: 'int[][]', label: 'Hats for each person', min: 1, max: 40, least: 1, upTo: 10, most: 3 } },
    gives: 'long',
    valid: ({ likes }) => (likes.some((list) => !list.length || new Set(list).size < list.length) ? 'Hats for each person: at least one hat, and none of them twice.' : undefined),
  },
  examples: [
    { in: { likes: [[1, 2], [2, 3], [1, 2, 4]] }, out: 5, why: 'With hat 1 for A: B 2 and C 4, or B 3 and C 2, or B 3 and C 4. With hat 2 for A: B 3, and C has 1 or 4.' },
    { in: { likes: [[7], [7]] }, out: 0, why: 'Both can wear only hat 7, and it hangs there once.' },
    { in: { likes: [[1, 2, 3], [1, 2, 3]] }, out: 6, why: 'Three hats for the first person, and after that two are left for the second one.' },
    { in: { likes: [[40, 8, 15]] }, out: 3, why: 'One person can put on any of the three.' },
  ],
  limits: [
    { is: '1 to 10 people', so: 'That makes 2¹⁰ = 1,024 different sets of people.' },
    { is: 'Hats with numbers from 1 to 40', so: 'The hats form 2⁴⁰ sets, more than a trillion. A table over these is out of reach.' },
    { is: 'At least one hat suits each person, at most all 40', so: 'If all hats suit all ten, the count is 40 · 39 · 38 and so on, ten factors. That has 16 digits.', met: ({ likes }) => likes.some((list) => list.length === 40) },
  ],
  hints: [
    'Dress one person after the other. What do you have to remember about the people who are ready, before the next one chooses?',
    'Remembering the hats that are gone takes too many notes: with ten people and 40 hats there are hundreds of millions of such sets. Which side is smaller, the hats or the people?',
    'So go from hook to hook. Each hat stays there, or one person takes it who has none yet. All that counts for the next hook is who has a hat by now.',
  ],
  asks: {
    views: { likes: TABLE },
    *steps({ likes }) {
      const draw = (say, tone = {}) => ({ say, likes: table(likes, tone) })
      yield draw('Three people A, B and C, and four hats. A row shows which hats suit one person.')
      yield draw('A wears hat 1, B hat 2 and C hat 4. Everybody has one that suits them. This is one way.', { good: [[0, 1], [1, 2], [2, 4]] })
      yield draw('This does not count: A and B both want hat 2, but it exists only once.', { bad: [[0, 2], [1, 2]], pair: [[2, 4]] })
      yield draw('A 1, B 3 and C 4 is another way, although only B changed. Hat 2 stays on its hook, and that is fine.', { good: [[0, 1], [1, 3], [2, 4]] })
      yield draw('There are 5 ways in all. Return only this number, 5.')
    },
  },
  hidden: [
    { name: 'Nobody shares a hat', in: { likes: [[1, 2], [3, 4], [5]] }, breaks: 'Code that takes one hat off each longer list and multiplies.', catches: ['Takes one hat off each longer list and multiplies'] },
    { name: 'Three people, two hats', in: { likes: [[1, 2], [1, 2], [1, 2]] }, breaks: 'Code that multiplies the lengths of the lists.', catches: ['Multiplies the lengths of the lists', 'Fills the one row from the front'] },
    { name: 'One hat decides everything', in: { likes: [[5], [5, 6], [5, 6, 9]] }, breaks: 'Code that fills the one row from the front.', catches: ['Multiplies the lengths of the lists', 'Fills the one row from the front'] },
    { name: 'Ten in a row, two hats each', in: { likes: upTo(10).map((i) => [i + 1, i + 2]) }, breaks: 'Code that takes one hat off each longer list and multiplies, or that multiplies the lengths of the lists.', catches: ['Multiplies the lengths of the lists', 'Takes one hat off each longer list and multiplies', 'Fills the one row from the front'] },
    { name: 'Eight people, the same eight hats', in: { likes: upTo(8).map(() => upTo(8).map((h) => 40 - h)) }, breaks: 'Code that counts which hats are worn, not who wears them.', catches: ['Multiplies the lengths of the lists', 'Fills the one row from the front', 'Counts which hats are worn, not who wears them'] },
    { name: 'Two people like all forty', in: { likes: [upTo(40).map((h) => h + 1), upTo(40).map((h) => h + 1)] }, breaks: 'Code that counts which hats are worn, not who wears them.', catches: ['Multiplies the lengths of the lists', 'Fills the one row from the front', 'Counts which hats are worn, not who wears them'] },
    { name: 'The first and the last hook', in: { likes: [[1, 40], [40, 1], [20]] }, breaks: 'Code that fills the one row from the front, or that takes one hat off each longer list and multiplies.', catches: ['Multiplies the lengths of the lists', 'Takes one hat off each longer list and multiplies', 'Fills the one row from the front', 'Counts which hats are worn, not who wears them'] },
    { name: 'Two groups that do not meet', in: { likes: [[1, 2, 3], [2, 3], [11, 12], [12, 13], [11, 13]] }, breaks: 'Code that counts which hats are worn, not who wears them.', catches: ['Multiplies the lengths of the lists', 'Takes one hat off each longer list and multiplies', 'Fills the one row from the front', 'Counts which hats are worn, not who wears them'] },
    { name: 'A ring of four', in: { likes: [[1, 2], [2, 3], [3, 4], [4, 1]] }, breaks: 'Code that multiplies the lengths of the lists, or that fills the one row from the front.', catches: ['Multiplies the lengths of the lists', 'Takes one hat off each longer list and multiplies', 'Fills the one row from the front', 'Counts which hats are worn, not who wears them'] },
    { name: 'Random, size 40', size: 40, make: 'random', breaks: 'Ways that are right but too slow. “Dress one person after the other” runs out of time here.', catches: ['person-after-person', 'Multiplies the lengths of the lists', 'Takes one hat off each longer list and multiplies', 'Fills the one row from the front'] },
    { name: 'Hardest, size 40', size: 40, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Dress one person after the other” runs out of time here.', catches: ['person-after-person', 'Multiplies the lengths of the lists', 'Fills the one row from the front'] },
  ],
  random: (r, n) => {
    if (n) return { likes: r.list(Math.min(10, Math.max(2, Math.floor(n * 0.75))), () => r.shuffle(upTo(n).map((h) => h + 1)).slice(0, r.int(Math.ceil(n / 4), n))) }
    const size = r.pick([2, 3, 3, 3]), most = r.pick([3, 4, 5])
    return { likes: r.list(size, () => r.shuffle(upTo(most).map((h) => h + 1)).slice(0, r.int(1, Math.min(3, most))).sort((a, b) => a - b)) }
  },
  worst: (n) => ({ likes: upTo(Math.min(10, Math.max(1, n - 1))).map(() => upTo(n).map((h) => h + 1)) }),

  approaches: [
    {
      id: 'person-after-person',
      name: 'Dress one person after the other',
      time: 'O(hᵖ)', space: 'O(h)',
      cost: 'h is the number of hats and p the number of people. Everybody has up to h hats to choose from, and the choices multiply. Ten people who like all 40 hats can be dressed in 3 million billion ways. At a billion ways a second that takes more than a month.',
      idea: [
        'A takes one of their hats. Then B takes one that is still on its hook, then C, and so on. When everybody has one, that is one way.',
        'Then take the last hat back and try the next one. In this order all ways come up, one after the other.',
      ],
      right: 'A way says for each person which hat they wear. In this walk each person tries every hat that suits them and is still there. So every way comes up, and no way comes up twice, because two ways part where somebody takes another hat.',
      use: 'For a few people with short lists, or when you want to see the ways and not only count them.',
      views: { likes: TABLE, tree: { type: 'tree', label: 'hat of A, then of B, then of C' } },
      *steps({ likes }) {
        const n = likes.length, total = outfits(likes, 2 ** n - 1, 40).length, small = total <= 8 && n > 1 && likes[0].length < 5 && likes.every((l) => l.length < 5), cells = [''], kids = [[]]
        let found = 0, told2 = 0
        const draw = (at, say, way, look = 'pair', tree = {}, more = {}) => ({ at, say, vars: { found }, likes: table(likes, { [look]: way, ...more }), ...(small && { tree: { cells, kids, tone: tree } }) })
        yield draw('start', `Begin with A. ${likes[0].length > 9 ? `${likes[0].length} hats suit A` : likes[0].length > 1 ? `Hats ${spoken(likes[0])} suit A` : `Only hat ${likes[0][0]} suits A`}, and all hats are on their hooks.`, [], 'pair', { now: [0] }, { now: likes[0].map((hat) => [0, hat]) })
        const quiet = () => told2 > 40
        function* dress(i, way, path) {
          const gone = way.map(([, hat]) => hat), free = likes[i].filter((hat) => !gone.includes(hat)), lost = likes[i].filter((hat) => gone.includes(hat))
          if (!free.length) {
            if (!quiet()) { told2++; yield draw('gone', `${PEOPLE[i]} has no hat to choose from: ${spoken(lost)} ${lost.length > 1 ? 'are' : 'is'} gone already. Take the last hat back.`, way, 'pair', { bad: path }, { bad: lost.map((hat) => [i, hat]) }) }
            return
          }
          for (const hat of free) {
            const next = [...way, [i, hat]], id = cells.length
            cells.push(hat); kids.push([]); kids[path.at(-1)].push(id)
            const end = i === n - 1
            if (end) found++
            if (!quiet()) {
              told2++
              const reason = lost.length ? ` Hat ${spoken(lost)} ${lost.length > 1 ? 'are' : 'is'} gone.`.replace('Hat', lost.length > 1 ? 'Hats' : 'Hat') : ''
              yield draw(end ? ['take', 'done'] : 'take', end ? `${PEOPLE[i]} takes hat ${hat}.${reason} Everybody has one: way number ${found}.` : `${PEOPLE[i]} takes hat ${hat}.${reason} ${PEOPLE[i + 1]} is next.`, next, end ? 'good' : 'pair', { [end ? 'good' : 'now']: [...path, id] })
            }
            if (!end) yield* dress(i + 1, next, [...path, id])
          }
        }
        yield* dress(0, [], [0])
        if (small && n === 3 && found > 1) yield draw([], 'What C can still take depends only on which hats are gone. A note for each such set would save work, but with ten people and 40 hats there are over 370 million sets.', [], 'pair', {}, { now: likes[2].map((hat) => [2, hat]) })
        yield draw('end', `${found ? `${quiet() ? 'And so on, until all' : 'All'} choices are tried. There ${found === 1 ? 'is 1 way' : `are ${found} ways`}` : 'No choice leads to the end. There is no way, so the answer is 0'}.`, [])
        return found
      },
      code: {
        python: `
def ways_to_dress(likes):
    gone = set()

    def dress(i):
        if i == len(likes):
            return 1                             #@ done
        ways = 0
        for hat in likes[i]:
            if hat in gone:                      #@ gone
                continue
            gone.add(hat)                        #@ take
            ways += dress(i + 1)
            gone.remove(hat)
        return ways

    return dress(0)                              #@ start end
`,
        js: `
function waysToDress(likes) {
  const gone = new Set();

  function dress(i) {
    if (i === likes.length) return 1;            //@ done
    let ways = 0;
    for (const hat of likes[i]) {
      if (gone.has(hat)) continue;               //@ gone
      gone.add(hat);                             //@ take
      ways += dress(i + 1);
      gone.delete(hat);
    }
    return ways;
  }

  return dress(0);                               //@ start end
}
`,
        java: `
class Solution {
  static long waysToDress(int[][] likes) {
    return dress(likes, 0, new boolean[41]);     //@ start end
  }

  static long dress(int[][] likes, int i, boolean[] gone) {
    if (i == likes.length) return 1;             //@ done
    long ways = 0;
    for (int hat : likes[i]) {
      if (gone[hat]) continue;                   //@ gone
      gone[hat] = true;                          //@ take
      ways += dress(likes, i + 1, gone);
      gone[hat] = false;
    }
    return ways;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long dress(vector<vector<int>>& likes, int i, vector<bool>& gone) {
  if (i == (int) likes.size()) return 1;         //@ done
  long long ways = 0;
  for (int hat : likes[i]) {
    if (gone[hat]) continue;                     //@ gone
    gone[hat] = true;                            //@ take
    ways += dress(likes, i + 1, gone);
    gone[hat] = false;
  }
  return ways;
}

long long waysToDress(vector<vector<int>>& likes) {
  vector<bool> gone(41, false);
  return dress(likes, 0, gone);                  //@ start end
}
`,
      },
    },
    {
      id: 'hat-after-hat',
      name: 'Ask the hats: who takes you?',
      time: 'O(h · p · 2ᵖ)', space: 'O(2ᵖ)',
      cost: 'h is the number of hats and p the number of people. For each hat and each person who likes it, all 2ᵖ sets of people are looked at once. For 40 hats and 10 people these are about 400,000 steps.',
      idea: [
        'Turn the question round. Do not go from person to person, but from hook to hook. Each hat stays there, or exactly one person takes it who likes it and has none yet.',
        'What do you have to remember on the way? Not which hats are gone, for you never come back to a hook. Only who has a hat by now. Three people form 8 such sets, ten people 1,024, and it does not matter how many hats there are.',
        'So keep for each set of people the number of ways to dress exactly these. A new hat makes a new row out of the old one. Every number stays, for the case that nobody takes the hat. If B takes it, the number of AC is also added to ABC, and in the same way for every set without B.',
      ],
      right: [
        'In a way, each hat is worn by nobody or by one person. So going through the hats describes every way exactly once: for each hook there is one decision.',
        'Two ways that have dressed the same people have the same possibilities at all the hooks to come. That is why one number for the whole set is enough. New numbers are made from the old row only, so no hat is given to two people.',
      ],
      use: 'Whenever two sides are matched and one of them is small. Write the notes about the small side, and walk along the large one.',
      views: { likes: TABLE, ways: { type: 'grid', label: 'ways, by who has a hat' } },
      *steps({ likes }) {
        const n = likes.length, sets = upTo(2 ** n), hats = hatsOf(likes), row = sets.map((s) => (s ? 0 : 1)), blank = sets.map(() => '')
        let old = row, fresh = blank
        const draw = (at, say, hat, tone = {}, look = {}, arrows = []) => ({ at, say, vars: hat === null ? {} : { hat }, likes: table(likes, tone), ways: { rows: [old, fresh], top: sets.map(named), left: ['old', 'new'], tone: Object.fromEntries(Object.entries(look).map(([k, list]) => [k, list])), arrows } })
        yield draw('start', `Go from hook to hook now. A cell counts the ways in which exactly these people have a hat. No hook is done yet: nobody has one, and that is 1 way.`, null, {}, { good: [[0, 0]] })
        if (n > 1) yield draw([], `In the code each set is a number: ${spoken([...PEOPLE.slice(0, n)].map((who, i) => (i ? `${who} ${2 ** i}` : `${who} counts 1`)))}. So ${named(n > 2 ? 5 : 3)} is ${n > 2 ? 5 : 3}. That is also the order of the cells, from 0 for nobody to ${2 ** n - 1} for everybody.`, null, {}, { now: [[0, n > 2 ? 5 : 3]] })
        let explained = false, plain = false, alone = false
        for (const [k, hat] of hats.entries()) {
          const fans = fansOf(likes, hat)
          if (k) old = fresh
          fresh = [...old]
          yield draw('stay', `Hat ${hat}. ${k ? 'The numbers are carried over again.' : 'If nobody takes it, nothing changes, so every number is carried over.'} ${spoken(fans.map((i) => PEOPLE[i]))} like${fans.length > 1 ? '' : 's'} it.`, hat, { now: fans.map((i) => [i, hat]) }, { kept: sets.filter((s) => old[s]).map((s) => [1, s]) })
          for (const i of fans) {
            const from = sets.filter((s) => !(s >> i & 1) && old[s])
            // The first time that a number of the new row has grown already, although this person still starts from the old one
            const grown = alone ? undefined : from.find((s) => s && fresh[s] !== old[s]), gets = (s, k) => `${named(s + 2 ** i)}${k ? '' : ' gets'} ${old[s]} more`
            const how = grown !== undefined ? `Read the old row only: ${named(grown)} still says ${old[grown]} there, because nobody wears hat ${hat} yet. So ${spoken([grown, ...from.filter((s) => s !== grown)].slice(0, 4).map(gets))}.`
              : `${plain ? 'In the same way' : `Go on from each set without ${PEOPLE[i]} that has a number:`} ${spoken(from.slice(0, 4).map(gets))}.`
            if (grown !== undefined) alone = true
            else if (from.length && (k || from.length > 1)) plain = true
            for (const s of from) fresh[s + 2 ** i] += old[s]
            fresh = [...fresh]
            yield draw('take', from.length === 1 && from[0] === 0 && !k ? `${PEOPLE[i]} takes hat ${hat}. The 1 way for nobody becomes a way for ${PEOPLE[i]} alone.` : from.length ? `${PEOPLE[i]} takes hat ${hat}. ${how}` : `${PEOPLE[i]} could take hat ${hat}, but in every way so far ${PEOPLE[i]} has one.`, hat, { good: [[i, hat]] }, { pair: from.map((s) => [0, s]), good: from.map((s) => [1, s + 2 ** i]) }, from.map((s) => [[0, s], [1, s + 2 ** i]]))
          }
          const two = sets.find((s) => fresh[s] === 2 && [...named(s)].length === 2 && outfits(likes, s, hat).length === 2)
          if (!explained && two && k < hats.length - 1) {
            explained = true
            const [one, other] = outfits(likes, two, hat)
            yield draw([], `${named(two)} says 2: ${told(one)}, or ${told(other)}. For the next hooks both are the same, because the same people have a hat.`, hat, { pair: one.concat(other).filter((x, i, all) => all.findIndex((y) => y.join() === x.join()) === i) }, { good: [[1, two]] })
          }
        }
        yield draw('end', `All hooks are done. The last cell counts the ways in which ${n > 2 ? `all ${n} people have` : n > 1 ? 'both people have' : 'the one person has'} a hat: ${fresh.at(-1)}.`, null, {}, { good: [[1, sets.length - 1]] })
        return fresh.at(-1)
      },
      code: {
        python: `
def ways_to_dress(likes):
    sets = 1 << len(likes)
    old = [1] + [0] * (sets - 1)                 #@ start
    for hat in range(1, 41):
        new = old[:]                             #@ stay
        for i in range(len(likes)):
            if hat not in likes[i]:
                continue
            for have in range(sets):
                if not have >> i & 1:
                    new[have + (1 << i)] += old[have]   #@ take
        old = new
    return old[sets - 1]                         #@ end
`,
        js: `
function waysToDress(likes) {
  const sets = 2 ** likes.length;
  let old = Array(sets).fill(0);
  old[0] = 1;                                    //@ start
  for (let hat = 1; hat <= 40; hat++) {
    const next = [...old];                       //@ stay
    for (let i = 0; i < likes.length; i++) {
      if (!likes[i].includes(hat)) continue;
      for (let have = 0; have < sets; have++) {
        if (!(have >> i & 1)) next[have + 2 ** i] += old[have];   //@ take
      }
    }
    old = next;
  }
  return old[sets - 1];                          //@ end
}
`,
        java: `
class Solution {
  static long waysToDress(int[][] likes) {
    int sets = 1 << likes.length;
    long[] old = new long[sets];
    old[0] = 1;                                  //@ start
    for (int hat = 1; hat <= 40; hat++) {
      long[] next = old.clone();                 //@ stay
      for (int i = 0; i < likes.length; i++) {
        for (int liked : likes[i]) {
          if (liked != hat) continue;
          for (int have = 0; have < sets; have++) {
            if ((have >> i & 1) == 0) next[have + (1 << i)] += old[have];   //@ take
          }
        }
      }
      old = next;
    }
    return old[sets - 1];                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToDress(vector<vector<int>>& likes) {
  int people = likes.size(), sets = 1 << people;
  vector<long long> old(sets, 0);
  old[0] = 1;                                    //@ start
  for (int hat = 1; hat <= 40; hat++) {
    vector<long long> next = old;                //@ stay
    for (int i = 0; i < people; i++) {
      for (int liked : likes[i]) {
        if (liked != hat) continue;
        for (int have = 0; have < sets; have++) {
          if (!(have >> i & 1)) next[have + (1 << i)] += old[have];   //@ take
        }
      }
    }
    old = next;
  }
  return old[sets - 1];                          //@ end
}
`,
      },
    },
    {
      id: 'one-row-from-the-back',
      name: 'One row, filled from the back',
      time: 'O(h · p · 2ᵖ)', space: 'O(2ᵖ)',
      cost: 'h is the number of hats and p the number of people. The steps are the same as before, but there is only one row, and nothing is copied.',
      idea: [
        'The old row is needed only while the new one is made. Can one row do both? For a hat, the cell ABC gets something from BC, AC and AB, always from a set with one person less.',
        'Such a set stands further to the front. So go from the last cell to the first: when a cell is worked out, all the cells it needs still have their old numbers.',
      ],
      right: 'Taking a person out of a set makes its number smaller, so each cell reads only cells in front of it. Walking backwards, those are changed later. Each cell therefore adds up the ways from before this hat, exactly like the two rows. Walking forwards, a cell would read numbers that contain this hat already, and the hat would be on two heads.',
      use: 'When you know the two rows and want to save memory. The same trick helps whenever each thing may be used once at most.',
      views: { likes: TABLE, ways: { type: 'grid', label: 'ways, by who has a hat' } },
      *steps({ likes }) {
        const n = likes.length, sets = upTo(2 ** n), hats = hatsOf(likes), row = sets.map((s) => (s ? 0 : 1))
        const draw = (at, say, hat, tone = {}, look = {}) => ({ at, say, vars: hat === null ? {} : { hat }, likes: table(likes, tone), ways: { rows: [row], top: sets.map(named), left: ['ways'], tone: Object.fromEntries(Object.entries(look).map(([k, list]) => [k, list.map((s) => [0, s])])) } })
        yield draw('start', 'One row only. At the start nobody has a hat, and that is 1 way.', null, {}, { good: [0] })
        if (n > 1) yield draw([], `In the code everybody is a number: ${spoken(upTo(n).map((i) => `${PEOPLE[i]} ${2 ** i}`))}. Taking ${PEOPLE[n - 1]} out of ${named(2 ** (n - 1) + 1)} is ${2 ** (n - 1) + 1} - ${2 ** (n - 1)} = 1, the cell A. fans says who likes the hat.`, null, {}, { good: [2 ** (n - 1) + 1], pair: [1] })
        let again = false
        for (const [k, hat] of hats.entries()) {
          const fans = fansOf(likes, hat), sums = []
          for (const have of [...sets].reverse()) {
            const from = fans.filter((i) => have >> i & 1 && row[have - 2 ** i]), had = row[have]
            if (!from.length) continue
            const parts = from.map((i) => row[have - 2 ** i]), sum = parts.reduce((a, b) => a + b, had)
            row[have] = sum
            sums.push([have, from, had, parts])
            if (k > 1 || n > 3) continue
            yield draw('add', `Hat ${hat}, cell ${named(have)}: ${had} as before, ${spoken(from.map((i, x) => `plus ${parts[x]} from ${named(have - 2 ** i) === '–' ? 'nobody' : named(have - 2 ** i)} when ${PEOPLE[i]} takes it`))}. That is ${sum}.`, hat, { good: from.map((i) => [i, hat]) }, { good: [have], pair: from.map((i) => have - 2 ** i) })
          }
          const later = again
          if (sums.length && (k > 1 || n > 3)) again = true
          if (k > 1 || n > 3) yield draw('add', sums.length ? `Hat ${hat}, from the back in the same way${later ? '' : '. First the old number, then what is added'}: ${spoken(sums.slice(0, 4).map(([have, , had, parts]) => `${named(have)} ${[had, ...parts].join(' + ')}`))}${sums.length > 4 ? ` and ${sums.length - 4} more` : ''}.` : `Hat ${hat} changes nothing, everybody who likes it has one already.`, hat, { good: fans.map((i) => [i, hat]) }, { good: sums.map(([have]) => have) })
          else if (k === 1 && n > 1) yield draw([], 'Why from the back? Each cell reads only cells further to the front. Those are still as they were before this hat, so nobody in them wears it.', hat, { now: fans.map((i) => [i, hat]) })
        }
        yield draw('end', `The last cell stands for everybody. It says ${row.at(-1)}, and that is the answer.`, null, {}, { good: [sets.length - 1] })
        return row.at(-1)
      },
      code: {
        python: `
def ways_to_dress(likes):
    sets = 1 << len(likes)
    ways = [1] + [0] * (sets - 1)                #@ start
    for hat in range(1, 41):
        fans = [1 << i for i in range(len(likes)) if hat in likes[i]]
        if not fans:
            continue
        for have in range(sets - 1, 0, -1):
            for fan in fans:
                if have & fan:
                    ways[have] += ways[have - fan]   #@ add
    return ways[sets - 1]                        #@ end
`,
        js: `
function waysToDress(likes) {
  const sets = 2 ** likes.length;
  const ways = Array(sets).fill(0);
  ways[0] = 1;                                   //@ start
  for (let hat = 1; hat <= 40; hat++) {
    const fans = [];
    likes.forEach((list, i) => { if (list.includes(hat)) fans.push(2 ** i); });
    for (let have = sets - 1; have > 0; have--) {
      for (const fan of fans) {
        if (have & fan) ways[have] += ways[have - fan];   //@ add
      }
    }
  }
  return ways[sets - 1];                         //@ end
}
`,
        java: `
class Solution {
  static long waysToDress(int[][] likes) {
    int sets = 1 << likes.length;
    int[] fans = new int[41];
    for (int i = 0; i < likes.length; i++) {
      for (int hat : likes[i]) fans[hat] += 1 << i;
    }
    long[] ways = new long[sets];
    ways[0] = 1;                                 //@ start
    for (int hat = 1; hat <= 40; hat++) {
      for (int have = sets - 1; have > 0; have--) {
        for (int fan = 1; fan < sets; fan *= 2) {
          if ((fans[hat] & have & fan) > 0) ways[have] += ways[have - fan];   //@ add
        }
      }
    }
    return ways[sets - 1];                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToDress(vector<vector<int>>& likes) {
  int sets = 1 << likes.size();
  vector<int> fans(41, 0);
  for (int i = 0; i < (int) likes.size(); i++) {
    for (int hat : likes[i]) fans[hat] += 1 << i;
  }
  vector<long long> ways(sets, 0);
  ways[0] = 1;                                   //@ start
  for (int hat = 1; hat <= 40; hat++) {
    for (int have = sets - 1; have > 0; have--) {
      for (int fan = 1; fan < sets; fan *= 2) {
        if (fans[hat] & have & fan) ways[have] += ways[have - fan];   //@ add
      }
    }
  }
  return ways[sets - 1];                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies the lengths of the lists',
      js: `
function waysToDress(likes) {
  return likes.reduce((ways, list) => ways * list.length, 1);
}
`,
    },
    {
      name: 'Takes one hat off each longer list and multiplies',
      js: `
function waysToDress(likes) {
  const lengths = likes.map((list) => list.length).sort((a, b) => a - b);
  return lengths.reduce((ways, length, i) => ways * Math.max(0, length - i), 1);
}
`,
    },
    {
      name: 'Fills the one row from the front',
      js: `
function waysToDress(likes) {
  const sets = 2 ** likes.length, ways = Array(sets).fill(0);
  ways[0] = 1;
  for (let hat = 1; hat <= 40; hat++) {
    for (let have = 1; have < sets; have++) {
      for (let i = 0; i < likes.length; i++) {
        if (have >> i & 1 && likes[i].includes(hat)) ways[have] += ways[have - 2 ** i];
      }
    }
  }
  return ways[sets - 1];
}
`,
    },
    {
      name: 'Counts which hats are worn, not who wears them',
      js: `
function waysToDress(likes) {
  let worn = new Set(['']);
  for (const list of likes) {
    const next = new Set();
    for (const set of worn) {
      const hats = set ? set.split(' ').map(Number) : [];
      for (const hat of list) if (!hats.includes(hat)) next.add([...hats, hat].sort((a, b) => a - b).join(' '));
    }
    worn = next;
  }
  return worn.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying the lengths of the lists', text: 'Two hats for A and two for B sound like four ways. But if A takes hat 2, B cannot have it any more. The choices depend on each other, so a product counts ways with one hat on two heads.', wrong: 'Multiplies the lengths of the lists', shows: { likes: [[1, 2], [2, 3]] } },
    { title: 'Assuming that each person before you costs you one hat', text: 'That holds if everybody likes the same hats. Here A and B have nothing in common, so B can still choose between two hats, not one.', wrong: 'Takes one hat off each longer list and multiplies', shows: { likes: [[1, 2], [3, 4]] } },
    { title: 'Filling a single row from the front', text: 'The cell A gets the hat first. Then the cell AB reads A, although A wears this very hat, and gives it to B as well. Go from the back, or keep the old row beside the new one.', wrong: 'Fills the one row from the front', shows: { likes: [[7], [7]] } },
    { title: 'Counting sets of hats instead of ways', text: 'A with 1 and B with 2 is another way than A with 2 and B with 1. The same two hats are gone, but other people wear them.', wrong: 'Counts which hats are worn, not who wears them', shows: { likes: [[1, 2], [1, 2]] } },
    { title: 'Using 32 bits', text: 'Ten people who like all forty hats can be dressed in 3,075,990,524,006,400 ways. In Java and C++ the cells of the table need 64 bits, not only the answer.' },
  ],
  questions: [
    { q: 'How do I see which side the table should be about?', a: 'Ask for both sides what you would have to remember, and count the sets. Hats: 2⁴⁰, more than a trillion. People: 2¹⁰, a thousand. The table goes over the smaller side and the walk along the larger one, never the other way round.' },
    { q: 'Why may I forget which hats are gone?', a: 'Because you visit each hook once. When you leave it, the matter of this hat is settled, and no later step asks for it again. Going from person to person, everybody could want any hat, so there you would have to know.' },
    { q: 'Does it matter in which order the hats come?', a: 'No. Every order gives the same answer, since a way is only a statement about who wears what. Hats that suit nobody can be left out altogether.' },
    { q: 'What if there are more people than hats?', a: 'Then somebody goes without, and the answer is 0. The table finds that by itself: each hat dresses one person at most, so the last cell stays 0.' },
    { q: 'What if I only want to know whether it is possible at all?', a: 'Then you need no table over sets. Give each person a hat and, if it is taken, ask its owner to move on to another one. That works for thousands of people. Counting all ways is much harder than finding one.' },
  ],
  related: ['cheapest-way-to-share-jobs', 'fill-a-board-with-dominoes', 'heaviest-load-within-the-limit', 'place-n-queens'],
}
