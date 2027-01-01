const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const swap = (nums, i, j) => { [nums[i], nums[j]] = [nums[j], nums[i]] }

export default {
  rank: 51,
  title: 'Three simple ways to sort',
  known: ['bubble sort', 'selection sort', 'insertion sort'],
  also: ['sorting algorithms for beginners'],
  level: 'easy',
  tags: ['sorting'],
  topics: ['sorting', 'arrays'],
  about: 'Bubble sort, selection sort and insertion sort side by side: bring a short list in order by comparing and moving.',

  task: [
    'You get a short list of whole numbers `nums`. Bring it into rising order, the smallest number first, and return it. A number that occurs twice also occurs twice in the result.',
    'Do it without the sort function of the language: only compare two numbers at a time and move them around inside the list. You may change the list you were given.',
  ],
  call: {
    name: 'sortNumbers',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -10000, max: 10000, least: 0, upTo: 1000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [5, 2, 8, 1, 6, 3] }, out: [1, 2, 3, 5, 6, 8], why: 'The same six numbers, each one followed by the next larger one.' },
    { in: { nums: [4, 7, 4] }, out: [4, 4, 7], why: 'Both 4 stay in the list. Equal numbers stand next to each other.' },
    { in: { nums: [0, -3, 12] }, out: [-3, 0, 12], why: 'A negative number is smaller than 0.' },
  ],
  limits: [
    { is: '0 to 1,000 numbers', so: 'Comparing each pair once is 499,500 steps. For a computer that is no work, so n² is fine here.' },
    { is: 'Each number between -10,000 and 10,000', so: 'Equal numbers are likely in a long list.', met: ({ nums }) => nums.includes(-10000) && nums.includes(10000) },
  ],
  hints: [
    'Think of cards in your hand. What do you do with the next card when the ones before it are sorted already?',
    'Or look for a sure thing: which number can go to the first place, never to be touched again?',
    'If no number is larger than its right neighbour, the list is sorted. So what helps when one of them is?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums', bars: true } },
    *steps({ nums }) {
      const draw = (say, tone = {}, cells = nums) => ({ say, nums: { cells, tone } })
      yield draw('Six numbers, drawn as bars. Wanted is the same list from the smallest bar to the largest.')
      yield draw('5 stands before 2. That is the wrong order, so something has to move.', { bad: [0, 1] })
      yield draw('This is not finished either. 1 and 2 are fine, but 3 still comes after 8.', { good: [0, 1], bad: [3, 5] }, [1, 2, 5, 8, 6, 3])
      yield draw('Now every bar is at least as high as the one before it. This list is returned.', { good: range(0, 6) }, [1, 2, 3, 5, 6, 8])
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One number', in: { nums: [9] } },
    { name: 'Two in the wrong order', in: { nums: [2, 1] } },
    { name: 'Sorted already', in: { nums: [1, 2, 3, 5, 8] } },
    { name: 'From large to small', in: { nums: [9, 7, 5, 3, 2, 1] } },
    { name: 'All the same', in: { nums: [6, 6, 6, 6] } },
    { name: 'The smallest at the end', in: { nums: [4, 5, 6, 7, 1] } },
    { name: 'Smallest and largest values', in: { nums: [10000, 0, -10000, 10000] } },
  ],
  large: [200, 1000],
  random(r, n = r.int(0, 8)) { const most = n > 8 ? 10000 : r.pick([4, 12, 40]); return { nums: r.ints(n, r.chance(0.7) ? 0 : -most, most) } },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => n - i) }),

  approaches: [
    {
      id: 'swap-neighbours',
      name: 'Swap neighbours that are in the wrong order',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Up to n − 1 rounds, each one comparison shorter than the last. A list that is sorted already takes a single round, because a round without a swap ends it.',
      idea: [
        'Walk through the list and compare each number with its right neighbour. If the left one is larger, swap them. Large numbers travel to the right like bubbles that rise, which gave bubble sort its name.',
        'After one round the largest number is at the end. So the next round can stop one place earlier. When a round finds nothing to swap, the list is sorted.',
      ],
      right: 'During a round the largest number seen so far is always carried along, since it wins every comparison. So it ends at the last place of the round, and that place is right. If a round makes no swap, every number is at most as large as its right neighbour, and that is what sorted means.',
      use: 'To see how sorting can grow out of one small rule. In real programs one of the other two is a better choice.',
      views: { nums: { type: 'row', label: 'nums', bars: true } },
      *steps({ nums }) {
        const n = nums.length, all = range(0, n)
        let end = n - 1
        for (; end > 0; end--) {
          let swaps = 0
          for (let i = 0; i < end; i++) {
            const a = nums[i], b = nums[i + 1], done = range(end + 1, n)
            if (a > b) {
              swap(nums, i, i + 1); swaps++
              yield { at: ['compare', 'swap'], say: `${a} is larger than its neighbour ${b}. Swap them, so that ${a} moves on to the right.`, vars: { end, i }, nums: { cells: nums, at: { i }, tone: { kept: done, now: [i + 1], pair: [i] } } }
            } else yield { at: 'compare', say: `${a} and ${b} are ${a === b ? 'equal' : 'in the right order'}. Leave them.`, vars: { end, i }, nums: { cells: nums, at: { i }, tone: { kept: done, pair: [i, i + 1] } } }
          }
          yield { at: swaps ? 'round' : ['round', 'stop'], say: swaps ? `The round is over. ${nums[end]} is the largest of these ${end + 1} numbers and stands at place ${end} for good.` : 'Not a single swap in this round. Every number fits its neighbour, so the list is sorted.', vars: { end, swapped: swaps > 0 }, nums: { cells: nums, tone: { kept: swaps ? range(end, n) : all } } }
          if (!swaps) break
        }
        yield { at: 'end', say: n > 1 ? 'All numbers are in rising order.' : 'With fewer than two numbers there is nothing to compare.', vars: { n }, nums: { cells: nums, tone: { good: all } } }
        return nums
      },
      code: {
        python: `
def sort_numbers(nums):
    for end in range(len(nums) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if nums[i] > nums[i + 1]:                             #@ compare
                nums[i], nums[i + 1] = nums[i + 1], nums[i]       #@ swap
                swapped = True                                    #@ swap
        if not swapped:                                           #@ round
            break                                                 #@ stop
    return nums                                                   #@ end
`,
        js: `
function sortNumbers(nums) {
  for (let end = nums.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (nums[i] > nums[i + 1]) {                                //@ compare
        [nums[i], nums[i + 1]] = [nums[i + 1], nums[i]];          //@ swap
        swapped = true;                                           //@ swap
      }
    }
    if (!swapped) break;                                          //@ round stop
  }
  return nums;                                                    //@ end
}
`,
        java: `
class Solution {
  static int[] sortNumbers(int[] nums) {
    for (int end = nums.length - 1; end > 0; end--) {
      boolean swapped = false;
      for (int i = 0; i < end; i++) {
        if (nums[i] > nums[i + 1]) {                              //@ compare
          int old = nums[i];                                      //@ swap
          nums[i] = nums[i + 1];                                  //@ swap
          nums[i + 1] = old;                                      //@ swap
          swapped = true;                                         //@ swap
        }
      }
      if (!swapped) break;                                        //@ round stop
    }
    return nums;                                                  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> sortNumbers(vector<int> nums) {
  for (int end = (int)nums.size() - 1; end > 0; end--) {
    bool swapped = false;
    for (int i = 0; i < end; i++) {
      if (nums[i] > nums[i + 1]) {                                //@ compare
        swap(nums[i], nums[i + 1]);                               //@ swap
        swapped = true;                                           //@ swap
      }
    }
    if (!swapped) break;                                          //@ round stop
  }
  return nums;                                                    //@ end
}
`,
      },
    },
    {
      id: 'pick-the-smallest',
      name: 'Find the smallest and put it in front',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The search for the smallest looks at all numbers that are left, n + (n − 1) + … + 1 in all, also when the list is sorted. But there are at most n − 1 swaps.',
      idea: [
        'Search the whole list for the smallest number and swap it to the first place. Then search the rest for its smallest number and swap that to the second place, and so on.',
        'While searching, only remember where the smallest one so far stands. This is known as selection sort.',
      ],
      right: 'The smallest of all numbers that are left cannot come after any of them, so the first free place is the right one for it. The places before it hold smaller or equal numbers. So the front is sorted and final after each round, and it grows by one until nothing is left.',
      use: 'When moving an entry is expensive and comparing is cheap: no method that swaps gets by with fewer swaps in general.',
      views: { nums: { type: 'row', label: 'nums', bars: true } },
      *steps({ nums }) {
        const n = nums.length
        for (let i = 0; i < n - 1; i++) {
          let least = i
          const draw = (at, say, more) => ({ at, say, vars: { i, smallest: least }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), now: [least], ...more } } })
          yield draw('start', `${i ? `${i === 1 ? 'Place 0 is' : `Places 0 to ${i - 1} are`} done. ` : ''}Look for the number for place ${i}. The smallest so far is the ${nums[i]} that stands there.`)
          for (let j = i + 1; j < n; j++) {
            if (nums[j] >= nums[least]) continue
            const old = nums[least], gone = range(i + 1, j)
            least = j
            yield draw('smaller', `${nums[j]} at place ${j} is smaller than ${old}. Remember it instead.`, { gone })
          }
          const x = nums[least], out = nums[i], from = least
          swap(nums, i, least)
          yield { at: 'swap', say: from === i ? `Nothing in the rest is smaller, so ${x} stays where it is. Place ${i} is done.` : `No smaller one follows. Swap ${x} to place ${i}, and ${out} takes the place it leaves.`, vars: { i, smallest: from }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), good: [i], pair: from === i ? [] : [from] } } }
        }
        yield { at: 'end', say: n > 1 ? `Only the largest number is left, ${nums[n - 1]}, and it stands at the end already.` : 'With fewer than two numbers there is nothing to look for.', vars: { n }, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
def sort_numbers(nums):
    for i in range(len(nums) - 1):
        smallest = i                                              #@ start
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[smallest]:                          #@ smaller
                smallest = j                                      #@ smaller
        nums[i], nums[smallest] = nums[smallest], nums[i]         #@ swap
    return nums                                                   #@ end
`,
        js: `
function sortNumbers(nums) {
  for (let i = 0; i < nums.length - 1; i++) {
    let smallest = i;                                             //@ start
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] < nums[smallest]) smallest = j;                 //@ smaller
    }
    [nums[i], nums[smallest]] = [nums[smallest], nums[i]];        //@ swap
  }
  return nums;                                                    //@ end
}
`,
        java: `
class Solution {
  static int[] sortNumbers(int[] nums) {
    for (int i = 0; i < nums.length - 1; i++) {
      int smallest = i;                                           //@ start
      for (int j = i + 1; j < nums.length; j++) {
        if (nums[j] < nums[smallest]) smallest = j;               //@ smaller
      }
      int old = nums[i];                                          //@ swap
      nums[i] = nums[smallest];                                   //@ swap
      nums[smallest] = old;                                       //@ swap
    }
    return nums;                                                  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> sortNumbers(vector<int> nums) {
  int n = nums.size();
  for (int i = 0; i < n - 1; i++) {
    int smallest = i;                                             //@ start
    for (int j = i + 1; j < n; j++) {
      if (nums[j] < nums[smallest]) smallest = j;                 //@ smaller
    }
    swap(nums[i], nums[smallest]);                                //@ swap
  }
  return nums;                                                    //@ end
}
`,
      },
    },
    {
      id: 'insert-into-the-front',
      name: 'Insert each number into the sorted front',
      time: 'O(n²)', space: 'O(1)',
      cost: 'At worst each number passes all before it. In a nearly sorted list hardly any number moves, and then it takes only about n steps.',
      idea: [
        'The first number alone is a sorted front. Take the next one out of the list, so that its place is free. Every larger number in the front moves one place to the right, and the free place moves left.',
        'When a number comes that is not larger, or the beginning is reached, put the number into the free place. The front is one longer. This is insertion sort, the way many people sort playing cards.',
      ],
      right: 'The front is sorted before each round. All numbers that moved right are larger than the new one, and the one left of the free place is not. So with the new number in the gap the front is sorted again. After the last round the front is the whole list.',
      use: 'The best of the three for short or nearly sorted lists. Library sorts use it for small pieces.',
      views: { nums: { type: 'row', label: 'nums', bars: true } },
      *steps({ nums }) {
        const n = nums.length
        for (let i = 1; i < n; i++) {
          const x = nums[i], cells = [...nums]
          let place = i
          cells[i] = null
          const draw = (at, say, tone) => ({ at, say, vars: { i, x, place }, nums: { cells, at: { place }, tone: { kept: range(0, i + 1).filter((q) => q !== place && cells[q] !== null), ...tone } } })
          yield draw('take', `${i === 1 ? `${nums[0]} alone is a sorted front.` : `The first ${i} numbers are sorted.`} Take out ${x}, so that place ${i} is free.`)
          while (place > 0 && cells[place - 1] > x) {
            cells[place] = cells[place - 1]; cells[place - 1] = null; place--
            yield draw('move', `${cells[place + 1]} is larger than ${x}, so it moves one place to the right.`, { now: [place + 1] })
          }
          cells[place] = x
          yield draw('put', place === i ? `${cells[place - 1]} is not larger than ${x}. ${x} goes back to where it was.` : place ? `${cells[place - 1]} is not larger than ${x}, so the gap is in the right place. Put ${x} there.` : `The beginning is reached. ${x} is smaller than the whole front and goes to place 0.`, { good: [place] })
          cells.forEach((y, q) => { nums[q] = y })
        }
        yield { at: 'end', say: n > 1 ? 'The sorted front covers the whole list.' : 'With fewer than two numbers there is nothing to insert.', vars: { n }, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
def sort_numbers(nums):
    for i in range(1, len(nums)):
        x, place = nums[i], i                                     #@ take
        while place > 0 and nums[place - 1] > x:                  #@ move
            nums[place] = nums[place - 1]                         #@ move
            place -= 1                                            #@ move
        nums[place] = x                                           #@ put
    return nums                                                   #@ end
`,
        js: `
function sortNumbers(nums) {
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];                                            //@ take
    let place = i;                                                //@ take
    while (place > 0 && nums[place - 1] > x) {                    //@ move
      nums[place] = nums[place - 1];                              //@ move
      place--;                                                    //@ move
    }
    nums[place] = x;                                              //@ put
  }
  return nums;                                                    //@ end
}
`,
        java: `
class Solution {
  static int[] sortNumbers(int[] nums) {
    for (int i = 1; i < nums.length; i++) {
      int x = nums[i];                                            //@ take
      int place = i;                                              //@ take
      while (place > 0 && nums[place - 1] > x) {                  //@ move
        nums[place] = nums[place - 1];                            //@ move
        place--;                                                  //@ move
      }
      nums[place] = x;                                            //@ put
    }
    return nums;                                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortNumbers(vector<int> nums) {
  for (int i = 1; i < (int)nums.size(); i++) {
    int x = nums[i];                                              //@ take
    int place = i;                                                //@ take
    while (place > 0 && nums[place - 1] > x) {                    //@ move
      nums[place] = nums[place - 1];                              //@ move
      place--;                                                    //@ move
    }
    nums[place] = x;                                              //@ put
  }
  return nums;                                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks through the list only once',
      js: `
function sortNumbers(nums) {
  for (let i = 0; i + 1 < nums.length; i++) {
    if (nums[i] > nums[i + 1]) [nums[i], nums[i + 1]] = [nums[i + 1], nums[i]];
  }
  return nums;
}
`,
    },
    {
      name: 'Overwrites the front instead of swapping',
      js: `
function sortNumbers(nums) {
  for (let i = 0; i < nums.length; i++) {
    let smallest = i;
    for (let j = i + 1; j < nums.length; j++) if (nums[j] < nums[smallest]) smallest = j;
    nums[i] = nums[smallest];
  }
  return nums;
}
`,
    },
    {
      name: 'Swaps equal neighbours too and never ends',
      js: `
function sortNumbers(nums) {
  let swapped = true;
  while (swapped) {
    swapped = false;
    for (let i = 0; i + 1 < nums.length; i++) {
      if (nums[i] >= nums[i + 1]) { [nums[i], nums[i + 1]] = [nums[i + 1], nums[i]]; swapped = true; }
    }
  }
  return nums;
}
`,
    },
    {
      name: 'Stops the search before it reaches place 0',
      js: `
function sortNumbers(nums) {
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    let place = i;
    while (place > 1 && nums[place - 1] > x) { nums[place] = nums[place - 1]; place--; }
    nums[place] = x;
  }
  return nums;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one round', text: 'One round of swapping neighbours only brings the largest number to the end. A small number at the far right moves one single place per round.', wrong: 'Walks through the list only once', shows: { nums: [3, 2, 1] } },
    { title: 'Swapping equal neighbours', text: 'With `>=` two equal numbers are swapped again and again. A loop that goes through the whole list until nothing was swapped then never ends. The first solution still ends, because its rounds get shorter, but it can make some of them for nothing. Swap only when the left one is larger.', wrong: 'Swaps equal neighbours too and never ends', shows: { nums: [4, 4] } },
    { title: 'Overwriting a number', text: 'Writing the smallest number to the front without saving the one that stood there loses it. A swap needs a third place to keep one of the two.', wrong: 'Overwrites the front instead of swapping', shows: { nums: [2, 1] } },
    { title: 'Not going all the way to the front', text: 'When inserting, the condition `place > 1` looks harmless, but then nothing can ever get to place 0. The check has to be `place > 0`, and it must come before `nums[place - 1]` is read.', wrong: 'Stops the search before it reaches place 0', shows: { nums: [2, 1] } },
  ],
  questions: [
    { q: 'Which of the three is the best?', a: 'Insertion sort in most cases. It stops early for each number that is nearly in place, and it keeps the order of equal entries. Selection sort makes the fewest swaps. Bubble sort has no point in its favour besides being easy to explain.' },
    { q: 'Why are all three O(n²)?', a: 'Each of them brings one number into place per round, and a round can look at all the others. Ten times as many numbers mean ten times as many rounds that are ten times as long.' },
    { q: 'From what size on are they too slow?', a: 'Up to a few thousand numbers nobody notices. A list of 100,000 already takes seconds up to minutes, depending on the language. Then use merge sort, quicksort or the sort of your language.' },
    { q: 'What does it mean to sort in place?', a: 'The numbers are moved around within the list they are in. Apart from one or two extra variables no further memory is used, however long the list is.' },
    { q: 'How do I sort from large to small?', a: 'Turn the comparison around: `<` instead of `>` when swapping neighbours or inserting, and look for the largest instead of the smallest number when selecting.' },
  ],
}
