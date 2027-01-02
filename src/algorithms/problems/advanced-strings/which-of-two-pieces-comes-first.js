const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`
const blanks = (answer, n) => range(0, n).map((i) => answer[i] ?? '')
// How many letters two labels share at their front, and which one comes first.
function verdict(tape, [a, b, c, d]) {
  const most = Math.min(b - a, d - c) + 1
  let same = 0
  while (same < most && tape[a + same] === tape[c + same]) same++
  const [one, two] = same < most ? [tape[a + same], tape[c + same]] : [b - a, d - c]
  return { most, same, one: tape.slice(a, b + 1), two: tape.slice(c, d + 1), first: one === two ? 0 : one < two ? 1 : 2 }
}
// The sentence that ends a question
const ending = (tape, question) => {
  const { most, same, one, two, first } = verdict(tape, question)
  if (same < most) return `${same ? `Then ${one[same]} stands` : `${one[same]} stands at once`} against ${two[same]}. The ${first === 1 ? 'first' : 'second'} label goes in front: ${first}.`
  return first ? `The shorter label is over before a difference comes, so it goes in front: ${first}.` : `Both labels read ${quote(one)}: 0.`
}
// Two pointers at the next letters, as far as they stand in the labels
const frames = (tape, [a, b, c, d]) => ({ first: [a, b], second: [c, d] })

// Any two pieces, with their ends
const anyPiece = (r, n) => { const a = r.int(0, n - 1); return [a, r.int(a, n - 1)] }
const anyQuestions = (r, n, q) => Array.from({ length: q }, () => [...anyPiece(r, n), ...anyPiece(r, n)])
// Two long pieces that begin `apart` places from each other, so that they look alike for long
const longQuestions = (r, n, q, apart) => Array.from({ length: q }, () => {
  const a = r.int(0, Math.min(40, n >> 3)), c = a + apart, far = n - 1 - c, cut = r.int(0, Math.min(40, n >> 3))
  const ends = [a + Math.max(0, far - cut), c + Math.max(0, far - r.int(0, Math.min(40, n >> 3)))]
  return r.chance(0.5) ? [a, ends[0], c, ends[1]] : [c, ends[1], a, ends[0]]
})
// Letter i is b where the number i has an odd number of ones in its binary form. Halves of it are mirror images in a and b.
const mirrored = (n) => { const out = ['a']; for (let i = 1; i < n; i++) out.push(i % 2 ? (out[i >> 1] === 'a' ? 'b' : 'a') : out[i >> 1]); return out.join('') }

// Small fingerprints for the drawing, with a prime under which no step of this input goes wrong
const BASE = 31
function smallPrints(tape) {
  const n = tape.length
  for (const prime of [997, 991, 983, 977, 971, 967, 953, 947, 941, 937]) {
    const prints = [0], power = [1]
    for (const x of tape) { prints.push((prints.at(-1) * BASE + x.charCodeAt(0) - 96) % prime); power.push((power.at(-1) * BASE) % prime) }
    const of = (a, size) => (prints[a + size] - ((prints[a] * power[size]) % prime) + prime) % prime
    const fits = range(1, n + 1).every((size) => { const seen = new Map(); return range(0, n - size + 1).every((a) => { const text = tape.slice(a, a + size), p = of(a, size); if (seen.has(p) && seen.get(p) !== text) return false; seen.set(p, text); return true }) })
    if (fits) return { prime, prints, of }
  }
  return { prime: 997, prints: [], of: (a, size) => tape.slice(a, a + size) }
}

export default {
  rank: 6012,
  title: 'Which of two pieces comes first',
  known: ['rolling hash', 'binary search'],
  also: ['compare two substrings', 'lexicographic comparison of substrings', 'longest common extension', 'substring comparison queries'],
  level: 'hard',
  sections: ['binary-search', 'strings'],
  parts: { 'advanced-strings': 'rolling-hash', 'binary-search': 'on-the-answer', strings: 'compare-words' },
  tags: ['rolling hash', 'binary search', 'prefix sums'],
  topics: ['searching', 'hash-tables'],
  about: 'Labels are cut from one long printed tape. For many pairs of labels say which one goes in front in the dictionary.',

  task: [
    'A printer has a long `tape` of small letters and cuts labels from it. Later all labels have to lie in a drawer in dictionary order, so he asks about pairs: which of these two goes in front?',
    'Each of the `questions` is `[a, b, c, d]`. The first label is the piece of the tape from place `a` to place `b`, the second one from `c` to `d`, both ends included and counted from 0. Return for each question 1 if the first label goes in front, 2 if the second one does, and 0 if both read the same.',
    'The first letter that differs decides. If one label is the beginning of the other, the shorter one goes in front. The two pieces may overlap, because the tape is printed anew for each label.',
  ],
  call: {
    name: 'whichFirst',
    takes: {
      tape: { type: 'string', label: 'Tape', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 99999, least: 1, upTo: 90000, most: 4 },
    },
    gives: 'int[]',
    valid({ tape, questions }) {
      if (questions.some((q) => q.length !== 4)) return 'Questions: each needs the two ends of both labels, such as [0, 2, 4, 5].'
      const odd = questions.find(([a, b, c, d]) => a > b || c > d)
      if (odd) return `Questions: in [${odd.join(', ')}] a label ends before it begins.`
      if (questions.some((q) => Math.max(...q) >= tape.length)) return `Questions: the last place of the tape is ${tape.length - 1}.`
    },
  },
  examples: [
    { in: { tape: 'gogogos', questions: [[2, 6, 0, 4], [2, 5, 0, 3], [3, 3, 1, 5]] }, out: [2, 0, 1], why: '“gogos” and “gogog” differ only in their last letter, and g comes before s. “gogo” from place 2 and from place 0 is the same. “o” is the beginning of “ogogo”, so the shorter one goes in front.' },
    { in: { tape: 'pampelmus', questions: [[3, 5, 0, 2], [4, 5, 5, 7]] }, out: [2, 1], why: '“pam” goes before “pel”, because a comes before e. “el” goes before “lmu”. That both use the same l of the tape does no harm.' },
    { in: { tape: 'zebra', questions: [[0, 0, 1, 4], [1, 3, 1, 1]] }, out: [2, 2], why: 'A single z goes behind “ebra”, for the letter counts before the length. “ebr” goes behind “e”.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'Two long labels can agree in nearly 100,000 letters before the first difference comes.' },
    { is: '1 to 90,000 questions', so: 'Reading all these letters for each question makes nine billion steps. After some preparation a question has to be cheap.' },
  ],
  hints: [
    'Only the first difference counts. If you knew how many letters both labels share at their front, one more look at the tape would be enough.',
    'Suppose the first 50 letters are equal. What does that say about the first 30? And if the first 50 are not equal, what about the first 70? So how can you find the number without trying all of them?',
    'Each try asks whether two pieces of the same length are equal. That must not take a look at all letters. Which number could you work out for every piece from a few numbers that were prepared once?',
  ],
  asks: {
    views: { tape: { type: 'row', label: 'tape' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps({ tape, questions }) {
      const answer = [2, 0, 1]
      const draw = (say, q, tone = {}, done = q + 1) => ({ say, tape: { cells: tape, span: q >= 0 ? frames(tape, questions[q]) : {}, tone }, answer: { cells: blanks(answer.slice(0, done), 3), tone: done && q >= 0 ? { now: [q] } : {} } })
      yield draw('A tape with seven letters and three questions about it. Each names the ends of two labels.', -1)
      yield draw('[2, 6, 0, 4]: the labels are “gogos” and “gogog”. Both begin with “gogo”.', 0, { good: range(0, 6) }, 0)
      yield draw('Then s stands against g. g comes first in the alphabet, so the second label goes in front: 2.', 0, { now: [6, 4] })
      yield draw('[2, 5, 0, 3]: both labels read “gogo”. That makes 0.', 1, { good: range(0, 6) })
      yield draw('[3, 3, 1, 5]: “o” is over before a difference to “ogogo” comes. The shorter one goes in front: 1.', 2, { good: [1, 3] })
      yield draw('Asked for is the list of the answers: 1 for the first label, 2 for the second, 0 for equal ones.', -1, {}, 3)
    },
  },
  hidden: [
    { name: 'One letter', in: { tape: 'm', questions: [[0, 0, 0, 0]] }, breaks: 'Code that always names a winner. A label is equal to itself.' },
    { name: 'The short one goes in front', in: { tape: 'hopshop', questions: [[4, 6, 0, 3], [0, 3, 4, 6]] }, breaks: 'Going on behind the end of the shorter label. “hop” is the beginning of “hops”, and behind it the tape is over.', catches: ['Puts the longer one in front when one begins the other'] },
    { name: 'The long one goes in front', in: { tape: 'yakoo', questions: [[0, 0, 1, 4], [1, 3, 2, 2]] }, breaks: 'Comparing the lengths before the letters. “akoo” has four letters and goes before “y”.', catches: ['Puts the shorter one in front in any case'] },
    { name: 'Only the last letters differ', in: { tape: 'catcan', questions: [[0, 2, 3, 5], [3, 5, 0, 2]] }, breaks: 'Leaving out the letter at the end. “cat” and “can” agree in all letters but that one.', catches: ['Leaves out the last letter of each label'] },
    { name: 'The same labels, other neighbours', in: { tape: 'tintinto', questions: [[0, 2, 3, 5], [3, 4, 6, 7]] }, breaks: 'Comparing the rest of the tape. “tin” and “tin” are equal, whatever is printed behind them.', catches: ['Compares the rest of the tape'] },
    { name: 'The larger number, the smaller word', in: { tape: 'bazaar', questions: [[1, 2, 2, 3], [0, 1, 1, 2], [3, 5, 0, 2]] }, breaks: 'Comparing fingerprints by size. They tell only whether two labels are equal, not which one is smaller.', catches: ['Compares the fingerprints by size'] },
    { name: 'Two words with one fingerprint', in: { tape: 'toadsmoke', questions: [[0, 4, 4, 8]] }, breaks: 'A prime that is too small. With base 31 and the prime 1,009, “toa” and “smo” get the same fingerprint.', catches: ['Takes a prime that is too small'] },
    { name: '400 letters that repeat', size: 400, make: (r, n) => { const piece = r.word(Math.max(2, n >> 5), 'ab'); return { tape: Array.from({ length: n }, (_, i) => (r.chance(0.01) ? 'b' : piece[i % piece.length])).join(''), questions: [...longQuestions(r, n, n >> 1, piece.length), ...anyQuestions(r, n, n >> 1)] } }, breaks: 'Halving that is off by one. Most of these labels differ somewhere deep inside.', catches: ['Leaves out the last letter of each label', 'Compares the rest of the tape', 'Compares the fingerprints by size'] },
    { name: 'Largest size, letters by chance', size: 100000, make: (r, n) => ({ tape: r.word(n, 'ab'), questions: anyQuestions(r, n, Math.floor(n * 0.9)) }), breaks: 'A prime that is too small. Each question compares about 17 pairs of fingerprints, so a wrong match comes up hundreds of times.', catches: ['Takes a prime that is too small'] },
    { name: 'Largest size, one letter all through', size: 100000, make: (r, n) => ({ tape: 'a'.repeat(n), questions: longQuestions(r, n, Math.floor(n * 0.9), 1) }), want: ({ questions }) => questions.map(([a, b, c, d]) => (b - a === d - c ? 0 : b - a < d - c ? 1 : 2)), breaks: 'Comparing letter by letter. The labels have about 99,960 letters, and no letter ever differs.', catches: ['letter-by-letter'] },
    { name: 'Largest size, one other letter', size: 100000, make: (r, n) => ({ tape: `${'a'.repeat(n - 30 > 5 ? n - 30 : n - 2)}b${'a'.repeat(n - 30 > 5 ? 29 : 1)}`, questions: longQuestions(r, n, Math.floor(n * 0.9), 2) }), breaks: 'Comparing letter by letter. The only difference comes behind nearly 100,000 letters.', catches: ['letter-by-letter'] },
    { name: 'Largest size, one piece many times', size: 100000, make: (r, n) => { const long = Math.max(2, Math.min(300, n >> 2)), piece = r.word(long, 'abcd'); return { tape: piece.repeat(Math.ceil(n / long)).slice(0, n), questions: longQuestions(r, n, Math.floor(n * 0.9), long) } }, breaks: 'Comparing letter by letter. The second label begins one piece later, so both agree up to the end of the shorter one.', catches: ['letter-by-letter'] },
    { name: 'Largest size, a tape of mirror images', size: 100000, make: (r, n) => ({ tape: mirrored(n), questions: Array.from({ length: Math.floor(n * 0.9) }, () => { let size = 1; while (size * 8 <= n && (size < 1024 || r.chance(0.5))) size *= 2; const a = r.int(0, (n >> 1) / size - 1 | 0) * size, c = r.int(0, (n >> 1) / size - 1 | 0) * size; return [a, a + size - 1 + r.int(0, size - 1), c, c + size - 1 + r.int(0, size - 1)] }) }), breaks: 'Letting the fingerprint run over 32 bits. On this tape a stretch of 1,024 letters and the same with a and b changed round get one fingerprint, for every base.', catches: ['Lets the fingerprints run over 32 bits'], near: ['letter-by-letter: python, java'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ tape: r.word(n, r.pick(['ab', 'ab', 'abc', 'a'])), questions: anyQuestions(r, n, n > 20 ? Math.max(1, Math.floor(n * 0.9)) : r.int(1, 4)) }),
  worst: (n) => ({ tape: 'a'.repeat(n), questions: Array.from({ length: Math.max(1, Math.floor(n * 0.9)) }, () => [0, n - 2, 1, n - 1]) }),

  approaches: [
    {
      id: 'letter-by-letter',
      name: 'Compare letter by letter',
      time: 'O(q · n)', space: 'O(1)',
      growth: false,
      cost: 'With n letters on the tape and q questions. A question ends at the first difference, but two labels can agree in nearly n letters. By chance alone they differ after a few.',
      idea: [
        'Put a finger on the beginning of each label. As long as both letters are equal, move both fingers one letter on.',
        'At the first difference the smaller letter decides. If one label ends before that, the shorter one goes in front.',
      ],
      right: 'This is the order of a dictionary as the task describes it. All letters before the fingers are equal, so nothing before them can decide.',
      use: 'When the labels are short, or differ early. No preparation is needed.',
      views: { tape: { type: 'row', label: 'tape' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ tape, questions }) {
        const answer = [], q = questions.length
        yield { at: 'begin', say: 'Nothing is prepared. Each question begins anew.', vars: {}, tape: { cells: tape, span: {} }, answer: { cells: blanks(answer, q) } }
        for (const [i, question] of questions.entries()) {
          const [a, , c] = question, { most, same, one, two, first } = verdict(tape, question), done = range(0, same)
          const shown = (tone) => ({ cells: tape, span: frames(tape, question), tone })
          if (same) yield { at: 'walk', say: `${quote(one)} and ${quote(two)}: ${same === 1 ? 'the first letter is' : `the first ${same} letters are`} equal.`, vars: { same }, tape: shown({ good: [...new Set(done.flatMap((k) => [a + k, c + k]))] }) }
          answer.push(first)
          yield { at: same < most ? 'differ' : 'length', say: `${same ? '' : `${quote(one)} and ${quote(two)}. `}${ending(tape, question)}`, vars: { same }, tape: shown(same < most ? { now: [a + same, c + same] } : {}), answer: { cells: blanks(answer, q), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `${q === 1 ? 'The question is' : `All ${q} questions are`} answered.`, vars: {}, tape: { cells: tape, span: {}, tone: {} }, answer: { cells: answer, tone: { good: range(0, q) } } }
        return answer
      },
      code: {
        python: `
def which_first(tape, questions):
    answer = []                                           #@ begin
    for a, b, c, d in questions:
        most, same = min(b - a, d - c) + 1, 0
        while same < most and tape[a + same] == tape[c + same]:  #@ walk
            same += 1                                     #@ walk
        if same < most:
            answer.append(1 if tape[a + same] < tape[c + same] else 2)  #@ differ
        else:
            answer.append(0 if b - a == d - c else 1 if b - a < d - c else 2)  #@ length
    return answer                                         #@ end
`,
        js: `
function whichFirst(tape, questions) {
  const answer = [];                                      //@ begin
  for (const [a, b, c, d] of questions) {
    const most = Math.min(b - a, d - c) + 1;
    let same = 0;
    while (same < most && tape.charCodeAt(a + same) === tape.charCodeAt(c + same)) same++;  //@ walk
    if (same < most) answer.push(tape[a + same] < tape[c + same] ? 1 : 2);  //@ differ
    else answer.push(b - a === d - c ? 0 : b - a < d - c ? 1 : 2);  //@ length
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] whichFirst(String tape, int[][] questions) {
    int[] answer = new int[questions.length];             //@ begin
    for (int i = 0; i < answer.length; i++) {
      int a = questions[i][0], one = questions[i][1] - a + 1;
      int c = questions[i][2], two = questions[i][3] - c + 1;
      int most = Math.min(one, two), same = 0;
      while (same < most && tape.charAt(a + same) == tape.charAt(c + same)) same++;  //@ walk
      if (same < most) answer[i] = tape.charAt(a + same) < tape.charAt(c + same) ? 1 : 2;  //@ differ
      else answer[i] = one == two ? 0 : one < two ? 1 : 2;  //@ length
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

vector<int> whichFirst(const string& tape, const vector<vector<int>>& questions) {
  vector<int> answer;                                     //@ begin
  for (const auto& q : questions) {
    const int a = q[0], one = q[1] - a + 1, c = q[2], two = q[3] - c + 1;
    const int most = min(one, two);
    int same = 0;
    while (same < most && tape[a + same] == tape[c + same]) same++;  //@ walk
    if (same < most) answer.push_back(tape[a + same] < tape[c + same] ? 1 : 2);  //@ differ
    else answer.push_back(one == two ? 0 : one < two ? 1 : 2);  //@ length
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'names-and-ever-shorter-jumps',
      name: 'Names for pieces, and ever shorter jumps',
      time: 'O((n + q) · log n)', space: 'O(n · log n)',
      growth: false,
      cost: 'With n letters and q questions. There are about log n lists, one for each length 1, 2, 4, 8 and so on, with up to n names each. For 100,000 letters that makes 1.6 million names. A question needs one look into each list.',
      idea: [
        'Give every piece with 2 letters a number as its name, so that equal pieces get the same name. A piece with 4 letters consists of two halves, and the pair of their names is enough to name it. Go on with 8, 16 and so on.',
        'For a question begin with the longest pieces that fit into both labels. If the names at both fingers are equal, jump over that many letters. Then try half the length, and so on down to single letters.',
        'After that the fingers stand at the first difference, or the shorter label is over.',
      ],
      right: 'Two pieces of the same length have the same name exactly if they are equal. Write the number of shared letters as a sum of powers of two: the jumps take these powers from the largest to the smallest. Once a jump of some length fails, the first difference lies less than that length away, so each length is needed only once.',
      use: 'When no risk of a wrong match is allowed, and there is memory for 17 lists. It never depends on luck.',
      views: { tape: { type: 'row', label: 'tape' }, names: { type: 'grid', look: 'table', label: 'names of the pieces that begin here' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ tape, questions }) {
        const n = tape.length, answer = [], q = questions.length, levels = [[...tape].map((x) => x.charCodeAt(0) - 97)]
        for (let size = 1; 2 * size <= n; size *= 2) {
          const last = levels.at(-1), book = new Map()
          levels.push(range(0, n - 2 * size + 1).map((i) => { const key = `${last[i]},${last[i + size]}`; if (!book.has(key)) book.set(key, book.size); return book.get(key) }))
        }
        const sizes = levels.map((_, k) => 2 ** k)
        const table = (upTo, tone = {}) => ({ rows: levels.map((row, k) => range(0, n).map((i) => (k < upTo ? row[i] ?? '' : ''))), left: sizes, tone })
        yield { at: 'begin', say: 'The name of a single letter is its number in the alphabet, from 0 for a.', vars: {}, tape: { cells: tape, span: {} }, names: table(1), answer: { cells: blanks(answer, q) } }
        for (let k = 1; k < levels.length; k++) {
          const twin = levels[k].findIndex((x, i) => levels[k].indexOf(x) < i), old = twin < 0 ? -1 : levels[k].indexOf(levels[k][twin])
          yield { at: 'double', say: twin < 0 ? `${sizes[k]} letters: ${levels[k].length > 1 ? `all ${levels[k].length} pieces are different, and each gets a name of its own` : 'there is only one piece, and it gets the name 0'}.` : `${sizes[k]} letters: ${quote(tape.slice(twin, twin + sizes[k]))} at ${old} and at ${twin} (counted from 0) gets the same name ${levels[k][twin]}.`, vars: {}, names: table(k + 1, twin < 0 ? {} : { pair: [[k, old], [k, twin]] }) }
        }
        for (const [i, question] of questions.entries()) {
          const [a, , c] = question, { most, one, two, first } = verdict(tape, question)
          const shown = (tone) => ({ cells: tape, span: frames(tape, question), tone })
          const jumps = [], looks = []
          let same = 0
          for (let k = levels.length - 1; k >= 0; k--) {
            if (same + sizes[k] > most) continue
            const hit = levels[k][a + same] === levels[k][c + same]
            looks.push([k, a + same, hit], [k, c + same, hit])
            if (hit) { jumps.push(sizes[k]); same += sizes[k] }
          }
          const miss = looks.filter((x) => !x[2]).map(([k, j]) => [k, j]), hits = looks.filter((x) => x[2]).map(([k, j]) => [k, j])
          yield { at: 'jump', say: `${quote(one)} and ${quote(two)}: ${jumps.length ? `equal names for ${jumps.map((x) => letters(x)).join(', then ')}` : 'no names are equal'}${miss.length && jumps.length ? ', all others differ' : ''}.`, vars: { same }, tape: shown({ good: [...new Set(range(0, same).flatMap((x) => [a + x, c + x]))] }), names: table(levels.length, { good: hits, bad: miss }) }
          answer.push(first)
          yield { at: same < most ? 'differ' : 'length', say: ending(tape, question), vars: { same }, tape: shown(same < most ? { now: [a + same, c + same] } : {}), names: table(levels.length), answer: { cells: blanks(answer, q), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `${q === 1 ? 'The question is' : `All ${q} questions are`} answered with ${levels.length === 1 ? 'one list' : `${levels.length} lists`} of names.`, vars: {}, tape: { cells: tape, span: {}, tone: {} }, answer: { cells: answer, tone: { good: range(0, q) } } }
        return answer
      },
      code: {
        python: `
def which_first(tape, questions):
    n, size = len(tape), 1                                #@ begin
    levels = [[ord(letter) - 97 for letter in tape]]      #@ begin
    while 2 * size <= n:
        last, book = levels[-1], {}                       #@ double
        levels.append([book.setdefault(x * n + y, len(book))  #@ double
                       for x, y in zip(last, last[size:])])  #@ double
        size *= 2
    steps = [(1 << k, levels[k]) for k in reversed(range(len(levels)))]

    answer = []
    for a, b, c, d in questions:
        one, two = b - a + 1, d - c + 1
        i, j, left = a, c, min(one, two)                  #@ jump
        for size, names in steps:                         #@ jump
            if size <= left and names[i] == names[j]:     #@ jump
                i, j, left = i + size, j + size, left - size  #@ jump
        if left:
            answer.append(1 if tape[i] < tape[j] else 2)  #@ differ
        else:
            answer.append(0 if one == two else 1 if one < two else 2)  #@ length
    return answer                                         #@ end
`,
        js: `
function whichFirst(tape, questions) {
  const n = tape.length;                                  //@ begin
  const levels = [Int32Array.from(tape, (letter) => letter.charCodeAt(0) - 97)];  //@ begin
  for (let size = 1; 2 * size <= n; size *= 2) {
    const last = levels[levels.length - 1], book = new Map();  //@ double
    const names = new Int32Array(n - 2 * size + 1);       //@ double
    for (let i = 0; i < names.length; i++) {              //@ double
      const halves = last[i] * 100000 + last[i + size], known = book.get(halves);  //@ double
      names[i] = known ?? book.size;                      //@ double
      if (known === undefined) book.set(halves, book.size);  //@ double
    }
    levels.push(names);                                   //@ double
  }

  return questions.map(([a, b, c, d]) => {                //@ end
    const one = b - a + 1, two = d - c + 1, most = Math.min(one, two);
    let same = 0;                                         //@ jump
    for (let k = levels.length - 1; k >= 0; k--) {        //@ jump
      if (same + 2 ** k > most) continue;                 //@ jump
      if (levels[k][a + same] === levels[k][c + same]) same += 2 ** k;  //@ jump
    }
    if (same < most) return tape[a + same] < tape[c + same] ? 1 : 2;  //@ differ
    return one === two ? 0 : one < two ? 1 : 2;           //@ length
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whichFirst(String tape, int[][] questions) {
    int n = tape.length();                                //@ begin
    List<int[]> levels = new ArrayList<>();               //@ begin
    levels.add(tape.chars().map(letter -> letter - 'a').toArray());  //@ begin
    for (int size = 1; 2 * size <= n; size *= 2) {
      int[] last = levels.get(levels.size() - 1), names = new int[n - 2 * size + 1];  //@ double
      Map<Long, Integer> book = new HashMap<>();          //@ double
      for (int i = 0; i < names.length; i++) {            //@ double
        Integer known = book.putIfAbsent(last[i] * 100000L + last[i + size], book.size());  //@ double
        names[i] = known == null ? book.size() - 1 : known;  //@ double
      }
      levels.add(names);                                  //@ double
    }

    int[] answer = new int[questions.length];
    for (int i = 0; i < answer.length; i++) {
      int a = questions[i][0], one = questions[i][1] - a + 1;
      int c = questions[i][2], two = questions[i][3] - c + 1;
      int most = Math.min(one, two), same = 0;            //@ jump
      for (int k = levels.size() - 1; k >= 0; k--) {      //@ jump
        int[] names = levels.get(k);                      //@ jump
        if (same + (1 << k) > most) continue;             //@ jump
        if (names[a + same] == names[c + same]) same += 1 << k;  //@ jump
      }
      if (same < most) answer[i] = tape.charAt(a + same) < tape.charAt(c + same) ? 1 : 2;  //@ differ
      else answer[i] = one == two ? 0 : one < two ? 1 : 2;  //@ length
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> whichFirst(const string& tape, const vector<vector<int>>& questions) {
  const int n = tape.size();                              //@ begin
  vector<vector<int>> levels(1);                          //@ begin
  for (char letter : tape) levels[0].push_back(letter - 'a');  //@ begin
  for (int size = 1; 2 * size <= n; size *= 2) {
    const vector<int>& last = levels.back();              //@ double
    vector<int> names(n - 2 * size + 1);                  //@ double
    unordered_map<long long, int> book(2 * n);            //@ double
    for (int i = 0; i < (int)names.size(); i++) {         //@ double
      const int fresh = book.size();                      //@ double
      names[i] = book.emplace(last[i] * 100000LL + last[i + size], fresh).first->second;  //@ double
    }
    levels.push_back(names);                              //@ double
  }

  vector<int> answer;
  for (const auto& q : questions) {
    const int a = q[0], one = q[1] - a + 1, c = q[2], two = q[3] - c + 1;
    const int most = min(one, two);
    int same = 0;                                         //@ jump
    for (int k = levels.size() - 1; k >= 0; k--) {        //@ jump
      if (same + (1 << k) > most) continue;               //@ jump
      if (levels[k][a + same] == levels[k][c + same]) same += 1 << k;  //@ jump
    }
    if (same < most) answer.push_back(tape[a + same] < tape[c + same] ? 1 : 2);  //@ differ
    else answer.push_back(one == two ? 0 : one < two ? 1 : 2);  //@ length
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'halving-with-fingerprints',
      name: 'Halving with fingerprints',
      time: 'O(n + q · log n)', space: 'O(n)',
      growth: false,
      cost: 'With n letters and q questions. Two lists with n + 1 numbers are made once. A question tries about log n lengths, at most 17 for 100,000 letters, and each try works out two fingerprints in a few steps.',
      idea: [
        'Read the letters as digits of a long number and keep only its remainder by a large prime: that is a fingerprint. Prepare it once for each beginning of the tape.',
        'The fingerprint of any piece comes from two of these: take the one up to its end, and subtract the one up to its start, moved up by as many digits as the piece has.',
        'The first k letters of two labels are equal for small k and differ from some k on. So halve: if the first half agrees, the difference lies behind it, else inside it.',
        'With the number of shared letters one look at the tape decides, or the lengths do.',
      ],
      right: 'If the first k letters agree, all shorter beginnings agree as well, so there is one border between yes and no, and halving finds it. Different pieces can get the same fingerprint, but with remainders of about 50 bits or more and a base drawn by chance that is less likely than one to a billion for a whole test. The size of a fingerprint says nothing about the order. Only the letter at the border does.',
      use: 'When many pieces of one long text have to be compared or sorted, and memory counts. With it a list of pieces can be sorted in the usual way.',
      views: { tape: { type: 'row', label: 'tape' }, prints: { type: 'row', label: 'fingerprints of the beginnings' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ tape, questions }) {
        const n = tape.length, q = questions.length, answer = [], { prime, prints, of } = smallPrints(tape)
        yield { at: 'begin', say: `The beginning with no letter has fingerprint 0. Here the base is ${BASE} and the prime ${prime}, so that the numbers stay small.`, vars: {}, tape: { cells: tape, span: {} }, prints: { cells: blanks([0], n + 1) }, answer: { cells: blanks(answer, q) } }
        yield { at: 'build', say: n === 1 ? `${tape} is letter ${prints[1]} of the alphabet, and that is its fingerprint.` : `Each one comes from the one before: times ${BASE}, plus the next letter, and the remainder. So ${quote(tape.slice(0, 2))} has ${prints[1]} · ${BASE} + ${tape.charCodeAt(1) - 96} → ${prints[2]}.`, vars: {}, prints: { cells: prints, tone: n === 1 ? { now: [1] } : { pair: [1], now: [2] } } }
        for (const [i, question] of questions.entries()) {
          const [a, , c] = question, { most, one, two, first } = verdict(tape, question)
          const shown = (tone) => ({ cells: tape, span: frames(tape, question), tone })
          let low = 0, high = most
          while (low < high) {
            const middle = (low + high + 1) >> 1, x = of(a, middle), y = of(c, middle), part = range(0, middle), yes = x === y
            if (yes) low = middle
            else high = middle - 1
            yield { at: ['half', yes ? 'same' : 'other'], say: `${quote(one)} and ${quote(two)}, ${middle === 1 ? 'the first letter' : `the first ${middle}`}: ${quote(tape.slice(a, a + middle))} has ${x}, ${quote(tape.slice(c, c + middle))} ${yes ? 'too' : `has ${y}`}. ${low === high ? `So ${low || 'no'} ${low === 1 ? 'letter is' : 'letters are'} shared` : yes ? 'The difference lies behind them' : 'The difference lies inside'}.`, vars: { low, high, middle }, tape: shown({ [yes ? 'good' : 'bad']: [...new Set(part.flatMap((k) => [a + k, c + k]))] }), prints: { cells: prints, tone: { now: [...new Set([a + middle, c + middle])], pair: [...new Set([a, c])] } } }
          }
          answer.push(first)
          yield { at: low < most ? 'differ' : 'length', say: ending(tape, question), vars: { low, high }, tape: shown(low < most ? { now: [a + low, c + low] } : {}), prints: { cells: prints, tone: {} }, answer: { cells: blanks(answer, q), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `${q === 1 ? 'The question is' : `All ${q} questions are`} answered, and the tape was read only once in full.`, vars: {}, tape: { cells: tape, span: {}, tone: {} }, prints: { cells: prints, tone: {} }, answer: { cells: answer, tone: { good: range(0, q) } } }
        return answer
      },
      code: {
        python: `
import random

def which_first(tape, questions):
    prime, base = (1 << 61) - 1, random.randrange(1000, 1 << 60)
    prints, power = [0], [1]                              #@ begin
    for letter in tape:                                   #@ build
        prints.append((prints[-1] * base + ord(letter)) % prime)  #@ build
        power.append(power[-1] * base % prime)            #@ build

    answer = []
    for a, b, c, d in questions:
        one, two = b - a + 1, d - c + 1
        most = min(one, two)
        low, high, x, y = 0, most, prints[a], prints[c]
        while low < high:                                 #@ half
            middle = (low + high + 1) // 2                #@ half
            # Both fingerprints are subtracted at once, so that one product is enough.
            gap = prints[a + middle] - prints[c + middle] - (x - y) * power[middle]  #@ half
            if gap % prime == 0:                          #@ half
                low = middle                              #@ same
            else:
                high = middle - 1                         #@ other
        if low < most:
            answer.append(1 if tape[a + low] < tape[c + low] else 2)  #@ differ
        else:
            answer.append(0 if one == two else 1 if one < two else 2)  #@ length
    return answer                                         #@ end
`,
        js: `
// Two primes just below 2 ** 26: every product stays below 2 ** 53 and is exact.
const PRIMES = [67108859, 67108837];

function whichFirst(tape, questions) {
  const n = tape.length;
  const tables = PRIMES.map((prime) => {
    const base = 1000 + Math.floor(Math.random() * 60000000);
    const prints = new Int32Array(n + 1), power = new Int32Array(n + 1).fill(1);  //@ begin
    for (let i = 0; i < n; i++) {                         //@ build
      prints[i + 1] = (prints[i] * base + tape.charCodeAt(i)) % prime;  //@ build
      power[i + 1] = (power[i] * base) % prime;           //@ build
    }
    return { prime, prints, power };
  });
  // Both fingerprints are subtracted at once, so that one product is enough.
  const equal = (a, c, size) => tables.every(({ prime, prints, power }) => {  //@ half
    const moved = (prints[a] - prints[c]) * power[size];  //@ half
    return (prints[a + size] - prints[c + size] - moved) % prime === 0;  //@ half
  });

  return questions.map(([a, b, c, d]) => {                //@ end
    const one = b - a + 1, two = d - c + 1, most = Math.min(one, two);
    let low = 0, high = most;
    while (low < high) {                                  //@ half
      const middle = (low + high + 1) >> 1;               //@ half
      if (equal(a, c, middle)) low = middle;              //@ half same
      else high = middle - 1;                             //@ other
    }
    if (low < most) return tape[a + low] < tape[c + low] ? 1 : 2;  //@ differ
    return one === two ? 0 : one < two ? 1 : 2;           //@ length
  });
}
`,
        java: `
class Solution {
  static final long PRIME = (1L << 61) - 1;

  // The remainder of a product with up to 122 bits
  static long times(long a, long b) {
    long high = Math.multiplyHigh(a, b), low = a * b;
    long sum = (low & PRIME) + ((low >>> 61) | (high << 3));
    return sum >= PRIME ? sum - PRIME : sum;
  }

  static int[] whichFirst(String tape, int[][] questions) {
    int n = tape.length();
    long base = 1000 + (long) (Math.random() * (1L << 60));
    long[] prints = new long[n + 1], power = new long[n + 1];  //@ begin
    power[0] = 1;                                         //@ begin
    for (int i = 0; i < n; i++) {                         //@ build
      prints[i + 1] = (times(prints[i], base) + tape.charAt(i)) % PRIME;  //@ build
      power[i + 1] = times(power[i], base);               //@ build
    }

    int[] answer = new int[questions.length];
    for (int i = 0; i < answer.length; i++) {
      int a = questions[i][0], one = questions[i][1] - a + 1;
      int c = questions[i][2], two = questions[i][3] - c + 1;
      int most = Math.min(one, two), low = 0, high = most;
      while (low < high) {                                //@ half
        int middle = (low + high + 1) / 2;                //@ half
        long x = prints[a + middle] - times(prints[a], power[middle]);  //@ half
        long y = prints[c + middle] - times(prints[c], power[middle]);  //@ half
        if ((x - y) % PRIME == 0) low = middle;           //@ half same
        else high = middle - 1;                           //@ other
      }
      if (low < most) answer[i] = tape.charAt(a + low) < tape.charAt(c + low) ? 1 : 2;  //@ differ
      else answer[i] = one == two ? 0 : one < two ? 1 : 2;  //@ length
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <chrono>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long PRIME = (1LL << 61) - 1;
long long times(long long a, long long b) { return (__int128)a * b % PRIME; }

vector<int> whichFirst(const string& tape, const vector<vector<int>>& questions) {
  const int n = tape.size();
  mt19937_64 dice(chrono::steady_clock::now().time_since_epoch().count());
  const long long base = 1000 + dice() % (1LL << 60);
  vector<long long> prints(n + 1, 0), power(n + 1, 1);    //@ begin
  for (int i = 0; i < n; i++) {                           //@ build
    prints[i + 1] = (times(prints[i], base) + tape[i]) % PRIME;  //@ build
    power[i + 1] = times(power[i], base);                 //@ build
  }

  vector<int> answer;
  for (const auto& q : questions) {
    const int a = q[0], one = q[1] - a + 1, c = q[2], two = q[3] - c + 1;
    const int most = min(one, two);
    int low = 0, high = most;
    while (low < high) {                                  //@ half
      const int middle = (low + high + 1) / 2;            //@ half
      const long long x = prints[a + middle] - times(prints[a], power[middle]);  //@ half
      const long long y = prints[c + middle] - times(prints[c], power[middle]);  //@ half
      if ((x - y) % PRIME == 0) low = middle;             //@ half same
      else high = middle - 1;                             //@ other
    }
    if (low < most) answer.push_back(tape[a + low] < tape[c + low] ? 1 : 2);  //@ differ
    else answer.push_back(one == two ? 0 : one < two ? 1 : 2);  //@ length
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the shorter one in front in any case',
      js: `
function whichFirst(tape, questions) {
  return questions.map(([a, b, c, d]) => {
    if (b - a !== d - c) return b - a < d - c ? 1 : 2;
    const one = tape.slice(a, b + 1), two = tape.slice(c, d + 1);
    return one === two ? 0 : one < two ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Puts the longer one in front when one begins the other',
      js: `
function whichFirst(tape, questions) {
  return questions.map(([a, b, c, d]) => {
    const one = tape.slice(a, b + 1) + '~', two = tape.slice(c, d + 1) + '~';
    return one === two ? 0 : one < two ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Leaves out the last letter of each label',
      js: `
function whichFirst(tape, questions) {
  return questions.map(([a, b, c, d]) => {
    const one = tape.slice(a, b), two = tape.slice(c, d);
    return one === two ? 0 : one < two ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Compares the rest of the tape',
      js: `
function whichFirst(tape, questions) {
  return questions.map(([a, b, c, d]) => {
    if (a === c) return b === d ? 0 : b < d ? 1 : 2;
    return tape.slice(a) < tape.slice(c) ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Compares the fingerprints by size',
      js: `
function whichFirst(tape, questions) {
  const PRIME = 67108859, BASE = 48271213, prints = [0], power = [1];
  for (const x of tape) {
    prints.push((prints[prints.length - 1] * BASE + x.charCodeAt(0) - 96) % PRIME);
    power.push((power[power.length - 1] * BASE) % PRIME);
  }
  const of = (a, b) => (prints[b + 1] - ((prints[a] * power[b + 1 - a]) % PRIME) + PRIME) % PRIME;
  return questions.map(([a, b, c, d]) => {
    const one = of(a, b), two = of(c, d);
    return one === two ? 0 : one < two ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Takes a prime that is too small',

      js: `
function whichFirst(tape, questions) {
  const PRIME = 1009, prints = [0], power = [1];
  for (const x of tape) {
    prints.push((prints[prints.length - 1] * 31 + x.charCodeAt(0) - 96) % PRIME);
    power.push((power[power.length - 1] * 31) % PRIME);
  }
  const of = (a, size) => (prints[a + size] - ((prints[a] * power[size]) % PRIME) + PRIME) % PRIME;
  return questions.map(([a, b, c, d]) => {
    const most = Math.min(b - a, d - c) + 1;
    let low = 0, high = most;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (of(a, middle) === of(c, middle)) low = middle;
      else high = middle - 1;
    }
    if (low < most) return tape[a + low] < tape[c + low] ? 1 : 2;
    return b - a === d - c ? 0 : b - a < d - c ? 1 : 2;
  });
}
`,
    },
    {
      name: 'Lets the fingerprints run over 32 bits',
      why: 'The mistake shows only on a tape that is built against it. Any other tape gives about one wrong match in four billion.',
      js: `
function whichFirst(tape, questions) {
  const prints = [0], power = [1];
  for (const x of tape) {
    prints.push((Math.imul(prints[prints.length - 1], 1000003) + x.charCodeAt(0)) | 0);
    power.push(Math.imul(power[power.length - 1], 1000003));
  }
  const of = (a, size) => (prints[a + size] - Math.imul(prints[a], power[size])) | 0;
  return questions.map(([a, b, c, d]) => {
    const most = Math.min(b - a, d - c) + 1;
    let low = 0, high = most;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (of(a, middle) === of(c, middle)) low = middle;
      else high = middle - 1;
    }
    if (low < most) return tape[a + low] < tape[c + low] ? 1 : 2;
    return b - a === d - c ? 0 : b - a < d - c ? 1 : 2;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'The size of a fingerprint', text: 'A fingerprint is a remainder. “az” is smaller than “za”, but its remainder can be the larger one. Fingerprints tell where the first difference is. Then the letters at that place have to be compared.', wrong: 'Compares the fingerprints by size', shows: { tape: 'bazaar', questions: [[1, 2, 2, 3]] } },
    { title: 'Reading behind the end of a label', text: 'When all letters of the shorter label agree, the search is over. What is printed behind it on the tape belongs to another label. So never try more letters than the shorter one has.', wrong: 'Compares the rest of the tape', shows: { tape: 'tintinto', questions: [[0, 2, 3, 5]] } },
    { title: 'The last letter', text: 'Both ends are included, so a label from `a` to `b` has `b - a + 1` letters. Most functions that cut a text leave out the letter at the second number.', wrong: 'Leaves out the last letter of each label', shows: { tape: 'catcan', questions: [[0, 2, 3, 5]] } },
    { title: 'Letting the numbers run over', text: 'Instead of a prime one can let the numbers run over at 32 or 64 bits. It looks quick and passes nearly every test, but there is a simple tape with two letters that gives wrong matches for every base. A prime with a base drawn by chance has no such tape.' },
  ],
  questions: [
    { q: 'Why does halving work here?', a: 'If the first 8 letters are equal, the first 5 are too. So the answers to “are the first k equal?” are yes up to some k and no from then on. Halving finds such a border in about log n tries.' },
    { q: 'How large does the prime have to be?', a: 'With 90,000 questions and 17 tries each there are 1.5 million comparisons. With a prime near a billion, one or two of a thousand tests would have a wrong match. With about 52 bits, or the 61 bits used here, it is one of billions.' },
    { q: 'How do I sort all labels with this?', a: 'Give the comparison to the sort function of your language. For k labels that makes about k · log k comparisons with log n steps each. If one label is the whole rest of the tape from each place, this yields the sorted endings.' },
    { q: 'Is there a way with a constant number of steps for a question?', a: 'Yes. Sort all endings of the tape and note what neighbours share. The smallest of these numbers between two endings tells how many letters both share, and a table of smallest values for ranges gives it in two looks.' },
  ],
  related: ['are-two-pieces-of-a-text-equal', 'sort-all-endings-of-a-text', 'fingerprints-of-all-windows', 'smallest-value-in-a-fixed-range'],
}
