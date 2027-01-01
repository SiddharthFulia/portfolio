const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const turn = (text, start) => text.slice(start) + text.slice(0, start)
const agree = (a, b) => { let k = 0; while (k < a.length && a[k] === b[k]) k++; return k }
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The letters around a circle, clockwise from the top, with their places as notes
const ring = (text, tone = {}) => {
  const n = text.length, places = range(0, n)
  return { nodes: [...text], edges: places.map((i) => [i, (i + 1) % n]), pos: places.map((i) => [1 + Math.sin((2 * Math.PI * i) / n), 1 - Math.cos((2 * Math.PI * i) / n)]), notes: Object.fromEntries(places.map((i) => [i, i])), tone }
}

export default {
  rank: 591,
  title: 'First turn in the dictionary',
  known: ["Booth's algorithm", 'minimal rotation'],
  also: ['lexicographically minimal string rotation', 'least rotation', 'smallest cyclic shift', 'necklace'],
  level: 'medium',
  sections: ['strings'],
  tags: ['string matching', 'two pointers'],
  topics: ['kmp'],
  about: 'A word is written around a ring. Where do you have to start reading so that it comes first in the dictionary?',

  task: [
    'A goldsmith engraves words around rings, without a mark where they begin. In the catalogue every ring should stand under one name only. So each start is tried, and the way of reading that comes first in the dictionary becomes the name.',
    'You get the engraving as a `text`, read from any place. A turn begins at some place, goes on to the end and then from the front up to the letter before that place. Return the place at which the first turn in dictionary order begins. If several turns are equal, return the smallest place.',
  ],
  call: {
    name: 'firstTurn',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'salatala' }, out: 5, why: 'From place 5 the ring reads “alasalat”. From place 1 it reads “alatalas”, and that comes later, because s stands before t.' },
    { in: { text: 'tartar' }, out: 1, why: 'The turns from 1 and from 4 both read “artart”, and nothing comes before it. The smaller place counts.' },
    { in: { text: 'zebra' }, out: 4, why: 'There is only one a, and the turn from there reads “azebr”.' },
  ],
  limits: [
    { is: '1 to 50,000 letters from a to z', so: 'There are as many turns as letters, and each is as long as the text. Comparing them all can take over a billion steps.' },
  ],
  hints: [
    'You need not write the turns down. Which letter is number k of the turn that begins at place 5?',
    'Compare two turns letter by letter. Say the first three letters agree and the fourth ones differ. One of the two starts is out. What about the start right behind it?',
    'Hold the start behind the loser against the start behind the winner. Which letters do these two turns have in common, and where do they differ?',
  ],
  asks: {
    views: { ring: { type: 'graph', label: 'the ring, read clockwise', directed: true }, read: { type: 'row', label: 'what you read', index: false } },
    *steps({ text }) {
      const n = text.length, from = (start, tone = {}) => ({ ring: ring(text, { now: [start] }), read: { cells: turn(text, start), tone } })
      yield { say: 'The word goes around the ring. The numbers are the places, but nothing shows where to begin.', ring: ring(text), read: { cells: Array(n).fill('') } }
      yield { say: 'Begin at place 1, the orange letter, and go round once: “alatalas”.', ...from(1) }
      yield { say: 'From place 5 you read “alasalat”. It comes earlier in the dictionary: behind “ala” stands s, not t.', ...from(5, { good: [0, 1, 2, 3] }) }
      yield { say: 'From place 7 the reading is not over after the last a. It goes on at the front, “asalatal”, and that comes later.', ...from(7, { bad: [0, 1] }) }
      yield { say: 'None of the 8 turns comes before “alasalat”. Return the place where it begins, 5.', ...from(5, { good: range(0, n) }) }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All letters equal', in: { text: 'eeeeeee' }, breaks: 'Code that returns the last of several equal turns.', catches: ['Stops at the end of the text and does not go round', 'Returns the last of several equal turns'] },
    { name: 'The text itself is the first turn', in: { text: 'aabab' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The last place wins', in: { text: 'bcbcba' }, breaks: 'Code that skips as far behind the winner as behind the loser.', catches: ['Skips as far behind the winner as behind the loser'] },
    { name: 'Falling letters', in: { text: 'zyxwvuts' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The end joins the front', in: { text: 'aabaa' }, breaks: 'Code that stops at the end of the text and does not go round.', catches: ['Stops at the end of the text and does not go round', 'Takes the first place with the smallest letter'] },
    { name: 'Decided by the last letter', in: { text: 'abababac' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'A long common beginning', in: { text: 'nabcabcabdabcabcabe' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'A better start within what was compared', in: { text: 'nonona' }, breaks: 'Code that skips as far behind the winner as behind the loser.', catches: ['Skips as far behind the winner as behind the loser'] },
    { name: 'The winner loses right away', in: { text: 'ababa' }, breaks: 'Code that takes the first place with the smallest letter.', catches: ['Takes the first place with the smallest letter', 'Skips as far behind the winner as behind the loser'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that takes the first place with the smallest letter, or that skips as far behind the winner as behind the loser.', catches: ['Takes the first place with the smallest letter', 'Skips as far behind the winner as behind the loser'], near: ['every-turn: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare every turn with the best so far” runs out of time here.', catches: ['every-turn'] },
  ],
  random(r, n = r.int(1, 8)) {
    const big = n > 20, piece = r.word(r.int(1, big ? 60 : 3), big ? 'abcd' : 'ab'), letters = [...piece.repeat(Math.ceil(n / piece.length))].slice(0, n)
    for (let k = 0; k < (big ? 3 : r.int(0, 2)); k++) letters[r.int(0, n - 1)] = r.pick(['a', 'b', 'c'])
    return { text: letters.join('') }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b` }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Compare every turn with the best so far',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n − 1 comparisons of two turns, and each one can run over up to n equal letters. The doubled text takes 2n letters.',
      idea: [
        'Keep the place of the best turn so far, at first place 0. Go through all other places and read both turns side by side until two letters differ. If the new one has the smaller letter there, it becomes the best.',
        'Going round needs no turning: write the text twice in a row. Then the turn from place 5 is the 8 letters from place 5 on.',
      ],
      right: 'At the first letter that differs the dictionary decides, whatever follows. Every place is compared with the best before it, so in the end none can be better. An equal turn does not replace the best one, so the smallest place stays.',
      use: 'For words, and whenever two turns differ after a few letters.',
      views: { text: { type: 'row', label: 'text' }, a: { type: 'row', label: 'turn from best', index: false }, b: { type: 'row', label: 'turn from start', index: false } },
      *steps({ text }) {
        const n = text.length
        let best = 0
        yield { at: 'begin', say: `Wanted is the place where the first turn begins. Take place 0, ${quote(text)}, as the best for now.`, vars: { best }, text: { cells: text, at: { best } }, a: { cells: text }, b: { cells: Array(n).fill('') } }
        for (let start = 1; start < n; start++) {
          const a = turn(text, best), b = turn(text, start), k = agree(a, b), same = k === n, better = !same && b[k] < a[k], old = best
          if (better) best = start
          yield { at: better ? ['compare', 'better'] : 'compare', say: `${quote(b)} from ${start}: ${same ? `the same as from ${old}. The smaller place stays.` : `${k ? `${quote(b.slice(0, k))} agrees, then ` : ''}${b[k]} stands ${better ? 'before' : 'behind'} ${a[k]}. ${better ? `So ${start} is the best now.` : `${old} stays the best.`}`}`, vars: { best, start }, text: { cells: text, at: { best, start } }, a: { cells: a, tone: { pair: range(0, k), [better ? 'bad' : 'good']: same ? [] : [k] } }, b: { cells: b, tone: { pair: range(0, k), [better ? 'good' : 'bad']: same ? [] : [k] } } }
        }
        yield { at: 'end', say: `All places are tried. The first turn is ${quote(turn(text, best))}, and it begins at ${best}.`, vars: { best }, text: { cells: text, at: { best } }, a: { cells: turn(text, best), tone: { good: range(0, n) } }, b: { cells: Array(n).fill(''), tone: {} } }
        return best
      },
      code: {
        python: `
def first_turn(text):
    n, ring = len(text), text + text
    best = 0                                              #@ begin
    for start in range(1, n):
        k = 0
        while k < n and ring[best + k] == ring[start + k]:   #@ compare
            k += 1
        if k < n and ring[start + k] < ring[best + k]:
            best = start                                  #@ better
    return best                                           #@ end
`,
        js: `
function firstTurn(text) {
  const n = text.length, ring = text + text;
  let best = 0;                                           //@ begin
  for (let start = 1; start < n; start++) {
    let k = 0;
    while (k < n && ring[best + k] === ring[start + k]) k++;   //@ compare
    if (k < n && ring[start + k] < ring[best + k]) {
      best = start;                                       //@ better
    }
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int firstTurn(String text) {
    int n = text.length(), best = 0;                      //@ begin
    String ring = text + text;
    for (int start = 1; start < n; start++) {
      int k = 0;
      while (k < n && ring.charAt(best + k) == ring.charAt(start + k)) k++;   //@ compare
      if (k < n && ring.charAt(start + k) < ring.charAt(best + k)) {
        best = start;                                     //@ better
      }
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int firstTurn(const string& text) {
  int n = text.size(), best = 0;                          //@ begin
  string ring = text + text;
  for (int start = 1; start < n; start++) {
    int k = 0;
    while (k < n && ring[best + k] == ring[start + k]) k++;   //@ compare
    if (k < n && ring[start + k] < ring[best + k]) {
      best = start;                                       //@ better
    }
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'two-candidates',
      name: 'Two candidates, and one difference rules out many',
      time: 'O(n)', space: 'O(n)',
      cost: 'With each comparison the sum of `best`, `other` and `k` grows by at least one, and it stays below 3n. Without the doubled text, with the remainder of the place by n, only three numbers are needed.',
      idea: [
        'Hold two turns side by side, from `best` and from `other`. Say k letters agree and then `other` has the larger letter. So the turn from `other` loses.',
        'Now begin one letter later in both. The remaining k − 1 letters still agree, and then the same two letters differ. So `other` + 1 loses against `best` + 1, and so on: each of the k + 1 starts from `other` up to the difference loses against its partner. None of them can be first, so skip them all.',
        'If `best` has the larger letter, the same holds the other way round: the k + 1 starts from `best` on are out. The next candidate is `other`, or the first place behind the stretch that is out, whichever lies further right.',
        'All places before `other` are out, except `best`. When `other` reaches the end, `best` is the answer.',
      ],
      right: 'A place is skipped only if some turn comes strictly before its own. The first turn in the dictionary has none before it, so its place is never skipped. If two turns agree in all n letters, the text repeats itself after that distance, and all later turns were seen already. The candidate further left stays then, and that is the smallest place.',
      use: 'For long texts and for many rings, since each letter is read a few times only. It is also short enough to write from memory.',
      views: { text: { type: 'row', label: 'text' }, a: { type: 'row', label: 'turn from best', index: false }, b: { type: 'row', label: 'turn from other', index: false } },
      *steps({ text }) {
        const n = text.length, empty = { cells: Array(n).fill(''), tone: {} }
        let best = 0, other = 1
        const out = () => range(0, Math.min(other, n)).filter((i) => i !== best), at = () => (other < n ? { best, other } : { best })
        yield { at: 'begin', say: n > 1 ? 'Wanted is the place of the first turn. Hold two candidates side by side, the turns from 0 and from 1.' : 'With one letter there is only one turn.', vars: { best, other }, text: { cells: text, at: at() }, a: n > 1 ? { cells: turn(text, best) } : empty, b: n > 1 ? { cells: turn(text, other) } : empty }
        while (other < n) {
          const a = turn(text, best), b = turn(text, other), k = agree(a, b)
          if (k === n) {
            yield { at: 'same', say: `The turns from ${best} and ${other} agree in all ${n} letters. The text repeats itself, so later places bring nothing new, and ${best} is smaller.`, vars: { best, other, k }, text: { cells: text, at: at(), tone: { gone: out() } }, a: { cells: a, tone: { pair: range(0, n) } }, b: { cells: b, tone: { pair: range(0, n) } } }
            break
          }
          const stays = a[k] < b[k], loser = stays ? other : best, winner = stays ? best : other, lost = range(loser, loser + k + 1).filter((i) => i < n), before = out()
          const next = stays ? [best, other + k + 1] : [Math.max(other, best + k + 1), Math.max(other, best + k + 1) + 1]
          const rows = { a: { cells: a, tone: { pair: range(0, k), [stays ? 'good' : 'bad']: [k] } }, b: { cells: b, tone: { pair: range(0, k), [stays ? 'bad' : 'good']: [k] } } }
          const first = { text: { cells: text, at: at(), tone: { gone: before, bad: k ? [loser] : lost } }, ...rows }
          const more = lost.length > 1, move = stays ? 'stay' : 'change'
          yield { at: !k ? move : more ? 'same' : ['same', move], say: k ? `From ${best} and ${other}: ${quote(a.slice(0, k))} agrees, then ${a[k]} and ${b[k]} differ. ${stays ? a[k] : b[k]} is smaller, so the turn from ${loser} loses${more ? '' : ', and no place is left behind it'}.` : `From ${best} and ${other}: already the first letters differ, ${a[0]} and ${b[0]}. The turn from ${loser} loses, and only this one.`, vars: { best, other, k }, ...first }
          if (more) yield { at: move, say: `Begin ${lost.length === 2 ? '1 letter' : `1 to ${lost.length - 1} letters`} later in both: the same two letters decide. So ${lost.length < 5 ? listed(lost.slice(1).map((i) => `${i} loses to ${(i - loser + winner) % n}`)) : `${lost[1]} to ${lost.at(-1)} lose too`}. ${lost.length === 2 ? 'Both starts are' : `All ${lost.length} starts are`} out.`, vars: { best, other, k }, text: { cells: text, at: at(), tone: { gone: before.filter((i) => !lost.includes(i)), bad: lost } }, a: { ...rows.a, tone: { ...rows.a.tone, pair: range(1, k), gone: [0] } }, b: { ...rows.b, tone: { ...rows.b.tone, pair: range(1, k), gone: [0] } } }
          ;[best, other] = next
        }
        yield { at: 'end', say: `All other places are out. The first turn is ${quote(turn(text, best))}, and it begins at ${best}.`, vars: { best }, text: { cells: text, at: { best }, tone: { good: [best], gone: range(0, n).filter((i) => i !== best) } }, a: { cells: turn(text, best), tone: { good: range(0, n) } }, b: empty }
        return best
      },
      code: {
        python: `
def first_turn(text):
    n, ring = len(text), text + text
    best, other, k = 0, 1, 0                              #@ begin
    while other < n and k < n:
        a, b = ring[best + k], ring[other + k]
        if a == b:
            k += 1                                        #@ same
            continue
        if a < b:
            other += k + 1                                #@ stay
        else:
            best = max(other, best + k + 1)               #@ change
            other = best + 1
        k = 0
    return best                                           #@ end
`,
        js: `
function firstTurn(text) {
  const n = text.length, ring = text + text;
  let best = 0, other = 1, k = 0;                         //@ begin
  while (other < n && k < n) {
    const a = ring[best + k], b = ring[other + k];
    if (a === b) {
      k++;                                                //@ same
      continue;
    }
    if (a < b) {
      other += k + 1;                                     //@ stay
    } else {
      best = Math.max(other, best + k + 1);               //@ change
      other = best + 1;
    }
    k = 0;
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int firstTurn(String text) {
    int n = text.length();
    String ring = text + text;
    int best = 0, other = 1, k = 0;                       //@ begin
    while (other < n && k < n) {
      char a = ring.charAt(best + k), b = ring.charAt(other + k);
      if (a == b) {
        k++;                                              //@ same
        continue;
      }
      if (a < b) {
        other += k + 1;                                   //@ stay
      } else {
        best = Math.max(other, best + k + 1);             //@ change
        other = best + 1;
      }
      k = 0;
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int firstTurn(const string& text) {
  int n = text.size();
  string ring = text + text;
  int best = 0, other = 1, k = 0;                         //@ begin
  while (other < n && k < n) {
    char a = ring[best + k], b = ring[other + k];
    if (a == b) {
      k++;                                                //@ same
      continue;
    }
    if (a < b) {
      other += k + 1;                                     //@ stay
    } else {
      best = max(other, best + k + 1);                    //@ change
      other = best + 1;
    }
    k = 0;
  }
  return best;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the end of the text and does not go round',
      js: `
function firstTurn(text) {
  let best = 0;
  for (let i = 1; i < text.length; i++) if (text.slice(i) < text.slice(best)) best = i;
  return best;
}
`,
    },
    {
      name: 'Takes the first place with the smallest letter',
      js: `
function firstTurn(text) {
  let best = 0;
  for (let i = 1; i < text.length; i++) if (text[i] < text[best]) best = i;
  return best;
}
`,
    },
    {
      name: 'Returns the last of several equal turns',
      js: `
function firstTurn(text) {
  const turn = (i) => text.slice(i) + text.slice(0, i);
  let best = 0;
  for (let i = 1; i < text.length; i++) if (turn(i) <= turn(best)) best = i;
  return best;
}
`,
    },
    {
      name: 'Skips as far behind the winner as behind the loser',
      js: `
function firstTurn(text) {
  const n = text.length, ring = text + text;
  let best = 0, other = 1, k = 0;
  while (other < n && k < n) {
    if (ring[best + k] === ring[other + k]) { k++; continue; }
    if (ring[best + k] > ring[other + k]) best = other;
    other += k + 1;
    k = 0;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the end of the text', text: 'The endings of the text are not its turns. From place 7 of “salatala” only a is left, and as an ending it would come first. As a turn it goes on with “salatal”.', wrong: 'Stops at the end of the text and does not go round', shows: { text: 'salatala' } },
    { title: 'Deciding by the first letter', text: 'The smallest letter often occurs several times. Then the letters behind it decide, and it can take up to n of them.', wrong: 'Takes the first place with the smallest letter', shows: { text: 'abaa' } },
    { title: 'Mixing up equal and smaller', text: 'If a text consists of one piece again and again, several turns are equal. Change over only if the new one is really smaller, so that the smallest place stays.', wrong: 'Returns the last of several equal turns', shows: { text: 'tartar' } },
    { title: 'Skipping places that nobody ruled out', text: 'Only the starts behind the loser are out. If `best` loses, the places right behind `other` were never compared with anything smaller, so `other` has to begin again directly behind the new `best`.', wrong: 'Skips as far behind the winner as behind the loser', shows: { text: 'momoma' } },
    { title: 'Running for ever on equal turns', text: 'If all letters are equal, no two letters ever differ. So the loop also has to end when k reaches n: then both turns are the same, and nothing better comes later.' },
  ],
  questions: [
    { q: 'What is the first turn good for?', a: 'It is a name that does not depend on where you begin. Two words are turns of each other exactly if their first turns are equal. So thousands of rings can be put into groups with a map, without comparing each with each. Chemists name ring-shaped molecules in the same way.' },
    { q: "Is this Booth's algorithm?", a: 'Booth solved the same question in 1980 with a table of borders like the one of Knuth, Morris and Pratt, built while walking over the doubled text. The way with two candidates came a little later. It has the same running time and needs only three numbers.' },
    { q: 'Why is it linear although `k` falls back to 0?', a: 'Because the k letters are not lost. After k equal letters one of the two candidates moves on by k + 1 places. So the sum of `best`, `other` and `k` grows with every comparison, and it cannot get beyond 3n.' },
    { q: 'How do I find the last turn in the dictionary?', a: 'Swap the comparison: then the candidate with the smaller letter loses. All the rest stays, because skipping only uses that the same two letters decide.' },
    { q: 'Could I sort all turns instead?', a: 'Yes, ranks for 1, 2, 4, 8 letters work for turns too, with places counted round the ring. That gives the order of all turns in O(n log n) or a little more. For the first one alone it is too much work.' },
  ],
  related: ['is-one-word-a-turn-of-the-other', 'sort-all-endings-of-a-text', 'is-the-text-one-piece-repeated'],
}
