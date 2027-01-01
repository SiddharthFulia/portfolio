const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const few = (xs) => (xs.length > 5 ? `${xs.slice(0, 4).join(', ')} and so on` : spoken(xs))
const metres = (k) => (k === 1 ? '1 metre' : `${k} metres`)
// Pieces that fit into the rope a whole number of times and are shorter than it
const piecesOf = (rope) => upTo(rope).filter((d) => d && rope % d === 0)
const allWon = (xs) => (xs.length > 2 ? 'All of these are' : xs.length > 1 ? 'Both are' : 'That is')
// The lengths 1, 2, 3 ... in rows of six
const cell = (length) => [Math.floor((length - 1) / 6), (length - 1) % 6]
const sixes = (n) => upTo(Math.ceil(n / 6)).map((r) => upTo(6).map((c) => (6 * r + c < n ? 6 * r + c + 1 : '')))
// The rope laid in two rows: metre 1 above, metre 2 below it, metre 3 above, and so on
const place = (i) => [i % 2, Math.floor(i / 2)]
const pairsOf = (n, rope, piece = 0) => ({
  rows: [0, 1].map((r) => upTo(Math.ceil(n / 2)).map((c) => (2 * c + r < rope ? 2 * c + r + 1 : ''))),
  tone: { gone: upTo(2 * Math.ceil(n / 2)).slice(rope).map(place), now: upTo(rope).slice(rope - piece).map(place), bad: (rope - piece) % 2 ? [place(rope - piece - 1)] : [] },
})

export default {
  rank: 602,
  title: 'Subtract a divisor',
  also: ['divisor game', 'game of divisors', 'odd or even game', 'subtract a factor of n'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['game theory', 'maths', 'dynamic programming', 'recursion'],
  topics: [],
  about: 'Two players in turn take a divisor away from a number. Find a short rule for who wins, and then prove that it always holds.',

  task: [
    'Two sailors have a rope that is `rope` metres long. They take turns, and in each turn one of them cuts a piece off. The length of the piece is a whole number of metres, it has to be **shorter than the rope**, and it has to fit into the rope a whole number of times. From 6 metres you may cut off 1, 2 or 3, but not 4.',
    'The piece goes overboard, and the other one goes on with the rest. Whoever cannot cut any more has lost. That happens at 1 metre, because no shorter piece is left.',
    'Both cut as cleverly as they can. Return true if that lets the sailor win who makes the first cut, and false if it is the second one.',
  ],
  call: {
    name: 'firstCutsLast',
    takes: { rope: { type: 'int', label: 'Length of the rope', min: 1, max: 3000, most: 20 } },
    gives: 'bool',
  },
  examples: [
    { in: { rope: 10 }, out: true, why: 'The first cuts off 1 metre and leaves 9. The second can cut 1 or 3 and leaves 8 or 6. However it goes on, the first always finds a good cut, and at 1 metre the second is stuck.' },
    { in: { rope: 9 }, out: false, why: 'Only 1 and 3 fit. They leave 8 or 6, and both are good for the second sailor.' },
    { in: { rope: 1 }, out: false, why: 'There is no piece shorter than 1 metre, so the first cannot cut at all.' },
  ],
  limits: [
    { is: '1 to 3,000 metres', so: 'To try every piece for every length takes 4.5 million tries at most. That is still quick, but there is a shorter way.' },
  ],
  hints: [
    'Work out by hand who wins with 1, 2, 3, 4, 5 and 6 metres. Use the results of the shorter ropes for the longer ones.',
    'Write the results in a row. What do the lost lengths have in common?',
    'Which pieces fit into a rope with an odd length? And what is left after such a cut?',
  ],
  asks: {
    views: { rope: { type: 'row', label: 'the rope, metre by metre', index: false } },
    *steps({ rope }) {
      const draw = (say, length, tone = {}) => ({ say, vars: { length }, rope: { cells: upTo(rope).map((i) => i + 1), tone: { gone: upTo(rope).slice(length), ...tone } } })
      yield draw('A rope of 10 metres. A piece may be cut off if it fits into the rope a whole number of times: here 1, 2 or 5 metres.', 10)
      yield draw('4 metres are not allowed. They fit twice into 10, but then 2 metres are left over.', 10, { bad: [6, 7, 8, 9] })
      yield draw('All 10 metres are not allowed either. The piece has to be shorter than the rope.', 10, { bad: upTo(10) })
      yield draw('Say the first cuts off 5. Then 5 metres are left, and into 5 only a piece of 1 metre fits.', 5, { now: [4] })
      yield draw('So it goes on in turn. Whoever finds a rope of 1 metre cannot cut and has lost.', 1, { bad: [0] })
      yield draw('With 10 metres the one who begins can force the win. Return true.', 10, { good: upTo(10) })
    },
  },
  cases: [
    { name: 'Two metres', in: { rope: 2 } },
    { name: 'Three metres', in: { rope: 3 } },
    { name: 'Four metres', in: { rope: 4 } },
    { name: 'Seven metres, only 1 fits', in: { rope: 7 } },
    { name: 'Many pieces fit', in: { rope: 12 } },
    { name: 'Odd with several pieces', in: { rope: 15 } },
    { name: 'A power of two', in: { rope: 16 } },
    { name: 'Twenty metres', in: { rope: 20 } },
  ],
  large: [500, 3000],
  random: (r, n) => ({ rope: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 20) }),
  worst: (n) => ({ rope: n }),

  approaches: [
    {
      id: 'try-every-cut',
      name: 'Try every cut',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'The number of calls grows slowly at first and then without limit: 16 for 10 metres, 60 for 20, but 187 million for 100 metres.',
      idea: [
        'A rope is **won** if the one who has to cut can force the win, otherwise it is **lost**. 1 metre is lost, because nothing can be cut.',
        'For a longer rope try each piece that fits. If one of them leaves a lost rope to the other one, take it: this rope is won. If all of them leave a won rope, it is lost.',
        'Whether the rest is won or lost is the same question for a shorter rope, so the function calls itself.',
      ],
      right: 'Each cut makes the rope shorter, so every game ends at 1 metre, and there the answer is certain. All pieces that fit are tried, so no good cut is missed. And a rope is called lost only if each cut really helps the other one.',
      use: 'To write down the rule of the game. Ropes that come up on several ways are worked out again each time.',
      views: { rope: { type: 'row', label: 'the rope, and the piece that is cut off', index: false }, open: { type: 'set', label: 'lengths that wait for an answer' } },
      *steps({ rope }) {
        const known = [], calls = [], open = []
        let total = 0
        const draw = (at, say, length, piece = 0, tone = 'now') => ({ at, say, vars: { length, calls: total }, rope: { cells: upTo(rope).map((i) => i + 1), tone: { gone: upTo(rope).slice(length), [tone]: upTo(length).slice(length - piece) } }, open: { cells: open, tone: { now: open.slice(-1) } } })
        yield draw('begin', `Who wins with ${metres(rope)}? Try each piece that fits, the short ones first. calls counts how many ropes are looked at.`, rope)
        let down = true
        function* visit(length) {
          open.push(length)
          if (known[length] !== undefined) {
            total += calls[length]
            yield draw(length > 1 ? ['try', known[length] ? 'won' : 'lost'] : 'lost', `${metres(length)} once more: ${known[length] ? 'won' : 'lost'}, as before. The program has not noted that, and looks at ${calls[length] === 1 ? 'this rope' : `${calls[length]} ropes`} again.`, length)
            open.pop()
            return known[length]
          }
          const before = total
          total++
          const pieces = piecesOf(length)
          if (!pieces.length && down) { down = false; if (rope > 1) yield draw('try', `Cutting off 1 metre each time leads down to a rope of 1 metre. All the lengths on the way wait for their answer.`, length) }
          let good = 0
          for (const d of pieces) if (!(yield* visit(length - d))) { good = d; break }
          known[length] = good > 0
          calls[length] = total - before
          yield draw(good ? ['try', 'won'] : 'lost', good
            ? `${metres(length)}: cut off ${good}, and ${length - good} ${length - good === 1 ? 'is' : 'are'} left. That is lost for the other one, so ${length} is won.`
            : pieces.length ? `${metres(length)}: ${pieces.length > 1 ? `the pieces ${few(pieces)} leave` : 'only 1 fits and leaves'} ${few(pieces.map((d) => length - d))}. ${allWon(pieces)} won for the other one, so ${length} is lost.` : '1 metre: no shorter piece is left. Whoever has to cut here has lost.', length, good || (pieces.at(-1) ?? 0), good ? 'good' : 'bad')
          open.pop()
          return known[length]
        }
        yield* visit(rope)
        yield draw('begin', `${metres(rope)} ${rope > 1 ? 'are' : 'is'} ${known[rope] ? 'won' : 'lost'}, so return ${known[rope]}. ${total} ${total > 1 ? 'ropes were' : 'rope was'} looked at.`, rope)
        return known[rope]
      },
      code: {
        python: `
def first_cuts_last(rope):
    def wins(length):
        for piece in range(1, length):
            if length % piece == 0:                    #@ try
                if not wins(length - piece):           #@ try
                    return True                        #@ won
        return False                                   #@ lost

    return wins(rope)                                  #@ begin
`,
        js: `
function firstCutsLast(rope) {
  function wins(length) {
    for (let piece = 1; piece < length; piece++) {
      if (length % piece === 0) {                      //@ try
        if (!wins(length - piece)) return true;        //@ try won
      }
    }
    return false;                                      //@ lost
  }

  return wins(rope);                                   //@ begin
}
`,
        java: `
class Solution {
  static boolean firstCutsLast(int rope) {
    return wins(rope);                                 //@ begin
  }

  static boolean wins(int length) {
    for (int piece = 1; piece < length; piece++) {
      if (length % piece == 0) {                       //@ try
        if (!wins(length - piece)) return true;        //@ try won
      }
    }
    return false;                                      //@ lost
  }
}
`,
        cpp: `
bool wins(int length) {
  for (int piece = 1; piece < length; piece++) {
    if (length % piece == 0) {                         //@ try
      if (!wins(length - piece)) return true;          //@ try won
    }
  }
  return false;                                        //@ lost
}

bool firstCutsLast(int rope) {
  return wins(rope);                                   //@ begin
}
`,
      },
    },
    {
      id: 'list-of-all-lengths',
      name: 'Make a list of all lengths',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the length of the rope. For each length up to n all shorter pieces are tried, which makes about n²/2 tries.',
      idea: [
        'Go through the lengths from 1 upwards and note for each one whether it is won or lost. What is left after a cut is always shorter, so its result stands in the list already.',
        'A length is won if a piece that fits leads to a lost one. If no piece does, it is lost.',
        'When the list is finished, look at it for a while. Won and lost take turns, in stripes from top to bottom. **Is that chance, or must it be so?** The next solution answers that.',
      ],
      right: 'Each length is judged by the rule of the game, with results that are certain already. The first one, 1 metre, is lost because nothing can be cut. So all the others are right as well, one after the other.',
      use: 'A good beginning for any game of this kind: make a list of the small cases by computer, and look for a rule in it.',
      views: { lengths: { type: 'grid', label: 'all lengths. Green: won, red: lost' } },
      *steps({ rope }) {
        const wins = []
        const draw = (at, say, length, left = [], arrows = []) => {
          const known = upTo(rope + 1).filter((x) => wins[x] !== undefined)
          return { at, say, vars: { length }, lengths: { rows: sixes(rope), tone: { good: known.filter((x) => wins[x]).map(cell), bad: known.filter((x) => !wins[x]).map(cell), pair: left.map(cell), now: at === 'end' ? [] : [cell(length)] }, arrows: arrows.map(([a, b]) => [cell(a), cell(b)]) } }
        }
        for (let length = 1; length <= rope; length++) {
          const pieces = piecesOf(length), good = pieces.find((d) => !wins[length - d])
          wins[length] = good !== undefined
          if (length === 1) yield draw('begin', 'Begin with 1 metre. No shorter piece is left, so whoever has to cut has lost. Mark the 1 as lost.', 1)
          else if (good) yield draw(['look', 'won'], `${length}: a piece of ${good} fits and leaves ${length - good}. That is lost for the other one, so ${length} is won.`, length, [], [[length, length - good]])
          else yield draw('look', `${length}: ${pieces.length > 1 ? `the pieces ${few(pieces)} fit and leave` : 'only a piece of 1 fits and leaves'} ${few(pieces.map((d) => length - d))}. ${allWon(pieces)} won for the other one, so ${length} is lost.`, length, pieces.map((d) => length - d))
        }
        yield draw('end', `${rope} is ${wins[rope] ? 'won' : 'lost'}, so return ${wins[rope]}.${rope > 3 ? ` Look at the list: the lost lengths are ${few(upTo(rope + 1).filter((x) => x && !wins[x]))}, all odd. The won ones are all even.` : ''}`, rope)
        return wins[rope]
      },
      code: {
        python: `
def first_cuts_last(rope):
    wins = [False] * (rope + 1)                        #@ begin
    for length in range(2, rope + 1):
        for piece in range(1, length):
            if length % piece == 0 and not wins[length - piece]:   #@ look
                wins[length] = True                    #@ won
                break
    return wins[rope]                                  #@ end
`,
        js: `
function firstCutsLast(rope) {
  const wins = Array(rope + 1).fill(false);            //@ begin
  for (let length = 2; length <= rope; length++) {
    for (let piece = 1; piece < length; piece++) {
      if (length % piece === 0 && !wins[length - piece]) {   //@ look
        wins[length] = true;                           //@ won
        break;
      }
    }
  }
  return wins[rope];                                   //@ end
}
`,
        java: `
class Solution {
  static boolean firstCutsLast(int rope) {
    boolean[] wins = new boolean[rope + 1];            //@ begin
    for (int length = 2; length <= rope; length++) {
      for (int piece = 1; piece < length; piece++) {
        if (length % piece == 0 && !wins[length - piece]) {   //@ look
          wins[length] = true;                         //@ won
          break;
        }
      }
    }
    return wins[rope];                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool firstCutsLast(int rope) {
  vector<bool> wins(rope + 1, false);                  //@ begin
  for (int length = 2; length <= rope; length++) {
    for (int piece = 1; piece < length; piece++) {
      if (length % piece == 0 && !wins[length - piece]) {   //@ look
        wins[length] = true;                           //@ won
        break;
      }
    }
  }
  return wins[rope];                                   //@ end
}
`,
      },
    },
    {
      id: 'odd-or-even',
      name: 'Only ask whether the length is even',
      time: 'O(1)', space: 'O(1)',
      cost: 'One division by 2, however long the rope is.',
      idea: [
        'The list says: even lengths are won, odd ones are lost. A pattern in a list is not a proof, so let us find the reason. It has two halves.',
        '**From an even rope you can always leave an odd one.** Cut off 1 metre, because 1 fits into every rope.',
        '**From an odd rope you always leave an even one.** Lay the rope in pairs: with an odd length one metre has no partner. A piece of even length consists of whole pairs, so it can never fill an odd rope. Only odd pieces fit, and odd minus odd is even.',
      ],
      right: 'So whoever has an even rope cuts off 1 metre each time. The other one then always has an odd rope, and whatever they do, the next one is even again. The rope gets shorter with each cut, and at the end 1 metre is left. 1 is odd, so it is the other one who is stuck. If the rope is odd at the start, the second sailor does the same.',
      use: 'Whenever you can say why it holds. The way there is worth remembering: small cases, a list, a guess, and then a proof.',
      views: { rope: { type: 'grid', label: 'in pairs. Red: a metre without partner' } },
      *steps({ rope }) {
        const draw = (say, length, piece = 0) => ({ at: 'even', say, vars: { length }, rope: pairsOf(rope, length, piece) })
        const even = rope % 2 === 0
        yield draw(even ? `Lay the rope in pairs. All ${rope} metres have a partner, so the length is even. We follow the first sailor, who cuts off 1 metre each time.` : `Lay the rope in pairs. ${rope === 1 ? 'The only metre has no partner' : 'One metre has no partner'}, so the length is odd.${rope > 1 ? ' Now see what the first sailor can do about it.' : ''}`, rope)
        let length = rope, first = true
        while (length > 1) {
          const pieces = piecesOf(length), who = first ? 'first' : 'second'
          if (length % 2 === 0) {
            yield draw(`${metres(length)}, an even rope for the ${who}: cut off 1. Then ${length - 1} ${length === 2 ? 'is' : 'are'} left, and one metre has no partner.`, length, 1)
            length--
          } else {
            const piece = pieces.at(-1)
            yield draw(`${metres(length)}, an odd rope for the ${who}: only ${pieces.length > 1 ? `the odd pieces ${few(pieces)} fit` : '1 fits'}. ${pieces.length > 1 ? `Say it is ${piece}. ` : ''}Odd minus odd is even: ${length - piece} are left.`, length, piece)
            length -= piece
          }
          first = !first
        }
        yield draw(`1 metre is left, and the ${first ? 'first' : 'second'} has to cut. That is not possible. ${rope} is ${even ? 'even' : 'odd'}, so return ${even}.`, 1)
        return even
      },
      code: {
        python: `
def first_cuts_last(rope):
    return rope % 2 == 0                               #@ even
`,
        js: `
function firstCutsLast(rope) {
  return rope % 2 === 0;                               //@ even
}
`,
        java: `
class Solution {
  static boolean firstCutsLast(int rope) {
    return rope % 2 == 0;                              //@ even
  }
}
`,
        cpp: `
bool firstCutsLast(int rope) {
  return rope % 2 == 0;                                //@ even
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both cut off the longest piece every time',
      js: `
function firstCutsLast(rope) {
  let cuts = 0;
  while (rope > 1) {
    let piece = Math.floor(rope / 2);
    while (rope % piece !== 0) piece--;
    rope -= piece;
    cuts++;
  }
  return cuts % 2 === 1;
}
`,
    },
    {
      name: 'Takes prime numbers for the lost lengths',
      js: `
function firstCutsLast(rope) {
  if (rope < 2) return false;
  for (let d = 2; d * d <= rope; d++) if (rope % d === 0) return true;
  return false;
}
`,
    },
    {
      name: 'Counts how many pieces fit',
      js: `
function firstCutsLast(rope) {
  let fit = 0;
  for (let piece = 1; piece < rope; piece++) if (rope % piece === 0) fit++;
  return fit % 2 === 1;
}
`,
    },
    {
      name: 'Allows the whole rope as a piece',
      js: `
function firstCutsLast(rope) {
  const wins = Array(rope + 1).fill(false);
  for (let length = 1; length <= rope; length++) {
    for (let piece = 1; piece <= length; piece++) {
      if (length % piece === 0 && !wins[length - piece]) wins[length] = true;
    }
  }
  return wins[rope];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always cutting off as much as possible', text: 'From 4 metres the longest piece is 2. That leaves 2 metres, and the other one cuts once more and wins. A cut of 1 leaves 3, and then the other one has only one cut, too. What counts is what you leave, not how much you cut.', wrong: 'Lets both cut off the longest piece every time', shows: { rope: 4 } },
    { title: 'Guessing the rule too early', text: 'After 3, 5 and 7 it looks as if the prime numbers were lost. But 2 is a prime number and won, and 9 is none and lost. Look at a longer piece of the list, and then ask why the rule should hold.', wrong: 'Takes prime numbers for the lost lengths', shows: { rope: 9 } },
    { title: 'Counting the possible cuts', text: 'With 4 metres two pieces fit, 1 and 2, and still the first wins. Many or few cuts do not matter: one good one is enough.', wrong: 'Counts how many pieces fit', shows: { rope: 4 } },
    { title: 'Forgetting that the piece has to be shorter', text: 'Every number divides itself. If the whole rope were allowed as a piece, the first would take it at once and win every game.', wrong: 'Allows the whole rope as a piece', shows: { rope: 3 } },
  ],
  questions: [
    { q: 'Is 1 metre the only good cut?', a: 'No. Every odd piece that fits into an even rope is good, because it leaves an odd rope. With 10 metres that is 5 as well. But 1 always fits, so you never have to search.' },
    { q: 'Why can no even piece fit into an odd rope?', a: 'A piece with an even length consists of pairs. Lay it down as often as you like, there are only pairs, so the whole length is even. If a rope is odd, no even piece can fill it.' },
    { q: 'Why can I trust this pattern, when other games break theirs?', a: 'Because there is a reason that holds for every length. In the game with square numbers a pattern holds up to 24 and is wrong from 25 on, and nobody could have given a reason for it. As long as you have none, work out each case.' },
    { q: 'What if the one who cannot cut any more wins?', a: 'Then 1 and 3 metres are won and 2 is lost. From 4 on everything is as before: even is won, odd is lost. The proof is the same, only the first few lengths have to be worked out by hand.' },
    { q: 'How long can the game last?', a: 'With n metres at most n − 1 cuts, if both cut off 1 metre each time. Larger pieces make it shorter, but they never change who wins if the one with the even rope pays attention.' },
  ],
  related: ['take-a-square-number', 'take-one-to-k-stones'],
}
