const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)

// The good way with one thing wrong in it
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Pile {
  constructor(cards, joker) { this.cards = cards; this.joker = joker; this.place = 0; this.draw(); }
  draw() {
    this.hand = -1;
    while (this.place < this.cards.length && this.hand < 0) {
      const card = this.cards[this.place++];
      if (card !== this.joker) this.hand = card;
    }
  }
  look() { return this.hand; }
  take() { const card = this.hand; this.draw(); return card; }
  more() { return this.hand >= 0; }
}
`)

export default {
  rank: 31006,
  title: 'Look ahead without taking',
  known: ['Iterator with a look ahead'],
  also: ['peeking iterator', 'peek without consuming', 'filter iterator', 'lookahead buffer of one'],
  level: 'easy',
  sections: ['stacks-and-queues'],
  parts: { design: 'special-stacks-and-queues' },
  tags: ['design', 'simulation'],
  topics: ['queues'],
  about: 'Cards come from a pile one after the other, and jokers do not count. Show the next card without taking it.',

  task: [
    'A pile of cards lies face down. `cards` holds the numbers of the cards from the top to the bottom. Every card with the number `joker` is a joker. Jokers do not count and are passed over, wherever they lie. Build the class `Pile`.',
    '`look()` returns the number of the next card that is not a joker and leaves it on the pile. `take()` returns the same number and takes the card away. If there is no such card, both return -1.',
    '`more()` tells whether there is still a card that is not a joker. It changes nothing.',
  ],
  call: {
    kind: 'class',
    name: 'Pile',
    takes: {
      cards: { type: 'int[]', label: 'Cards, from the top', min: 0, max: MOST, least: 0, upTo: 200000, most: 8 },
      joker: { type: 'int', label: 'Number of a joker', min: 0, max: MOST },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 0, least: 1, upTo: 200000, most: 9 },
    },
    does: { look: { takes: {}, gives: 'int' }, take: { takes: {}, gives: 'int' }, more: { takes: {}, gives: 'bool' } },
  },
  examples: [
    { in: { cards: [8, 5, 5, 3, 5], joker: 5, calls: [['look'], ['take'], ['look'], ['look'], ['more'], ['take'], ['more'], ['take']] }, out: [8, 8, 3, 3, true, 3, false, -1], why: 'Looking twice shows the 3 twice. The two jokers between 8 and 3 are never seen. After the 3 only a joker is left, so there is nothing more, and `take()` returns -1.' },
    { in: { cards: [6, 0, 6, 6, 12], joker: 6, calls: [['more'], ['take'], ['more'], ['look'], ['take'], ['look']] }, out: [true, 0, true, 12, 12, -1], why: 'The joker on top does not count. The card 0 is a card like any other.' },
  ],
  limits: [
    { is: 'Up to 200,000 cards and up to 200,000 calls', so: 'If every call walks past 199,999 jokers again, that makes 40 billion steps.' },
    { is: 'Cards from 0 to 1,000,000,000', so: 'So -1 is never a card and can stand for “nothing there”. 0 cannot.' },
    { is: 'The pile may be empty', so: 'Then `look()` has nothing to show, already at the first call.' },
  ],
  hints: [
    'How do you find out whether there is more? The cards under the top may all be jokers, so you have to go on until you meet one that counts. What do you do with it then?',
    'Nobody sees what you do before a call. You could take the next card off the pile earlier than you are asked to.',
    'Hold one card in the hand, always the next one that counts. Which of the three calls needs a new one?',
  ],
  asks: {
    views: { pile: { type: 'row', label: 'pile, from the top' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, pile: { cells: cards, tone } })
      yield draw('The top of the pile is on the left. The 5 is a joker and does not count.', { bad: [1, 2, 4] })
      yield draw('`look()` shows the 8. It stays on the pile.', { now: [0] })
      yield draw('`take()` gives the 8 and takes it away.', { good: [0] })
      yield draw('Now two jokers come. `look()` passes over them and shows the 3, each time it is called.', { gone: [0], bad: [1, 2], now: [3] })
      yield draw('`more()` is true, because the 3 is still there. Then `take()` takes it.', { gone: [0, 1, 2], good: [3] })
      yield draw('Only a joker is left. `more()` is false, and `take()` returns -1.', { gone: [0, 1, 2, 3], bad: [4] })
    },
  },
  hidden: [
    { name: 'No card at all', in: { cards: [], joker: 1, calls: [['more'], ['look'], ['take'], ['more']] }, breaks: 'Reading the first card without asking whether there is one.' },
    { name: 'Nothing but jokers', in: { cards: [4, 4, 4], joker: 4, calls: [['more'], ['look'], ['take'], ['take']] }, breaks: 'Saying that there is more because three cards lie there. All of them are jokers.', catches: ['Counts jokers in more()', 'Passes over one joker only'] },
    { name: 'A single look', in: { cards: [17], joker: 2, calls: [['look']] }, breaks: 'Showing a card only after one was taken.' },
    { name: 'Looking three times', in: { cards: [31, 32, 33], joker: 30, calls: [['look'], ['look'], ['look'], ['take'], ['take'], ['take']] }, breaks: 'Using up a card with each look. The 31 is still the next one after three looks.', catches: ['A look takes the card', 'Gives the card behind the one it showed'] },
    { name: 'The card 0', in: { cards: [0, 9, 0], joker: 7, calls: [['look'], ['more'], ['take'], ['take'], ['more'], ['take'], ['more']] }, breaks: 'Taking the 0 in the hand for an empty hand. Two of the three cards here have this number.', catches: ['Takes 0 for no card'] },
    { name: 'The joker is 0', in: { cards: [0, 0, 5, 0, 1], joker: 0, calls: [['take'], ['look'], ['take'], ['more'], ['look']] }, breaks: 'Passing over cards only if they are larger than 0. This time the 0 is the joker.', catches: ['Passes over one joker only'] },
    { name: 'Jokers at the bottom', in: { cards: [0, 2, 2], joker: 2, calls: [['more'], ['take'], ['more'], ['take'], ['look']] }, breaks: 'Looking only at the number of cards that are left. Two are left after the 0, and none of them counts.', catches: ['Counts jokers in more()', 'Takes 0 for no card'] },
    { name: 'The same number twice', in: { cards: [21, 21, MOST, 21], joker: MOST, calls: [['look'], ['take'], ['take'], ['look'], ['take'], ['more']] }, breaks: 'Passing over a card because it equals the one before. All three cards with 21 count.', catches: ['Gives the card behind the one it showed'] },
    { name: 'Taking from the empty pile', in: { cards: [9, 8], joker: 1, calls: [['take'], ['take'], ['take'], ['look'], ['more'], ['take']] }, breaks: 'Keeping the last card in the hand when nothing comes after it.', catches: ['Keeps the last card'] },
    { name: 'Largest size, one card under jokers', size: 200000, make: 'worst', breaks: 'Searching from the top at each look. 199,999 jokers lie on the only card, and it is asked for 200,000 times.', catches: ['search-each-time'] },
    { name: 'Largest size, two long rows of jokers', size: 200000, make: (r, n) => { const half = n >> 1; return { cards: range(0, n).map((i) => (i === half || i === n - 1 ? MOST - i : 0)), joker: 0, calls: range(0, n).map((i) => [i === half ? 'take' : i % 2 ? 'more' : 'look']) } }, breaks: 'Searching at each `more()`. It has to pass over the jokers as well before it can answer.', catches: ['search-each-time'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Losing a card somewhere between looking and taking. With so many calls a single one is enough to change all later answers.', catches: ['A look takes the card', 'Gives the card behind the one it showed', 'Passes over one joker only'] },
  ],
  random(r, n = r.int(1, 8)) {
    const joker = r.int(0, 3), calls = ['look', 'take', 'take', 'more']
    return { cards: r.list(n, () => (r.chance(0.4) ? joker : r.int(0, n > 8 ? MOST : 9))), joker, calls: r.list(n, () => [r.pick(calls)]) }
  },
  worst: (n) => ({ cards: [...range(1, n).map(() => 1), 2], joker: 1, calls: range(0, n).map((i) => [i % 3 === 2 ? 'more' : 'look']) }),

  approaches: [
    {
      id: 'search-each-time',
      name: 'Search past the jokers at each call',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For n cards and n calls. Each call walks past all jokers that lie on top. With 199,999 of them and 200,000 calls that is 40 billion steps, always over the same cards.',
      idea: [
        'Remember the place behind the last card that was taken. At the beginning that is the top of the pile.',
        'At each call walk from there past all jokers. Where you stop lies the next card that counts, or the pile has ended.',
        'Only `take()` moves the place. It goes behind the card that is returned.',
      ],
      right: 'Everything above the place has been taken or passed over. So the first card from there on that is no joker is the next one. `look()` and `more()` do not move the place, so they change nothing.',
      use: 'Fine if jokers are rare. Then each walk is only a step or two.',
      views: { pile: { type: 'row', label: 'pile, from the top' } },
      *steps({ cards, joker, calls }) {
        const out = []
        let place = 0
        const draw = (at, say, tone, was = place) => ({ at, say, vars: { place }, pile: { cells: cards, at: place < cards.length ? { place } : {}, tone: { gone: range(0, Math.min(was, cards.length)), ...tone } } })
        yield draw('begin', cards.length ? 'Nothing is taken yet, so the place is at the top.' : 'The pile is empty.', {})
        for (const [verb] of calls) {
          let i = place
          while (i < cards.length && cards[i] === joker) i++
          const over = range(place, i), was = place, found = i < cards.length, walk = over.length ? `walk past ${many(over.length, 'joker')}` : ''
          const marks = ['ask', ...(over.length ? ['skip'] : [])], tone = { bad: over, [verb === 'take' ? 'good' : 'now']: found ? [i] : [] }
          if (verb === 'more') {
            out.push(found)
            yield draw([...marks, 'more'], `\`more()\`: ${walk ? `${walk}. T` : 't'}here is ${found ? `the ${cards[i]}, so true` : 'nothing left, so false'}.`, tone)
            continue
          }
          out.push(found ? cards[i] : -1)
          const say = `\`${verb}()\`: ${walk ? `${walk}. T` : 't'}here is ${found ? `the ${cards[i]}.${verb === 'take' ? ' The place moves behind it.' : ' It stays.'}` : 'nothing left, so -1.'}`
          if (verb === 'take') place = i + 1
          yield draw([...marks, verb], say, tone, was)
        }
        return out
      },
      code: {
        python: `
class Pile:
    def __init__(self, cards, joker):
        self.cards = cards                       #@ begin
        self.joker = joker                       #@ begin
        self.place = 0                           #@ begin

    def search(self):
        i = self.place                           #@ ask
        while i < len(self.cards) and self.cards[i] == self.joker:
            i += 1                               #@ skip
        return i

    def look(self):
        i = self.search()                        #@ look
        return self.cards[i] if i < len(self.cards) else -1   #@ look

    def take(self):
        i = self.search()                        #@ take
        self.place = i + 1                       #@ take
        return self.cards[i] if i < len(self.cards) else -1   #@ take

    def more(self):
        return self.search() < len(self.cards)   #@ more
`,
        js: `
class Pile {
  constructor(cards, joker) {
    this.cards = cards;                          //@ begin
    this.joker = joker;                          //@ begin
    this.place = 0;                              //@ begin
  }
  search() {
    let i = this.place;                          //@ ask
    while (i < this.cards.length && this.cards[i] === this.joker) i++;   //@ skip
    return i;
  }
  look() {
    return this.cards[this.search()] ?? -1;      //@ look
  }
  take() {
    const i = this.search();                     //@ take
    this.place = i + 1;                          //@ take
    return this.cards[i] ?? -1;                  //@ take
  }
  more() {
    return this.search() < this.cards.length;    //@ more
  }
}
`,
        java: `
class Pile {
  private final int[] cards;
  private final int joker;
  private int place = 0;                         //@ begin

  Pile(int[] cards, int joker) {
    this.cards = cards;                          //@ begin
    this.joker = joker;                          //@ begin
  }

  private int search() {
    int i = place;                               //@ ask
    while (i < cards.length && cards[i] == joker) i++;   //@ skip
    return i;
  }

  int look() {
    int i = search();                            //@ look
    return i < cards.length ? cards[i] : -1;     //@ look
  }

  int take() {
    int i = search();                            //@ take
    place = i + 1;                               //@ take
    return i < cards.length ? cards[i] : -1;     //@ take
  }

  boolean more() {
    return search() < cards.length;              //@ more
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Pile {
  vector<int> cards;
  int joker;
  int place = 0;                                 //@ begin

  int search() {
    int i = place;                               //@ ask
    while (i < (int)cards.size() && cards[i] == joker) i++;   //@ skip
    return i;
  }

 public:
  Pile(vector<int> cards, int joker) : cards(cards), joker(joker) {}   //@ begin

  int look() {
    int i = search();                            //@ look
    return i < (int)cards.size() ? cards[i] : -1;   //@ look
  }

  int take() {
    int i = search();                            //@ take
    place = i + 1;                               //@ take
    return i < (int)cards.size() ? cards[i] : -1;   //@ take
  }

  bool more() {
    return search() < (int)cards.size();         //@ more
  }
};
`,
      },
    },
    {
      id: 'sort-out-first',
      name: 'Throw out all jokers at the beginning',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n cards and n calls. The pile is read once, and then each call is a single step. But it needs room for a second pile, and all cards have to be known before the first call.',
      idea: [
        'Make a new pile of all cards that are no jokers, in the same order.',
        'Now each card counts. A place in the new pile is enough: `look()` reads there, `take()` reads and moves on by one, and `more()` asks whether the end is reached.',
      ],
      right: 'The jokers are never returned and never change an answer. So the calls see the same cards with or without them, and in the same order.',
      use: 'Good if all cards lie in memory anyway. It does not work if they come from a file or from a line that never ends.',
      views: { pile: { type: 'row', label: 'pile, from the top' }, clean: { type: 'row', label: 'new pile without jokers' } },
      *steps({ cards, joker, calls }) {
        const clean = cards.filter((x) => x !== joker), jokers = cards.flatMap((x, i) => (x === joker ? [i] : [])), out = []
        let place = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { place }, pile: { cells: cards, tone: { bad: jokers } }, clean: { cells: clean, at: place < clean.length ? { place } : {}, tone } })
        yield draw('begin', `${jokers.length ? `Throw out ${many(jokers.length, 'joker')}.` : 'There is no joker.'} ${many(clean.length, 'card')} ${clean.length === 1 ? 'counts' : 'count'}.`)
        for (const [verb] of calls) {
          const found = place < clean.length, card = found ? clean[place] : -1, was = place
          if (verb === 'more') { out.push(found); yield draw('more', `\`more()\`: the place is ${found ? 'not at the end yet, so true' : 'at the end, so false'}.`, { gone: range(0, place) }); continue }
          out.push(card)
          if (verb === 'take' && found) place++
          yield draw(verb === 'look' ? 'look' : found ? 'take' : 'none', found ? `\`${verb}()\`: the ${card} lies at the place.${verb === 'take' ? ' Move on by one.' : ''}` : `\`${verb}()\`: the new pile is at its end, so -1.`, { gone: range(0, was), [verb === 'take' ? 'good' : 'now']: found ? [was] : [] })
        }
        return out
      },
      code: {
        python: `
class Pile:
    def __init__(self, cards, joker):
        self.cards = [card for card in cards if card != joker]   #@ begin
        self.place = 0                           #@ begin

    def look(self):
        return self.cards[self.place] if self.more() else -1   #@ look

    def take(self):
        if not self.more():
            return -1                            #@ none
        self.place += 1                          #@ take
        return self.cards[self.place - 1]        #@ take

    def more(self):
        return self.place < len(self.cards)      #@ more
`,
        js: `
class Pile {
  constructor(cards, joker) {
    this.cards = cards.filter((card) => card !== joker);   //@ begin
    this.place = 0;                              //@ begin
  }
  look() {
    return this.more() ? this.cards[this.place] : -1;   //@ look
  }
  take() {
    if (!this.more()) return -1;                 //@ none
    return this.cards[this.place++];             //@ take
  }
  more() {
    return this.place < this.cards.length;       //@ more
  }
}
`,
        java: `
import java.util.*;

class Pile {
  private final int[] cards;
  private int place = 0;                         //@ begin

  Pile(int[] cards, int joker) {
    this.cards = Arrays.stream(cards).filter(card -> card != joker).toArray();   //@ begin
  }

  int look() {
    return more() ? cards[place] : -1;           //@ look
  }

  int take() {
    if (!more()) return -1;                      //@ none
    return cards[place++];                       //@ take
  }

  boolean more() {
    return place < cards.length;                 //@ more
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Pile {
  vector<int> cards;
  size_t place = 0;                              //@ begin

 public:
  Pile(vector<int> all, int joker) {
    for (int card : all) {
      if (card != joker) cards.push_back(card);   //@ begin
    }
  }

  int look() {
    return more() ? cards[place] : -1;           //@ look
  }

  int take() {
    if (!more()) return -1;                      //@ none
    return cards[place++];                       //@ take
  }

  bool more() {
    return place < cards.size();                 //@ more
  }
};
`,
      },
    },
    {
      id: 'one-in-hand',
      name: 'Hold the next card in the hand',
      time: 'O(n)', space: 'O(1)',
      cost: 'For n cards and n calls. Each card leaves the pile once, so all searches together take n steps. Besides the pile there is a single card to remember.',
      idea: [
        'Take the next card that counts off the pile before anybody asks for it, and hold it in the hand. Jokers on the way are thrown away. If nothing is left, the hand holds -1.',
        '`look()` returns the card in the hand. `more()` asks whether there is one.',
        '`take()` gives this card away and draws the next one at once, so that the hand is ready again.',
      ],
      right: 'Before each call the hand holds the next card that counts, or -1 if there is none. Looking changes nothing. Taking gives this card and draws until the same is true again.',
      use: 'The usual trick for anything that can only hand out the next thing: lines of a file, signs of a text, rows from a database.',
      views: { pile: { type: 'row', label: 'pile, from the top' }, held: { type: 'row', label: 'in the hand', index: false } },
      *steps({ cards, joker, calls }) {
        const out = []
        let place = 0, hand = -1
        /** Draws until the hand holds a card that counts. Gives the marks and what to say. */
        const next = () => {
          const from = place
          hand = -1
          while (place < cards.length && hand < 0) { if (cards[place] !== joker) hand = cards[place]; place++ }
          const jokers = range(from, place).filter((i) => cards[i] === joker)
          return { marks: ['draw', ...(place > from ? ['next'] : []), ...(hand >= 0 ? ['keep'] : [])], jokers, say: `${jokers.length ? `${many(jokers.length, 'joker')} ${jokers.length === 1 ? 'goes' : 'go'} away. ` : ''}${hand < 0 ? 'The pile is at its end, and the hand is empty: -1.' : `The ${hand} comes into the hand.`}` }
        }
        const draw = (at, say, jokers = [], tone = {}) => ({ at, say, vars: { hand, place }, pile: { cells: cards, tone: { bad: jokers, now: hand >= 0 ? [place - 1] : [], gone: range(0, hand >= 0 ? place - 1 : place).filter((i) => !jokers.includes(i)) } }, held: { cells: [hand], tone } })
        const first = next()
        yield draw(['begin', ...first.marks], `Before anybody asks, draw a card. ${first.say}`, first.jokers, { now: [0] })
        for (const [verb] of calls) {
          if (verb === 'look') { out.push(hand); yield draw('look', `\`look()\`: ${hand < 0 ? 'the hand is empty, so -1' : `the hand holds the ${hand}, and it stays there`}.`, [], { good: [0] }); continue }
          if (verb === 'more') { out.push(hand >= 0); yield draw('more', `\`more()\`: ${hand < 0 ? 'the hand is empty, so false' : `the hand holds the ${hand}, so true`}.`, [], { good: [0] }); continue }
          const card = hand
          out.push(card)
          const { marks, jokers, say } = next()
          yield draw(['take', ...marks], `\`take()\`: ${card < 0 ? 'the hand is empty, so -1. Nothing can be drawn.' : `give away the ${card}. ${say}`}`, jokers, { now: [0] })
        }
        return out
      },
      code: {
        python: `
class Pile:
    def __init__(self, cards, joker):
        self.cards = cards                       #@ begin
        self.joker = joker                       #@ begin
        self.place = 0                           #@ begin
        self.draw()

    def draw(self):
        self.hand = -1                           #@ draw
        while self.place < len(self.cards) and self.hand < 0:
            card = self.cards[self.place]        #@ next
            self.place += 1                      #@ next
            if card != self.joker:
                self.hand = card                 #@ keep

    def look(self):
        return self.hand                         #@ look

    def take(self):
        card = self.hand                         #@ take
        self.draw()                              #@ take
        return card                              #@ take

    def more(self):
        return self.hand >= 0                    #@ more
`,
        js: `
class Pile {
  constructor(cards, joker) {
    this.cards = cards;                          //@ begin
    this.joker = joker;                          //@ begin
    this.place = 0;                              //@ begin
    this.draw();
  }
  draw() {
    this.hand = -1;                              //@ draw
    while (this.place < this.cards.length && this.hand < 0) {
      const card = this.cards[this.place++];     //@ next
      if (card !== this.joker) this.hand = card;   //@ keep
    }
  }
  look() {
    return this.hand;                            //@ look
  }
  take() {
    const card = this.hand;                      //@ take
    this.draw();                                 //@ take
    return card;                                 //@ take
  }
  more() {
    return this.hand >= 0;                       //@ more
  }
}
`,
        java: `
class Pile {
  private final int[] cards;
  private final int joker;
  private int place = 0, hand;                   //@ begin

  Pile(int[] cards, int joker) {
    this.cards = cards;                          //@ begin
    this.joker = joker;                          //@ begin
    draw();
  }

  private void draw() {
    hand = -1;                                   //@ draw
    while (place < cards.length && hand < 0) {
      int card = cards[place++];                 //@ next
      if (card != joker) hand = card;            //@ keep
    }
  }

  int look() {
    return hand;                                 //@ look
  }

  int take() {
    int card = hand;                             //@ take
    draw();                                      //@ take
    return card;                                 //@ take
  }

  boolean more() {
    return hand >= 0;                            //@ more
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Pile {
  vector<int> cards;
  int joker;
  size_t place = 0;                              //@ begin
  int hand = -1;

  void draw() {
    hand = -1;                                   //@ draw
    while (place < cards.size() && hand < 0) {
      int card = cards[place++];                 //@ next
      if (card != joker) hand = card;            //@ keep
    }
  }

 public:
  Pile(vector<int> cards, int joker) : cards(cards), joker(joker) {   //@ begin
    draw();
  }

  int look() {
    return hand;                                 //@ look
  }

  int take() {
    int card = hand;                             //@ take
    draw();                                      //@ take
    return card;                                 //@ take
  }

  bool more() {
    return hand >= 0;                            //@ more
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'A look takes the card', js: flaw(['look() { return this.hand; }', 'look() { return this.take(); }']) },
    { name: 'Gives the card behind the one it showed', js: flaw(['look() { return this.hand; }', 'look() { this.shown = true; return this.hand; }'], ['take() { const card = this.hand;', 'take() { if (this.shown) this.draw(); this.shown = false; const card = this.hand;']) },
    { name: 'Counts jokers in more()', js: `
class Pile {
  constructor(cards, joker) { this.cards = cards; this.joker = joker; this.place = 0; }
  look() {
    while (this.cards[this.place] === this.joker) this.place++;
    return this.cards[this.place] ?? -1;
  }
  take() { const card = this.look(); this.place++; return card; }
  more() { return this.place < this.cards.length; }
}
` },
    { name: 'Passes over one joker only', js: flaw(['while (this.place < this.cards.length && this.hand < 0) {\n      const card = this.cards[this.place++];\n      if (card !== this.joker) this.hand = card;\n    }', 'if (this.cards[this.place] === this.joker) this.place++;\n    if (this.place < this.cards.length) this.hand = this.cards[this.place++];']) },
    { name: 'Takes 0 for no card', js: flaw(['return this.hand >= 0;', 'return this.hand > 0;'], ['take() {', 'take() { if (!this.hand) return -1;']) },
    { name: 'Keeps the last card', js: flaw(['this.hand = -1;\n    while (this.place < this.cards.length && this.hand < 0) {\n      const card = this.cards[this.place++];\n      if (card !== this.joker) this.hand = card;\n    }', 'this.hand ??= -1;\n    while (this.place < this.cards.length) {\n      const card = this.cards[this.place++];\n      if (card !== this.joker) { this.hand = card; return; }\n    }']) },
  ],
  mistakes: [
    { title: 'Using up the card with a look', text: 'If `look()` calls `take()`, the card is gone, and nobody can take it any more. The card has to wait somewhere until it is really taken.', wrong: 'A look takes the card', shows: { cards: [4, 9], joker: 1, calls: [['look'], ['take']] } },
    { title: 'Asking the pile whether there is more', text: 'The pile may hold cards that are all jokers. Whether one of them counts is known only after the search, so ask the hand and not the pile.', wrong: 'Counts jokers in more()', shows: { cards: [7, 2, 2], joker: 2, calls: [['take'], ['more']] } },
    { title: 'Testing the hand with “if (hand)”', text: 'In many languages 0 counts as false in such a test, but here it is a card. Compare with -1, or use a second variable that says whether the hand is empty.', wrong: 'Takes 0 for no card', shows: { cards: [0, 6], joker: 3, calls: [['more'], ['take']] } },
    { title: 'Passing over a joker with “if”', text: 'After a joker another one can follow. The search has to go on with a loop until a card that counts comes, or until the pile ends.', wrong: 'Passes over one joker only', shows: { cards: [5, 5, 8], joker: 5, calls: [['look'], ['take']] } },
  ],
  questions: [
    { q: 'Could the first way move its place past the jokers when looking?', a: 'Yes, and then it is as quick as the hand, because no joker is passed twice. It works as long as you can go to any place in the pile. If the cards come one by one from elsewhere, you need the hand.' },
    { q: 'What if somebody wants to look two or three cards ahead?', a: 'Then hold a short queue instead of one card. Looking k ahead draws until the queue has k cards, and taking removes the first one. All other rules stay the same.' },
    { q: 'What if every number can be a card, also -1?', a: 'Then no number is left for “nothing there”. Keep a second variable that says whether the hand holds a card, or use the special value of your language, such as `None` in Python.' },
    { q: 'Is anything wrong with drawing a card before it is asked for?', a: 'Only if drawing can be noticed. If each card costs money or the program waits for a person to type, draw as late as possible: at the first look or take, and then keep the card.' },
  ],
  related: ['walk-through-lists-in-lists', 'hand-out-what-is-in-order', 'queue-in-a-ring', 'two-stacks-in-one-list', 'pages-back-and-forward'],
}
