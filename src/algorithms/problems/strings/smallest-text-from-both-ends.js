const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const turned = (text) => [...text].reverse().join('')
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)

export default {
  rank: 5010,
  title: 'Smallest text from both ends',
  also: ['lexicographically smallest string from both ends', 'take characters from either end', 'greedy from both ends with ties', 'shunting wagons'],
  level: 'hard',
  sections: ['two-pointers', 'advanced-strings'],
  parts: { strings: 'rearrange-letters', 'two-pointers': 'from-both-ends', 'advanced-strings': 'rolling-hash' },
  tags: ['two pointers', 'greedy', 'rolling hash', 'binary search', 'dynamic programming'],
  topics: [],
  about: 'An engine takes wagons from the left or the right end of a track. Build the train whose letters come first in the dictionary.',

  task: [
    'Wagons stand on a track that is open at both ends. `wagons` tells which small letter is painted on each of them, from left to right.',
    'An engine builds a new train. Again and again it takes either the first or the last wagon that still stands on the track and puts it at the end of the new train, until the track is empty.',
    'Return the letters of the new train. Of all trains that are possible, it has to be the one that comes first in the dictionary.',
  ],
  call: {
    name: 'smallestTrain',
    takes: { wagons: { type: 'string', label: 'Letters on the wagons', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 9 } },
    gives: 'string',
  },
  examples: [
    { in: { wagons: 'sesames' }, out: 'semases', why: 'The first letter is an s in any case. Taken from the right, it opens the way to an e and then to the m. From the left the third letter would be another s.' },
    { in: { wagons: 'camel' }, out: 'calem', why: 'The ends always differ here. Take c and a on the left, then l and e on the right, and the m is left.' },
    { in: { wagons: 'level' }, out: 'lelev', why: 'It reads the same from both sides, so it does not matter which l goes first. After it the e is free.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'If each decision looks at all wagons that are left, that can be 10 billion comparisons.' },
    { is: 'Small letters from a to z', so: 'So few letters are often equal at both ends, and then the two ends alone decide nothing.' },
  ],
  time: 2000,
  hints: [
    'If the two ends differ, there is nothing to think about. If they are equal, the new train gets the same letter from either side. What does your choice change then?',
    'Go inwards from both ends at the same pace. At the first step where the two letters differ, which side would you rather have opened?',
    'So you compare the rest with itself read backwards, and ask only how long the two agree. Is there a way to see for 1,000 letters at once whether they agree?',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'track' }, train: { type: 'row', label: 'new train', index: false } },
    *steps({ wagons }) {
      const n = wagons.length, draw = (say, tone, train, t = {}) => ({ say, wagons: { cells: wagons, tone }, train: { cells: [...train.padEnd(n)].map((c) => c.trim()), tone: t } })
      yield draw('Seven wagons stand on a track that is open on the left and on the right.', {}, '')
      yield draw('The engine may take the first or the last one and puts it into the new train.', { now: [0, 6] }, '')
      yield draw('A wagon in the middle cannot be taken before one of its sides is free.', { bad: [3] }, '')
      yield draw('Always from the left gives “sesames”. Its third letter is an s.', { gone: range(0, n) }, 'sesames', { bad: [2] })
      yield draw('“semases” comes earlier in the dictionary, because its third letter is an m. No train is better.', { gone: range(0, n) }, 'semases', { good: range(0, n) })
    },
  },
  hidden: [
    { name: 'A single wagon', in: { wagons: 'k' }, breaks: 'Taking the last wagon twice. It is the first and the last one at the same time, and it stands there only once.' },
    { name: 'Equal ends, the right one is better', in: { wagons: 'bcab' }, breaks: 'Taking the left b because both are equal. Only the b on the right sets the a free.', catches: ['Takes the left one when both are equal', 'Takes both wagons when they are equal', 'Chooses one side for the whole train'] },
    { name: 'The difference lies deeper', in: { wagons: 'cbdabc' }, breaks: 'Looking only one wagon further. There is a b on both sides, and behind it comes a d on the left and an a on the right.', catches: ['Takes the left one when both are equal', 'Looks only one wagon further', 'Takes both wagons when they are equal'] },
    { name: 'The better side is not better for long', in: { wagons: 'abcdba' }, breaks: 'Taking a, b and c from the left in one go, because c is less than d. The a on the right has to come before the b.', catches: ['Takes all equal wagons from the better side', 'Chooses one side for the whole train'] },
    { name: 'The same from both sides', in: { wagons: 'rotator' }, breaks: 'Running past the middle while looking for a difference. There is none here, and either side will do.', catches: ['Takes both wagons when they are equal'] },
    { name: 'The smallest letter at the right end', in: { wagons: 'mlkj' }, breaks: 'Beginning on the left in any case. All four have to be taken from the right.' },
    { name: 'Two letters, 300 wagons', size: 300, make: (r, n) => { const half = r.word(n >> 1, 'ab'), back = [...half].reverse(); back[Math.min(3, back.length - 1)] = 'c'; return { wagons: half + back.join('') } }, breaks: 'Deciding by the nearest letters. Both sides agree for over a hundred wagons, and the only c shows which one is worse.', catches: ['Takes the left one when both are equal'] },
    { name: 'Largest size, one letter only', size: 200000, make: 'worst', want: ({ wagons }) => wagons, breaks: 'Looking for the first difference again for each wagon. There is none, so each search goes to the middle: 10 billion comparisons.', catches: ['best-of-every-stretch', 'letter-by-letter'] },
    { name: 'Largest size, one a near the middle', size: 200000, make: (r, n) => ({ wagons: `${'z'.repeat(n >> 1)}a${'z'.repeat(n - (n >> 1) - 1)}` }), want: ({ wagons }) => { const a = wagons.indexOf('a'), less = Math.min(a, wagons.length - 1 - a); return `${'z'.repeat(less)}a${'z'.repeat(wagons.length - 1 - less)}` }, breaks: 'Taking the left z at every tie. On the right one wagon less stands before the a.', catches: ['best-of-every-stretch', 'letter-by-letter', 'Takes the left one when both are equal', 'Looks only one wagon further'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ wagons: r.word(n, 'abc') }), breaks: 'Finding the best train of every stretch. There are 20 billion stretches, although two ends nearly always differ after a few steps.', catches: ['best-of-every-stretch'] },
  ],
  // Often nearly the same from both sides, so that the ends are equal and the difference lies deep
  random(r, n = r.int(1, 9)) {
    const letters = r.pick(['ab', 'abc', 'abcd'])
    if (n < 4 || r.chance(0.3)) return { wagons: r.word(n, letters) }
    const half = r.word(n >> 1, letters), all = [...half, ...(n % 2 ? r.word(1, letters) : ''), ...[...half].reverse()]
    if (r.chance(0.8)) all[r.int(1, n - 2)] = r.pick([...letters])
    return { wagons: all.join('') }
  },
  worst: (n) => ({ wagons: 'e'.repeat(n) }),

  approaches: [
    {
      id: 'best-of-every-stretch',
      name: 'Find the best train of every stretch',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 stretches. For each one two trains are written down and compared, letter by letter, and each has up to n letters.',
      idea: [
        'What is left on the track is always one stretch of the row. So ask for the best train of every stretch, the short ones first.',
        'One wagon is a train already. For a longer stretch there are two ways to begin: the first wagon and then the best train of the rest, or the last wagon and then the best train of that rest.',
        'Write both down and keep the one that comes first in the dictionary.',
      ],
      right: 'After the first wagon the rest of the train has to be as small as possible too, otherwise the whole could be made smaller. So the best train is one of the two that are compared. Nothing is assumed about equal ends, because both ways are tried.',
      use: 'For a few hundred wagons, or to check a quicker way on short rows.',
      views: { wagons: { type: 'row', label: 'track' }, left: { type: 'row', label: 'first wagon first', index: false }, right: { type: 'row', label: 'last wagon first', index: false } },
      *steps({ wagons }) {
        const n = wagons.length, best = [...wagons], blank = { cells: [] }
        yield { at: 'alone', say: n === 1 ? 'One wagon alone is the whole train.' : 'One wagon alone is a train already. So the best train of each single wagon is its letter.', vars: {}, wagons: { cells: wagons }, left: blank, right: blank }
        for (let size = 2; size <= n; size++) {
          const ends = new Set()
          for (let i = 0; i + size <= n; i++) {
            const j = i + size - 1, a = wagons[i] + best[i + 1], b = wagons[j] + best[i], first = a <= b
            ends.add(a === b ? 'tie' : 'differs')
            best[i] = first ? a : b
            if (size === 2) continue
            const all = range(0, size)
            yield { at: ['both', 'compare', a === b ? 'tie' : 'differs', 'keep'], say: `“${wagons.slice(i, j + 1)}”: ${wagons[i]} first gives “${a}”, ${wagons[j]} from the right gives “${b}”. ${a === b ? 'Both are the same.' : `Keep “${best[i]}”.`}`, vars: { size }, wagons: { cells: wagons, tone: { now: [i, j], pair: range(i + 1, j), gone: [...range(0, i), ...range(j + 1, n)] } }, left: { cells: a, tone: { [first ? 'good' : 'gone']: all } }, right: { cells: b, tone: { [first ? 'gone' : 'good']: all } } }
          }
          if (size === 2) yield { at: ['both', 'compare', ...ends, 'keep'], say: `Of two wagons side by side the smaller letter goes first. That gives ${listed(best.slice(0, n - 1))}.`, vars: { size }, wagons: { cells: wagons }, left: blank, right: blank }
        }
        yield { at: 'end', say: `The stretch with all wagons has the best train “${best[0]}”.`, vars: {}, wagons: { cells: wagons }, left: { cells: best[0], tone: { good: range(0, n) } }, right: blank }
        return best[0]
      },
      code: {
        python: `
def comes_first(one, other):
    for k in range(len(one)):                            #@ compare
        if one[k] != other[k]:                           #@ compare
            return one[k] < other[k]                     #@ differs
    return True                                          #@ tie

def smallest_train(wagons):
    n = len(wagons)
    best = list(wagons)                                  #@ alone
    for size in range(2, n + 1):
        for i in range(n - size + 1):
            left = wagons[i] + best[i + 1]               #@ both
            right = wagons[i + size - 1] + best[i]       #@ both
            best[i] = left if comes_first(left, right) else right   #@ keep
    return best[0]                                       #@ end
`,
        js: `
function comesFirst(one, other) {
  for (let k = 0; k < one.length; k++) {                 //@ compare
    if (one[k] !== other[k]) {                           //@ compare
      return one[k] < other[k];                          //@ differs
    }
  }
  return true;                                           //@ tie
}

function smallestTrain(wagons) {
  const n = wagons.length;
  const best = [...wagons];                              //@ alone
  for (let size = 2; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const left = wagons[i] + best[i + 1];              //@ both
      const right = wagons[i + size - 1] + best[i];      //@ both
      best[i] = comesFirst(left, right) ? left : right;  //@ keep
    }
  }
  return best[0];                                        //@ end
}
`,
        java: `
class Solution {
  static boolean comesFirst(String one, String other) {
    for (int k = 0; k < one.length(); k++) {             //@ compare
      if (one.charAt(k) != other.charAt(k)) {            //@ compare
        return one.charAt(k) < other.charAt(k);          //@ differs
      }
    }
    return true;                                         //@ tie
  }

  static String smallestTrain(String wagons) {
    int n = wagons.length();
    String[] best = wagons.split("");                    //@ alone
    for (int size = 2; size <= n; size++) {
      for (int i = 0; i + size <= n; i++) {
        String left = wagons.charAt(i) + best[i + 1];    //@ both
        String right = wagons.charAt(i + size - 1) + best[i];   //@ both
        best[i] = comesFirst(left, right) ? left : right;       //@ keep
      }
    }
    return best[0];                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool comesFirst(const string& one, const string& other) {
  for (size_t k = 0; k < one.size(); k++) {              //@ compare
    if (one[k] != other[k]) {                            //@ compare
      return one[k] < other[k];                          //@ differs
    }
  }
  return true;                                           //@ tie
}

string smallestTrain(const string& wagons) {
  int n = wagons.size();
  vector<string> best;                                   //@ alone
  for (char letter : wagons) best.push_back(string(1, letter));   //@ alone
  for (int size = 2; size <= n; size++) {
    for (int i = 0; i + size <= n; i++) {
      string left = wagons[i] + best[i + 1];             //@ both
      string right = wagons[i + size - 1] + best[i];     //@ both
      best[i] = comesFirst(left, right) ? left : right;  //@ keep
    }
  }
  return best[0];                                        //@ end
}
`,
      },
    },
    {
      id: 'letter-by-letter',
      name: 'Look inwards until the letters differ',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n decisions, and each one goes inwards until two letters differ. At worst that is half of what is left, n² / 4 steps together. The new train takes n places.',
      idea: [
        'Different ends: take the smaller letter. Equal ends: the next letter of the train is the same either way, but the wagon behind it is another one.',
        'So go inwards, one wagon from the left and one from the right at the same time. At the first place where they differ, the side with the smaller letter is the one to open.',
        'If they meet in the middle without a difference, the rest reads the same from both sides, and both choices are equally good.',
      ],
      right: 'Say the left side shows the smaller letter first. Take any plan that begins on the right and mirror it: take left where it takes right, and the other way round. While both sides show equal letters, the same letters come out. If the plan has once taken as many on the left as on the right, stop mirroring there: the same wagons are left, and both trains end alike. If that never happens, the plan comes to the larger letter on the right when its mirror image comes to the smaller one. So beginning on the left is never worse.',
      use: 'When the letters vary, so that two ends seldom agree for long. Then it is quick even for long rows.',
      views: { wagons: { type: 'row', label: 'track' }, train: { type: 'row', label: 'new train', index: false } },
      *steps({ wagons }) {
        const n = wagons.length
        let train = '', i = 0, j = n - 1
        const show = (tone, t = {}) => ({ wagons: { cells: wagons, at: i <= j ? { i, j } : {}, tone: { gone: [...range(0, i), ...range(j + 1, n)], ...tone } }, train: { cells: [...train.padEnd(n)].map((c) => c.trim()), tone: t } })
        yield { at: 'begin', say: 'Begin with an empty train. The track is open at both ends.', vars: {}, ...show({}) }
        while (i <= j) {
          let a = i, b = j
          while (a < b && wagons[a] === wagons[b]) { a++; b-- }
          const left = wagons[a] <= wagons[b], deep = a - i, last = i === j
          const why = last ? `Only the ${wagons[i]} is left.` : !deep ? `${wagons[i]} on the left, ${wagons[j]} on the right.` : `Both ends are ${wagons[i]}. ${a < b ? `Further in, ${wagons[a]} on the left stands against ${wagons[b]} on the right.` : 'Further in, no two letters differ.'}`
          const then = last ? 'Take it.' : a >= b ? `So it does not matter. Take the left ${wagons[i]}.` : `The ${left ? 'left' : 'right'} side is smaller${deep ? ` there, so take the ${left ? 'left' : 'right'} ${wagons[i]}` : ', take it'}.`
          const tone = { kept: [...range(i, a), ...range(b + 1, j + 1)], ...(a < b ? { good: [left ? a : b], bad: [left ? b : a] } : a === b && !last ? { kept: range(i, j + 1) } : last ? { good: [i] } : {}) }
          train += left ? wagons[i] : wagons[j]
          yield { at: ['look', ...(deep ? ['inwards'] : []), left ? 'left' : 'right'], say: `${why} ${then}`, vars: { i, j }, ...show(tone, { now: [train.length - 1] }) }
          if (left) i++; else j--
        }
        yield { at: 'end', say: `The track is empty. The train is “${train}”.`, vars: {}, ...show({}, { good: range(0, n) }) }
        return train
      },
      code: {
        python: `
def smallest_train(wagons):
    train, i, j = [], 0, len(wagons) - 1                 #@ begin
    while i <= j:                                        #@ look
        a, b = i, j                                      #@ look
        while a < b and wagons[a] == wagons[b]:          #@ look
            a += 1                                       #@ inwards
            b -= 1                                       #@ inwards
        if wagons[a] <= wagons[b]:                       #@ look
            train.append(wagons[i])                      #@ left
            i += 1                                       #@ left
        else:
            train.append(wagons[j])                      #@ right
            j -= 1                                       #@ right
    return ''.join(train)                                #@ end
`,
        js: `
function smallestTrain(wagons) {
  const train = [];                                      //@ begin
  let i = 0, j = wagons.length - 1;                      //@ begin
  while (i <= j) {                                       //@ look
    let a = i, b = j;                                    //@ look
    while (a < b && wagons[a] === wagons[b]) {           //@ look
      a++;                                               //@ inwards
      b--;                                               //@ inwards
    }
    if (wagons[a] <= wagons[b]) {                        //@ look
      train.push(wagons[i]);                             //@ left
      i++;                                               //@ left
    } else {
      train.push(wagons[j]);                             //@ right
      j--;                                               //@ right
    }
  }
  return train.join('');                                 //@ end
}
`,
        java: `
class Solution {
  static String smallestTrain(String wagons) {
    StringBuilder train = new StringBuilder();           //@ begin
    int i = 0, j = wagons.length() - 1;                  //@ begin
    while (i <= j) {                                     //@ look
      int a = i, b = j;                                  //@ look
      while (a < b && wagons.charAt(a) == wagons.charAt(b)) {   //@ look
        a++;                                             //@ inwards
        b--;                                             //@ inwards
      }
      if (wagons.charAt(a) <= wagons.charAt(b)) {        //@ look
        train.append(wagons.charAt(i));                  //@ left
        i++;                                             //@ left
      } else {
        train.append(wagons.charAt(j));                  //@ right
        j--;                                             //@ right
      }
    }
    return train.toString();                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestTrain(const string& wagons) {
  string train;                                          //@ begin
  int i = 0, j = (int)wagons.size() - 1;                 //@ begin
  while (i <= j) {                                       //@ look
    int a = i, b = j;                                    //@ look
    while (a < b && wagons[a] == wagons[b]) {            //@ look
      a++;                                               //@ inwards
      b--;                                               //@ inwards
    }
    if (wagons[a] <= wagons[b]) {                        //@ look
      train += wagons[i];                                //@ left
      i++;                                               //@ left
    } else {
      train += wagons[j];                                //@ right
      j--;                                               //@ right
    }
  }
  return train;                                          //@ end
}
`,
      },
    },
    {
      id: 'fingerprints',
      name: 'Find the difference with fingerprints',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each of the n wagons a binary search asks at most 18 times whether two pieces are equal, and every answer takes the same few steps, however long the pieces are.',
      idea: [
        'The rule stays, only the walk inwards is too long. Going inwards on the right means reading the row backwards. So put the mirrored row behind the row and compare two pieces of this one text.',
        'Give each beginning of the text a fingerprint: read its letters as the digits of a large number and keep the remainder by a prime. From two of them you get the fingerprint of any piece between. Equal pieces have equal fingerprints.',
        'If the first 8 letters agree, so do the first 5. So search by halves for the largest number of letters that agree, and the next letter decides. Ask for the longest length first: if all agree, the rest reads the same from both sides, and the search is over at once.',
        'Different pieces can have the same fingerprint by bad luck. With one prime near 2 to the power of 61, or two smaller ones as in the other languages than Python, that is out of the question in practice.',
      ],
      right: 'The choice is made by the same rule as in the slow way, so only the search has to be right. Pieces that agree for some length agree for all shorter lengths, so there is one border between yes and no, and halving finds it. Half of the rest is enough: if the outer halves mirror each other, the whole rest does, and there is no difference to find.',
      use: 'When equal stretches can be long. The same pair, fingerprints and halving, compares any two pieces of a text in about log n steps.',
      views: { rest: { type: 'row', label: 'what is left, from the left' }, mirror: { type: 'row', label: 'what is left, from the right' }, train: { type: 'row', label: 'new train', index: false } },
      *steps({ wagons }) {
        const n = wagons.length
        let train = '', i = 0, j = n - 1
        const rest = () => wagons.slice(i, j + 1), both = (tone, other = tone) => ({ rest: { cells: rest(), tone }, mirror: { cells: turned(rest()), tone: other } }), made = (tone = {}) => ({ cells: [...train.padEnd(n)].map((c) => c.trim()), tone })
        yield { at: ['mirror', 'prints'], say: 'Write the row a second time, backwards, and prepare the fingerprints of all beginnings.', vars: {}, ...both({}), train: made() }
        while (i <= j) {
          const left = rest(), right = turned(left), equal = left[0] === right[0]
          const half = equal ? left.length >> 1 : 0
          let same = 0, most = half, size = half
          if (equal && most) yield { at: ['rest', 'equal-ends'], say: `Both ends are ${left[0]}. ${half === 1 ? 'Only 1 letter can agree before the middle. Ask whether it does.' : `Up to ${half} letters can agree before the middle. Ask for all of them first, then search by halves.`}`, vars: { same, most }, ...both({ now: [0] }), train: made() }
          while (same < most) {
            const yes = left.slice(0, size) === right.slice(0, size)
            yield { at: ['probe', yes ? 'agree' : 'differ'], say: `The first ${size === 1 ? 'letter' : `${size} letters`}: “${left.slice(0, size)}” and “${right.slice(0, size)}” have ${yes ? 'the same fingerprint, so they agree' : 'different fingerprints, so the difference is in there'}.`, vars: { same: yes ? size : same, most: yes ? most : size - 1 }, ...both({ kept: range(0, same), [yes ? 'kept' : 'pair']: range(yes ? 0 : same, size) }), train: made() }
            if (yes) same = size; else most = size - 1
            size = (same + most + 1) >> 1
          }
          const x = wagons[i + same], y = wagons[j - same], first = x <= y
          train += first ? wagons[i] : wagons[j]
          const at = Math.min(same, left.length - 1), tie = x === y
          const say = left.length === 1 ? `Only the ${x} is left. Take it.` : tie ? `No difference, the rest reads the same from both sides. Take the left ${left[0]}.` : `${same ? `After ${many(same, 'equal letter')}: ` : ''}${x} on the left, ${y} on the right. So take the ${first ? 'left' : 'right'} end, ${train.at(-1)}.`
          yield { at: ['decide', first ? 'left' : 'right', ...(equal && half ? [] : ['rest', ...(equal ? ['equal-ends'] : [])])], say, vars: { same }, ...both({ kept: range(0, tie ? left.length : at), ...(tie ? {} : { [first ? 'good' : 'bad']: [at] }) }, { kept: range(0, tie ? left.length : at), ...(tie ? {} : { [first ? 'bad' : 'good']: [at] }) }), train: made({ now: [train.length - 1] }) }
          if (first) i++; else j--
        }
        yield { at: 'end', say: `Nothing is left. The train is “${train}”.`, vars: {}, rest: { cells: [] }, mirror: { cells: [] }, train: made({ good: range(0, n) }) }
        return train
      },
      code: {
        python: `
PRIME, BASE = (1 << 61) - 1, 911382323

def smallest_train(wagons):
    n, both = len(wagons), wagons + wagons[::-1]         #@ mirror
    prints, power = [0], [1]                             #@ prints
    for letter in both:                                  #@ prints
        prints.append((prints[-1] * BASE + ord(letter)) % PRIME)   #@ prints
        power.append(power[-1] * BASE % PRIME)           #@ prints
    train, i, j = [], 0, n - 1
    while i <= j:                                        #@ rest
        back, same, most = 2 * n - 1 - j, 0, 0           #@ rest
        if wagons[i] == wagons[j]:                       #@ rest
            most = (j - i + 1) // 2                      #@ equal-ends
        size, before = most, prints[i] - prints[back]    #@ rest
        while same < most:                               #@ probe
            apart = prints[i + size] - prints[back + size]   #@ probe
            if (apart - before * power[size]) % PRIME == 0:  #@ probe
                same = size                              #@ agree
            else:
                most = size - 1                          #@ differ
            size = (same + most + 1) // 2                #@ probe
        if wagons[i + same] <= wagons[j - same]:         #@ decide
            train.append(wagons[i])                      #@ left
            i += 1                                       #@ left
        else:
            train.append(wagons[j])                      #@ right
            j -= 1                                       #@ right
    return ''.join(train)                                #@ end
`,
        js: `
const PRIMES = [67108859, 67108837], BASE = 1000003;

function smallestTrain(wagons) {
  const n = wagons.length, both = [...wagons, ...[...wagons].reverse()];   //@ mirror
  const tables = PRIMES.map((prime) => {                 //@ prints
    const prints = [0], power = [1];                     //@ prints
    for (let k = 0; k < 2 * n; k++) {                    //@ prints
      prints.push((prints[k] * BASE + both[k].charCodeAt(0)) % prime);   //@ prints
      power.push((power[k] * BASE) % prime);             //@ prints
    }
    return { prime, prints, power };                     //@ prints
  });
  const agree = (a, b, size) => tables.every(({ prime, prints, power }) => {   //@ probe
    const shift = (prints[a] - prints[b]) * power[size]; //@ probe
    return (prints[a + size] - prints[b + size] - shift) % prime === 0;   //@ probe
  });
  const train = [];
  let i = 0, j = n - 1;
  while (i <= j) {                                       //@ rest
    const back = 2 * n - 1 - j;                          //@ rest
    let same = 0, most = 0;                              //@ rest
    if (wagons[i] === wagons[j]) {                       //@ rest
      most = (j - i + 1) >> 1;                           //@ equal-ends
    }
    let size = most;                                     //@ rest
    while (same < most) {                                //@ probe
      if (agree(i, back, size)) {                        //@ probe
        same = size;                                     //@ agree
      } else {
        most = size - 1;                                 //@ differ
      }
      size = (same + most + 1) >> 1;                     //@ probe
    }
    if (wagons[i + same] <= wagons[j - same]) {          //@ decide
      train.push(wagons[i]);                             //@ left
      i++;                                               //@ left
    } else {
      train.push(wagons[j]);                             //@ right
      j--;                                               //@ right
    }
  }
  return train.join('');                                 //@ end
}
`,
        java: `
class Solution {
  static final long[] PRIMES = {1000000007L, 998244353L};
  static final long BASE = 911382323L;

  static boolean agree(long[][] prints, long[][] power, int a, int b, int size) {
    for (int t = 0; t < 2; t++) {                        //@ probe
      long shift = (prints[t][a] - prints[t][b]) * power[t][size];     //@ probe
      long apart = prints[t][a + size] - prints[t][b + size] - shift;  //@ probe
      if (apart % PRIMES[t] != 0) return false;          //@ probe
    }
    return true;                                         //@ probe
  }

  static String smallestTrain(String wagons) {
    int n = wagons.length();                             //@ mirror
    String both = wagons + new StringBuilder(wagons).reverse();        //@ mirror
    long[][] prints = new long[2][2 * n + 1], power = new long[2][2 * n + 1];   //@ prints
    for (int t = 0; t < 2; t++) {                        //@ prints
      power[t][0] = 1;                                   //@ prints
      for (int k = 0; k < 2 * n; k++) {                  //@ prints
        prints[t][k + 1] = (prints[t][k] * BASE + both.charAt(k)) % PRIMES[t];  //@ prints
        power[t][k + 1] = power[t][k] * BASE % PRIMES[t];   //@ prints
      }
    }
    StringBuilder train = new StringBuilder();
    int i = 0, j = n - 1;
    while (i <= j) {                                     //@ rest
      int back = 2 * n - 1 - j, same = 0, most = 0;      //@ rest
      if (wagons.charAt(i) == wagons.charAt(j)) {        //@ rest
        most = (j - i + 1) / 2;                          //@ equal-ends
      }
      int size = most;                                   //@ rest
      while (same < most) {                              //@ probe
        if (agree(prints, power, i, back, size)) {       //@ probe
          same = size;                                   //@ agree
        } else {
          most = size - 1;                               //@ differ
        }
        size = (same + most + 1) / 2;                    //@ probe
      }
      if (wagons.charAt(i + same) <= wagons.charAt(j - same)) {   //@ decide
        train.append(wagons.charAt(i));                  //@ left
        i++;                                             //@ left
      } else {
        train.append(wagons.charAt(j));                  //@ right
        j--;                                             //@ right
      }
    }
    return train.toString();                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const long long PRIMES[] = {1000000007LL, 998244353LL}, BASE = 911382323LL;
typedef vector<vector<long long>> Table;

bool agree(const Table& prints, const Table& power, int a, int b, int size) {
  for (int t = 0; t < 2; t++) {                          //@ probe
    long long shift = (prints[t][a] - prints[t][b]) * power[t][size];      //@ probe
    long long apart = prints[t][a + size] - prints[t][b + size] - shift;   //@ probe
    if (apart % PRIMES[t] != 0) return false;            //@ probe
  }
  return true;                                           //@ probe
}

string smallestTrain(const string& wagons) {
  int n = wagons.size();                                 //@ mirror
  string both = wagons + string(wagons.rbegin(), wagons.rend());           //@ mirror
  Table prints(2, {0}), power(2, {1});                   //@ prints
  for (int t = 0; t < 2; t++) {                          //@ prints
    for (char letter : both) {                           //@ prints
      prints[t].push_back((prints[t].back() * BASE + letter) % PRIMES[t]); //@ prints
      power[t].push_back(power[t].back() * BASE % PRIMES[t]);              //@ prints
    }
  }
  string train;
  int i = 0, j = n - 1;
  while (i <= j) {                                       //@ rest
    int back = 2 * n - 1 - j, same = 0, most = 0;        //@ rest
    if (wagons[i] == wagons[j]) {                        //@ rest
      most = (j - i + 1) / 2;                            //@ equal-ends
    }
    int size = most;                                     //@ rest
    while (same < most) {                                //@ probe
      if (agree(prints, power, i, back, size)) {         //@ probe
        same = size;                                     //@ agree
      } else {
        most = size - 1;                                 //@ differ
      }
      size = (same + most + 1) / 2;                      //@ probe
    }
    if (wagons[i + same] <= wagons[j - same]) {          //@ decide
      train += wagons[i];                                //@ left
      i++;                                               //@ left
    } else {
      train += wagons[j];                                //@ right
      j--;                                               //@ right
    }
  }
  return train;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the left one when both are equal',
      js: `
function smallestTrain(wagons) {
  const train = [];
  let i = 0, j = wagons.length - 1;
  while (i <= j) train.push(wagons[i] <= wagons[j] ? wagons[i++] : wagons[j--]);
  return train.join('');
}
`,
    },
    {
      name: 'Looks only one wagon further',
      js: `
function smallestTrain(wagons) {
  const train = [];
  let i = 0, j = wagons.length - 1;
  while (i <= j) {
    const deeper = wagons[i] === wagons[j] && i < j ? 1 : 0;
    train.push(wagons[i + deeper] <= wagons[j - deeper] ? wagons[i++] : wagons[j--]);
  }
  return train.join('');
}
`,
    },
    {
      name: 'Takes both wagons when they are equal',
      js: `
function smallestTrain(wagons) {
  const train = [];
  let i = 0, j = wagons.length - 1;
  while (i < j) {
    if (wagons[i] === wagons[j]) train.push(wagons[i++], wagons[j--]);
    else train.push(wagons[i] < wagons[j] ? wagons[i++] : wagons[j--]);
  }
  if (i === j) train.push(wagons[i]);
  return train.join('');
}
`,
    },
    {
      name: 'Takes all equal wagons from the better side',
      js: `
function smallestTrain(wagons) {
  const train = [];
  let i = 0, j = wagons.length - 1;
  while (i <= j) {
    let a = i, b = j;
    while (a < b && wagons[a] === wagons[b]) {
      a++;
      b--;
    }
    if (wagons[a] <= wagons[b]) while (i <= a) train.push(wagons[i++]);
    else while (j >= b) train.push(wagons[j--]);
  }
  return train.join('');
}
`,
    },
    {
      name: 'Chooses one side for the whole train',
      js: `
function smallestTrain(wagons) {
  const mirror = [...wagons].reverse().join('');
  return wagons < mirror ? wagons : mirror;
}
`,
    },
  ],
  mistakes: [
    { title: 'Treating equal ends as no decision', text: 'The letter is the same, but the wagon that becomes free is not. In “bcab” the b on the right uncovers the a, the b on the left uncovers the c.', wrong: 'Takes the left one when both are equal', shows: { wagons: 'bcab' } },
    { title: 'Looking only at the next wagon', text: 'The next two can be equal as well. In “cbdabc” there is a b on both sides, and only after it a d stands against an a. Go on until two letters differ.', wrong: 'Looks only one wagon further', shows: { wagons: 'cbdabc' } },
    { title: 'Taking both at once', text: 'After the first s of “sesames” an e is free, and e comes before the second s. Equal ends do not mean that both wagons go next.', wrong: 'Takes both wagons when they are equal', shows: { wagons: 'sesames' } },
    { title: 'Staying on the better side', text: 'The comparison says which single wagon goes next, and nothing about the ones after it. In “abcdba” the left a goes first, but then the right a is smaller than the b.', wrong: 'Takes all equal wagons from the better side', shows: { wagons: 'abcdba' } },
  ],
  questions: [
    { q: 'Why is comparing the rest with its mirror image enough?', a: 'As long as both sides show the same letters, every plan that begins on one side has a twin that begins on the other and gives the same letters. Only the first place where the sides differ can make one of them better.' },
    { q: 'Can it be done without fingerprints?', a: 'Yes. Put the row and its mirror image into one text with a sign between them and sort all endings of it with a suffix array. The rank of an ending then tells at once which side is smaller. It is exact, but more work to write, and slow in Python for long rows.' },
    { q: 'Could I compare pieces with the text functions of my language?', a: 'They compare many letters in one step of the processor, so this goes further than a loop over the letters. But the work still grows with the square of the length, because each comparison reads the equal letters again.' },
    { q: 'What changes if the train should come last in the dictionary?', a: 'Only the direction of the comparison. Take the side that shows the larger letter at the first difference.' },
  ],
  related: ['same-pieces-from-both-ends', 'are-two-pieces-of-a-text-equal', 'sort-all-endings-of-a-text', 'best-k-cards-from-both-ends', 'smallest-text-by-repeating-a-beginning'],
}
