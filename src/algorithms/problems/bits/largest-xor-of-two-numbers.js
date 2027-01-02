const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (cards) => Math.max(1, Math.max(...cards).toString(2).length)
const digits = (x, width) => x.toString(2).padStart(width, '0')
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))

export default {
  rank: 400,
  title: 'Two numbers with the largest XOR',
  also: ['maximum xor of two numbers in an array', 'largest xor pair', 'binary trie'],
  level: 'medium',
  sections: ['advanced-strings', 'search-trees'],
  tags: ['bit tricks', 'trie', 'hash set', 'greedy'],
  topics: ['tries', 'hash-tables'],
  about: 'Choose two numbers of a list so that as many of their high places in base two as possible are different.',

  task: [
    'In a card game every card has some coloured stripes. The stripes are worth 1, 2, 4, 8 and so on, no card has the same stripe twice, and the number on the card is the sum of its stripes.',
    'You lay down two cards at once. A stripe that is on both of them does not count, all others add up to your points. So a 5 and a 6 give 3 points: the 4 is on both, the 1 and the 2 count. That is the XOR of the two numbers. `cards` holds the numbers in your hand. Return the most points you can make with two of them.',
  ],
  call: {
    name: 'mostPoints',
    takes: { cards: { type: 'int[]', label: 'Cards in your hand', min: 0, max: 1000000000, least: 2, upTo: 50000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { cards: [9, 14, 3, 20, 6] }, out: 29, why: '9 is 8 + 1 and 20 is 16 + 4. They share no stripe, so all of them count: 16 + 8 + 4 + 1.' },
    { in: { cards: [17, 15, 16] }, out: 31, why: '16 and 15 have all five stripes between them. The highest card, 17, shares the 1 with 15 and makes only 30.' },
    { in: { cards: [6, 6] }, out: 0, why: 'Two equal cards share every stripe, and nothing is left to count.' },
  ],
  limits: [
    { is: '2 to 50,000 cards', so: 'That makes up to 1.25 billion pairs. Trying them all takes too long.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 places in base two. Going through all cards once for each place is fast enough.' },
  ],
  hints: [
    'What is worth more: that two cards differ in the stripe worth 16, or that they differ in all the stripes below it?',
    'So the answer can be decided from the highest place down. Which partner would a card like to have at each place?',
    'If `a ^ b = c`, then `a ^ c = b`. So when you know a card and the points you want, you also know which partner it needs.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'two cards and their points, in base two' } },
    *steps({ cards }) {
      const draw = (say, rows, left, tone) => ({ say, bits: { rows: rows.map((x) => (x === null ? Array(5).fill('') : [...digits(x, 5)])), top: worthOf(5), left, tone } })
      const line = (r, cols) => cols.map((c) => [r, c])
      yield draw('Five cards. Each number is the sum of its stripes: 9 is 8 + 1, and 20 is 16 + 4.', cards, cards, {})
      yield draw('Lay down 14 and 20. Both have the stripe worth 4, so it does not count.', [14, 20, null], [14, 20, 'points'], { bad: [[0, 2], [1, 2]] })
      yield draw('The stripes worth 16, 8 and 2 are on one card only. That makes 26 points.', [14, 20, 26], [14, 20, 'points'], { bad: line(2, [2]), pair: line(2, [0, 1, 3]) })
      yield draw('14 and 20 are the two highest cards, but not the best pair. 9 and 20 share no stripe and make 29.', [9, 20, 29], [9, 20, 'points'], { good: line(2, [0, 1, 2, 4]) })
      yield draw('No other two cards make more. Return the points, 29, and not the cards.', [9, 20, 29], [9, 20, 'points'], { good: line(2, range(0, 5)) })
    },
  },
  hidden: [
    { name: 'A card without stripes', in: { cards: [0, 5, 2] }, breaks: 'Code that takes the highest and the lowest card.', catches: ['Takes the highest and the lowest card'] },
    { name: 'All cards the same', in: { cards: [12, 12, 12, 12] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Neighbours that share nothing', in: { cards: [8, 7, 12] }, breaks: 'Code that looks for a partner for the highest card only.', catches: ['Takes the two highest cards', 'Takes the highest and the lowest card', 'Looks for a partner for the highest card only'] },
    { name: 'The highest card is not needed', in: { cards: [33, 31, 32, 2] }, breaks: 'Code that takes the two highest cards.', catches: ['Takes the two highest cards', 'Takes the highest and the lowest card', 'Looks for a partner for the highest card only'] },
    { name: 'One stripe on each card', in: { cards: [1, 2, 4, 8, 16] }, breaks: 'Code that decides each place without the others.', catches: ['Takes the highest and the lowest card', 'Decides each place without the others'] },
    { name: 'The best pair is in the middle', in: { cards: [40, 41, 23, 44, 47] }, breaks: 'Code that looks for a partner for the highest card only, or that takes the two highest cards.', catches: ['Takes the two highest cards', 'Takes the highest and the lowest card', 'Looks for a partner for the highest card only'] },
    { name: 'Equal at the start, different at the end', in: { cards: [1000, 1001, 1003, 1006] }, breaks: 'Code that takes the highest and the lowest card, or that takes the two highest cards.', catches: ['Takes the two highest cards', 'Takes the highest and the lowest card'] },
    { name: 'The largest numbers', in: { cards: [1000000000, 999999999, 536870911, 0] }, breaks: 'Code that decides each place without the others, or that takes the two highest cards.', catches: ['Takes the two highest cards', 'Decides each place without the others'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair” runs out of time here in Python.', catches: ['every-pair: python', 'Takes the two highest cards', 'Takes the highest and the lowest card', 'Looks for a partner for the highest card only'], near: ['every-pair: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair” runs out of time here in Python.', catches: ['every-pair: python', 'Takes the two highest cards', 'Takes the highest and the lowest card', 'Looks for a partner for the highest card only', 'Decides each place without the others'], near: ['every-pair: js, java, cpp'] },
  ],
  random: (r, n) => ({ cards: r.ints(n ?? r.int(2, 6), 0, n ? 1000000000 : 63) }),
  worst: (n) => ({ cards: range(0, n).map((i) => (i * 19993) % 1000000000) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 pairs, with one XOR and one comparison for each. For 50,000 cards that is more than a billion.',
      idea: ['Take each card in turn and combine it with every card that comes behind it in the list. `a ^ b` gives the points of a pair at once. Remember the best result so far.'],
      right: 'Two cards give the same points in either order, so it is enough to look at the ones behind. That way every pair is tried exactly once, and the largest result is kept.',
      use: 'For up to some thousand cards, where the short code is worth more than the time.',
      views: { cards: { type: 'row', label: 'cards' }, bits: { type: 'grid', label: 'the best partner for this card' } },
      *steps({ cards }) {
        const width = widthOf(cards), row = (x) => [...digits(x, width)]
        let best = 0, pair = [0, 1]
        yield { at: 'begin', say: 'Nothing has been tried yet, so the best is 0. Two equal cards would give that too.', vars: { best }, cards: { cells: cards }, bits: { rows: [0, 0, 0].map(() => Array(width).fill('')), top: worthOf(width), left: ['card', 'partner', 'points'] } }
        for (let i = 0; i < cards.length - 1; i++) {
          let j = i + 1
          for (let k = i + 1; k < cards.length; k++) if ((cards[i] ^ cards[k]) > (cards[i] ^ cards[j])) j = k
          const points = cards[i] ^ cards[j], better = points > best, left = cards.length - 1 - i
          if (better) { best = points; pair = [i, j] }
          yield { at: ['try', better && 'better'].filter(Boolean), say: `${cards[i]} with ${left === 1 ? 'the card behind it' : `the ${left} cards behind it`}: ${left === 1 ? `${points} points` : `the most is ${points}, with ${cards[j]}`}. ${better ? `The best is now ${best}.` : `The best stays ${best}.`}`, vars: { best }, cards: { cells: cards, at: { i }, tone: { gone: range(0, i), now: [i], [better ? 'good' : 'pair']: [j] } }, bits: { rows: [row(cards[i]), row(cards[j]), row(points)], top: worthOf(width), left: [cards[i], cards[j], 'points'], tone: { [better ? 'good' : 'pair']: row(points).flatMap((d, c) => (d === '1' ? [[2, c]] : [])) } } }
        }
        yield { at: 'done', say: `Every pair was tried. The most is ${best}, with ${cards[pair[0]]} and ${cards[pair[1]]}.`, vars: { best }, cards: { cells: cards, tone: { good: pair } }, bits: { rows: [row(cards[pair[0]]), row(cards[pair[1]]), row(best)], top: worthOf(width), left: [cards[pair[0]], cards[pair[1]], 'points'], tone: { good: range(0, width).map((c) => [2, c]) } } }
        return best
      },
      code: {
        python: `
def most_points(cards):
    best = 0                                  #@ begin
    for i in range(len(cards)):
        for j in range(i + 1, len(cards)):
            points = cards[i] ^ cards[j]      #@ try
            if points > best:
                best = points                 #@ better
    return best                               #@ done
`,
        js: `
function mostPoints(cards) {
  let best = 0;                               //@ begin
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const points = cards[i] ^ cards[j];     //@ try
      if (points > best) best = points;       //@ better
    }
  }
  return best;                                //@ done
}
`,
        java: `
class Solution {
  static int mostPoints(int[] cards) {
    int best = 0;                             //@ begin
    for (int i = 0; i < cards.length; i++) {
      for (int j = i + 1; j < cards.length; j++) {
        int points = cards[i] ^ cards[j];     //@ try
        if (points > best) best = points;     //@ better
      }
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostPoints(const vector<int>& cards) {
  int best = 0;                               //@ begin
  for (size_t i = 0; i < cards.size(); i++) {
    for (size_t j = i + 1; j < cards.size(); j++) {
      int points = cards[i] ^ cards[j];       //@ try
      if (points > best) best = points;       //@ better
    }
  }
  return best;                                //@ done
}
`,
      },
    },
    {
      id: 'tree-of-digits',
      name: 'Put the cards into a tree and take the other branch',
      time: 'O(n · b)', space: 'O(n · b)', growth: false,
      cost: 'b is the number of places, 30 here. Each card goes down the tree twice, once to be put in and once to find its partner, with one step per place. The tree has at most b nodes for each card.',
      idea: [
        'Build a tree of the digits, from the highest place down. At every node there are two ways, 0 and 1, and each card is a way from the top to the bottom. Cards that begin alike share the first part.',
        'For each card look for the partner that gives the most. At every node try the branch with the other digit, because then this place counts. Only if no card went there, take the branch with the same digit.',
      ],
      right: 'A place is worth more than all lower ones together, 16 against 8 + 4 + 2 + 1. So it is always right to win a place when that is possible, whatever it costs further down. The way through the tree does this at every place, and so it ends at the best partner for this card. The best of all cards is the answer.',
      use: 'When cards come in one after the other, or when you have to find the best partner for given numbers again and again. A tree of this kind is called a trie.',
      views: { tree: { type: 'tree', label: 'the digits of the cards, from the highest down' }, cards: { type: 'row', label: 'cards' } },
      *steps({ cards }) {
        const width = widthOf(cards), cells = [''], next = [{}], notes = {}
        const kids = () => next.map((ways) => ['0', '1'].flatMap((d) => (ways[d] === undefined ? [] : [ways[d]])))
        const draw = (at, say, vars, tone, look) => ({ at, say, vars, tree: { cells: [...cells], kids: kids(), root: 0, notes: { ...notes }, tone }, cards: { cells: cards, ...look } })
        let best = 0, winner = 0
        yield draw('begin', `Look for the best partner of each card. For that, put all cards into a tree: ${width === 1 ? 'one step' : `${width} steps`} down, one for each digit, the most valuable digit first.`, {}, {}, {})
        for (const [i, card] of cards.entries()) {
          let node = 0, fresh = 0
          const way = []
          for (const d of digits(card, width)) {
            if (next[node][d] === undefined) { next[node][d] = cells.length; cells.push(d); next.push({}); fresh++ }
            node = next[node][d]
            way.push(node)
          }
          notes[node] = `${card}`
          const old = width - fresh
          yield draw('put', `Put ${card} in: ${digits(card, width)}. ${!fresh ? 'This way is there already.' : !old ? 'All of its way is new.' : `The first ${old === 1 ? 'step is' : `${old} steps are`} there already, the rest is new.`}`, {}, { now: way }, { at: { i }, tone: { kept: range(0, i), now: [i] } })
        }
        for (const [i, card] of cards.entries()) {
          let node = 0, points = 0
          const won = [], same = []
          for (const [c, d] of [...digits(card, width)].entries()) {
            const other = d === '0' ? '1' : '0', wins = next[node][other] !== undefined
            node = next[node][wins ? other : d]
            if (wins) points += 2 ** (width - 1 - c)
            ;(wins ? won : same).push(node)
          }
          const better = points > best
          if (better) { best = points; winner = i }
          yield draw(won.length ? 'walk' : 'along', `${card} is ${digits(card, width)}. Go down by the other digit wherever there is one, at ${won.length === 1 ? '1 place' : `${won.length} places`} of ${width}. That leads to ${notes[node]}: ${points} points. ${better ? `The best is now ${best}.` : `The best stays ${best}.`}`, { best }, { [better ? 'good' : 'pair']: won, bad: same }, { at: { i }, tone: { gone: range(0, i), now: [i], [better ? 'good' : 'pair']: [cards.indexOf(Number(notes[node]))].filter((j) => j !== i) } })
        }
        yield draw('done', `Every card has found its best partner. The answer is ${best}.`, { best }, {}, { tone: { good: [winner, cards.findIndex((x) => (x ^ cards[winner]) === best)] } })
        return best
      },
      code: {
        python: `
def most_points(cards):
    # ways[node] = [next node for 0, next node for 1], 0 is none
    ways = [[0, 0]]                           #@ begin
    for card in cards:
        node = 0
        for place in range(29, -1, -1):
            digit = card >> place & 1
            if not ways[node][digit]:
                ways[node][digit] = len(ways)   #@ put
                ways.append([0, 0])
            node = ways[node][digit]          #@ put
    best = 0
    for card in cards:
        node = points = 0
        for place in range(29, -1, -1):
            digit = card >> place & 1
            if ways[node][1 - digit]:
                node = ways[node][1 - digit]  #@ walk
                points |= 1 << place          #@ walk
            else:
                node = ways[node][digit]      #@ along
        best = max(best, points)
    return best                               #@ done
`,
        js: `
function mostPoints(cards) {
  // ways[2 * node + digit] is the next node, 0 means none
  const ways = [0, 0];                        //@ begin
  for (const card of cards) {
    let node = 0;
    for (let place = 29; place >= 0; place--) {
      const way = 2 * node + ((card >> place) & 1);
      if (ways[way] === 0) {
        ways[way] = ways.length / 2;          //@ put
        ways.push(0, 0);
      }
      node = ways[way];                       //@ put
    }
  }
  let best = 0;
  for (const card of cards) {
    let node = 0, points = 0;
    for (let place = 29; place >= 0; place--) {
      const digit = (card >> place) & 1;
      const other = ways[2 * node + 1 - digit];
      if (other !== 0) {
        node = other;                         //@ walk
        points |= 1 << place;                 //@ walk
      } else {
        node = ways[2 * node + digit];        //@ along
      }
    }
    best = Math.max(best, points);
  }
  return best;                                //@ done
}
`,
        java: `
class Solution {
  static int mostPoints(int[] cards) {
    // ways[node][digit] is the next node, 0 means none
    int[][] ways = new int[30 * cards.length + 1][];
    ways[0] = new int[2];                     //@ begin
    int size = 1;
    for (int card : cards) {
      int node = 0;
      for (int place = 29; place >= 0; place--) {
        int digit = (card >> place) & 1;
        if (ways[node][digit] == 0) {
          ways[size] = new int[2];
          ways[node][digit] = size++;         //@ put
        }
        node = ways[node][digit];             //@ put
      }
    }
    int best = 0;
    for (int card : cards) {
      int node = 0, points = 0;
      for (int place = 29; place >= 0; place--) {
        int digit = (card >> place) & 1;
        if (ways[node][1 - digit] != 0) {
          node = ways[node][1 - digit];       //@ walk
          points |= 1 << place;               //@ walk
        } else {
          node = ways[node][digit];           //@ along
        }
      }
      best = Math.max(best, points);
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int mostPoints(const vector<int>& cards) {
  // ways[node][digit] is the next node, 0 means none
  vector<array<int, 2>> ways = {{0, 0}};      //@ begin
  for (int card : cards) {
    int node = 0;
    for (int place = 29; place >= 0; place--) {
      int digit = (card >> place) & 1;
      if (ways[node][digit] == 0) {
        ways[node][digit] = ways.size();      //@ put
        ways.push_back({0, 0});
      }
      node = ways[node][digit];               //@ put
    }
  }
  int best = 0;
  for (int card : cards) {
    int node = 0, points = 0;
    for (int place = 29; place >= 0; place--) {
      int digit = (card >> place) & 1;
      if (ways[node][1 - digit] != 0) {
        node = ways[node][1 - digit];         //@ walk
        points |= 1 << place;                 //@ walk
      } else {
        node = ways[node][digit];             //@ along
      }
    }
    best = max(best, points);
  }
  return best;                                //@ done
}
`,
      },
    },
    {
      id: 'answer-place-by-place',
      name: 'Build the answer place by place with a set',
      time: 'O(n · b)', space: 'O(n)', growth: false,
      cost: 'b is the number of places, 30 here. For each of them all cards go into a set once and are looked up once. The set never holds more than n entries.',
      idea: [
        'Find the answer itself from the highest place down. At each place ask: can it be a 1 here, with the places in front as they are already?',
        'Cut off all lower places of the cards and put these beginnings into a set. Call the beginning you want `goal`. Two cards make it if one beginning is the other one XOR `goal`. So for each beginning look up `start ^ goal`. If it is in the set, the place becomes a 1, otherwise a 0.',
      ],
      right: 'A 1 at a place is worth more than everything below it, so it is right to take it whenever two cards allow it. The test is exact: `a ^ b = goal` holds exactly when `a ^ goal = b`. And after each place there is a pair of cards that makes the beginning found so far. After the last place this pair makes the whole answer.',
      use: 'When only the largest value is asked for, once. The code is much shorter than with a tree, and it needs less memory. Asking for the best answer place by place helps with AND and OR too.',
      views: { bits: { type: 'grid', label: 'beginnings of the cards, below them the goal' }, starts: { type: 'set', label: 'set of beginnings' } },
      *steps({ cards }) {
        const width = widthOf(cards), rows = cards.map((x) => [...digits(x, width)]), top = worthOf(width)
        // The goal is the last row, so that each place stands under the same place of the cards
        const last = cards.length, joined = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, [...(a[k] ?? []), ...(b[k] ?? []).map((c) => [last, c])]]))
        const draw = (at, say, vars, tone, goal, goalTone, starts, setTone) => ({ at, say, vars, bits: { rows: [...rows, [...goal, ...Array(width - goal.length).fill('')]], top, left: [...cards, 'goal'], tone: joined(tone, goalTone) }, starts: { cells: starts, tone: setTone } })
        const lower = (c) => cards.flatMap((_, r) => range(c, width).map((k) => [r, k]))
        let best = 0
        yield draw('begin', `Look for the answer itself, digit by digit, the most valuable one first: ${top[0]}. ${Math.max(...cards) ? 'Above it all cards have a 0, so nothing can be won there.' : 'All cards are 0, so nothing can be won.'}`, { best: '0' }, { gone: lower(1) }, '', {}, [], {})
        for (let c = 0; c < width; c++) {
          const starts = [...new Set(rows.map((row) => row.slice(0, c + 1).join('')))]
          const goal = 2 * best + 1, partner = (s) => digits(parseInt(s, 2) ^ goal, c + 1)
          const hit = starts.find((s) => starts.includes(partner(s))), text = digits(goal, c + 1)
          best = hit === undefined ? 2 * best : goal
          const two = hit === undefined ? [] : [hit, partner(hit)].map((s) => rows.findIndex((row) => row.slice(0, c + 1).join('') === s))
          yield draw(['starts', hit === undefined ? 'zero' : 'one'], hit === undefined ? `Can the answer begin with ${text}? No beginning has its partner in the set. So the place worth ${top[c]} becomes a 0: ${digits(best, c + 1)}.` : `Can the answer begin with ${text}? Then ${hit} needs the partner ${partner(hit)}, and that is in the set. So the place worth ${top[c]} is a 1.`, { best: digits(best, c + 1) },
            { gone: lower(c + 1), good: two.flatMap((r) => range(0, c + 1).map((k) => [r, k])) }, text, { [hit === undefined ? 'bad' : 'good']: [c], kept: range(0, c) }, starts, { good: hit === undefined ? [] : [hit, partner(hit)] })
        }
        const a = cards.findIndex((x) => cards.some((y) => (x ^ y) === best)), b = cards.findIndex((y) => (cards[a] ^ y) === best)
        yield draw('done', `All places are decided: ${digits(best, width)} is ${best}. ${cards[a]} and ${cards[b]} make it.`, { best: digits(best, width) }, { good: [a, b].flatMap((r) => range(0, width).map((k) => [r, k])) }, digits(best, width), { good: range(0, width) }, [...new Set(cards.map((x) => digits(x, width)))], { good: [digits(cards[a], width), digits(cards[b], width)] })
        return best
      },
      code: {
        python: `
def most_points(cards):
    best = 0                                  #@ begin
    for place in range(29, -1, -1):
        starts = {card >> place for card in cards}   #@ starts
        goal = 2 * best + 1
        if any(start ^ goal in starts for start in starts):
            best = goal                       #@ one
        else:
            best = 2 * best                   #@ zero
    return best                               #@ done
`,
        js: `
function mostPoints(cards) {
  let best = 0;                               //@ begin
  for (let place = 29; place >= 0; place--) {
    const starts = new Set();
    for (const card of cards) {
      starts.add(card >> place);              //@ starts
    }
    const goal = 2 * best + 1;
    best = 2 * best;                          //@ zero
    for (const start of starts) {
      if (starts.has(start ^ goal)) {
        best = goal;                          //@ one
        break;
      }
    }
  }
  return best;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostPoints(int[] cards) {
    int best = 0;                             //@ begin
    for (int place = 29; place >= 0; place--) {
      Set<Integer> starts = new HashSet<>();
      for (int card : cards) starts.add(card >> place);   //@ starts
      int goal = 2 * best + 1;
      best = 2 * best;                        //@ zero
      for (int start : starts) {
        if (starts.contains(start ^ goal)) {
          best = goal;                        //@ one
          break;
        }
      }
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int mostPoints(const vector<int>& cards) {
  int best = 0;                               //@ begin
  for (int place = 29; place >= 0; place--) {
    unordered_set<int> starts;
    for (int card : cards) starts.insert(card >> place);   //@ starts
    int goal = 2 * best + 1;
    best = 2 * best;                          //@ zero
    for (int start : starts) {
      if (starts.count(start ^ goal)) {
        best = goal;                          //@ one
        break;
      }
    }
  }
  return best;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the two highest cards',
      js: `
function mostPoints(cards) {
  const sorted = [...cards].sort((a, b) => b - a);
  return sorted[0] ^ sorted[1];
}
`,
    },
    {
      name: 'Takes the highest and the lowest card',
      js: `
function mostPoints(cards) {
  const sorted = [...cards].sort((a, b) => b - a);
  return sorted[0] ^ sorted.at(-1);
}
`,
    },
    {
      name: 'Looks for a partner for the highest card only',
      js: `
function mostPoints(cards) {
  let high = 0, best = 0;
  for (const card of cards) { high = Math.max(high, card); }
  for (const card of cards) { best = Math.max(best, high ^ card); }
  return best;
}
`,
    },
    {
      name: 'Decides each place without the others',
      js: `
function mostPoints(cards) {
  let points = 0;
  for (let place = 0; place < 30; place++) {
    const on = cards.filter((card) => (card >> place) & 1).length;
    if (on > 0 && on < cards.length) points += 2 ** place;
  }
  return points;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting on the two highest cards', text: 'High cards often begin with the same stripes, and just these cancel each other out. What counts is where two cards differ, not how large they are.', wrong: 'Takes the two highest cards', shows: { cards: [12, 13, 3] } },
    { title: 'Combining the highest with the lowest', text: 'The lowest card is the farthest away by subtraction, but XOR does not measure that. 8 and 7 are neighbours and make 15 points, 8 and 0 only 8.', wrong: 'Takes the highest and the lowest card', shows: { cards: [8, 7, 0] } },
    { title: 'Keeping the highest card in any case', text: 'The highest place is won by any card that has it. If there are several of them, the lower stripes decide, and then a smaller one may fit better.', wrong: 'Looks for a partner for the highest card only', shows: { cards: [17, 15, 16] } },
    { title: 'Forgetting that it is always the same two cards', text: 'Each single stripe may be won by some pair. That does not mean that one pair wins them all: here 4, 2 and 1 can each be won, but no pair makes 7. So the places in front have to be kept in the test.', wrong: 'Decides each place without the others', shows: { cards: [1, 2, 4] } },
  ],
  questions: [
    { q: 'How do I get the two cards as well?', a: 'In the tree each way ends at a card, so remember it at the end of the way. With the set, go through the cards once more at the end: put each one into a set and look for `card ^ best`.' },
    { q: 'Why does it begin with the highest place?', a: 'Because it outweighs all others together: 16 is more than 8 + 4 + 2 + 1. From below you would win small places first, and might have to give them up again for a larger one.' },
    { q: 'Does it matter that a card may be combined with itself?', a: 'No. A card with itself makes 0, and the best starts at 0 anyway. In the set, `goal` always ends with a 1, so a beginning never needs itself as a partner.' },
    { q: 'Tree or set, which one is faster?', a: 'Both take about 30 steps for each card. The set needs fewer lines and no nodes. The tree is better when new cards keep coming, because nothing has to be built again.' },
    { q: 'What if the second card must be smaller than a given number?', a: 'Then sort the cards and the questions, and put the cards into the tree one after the other. Each question is asked when exactly the allowed cards are in.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'in-how-many-bits-do-they-differ', 'pair-with-given-sum'],
}
