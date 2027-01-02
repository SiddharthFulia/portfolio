const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const span = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const either = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const NUMBER = ['no', 'one', 'two', 'three', 'four']
const digitsWord = (n) => (n === 1 ? '1 digit' : `${n} digits`)
const triples = (n) => (n * (n - 1) * (n - 2)) / 6
const fault = (part) => (part.length > 3 ? 'long' : part.length > 1 && part[0] === '0' ? 'zero' : Number(part) > 255 ? 'large' : '')
// The lengths a part may have, so that `after` more parts can take exactly the rest
const lengths = (rest, after) => span(Math.max(1, rest - 3 * after), Math.min(3, rest - after))

// All parts that are tried, as a tree. Behind a wrong part nothing follows.
function partTree(digits) {
  const cells = ['start'], kids = [[]], at = { '': 0 }
  let leaves = 0
  const open = (parts, from) => {
    if (parts.length === 4) { leaves++; return }
    for (const length of lengths(digits.length - from, 3 - parts.length)) {
      const part = digits.slice(from, from + length), id = cells.push(part) - 1, longer = [...parts, part]
      kids.push([]); kids[at[parts.join('.')]].push(id); at[longer.join('.')] = id
      if (fault(part)) leaves++; else open(longer, from + length)
      if (fault(part) === 'zero') break
    }
  }
  open([], 0)
  return { cells, kids, at, leaves }
}

export default {
  rank: 329,
  title: 'Cut digits into an address',
  known: ['IPv4 address'],
  also: ['restore ip addresses', 'split a string into ip address', 'valid ip combinations'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'combinations'],
  topics: ['stacks'],
  about: 'Put three points into a row of digits so that four numbers from 0 to 255 arise, and list all ways to do it.',

  task: [
    'Under an old printer sticks a label with its address in the network. Such an address is made of four numbers with points between them, for example 192.168.0.7. On the label the points have rubbed off, only the row `digits` can still be read.',
    'Each of the four numbers is from 0 to 255 and is written without zeros in front: 0 is fine, but 07 and 00 are not. Every digit belongs to one of the numbers, and the order stays. Return all addresses the label can mean, each as a text with three points. If there is none, return an empty list.',
  ],
  call: {
    name: 'possibleAddresses',
    takes: { digits: { type: 'string', label: 'Digits on the label', least: 4, upTo: 12, most: 12, letters: '0-9', lettersSay: 'only digits' } },
    gives: 'string[]',
  },
  examples: [
    { in: { digits: '430165139' }, out: ['4.30.165.139', '43.0.165.139'], why: 'The last two numbers have to be 165 and 139. If they took fewer digits, the first two would be left with a number above 255 or a zero in front. 43.01.65.139 has a zero in front, so it does not count.' },
    { in: { digits: '10203' }, out: ['1.0.20.3', '10.2.0.3'], why: 'A 0 may stand alone, but nothing may follow it in the same number. 1.02.0.3 is not allowed.' },
    { in: { digits: '9993' }, out: ['9.9.9.3'], why: 'Four digits for four numbers, so each gets one.' },
    { in: { digits: '256256256256' }, out: [], why: 'Twelve digits need three for each number, and 256 is one too many.' },
  ],
  limits: [
    { is: '4 to 12 digits', so: 'With 12 digits the points have 165 possible places, but every number has to take three digits, so one is left.' },
    { is: 'Every number from 0 to 255', met: ({ digits }) => /255/.test(digits) && /0/.test(digits), so: 'So it has one, two or three digits. Three lengths for each of three numbers are 27 ways at most, however long the row is.' },
  ],
  hints: [
    'How many digits can the first number have? Try each of these lengths and look at what is left for the other three.',
    'The first number would be 430. Is it worth placing the other two points?',
    'You have placed one number and 8 digits are left for three more. How many digits must the next one have at least, so that the last two can take the rest?',
  ],
  asks: {
    views: { label: { type: 'row', label: 'the label', index: false }, parts: { type: 'set', label: 'cut into four numbers' }, found: { type: 'set', label: 'possible addresses' } },
    *steps({ digits }) {
      const all = ['43.0.165.139', '4.30.165.139']
      const draw = (say, parts, tone, n, good = []) => ({ say, label: { cells: digits }, parts: { cells: parts, tone }, found: { cells: all.slice(0, n), tone: { good } } })
      yield draw('The points of an address have rubbed off. Nine digits are left. Where did the three points stand?', [], {}, 0)
      yield draw('Points behind 43, 0 and 165 make four numbers. All are from 0 to 255, so this address is possible.', [43, 0, 165, 139], { good: [43, 0, 165, 139] }, 1, ['43.0.165.139'])
      yield draw('43.01.65.139 is not possible. No number is written with a zero in front.', [43, '01', 65, 139], { bad: ['01'] }, 1)
      yield draw('4.301.65.139 is not possible either, because 301 is larger than 255.', [4, 301, 65, 139], { bad: [301] }, 1)
      yield draw('Every digit has to be used. Here the 9 is left over, so it does not count.', [43, 0, 165, 13], { bad: [13] }, 1)
      yield draw('4.30.165.139 fits as well. These two are all, and they are the answer.', [4, 30, 165, 139], { good: [4, 30, 165, 139] }, 2, all)
    },
  },
  hidden: [
    { name: 'Four zeros', in: { digits: '0000' }, breaks: 'Code that forbids the number 0 as well.', catches: ['Forbids the number 0 as well'] },
    { name: 'Five zeros, one too many', in: { digits: '00000' }, breaks: 'Code that allows zeros in front of a number.', catches: ['Allows zeros in front of a number', 'Forgets digits that are left at the end'] },
    { name: 'The largest address', in: { digits: '255255255255' }, breaks: 'Code that forgets digits that are left at the end.', catches: ['Forgets digits that are left at the end'] },
    { name: '255 or two numbers', in: { digits: '2551255' }, breaks: 'Code that takes every part of up to three digits.', catches: ['Takes every part of up to three digits', 'Forgets digits that are left at the end'] },
    { name: 'Zeros in the middle', in: { digits: '1002003' }, breaks: 'Code that allows zeros in front of a number, or that forbids the number 0 as well.', catches: ['Allows zeros in front of a number', 'Forbids the number 0 as well', 'Forgets digits that are left at the end'] },
    { name: 'Eight ones, many ways', in: { digits: '11111111' }, breaks: 'Code that forgets digits that are left at the end.', catches: ['Forgets digits that are left at the end'] },
    { name: 'Eleven digits', in: { digits: '24925525610' }, breaks: 'Code that takes every part of up to three digits, or that forgets digits that are left at the end.', catches: ['Takes every part of up to three digits', 'Forgets digits that are left at the end'] },
    { name: 'All nines, too large', in: { digits: '99999999999' }, breaks: 'Code that takes every part of up to three digits, or that forgets digits that are left at the end.', catches: ['Takes every part of up to three digits', 'Forgets digits that are left at the end'] },
  ],
  same: 'any order',
  random: (r, n = r.pick([4, 5, 6, 7, 8, 9, 10])) => ({ digits: r.word(n, r.pick(['012', '1234567890', '00125'])) }),
  worst: (n) => ({ digits: '1'.repeat(n) }),

  approaches: [
    {
      id: 'all-places-for-three-points',
      name: 'Put three points everywhere, then check',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Three points in n − 1 gaps can stand in (n − 1)(n − 2)(n − 3) / 6 ways. For 9 digits that is 56, for 12 digits 165. Each one is checked in a few steps.',
      idea: [
        'Three loops, one for each point. The first point can stand in any gap between two digits, the second behind the first, the third behind the second.',
        'For each choice take the four pieces between the points and check them: at most three digits, no zero in front of others, not larger than 255.',
      ],
      right: 'An address without its points is fixed by the places of the three points, and the loops go through all of these places in rising order. So every address the label can mean is looked at once. The check asks for exactly the rules of the task.',
      use: 'Here it is quick enough, because a label has 12 digits at most. But it goes on placing points behind a first number that is already wrong.',
      views: { label: { type: 'row', label: 'digits, the first number is coloured' }, found: { type: 'set', label: 'possible addresses' } },
      *steps({ digits }) {
        const n = digits.length, found = []
        let tried = 0
        const draw = (at, say, tone, good = []) => ({ at, say, vars: { tried, found: found.length }, label: { cells: digits, tone }, found: { cells: found, tone: { good } } })
        yield draw('begin', `We look for places for three points. ${digitsWord(n)} have ${n - 1} gaps, so the three loops will try ${triples(n - 1)} ${triples(n - 1) === 1 ? 'way' : 'ways'}.`, {})
        for (let a = 1; a <= n - 3; a++) {
          const fresh = [], first = digits.slice(0, a), why = fault(first)
          for (let b = a + 1; b <= n - 2; b++) for (let c = b + 1; c <= n - 1; c++) {
            const parts = [first, digits.slice(a, b), digits.slice(b, c), digits.slice(c)]
            tried++
            if (!parts.some(fault)) fresh.push(parts.join('.'))
          }
          found.push(...fresh)
          const ways = ((n - 1 - a) * (n - 2 - a)) / 2, others = ways === 1 ? 'the 1 way' : `all ${ways} ways`
          yield draw(fresh.length ? ['first', 'check', 'keep'] : ['first', 'check'], why
            ? `First point behind ${first}. That is ${why === 'zero' ? 'a number with a zero in front' : why === 'large' ? 'larger than 255' : 'too long for a number up to 255'}, but the loops still try ${others} for the other two.`
            : `First point behind ${first}. The loops try ${others} for the other two points: ${fresh.length ? `${fresh.length} ${fresh.length === 1 ? 'is' : 'are'} right.` : 'none is right.'}`, { [why ? 'bad' : fresh.length ? 'good' : 'now']: upTo(a) }, fresh)
        }
        yield draw('end', `${tried} ${tried === 1 ? 'way' : 'ways'} tried, ${found.length} right.`, {}, [...found])
        return found
      },
      code: {
        python: `
def possible_addresses(digits):
    n = len(digits)
    found = []

    def fits(part):
        if len(part) > 3 or (len(part) > 1 and part[0] == "0"):
            return False
        return int(part) <= 255

    for a in range(1, n - 2):                         #@ begin first
        for b in range(a + 1, n - 1):
            for c in range(b + 1, n):
                parts = [digits[:a], digits[a:b], digits[b:c], digits[c:]]
                if all(fits(part) for part in parts):   #@ check
                    found.append(".".join(parts))     #@ keep
    return found                                      #@ end
`,
        js: `
function possibleAddresses(digits) {
  const n = digits.length, found = [];

  function fits(from, to) {
    if (to - from > 3 || (to - from > 1 && digits[from] === '0')) return false;
    return Number(digits.slice(from, to)) <= 255;
  }

  for (let a = 1; a <= n - 3; a++) {                  //@ begin first
    for (let b = a + 1; b <= n - 2; b++) {
      for (let c = b + 1; c <= n - 1; c++) {
        if (fits(0, a) && fits(a, b) && fits(b, c) && fits(c, n)) {   //@ check
          const front = digits.slice(0, a) + '.' + digits.slice(a, b);
          found.push(front + '.' + digits.slice(b, c) + '.' + digits.slice(c));   //@ keep
        }
      }
    }
  }
  return found;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> possibleAddresses(String digits) {
    int n = digits.length();
    List<String> found = new ArrayList<>();
    for (int a = 1; a <= n - 3; a++) {                //@ begin first
      for (int b = a + 1; b <= n - 2; b++) {
        for (int c = b + 1; c <= n - 1; c++) {
          String p = digits.substring(0, a), q = digits.substring(a, b);
          String r = digits.substring(b, c), s = digits.substring(c);
          if (fits(p) && fits(q) && fits(r) && fits(s)) {   //@ check
            found.add(p + "." + q + "." + r + "." + s);     //@ keep
          }
        }
      }
    }
    return found;                                     //@ end
  }

  static boolean fits(String part) {
    if (part.length() > 3 || (part.length() > 1 && part.charAt(0) == '0')) return false;
    return Integer.parseInt(part) <= 255;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fits(const string& part) {
  if (part.size() > 3 || (part.size() > 1 && part[0] == '0')) return false;
  return stoi(part) <= 255;
}

vector<string> possibleAddresses(const string& digits) {
  int n = digits.size();
  vector<string> found;
  for (int a = 1; a <= n - 3; a++) {                  //@ begin first
    for (int b = a + 1; b <= n - 2; b++) {
      for (int c = b + 1; c <= n - 1; c++) {
        string p = digits.substr(0, a), q = digits.substr(a, b - a);
        string r = digits.substr(b, c - b), s = digits.substr(c);
        if (fits(p) && fits(q) && fits(r) && fits(s)) {   //@ check
          found.push_back(p + "." + q + "." + r + "." + s);   //@ keep
        }
      }
    }
  }
  return found;                                       //@ end
}
`,
      },
    },
    {
      id: 'number-by-number',
      name: 'Number by number, stop at the first wrong one',
      time: 'O(1)', space: 'O(1)',
      cost: 'A number has at most three lengths, and the fourth one has to take what is left. So there are never more than 3 · 3 · 3 = 27 ways, no matter how many digits come in. For 430165139 only 11 numbers are cut out.',
      idea: [
        'Cut off the first number, with one, two or three digits. Look at it at once. If it is larger than 255 or has a zero in front, no other number can repair that, so do not go on behind it.',
        'Count before you cut. The numbers that follow need at least one digit each and take at most three. This says which lengths leave a rest that fits. All others are not even tried.',
        'When four numbers stand there, write the address down, step back and try the next length.',
      ],
      right: 'Every address has a first number, a second and so on, and the search tries all lengths for each that can work out. It leaves out a length only if the other numbers could not take the rest exactly, and a number only if it breaks a rule. Neither can be part of an answer.',
      use: 'Whenever a text has to be cut by rules: check each piece as soon as it is cut, and ask first whether the rest can still come out even.',
      views: { label: { type: 'row', label: 'digits' }, tree: { type: 'tree', label: 'which number is cut off next' }, found: { type: 'set', label: 'possible addresses' } },
      *steps({ digits }) {
        const n = digits.length, { cells, kids, at, leaves } = partTree(digits), parts = [], found = [], done = [], bad = []
        let cutOut = 0
        const draw = (mark, say, tone, now = null, good = []) => {
          const way = upTo(parts.length + 1).map((i) => at[parts.slice(0, i).join('.')]), used = parts.join('').length
          const shown = leaves > 8 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids
          const see = (ids) => ids.filter((id) => !id || shown.some((k) => k.includes(id)))
          return {
            at: mark, say, vars: { parts: parts.join('.') || 'none', rest: n - used },
            label: { cells: digits, tone: { kept: upTo(used), ...(now !== null && { bad: span(used, used + cells[now].length - 1) }) } },
            tree: { cells, kids: shown, tone: { kept: see(done), gone: see(bad), [tone]: way.slice(1), ...(now !== null && { bad: [now] }) } },
            found: { cells: found, tone: { good } },
          }
        }
        // Why the next number has these lengths and no others
        const window = (rest, after) => {
          const can = lengths(rest, after), low = can[0], high = can.at(-1)
          if (!after) return rest > 3 ? `The last number would need ${rest} digits, too many.` : `The last one has to take all that is left, ${digits.slice(n - rest)}.`
          if (!can.length) return `The rest does not fit into ${NUMBER[after + 1]} numbers.`
          const behind = after === 1 ? 'the last one takes' : `the ${NUMBER[after]} after it take`
          return `The next has ${either(can)} ${high === 1 ? 'digit' : 'digits'}${low > 1 ? `, as ${behind} ${3 * after} at most` : high < 3 ? `, as ${behind.replace('takes', 'needs').replace('take', 'need')} ${after === 1 ? 'one' : 'one each'}` : ''}.`
        }
        yield draw('begin', `We look for four numbers, one by one. parts holds those cut off so far, rest counts the digits left. ${window(n, 3).replace('The next', 'The first')}`, 'now')
        function* cut(from) {
          const after = 3 - parts.length
          for (const length of lengths(n - from, after)) {
            const part = digits.slice(from, from + length), no = fault(part), id = at[[...parts, part].join('.')]
            cutOut++
            if (no) {
              yield draw(['part', 'skip'], no === 'zero' ? `${part} has a zero in front. Only 0 alone would be allowed, so this number and all longer ones are cut.` : `${part} is larger than 255. Whatever comes behind it, the address is wrong, so nothing is tried there.`, 'now', id)
              bad.push(id)
              if (no === 'zero') break
              continue
            }
            parts.push(part)
            const back = length > lengths(n - from, after)[0] ? 'Step back and take one digit more: ' : 'Cut off '
            if (!after) {
              found.push(parts.join('.'))
              yield draw(['part', 'take', 'full'], `${part} is not above 255, and no digit is left. ${parts.join('.')} is an address.`, 'good', null, [parts.join('.')])
            } else {
              const rest = n - from - length
              yield draw(['part', 'take', 'length'], `${back}${part}. ${digitsWord(rest)} ${rest === 1 ? 'is' : 'are'} left for ${NUMBER[after]} ${after === 1 ? 'number' : 'numbers'}. ${window(rest, after - 1)}`, 'now')
              yield* cut(from + length)
            }
            done.push(id)
            parts.pop()
          }
        }
        yield* cut(0)
        yield draw('end', `Every length has had its turn: ${found.length ? spoken(found.length > 3 ? [`${found.length} addresses`] : found) : 'no address is possible'}. ${cutOut} numbers were cut out, all ways for the points would be ${triples(n - 1)}.`, 'now', null, [...found])
        return found
      },
      code: {
        python: `
def possible_addresses(digits):
    found = []
    parts = []                                        #@ begin

    def cut(start):
        if len(parts) == 4:
            found.append(".".join(parts))             #@ full
            return
        rest = len(digits) - start
        after = 3 - len(parts)
        shortest = max(1, rest - 3 * after)           #@ length
        longest = min(3, rest - after)                #@ length
        for length in range(shortest, longest + 1):
            part = digits[start:start + length]       #@ part
            if int(part) > 255 or (length > 1 and part[0] == "0"):
                break                                 #@ skip
            parts.append(part)                        #@ take
            cut(start + length)
            parts.pop()

    cut(0)
    return found                                      #@ end
`,
        js: `
function possibleAddresses(digits) {
  const found = [], parts = [];                       //@ begin

  function cut(from) {
    if (parts.length === 4) {
      found.push(parts.join('.'));                    //@ full
      return;
    }
    const rest = digits.length - from, after = 3 - parts.length;
    const shortest = Math.max(1, rest - 3 * after);   //@ length
    const longest = Math.min(3, rest - after);        //@ length
    for (let length = shortest; length <= longest; length++) {
      const part = digits.slice(from, from + length);   //@ part
      if (Number(part) > 255 || (length > 1 && part[0] === '0')) break;   //@ skip
      parts.push(part);                               //@ take
      cut(from + length);
      parts.pop();
    }
  }

  cut(0);
  return found;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> possibleAddresses(String digits) {
    List<String> found = new ArrayList<>();
    cut(digits, 0, new ArrayList<>(), found);         //@ begin
    return found;                                     //@ end
  }

  static void cut(String digits, int from, List<String> parts, List<String> found) {
    if (parts.size() == 4) {
      found.add(String.join(".", parts));             //@ full
      return;
    }
    int rest = digits.length() - from, after = 3 - parts.size();
    int shortest = Math.max(1, rest - 3 * after);     //@ length
    int longest = Math.min(3, rest - after);          //@ length
    for (int length = shortest; length <= longest; length++) {
      String part = digits.substring(from, from + length);   //@ part
      boolean zero = length > 1 && part.charAt(0) == '0';
      if (zero || Integer.parseInt(part) > 255) break;   //@ skip
      parts.add(part);                                //@ take
      cut(digits, from + length, parts, found);
      parts.remove(parts.size() - 1);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

void cut(const string& digits, int from, vector<string>& parts, vector<string>& found) {
  if (parts.size() == 4) {
    found.push_back(parts[0] + "." + parts[1] + "." + parts[2] + "." + parts[3]);   //@ full
    return;
  }
  int rest = digits.size() - from, after = 3 - parts.size();
  int shortest = max(1, rest - 3 * after);            //@ length
  int longest = min(3, rest - after);                 //@ length
  for (int length = shortest; length <= longest; length++) {
    string part = digits.substr(from, length);        //@ part
    if (stoi(part) > 255 || (length > 1 && part[0] == '0')) break;   //@ skip
    parts.push_back(part);                            //@ take
    cut(digits, from + length, parts, found);
    parts.pop_back();
  }
}

vector<string> possibleAddresses(const string& digits) {
  vector<string> found, parts;                        //@ begin
  cut(digits, 0, parts, found);
  return found;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Allows zeros in front of a number',
      js: `
function possibleAddresses(digits) {
  const found = [], parts = [];
  const cut = (from) => {
    if (parts.length === 4) { if (from === digits.length) found.push(parts.join('.')); return; }
    for (let length = 1; length <= 3 && from + length <= digits.length; length++) {
      const part = digits.slice(from, from + length);
      if (Number(part) > 255) break;
      parts.push(part); cut(from + length); parts.pop();
    }
  };
  cut(0);
  return found;
}
`,
    },
    {
      name: 'Takes every part of up to three digits',
      js: `
function possibleAddresses(digits) {
  const found = [], parts = [];
  const cut = (from) => {
    if (parts.length === 4) { if (from === digits.length) found.push(parts.join('.')); return; }
    for (let length = 1; length <= 3 && from + length <= digits.length; length++) {
      if (length > 1 && digits[from] === '0') break;
      parts.push(digits.slice(from, from + length)); cut(from + length); parts.pop();
    }
  };
  cut(0);
  return found;
}
`,
    },
    {
      name: 'Forbids the number 0 as well',
      js: `
function possibleAddresses(digits) {
  const found = [], parts = [];
  const cut = (from) => {
    if (parts.length === 4) { if (from === digits.length) found.push(parts.join('.')); return; }
    for (let length = 1; length <= 3 && from + length <= digits.length; length++) {
      const part = digits.slice(from, from + length);
      if (part[0] === '0' || Number(part) > 255) break;
      parts.push(part); cut(from + length); parts.pop();
    }
  };
  cut(0);
  return found;
}
`,
    },
    {
      name: 'Forgets digits that are left at the end',
      js: `
function possibleAddresses(digits) {
  const found = [], parts = [];
  const cut = (from) => {
    if (parts.length === 4) { found.push(parts.join('.')); return; }
    for (let length = 1; length <= 3 && from + length <= digits.length; length++) {
      const part = digits.slice(from, from + length);
      if ((length > 1 && part[0] === '0') || Number(part) > 255) break;
      parts.push(part); cut(from + length); parts.pop();
    }
  };
  cut(0);
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the part into a number too early', text: 'As a number 01 is 1, and 1 is not above 255. So the check passes although the text has a zero in front. Look at the first digit and the length of the text as well.', wrong: 'Allows zeros in front of a number', shows: { digits: '10203' } },
    { title: 'Forbidding 0 altogether', text: 'The rule is about zeros in front of other digits. A single 0 is a proper number, and 43.0.165.139 is a proper address.', wrong: 'Forbids the number 0 as well', shows: { digits: '430165139' } },
    { title: 'Checking only the number of digits', text: 'Three digits reach up to 999. Addresses end at 255, so the value has to be compared too.', wrong: 'Takes every part of up to three digits', shows: { digits: '256256256256' } },
    { title: 'Stopping at four numbers without a look at the rest', text: 'Four good numbers are not enough, they also have to use up the whole label. With 10203 you would also write down 1.0.2.0 and lose the 3.', wrong: 'Forgets digits that are left at the end', shows: { digits: '10203' } },
  ],
  questions: [
    { q: 'Why does a number of an address end at 255?', a: 'Each of the four numbers is stored in one byte, which is 8 bits. With 8 bits you can write the numbers from 0 to 2 · 2 · 2 · 2 · 2 · 2 · 2 · 2 − 1 = 255. The whole address has 32 bits.' },
    { q: 'How can the time not depend on the length?', a: 'A row of more than 12 digits has no answer, and the search sees that at the first number: no length up to 3 leaves few enough digits. For all others there are at most 27 ways. So the work has a fixed upper bound.' },
    { q: 'How many addresses can one label have at most?', a: 'Up to 19, for example with eight ones. With fewer digits there are fewer places for the points, and with more digits the numbers have to be longer, which leaves less choice.' },
    { q: 'What does counting the rest save?', a: 'With 10 digits and a first number of one digit, exactly three digits remain for each of the others. The search knows that before it cuts, and does not run into rests that are too long at the very end.' },
    { q: 'Can the same method cut other texts?', a: 'Yes, for example a date without points such as 1112026 into day, month and year. Then there are three parts with other lengths and another check, and at the end you ask whether the month has that day.' },
  ],
  related: ['cut-a-word-into-palindromes', 'all-valid-rows-of-brackets', 'fill-a-number-puzzle'],
}
