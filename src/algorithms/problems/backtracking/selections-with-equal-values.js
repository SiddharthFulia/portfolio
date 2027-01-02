const rising = (xs) => [...xs].sort((a, b) => a - b)
const chip = (xs) => (xs.length ? xs.join(' ') : 'none')
const said = (xs) => (xs.length ? xs.join(', ') : 'the empty hand')
const hands = (n) => (n === 1 ? '1 hand' : `${n} hands`)
const copies = (n) => ['no', 'one', 'two', 'three', 'four', 'five'][n] ?? n

// All hands as a tree. A card that would begin the same hands as its left twin gets a node, but nothing below it.
function handTree(cards) {
  const cells = ['start'], kids = [[]], at = { '': 0 }, twins = {}
  const open = (path) => {
    const key = path.join(), from = path.length ? path.at(-1) + 1 : 0
    for (let i = from; i < cards.length; i++) {
      const id = cells.push(cards[i]) - 1, next = [...path, i]
      kids.push([]); kids[at[key]].push(id); at[next.join()] = id
      if (i > from && cards[i] === cards[i - 1]) twins[next.join()] = true
      else open(next)
    }
  }
  open([])
  return { cells, kids, at }
}

export default {
  rank: 325,
  title: 'Selections of a list with equal values',
  known: ['multiset'],
  also: ['subsets with duplicates', 'subsets ii', 'power set of a multiset'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'sorting', 'hash set'],
  topics: ['stacks', 'hash-tables'],
  about: 'List every different selection of a list in which values may repeat, each selection once.',

  task: [
    'Some playing cards with numbers lie on the table. `cards` names the numbers, and the same number can be there several times. Two cards with the same number look exactly alike. You pick up any of the cards, also all of them or none.',
    'Return every different hand you can hold afterwards, each as a list of numbers. The order inside a hand does not count. Two hands with the same numbers are the same hand, no matter which of the equal cards you took, and may be listed only once. The empty hand belongs to the answer.',
  ],
  call: {
    name: 'differentHands',
    takes: { cards: { type: 'int[]', label: 'Cards', min: 1, max: 99, least: 0, upTo: 12, most: 4 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { cards: [2, 5, 2, 5] }, out: [[], [2], [2, 2], [5], [2, 5], [2, 2, 5], [5, 5], [2, 5, 5], [2, 2, 5, 5]], why: 'No, one or two cards with a 2, and with each of these no, one or two cards with a 5: 3 · 3 = 9 hands.' },
    { in: { cards: [4, 4, 4] }, out: [[], [4], [4, 4], [4, 4, 4]], why: 'All three look alike, so only their number counts: 0, 1, 2 or 3 cards.' },
    { in: { cards: [9, 1] }, out: [[], [9], [1], [9, 1]], why: 'Without equal cards every choice is a new hand: 2 · 2 = 4.' },
  ],
  limits: [
    { is: '0 to 12 cards', so: '12 different cards make 4,096 hands. With three each of four numbers it is only 4 · 4 · 4 · 4 = 256.' },
    { is: 'Numbers from 1 to 99', so: 'The numbers come in any order, so equal cards need not lie side by side.' },
  ],
  hints: [
    'Lay the cards in order. Where do equal ones lie then, and how often can the same hand still come up?',
    'You have tried everything that begins with the first 2. What would you get if you began with the second 2 instead?',
    'Two equal cards may well be in one hand. So when exactly is the second one a repeat: beside the first one, or in place of it?',
  ],
  asks: {
    views: { table: { type: 'row', label: 'on the table' }, found: { type: 'set', label: 'different hands' } },
    *steps({ cards }) {
      const all = ['none', '2 5', '2 2', '2', '5', '5 5', '2 2 5', '2 5 5', '2 2 5 5']
      const draw = (say, tone, n, good = []) => ({ say, table: { cells: cards, tone }, found: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Four cards lie on the table: two with a 2 and two with a 5. Which hands can you pick up?', {}, 0)
      yield draw('Picking up nothing is allowed. The empty hand counts.', {}, 1, ['none'])
      yield draw('Take the 2 at place 0 and the 5 at place 1. That is the hand 2 5.', { good: [0, 1] }, 2, ['2 5'])
      yield draw('Now the 2 at place 2 and the 5 at place 3. Other cards, but the hand looks the same: 2 5 is not listed again.', { bad: [2, 3] }, 2)
      yield draw('Both cards with a 2 together are a hand of their own. Equal cards may be in one hand.', { good: [0, 2] }, 3, ['2 2'])
      yield draw('There are 16 ways to pick up cards, but only 9 hands that look different. Return these 9.', {}, 9, all)
    },
  },
  hidden: [
    { name: 'No card at all', in: { cards: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A single card', in: { cards: [8] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Equal cards far apart', in: { cards: [3, 1, 2, 3] }, breaks: 'Code that skips equal neighbours without sorting first.', catches: ['Lists a hand once for each way to pick it up', 'Skips equal neighbours without sorting first', 'Never takes the same number twice', 'Uses a set, but the hands are in no order'] },
    { name: 'One pair and two single cards', in: { cards: [6, 6, 1, 99] }, breaks: 'Code that lists a hand once for each way to pick it up.', catches: ['Lists a hand once for each way to pick it up', 'Never takes the same number twice'] },
    { name: 'Three alike and one other', in: { cards: [5, 7, 5, 5] }, breaks: 'Code that uses a set, but the hands are in no order.', catches: ['Lists a hand once for each way to pick it up', 'Skips equal neighbours without sorting first', 'Never takes the same number twice', 'Uses a set, but the hands are in no order'] },
    { name: 'Three each of four numbers', in: { cards: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4] }, breaks: 'Code that never takes the same number twice.', catches: ['Lists a hand once for each way to pick it up', 'Skips equal neighbours without sorting first', 'Never takes the same number twice', 'Uses a set, but the hands are in no order'] },
    { name: 'Twelve times the same', in: { cards: Array(12).fill(11) }, breaks: 'Code that lists a hand once for each way to pick it up, or that never takes the same number twice.', catches: ['Lists a hand once for each way to pick it up', 'Never takes the same number twice'] },
    { name: 'Twelve different cards', in: { cards: [12, 3, 7, 1, 10, 5, 9, 2, 11, 6, 8, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
  ],
  same: 'any order inside too',
  random: (r) => ({ cards: r.ints(r.int(0, 4), 1, r.pick([2, 3, 9])) }),

  approaches: [
    {
      id: 'throw-out-repeats',
      name: 'Make every selection, throw out repeats',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'All 2ⁿ ways to pick up cards are made, and each hand is copied with up to n numbers. The set holds the different ones. Twelve equal cards still make 4,096 hands, and 13 of them stay.',
      idea: [
        'Treat all cards as different at first. Each one is taken or not, so a row of n zeros and ones describes what you pick up. Counting from 0 to 2ⁿ − 1 brings every such row once.',
        'Equal hands then come up several times. Put the cards in order before you begin, so that the same hand always reads the same. A set keeps one of each.',
      ],
      right: 'Every hand comes from some choice of cards, and every choice is made, so no hand is missing. All cards are picked from left to right out of a sorted list. So two hands with the same numbers have them in the same order and look equal to the set, which stores them once.',
      use: 'When there are only a few cards or few repeats. It is also a good way to check a quicker solution.',
      views: { row: { type: 'grid', label: 'the sorted cards, 1 means taken' }, seen: { type: 'set', label: 'different hands' } },
      *steps({ cards }) {
        const sorted = rising(cards), n = sorted.length, seen = new Map()
        const bits = (mask) => (n ? sorted.map((_, i) => (mask === null ? '-' : (mask >> i) & 1)) : ['-'])
        const draw = (at, say, mask, tone, chips = {}) => ({ at, say, vars: { mask: mask ?? '-' }, row: { rows: [bits(mask)], top: n ? sorted : [''], left: [''], tone: { [tone]: n ? bits(mask).flatMap((b, c) => (b === 1 ? [[0, c]] : [])) : [] } }, seen: { cells: [...seen.keys()], tone: chips } })
        yield draw('sort', `${n ? `Lay the cards in order: ${sorted.join(', ')}. ` : 'There are no cards. '}Each one is taken or not, which makes ${2 ** n === 1 ? '1 way' : `${2 ** n} ways`}. mask counts through them.`, 0, 'now')
        for (let mask = 0; mask < 2 ** n; mask++) {
          const hand = sorted.filter((_, i) => (mask >> i) & 1), key = chip(hand), known = seen.has(key)
          seen.set(key, hand)
          yield draw(known ? 'pick' : ['pick', 'keep'], known ? `Way ${mask}: ${said(hand)} again, from other cards. The set has it already.` : `Way ${mask}: ${said(hand)}. This hand is new.`, mask, known ? 'bad' : 'good', { [known ? 'bad' : 'good']: [key] })
        }
        yield draw('end', `${2 ** n === 1 ? '1 way' : `${2 ** n} ways`} tried, ${hands(seen.size)} left.${2 ** n > seen.size ? ` ${2 ** n - seen.size} of the ways brought nothing new.` : ' Nothing came twice.'}`, null, 'now', { good: [...seen.keys()] })
        return [...seen.values()]
      },
      code: {
        python: `
def different_hands(cards):
    cards = sorted(cards)                                        #@ sort
    seen = set()
    for mask in range(1 << len(cards)):
        hand = [x for i, x in enumerate(cards) if mask >> i & 1]     #@ pick
        seen.add(tuple(hand))                                    #@ keep
    return [list(hand) for hand in seen]                         #@ end
`,
        js: `
function differentHands(cards) {
  const sorted = [...cards].sort((a, b) => a - b);          //@ sort
  const seen = new Map();
  for (let mask = 0; mask < 1 << sorted.length; mask++) {
    const hand = sorted.filter((x, i) => mask >> i & 1);    //@ pick
    seen.set(hand.join(), hand);                            //@ keep
  }
  return [...seen.values()];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> differentHands(int[] cards) {
    int[] sorted = cards.clone();
    Arrays.sort(sorted);                                    //@ sort
    Set<List<Integer>> seen = new HashSet<>();
    for (int mask = 0; mask < 1 << sorted.length; mask++) {
      List<Integer> hand = new ArrayList<>();
      for (int i = 0; i < sorted.length; i++) {
        if ((mask >> i & 1) == 1) hand.add(sorted[i]);      //@ pick
      }
      seen.add(hand);                                       //@ keep
    }
    return new ArrayList<>(seen);                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> differentHands(vector<int> cards) {
  sort(cards.begin(), cards.end());                         //@ sort
  set<vector<int>> seen;
  for (int mask = 0; mask < 1 << cards.size(); mask++) {
    vector<int> hand;
    for (size_t i = 0; i < cards.size(); i++) {
      if (mask >> i & 1) hand.push_back(cards[i]);          //@ pick
    }
    seen.insert(hand);                                      //@ keep
  }
  return vector<vector<int>>(seen.begin(), seen.end());     //@ end
}
`,
      },
    },
    {
      id: 'how-many-of-each',
      name: 'Decide how many of each number to take',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'Only different hands are ever made, and each is copied once or twice. If all n cards differ, these are 2ⁿ hands. With c equal cards there are c + 1 choices instead of 2 · 2 · … · 2 with c factors.',
      idea: [
        'Equal cards cannot be told apart, so the only question about them is how many you take. With two cards of a number the answer is none, one or two.',
        'Count how often each number is there. Begin with the empty hand. Then go through the numbers: give every hand so far no copy of it, one copy, and so on up to all of them.',
      ],
      right: 'A hand is fully described by how many of each number are in it. The method answers these questions one after the other, with every answer that is possible. Two hands that were made in different ways differ in one of the answers, so they look different too.',
      use: 'When only the number of hands is asked for: multiply (copies + 1) over all numbers and list nothing. Also good when the cards arrive as counts from the start.',
      views: { count: { type: 'map', label: 'number of cards for each value' }, hands: { type: 'set', label: 'hands so far' }, fresh: { type: 'set', label: 'the same hands with copies added' } },
      *steps({ cards }) {
        const count = new Map()
        for (const x of cards) count.set(x, (count.get(x) ?? 0) + 1)
        let all = [[]]
        const draw = (at, say, value, fresh, tone = {}, good = []) => ({ at, say, vars: value === null ? {} : { value }, count: { pairs: count, tone: { now: value === null ? [] : [value] } }, hands: { cells: all.map(chip), tone }, fresh: { cells: fresh.map(chip), tone: { good } } })
        yield draw('count', cards.length ? `Count the cards: ${[...count].map(([x, c]) => `the ${x} is there ${c === 1 ? 'once' : c === 2 ? 'twice' : `${c} times`}`).join(', ')}. Which of the equal cards you take makes no difference.` : 'There are no cards, so there is nothing to count.', null, [])
        yield draw('begin', 'Begin with one hand, the empty one. Every number may add cards to it.', null, [], { now: ['none'] })
        for (const [value, most] of count) {
          const longer = []
          for (let take = 1; take <= most; take++) {
            const made = all.map((hand) => [...hand, ...Array(take).fill(value)])
            longer.push(...made)
            yield draw('add', `Give ${all.length === 1 ? 'the hand' : `each of the ${all.length} hands`} ${copies(take)} ${take === 1 ? 'card' : 'cards'} with a ${value}. ${made.length === 1 ? 'That is a new hand, because it' : `That makes ${made.length} more, because they all`} had no ${value} before.`, value, longer, { now: all.map(chip) }, made.map(chip))
          }
          const before = all.length
          all = [...all, ...longer]
          yield draw('keep', `Those without a ${value} stay as well. ${hands(before)} times ${most + 1} choices makes ${all.length}.`, value, [], { good: longer.map(chip) })
        }
        yield draw('end', `Every number has been decided: ${hands(all.length)}, and none of them was made twice.`, null, [], { good: all.map(chip) })
        return all
      },
      code: {
        python: `
from collections import Counter

def different_hands(cards):
    count = Counter(cards)                               #@ count
    hands = [[]]                                         #@ begin
    for value, most in count.items():
        longer = []
        for take in range(1, most + 1):
            for hand in hands:
                longer.append(hand + [value] * take)     #@ add
        hands += longer                                  #@ keep
    return hands                                         #@ end
`,
        js: `
function differentHands(cards) {
  const count = new Map();
  for (const x of cards) count.set(x, (count.get(x) ?? 0) + 1);   //@ count
  let hands = [[]];                                        //@ begin
  for (const [value, most] of count) {
    const longer = [];
    for (let take = 1; take <= most; take++) {
      for (const hand of hands) {
        longer.push([...hand, ...Array(take).fill(value)]);   //@ add
      }
    }
    hands = [...hands, ...longer];                         //@ keep
  }
  return hands;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> differentHands(int[] cards) {
    Map<Integer, Integer> count = new LinkedHashMap<>();
    for (int x : cards) count.merge(x, 1, Integer::sum);   //@ count
    List<List<Integer>> hands = new ArrayList<>();
    hands.add(new ArrayList<>());                          //@ begin
    for (int value : count.keySet()) {
      List<List<Integer>> longer = new ArrayList<>();
      for (int take = 1; take <= count.get(value); take++) {
        for (List<Integer> hand : hands) {
          List<Integer> copy = new ArrayList<>(hand);      //@ add
          copy.addAll(Collections.nCopies(take, value));   //@ add
          longer.add(copy);
        }
      }
      hands.addAll(longer);                                //@ keep
    }
    return hands;                                          //@ end
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

vector<vector<int>> differentHands(const vector<int>& cards) {
  map<int, int> count;
  for (int x : cards) count[x]++;                          //@ count
  vector<vector<int>> hands = {{}};                        //@ begin
  for (auto& [value, most] : count) {
    vector<vector<int>> longer;
    for (int take = 1; take <= most; take++) {
      for (vector<int> copy : hands) {
        copy.insert(copy.end(), take, value);              //@ add
        longer.push_back(copy);                            //@ add
      }
    }
    hands.insert(hands.end(), longer.begin(), longer.end());   //@ keep
  }
  return hands;                                            //@ end
}
`,
      },
    },
    {
      id: 'skip-the-twin',
      name: 'Sort, and skip an equal card at the same place',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'Each call writes down one new hand of up to n numbers, and at most 2ⁿ hands are different. Apart from the answer only the current hand is held. With three each of four numbers there are 256 calls instead of 4,096.',
      idea: [
        'Lay the cards in order, so that equal ones lie side by side. Build a hand from left to right: choose the next card, go on behind it, then take it off again and choose another one in its place.',
        'If the other one has the same number, stop. It would begin the same hands as the card before it, so it is skipped with everything below it.',
        'Going on behind a card is something else: there an equal card makes the hand longer, and it is welcome.',
      ],
      right: 'Two equal cards A and B lie side by side, A on the left. Whatever can follow B can follow A as well, and behind A there is even one card more. So each hand that begins with B at this place has been found with A already. Every other card is tried, so no hand is lost.',
      use: 'The usual way, for it needs no set and no comparing of finished hands. The same line keeps repeats out of sums and groups. For arrangements, skip an equal card only if its left twin is not in the hand.',
      views: { sorted: { type: 'row', label: 'sorted cards' }, tree: { type: 'tree', label: 'each circle is a hand: read the path down to it' } },
      *steps({ cards }) {
        const sorted = rising(cards), n = sorted.length, { cells, kids, at } = handTree(sorted)
        const path = [], done = [], twins = [], found = []
        const hand = () => path.map((i) => sorted[i])
        let saved = 0
        const draw = (mark, say, tone, from, all = false) => ({
          at: mark, say, vars: { hand: hand(), from },
          sorted: { cells: sorted, at: n ? { from } : {}, tone: { [tone]: [...path] } },
          tree: { cells, kids, tone: { [all ? 'good' : 'kept']: all ? [0, ...done] : [...done], gone: [...twins], [tone]: path.map((_, i) => at[path.slice(0, i + 1).join()]) } },
        })
        yield draw('sort', `${n ? `Put the cards in order: ${sorted.join(', ')}. ` : 'There are no cards. '}hand is what we hold. The number from (start in Python) says at which place the next choice begins.`, 'now', 0)
        function* choose(from) {
          found.push(hand())
          const last = path.at(-1), rest = n - from
          yield draw(from ? ['take', 'store'] : 'store', path.length
            ? `Take the ${sorted[last]} at place ${last}. ${path.length > 1 ? `${hand().join(' ')} is` : 'That is'} a new hand, write it down. ${rest ? `${rest === 1 ? 'One card lies' : `${rest} cards lie`} behind it.` : 'Nothing lies behind it, so go back.'}`
            : 'The empty hand is the first answer. Now choose the first card.', path.length ? 'good' : 'now', from)
          for (let i = from; i < n; i++) {
            const id = at[[...path, i].join()]
            if (i > from && sorted[i] === sorted[i - 1]) {
              const same = 2 ** (n - 1 - i)
              twins.push(id)
              saved += same
              yield draw('skip', `Back ${path.length ? `at ${hand().join(' ')}` : 'at the start'}. The ${sorted[i]} at place ${i} would give ${[...hand(), sorted[i]].join(' ')} again, with less behind it than its twin had. Skip it, that saves ${same === 1 ? '1 repeat' : `${same} repeats`}.`, 'now', from)
              continue
            }
            path.push(i)
            yield* choose(i + 1)
            done.push(id)
            path.pop()
          }
        }
        yield* choose(0)
        yield draw('end', `Every place has had its turn: ${hands(found.length)}, each made once.${saved ? ` The skips saved the ${saved === 1 ? 'repeat' : `${saved} repeats`} among the ${2 ** n} ways to pick up cards.` : ''}`, 'now', 0, true)
        return found
      },
      code: {
        python: `
def different_hands(cards):
    cards = sorted(cards)                            #@ sort
    hands = []
    hand = []

    def choose(start):
        hands.append(hand[:])                        #@ store
        for i in range(start, len(cards)):
            if i > start and cards[i] == cards[i - 1]:
                continue                             #@ skip
            hand.append(cards[i])                    #@ take
            choose(i + 1)
            hand.pop()

    choose(0)
    return hands                                     #@ end
`,
        js: `
function differentHands(cards) {
  const sorted = [...cards].sort((a, b) => a - b);   //@ sort
  const hands = [], hand = [];

  function choose(from) {
    hands.push([...hand]);                           //@ store
    for (let i = from; i < sorted.length; i++) {
      if (i > from && sorted[i] === sorted[i - 1]) continue;   //@ skip
      hand.push(sorted[i]);                          //@ take
      choose(i + 1);
      hand.pop();
    }
  }

  choose(0);
  return hands;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> differentHands(int[] cards) {
    int[] sorted = cards.clone();
    Arrays.sort(sorted);                                    //@ sort
    List<List<Integer>> hands = new ArrayList<>();
    choose(sorted, 0, new ArrayList<>(), hands);
    return hands;                                           //@ end
  }

  static void choose(int[] sorted, int from, List<Integer> hand,
                     List<List<Integer>> hands) {
    hands.add(new ArrayList<>(hand));                       //@ store
    for (int i = from; i < sorted.length; i++) {
      if (i > from && sorted[i] == sorted[i - 1]) continue;   //@ skip
      hand.add(sorted[i]);                                  //@ take
      choose(sorted, i + 1, hand, hands);
      hand.remove(hand.size() - 1);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void choose(const vector<int>& sorted, size_t from, vector<int>& hand,
            vector<vector<int>>& hands) {
  hands.push_back(hand);                                    //@ store
  for (size_t i = from; i < sorted.size(); i++) {
    if (i > from && sorted[i] == sorted[i - 1]) continue;   //@ skip
    hand.push_back(sorted[i]);                              //@ take
    choose(sorted, i + 1, hand, hands);
    hand.pop_back();
  }
}

vector<vector<int>> differentHands(vector<int> cards) {
  sort(cards.begin(), cards.end());                         //@ sort
  vector<vector<int>> hands;
  vector<int> hand;
  choose(cards, 0, hand, hands);
  return hands;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists a hand once for each way to pick it up',
      js: `
function differentHands(cards) {
  const hands = [];
  for (let mask = 0; mask < 1 << cards.length; mask++) hands.push(cards.filter((x, i) => mask >> i & 1));
  return hands;
}
`,
    },
    {
      name: 'Skips equal neighbours without sorting first',
      js: `
function differentHands(cards) {
  const hands = [], hand = [];
  const choose = (from) => {
    hands.push([...hand]);
    for (let i = from; i < cards.length; i++) {
      if (i > from && cards[i] === cards[i - 1]) continue;
      hand.push(cards[i]); choose(i + 1); hand.pop();
    }
  };
  choose(0);
  return hands;
}
`,
    },
    {
      name: 'Never takes the same number twice',
      js: `
function differentHands(cards) {
  const sorted = [...cards].sort((a, b) => a - b), hands = [], hand = [];
  const choose = (from) => {
    hands.push([...hand]);
    for (let i = from; i < sorted.length; i++) {
      if (i > 0 && sorted[i] === sorted[i - 1]) continue;
      hand.push(sorted[i]); choose(i + 1); hand.pop();
    }
  };
  choose(0);
  return hands;
}
`,
    },
    {
      name: 'Uses a set, but the hands are in no order',
      js: `
function differentHands(cards) {
  const seen = new Map();
  for (let mask = 0; mask < 1 << cards.length; mask++) {
    const hand = cards.filter((x, i) => mask >> i & 1);
    seen.set(hand.join(), hand);
  }
  return [...seen.values()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting cards instead of hands', text: 'Which of two equal cards you took cannot be seen in the hand. With 4 and 4 there are four ways to pick up cards, but only three hands: none, one or both.', wrong: 'Lists a hand once for each way to pick it up', shows: { cards: [4, 4] } },
    { title: 'Skipping without sorting', text: 'The line looks at the left neighbour only. In 2, 5, 2 the equal cards do not lie side by side, so the second 2 is not recognised and the hand 2 comes twice.', wrong: 'Skips equal neighbours without sorting first', shows: { cards: [2, 5, 2] } },
    { title: 'Comparing with i > 0', text: 'Then a card is skipped also when its twin is in the hand already, and 4, 4 is never found. The first card a call may choose is always allowed, so the test has to be `i > from`.', wrong: 'Never takes the same number twice', shows: { cards: [4, 4] } },
    { title: 'Putting unsorted hands into a set', text: 'For the set 2, 5 and 5, 2 are different lists. Sort the cards once before you begin, and every hand comes in one order only.', wrong: 'Uses a set, but the hands are in no order', shows: { cards: [2, 5, 2] } },
  ],
  questions: [
    { q: 'How many different hands are there?', a: 'Multiply over all numbers: how often it is there, plus one. For 2, 2, 5, 5 that is 3 · 3 = 9. If all cards differ, each factor is 2 and you get 2ⁿ again.' },
    { q: 'What is a multiset?', a: 'A set in which things may be there several times. Only the number of copies counts, not the order. The cards on the table are a multiset, and the hands are the smaller multisets that can be taken from it.' },
    { q: 'Why does the test say i > from and not i > 0?', a: 'At one place of the hand the loop runs through the cards that may come next. The first of them is new at this place, also if its left neighbour is equal, because that one sits in the hand already. Only from the second one on an equal neighbour has had its turn at the same place.' },
    { q: 'Do the cards have to be sorted by size?', a: 'No, equal ones only have to lie side by side. Any order that does so works. Sorting is just the easiest way to get there.' },
    { q: 'Is the third way always quicker than the set?', a: 'It never makes a hand twice, so it is quicker as soon as something repeats. With 12 equal cards it makes 13 calls, while the set gets 4,096 hands to sort out. Without repeats both make every hand once.' },
  ],
  related: ['all-selections-of-a-list', 'numbers-that-add-up-to-a-target', 'all-arrangements-of-a-list'],
}
