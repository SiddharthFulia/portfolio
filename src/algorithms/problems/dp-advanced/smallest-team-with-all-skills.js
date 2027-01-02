const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const people = (n) => (n === 1 ? '1 person' : `${n} people`)
const once = (words) => new Set(words.join(''))
// A set of skills as a number: the first skill counts 1, the next one 2, then 4, 8 and so on
const numberOf = (needed, word) => [...word].reduce((sum, skill) => sum + 2 ** needed.indexOf(skill), 0)
const named = (needed, set) => [...needed].filter((_, i) => set >> i & 1).join('')
const teams = (n, size, from = 0) => (size === 0 ? [[]] : upTo(n).slice(from).flatMap((i) => teams(n, size - 1, i + 1).map((rest) => [i, ...rest])))
// Who applied: a row for each person, a column for each skill, and below them what the chosen ones have together
const LIST = { type: 'grid', label: 'who has which skill' }
const table = (needed, words, team = [], look = 'pair') => {
  const have = once(team.map((i) => words[i])), cells = (word) => [...needed].map((skill) => ([...word].includes(skill) ? skill : ''))
  return {
    rows: [...words.map(cells), cells([...have])], left: [...words.map((_, i) => `${i + 1}`), 'team'],
    tone: { [look]: [...team.flatMap((i) => [...needed].flatMap((skill, c) => (words[i].includes(skill) ? [[i, c]] : []))), ...[...needed].flatMap((skill, c) => (have.has(skill) ? [[words.length, c]] : []))], bad: team.length ? [...needed].flatMap((skill, c) => (have.has(skill) ? [] : [[words.length, c]])) : [] },
  }
}
// The board: a cell for each set of skills. The row says which of the first skills it has, the column which of the others.
const APPLIED = { type: 'grid', label: 'who applied, with their skills' }
const line = (words, tone = {}) => ({ rows: [words], top: words.map((_, i) => `${i + 1}`), tone: Object.fromEntries(Object.entries(tone).map(([look, who]) => [look, who.map((i) => [0, i])])) })
const BOARD = { type: 'grid', label: 'fewest people for each set of skills' }
const board = (needed, fewest, { arrows = [], ...tone } = {}) => {
  const half = Math.ceil(needed.length / 2), first = needed.slice(0, half), other = needed.slice(half), cell = (set) => [set % 2 ** half, set >> half]
  const name = (letters, set) => named(letters, set) || '–'
  return {
    rows: upTo(2 ** half).map((r) => upTo(2 ** other.length).map((c) => fewest.get(r + c * 2 ** half) ?? '')),
    top: upTo(2 ** other.length).map((c) => name(other, c)), left: upTo(2 ** half).map((r) => name(first, r)),
    tone: Object.fromEntries(Object.entries(tone).map(([look, sets]) => [look, sets.map(cell)])), arrows: arrows.map(([a, b]) => [cell(a), cell(b)]),
  }
}

export default {
  rank: 747,
  title: 'Smallest team with all skills',
  known: ['set cover'],
  also: ['smallest sufficient team', 'minimum set cover with a bitmask', 'fewest people that cover all skills'],
  level: 'hard',
  sections: ['bits'],
  tags: ['dynamic programming', 'bitmask', 'breadth-first search', 'combinations'],
  topics: [],
  about: 'A station in the ice cannot do without certain skills, and every applicant has a few of them. How small can the crew be?',

  task: [
    'A research station in the ice looks for a crew for the winter. `needed` holds the skills it cannot do without, a letter for each, for instance C for cooking, D for doctoring, M for mending machines and R for the radio. `people` says for each person who applied which of these skills they have.',
    'Return the smallest number of people who have all the needed skills between them. It does no harm if a skill comes up more than once in the crew. If a skill is missing even when everybody comes along, return -1.',
  ],
  call: {
    name: 'smallestTeam',
    takes: {
      needed: { type: 'string', label: 'Needed skills', least: 1, upTo: 14, most: 4, letters: 'A-Z', lettersSay: 'a capital letter for each skill' },
      people: { type: 'string[]', label: 'Skills of each person', least: 1, upTo: 60, most: 6 },
    },
    gives: 'int',
    valid: ({ needed, people: words }) => (new Set(needed).size < needed.length ? 'Needed skills: each letter only once.'
      : words.some((w) => !w || new Set(w).size < w.length) ? 'Skills of each person: at least one letter, and none of them twice.'
        : words.some((w) => [...w].some((skill) => !needed.includes(skill))) ? `Skills of each person: only skills that are needed, so ${spoken([...needed], 'or')}.` : undefined),
  },
  examples: [
    { in: { needed: 'CDMR', people: ['DM', 'CD', 'MR', 'C', 'R'] }, out: 2, why: 'The second person brings C and D, the third one M and R. Nobody can do all four alone.' },
    { in: { needed: 'CDM', people: ['CD', 'DM', 'D'] }, out: 2, why: 'The first two have all three skills. Both know D, and that does no harm.' },
    { in: { needed: 'CDMR', people: ['CD', 'M', 'CM'] }, out: -1, why: 'Nobody can work the radio.' },
    { in: { needed: 'MR', people: ['M', 'R', 'MR'] }, out: 1, why: 'The third person can do both.' },
  ],
  limits: [
    { is: '1 to 60 people', so: 'They can form 2⁶⁰ teams, more than a billion billion. Nobody can look at all of them.' },
    { is: '1 to 14 needed skills', so: 'There are only 2¹⁴ = 16,384 different sets of skills, no matter how many people apply.' },
    { is: 'Each person has at least one of the needed skills and no others', met: ({ people: words }) => words.some((w) => w.length === 1) },
  ],
  hints: [
    'Two teams can do exactly the same things, one has three people and the other one five. Will you ever need the larger one?',
    'So keep one number for each set of skills: how few people are enough for it. How many such sets do 4 skills have, and does this change when a hundred people apply?',
    'Say you know this number for some sets. One more person comes along. From which set to which one does the team move, and what does it cost?',
  ],
  asks: {
    views: { list: LIST },
    *steps({ needed, people: words }) {
      const draw = (say, team, look) => ({ say, list: table(needed, words, team, look) })
      yield draw('Four skills are needed: C, D, M and R. Five people applied, and each row says what one of them can do.', [])
      yield draw('Persons 1 and 2 can cook, doctor and mend machines. Nobody could work the radio, so this crew is not allowed.', [0, 1])
      yield draw('With person 5 as well all four skills are there. That is a crew of 3.', [0, 1, 4])
      yield draw('Persons 2 and 3 have all four skills too, and they are only two. Nobody has all four alone, so return 2.', [1, 2], 'good')
    },
  },
  hidden: [
    { name: 'One skill, one person', in: { needed: 'C', people: ['C'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Everybody can do one thing only', in: { needed: 'CDMR', people: ['R', 'C', 'M', 'D'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The best of all stays at home', in: { needed: 'ABCDEF', people: ['ABCD', 'ABE', 'CDF'] }, breaks: 'Code that always takes the person who brings the most missing skills.', catches: ['Always takes the person who brings the most missing skills'] },
    { name: 'Two people share two skills', in: { needed: 'CDMR', people: ['CDM', 'DMR'] }, breaks: 'Code that allows no skill to come up twice in the team.', catches: ['Allows no skill to come up twice in the team'] },
    { name: 'Somebody can do everything', in: { needed: 'CDMR', people: ['CD', 'MR', 'CDMR', 'D'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The same person applied three times', in: { needed: 'CDM', people: ['CD', 'CD', 'CD'] }, breaks: 'Code that returns the size of the largest set when a skill is missing.', catches: ['Returns the size of the largest set when a skill is missing'] },
    { name: 'Three in a ring', in: { needed: 'ABCDEF', people: ['ABC', 'CDE', 'EFA', 'B', 'D'] }, breaks: 'Code that allows no skill to come up twice in the team.', catches: ['Allows no skill to come up twice in the team'] },
    { name: 'Six skills, three pairs', in: { needed: 'ABCDEF', people: ['BC', 'DE', 'AB', 'CD', 'EF', 'FA'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One skill is missing among eight', in: { needed: 'ABCDEFGH', people: ['ABC', 'BCD', 'CDE', 'DEF', 'EFG', 'AG'] }, breaks: 'Code that returns the size of the largest set when a skill is missing.', catches: ['Returns the size of the largest set when a skill is missing'] },
    { name: 'Random, size 60', size: 60, make: 'random', breaks: 'Code that always takes the person who brings the most missing skills, or that allows no skill to come up twice in the team.', catches: ['Always takes the person who brings the most missing skills', 'Allows no skill to come up twice in the team'] },
    { name: 'Hardest, size 60', size: 60, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every team, small ones first” runs out of time here.', catches: ['every-team'] },
  ],
  random: (r, n) => {
    const all = 'ABCDEFGHIJKLMN', needed = all.slice(0, n ? Math.min(14, 6 + Math.floor(n / 3)) : r.pick([3, 4, 4])), size = n ?? r.int(1, 6)
    return { needed, people: r.list(size, () => r.shuffle([...needed]).slice(0, n ? r.int(1, 4) : r.pick([1, 2, 2, 3])).sort().join('')) }
  },
  worst: (n) => {
    const needed = 'ABCDEFGHIJKLMN'.slice(0, Math.min(14, n)), s = needed.length
    return { needed, people: upTo(n).map((i) => [...new Set([i % s, (i * 5 + Math.floor(i / s) * 3 + 1) % s])].sort((a, b) => a - b).map((k) => needed[k]).join('')) }
  },

  approaches: [
    {
      id: 'every-team',
      name: 'Try every team, small ones first',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'n is the number of people. Each of them comes along or not, so there are 2ⁿ teams, and for each team the skills of up to n people are put together. 60 people make a billion billion teams: with a billion each second you would need more than 30 years.',
      idea: [
        'Begin with teams of one person. If nobody has all the skills alone, look at all pairs, then at all teams of three, and so on.',
        'For a team, throw all its skills together and count the different ones. If there are as many as needed, this is the answer.',
      ],
      right: 'All teams of a size are looked at before a larger one gets its turn. So when the first complete team turns up, no smaller one was complete. If not even the team of everybody is complete, a skill is missing among all of them.',
      use: 'For up to about 20 people, or to check a faster way. It needs nothing but counting.',
      views: { list: LIST },
      *steps({ needed, people: words }) {
        const n = words.length, draw = (at, say, vars, team, look) => ({ at, say, vars, list: table(needed, words, team, look) })
        yield draw('size', `Begin with teams of one person. Is there anybody who has ${needed.length > 2 ? `all ${needed.length} skills` : needed.length > 1 ? 'both skills' : 'the skill'}?`, { size: 1 }, [])
        for (let size = 1; size <= n; size++) {
          if (size > 1) yield draw('size', size === 2 ? 'Nobody is enough alone. Go on with all pairs.' : `No ${size === 3 ? 'pair' : `team of ${size - 1}`} is complete. Go on with all teams of ${size}.`, { size }, [])
          for (const team of teams(n, size)) {
            const have = once(team.map((i) => words[i])), missing = [...needed].filter((skill) => !have.has(skill)), who = size === 1 ? `Person ${team[0] + 1} alone has` : `${spoken(team.map((i) => i + 1))} together have`
            if (missing.length) { yield draw('look', `${who} ${spoken([...needed].filter((skill) => have.has(skill)))}. ${spoken(missing)} ${missing.length > 1 ? 'are' : 'is'} missing.`, { size }, team); continue }
            yield draw(['look', 'found'], `${who} ${needed.length > 1 ? 'everything' : needed}. ${size > 1 ? 'All smaller teams were looked at before, so' : 'Fewer than one person is not possible, so'} the answer is ${size}.`, { size }, team, 'good')
            return size
          }
        }
        yield draw('none', `Even all ${people(n)} together are not complete. There is no such crew, the answer is −1.`, { size: n }, upTo(n))
        return -1
      },
      code: {
        python: `
def smallest_team(needed, people):
    def complete(start, left, skills):
        if left == 0:
            return len(set(skills)) == len(needed)       #@ look
        for i in range(start, len(people)):
            if complete(i + 1, left - 1, skills + people[i]):
                return True
        return False

    for size in range(1, len(people) + 1):               #@ size
        if complete(0, size, ""):
            return size                                  #@ found
    return -1                                            #@ none
`,
        js: `
function smallestTeam(needed, people) {
  function complete(start, left, skills) {
    if (left === 0) return new Set(skills).size === needed.length;   //@ look
    for (let i = start; i < people.length; i++) {
      if (complete(i + 1, left - 1, skills + people[i])) return true;
    }
    return false;
  }

  for (let size = 1; size <= people.length; size++) {    //@ size
    if (complete(0, size, '')) return size;              //@ found
  }
  return -1;                                             //@ none
}
`,
        java: `
class Solution {
  static int smallestTeam(String needed, String[] people) {
    for (int size = 1; size <= people.length; size++) {  //@ size
      if (complete(needed, people, 0, size, "")) return size;   //@ found
    }
    return -1;                                           //@ none
  }

  static boolean complete(String needed, String[] people, int start, int left, String all) {
    if (left == 0) return all.chars().distinct().count() == needed.length();   //@ look
    for (int i = start; i < people.length; i++) {
      if (complete(needed, people, i + 1, left - 1, all + people[i])) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <vector>
using namespace std;

bool complete(string& needed, vector<string>& people, int start, int left, string all) {
  if (left == 0) return set<char>(all.begin(), all.end()).size() == needed.size();   //@ look
  for (int i = start; i < (int) people.size(); i++) {
    if (complete(needed, people, i + 1, left - 1, all + people[i])) return true;
  }
  return false;
}

int smallestTeam(string needed, vector<string>& people) {
  for (int size = 1; size <= (int) people.size(); size++) {   //@ size
    if (complete(needed, people, 0, size, "")) return size;   //@ found
  }
  return -1;                                             //@ none
}
`,
      },
    },
    {
      id: 'fewest-people-for-each-set',
      name: 'Fewest people for each set of skills',
      time: 'O(n · 2ᵏ)', space: 'O(2ᵏ)',
      cost: 'k is the number of skills. There are 2ᵏ sets of skills, and each of the n people is tried once with each of them. For 60 people and 14 skills that is less than a million steps.',
      idea: [
        'To choose the next person you need not know who is in the team, only what the team can do. So of two teams with the same skills the larger one can be forgotten.',
        'Draw a cell for each set of skills and write into it how few people are enough. With four skills there are 16 cells, and there are still 16 if a thousand people apply. In the code an empty cell holds one more than there are people, a number that no team can reach.',
        'Now the people come one after the other. From each cell that has a number, the new person leads to the cell with their skills added, for one person more. If that is less than the number there, write it down.',
      ],
      right: [
        'Take the best team and let its members come in the order of the list. After each one the team stands in a certain cell, and the number there is at most the size of the team so far. So the last cell gets a number that is not larger than the best team.',
        'No number is too small either, because each one was made by adding real people. If the same person is added twice, the skills stay the same and the number only grows, so that never wins.',
      ],
      use: 'When there are few skills and many people. If it is the other way round, 40 skills and 14 people, try the teams instead.',
      views: { applied: APPLIED, board: BOARD },
      *steps({ needed, people: words }) {
        const full = 2 ** needed.length - 1, fewest = new Map([[0, 0]]), name = (set) => named(needed, set) || 'nobody'
        const draw = (at, say, i, look = {}) => ({ at, say, vars: i === null ? {} : { person: words[i] }, applied: line(words, i === null ? {} : { now: [i], gone: upTo(i) }), board: board(needed, fewest, look) })
        const half = Math.ceil(needed.length / 2)
        yield draw('start', needed.length > 1 ? `A cell for each set of skills: ${needed.length > 3 ? `row ${needed.slice(0, half)}, column ${needed[half]} is the set ${needed.slice(0, half + 1)}` : `the row has skills of ${needed.slice(0, half)}, the column of ${needed.slice(half)}`}. Nobody is chosen yet, so the cell without any skill gets a 0.` : 'There are two sets: without the skill and with it. Nobody is chosen yet, so the first cell gets a 0.', null, { good: [0] })
        for (const [i, word] of words.entries()) {
          const skills = numberOf(needed, word), known = [...fewest].sort((a, b) => a[0] - b[0]), moves = known.map(([have, size]) => ({ have, size: size + 1, both: have | skills })).filter((m) => m.both !== m.have)
          const better = (m) => !fewest.has(m.both) || m.size < fewest.get(m.both)
          if (i < 3 && moves.length < 5) {
            for (const m of moves) {
              const old = fewest.get(m.both), wins = better(m), from = m.have ? `${name(m.have)} plus person ${i + 1}` : `Person ${i + 1} alone`
              if (wins) fewest.set(m.both, m.size)
              yield draw(wins ? ['join', 'keep'] : 'join', wins ? `${from}: ${m.have ? `the team has ${name(m.both)} now, with` : `that is the set ${name(m.both)} with`} ${people(m.size)}.${old === undefined ? '' : ` That is less than ${old}.`}` : `${from}: this team has ${name(m.both)} too, but with ${people(m.size)}. ${old === m.size ? 'That is no better than what is there.' : `Whoever comes later helps both alike, so the team with ${old} is enough.`}`, i, { pair: [m.have], [wins ? 'good' : 'bad']: [m.both], arrows: [[m.have, m.both]] })
            }
            continue
          }
          const news = []
          for (const m of moves) if (better(m)) { fewest.set(m.both, m.size); news.push(m) }
          const told = news.filter((m, k) => !news.slice(k + 1).some((q) => q.both === m.both))
          yield draw(told.length ? ['join', 'keep'] : 'join', told.length ? `Person ${i + 1} brings ${spoken([...word])}. Go on from every cell with a number. New or lower: ${spoken(told.slice(0, 4).map((m) => `${name(m.both)} with ${m.size}${m.have ? ` (from ${name(m.have)})` : ''}`))}${told.length > 4 ? ` and ${told.length - 4} more` : ''}.` : `Person ${i + 1} brings ${spoken([...word])}. From no cell does that lead to a lower number.`, i, { good: told.map((m) => m.both), pair: told.map((m) => m.have).filter((h) => !told.some((m) => m.both === h)), arrows: told.length < 4 ? told.map((m) => [m.have, m.both]) : [] })
        }
        const answer = fewest.get(full) ?? -1
        if (needed.length === 4) yield draw([], `How the code writes a set: ${spoken([...needed].map((skill, i) => `${skill} is ${2 ** i}`))}. So ${name(3)} is 3 and ${name(6)} is 6. The sign | puts two sets together: 3 | 6 is 7, ${name(7)}.`, null, { pair: [3, 6], good: [7] })
        yield draw('end', answer < 0 ? 'The last cell, with all skills, is still empty. No team gets there, so the answer is −1.' : `The last cell is the set with all skills. It says ${answer}, and that is the answer.`, null, { [answer < 0 ? 'bad' : 'good']: [full] })
        return answer
      },
      code: {
        python: `
def smallest_team(needed, people):
    full = (1 << len(needed)) - 1
    fewest = [0] + [len(people) + 1] * full              #@ start
    for person in people:
        skills = sum(1 << needed.index(skill) for skill in person)
        for have in range(full + 1):
            both = have | skills                         #@ join
            if fewest[have] + 1 < fewest[both]:
                fewest[both] = fewest[have] + 1          #@ keep
    return fewest[full] if fewest[full] <= len(people) else -1   #@ end
`,
        js: `
function smallestTeam(needed, people) {
  const full = 2 ** needed.length - 1;
  const fewest = Array(full + 1).fill(people.length + 1);
  fewest[0] = 0;                                         //@ start
  for (const person of people) {
    let skills = 0;
    for (const skill of person) skills += 2 ** needed.indexOf(skill);
    for (let have = 0; have <= full; have++) {
      const both = have | skills;                        //@ join
      if (fewest[have] + 1 < fewest[both]) {
        fewest[both] = fewest[have] + 1;                 //@ keep
      }
    }
  }
  return fewest[full] <= people.length ? fewest[full] : -1;   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int smallestTeam(String needed, String[] people) {
    int full = (1 << needed.length()) - 1;
    int[] fewest = new int[full + 1];
    Arrays.fill(fewest, people.length + 1);
    fewest[0] = 0;                                       //@ start
    for (String person : people) {
      int skills = 0;
      for (char skill : person.toCharArray()) skills += 1 << needed.indexOf(skill);
      for (int have = 0; have <= full; have++) {
        int both = have | skills;                        //@ join
        if (fewest[have] + 1 < fewest[both]) {
          fewest[both] = fewest[have] + 1;               //@ keep
        }
      }
    }
    return fewest[full] <= people.length ? fewest[full] : -1;   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int smallestTeam(string needed, vector<string>& people) {
  int full = (1 << needed.size()) - 1, none = people.size() + 1;
  vector<int> fewest(full + 1, none);
  fewest[0] = 0;                                         //@ start
  for (const string& person : people) {
    int skills = 0;
    for (char skill : person) skills += 1 << needed.find(skill);
    for (int have = 0; have <= full; have++) {
      int both = have | skills;                          //@ join
      if (fewest[have] + 1 < fewest[both]) {
        fewest[both] = fewest[have] + 1;                 //@ keep
      }
    }
  }
  return fewest[full] < none ? fewest[full] : -1;        //@ end
}
`,
      },
    },
    {
      id: 'one-person-more-each-round',
      name: 'In rounds: one person more each time',
      time: 'O(n · 2ᵏ)', space: 'O(2ᵏ)',
      cost: 'k is the number of skills. At most each of the 2ᵏ sets is taken up once and tried with all n people. Mostly it ends much earlier, because it stops as soon as a team has everything.',
      idea: [
        'The cells are the same, but now they are filled in the order of the team size. First: which sets does one person have? Then: which new sets come up when somebody joins one of these teams? Those need two people. And so on.',
        'Every set that gets a number joins a line, `sets` in the code, and the one at the front is taken next. So all sets with 1 person come before those with 2. A cell that has a number already is left alone: it was reached with as few people or fewer.',
        'The moment the set with all skills comes up, you are done. Nothing that follows could need fewer people.',
      ],
      right: 'Everything that one person can do is written down before the first pair, all pairs before the first three, and so on. So the first number in a cell is also the smallest one it can ever get. That is why no number has to be corrected, and why you may stop at the first complete team.',
      use: 'When a small team is likely to be enough. It is a search for the shortest way: the sets of skills are the places, and each step takes one person along.',
      views: { applied: APPLIED, board: BOARD },
      *steps({ needed, people: words }) {
        const full = 2 ** needed.length - 1, fewest = new Map([[0, 0]]), sets = [0], skillsOf = words.map((w) => numberOf(needed, w)), name = (set) => named(needed, set)
        const draw = (at, say, vars, look = {}, who = []) => ({ at, say, vars, applied: line(words, { now: who }), board: board(needed, fewest, look) })
        yield draw('start', 'The same board, a cell for each set of skills. This time ask first how far one person gets, then two people, then three.', {}, { good: [0] })
        for (let k = 0; k < sets.length; k++) {
          const have = sets[k], size = fewest.get(have) + 1, news = []
          let known = 0, done = false
          for (const [i, skills] of skillsOf.entries()) {
            const both = have | skills
            if (fewest.has(both)) { known++; continue }
            fewest.set(both, size); news.push([i, both])
            if (both === full) { done = true; break }
            sets.push(both)
          }
          const last = news.at(-1), look = { now: [have], good: news.map(([, set]) => set), arrows: news.length < 4 ? news.map(([, set]) => [have, set]) : [] }, who = done ? [last[0]] : news.map(([i]) => i), vars = { size }
          if (done) {
            yield draw(['join', 'done'], have ? `From ${name(have)}, person ${last[0] + 1} leads to ${name(full)}: all skills are there. No smaller team got that far, so stop at once. The answer is ${size}.` : `Person ${last[0] + 1} has ${needed.length > 1 ? 'everything' : 'the skill'} alone. Fewer than one person is not possible, so the answer is 1.`, vars, look, who)
            return size
          }
          const first = have === 0 || fewest.get(sets[k - 1]) < fewest.get(have)
          yield draw(news.length ? ['join', 'new'] : 'join', !have ? news.length > 1 ? `One person: ${spoken(news.map(([, set]) => name(set)))} get a 1. None has all skills. They wait in this order, and ${name(news[0][1])} is the first whose teams get one person more.` : `One person: ${name(news[0][1])} gets a 1. That is not all, so a second person has to join.`
            : `${first ? `Now teams of ${size}. ` : ''}From ${name(have)}, ${news.length ? `${spoken(news.slice(0, 3).map(([i, set]) => `person ${i + 1} leads to ${name(set)}`))}${news.length > 3 ? ` and others to ${news.length - 3} more` : ''}. ${known ? 'Whoever else joins, that cell has a number already.' : ''}`.trim() : 'whoever joins, the cell has a number already. Leave it as it is.'}`, vars, look, who)
        }
        yield draw('none', 'No new set comes up any more, and the cell with all skills is still empty. So there is no such crew: −1.', {}, { bad: [full] })
        return -1
      },
      code: {
        python: `
from collections import deque

def smallest_team(needed, people):
    full = (1 << len(needed)) - 1
    persons = [sum(1 << needed.index(skill) for skill in word) for word in people]
    fewest = {0: 0}                                      #@ start
    sets = deque([0])
    while sets:
        have = sets.popleft()
        for skills in persons:
            both = have | skills                         #@ join
            if both in fewest:
                continue
            fewest[both] = fewest[have] + 1              #@ new
            if both == full:
                return fewest[both]                      #@ done
            sets.append(both)
    return -1                                            #@ none
`,
        js: `
function smallestTeam(needed, people) {
  const full = 2 ** needed.length - 1;
  const persons = people.map((word) => {
    let skills = 0;
    for (const skill of word) skills += 2 ** needed.indexOf(skill);
    return skills;
  });
  const fewest = Array(full + 1).fill(-1);
  fewest[0] = 0;                                         //@ start
  const sets = [0];
  for (let next = 0; next < sets.length; next++) {
    const have = sets[next];
    for (const skills of persons) {
      const both = have | skills;                        //@ join
      if (fewest[both] >= 0) continue;
      fewest[both] = fewest[have] + 1;                   //@ new
      if (both === full) return fewest[both];            //@ done
      sets.push(both);
    }
  }
  return -1;                                             //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestTeam(String needed, String[] people) {
    int full = (1 << needed.length()) - 1;
    int[] persons = new int[people.length], fewest = new int[full + 1];
    for (int i = 0; i < people.length; i++) {
      for (char skill : people[i].toCharArray()) persons[i] += 1 << needed.indexOf(skill);
    }
    Arrays.fill(fewest, -1);
    fewest[0] = 0;                                       //@ start
    Deque<Integer> sets = new ArrayDeque<>(List.of(0));
    while (!sets.isEmpty()) {
      int have = sets.poll();
      for (int skills : persons) {
        int both = have | skills;                        //@ join
        if (fewest[both] >= 0) continue;
        fewest[both] = fewest[have] + 1;                 //@ new
        if (both == full) return fewest[both];           //@ done
        sets.add(both);
      }
    }
    return -1;                                           //@ none
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <vector>
using namespace std;

int smallestTeam(string needed, vector<string>& people) {
  int full = (1 << needed.size()) - 1;
  vector<int> persons, fewest(full + 1, -1);
  for (const string& word : people) {
    int skills = 0;
    for (char skill : word) skills += 1 << needed.find(skill);
    persons.push_back(skills);
  }
  fewest[0] = 0;                                         //@ start
  queue<int> sets({0});
  while (!sets.empty()) {
    int have = sets.front();
    sets.pop();
    for (int skills : persons) {
      int both = have | skills;                          //@ join
      if (fewest[both] >= 0) continue;
      fewest[both] = fewest[have] + 1;                   //@ new
      if (both == full) return fewest[both];             //@ done
      sets.push(both);
    }
  }
  return -1;                                             //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the person who brings the most missing skills',
      js: `
function smallestTeam(needed, people) {
  const missing = new Set(needed);
  let size = 0;
  while (missing.size) {
    let best = '', most = 0;
    for (const word of people) {
      const brings = [...word].filter((skill) => missing.has(skill)).length;
      if (brings > most) { most = brings; best = word; }
    }
    if (!most) return -1;
    for (const skill of best) missing.delete(skill);
    size++;
  }
  return size;
}
`,
    },
    {
      name: 'Allows no skill to come up twice in the team',
      js: `
function smallestTeam(needed, people) {
  const full = 2 ** needed.length - 1, fewest = Array(full + 1).fill(Infinity);
  fewest[0] = 0;
  for (const person of people) {
    let skills = 0;
    for (const skill of person) skills += 2 ** needed.indexOf(skill);
    for (let have = 0; have <= full; have++) {
      if ((have & skills) === 0) fewest[have + skills] = Math.min(fewest[have + skills], fewest[have] + 1);
    }
  }
  return fewest[full] === Infinity ? -1 : fewest[full];
}
`,
    },
    {
      name: 'Returns the size of the largest set when a skill is missing',
      js: `
function smallestTeam(needed, people) {
  const fewest = new Map([[0, 0]]);
  for (const person of people) {
    let skills = 0;
    for (const skill of person) skills += 2 ** needed.indexOf(skill);
    for (const [have, size] of [...fewest]) {
      const both = have | skills;
      if (!fewest.has(both) || size + 1 < fewest.get(both)) fewest.set(both, size + 1);
    }
  }
  return fewest.get(Math.max(...fewest.keys()));
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the person who can do the most', text: 'Person 1 knows as much as anybody. But with DM in the crew, C and R are left over, and nobody has these two together. The two who fit each other are found only if you look at whole sets.', wrong: 'Always takes the person who brings the most missing skills', shows: { needed: 'CDMR', people: ['DM', 'CD', 'MR'] } },
    { title: 'Not allowing a skill twice', text: 'It is tempting to add the numbers of two sets. That goes wrong as soon as both know D: 3 + 6 = 9 stands for C and R. The sign `|` joins two sets the right way, 3 | 6 = 7, because a skill that is there twice still counts once.', wrong: 'Allows no skill to come up twice in the team', shows: { needed: 'CDM', people: ['CD', 'DM'] } },
    { title: 'Forgetting that nobody may have a skill', text: 'Then the cell with all skills never gets a number. Ask for it at the end, and return -1 if it is still empty.', wrong: 'Returns the size of the largest set when a skill is missing', shows: { needed: 'CDM', people: ['C', 'D'] } },
    { title: 'A table over sets of people', text: 'The obvious table says for each set of people what they can do. With 60 people it would have 2⁶⁰ cells. Turn it round and note for each set of skills how few people it takes.' },
    { title: 'Leaving out the brackets', text: 'In JavaScript, Java and C++ the signs `|` and `&` come after `===` and `==`. So `have | skills === full` first compares `skills` with `full`. Write `(have | skills) === full`.' },
  ],
  questions: [
    { q: 'Why are there so few sets of skills?', a: 'Each skill is there or not, so k skills make 2ᵏ sets: 16 for four skills, 16,384 for fourteen. The number of people does not come up in this. Of all the teams that 60 people can form, a great many can do exactly the same.' },
    { q: 'How do I find out who is in the team?', a: 'Note for each cell which person brought its number, and from which cell they came. From the cell with all skills go back along these notes until you are at the empty set.' },
    { q: 'What if there are many skills but few people?', a: 'Then the sets of people are the smaller side. With 15 people there are 32,768 teams, and you can look at all of them, whatever the number of skills. The table should always go over the side that is small.' },
    { q: 'How far off is always taking the most useful person?', a: 'For 14 skills it never takes more than about 3.6 times as many people as the best team, and mostly it is much closer. The bound for k skills is 1 + ln k, with the natural logarithm. When there are too many skills for a table, this quick way is what people use.' },
    { q: 'Is there a fast way for many skills and many people?', a: 'Nobody knows one. This question is called set cover, and it belongs to the hard problems for which every known exact way gets slower by a factor with each new skill or person.' },
  ],
  related: ['cheapest-way-to-share-jobs', 'shortest-round-trip-through-all-towns', 'visit-all-points-with-few-steps', 'all-patterns-inside-a-pattern'],
}
