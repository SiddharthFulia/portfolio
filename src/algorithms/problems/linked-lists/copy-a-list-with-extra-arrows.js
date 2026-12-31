const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const HEADS = ['page', 'next', 'see']
// The cards in the order of the chain, beginning with card 0. Stops when one comes twice.
function chainOf(cards) {
  const way = [], seen = new Set()
  for (let at = cards.length ? 0 : -1; cards[at] && !seen.has(at); at = cards[at][1]) { seen.add(at); way.push(at) }
  return way
}
// Two rows of cards: the old ones in the order of the chain, below each its copy.
function rows(cards, way) {
  const n = way.length, cells = [...way, ...from(cards.length - (cards.length - n), cards.length)], spot = new Map(cells.map((c, i) => [c, i]))
  return { cells, next: cells.map((c) => spot.get(cards[c][1]) ?? null), row: cells.map((_, i) => (i < n ? 0 : 1)) }
}
function box(order, see, pages) {
  const cards = pages.map((page, i) => [page, -1, see[i]])
  order.forEach((c, i) => { cards[c][1] = order[i + 1] ?? -1 })
  return cards
}

export default {
  rank: 247,
  title: 'Copy a linked list with extra arrows',
  known: ['deep copy', 'interleaving copies'],
  also: ['copy list with random pointer', 'clone a linked list with random pointers', 'duplicate a list with arbitrary references'],
  level: 'medium',
  tags: ['linked list', 'hash map'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Each node has an arrow to the next one and another to any node at all. Make a copy that leads nowhere into the original.',

  task: [
    'In a card box the cards are numbered from 0. Card i is written as `[page, next, see]`: a page number, the number of the next card in the chain, and a note “see also card …”. -1 stands for no card. The chain begins at card 0 and runs once through all cards, in any order.',
    'Make a second set and put it behind the old cards. The copies stand in the order of the chain: with n cards the copy of card 0 gets the number n, the copy of its next one n + 1, and so on.',
    'In the copies both numbers must name copies, never old cards. Return the whole box, the old cards first. They have to be as before.',
  ],
  call: {
    name: 'copyCards',
    takes: { cards: { type: 'int[][]', label: 'Cards: page, next, see also', min: -1, max: 19999, least: 0, upTo: 20000, most: 4 } },
    gives: 'int[][]',
    valid({ cards }) {
      const n = cards.length
      if (cards.some((c) => c.length !== 3)) return 'Each card has three numbers: page, next card, see also.'
      if (cards.some(([, next, see]) => next >= n || see >= n)) return `There are only cards 0 to ${n - 1}.`
      const way = chainOf(cards)
      return n && (way.length < n || cards[way.at(-1)][1] !== -1) ? 'The chain has to begin at card 0, run once through all cards and end with -1.' : undefined
    },
  },
  examples: [
    {
      in: { cards: [[15, 2, 1], [40, 3, -1], [15, 1, 2], [28, -1, 0]] },
      out: [[15, 2, 1], [40, 3, -1], [15, 1, 2], [28, -1, 0], [15, 5, 6], [15, 6, 5], [40, 7, -1], [28, -1, 4]],
      why: 'The chain is 0, 2, 1, 3, so the copies get the numbers 4, 5, 6, 7 in this order. Card 0 says “see 1”, and the copy of card 1 is card 6.',
    },
    { in: { cards: [[7, 1, 0], [9, -1, 0]] }, out: [[7, 1, 0], [9, -1, 0], [7, 3, 2], [9, -1, 2]], why: 'Both cards say “see 0”. In the copies this becomes 2, the copy of card 0. A card may also name itself.' },
    { in: { cards: [[33, -1, -1]] }, out: [[33, -1, -1], [33, -1, -1]], why: 'One card without any arrow. Its copy looks the same.' },
  ],
  limits: [
    { is: '0 to 20,000 cards', so: 'Following the chain from the start for each note can be up to 400 million steps.' },
    { is: 'The note names any card, also the card itself, or says -1', so: 'It can point to a card whose copy has not been made yet.', met: ({ cards }) => cards.some(([, , see], i) => see === i) && cards.some(([, , see]) => see === -1) },
  ],
  hints: [
    'Copying the pages and the chain is easy. What do you have to know about a note before you can write it onto the copy?',
    'You need a way from each old card to its copy. A table can give it. Where else could you write it down?',
    'If each old card pointed to its own copy for a while, what would you find when you go to the card in the note and take one step more?',
  ],
  asks: {
    views: { chain: { type: 'list', label: 'the chain, by card number' }, cards: { type: 'grid', look: 'table', label: 'the box' } },
    *steps({ cards: old }) {
      const way = chainOf(old), all = [...old, [15, 5, 6], [15, 6, 5], [40, 7, -1], [28, -1, 4]]
      const draw = (say, cards, tone = {}, mark = {}) => ({ say, chain: { ...rows(cards, way), tone: mark }, cards: { rows: cards, top: HEADS, left: from(0, cards.length), tone } })
      yield draw('Four cards. The column next gives the chain: from card 0 to 2, then 1, then 3.', old, { now: [[0, 1], [2, 1], [1, 1], [3, 1]] })
      yield draw('Each card can also have a note. Card 0 says: see also card 1.', old, { now: [[0, 2]] }, { now: [0], pair: [2] })
      yield draw('The copies stand behind them in the order of the chain. Card 4 is the copy of 0, 5 of 2, 6 of 1 and 7 of 3.', all, { good: [[4, 0], [5, 0], [6, 0], [7, 0]] }, { good: [4, 5, 6, 7] })
      yield draw('On card 4 the note has to say 6, the copy of card 1.', all, { now: [[0, 2]], good: [[4, 2]] }, { now: [0], pair: [2], good: [4, 6] })
      yield draw('A 1 on card 4 would lead back into the old set. Then it would be no copy of its own.', all.map((c, i) => (i === 4 ? [15, 5, 1] : c)), { bad: [[4, 2]] }, { bad: [4, 2] })
      yield draw('Return all eight cards. The first four are as they were.', all, { kept: from(0, 4).flatMap((r) => [[r, 0], [r, 1], [r, 2]]), good: from(4, 8).flatMap((r) => [[r, 0], [r, 1], [r, 2]]) }, { good: [4, 5, 6, 7] })
    },
  },
  cases: [
    { name: 'No card', in: { cards: [] } },
    { name: 'A card that names itself', in: { cards: [[6, -1, 0]] } },
    { name: 'No notes at all', in: { cards: [[1, 2, -1], [3, -1, -1], [2, 1, -1]] } },
    { name: 'Every card names the last one', in: { cards: [[1, 3, 1], [4, -1, 1], [3, 1, 1], [2, 2, 1]] } },
    { name: 'Every card names the one before it', in: { cards: [[1, 1, -1], [2, 2, 0], [3, 3, 1], [4, -1, 2]] } },
    { name: 'All pages equal', in: { cards: [[8, 2, 3], [8, -1, 2], [8, 3, 1], [8, 1, 0]] } },
    { name: 'The chain runs backwards', in: { cards: [[5, 4, 2], [6, -1, 4], [7, 1, 0], [8, 2, 1], [9, 3, 3]] } },
    { name: '61 cards', in: { cards: box([0, ...from(1, 61).reverse()], from(0, 61).map((i) => (i * 7) % 61), from(0, 61)) } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(0, 4)) {
    const order = n ? [0, ...r.shuffle(from(1, n))] : []
    return { cards: box(order, from(0, n).map(() => (r.chance(0.2) ? -1 : r.int(0, n - 1))), r.ints(n, 1, n > 4 ? 999 : 4)) }
  },
  worst: (n) => ({ cards: box([0, ...from(1, n).reverse()], from(0, n).map(() => (n > 1 ? 1 : 0)), from(0, n).map((i) => i % 1000)) }),

  approaches: [
    {
      id: 'count-steps',
      name: 'Count how far away the named card is',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each note you follow the chain from card 0 until you come to the named card. That is n steps at most, for each of n cards.',
      idea: [
        'First make the copies with their pages and link them one after the other. That is easy, since their numbers follow each other.',
        'A note names a card by its number, but which copy belongs to it depends on its place in the chain. So follow the chain from the start and count the steps to the named card. The copy lies the same number of places behind card n.',
      ],
      right: 'The copies are made while walking along the chain, so the copy of the card you reach after s steps has the number n + s. The chain runs through every card once. So the walk comes to the named card, and the count is its only place.',
      use: 'For a few cards, or when nothing may be written into the old ones, not even for a moment, and there is no memory for a table.',
      views: { chain: { type: 'list', label: 'the chain, by card number' }, cards: { type: 'grid', look: 'table', label: 'the box' } },
      *steps({ cards }) {
        const n = cards.length, way = chainOf(cards)
        const draw = (at, say, vars, tone = {}, mark = {}) => ({ at, say, vars, chain: { ...rows(cards, way), tone: mark }, cards: { rows: cards, top: HEADS, left: from(0, cards.length), tone } })
        if (!n) { yield { at: 'end', say: 'The box is empty, so there is nothing to copy.', chain: { cells: [] }, cards: { rows: [], top: HEADS } }; return [] }
        for (let k = 0; k < n; k++) {
          const at = way[k]
          cards.push([cards[at][0], k + 1 < n ? n + k + 1 : -1, -1])
          yield draw('chain', `${k ? '' : 'The page and the chain can be copied at once, a note only later. '}Copy card ${at}, page ${cards[at][0]}. The copy is card ${n + k}, ${k + 1 < n ? `the next one will be ${n + k + 1}` : 'the last one'}.`, { at }, { now: [[at, 0], [n + k, 0], [n + k, 1]] }, { now: [k], good: from(n, n + k + 1) })
        }
        for (let k = 0; k < n; k++) {
          const at = way[k], target = cards[at][2]
          if (target === -1) { yield draw('none', `Card ${at} has no note. So its copy, card ${n + k}, has none either.`, { at }, { now: [[at, 2]], kept: [[n + k, 2]] }, { now: [k, n + k] }); continue }
          const steps = way.indexOf(target)
          yield draw('count', `Card ${at} says “see ${target}”. Which copy is that? ${steps ? `Follow the chain from card 0: after ${steps} ${steps === 1 ? 'step' : 'steps'} you are at card ${target}.` : 'That is the first card, no step is needed.'}`, { at, target, steps }, { now: [[at, 2]] }, { now: [k], pair: from(0, steps + 1) })
          cards[n + k][2] = n + steps
          yield draw('set', `So its copy is number ${n} + ${steps} = ${n + steps}. Write this onto card ${n + k}.`, { at, target, steps }, { good: [[n + k, 2]] }, { now: [n + k], good: [n + steps] })
        }
        yield draw('end', `All ${n} copies are complete, and no old card was touched.`, {}, { good: from(n, 2 * n).flatMap((r) => [[r, 0], [r, 1], [r, 2]]) }, { good: from(n, 2 * n) })
        return cards
      },
      code: {
        python: `
def copy_cards(cards):
    n = len(cards)
    at = 0
    for k in range(n):
        cards.append([cards[at][0], n + k + 1 if k + 1 < n else -1, -1])  #@ chain
        at = cards[at][1]                                                 #@ chain
    at = 0
    for k in range(n):
        target = cards[at][2]
        if target != -1:                                                  #@ none count
            steps, card = 0, 0                                            #@ count
            while card != target:                                         #@ count
                steps, card = steps + 1, cards[card][1]
            cards[n + k][2] = n + steps                                   #@ set
        at = cards[at][1]
    return cards                                                          #@ end
`,
        js: `
function copyCards(cards) {
  const n = cards.length;
  for (let k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    cards.push([cards[at][0], k + 1 < n ? n + k + 1 : -1, -1]);          //@ chain
  }
  for (let k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    const target = cards[at][2];
    if (target === -1) continue;                                         //@ none
    let steps = 0;
    for (let card = 0; card !== target; card = cards[card][1]) steps++;  //@ count
    cards[n + k][2] = n + steps;                                         //@ set
  }
  return cards;                                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] copyCards(int[][] cards) {
    int n = cards.length;
    int[][] all = Arrays.copyOf(cards, 2 * n);
    for (int k = 0, at = 0; k < n; k++, at = all[at][1]) {
      all[n + k] = new int[]{all[at][0], k + 1 < n ? n + k + 1 : -1, -1};  //@ chain
    }
    for (int k = 0, at = 0; k < n; k++, at = all[at][1]) {
      int target = all[at][2], steps = 0;
      if (target == -1) continue;                                          //@ none
      for (int card = 0; card != target; card = all[card][1]) steps++;     //@ count
      all[n + k][2] = n + steps;                                           //@ set
    }
    return all;                                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> copyCards(vector<vector<int>> cards) {
  int n = cards.size();
  for (int k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    int page = cards[at][0];
    cards.push_back({page, k + 1 < n ? n + k + 1 : -1, -1});            //@ chain
  }
  for (int k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    int target = cards[at][2], steps = 0;
    if (target == -1) continue;                                         //@ none
    for (int card = 0; card != target; card = cards[card][1]) steps++;  //@ count
    cards[n + k][2] = n + steps;                                        //@ set
  }
  return cards;                                                         //@ end
}
`,
      },
    },
    {
      id: 'table',
      name: 'Keep a table from each card to its copy',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over n cards, and each number is looked up in one step. The table has an entry for every card.',
      idea: [
        'On a first walk along the chain copy each card just as it is, with the old numbers. Write into a table which number its copy has got.',
        'On a second walk go over the copies. Every number on them still names an old card. Look it up in the table and write the number of the copy in its place.',
      ],
      right: 'After the first walk each old card has exactly one entry, because the chain runs through every card once. So on the second walk every number that occurs is in the table, also when a note points far ahead. After that no copy holds an old number any more.',
      use: 'The usual way, and it works for more than lists. For a net of nodes with any number of arrows it is the same: first all copies, then all arrows by the table.',
      views: { cards: { type: 'grid', look: 'table', label: 'the box' }, copyOf: { type: 'map', label: 'copyOf: old card, its copy' } },
      *steps({ cards }) {
        const n = cards.length, copyOf = new Map()
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, cards: { rows: cards, top: HEADS, left: from(0, cards.length), tone }, copyOf: { pairs: copyOf, tone: mark } })
        if (!n) { yield { at: 'end', say: 'The box is empty, so there is nothing to copy.', cards: { rows: [], top: HEADS }, copyOf: { pairs: copyOf } }; return [] }
        for (let at = 0; at !== -1; at = cards[at][1]) {
          const c = cards.length
          copyOf.set(at, c)
          cards.push([...cards[at]])
          yield draw('copy', `${c === n ? 'For every old number the copies need a new one, so keep a table. ' : ''}Copy card ${at} as it is. The copy is card ${c}, so note ${at} → ${c}${c === n ? '' : ' in the table'}.`, { now: [[at, 0], [at, 1], [at, 2]], pair: [[c, 0], [c, 1], [c, 2]] }, { now: [at] })
        }
        const done = []
        for (let c = n; c < 2 * n; c++) for (const [col, name] of [[1, 'next'], [2, 'see']]) {
          const old = cards[c][col]
          if (old !== -1) cards[c][col] = copyOf.get(old)
          yield draw(name, old === -1 ? `On card ${c} the column ${name} holds -1. No card stays no card.` : `On card ${c} the column ${name} names the old card ${old}. The table says ${copyOf.get(old)}, so write that.`, { kept: done, good: [[c, col]] }, { now: old === -1 ? [] : [old] })
          done.push([c, col])
        }
        yield draw('end', 'No copy names an old card any more, and the old cards are as they were.', { good: from(n, 2 * n).flatMap((r) => [[r, 0], [r, 1], [r, 2]]) })
        return cards
      },
      code: {
        python: `
def copy_cards(cards):
    n = len(cards)
    copy_of = {-1: -1}
    at = 0 if cards else -1
    while at != -1:
        copy_of[at] = len(cards)    #@ copy
        cards.append(cards[at][:])  #@ copy
        at = cards[at][1]
    for card in cards[n:]:
        card[1] = copy_of[card[1]]  #@ next
        card[2] = copy_of[card[2]]  #@ see
    return cards                    #@ end
`,
        js: `
function copyCards(cards) {
  const n = cards.length, copyOf = new Map([[-1, -1]]);
  for (let at = n ? 0 : -1; at !== -1; at = cards[at][1]) {
    copyOf.set(at, cards.length);           //@ copy
    cards.push([...cards[at]]);             //@ copy
  }
  for (let c = n; c < cards.length; c++) {
    cards[c][1] = copyOf.get(cards[c][1]);  //@ next
    cards[c][2] = copyOf.get(cards[c][2]);  //@ see
  }
  return cards;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] copyCards(int[][] cards) {
    int n = cards.length, made = n;
    int[][] all = Arrays.copyOf(cards, 2 * n);
    Map<Integer, Integer> copyOf = new HashMap<>();
    copyOf.put(-1, -1);
    for (int at = n > 0 ? 0 : -1; at != -1; at = all[at][1]) {
      copyOf.put(at, made);               //@ copy
      all[made++] = all[at].clone();      //@ copy
    }
    for (int c = n; c < 2 * n; c++) {
      all[c][1] = copyOf.get(all[c][1]);  //@ next
      all[c][2] = copyOf.get(all[c][2]);  //@ see
    }
    return all;                           //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> copyCards(vector<vector<int>> cards) {
  int n = cards.size();
  unordered_map<int, int> copyOf{{-1, -1}};
  for (int at = n ? 0 : -1; at != -1; at = cards[at][1]) {
    copyOf[at] = cards.size();          //@ copy
    vector<int> card = cards[at];       //@ copy
    cards.push_back(card);              //@ copy
  }
  for (int c = n; c < 2 * n; c++) {
    cards[c][1] = copyOf[cards[c][1]];  //@ next
    cards[c][2] = copyOf[cards[c][2]];  //@ see
  }
  return cards;                         //@ end
}
`,
      },
    },
    {
      id: 'weave',
      name: 'Hang each copy right behind its card',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three walks over the cards. Apart from the copies themselves nothing is stored, because the chain takes over the work of the table.',
      idea: [
        'Put each copy into the chain directly behind its old card. Now the column `next` of an old card says where its copy is. That is the table, and it costs no memory.',
        'So a note is found in two steps: go to the named card, then one step further. There is the copy you want.',
        'At the end take the two chains apart again. Every old card gets back its old next card, and each copy is linked to the copy of that card.',
      ],
      right: 'After the first walk the rule holds for all cards: the copy of card x is the one that x points to. The second walk only reads this column and changes the notes of the copies, so the rule stays true until all notes are done. The third walk goes from front to back and undoes one pair at a time. The pairs behind it are still woven, so the way to the next copy is there when it is needed.',
      use: 'When memory for a table is missing. The old cards are changed for a while and put in order again at the end. So nobody else may read them in between.',
      views: { chain: { type: 'list', label: 'the chain, by card number' }, cards: { type: 'grid', look: 'table', label: 'the box' } },
      *steps({ cards }) {
        const n = cards.length, way = chainOf(cards)
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, chain: { ...rows(cards, way), tone: mark }, cards: { rows: cards, top: HEADS, left: from(0, cards.length), tone } })
        if (!n) { yield { at: 'end', say: 'The box is empty, so there is nothing to copy.', chain: { cells: [] }, cards: { rows: [], top: HEADS } }; return [] }
        for (let k = 0; k < n; k++) {
          const at = way[k], next = cards[at][1], c = cards.length
          cards.push([...cards[at]])
          cards[at][1] = c
          yield draw('weave', `${k ? '' : 'Let each old card itself say where its copy is. '}Copy card ${at} as card ${c} and hang it in between: ${at} leads to ${c}, and ${c} ${next === -1 ? 'is the end of the chain' : `leads on to ${next}`}.`, { now: [[at, 1]], pair: [[c, 0], [c, 1], [c, 2]] }, { now: [k], pair: [c] })
        }
        const done = []
        for (let c = n; c < 2 * n; c++) {
          const see = cards[c][2]
          if (see !== -1) cards[c][2] = cards[see][1]
          done.push([c, 2])
          yield draw(see === -1 ? 'see' : ['see', 'write'], see === -1 ? `The note on card ${c} is -1 and stays so.` : `The note on card ${c} names the old card ${see}. One step behind ${see} is its copy, card ${cards[see][1]}. Write that.`, { good: done, ...(see === -1 ? {} : { now: [[see, 1]] }) }, see === -1 ? { now: [c] } : { now: [c, way.indexOf(see)], good: [cards[see][1]] })
        }
        for (let k = 0; k < n; k++) {
          const at = way[k], copy = cards[at][1], next = cards[copy][1]
          cards[at][1] = next
          cards[copy][1] = next === -1 ? -1 : cards[next][1]
          yield draw('part', next === -1 ? `Take the last pair apart: ${at} and ${copy} are both at the end of their chain.` : `Take them apart: ${at} leads to ${next} again, as before. ${copy} leads to the copy of ${next}, card ${cards[copy][1]}.`, { good: [[at, 1], [copy, 1]] }, { good: [k, copy] })
        }
        yield draw('end', 'Two separate chains. The old cards are as they were, and no copy names one of them.', { good: from(n, 2 * n).flatMap((r) => [[r, 0], [r, 1], [r, 2]]) }, { good: from(n, 2 * n) })
        return cards
      },
      code: {
        python: `
def copy_cards(cards):
    n = len(cards)
    at = 0 if cards else -1
    while at != -1:
        after = cards[at][1]
        cards.append(cards[at][:])                        #@ weave
        cards[at][1] = len(cards) - 1                     #@ weave
        at = after
    for i in range(n, len(cards)):
        card = cards[i]
        if card[2] != -1:                                 #@ see
            card[2] = cards[card[2]][1]                   #@ write
    at = 0 if cards else -1
    while at != -1:
        copy = cards[cards[at][1]]
        after = copy[1]
        cards[at][1] = after                              #@ part
        copy[1] = cards[after][1] if after != -1 else -1  #@ part
        at = after
    return cards                                          #@ end
`,
        js: `
function copyCards(cards) {
  const n = cards.length, first = n ? 0 : -1;
  for (let at = first, after; at !== -1; at = after) {
    after = cards[at][1];
    cards.push([...cards[at]]);                     //@ weave
    cards[at][1] = cards.length - 1;                //@ weave
  }
  for (let c = n; c < cards.length; c++) {
    const see = cards[c][2];
    if (see !== -1) cards[c][2] = cards[see][1];    //@ see write
  }
  for (let at = first, after; at !== -1; at = after) {
    const copy = cards[cards[at][1]];
    after = copy[1];
    cards[at][1] = after;                           //@ part
    copy[1] = after === -1 ? -1 : cards[after][1];  //@ part
  }
  return cards;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] copyCards(int[][] cards) {
    int n = cards.length, first = n > 0 ? 0 : -1, made = n;
    int[][] all = Arrays.copyOf(cards, 2 * n);
    for (int at = first, after; at != -1; at = after) {
      after = all[at][1];
      all[made] = all[at].clone();                 //@ weave
      all[at][1] = made++;                         //@ weave
    }
    for (int c = n; c < 2 * n; c++) {
      int see = all[c][2];
      if (see != -1) all[c][2] = all[see][1];      //@ see write
    }
    for (int at = first, after; at != -1; at = after) {
      int[] copy = all[all[at][1]];
      after = copy[1];
      all[at][1] = after;                          //@ part
      copy[1] = after == -1 ? -1 : all[after][1];  //@ part
    }
    return all;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> copyCards(vector<vector<int>> cards) {
  int n = cards.size(), first = n ? 0 : -1;
  for (int at = first, after; at != -1; at = after) {
    after = cards[at][1];
    vector<int> card = cards[at];
    cards.push_back(card);                         //@ weave
    cards[at][1] = (int)cards.size() - 1;          //@ weave
  }
  for (int c = n; c < 2 * n; c++) {
    int see = cards[c][2];
    if (see != -1) cards[c][2] = cards[see][1];    //@ see write
  }
  for (int at = first, after; at != -1; at = after) {
    vector<int>& copy = cards[cards[at][1]];
    after = copy[1];
    cards[at][1] = after;                          //@ part
    copy[1] = after == -1 ? -1 : cards[after][1];  //@ part
  }
  return cards;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the old numbers in the notes of the copies',
      js: `
function copyCards(cards) {
  const n = cards.length;
  for (let k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    cards.push([cards[at][0], k + 1 < n ? n + k + 1 : -1, cards[at][2]]);
  }
  return cards;
}
`,
    },
    {
      name: 'Takes the number of a card for its place in the chain',
      js: `
function copyCards(cards) {
  const n = cards.length;
  for (let k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    const see = cards[at][2];
    cards.push([cards[at][0], k + 1 < n ? n + k + 1 : -1, see === -1 ? -1 : n + see]);
  }
  return cards;
}
`,
    },
    {
      name: 'Looks for the named card by its page number',
      js: `
function copyCards(cards) {
  const n = cards.length;
  for (let k = 0, at = 0; k < n; k++, at = cards[at][1]) {
    let see = -1;
    if (cards[at][2] !== -1) {
      const page = cards[cards[at][2]][0];
      see = n;
      for (let card = 0; cards[card][0] !== page; card = cards[card][1]) see++;
    }
    cards.push([cards[at][0], k + 1 < n ? n + k + 1 : -1, see]);
  }
  return cards;
}
`,
    },
    {
      name: 'Does not take the two chains apart again',
      js: `
function copyCards(cards) {
  const n = cards.length;
  for (let at = n ? 0 : -1, after; at !== -1; at = after) {
    after = cards[at][1];
    cards.push([...cards[at]]);
    cards[at][1] = cards.length - 1;
  }
  for (let c = n; c < cards.length; c++) {
    if (cards[c][2] !== -1) cards[c][2] = cards[cards[c][2]][1];
  }
  return cards;
}
`,
    },
  ],
  mistakes: [
    { title: 'Copying the note as it is', text: 'The copy then looks right, but its notes lead into the old set. Change an old card later, and the copy shows the change too. Such a half copy is called shallow, asked for is a deep one.', wrong: 'Leaves the old numbers in the notes of the copies', shows: { cards: [[1, -1, 0]] } },
    { title: 'Mixing up number and place', text: 'A number says where a card stands in the box, not when it comes in the chain. `n + see` is only right if the chain happens to run 0, 1, 2 and so on.', wrong: 'Takes the number of a card for its place in the chain', shows: { cards: [[1, 2, 1], [2, -1, -1], [3, 1, -1]] } },
    { title: 'Recognising a card by what it says', text: 'Two cards can have the same page. Whoever searches for the page finds the first of them, which may be the wrong one. A node is told apart by its address, here by its number, never by its value.', wrong: 'Looks for the named card by its page number', shows: { cards: [[3, 1, 1], [3, -1, -1]] } },
    { title: 'Leaving the chains woven', text: 'The copies may be in order, but the old cards now lead into them. The task is only done when each old card has its own next card back.', wrong: 'Does not take the two chains apart again', shows: { cards: [[4, -1, -1]] } },
    { title: 'Taking the chains apart too early', text: 'As soon as an old card has its next card back, nobody knows any more where its copy is. So all notes have to be done first, in a walk of their own.' },
  ],
  questions: [
    { q: 'How does this look with real nodes instead of numbers?', a: 'A number is an address. With nodes the table goes from old node to new node, and `next` and the extra arrow are references. In the woven way the copy is reached by `node.other.next`: one step to the named node, one to its copy.' },
    { q: 'Why not set the notes while the copies are made?', a: 'A note may name a card that comes later in the chain. Its copy does not exist yet. With a table you can make that copy early and fill it in later, but two walks are easier to get right.' },
    { q: 'Does the table have to be a hash map?', a: 'Not here. The cards are numbered from 0, so a plain array does the same. With nodes that lie anywhere in memory there is no such number, and then a hash map from node to node is needed.' },
    { q: 'What is a deep copy good for?', a: 'You can go on working with the copy without changing the original. Undo functions, saved states of a game and data that is handed to another part of a program need this.' },
  ],
  related: ['reverse-a-linked-list', 'where-two-lists-join'],
}
