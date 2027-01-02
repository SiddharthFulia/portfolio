const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (beads) => `“${beads}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const times = (n) => (n === 0 ? 'does not occur' : `occurs ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}`)
const blanks = (answer) => answer.map((x) => x ?? '')
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const many = (n, one, more) => `${NUMBERS[n] ?? n} ${n === 1 ? one : more}`

// All strings that ever hung there as one tree of dots, the links between them, and the dot of each photo.
function album(moves) {
  const kids = [[]], letter = ['•'], text = [''], parent = [0], shots = []
  let dot = 0
  for (const move of moves) {
    if (move === '*') shots.push(dot)
    else if (move === '-') dot = parent[dot]
    else {
      let kid = kids[dot].find((k) => letter[k] === move)
      if (!kid) { kid = kids.length; kids[dot].push(kid); kids.push([]); letter.push(move); text.push(text[dot] + move); parent.push(dot) }
      dot = kid
    }
  }
  const link = text.map((t, v) => { for (let cut = 1; cut < t.length; cut++) { const k = text.indexOf(t.slice(cut)); if (k > 0 && k !== v) return k } return 0 })
  const order = range(0, text.length).sort((a, b) => text[a].length - text[b].length || a - b), below = text.map(() => [])
  for (const v of order) if (v) below[link[v]].push(v)
  const branch = (v) => [v, ...below[v].flatMap(branch)]
  return { kids, letter, text, parent, shots, link, order, below, branch }
}
// The moves cut where something else begins: beads on, beads off, photo.
function parts(moves) {
  const out = []
  ;[...moves].forEach((move, i) => {
    const kind = move === '*' ? 'photo' : move === '-' ? 'off' : 'on', last = out.at(-1)
    if (last && last.kind === kind && kind !== 'photo') last.to = i
    else out.push({ kind, from: i, to: i })
  })
  return out
}
// Each part as one cell, a long one made shorter
const cellsOf = (moves) => parts(moves).map(({ from, to, kind }) => { const t = moves.slice(from, to + 1); return t.length < (kind === 'off' ? 3 : 4) ? t : kind === 'off' ? `-×${t.length}` : `${t.slice(0, 2)}…` })
const wayTo = ({ parent }, v) => { const way = []; for (let x = v; x; x = parent[x]) way.unshift(x); return way }

// Beads are put on and taken off so that there is always one left for a photo.
function someMoves(r, n, letters, on, off) {
  const moves = []
  let beads = 0
  while (moves.length < n - 1) {
    const roll = r.int(1, 100)
    if (!beads || roll <= on) { moves.push(r.word(1, letters)); beads++ } else if (roll <= on + off) { moves.push('-'); beads-- } else moves.push('*')
  }
  if (beads) moves.push('*')
  else if (moves.length) { moves.pop(); moves.push('*') } else moves.push('a', '*')
  return moves.join('')
}
const countShots = (moves) => moves.split('*').length - 1
const someQuestions = (r, moves, q) => { const last = countShots(moves) - 1; return Array.from({ length: q }, () => [r.int(0, last), r.int(0, last)]) }
// Six short photos, and then one of a string that is as long as it can be
function oneLong(r, n) {
  const short = Math.max(1, Math.min(6, n >> 3)), front = range(0, short).map((i) => `${'rb'[i % 2]}*`).join('')
  const rest = range(short, n - 1 - short).map((i) => 'rb'[i % 2]).join('')
  return { moves: `${front}${rest}*`, questions: Array.from({ length: n }, () => [r.int(0, short - 1), short]) }
}

// Both trees and the numbers of the branches, for the wrong answers that go wrong only afterwards
const TREES = `
function countInPhotos(moves, questions) {
  const ways = [Array(26).fill(0)], parent = [0], shots = [];
  let now = 0, shot = 0;
  for (const move of moves) {
    if (move === '*') shots.push(now);
    else if (move === '-') now = parent[now];
    else {
      const c = move.charCodeAt(0) - 97;
      if (!ways[now][c]) {
        ways[now][c] = ways.length;
        ways.push(Array(26).fill(0));
        parent.push(now);
      }
      now = ways[now][c];
    }
  }
  const n = ways.length, link = Array(n).fill(0), order = [0];
  for (const dot of order) {
    ways[dot].forEach((kid, c) => {
      const known = dot ? ways[link[dot]][c] : 0;
      if (kid) {
        link[kid] = known;
        order.push(kid);
      } else ways[dot][c] = known;
    });
  }
  const size = Array(n).fill(1), first = Array(n).fill(0), free = Array(n).fill(1);
  for (let i = n - 1; i; i--) size[link[order[i]]] += size[order[i]];
  for (const dot of order.slice(1)) {
    first[dot] = free[link[dot]];
    free[link[dot]] += size[dot];
    free[dot] = first[dot] + 1;
  }
  const lamps = Array(n + 1).fill(0), answer = Array(questions.length).fill(0);
  const turn = (dot, by) => { for (let p = first[dot] + 1; p <= n; p += p & -p) lamps[p] += by; };
  const lit = (end) => { let count = 0; for (; end; end &= end - 1) count += lamps[end]; return count; };
  const inBranch = (dot) => lit(first[dot] + size[dot]) - lit(first[dot]);
  now = 0;`

export default {
  rank: 6019,
  title: 'Photos of a string of beads',
  known: ['Aho-Corasick', 'Fenwick tree', 'Euler tour of a tree'],
  also: ['count occurrences between words of a trie', 'fail tree', 'offline queries on a trie', 'occurrences of one prefix in another'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'advanced-strings': 'string-automata', 'tree-techniques': 'subtrees', 'offline-methods': 'offline-queries' },
  tags: ['trie', 'string matching', 'fenwick tree', 'offline queries', 'depth-first search'],
  topics: ['tries', 'kmp', 'fenwick-trees'],
  about: 'Beads are put on a string and taken off again, and now and then a photo is taken. How often does one photo occur inside another?',

  task: [
    'Somebody tries out patterns on a string with a knot at its left end. The `moves` are written as a text: a small letter puts a bead of this colour on the right end, `-` takes the last bead off, and `*` takes a photo of the string as it is. The beads stay where they are then.',
    'The photos are numbered from 0. Each question `[small, large]` names two of them. Return for every question how often the whole string of photo `small` occurs in the string of photo `large`, read from the knot. The places may overlap.',
  ],
  call: {
    name: 'countInPhotos',
    takes: {
      moves: { type: 'string', label: 'Moves', least: 2, upTo: 100000, most: 13, letters: 'a-z*-', lettersSay: 'only small letters, - to take a bead off and * for a photo' },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 99998, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'int[]',
    valid({ moves, questions }) {
      let beads = 0, shots = 0
      for (const move of moves) {
        if (move !== '-' && move !== '*') { beads++; continue }
        if (!beads) return `Moves: there is no bead on the string when ${move === '-' ? 'one is taken off' : 'a photo is taken'}.`
        if (move === '-') beads--
        else shots++
      }
      if (!shots) return 'Moves: at least one photo has to be taken, with *.'
      if (questions.some((q) => q.length !== 2)) return 'Questions: each needs the numbers of two photos, such as [0, 1].'
      if (questions.some((q) => Math.max(...q) >= shots)) return `Questions: the last photo is number ${shots - 1}.`
    },
  },
  examples: [
    { in: { moves: 'la*la*----al*', questions: [[2, 1], [0, 1], [1, 0]] }, out: [1, 2, 0], why: 'The photos show “la”, “lala” and “al”. “al” occurs once in “lala”, in the middle, and “la” twice. “lala” is longer than “la”.' },
    { in: { moves: 'bb*b*', questions: [[0, 1], [0, 0]] }, out: [2, 1], why: '“bb” occurs twice in “bbb”, because the places may overlap. Each string occurs once in itself.' },
    { in: { moves: 'ok*-*', questions: [[1, 0], [0, 1], [1, 0]] }, out: [1, 0, 1], why: 'After the k is taken off, the second photo shows only “o”. The same question may come twice.' },
  ],
  limits: [
    { is: '2 to 100,000 moves', so: 'With 50,000 beads on the string and then 50,000 photos, all photos together have 2.5 billion beads. They cannot be written out.' },
    { is: '1 to 100,000 questions', so: 'Going along the string of a photo for each question can take 100,000 · 100,000 steps.' },
  ],
  hints: [
    'All strings grow from the same knot, and most of them share their beginning. In what can you keep them all, with one new dot for each bead at most?',
    'Photo `small` ends at a bead of photo `large` if it is an ending of the string up to that bead. For which dots is a given string an ending, and how do they hang together if each dot points to its longest ending?',
    'In the tree of these links, all strings that end with `small` are one branch. Switch on a lamp for each bead on the string now. What does a question ask for, and at which moment can it be answered without going along the string?',
  ],
  asks: {
    views: { string: { type: 'row', label: 'string', index: false }, photos: { type: 'map', label: 'photos' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps() {
      const all = ['la', 'lala', 'al'], answer = [1, 2, 0]
      const draw = (say, beads, shots, tone = {}, done = 0, photo = {}) => ({ say, string: { cells: beads ? [...beads] : [''], tone }, photos: { pairs: all.slice(0, shots).map((x, i) => [i, x]), tone: photo }, answer: { cells: answer.map((x, i) => (i < done ? x : '')), tone: done ? { now: [done - 1] } : {} } })
      yield draw('The string is empty. At its left end is a knot.', '', 0)
      yield draw('l and a are put on, and the first photo is taken. It is number 0.', 'la', 1, { good: [0, 1] }, 0, { good: [0] })
      yield draw('Two more beads and another photo. It shows “lala”.', 'lala', 2, { kept: [0, 1], good: [2, 3] }, 0, { good: [1] })
      yield draw('All four beads come off, a and l go on. Photo 2 shows “al”.', 'al', 3, { good: [0, 1] }, 0, { good: [2] })
      yield draw('How often does photo 2 occur in photo 1? “al” occurs once, in the middle.', 'lala', 3, { good: [1, 2] }, 1, { now: [2], pair: [1] })
      yield draw('Photo 0 in photo 1: “la” begins at the first and at the third bead, so twice.', 'lala', 3, { good: [0, 1], pair: [2, 3] }, 2, { now: [0], pair: [1] })
      yield draw('Photo 1 in photo 0: “lala” does not fit into “la”. Asked for are the three numbers.', 'la', 3, {}, 3, { now: [1], pair: [0] })
    },
  },
  hidden: [
    { name: 'One bead, one photo', in: { moves: 'g*', questions: [[0, 0]] }, breaks: 'Code that leaves out a string when it is compared with itself. It occurs once.' },
    { name: 'The photo stays on the string', in: { moves: 'r*o*', questions: [[0, 1]] }, breaks: 'Starting a new string after each photo. The second one shows “ro”, so “r” is in it.', catches: ['Begins a new string after each photo'] },
    { name: 'Beads that are off again', in: { moves: 'ss--st*-*', questions: [[1, 0], [0, 0]] }, breaks: 'Counting beads that were taken off. Two beads s hung there before, but photo 0 shows “st” with one of them.', catches: ['Leaves the lamps on when beads are taken off'] },
    { name: 'Two photos of the same string', in: { moves: 'dudu*--*du*', questions: [[1, 0], [1, 2], [0, 2], [2, 0]] }, breaks: 'Keeping only one question for each photo or each string. Photos 0 and 2 show the same, and two questions are about photo 2.', catches: ['Keeps one question for each large photo'] },
    { name: 'Only in the middle', in: { moves: 'inn*---pinns*', questions: [[0, 1]] }, breaks: 'Looking only at the beginning or only at the end of the large string. “inn” lies in the middle of “pinns”.', catches: ['Counts in the tree of beads', 'Looks only at the end of the large string'] },
    { name: 'Places that overlap', in: { moves: 'ene*ne*', questions: [[0, 1]] }, breaks: 'Going on behind an occurrence. The second “ene” begins with the last bead of the first one.', catches: ['Does not let the places overlap'] },
    { name: 'The small one comes later', in: { moves: 'momo*---*o*', questions: [[1, 0], [2, 0], [0, 2]] }, breaks: 'Answering when the small photo is taken, or mixing up the two numbers of a question.', catches: ['Mixes up the two photos of a question'] },
    { name: '300 moves with two colours', size: 300, make: (r, n) => { const moves = someMoves(r, n, 'ab', 45, 25); return { moves, questions: someQuestions(r, moves, n) } }, breaks: 'Links that lead to the wrong dot. With two colours, short strings occur everywhere in the long ones.', catches: ['Leaves the lamps on when beads are taken off', 'Keeps one question for each large photo', 'Looks only at the end of the large string'] },
    { name: 'Largest size, many short strings', size: 100000, make: (r, n) => { const long = Math.min(12, (n - 2) >> 1), one = 2 * long + 2, moves = range(0, Math.max(1, Math.floor(n / one))).map(() => { const cut = r.int(1, long); return `${r.word(cut, 'ab')}*${long > cut ? r.word(long - cut, 'ab') : ''}*${'-'.repeat(long)}` }).join(''); return { moves, questions: someQuestions(r, moves, n) } }, breaks: 'Looking in the tree of beads. Nearly 4,000 strings begin anew at the knot, and a short one occurs in most of them somewhere.', catches: ['Counts in the tree of beads'] },
    { name: 'Largest size, one long string', size: 100000, make: oneLong, want: ({ moves, questions }) => { const beads = moves.replaceAll('*', '').length; return questions.map(([small]) => ((beads - small - 1) >> 1) + 1) }, breaks: 'Going along the large string for each question. It has 99,993 beads, and all 100,000 questions are about it.', catches: ['write-out-and-compare', 'along-the-large-string'] },
    { name: 'Largest size, one colour', size: 100000, make: (r, n) => { const shots = Math.max(1, n >> 3), moves = 'a'.repeat(n - 2 * shots) + '*-'.repeat(shots); return { moves, questions: someQuestions(r, moves, n) } }, want: ({ moves, questions }) => { const beads = moves.indexOf('*'); return questions.map(([small, large]) => Math.max(0, small - large + 1)).map((x) => Math.min(x, beads)) }, breaks: 'Keeping a copy of the string for every photo. There are 12,500 photos with more than 62,000 beads each.', catches: ['write-out-and-compare', 'along-the-large-string'] },
    { name: 'Largest size, moves by chance', size: 100000, make: (r, n) => { const moves = someMoves(r, n, 'abc', 34, 35); return { moves, questions: someQuestions(r, moves, n) } }, breaks: 'Answers that get lost or land in the wrong place. There are about 30,000 photos, and most of them are asked for several times.', catches: ['Keeps one question for each large photo', 'Leaves the lamps on when beads are taken off'] },
    { name: 'Largest size, nothing but photos', size: 100000, make: (r, n) => ({ moves: `g${'*'.repeat(n - 1)}`, questions: range(0, n).map((i) => [i % (n - 1), n - 2 - (i % (n - 1))]) }), want: ({ questions }) => questions.map(() => 1), breaks: 'Keeping one photo number for each dot. All 99,999 photos show the same single bead.' },
  ],
  random(r, n = r.int(2, 13)) {
    const moves = n > 20 ? someMoves(r, n, 'ab', 50, 20) : someMoves(r, n, r.pick(['a', 'ab', 'ab', 'abc']), 60, 15)
    return { moves, questions: someQuestions(r, moves, n > 20 ? n : r.int(1, 4)) }
  },
  worst: (n) => ({ moves: `a*${'a'.repeat(Math.max(1, n - 3))}*`, questions: Array.from({ length: n }, () => [0, 1]) }),

  approaches: [
    {
      id: 'write-out-and-compare',
      name: 'Write every photo out and compare',
      time: 'O(q · n²)', space: 'O(n²)',
      growth: false,
      cost: 'With n moves and q questions. The copies of up to n / 2 photos take up to n² / 4 letters. For each question the small string is laid on every place of the large one, and each time up to all its beads are compared.',
      idea: [
        'Do the moves one after the other on a list of beads. At each `*` copy the string as it is.',
        'For each question lay the small string on every place of the large one and count where all beads agree.',
      ],
      right: 'The copy made at a photo is exactly the string that hung there. Every place where the small string could begin is tried, also those that overlap, so each occurrence is counted once.',
      use: 'For a few hundred moves, and to check the quicker ways.',
      views: { moves: { type: 'row', label: 'moves', index: false }, photos: { type: 'map', label: 'photos' }, string: { type: 'row', label: 'large string', index: false }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ moves, questions }) {
        const photos = [], answer = questions.map(() => null), steps = cellsOf(moves)
        let beads = ''
        const shown = (tone = {}) => ({ pairs: photos.map((x, i) => [i, x]), tone })
        yield { at: 'begin', say: 'The string and the album are empty.', vars: {}, moves: { cells: steps }, photos: shown(), string: { cells: [''] }, answer: { cells: blanks(answer) } }
        for (const [i, { kind, from, to }] of parts(moves).entries()) {
          const now = moves.slice(from, to + 1)
          if (kind === 'on') beads += now
          else if (kind === 'off') beads = beads.slice(0, beads.length - now.length)
          else photos.push(beads)
          const say = kind === 'on' ? `${list([...now])} ${now.length === 1 ? 'goes' : 'go'} on. The string is ${quote(beads)}.` : kind === 'off' ? `${many(now.length, 'bead comes', 'beads come')} off. ${beads ? `${quote(beads)} is left.` : 'The string is empty again.'}`.replace(/^./, (x) => x.toUpperCase()) : `Photo ${photos.length - 1} is a copy of ${quote(beads)}.`
          yield { at: kind, say, vars: {}, moves: { cells: steps, tone: { now: [i], kept: range(0, i) } }, photos: shown(kind === 'photo' ? { good: [photos.length - 1] } : {}) }
        }
        for (const [q, [a, b]] of questions.entries()) {
          const small = photos[a], large = photos[b], found = range(0, large.length).filter((i) => large.startsWith(small, i))
          answer[q] = found.length
          yield { at: 'compare', say: `[${a}, ${b}]: ${quote(small)} ${times(found.length)} in ${quote(large)}.`, vars: {}, moves: { cells: steps, tone: {} }, photos: shown({ now: [a], ...(a === b ? {} : { pair: [b] }) }), string: { cells: large, tone: { good: [...new Set(found.flatMap((i) => range(i, i + small.length)))] } }, answer: { cells: blanks(answer), tone: { now: [q] } } }
        }
        yield { at: 'end', say: `All ${questions.length === 1 ? 'is' : 'questions are'} answered.`, vars: {}, photos: shown(), string: { cells: [''], tone: {} }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def count_in_photos(moves, questions):
    beads, photos = [], []                                #@ begin
    for move in moves:
        if move == '*':
            photos.append(''.join(beads))                 #@ photo
        elif move == '-':
            beads.pop()                                   #@ off
        else:
            beads.append(move)                            #@ on

    def count(small, large):                              #@ compare
        return sum(large.startswith(small, place) for place in range(len(large)))  #@ compare

    return [count(photos[a], photos[b]) for a, b in questions]  #@ compare end
`,
        js: `
function countInPhotos(moves, questions) {
  const beads = [], photos = [];                          //@ begin
  for (const move of moves) {
    if (move === '*') photos.push(beads.join(''));        //@ photo
    else if (move === '-') beads.pop();                   //@ off
    else beads.push(move);                                //@ on
  }
  return questions.map(([a, b]) => {                      //@ compare end
    const small = photos[a], large = photos[b];           //@ compare
    let count = 0;                                        //@ compare
    for (let place = 0; place < large.length; place++) {  //@ compare
      if (large.startsWith(small, place)) count++;        //@ compare
    }
    return count;                                         //@ compare
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] countInPhotos(String moves, int[][] questions) {
    StringBuilder beads = new StringBuilder();            //@ begin
    List<String> photos = new ArrayList<>();              //@ begin
    for (char move : moves.toCharArray()) {
      if (move == '*') photos.add(beads.toString());      //@ photo
      else if (move == '-') beads.setLength(beads.length() - 1);  //@ off
      else beads.append(move);                            //@ on
    }
    int[] answer = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      String small = photos.get(questions[q][0]), large = photos.get(questions[q][1]);  //@ compare
      for (int place = 0; place < large.length(); place++) {  //@ compare
        if (large.startsWith(small, place)) answer[q]++;  //@ compare
      }
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countInPhotos(const string& moves, const vector<vector<int>>& questions) {
  string beads;                                           //@ begin
  vector<string> photos;                                  //@ begin
  for (char move : moves) {
    if (move == '*') photos.push_back(beads);             //@ photo
    else if (move == '-') beads.pop_back();               //@ off
    else beads += move;                                   //@ on
  }
  vector<int> answer;
  for (const auto& q : questions) {
    const string &small = photos[q[0]], &large = photos[q[1]];  //@ compare
    int count = 0;                                        //@ compare
    for (size_t place = 0; place < large.size(); place++) {  //@ compare
      if (large.compare(place, small.size(), small) == 0) count++;  //@ compare
    }
    answer.push_back(count);                              //@ compare
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'along-the-large-string',
      name: 'Two trees, and along the large string',
      time: 'O(26 · n + q · n)', space: 'O(26 · n)',
      growth: false,
      cost: 'With n moves and q questions. Both trees take 26 steps for each dot, once. A question then goes along all beads of the large string, which can be nearly n.',
      idea: [
        'Put all strings that ever hung there into one tree. Each bead makes at most one new dot, and a photo is just a dot: the way from the knot to it spells the string.',
        'For each dot look for its link: the longest ending of its string, shorter than the whole, that is a dot too. Level by level this takes one look for each bead: the link of the dot above and its way for the same colour.',
        'The links are a second tree on the same dots. A string ends with “la” exactly if its dot lies in the branch below “la” there. Number the dots so that every branch is a stretch of numbers, and one comparison tells it.',
        'For a question go from the large photo back to the knot, and count the dots in the branch of the small one.',
      ],
      right: 'Each bead of the large string ends at most one occurrence of the small one, and it does so if the string up to this bead ends with the small one. The endings of a string that are dots are exactly those on its way along the links. So the small one is among them if and only if this bead lies in its branch.',
      use: 'When the strings are short or there are few questions. It answers at once, so the questions need not be known before.',
      views: { beads: { type: 'tree', label: 'tree of beads' }, links: { type: 'tree', label: 'tree of links' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ moves, questions }) {
        const a = album(moves), n = a.text.length, answer = questions.map(() => null), cells = a.letter.map((c, v) => (v ? c + v : c))
        const beads = (tone = {}) => ({ cells, kids: a.kids, root: 0, tone }), links = (tone = {}) => ({ cells, kids: a.below, root: 0, tone })
        yield { at: 'tree', say: `All strings in one tree. ${a.shots.length > 1 ? 'The photos are' : 'The photo is'} ${list(a.shots.map((v) => cells[v]))}: the way there spells ${a.shots.length > 1 ? 'the string' : quote(a.text[a.shots[0]])}.`, vars: {}, beads: beads({ good: [...new Set(a.shots)] }), links: { cells: ['•'], kids: [[]], root: 0 }, answer: { cells: blanks(answer) } }
        const deep = a.order.filter((v) => a.link[v]).at(-1)
        yield { at: 'link', say: deep ? `Each dot now hangs below its longest ending. ${quote(a.text[deep])} ends with ${quote(a.text[a.link[deep]])}, so ${cells[deep]} hangs below ${cells[a.link[deep]]}.` : 'Each dot now hangs below its longest ending. No string ends with another one, so all hang below the knot.', vars: {}, beads: beads(), links: links(deep ? { now: [deep], pair: [a.link[deep]] } : {}) }
        yield { at: 'number', say: 'The dots get numbers so that each branch of the second tree is one stretch.', vars: {}, links: links() }
        for (const [q, [s, l]] of questions.entries()) {
          const small = a.shots[s], way = wayTo(a, a.shots[l]), branch = a.branch(small), found = way.filter((v) => branch.includes(v))
          answer[q] = found.length
          yield { at: 'ask', say: `[${s}, ${l}]: along ${quote(a.text[a.shots[l]])}. ${found.length ? `${list(found.map((v) => cells[v]))} ${found.length === 1 ? 'lies' : 'lie'}` : 'No dot lies'} in the branch of ${cells[small]}, so ${quote(a.text[small])} ${times(found.length)}.`, vars: { dot: small }, beads: beads({ good: found, now: way.filter((v) => !found.includes(v)) }), links: links({ good: found, pair: branch.filter((v) => !found.includes(v)) }), answer: { cells: blanks(answer), tone: { now: [q] } } }
        }
        yield { at: 'end', say: `${questions.length === 1 ? 'The question is' : 'All questions are'} answered, with ${n - 1 === 1 ? 'one dot' : `${n - 1} dots`} besides the knot.`, vars: {}, beads: beads(), links: links(), answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def count_in_photos(moves, questions):
    kids, parent, shots, dot = [{}], [0], [], 0           #@ tree
    for move in moves:                                    #@ tree
        if move == '*':
            shots.append(dot)
        elif move == '-':
            dot = parent[dot]
        else:
            if move not in kids[dot]:
                kids[dot][move] = len(kids)
                kids.append({})
                parent.append(dot)
            dot = kids[dot][move]
    n = len(kids)
    link, order, ways = [0] * n, [0], [[0] * 26] * n      #@ link
    for dot in order:                                     #@ link
        row = ways[link[dot]][:]                          #@ link
        for move, kid in kids[dot].items():               #@ link
            link[kid] = row[ord(move) - 97]               #@ link
            row[ord(move) - 97] = kid                     #@ link
            order.append(kid)                             #@ link
        ways[dot] = row                                   #@ link
    size, first, free = [1] * n, [0] * n, [1] * n         #@ number
    for dot in reversed(order[1:]):                       #@ number
        size[link[dot]] += size[dot]                      #@ number
    for dot in order[1:]:                                 #@ number
        first[dot] = free[link[dot]]                      #@ number
        free[link[dot]] += size[dot]                      #@ number
        free[dot] = first[dot] + 1                        #@ number
    answer = []
    for small, large in questions:
        dot, bead, count = shots[small], shots[large], 0  #@ ask
        low, high = first[dot], first[dot] + size[dot]    #@ ask
        while bead:                                       #@ ask
            if low <= first[bead] < high:                 #@ ask
                count += 1
            bead = parent[bead]                           #@ ask
        answer.append(count)                              #@ ask
    return answer                                         #@ end
`,
        js: `
function countInPhotos(moves, questions) {
  const most = moves.length + 1, ways = new Int32Array(26 * most);  //@ tree
  const parent = new Int32Array(most), shots = [];        //@ tree
  let n = 1, now = 0;                                     //@ tree
  for (const move of moves) {                             //@ tree
    if (move === '*') shots.push(now);
    else if (move === '-') now = parent[now];
    else {
      const way = 26 * now + move.charCodeAt(0) - 97;
      if (!ways[way]) {
        parent[n] = now;
        ways[way] = n++;
      }
      now = ways[way];
    }
  }
  const link = new Int32Array(n), order = [0];            //@ link
  for (const dot of order) {                              //@ link
    for (let c = 0; c < 26; c++) {                        //@ link
      const kid = ways[26 * dot + c], known = dot ? ways[26 * link[dot] + c] : 0;  //@ link
      if (kid) {                                          //@ link
        link[kid] = known;                                //@ link
        order.push(kid);                                  //@ link
      } else ways[26 * dot + c] = known;                  //@ link
    }
  }
  const size = new Int32Array(n).fill(1), first = new Int32Array(n);  //@ number
  const free = new Int32Array(n).fill(1);                 //@ number
  for (let i = n - 1; i; i--) size[link[order[i]]] += size[order[i]];  //@ number
  for (let i = 1; i < n; i++) {                           //@ number
    const dot = order[i];                                 //@ number
    first[dot] = free[link[dot]];                         //@ number
    free[link[dot]] += size[dot];                         //@ number
    free[dot] = first[dot] + 1;                           //@ number
  }
  return questions.map(([small, large]) => {              //@ end
    const dot = shots[small], low = first[dot], high = low + size[dot];  //@ ask
    let count = 0;                                        //@ ask
    for (let bead = shots[large]; bead; bead = parent[bead]) {  //@ ask
      if (first[bead] >= low && first[bead] < high) count++;  //@ ask
    }
    return count;                                         //@ ask
  });
}
`,
        java: `
class Solution {
  static int[] countInPhotos(String moves, int[][] questions) {
    int most = moves.length() + 1, n = 1, now = 0, taken = 0;  //@ tree
    int[] ways = new int[26 * most], parent = new int[most], shots = new int[most];  //@ tree
    for (char move : moves.toCharArray()) {               //@ tree
      if (move == '*') shots[taken++] = now;
      else if (move == '-') now = parent[now];
      else {
        int way = 26 * now + move - 'a';
        if (ways[way] == 0) {
          parent[n] = now;
          ways[way] = n++;
        }
        now = ways[way];
      }
    }
    int[] link = new int[n], order = new int[n];          //@ link
    for (int i = 0, end = 1; i < n; i++) {                //@ link
      int dot = order[i];                                 //@ link
      for (int c = 0; c < 26; c++) {                      //@ link
        int kid = ways[26 * dot + c], known = dot > 0 ? ways[26 * link[dot] + c] : 0;  //@ link
        if (kid > 0) {                                    //@ link
          link[kid] = known;                              //@ link
          order[end++] = kid;                             //@ link
        } else ways[26 * dot + c] = known;                //@ link
      }
    }
    int[] size = new int[n], first = new int[n], free = new int[n];  //@ number
    free[0] = 1;                                          //@ number
    for (int i = n - 1; i > 0; i--) size[link[order[i]]] += ++size[order[i]];  //@ number
    for (int i = 1; i < n; i++) {                         //@ number
      int dot = order[i];                                 //@ number
      first[dot] = free[link[dot]];                       //@ number
      free[link[dot]] += size[dot];                       //@ number
      free[dot] = first[dot] + 1;                         //@ number
    }
    int[] answer = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int dot = shots[questions[q][0]], low = first[dot], high = low + size[dot];  //@ ask
      for (int bead = shots[questions[q][1]]; bead > 0; bead = parent[bead]) {  //@ ask
        if (first[bead] >= low && first[bead] < high) answer[q]++;  //@ ask
      }
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<int> countInPhotos(const string& moves, const vector<vector<int>>& questions) {
  vector<array<int, 26>> ways(1, array<int, 26>{});       //@ tree
  vector<int> parent(1, 0), shots;                        //@ tree
  int now = 0;                                            //@ tree
  for (char move : moves) {                               //@ tree
    if (move == '*') shots.push_back(now);
    else if (move == '-') now = parent[now];
    else {
      if (!ways[now][move - 'a']) {
        ways[now][move - 'a'] = ways.size();
        ways.push_back(array<int, 26>{});
        parent.push_back(now);
      }
      now = ways[now][move - 'a'];
    }
  }
  const int n = ways.size();                              //@ link
  vector<int> link(n), order(1, 0);                       //@ link
  for (int i = 0; i < n; i++) {                           //@ link
    const int dot = order[i];                             //@ link
    for (int c = 0; c < 26; c++) {                        //@ link
      int &kid = ways[dot][c], known = dot ? ways[link[dot]][c] : 0;  //@ link
      if (kid) {                                          //@ link
        link[kid] = known;                                //@ link
        order.push_back(kid);                             //@ link
      } else kid = known;                                 //@ link
    }
  }
  vector<int> size(n, 1), first(n), free(n, 1);           //@ number
  for (int i = n - 1; i; i--) size[link[order[i]]] += size[order[i]];  //@ number
  for (int i = 1; i < n; i++) {                           //@ number
    const int dot = order[i];                             //@ number
    first[dot] = free[link[dot]];                         //@ number
    free[link[dot]] += size[dot];                         //@ number
    free[dot] = first[dot] + 1;                           //@ number
  }
  vector<int> answer;
  for (const auto& q : questions) {
    const int dot = shots[q[0]], low = first[dot], high = low + size[dot];  //@ ask
    int count = 0;                                        //@ ask
    for (int bead = shots[q[1]]; bead; bead = parent[bead]) {  //@ ask
      if (first[bead] >= low && first[bead] < high) count++;  //@ ask
    }
    answer.push_back(count);                              //@ ask
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'lamps-while-the-moves-run-again',
      name: 'Lamps while the moves run a second time',
      time: 'O(26 · n + (n + q) · log n)', space: 'O(26 · n + q)',
      growth: false,
      cost: 'With n moves and q questions. Both trees take 26 steps for each dot. In the second run each move switches one lamp, and each question counts a stretch of lamps with two sums. Switch and sum take log n steps in a Fenwick tree.',
      idea: [
        'Build both trees as before: the strings as a tree of beads, and the links as a second tree in which every branch is a stretch of numbers.',
        'Then do all moves once more. Whenever a bead goes on, switch on the lamp of its dot, and when it comes off, switch it off. So exactly the dots of the string that hangs there now are lit.',
        'At the moment of photo `large` the lamps are right for every question about it. The answer is the number of lamps in the branch of `small`, which is a stretch of numbers.',
        'A Fenwick tree over these numbers switches a lamp and counts a stretch in log n steps each. Sort the questions by their large photo before, so that they are at hand.',
      ],
      right: 'At every moment the lit dots are the beginnings of the string that hangs there, each once, because a bead switches its own lamp on and off. So at photo `large` the lamps in the branch of `small` are the beads at which `small` ends, and that is the number asked for. Each question is answered at the one moment when this holds.',
      use: 'When all questions are known before. The same plan helps wherever many questions ask about ways in one tree and branches in another.',
      views: { moves: { type: 'row', label: 'moves, second run', index: false }, beads: { type: 'tree', label: 'tree of beads, with lamps' }, links: { type: 'tree', label: 'tree of links, with the same lamps' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ moves, questions }) {
        const a = album(moves), answer = questions.map(() => null), cells = a.letter.map((c, v) => (v ? c + v : c)), steps = cellsOf(moves)
        const beads = (tone = {}) => ({ cells, kids: a.kids, root: 0, tone }), links = (tone = {}) => ({ cells, kids: a.below, root: 0, tone })
        yield { at: 'tree', say: `The first run puts all strings into one tree. The ${a.shots.length > 1 ? 'photos are' : 'photo is'} ${list(a.shots.map((v) => cells[v]))}.`, vars: {}, moves: { cells: steps }, beads: beads({ good: [...new Set(a.shots)] }), links: { cells: ['•'], kids: [[]], root: 0 }, answer: { cells: blanks(answer) } }
        yield { at: ['link', 'number'], say: 'Each dot hangs below its longest ending in the second tree, and every branch there gets a stretch of numbers.', vars: {}, beads: beads(), links: links() }
        yield { at: 'sort', say: `Each question is laid at its large photo. All lamps are off when the second run begins.`, vars: {}, moves: { cells: steps, tone: {} } }
        let dot = 0, shot = 0
        for (const [i, { kind, from, to }] of parts(moves).entries()) {
          const row = { cells: steps, tone: { now: [i], kept: range(0, i) } }
          if (kind !== 'photo') {
            const before = wayTo(a, dot)
            for (const move of moves.slice(from, to + 1)) dot = kind === 'off' ? a.parent[dot] : a.kids[dot].find((k) => a.letter[k] === move)
            const way = wayTo(a, dot), changed = kind === 'on' ? way.slice(before.length) : before.slice(way.length)
            const tone = kind === 'on' ? { good: changed, now: before } : { gone: changed, now: way }
            yield { at: kind, say: `${kind === 'on' ? 'The string becomes' : way.length ? 'The string goes back to' : 'All beads come off.'}${way.length ? ` ${quote(a.text[dot])}.` : ''} ${changed.length === 1 ? 'Lamp' : 'Lamps'} ${list(changed.map((v) => cells[v]))} ${kind === 'on' ? 'on' : 'off'}.`, vars: { shot }, moves: row, beads: beads(tone), links: links(tone) }
            continue
          }
          const way = wayTo(a, dot), here = questions.flatMap(([, l], q) => (l === shot ? [q] : []))
          if (!here.length) yield { at: 'photo', say: `Photo ${shot}. No question has it as its large photo.`, vars: { shot }, moves: row, beads: beads({ now: way }), links: links({ now: way }) }
          for (const q of here) {
            const small = a.shots[questions[q][0]], branch = a.branch(small), lit = way.filter((v) => branch.includes(v))
            answer[q] = lit.length
            yield { at: 'photo', say: `Photo ${shot}, question [${questions[q].join(', ')}]: the branch of ${cells[small]} is ${list(branch.map((v) => cells[v]))}. ${lit.length ? `Lit ${lit.length === 1 ? 'is' : 'are'} ${list(lit.map((v) => cells[v]))}` : 'No lamp is lit there'}, so the answer is ${lit.length}.`, vars: { shot }, moves: row, beads: beads({ good: lit, now: way.filter((v) => !lit.includes(v)) }), links: links({ good: lit, now: way.filter((v) => !lit.includes(v)), pair: branch.filter((v) => !lit.includes(v)) }), answer: { cells: blanks(answer), tone: { now: [q] } } }
          }
          shot++
        }
        yield { at: 'end', say: `The second run is over, and ${questions.length === 1 ? 'the question is' : 'all questions are'} answered.`, vars: { shot }, moves: { cells: steps, tone: {} }, beads: beads({ now: wayTo(a, dot) }), links: links({ now: wayTo(a, dot) }), answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def count_in_photos(moves, questions):
    kids, parent, shots, dot = [{}], [0], [], 0           #@ tree
    for move in moves:                                    #@ tree
        if move == '*':
            shots.append(dot)
        elif move == '-':
            dot = parent[dot]
        else:
            if move not in kids[dot]:
                kids[dot][move] = len(kids)
                kids.append({})
                parent.append(dot)
            dot = kids[dot][move]
    n = len(kids)
    link, order, ways = [0] * n, [0], [[0] * 26] * n      #@ link
    for dot in order:                                     #@ link
        row = ways[link[dot]][:]                          #@ link
        for move, kid in kids[dot].items():               #@ link
            link[kid] = row[ord(move) - 97]               #@ link
            row[ord(move) - 97] = kid                     #@ link
            order.append(kid)                             #@ link
        ways[dot] = row                                   #@ link
    size, first, free = [1] * n, [0] * n, [1] * n         #@ number
    for dot in reversed(order[1:]):                       #@ number
        size[link[dot]] += size[dot]                      #@ number
    for dot in order[1:]:                                 #@ number
        first[dot] = free[link[dot]]                      #@ number
        free[link[dot]] += size[dot]                      #@ number
        free[dot] = first[dot] + 1                        #@ number

    asked = [[] for _ in shots]                           #@ sort
    for q, (small, large) in enumerate(questions):        #@ sort
        asked[large].append((q, shots[small]))            #@ sort
    lamps, answer = [0] * (n + 1), [0] * len(questions)   #@ sort

    def switch(dot, by):
        place = first[dot] + 1
        while place <= n:
            lamps[place] += by
            place += place & -place

    def lit(end):
        count = 0
        while end:
            count += lamps[end]
            end &= end - 1
        return count

    dot = shot = 0                                        #@ sort
    for move in moves:
        if move == '*':
            for q, small in asked[shot]:                  #@ photo
                answer[q] = lit(first[small] + size[small]) - lit(first[small])  #@ photo
            shot += 1                                     #@ photo
        elif move == '-':
            switch(dot, -1)                               #@ off
            dot = parent[dot]                             #@ off
        else:
            dot = kids[dot][move]                         #@ on
            switch(dot, 1)                                #@ on
    return answer                                         #@ end
`,
        js: `
function countInPhotos(moves, questions) {
  const most = moves.length + 1, ways = new Int32Array(26 * most);  //@ tree
  const parent = new Int32Array(most), shots = [];        //@ tree
  let n = 1, now = 0, shot = 0;                           //@ tree
  for (const move of moves) {                             //@ tree
    if (move === '*') shots.push(now);
    else if (move === '-') now = parent[now];
    else {
      const way = 26 * now + move.charCodeAt(0) - 97;
      if (!ways[way]) {
        parent[n] = now;
        ways[way] = n++;
      }
      now = ways[way];
    }
  }
  const link = new Int32Array(n), order = [0];            //@ link
  for (const dot of order) {                              //@ link
    for (let c = 0; c < 26; c++) {                        //@ link
      const kid = ways[26 * dot + c], known = dot ? ways[26 * link[dot] + c] : 0;  //@ link
      if (kid) {                                          //@ link
        link[kid] = known;                                //@ link
        order.push(kid);                                  //@ link
      } else ways[26 * dot + c] = known;                  //@ link
    }
  }
  const size = new Int32Array(n).fill(1), first = new Int32Array(n);  //@ number
  const free = new Int32Array(n).fill(1);                 //@ number
  for (let i = n - 1; i; i--) size[link[order[i]]] += size[order[i]];  //@ number
  for (let i = 1; i < n; i++) {                           //@ number
    const dot = order[i];                                 //@ number
    first[dot] = free[link[dot]];                         //@ number
    free[link[dot]] += size[dot];                         //@ number
    free[dot] = first[dot] + 1;                           //@ number
  }
  const asked = shots.map(() => []);                      //@ sort
  questions.forEach(([small, large], q) => asked[large].push([q, shots[small]]));  //@ sort
  const lamps = new Int32Array(n + 1), answer = Array(questions.length).fill(0);  //@ sort
  const turn = (dot, by) => {
    for (let p = first[dot] + 1; p <= n; p += p & -p) lamps[p] += by;
  };
  const lit = (end) => {
    let count = 0;
    for (; end; end &= end - 1) count += lamps[end];
    return count;
  };
  now = 0;                                                //@ sort
  for (const move of moves) {
    if (move === '*') {
      for (const [q, dot] of asked[shot]) {               //@ photo
        answer[q] = lit(first[dot] + size[dot]) - lit(first[dot]);  //@ photo
      }
      shot++;                                             //@ photo
    } else if (move === '-') {
      turn(now, -1);                                      //@ off
      now = parent[now];                                  //@ off
    } else {
      now = ways[26 * now + move.charCodeAt(0) - 97];     //@ on
      turn(now, 1);                                       //@ on
    }
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static void turn(int[] lamps, int place, int by) {
    for (place++; place < lamps.length; place += place & -place) lamps[place] += by;
  }

  static int lit(int[] lamps, int end) {
    int count = 0;
    for (; end > 0; end &= end - 1) count += lamps[end];
    return count;
  }

  static int[] countInPhotos(String moves, int[][] questions) {
    int most = moves.length() + 1, n = 1, now = 0, taken = 0;  //@ tree
    int[] ways = new int[26 * most], parent = new int[most], shots = new int[most];  //@ tree
    for (char move : moves.toCharArray()) {               //@ tree
      if (move == '*') shots[taken++] = now;
      else if (move == '-') now = parent[now];
      else {
        int way = 26 * now + move - 'a';
        if (ways[way] == 0) {
          parent[n] = now;
          ways[way] = n++;
        }
        now = ways[way];
      }
    }
    int[] link = new int[n], order = new int[n];          //@ link
    for (int i = 0, end = 1; i < n; i++) {                //@ link
      int dot = order[i];                                 //@ link
      for (int c = 0; c < 26; c++) {                      //@ link
        int kid = ways[26 * dot + c], known = dot > 0 ? ways[26 * link[dot] + c] : 0;  //@ link
        if (kid > 0) {                                    //@ link
          link[kid] = known;                              //@ link
          order[end++] = kid;                             //@ link
        } else ways[26 * dot + c] = known;                //@ link
      }
    }
    int[] size = new int[n], first = new int[n], free = new int[n];  //@ number
    free[0] = 1;                                          //@ number
    for (int i = n - 1; i > 0; i--) size[link[order[i]]] += ++size[order[i]];  //@ number
    for (int i = 1; i < n; i++) {                         //@ number
      int dot = order[i];                                 //@ number
      first[dot] = free[link[dot]];                       //@ number
      free[link[dot]] += size[dot];                       //@ number
      free[dot] = first[dot] + 1;                         //@ number
    }
    int q = questions.length, shot = 0;                   //@ sort
    int[] head = new int[taken], next = new int[q];       //@ sort
    int[] lamps = new int[n + 1], answer = new int[q];    //@ sort
    for (int i = 0; i < q; i++) {                         //@ sort
      next[i] = head[questions[i][1]];                    //@ sort
      head[questions[i][1]] = i + 1;                      //@ sort
    }
    now = 0;                                              //@ sort
    for (char move : moves.toCharArray()) {
      if (move == '*') {
        for (int i = head[shot++]; i > 0; i = next[i - 1]) {  //@ photo
          int dot = shots[questions[i - 1][0]];           //@ photo
          answer[i - 1] = lit(lamps, first[dot] + size[dot]) - lit(lamps, first[dot]);  //@ photo
        }
      } else if (move == '-') {
        turn(lamps, first[now], -1);                      //@ off
        now = parent[now];                                //@ off
      } else {
        now = ways[26 * now + move - 'a'];                //@ on
        turn(lamps, first[now], 1);                       //@ on
      }
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<int> countInPhotos(const string& moves, const vector<vector<int>>& questions) {
  vector<array<int, 26>> ways(1, array<int, 26>{});       //@ tree
  vector<int> parent(1, 0), shots;                        //@ tree
  int now = 0, shot = 0;                                  //@ tree
  for (char move : moves) {                               //@ tree
    if (move == '*') shots.push_back(now);
    else if (move == '-') now = parent[now];
    else {
      if (!ways[now][move - 'a']) {
        ways[now][move - 'a'] = ways.size();
        ways.push_back(array<int, 26>{});
        parent.push_back(now);
      }
      now = ways[now][move - 'a'];
    }
  }
  const int n = ways.size();                              //@ link
  vector<int> link(n), order(1, 0);                       //@ link
  for (int i = 0; i < n; i++) {                           //@ link
    const int dot = order[i];                             //@ link
    for (int c = 0; c < 26; c++) {                        //@ link
      int &kid = ways[dot][c], known = dot ? ways[link[dot]][c] : 0;  //@ link
      if (kid) {                                          //@ link
        link[kid] = known;                                //@ link
        order.push_back(kid);                             //@ link
      } else kid = known;                                 //@ link
    }
  }
  vector<int> size(n, 1), first(n), free(n, 1);           //@ number
  for (int i = n - 1; i; i--) size[link[order[i]]] += size[order[i]];  //@ number
  for (int i = 1; i < n; i++) {                           //@ number
    const int dot = order[i];                             //@ number
    first[dot] = free[link[dot]];                         //@ number
    free[link[dot]] += size[dot];                         //@ number
    free[dot] = first[dot] + 1;                           //@ number
  }
  vector<vector<int>> asked(shots.size());                //@ sort
  for (int q = 0; q < (int)questions.size(); q++) asked[questions[q][1]].push_back(q);  //@ sort
  vector<int> lamps(n + 1), answer(questions.size());     //@ sort
  auto turn = [&](int dot, int by) {
    for (int p = first[dot] + 1; p <= n; p += p & -p) lamps[p] += by;
  };
  auto lit = [&](int end) {
    int count = 0;
    for (; end; end &= end - 1) count += lamps[end];
    return count;
  };
  now = 0;                                                //@ sort
  for (char move : moves) {
    if (move == '*') {
      for (int q : asked[shot]) {                         //@ photo
        const int dot = shots[questions[q][0]];           //@ photo
        answer[q] = lit(first[dot] + size[dot]) - lit(first[dot]);  //@ photo
      }
      shot++;                                             //@ photo
    } else if (move == '-') {
      turn(now, -1);                                      //@ off
      now = parent[now];                                  //@ off
    } else {
      now = ways[now][move - 'a'];                        //@ on
      turn(now, 1);                                       //@ on
    }
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Begins a new string after each photo',
      js: `
function countInPhotos(moves, questions) {
  let beads = [];
  const photos = [];
  for (const move of moves) {
    if (move === '*') {
      photos.push(beads.join(''));
      beads = [];
    } else if (move === '-') beads.pop();
    else beads.push(move);
  }
  return questions.map(([a, b]) => {
    let count = 0;
    for (let i = 0; i < photos[b].length; i++) if (photos[b].startsWith(photos[a], i)) count++;
    return count;
  });
}
`,
    },
    {
      name: 'Does not let the places overlap',
      js: `
function countInPhotos(moves, questions) {
  const beads = [], photos = [];
  for (const move of moves) {
    if (move === '*') photos.push(beads.join(''));
    else if (move === '-') beads.pop();
    else beads.push(move);
  }
  return questions.map(([a, b]) => photos[b].split(photos[a]).length - 1);
}
`,
    },
    {
      name: 'Mixes up the two photos of a question',
      js: `
function countInPhotos(moves, questions) {
  const beads = [], photos = [];
  for (const move of moves) {
    if (move === '*') photos.push(beads.join(''));
    else if (move === '-') beads.pop();
    else beads.push(move);
  }
  return questions.map(([b, a]) => {
    let count = 0;
    for (let i = 0; i < photos[b].length; i++) if (photos[b].startsWith(photos[a], i)) count++;
    return count;
  });
}
`,
    },
    {
      name: 'Looks only at the end of the large string',
      js: `
function countInPhotos(moves, questions) {
  const beads = [], photos = [];
  for (const move of moves) {
    if (move === '*') photos.push(beads.join(''));
    else if (move === '-') beads.pop();
    else beads.push(move);
  }
  return questions.map(([a, b]) => (photos[b].endsWith(photos[a]) ? 1 : 0));
}
`,
    },
    {
      name: 'Leaves the lamps on when beads are taken off',
      js: `${TREES}
  const asked = shots.map(() => []);
  questions.forEach(([small, large], q) => asked[large].push([q, shots[small]]));
  for (const move of moves) {
    if (move === '*') for (const [q, small] of asked[shot++]) answer[q] = inBranch(small);
    else if (move === '-') now = parent[now];
    else {
      now = ways[now][move.charCodeAt(0) - 97];
      turn(now, 1);
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Keeps one question for each large photo',
      js: `${TREES}
  const asked = new Map(questions.map(([small, large], q) => [large, [q, shots[small]]]));
  for (const move of moves) {
    if (move === '*') {
      const one = asked.get(shot++);
      if (one) answer[one[0]] = inBranch(one[1]);
    } else if (move === '-') {
      turn(now, -1);
      now = parent[now];
    } else {
      now = ways[now][move.charCodeAt(0) - 97];
      turn(now, 1);
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Counts in the tree of beads',
      js: `
function countInPhotos(moves, questions) {
  const beads = [], photos = [];
  for (const move of moves) {
    if (move === '*') photos.push(beads.join(''));
    else if (move === '-') beads.pop();
    else beads.push(move);
  }
  return questions.map(([a, b]) => (photos[b].startsWith(photos[a]) ? photos[b].length - photos[a].length + 1 : 0));
}
`,
    },
  ],
  mistakes: [
    { title: 'Lamps that stay on', text: 'The tree of beads remembers every string that ever hung there, but a photo shows only the beads that are on it at that moment. Each bead that comes off has to take its one back from the Fenwick tree.', wrong: 'Leaves the lamps on when beads are taken off', shows: { moves: 'ss--st*-*', questions: [[1, 0]] } },
    { title: 'The branch in the wrong tree', text: 'Below a dot in the tree of beads stand the strings that begin with its string. Those that end with it stand below it in the tree of links, and only these tell where it occurs.', wrong: 'Counts in the tree of beads', shows: { moves: 'inn*---pinns*', questions: [[0, 1]] } },
    { title: 'Only one question for each photo', text: 'Many questions can name the same large photo, or even be the same twice. Keep a list for each photo and not a single place that the next question writes over.', wrong: 'Keeps one question for each large photo', shows: { moves: 'dudu*--*du*', questions: [[1, 2], [0, 2]] } },
    { title: 'Climbing up the old table for each link', text: 'For one word, the jumps of the table that never looks back are few in all. In a tree the same long way can be climbed again for each of many kids. Therefore keep for every dot where each colour leads, also where no bead hangs.' },
  ],
  questions: [
    { q: 'Why does the order of the levels matter for the links?', a: 'The link of a dot is shorter than its own string, so it stands on a level nearer to the knot. Going level by level, its row of 26 ways is complete when it is needed.' },
    { q: 'Can the questions be answered at once, when they are not known before?', a: 'Yes, with a tree of sums that keeps its old versions. Each dot of the tree of beads gets the version of its parent with one lamp more. A question then asks the version of the large photo for the branch of the small one, in log n steps.' },
    { q: 'Why is no recursion used for the numbers of the branches?', a: 'With one colour the tree of links is a chain of up to 100,000 dots, and a call for each of them breaks the stack in several languages. Sizes can be added up from the last level to the first, and the first number of each dot handed out from the first level to the last.' },
    { q: 'What if a string could occur in all photos, and the question were how many photos hold it?', a: 'Then each photo must count once, even if the string is in it several times. For each colour of photo one goes through its dots in the order of the numbers and takes away what two neighbours share, at the dot where their ways along the links meet.' },
  ],
  related: ['find-many-words-in-one-walk', 'sums-below-a-node-while-values-change', 'cross-out-forbidden-words-until-none-is-left', 'table-that-never-looks-back'],
}
