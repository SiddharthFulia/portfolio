const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const lettersOf = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// The text once more, moved to the right. What would stick out at the end is left away
const moved = (text, size, tone = {}) => ({ cells: size ? text.slice(0, text.length - size) : '', shift: size, tone })
// The piece and its copy, in the text and in the moved text below it
const found = (text, start, size) => ({
  text: { cells: text, tone: { pair: range(start, start + size), good: range(start + size, start + 2 * size) } },
  copy: moved(text, size, { pair: range(start, start + size) }),
})

export default {
  rank: 765,
  title: 'Longest piece written twice in a row',
  known: ['tandem repeats', 'rolling hash'],
  also: ['longest square substring', 'longest tandem repeat', 'repeated substring back to back', 'squares in a string'],
  level: 'very hard',
  sections: ['strings', 'binary-search'],
  tags: ['rolling hash', 'binary search', 'string matching', 'prefix sums'],
  topics: [],
  about: 'Find the longest piece of a text that is followed directly by its own copy.',

  task: [
    'Long ago books were copied by hand. A tired copyist writes a piece, looks up, loses his place and writes the same piece once more. So “starts” turns into “startarts”: the “tar” stands there twice, one right behind the other.',
    'You get the `text` he wrote, without spaces. Return the longest piece that is followed directly by its own copy. Nothing may stand between the two, and no letter may belong to both. If several pieces of this length are doubled, return the one that begins first. If no piece is doubled, return an empty text.',
  ],
  call: {
    name: 'writtenTwice',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 20000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'startarts' }, out: 'tar', why: '“tar” stands at the places 1 to 3 and again at 4 to 6. “art” is doubled too, but begins later. “tart” also comes twice, but both use the t at place 4.' },
    { in: { text: 'bookkeeper' }, out: 'o', why: 'Only single letters are doubled: o, k and e. The o comes first.' },
    { in: { text: 'decide' }, out: '', why: '“de” comes twice, but there is a “ci” between the two.' },
    { in: { text: 'pompom' }, out: 'pom', why: 'The whole text is one piece and its copy. No doubled piece can be longer than half of the text.' },
  ],
  limits: [
    { is: '1 to 20,000 letters', so: 'A piece has up to 10,000 letters. Comparing the text with itself anew for each length makes 150 million comparisons.' },
  ],
  hints: [
    'Take pieces of 3 letters. Write the text below itself, moved by 3 places. What do you see where a piece and its copy stand?',
    'A piece of 3 letters and its copy cover 6 letters. Put a post at every third place. How many posts do these 6 letters always cover?',
    'Two posts have the same letter. How far to the left and to the right do you have to look to know whether a doubled piece lies over them?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'what the copyist wrote' } },
    *steps({ text }) {
      const draw = (say, tone = {}) => ({ say, text: { cells: text, tone } })
      yield draw('The copyist wanted to write “starts”, but this is what he wrote. Which piece stands there twice in a row?')
      yield draw('“tar” stands at the places 1 to 3, and right behind it once more at 4 to 6.', { pair: [1, 2, 3], good: [4, 5, 6] })
      yield draw('Leave one of the two out, and “starts” is back.', { pair: [1, 2, 3], gone: [4, 5, 6] })
      yield draw('“art” is doubled as well, at 2 to 4 and at 5 to 7. It is just as long, but “tar” begins first.', { pair: [2, 3, 4], good: [5, 6, 7] })
      yield draw('“tart” is longer and comes twice too. But both use the t at place 4, so it was not written twice in a row.', { pair: [1, 2, 3], bad: [4], good: [5, 6, 7] })
      yield draw('No piece of 4 letters has its copy right behind it. Return “tar”.', { good: [1, 2, 3] })
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'm' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two pieces of the same length', in: { text: 'titikoko' }, breaks: 'Code that returns the last one of several equally long pieces.', catches: ['Of equally long pieces returns the last one'] },
    { name: 'All letters equal, an odd number', in: { text: 'zzzzzzz' }, breaks: 'Code that lets the piece and its copy share letters.', catches: ['Lets the piece and its copy share letters'] },
    { name: 'The copy ends the text', in: { text: 'mnpqtoto' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'It begins between two posts', in: { text: 'abcdefgdefghi' }, breaks: 'Code that looks only at pieces that begin at a post.', catches: ['Looks only at pieces that begin at a post'] },
    { name: 'A longer one behind a shorter one', in: { text: 'aabcabcd' }, breaks: 'Code that looks only at pieces that begin at a post.', catches: ['Looks only at pieces that begin at a post'] },
    { name: 'The same piece four times', in: { text: 'lalalala' }, breaks: 'Code that lets the piece and its copy share letters.', catches: ['Lets the piece and its copy share letters'] },
    { name: 'One letter too few for a copy', in: { text: 'abcabx' }, breaks: 'Code that lets other letters stand between the two.', catches: ['Lets other letters stand between the two'] },
    { name: 'One wrong letter in the copy', in: { text: 'abcdeabcxe' }, breaks: 'Code that lets other letters stand between the two.', catches: ['Lets other letters stand between the two'] },
    { name: 'Three kinds of letters, nothing doubled', in: { text: 'cbacabcbabcacbacabcacbabcb' }, breaks: 'Code that lets other letters stand between the two.', catches: ['Lets other letters stand between the two'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that looks only at pieces that begin at a post.', catches: ['Looks only at pieces that begin at a post'], near: ['text-below-itself: python'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Lay the text below itself, moved by the length” runs out of time here in Python.', catches: ['text-below-itself: python'], near: ['text-below-itself: js'] },
  ],
  random(r, n = r.int(1, 10)) {
    if (n < 12) return { text: r.word(n, r.pick(['ab', 'abc', 'abc', 'abcd'])) }
    const size = r.int(2, Math.floor(n / 3)), start = r.int(0, n - 2 * size), kinds = r.pick(['abc', 'abcdefghijklmnopqrstuvwxyz'])
    const row = [...r.word(n, kinds)]
    for (let i = start; i < start + size; i++) row[i + size] = row[i]
    if (r.chance(0.3)) row[start + size + r.int(0, size - 1)] = 'q'
    return { text: row.join('') }
  },
  // Three kinds of letters in which no piece ever stands twice in a row
  worst(n) {
    const odd = (x) => { let b = 0; for (; x; x >>= 1) b ^= x & 1; return b }
    return { text: range(0, n).map((i) => 'abc'[odd(i + 1) - odd(i) + 1]).join('') }
  },

  approaches: [
    {
      id: 'text-below-itself',
      name: 'Lay the text below itself, moved by the length',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Up to n / 2 lengths, and for each one a walk over the text. Nothing is stored except one count.',
      idea: [
        'Is a piece of 3 letters doubled somewhere? Then its first letter is equal to the one 3 places further, and so are the second and the third. So write the text below itself, moved by 3 places. Where a piece and its copy stand, **3 columns in a row have equal letters**.',
        'Walk along the columns and count: one more for equal letters, back to 0 for different ones. When the count comes to 3, the piece is found. Do this for every length, the longest possible one first. That is half of the text.',
      ],
      right: 'Equal letters in L columns in a row, moved by L, mean that L letters are repeated right behind themselves, and the other way round too. The lengths go down, so the first hit is the longest piece. The walk goes from left to right, so of this length it is the one that begins first.',
      use: 'For texts up to some thousand letters. With 20,000 letters there are 10,000 lengths, and together they make 150 million comparisons.',
      views: { text: { type: 'row', label: 'text' }, copy: { type: 'row', label: 'the text again, moved', index: false }, count: { type: 'row', label: 'equal letters in a row', index: false } },
      *steps({ text }) {
        const n = text.length, none = { cells: '', shift: 0 }
        yield { at: 'length', say: `Wanted is the longest piece with its copy right behind it. ${n < 2 ? 'One letter alone has no room for a copy.' : `The longest one possible has ${lettersOf(n >> 1)}, half of the text.`}`, vars: {}, text: { cells: text }, copy: moved(text, 0), count: none }
        for (let size = n >> 1; size > 0; size--) {
          const counts = []
          let same = 0, best = 0
          for (let i = size; i < n; i++) {
            same = text[i] === text[i - size] ? same + 1 : 0
            best = Math.max(best, same)
            counts.push(same)
            if (same < size) continue
            const start = i - 2 * size + 1, piece = text.slice(start, start + size), hit = range(i - size + 1, i + 1), count = { cells: counts, shift: size, tone: { good: hit.map((x) => x - size) } }
            yield { at: 'count', say: `Moved by ${size}: ${size === 1 ? `at place ${i} there is ${text[i]} above ${text[i]}. One equal letter is enough.` : `from place ${hit[0]} to ${i} the letters are equal, ${listed([...piece])}. The count comes to ${size}, and that is enough.`}`, vars: { size }, text: { cells: text, tone: { now: hit } }, copy: moved(text, size, { now: hit.map((x) => x - size) }), count }
            yield { at: 'found', say: `So ${quote(piece)} stands at place ${start}, and its copy right behind it at place ${start + size}. ${size === n >> 1 ? 'No longer piece is possible' : 'Longer lengths had no hit'}, so return ${quote(piece)}.`, vars: { size }, ...found(text, start, size), count }
            return piece
          }
          const equal = range(size, n).filter((i) => text[i] === text[i - size])
          yield { at: ['length', 'count'], say: `Moved by ${size}: ${best ? `at most ${best} equal ${best === 1 ? 'letter' : 'letters in a row'}, but ${size} are needed` : 'no letter has the same one below it'}. So no piece of ${lettersOf(size)} is doubled.`, vars: { size }, text: { cells: text, tone: { now: equal } }, copy: moved(text, size, { now: equal.map((i) => i - size) }), count: { cells: counts, shift: size, tone: { now: equal.map((i) => i - size) } } }
        }
        yield { at: 'none', say: 'No length has a doubled piece. Return an empty text.', vars: {}, text: { cells: text }, copy: moved(text, 0), count: none }
        return ''
      },
      code: {
        python: `
def written_twice(text):
    n = len(text)
    for size in range(n // 2, 0, -1):                     #@ length
        same = 0
        for i in range(size, n):
            same = same + 1 if text[i] == text[i - size] else 0   #@ count
            if same == size:
                return text[i - size + 1:i + 1]           #@ found
    return ""                                             #@ none
`,
        js: `
function writtenTwice(text) {
  const n = text.length;
  for (let size = n >> 1; size > 0; size--) {             //@ length
    let same = 0;
    for (let i = size; i < n; i++) {
      same = text[i] === text[i - size] ? same + 1 : 0;   //@ count
      if (same === size) {
        return text.slice(i - size + 1, i + 1);           //@ found
      }
    }
  }
  return '';                                              //@ none
}
`,
        java: `
class Solution {
  static String writtenTwice(String text) {
    int n = text.length();
    for (int size = n / 2; size > 0; size--) {            //@ length
      int same = 0;
      for (int i = size; i < n; i++) {
        same = text.charAt(i) == text.charAt(i - size) ? same + 1 : 0;   //@ count
        if (same == size) {
          return text.substring(i - size + 1, i + 1);     //@ found
        }
      }
    }
    return "";                                            //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string writtenTwice(const string& text) {
  int n = text.size();
  for (int size = n / 2; size > 0; size--) {              //@ length
    int same = 0;
    for (int i = size; i < n; i++) {
      same = text[i] == text[i - size] ? same + 1 : 0;    //@ count
      if (same == size) {
        return text.substr(i - size + 1, size);           //@ found
      }
    }
  }
  return "";                                              //@ none
}
`,
      },
    },
    {
      id: 'posts-at-equal-distance',
      name: 'Compare only at posts, then look to both sides',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'For length L there are about n / L posts. All lengths together make n + n/2 + n/3 + …, about n · log n pairs. Each pair takes two halvings of at most log n looks.',
      idea: [
        'A piece of 3 letters and its copy cover 6 letters. With a post at every third place they always cover **two neighbouring posts**, at the same spot of piece and copy.',
        'Compare only neighbouring posts. If their letters are equal, find how far the text agrees to the left and to the right of them. If both together reach the length, the piece is found.',
        'How far? Try half of the length. If the pieces are equal, try more, if not, less. To compare in one look, make them numbers, a as 01 and z as 26. Equal pieces have equal numbers. The beginning “star” is 19,200,118 and “s” is 19. Take away 19 · 1,000,000, and 200,118 is left: “tar”. So the numbers of all beginnings are enough.',
        'In a long text they get thousands of digits. So keep only the remainders by a large prime, the fingerprints. Different pieces hardly ever share one. The code counts in base 31, there `power[count]` stands for the 1,000,000.',
      ],
      right: 'A doubled piece lies over two neighbouring posts, and all its letters agree with those one length further. So the letters that agree to the left and to the right of these posts make at least its length. If they make that much, a piece and its copy are there. Lengths go down and posts go from left to right, so the first hit is the one asked for. Two different stretches with the same fingerprint are the only danger, about one in a billion for each look.',
      use: 'For long texts. With 20,000 letters there are about 190,000 pairs of posts for all lengths together, and not 150 million comparisons.',
      views: { text: { type: 'row', label: 'text, with a post at every L-th place' }, copy: { type: 'row', label: 'the text again, moved by L', index: false } },
      *steps({ text }) {
        const n = text.length
        let pairs = 0
        yield { at: 'prints', say: `Wanted is the longest piece with its copy right behind it. First write down the numbers of all beginnings: ${range(1, Math.min(n, 2) + 1).map((c) => `${quote(text.slice(0, c))} is ${Number([...text.slice(0, c)].map((x) => String(x.charCodeAt(0) - 96).padStart(2, '0')).join('')).toLocaleString('en-US')}`).join(', ')}${n > 2 ? ' and so on' : ''}.${n < 2 ? ' One letter alone has no room for a copy.' : ''}`, vars: {}, text: { cells: text }, copy: moved(text, 0) }
        for (let size = n >> 1; size > 0; size--) {
          const posts = range(0, n).filter((i) => i % size === 0), vars = { L: size }
          const draw = (at, say, tone = {}, more = {}) => ({ at, say, vars: { ...vars, ...more }, text: { cells: text, tone }, copy: moved(text, size, Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map((i) => i - size).filter((i) => i >= 0)]))) })
          const from = Math.min(1, n - 2 * size), first = Math.ceil(from / size) * size
          const step = draw('length', size === 1 ? 'Length 1: every place has a post. A letter and its copy are two equal letters side by side.' : `Length ${size}: posts at ${posts.length > 8 ? `${posts.slice(0, 3).join(', ')} … ${posts.at(-1)}` : listed(posts)}. A piece and its copy have ${2 * size} letters, so they always cover two neighbours. In the frame these are ${first} and ${first + size}.`, { pair: posts })
          if (size > 1) step.text.span = { [`${2 * size} letters`]: [from, from + 2 * size - 1] }
          yield step
          for (let p = 0; p + size < n; p += size) {
            const q = p + size
            pairs++
            if (text[p] !== text[q]) {
              // Several pairs that differ go into one picture
              const row = [q]
              while (p + 2 * size < n && text[p + size] !== text[p + 2 * size]) { p += size; pairs++; row.push(p + size) }
              const all = row.length === posts.length - 1, above = row.map((i) => `${text[i]} above ${text[i - size]}`).join(', ')
              const say = size === 1 ? `From place ${row[0] - 1} to ${row.at(-1)} no letter is equal to the next one.${all ? ' So no single letter is doubled.' : ''}`
                : all ? `Moved by ${size}, each post lies above the one before it: ${above}. ${row.length === 1 ? 'They differ' : row.length === 2 ? 'Both pairs differ' : 'All pairs differ'}, so no piece of ${size} letters is doubled.`
                  : row.length === 1 ? `Post ${row[0]} lies above post ${row[0] - size}: ${above}. They differ, so no piece of ${size} letters is doubled over these two.`
                    : `From post ${row[0] - size} to post ${row.at(-1)} no two neighbours are equal: ${above}. So nothing of ${size} letters is doubled there.`
              yield draw('differ', say, { pair: posts.filter((i) => !row.includes(i)), bad: row })
              continue
            }
            let left = 0, right = 1
            while (left < Math.min(p, size) && text[p - left - 1] === text[q - left - 1]) left++
            while (right < Math.min(n - q, size) && text[p + right] === text[q + right]) right++
            const stop = p - left - 1 >= 0 ? `, then ${text[p - left - 1]} and ${text[q - left - 1]} differ` : ', then the text begins'
            const end = right === size ? ', and more are not needed' : q + right < n ? `, then ${text[p + right]} and ${text[q + right]} differ` : ', then the text is over'
            // The looks of the halving: the numbers of both pieces, the upper one first
            const count = (a, b) => BigInt([...text.slice(a, b)].map((x) => String(x.charCodeAt(0) - 96).padStart(2, '0')).join('')).toLocaleString('en-US')
            const looks = (most, back) => {
              const out = []
              for (let low = 0, high = most; low < high;) {
                const c = (low + high + 1) >> 1, [one, two] = back ? [count(q - c, q), count(p - c, p)] : [count(q, q + c), count(p, p + c)]
                out.push(`Try ${c}: ${one === two ? `${one} both times` : `${one} and ${two}`}.`)
                if (one === two) low = c
                else high = c - 1
              }
              return out.join(' ')
            }
            const wall = [q - left - 1 >= size ? q - left - 1 : -1, right < size && q + right < n ? q + right : -1].filter((i) => i >= 0)
            const both = size === 1 ? '' : `Post ${q} lies above post ${p}, and both have ${text[p]}.`
            if (left + right < size) {
              yield draw(['left', 'right'], `${both} ${left ? `${left === 1 ? '1 letter agrees' : `${left} letters agree`}` : 'Nothing agrees'} to the left, ${right === 1 ? '1 letter' : `${right} letters`} from the post on. ${left} + ${right} is less than ${size}, so go on.`, { good: range(q - left, q + right), bad: wall }, { left, right })
              continue
            }
            if (size > 1) {
              const long = `${both} How many agree to the left? ${looks(Math.min(p, size), true)} So ${left ? `it is ${left}, ${quote(text.slice(p - left, p))}` : 'none'}.`
              const wide = `How many agree to the right, the posts included? ${looks(Math.min(n - q, size), false)} So it is ${right}, ${quote(text.slice(p, p + right))}${right === size ? ', and more are not needed' : ''}.`
              yield draw('left', p && long.length <= 170 ? long : `${both} To the left of them ${left ? `halving finds ${left === 1 ? '1 equal letter' : `${left} equal letters`}, ${quote(text.slice(p - left, p))}${stop}` : p ? `${text[p - 1]} and ${text[q - 1]} differ at once` : 'there is nothing'}.`, { now: [q], good: range(q - left, q), bad: wall.filter((i) => i < q) }, { left })
              yield draw('right', wide.length <= 170 ? wide : `To the right, the posts included, halving finds ${right === 1 ? '1 equal letter' : `${right} equal letters`}, ${quote(text.slice(p, p + right))}${end}.`, { good: range(q - left, q + right), bad: wall }, { left, right })
            }
            const start = p - left, piece = text.slice(start, start + size)
            yield { at: 'found', say: size === 1 ? `The places ${p} and ${q} both have ${text[p]}. That is a letter and its copy, the first ones from the left.` : `${left} + ${right} = ${left + right} equal letters in a row, and ${size} are needed. The piece begins ${left ? `${left} in front of post ${p}, at place ${start}` : `at post ${p}`}: ${quote(piece)}.${left + right === size + 1 ? ` The last one only says that ${quote(text.slice(start + 1, start + 1 + size))} is doubled too.` : ''}`, vars: { ...vars, left, right }, ...found(text, start, size) }
            yield { at: [], say: `Return ${quote(piece)}. ${pairs === 1 ? 'One pair of posts was' : `${pairs} pairs of posts were`} compared. In 20,000 letters it would be about 190,000, for all lengths together.`, vars: {}, ...found(text, start, size) }
            return piece
          }
        }
        yield { at: 'none', say: `${n < 2 ? 'So nothing' : 'No length has a hit, so nothing'} is doubled. Return an empty text.`, vars: {}, text: { cells: text }, copy: moved(text, 0) }
        return ''
      },
      code: {
        python: `
PRIME, BASE = 1000000007, 31


def written_twice(text):
    n = len(text)
    prints, power = [0], [1]
    for letter in text:
        prints.append((prints[-1] * BASE + ord(letter)) % PRIME)   #@ prints
        power.append(power[-1] * BASE % PRIME)

    def agree(p, q, most, back):
        low, high = 0, most
        while low < high:
            count = (low + high + 1) // 2
            a, b = (p - count, q - count) if back else (p, q)
            one = prints[a + count] - prints[a] * power[count]
            two = prints[b + count] - prints[b] * power[count]
            if (one - two) % PRIME == 0:
                low = count
            else:
                high = count - 1
        return low

    for size in range(n // 2, 0, -1):                     #@ length
        for p in range(0, n - size, size):
            q = p + size
            if text[p] != text[q]:                        #@ differ
                continue
            left = agree(p, q, min(p, size), True)        #@ left
            right = agree(p, q, min(n - q, size), False)  #@ right
            if left + right >= size:
                return text[p - left:p - left + size]     #@ found
    return ""                                             #@ none
`,
        js: `
const PRIME = 1000000007, BASE = 31;
// A product of two remainders has up to 60 bits. Two parts keep it exact.
const times = (a, b) => (((a * (b >>> 16)) % PRIME) * 65536 + a * (b & 65535)) % PRIME;

function writtenTwice(text) {
  const n = text.length, prints = [0], power = [1];
  for (let i = 0; i < n; i++) {
    prints.push((prints[i] * BASE + text.charCodeAt(i)) % PRIME);   //@ prints
    power.push((power[i] * BASE) % PRIME);
  }

  function agree(p, q, most, back) {
    let low = 0, high = most;
    while (low < high) {
      const count = (low + high + 1) >> 1;
      const a = back ? p - count : p, b = back ? q - count : q;
      const one = prints[a + count] - times(prints[a], power[count]);
      const two = prints[b + count] - times(prints[b], power[count]);
      if ((one - two) % PRIME === 0) low = count;
      else high = count - 1;
    }
    return low;
  }

  for (let size = n >> 1; size > 0; size--) {             //@ length
    for (let p = 0; p + size < n; p += size) {
      const q = p + size;
      if (text[p] !== text[q]) continue;                  //@ differ
      const left = agree(p, q, Math.min(p, size), true);  //@ left
      const right = agree(p, q, Math.min(n - q, size), false);   //@ right
      if (left + right >= size) {
        return text.slice(p - left, p - left + size);     //@ found
      }
    }
  }
  return '';                                              //@ none
}
`,
        java: `
class Solution {
  static final long PRIME = 1000000007, BASE = 31;
  static long[] prints, power;

  static int agree(int p, int q, int most, boolean back) {
    int low = 0, high = most;
    while (low < high) {
      int count = (low + high + 1) / 2;
      int a = back ? p - count : p, b = back ? q - count : q;
      long one = prints[a + count] - prints[a] * power[count] % PRIME;
      long two = prints[b + count] - prints[b] * power[count] % PRIME;
      if ((one - two) % PRIME == 0) low = count;
      else high = count - 1;
    }
    return low;
  }

  static String writtenTwice(String text) {
    int n = text.length();
    prints = new long[n + 1];
    power = new long[n + 1];
    power[0] = 1;
    for (int i = 0; i < n; i++) {
      prints[i + 1] = (prints[i] * BASE + text.charAt(i)) % PRIME;   //@ prints
      power[i + 1] = power[i] * BASE % PRIME;
    }
    for (int size = n / 2; size > 0; size--) {            //@ length
      for (int p = 0; p + size < n; p += size) {
        int q = p + size;
        if (text.charAt(p) != text.charAt(q)) continue;   //@ differ
        int left = agree(p, q, Math.min(p, size), true);  //@ left
        int right = agree(p, q, Math.min(n - q, size), false);   //@ right
        if (left + right >= size) {
          return text.substring(p - left, p - left + size);   //@ found
        }
      }
    }
    return "";                                            //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const long long PRIME = 1000000007, BASE = 31;

string writtenTwice(const string& text) {
  int n = text.size();
  vector<long long> prints = {0}, power = {1};
  for (int i = 0; i < n; i++) {
    prints.push_back((prints[i] * BASE + text[i]) % PRIME);   //@ prints
    power.push_back(power[i] * BASE % PRIME);
  }

  auto agree = [&](int p, int q, int most, bool back) {
    int low = 0, high = most;
    while (low < high) {
      int count = (low + high + 1) / 2;
      int a = back ? p - count : p, b = back ? q - count : q;
      long long one = prints[a + count] - prints[a] * power[count] % PRIME;
      long long two = prints[b + count] - prints[b] * power[count] % PRIME;
      if ((one - two) % PRIME == 0) low = count;
      else high = count - 1;
    }
    return low;
  };

  for (int size = n / 2; size > 0; size--) {              //@ length
    for (int p = 0; p + size < n; p += size) {
      int q = p + size;
      if (text[p] != text[q]) continue;                   //@ differ
      int left = agree(p, q, min(p, size), true);         //@ left
      int right = agree(p, q, min(n - q, size), false);   //@ right
      if (left + right >= size) {
        return text.substr(p - left, size);               //@ found
      }
    }
  }
  return "";                                              //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the piece and its copy share letters',
      js: `
function writtenTwice(text) {
  for (let size = text.length - 1; size > 0; size--) {
    for (let i = 0; i + size <= text.length; i++) {
      const next = text.indexOf(text.slice(i, i + size), i + 1);
      if (next > 0 && next <= i + size) return text.slice(i, i + size);
    }
  }
  return '';
}
`,
    },
    {
      name: 'Lets other letters stand between the two',
      js: `
function writtenTwice(text) {
  for (let size = text.length >> 1; size > 0; size--) {
    for (let i = 0; i + 2 * size <= text.length; i++) {
      if (text.includes(text.slice(i, i + size), i + size)) return text.slice(i, i + size);
    }
  }
  return '';
}
`,
    },
    {
      name: 'Looks only at pieces that begin at a post',
      js: `
function writtenTwice(text) {
  for (let size = text.length >> 1; size > 0; size--) {
    for (let p = 0; p + 2 * size <= text.length; p += size) {
      if (text.slice(p, p + size) === text.slice(p + size, p + 2 * size)) return text.slice(p, p + size);
    }
  }
  return '';
}
`,
    },
    {
      name: 'Of equally long pieces returns the last one',
      js: `
function writtenTwice(text) {
  for (let size = text.length >> 1; size > 0; size--) {
    for (let i = text.length - 2 * size; i >= 0; i--) {
      if (text.slice(i, i + size) === text.slice(i + size, i + 2 * size)) return text.slice(i, i + size);
    }
  }
  return '';
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the two overlap', text: 'Moved by 3, “startarts” has 4 equal letters in a row, “tart”. The piece is still only 3 letters long, because the copy begins 3 places further. The rest of the row only says that “art” is doubled as well.', wrong: 'Lets the piece and its copy share letters', shows: { text: 'startarts' } },
    { title: 'Leaving a gap', text: 'Finding the piece a second time somewhere behind the first is another question. Here the copy has to begin right where the piece ends.', wrong: 'Lets other letters stand between the two', shows: { text: 'decide' } },
    { title: 'Starting the piece at the post', text: 'The posts only say where to look. The doubled piece may begin up to L − 1 letters in front of one. Without the look to the left, only pieces that happen to begin at a post are found.', wrong: 'Looks only at pieces that begin at a post', shows: { text: 'startarts' } },
    { title: 'Going from right to left', text: 'Of several doubled pieces of the best length the first one counts. So the posts are compared from left to right, and between two posts the piece begins as far to the left as the letters agree.', wrong: 'Of equally long pieces returns the last one', shows: { text: 'bookkeeper' } },
    { title: 'Counting the post twice', text: 'If the letter at the post is counted to the left and to the right, the sum is one too high. In “abcabx” the two equal letters “ab” would then pass for three. Count it on one side only.' },
  ],
  questions: [
    { q: 'Why is no doubled piece missed when the posts stand so far apart?', a: 'A piece of L letters and its copy cover 2 · L letters in a row, and among so many there are always two places that L divides. One lies in the piece, the other at the same spot of the copy. So their letters are equal, and the look to both sides finds the rest.' },
    { q: 'Why are there so few pairs of posts?', a: 'For length 1 every place has a post, for length 2 every second one, for length 100 only every hundredth. n + n/2 + n/3 + … grows hardly faster than n itself. With 20,000 letters it is about ten times n.' },
    { q: 'Is there a long text without any doubled piece?', a: 'With two kinds of letters no: after “aba” both a and b make a double. With three kinds yes, and it can go on without end. Axel Thue proved this in 1906. Such texts are the hardest ones here, because the search never ends early.' },
    { q: 'Can it be done without the small risk of the fingerprints?', a: 'Yes. Sort all endings of the text and write down how many letters neighbours have in common. The smallest of these numbers between two endings says how far they agree. With a table for smallest numbers, that takes one step and no chance is involved. This is the look to the right. For the look to the left do the same with the text turned round.' },
    { q: 'Where is this used?', a: 'In biology. When a cell copies its DNA, it sometimes slips like the copyist and writes a short piece twice or more. How often such pieces are repeated differs from person to person, so laboratories use them to tell people apart.' },
  ],
  related: ['longest-piece-that-occurs-twice', 'are-two-pieces-of-a-text-equal', 'is-the-text-one-piece-repeated', 'find-a-word-with-up-to-k-wrong-letters'],
}
