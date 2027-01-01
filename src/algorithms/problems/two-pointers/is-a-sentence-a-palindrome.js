const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const counts = (c) => /[a-z0-9]/i.test(c)
const show = (c) => (c === ' ' ? 'a space' : c === '.' ? 'a full stop' : c === ',' ? 'a comma' : `“${c}”`)

export default {
  rank: 58,
  title: 'Is this sentence a palindrome',
  also: ['valid palindrome', 'reads the same backwards', 'mirror sentence'],
  level: 'easy',
  sections: ['strings'],
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Does a sentence read the same from both ends when spaces, signs and capital letters are ignored?',

  task: [
    'You get a sentence `text`. Only its letters and digits count. Spaces, commas and all other signs are passed over, and a capital letter is the same as the small one.',
    'Return `true` if what counts reads the same from left to right and from right to left, else `false`. A text without a single letter or digit reads the same from both sides.',
  ],
  call: {
    name: 'isPalindrome',
    takes: { text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 14 } },
    gives: 'bool',
  },
  examples: [
    { in: { text: 'No, son.' }, out: true, why: 'What counts is n, o, s, o, n. From behind it is the same.' },
    { in: { text: 'Dad did' }, out: false, why: 'From behind it reads d, i, d, d, a, d. The second letter from the left is an a, the second from the right is an i.' },
    { in: { text: 'x1 + 2x' }, out: false, why: 'Digits count too. Between the two x stands 12, from behind 21.' },
    { in: { text: '4, 5 - 54' }, out: true, why: 'The digits are 4, 5, 5, 4. The comma, the spaces and the minus are passed over.' },
  ],
  limits: [
    { is: '0 to 100,000 letters and signs', so: 'A walk over the text costs little. Taking letters off the front of a string one by one does not, it copies the rest each time.' },
  ],
  hints: [
    'Which letter has to be the same as the first one that counts? And which as the second?',
    'You do not need the reversed text. Compare the first with the last, then go one step inwards on both sides.',
    'Before each comparison, let both sides pass over whatever does not count. That may be several signs in a row.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, clean: { type: 'row', label: 'what counts', index: false } },
    *steps({ text }) {
      const draw = (say, tone = {}, cells = [], marks = {}) => ({ say, text: { cells: text, tone }, clean: { cells, tone: marks } })
      yield draw('You get a sentence with capital letters, spaces and signs.')
      yield draw('The comma, the space and the full stop do not count.', { gone: [2, 3, 7] })
      yield draw('Five letters are left. N and n count as the same.', { gone: [2, 3, 7], pair: [0, 6] }, 'noson')
      yield draw('With “nosan” the answer would be false: the o would have an a as its partner on the other side.', { gone: [2, 3, 7] }, 'nosan', { bad: [1, 3] })
      yield draw('But it is n, o, s, o, n, and from behind that is the same. So the answer is true.', { gone: [2, 3, 7] }, 'noson', { good: [0, 1, 2, 3, 4] })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'Only signs', in: { text: ' ., -' } },
    { name: 'One letter', in: { text: 'q' } },
    { name: 'Two different letters', in: { text: 'ab' } },
    { name: 'Capital and small', in: { text: 'aBcCbA' } },
    { name: 'A single sign inside', in: { text: 'a,ba' } },
    { name: 'Many signs on one side', in: { text: 'r...,,  adar' } },
    { name: 'Only the middle is wrong', in: { text: 'abcdba' } },
    { name: 'A digit at one end only', in: { text: '7abba' } },
    { name: 'Digit and letter', in: { text: 'P0' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 12)) {
    const cells = r.list(n, () => (r.chance(0.25) ? r.pick([' ', ',', '.', '-']) : '')), free = span(0, n).filter((i) => !cells[i])
    const either = (c) => (r.chance(0.3) ? c.toUpperCase() : c)
    for (let a = 0, b = free.length - 1; a <= b; a++, b--) { const c = r.pick([...'abcd12']); cells[free[a]] = either(c); cells[free[b]] = either(c) }
    if (free.length > 1 && r.chance(0.5)) cells[r.pick(free)] = r.pick(['e', '3'])
    return { text: cells.join('') }
  },
  worst: (n) => ({ text: Array.from({ length: n }, (_, i) => 'abcdefg'[Math.min(i, n - 1 - i) % 7]).join('') }),

  approaches: [
    {
      id: 'clean-and-reverse',
      name: 'Clean it, then compare with the reverse',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to clean the text, one to turn it around and one to compare. Two more texts of up to n letters are stored.',
      idea: ['Build a new text from the letters and digits only, all of them small.', 'Turn that text around and compare the two. If they are equal, the sentence is a palindrome.'],
      right: 'This is the task, word for word. After cleaning, only what counts is left, and “reads the same from both sides” means nothing else than “equal to its own reverse”.',
      use: 'The best choice for everyday code: two or three lines that anybody can check at a glance.',
      views: { text: { type: 'row', label: 'text' }, clean: { type: 'row', label: 'clean', index: false }, turned: { type: 'row', label: 'turned around', index: false } },
      *steps({ text }) {
        let clean = ''
        for (let i = 0; i < text.length; i++) {
          const c = text[i], ok = counts(c)
          if (ok) clean += c.toLowerCase()
          yield { at: 'clean', say: ok ? `${c} counts${c !== c.toLowerCase() ? ` and is written down as ${c.toLowerCase()}` : ' and is taken over'}.` : `Place ${i} holds ${show(c)}. That does not count.`, vars: { i }, text: { cells: text, at: { i }, tone: { kept: span(0, i).filter((k) => counts(text[k])), gone: span(0, i).filter((k) => !counts(text[k])), [ok ? 'good' : 'bad']: [i] } }, clean: { cells: clean, tone: ok ? { good: [clean.length - 1] } : {} }, turned: { cells: [] } }
        }
        const turned = [...clean].reverse().join('')
        yield { at: 'turn', say: clean ? `Turn “${clean}” around. That gives “${turned}”.` : 'Nothing counts, so there is nothing to turn around.', vars: {}, text: { cells: text }, clean: { cells: clean }, turned: { cells: turned } }
        const odd = span(0, clean.length).filter((i) => clean[i] !== turned[i])
        yield { at: 'compare', say: odd.length ? `The two differ, first at letter ${odd[0] + 1}: ${clean[odd[0]]} and ${turned[odd[0]]}. The answer is false.` : 'The two are equal, letter for letter. The answer is true.', vars: {}, clean: { cells: clean, tone: odd.length ? { bad: odd } : { good: span(0, clean.length) } }, turned: { cells: turned, tone: odd.length ? { bad: odd } : { good: span(0, clean.length) } } }
        return !odd.length
      },
      code: {
        python: `
def is_palindrome(text):
    clean = [c.lower() for c in text if c.isalnum()]   #@ clean
    turned = clean[::-1]                               #@ turn
    return clean == turned                             #@ compare
`,
        js: `
function isPalindrome(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, "");   //@ clean
  const turned = [...clean].reverse().join("");                 //@ turn
  return clean === turned;                                      //@ compare
}
`,
        java: `
class Solution {
  static boolean isPalindrome(String text) {
    StringBuilder clean = new StringBuilder();
    for (char c : text.toCharArray()) {
      if (Character.isLetterOrDigit(c)) {                       //@ clean
        clean.append(Character.toLowerCase(c));                 //@ clean
      }
    }
    String before = clean.toString();
    String turned = clean.reverse().toString();                 //@ turn
    return before.equals(turned);                               //@ compare
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

bool isPalindrome(const string& text) {
  string clean;
  for (unsigned char c : text) {
    if (isalnum(c)) clean += tolower(c);                        //@ clean
  }
  string turned(clean.rbegin(), clean.rend());                  //@ turn
  return clean == turned;                                       //@ compare
}
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Read from both ends at once',
      time: 'O(n)', space: 'O(1)',
      cost: 'Together the two places pass over the text once. It stops at the first pair that differs. No copy is made.',
      idea: [
        'Put one place at the first letter and one at the last. If one of them stands on a sign that does not count, move it inwards until it stands on a letter or a digit.',
        'Then compare the two letters without regard to capitals. If they differ, the answer is `false` at once. If they are equal, both go one step inwards.',
      ],
      right: 'The first thing that counts has to be equal to the last one, the second to the second from the end, and so on. The two places visit exactly these pairs, because each side passes over the same signs that cleaning would have removed. When the places meet, every pair has been compared.',
      use: 'When the text is long or arrives as a buffer you do not want to copy, or when most texts fail early.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        let left = 0, right = text.length - 1
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left, right }, text: { cells: text, at: text.length ? { left, right: Math.max(right, 0) } : {}, tone: { kept: [...span(0, left), ...span(right + 1, text.length)], ...tone } } })
        yield draw('start', text ? 'One place at the first sign, one at the last.' : 'The text is empty, so there is nothing that could differ.')
        while (left < right) {
          const a = text[left], b = text[right]
          if (!counts(a)) {
            yield draw('left', `On the left stands ${show(a)}. It does not count, so left moves on.`, { bad: [left] })
            left++
          } else if (!counts(b)) {
            yield draw('right', `On the right stands ${show(b)}. It does not count, so right moves on.`, { bad: [right] })
            right--
          } else if (a.toLowerCase() !== b.toLowerCase()) {
            yield draw('differ', `${a} on the left and ${b} on the right are different. The rest does not matter: the answer is false.`, { bad: [left, right] })
            return false
          } else {
            yield draw('same', `${a} and ${b} are the same ${/\d/.test(a) ? 'digit' : 'letter'}. Both places go one step inwards.`, { good: [left, right] })
            left++
            right--
          }
        }
        yield draw('end', left === right ? `Both places stand on ${show(text[left])}. The middle needs no partner, so the answer is true.` : 'The places have passed each other and no pair differed. The answer is true.', left === right ? { good: [left] } : {})
        return true
      },
      code: {
        python: `
def is_palindrome(text):
    left, right = 0, len(text) - 1                     #@ start
    while left < right:
        if not text[left].isalnum():
            left += 1                                  #@ left
        elif not text[right].isalnum():
            right -= 1                                 #@ right
        elif text[left].lower() != text[right].lower():
            return False                               #@ differ
        else:
            left += 1                                  #@ same
            right -= 1                                 #@ same
    return True                                        #@ end
`,
        js: `
function isPalindrome(text) {
  const counts = (c) => /[a-z0-9]/i.test(c);
  let left = 0, right = text.length - 1;                        //@ start
  while (left < right) {
    if (!counts(text[left])) left++;                            //@ left
    else if (!counts(text[right])) right--;                     //@ right
    else if (text[left].toLowerCase() !== text[right].toLowerCase()) {
      return false;                                             //@ differ
    } else {
      left++;                                                   //@ same
      right--;                                                  //@ same
    }
  }
  return true;                                                  //@ end
}
`,
        java: `
class Solution {
  static boolean isPalindrome(String text) {
    int left = 0, right = text.length() - 1;                    //@ start
    while (left < right) {
      char a = text.charAt(left), b = text.charAt(right);
      if (!Character.isLetterOrDigit(a)) left++;                //@ left
      else if (!Character.isLetterOrDigit(b)) right--;          //@ right
      else if (Character.toLowerCase(a) != Character.toLowerCase(b)) {
        return false;                                           //@ differ
      } else {
        left++;                                                 //@ same
        right--;                                                //@ same
      }
    }
    return true;                                                //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

bool isPalindrome(const string& text) {
  int left = 0, right = (int)text.size() - 1;                   //@ start
  while (left < right) {
    unsigned char a = text[left], b = text[right];
    if (!isalnum(a)) left++;                                    //@ left
    else if (!isalnum(b)) right--;                              //@ right
    else if (tolower(a) != tolower(b)) {
      return false;                                             //@ differ
    } else {
      left++;                                                   //@ same
      right--;                                                  //@ same
    }
  }
  return true;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares spaces and signs as well',
      js: `
function isPalindrome(text) {
  const small = text.toLowerCase();
  return small === [...small].reverse().join("");
}
`,
    },
    {
      name: 'Forgets that capitals count as small letters',
      js: `
function isPalindrome(text) {
  const clean = text.replace(/[^A-Za-z0-9]/g, "");
  return clean === [...clean].reverse().join("");
}
`,
    },
    {
      name: 'Throws the digits out with the signs',
      js: `
function isPalindrome(text) {
  const clean = text.toLowerCase().replace(/[^a-z]/g, "");
  return clean === [...clean].reverse().join("");
}
`,
    },
    {
      name: 'Passes over one sign only before it compares',
      js: `
function isPalindrome(text) {
  const counts = (c) => /[a-z0-9]/i.test(c);
  let left = 0, right = text.length - 1;
  while (left < right) {
    if (!counts(text[left])) left++;
    if (!counts(text[right])) right--;
    if (left < right && text[left].toLowerCase() !== text[right].toLowerCase()) return false;
    left++;
    right--;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reversing the sentence as it is', text: 'The spaces and signs of a sentence hardly ever stand mirrored. Clean the text first, or pass over them while comparing.', wrong: 'Compares spaces and signs as well', shows: { text: 'top, spot' } },
    { title: 'Comparing capitals with small letters', text: 'For the computer N and n are two different signs. Turn both into small letters before you compare them.', wrong: 'Forgets that capitals count as small letters', shows: { text: 'Level' } },
    { title: 'Passing over one sign and no more', text: 'After a comma there is often a space. If the code steps over one sign and compares right away, it compares the space. Check again after every step.', wrong: 'Passes over one sign only before it compares', shows: { text: 'a, ba' } },
    { title: 'Forgetting the digits', text: 'A pattern for the letters a to z removes the digits too. The task counts them, so they belong into the pattern.', wrong: 'Throws the digits out with the signs', shows: { text: 'a1b2a' } },
  ],
  questions: [
    { q: 'Is an empty text a palindrome?', a: 'Here it is. There is no pair of letters that differs, and that is what the check looks for. The same holds for a text that has nothing but signs in it.' },
    { q: 'Which of the two ways is faster?', a: 'Both read the text once, so they grow alike. Reading from both ends makes no copies and can stop at the first difference, which matters for long texts that are no palindromes.' },
    { q: 'What about letters with accents or other alphabets?', a: 'The JavaScript and C++ code knows only a to z and 0 to 9, while Python and Java count letters like é too. Use the letter tests of your language, and decide whether é and e are the same. Some signs are also stored as two units that must not be torn apart.' },
    { q: 'Does the letter in the middle need a check?', a: 'No. With an odd number of letters the middle one is compared with itself. That is why the loop may stop when both places are equal.' },
  ],
  related: ['pair-sum-in-a-sorted-list'],
}
