const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const plain = (js) => js.replace(/ *\/\/@.*$/gm, '')
const times = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`
// How many letters agree from both places on
const shared = (pattern, a, b) => { let k = 0; while (a + k < pattern.length && pattern[a + k] === pattern[b + k]) k++; return k }

const WALK = `
function equalStitches(pattern, questions) {
  const n = pattern.length, answer = [];                  //@ begin
  for (const [a, b] of questions) {
    let k = 0;                                            //@ walk
    while (a + k < n && b + k < n && pattern[a + k] === pattern[b + k]) {  //@ walk
      k++;                                                //@ walk
    }
    answer.push(k);                                       //@ write
  }
  return answer;                                          //@ end
}
`

export default {
  rank: 6010,
  title: 'How long do two places agree',
  known: ['longest common extension'],
  also: ['longest common prefix of two suffixes', 'LCE query', 'compare two suffixes of a string'],
  level: 'easy',
  sections: ['strings', 'two-pointers'],
  parts: { 'advanced-strings': 'z-array-and-manacher', strings: 'compare-words', 'two-pointers': 'side-by-side' },
  tags: ['two pointers', 'string matching'],
  topics: ['arrays'],
  about: 'Two people knit from the same pattern but begin at different stitches. After how many stitches do their scarves differ?',

  task: [
    'A knitting pattern is one long row of stitches, and in the text `pattern` the colour of each is a small letter. Two people knit from it. Each begins somewhere and then follows the pattern stitch by stitch to its end.',
    'Each of the `questions` is `[a, b]`: one of them begins at stitch `a`, the other at stitch `b`, both counted from 0. Return for each question how many stitches their scarves have in common from the beginning, before the first colour that differs or before one of them comes to the end of the pattern.',
    'The two may begin at the same stitch. Then all the rest of the pattern is the same.',
  ],
  call: {
    name: 'equalStitches',
    takes: {
      pattern: { type: 'string', label: 'Pattern', least: 1, upTo: 10000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 9999, least: 1, upTo: 1000, most: 4 },
    },
    gives: 'int[]',
    valid({ pattern, questions }) {
      if (questions.some((q) => q.length !== 2)) return 'Each question needs two numbers, the two stitches.'
      if (questions.some((q) => q.some((x) => x >= pattern.length))) return `The last stitch of this pattern is ${pattern.length - 1}.`
    },
  },
  examples: [
    { in: { pattern: 'rgbwrgyw', questions: [[0, 4], [7, 3], [2, 6]] }, out: [2, 1, 0], why: 'From 0 and 4 both knit r and g, then b and y differ. Stitch 7 is the last one. It is w like stitch 3, and then the pattern is over. Stitches 2 and 6 differ at once.' },
    { in: { pattern: 'wwwwwb', questions: [[1, 3], [4, 4]] }, out: [2, 2], why: 'From 1 comes wwwwb and from 3 comes wwb, so the third stitch differs. Two people who both begin at 4 agree in both stitches that are left.' },
  ],
  limits: [
    { is: 'A pattern of 1 to 10,000 stitches', so: 'Two scarves can agree for up to 9,999 stitches when they begin at different places.' },
    { is: '1 to 1,000 questions', so: 'Reading on once for each question is at most 10 million comparisons.' },
  ],
  hints: [
    'Put one finger on stitch `a` and another on stitch `b`. What has to be true so that both may move on by one?',
    'There are two reasons to stop: the colours differ, or the finger further to the right has come to the end of the pattern.',
    'Count with one number `k` how far both have moved. Then the fingers are at `a + k` and `b + k`, and at the end k is the answer.',
  ],
  asks: {
    views: { pattern: { type: 'row', label: 'pattern' }, one: { type: 'row', label: 'scarf from stitch 0', index: false }, two: { type: 'row', label: 'scarf from stitch 4', index: false } },
    *steps({ pattern }) {
      const one = pattern, two = pattern.slice(4), at = { a: 0, b: 4 }
      yield { say: 'The first question is [0, 4]. One scarf begins at stitch 0 and the other at stitch 4.', pattern: { cells: pattern, at, tone: { now: [0, 4] } }, one: { cells: one }, two: { cells: two } }
      yield { say: 'Both begin with r and then g. Two stitches agree.', pattern: { cells: pattern, at, tone: { good: [0, 1, 4, 5] } }, one: { cells: one, tone: { good: [0, 1] } }, two: { cells: two, tone: { good: [0, 1] } } }
      yield { say: 'The third stitch is b in one scarf and y in the other. So the answer is 2.', pattern: { cells: pattern, at, tone: { good: [0, 1, 4, 5], bad: [2, 6] } }, one: { cells: one, tone: { good: [0, 1], bad: [2] } }, two: { cells: two, tone: { good: [0, 1], bad: [2] } } }
      yield { say: 'The fourth stitch is w in both. But that comes after the difference and does not count.', pattern: { cells: pattern, at, tone: { good: [0, 1, 4, 5] } }, one: { cells: one, tone: { good: [0, 1], gone: range(2, one.length) } }, two: { cells: two, tone: { good: [0, 1], gone: range(2, two.length) } } }
    },
  },
  hidden: [
    { name: 'A single stitch', in: { pattern: 'k', questions: [[0, 0]] }, breaks: 'Saying 0 when both begin at the same stitch. The one stitch agrees with itself.', catches: ['Says 0 for the same stitch', 'Leaves out the last stitch'] },
    { name: 'The later one ends first', in: { pattern: 'abcabc', questions: [[0, 3], [3, 0], [1, 4]] }, breaks: 'Looking only at whether the first finger is still inside. The one that began later reaches the end before.', catches: ['Goes on at the beginning after the end'] },
    { name: 'Different at once', in: { pattern: 'pq', questions: [[0, 1], [1, 0]] }, breaks: 'Counting the stitch that differs as well.', catches: ['Counts the stitch that differs'] },
    { name: 'Equal again later', in: { pattern: 'abaacaab', questions: [[0, 3], [0, 2]] }, breaks: 'Counting every place where the colours agree, also behind the first one that differs.', catches: ['Counts all stitches that agree'] },
    { name: 'The scarves overlap', in: { pattern: 'mmmmmmm', questions: [[0, 2], [1, 2], [0, 6]] }, breaks: 'Stopping where the other one began. Both read the same pattern, and their pieces may lie on top of each other.', catches: ['Stops where the other one began'] },
    { name: 'The last stitch differs', in: { pattern: 'xyxyxyxz', questions: [[0, 2], [2, 4], [0, 4]] }, breaks: 'Leaving out the last stitch, or going on behind it. Here it ends each answer.', catches: ['Counts the stitch that differs'] },
    { name: '300 stitches, two colours', size: 300, make: (r, n) => ({ pattern: r.word(n, 'ab'), questions: range(0, 100).map(() => [r.int(0, n - 1), r.int(0, n - 1)]) }), breaks: 'Any slip at the first difference or at the end, in one of a hundred questions.', catches: ['Counts the stitch that differs'] },
    { name: 'Largest size, one colour', size: 10000, make: (r, n) => ({ pattern: 'a'.repeat(n), questions: range(0, Math.min(1000, n)).map((i) => [i % 2, Math.min(n - 1, i >> 2)]) }), want: ({ pattern, questions }) => questions.map(([a, b]) => pattern.length - Math.max(a, b)), breaks: 'Comparing longer and longer pieces from their beginnings. Everything agrees up to the end, close to 10,000 stitches for each question.', catches: ['longer-and-longer-pieces', 'Stops where the other one began'] },
    { name: 'Largest size, two colours in turn', size: 10000, make: (r, n) => ({ pattern: `${'ab'.repeat(n).slice(0, n - 1)}c`, questions: range(0, Math.min(1000, n)).map((i) => [i % 50, Math.min(n - 1, (i % 50) + 2 + (i % 7))]) }), want: ({ pattern, questions }) => questions.map(([a, b]) => (a === b ? pattern.length - a : (b - a) % 2 ? 0 : pattern.length - 1 - b)), breaks: 'Beginning anew for each length. About every second question agrees up to the very last stitch.', catches: ['longer-and-longer-pieces'] },
    { name: 'Largest size, two colours by chance', size: 10000, make: (r, n) => ({ pattern: r.word(n, 'ab'), questions: range(0, Math.min(1000, n)).map(() => [r.int(0, n - 1), r.int(0, n - 1)]) }), breaks: 'Counting all stitches that agree. By chance that is about every second one, but the first difference comes soon.', catches: ['Counts all stitches that agree', 'Counts the stitch that differs'] },
  ],
  random(r, n = r.int(1, 9)) {
    const pattern = n > 10 ? 'ab'.repeat(n).slice(0, n) : r.word(n, r.pick(['ab', 'ab', 'a', 'abc']))
    return { pattern, questions: range(0, r.int(1, 4)).map(() => [r.int(0, n - 1), r.int(0, n - 1)]) }
  },

  approaches: [
    {
      id: 'longer-and-longer-pieces',
      name: 'Compare longer and longer pieces',
      time: 'O(q · n²)', space: 'O(1)', growth: false,
      cost: 'For each of the q questions pieces of 1, 2, 3 … stitches are compared, each time from their first stitch on. If two places agree for 10,000 stitches, that is 50 million comparisons for one question.',
      idea: [
        'Ask first whether the first stitch of both agrees, then whether the first two do, then the first three, and so on.',
        'The last length for which the two pieces are equal and both lie inside the pattern is the answer. If even one stitch is too much, it is 0.',
      ],
      right: 'If pieces of some length differ, longer ones that begin at the same places differ as well, because they contain the shorter ones. So the first length that fails shows that all longer ones fail too, and the one before it is the longest.',
      use: 'When there is already a function that says whether two pieces are equal, and they agree only for a few stitches.',
      views: { pattern: { type: 'row', label: 'pattern' }, one: { type: 'row', label: 'piece from a on', index: false }, two: { type: 'row', label: 'piece from b on', index: false }, answer: { type: 'items', label: 'answers' } },
      *steps({ pattern, questions }) {
        const n = pattern.length, answer = []
        for (const [q, [a, b]] of questions.entries()) {
          const end = shared(pattern, a, b)
          for (let length = 1; ; length++) {
            const inside = Math.max(a, b) + length <= n, fits = length <= end, seen = range(0, inside ? length : length - 1)
            if (!fits) answer.push(length - 1)
            yield { at: [...(q || length > 1 ? [] : ['begin']), 'longer', ...(inside ? ['compare', fits ? 'fits' : 'differ'] : ['short']), ...(fits ? [] : ['write'])], say: `${length === 1 ? `Question [${a}, ${b}]. ` : ''}${!inside ? `For ${times(length, 'stitch').replace('stitchs', 'stitches')} the pattern is too short. The answer is ${length - 1}.` : fits ? `${quote(pattern.slice(a, a + length))} is there twice, so ${length} ${length === 1 ? 'agrees' : 'agree'}.` : `${quote(pattern.slice(a, a + length))} and ${quote(pattern.slice(b, b + length))} differ. The answer is ${length - 1}.`}`, vars: { length }, pattern: { cells: pattern, at: { a, b }, tone: { [fits ? 'good' : 'pair']: [...new Set(seen.flatMap((k) => [a + k, b + k]))] } }, one: { cells: pattern.slice(a, a + length), tone: fits ? { good: seen } : inside ? { bad: [length - 1] } : {} }, two: { cells: pattern.slice(b, b + length), tone: fits ? { good: seen } : inside ? { bad: [length - 1] } : {} }, answer: { cells: [...answer], tone: fits ? {} : { now: [q] } } }
            if (!fits) break
          }
        }
        yield { at: 'end', say: `All questions are answered: ${answer.join(', ')}.`, vars: {}, pattern: { cells: pattern, tone: {} }, one: { cells: [''] }, two: { cells: [''] }, answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def equal_stitches(pattern, questions):
    n, answer = len(pattern), []                          #@ begin

    def same(a, b, length):                               #@ longer
        if max(a, b) + length > n:                        #@ longer
            return False                                  #@ short
        for k in range(length):                           #@ compare
            if pattern[a + k] != pattern[b + k]:          #@ compare
                return False                              #@ differ
        return True                                       #@ fits

    for a, b in questions:
        length = 0
        while same(a, b, length + 1):                     #@ longer
            length += 1                                   #@ fits
        answer.append(length)                             #@ write
    return answer                                         #@ end
`,
        js: `
function equalStitches(pattern, questions) {
  const n = pattern.length;                               //@ begin
  const same = (a, b, length) => {                        //@ longer
    if (Math.max(a, b) + length > n) return false;        //@ longer short
    for (let k = 0; k < length; k++) {                    //@ compare
      if (pattern[a + k] !== pattern[b + k]) return false;  //@ compare differ
    }
    return true;                                          //@ fits
  };

  const answer = [];                                      //@ begin
  for (const [a, b] of questions) {
    let length = 0;
    while (same(a, b, length + 1)) {                      //@ longer
      length++;                                           //@ fits
    }
    answer.push(length);                                  //@ write
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static boolean same(String pattern, int a, int b, int length) {  //@ longer
    if (Math.max(a, b) + length > pattern.length()) return false;  //@ longer short
    for (int k = 0; k < length; k++) {                    //@ compare
      if (pattern.charAt(a + k) != pattern.charAt(b + k)) return false;  //@ compare differ
    }
    return true;                                          //@ fits
  }

  static int[] equalStitches(String pattern, int[][] questions) {
    int[] answer = new int[questions.length];             //@ begin
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1], length = 0;
      while (same(pattern, a, b, length + 1)) {           //@ longer
        length++;                                         //@ fits
      }
      answer[q] = length;                                 //@ write
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool same(const string& pattern, int a, int b, int length) {  //@ longer
  const int n = pattern.size();                           //@ longer
  if (max(a, b) + length > n) return false;               //@ longer short
  for (int k = 0; k < length; k++) {                      //@ compare
    if (pattern[a + k] != pattern[b + k]) return false;   //@ compare differ
  }
  return true;                                            //@ fits
}

vector<int> equalStitches(const string& pattern, const vector<vector<int>>& questions) {
  vector<int> answer;                                     //@ begin
  for (const auto& question : questions) {
    const int a = question[0], b = question[1];
    int length = 0;
    while (same(pattern, a, b, length + 1)) {             //@ longer
      length++;                                           //@ fits
    }
    answer.push_back(length);                             //@ write
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'two-fingers-side-by-side',
      name: 'Two fingers that move together',
      time: 'O(q · n)', space: 'O(1)', growth: false,
      cost: 'Each question compares every stitch of the two scarves at most once. 1,000 questions with 10,000 stitches are 10 million comparisons. The returned list is not counted as space.',
      idea: [
        'One finger is at `a`, the other at `b`. As long as both are inside the pattern and show the same colour, both move on by one stitch.',
        'The number of moves is the answer. What has agreed once is never compared again, and that is the whole difference to trying each length from the beginning.',
      ],
      right: 'After k moves the first k stitches of both scarves are equal, since each pair was compared before the fingers moved. When they stop, the next pair differs or one of them does not exist. So k stitches agree and not one more.',
      use: 'When there are only a few questions, or texts whose places differ soon. With very many questions on one text it pays to prepare something first, so that this walk is not needed any more.',
      views: { pattern: { type: 'row', label: 'pattern, with both fingers' }, one: { type: 'row', label: 'scarf from a on', index: false }, two: { type: 'row', label: 'scarf from b on', index: false }, answer: { type: 'items', label: 'answers' } },
      *steps({ pattern, questions }) {
        const n = pattern.length, answer = []
        yield { at: 'begin', say: `The pattern has ${n} ${n === 1 ? 'stitch' : 'stitches'}, so a finger at place ${n} is behind its end.`, vars: {}, pattern: { cells: pattern }, one: { cells: [''] }, two: { cells: [''] }, answer: { cells: [] } }
        for (const [q, [a, b]] of questions.entries()) {
          for (let k = 0; ; k++) {
            const inside = Math.max(a, b) + k < n, fits = inside && pattern[a + k] === pattern[b + k], seen = range(0, k)
            if (!fits) answer.push(k)
            const tone = (from) => ({ kept: seen.map((i) => i + from), ...(inside ? { [fits ? 'good' : 'bad']: [from + k] } : {}) })
            const both = [tone(a), tone(b)], joined = { kept: [...new Set([...both[0].kept, ...both[1].kept])].filter((i) => !inside || (i !== a + k && i !== b + k)), ...(inside ? { [fits ? 'good' : 'bad']: [...new Set([a + k, b + k])] } : {}) }
            const row = (from) => ({ cells: pattern.slice(from, from + k + (inside ? 1 : 0)) || [''], tone: tone(0) })
            yield { at: ['walk', ...(fits ? [] : ['write'])], say: `${k ? '' : `Question [${a}, ${b}]. `}${!inside ? `One finger is behind the end. ${times(k, 'stitch').replace('stitchs', 'stitches')} ${k === 1 ? 'agrees' : 'agree'}.` : fits ? `Stitches ${a + k} and ${b + k} are both ${pattern[a + k]}. Move on.` : `Stitch ${a + k} is ${pattern[a + k]} and stitch ${b + k} is ${pattern[b + k]}. The answer is ${k}.`}`, vars: { k }, pattern: { cells: pattern, at: { ...(a + k < n ? { a: a + k } : {}), ...(b + k < n ? { b: b + k } : {}) }, tone: joined }, one: row(a), two: row(b), answer: { cells: [...answer], tone: fits ? {} : { now: [q] } } }
            if (!fits) break
          }
        }
        yield { at: 'end', say: `Every question has its number: ${answer.join(', ')}.`, vars: {}, pattern: { cells: pattern, at: {}, tone: {} }, one: { cells: [''] }, two: { cells: [''] }, answer: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def equal_stitches(pattern, questions):
    n, answer = len(pattern), []                          #@ begin
    for a, b in questions:
        k, rest = 0, n - max(a, b)                        #@ walk
        while k < rest and pattern[a + k] == pattern[b + k]:  #@ walk
            k += 1                                        #@ walk
        answer.append(k)                                  #@ write
    return answer                                         #@ end
`,
        js: WALK,
        java: `
class Solution {
  static int[] equalStitches(String pattern, int[][] questions) {
    int n = pattern.length();                             //@ begin
    int[] answer = new int[questions.length];             //@ begin
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1], k = 0;  //@ walk
      while (a + k < n && b + k < n && pattern.charAt(a + k) == pattern.charAt(b + k)) {  //@ walk
        k++;                                              //@ walk
      }
      answer[q] = k;                                      //@ write
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> equalStitches(const string& pattern, const vector<vector<int>>& questions) {
  const int n = pattern.size();                           //@ begin
  vector<int> answer;                                     //@ begin
  for (const auto& question : questions) {
    const int a = question[0], b = question[1];           //@ walk
    int k = 0;                                            //@ walk
    while (a + k < n && b + k < n && pattern[a + k] == pattern[b + k]) {  //@ walk
      k++;                                                //@ walk
    }
    answer.push_back(k);                                  //@ write
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts the stitch that differs', js: plain(WALK).replace('answer.push(k)', 'answer.push(a + k < n && b + k < n ? k + 1 : k)') },
    { name: 'Counts all stitches that agree', js: plain(WALK).replace('&& pattern[a + k] === pattern[b + k]) {', ') {').replace('let k = 0;', 'let k = 0, all = 0;').replace('      k++;', '      if (pattern[a + k] === pattern[b + k]) all++;\n      k++;').replace('answer.push(k)', 'answer.push(all)') },
    { name: 'Goes on at the beginning after the end', js: plain(WALK).replace('while (a + k < n && b + k < n && pattern[a + k] === pattern[b + k])', 'while (k < n && pattern[(a + k) % n] === pattern[(b + k) % n])') },
    { name: 'Stops where the other one began', js: plain(WALK).replace('while (a + k < n', 'while ((a === b || k < Math.abs(a - b)) && a + k < n') },
    { name: 'Says 0 for the same stitch', js: plain(WALK).replace('answer.push(k)', 'answer.push(a === b ? 0 : k)') },
    { name: 'Leaves out the last stitch', js: plain(WALK).replace('a + k < n && b + k < n', 'a + k < n - 1 && b + k < n - 1') },
  ],
  mistakes: [
    { title: 'One too many at the first difference', text: 'The stitch that differs ends the walk, but it is not part of what agrees. If the fingers move first and compare afterwards, it is counted by mistake. Compare first, then move.', wrong: 'Counts the stitch that differs', shows: { pattern: 'gh', questions: [[0, 1]] } },
    { title: 'Counting on behind the difference', text: 'The question is how long both scarves are equal from their beginning. A loop over all stitches that adds 1 for every pair of equal colours counts later ones too, so leave the loop at the first difference.', wrong: 'Counts all stitches that agree', shows: { pattern: 'abcadc', questions: [[0, 3]] } },
    { title: 'Forgetting who comes to the end first', text: 'The finger that began further to the right reaches the end first, and it can be either of the two, because a may be larger than b. Ask for both, or take the larger one of them. In C++ reading behind the end often goes unnoticed for a while.' },
    { title: 'Thinking that the pieces must not overlap', text: 'In “mmmmmmm” the scarves from 0 and 2 both use the stitches 2 to 6. Nothing forbids that: each person reads the pattern without taking anything out of it.', wrong: 'Stops where the other one began', shows: { pattern: 'ttttt', questions: [[0, 1]] } },
  ],
  questions: [
    { q: 'Could I cut out both rests and compare those?', a: 'Yes, but cutting copies up to 10,000 letters for every question, and you still have to look for the first difference. Two numbers that move along the text need no copy.' },
    { q: 'What if there are a million questions?', a: 'Then the walk takes too long when places agree for a long way. With fingerprints of all beginnings one can ask at once whether two pieces are equal, and find the length by halving. Sorting all endings of the text makes each answer even a single look.' },
    { q: 'Why is this called an extension?', a: 'In books it is the longest common extension of two places: one begins with nothing and extends the piece to the right as long as both sides agree. The same can be done to the left.' },
    { q: 'Where is it needed?', a: 'In most methods that look for repeats, palindromes or words with a few mistakes. They jump over everything that agrees and spend their time only at the differences.' },
  ],
  related: ['are-two-pieces-of-a-text-equal', 'how-far-does-each-ending-match-the-beginning', 'common-beginnings-of-sorted-endings', 'longest-common-beginning-of-words', 'which-of-two-pieces-comes-first'],
}
