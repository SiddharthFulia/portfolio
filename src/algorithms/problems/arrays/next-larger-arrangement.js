const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const same = (a, b) => a.every((x, i) => x === b[i])
const words = (list) => list.join(' ')
// All different arrangements in dictionary order
function arrangements(cards) {
  if (!cards.length) return [[]]
  return [...new Set(cards)].sort((a, b) => a - b).flatMap((x) => {
    const rest = [...cards]
    rest.splice(rest.indexOf(x), 1)
    return arrangements(rest).map((row) => [x, ...row])
  })
}

export default {
  rank: 185,
  title: 'Next larger arrangement',
  also: ['next permutation', 'lexicographic successor', 'next greater permutation'],
  level: 'medium',
  sections: ['two-pointers'],
  tags: ['backtracking', 'sorting', 'two pointers'],
  topics: ['arrays'],
  about: 'Rearrange a list of numbers into the arrangement that comes right after it in dictionary order.',

  task: [
    'You have cards with numbers and want to lay them out in every possible order, one arrangement a day. To forget none you go by the dictionary: the first card counts most, then the second, and so on. So 1 3 2 comes before 2 1 3.',
    'You get the arrangement of today as a list `cards`. Return the one that follows. If today is the last of all, begin again with the first, the cards in rising order. Cards with equal numbers look the same, and exchanging them makes no new arrangement.',
  ],
  call: {
    name: 'nextArrangement',
    takes: { cards: { type: 'int[]', label: 'Cards of today', min: 0, max: 1000000, least: 1, upTo: 20000, most: 7 } },
    gives: 'int[]',
  },
  examples: [
    { in: { cards: [2, 1, 4, 3, 1] }, out: [2, 3, 1, 1, 4], why: 'With 2 1 in front the cards 4 3 1 are already in their largest order. So the second card has to go up, from 1 to 3, and the rest follows as small as possible.' },
    { in: { cards: [4, 3, 3] }, out: [3, 3, 4], why: 'Falling from left to right, this is the last arrangement. After it comes the first.' },
    { in: { cards: [6, 8, 9] }, out: [6, 9, 8], why: 'The smallest step forward changes only the last two cards.' },
  ],
  limits: [
    { is: '1 to 20,000 cards', so: 'Already 15 different cards have more than a trillion arrangements. Writing them down is out of the question.' },
    { is: 'Each number between 0 and 1,000,000, equal ones allowed' },
  ],
  hints: [
    'Think of counting: from 1299 to 1300. As much as possible stays the same at the front, and what follows becomes as small as possible.',
    'When can the cards at the end not get any larger by moving them around? What do they look like then?',
    'Find the last place where a card is smaller than its right neighbour. This card has to go up, but only by the smallest possible step. What is the smallest order of all that stands behind it?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards of today' }, other: { type: 'row', label: 'to compare', index: false } },
    *steps({ cards }) {
      const draw = (say, other = [], tone = {}, first = {}) => ({ say, cards: { cells: cards, tone: first }, other: { cells: other, tone } })
      yield draw('Five cards lie in the order of today: 2 1 4 3 1.')
      yield draw('Arrangements are compared from the left. 2 1 3 4 1 has the smaller third card, so it comes before today.', [2, 1, 3, 4, 1], { bad: [2] }, { now: [2] })
      yield draw('3 1 1 2 4 comes after today, but many others lie in between. Asked for is the very next one.', [3, 1, 1, 2, 4], { bad: [0] }, { now: [0] })
      yield draw('2 3 1 1 4 is the next. No arrangement lies between today and this one.', [2, 3, 1, 1, 4], { good: range(0, 5) })
      yield draw('Only the cards you have may be used, each once. After the last arrangement comes the first, 1 1 2 3 4.', [1, 1, 2, 3, 4], { kept: range(0, 5) })
    },
  },
  hidden: [
    { name: 'One card', in: { cards: [5] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All cards equal', in: { cards: [7, 7, 7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two cards', in: { cards: [1, 2] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The first card has to go up', in: { cards: [1, 5, 4, 3, 2] }, breaks: 'Code that swaps with the right neighbour in place of the smallest larger card.', catches: ['Leaves the end in its falling order', 'Swaps with the right neighbour in place of the smallest larger card'] },
    { name: 'Equal cards behind the one that rises', in: { cards: [2, 3, 3, 2, 2] }, breaks: 'Code that takes an equal card for a larger one.', catches: ['Leaves the end in its falling order', 'Takes an equal card for a larger one'] },
    { name: 'An equal pair at the end', in: { cards: [3, 1, 2, 2] }, breaks: 'Code that leaves the end in its falling order.', catches: ['Leaves the end in its falling order'] },
    { name: 'Numbers with one, two and three digits', in: { cards: [9, 100, 10] }, breaks: 'Code that swaps with the right neighbour in place of the smallest larger card, or that leaves the end in its falling order.', catches: ['Leaves the end in its falling order', 'Swaps with the right neighbour in place of the smallest larger card'] },
    { name: 'The last of 720', in: { cards: [6, 5, 4, 3, 2, 1] }, breaks: 'Code that stays at the last arrangement.', catches: ['Stays at the last arrangement'] },
    { name: 'Smallest and largest number', in: { cards: [0, 1000000, 0] }, breaks: 'Code that takes an equal card for a larger one.', catches: ['Takes an equal card for a larger one'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Write all arrangements down in order” runs out of time here.', catches: ['write-all-down', 'Leaves the end in its falling order', 'Swaps with the right neighbour in place of the smallest larger card'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Write all arrangements down in order” runs out of time here.', catches: ['write-all-down', 'Leaves the end in its falling order', 'Swaps with the right neighbour in place of the smallest larger card'], near: ['raise-and-sort: python'] },
  ],
  random(r, n = r.int(1, 6)) {
    const cards = r.ints(n, 0, n > 6 ? 1000000 : r.pick([2, 4, 9]))
    // Behind a random place the cards fall already
    const cut = r.int(0, n)
    return { cards: [...cards.slice(0, cut), ...cards.slice(cut).sort((a, b) => b - a)] }
  },
  worst: (n) => ({ cards: [1, ...range(0, n - 1).map((i) => n - i)] }),

  approaches: [
    {
      id: 'write-all-down',
      name: 'Write all arrangements down in order',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'n different cards have 1 · 2 · 3 · … · n arrangements, in short n!, and laying one of them takes n steps. In memory there is only the row being laid.',
      idea: [
        'Lay the arrangements in dictionary order, one after the other: first put the smallest card in front and lay the rest in every possible way, then the next larger card in front, and so on.',
        'When the arrangement of today comes by, remember that. The next one that is finished is the answer. If none follows, take the very first.',
      ],
      right: 'Cards are tried in rising order at every place, so all rows with a smaller front come first, and that is the order of a dictionary. A card equal to one just tried at the same place is skipped, so no row appears twice. Nothing can lie between two rows that are laid directly after each other.',
      use: 'For up to about 8 cards, and to check the short ways.',
      views: { rows: { type: 'grid', label: 'arrangements with their number' } },
      *steps({ cards }) {
        const all = arrangements(cards), n = cards.length, here = all.findIndex((row) => same(row, cards))
        const show = (list, tone = {}) => ({ rows: { rows: list.map((i) => all[i]), left: list.map((i) => i + 1), tone: Object.fromEntries(Object.entries(tone).map(([name, r]) => [name, range(0, n).map((c) => [r, c])])) } })
        yield { at: 'sort', say: `Put the cards in order: ${words(all[0])}. That is number 1 of all arrangements.`, vars: {}, ...show([0], { now: 0 }) }
        let done = 0
        for (let k = 0; k < n && done < here; k++) {
          for (let last = done; done < here; done = last + 1) {
            const front = all[done].slice(0, k + 1)
            last = done
            while (last + 1 < all.length && same(front, all[last + 1])) last++
            if (last >= here) break
            const many = last - done + 1
            yield { at: 'lay', say: many === 1 ? `Number ${done + 1} is ${words(all[done])}. That is not today yet.` : `${many === 2 ? 'Two' : many} arrangements begin with ${words(front)}, numbers ${done + 1} to ${last + 1}. Today is not among them, so lay on.`, vars: { laid: last + 1 }, ...show(many === 1 ? [done] : [done, last], { gone: 0 }) }
          }
        }
        yield { at: 'seen', say: `Number ${here + 1} is ${words(cards)}, the arrangement of today. Lay one more.`, vars: { laid: here + 1 }, ...show([here], { now: 0 }) }
        const after = (here + 1) % all.length
        if (after) yield { at: 'next', say: `Number ${after + 1} is ${words(all[after])}. It follows directly, so it is the answer.`, vars: { laid: after + 1 }, ...show([here, after], { good: 1 }) }
        else yield { at: 'around', say: `There are only ${all.length} ${all.length === 1 ? 'arrangement' : 'arrangements'}, nothing follows. Begin again with ${words(all[0])}.`, vars: { laid: all.length }, ...show(here ? [0, here] : [0], { good: 0 }) }
        return all[after]
      },
      code: {
        python: `
def next_arrangement(cards):
    n, order = len(cards), sorted(cards)             #@ sort
    used, row, seen = [False] * n, [], False

    def lay():
        nonlocal seen
        if len(row) == n:
            if seen:
                return True                          #@ next
            seen = row == cards                      #@ seen
            return False
        for i in range(n):
            twin = i > 0 and order[i] == order[i - 1] and not used[i - 1]
            if used[i] or twin:
                continue
            used[i] = True                           #@ lay
            row.append(order[i])                     #@ lay
            if lay():                                #@ lay
                return True
            row.pop()
            used[i] = False
        return False

    return row if lay() else order                   #@ around
`,
        js: `
function nextArrangement(cards) {
  const n = cards.length;
  const order = [...cards].sort((a, b) => a - b);    //@ sort
  const used = Array(n).fill(false), row = [];
  let seen = false;

  function lay() {
    if (row.length === n) {
      if (seen) return true;                         //@ next
      seen = row.every((x, i) => x === cards[i]);    //@ seen
      return false;
    }
    for (let i = 0; i < n; i++) {
      const twin = i > 0 && order[i] === order[i - 1] && !used[i - 1];
      if (used[i] || twin) continue;
      used[i] = true;                                //@ lay
      row.push(order[i]);                            //@ lay
      if (lay()) return true;                        //@ lay
      row.pop();
      used[i] = false;
    }
    return false;
  }
  return lay() ? row : order;                        //@ around
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cards, order, row;
  static boolean[] used;
  static boolean seen;

  static int[] nextArrangement(int[] today) {
    cards = today;
    order = today.clone();
    Arrays.sort(order);                              //@ sort
    row = new int[today.length];
    used = new boolean[today.length];
    seen = false;
    return lay(0) ? row : order;                     //@ around
  }

  static boolean lay(int k) {
    int n = cards.length;
    if (k == n) {
      if (seen) return true;                         //@ next
      seen = Arrays.equals(row, cards);              //@ seen
      return false;
    }
    for (int i = 0; i < n; i++) {
      boolean twin = i > 0 && order[i] == order[i - 1] && !used[i - 1];
      if (used[i] || twin) continue;
      used[i] = true;                                //@ lay
      row[k] = order[i];                             //@ lay
      if (lay(k + 1)) return true;                   //@ lay
      used[i] = false;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> nextArrangement(const vector<int>& cards) {
  int n = cards.size();
  vector<int> order = cards, row;
  sort(order.begin(), order.end());                  //@ sort
  vector<bool> used(n, false);
  bool seen = false;

  function<bool()> lay = [&]() {
    if ((int)row.size() == n) {
      if (seen) return true;                         //@ next
      seen = row == cards;                           //@ seen
      return false;
    }
    for (int i = 0; i < n; i++) {
      bool twin = i > 0 && order[i] == order[i - 1] && !used[i - 1];
      if (used[i] || twin) continue;
      used[i] = true;                                //@ lay
      row.push_back(order[i]);                       //@ lay
      if (lay()) return true;                        //@ lay
      row.pop_back();
      used[i] = false;
    }
    return false;
  };
  return lay() ? row : order;                        //@ around
}
`,
      },
    },
    {
      id: 'raise-and-sort',
      name: 'Raise one card, then sort the rest',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In the worst case each place, from the back to the front, looks at all cards to its right. Sorting the rest comes on top once and costs less.',
      idea: [
        'The next arrangement keeps as many cards at the front as possible. So go from the back to the front and ask at each place: is there a larger card to the right that could stand here?',
        'At the first place where there is one, take the smallest of these larger cards and swap. From here on the arrangement is larger than today, so everything behind this place may be as small as possible: sort it.',
        'If no place can be raised, today was the last arrangement, and sorting all cards gives the first.',
      ],
      right: 'Suppose place i is the last one that can be raised. An arrangement that keeps the cards 0 to i cannot be larger, because no place behind i can go up. So the card at i has to change, and the smallest larger card is the smallest possible change. Behind it the sorted order is the smallest of all.',
      use: 'When you have to find the rule by yourself, this is the way to it. For lists of a few thousand cards it is fast enough.',
      views: { cards: { type: 'row', label: 'cards' } },
      *steps(input) {
        const cards = [...input.cards], n = cards.length
        yield { at: 'back', say: n === 1 ? 'One card has only one arrangement. There is no place that could be raised.' : 'Look from the back for a place that can take a larger card from its right.', vars: {}, cards: { cells: cards } }
        for (let i = n - 2; i >= 0; i--) {
          let best = -1
          for (let j = i + 1; j < n; j++) if (cards[j] > cards[i] && (best < 0 || cards[j] < cards[best])) best = j
          if (best < 0) {
            yield { at: 'larger', say: `Place ${i} holds ${cards[i]}. To its right nothing is larger, so it cannot go up.`, vars: { i }, cards: { cells: cards, at: { i }, tone: { bad: [i], kept: range(i + 1, n) } } }
            continue
          }
          yield { at: ['larger', 'best'], say: `Place ${i} holds ${cards[i]}. The smallest larger card to its right is the ${cards[best]} at place ${best}.`, vars: { i, best }, cards: { cells: cards, at: { i, best }, tone: { now: [i], pair: [best] } } }
          const low = cards[i]
          cards[i] = cards[best]
          cards[best] = low
          yield { at: 'swap', say: `Swap them. With ${cards[i]} at place ${i} the arrangement is larger than today, whatever stands behind it.`, vars: { i, best }, cards: { cells: cards, at: { i, best }, tone: { good: range(0, i + 1), pair: [best] } } }
          const rest = cards.splice(i + 1).sort((a, b) => a - b)
          cards.push(...rest)
          yield { at: 'sort', say: rest.length === 1 ? `Only one card, ${rest[0]}, stands behind it. This is the next arrangement.` : `So the ${rest.length} cards behind it go into their smallest order: ${words(rest)}. This is the next arrangement.`, vars: { i }, cards: { cells: cards, at: { i }, tone: { good: range(0, n) } } }
          return cards
        }
        cards.sort((a, b) => a - b)
        yield { at: 'around', say: `No card can go up, so today was the last arrangement. Begin again with ${words(cards)}.`, vars: {}, cards: { cells: cards, tone: { good: range(0, n) } } }
        return cards
      },
      code: {
        python: `
def next_arrangement(cards):
    n = len(cards)
    for i in range(n - 2, -1, -1):                   #@ back
        best = -1
        for j in range(i + 1, n):
            if cards[j] > cards[i] and (best < 0 or cards[j] < cards[best]):  #@ larger
                best = j                             #@ best
        if best >= 0:
            cards[i], cards[best] = cards[best], cards[i]    #@ swap
            return cards[:i + 1] + sorted(cards[i + 1:])     #@ sort
    return sorted(cards)                             #@ around
`,
        js: `
function nextArrangement(cards) {
  const n = cards.length;
  for (let i = n - 2; i >= 0; i--) {                                      //@ back
    let best = -1;
    for (let j = i + 1; j < n; j++) {
      if (cards[j] > cards[i] && (best < 0 || cards[j] < cards[best])) {  //@ larger
        best = j;                                                         //@ best
      }
    }
    if (best >= 0) {
      [cards[i], cards[best]] = [cards[best], cards[i]];                  //@ swap
      const rest = cards.slice(i + 1).sort((a, b) => a - b);              //@ sort
      return [...cards.slice(0, i + 1), ...rest];                         //@ sort
    }
  }
  return cards.sort((a, b) => a - b);                                     //@ around
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextArrangement(int[] cards) {
    int n = cards.length;
    for (int i = n - 2; i >= 0; i--) {                                      //@ back
      int best = -1;
      for (int j = i + 1; j < n; j++) {
        if (cards[j] > cards[i] && (best < 0 || cards[j] < cards[best])) {  //@ larger
          best = j;                                                         //@ best
        }
      }
      if (best >= 0) {
        int low = cards[i];                                                 //@ swap
        cards[i] = cards[best];                                             //@ swap
        cards[best] = low;                                                  //@ swap
        Arrays.sort(cards, i + 1, n);                                       //@ sort
        return cards;
      }
    }
    Arrays.sort(cards);                                                     //@ around
    return cards;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> nextArrangement(vector<int> cards) {
  int n = cards.size();
  for (int i = n - 2; i >= 0; i--) {                                      //@ back
    int best = -1;
    for (int j = i + 1; j < n; j++) {
      if (cards[j] > cards[i] && (best < 0 || cards[j] < cards[best])) {  //@ larger
        best = j;                                                         //@ best
      }
    }
    if (best >= 0) {
      swap(cards[i], cards[best]);                                        //@ swap
      sort(cards.begin() + i + 1, cards.end());                           //@ sort
      return cards;
    }
  }
  sort(cards.begin(), cards.end());                                       //@ around
  return cards;
}
`,
      },
    },
    {
      id: 'swap-and-turn',
      name: 'Swap once and turn the falling end around',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three short walks: from the back to the place that rises, from the back to its partner, and one that turns the end around. Together at most about 2n steps, inside the list itself.',
      idea: [
        'As long as the cards fall from left to right, no place among them can be raised. So a look at the neighbour is enough: walk back from the end while each card is at least as large as the one after it. The first card that is smaller than its neighbour is the one to raise.',
        'The end behind it falls. So the smallest larger card is the first one that is larger when you come from the back. Swap the two.',
        'After the swap the end still falls. That is its largest order, and turned around it is the smallest. No sorting is needed.',
      ],
      right: 'In a falling end every card is at least as large as all behind it, so none of them can go up. The card before it has a larger neighbour, so it can. The partner is larger than this card, and all behind the partner are not. So the smaller card fits into its place and the end keeps falling, and turning it around sorts it.',
      use: 'The usual choice. Called again and again from the sorted order, it runs through all arrangements without any memory.',
      views: { cards: { type: 'row', label: 'cards' } },
      *steps(input) {
        const cards = [...input.cards], n = cards.length
        let i = n - 2
        yield { at: 'start', say: n === 1 ? 'A single card has no right neighbour. There is nothing to raise.' : 'The next arrangement is only a little larger. So raise a card as far back as possible. The last one alone cannot go up: walk back and compare neighbours.', vars: { i }, cards: { cells: cards, tone: { kept: [n - 1] } } }
        while (i >= 0 && cards[i] >= cards[i + 1]) {
          yield { at: ['fall', 'on'], say: `${cards[i]} is not smaller than the ${cards[i + 1]} after it. Places ${i} to ${n - 1} fall, nothing in there can go up.`, vars: { i }, cards: { cells: cards, at: { i }, span: { falls: [i, n - 1] }, tone: { kept: range(i, n) } } }
          i--
        }
        if (i >= 0) {
          yield { at: 'fall', say: `${cards[i]} is smaller than the ${cards[i + 1]} after it. This card has to go up.`, vars: { i }, cards: { cells: cards, at: { i }, span: { falls: [i + 1, n - 1] }, tone: { now: [i], kept: range(i + 1, n) } } }
          let j = n - 1
          while (cards[j] <= cards[i]) {
            yield { at: ['partner', 'next'], say: `Which card is a little larger? From the back: ${cards[j]} is not larger than ${cards[i]}.`, vars: { i, j }, cards: { cells: cards, at: { i, j }, span: { falls: [i + 1, n - 1] }, tone: { now: [i], bad: [j], kept: range(i + 1, n).filter((k) => k !== j) } } }
            j--
          }
          const low = cards[i]
          yield { at: 'partner', say: `${cards[j]} is larger than ${low}. As the end falls, no other larger card is smaller than this one.`, vars: { i, j }, cards: { cells: cards, at: { i, j }, span: { falls: [i + 1, n - 1] }, tone: { now: [i], pair: [j] } } }
          cards[i] = cards[j]
          cards[j] = low
          yield { at: 'swap', say: `Swap ${low} and ${cards[i]}. The end ${words(cards.slice(i + 1))} still falls.`, vars: { i, j }, cards: { cells: cards, at: { i, j }, span: { falls: [i + 1, n - 1] }, tone: { good: range(0, i + 1), pair: [j] } } }
        }
        let lo = i + 1, hi = n - 1
        while (lo < hi) {
          const [a, b] = [cards[lo], cards[hi]]
          cards[lo++] = b
          cards[hi--] = a
          yield { at: 'turn', say: `${lo === i + 2 ? (i < 0 ? 'All cards fall, so this was the last arrangement. Turn them all around: ' : 'Turn the end around to make it as small as possible: ') : 'Further in: '}${a} and ${b} change places.`, vars: { i, lo, hi }, cards: { cells: cards, span: { turned: [i + 1, n - 1] }, tone: { good: range(0, i + 1), pair: [lo - 1, hi + 1] } } }
        }
        yield { at: 'end', say: `The next arrangement is ${words(cards)}.`, vars: {}, cards: { cells: cards, tone: { good: range(0, n) } } }
        return cards
      },
      code: {
        python: `
def next_arrangement(cards):
    i = len(cards) - 2                               #@ start
    while i >= 0 and cards[i] >= cards[i + 1]:       #@ fall
        i -= 1                                       #@ on
    if i >= 0:
        j = len(cards) - 1
        while cards[j] <= cards[i]:                  #@ partner
            j -= 1                                   #@ next
        cards[i], cards[j] = cards[j], cards[i]      #@ swap
    lo, hi = i + 1, len(cards) - 1
    while lo < hi:
        cards[lo], cards[hi] = cards[hi], cards[lo]  #@ turn
        lo, hi = lo + 1, hi - 1
    return cards                                     #@ end
`,
        js: `
function nextArrangement(cards) {
  let i = cards.length - 2;                          //@ start
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;    //@ fall on
  if (i >= 0) {
    let j = cards.length - 1;
    while (cards[j] <= cards[i]) j--;                //@ partner next
    [cards[i], cards[j]] = [cards[j], cards[i]];     //@ swap
  }
  for (let lo = i + 1, hi = cards.length - 1; lo < hi; lo++, hi--) {
    [cards[lo], cards[hi]] = [cards[hi], cards[lo]]; //@ turn
  }
  return cards;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] nextArrangement(int[] cards) {
    int i = cards.length - 2;                          //@ start
    while (i >= 0 && cards[i] >= cards[i + 1]) i--;    //@ fall on
    if (i >= 0) {
      int j = cards.length - 1;
      while (cards[j] <= cards[i]) j--;                //@ partner next
      swap(cards, i, j);                               //@ swap
    }
    for (int lo = i + 1, hi = cards.length - 1; lo < hi; lo++, hi--) {
      swap(cards, lo, hi);                             //@ turn
    }
    return cards;                                      //@ end
  }

  static void swap(int[] cards, int a, int b) {
    int kept = cards[a];
    cards[a] = cards[b];
    cards[b] = kept;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> nextArrangement(vector<int> cards) {
  int i = (int)cards.size() - 2;                     //@ start
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;    //@ fall on
  if (i >= 0) {
    int j = (int)cards.size() - 1;
    while (cards[j] <= cards[i]) j--;                //@ partner next
    swap(cards[i], cards[j]);                        //@ swap
  }
  reverse(cards.begin() + i + 1, cards.end());       //@ turn
  return cards;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the end in its falling order',
      js: `
function nextArrangement(cards) {
  const n = cards.length;
  let i = n - 2;
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;
  if (i < 0) return cards.sort((a, b) => a - b);
  let j = n - 1;
  while (cards[j] <= cards[i]) j--;
  [cards[i], cards[j]] = [cards[j], cards[i]];
  return cards;
}
`,
    },
    {
      name: 'Swaps with the right neighbour in place of the smallest larger card',
      js: `
function nextArrangement(cards) {
  const n = cards.length;
  let i = n - 2;
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;
  if (i >= 0) [cards[i], cards[i + 1]] = [cards[i + 1], cards[i]];
  return [...cards.slice(0, i + 1), ...cards.slice(i + 1).sort((a, b) => a - b)];
}
`,
    },
    {
      name: 'Takes an equal card for a larger one',
      js: `
function nextArrangement(cards) {
  const n = cards.length;
  let i = n - 2;
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;
  if (i >= 0) {
    let j = n - 1;
    while (cards[j] < cards[i]) j--;
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return [...cards.slice(0, i + 1), ...cards.slice(i + 1).reverse()];
}
`,
    },
    {
      name: 'Stays at the last arrangement',
      js: `
function nextArrangement(cards) {
  const n = cards.length;
  let i = n - 2;
  while (i >= 0 && cards[i] >= cards[i + 1]) i--;
  if (i < 0) return cards;
  let j = n - 1;
  while (cards[j] <= cards[i]) j--;
  [cards[i], cards[j]] = [cards[j], cards[i]];
  return [...cards.slice(0, i + 1), ...cards.slice(i + 1).reverse()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the swap', text: 'The swap makes the arrangement larger, but not as little as possible. The end is still in its largest order and has to be turned around.', wrong: 'Leaves the end in its falling order', shows: { cards: [1, 5, 4, 3, 2] } },
    { title: 'Swapping with the neighbour', text: 'The neighbour is larger, but it is the largest of all behind it. A smaller step up is possible when another card lies between the two.', wrong: 'Swaps with the right neighbour in place of the smallest larger card', shows: { cards: [2, 1, 4, 3, 1] } },
    { title: 'Mixing up “larger” and “not smaller”', text: 'With equal cards one sign decides. The walk back goes on over equal neighbours, and an equal card is no partner for the swap, because then nothing would rise.', wrong: 'Takes an equal card for a larger one', shows: { cards: [2, 3, 3, 2, 2] } },
    { title: 'No answer for the last arrangement', text: 'When all cards fall, no place can be raised. The task wants the first arrangement then, and turning the whole list around gives it.', wrong: 'Stays at the last arrangement', shows: { cards: [4, 3, 3] } },
  ],
  questions: [
    { q: 'What does dictionary order mean for numbers?', a: 'Two arrangements are compared from the left. The first place where they differ decides, and the smaller number there comes first. The numbers count as numbers, so 9 comes before 10.' },
    { q: 'How do I get the arrangement before this one?', a: 'Turn every comparison around: walk back while the cards rise, find the card that is larger than its neighbour, swap it with the largest smaller card from the back, and turn the end around.' },
    { q: 'Is there a ready-made function for it?', a: 'In C++ yes, `std::next_permutation` does the same and says whether there was a next one. Python has only `itertools.permutations`, which goes through all of them and knows no equal cards.' },
    { q: 'Who found this method?', a: 'It is very old. The Indian mathematician Narayana Pandita described it in the 14th century, long before there was a machine to run it.' },
    { q: 'Can I jump to the arrangement with number one million?', a: 'Yes, without going through all before it. With 5 different cards, 24 arrangements share each first card, because the other four can be laid in 24 ways. So dividing by 24 tells the first card, and the remainder leads on to the second.' },
  ],
}
