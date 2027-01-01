const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const even = (x) => x % 2 === 0
const places = (test, cells) => range(0, cells.length).filter((i) => test(cells[i]))

export default {
  rank: 3001,
  title: 'Even numbers to the front',
  also: ['sort array by parity', 'partition even and odd', 'separate even and odd numbers in place'],
  level: 'easy',
  sections: ['sorting'],
  parts: { 'two-pointers': 'in-place' },
  tags: ['two pointers'],
  topics: ['arrays', 'sorting'],
  about: 'Bring all even numbers of a list in front of the odd ones, with swaps from both ends and no second list.',

  task: [
    'A tower has two lifts. One stops at the even floors, the other at the odd ones. Floor 0 is the entrance, and the cellars have negative numbers.',
    'The parcels of the day lie in a row, and `floors` says where each one goes. Put all parcels for even floors in front of those for odd floors, and return the list. 0 is even.',
    'The order inside the two groups does not matter, so several answers are right. Work in the list itself if you can.',
  ],
  call: {
    name: 'evenFirst',
    takes: { floors: { type: 'int[]', label: 'Floors', min: -1000, max: 1000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
  },
  same(got, want) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    const a = [...got].sort((x, y) => x - y), b = [...want].sort((x, y) => x - y)
    return a.every((x, i) => x === b[i]) && !got.some((x, i) => i && x % 2 === 0 && got[i - 1] % 2 !== 0)
  },
  examples: [
    { in: { floors: [7, 4, -1, 0, 12, 3, -2, 5] }, out: [4, 0, 12, -2, 7, -1, 3, 5], why: 'The even floors 4, 0, 12 and −2 come first, in any order. The cellar −1 is odd, so it belongs to the back.' },
    { in: { floors: [1, 2] }, out: [2, 1], why: 'The 1 is odd and the 2 is even, so they change places.' },
    { in: { floors: [6, 2, 8] }, out: [6, 2, 8], why: 'All floors are even. Any order of the three is right.' },
  ],
  limits: [
    { is: '1 to 200,000 parcels', so: 'Pulling out one parcel after the other and closing each gap can mean 40 billion moves.' },
    { is: 'Each floor between -1,000 and 1,000', so: 'Below 0 the remainder needs care: in many languages `-3 % 2` is -1, not 1.' },
  ],
  hints: [
    'With a second list it is done in one walk. What do you gain if the order inside the groups does not matter?',
    'Look at the first and at the last parcel. When do both of them stand on the wrong side?',
    'Let one pointer walk from the left over everything even and one from the right over everything odd. Where both are stuck, a single swap helps both.',
  ],
  asks: {
    views: { floors: { type: 'row', label: 'floors', index: false } },
    *steps({ floors }) {
      const draw = (say, tone = {}, cells = floors) => ({ say, floors: { cells, tone } })
      yield draw('Eight parcels in a row, each with the floor it goes to.')
      yield draw('These four go to even floors. 0 and the cellar −2 are even as well.', { good: places(even, floors) })
      yield draw('The other four are odd, also the cellar −1. They belong behind the even ones.', { good: places(even, floors), bad: places((x) => !even(x), floors) })
      yield draw('This is right: first the even floors, then the odd ones.', { good: range(0, 4), bad: range(4, 8) }, [4, 0, 12, -2, 7, -1, 3, 5])
      yield draw('This is right too. Who stands where inside a group does not count.', { good: range(0, 4), bad: range(4, 8) }, [-2, 12, 0, 4, 5, 3, 7, -1])
    },
  },
  hidden: [
    { name: 'One parcel', in: { floors: [9] }, breaks: 'Two pointers that start on the same place and still try to swap, or read a neighbour that is not there.' },
    { name: 'Only odd floors', in: { floors: [5, 1, 3, 9] }, breaks: 'A pointer that looks for an even floor and has no limit. It runs out of the list at the other end.', catches: ['Swaps once more after the pointers have met'] },
    { name: 'Everything in place already', in: { floors: [8, 2, 1, 7] }, breaks: 'Swapping before asking whether the pointers have passed each other. That puts a 1 in front of a 2.', catches: ['Swaps once more after the pointers have met'] },
    { name: 'Odd cellars', in: { floors: [-3, 2, -1, 4] }, breaks: 'Asking whether the remainder is 1. For −3 and −1 it is −1 in most languages, so they pass for even.', catches: ['Takes only the remainder 1 for odd'] },
    { name: 'Two odd floors side by side', in: { floors: [1, 3, 2] }, breaks: 'Sending the 1 to the back and stepping on. The 3 has moved up to its place and is jumped over.', catches: ['Steps on after sending one to the back'] },
    { name: 'Odd floors in pairs', in: { floors: [3, 5, 8, 7, 9, 2] }, breaks: 'The same twice. Behind the 3 and behind the 7 another odd floor moves up and is never looked at.', catches: ['Steps on after sending one to the back'] },
    { name: 'Only one side is wrong', in: { floors: [1, 2, 3] }, breaks: 'Moving both pointers in every round. The 1 is left behind, although the 2 that could take its place comes later.', catches: ['Moves both pointers in every round'] },
    { name: 'Lowest and highest floor', in: { floors: [-999, 1000, 999, -1000] }, breaks: 'Odd floors on both sides of 0, and the even one that has to come forward is the deepest cellar.', catches: ['Takes only the remainder 1 for odd'] },
    { name: 'Largest size, odd floors first', size: 200000, make: 'worst', breaks: 'Pulling out parcel after parcel. All 150,000 odd ones lie in front, and each one moves the whole row.', catches: ['one-by-one-to-the-back'] },
    { name: 'Largest size, only odd floors', size: 200000, make: (r, n) => ({ floors: r.list(n, () => 2 * r.int(0, 499) + 1) }), breaks: 'The same, and nothing is gained: every parcel is sent to the back once, and the row looks as before.', catches: ['one-by-one-to-the-back'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Code that is right on short rows only. Cellars, upper floors and the entrance are mixed 200,000 times.', catches: ['one-by-one-to-the-back', 'Takes only the remainder 1 for odd', 'Moves both pointers in every round'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ floors: n > 8 ? r.list(n, () => (r.chance(0.8) ? 2 * r.int(-500, 499) + 1 : 2 * r.int(-500, 500))) : r.ints(n, -4, 9) }),
  worst: (n) => ({ floors: range(0, n).map((i) => (4 * i < 3 * n ? 2 * (i % 500) + 1 : 2 * (i % 500))) }),

  approaches: [
    {
      id: 'one-by-one-to-the-back',
      name: 'Send each odd one to the very end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'When a parcel leaves its place, all behind it move up by one. With n odd floors that is n times nearly n moves.',
      idea: [
        'Look at the parcels from the front. An even floor may stay, so go on to the next one. An odd one is pulled out and put down at the very end of the row.',
        'The row closes up, so the next parcel comes to the same place by itself. Stop after n looks: then every parcel has had its turn once, and the ones at the end are those you have put there.',
      ],
      right: 'After n looks each parcel was looked at exactly once. The even ones were left in front of the place you stand at, and the odd ones lie behind it. That is the order asked for. Both groups even keep their old order.',
      use: 'For a handful of parcels, or to see why a swap is so much cheaper.',
      views: { floors: { type: 'row', label: 'floors' } },
      *steps({ floors }) {
        const n = floors.length
        let i = 0
        yield { at: 'begin', say: 'Look at the parcels from the front. Each one gets one look.', vars: { looked: 0, i }, floors: { cells: floors, at: { i } } }
        for (let looked = 0; looked < n; looked++) {
          const x = floors[i], sent = looked + 1 - i
          if (even(x)) {
            i++
            yield { at: 'stay', say: `${text(x)} is even and may stay.`, vars: { looked: looked + 1, i }, floors: { cells: floors, at: i < n ? { i } : {}, tone: { good: range(0, i), kept: range(n - sent + 1, n) } } }
          } else {
            floors.push(floors.splice(i, 1)[0])
            const moved = n - 1 - i
            yield { at: 'move', say: `${text(x)} is odd. Put it at the very end${moved ? `: ${moved === 1 ? '1 parcel moves' : `${moved} parcels move`} up` : ', where it lies already'}.`, vars: { looked: looked + 1, i }, floors: { cells: floors, at: { i }, tone: { good: range(0, i), kept: range(n - sent, n - 1), now: [n - 1] } } }
          }
        }
        yield { at: 'end', say: `Each parcel has had its look. ${i === n ? 'All of them are even.' : i ? `The first ${i === 1 ? 'one is' : `${i} are`} even, the rest is odd.` : 'None of them is even.'}`, vars: { looked: n, i }, floors: { cells: floors, tone: { good: range(0, i), kept: range(i, n) } } }
        return floors
      },
      code: {
        python: `
def even_first(floors):
    i = 0                                  #@ begin
    for _ in range(len(floors)):
        if floors[i] % 2 == 0:
            i += 1                         #@ stay
        else:
            floors.append(floors.pop(i))   #@ move
    return floors                          #@ end
`,
        js: `
function evenFirst(floors) {
  let i = 0;                                  //@ begin
  const n = floors.length;
  for (let looked = 0; looked < n; looked++) {
    if (floors[i] % 2 === 0) {
      i++;                                    //@ stay
    } else {
      floors.push(floors.splice(i, 1)[0]);    //@ move
    }
  }
  return floors;                              //@ end
}
`,
        java: `
class Solution {
  static int[] evenFirst(int[] floors) {
    int i = 0, n = floors.length;                                       //@ begin
    for (int looked = 0; looked < n; looked++) {
      if (floors[i] % 2 == 0) {
        i++;                                                            //@ stay
      } else {
        int odd = floors[i];                                            //@ move
        for (int j = i; j < n - 1; j++) floors[j] = floors[j + 1];      //@ move
        floors[n - 1] = odd;                                            //@ move
      }
    }
    return floors;                                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& evenFirst(vector<int>& floors) {
  int i = 0, n = floors.size();                //@ begin
  for (int looked = 0; looked < n; looked++) {
    if (floors[i] % 2 == 0) {
      i++;                                     //@ stay
    } else {
      int odd = floors[i];                     //@ move
      floors.erase(floors.begin() + i);        //@ move
      floors.push_back(odd);                   //@ move
    }
  }
  return floors;                               //@ end
}
`,
      },
    },
    {
      id: 'two-heaps-of-parcels',
      name: 'Lay them out in two rows, then join',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each parcel is put down once and picked up once. In return there has to be room for a second copy of all n.',
      idea: [
        'Make one row for the even floors and one for the odd floors. Go through the parcels once and put each one into its row.',
        'At the end put the odd row behind the even one.',
      ],
      right: 'Every parcel lands in exactly one of the two rows, so none is lost and none is there twice. In the joined list all of the even row comes before all of the odd row.',
      use: 'When the order inside the groups has to stay and there is memory enough. It is also the shortest to write.',
      views: { floors: { type: 'row', label: 'floors' }, evens: { type: 'row', label: 'even row' }, odds: { type: 'row', label: 'odd row' } },
      *steps({ floors }) {
        const evens = [], odds = []
        yield { at: 'begin', say: 'Two empty rows, one for each lift.', vars: {}, floors: { cells: floors }, evens: { cells: evens }, odds: { cells: odds } }
        for (let i = 0; i < floors.length; i++) {
          const x = floors[i], mine = even(x) ? evens : odds
          mine.push(x)
          yield { at: even(x) ? 'even' : 'odd', say: `${text(x)} is ${even(x) ? 'even' : 'odd'}. It goes to the ${even(x) ? 'even' : 'odd'} row.`, vars: {}, floors: { cells: floors, tone: { now: [i], gone: range(0, i) } }, evens: { cells: evens, tone: { good: even(x) ? [evens.length - 1] : [] } }, odds: { cells: odds, tone: { good: even(x) ? [] : [odds.length - 1] } } }
        }
        const all = [...evens, ...odds]
        yield { at: 'join', say: !evens.length || !odds.length ? 'One of the rows is empty, so the other one is the answer.' : 'Put the odd row behind the even one.', vars: {}, floors: { cells: all, tone: { good: range(0, evens.length), kept: range(evens.length, all.length) } }, evens: { cells: evens }, odds: { cells: odds } }
        return all
      },
      code: {
        python: `
def even_first(floors):
    evens, odds = [], []           #@ begin
    for floor in floors:
        if floor % 2 == 0:
            evens.append(floor)    #@ even
        else:
            odds.append(floor)     #@ odd
    return evens + odds            #@ join
`,
        js: `
function evenFirst(floors) {
  const evens = [], odds = [];      //@ begin
  for (const floor of floors) {
    if (floor % 2 === 0) {
      evens.push(floor);            //@ even
    } else {
      odds.push(floor);             //@ odd
    }
  }
  return evens.concat(odds);        //@ join
}
`,
        java: `
class Solution {
  static int[] evenFirst(int[] floors) {
    int[] evens = new int[floors.length], odds = new int[floors.length];  //@ begin
    int e = 0, o = 0;
    for (int floor : floors) {
      if (floor % 2 == 0) {
        evens[e++] = floor;                                               //@ even
      } else {
        odds[o++] = floor;                                                //@ odd
      }
    }
    for (int i = 0; i < o; i++) evens[e + i] = odds[i];                   //@ join
    return evens;                                                         //@ join
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> evenFirst(const vector<int>& floors) {
  vector<int> evens, odds;                              //@ begin
  for (int floor : floors) {
    if (floor % 2 == 0) {
      evens.push_back(floor);                           //@ even
    } else {
      odds.push_back(floor);                            //@ odd
    }
  }
  evens.insert(evens.end(), odds.begin(), odds.end());  //@ join
  return evens;                                         //@ join
}
`,
      },
    },
    {
      id: 'swap-from-both-ends',
      name: 'Swap the two that stand wrong',
      time: 'O(n)', space: 'O(1)',
      cost: 'In every round at least one pointer moves one place towards the other. So there are fewer than n rounds, and each swap touches only two parcels.',
      idea: [
        'The front is for even floors, the back for odd ones. Start with `left` at the first parcel and `right` at the last.',
        'An even parcel at `left` is where it should be, so `left` moves on. An odd one at `right` is where it should be too, so `right` moves on.',
        'When `left` is stuck on an odd one and `right` on an even one, each of them stands where the other belongs. One swap puts both right. Nothing between them has to move.',
      ],
      right: 'Everything left of `left` is even and everything right of `right` is odd: a pointer only passes a parcel that belongs on its side, and after a swap both do. When the pointers meet, at most one parcel is between the two parts, and it fits at the border whatever it is.',
      use: 'The usual choice when order does not matter. Quicksort splits a list around a number with the same walk.',
      views: { floors: { type: 'row', label: 'floors' } },
      *steps({ floors }) {
        const n = floors.length
        let left = 0, right = n - 1
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left, right }, floors: { cells: floors, at: { left: Math.min(left, n - 1), right: Math.max(right, 0) }, tone: { good: range(0, left), kept: range(right + 1, n), ...tone } } })
        yield draw('begin', n === 1 ? 'One parcel alone is in the right place, whatever its floor is.' : 'The front is for even floors, the back for odd ones. Start with one pointer at each end.')
        while (left < right) {
          const a = floors[left], b = floors[right]
          if (even(a)) {
            left++
            yield draw('left', `${text(a)} is even and in front already. left moves on.`)
          } else if (!even(b)) {
            right--
            yield draw('right', `${text(a)} on the left is odd and has to wait. ${text(b)} on the right is odd too, it may stay. right moves on.`)
          } else {
            yield draw([], `${text(a)} is odd and in front, ${text(b)} is even and at the back. Each stands where the other belongs.`, { bad: [left, right] })
            floors[left] = b
            floors[right] = a
            left++
            right--
            yield draw('swap', `One swap puts both right, and both pointers move on. Nothing between them has to move.`, { good: range(0, left - 1), kept: range(right + 2, n), now: [left - 1, right + 1] })
          }
        }
        yield draw('end', n === 1 ? 'So there is nothing to do.' : left === right ? `The pointers have met at ${text(floors[left])}. It stands between both parts, and there it fits in any case.` : 'The pointers have passed each other, so every parcel has been looked at.', { good: places(even, floors), kept: places((x) => !even(x), floors) })
        return floors
      },
      code: {
        python: `
def even_first(floors):
    left, right = 0, len(floors) - 1       #@ begin
    while left < right:
        if floors[left] % 2 == 0:
            left += 1                      #@ left
        elif floors[right] % 2 != 0:
            right -= 1                     #@ right
        else:
            floors[left], floors[right] = floors[right], floors[left]  #@ swap
            left += 1                      #@ swap
            right -= 1                     #@ swap
    return floors                          #@ end
`,
        js: `
function evenFirst(floors) {
  let left = 0, right = floors.length - 1;     //@ begin
  while (left < right) {
    if (floors[left] % 2 === 0) {
      left++;                                  //@ left
    } else if (floors[right] % 2 !== 0) {
      right--;                                 //@ right
    } else {
      const odd = floors[left];                //@ swap
      floors[left] = floors[right];            //@ swap
      floors[right] = odd;                     //@ swap
      left++;                                  //@ swap
      right--;                                 //@ swap
    }
  }
  return floors;                               //@ end
}
`,
        java: `
class Solution {
  static int[] evenFirst(int[] floors) {
    int left = 0, right = floors.length - 1;   //@ begin
    while (left < right) {
      if (floors[left] % 2 == 0) {
        left++;                                //@ left
      } else if (floors[right] % 2 != 0) {
        right--;                               //@ right
      } else {
        int odd = floors[left];                //@ swap
        floors[left] = floors[right];          //@ swap
        floors[right] = odd;                   //@ swap
        left++;                                //@ swap
        right--;                               //@ swap
      }
    }
    return floors;                             //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int>& evenFirst(vector<int>& floors) {
  int left = 0, right = (int)floors.size() - 1;  //@ begin
  while (left < right) {
    if (floors[left] % 2 == 0) {
      left++;                                    //@ left
    } else if (floors[right] % 2 != 0) {
      right--;                                   //@ right
    } else {
      swap(floors[left], floors[right]);         //@ swap
      left++;                                    //@ swap
      right--;                                   //@ swap
    }
  }
  return floors;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes only the remainder 1 for odd',
      js: `
function evenFirst(floors) {
  let left = 0, right = floors.length - 1;
  while (left < right) {
    if (floors[left] % 2 !== 1) left++;
    else if (floors[right] % 2 === 1) right--;
    else {
      [floors[left], floors[right]] = [floors[right], floors[left]];
      left++;
      right--;
    }
  }
  return floors;
}
`,
    },
    {
      name: 'Moves both pointers in every round',
      js: `
function evenFirst(floors) {
  for (let left = 0, right = floors.length - 1; left < right; left++, right--) {
    if (floors[left] % 2 !== 0 && floors[right] % 2 === 0) {
      [floors[left], floors[right]] = [floors[right], floors[left]];
    }
  }
  return floors;
}
`,
    },
    {
      name: 'Swaps once more after the pointers have met',
      js: `
function evenFirst(floors) {
  let left = 0, right = floors.length - 1;
  while (left < right) {
    while (floors[left] % 2 === 0) left++;
    while (floors[right] % 2 !== 0) right--;
    [floors[left], floors[right]] = [floors[right], floors[left]];
    left++;
    right--;
  }
  return floors;
}
`,
    },
    {
      name: 'Steps on after sending one to the back',
      js: `
function evenFirst(floors) {
  for (let i = 0; i < floors.length; i++) {
    if (floors[i] % 2 !== 0) floors.push(floors.splice(i, 1)[0]);
  }
  return floors;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for the remainder 1', text: 'In Java, C++ and JavaScript `-1 % 2` is -1, so a test for 1 takes the cellar −1 for even. Ask whether the remainder is 0, that is right for all numbers. Python gives 1 here, which hides the mistake until you change the language.', wrong: 'Takes only the remainder 1 for odd', shows: { floors: [-1, 2] } },
    { title: 'Moving both pointers at once', text: 'If only one of the two stands wrong, the other pointer has to go on alone and look for a partner. Moving both gives up a place that is still wrong.', wrong: 'Moves both pointers in every round', shows: { floors: [1, 2, 3] } },
    { title: 'Swapping without a last look', text: 'With inner loops the pointers can pass each other before the swap comes. Then it moves two parcels that were right already. Check `left < right` once more in front of the swap.', wrong: 'Swaps once more after the pointers have met', shows: { floors: [2, 1] } },
    { title: 'Jumping over the one that moves up', text: 'After a parcel is pulled out, its neighbour lies at the same place. Look there again and do not step on.', wrong: 'Steps on after sending one to the back', shows: { floors: [1, 3, 2] } },
  ],
  questions: [
    { q: 'Can I sort the list instead?', a: 'Yes, with the rule “even before odd”, for example by the remainder without its sign. That takes O(n log n) steps, more than needed: there are only two groups, and no order is asked for inside them.' },
    { q: 'How do I keep the order inside both groups?', a: 'Use the two rows. Swapping from both ends mixes the order, because a parcel from the far end jumps to the front. Keeping the order with no extra list is a harder task.' },
    { q: 'What does this have to do with quicksort?', a: 'Quicksort begins in the same way: small numbers to the front, large ones to the back, with two pointers that swap. Only the question “even?” is replaced by “smaller than the chosen number?”.' },
    { q: 'Why may the last parcel be ignored when both pointers meet?', a: 'All before it are even and all behind it are odd. An even one ends the first group, an odd one begins the second. Both are right.' },
  ],
  related: ['move-zeros-to-the-end', 'sort-three-kinds-in-one-walk', 'reverse-a-list-in-place'],
}
