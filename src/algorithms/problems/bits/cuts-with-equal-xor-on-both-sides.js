const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const waysOf = (n) => (n === 1 ? '1 way' : `${n} ways`)
const cardsOf = (x) => { const all = range(0, 31).filter((p) => Math.floor(x / 2 ** p) % 2).reverse(); return all.length > 3 ? `${all.length} cards` : all.length > 1 ? `the cards ${listed(all.map((p) => 2 ** p))}` : `the card ${x}` }
const often = (n) => (n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const xorOf = (xs) => xs.reduce((a, x) => a ^ x, 0)
const digits = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)

// Rows of cards below each other: their sum first, then a 1 for every card that lies face up
function table(moves) {
  const width = Math.max(3, Math.max(...moves).toString(2).length)
  return { width, top: ['sum', ...range(0, width).map((c) => `${2 ** (width - 1 - c)}`)], line: (x) => (x === null ? Array(width + 1).fill('') : [x, ...digits(x, width)]), up: (r, x) => digits(x, width).flatMap((d, c) => (d ? [[r, c + 1]] : [])) }
}

export default {
  rank: 806,
  title: 'Cuts with equal XOR on both sides',
  known: ['prefix XOR'],
  also: ['count triplets that can form two arrays of equal xor', 'subarrays with xor zero'],
  level: 'medium',
  tags: ['bit tricks', 'prefix sums', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Choose a stretch of a list and cut it in two. In how many ways does XOR give the same result for both parts?',

  task: [
    'For a card trick two equal rows of cards lie on the table, all face down. The cards are worth 1, 2, 4, 8 and so on. A move turns over some cards of a row, and its number is the sum of what they are worth: the move 5 turns over the cards 4 and 1. A card that is turned over twice lies face down again.',
    '`moves` is a list of moves. Choose a stretch of it, at least two moves in a row, and cut it into two parts. The magician plays the first part on her row, and her assistant plays the second part on his. The trick works if both rows look the same in the end.',
    'In how many ways can you choose the stretch and the cut so that it works? The same stretch with another cut is another way. In numbers: the moves of a part are combined with XOR, written `^`, and both parts have to give the same result.',
  ],
  call: {
    name: 'countWays',
    takes: { moves: { type: 'int[]', label: 'Moves', min: 0, max: 1000000000, least: 1, upTo: 40000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { moves: [5, 3, 3, 5, 3, 6] }, out: 10, why: 'Four stretches work, each with every cut: [3, 3] has 1 cut, [5, 3, 6] has 2, [5, 3, 3, 5] has 3 and [3, 3, 5, 3, 6] has 4. Together that is 10.' },
    { in: { moves: [1, 2, 3] }, out: 2, why: 'She plays 1 and he plays 2 and 3, or she plays 1 and 2 and he plays 3. Both times the two rows look the same.' },
    { in: { moves: [4, 2, 1] }, out: 0, why: 'Every move turns over a card that no other move touches. So the two rows can never look the same.' },
  ],
  limits: [
    { is: '1 to 40,000 moves', so: 'That makes 800 million stretches, and most of them have many cuts. The answer can have 14 digits, so it needs 64 bits.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'That is 30 cards, and a row of them can have over a billion different looks. So keep only the looks that really come up.' },
  ],
  hints: [
    'Take one stretch and move the cut by one place. Which cards change in her row, and which in his?',
    'Now think of both parts played on one single row. How does it look in the end if the trick works?',
    'So the cut does not matter, only the stretch and its length. Play all moves on one row and write down how it looks after each of them. Where do you see the stretches that work?',
  ],
  asks: {
    views: { moves: { type: 'row', label: 'moves' }, rows: { type: 'grid', label: 'both rows, a 1 is a card face up' } },
    *steps({ moves }) {
      const { top, line, up } = table(moves)
      const draw = (say, tone, hers, his, look = 'pair') => ({ say, moves: { cells: moves, tone }, rows: { rows: [line(hers), line(his)], top, left: ['hers', 'his'], tone: { [look]: [...up(0, hers), ...up(1, his)] } } })
      yield draw('Six moves. The 5 turns over the cards 4 and 1. The 3 turns over 2 and 1, and the 6 turns over 4 and 2. Both rows lie face down.', {}, 0, 0)
      yield draw('Take the stretch 5, 3, 6 and cut it behind the 5. She plays the 5, and her cards 4 and 1 lie face up.', { now: [3], pair: [4, 5] }, 5, 0)
      yield draw('He plays the 3 and the 6. His card 2 was turned over twice and lies face down again. Both rows look the same: one way.', { good: [3, 4, 5] }, 5, 5, 'good')
      yield draw('Cut the same stretch behind the 3. She plays 5 and 3: card 1 goes back down, and 4 and 2 lie face up. He plays the 6. The rows are equal: another way.', { good: [3, 4, 5] }, 6, 6, 'good')
      yield draw('The stretch 3, 5 does not work. She turns over 2 and 1, he turns over 4 and 1, and the rows look different.', { bad: [2, 3] }, 3, 5, 'bad')
      yield draw('Both have to play at least one move. Count all ways to choose a stretch and a cut. Here there are 10.', {}, 0, 0)
    },
  },
  hidden: [
    { name: 'One move cannot be cut', in: { moves: [6] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One move that turns over nothing', in: { moves: [0] }, breaks: 'Code that counts every stretch once, whatever its cuts.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them'] },
    { name: 'The same move twice', in: { moves: [9, 9] }, breaks: 'Code that forgets the moment before the first move.', catches: ['Counts the moves of a stretch, not the gaps between them', 'Forgets the moment before the first move'] },
    { name: 'Two different moves', in: { moves: [9, 8] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Moves that turn over nothing', in: { moves: [0, 0, 0, 0] }, breaks: 'Code that looks only at the last moment with the same look.', catches: ['Counts the moves of a stretch, not the gaps between them', 'Looks only at the last moment with the same look', 'Forgets the moment before the first move'] },
    { name: 'Only the whole list works', in: { moves: [1, 2, 4, 8, 15] }, breaks: 'Code that counts the moves of a stretch, not the gaps between them.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them', 'Forgets the moment before the first move'] },
    { name: 'Equal sums, but different cards', in: { moves: [2, 2, 1, 3, 4] }, breaks: 'Code that counts every stretch once, whatever its cuts.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them', 'Forgets the moment before the first move'] },
    { name: 'The same look again and again', in: { moves: [7, 7, 7, 7, 7] }, breaks: 'Code that looks only at the last moment with the same look, or that forgets the moment before the first move.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them', 'Looks only at the last moment with the same look', 'Forgets the moment before the first move'] },
    { name: 'It works only behind the beginning', in: { moves: [8, 1, 2, 3, 4] }, breaks: 'Code that counts the moves of a stretch, not the gaps between them.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them'] },
    { name: 'The largest numbers', in: { moves: [1000000000, 536870912, 463129088, 1] }, breaks: 'Code that counts every stretch once, whatever its cuts.', catches: ['Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them', 'Forgets the moment before the first move'] },
    { name: 'Random, size 40,000', size: 40000, make: 'random', breaks: 'Ways that are right but too slow. “Try every stretch with every cut” and “Forget the cut: all of them work, or none” run out of time here in some languages.', catches: ['every-stretch: python', 'every-cut', 'Counts every stretch once, whatever its cuts', 'Counts the moves of a stretch, not the gaps between them', 'Looks only at the last moment with the same look', 'Forgets the moment before the first move'], near: ['every-stretch: js, java, cpp'] },
    { name: 'Hardest, size 40,000', size: 40000, make: 'worst', breaks: '“Try every stretch with every cut” and “Forget the cut: all of them work, or none” run out of time here in some languages.', catches: ['every-cut', 'every-stretch: js, python', 'Counts every stretch once, whatever its cuts', 'Looks only at the last moment with the same look', 'Forgets the moment before the first move'], near: ['every-stretch: java, cpp'] },
  ],
  random: (r, n) => ({ moves: r.ints(n ?? r.int(1, 7), 0, n ? r.pick([15, 1023, 1000000000]) : r.pick([1, 3, 7])) }),
  // No move turns over a card, so every stretch works with every cut
  worst: (n) => ({ moves: Array(n).fill(0) }),

  approaches: [
    {
      id: 'every-cut',
      name: 'Try every stretch with every cut',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n places for the start, up to n for the cut and up to n for the end. For 1,000 moves that is about 170 million tries, for 40,000 moves over 10 trillion.',
      idea: [
        'Choose where the stretch begins and where it is cut: `start` is its first move, `cut` the first move of his part. Now her part is fixed. `hers` is the look of her row, as the sum of the cards that lie face up.',
        'He goes on with move `cut` and plays one move after the other, up to `end`. `his` is the look of his row. In base two every card is one digit of it, a 1 if it lies face up. XOR flips exactly those digits at which the move has a 1, so `his ^ moves[end]` turns over the cards of the move. After each move compare the two rows. If they are equal, the stretch may end here, and `count` goes up by one way.',
      ],
      right: 'Every way is one start, one cut behind it and one end behind the cut or at it. The three loops go through all of these, and each comes up once.',
      use: 'For very short lists, and to check the faster ways.',
      views: { moves: { type: 'row', label: 'moves' }, rows: { type: 'grid', label: 'her row, below it his after each move' } },
      *steps({ moves }) {
        const n = moves.length, { top, line, up } = table(moves)
        let count = 0
        yield { at: 'begin', say: n > 1 ? 'Nothing is counted yet. Try every start with every cut, and let him play on to the end of the list.' : 'There is only one move. It cannot be cut into two parts.', vars: { count }, moves: { cells: moves }, rows: { rows: [line(0)], top, left: ['hers'] } }
        for (let start = 0; start < n; start++) {
          let hers = 0
          for (let cut = start + 1; cut < n; cut++) {
            hers ^= moves[cut - 1]
            let his = 0
            const looks = range(cut, n).map((end) => (his ^= moves[end])), hits = looks.filter((x) => x === hers).length
            count += hits
            const she = range(start, cut).map((i) => moves[i])
            yield {
              at: ['hers', 'his', ...(hits ? ['equal'] : [])],
              say: `${start && she.length === 1 ? 'The stretch now begins one move later. ' : ''}She plays ${listed(she)}${she.length > 1 ? `, that makes ${hers}` : ''}. ${start + cut === 1 ? 'He plays the moves behind that, and this is his row after each of them' : 'His row after each move'}: ${looks.join(', ')}. ${hits ? `${hits === 1 ? 'Once' : hits === 2 ? 'Twice' : `${hits} times`} it looks` : 'It never looks'} like hers. Count ${count}.`,
              vars: { start, cut, hers, count }, moves: { cells: moves, tone: { gone: range(0, start), now: range(start, cut), pair: range(cut, n) } },
              rows: { rows: [line(hers), ...looks.map(line)], top, left: ['hers', ...range(cut, n).map((e) => `move ${e}`)], tone: { now: up(0, hers), good: looks.flatMap((x, k) => (x === hers ? [[k + 1, 0], ...up(k + 1, x)] : [])), pair: looks.flatMap((x, k) => (x === hers ? [] : up(k + 1, x))) } },
            }
          }
        }
        yield { at: 'done', say: `Every start and every cut was tried. The trick works in ${waysOf(count)}.`, vars: { count }, moves: { cells: moves }, rows: { rows: [line(0)], top, left: ['hers'] } }
        return count
      },
      code: {
        python: `
def count_ways(moves):
    count = 0                                 #@ begin
    for start in range(len(moves)):
        hers = 0
        for cut in range(start + 1, len(moves)):
            hers ^= moves[cut - 1]            #@ hers
            his = 0
            for end in range(cut, len(moves)):
                his ^= moves[end]             #@ his
                if hers == his:
                    count += 1                #@ equal
    return count                              #@ done
`,
        js: `
function countWays(moves) {
  let count = 0;                              //@ begin
  for (let start = 0; start < moves.length; start++) {
    let hers = 0;
    for (let cut = start + 1; cut < moves.length; cut++) {
      hers ^= moves[cut - 1];                 //@ hers
      let his = 0;
      for (let end = cut; end < moves.length; end++) {
        his ^= moves[end];                    //@ his
        if (hers === his) count++;            //@ equal
      }
    }
  }
  return count;                               //@ done
}
`,
        java: `
class Solution {
  static long countWays(int[] moves) {
    long count = 0;                           //@ begin
    for (int start = 0; start < moves.length; start++) {
      int hers = 0;
      for (int cut = start + 1; cut < moves.length; cut++) {
        hers ^= moves[cut - 1];               //@ hers
        int his = 0;
        for (int end = cut; end < moves.length; end++) {
          his ^= moves[end];                  //@ his
          if (hers == his) count++;           //@ equal
        }
      }
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(const vector<int>& moves) {
  int n = moves.size();
  long long count = 0;                        //@ begin
  for (int start = 0; start < n; start++) {
    int hers = 0;
    for (int cut = start + 1; cut < n; cut++) {
      hers ^= moves[cut - 1];                 //@ hers
      int his = 0;
      for (int end = cut; end < n; end++) {
        his ^= moves[end];                    //@ his
        if (hers == his) count++;             //@ equal
      }
    }
  }
  return count;                               //@ done
}
`,
      },
    },
    {
      id: 'every-stretch',
      name: 'Forget the cut: all of them work, or none',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each stretch takes one step, because it grows by one move at a time. For 40,000 moves that is still 800 million steps.',
      idea: [
        'Take one stretch and move the cut one place to the right. One move changes hands: she plays it now, and he no longer does. In her row the cards of this move are turned over. In his row too: leaving out a move turns over the same cards as playing it once more, because twice is the same as not at all. So both rows change in the same way. **Equal rows stay equal, different rows stay different.**',
        'So a stretch works with every cut or with none. To find out which, think of both parts played on one single row. If they turn over the same cards, each of these is turned over twice, and all cards lie face down again. So the stretch works exactly when `whole`, the XOR of all its moves, is 0.',
        'The cuts lie in the gaps between the moves. From `start` to `end` there are `end - start` gaps, and so many ways are added at once.',
      ],
      right: 'Combine what she has with what he has, and you get the whole stretch: `hers ^ his` is `whole`. Two numbers are equal exactly when their XOR is 0. So `whole` = 0 means equal rows at every cut, and any other value means different rows at every cut. Each stretch is looked at once.',
      use: 'As a step on the way to the fast one. For lists of a few thousand moves it is quick enough, and it needs no memory.',
      views: { moves: { type: 'row', label: 'moves' }, cuts: { type: 'grid', label: 'how both rows look, for cut 1, 2, 3 …' } },
      *steps({ moves }) {
        const n = moves.length, wide = Math.max(1, n - 1), names = range(1, n), blank = [Array(wide).fill(''), Array(wide).fill('')]
        let count = 0
        yield { at: 'begin', say: n > 1 ? 'Look at each stretch as a whole. For once write down both rows for every cut, to see how they go together.' : 'There is only one move. It cannot be cut into two parts.', vars: { count }, moves: { cells: moves }, cuts: { rows: blank, top: names, left: ['hers', 'his'] } }
        for (let start = 0; start < n; start++) {
          let whole = moves[start]
          for (let end = start + 1; end < n; end++) {
            whole ^= moves[end]
            const part = moves.slice(start, end + 1), gaps = end - start, works = whole === 0
            const hers = range(1, gaps + 1).map((c) => xorOf(part.slice(0, c))), his = range(1, gaps + 1).map((c) => xorOf(part.slice(c))), fill = (xs) => [...xs, ...Array(wide - gaps).fill('')]
            if (works) count += gaps
            yield {
              at: ['play', ...(works ? ['works'] : [])],
              say: works ? `${listed(part)} together make 0. ${gaps > 1 ? `Both rows are equal at every cut. That is ${gaps} ways more` : 'There is one cut, and both rows are equal. That is 1 way more'}, count ${count}.` : `${listed(part)} together make ${whole}. ${gaps > 1 ? `The rows differ at every cut, and always in ${cardsOf(whole)}` : `There is one cut, and the rows differ in ${cardsOf(whole)}`}.`,
              vars: { start, end, whole, count }, moves: { cells: moves, tone: { gone: range(0, start), [works ? 'good' : 'bad']: range(start, end + 1) } },
              cuts: { rows: [fill(hers), fill(his)], top: names, left: ['hers', 'his'], tone: { [works ? 'good' : 'bad']: range(0, gaps).flatMap((c) => [[0, c], [1, c]]) } },
            }
          }
        }
        yield { at: 'done', say: `Every stretch was looked at. The trick works in ${waysOf(count)}.`, vars: { count }, moves: { cells: moves }, cuts: { rows: blank, top: names, left: ['hers', 'his'] } }
        return count
      },
      code: {
        python: `
def count_ways(moves):
    count = 0                                 #@ begin
    for start in range(len(moves)):
        whole = 0
        for end in range(start, len(moves)):
            whole ^= moves[end]               #@ play
            if whole == 0:
                count += end - start          #@ works
    return count                              #@ done
`,
        js: `
function countWays(moves) {
  let count = 0;                              //@ begin
  for (let start = 0; start < moves.length; start++) {
    let whole = 0;
    for (let end = start; end < moves.length; end++) {
      whole ^= moves[end];                    //@ play
      if (whole === 0) count += end - start;  //@ works
    }
  }
  return count;                               //@ done
}
`,
        java: `
class Solution {
  static long countWays(int[] moves) {
    long count = 0;                           //@ begin
    for (int start = 0; start < moves.length; start++) {
      int whole = 0;
      for (int end = start; end < moves.length; end++) {
        whole ^= moves[end];                  //@ play
        if (whole == 0) count += end - start;   //@ works
      }
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(const vector<int>& moves) {
  int n = moves.size();
  long long count = 0;                        //@ begin
  for (int start = 0; start < n; start++) {
    int whole = 0;
    for (int end = start; end < n; end++) {
      whole ^= moves[end];                    //@ play
      if (whole == 0) count += end - start;   //@ works
    }
  }
  return count;                               //@ done
}
`,
      },
    },
    {
      id: 'same-look',
      name: 'Play all moves and see which look comes back',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over the moves. For each move both maps are read once and written once. The maps have at most one entry for every move, and one for the beginning.',
      idea: [
        'A stretch works if its moves come to 0, whatever the cut. To find these stretches, play all moves one after the other on a single row. `row` is its look, and `k` counts the moments: 0 is before the first move, 1 behind it, and so on.',
        'If the row looks the same at two moments, the moves in between have turned everything back. So they are a stretch that works. From moment 1 to moment 6 there are 5 moves with 4 gaps, so that is 4 ways.',
        'When a look comes back, it counts with every earlier moment that had it. In the first example these are 1 and 3 at moment 6. From moment 0 there would be 6 - 1 = 5 gaps, from moment 1 it is 1 less, from moment 3 it is 3 less: 4 + 2 = 6 ways. In one go that is 2 · 5 - (1 + 3).',
        'So keep two maps with a number for each look: `times`, how often it came up, and `sums`, its moments added up. In the code they are `t` and `s` for the present look.',
      ],
      right: 'What was played before a stretch is in the look at its beginning and in the look at its end, so it makes no difference between them. That is why the two looks are equal exactly when the stretch itself comes to 0. Every stretch that works ends at one moment, and there it is counted with its `k - 1 - i` cuts, for the moment `i` at which it began.',
      use: 'The one to write. Counting and adding up the places of equal values helps whenever the distances of all equal pairs are asked for.',
      views: { moves: { type: 'row', label: 'moves', index: false }, looks: { type: 'row', label: 'the look at each moment, 0 is face down' }, seen: { type: 'grid', label: 'looks so far' } },
      *steps({ moves }) {
        const n = moves.length, times = new Map([[0, 1]]), sums = new Map([[0, 0]]), looks = [0]
        let row = 0, count = 0
        const draw = (at, say, k, { same = [], mark, look = 'now', between } = {}) => {
          const keys = [...times.keys()], r = keys.indexOf(mark)
          return {
            at, say, vars: { ...(k === undefined ? {} : { k }), row, count },
            moves: { cells: moves, shift: 1, tone: k === undefined ? {} : { [between === undefined ? 'now' : 'pair']: between === undefined ? (k ? [k - 1] : []) : range(between, k) } },
            looks: { cells: looks, tone: { now: k === undefined ? [] : [k], good: same } },
            seen: { rows: keys.map((x) => [x, times.get(x), sums.get(x)]), top: ['look', 'times', 'sums'], tone: r < 0 ? {} : { [look]: [[r, 0], [r, 1], [r, 2]] } },
          }
        }
        yield draw('begin', 'Before the first move all cards lie face down. That is a look too: the look 0, at moment 0.', 0, { mark: 0 })
        for (let k = 1; k <= n; k++) {
          const old = row, move = moves[k - 1], same = looks.flatMap((x, i) => (x === (row ^ move) ? [i] : []))
          row ^= move
          looks.push(row)
          const t = times.get(row) ?? 0, s = sums.get(row) ?? 0, more = t * (k - 1) - s
          count += more
          const seen = `${move ? `The move ${move} turns ${old} into ${row}` : `The move 0 turns over nothing, the look stays ${row}`}`
          if (t) {
            yield draw(['play', 'count'], `${seen}, as at ${t > 3 ? `${t} moments before` : `the moment${t > 1 ? 's' : ''} ${listed(same)}`}. ${t > 1 ? `${t > 3 ? 'The table gives' : `That is ${listed(same.map((i) => k - i - 1))} gaps, or from the table`} ${t} · (${k} - 1) - ${s} = ${more} ${more === 1 ? 'way' : 'ways'} more, count ${count}` : `In between ${k - same[0] > 1 ? `are ${k - same[0]} moves with ${more === 1 ? '1 gap, so 1 way' : `${more} gaps, so ${more} ways`} more, count ${count}` : `is only one move, without a gap, so the count stays ${count}`}`}.`, k, { same, mark: row, look: 'good', between: same[0] })
          }
          times.set(row, t + 1)
          sums.set(row, s + k)
          yield draw(t ? 'note' : ['play', 'note'], t ? `Write down moment ${k} for the look ${row}: it came up ${often(t + 1)} by now, and its moments add up to ${s + k}.` : `${seen}. This look is new, so nothing is counted. Write it down with moment ${k}.`, k, { mark: row })
        }
        yield draw('done', `All moves are played. The trick works in ${waysOf(count)}.`)
        return count
      },
      code: {
        python: `
def count_ways(moves):
    times, sums = {0: 1}, {0: 0}              #@ begin
    row = count = 0
    for k, move in enumerate(moves, 1):
        row ^= move                           #@ play
        t, s = times.get(row, 0), sums.get(row, 0)
        count += t * (k - 1) - s              #@ count
        times[row] = t + 1                    #@ note
        sums[row] = s + k                     #@ note
    return count                              #@ done
`,
        js: `
function countWays(moves) {
  const times = new Map([[0, 1]]), sums = new Map([[0, 0]]);   //@ begin
  let row = 0, count = 0;
  for (let k = 1; k <= moves.length; k++) {
    row ^= moves[k - 1];                      //@ play
    const t = times.get(row) ?? 0, s = sums.get(row) ?? 0;
    count += t * (k - 1) - s;                 //@ count
    times.set(row, t + 1);                    //@ note
    sums.set(row, s + k);                     //@ note
  }
  return count;                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static long countWays(int[] moves) {
    Map<Integer, Long> times = new HashMap<>(), sums = new HashMap<>();
    times.put(0, 1L);                         //@ begin
    sums.put(0, 0L);                          //@ begin
    int row = 0;
    long count = 0;
    for (int k = 1; k <= moves.length; k++) {
      row ^= moves[k - 1];                    //@ play
      long t = times.getOrDefault(row, 0L), s = sums.getOrDefault(row, 0L);
      count += t * (k - 1) - s;               //@ count
      times.put(row, t + 1);                  //@ note
      sums.put(row, s + k);                   //@ note
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long countWays(const vector<int>& moves) {
  unordered_map<int, long long> times = {{0, 1}}, sums = {{0, 0}};   //@ begin
  int row = 0, n = moves.size();
  long long count = 0;
  for (int k = 1; k <= n; k++) {
    row ^= moves[k - 1];                      //@ play
    long long &t = times[row], &s = sums[row];
    count += t * (k - 1) - s;                 //@ count
    t += 1;                                   //@ note
    s += k;                                   //@ note
  }
  return count;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every stretch once, whatever its cuts',
      js: `
function countWays(moves) {
  const times = new Map([[0, 1]]);
  let row = 0, count = 0;
  for (const move of moves) {
    row ^= move;
    count += times.get(row) ?? 0;
    times.set(row, (times.get(row) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Counts the moves of a stretch, not the gaps between them',
      js: `
function countWays(moves) {
  let count = 0;
  for (let start = 0; start < moves.length; start++) {
    let whole = 0;
    for (let end = start; end < moves.length; end++) {
      whole ^= moves[end];
      if (whole === 0) count += end - start + 1;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Looks only at the last moment with the same look',
      js: `
function countWays(moves) {
  const last = new Map([[0, 0]]);
  let row = 0, count = 0;
  for (let k = 1; k <= moves.length; k++) {
    row ^= moves[k - 1];
    if (last.has(row)) count += k - last.get(row) - 1;
    last.set(row, k);
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the moment before the first move',
      js: `
function countWays(moves) {
  const times = new Map(), sums = new Map();
  let row = 0, count = 0;
  for (let k = 1; k <= moves.length; k++) {
    row ^= moves[k - 1];
    const t = times.get(row) ?? 0, s = sums.get(row) ?? 0;
    count += t * (k - 1) - s;
    times.set(row, t + 1);
    sums.set(row, s + k);
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the stretches and not the cuts', text: 'A stretch of four moves that works can be cut in three places, and each of these is a way of its own. So a stretch counts as often as it has gaps.', wrong: 'Counts every stretch once, whatever its cuts', shows: { moves: [1, 2, 3] } },
    { title: 'Counting one way too many', text: 'Three moves have two gaps between them. A cut before the first or behind the last move would leave one of the two with nothing to play.', wrong: 'Counts the moves of a stretch, not the gaps between them', shows: { moves: [9, 9] } },
    { title: 'Remembering only the last moment', text: 'If a look comes up for the third time, two stretches end there: one that began at the first moment and one that began at the second. Both count, so all earlier moments have to stay in the memory.', wrong: 'Looks only at the last moment with the same look', shows: { moves: [7, 7, 7, 7] } },
    { title: 'Forgetting the beginning', text: 'A stretch may begin with the very first move. Then its first moment is 0, when all cards lie face down. So the look 0 has to be written down before anything is played.', wrong: 'Forgets the moment before the first move', shows: { moves: [1, 2, 3] } },
  ],
  questions: [
    { q: 'Would that work with + in place of ^?', a: 'No. With sums the cut does matter. In 1, 2, 3 both sides are equal when you cut behind the 2, but not behind the 1. When a number changes sides there, one side gets larger and the other one smaller. With XOR both sides change in the same way.' },
    { q: 'Where does the formula with the sum come from?', a: 'A stretch from moment i to moment k has k - 1 - i cuts. For t earlier moments you add up k - 1 exactly t times and take away each i once. That is t · (k - 1) minus the sum of the i. So the sum is all you have to remember of them.' },
    { q: 'What if only the number of stretches is asked for?', a: 'Then `times` alone is enough: every earlier moment with the same look is one stretch whose XOR is 0. A single move 0 is counted there too. If a stretch needs two moves, take these away again. For a wanted value other than 0, look for the look `row ^ wanted` instead.' },
    { q: 'Does it matter which cards the moves turn over?', a: 'Only whether looks come back. If each move turns over a card that no other move touches, the row never looks the same twice, and the answer is 0. If all moves are 0, every cut of every stretch works.' },
  ],
  related: ['count-stretches-with-given-xor', 'xor-of-one-to-n', 'place-where-both-sides-are-equal'],
}
