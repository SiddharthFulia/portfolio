const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const NUMBER = ['', 'one', 'two', 'three', 'four']
const keyOf = (plate, length) => plate.repeat(length).slice(0, length)

export default {
  rank: 227,
  title: 'Join numbers to the largest one',
  also: ['largest number by concatenation', 'largest number', 'arrange numbers to form the biggest number'],
  level: 'medium',
  tags: ['sorting', 'greedy'],
  topics: ['sorting', 'greedy-knapsack'],
  about: 'Lay the numbers of a list side by side so that they read as the largest possible number.',

  task: [
    'On a table lie old number plates, each with a whole number on it. All of them are laid in one row, so that their digits read as one long number. A plate cannot be cut or turned upside down, only its place in the row is free.',
    'You get the numbers as the list `nums`. Return the largest number that can be laid, as text, because it can be far too long for a number type. If all plates show 0, return `"0"` and not a row of zeros.',
  ],
  call: {
    name: 'largestRow',
    takes: { nums: { type: 'int[]', label: 'Numbers on the plates', min: 0, max: 999999999, least: 1, upTo: 100, most: 5 } },
    gives: 'string',
  },
  examples: [
    { in: { nums: [5, 59, 52, 9] }, out: '959552', why: '9, 59, 5, 52 in this order. 5 stands before 52, because 552 is more than 525.' },
    { in: { nums: [121, 12] }, out: '12121', why: '12 before 121 gives 12121, the other way around it is only 12112.' },
    { in: { nums: [0, 0] }, out: '0', why: 'Both plates show 0. The number is 0, written with one digit.' },
  ],
  limits: [
    { is: '1 to 100 numbers', so: '100 plates can be laid in more orders than there are atoms in the universe. Trying them ends at about ten.' },
    { is: 'Each number between 0 and 999,999,999', so: 'The row can have 900 digits. Nine plates are already too long for 64 bits, so join them as text.' },
  ],
  hints: [
    'With only two plates it is easy: lay them both ways and look which number is larger. What does that say about two neighbours in a long row?',
    'Exchanging two neighbours leaves everything before and behind them as it is. So in the best row no two neighbours may be the wrong way round.',
    'That is a rule for comparing two plates, and a sort needs nothing else. Look at a row of zeros on its own.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'plates' } },
    *steps({ nums }) {
      const draw = (cells, say, tone = {}, vars = {}) => ({ say, vars, row: { cells, tone } })
      yield draw(nums, 'Four plates with the numbers 5, 59, 52 and 9. In this order they read 559529.')
      yield draw([59, 52, 9, 5], 'The largest number first is not the best: 595295. The 9 belongs to the front.', { bad: [0, 1, 2, 3] })
      yield draw([9, 59, 52, 5], 'As in a dictionary, but backwards, comes close: 959525. Still not the largest.', { bad: [2, 3] })
      yield draw([9, 59, 5, 52], 'With 5 before 52 it is 959552. No other order gives more.', { good: [0, 1, 2, 3] })
      yield draw([9, 59, 5, 52], 'Asked for is this number as one piece of text, without gaps.', { good: [0, 1, 2, 3] }, { answer: '959552' })
    },
  },
  cases: [
    { name: 'One plate', in: { nums: [70] } },
    { name: 'A single zero', in: { nums: [0] } },
    { name: 'Five zeros', in: { nums: [0, 0, 0, 0, 0] } },
    { name: 'Zeros beside other numbers', in: { nums: [0, 20, 0, 3] } },
    { name: 'The same digit, once, twice, three times', in: { nums: [77, 7, 777, 7] } },
    { name: 'One number begins the other', in: { nums: [83, 8, 838, 830] } },
    { name: 'Alike for a long time', in: { nums: [1211, 121, 12, 1] } },
    { name: 'Repeated, they differ at place 8 only', in: { nums: [11121, 1112] } },
    { name: 'Repeated once, then different', in: { nums: [828, 82, 8] } },
    { name: 'The longest numbers', in: { nums: [999999998, 999999999, 99999, 100000000] } },
  ],
  large: [100],
  random(r, n) {
    if (n === undefined) return { nums: r.chance(0.08) ? r.list(r.int(2, 5), () => 0) : r.list(r.int(1, 5), () => r.int(0, r.pick([3, 30, 130, 999]))) }
    return { nums: r.list(n, () => r.int(0, 10 ** r.int(1, 9) - 1)) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => Number('312312312'.slice(0, 1 + (i % 9)))) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Lay every order and keep the best',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'The number of orders is 24 for four plates, 3,628,800 for ten and 1,307,674,368,000 for fifteen. Each one is joined and compared.',
      idea: [
        'Choose a plate for the first place, then one of the rest for the second, and so on until no plate is left. Read the row, and keep it if it is more than the best one so far.',
        'All rows have the same number of digits. So comparing them as text gives the same winner as comparing them as numbers.',
      ],
      right: 'Every order is laid once, also the best one. When it is read, nothing kept so far can be larger, and nothing that comes later can push it out, because only a larger row does.',
      use: 'For up to about nine plates, and to check a faster rule against it.',
      views: { row: { type: 'row', label: 'row on the table' }, best: { type: 'row', label: 'best row so far' } },
      *steps({ nums }) {
        const used = nums.map(() => false), row = []
        let best = '', kept = [], laid = 0
        yield { at: 'begin', say: nums.length === 1 ? 'One plate can be laid in one way only.' : `Looked for: the order that reads as the largest number. Try them all: ${nums.length} plates can lie first, ${nums.length === 2 ? 'the other one second' : `${nums.length - 1} second, and so on`}.`, vars: { best }, row: { cells: nums }, best: { cells: [] } }
        function* lay() {
          if (row.length === nums.length) {
            const text = row.join(''), more = text > best, first = !best
            laid++
            if (more) { best = text; kept = [...row] }
            yield { at: more ? ['read', 'better'] : 'read', say: first ? `The first row reads ${text}. It is the best one so far.` : more ? `${text} is more than all before. Keep it.` : `${text} is not more than ${best}.`, vars: { row: text, best }, row: { cells: row, tone: more ? { good: range(0, row.length) } : { gone: range(0, row.length) } }, best: { cells: kept, tone: { good: range(0, kept.length) } } }
            return
          }
          for (let i = 0; i < nums.length; i++) {
            if (used[i]) continue
            used[i] = true; row.push(nums[i])
            yield* lay()
            used[i] = false; row.pop()
          }
        }
        yield* lay()
        const answer = /^0+$/.test(best) ? '0' : best
        yield { at: 'end', say: answer !== best ? `The best row is ${best}. That is the number 0, so one zero is left.` : `${laid === 1 ? 'The only order was' : `All ${laid} orders were`} read. The largest number is ${best}.`, vars: { best: answer }, row: { cells: kept, tone: { good: range(0, kept.length) } } }
        return answer
      },
      code: {
        python: `
from itertools import permutations

def largest_row(nums):
    best = ""                                    #@ begin
    for order in permutations(nums):
        row = "".join(map(str, order))           #@ read
        best = max(best, row)                    #@ better
    return "0" if best[0] == "0" else best       #@ end
`,
        js: `
function largestRow(nums) {
  const used = nums.map(() => false), row = [];
  let best = '';                                 //@ begin

  function lay() {
    if (row.length === nums.length) {
      const text = row.join('');                 //@ read
      if (text > best) best = text;              //@ better
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      row.push(nums[i]);
      lay();
      row.pop();
      used[i] = false;
    }
  }

  lay();
  return best[0] === '0' ? '0' : best;           //@ end
}
`,
        java: `
class Solution {
  static String best;

  static String largestRow(int[] nums) {
    best = "";                                   //@ begin
    lay(nums, new boolean[nums.length], 0, "");
    return best.charAt(0) == '0' ? "0" : best;   //@ end
  }

  static void lay(int[] nums, boolean[] used, int count, String row) {
    if (count == nums.length) {                  //@ read
      if (row.compareTo(best) > 0) best = row;   //@ better
      return;
    }
    for (int i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      lay(nums, used, count + 1, row + nums[i]);
      used[i] = false;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string largestRow(vector<int> nums) {
  string best;                                   //@ begin
  sort(nums.begin(), nums.end());
  do {
    string row;
    for (int x : nums) row += to_string(x);      //@ read
    best = max(best, row);                       //@ better
  } while (next_permutation(nums.begin(), nums.end()));
  return best[0] == '0' ? "0" : best;            //@ end
}
`,
      },
    },
    {
      id: 'compare-both-ways',
      name: 'Sort by laying two plates both ways',
      time: 'O(n log n · k)', space: 'O(n · k)',
      cost: 'k is the number of digits of a plate, up to 9. A sort of 100 plates makes about 600 comparisons, and each one joins and compares two texts of up to 18 letters.',
      growth: false,
      idea: [
        'Forget which number is larger. For two plates `a` and `b` there are two rows: `a` before `b`, or `b` before `a`. Both have the same length. The plate that is in front in the larger of the two goes first.',
        'Give this rule to a sort. In the end join the sorted plates. If a 0 is in front, all plates are 0, and the answer is a single `"0"`.',
      ],
      right: 'If two neighbours in a row are the wrong way round by this rule, exchanging them makes the number larger, and nothing before or behind them moves. So the best row has no such neighbours. The rule never goes in circles either: if they have p and r digits, `a` goes before `b` exactly when a / (10ᵖ − 1) is more than b / (10ʳ − 1). Each side is a value of one plate alone, and values can be sorted.',
      use: 'The usual solution. The same thought helps wherever a best order is wanted and exchanging two neighbours changes only these two.',
      views: { plates: { type: 'row', label: 'plates' }, joined: { type: 'map', label: 'the two plates laid both ways' } },
      *steps({ nums }) {
        const plates = nums.map(String), asked = []
        yield { at: 'begin', say: 'Looked for: a rule that says which of two plates goes first. Lay the two side by side both ways and see which row reads larger. A sort then does the rest.', vars: {}, plates: { cells: nums }, joined: { pairs: [] } }
        const order = range(0, plates.length).sort((i, j) => { const [a, b] = [plates[i], plates[j]]; asked.push([i, j]); return b + a > a + b ? 1 : b + a < a + b ? -1 : 0 })
        for (const [i, j] of asked) {
          const a = plates[i], b = plates[j], one = a + b, two = b + a, first = one > two ? i : j, second = one > two ? j : i
          const pairs = [[`${a}, ${b}`, one], ...(a === b ? [] : [[`${b}, ${a}`, two]])]
          yield { at: ['compare', one === two ? 'tie' : 'order'], say: one === two ? `Is ${a} first, or ${b}? Both ways read ${one}. It makes no difference.` : `Is ${a} first, or ${b}? ${one} is ${one > two ? 'more' : 'less'} than ${two}, so ${plates[first]} goes before ${plates[second]}.`, vars: { a, b }, plates: { cells: nums, tone: one === two ? { now: [i, j] } : { good: [first], now: [second] } }, joined: { pairs, tone: one === two ? {} : { good: [`${plates[first]}, ${plates[second]}`] } } }
        }
        const sorted = order.map((i) => plates[i]), text = sorted.join(''), zero = text[0] === '0'
        yield { at: 'sort', say: asked.length ? `After ${asked.length === 1 ? 'one question' : `${asked.length} questions`} the sort knows the order: ${words(sorted)}.` : 'One plate needs no comparison.', vars: {}, plates: { cells: order.map((i) => nums[i]), tone: { kept: range(0, sorted.length) } }, joined: { pairs: [] } }
        const answer = zero ? '0' : text
        yield { at: 'end', say: zero ? 'A 0 in front means that no plate shows anything else. The answer is "0".' : `Join them. The largest number is ${text}.`, vars: { answer }, plates: { cells: order.map((i) => nums[i]), tone: { good: range(0, sorted.length) } } }
        return answer
      },
      code: {
        python: `
from functools import cmp_to_key

def largest_row(nums):
    plates = [str(x) for x in nums]              #@ begin

    def rule(a, b):
        if a + b == b + a:                       #@ compare
            return 0                             #@ tie
        return -1 if a + b > b + a else 1        #@ order

    plates.sort(key=cmp_to_key(rule))            #@ sort
    return "0" if plates[0] == "0" else "".join(plates)   #@ end
`,
        js: `
function largestRow(nums) {
  const plates = nums.map(String);               //@ begin
  const rule = (a, b) => {
    if (a + b === b + a) return 0;               //@ compare tie
    return a + b > b + a ? -1 : 1;               //@ order
  };
  plates.sort(rule);                             //@ sort
  return plates[0] === '0' ? '0' : plates.join('');   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String largestRow(int[] nums) {
    String[] plates = new String[nums.length];
    for (int i = 0; i < nums.length; i++) {
      plates[i] = String.valueOf(nums[i]);       //@ begin
    }
    Comparator<String> rule = (a, b) -> (b + a).compareTo(a + b);   //@ compare tie order
    Arrays.sort(plates, rule);                   //@ sort
    return plates[0].equals("0") ? "0" : String.join("", plates);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string largestRow(const vector<int>& nums) {
  vector<string> plates;
  for (int x : nums) plates.push_back(to_string(x));      //@ begin
  auto rule = [](const string& a, const string& b) {
    return a + b > b + a;                        //@ compare tie order
  };
  sort(plates.begin(), plates.end(), rule);      //@ sort
  if (plates[0] == "0") return "0";              //@ end
  string row;
  for (const string& plate : plates) row += plate;        //@ end
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'repeat-to-one-length',
      name: 'Repeat each number until all are equally long',
      time: 'O(n log n · k)', space: 'O(n · k)',
      cost: 'k is the number of digits. Each plate gets one key of up to 18 letters, made once. After that the sort only compares finished texts and joins nothing.',
      growth: false,
      idea: [
        'Comparing 5 with 52 is hard because they have different lengths. What stands behind the 5 decides. So let the number itself follow, again and again: 5555 against 5252.',
        'Write each number behind itself until it is twice as long as the longest one, and cut off the rest. Sort by these keys, the largest first, and join the numbers they belong to.',
      ],
      right: 'Laying `a` before `b` gives more exactly when `a`, repeated for ever, is larger than `b` repeated for ever. Read as 0.5555… and 0.5252…, these are the two values that the rule with both ways compares in secret. And two numbers of p and r digits whose repeated rows agree in the first p + r places agree for ever. That is why twice the longest length is enough, and once the longest length is not.',
      use: 'When the plates have to be sorted by a key, or the rule with two rows seems like a trick and you want to see an order behind it.',
      views: { table: { type: 'grid', label: 'each plate and its key' }, row: { type: 'row', label: 'row' } },
      *steps({ nums }) {
        const plates = nums.map(String), longest = Math.max(...plates.map((p) => p.length)), length = 2 * longest, keys = plates.map(() => '')
        const table = (order, tone = {}) => ({ rows: order.map((i) => [plates[i], keys[i]]), top: ['plate', 'key'], tone })
        const places = range(0, plates.length)
        yield { at: 'begin', say: `Looked for: one key for each plate, so that no pair has to be laid out. The longest number has ${longest === 1 ? 'one digit' : `${NUMBER[longest]} digits`}. Twice as many letters are enough: ${length}.`, vars: { length }, table: table(places), row: { cells: [] } }
        for (const i of places) {
          keys[i] = keyOf(plates[i], length)
          yield { at: 'key', say: plates[i].length === length / 2 ? `${plates[i]} is as long as the longest. Write it twice: ${keys[i]}.` : `Write ${plates[i]} again and again, and cut after ${length} letters: ${keys[i]}.`, vars: { length }, table: table(places, { now: [[i, 1]], gone: [] }) }
        }
        const order = [...places].sort((i, j) => (keys[i] < keys[j] ? 1 : keys[i] > keys[j] ? -1 : 0))
        yield { at: 'sort', say: `All keys are equally long, so they can be compared letter by letter. ${order.length > 1 ? `${keys[order[0]]} is the largest.` : ''}`.trim(), vars: { length }, table: table(order, { kept: order.map((_, r) => [r, 1]) }) }
        const text = order.map((i) => plates[i]).join(''), answer = text[0] === '0' ? '0' : text
        yield { at: 'end', say: answer === text ? `Now only the plates count, in the order of their keys: ${text}.` : 'The largest key begins with 0, so all plates show 0. The answer is "0".', vars: { answer }, table: table(order, { good: order.map((_, r) => [r, 0]) }), row: { cells: order.map((i) => nums[i]), tone: { good: places } } }
        return answer
      },
      code: {
        python: `
def largest_row(nums):
    plates = [str(x) for x in nums]
    length = 2 * max(len(p) for p in plates)     #@ begin
    key = lambda p: (p * length)[:length]        #@ key
    plates.sort(key=key, reverse=True)           #@ sort
    return "0" if plates[0] == "0" else "".join(plates)   #@ end
`,
        js: `
function largestRow(nums) {
  const plates = nums.map(String);
  let length = 0;
  for (const p of plates) length = Math.max(length, 2 * p.length);   //@ begin
  const pairs = plates.map((p) => [p.repeat(length).slice(0, length), p]);   //@ key
  pairs.sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));   //@ sort
  const row = pairs.map(([key, plate]) => plate).join('');  //@ end
  return row[0] === '0' ? '0' : row;             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String largestRow(int[] nums) {
    int digits = 0;
    for (int x : nums) digits = Math.max(digits, String.valueOf(x).length());
    int length = 2 * digits;                     //@ begin
    String[][] pairs = new String[nums.length][];
    for (int i = 0; i < nums.length; i++) {
      String plate = String.valueOf(nums[i]);
      pairs[i] = new String[] {plate.repeat(length).substring(0, length), plate};   //@ key
    }
    Arrays.sort(pairs, (a, b) -> b[0].compareTo(a[0]));   //@ sort
    StringBuilder row = new StringBuilder();
    for (String[] pair : pairs) row.append(pair[1]);      //@ end
    return row.charAt(0) == '0' ? "0" : row.toString();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string largestRow(const vector<int>& nums) {
  size_t length = 0;
  for (int x : nums) length = max(length, 2 * to_string(x).size());   //@ begin
  vector<pair<string, string>> pairs;
  for (int x : nums) {
    string plate = to_string(x), key;
    while (key.size() < length) key += plate;    //@ key
    pairs.push_back({key.substr(0, length), plate});      //@ key
  }
  sort(pairs.rbegin(), pairs.rend());            //@ sort
  string row;
  for (const auto& [key, plate] : pairs) row += plate;    //@ end
  return row[0] == '0' ? "0" : row;              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the largest numbers first',
      js: `
function largestRow(nums) {
  const row = [...nums].sort((a, b) => b - a).join('');
  return row[0] === '0' ? '0' : row;
}
`,
    },
    {
      name: 'Sorts the numbers as text, backwards',
      js: `
function largestRow(nums) {
  const row = nums.map(String).sort().reverse().join('');
  return row[0] === '0' ? '0' : row;
}
`,
    },
    {
      name: 'Returns a row of zeros',
      js: `
function largestRow(nums) {
  return nums.map(String).sort((a, b) => (a + b === b + a ? 0 : a + b > b + a ? -1 : 1)).join('');
}
`,
    },
    {
      name: 'Repeats a number only up to the longest length',
      js: `
function largestRow(nums) {
  const plates = nums.map(String), length = Math.max(...plates.map((p) => p.length));
  const key = (p) => p.repeat(length).slice(0, length);
  plates.sort((a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : 0));
  return plates[0] === '0' ? '0' : plates.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest number first', text: 'What counts is the first digit, not the size. 10 is more than 9, but 910 is more than 109.', wrong: 'Puts the largest numbers first', shows: { nums: [9, 10] } },
    { title: 'Sorting like a dictionary', text: 'A dictionary puts a short word before a longer one that begins with it. Read backwards, 30 would stand before 3, and that gives 303 and not 330.', wrong: 'Sorts the numbers as text, backwards', shows: { nums: [3, 30] } },
    { title: 'Making the keys too short', text: 'Cut to three letters, 12 and 121 have the same key 121, and nothing says which one goes first. With six letters it is 121212 against 121121.', wrong: 'Repeats a number only up to the longest length', shows: { nums: [121, 12] } },
    { title: 'Forgetting a row of zeros', text: 'If the first plate after sorting shows 0, all of them do. Joined they give 000, but the number is written `"0"`.', wrong: 'Returns a row of zeros', shows: { nums: [0, 0, 0] } },
    { title: 'Turning the joined text into a number', text: 'Nine plates with nine digits make 81 digits. A 64-bit number ends at 19 and JavaScript is exact only up to 16. Compare and return text.' },
  ],
  questions: [
    { q: 'Why may I compare two joined rows as text?', a: 'Because both have the same length: they consist of the same two plates. For texts of equal length, the first digit that differs decides, both for the text and for the number.' },
    { q: 'How do I know that the rule fits together for three plates?', a: 'A rule for sorting must not go in circles, such as a before b, b before c, c before a. Here each plate has a value of its own, the number 0.555… for a 5, and the rule compares these values. Values have no circles.' },
    { q: 'What changes if the smallest number is asked for?', a: 'Turn the rule around: the plate goes first that is in front in the smaller row. If the result may not begin with a 0, choose the smallest plate that does not begin with one for the front, and put the zeros behind it.' },
    { q: 'Is there one best order only?', a: 'Not always. 7 and 77 give 777 both ways, so either may go first. The number that comes out is the same, and only that is asked for.' },
    { q: 'What is the thought of exchanging neighbours good for?', a: 'It turns “the best of all orders” into a question about two things. If exchanging two neighbours affects only them, find out who goes first, and sort by that. Orders for jobs with waiting times are found in the same way.' },
  ],
}
