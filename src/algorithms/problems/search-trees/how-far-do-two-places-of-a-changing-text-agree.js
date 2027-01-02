const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const notesOf = (n) => `${n} ${n === 1 ? 'note' : 'notes'}`
const stepsOf = (n) => Math.min(2500, 2 * n)
const MOST = 25000, rowsOf = (n) => (n < 1000 ? 9 : MOST)
const FORM = /^(add [1-9]\d* [a-z] [1-9]\d*|(cut|turn|ask) [1-9]\d* [1-9]\d*)$/
const halfOf = (text, a, b) => [...text.slice(a, b)].reverse().join('')

// The melody after one line, written out
function after(text, line) {
  const [kind, a, b, k] = line.split(' ')
  if (kind === 'add') return text.slice(0, a - 1) + b.repeat(+k) + text.slice(a - 1)
  if (kind === 'cut') return text.slice(0, a - 1) + text.slice(+b)
  return kind === 'turn' ? text.slice(0, a - 1) + halfOf(text, a - 1, +b) + text.slice(+b) : text
}
function alike(text, a, b) {
  let k = 0
  while (Math.max(a, b) - 1 + k < text.length && text[a - 1 + k] === text[b - 1 + k]) k++
  return k
}

// Lines by chance that fit together. The length is counted along, the melody itself is not needed
function linesBy(r, length, many, { letters = 'abc', most = 3, grow = 0 } = {}) {
  return range(0, many).map((i) => {
    const kind = length && i >= grow ? r.int(1, 8) : 1
    if (kind === 1) { const at = r.int(1, length + 1), k = grow ? most : r.int(1, most); length += k; return `add ${at} ${r.pick([...letters])} ${k}` }
    let a = r.int(1, length), b = r.int(1, length)
    if (kind > 4 && !(grow && kind < 7)) return `ask ${a} ${b}`
    if (kind === 2) b = Math.min(length, a + r.int(0, 3))
    if (a > b) [a, b] = [b, a]
    if (kind === 2) { length -= b - a + 1; return `cut ${a} ${b}` }
    return `turn ${a} ${b}`
  })
}

// Each half is the other one with a and b exchanged, and so on inside. Then a few changes that leave long stretches of it alone
function opposites(n) {
  let text = 'a'
  while (text.length * 2 <= n) text += [...text].map((c) => (c === 'a' ? 'b' : 'a')).join('')
  const half = text.length >> 1
  return { notes: text, steps: [`ask 1 ${half + 1}`, `ask ${half + 1} 1`, `ask 1 ${(half >> 1) + 1}`, `turn 1 ${text.length}`, `ask 1 ${half + 1}`, 'add 1 c 3', 'ask 1 2', `ask 4 ${half + 4}`] }
}
// Rows of a and b that take turns, all of the same length. First more of them come at the end, then whole pairs are cut out, and now and then one c comes in near the end
function pattern(r, n) {
  const row = Math.min(MOST, Math.max(1, n >> 2)), pairs = Math.floor(n / row / 2), many = stepsOf(n)
  let left = pairs * 2 * row
  const steps = range(0, many).map((i) => {
    if (i < many >> 1) { left += row; return `add ${left - row + 1} ${'ab'[i % 2]} ${row}` }
    if (i % 40 === 20) { left++; return `add ${r.int(left - (left >> 3), left)} c 1` }
    if (i % 10 === 5 && left > 4 * row) { const a = r.int(1, left - 2 * row); left -= 2 * row; return `cut ${a} ${a + 2 * row - 1}` }
    const a = r.int(1, row)
    return `ask ${Math.min(a, left)} ${Math.min(a + 2 * row * r.int(1, 5), left)}`
  })
  return { notes: ('a'.repeat(row) + 'b'.repeat(row)).repeat(pairs), steps }
}
// The same from both sides, also after each pair of new rows. Turns round the middle do not change the melody at all, but they cut it into thousands of pieces
function bothSides(r, n) {
  const half = r.word(n >> 1, 'ab'), many = stepsOf(n), grow = (many >> 2) * 2, steps = []
  let length = half.length * 2
  while (steps.length < grow) {
    const a = r.int(1, (length >> 1) + 1), x = r.pick(['a', 'b']), k = rowsOf(n)
    steps.push(`add ${a} ${x} ${k}`, `add ${length + k - a + 2} ${x} ${k}`)
    length += 2 * k
  }
  while (steps.length < many) {
    const a = r.int(1, length >> 3)
    steps.push(steps.length % 6 ? `turn ${a} ${length + 1 - a}` : `ask ${a} ${r.chance(0.2) ? a : r.int(1, length >> 3)}`)
  }
  return { notes: half + halfOf(half, 0, half.length), steps }
}

const MELODY = { type: 'row', label: 'the melody', index: false }, PLACES = { type: 'row', label: 'places, counted from 1', index: false }
// The tree of the second way, drawn with ranks that are always the same
const RANKS = [83, 31, 62, 19, 50, 55, 90, 74, 67, 44, 47, 78, 12, 71, 40, 5, 59, 35, 23, 27]
const sizeOf = (t) => (t ? t.size : 0)
const walk = (t) => (t ? [...walk(t.left), t, ...walk(t.right)] : [])
const fit = (t) => { t.size = sizeOf(t.left) + t.text.length + sizeOf(t.right); return t }
function join(a, b) {
  if (!a || !b) return a || b
  if (a.rank > b.rank) { a.right = join(a.right, b); return fit(a) }
  b.left = join(a, b.left)
  return fit(b)
}
function cut(t, k, piece) {
  if (!t) return [null, null]
  const { text, left, right } = t, inside = k - sizeOf(left)
  if (inside > 0 && inside < text.length) return [join(left, piece(text.slice(0, inside))), join(piece(text.slice(inside)), right)]
  const [low, high] = inside > 0 ? cut(right, inside - text.length, piece) : cut(left, k, piece)
  if (inside > 0) { t.right = low; return [fit(t), high] }
  t.left = high
  return [low, fit(t)]
}
// One tree or several beside each other. tone names places of the melody with its mirror, and a piece takes the tone of its first place
function drawPieces(trees, tone = {}) {
  const roots = [trees].flat().filter(Boolean), list = roots.flatMap(walk), at = new Map(list.map((t, i) => [t, i])), starts = []
  list.reduce((sum, t) => { starts.push(sum); return sum + t.text.length }, 0)
  const places = Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, list.map((_, i) => i).filter((i) => l.includes(starts[i]))]))
  return { cells: list.map((t) => t.text.length), kids: list.map((t) => [t.left, t.right].map((u) => (u ? at.get(u) : null))), root: roots.length > 1 ? roots.map((t) => at.get(t)) : at.get(roots[0]) ?? null, notes: Object.fromEntries(list.map((t, i) => [i, t.text])), tone: places }
}
const sheet = (text, tone = {}, at = {}) => ({ melody: { cells: [...text], tone, at }, places: { cells: range(1, text.length + 1), tone } })
// What two singers have sung alike, and where it ends
function sung(text, a, b) {
  const k = alike(text, a, b), stop = [a - 1 + k, b - 1 + k]
  return [{ good: [...new Set([...range(a - 1, stop[0]), ...range(b - 1, stop[1])])].filter((i) => !(Math.max(...stop) < text.length && stop.includes(i))), bad: Math.max(...stop) < text.length ? stop : [] }, { one: a - 1, two: b - 1 }]
}
const ending = (text, a, b) => { const k = alike(text, a, b); return Math.max(a, b) - 1 + k === text.length ? `${k ? `They sing ${notesOf(k)} alike, and then` : 'Then'} the one at place ${Math.max(a, b)} has reached the end` : `${k ? `They sing ${notesOf(k)} alike, then` : 'At once'} ${text[a - 1 + k]} and ${text[b - 1 + k]} differ` }

// The beginning that wrong answers share: every line but \`ask\` changes the written melody
const written = (ask, { add = 'a - 1', turn = 'b' } = {}) => `
function notesSungAlike(notes, steps) {
  const answers = [], code = (c) => c.charCodeAt(0) - 96;
  for (const line of steps) {
    const [kind, x, y, k] = line.split(' '), a = +x, b = +y;
    if (kind === 'add') notes = notes.slice(0, ${add}) + y.repeat(+k) + notes.slice(${add});
    else if (kind === 'cut') notes = notes.slice(0, a - 1) + notes.slice(b);
    else if (kind === 'turn') notes = notes.slice(0, a - 1) + [...notes.slice(a - 1, ${turn})].reverse().join('') + notes.slice(${turn});
    else {
${ask}
    }
  }
  return answers;
}
`
const plainly = `      let n = 0;
      while (Math.max(a, b) + n <= notes.length && notes[a - 1 + n] === notes[b - 1 + n]) n++;
      answers.push(n);`

export default {
  rank: 13021,
  title: 'How far do two places of a changing text agree',
  also: ['longest common prefix of suffixes in a changing string', 'longest common extension with updates', 'implicit treap with hashing', 'rope'],
  level: 'very hard',
  sections: ['design', 'advanced-strings'],
  parts: { 'search-trees': 'trees-that-split-and-join' },
  tags: ['tree', 'rolling hash', 'randomness', 'binary search'],
  topics: ['trees'],
  about: 'A choir keeps changing its melody, and two singers begin at two places of it. How many notes do they sing alike?',

  task: [
    'A choir writes its melody as a text, one small letter for each note. While they practise, they change it again and again. Each entry of `steps` is one line, and all places are counted from 1 in the melody as it is at that moment.',
    '`add 5 a 2` puts in the note `a` two times, and the first of the two stands at place 5 then. `cut 2 5` takes out the notes at places 2 to 5. `turn 2 5` turns this stretch round and puts it back.',
    '`ask 1 4` changes nothing. Two singers begin at the same moment, one at place 1 and one at place 4, and both sing on towards the end. How many notes do they sing alike, until two notes differ or one of them has reached the end?',
    'Return the answers to all `ask` lines in their order.',
  ],
  call: {
    name: 'notesSungAlike',
    takes: {
      notes: { type: 'string', label: 'Melody', least: 1, upTo: 100000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      steps: { type: 'string[]', label: 'Steps', least: 1, upTo: 2500, most: 7 },
    },
    gives: 'int[]',
    valid({ notes, steps }) {
      let length = notes.length
      for (const line of steps) {
        if (!FORM.test(line)) return `A step looks like “add 5 a 2”, “cut 2 5”, “turn 2 5” or “ask 1 4”, and not like “${line.slice(0, 20)}”.`
        const [kind, x, y, k] = line.split(' '), a = +x, b = +y
        if (kind === 'add') {
          if (a > length + 1) return `Nothing can be added at place ${a}. The melody has ${notesOf(length)} then.`
          if (+k > MOST) return 'One step adds 25,000 notes at most.'
          length += +k
        } else {
          if (Math.max(a, b) > length) return `There is no place ${Math.max(a, b)} at “${line}”. The melody has ${notesOf(length)} then.`
          if (kind !== 'ask' && a > b) return `The stretch of “${line}” ends before it begins.`
          if (kind === 'cut') length -= b - a + 1
        }
      }
    },
  },
  time: 2000,
  examples: [
    { in: { notes: 'lamila', steps: ['ask 1 5', 'turn 3 6', 'ask 1 4', 'add 5 a 2', 'ask 1 4'] }, out: [2, 1, 3], why: 'First both sing l and a, and then the second singer has reached the end. After the turn the melody is laalim, and the second notes a and i differ. After the two new notes it is laalaaim: l, a and a are alike.' },
    { in: { notes: 'noon', steps: ['ask 2 2', 'ask 2 3', 'turn 1 4', 'ask 1 4'] }, out: [3, 1, 1], why: 'Two singers at the same place sing all three notes alike. The melody reads the same from both sides, so the turn changes nothing.' },
    { in: { notes: 'a', steps: ['add 1 a 4', 'cut 2 2', 'ask 1 2'] }, out: [3], why: 'Four notes are left, all alike. The singer at place 2 has only three of them before him.' },
  ],
  limits: [
    { is: '1 to 100,000 notes at the beginning', so: 'Fingerprints of this text and of the same text from behind can be worked out once.' },
    { is: '1 to 2,500 steps, and one step adds up to 25,000 notes', so: 'The melody can grow to 60 million notes. Nobody can write it down anew for each step.', met: ({ steps }) => steps.length === 2500 && steps.some((line) => line.endsWith(` ${MOST}`)) },
    { is: 'Only small letters from a to z', so: 'With so few letters two places often agree for very long, even in a melody that looks colourful.' },
  ],
  hints: [
    'How could you compare two long stretches without reading them? And if you can, how many comparisons do you need to find the first note that differs?',
    'After some steps the melody still consists of a few long pieces of the first text, some of them turned round, and of rows of one single note. What do you have to know about a piece to get its fingerprint at once?',
    'Hang the pieces into a tree by their places. And if the same melody hangs there once more, read from its end, where can you find a stretch that is already turned round?',
  ],
  asks: {
    views: { melody: MELODY, places: PLACES },
    *steps({ notes, steps }) {
      const draw = (say, text, tone, at) => ({ say, ...sheet(text, tone, at) })
      const one = after(notes, steps[1]), two = after(one, steps[3])
      yield draw('One singer begins at place 1, the other at place 5. Both sing l and a. Then the second one has reached the end, so the answer is 2.', notes, ...sung(notes, 1, 5))
      yield draw('Places 3 to 6 are turned round. What read m, i, l, a reads a, l, i, m now.', one, { now: range(2, 6) })
      yield draw('From places 1 and 4 both sing l. The next notes are a and i, so the answer is 1.', one, ...sung(one, 1, 4))
      yield draw('Two notes a come in, the first at place 5. The i and the m move on to places 7 and 8.', two, { now: [4, 5] })
      yield draw('Again from places 1 and 4: l, a and a are alike, then l and i differ. Return 2, 1 and 3.', two, ...sung(two, 1, 4))
    },
  },
  hidden: [
    { name: 'One note and one question', in: { notes: 'q', steps: ['ask 1 1'] }, breaks: 'The smallest melody there is. The answer is 1 and not 0.', catches: ['Says 0 for the same place'] },
    { name: 'The same place twice', in: { notes: 'solo', steps: ['ask 1 1', 'ask 4 4', 'cut 2 4', 'ask 1 1'] }, breaks: 'A special rule for two singers at one place. They sing everything alike that is still before them.', catches: ['Says 0 for the same place'] },
    { name: 'Only the end stops them', in: { notes: 'aaaaaa', steps: ['ask 1 6', 'ask 2 4', 'ask 6 1', 'ask 1 2'] }, breaks: 'Reading behind the end, or stopping one note too early. The singer who is further on decides.', catches: ['Only tries lengths that double'] },
    { name: 'Before the first and behind the last', in: { notes: 'ba', steps: ['add 1 a 2', 'ask 1 4', 'add 5 b 3', 'ask 3 5', 'ask 5 7'] }, breaks: 'Adding at the very edges. Place 1 and the place behind the last note are both allowed.', catches: ['Puts new notes behind the place'] },
    { name: 'Everything is cut out', in: { notes: 'abcab', steps: ['cut 1 5', 'add 1 z 3', 'ask 1 2', 'cut 1 3', 'add 1 a 1', 'ask 1 1'] }, breaks: 'An empty melody between two steps. New notes have to find a place in it.', catches: ['Says 0 for the same place'] },
    { name: 'A turn inside a turn', in: { notes: 'abcdedcx', steps: ['turn 2 7', 'turn 3 5', 'ask 2 5', 'turn 1 8', 'ask 2 5', 'add 4 d 1', 'turn 2 6', 'ask 3 5', 'ask 4 5'] }, breaks: 'Turning what was turned before. Some notes stand the right way round again, others do not.', catches: ['Turns the pieces but not their notes'] },
    { name: 'A turn that ends at the last place', in: { notes: 'xxyzyx', steps: ['turn 3 6', 'ask 1 2', 'ask 2 3', 'turn 5 6', 'ask 1 3', 'ask 4 6'] }, breaks: 'Turning one note too few. The last place belongs to the stretch.', catches: ['Leaves out the last place of a turn', 'Turns the pieces but not their notes'] },
    { name: 'The same notes in another order', in: { notes: 'abbabaab', steps: ['ask 1 5', 'ask 2 6', 'ask 2 7', 'turn 1 4', 'ask 1 5'] }, breaks: 'A fingerprint that forgets the order. Here ab and ba have the same notes.', catches: ['Adds up the letters for a fingerprint'] },
    { name: 'Two halves that are opposites', size: 256, make: (r, n) => opposites(n), breaks: 'Fingerprints that are cut off at 32 bits. The second half has b where the first one has a, and still both get the same one.', catches: ['Lets its fingerprints overflow'] },
    { name: 'Longer halves that are opposites', size: 1024, make: (r, n) => opposites(n), breaks: 'Thinking that another base would help. In such a melody it goes wrong with every base.', catches: ['Lets its fingerprints overflow', 'Puts new notes behind the place'] },
    { name: 'Opposites for 64 bits', size: 4096, make: (r, n) => opposites(n), breaks: 'Fingerprints that are cut off at 64 bits. For halves of 2,048 notes they are equal too, although the first notes differ.', catches: ['Lets its fingerprints overflow'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Writing the melody anew for each step. It grows to 30 million notes, and then long stretches are turned again and again.', catches: ['write-the-melody-down: js, python'], near: ['write-the-melody-down: java, cpp'] },
    { name: 'Largest size, one single note', size: 100000, make: 'worst', breaks: 'Comparing note by note. Every question ends only at the end of a melody of 40 million notes.', catches: ['write-the-melody-down'] },
    { name: 'Largest size, a pattern again and again', size: 100000, make: (r, n) => pattern(r, n), breaks: 'Hoping for an early difference. The singers stand a whole number of patterns apart, so they agree for millions of notes.', catches: ['write-the-melody-down: js, python, cpp'], near: ['write-the-melody-down: java'] },
    { name: 'Largest size, the same from both sides', size: 100000, make: (r, n) => bothSides(r, n), breaks: 'Turning a long stretch note by note. The melody is the same afterwards, but the pieces are not.', catches: ['write-the-melody-down'] },
  ],
  random(r, n = 0) {
    if (n) return { notes: r.word(n, 'abcdefghijklmnopqrstuvwxyz'), steps: linesBy(r, n, stepsOf(n), { letters: 'abcdefghijklmnopqrstuvwxyz', most: rowsOf(n), grow: stepsOf(n) >> 1 }) }
    const letters = r.pick(['a', 'ab', 'abc']), k = r.int(1, 8)
    return { notes: r.word(k, letters), steps: linesBy(r, k, r.int(1, 7), { letters }) }
  },
  // One note only: first as much of it as the steps allow, then questions that all end at the end
  worst(n) {
    const many = stepsOf(n), most = rowsOf(n), grow = Math.floor(many * 2 / 3)
    let length = n
    return {
      notes: 'a'.repeat(n),
      steps: range(0, many).map((i) => {
        if (i < grow) { length += most; return `add ${1 + ((i * 7919) % (length - most))} a ${most}` }
        if (i % 9) return `ask 1 ${2 + (i % Math.min(50, length - 1))}`
        return `turn ${1 + ((i * 104729) % (length >> 1))} ${length - ((i * 7919) % (length >> 2))}`
      }),
    }
  },

  approaches: [
    {
      id: 'write-the-melody-down',
      name: 'Write the melody down each time',
      time: 'O(q · L)', space: 'O(L)',
      growth: false,
      cost: 'For q steps and a melody of L notes. Each change moves the notes behind it, and each question may read to the end. With 2,500 steps and up to 60 million notes that is far too much.',
      idea: 'Keep the melody as a text and do every step as it is described. For a question put one finger on each place and move both on, as long as the notes are alike and nobody has reached the end.',
      right: 'This is the task, word for word. The fingers stop at the first difference or at the end, and nothing else can stop the singers.',
      use: 'For short texts, and to check a quicker way.',
      views: { melody: MELODY, places: PLACES },
      *steps({ notes, steps }) {
        const answers = []
        let text = notes
        yield { at: 'begin', say: `The melody has ${notesOf(text.length)}.`, vars: {}, ...sheet(text) }
        for (const line of steps) {
          const [kind, x, y, k] = line.split(' '), a = +x, b = +y
          text = after(text, line)
          if (kind === 'ask') {
            answers.push(alike(text, a, b))
            yield { at: 'ask', say: `${line}: ${ending(text, a, b)}.`, vars: { k: answers.at(-1) }, ...sheet(text, ...sung(text, a, b)) }
          } else yield { at: kind, say: `${line}: ${kind === 'add' ? `${notesOf(+k)} more, and all behind ${+k === 1 ? 'it' : 'them'} move on` : kind === 'cut' ? `${notesOf(b - a + 1)} less, and all behind move up` : 'the stretch is read from its end and written back'}.`, vars: {}, ...sheet(text, kind === 'cut' ? {} : { now: range(a - 1, kind === 'add' ? a - 1 + +k : b) }) }
        }
        yield { at: 'done', say: `Return the answers: ${answers.join(', ')}.`, vars: {}, ...sheet(text) }
        return answers
      },
      code: {
        python: `
def notes_sung_alike(notes, steps):
    answers = []                                          #@ begin
    for line in steps:
        kind, a, b, *more = line.split()
        a = int(a) - 1
        if kind == 'add':
            notes = notes[:a] + b * int(more[0]) + notes[a:]   #@ add
        elif kind == 'cut':
            notes = notes[:a] + notes[int(b):]            #@ cut
        elif kind == 'turn':
            b = int(b)
            notes = notes[:a] + notes[a:b][::-1] + notes[b:]   #@ turn
        else:
            b, k = int(b) - 1, 0                          #@ ask
            while max(a, b) + k < len(notes) and notes[a + k] == notes[b + k]:   #@ ask
                k += 1
            answers.append(k)                             #@ ask
    return answers                                        #@ done
`,
        js: `
function notesSungAlike(notes, steps) {
  const answers = [];                                     //@ begin
  for (const line of steps) {
    const [kind, x, y, count] = line.split(' ');
    const a = Number(x) - 1, b = Number(y);
    if (kind === 'add') {
      notes = notes.slice(0, a) + y.repeat(Number(count)) + notes.slice(a);   //@ add
    } else if (kind === 'cut') {
      notes = notes.slice(0, a) + notes.slice(b);         //@ cut
    } else if (kind === 'turn') {
      const turned = [...notes.slice(a, b)].reverse().join('');   //@ turn
      notes = notes.slice(0, a) + turned + notes.slice(b);   //@ turn
    } else {
      const room = notes.length - Math.max(a, b - 1);     //@ ask
      let k = 0;                                          //@ ask
      while (k < room && notes[a + k] === notes[b - 1 + k]) k++;   //@ ask
      answers.push(k);                                    //@ ask
    }
  }
  return answers;                                         //@ done
}
`,
        java: `
import java.util.ArrayList;

class Solution {
  static int[] notesSungAlike(String notes, String[] steps) {
    StringBuilder text = new StringBuilder(notes);        //@ begin
    ArrayList<Integer> answers = new ArrayList<>();       //@ begin
    for (String line : steps) {
      String[] part = line.split(" ");
      int a = Integer.parseInt(part[1]) - 1;
      if (part[0].equals("add")) {
        text.insert(a, part[2].repeat(Integer.parseInt(part[3])));   //@ add
        continue;
      }
      int b = Integer.parseInt(part[2]);
      if (part[0].equals("cut")) {
        text.delete(a, b);                                //@ cut
      } else if (part[0].equals("turn")) {
        StringBuilder stretch = new StringBuilder(text.substring(a, b));   //@ turn
        text.replace(a, b, stretch.reverse().toString()); //@ turn
      } else {
        int k = 0, room = text.length() - Math.max(a, b - 1);   //@ ask
        while (k < room && text.charAt(a + k) == text.charAt(b - 1 + k)) k++;   //@ ask
        answers.add(k);                                   //@ ask
      }
    }
    return answers.stream().mapToInt(k -> k).toArray();   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<int> notesSungAlike(const string& notes, const vector<string>& steps) {
  string text = notes, kind, note;                        //@ begin
  vector<int> answers;                                    //@ begin
  for (const string& line : steps) {
    istringstream words(line);
    int a, b, count;
    words >> kind >> a;
    a--;
    if (kind == "add") {
      words >> note >> count;
      text.insert(a, count, note[0]);                     //@ add
      continue;
    }
    words >> b;
    if (kind == "cut") {
      text.erase(a, b - a);                               //@ cut
    } else if (kind == "turn") {
      reverse(text.begin() + a, text.begin() + b);        //@ turn
    } else {
      int k = 0, room = (int)text.size() - max(a, b - 1); //@ ask
      while (k < room && text[a + k] == text[b - 1 + k]) k++;   //@ ask
      answers.push_back(k);                               //@ ask
    }
  }
  return answers;                                         //@ done
}
`,
      },
    },
    {
      id: 'melody-and-mirror-in-one-tree',
      name: 'A tree of pieces with the mirrored melody',
      time: 'O(n + q · log L · log q)', space: 'O(n + q)',
      growth: false,
      cost: 'For q steps and a melody that begins with n notes and grows to L. Here n also counts the rows of single letters. A change takes four cuts and four joins of about log q moves each. A question halves at most 25 times, with two walks down the tree each time.',
      idea: [
        'Write one source text that never changes: the notes, a row of each letter as long as the longest add, and all of this once more from behind. A piece of the melody is then only a place in the source and a length, and its fingerprint comes at once from the fingerprints of the beginnings.',
        'Hang the pieces into a tree by their places, and behind the melody hang its mirror, the same melody read from its end. Each branch knows its length and its fingerprint. To turn a stretch, cut it out of the melody and its twin out of the mirror, and let the two change places.',
        'For a question, halve: if the first k notes from both places have the same fingerprint, the singers agree for at least k notes, otherwise for fewer.',
      ],
      right: 'The mirror of a stretch is the stretch turned round, so the exchange turns both halves rightly, and the second half stays the mirror of the first. Each step adds at most four pieces, and random ranks keep the tree flat. If k notes agree, fewer agree as well, so halving is allowed. Equal stretches always have equal fingerprints. Two different ones get the same only by bad luck: with a random base and a prime M the chance is at most L / M. M is about 2^61, and in JavaScript about 2^50, because its numbers are exact up to 2^53 only.',
      use: 'In editors that compare or search inside very long texts while somebody writes, and whenever whole stretches move or turn and must be compared afterwards.',
      views: { pieces: { type: 'tree', label: 'the pieces, each with its number of notes' }, melody: MELODY, mirror: { type: 'row', label: 'its mirror', index: false } },
      *steps({ notes, steps }) {
        const answers = [], n = notes.length
        let made = 0
        const piece = (text) => (text ? fit({ text, rank: RANKS[made++ % RANKS.length], left: null, right: null }) : null)
        let tree = join(piece(notes), piece(halfOf(notes, 0, n)))
        // The places of the mirror are counted on behind the melody, so its tones move back by the length
        const rows = (tone = {}, at = {}) => {
          const text = walk(tree).map((p) => p.text).join(''), half = text.length / 2, part = (from) => Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.filter((i) => i >= from && i < from + half).map((i) => i - from)]))
          return { melody: { cells: [...text.slice(0, half)], tone: part(0), at }, mirror: { cells: [...text.slice(half)], tone: part(half) } }
        }
        const draw = (tone) => ({ pieces: drawPieces(tree, tone), ...rows(tone) })
        yield { at: 'source', say: `Two pieces hang in the tree: the melody with its ${notesOf(n)}, and its mirror.`, vars: {}, ...draw({}) }
        for (const line of steps) {
          const [kind, x, y, count] = line.split(' '), a = x - 1, b = count ? a : Number(y), size = sizeOf(tree) / 2
          if (kind === 'ask') {
            const text = walk(tree).map((p) => p.text).join('')
            let low = 0, high = size - Math.max(a, b - 1)
            yield { at: 'begin', say: `${line}: at most ${notesOf(high)} can be alike, because then ${a === b - 1 ? 'both have' : 'one has'} reached the end.`, vars: { low, high }, pieces: drawPieces(tree), ...rows({ now: [...new Set([a, b - 1])] }, { one: a, two: b - 1 }) }
            while (low < high) {
              const k = (low + high + 1) >> 1, same = text.slice(a, a + k) === text.slice(b - 1, b - 1 + k), all = [...new Set([...range(a, a + k), ...range(b - 1, b - 1 + k)])]
              if (same) low = k
              else high = k - 1
              yield { at: 'try', say: `Try ${notesOf(k)} from each place. The fingerprints ${same ? `are equal, so it is at least ${k}` : `differ, so it is less than ${k}`}.`, vars: { k, low, high }, ...rows({ [same ? 'good' : 'bad']: all }, { one: a, two: b - 1 }) }
            }
            answers.push(low)
            yield { at: 'found', say: `Low and high have met at ${low}, so the answer is ${low}.`, vars: { low, high }, ...rows({}, { one: a, two: b - 1 }) }
            continue
          }
          const ends = [a, b, 2 * size - b, 2 * size - a], part = [], one = range(a, b), two = range(ends[2], ends[3])
          const tone = { now: one, pair: two }, before = rows(tone)
          for (let i = 3; i >= 0; i--) [tree, part[i]] = cut(tree, ends[i], piece)
          const first = tree
          yield { at: 'cut', say: kind === 'add' ? `${line}: cut at place ${x}, and at the same spot of the mirror.` : `${line}: cut out the stretch, and its twin in the mirror.`, vars: { a, b }, ...before, pieces: drawPieces([first, part[0], part[1], part[2], part[3]], tone) }
          if (kind !== 'turn') [part[0], part[2]] = count ? [piece(y.repeat(+count)), piece(y.repeat(+count))] : [null, null]
          for (const i of [2, 1, 0, 3]) tree = join(tree, part[i])
          const k = count ? +count : 0, whole = sizeOf(tree)
          yield {
            at: [...(kind === 'turn' ? [] : ['other']), 'join'], vars: { a, b },
            say: kind === 'turn' ? 'Join again, but with the two stretches exchanged. Both halves are turned now.' : kind === 'add' ? `Put a new piece with ${notesOf(k)} into both halves and join.` : `Leave both stretches out and join the rest.${whole ? '' : ' The melody is empty.'}`,
            ...draw(kind === 'turn' ? { now: two, pair: one } : kind === 'add' ? { now: range(a, a + k), pair: range(whole - a - k, whole - a) } : {}),
          }
        }
        yield { at: 'done', say: `Return the answers: ${answers.join(', ')}.`, vars: {}, ...draw({}) }
        return answers
      },
      code: {
        python: `
from itertools import accumulate
from random import random, randrange

M = 2**61 - 1                                  # a prime


class Piece:                                   # as it stands here: the empty branch
    count = size = own = print = 0             # own for the piece, print for the branch
    power = 1                                  # base to the power of size


def notes_sung_alike(notes, steps):
    empty, n, answers = Piece(), len(notes), []
    most = max([int(s.split()[3]) for s in steps if s.startswith('add')], default=0)
    half = notes + ''.join(c * most for c in 'abcdefghijklmnopqrstuvwxyz')   #@ source
    source, base = half + half[::-1], randrange(1000, M)  #@ source
    roll = accumulate(source[::-1], lambda h, c: (h * base + ord(c)) % M, initial=0)
    prints = list(roll)[::-1]                             #@ source
    powers = list(accumulate(range(len(half)), lambda p, _: p * base % M, initial=1))

    def piece(at, count):
        t = Piece()
        t.at, t.count, t.rank, t.left, t.right = at, count, random(), empty, empty
        t.own = (prints[at] - powers[count] * prints[at + count]) % M
        return fit(t)

    def fit(t):
        a, b, width = t.left, t.right, powers[t.count]
        t.size = a.size + t.count + b.size
        t.print = (a.print + a.power * ((t.own + width * b.print) % M)) % M
        t.power = a.power * width % M * b.power % M
        return t

    def cut(t, k):                             # the first k notes, and the others
        if t is empty:
            return empty, empty
        inside = k - t.left.size
        if inside <= 0:
            low, t.left = cut(t.left, k)
            return low, fit(t)
        if inside >= t.count:
            t.right, high = cut(t.right, inside - t.count)
            return fit(t), high
        low, high = piece(t.at, inside), piece(t.at + inside, t.count - inside)
        return join(t.left, low), join(high, t.right)

    def join(a, b):
        if a is empty or b is empty:
            return b if a is empty else a
        if a.rank > b.rank:
            a.right = join(a.right, b)
            return fit(a)
        b.left = join(a, b.left)
        return fit(b)

    def first(t, k):                           # print and power of the first k notes
        h, power = 0, 1
        while k > 0:
            a = t.left
            if k < a.size:
                t = a
                continue
            inside = min(k - a.size, t.count)
            own = (prints[t.at] - powers[inside] * prints[t.at + inside]) % M
            h = (h + power * ((a.print + a.power * own) % M)) % M
            power = power * a.power % M * powers[inside] % M
            k, t = k - a.size - inside, t.right
        return h, power

    tree = join(piece(0, n), piece(len(source) - n, n))   #@ source
    for kind, x, y, *more in map(str.split, steps):
        a, b, size = int(x) - 1, int(x) - 1 if more else int(y), tree.size // 2
        if kind == 'ask':
            (one, far), (two, wide) = first(tree, a), first(tree, b - 1)   #@ begin
            low, high = 0, size - max(a, b - 1)           #@ begin
            while low < high:
                k = (low + high + 1) // 2                 #@ try
                x, z = first(tree, a + k)[0] - one, first(tree, b - 1 + k)[0] - two   #@ try
                low, high = (low, k - 1) if (x * wide - z * far) % M else (k, high)   #@ try
            answers.append(low)                           #@ found
            continue
        tree, last = cut(tree, 2 * size - a)              #@ cut
        tree, mirror = cut(tree, 2 * size - b)            #@ cut
        tree, rest = cut(tree, b)                         #@ cut
        tree, middle = cut(tree, a)                       #@ cut
        if kind != 'turn':
            row = (source.index(y, n), int(more[0])) if more else None
            middle, mirror = [piece(*row) if row else empty for _ in '12']   #@ other
        tree = join(join(join(join(tree, mirror), rest), middle), last)   #@ join
    return answers                                        #@ done
`,
        js: `
function notesSungAlike(notes, steps) {
  const M = 2 ** 50 - 27, H = 2 ** 25, n = notes.length, answers = [];   // M is a prime
  const base = 1000 + Math.floor(Math.random() * 1e15);

  // a * b + c modulo M. Numbers are exact up to 2^53 only, so all in halves of 25 bits
  function roll(a, b, c) {
    const q = Math.floor(a * b / M), qh = Math.floor(q / H), ql = q - qh * H;
    const ah = Math.floor(a / H), al = a - ah * H, bh = Math.floor(b / H), bl = b - bh * H;
    const top = (ah * bh - qh * (H - 1)) * H + ah * bl + al * bh - ql * (H - 1);
    const rest = (top - qh * (H - 27)) * H + al * bl - ql * (H - 27) + c;
    return rest < 0 ? rest + M : rest < M ? rest : rest < 2 * M ? rest - M : rest - 2 * M;
  }

  const most = steps.reduce((most, line) => Math.max(most, line.split(' ')[3] ?? 0), 0);
  const rows = [...'abcdefghijklmnopqrstuvwxyz'].map((c) => c.repeat(most)).join('');
  const half = notes + rows, source = half + [...half].reverse().join('');   //@ source
  const all = source.length, prints = Array(all + 1).fill(0), powers = [1];
  for (let i = all; i > 0; i--) {
    prints[i - 1] = roll(prints[i], base, source.charCodeAt(i - 1));   //@ source
    powers.push(roll(powers[all - i], base, 0));          //@ source
  }

  // print and power belong to the whole branch. power: base to the power of size
  const empty = { count: 0, size: 0, print: 0, power: 1 };
  const piece = (at, count) => hang({ at, count, rank: Math.random() }, empty, empty);
  const own = (t, k) => roll(M - prints[t.at + k], powers[k], prints[t.at]);
  const minus = (x, y) => (x < y ? x - y + M : x - y);
  function hang(t, a, b) {
    const width = powers[t.count];
    t.left = a;
    t.right = b;
    t.size = a.size + t.count + b.size;
    t.print = roll(a.power, roll(width, b.print, own(t, t.count)), a.print);
    t.power = roll(roll(a.power, width, 0), b.power, 0);
    return t;
  }

  function join(a, b) {
    if (a === empty || b === empty) return a === empty ? b : a;
    if (a.rank > b.rank) return hang(a, a.left, join(a.right, b));
    return hang(b, join(a, b.left), b.right);
  }
  function cut(t, k) {                         // the first k notes, and the others
    if (t === empty) return [empty, empty];
    const inside = k - t.left.size, rest = t.count - inside;
    if (inside > 0 && rest > 0) {
      const low = join(t.left, piece(t.at, inside)), high = piece(t.at + inside, rest);
      return [low, join(high, t.right)];
    }
    const [low, high] = inside > 0 ? cut(t.right, -rest) : cut(t.left, k);
    return inside > 0 ? [hang(t, t.left, low), high] : [low, hang(t, high, t.right)];
  }
  function first(t, k) {                       // print and power of the first k notes
    let print = 0, power = 1;
    while (k > 0) {
      const a = t.left, inside = Math.min(k - a.size, t.count);
      if (inside >= 0) {
        print = roll(power, roll(a.power, own(t, inside), a.print), print);
        power = roll(roll(power, a.power, 0), powers[inside], 0);
        k -= a.size + inside;
      }
      t = inside < 0 ? a : t.right;
    }
    return [print, power];
  }

  let tree = join(piece(0, n), piece(all - n, n));        //@ source
  for (const line of steps) {
    const [kind, x, y, count] = line.split(' '), size = tree.size / 2;
    const a = x - 1, b = count ? a : Number(y);
    if (kind === 'ask') {
      const [one, far] = first(tree, a), [two, wide] = first(tree, b - 1);   //@ begin
      let low = 0, high = size - Math.max(a, b - 1);      //@ begin
      while (low < high) {
        const k = (low + high + 1) >> 1;                  //@ try
        const left = first(tree, a + k)[0], right = first(tree, b - 1 + k)[0];   //@ try
        const same = roll(wide, minus(left, one), 0) === roll(far, minus(right, two), 0);
        [low, high] = same ? [k, high] : [low, k - 1];    //@ try
      }
      answers.push(low);                                  //@ found
      continue;
    }
    const ends = [a, b, 2 * size - b, 2 * size - a], part = [];
    for (let i = 3; i >= 0; i--) [tree, part[i]] = cut(tree, ends[i]);   //@ cut
    const fresh = () => (count ? piece(source.indexOf(y, n), Number(count)) : empty);
    if (kind !== 'turn') [part[0], part[2]] = [fresh(), fresh()];   //@ other
    for (const i of [2, 1, 0, 3]) tree = join(tree, part[i]);   //@ join
  }
  return answers;                                         //@ done
}
`,
        java: `
import java.util.ArrayList;

class Piece {                                             // never changes
  static final long M = (1L << 61) - 1;                   // a prime
  static long[] prints = {0}, powers = {1};
  static final Piece EMPTY = new Piece(0, 0, 0, null, null);
  final int at, count, size;
  final double rank;
  final long print, power;     // of the branch. power: base to the power of size
  final Piece left, right;
  Piece(int at, int count, double rank, Piece left, Piece right) {
    this.at = at;
    this.count = count;
    this.rank = rank;
    this.left = left;
    this.right = right;
    long width = powers[count], own = roll(M - prints[at + count], width, prints[at]);
    size = count == 0 ? 0 : left.size + count + right.size;
    print = count == 0 ? 0 : roll(left.power, roll(width, right.print, own), left.print);
    power = count == 0 ? 1 : roll(roll(left.power, width, 0), right.power, 0);
  }
  static long roll(long a, long b, long more) {           // a * b + more, modulo M
    long high = Math.multiplyHigh(a, b), low = a * b;
    return ((low & M) + (low >>> 61 | high << 3) + more) % M;
  }
  static Piece of(int at, int count) {
    return count == 0 ? EMPTY : new Piece(at, count, Math.random(), EMPTY, EMPTY);
  }
  static Piece join(Piece a, Piece b) {
    if (a == EMPTY || b == EMPTY) return a == EMPTY ? b : a;
    if (a.rank > b.rank) return new Piece(a.at, a.count, a.rank, a.left, join(a.right, b));
    return new Piece(b.at, b.count, b.rank, join(a, b.left), b.right);
  }
  static Piece[] cut(Piece t, int k) {         // the first k notes, and the others
    if (t == EMPTY) return new Piece[] {t, t};
    int inside = k - t.left.size, rest = t.count - inside;
    if (inside > 0 && rest > 0) {
      Piece low = join(t.left, of(t.at, inside)), high = of(t.at + inside, rest);
      return new Piece[] {low, join(high, t.right)};
    }
    Piece[] two = inside > 0 ? cut(t.right, -rest) : cut(t.left, k);
    if (inside > 0) two[0] = new Piece(t.at, t.count, t.rank, t.left, two[0]);
    else two[1] = new Piece(t.at, t.count, t.rank, two[1], t.right);
    return two;
  }
}
class Solution {
  static int[] notesSungAlike(String notes, String[] steps) {
    int n = notes.length(), most = 0;
    for (String s : steps)
      if (s.startsWith("add")) most = Math.max(most, Integer.parseInt(s.split(" ")[3]));
    StringBuilder half = new StringBuilder(notes);        //@ source
    for (char c = 'a'; c <= 'z'; c++) half.append(("" + c).repeat(most));   //@ source
    String source = half.toString() + half.reverse();     //@ source
    int all = source.length();
    long base = 1000 + (long) (Math.random() * 2e18);
    long[] prints = Piece.prints = new long[all + 1];
    long[] powers = Piece.powers = new long[all + 1];
    powers[0] = 1;
    for (int i = all; i > 0; i--) {
      prints[i - 1] = Piece.roll(prints[i], base, source.charAt(i - 1));   //@ source
      powers[all - i + 1] = Piece.roll(powers[all - i], base, 0);   //@ source
    }
    Piece tree = Piece.join(Piece.of(0, n), Piece.of(all - n, n));   //@ source
    ArrayList<Integer> answers = new ArrayList<>();
    for (String line : steps) {
      String[] word = line.split(" ");
      int count = word.length > 3 ? Integer.parseInt(word[3]) : 0, size = tree.size / 2;
      int a = Integer.parseInt(word[1]) - 1, b = count > 0 ? a : Integer.parseInt(word[2]);
      int low = 0, high = word[0].equals("ask") ? size - Math.max(a, b - 1) : -1;
      Piece one = Piece.cut(tree, a)[0], two = Piece.cut(tree, b - 1)[0];   //@ begin
      while (low < high) {
        int k = (low + high + 1) / 2;                     //@ try
        long x = Piece.cut(tree, a + k)[0].print + Piece.M - one.print;   //@ try
        long y = Piece.cut(tree, b - 1 + k)[0].print + Piece.M - two.print;   //@ try
        boolean same = Piece.roll(x, two.power, 0) == Piece.roll(y, one.power, 0);   //@ try
        if (same) low = k; else high = k - 1;             //@ try
      }
      if (high >= 0) answers.add(low);                    //@ found
      if (high >= 0) continue;
      int[] ends = {a, b, 2 * size - b, 2 * size - a};
      Piece[][] part = new Piece[4][];
      for (int i = 3; i >= 0; i--) tree = (part[i] = Piece.cut(tree, ends[i]))[0];   //@ cut
      Piece fresh = Piece.of(source.indexOf(word[2], n), count);   //@ other
      if (!word[0].equals("turn")) part[0][1] = part[2][1] = fresh;   //@ other
      for (int i : new int[] {2, 1, 0, 3}) tree = Piece.join(tree, part[i][1]);   //@ join
    }
    return answers.stream().mapToInt(x -> x).toArray();   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <random>
#include <sstream>
#include <string>
#include <tuple>
#include <vector>
using namespace std;
using Num = long long;
struct Piece {                                 // never changes
  int at, count, size, rank;
  Num print, power;                            // of the branch. power: base^size
  Piece *left, *right;
};
const Num M = (1LL << 61) - 1;                 // a prime
vector<Num> prints, powers;
deque<Piece> pool;
mt19937_64 chance(20270102);
Piece* const EMPTY = new Piece{0, 0, 0, 0, 0, 1, nullptr, nullptr};
Num roll(Num a, Num b, Num more) {             // a * b + more, modulo M
  __int128 x = (__int128)a * b + more;
  return (Num(x & M) + Num(x >> 61)) % M;
}
Piece* piece(int at, int count, int rank, Piece* a = EMPTY, Piece* b = EMPTY) {
  Num width = powers[count], own = roll(M - prints[at + count], width, prints[at]);
  Num print = roll(a->power, roll(width, b->print, own), a->print);
  Num power = roll(roll(a->power, width, 0), b->power, 0);
  pool.push_back({at, count, a->size + count + b->size, rank, print, power, a, b});
  return &pool.back();
}
Piece* join(Piece* a, Piece* b) {
  if (a == EMPTY || b == EMPTY) return a == EMPTY ? b : a;
  if (a->rank > b->rank) return piece(a->at, a->count, a->rank, a->left, join(a->right, b));
  return piece(b->at, b->count, b->rank, join(a, b->left), b->right);
}
pair<Piece*, Piece*> cut(Piece* t, int k) {    // the first k notes, and the others
  if (t == EMPTY) return {t, t};
  int inside = k - t->left->size, rest = t->count - inside;
  if (inside > 0 && rest > 0) {
    Piece* high = piece(t->at + inside, rest, chance());
    return {join(t->left, piece(t->at, inside, chance())), join(high, t->right)};
  }
  auto [low, high] = inside > 0 ? cut(t->right, -rest) : cut(t->left, k);
  if (inside > 0) return {piece(t->at, t->count, t->rank, t->left, low), high};
  return {low, piece(t->at, t->count, t->rank, high, t->right)};
}

vector<int> notesSungAlike(const string& notes, const vector<string>& steps) {
  string source = notes, kind, y;                         //@ source
  int n = notes.size(), most = 0, a, b, count;
  for (const string& s : steps)
    if (s.find("add") == 0) most = max(most, stoi(s.substr(s.rfind(' '))));
  for (char c = 'a'; c <= 'z'; c++) source += string(most, c);   //@ source
  source += string(source.rbegin(), source.rend());       //@ source
  int all = source.size();
  Num base = 1000 + chance() % (M - 1000);
  prints.assign(all + 1, 0);
  powers.assign(all + 1, 1);
  for (int i = 1; i <= all; i++) {
    prints[all - i] = roll(prints[all - i + 1], base, source[all - i]);   //@ source
    powers[i] = roll(powers[i - 1], base, 0);             //@ source
  }
  Piece *part[4], *tree = join(piece(0, n, chance()), piece(all - n, n, chance()));   //@ source
  vector<int> answers;
  for (const string& line : steps) {
    istringstream words(line);
    words >> kind >> a >> y >> count;
    a--, b = kind == "add" ? a : stoi(y);
    int size = tree->size / 2, before = pool.size();
    if (kind == "ask") {
      Piece *one = cut(tree, a).first, *two = cut(tree, b - 1).first;   //@ begin
      int low = 0, high = size - max(a, b - 1);           //@ begin
      while (low < high) {
        int k = (low + high + 1) / 2;                     //@ try
        Num x = cut(tree, a + k).first->print + M - one->print;   //@ try
        Num z = cut(tree, b - 1 + k).first->print + M - two->print;   //@ try
        if (roll(x, two->power, 0) == roll(z, one->power, 0)) low = k; else high = k - 1;   //@ try
      }
      answers.push_back(low);                             //@ found
      pool.resize(before);
      continue;
    }
    int ends[] = {a, b, 2 * size - b, 2 * size - a};
    for (int i = 3; i >= 0; i--) tie(tree, part[i]) = cut(tree, ends[i]);   //@ cut
    Piece* fresh = kind == "add" ? piece(source.find(y, n), count, chance()) : EMPTY;
    if (kind != "turn") part[0] = part[2] = fresh;        //@ other
    for (int i : {2, 1, 0, 3}) tree = join(tree, part[i]);   //@ join
  }
  return answers;                                         //@ done
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Puts new notes behind the place', js: written(plainly, { add: 'a' }) },
    { name: 'Says 0 for the same place', js: written(plainly.replace('let n = 0;', 'let n = 0;\n      if (a === b) { answers.push(0); continue; }')) },
    { name: 'Leaves out the last place of a turn', js: written(plainly, { turn: 'b - 1' }) },
    { name: 'Adds up the letters for a fingerprint', js: written(`      const sum = (from, k) => { let s = 0; for (let i = 0; i < k; i++) s += code(notes[from - 1 + i]); return s; };
      let low = 0, high = notes.length - Math.max(a, b) + 1;
      while (low < high) {
        const k = (low + high + 1) >> 1;
        if (sum(a, k) === sum(b, k)) low = k; else high = k - 1;
      }
      answers.push(low);`) },
    { name: 'Lets its fingerprints overflow', js: written(`      const print = (from, k) => { let h = 0; for (let i = 0; i < k; i++) h = (Math.imul(h, 31) + code(notes[from - 1 + i])) | 0; return h; };
      let low = 0, high = notes.length - Math.max(a, b) + 1;
      while (low < high) {
        const k = (low + high + 1) >> 1;
        if (print(a, k) === print(b, k)) low = k; else high = k - 1;
      }
      answers.push(low);`) },
    { name: 'Only tries lengths that double', js: written(`      let best = 0;
      for (let k = 1; Math.max(a, b) - 1 + k <= notes.length; k *= 2) {
        if (notes.slice(a - 1, a - 1 + k) !== notes.slice(b - 1, b - 1 + k)) break;
        best = k;
      }
      answers.push(a === b ? notes.length - a + 1 : best);`) },
    {
      name: 'Turns the pieces but not their notes',
      js: `
function notesSungAlike(notes, steps) {
  const pieces = [notes], answers = [];
  const cut = (k) => {
    let i = 0;
    while (i < pieces.length && k >= pieces[i].length) k -= pieces[i++].length;
    if (k === 0) return i;
    pieces.splice(i, 1, pieces[i].slice(0, k), pieces[i].slice(k));
    return i + 1;
  };
  for (const line of steps) {
    const [kind, x, y, k] = line.split(' '), a = +x, b = +y;
    if (kind === 'ask') {
      const text = pieces.join('');
      let n = 0;
      while (Math.max(a, b) + n <= text.length && text[a - 1 + n] === text[b - 1 + n]) n++;
      answers.push(n);
      continue;
    }
    const i = cut(a - 1);
    if (kind === 'add') pieces.splice(i, 0, y.repeat(+k));
    else if (kind === 'cut') pieces.splice(i, cut(b) - i);
    else { const j = cut(b); pieces.splice(i, j - i, ...pieces.slice(i, j).reverse()); }
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading a turn as another order of the pieces', text: 'If you put the pieces of the stretch back in the opposite order, each piece itself still reads forwards. Every note has to change its side. The mirror has all of them the other way round already, so take the stretch from there.', wrong: 'Turns the pieces but not their notes', shows: { notes: 'abc', steps: ['turn 1 2', 'ask 1 1', 'add 1 b 1', 'ask 1 2'] } },
    { title: 'Letting the fingerprints overflow', text: 'To calculate without a prime and let the numbers run over at 64 bits looks quick and easy. But there are melodies for which long stretches get the same fingerprint for every base, although they differ at the very first note. One of the tests is such a melody.' },
    { title: 'Only doubling the length', text: 'Trying 1, 2, 4 and 8 notes finds the right size quickly, but the answer can lie between two of them. After the first failure you still have to halve the gap.', wrong: 'Only tries lengths that double', shows: { notes: 'aaaa', steps: ['ask 1 2'] } },
  ],
  questions: [
    { q: 'Why does the mirror hang in the same tree?', a: 'It could be a tree of its own. In one tree the exchange is a simple change of two branches, and one pair of helpers for cutting and joining does everything. The price is a tree with twice as many pieces, which costs one more level.' },
    { q: 'Why must the base be chosen at random?', a: 'With a base that everybody knows somebody can build two different melodies with the same fingerprint. With a random one nobody can prepare for it. The wrong answer could still happen, but only with a chance that you can forget.' },
    { q: 'Could each branch keep a note that says it is turned?', a: 'Yes, that is the other usual way. Each branch then keeps its fingerprint from the left and from the right, and a turn exchanges the two and hands the note down later. It saves the mirror, but every walk has to respect the notes.' },
    { q: 'Can a question be quicker than halving?', a: 'Yes, by walking down the tree only once and comparing whole branches on the way. But the two stretches begin at different spots of their pieces, so this is hard to write down rightly. With 25 tries a question is quick enough here.' },
  ],
  related: ['turn-round-any-stretch-many-times', 'search-tree-with-all-its-versions', 'rings-that-split-and-join'],
}
