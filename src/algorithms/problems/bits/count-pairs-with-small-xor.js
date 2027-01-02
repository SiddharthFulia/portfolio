const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (cards, limit) => Math.max(limit, ...cards).toString(2).length
const digits = (x, width) => (width ? x.toString(2).padStart(width, '0') : '')
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const cardsOf = (n) => (n === 1 ? '1 card' : `${n} cards`)
const pairsOf = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

export default {
  rank: 807,
  title: 'Count the pairs with a small XOR',
  known: ['Binary trie'],
  also: ['count pairs with xor less than k', 'count pairs with xor in a range', 'pairs with xor below a limit'],
  level: 'hard',
  sections: ['search-trees'],
  tags: ['bit tricks', 'trie', 'hash map', 'counting'],
  topics: ['tries', 'hash-tables'],
  about: 'How many pairs of numbers have an XOR below a limit? The digits of the limit split the question into a few easy ones.',

  task: [
    'In a box there are old postcards, and none of them is signed. Marks of the handwriting can tell who wrote them: 1 stands for a crossed seven, 2 for round dots, 4 for open loops, 8 for slanted letters, and so on. The more a mark tells, the more it is worth. `cards` holds one number for each card: all of its marks added up.',
    'Take two cards and look at the marks that only one of them has. If these are worth less than `limit` together, both cards may be from the same hand. How many pairs of cards are there for which this is true? Return their number.',
    'In numbers: `a ^ b`, the XOR of two cards, has a 1 at exactly those places at which they differ. Count the pairs with `a ^ b < limit`.',
  ],
  call: {
    name: 'sameHand',
    takes: {
      cards: { type: 'int[]', label: 'Marks of the cards', min: 0, max: 1000000, least: 2, upTo: 50000, most: 7 },
      limit: { type: 'int', label: 'Limit', min: 1, max: 1000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { cards: [8, 14, 7, 1, 12, 11, 15], limit: 5 }, out: 6, why: '8 and 12, 8 and 11, 14 and 12, 14 and 15, 12 and 15, 11 and 15. The marks in which they differ are worth 4 at most.' },
    { in: { cards: [6, 6, 6], limit: 1 }, out: 3, why: 'Less than 1 is only 0, so two cards have to be equal. Three equal cards make three pairs.' },
    { in: { cards: [7, 8], limit: 10 }, out: 0, why: 'As numbers 7 and 8 are neighbours. But they differ in all four marks, and 8 + 4 + 2 + 1 = 15.' },
  ],
  limits: [
    { is: '2 to 50,000 cards', so: 'One look at each pair would be over a billion looks. The answer can be that large too, but it still fits into 32 bits.' },
    { is: 'Numbers and limit up to 1,000,000', so: 'So 20 places in base two are enough. A walk over the places of a number has 20 steps, however many cards there are.' },
  ],
  hints: [
    'Take the limit 8. When is `a ^ b` less than 8? You can see it from the first digits of the two cards, without the last three.',
    'Now take 5, in base two 0101. Which differences are smaller? Go through its digits from the front and ask at each 1: what if there were a 0 here?',
    'After that 0 everything is allowed. So all cards with the right beginning count at once. How can you know their number without looking at each of them?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the marks of each card, 1 = it has this mark' } },
    *steps({ cards }) {
      const look = (say, tone) => ({ say, bits: { rows: cards.map((x) => [...digits(x, 4)].map(Number)), top: ['8', '4', '2', '1'], left: cards.map(String), tone } })
      yield look('Seven cards. Card 14 has slanted letters, open loops and round dots: 8 + 4 + 2.', { now: [[1, 0], [1, 1], [1, 2]] })
      yield look('14 and 12 differ only in the round dots. That is worth 2, less than 5, so they may be from the same hand.', { good: [[1, 2], [4, 2]] })
      yield look('8 and 7 are neighbours as numbers. But they differ in all four marks, 8 + 4 + 2 + 1 = 15, and that is too much.', { bad: [[0, 0], [0, 1], [0, 2], [0, 3], [2, 0], [2, 1], [2, 2], [2, 3]] })
      yield look('14 and 11 differ in the marks worth 4 and 1. That is 5, exactly the limit. It is not less, so this pair does not count.', { bad: [[1, 1], [1, 3], [5, 1], [5, 3]] })
      yield look('6 pairs of cards differ by less than 5. Return only this number, not the pairs.', {})
    },
  },
  hidden: [
    { name: 'Two equal cards', in: { cards: [6, 6], limit: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two different cards and the limit 1', in: { cards: [6, 7], limit: 1 }, breaks: 'Code that counts a difference equal to the limit.', catches: ['Counts a difference equal to the limit'] },
    { name: 'A difference equal to the limit', in: { cards: [12, 9], limit: 5 }, breaks: 'Code that subtracts the numbers in place of XOR.', catches: ['Counts a difference equal to the limit', 'Subtracts the numbers in place of XOR'] },
    { name: 'Neighbours that differ in every mark', in: { cards: [15, 16], limit: 16 }, breaks: 'Code that subtracts the numbers in place of XOR.', catches: ['Subtracts the numbers in place of XOR'] },
    { name: 'The limit is above everything', in: { cards: [1, 2, 3], limit: 100 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A limit full of ones', in: { cards: [0, 3, 5, 6, 7], limit: 7 }, breaks: 'Code that counts only the first whole branch.', catches: ['Counts a difference equal to the limit', 'Counts only the first whole branch', 'Keeps one map for all blocks'] },
    { name: 'A limit with a single 1', in: { cards: [1, 9, 8, 3, 10], limit: 8 }, breaks: 'Code that counts a difference equal to the limit, or that subtracts the numbers in place of XOR.', catches: ['Counts a difference equal to the limit', 'Subtracts the numbers in place of XOR'] },
    { name: 'Cards without any mark', in: { cards: [0, 0, 0, 0], limit: 3 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The largest numbers', in: { cards: [1000000, 475712, 1000000, 48576], limit: 1000000 }, breaks: 'Code that keeps one map for all blocks.', catches: ['Subtracts the numbers in place of XOR', 'Counts only the first whole branch', 'Keeps one map for all blocks'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair” runs out of time here in Python.', catches: ['every-pair: python'], near: ['every-pair: js, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair” runs out of time here in Python.', catches: ['every-pair: python', 'Counts only the first whole branch', 'Keeps one map for all blocks'], near: ['every-pair: js, java, cpp'] },
  ],
  random: (r, n) => ({ cards: r.ints(n ?? r.int(2, 7), 0, n ? r.pick([255, 1000000]) : r.pick([3, 7, 15])), limit: n ? r.int(1, 1000000) : r.int(1, 17) }),
  // A limit with nineteen ones, and cards all over the range
  worst: (n) => ({ cards: range(0, n).map((i) => (i * 699053) % 1000001), limit: 983039 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'With n cards there are n · (n - 1) / 2 pairs. For 50,000 cards that is 1.25 billion.',
      idea: [
        'Take each card `a` in turn and compare it with every card `b` behind it in the list. `a ^ b` keeps the marks in which the two differ, already added up. If that is less than `limit`, `pairs` goes up by 1.',
      ],
      right: 'Two cards differ in the same marks in either order. So it is enough to look at the cards behind, and in that way every pair comes up exactly once.',
      use: 'For up to some thousand cards, and to check the faster ways.',
      views: { cards: { type: 'row', label: 'cards' }, differ: { type: 'grid', label: 'where the cards behind it differ from it' } },
      *steps({ cards, limit }) {
        const n = cards.length, width = widthOf(cards, limit), top = ['sum', ...worthOf(width).map(String)]
        let pairs = 0
        yield { at: 'begin', say: `Two cards count if they differ by less than ${limit}. Compare each card with those behind it.`, vars: { limit, pairs }, cards: { cells: cards }, differ: { rows: [Array(width + 1).fill('')], top, left: [''] } }
        for (let i = 0; i + 1 < n; i++) {
          const behind = range(i + 1, n), found = behind.map((j) => cards[i] ^ cards[j]), fits = behind.filter((j) => (cards[i] ^ cards[j]) < limit)
          pairs += fits.length
          yield {
            at: ['compare', ...(fits.length ? ['count'] : [])],
            say: `${cards[i]} and the ${behind.length === 1 ? 'card' : `${behind.length} cards`} behind it: the ${behind.length === 1 ? 'difference is' : 'differences are'} ${found.join(', ')}. ${behind.length === 1 ? `That is ${fits.length ? '' : 'not '}less than ${limit}` : `${['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][fits.length] ?? fits.length} of these ${fits.length > 1 ? 'are' : 'is'} less than ${limit}`}. So far ${pairsOf(pairs)}.`,
            vars: { limit, pairs }, cards: { cells: cards, tone: { gone: range(0, i), now: [i], good: fits } },
            differ: { rows: found.map((x) => [x, ...[...digits(x, width)].map(Number)]), top, left: behind.map((j) => `${cards[j]}`), tone: Object.fromEntries([['good', true], ['bad', false]].map(([tone, fit]) => [tone, found.flatMap((x, k) => ((x < limit) === fit ? [[k, 0], ...[...digits(x, width)].flatMap((d, c) => (d === '1' ? [[k, c + 1]] : []))] : []))])) },
          }
        }
        yield { at: 'done', say: `Every pair was compared. ${pairsOf(pairs)} differ${pairs === 1 ? 's' : ''} by less than ${limit}.`, vars: { limit, pairs }, cards: { cells: cards }, differ: { rows: [Array(width + 1).fill('')], top, left: [''] } }
        return pairs
      },
      code: {
        python: `
def same_hand(cards, limit):
    pairs = 0                                 #@ begin
    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):
            if cards[i] ^ cards[j] < limit:   #@ compare
                pairs += 1                    #@ count
    return pairs                              #@ done
`,
        js: `
function sameHand(cards, limit) {
  let pairs = 0;                              //@ begin
  for (let i = 0; i < cards.length; i++) {
    const a = cards[i];
    for (let j = i + 1; j < cards.length; j++) {
      const b = cards[j];
      if ((a ^ b) < limit)                    //@ compare
        pairs++;                              //@ count
    }
  }
  return pairs;                               //@ done
}
`,
        java: `
class Solution {
  static int sameHand(int[] cards, int limit) {
    int pairs = 0;                            //@ begin
    for (int i = 0; i < cards.length; i++) {
      int a = cards[i];
      for (int j = i + 1; j < cards.length; j++) {
        int b = cards[j];
        if ((a ^ b) < limit)                  //@ compare
          pairs++;                            //@ count
      }
    }
    return pairs;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sameHand(const vector<int>& cards, int limit) {
  int pairs = 0;                              //@ begin
  for (size_t i = 0; i < cards.size(); i++) {
    int a = cards[i];
    for (size_t j = i + 1; j < cards.size(); j++) {
      int b = cards[j];
      if ((a ^ b) < limit)                    //@ compare
        pairs++;                              //@ count
    }
  }
  return pairs;                               //@ done
}
`,
      },
    },
    {
      id: 'tree-with-counters',
      name: 'Walk down a tree of digits and count whole branches',
      time: 'O(n · b)', space: 'O(n · b)', growth: false,
      cost: 'b is the number of places, 20 here. Each card goes down twice, once to count and once to be put in. The tree gets at most b new nodes for each card.',
      idea: [
        'Put the cards into a tree of digits, the highest place first. At every node `next` tells where the digits 0 and 1 lead, and `size` how many cards went through. Node 1 is the top. Node 0 stays empty: ways that no card has taken lead there.',
        'For each card let the limit lead the way, from the highest place down. `p` counts the places from the right, from 0 on: the place worth 4 is `p` = 2. `digit` is what the card has there. If the limit has a 0, a difference at this place would be too much: go on with the same digit.',
        'If the limit has a 1, all cards in the branch with the same digit count. The limit is ahead by this place, and the places below cannot make up for it. **So add `size` at once and do not enter this branch.** The others now differ here just as the limit asks, so go on with them.',
        'Put a card in only after its walk. Then it meets only earlier cards, and each pair counts once.',
      ],
      right: 'On the way down, the difference has the same digits as the limit so far. A difference is smaller than the limit when at the first place where the two are not the same, the limit has the 1. The walk counts exactly there. If it comes to the end, the difference is the limit itself, and that does not count.',
      use: 'When cards come in one after the other, or when each new card has a limit of its own: the tree stays the same, only the walk changes.',
      views: { tree: { type: 'tree', label: 'digits of the cards, ×2 = two cards' }, cards: { type: 'row', label: 'cards' } },
      *steps({ cards, limit }) {
        const width = widthOf(cards, limit), aim = digits(limit, width), worth = worthOf(width)
        const cells = [''], next = [{}], size = [0], leaf = {}
        // The nodes on the way of a card, the branches that count, and how far it gets
        const walk = (card) => {
          let node = 0
          const way = [], whole = []
          for (const [c, d] of [...digits(card, width)].entries()) {
            const same = next[node][d], turn = aim[c] === '1'
            if (turn) whole.push(same)
            node = turn ? next[node][d === '0' ? '1' : '0'] : same
            if (node === undefined) break
            way.push(node)
          }
          return { way, whole }
        }
        const below = (node) => (node === undefined ? [] : [node, ...Object.values(next[node]).flatMap(below)])
        const put = (card) => {
          let node = 0
          const way = []
          size[0]++
          for (const d of digits(card, width)) {
            if (next[node][d] === undefined) { next[node][d] = cells.length; cells.push(d); next.push({}); size.push(0) }
            node = next[node][d]
            size[node]++
            way.push(node)
          }
          leaf[node] = card
          return way
        }
        // The card to follow place by place: the first one that gets farthest down
        let slow = 0, far = -1
        for (const [i, card] of cards.entries()) {
          const { way, whole } = walk(card), got = way.length + (whole.at(-1) === undefined ? 0 : 1)
          if (i && got > far) { far = got; slow = i }
          put(card)
        }
        cells.length = 1; next.length = 1; next[0] = {}; size.length = 1; size[0] = 0
        for (const k of Object.keys(leaf)) delete leaf[k]

        let pairs = 0
        const kids = () => next.map((ways) => ['0', '1'].flatMap((d) => (ways[d] === undefined ? [] : [ways[d]])))
        const notes = () => Object.fromEntries(cells.flatMap((_, k) => (leaf[k] !== undefined ? [[k, size[k] > 1 ? `${leaf[k]} ×${size[k]}` : `${leaf[k]}`]] : k && size[k] > 1 ? [[k, `×${size[k]}`]] : [])))
        const draw = (at, say, tone, look) => ({ at, say, vars: { limit, pairs }, tree: { cells: [...cells], kids: kids(), root: 0, notes: notes(), tone }, cards: { cells: cards, ...look } })
        yield draw('begin', `The limit ${limit} is ${aim}, with 0 at all higher places. Each card first counts its partners in the tree, then it is put in. So far the tree is empty.`, {}, {})
        for (const [i, card] of cards.entries()) {
          const own = digits(card, width), { way, whole } = walk(card), mates = () => range(0, i).filter((j) => (cards[j] ^ card) < limit)
          const row = { tone: { kept: range(0, i), now: [i] } }
          if (i === slow && i) {
            yield draw('top', `Now follow ${card} place by place. It is ${own}, and the limit is ${aim}. Start at the top of the tree.`, { now: [0] }, row)
            let sofar = 0
            const seen = []
            for (let c = 0; c < width; c++) {
              const turn = aim[c] === '1', same = turn ? whole[[...aim.slice(0, c)].filter((d) => d === '1').length] : way[c], w = worth[c]
              const on = way.slice(0, c + 1), stop = way[c] === undefined, last = c === width - 1
              if (!turn) {
                yield draw('same', `Place ${w}: the limit has a 0${sofar ? `. The difference is ${sofar} already, and ${sofar} + ${w}` : `, and a difference of ${w}`} would be too much. ${last ? `The same digit makes exactly ${limit}, and that is not less.` : stop ? `No card has the same digit, ${own[c]}, so the walk ends.` : `Go down by the same digit, ${own[c]}.`}`, { good: seen, now: on }, row)
              } else {
                const n = same === undefined ? 0 : size[same]
                pairs += n
                seen.push(...below(same))
                yield draw(['all', 'other'], `Place ${w}: the limit has a 1. ${n ? `The branch with the same digit holds ${cardsOf(n)}. ${last ? `The difference is ${sofar}` : `${n === 1 ? 'It differs' : 'They differ'} by at most ${sofar + w - 1}`}, so count ${n === 1 ? 'it' : 'all'}.` : `No card has the same digit, ${own[c]}.`} ${last ? `The other digit makes ${limit}, not less.` : stop ? 'Nobody has the other digit, so the walk ends.' : `The other digit makes ${sofar + w}: go on there.`}`, { good: [...seen], now: on }, row)
                sofar += w
              }
              if (stop) break
            }
          } else {
            const early = i < slow, sizes = whole.map((k) => (k === undefined ? 0 : size[k])), sum = sizes.reduce((a, x) => a + x, 0), some = sizes.filter(Boolean)
            pairs += sum
            const spots = whole.flatMap(below), fits = mates()
            const own2 = early ? put(card) : []
            yield draw(['all', 'other', 'same', ...(early ? ['put'] : [])], !i ? `${card} is ${own}. The tree is still empty, so there is no partner. Put it in: each node on its way now holds one card.` : early && !sum ? `${card} is ${own}. Its walk finds no partner${i === 1 ? ', and you will soon see how a walk goes' : ''}. Put it in, with one card more for every node on its way.` : `${card} is ${own}. ${sum ? `${some.length > 1 ? 'Whole branches on its way hold' : 'One whole branch on its way holds'} ${some.length > 1 && some.length < 4 ? `${some.join(' + ')} = ` : ''}${cardsOf(sum)}` : 'No branch on its way counts'}. So far ${pairsOf(pairs)}.${early ? ` Then put ${card} in.` : ''}`, { good: spots, now: (early ? own2 : way).filter((k) => !spots.includes(k)) }, { tone: { kept: range(0, i).filter((j) => !fits.includes(j)), good: fits, now: [i] } })
            if (early) continue
          }
          yield draw('put', `Put ${card} into the tree. Every node on its way holds one card more.`, { now: put(card) }, { tone: { kept: range(0, i), now: [i] } })
        }
        yield draw('done', `Every card has met all earlier ones. ${pairsOf(pairs)} differ${pairs === 1 ? 's' : ''} by less than ${limit}.`, {}, {})
        return pairs
      },
      code: {
        python: `
def same_hand(cards, limit):
    next, size = [[0, 0], [0, 0]], [0, 0]     #@ begin
    pairs = 0
    for card in cards:
        node = 1                              #@ top
        for p in range(19, -1, -1):
            digit = card >> p & 1
            if limit >> p & 1:
                pairs += size[next[node][digit]]   #@ all
                node = next[node][1 - digit]  #@ other
            else:
                node = next[node][digit]      #@ same
        node = 1
        for p in range(19, -1, -1):
            digit = card >> p & 1
            if next[node][digit] == 0:
                next[node][digit] = len(next)
                next.append([0, 0])
                size.append(0)
            node = next[node][digit]
            size[node] += 1                   #@ put
    return pairs                              #@ done
`,
        js: `
function sameHand(cards, limit) {
  const next = [[0, 0], [0, 0]], size = [0, 0];   //@ begin
  let pairs = 0;
  for (const card of cards) {
    let node = 1;                             //@ top
    for (let p = 19; p >= 0; p--) {
      const digit = card >> p & 1;
      if (limit >> p & 1) {
        pairs += size[next[node][digit]];     //@ all
        node = next[node][1 - digit];         //@ other
      } else {
        node = next[node][digit];             //@ same
      }
    }
    node = 1;
    for (let p = 19; p >= 0; p--) {
      const digit = card >> p & 1;
      if (next[node][digit] === 0) {
        next[node][digit] = next.length;
        next.push([0, 0]);
        size.push(0);
      }
      node = next[node][digit];
      size[node]++;                           //@ put
    }
  }
  return pairs;                               //@ done
}
`,
        java: `
class Solution {
  static int sameHand(int[] cards, int limit) {
    int[][] next = new int[2 + 20 * cards.length][2];   //@ begin
    int[] size = new int[next.length];
    int pairs = 0, nodes = 2;
    for (int card : cards) {
      int node = 1;                           //@ top
      for (int p = 19; p >= 0; p--) {
        int digit = card >> p & 1;
        if ((limit >> p & 1) == 1) {
          pairs += size[next[node][digit]];   //@ all
          node = next[node][1 - digit];       //@ other
        } else {
          node = next[node][digit];           //@ same
        }
      }
      node = 1;
      for (int p = 19; p >= 0; p--) {
        int digit = card >> p & 1;
        if (next[node][digit] == 0) next[node][digit] = nodes++;
        node = next[node][digit];
        size[node]++;                         //@ put
      }
    }
    return pairs;                             //@ done
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

int sameHand(const vector<int>& cards, int limit) {
  vector<array<int, 2>> next(2, {0, 0});      //@ begin
  vector<int> size(2, 0);
  int pairs = 0;
  for (int card : cards) {
    int node = 1;                             //@ top
    for (int p = 19; p >= 0; p--) {
      int digit = card >> p & 1;
      if (limit >> p & 1) {
        pairs += size[next[node][digit]];     //@ all
        node = next[node][1 - digit];         //@ other
      } else {
        node = next[node][digit];             //@ same
      }
    }
    node = 1;
    for (int p = 19; p >= 0; p--) {
      int digit = card >> p & 1;
      if (next[node][digit] == 0) {
        next[node][digit] = next.size();
        next.push_back({0, 0});
        size.push_back(0);
      }
      node = next[node][digit];
      size[node]++;                           //@ put
    }
  }
  return pairs;                               //@ done
}
`,
      },
    },
    {
      id: 'blocks',
      name: 'Turn "less than" into a few questions "equal to"',
      time: 'O(n · b)', space: 'O(n)', growth: false,
      cost: 'One walk over the cards for each 1 of the limit, so at most 20 walks. There is one look into the map for each card, and the map never holds more than n beginnings.',
      idea: [
        'Which numbers are less than 5? In base two 5 is 0101. Turn one of its ones into a 0, and whatever follows, the number is smaller. The first 1 gives 00 and then anything: 0 to 3. The last 1 gives 0100: just the 4. **So every 1 of the limit gives one block, and a block has a fixed beginning.**',
        'Take one block. `p` is the number of digits that are free, and `wanted` is the beginning in front of them. Now only beginnings matter: `card >> p` cuts the last `p` digits off, and what is left is `start`. Two cards belong to the block if their beginnings have the XOR `wanted`.',
        'So for each card exactly one beginning fits: `start ^ wanted`. The map `times` tells how many earlier cards have it. Add that to `pairs` and write down the own beginning. For the next block start with an empty map.',
      ],
      right: 'Compare a smaller number with the limit, digit by digit from the front. At the first place where they are not the same, the limit has a 1 and the number a 0. This place names the block, and there is only one such place. So each allowed difference is in exactly one block, and no pair counts twice.',
      use: 'When all cards and the limit are known at the start. No tree is needed. Splitting a range into blocks with a fixed beginning helps with other questions about digits too.',
      views: { bits: { type: 'grid', label: 'cards in base two, * = anything' }, times: { type: 'map', label: 'beginning → how many cards' } },
      *steps({ cards, limit }) {
        const width = widthOf(cards, limit), aim = digits(limit, width), ones = range(0, width).filter((c) => aim[c] === '1'), n = cards.length
        const rows = cards.map((x) => [...digits(x, width)]), top = worthOf(width).map(String), left = cards.map(String)
        let pairs = 0
        const draw = (at, say, block, times, tone, keys = {}) => ({ at, say, vars: { limit, pairs }, bits: { rows: [...rows, block ?? [...aim]], top, left: [...left, block ? 'wanted' : 'limit'], tone }, times: { pairs: [...times.entries()], tone: keys } })
        yield draw('begin', `The limit ${limit} is ${aim}. It has ${ones.length === 1 ? 'a single 1, and this gives the one block' : `${ones.length} ones, and each of them gives one block`} of differences that are small enough.`, undefined, new Map(), { now: ones.map((c) => [n, c]) })
        for (const [k, c] of ones.entries()) {
          const p = width - 1 - c, wanted = (limit >> p) ^ 1, begin = digits(wanted, c + 1), low = wanted * 2 ** p, block = [...begin, ...Array(p).fill('*')], times = new Map()
          const cut = range(0, n).flatMap((r) => range(c + 1, width).map((x) => [r, x])), front = (r) => range(0, c + 1).map((x) => [r, x])
          yield draw('block', `In ${aim} turn the 1 worth ${2 ** p} into a 0: ${begin}. ${p ? `Behind it anything may follow, so this block is ${low} to ${low + 2 ** p - 1}.${k ? '' : ` Only the first ${c + 1 === 1 ? 'digit matters' : `${c + 1} digits matter`}.`}` : `No digit is left behind it, so this block is just the ${low}.`}`, block, times, { gone: cut, now: [[n, c]], kept: front(n).slice(0, -1) })
          for (const [i, card] of cards.entries()) {
            const start = digits(card >> p, c + 1), mate = digits((card >> p) ^ wanted, c + 1), found = times.get(mate) ?? 0, mates = range(0, i).filter((j) => digits(cards[j] >> p, c + 1) === mate)
            pairs += found
            times.set(start, (times.get(start) ?? 0) + 1)
            yield draw(['look', 'note'], `The card ${card} ${p ? `begins with the ${start.length === 1 ? 'digit' : 'digits'} ${start}` : `is ${start}`}. ${wanted ? `A partner has to ${p ? 'begin with' : 'be'} ${i ? '' : `${start} ^ ${begin} = `}${mate}` : i ? 'A partner has to begin in the same way' : `The block begins with ${begin}, so nothing may differ here: a partner has to begin in the same way`}. ${found ? `${found === 1 ? '1 earlier card does' : `${found} earlier cards do`}, so ${pairsOf(pairs)} now.`.replace(' does,', p ? ' does,' : ' is,').replace(' do,', p ? ' do,' : ' are,') : `No earlier card ${p ? 'does' : 'is'}.`}`, block, times, { gone: cut, now: front(i), good: mates.flatMap(front), kept: front(n) }, { now: [start], good: found && mate !== start ? [mate] : [] })
          }
        }
        yield draw('done', `Every block is done. ${pairsOf(pairs)} differ${pairs === 1 ? 's' : ''} by less than ${limit}.`, undefined, new Map(), {})
        return pairs
      },
      code: {
        python: `
def same_hand(cards, limit):
    pairs = 0                                 #@ begin
    for p in range(19, -1, -1):
        if limit >> p & 1 == 0:
            continue
        wanted = (limit >> p) ^ 1             #@ block
        times = {}
        for card in cards:
            start = card >> p
            pairs += times.get(start ^ wanted, 0)   #@ look
            times[start] = times.get(start, 0) + 1  #@ note
    return pairs                              #@ done
`,
        js: `
function sameHand(cards, limit) {
  let pairs = 0;                              //@ begin
  for (let p = 19; p >= 0; p--) {
    if ((limit >> p & 1) === 0) continue;
    const wanted = (limit >> p) ^ 1;          //@ block
    const times = new Map();
    for (const card of cards) {
      const start = card >> p;
      pairs += times.get(start ^ wanted) ?? 0;        //@ look
      times.set(start, (times.get(start) ?? 0) + 1);  //@ note
    }
  }
  return pairs;                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int sameHand(int[] cards, int limit) {
    int pairs = 0;                            //@ begin
    for (int p = 19; p >= 0; p--) {
      if ((limit >> p & 1) == 0) continue;
      int wanted = (limit >> p) ^ 1;          //@ block
      Map<Integer, Integer> times = new HashMap<>();
      for (int card : cards) {
        int start = card >> p;
        pairs += times.getOrDefault(start ^ wanted, 0);   //@ look
        times.merge(start, 1, Integer::sum);  //@ note
      }
    }
    return pairs;                             //@ done
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int sameHand(const vector<int>& cards, int limit) {
  int pairs = 0;                              //@ begin
  for (int p = 19; p >= 0; p--) {
    if ((limit >> p & 1) == 0) continue;
    int wanted = (limit >> p) ^ 1;            //@ block
    unordered_map<int, int> times;
    for (int card : cards) {
      int start = card >> p;
      auto mate = times.find(start ^ wanted);
      if (mate != times.end()) pairs += mate->second;   //@ look
      times[start]++;                         //@ note
    }
  }
  return pairs;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a difference equal to the limit',
      js: `
function sameHand(cards, limit) {
  let pairs = 0;
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if ((cards[i] ^ cards[j]) <= limit) pairs++;
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Subtracts the numbers in place of XOR',
      js: `
function sameHand(cards, limit) {
  let pairs = 0;
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if (Math.abs(cards[i] - cards[j]) < limit) pairs++;
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts only the first whole branch',
      js: `
function sameHand(cards, limit) {
  const p = 31 - Math.clz32(limit), times = new Map();
  let pairs = 0;
  for (const card of cards) {
    const start = card >> p;
    pairs += times.get(start) ?? 0;
    times.set(start, (times.get(start) ?? 0) + 1);
  }
  return pairs;
}
`,
    },
    {
      name: 'Keeps one map for all blocks',
      js: `
function sameHand(cards, limit) {
  const times = new Map();
  let pairs = 0;
  for (let p = 19; p >= 0; p--) {
    if ((limit >> p & 1) === 0) continue;
    const wanted = (limit >> p) ^ 1;
    for (const card of cards) {
      const start = card >> p;
      pairs += times.get(start ^ wanted) ?? 0;
      times.set(start, (times.get(start) ?? 0) + 1);
    }
  }
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the limit itself', text: 'The difference has to be less than the limit. A walk through the tree that comes to the end has found a difference equal to the limit. Nothing may be added there.', wrong: 'Counts a difference equal to the limit', shows: { cards: [14, 11], limit: 5 } },
    { title: 'Taking the distance of the numbers', text: '7 and 8 are only 1 apart, but as cards they differ in all four marks. A small distance does not mean a small XOR.', wrong: 'Subtracts the numbers in place of XOR', shows: { cards: [7, 8], limit: 5 } },
    { title: 'Stopping after the first branch', text: 'With the limit 5 the first branch holds the differences 0 to 3. The 4 is allowed too, and it is found only if the walk goes on in the other branch.', wrong: 'Counts only the first whole branch', shows: { cards: [12, 8], limit: 5 } },
    { title: 'Pairing a card with itself', text: 'A card differs from itself by 0, and 0 is always less than the limit. So first look for partners, and only then write the card down.' },
    { title: 'Keeping the map for the next block', text: 'In the first block the card 8 is written down with its beginning 10, which is the number 2. In the second block the card 6 looks for 6 ^ 4 = 2 and would find that entry, though there is no card 2. So each block needs an empty map.', wrong: 'Keeps one map for all blocks', shows: { cards: [6, 8], limit: 5 } },
  ],
  questions: [
    { q: 'Can the cards be sorted into groups, one for each hand?', a: 'Only if the limit is 1, 2, 4, 8 and so on: then all cards with the same beginning are one group. With 5 it does not work: 14 and 12 may be from the same hand, and 12 and 8 as well, but 14 and 8 differ by 6. So the pairs have to be counted.' },
    { q: 'How do I count the pairs with an XOR from 6 to 10?', a: 'Count twice and subtract. `sameHand(cards, 11)` counts all pairs up to 10, and `sameHand(cards, 6)` counts those up to 5. What is left is 6 to 10.' },
    { q: 'What is different from the search for the largest XOR?', a: 'There each card takes the other digit wherever it can and ends at one single partner. Here the limit says which digit to take, and many partners are counted without being visited. That is why the nodes need a counter.' },
    { q: 'What if the limit has more digits than every card?', a: 'Then all cards have a 0 where the limit has its first 1. So all beginnings are the same, and the first block already holds every pair. The other blocks add nothing.' },
  ],
  related: ['largest-xor-of-two-numbers', 'cuts-with-equal-xor-on-both-sides', 'two-words-without-common-letters'],
}
