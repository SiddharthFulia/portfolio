const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 508,
  title: 'Can it rise after one removal',
  also: ['almost increasing sequence', 'strictly increasing by removing one element'],
  level: 'easy',
  tags: ['greedy', 'dynamic programming'],
  topics: ['arrays'],
  about: 'Numbered cards should lie in a box in rising order. Is it enough to take out a single card to put the rest right?',

  task: [
    'A box holds numbered cards. From front to back each number should be larger than the one before. Somebody may have put a card into the wrong place. `cards` lists the numbers from front to back.',
    'Return true if you can take out at most one card so that all others rise. Return false if one is not enough. Taking out none is fine if they rise already. Two cards with the same number do not rise.',
  ],
  call: {
    name: 'canRise',
    takes: { cards: { type: 'int[]', label: 'Numbers on the cards', min: 1, max: 1000000, least: 1, upTo: 100000, most: 9 } },
    gives: 'bool',
  },
  examples: [
    { in: { cards: [2, 4, 9, 5, 7] }, out: true, why: 'Take out the 9, and 2, 4, 5, 7 rise. Taking out the 5 would not help, because the 7 is lower than the 9 as well.' },
    { in: { cards: [2, 5, 7, 3, 9] }, out: true, why: 'Here the 3 has to go. Without the 7, the 3 would still come after the 5.' },
    { in: { cards: [4, 6, 1, 3] }, out: false, why: 'There is only one place where the numbers fall, from 6 to 1. But without the 6 there is 4, 1, and without the 1 there is 6, 3.' },
    { in: { cards: [2, 5, 5, 5] }, out: false, why: 'Equal numbers do not rise. Two of the three fives would have to go.' },
  ],
  limits: [
    { is: '1 to 100,000 cards', so: 'Trying each card and checking the rest every time can take 10,000 million steps.' },
    { is: 'Numbers from 1 to 1,000,000', so: 'The same number can be there several times, and that counts as a fall.' },
  ],
  hints: [
    'Go through the box from the front. As long as the numbers rise there is nothing to decide. What do you know at the first place where they do not?',
    'Two cards stand there in the wrong order. Can both stay? So how many cards come into question at all?',
    'Another way to see it: all that later cards need to know about the front of the box is its last number, and whether a card has been taken out yet.',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards from front to back' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: { cells: cards, tone } })
      yield draw('Five cards stand in a box. Each number should be larger than the one in front of it.')
      yield draw('From 9 to 5 the numbers fall. So one of the cards has to come out.', { bad: [2, 3] })
      yield draw('Taking out the 5 is not enough: now the 7 comes after the 9, and that is a fall again.', { gone: [3], pair: [2], bad: [4] })
      yield draw('Taking out the 9 works: 2, 4, 5, 7.', { gone: [2], good: [0, 1, 3, 4] })
      yield draw('You may take out one card at most, and put none back in. Is that enough? Here: true.', { gone: [2], good: [0, 1, 3, 4] })
    },
  },
  cases: [
    { name: 'One card', in: { cards: [6] } },
    { name: 'The largest number comes first', in: { cards: [1000000, 1, 2, 3] } },
    { name: 'They rise already', in: { cards: [1, 4, 5, 8] } },
    { name: 'One large card, low ones behind it', in: { cards: [1, 8, 3, 4, 6] } },
    { name: 'The last card is too small', in: { cards: [1, 2, 3, 1] } },
    { name: 'One fall, two cards too small', in: { cards: [1, 7, 8, 2, 3] } },
    { name: 'One pair of equal cards', in: { cards: [2, 4, 4, 7] } },
    { name: 'Two pairs of equal cards', in: { cards: [1, 3, 3, 5, 5, 8] } },
    { name: 'Three equal cards', in: { cards: [4, 4, 4] } },
    { name: 'Both cards of the fall are wrong', in: { cards: [3, 9, 1, 5] } },
    { name: 'Three cards, the last one too small', in: { cards: [3, 4, 1] } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    if (n) { const cards = range(0, n).map((i) => 5 * i + r.int(1, 5)); cards[r.int(0, n - 1)] = r.int(1, 5 * n); return { cards } }
    let last = 0
    const cards = range(0, r.int(1, 8)).map(() => (last += r.int(1, 3)))
    for (let k = r.pick([0, 1, 1, 2, 3]); k > 0; k--) cards[r.int(0, cards.length - 1)] = r.int(1, last)
    return { cards }
  },
  worst: (n) => ({ cards: range(0, n).map((i) => (i < n - 3 ? i + 5 : n - i)) }),

  approaches: [
    {
      id: 'take-out-each-card',
      name: 'Take out each card in turn',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n cards the whole box may have to be checked again. It is slow when the trouble is near the back.',
      idea: [
        'Check the box as it is. If it does not rise, take out the first card and check the rest, put it back, take out the second one, and so on.',
        'A check goes from front to back, leaves out the chosen card and stops at the first number that is not larger than the last one.',
      ],
      right: 'Every card is tried, and also taking out none. If one of these ways puts the box right, it is found, and there are no others.',
      use: 'For short lists, or to check the faster ways.',
      views: { cards: { type: 'row', label: 'cards' } },
      *steps({ cards }) {
        const n = cards.length
        const fall = (skip) => { let last = -1; for (let i = 0; i < n; i++) { if (i === skip) continue; if (last >= 0 && cards[i] <= cards[last]) return [last, i]; last = i } return null }
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, cards: { cells: cards, tone } })
        const first = fall(-1)
        if (!first) { yield draw(['none', 'good'], 'All numbers rise as they are. No card has to come out, the answer is true.', {}, { good: range(0, n) }); return true }
        yield draw('none', `With all cards: ${cards[first[1]]} comes after ${cards[first[0]]} and is not larger. So something has to come out.`, {}, { bad: first })
        for (let skip = 0; skip < n; skip++) {
          const f = fall(skip)
          if (!f) { yield draw(['try', 'good'], `Without the ${cards[skip]} all numbers rise. The answer is true.`, { skip }, { gone: [skip], good: range(0, n).filter((i) => i !== skip) }); return true }
          yield draw('try', `Without the ${cards[skip]}: ${cards[f[0]]} is followed by ${cards[f[1]]}, no good. Put it back.`, { skip }, { gone: [skip], bad: f })
        }
        yield draw('bad', 'No single card puts the box right. The answer is false.', {}, {})
        return false
      },
      code: {
        python: `
def can_rise(cards):
    def rises(skip):
        last = 0
        for i, card in enumerate(cards):
            if i == skip:
                continue
            if card <= last:
                return False
            last = card
        return True

    if rises(-1):                                #@ none
        return True
    for skip in range(len(cards)):
        if rises(skip):                          #@ try
            return True                          #@ good
    return False                                 #@ bad
`,
        js: `
function canRise(cards) {
  function rises(skip) {
    let last = 0;
    for (let i = 0; i < cards.length; i++) {
      if (i === skip) continue;
      if (cards[i] <= last) return false;
      last = cards[i];
    }
    return true;
  }

  if (rises(-1)) return true;                    //@ none
  for (let skip = 0; skip < cards.length; skip++) {
    if (rises(skip)) {                           //@ try
      return true;                               //@ good
    }
  }
  return false;                                  //@ bad
}
`,
        java: `
class Solution {
  static boolean canRise(int[] cards) {
    if (rises(cards, -1)) return true;           //@ none
    for (int skip = 0; skip < cards.length; skip++) {
      if (rises(cards, skip)) {                  //@ try
        return true;                             //@ good
      }
    }
    return false;                                //@ bad
  }

  static boolean rises(int[] cards, int skip) {
    int last = 0;
    for (int i = 0; i < cards.length; i++) {
      if (i == skip) continue;
      if (cards[i] <= last) return false;
      last = cards[i];
    }
    return true;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool rises(const vector<int>& cards, int skip) {
  int last = 0;
  for (int i = 0; i < (int)cards.size(); i++) {
    if (i == skip) continue;
    if (cards[i] <= last) return false;
    last = cards[i];
  }
  return true;
}

bool canRise(const vector<int>& cards) {
  if (rises(cards, -1)) return true;             //@ none
  for (int skip = 0; skip < (int)cards.size(); skip++) {
    if (rises(cards, skip)) {                    //@ try
      return true;                               //@ good
    }
  }
  return false;                                  //@ bad
}
`,
      },
    },
    {
      id: 'one-of-the-two-at-the-fall',
      name: 'One of the two at the first fall',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to the first fall, and then at most two checks of the whole box.',
      idea: [
        'Walk from the front to the first place where a number is not larger than the one before. These two cards cannot both stay. So the card to take out is one of them, and all others are out of the question.',
        'Try both: check the box without the front one, and without the back one. If neither works, no card does.',
      ],
      right: 'Whatever third card you take out, the two cards of the fall keep their order and still fall. So a way to put the box right must take out one of these two, and both are tried. Which one it is cannot be seen from the two numbers alone, that depends on the cards around them.',
      use: 'When exactly one card may go, and you also want to know which one: it is one of the two at the first fall.',
      views: { cards: { type: 'row', label: 'cards' } },
      *steps({ cards }) {
        const n = cards.length
        const fallOf = (skip) => { let last = -1; for (let i = 0; i < n; i++) { if (i === skip) continue; if (last >= 0 && cards[i] <= cards[last]) return [last, i]; last = i } return null }
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, cards: { cells: cards, tone } })
        if (n === 1) { yield draw('fine', 'A single card is always in order. The answer is true.', {}, { good: [0] }); return true }
        for (let i = 1; i < n; i++) {
          if (cards[i] > cards[i - 1]) { yield draw('walk', `${cards[i]} is larger than ${cards[i - 1]}. Nothing to decide yet.`, { i }, { good: range(0, i), now: [i] }); continue }
          yield draw('walk', `${cards[i]} is not larger than ${cards[i - 1]}. These two cannot both stay, and taking out any other card leaves them as they are.`, { i }, { bad: [i - 1, i] })
          for (const [at, skip, other] of [['front', i - 1, i], ['back', i, i - 1]]) {
            const f = fallOf(skip)
            if (!f) { yield draw(at === 'front' ? ['front', 'yes'] : at, `Without the ${cards[skip]} the rest rises: ${range(0, n).filter((k) => k !== skip).map((k) => cards[k]).join(', ')}. The answer is true.`, { i }, { gone: [skip], good: range(0, n).filter((k) => k !== skip) }); return true }
            yield draw(at, `Without the ${cards[skip]}, with the ${cards[other]}: ${cards[f[1]]} comes after ${cards[f[0]]}, so there is still a fall.${at === 'back' ? ' Neither of the two helps. The answer is false.' : ''}`, { i }, { gone: [skip], bad: f })
          }
          return false
        }
        yield draw('fine', 'No fall anywhere. The answer is true, no card has to come out.', {}, { good: range(0, n) })
        return true
      },
      code: {
        python: `
def can_rise(cards):
    def rises(skip):
        last = 0
        for i, card in enumerate(cards):
            if i == skip:
                continue
            if card <= last:
                return False
            last = card
        return True

    for i in range(1, len(cards)):
        if cards[i] <= cards[i - 1]:             #@ walk
            if rises(i - 1):                     #@ front
                return True                      #@ yes
            return rises(i)                      #@ back
    return True                                  #@ fine
`,
        js: `
function canRise(cards) {
  function rises(skip) {
    let last = 0;
    for (let i = 0; i < cards.length; i++) {
      if (i === skip) continue;
      if (cards[i] <= last) return false;
      last = cards[i];
    }
    return true;
  }

  for (let i = 1; i < cards.length; i++) {
    if (cards[i] <= cards[i - 1]) {              //@ walk
      if (rises(i - 1)) return true;             //@ front yes
      return rises(i);                           //@ back
    }
  }
  return true;                                   //@ fine
}
`,
        java: `
class Solution {
  static boolean canRise(int[] cards) {
    for (int i = 1; i < cards.length; i++) {
      if (cards[i] <= cards[i - 1]) {            //@ walk
        if (rises(cards, i - 1)) return true;    //@ front yes
        return rises(cards, i);                  //@ back
      }
    }
    return true;                                 //@ fine
  }

  static boolean rises(int[] cards, int skip) {
    int last = 0;
    for (int i = 0; i < cards.length; i++) {
      if (i == skip) continue;
      if (cards[i] <= last) return false;
      last = cards[i];
    }
    return true;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool rises(const vector<int>& cards, int skip) {
  int last = 0;
  for (int i = 0; i < (int)cards.size(); i++) {
    if (i == skip) continue;
    if (cards[i] <= last) return false;
    last = cards[i];
  }
  return true;
}

bool canRise(const vector<int>& cards) {
  for (int i = 1; i < (int)cards.size(); i++) {
    if (cards[i] <= cards[i - 1]) {              //@ walk
      if (rises(cards, i - 1)) return true;      //@ front yes
      return rises(cards, i);                    //@ back
    }
  }
  return true;                                   //@ fine
}
`,
      },
    },
    {
      id: 'carry-two-last-numbers',
      name: 'Carry two last numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk, and each card is compared with two numbers. Nothing is checked a second time.',
      idea: [
        'Whether a new card fits depends on two things about the cards before it: which number is the last one, and whether a card has been taken out already. So carry two answers along. `all` is the last number if every card has stayed, `one` is the last number if exactly one has been taken out.',
        'A new card gives both anew. `all` becomes the card if it is larger than `all`, otherwise that way is closed. For `one` there are two ways: the card itself is taken out, then the old `all` remains the last number. Or one was taken out before and the card fits behind it. Keep the smaller last number of the two.',
      ],
      right: 'Two different ways to put the front right need not both be remembered: every card that fits behind the larger last number also fits behind the smaller one. So one number for “none out” and one for “one out” hold everything the later cards can ask for. At the end the answer is true if at least one of the two ways is still open.',
      use: 'When two or three cards may go: carry one more number for each. Trying the cards at each fall gets confusing then.',
      views: { cards: { type: 'row', label: 'cards' }, last: { type: 'map', label: 'last number, by how many cards are out' } },
      *steps({ cards }) {
        const n = cards.length
        let all = 0, one = Infinity, out = -1
        const say2 = (x) => (x === Infinity ? 'closed' : x || 'none')
        const draw = (at, say, tone, look = {}) => ({ at, say, vars: { all, one }, cards: { cells: cards, tone }, last: { pairs: [['0 out', say2(all)], ['1 out', say2(one)]], tone: look } })
        yield draw('begin', 'Before the first card there is no last number yet, so 0 stands for it. With one card out nothing is possible before the first card.', {})
        for (let i = 0; i < n; i++) {
          const card = cards[i], [a, o] = [all, one], behind = o < card ? card : Infinity
          one = Math.min(a, behind)
          if (a <= behind) out = i
          all = a < card ? card : Infinity
          const none = a === Infinity ? 'With 0 out it is closed already.' : a < card ? `With 0 out it fits${a ? ` behind ${a}` : ''}.` : `With 0 out it does not fit behind ${a}. Closed.`
          const single = one === Infinity ? `With 1 out it does not fit behind ${o} either.` : a <= behind ? `With 1 out: leave out the ${card}${a ? ` itself and ${a} stays the last one${behind < Infinity ? ', lower than the ' + card : ''}` : ' itself, then no card is left'}.` : `With 1 out it fits behind ${o || 'nothing'}, so the last one is ${card}.`
          yield draw(['one', 'all'], `${card}: ${none} ${single}`, { kept: range(0, i), now: [i], ...(one < Infinity && out < i && { gone: [out] }) }, { [all === Infinity ? 'bad' : 'good']: ['0 out'], [one === Infinity ? 'bad' : 'pair']: ['1 out'] })
          if (all === Infinity && one === Infinity) break
        }
        const yes = all < Infinity || one < Infinity
        yield draw('end', yes ? `${all < Infinity ? 'The cards rise with all of them in' : 'The way with one card out is still open'}. The answer is true.` : 'Both ways are closed, and no later card can open them again. The answer is false.', yes ? { good: range(0, n), gone: all < Infinity ? [] : [out] } : {}, { good: [all < Infinity && '0 out', one < Infinity && '1 out'].filter(Boolean) })
        return yes
      },
      code: {
        python: `
def can_rise(cards):
    closed = float('inf')
    all_in, one_out = 0, closed                  #@ begin
    for card in cards:
        behind = card if one_out < card else closed #@ one
        one_out = min(all_in, behind)            #@ one
        all_in = card if all_in < card else closed   #@ all
    return min(all_in, one_out) < closed         #@ end
`,
        js: `
function canRise(cards) {
  let all = 0, one = Infinity;                   //@ begin
  for (const card of cards) {
    const behind = one < card ? card : Infinity; //@ one
    one = Math.min(all, behind);                 //@ one
    all = all < card ? card : Infinity;          //@ all
  }
  return Math.min(all, one) < Infinity;          //@ end
}
`,
        java: `
class Solution {
  static boolean canRise(int[] cards) {
    int closed = Integer.MAX_VALUE;
    int all = 0, one = closed;                   //@ begin
    for (int card : cards) {
      int behind = one < card ? card : closed; //@ one
      one = Math.min(all, behind);               //@ one
      all = all < card ? card : closed;          //@ all
    }
    return Math.min(all, one) < closed;          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

bool canRise(const vector<int>& cards) {
  int all = 0, one = INT_MAX;                    //@ begin
  for (int card : cards) {
    int behind = one < card ? card : INT_MAX; //@ one
    one = min(all, behind);                      //@ one
    all = all < card ? card : INT_MAX;           //@ all
  }
  return min(all, one) < INT_MAX;                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the falls and allows one',
      js: `
function canRise(cards) {
  let falls = 0;
  for (let i = 1; i < cards.length; i++) if (cards[i] <= cards[i - 1]) falls++;
  return falls <= 1;
}
`,
    },
    {
      name: 'Always takes out the smaller card of the fall',
      js: `
function canRise(cards) {
  let last = 0, out = 0;
  for (const card of cards) if (card > last) last = card; else out++;
  return out <= 1;
}
`,
    },
    {
      name: 'Always takes out the larger card of the fall',
      js: `
function canRise(cards) {
  const i = cards.findIndex((card, k) => k > 0 && card <= cards[k - 1]);
  if (i < 0) return true;
  const rest = cards.filter((_, k) => k !== i - 1);
  return rest.every((card, k) => k === 0 || card > rest[k - 1]);
}
`,
    },
    {
      name: 'Lets two equal cards stand behind each other',
      js: `
function canRise(cards) {
  const rises = (list) => list.every((card, k) => k === 0 || card >= list[k - 1]);
  return rises(cards) || cards.some((_, skip) => rises(cards.filter((_, k) => k !== skip)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the falls', text: 'One fall does not mean that one card is wrong. In 4, 6, 1, 3 both the 1 and the 3 are too small for what comes before them, but only the step from 6 to 1 goes down.', wrong: 'Counts the falls and allows one', shows: { cards: [4, 6, 1, 3] } },
    { title: 'Always blaming the smaller card', text: 'In 3, 8, 4, 6 the 8 is the odd one. If you keep it and throw out what is smaller, the 6 has to go as well.', wrong: 'Always takes out the smaller card of the fall', shows: { cards: [3, 8, 4, 6] } },
    { title: 'Always blaming the larger card', text: 'In 2, 5, 7, 3 the 3 is wrong. Without the 7 it still comes after the 5. Both cards of the fall have to be tried.', wrong: 'Always takes out the larger card of the fall', shows: { cards: [2, 5, 7, 3] } },
    { title: 'Not checking the join', text: 'When a card comes out, the cards on both sides of it become neighbours. They have to be compared with each other, not only with the card that is gone.' },
    { title: 'Letting equal numbers pass', text: 'Each number has to be larger than the one before, not at least as large. So the test for a fall is `<=` and not `<`.', wrong: 'Lets two equal cards stand behind each other', shows: { cards: [5, 5, 5] } },
  ],
  questions: [
    { q: 'What if two cards may be taken out?', a: 'Carry three last numbers, for 0, 1 and 2 cards out. Each one comes from two others: the card stays, or it is the one that goes. For k cards that is n · k steps.' },
    { q: 'And if I want to know the fewest cards to take out?', a: 'Then ask the other way round how many can stay. That is the longest increasing subsequence, and all cards that are not part of it have to go.' },
    { q: 'Is there a rule to see at once which of the two cards has to go?', a: 'Almost. If the smaller card is larger than the one two places before it, or if there is no such card, the larger one can go. Otherwise the smaller one has to. Trying both says the same and is harder to get wrong.' },
    { q: 'What changes if a card may be changed instead of taken out?', a: 'A changed card needs a number that fits between its neighbours. For whole numbers that means its two neighbours must be at least 2 apart, so the check of the join becomes stricter.' },
  ],
  related: ['palindrome-after-one-deletion', 'longest-increasing-subsequence', 'three-numbers-that-rise', 'is-one-edit-enough'],
}
