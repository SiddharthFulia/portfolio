const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

/** The places in the order of the hunt. It begins where no card leads to. */
function wayOf(cards) {
  const led = new Set(cards.map((c) => c[1])), way = [], seen = new Set()
  for (let at = cards.findIndex((_, i) => !led.has(i)); cards[at] && !seen.has(at); at = cards[at][1]) { seen.add(at); way.push(at) }
  return way
}
/** The cards of a hunt that goes through the places in `way`. */
function cardsOf(way, riddles) {
  const cards = []
  way.forEach((place, i) => { cards[place] = [riddles[i], way[i + 1] ?? -1] })
  return cards
}
const CARDS = { type: 'grid', look: 'table', label: 'the cards, by place' }
const CHAIN = { type: 'list', label: 'the riddles along the way' }
const table = (cards, tone = {}) => ({ rows: [0, 1].map((k) => cards.map((c) => c[k])), top: range(0, cards.length), left: ['riddle', 'next'], tone })
/** The places of `way` stay where they are, and the arrows follow the cards. */
function chain(cards, way, at = {}, tone = {}) {
  const spot = (place) => way.indexOf(place), all = (list) => list.map(spot).filter((i) => i >= 0)
  return { cells: way.map((p) => cards[p][0]), next: way.map((p) => (spot(cards[p][1]) < 0 ? null : spot(cards[p][1]))), at: Object.fromEntries(Object.entries(at).map(([name, p]) => [name, spot(p)])), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, all(list)])) }
}
const both = (place) => [[0, place], [1, place]]

export default {
  rank: 9012,
  title: 'Delete a node without the one before',
  known: ['copy the next node'],
  also: ['delete node in a linked list without the head', 'remove a node given only that node', 'delete a node without a previous pointer'],
  level: 'easy',
  parts: { 'linked-lists': 'remove' },
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'You stand at a node of a linked list and know neither its head nor the node before. Make its value disappear.',

  task: [
    'In a treasure hunt a card hangs at each place, with the number of a riddle and the number of the next place. So `cards[i]` is `[riddle, next]`, and at the last place `next` is -1. The cards form one single way through all places.',
    'You stand at place `node`. Its riddle is wrong and has to drop out. You may write on any card. But the place where the hunt **begins** was announced yesterday and stays the same, and nobody told you which one it is.',
    'Return all cards. Whoever begins at the announced place has to find all other riddles in their old order. What is on a card that nobody comes to any more does not matter. `node` is never the last place of the way.',
  ],
  call: {
    name: 'dropRiddle',
    takes: {
      cards: { type: 'int[][]', label: 'Cards: riddle, next place', min: -1, max: 1000000, least: 2, upTo: 50000, most: 6 },
      node: { type: 'int', label: 'Your place', min: 0, max: 49999 },
    },
    gives: 'int[][]',
    valid({ cards, node }) {
      const n = cards.length
      if (cards.some((c) => c.length !== 2 || c[0] < 1)) return 'Each card needs a riddle from 1 up and the next place.'
      if (cards.some((c) => c[1] >= n) || node >= n) return `There are only the places 0 to ${n - 1}.`
      if (wayOf(cards).length !== n) return 'The cards have to form one single way through all places.'
      return cards[node][1] === -1 ? 'You may not stand at the last place of the way.' : undefined
    },
  },
  same(got, want, { cards, node }) {
    const way = wayOf(cards), riddles = way.filter((p) => p !== node).map((p) => cards[p][0])
    if (got.length !== cards.length) return false
    let at = way[0]
    for (const riddle of riddles) {
      if (!got[at] || got[at].length !== 2 || got[at][0] !== riddle) return false
      at = got[at][1]
    }
    return at === -1
  },
  examples: [
    { in: { cards: [[18, 4], [72, 2], [50, -1], [61, 0], [35, 1]], node: 4 }, out: [[18, 4], [72, 2], [50, -1], [61, 0], [72, 2]], why: 'The hunt begins at place 3 with the riddles 61, 18, 35, 72, 50. With the new cards it is 61, 18, 72, 50. Nobody comes to place 1 any more.' },
    { in: { cards: [[27, 1], [8, -1], [33, 0]], node: 2 }, out: [[27, 1], [8, -1], [27, 1]], why: 'You stand at the beginning itself. The hunt still begins at place 2, and there the riddle is now 27. Then comes 8.' },
    { in: { cards: [[5, -1], [6, 0]], node: 1 }, out: [[5, -1], [5, -1]], why: 'The 6 drops out. Only the 5 is left, and it has to be found at place 1, where the hunt begins.' },
  ],
  limits: [
    { is: '2 to 50,000 places', so: 'It can be done without looking at more than two cards, whatever the size.' },
    { is: 'Riddles from 1 to 1,000,000', so: 'The same riddle can hang at several places. So a riddle does not tell you where you are.', met: ({ cards }) => cards.some(([x]) => x === 1000000) },
  ],
  hints: [
    'Normally the node before would get a new arrow. Here you cannot change it, and there may be none. Which cards do you know for sure?',
    'People will still come to your place. Which riddle do they have to find there?',
    'If your card says the same as the next one, which place is no longer needed?',
  ],
  asks: {
    views: { cards: CARDS, chain: CHAIN },
    *steps({ cards, node }) {
      const way = wayOf(cards), left = way.filter((p) => p !== node), riddle = cards[node][0], read = (list) => list.map((p) => cards[p][0]).join(', ')
      const draw = (say, tone = {}, at = {}, mark = {}) => ({ say, cards: table(cards, tone), chain: chain(cards, way, at, mark) })
      yield draw(`${cards.length} places with a card each. At place ${way[way.length - 1]} the next one is -1, so the hunt ends there.`, { now: [[1, way[way.length - 1]]] }, {}, { now: [way[way.length - 1]] })
      yield draw(`Read from the beginning, which is place ${way[0]}, the riddles are ${read(way)}.`, { now: both(way[0]) }, { start: way[0] }, { now: [way[0]] })
      yield draw(`You stand at place ${node}. Its riddle ${riddle} has to drop out.`, { bad: both(node) }, { you: node }, { bad: [node] })
      yield draw(node === way[0] ? 'This is even the beginning. It was announced, so the hunt has to begin here all the same.' : `The card of place ${way[way.indexOf(node) - 1]} leads to you, but nobody told you that.`, { bad: both(node), ...(node === way[0] ? {} : { gone: both(way[way.indexOf(node) - 1]) }) }, { you: node }, { bad: [node], ...(node === way[0] ? {} : { gone: [way[way.indexOf(node) - 1]] }) })
      yield { say: `Write on the cards so that the hunt gives ${read(left)}, still from place ${way[0]}.`, cards: table(cards), chain: { cells: left.map((p) => cards[p][0]), next: left.map((_, i) => (i + 1 < left.length ? i + 1 : null)), at: { start: 0 }, tone: { good: range(0, left.length) } } }
    },
  },
  hidden: [
    { name: 'Only two places', in: { cards: [[1000000, 1], [4, -1]], node: 0 }, breaks: 'Looking for the place before. There is none, and the hunt has to begin with the 4 at place 0.', catches: ['Searches the place before'] },
    { name: 'At the beginning of a longer way', in: { cards: [[6, 3], [8, 0], [5, -1], [9, 2]], node: 1 }, breaks: 'Searching a card that leads to you. Nobody does, because the hunt begins where you stand.', catches: ['Searches the place before', 'Thinks the hunt begins at place 0'] },
    { name: 'The next one is the last', in: { cards: [[4, 2], [1, -1], [6, 1]], node: 2 }, breaks: 'Going two places on without looking. Behind you there is only one more, and its next place is -1.', catches: ['Reads the way after changing it', 'Loses the last riddle'] },
    { name: 'The way runs backwards', in: { cards: [[9, -1], [7, 0], [5, 1], [3, 2]], node: 2 }, breaks: 'Taking place 3 for the next one, because it has the next number. Only the card knows the way, and it says 1.', catches: ['Takes the place with the next number'] },
    { name: 'Many riddles behind you', in: { cards: [[3, 1], [6, 2], [9, 3], [8, 4], [2, -1]], node: 1 }, breaks: 'Ending the hunt at your place. Three riddles come behind it, and all of them have to be found.', catches: ['Ends the hunt at this place', 'Takes over only the way'] },
    { name: 'Three times the same riddle', in: { cards: [[3, 3], [4, 0], [2, -1], [3, 4], [3, 2]], node: 0 }, breaks: 'Throwing out every riddle that is equal to yours. Only one of them has to go, so the 3 is still found twice.', catches: ['Ends the hunt at this place', 'Loses the last riddle'] },
    { name: 'A thousand places by chance', size: 1000, make: 'random', breaks: 'Any card that is changed at the wrong place of a way that jumps to and fro.', catches: ['Takes the place with the next number', 'Takes over only the way'] },
    { name: 'Largest size, at the beginning', size: 50000, make: 'worst', breaks: 'A function that calls itself for each place. All 49,999 others lie behind you.', catches: ['Searches the place before', 'Ends the hunt at this place'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Taking place 0 for the beginning. With 50,000 places in any order it hardly ever is.', catches: ['Loses the last riddle', 'Reads the way after changing it'] },
  ],
  random(r, n = r.int(2, 6)) {
    const way = r.shuffle(range(0, Math.max(2, n)))
    return { cards: cardsOf(way, r.ints(way.length, 1, n > 120 ? 1000000 : n > 6 ? 9 : 5)), node: way[r.int(0, way.length - 2)] }
  },
  worst(n) {
    const way = range(0, Math.max(2, n)).reverse()
    return { cards: cardsOf(way, way.map((p) => 1 + ((p * 7919) % (n > 120 ? 999983 : 9)))), node: way[0] }
  },

  approaches: [
    {
      id: 'move-the-riddles-up',
      name: 'Move all riddles behind you one place up',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each riddle that comes after you moves once. If you stand at the beginning, that is every card, so 50,000 of them.',
      idea: [
        'People come to your place anyway. So let them find the next riddle there, at the next place the one after that, and so on. Each riddle moves one place up, and yours is written over at once.',
        'The last place is left over. So the one before it gets the last riddle and -1 as its next place: the hunt ends there now.',
      ],
      right: 'Every place behind you gives its riddle to the one before it, so from your place on the same riddles come in the same order, without yours. The cards before you are not touched. Nobody comes to the old last place, because the card that led to it says -1.',
      use: 'This is how a value is taken out of an array. In a linked list it is more work than needed.',
      views: { cards: CARDS, chain: CHAIN },
      *steps({ cards: given, node: start }) {
        const cards = given.map((c) => [...c]), way = wayOf(cards), lost = way[way.length - 1]
        let node = start, behind = cards[node][1]
        yield { at: 'begin', say: `You stand at place ${node}, and its card leads to place ${behind}.`, vars: { node, behind }, cards: table(cards, { now: [[1, node]] }), chain: chain(cards, way, { node, behind }, { now: [node] }) }
        while (cards[behind][1] !== -1) {
          const [old, riddle, from, to] = [cards[node][0], cards[behind][0], behind, node]
          cards[node][0] = riddle
          node = behind
          behind = cards[node][1]
          yield { at: 'up', say: `Write the ${riddle} of place ${from} over the ${old} at place ${to}, and go on to place ${from}.`, vars: { node, behind }, cards: table(cards, { now: [[0, to]], pair: [[0, from]] }), chain: chain(cards, way, { node, behind }, { now: [to], pair: [from] }) }
        }
        const riddle = cards[behind][0]
        cards[node] = [riddle, -1]
        yield { at: 'last', say: `Place ${behind} is the last one. Its ${riddle} moves up too, and with -1 the hunt ends at place ${node}.`, vars: { node, behind }, cards: table(cards, { now: both(node), gone: both(lost) }), chain: chain(cards, way, { node, behind }, { now: [node], gone: [lost] }) }
        const left = way.filter((p) => p !== lost)
        yield { at: 'end', say: `From the beginning the riddles are ${left.map((p) => cards[p][0]).join(', ')}. Return the cards.`, vars: { node, behind }, cards: table(cards, { gone: both(lost) }), chain: chain(cards, way, { start: way[0] }, { good: left, gone: [lost] }) }
        return cards
      },
      code: {
        python: `
def drop_riddle(cards, node):
    behind = cards[node][1]                    #@ begin
    while cards[behind][1] != -1:
        cards[node][0] = cards[behind][0]      #@ up
        node = behind                          #@ up
        behind = cards[node][1]                #@ up
    cards[node][0] = cards[behind][0]          #@ last
    cards[node][1] = -1                        #@ last
    return cards                               #@ end
`,
        js: `
function dropRiddle(cards, node) {
  let behind = cards[node][1];                 //@ begin
  while (cards[behind][1] !== -1) {
    cards[node][0] = cards[behind][0];         //@ up
    node = behind;                             //@ up
    behind = cards[node][1];                   //@ up
  }
  cards[node][0] = cards[behind][0];           //@ last
  cards[node][1] = -1;                         //@ last
  return cards;                                //@ end
}
`,
        java: `
class Solution {
  static int[][] dropRiddle(int[][] cards, int node) {
    int behind = cards[node][1];               //@ begin
    while (cards[behind][1] != -1) {
      cards[node][0] = cards[behind][0];       //@ up
      node = behind;                           //@ up
      behind = cards[node][1];                 //@ up
    }
    cards[node][0] = cards[behind][0];         //@ last
    cards[node][1] = -1;                       //@ last
    return cards;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> dropRiddle(vector<vector<int>> cards, int node) {
  int behind = cards[node][1];                 //@ begin
  while (cards[behind][1] != -1) {
    cards[node][0] = cards[behind][0];         //@ up
    node = behind;                             //@ up
    behind = cards[node][1];                   //@ up
  }
  cards[node][0] = cards[behind][0];           //@ last
  cards[node][1] = -1;                         //@ last
  return cards;                                //@ end
}
`,
      },
    },
    {
      id: 'become-the-next-card',
      name: 'Let your card become the next one',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two numbers are copied from one card to another, however long the way is.',
      idea: [
        'You cannot take your place out of the way, because the card before would have to be changed for that. But you can take out the place **behind** you: for this your own card is enough.',
        'So copy the riddle of the next place first. Now it is there twice, and yours is gone. Then copy its next place as well. With that your card leads past it, and the second copy is out of the way.',
      ],
      right: 'After copying, your card says exactly what the next one says. Whoever comes to you reads that riddle and goes on where the next card would have sent them. So the rest of the way is the same as from the next place on, and only your riddle is missing. All cards before you lead to the same places as ever.',
      use: 'Whenever you hold only the node itself. Two things to know: whoever had remembered the next node now holds one outside the list, and for the last node it does not work.',
      views: { cards: CARDS, chain: CHAIN },
      *steps({ cards: given, node }) {
        const cards = given.map((c) => [...c]), way = wayOf(cards), behind = cards[node][1], old = cards[node][0]
        yield { at: 'next', say: `You stand at place ${node}. Its card leads to place ${behind}.`, vars: { node, behind }, cards: table(cards, { now: [[1, node]] }), chain: chain(cards, way, { node, behind }, { now: [node] }) }
        cards[node][0] = cards[behind][0]
        yield { at: 'riddle', say: `Copy the riddle of place ${behind}: ${cards[node][0]} over the ${old}. The ${old} is gone, and ${cards[node][0]} is there twice for now.`, vars: { node, behind }, cards: table(cards, { now: [[0, node]], pair: [[0, behind]] }), chain: chain(cards, way, { node, behind }, { now: [node], pair: [behind] }) }
        cards[node][1] = cards[behind][1]
        yield { at: 'way', say: `Copy its next place as well, ${cards[node][1]}. ${cards[node][1] === -1 ? 'So the hunt ends with you' : `Your card leads straight to place ${cards[node][1]}`}, and nobody comes to place ${behind} any more.`, vars: { node, behind }, cards: table(cards, { now: [[1, node]], pair: [[1, behind]] }), chain: chain(cards, way, { node, behind }, { now: [node], gone: [behind] }) }
        const left = way.filter((p) => p !== behind)
        yield { at: 'end', say: `From the beginning the riddles are ${left.map((p) => cards[p][0]).join(', ')}. Return the cards.`, vars: { node, behind }, cards: table(cards, { gone: both(behind) }), chain: chain(cards, way, { start: way[0] }, { good: left, gone: [behind] }) }
        return cards
      },
      code: {
        python: `
def drop_riddle(cards, node):
    behind = cards[node][1]                    #@ next
    cards[node][0] = cards[behind][0]          #@ riddle
    cards[node][1] = cards[behind][1]          #@ way
    return cards                               #@ end
`,
        js: `
function dropRiddle(cards, node) {
  const behind = cards[node][1];               //@ next
  cards[node][0] = cards[behind][0];           //@ riddle
  cards[node][1] = cards[behind][1];           //@ way
  return cards;                                //@ end
}
`,
        java: `
class Solution {
  static int[][] dropRiddle(int[][] cards, int node) {
    int behind = cards[node][1];               //@ next
    cards[node][0] = cards[behind][0];         //@ riddle
    cards[node][1] = cards[behind][1];         //@ way
    return cards;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> dropRiddle(vector<vector<int>> cards, int node) {
  int behind = cards[node][1];                 //@ next
  cards[node][0] = cards[behind][0];           //@ riddle
  cards[node][1] = cards[behind][1];           //@ way
  return cards;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Searches the place before', js: `
function dropRiddle(cards, node) {
  const before = cards.findIndex((card) => card[1] === node);
  if (before >= 0) cards[before][1] = cards[node][1];
  return cards;
}
` },
    { name: 'Takes over only the way', js: `
function dropRiddle(cards, node) {
  cards[node][1] = cards[cards[node][1]][1];
  return cards;
}
` },
    { name: 'Ends the hunt at this place', js: `
function dropRiddle(cards, node) {
  cards[node] = [cards[cards[node][1]][0], -1];
  return cards;
}
` },
    { name: 'Reads the way after changing it', js: `
function dropRiddle(cards, node) {
  cards[node][1] = cards[cards[node][1]][1];
  const behind = cards[cards[node][1]];
  if (behind) cards[node][0] = behind[0];
  return cards;
}
` },
    { name: 'Takes the place with the next number', js: `
function dropRiddle(cards, node) {
  if (node + 1 < cards.length) cards[node] = [...cards[node + 1]];
  return cards;
}
` },
    { name: 'Loses the last riddle', js: `
function dropRiddle(cards, node) {
  let behind = cards[node][1];
  while (cards[behind][1] !== -1) {
    cards[node][0] = cards[behind][0];
    node = behind;
    behind = cards[node][1];
  }
  cards[node][1] = -1;
  return cards;
}
` },
    { name: 'Thinks the hunt begins at place 0', js: `
function dropRiddle(cards, node) {
  if (node === 0) {
    cards[0] = [...cards[cards[0][1]]];
    return cards;
  }
  let at = 0;
  while (at !== -1 && cards[at][1] !== node) at = cards[at][1];
  if (at !== -1) cards[at][1] = cards[node][1];
  return cards;
}
` },
  ],
  mistakes: [
    { title: 'Looking for the one before', text: 'You could look through all cards for the one that leads to you. That is slow, and at the beginning there is none. In a real linked list you could not even search, because you only hold your node and what comes behind it.', wrong: 'Searches the place before', shows: { cards: [[7, -1], [4, 2], [9, 0]], node: 1 } },
    { title: 'Only the way is taken over', text: 'Then the next place drops out together with its riddle, and the wrong one stays. The riddle has to be copied first.', wrong: 'Takes over only the way', shows: { cards: [[11, 2], [16, -1], [23, 1]], node: 0 } },
    { title: 'Only the riddle is taken over', text: 'Then it comes twice, once at your place and once at the next. The next place has to be left out, and for that your card needs its next place.' },
    { title: 'The wrong order', text: 'If you change the way first and then follow it to fetch the riddle, you are already one place too far. Keep the number of the next place before you write anything.', wrong: 'Reads the way after changing it', shows: { cards: [[2, 1], [5, 3], [1, 0], [8, -1]], node: 0 } },
  ],
  questions: [
    { q: 'Why may `node` not be the last place?', a: 'There is no next card that it could become. The card before would have to say -1, and you do not know that one. Setting your own place to nothing does not help: the card before still leads to it.' },
    { q: 'Was the node really deleted?', a: 'Its value was, and the list is one node shorter. But the node that left the list is the next one. This matters when another part of a program had remembered that node: what it holds no longer belongs to the list.' },
    { q: 'How is this checked here?', a: 'The test begins at the place where the hunt began before and follows your cards. It compares the riddles it reads with the old ones without yours. So it does not help to return a shorter list that begins somewhere else.' },
    { q: 'And in C++, with real nodes?', a: 'There you copy the value and the arrow of the next node and then free that node with `delete`. Keep its address before you change your own arrow.' },
  ],
  related: ['remove-the-k-th-node-from-the-end'],
}
