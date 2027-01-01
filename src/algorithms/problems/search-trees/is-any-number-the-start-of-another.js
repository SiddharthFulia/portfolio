const list = (digits) => [...digits].join(', ').replace(/, (?=[^,]*$)/, ' and ')
// How many digits two numbers have in common at the beginning
const common = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i }
// What to say about two numbers next to each other
const differ = (a, b) => { const n = common(a, b); return n ? `both begin with ${a.slice(0, n)}, then comes ${a[n]} in one and ${b[n]} in the other.` : `the first digits are ${a[0]} and ${b[0]}, so they differ at once.` }

export default {
  rank: 284,
  title: 'Is any number the beginning of another',
  known: ['prefix-free code', 'trie'],
  also: ['phone list', 'prefix code check', 'no string is a prefix of another'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['trie', 'sorting', 'string matching'],
  topics: ['tries', 'sorting'],
  about: 'A telephone connects as soon as the digits make up a whole number. Check that every number of a list can still be reached.',

  task: [
    'In an old telephone system a call goes through as soon as the digits dialled so far are a complete number. If 52 is in the list, nobody can ever reach 523: after the second digit the 52 rings.',
    'You get the `numbers` as texts of digits, all of them different. Return true if every number can be reached, so that none of them is the beginning of another one. Return false if there is at least one such pair.',
  ],
  call: {
    name: 'allReachable',
    takes: { numbers: { type: 'string[]', label: 'Telephone numbers', least: 1, upTo: 10000, most: 6 } },
    gives: 'bool',
    valid({ numbers }) {
      const odd = numbers.find((x) => !/^[0-9]{1,10}$/.test(x))
      if (odd !== undefined) return `“${odd}” is not allowed. Take 1 to 10 digits.`
      const seen = new Set(), twice = numbers.find((x) => seen.size === seen.add(x).size)
      return twice === undefined ? undefined : `${twice} is there twice. Every number may occur only once.`
    },
  },
  examples: [
    { in: { numbers: ['408', '39', '52', '4071', '523'] }, out: false, why: '523 begins with 52. Whoever dials 523 is connected to 52 after two digits.' },
    { in: { numbers: ['7', '15', '187', '207', '14'] }, out: true, why: 'The 7 stands at the end of 187 and of 207, but not at the beginning. That does no harm.' },
    { in: { numbers: ['6301', '88', '63'] }, out: false, why: 'The longer number stands first in the list here. The order does not matter: 6301 cannot be reached.' },
  ],
  limits: [
    { is: '1 to 10,000 numbers', so: 'There are up to 50 million pairs, and most of them have nothing to do with each other.' },
    { is: '1 to 10 digits each', so: 'All numbers together have at most 100,000 digits. More need not be read.', met: ({ numbers }) => numbers.some((x) => x.length === 10) },
  ],
  hints: [
    'How do you find out whether one number is the beginning of another? And does it matter which of the two you take first?',
    'Think of a telephone book sorted by digits from left to right, not by size. Where do all numbers stand that begin with 52?',
    'Or dial all numbers in one drawing: numbers with the same first digits share a path. What do you see in it when one number is the beginning of another?',
  ],
  asks: {
    views: { numbers: { type: 'row', label: 'numbers', index: false }, dialled: { type: 'row', label: 'digits dialled', index: false } },
    *steps({ numbers }) {
      const draw = (say, tone, dialled = '', marks = {}) => ({ say, numbers: { cells: numbers, tone }, dialled: { cells: dialled, tone: marks } })
      yield draw('Five telephone numbers. A call goes through as soon as the digits are one of them.', {})
      yield draw('You dial 4, 0, 8. After 4 and after 40 nothing happens, because these are no numbers. 408 can be reached.', { good: [0] }, '408', { good: [0, 1, 2] })
      yield draw('4071 begins with the same two digits. That does no harm, since neither is the beginning of the other.', { good: [0, 3] }, '4071', { pair: [0, 1] })
      yield draw('Now you want 523. After 5 and 2 the 52 rings already. The 3 comes too late.', { bad: [4], now: [2] }, '523', { good: [0, 1], bad: [2] })
      yield draw('52 is the beginning of 523. One such pair is enough: the answer is false.', { bad: [4, 2] }, '', {})
    },
  },
  cases: [
    { name: 'A single number', in: { numbers: ['112'] } },
    { name: 'All ten digits alone', in: { numbers: ['3', '1', '4', '0', '5', '9', '2', '6', '8', '7'] } },
    { name: 'One digit too many', in: { numbers: ['5', '6', '55'] } },
    { name: 'Same length can never clash', in: { numbers: ['2210', '2201', '2120', '2012'] } },
    { name: 'The long one first', in: { numbers: ['90125', '4', '901'] } },
    { name: 'Other numbers in between', in: { numbers: ['12', '30', '121', '41', '1300', '2'] } },
    { name: 'Between the two stands another one', in: { numbers: ['3', '4', '31', '30'] } },
    { name: 'Zeros at the beginning', in: { numbers: ['00', '0', '1'] } },
    { name: 'In the middle, not at the beginning', in: { numbers: ['81', '4817', '981', '08'] } },
    { name: 'The end is the same', in: { numbers: ['45', '345', '2345', '12345'] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    const all = new Set(), small = n === undefined, count = n ?? r.int(2, 6)
    while (all.size < count) all.add(small ? r.word(r.int(1, 4), '0123456789'.slice(0, 7)) : r.word(10, '0123456789'))
    const numbers = [...all]
    // Now and then one number becomes the beginning of another one
    if (r.chance(small ? 0.25 : 0.5) && count > 1) { const cut = numbers[0].slice(0, r.int(1, numbers[0].length)); if (!all.has(cut)) numbers[1] = cut }
    return { numbers: r.shuffle(numbers) }
  },
  worst: (n) => ({ numbers: Array.from({ length: n }, (_, i) => `77777${String((i * 7919) % 100000).padStart(5, '0')}`) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n² · k)', space: 'O(1)',
      growth: false,
      cost: 'n numbers make n · (n - 1) / 2 pairs, and comparing two of them takes at most k steps, one for each digit. Nothing is stored.',
      idea: [
        'Take each number with each one behind it in the list. If one of the two begins with the other, the answer is false.',
        'Look in both directions, because either of the two may be the shorter one. If no pair clashes, the answer is true.',
      ],
      right: 'If a number is the beginning of another one, these two are one of the pairs, and it is found. If all pairs are fine, there is nothing left that could clash.',
      use: 'For a few hundred numbers. It needs no preparation and leaves the list as it is.',
      views: { numbers: { type: 'row', label: 'numbers' } },
      *steps({ numbers }) {
        const draw = (at, say, tone, marks = {}) => ({ at, say, numbers: { cells: numbers, tone, at: marks } })
        yield draw('take', `Is one of these ${numbers.length === 1 ? 'numbers' : `${numbers.length} numbers`} the beginning of another? Compare each with all that stand behind it.`, {})
        for (let i = 0; i < numbers.length; i++) {
          for (let j = i + 1; j < numbers.length; j++) {
            const [a, b] = [numbers[i], numbers[j]], [short, long] = a.length < b.length ? [a, b] : [b, a]
            if (long.startsWith(short)) {
              yield draw('clash', `${a} and ${b}: ${long} begins with ${short}. So ${long} can never be reached. Return false, other pairs need no look.`, { bad: [i, j] }, { i, j })
              return false
            }
            yield draw('compare', `${a} and ${b}: ${differ(a, b)} This pair is fine.`, { now: [i, j] }, { i, j })
          }
        }
        yield draw('fine', 'All pairs were compared, and none of them clashes. Every number can be reached: return true.', { good: numbers.map((_, i) => i) })
        return true
      },
      code: {
        python: `
def all_reachable(numbers):
    for i in range(len(numbers)):                        #@ take
        for j in range(i + 1, len(numbers)):
            a, b = numbers[i], numbers[j]                #@ compare
            if a.startswith(b) or b.startswith(a):       #@ compare
                return False                             #@ clash
    return True                                          #@ fine
`,
        js: `
function allReachable(numbers) {
  for (let i = 0; i < numbers.length; i++) {             //@ take
    for (let j = i + 1; j < numbers.length; j++) {
      const a = numbers[i], b = numbers[j];              //@ compare
      if (a.startsWith(b) || b.startsWith(a)) {          //@ compare
        return false;                                    //@ clash
      }
    }
  }
  return true;                                           //@ fine
}
`,
        java: `
class Solution {
  static boolean allReachable(String[] numbers) {
    for (int i = 0; i < numbers.length; i++) {           //@ take
      for (int j = i + 1; j < numbers.length; j++) {
        String a = numbers[i], b = numbers[j];           //@ compare
        if (a.startsWith(b) || b.startsWith(a)) {        //@ compare
          return false;                                  //@ clash
        }
      }
    }
    return true;                                         //@ fine
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool allReachable(vector<string>& numbers) {
  for (size_t i = 0; i < numbers.size(); i++) {          //@ take
    for (size_t j = i + 1; j < numbers.size(); j++) {
      const string &a = numbers[i], &b = numbers[j];     //@ compare
      size_t both = min(a.size(), b.size());
      if (a.compare(0, both, b, 0, both) == 0) {         //@ compare
        return false;                                    //@ clash
      }
    }
  }
  return true;                                           //@ fine
}
`,
      },
    },
    {
      id: 'sort-and-compare-neighbours',
      name: 'Sort as texts, compare only neighbours',
      time: 'O(n · k log n)', space: 'O(n)',
      growth: false,
      cost: 'Sorting n numbers takes about n · log₂ n comparisons with up to k digits each. After that only n - 1 pairs are left. The sorted copy needs room for n entries.',
      idea: [
        'Sort the numbers like words in a dictionary, digit by digit from the left: 4071 comes before 408, because 7 is smaller than 8. How large they are as numbers does not matter.',
        'In this order all numbers that begin with 52 stand together, right behind the 52 itself. So a clash always shows between two neighbours, and it is enough to compare each number with the next one.',
      ],
      right: 'Suppose 52 is the beginning of 523, and something else stands between them in the sorted list. It comes after 52 and before 523, so it has to begin with 52 as well: a text that differs from 52 in the first two digits stands before both or behind both. So the direct neighbour of 52 begins with it in any case, and the clash is seen there.',
      use: 'The shortest solution with a good running time. Use it whenever the numbers may be sorted or copied.',
      views: { sorted: { type: 'row', label: 'numbers' } },
      *steps({ numbers }) {
        const draw = (at, say, cells, tone = {}, marks = {}) => ({ at, say, sorted: { cells, tone, at: marks } })
        yield draw('sort', 'Is a number the beginning of another? Not every pair has to be compared, if numbers with the same beginning stand together.', numbers)
        const sorted = [...numbers].sort(), odd = sorted.findIndex((x, i) => i && sorted[i - 1].length > x.length)
        yield draw('sort', odd < 0 ? 'So sort them as texts, digit by digit from the left.' : `So sort them as texts, digit by digit from the left. ${sorted[odd - 1]} comes before ${sorted[odd]}, although it has more digits.`, sorted, odd < 0 ? {} : { pair: [odd - 1, odd] })
        for (let i = 1; i < sorted.length; i++) {
          const [a, b] = [sorted[i - 1], sorted[i]], kept = sorted.slice(0, i - 1).map((_, j) => j)
          if (b.startsWith(a)) {
            yield draw('clash', `${b} begins with ${a}, its left neighbour. Whoever dials ${b} is connected to ${a}. Return false.`, sorted, { kept, bad: [i - 1, i] }, { i })
            return false
          }
          yield draw('compare', `${a} and ${b}: ${differ(a, b)} So nothing behind ${b} begins with ${a} either, and ${a} is done.`, sorted, { kept, now: [i - 1, i] }, { i })
        }
        yield draw('fine', `${sorted.length > 1 ? 'No number is the beginning of its neighbour, so none is the beginning of any other' : 'A single number cannot clash with any other'}. Return true.`, sorted, { good: sorted.map((_, i) => i) })
        return true
      },
      code: {
        python: `
def all_reachable(numbers):
    in_order = sorted(numbers)                           #@ sort
    for i in range(1, len(in_order)):
        if in_order[i].startswith(in_order[i - 1]):      #@ compare
            return False                                 #@ clash
    return True                                          #@ fine
`,
        js: `
function allReachable(numbers) {
  const sorted = [...numbers].sort();                    //@ sort
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].startsWith(sorted[i - 1])) {           //@ compare
      return false;                                      //@ clash
    }
  }
  return true;                                           //@ fine
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allReachable(String[] numbers) {
    String[] sorted = numbers.clone();
    Arrays.sort(sorted);                                 //@ sort
    for (int i = 1; i < sorted.length; i++) {
      if (sorted[i].startsWith(sorted[i - 1])) {         //@ compare
        return false;                                    //@ clash
      }
    }
    return true;                                         //@ fine
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool allReachable(vector<string>& numbers) {
  vector<string> sorted = numbers;
  sort(sorted.begin(), sorted.end());                    //@ sort
  for (size_t i = 1; i < sorted.size(); i++) {
    const string &a = sorted[i - 1], &b = sorted[i];
    if (b.compare(0, a.size(), a) == 0) {                //@ compare
      return false;                                      //@ clash
    }
  }
  return true;                                           //@ fine
}
`,
      },
    },
    {
      id: 'tree-of-digits',
      name: 'A tree of digits with marks',
      time: 'O(n · k)', space: 'O(n · k)',
      growth: false,
      cost: 'Each digit of each number is one step down, and there are n numbers with at most k digits. In the worst case each digit needs a node of its own.',
      idea: [
        'Put the numbers one after the other into a tree of digits, a trie. Each step down is one digit, numbers with the same beginning share their path, and the last node of a number gets a mark.',
        'There are two ways to clash with an earlier number. If you come to a mark on the way down, the earlier number is the beginning of this one.',
        'If the number is over and no new node was needed, its whole path was there already. Then it is the beginning of an earlier number.',
      ],
      right: 'The path from the root to a node spells the digits so far. An earlier number is a beginning of the new one exactly when its mark lies on the new path. The other way round, the new number is a beginning of an earlier one exactly when its path lies inside of an earlier path, and then no node is new. Both are checked for each number, so no pair is missed, whichever of the two comes first.',
      use: 'When the numbers come in one after the other and each has to be checked at once. The tree also finds out which number is in the way.',
      views: { tree: { type: 'tree', label: 'numbers as a tree of digits' }, number: { type: 'row', label: 'number' } },
      *steps({ numbers }) {
        const cells = [''], kids = [[]], ends = new Set()
        const find = (node, digit) => kids[node].find((j) => cells[j] === digit)
        const draw = (at, say, tone, number = '', read, marks = {}) => ({
          at, say,
          tree: { cells, kids: kids.map((k) => [...k, null, null]), notes: Object.fromEntries([...ends].map((i) => [i, 'end'])), tone: { kept: [...ends], ...tone } },
          number: { cells: number, at: read === undefined ? {} : { read }, tone: marks },
        })
        yield draw('begin', 'Is a number the beginning of another? Draw the paths of all numbers into one tree, digit by digit. At first it has only the root.', { now: [0] })
        for (const number of numbers) {
          const path = []
          let node = 0, i = 0
          for (; i < number.length; i++) {
            const next = find(node, number[i]), here = [...number].slice(0, i + 1).map((_, j) => j), start = i ? '' : `${number}: `
            if (next === undefined) break
            node = next
            path.push(node)
            if (ends.has(node)) {
              yield draw(['go', 'mark'], `${start}The ${number[i]} is there already, and it has a mark. So ${number.slice(0, i + 1)} is a whole number, and it rings before ${number} is dialled. Return false.`, { now: path, bad: [node] }, number, i, { good: here, bad: [i] })
              return false
            }
            yield draw('go', `${start}The ${number[i]} is there already, without a mark. So no number ends at ${number.slice(0, i + 1)}. Go down to it.`, { now: path }, number, i, { good: here })
          }
          if (i === number.length) {
            yield draw('inside', `${number} is over, and no new node was needed. Its path is part of a longer number, so ${number} is the beginning of that one. Return false.`, { bad: path }, number, undefined, { bad: path.map((_, j) => j) })
            return false
          }
          const news = number.slice(i), fresh = []
          for (const digit of news) { const next = cells.length; cells.push(digit); kids.push([]); kids[node].push(next); node = next; fresh.push(next) }
          ends.add(node)
          yield draw(['add', 'end'], `${i ? '' : `${number}: `}${i ? `${list(news)} ${news.length === 1 ? 'is' : 'are'} new below the ${number[i - 1]}` : `${news.length === 1 ? `the ${news} is` : `${list(news)} are`} new, from the root down`}. The last digit gets a mark, because ${number} ends here.`, { now: path, good: fresh }, number, undefined, { good: [...number].map((_, j) => j) })
        }
        yield draw('fine', 'All numbers are in the tree. No path led over a mark, and none ended inside of another. Return true.', { good: [...ends] })
        return true
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.end = False


def all_reachable(numbers):
    root = Node()                          #@ begin
    for number in numbers:
        node = root
        fresh = False
        for digit in number:
            if digit not in node.next:
                node.next[digit] = Node()  #@ add
                fresh = True               #@ add
            node = node.next[digit]        #@ go
            if node.end:
                return False               #@ mark
        if not fresh:
            return False                   #@ inside
        node.end = True                    #@ end
    return True                            #@ fine
`,
        js: `
const newNode = () => ({ next: new Map(), end: false });

function allReachable(numbers) {
  const root = newNode();                  //@ begin
  for (const number of numbers) {
    let node = root, fresh = false;
    for (const digit of number) {
      if (!node.next.has(digit)) {
        node.next.set(digit, newNode());   //@ add
        fresh = true;                      //@ add
      }
      node = node.next.get(digit);         //@ go
      if (node.end) return false;          //@ mark
    }
    if (!fresh) return false;              //@ inside
    node.end = true;                       //@ end
  }
  return true;                             //@ fine
}
`,
        java: `
class Solution {
  static class Node {
    Node[] next = new Node[10];
    boolean end;
  }

  static boolean allReachable(String[] numbers) {
    Node root = new Node();                //@ begin
    for (String number : numbers) {
      Node node = root;
      boolean fresh = false;
      for (char c : number.toCharArray()) {
        int digit = c - '0';
        if (node.next[digit] == null) {
          node.next[digit] = new Node();   //@ add
          fresh = true;                    //@ add
        }
        node = node.next[digit];           //@ go
        if (node.end) return false;        //@ mark
      }
      if (!fresh) return false;            //@ inside
      node.end = true;                     //@ end
    }
    return true;                           //@ fine
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* next[10] = {};
  bool end = false;
};

bool allReachable(vector<string>& numbers) {
  Node root;                               //@ begin
  for (const string& number : numbers) {
    Node* node = &root;
    bool fresh = false;
    for (char c : number) {
      Node*& child = node->next[c - '0'];
      if (!child) {
        child = new Node();                //@ add
        fresh = true;                      //@ add
      }
      node = child;                        //@ go
      if (node->end) return false;         //@ mark
    }
    if (!fresh) return false;              //@ inside
    node->end = true;                      //@ end
  }
  return true;                             //@ fine
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only neighbours of the list as it comes, without sorting',
      js: `
function allReachable(numbers) {
  for (let i = 1; i < numbers.length; i++) {
    const a = numbers[i - 1], b = numbers[i];
    if (a.startsWith(b) || b.startsWith(a)) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Sorts by size instead of digit by digit',
      js: `
function allReachable(numbers) {
  const sorted = [...numbers].sort((a, b) => Number(a) - Number(b));
  for (let i = 1; i < sorted.length; i++) if (sorted[i].startsWith(sorted[i - 1])) return false;
  return true;
}
`,
    },
    {
      name: 'Also objects when a number stands inside of another one',
      js: `
function allReachable(numbers) {
  return !numbers.some((a, i) => numbers.some((b, j) => i !== j && b.includes(a)));
}
`,
    },
    {
      name: 'Notices a short number only if it came before the long one',
      js: `
function allReachable(numbers) {
  const known = new Set();
  for (const number of numbers) {
    for (let end = 1; end < number.length; end++) if (known.has(number.slice(0, end))) return false;
    known.add(number);
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting by size', text: 'As numbers, 52 and 523 can have many others between them, 60 for example. Sort them as texts. In Python and JavaScript that is what happens with texts anyway, as long as nobody turns them into numbers.', wrong: 'Sorts by size instead of digit by digit', shows: { numbers: ['5', '6', '51'] } },
    { title: 'Looking in one direction only', text: 'The short number may come before or after the long one. A tree of digits needs both checks: for a mark on the way, and for a path without a new node.', wrong: 'Notices a short number only if it came before the long one', shows: { numbers: ['12', '1'] } },
    { title: 'Searching inside of the number', text: '23 stands in 123, but whoever dials 1 first never gets into the way of 23. Only the beginning counts.', wrong: 'Also objects when a number stands inside of another one', shows: { numbers: ['23', '123'] } },
    { title: 'Comparing neighbours without sorting', text: 'Only in the sorted list is it certain that a clash shows between neighbours. In the list as it comes the two may stand far apart.', wrong: 'Compares only neighbours of the list as it comes, without sorting', shows: { numbers: ['1', '2', '10'] } },
    { title: 'Turning the texts into numbers', text: '007 and 7 would become the same, and a zero at the beginning gets lost. Telephone numbers are texts, although they consist of digits.' },
  ],
  questions: [
    { q: 'Where else does this matter?', a: 'In every code whose words have different lengths and follow each other without a gap. If none is the beginning of another, the reader always knows where one ends. Huffman codes for packing files are made in this way.' },
    { q: 'Do real telephone numbers work like this?', a: 'Country codes do: no country code is the beginning of another one. So an exchange knows after one, two or three digits where the call has to go.' },
    { q: 'How do I find all clashing pairs, not just whether there is one?', a: 'Sort the list and keep a pile of beginnings. For each number take off the top all that are not a beginning of it. What is left clashes with it. Then put the number on top.' },
    { q: 'Which way is faster in practice, sorting or the tree?', a: 'Mostly sorting. It compares short texts that lie close together, while the tree makes a node for nearly every digit. The tree pays off when numbers keep coming and each one needs an answer at once.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'replace-words-by-their-stem', 'count-words-with-a-given-beginning'],
}
