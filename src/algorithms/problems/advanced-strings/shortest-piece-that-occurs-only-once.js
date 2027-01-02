const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const signs = (n) => `${n} ${n === 1 ? 'sign' : 'signs'}`

// How many signs are equal from the beginnings a and b on
const shared = (wall, a, b) => { let k = 0; while (a + k < wall.length && b + k < wall.length && wall[a + k] === wall[b + k]) k++; return k }
// For every beginning: from which length on the piece stands only once (longer than the wall allows if it never does)
const needs = (wall) => range(0, wall.length).map((i) => 1 + Math.max(0, ...range(0, wall.length).filter((j) => j !== i).map((j) => shared(wall, i, j))))
const sorted = (wall) => range(0, wall.length).sort((a, b) => (wall.slice(a) < wall.slice(b) ? -1 : 1))
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }

// Looks at every piece around the sign, shortest first. What is wrong is put in.
const EVERY = ({ alone = 'wall.indexOf(piece) === wall.lastIndexOf(piece)', from = 'Math.max(0, place - size + 1)', none = 'n' }) => `
function shortestCards(wall) {
  const n = wall.length, cards = [];
  const alone = (piece) => ${alone};
  for (let place = 0; place < n; place++) {
    let card = 0;
    for (let size = 1; size <= n && !card; size++) {
      for (let i = ${from}; i <= Math.min(place, n - size); i++) {
        if (alone(wall.slice(i, i + size))) card = size;
      }
    }
    cards.push(card || ${none});
  }
  return cards;
}
`
// Sorts all endings and walks along the wall. What is wrong is put in.
const WALK = ({ share = 'Math.max(same(line, line - 1), same(line, line + 1))', fits = 'place + need[place] <= n', leave = 'open = open.filter((i) => i + need[i] > place);', longer = '(place ? cards[place - 1] + 1 : n)', best = 'Math.min(...open.map((i) => need[i]))' }) => `
function shortestCards(wall) {
  const n = wall.length, order = Array.from(wall, (_, i) => i), need = [], cards = [];
  order.sort((a, b) => (wall.slice(a) < wall.slice(b) ? -1 : 1));
  const same = (one, two) => {
    let k = 0;
    if (two < 0 || two >= n) return k;
    while (wall[order[one] + k] && wall[order[one] + k] === wall[order[two] + k]) k++;
    return k;
  };
  order.forEach((i, line) => { need[i] = 1 + ${share}; });
  let open = [];
  for (let place = 0; place < n; place++) {
    if (${fits}) open.push(place);
    ${leave}
    cards.push(Math.min(${longer}, open.length ? ${best} : n));
  }
  return cards;
}
`

export default {
  rank: 6022,
  title: 'Shortest piece that occurs only once',
  known: ['shortest unique substring'],
  also: ['shortest unique substring covering a position', 'minimal unique substrings', 'unique substring for every index'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'strings'],
  parts: { 'advanced-strings': 'lcp-array', strings: 'pattern-search', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['suffix array', 'queue', 'string matching', 'sorting'],
  topics: ['queues'],
  about: 'A guide points at each sign of a long inscription with a card that fits only one place. How short can each card be?',

  task: [
    'A long inscription runs along the wall of a temple: the text `wall`, one small letter for each sign. For every sign the guide prepares a card with a piece of the inscription, copied without a gap. Whoever holds the card looks for its piece on the wall and finds the sign.',
    'So the piece has to contain this sign, and it must stand on the wall at exactly one place. Places that overlap count as well. Return for every sign, from left to right, how many signs its card has at least. The whole inscription stands there only once, so there is always a card.',
  ],
  call: {
    name: 'shortestCards',
    takes: { wall: { type: 'string', label: 'Inscription', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { wall: 'rokrrrkr' }, out: [2, 1, 2, 3, 3, 2, 2, 3], why: 'The o stands there only once. For the last sign “r” and “kr” are not enough, because both stand further in front too. “rkr” does it.' },
    { in: { wall: 'mimi' }, out: [3, 2, 2, 3], why: 'Every single sign stands there twice, and so does “mi”. “im” is found once and serves both signs in the middle.' },
    { in: { wall: 'zinc' }, out: [1, 1, 1, 1], why: 'All signs are different, so each card needs only its own sign.' },
  ],
  limits: [
    { is: '1 to 100,000 signs', so: 'There are 5 billion pieces, and comparing every beginning with every other one takes 10 billion steps.' },
  ],
  hints: [
    'Ask something smaller first: if a piece begins at a fixed sign, how long must it be to stand only once? Every longer piece from there stands only once too.',
    'That length is one more than what this beginning shares with any other beginning. If all endings of the wall are sorted like words, only two others can share the most with it.',
    'Now walk along the wall. Either a piece that reaches the sign is the shortest, or the card of the sign before is made one sign longer. Keep the pieces that still reach in a queue, and drop those that a later and shorter one beats.',
  ],
  asks: {
    views: { wall: { type: 'row', label: 'inscription' }, cards: { type: 'row', label: 'signs on each card', index: false } },
    *steps({ wall }) {
      const n = wall.length, at = (say, tone, cards, now) => ({ say, wall: { cells: wall, tone }, cards: { cells: range(0, n).map((i) => cards[i] ?? ''), tone: now === undefined ? {} : { now: [now] } } })
      yield at('Each of the eight signs gets a card.', {}, [])
      yield at('For sign 1, counted from 0, the o alone is enough. No other sign is an o.', { good: [1] }, [, 1], 1)
      yield at('For the first sign an r is not enough, there are five of them. “ro” stands there once.', { good: [0, 1] }, [2, 1], 0)
      yield at('Sign 3 is an r as well. “kr” stands there twice and “rr” too, and these two places overlap.', { bad: [3, 4, 5] }, [2, 1], 3)
      yield at('“krr” stands there only once. So the card of sign 3 has 3 signs.', { good: [2, 3, 4] }, [2, 1, , 3], 3)
      yield at('The same is asked for all the others.', {}, [2, 1, 2, 3, 3, 2, 2, 3])
    },
  },
  hidden: [
    { name: 'One sign', in: { wall: 'q' }, breaks: 'Asking the neighbours of an ending in the sorted list. There is no other ending here.' },
    { name: 'Equal signs', in: { wall: 'hhhhh' }, breaks: 'Counting overlapping places as one. “hhh” stands there three times, and only the whole wall stands there once.', catches: ['Counts copies that overlap as one', 'Takes an ending that stands further in front too'] },
    { name: 'The only o stands first', in: { wall: 'ovvvv' }, breaks: 'Forgetting to make a card longer. For the second sign “ov” is shorter than all pieces that begin there.', catches: ['Never makes a piece longer', 'Takes only pieces that begin at the sign'] },
    { name: 'A short piece that ends early', in: { wall: 'nnanna' }, breaks: 'Keeping a short piece when the walk has gone past its end. It no longer contains the sign.', catches: ['Keeps pieces that no longer reach the sign'] },
    { name: 'The line below shares more', in: { wall: 'llwl' }, breaks: 'Comparing each ending only with the one above it in the sorted list.', catches: ['Looks only at the line above'] },
    { name: 'A longer piece that began earlier', in: { wall: 'oopsop' }, breaks: 'Taking the piece that began last. For the second sign that is “ops”, but “oo” began earlier, still reaches it and is shorter.', catches: ['Takes the piece that began last'] },
    { name: 'Copies that overlap', in: { wall: 'mamamat' }, breaks: 'Looking for the next copy behind the end of the first. “mama” stands there twice, and both share a “ma”.', catches: ['Counts copies that overlap as one'] },
    { name: '60 signs of two kinds', size: 60, make: (r, n) => ({ wall: r.word(n, 'ab') }), breaks: 'Every rule that leaves out a case. Here short and long pieces lie across each other everywhere.', catches: ['Takes only pieces that begin at the sign', 'Never makes a piece longer', 'Looks only at the line above', 'Takes the piece that began last', 'Keeps pieces that no longer reach the sign'] },
    { name: 'Largest size, equal signs', size: 100000, make: (r, n) => ({ wall: 'a'.repeat(n) }), want: ({ wall }) => Array(wall.length).fill(wall.length), breaks: 'Comparing the endings sign by sign. Two of them share up to 99,999 signs.', catches: ['every-beginning-with-every-other'] },
    { name: 'Largest size, two signs in turn', size: 100000, make: (r, n) => ({ wall: 'ab'.repeat(n).slice(0, n) }), breaks: 'Filling in each card step by step. Nearly all of them have almost 100,000 signs.', catches: ['every-beginning-with-every-other'] },
    { name: 'Largest size, one different sign inside', size: 100000, make: (r, n) => ({ wall: `${'a'.repeat(n >> 1)}b${'a'.repeat(Math.max(0, n - (n >> 1) - 1))}` }), breaks: 'Going back to look for the nearest single sign. It is up to 50,000 signs away.', catches: ['every-beginning-with-every-other'] },
    { name: 'Largest size, signs by chance', size: 100000, make: (r, n) => ({ wall: r.word(n, 'ab') }), breaks: 'Comparing each beginning with all others. That is done 100,000 times along the whole wall.', catches: ['every-beginning-with-every-other'] },
    { name: 'Largest size, repeats at many distances', size: 100000, make: (r, n) => ({ wall: fibonacci(n) }), breaks: 'Sorting the endings by comparing them in full. This wall repeats itself after 1, 2, 3, 5, 8, 13 signs and so on.', catches: ['every-beginning-with-every-other'] },
  ],
  random(r, n = r.int(1, 8)) {
    return { wall: r.word(n, r.pick(['ab', 'abc', 'aab'])) }
  },
  worst: (n) => ({ wall: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'every-beginning-with-every-other',
      name: 'Compare every beginning with every other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n beginnings there is one walk over all others and one over the cards to its right. For 100,000 signs that is 15 billion steps.',
      idea: [
        'A piece that begins at sign i stands only once as soon as it is longer than what i shares with any other beginning. So find the most that i shares, and add one.',
        'What the beginnings i and j share is 0 if their signs differ. Otherwise it is one more than what i + 1 and j + 1 share. Go from the last beginning to the first, then this is known already, and one row of numbers is enough.',
        'For each sign behind i the piece is at least long enough to reach it. Keep the smallest length that any beginning offers for the sign.',
      ],
      right: 'The card of a sign begins somewhere, at i, say. It has to be longer than all that i shares with others, and it has to reach the sign. The larger of these two lengths is enough, and it is offered to the sign. As all beginnings up to the sign make their offer, the smallest one is the answer. A beginning whose piece would run over the end of the wall offers nothing.',
      use: 'For some thousand signs. It needs only a few lines and one row of numbers.',
      views: { wall: { type: 'row', label: 'inscription' }, shared: { type: 'grid', look: 'table', label: 'signs that two beginnings share' }, cards: { type: 'row', label: 'shortest so far for each sign' } },
      *steps({ wall }) {
        const n = wall.length, rows = range(0, n).map(() => Array(n).fill('')), need = needs(wall)
        let cards = Array(n).fill(n)
        const table = (tone = {}) => ({ rows: rows.map((r) => [...r]), left: range(0, n).map(String), top: range(0, n).map(String), tone })
        yield { at: 'begin', say: `The whole inscription always stands there once. So every card has ${signs(n)} at first.`, vars: {}, wall: { cells: wall }, shared: table(), cards: { cells: cards } }
        for (let i = n - 1; i >= 0; i--) {
          const row = range(0, n).map((j) => (j === i ? 0 : shared(wall, i, j))), most = Math.max(...row), j = row.indexOf(most), fits = i + need[i] <= n
          rows[i] = row.map((x, k) => (k === i ? '' : x))
          const next = fits ? cards.map((x, p) => (p < i ? x : Math.min(x, Math.max(need[i], p - i + 1)))) : cards, better = range(0, n).filter((p) => next[p] < cards[p])
          const say = !fits ? `From ${i} on there is only ${quote(wall.slice(i))}, and that begins at ${j} too. No card begins here.`
            : `${most ? `Beginning ${i} shares ${most} with beginning ${j}, so` : `Beginning ${i} shares nothing:`} ${quote(wall.slice(i, i + need[i]))} stands there once. ${better.length ? (better.length === 1 ? `Sign ${better[0]} gets a shorter card.` : `Shorter cards for ${better.length} signs.`) : 'No card gets shorter.'}`
          cards = next
          yield { at: ['row', ...(fits ? ['offer'] : [])], say, vars: { i, need: need[i] }, wall: { cells: wall, tone: { [fits ? 'good' : 'bad']: range(i, Math.min(n, i + need[i])) } }, shared: table({ now: most ? [[i, j]] : [], pair: range(0, n).filter((k) => k !== i && (k !== j || !most)).map((k) => [i, k]) }), cards: { cells: cards, tone: { now: better } } }
        }
        yield { at: 'end', say: 'Every beginning has made its offer. These are the shortest cards.', vars: {}, wall: { cells: wall, tone: {} }, shared: table(), cards: { cells: cards, tone: { good: range(0, n) } } }
        return cards
      },
      code: {
        python: `
def shortest_cards(wall):
    n = len(wall)
    cards, same = [n] * n, [0] * (n + 1)                  #@ begin
    for i in range(n - 1, -1, -1):
        for j in range(n):                                #@ row
            equal = j != i and wall[i] == wall[j]         #@ row
            same[j] = same[j + 1] + 1 if equal else 0     #@ row
        need = max(same) + 1                              #@ row
        if i + need <= n:                                 #@ row
            for place in range(i, n):                     #@ offer
                length = max(need, place - i + 1)         #@ offer
                cards[place] = min(cards[place], length)  #@ offer
    return cards                                          #@ end
`,
        js: `
function shortestCards(wall) {
  const n = wall.length;
  const cards = Array(n).fill(n), same = Array(n + 1).fill(0);  //@ begin
  for (let i = n - 1; i >= 0; i--) {
    let need = 1;                                         //@ row
    for (let j = 0; j < n; j++) {                         //@ row
      same[j] = j !== i && wall[i] === wall[j] ? same[j + 1] + 1 : 0;  //@ row
      need = Math.max(need, same[j] + 1);                 //@ row
    }
    if (i + need > n) continue;                           //@ row
    for (let place = i; place < n; place++) {             //@ offer
      const length = Math.max(need, place - i + 1);       //@ offer
      cards[place] = Math.min(cards[place], length);      //@ offer
    }
  }
  return cards;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] shortestCards(String wall) {
    int n = wall.length();
    int[] cards = new int[n], same = new int[n + 1];      //@ begin
    Arrays.fill(cards, n);                                //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int need = 1;                                       //@ row
      for (int j = 0; j < n; j++) {                       //@ row
        boolean equal = j != i && wall.charAt(i) == wall.charAt(j);  //@ row
        same[j] = equal ? same[j + 1] + 1 : 0;            //@ row
        need = Math.max(need, same[j] + 1);               //@ row
      }
      if (i + need > n) continue;                         //@ row
      for (int place = i; place < n; place++) {           //@ offer
        int length = Math.max(need, place - i + 1);       //@ offer
        cards[place] = Math.min(cards[place], length);    //@ offer
      }
    }
    return cards;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> shortestCards(const string& wall) {
  const int n = wall.size();
  vector<int> cards(n, n), same(n + 1);                   //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int need = 1;                                         //@ row
    for (int j = 0; j < n; j++) {                         //@ row
      same[j] = j != i && wall[i] == wall[j] ? same[j + 1] + 1 : 0;  //@ row
      need = max(need, same[j] + 1);                      //@ row
    }
    if (i + need > n) continue;                           //@ row
    for (int place = i; place < n; place++) {             //@ offer
      const int length = max(need, place - i + 1);        //@ offer
      cards[place] = min(cards[place], length);           //@ offer
    }
  }
  return cards;                                           //@ end
}
`,
      },
    },
    {
      id: 'sorted-endings-and-a-queue',
      name: 'Sorted endings, then one walk with a queue',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'The endings are sorted in up to 17 rounds for 100,000 signs, each time as plain numbers. The shared signs take about 2 · n comparisons. On the walk every beginning enters the queue at most once and leaves it at most once.',
      idea: [
        'Sort all endings of the wall like words. An ending shares the most with the line directly above or directly below it. So two looks for each beginning replace the comparison with all others, and one more sign makes the piece stand alone.',
        'To sort the endings quickly, compare them by their first 1, 2, 4, 8 signs and so on. The rank for twice as many signs comes from the ranks of two halves, as one number.',
        'Now walk along the wall. The piece that begins at the sign enters a queue. Pieces in front of it that are not shorter will never be needed again and leave at the back. Pieces that end before the sign leave at the front.',
        'The front of the queue is the shortest piece that reaches the sign. The other choice is the card of the sign before, made one sign longer.',
      ],
      right: 'In dictionary order everything between two endings with a common beginning has this beginning too, so a neighbour shares the most. If a piece from i + 1 to some end stands only once, so does the one from i to the same end. So the ends never move back from one beginning to the next. A piece that began earlier therefore ends first and can go when a later one is not longer. A card for a sign is either such a piece, or one that ends before the sign and is made longer, and then it is also one longer than the best card of the sign before.',
      use: 'Whenever each place of a long text needs a name of its own that is as short as possible. The queue works for every kind of stretches whose ends never move back.',
      views: { wall: { type: 'row', label: 'inscription' }, need: { type: 'row', label: 'from here this many signs stand alone', index: false }, lines: { type: 'grid', look: 'table', label: 'sorted endings, equal to the line above shaded' }, open: { type: 'queue', label: 'beginnings in the queue' }, cards: { type: 'row', label: 'signs on each card', index: false } },
      *steps({ wall }) {
        const n = wall.length, order = sorted(wall), need = needs(wall), cards = [], open = []
        const rows = order.map((i) => [...wall.slice(i), ...Array(n).fill('')].slice(0, n)), left = order.map(String)
        const shade = order.flatMap((i, line) => (line ? range(0, shared(wall, i, order[line - 1])).map((c) => [line, c]) : []))
        const row = (tone = {}) => ({ cells: range(0, n).map((i) => cards[i] ?? ''), tone })
        const needed = (tone = {}) => ({ cells: need.map((x, i) => (i + x <= n ? x : '-')), tone })
        yield { at: 'sort', say: 'All endings of the wall in dictionary order, with the sign where each begins, counted from 0.', vars: {}, wall: { cells: wall }, need: { cells: Array(n).fill('') }, lines: { rows, left, tone: {} }, open: { cells: [] }, cards: row() }
        yield { at: 'share', say: 'Each ending shares the most with the line above or below. One sign more stands alone. A dash: the wall ends before that.', vars: {}, need: needed(), lines: { rows, left, tone: { pair: shade } } }
        for (let place = 0; place < n; place++) {
          const marks = [], told = [], fits = place + need[place] <= n
          if (fits) {
            marks.push('enter')
            const out = []
            while (open.length && need[open.at(-1)] >= need[place]) out.unshift(open.pop())
            if (out.length) marks.push('beaten')
            open.push(place)
            told.push(`${quote(wall.slice(place, place + need[place]))} enters${out.length ? `, ${out.length === 1 ? 'piece' : 'pieces'} ${out.join(' and ')} ${out.length === 1 ? 'is' : 'are'} not shorter and ${out.length === 1 ? 'goes' : 'go'}` : ''}.`)
          } else told.push('Nothing enters here.')
          let gone = 0
          while (open.length && open[0] + need[open[0]] <= place) { told.push(`Piece ${open.shift()} ends before this sign and leaves.`); gone++ }
          if (gone) marks.push('leave')
          const longer = place ? cards[place - 1] + 1 : n, best = open.length ? need[open[0]] : Infinity, card = Math.min(longer, best)
          marks.push('card')
          if (open.length) marks.push('front')
          cards.push(card)
          const from = best <= longer ? open[0] : place - card + 1
          told.push(best <= longer ? `The front has ${signs(card)}.` : `The card before, one sign longer, has ${card}.`)
          yield { at: marks, say: `Sign ${place}: ${told.join(' ')}`, vars: { place, card }, wall: { cells: wall, tone: { now: [place], good: range(from, from + card).filter((i) => i !== place) } }, need: needed({ now: open.slice(0, 1), pair: open.slice(1) }), lines: { rows, left, tone: {} }, open: { cells: [...open], tone: {} }, cards: row({ now: [place] }) }
        }
        yield { at: 'end', say: 'The walk is over, and every sign has its shortest card.', vars: {}, wall: { cells: wall, tone: {} }, need: needed(), open: { cells: [...open], tone: {} }, cards: row({ good: range(0, n) }) }
        return cards
      },
      code: {
        python: `
def shortest_cards(wall):
    n, size = len(wall), 1
    rank = [ord(sign) for sign in wall]                   #@ sort
    while True:                                           #@ sort
        half = size // 2
        after = rank[half:] + [0] * half if half else [0] * n
        keys = [a * (n + 200) + b for a, b in zip(rank, after)]  #@ sort
        order = sorted(range(n), key=keys.__getitem__)    #@ sort
        count, before = 0, -1
        for i in order:
            if keys[i] != before:
                count, before = count + 1, keys[i]
            rank[i] = count                               #@ sort
        if count == n:
            break
        size *= 2

    need, k = [1] * n, 0                                  #@ share
    for i in range(n):                                    #@ share
        k = max(0, k - 1)
        if rank[i] == 1:
            k = 0
            continue
        above = order[rank[i] - 2]                        #@ share
        while max(i, above) + k < n and wall[i + k] == wall[above + k]:
            k += 1                                        #@ share
        need[i] = max(need[i], k + 1)                     #@ share
        need[above] = max(need[above], k + 1)             #@ share

    cards, open_, front = [], [], 0
    for place in range(n):
        if place + need[place] <= n:                      #@ enter
            while len(open_) > front and need[open_[-1]] >= need[place]:  #@ enter
                open_.pop()                               #@ beaten
            open_.append(place)                           #@ enter
        while front < len(open_) and open_[front] + need[open_[front]] <= place:
            front += 1                                    #@ leave
        card = cards[-1] + 1 if place else n              #@ card
        if front < len(open_):                            #@ card
            card = min(card, need[open_[front]])          #@ front
        cards.append(card)                                #@ card
    return cards                                          #@ end
`,
        js: `
function shortestCards(wall) {
  const n = wall.length, keys = new Float64Array(n), packed = new Float64Array(n);
  const rank = Int32Array.from(wall, (sign) => sign.charCodeAt(0));  //@ sort
  const order = new Int32Array(n);
  for (let size = 1, count = 0; count < n; size *= 2) {   //@ sort
    const half = size >> 1;
    for (let i = 0; i < n; i++) {
      const after = half && i + half < n ? rank[i + half] : 0;
      keys[i] = rank[i] * (n + 200) + after;              //@ sort
      packed[i] = keys[i] * n + i;
    }
    packed.sort();                                        //@ sort
    count = 0;
    for (let line = 0, before = -1; line < n; line++) {
      const i = packed[line] % n;
      if (keys[i] !== before) count++;
      before = keys[i];
      order[line] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  const need = Array(n).fill(1);                          //@ share
  for (let i = 0, k = 0; i < n; i++) {                    //@ share
    k = Math.max(0, k - 1);
    if (rank[i] === 1) {
      k = 0;
      continue;
    }
    const above = order[rank[i] - 2];                     //@ share
    while (Math.max(i, above) + k < n && wall[i + k] === wall[above + k]) k++;
    need[i] = Math.max(need[i], k + 1);                   //@ share
    need[above] = Math.max(need[above], k + 1);           //@ share
  }

  const cards = [], open = [];
  let front = 0;
  for (let place = 0; place < n; place++) {
    if (place + need[place] <= n) {                       //@ enter
      while (open.length > front && need[open[open.length - 1]] >= need[place]) {  //@ enter
        open.pop();                                       //@ beaten
      }
      open.push(place);                                   //@ enter
    }
    while (front < open.length && open[front] + need[open[front]] <= place) {
      front++;                                            //@ leave
    }
    let card = place ? cards[place - 1] + 1 : n;          //@ card
    if (front < open.length) {                            //@ card
      card = Math.min(card, need[open[front]]);           //@ front
    }
    cards.push(card);                                     //@ card
  }
  return cards;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] shortestCards(String wall) {
    int n = wall.length();
    int[] rank = wall.chars().toArray(), order = new int[n];  //@ sort
    long[] keys = new long[n], packed = new long[n];
    for (int size = 1, count = 0; count < n; size *= 2) {  //@ sort
      int half = size / 2;
      for (int i = 0; i < n; i++) {
        int after = half > 0 && i + half < n ? rank[i + half] : 0;
        keys[i] = (long) rank[i] * (n + 200) + after;     //@ sort
        packed[i] = keys[i] * n + i;
      }
      Arrays.sort(packed);                                //@ sort
      long before = -1;
      count = 0;
      for (int line = 0; line < n; line++) {
        int i = (int) (packed[line] % n);
        if (keys[i] != before) count++;
        before = keys[i];
        order[line] = i;
        rank[i] = count;                                  //@ sort
      }
    }

    int[] need = new int[n];                              //@ share
    Arrays.fill(need, 1);                                 //@ share
    for (int i = 0, k = 0; i < n; i++) {                  //@ share
      k = Math.max(0, k - 1);
      if (rank[i] == 1) {
        k = 0;
        continue;
      }
      int above = order[rank[i] - 2], far = Math.max(i, above);  //@ share
      while (far + k < n && wall.charAt(i + k) == wall.charAt(above + k)) k++;
      need[i] = Math.max(need[i], k + 1);                 //@ share
      need[above] = Math.max(need[above], k + 1);         //@ share
    }

    int[] cards = new int[n], open = new int[n];
    int front = 0, back = 0;
    for (int place = 0; place < n; place++) {
      if (place + need[place] <= n) {                     //@ enter
        while (back > front && need[open[back - 1]] >= need[place]) {  //@ enter
          back--;                                         //@ beaten
        }
        open[back++] = place;                             //@ enter
      }
      while (front < back && open[front] + need[open[front]] <= place) {
        front++;                                          //@ leave
      }
      int card = place > 0 ? cards[place - 1] + 1 : n;    //@ card
      if (front < back) {                                 //@ card
        card = Math.min(card, need[open[front]]);         //@ front
      }
      cards[place] = card;                                //@ card
    }
    return cards;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <string>
#include <vector>
using namespace std;

vector<int> shortestCards(const string& wall) {
  const int n = wall.size();
  vector<int> rank(wall.begin(), wall.end()), order(n);   //@ sort
  vector<long long> keys(n), packed(n);
  for (int size = 1, count = 0; count < n; size *= 2) {   //@ sort
    int half = size / 2;
    for (int i = 0; i < n; i++) {
      int after = half > 0 && i + half < n ? rank[i + half] : 0;
      keys[i] = (long long)rank[i] * (n + 200) + after;   //@ sort
      packed[i] = keys[i] * n + i;
    }
    sort(packed.begin(), packed.end());                   //@ sort
    long long before = -1;
    count = 0;
    for (int line = 0; line < n; line++) {
      int i = packed[line] % n;
      if (keys[i] != before) count++;
      before = keys[i];
      order[line] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  vector<int> need(n, 1);                                 //@ share
  for (int i = 0, k = 0; i < n; i++) {                    //@ share
    k = max(0, k - 1);
    if (rank[i] == 1) {
      k = 0;
      continue;
    }
    int above = order[rank[i] - 2];                       //@ share
    while (max(i, above) + k < n && wall[i + k] == wall[above + k]) k++;
    need[i] = max(need[i], k + 1);                        //@ share
    need[above] = max(need[above], k + 1);                //@ share
  }

  vector<int> cards;
  deque<int> open;
  for (int place = 0; place < n; place++) {
    if (place + need[place] <= n) {                       //@ enter
      while (!open.empty() && need[open.back()] >= need[place]) {  //@ enter
        open.pop_back();                                  //@ beaten
      }
      open.push_back(place);                              //@ enter
    }
    while (!open.empty() && open.front() + need[open.front()] <= place) {
      open.pop_front();                                   //@ leave
    }
    int card = place ? cards[place - 1] + 1 : n;          //@ card
    if (!open.empty()) {                                  //@ card
      card = min(card, need[open.front()]);               //@ front
    }
    cards.push_back(card);                                //@ card
  }
  return cards;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes only pieces that begin at the sign', js: EVERY({ from: 'place' }) },
    { name: 'Counts copies that overlap as one', js: EVERY({ alone: 'wall.split(piece).length === 2' }) },
    { name: 'Never makes a piece longer', js: WALK({ longer: 'n' }) },
    { name: 'Looks only at the line above', js: WALK({ share: 'same(line, line - 1)' }) },
    { name: 'Takes an ending that stands further in front too', js: WALK({ fits: 'true' }) },
    { name: 'Keeps pieces that no longer reach the sign', js: WALK({ leave: '' }) },
    { name: 'Takes the piece that began last', js: WALK({ best: 'need[open[open.length - 1]]' }) },
  ],
  mistakes: [
    { title: 'Only pieces that begin at the sign', text: 'The card only has to contain the sign. A piece that begins further in front may be much shorter than all that begin at the sign itself, and near the end of the wall often none begins there at all.', wrong: 'Takes only pieces that begin at the sign', shows: { wall: 'yes' + 'ss' } },
    { title: 'Counting with a ready function', text: 'Functions that count a piece in a text mostly go on behind the end of the last place they found. “nanana” holds “nana” twice, but both copies share a “na”, and such a function finds only the first. Compare the first place with the last one instead.', wrong: 'Counts copies that overlap as one', shows: { wall: 'eeee' } },
    { title: 'A piece that reaches over the end', text: 'For the last beginnings even the whole rest of the wall stands somewhere else too. Then one sign more would be needed, but the wall is over. Such a beginning offers nothing.', wrong: 'Takes an ending that stands further in front too', shows: { wall: 'tootoo' } },
    { title: 'Forgetting to make the piece longer', text: 'If no short piece reaches the sign, take the card of the sign before and add this sign. Whoever looks only at the shortest pieces themselves falls back to the whole inscription.', wrong: 'Never makes a piece longer', shows: { wall: 'bzzzz' } },
  ],
  questions: [
    { q: 'Why is the ending above or below enough?', a: 'In a sorted list everything between two lines with a common beginning has this beginning as well. So the further away a line stands, the less or equally much it shares. The most is always found at one of the two neighbours.' },
    { q: 'Could there be a card that begins in front of the sign and ends right at it, but is not found?', a: 'No. If its first signs alone stand only once already, it is a piece made longer, and then the card of the sign before plus one is not longer. If they do not, it is the shortest piece from its beginning and lies in the queue.' },
    { q: 'How would you return the card itself and not only its length?', a: 'Keep where it begins as well. If the front of the queue is the shortest, the card begins there. For a card that is made longer it is the beginning of the card of the sign before. With beginning and length the piece can be cut out of the wall.' },
    { q: 'Is there a way without sorting?', a: 'Yes, a machine of all pieces of the wall, built letter by letter in linear time, also tells how long a piece must be to stand alone. It is quicker on paper, but takes more memory and is harder to write without a mistake.' },
  ],
  related: ['longest-piece-that-occurs-twice', 'the-most-valuable-piece', 'how-many-different-pieces', 'sort-all-endings-of-a-text'],
}
