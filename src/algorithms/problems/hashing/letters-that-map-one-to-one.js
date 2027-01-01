const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = { letters: 'a-z', lettersSay: 'only small letters from a to z' }

export default {
  rank: 189,
  title: 'Letters that map one to one',
  known: ['bijection'],
  also: ['isomorphic strings', 'isomorphic words', 'word pattern', 'one to one mapping of letters'],
  level: 'easy',
  sections: ['strings'],
  tags: ['hash map'],
  topics: ['hash-tables'],
  about: 'Can one word become the other when each letter always turns into the same letter, and no two into one?',

  task: [
    'Two friends write to each other in a secret script. They have a table that gives every letter another sign, and as signs they use letters again. The same letter always becomes the same sign, and two different letters never share one, or nobody could read the message. A letter may also stand for itself.',
    'You find two words of the same length, `plain` and `secret`. Return `true` if there is such a table that turns `plain` into `secret`, letter by letter in the same order. Otherwise return `false`.',
  ],
  call: {
    name: 'sameScript',
    takes: {
      plain: { type: 'string', label: 'Plain word', ...LETTERS, least: 1, upTo: 50000, most: 9 },
      secret: { type: 'string', label: 'Secret word', ...LETTERS, least: 1, upTo: 50000, most: 9 },
    },
    gives: 'bool',
    valid: ({ plain, secret }) => (plain.length !== secret.length ? 'Both words need the same number of letters.' : undefined),
  },
  examples: [
    { in: { plain: 'pepper', secret: 'kokkot' }, out: true, why: 'The table is p to k, e to o and r to t. It fits all six places.' },
    { in: { plain: 'bird', secret: 'meek' }, out: false, why: 'i and r would both become e. Whoever reads the e could not tell which one is meant.' },
    { in: { plain: 'look', secret: 'lamp' }, out: false, why: 'The first o becomes a, the second one m. One letter cannot have two signs.' },
    { in: { plain: 'otto', secret: 'toot' }, out: true, why: 'o becomes t and t becomes o. Letters may trade places in the table.' },
  ],
  limits: [
    { is: '1 to 50,000 letters in each word', so: 'Comparing every place with every other one would be more than a billion pairs.' },
    { is: 'Only the small letters a to z', so: 'The table never has more than 26 entries, however long the words are.' },
  ],
  hints: [
    'Write the table down while you read both words side by side. When do you notice that something is wrong?',
    'There are two ways to break the rule: a letter that gets a second sign, and a sign that gets a second letter. Does your table notice both?',
  ],
  asks: {
    views: { plain: { type: 'row', label: 'plain' }, secret: { type: 'row', label: 'secret' }, table: { type: 'map', label: 'table: letter → sign' } },
    *steps({ plain, secret }) {
      const draw = (say, pairs, tone = {}, keys = {}) => ({ say, plain: { cells: plain, tone }, secret: { cells: secret, tone }, table: { pairs, tone: keys } })
      yield draw('Two words of the same length. Could the second one be the first in secret script?', [])
      yield draw('Place 0 says that p becomes k. From now on every p has to become a k.', [['p', 'k']], { now: [0] }, { now: ['p'] })
      yield draw('There are two more p, and both stand over a k. That fits.', [['p', 'k']], { good: [0, 2, 3] }, { good: ['p'] })
      yield draw('e becomes o in both places, and r becomes t.', [['p', 'k'], ['e', 'o'], ['r', 't']], { good: range(0, 6) }, { now: ['e', 'r'] })
      yield draw('If r became k as well, the table would be spoilt: k would mean p or r.', [['p', 'k'], ['e', 'o'], ['r', 'k']], { bad: [0, 5] }, { bad: ['p', 'r'] })
      yield draw('Here all three signs are different, so the answer is true. The table itself is not asked for.', [['p', 'k'], ['e', 'o'], ['r', 't']], { good: range(0, 6) }, { good: ['p', 'e', 'r'] })
    },
  },
  cases: [
    { name: 'One letter', in: { plain: 'q', secret: 'q' } },
    { name: 'The same word twice', in: { plain: 'river', secret: 'river' } },
    { name: 'One letter stays, the others change', in: { plain: 'toast', secret: 'taunt' } },
    { name: 'Two letters become one at the end', in: { plain: 'abcd', secret: 'xyzx' } },
    { name: 'One letter gets two signs at the end', in: { plain: 'abca', secret: 'wxyz' } },
    { name: 'Equally many of each, other places', in: { plain: 'aabb', secret: 'cdcd' } },
    { name: 'A sign is also a letter', in: { plain: 'abc', secret: 'bca' } },
    { name: 'A sign is taken by its own letter', in: { plain: 'badc', secret: 'baba' } },
    { name: 'All 26 letters moved by one', in: { plain: 'abcdefghijklmnopqrstuvwxyz', secret: 'bcdefghijklmnopqrstuvwxyza' } },
    { name: 'As many letters, the pairs differ', in: { plain: 'bab', secret: 'eec' } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 9)) {
    const abc = 'abcdefghijklmnopqrstuvwxyz', few = n > 9 ? abc : abc.slice(0, r.int(2, 5))
    const plain = r.word(n, few), signs = r.shuffle([...(n > 9 ? abc : abc.slice(0, 6))])
    const secret = [...plain].map((c) => signs[abc.indexOf(c)])
    // Often one place is spoilt, by a sign that may be new or known
    if (r.chance(0.5)) secret[r.int(0, n - 1)] = r.pick(n > 9 ? secret : signs)
    return { plain, secret: secret.join('') }
  },
  worst(n) {
    const abc = 'abcdefghijklmnopqrstuvwxyz'
    return { plain: range(0, n).map((i) => abc[i % 26]).join(''), secret: range(0, n).map((i) => abc[(i + 3) % 26]).join('') }
  },

  approaches: [
    {
      id: 'every-two-places',
      name: 'Compare every two places',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 pairs of places, each with two comparisons. No table is written down at all.',
      idea: [
        'Take two places. If the same letter stands there in `plain`, the same sign must stand there in `secret`. If the letters differ, the signs must differ too.',
        'So both words have to give the same answer to the question “are these two equal?”. Ask it for every two places.',
      ],
      right: 'A table goes wrong in only two ways: one letter with two signs, or two letters with one sign. Both show at some pair of places: equal letters over different signs, or different letters over equal signs. If no pair shows either, the table can be read off from the words.',
      use: 'For single words. It says the rule in its shortest form and needs no memory.',
      views: { plain: { type: 'row', label: 'plain' }, secret: { type: 'row', label: 'secret' } },
      *steps({ plain, secret }) {
        const n = plain.length
        yield { at: 'pair', say: 'Letters that are equal above need equal signs below, and different ones need different signs. Test this for every two places.', vars: {}, plain: { cells: plain }, secret: { cells: secret } }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const up = plain[i] === plain[j], down = secret[i] === secret[j], fits = up === down
            const above = up ? `twice ${plain[i]}` : `${plain[i]} and ${plain[j]}`, below = down ? `twice ${secret[i]}` : `${secret[i]} and ${secret[j]}`
            const draw = (cells) => ({ cells, at: { i, j }, tone: { [fits ? 'pair' : 'bad']: [i, j] } })
            yield { at: ['pair', 'ask'], say: `Places ${i} and ${j}: above ${above}, below ${below}. ${fits ? (up ? 'Equal in both words.' : 'Different in both words.') : 'That does not go together.'}`, vars: { i, j }, plain: draw(plain), secret: draw(secret) }
            if (!fits) {
              yield { at: 'no', say: up ? `${plain[i]} would need two signs, ${secret[i]} and ${secret[j]}. The answer is false.` : `${plain[i]} and ${plain[j]} would share the sign ${secret[i]}. The answer is false.`, vars: { i, j }, plain: draw(plain), secret: draw(secret) }
              return false
            }
          }
        }
        yield { at: 'yes', say: `${n === 1 ? 'There is only one place, nothing can go wrong.' : 'Every two places go together.'} The answer is true.`, vars: {}, plain: { cells: plain, tone: { good: range(0, n) } }, secret: { cells: secret, tone: { good: range(0, n) } } }
        return true
      },
      code: {
        python: `
def same_script(plain, secret):
    for i in range(len(plain)):
        for j in range(i + 1, len(plain)):     #@ pair
            same_letter = plain[i] == plain[j]
            same_sign = secret[i] == secret[j]
            if same_letter != same_sign:       #@ ask
                return False                   #@ no
    return True                                #@ yes
`,
        js: `
function sameScript(plain, secret) {
  for (let i = 0; i < plain.length; i++) {
    for (let j = i + 1; j < plain.length; j++) {    //@ pair
      const sameLetter = plain[i] === plain[j];
      const sameSign = secret[i] === secret[j];
      if (sameLetter !== sameSign) {                //@ ask
        return false;                               //@ no
      }
    }
  }
  return true;                                      //@ yes
}
`,
        java: `
class Solution {
  static boolean sameScript(String plain, String secret) {
    int n = plain.length();
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {                           //@ pair
        boolean sameLetter = plain.charAt(i) == plain.charAt(j);
        boolean sameSign = secret.charAt(i) == secret.charAt(j);
        if (sameLetter != sameSign) {                             //@ ask
          return false;                                           //@ no
        }
      }
    }
    return true;                                                  //@ yes
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool sameScript(const string& plain, const string& secret) {
  int n = plain.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {            //@ pair
      bool sameLetter = plain[i] == plain[j];
      bool sameSign = secret[i] == secret[j];
      if (sameLetter != sameSign) {              //@ ask
        return false;                            //@ no
      }
    }
  }
  return true;                                   //@ yes
}
`,
      },
    },
    {
      id: 'first-places',
      name: 'Turn both words into numbers',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each word is read once, with one look into a map per letter. The two rows of numbers are as long as the words.',
      idea: [
        'Which letters a word uses does not matter, only where the same one comes back. So replace each letter by the place where it stood for the first time. Then “pepper” becomes 0 1 0 0 1 5.',
        'Do this with both words and compare the two rows. If they are the same, the letters return at the same places in both words.',
      ],
      right: 'Two places get the same number exactly when the same letter stands there. If both rows of numbers are equal, equal letters stand over equal signs and different ones over different signs, and that is the whole rule. If the rows differ somewhere, one word repeats something there that the other does not.',
      use: 'When more than two words are to be sorted by their pattern: words with the same row belong together.',
      views: { plain: { type: 'row', label: 'plain' }, first: { type: 'row', label: 'first place of each letter', index: false }, secret: { type: 'row', label: 'secret' }, second: { type: 'row', label: 'first place of each sign', index: false } },
      *steps({ plain, secret }) {
        const n = plain.length, rows = { first: [], second: [] }
        yield { at: 'pattern', say: 'Which letters are used does not matter, only where one comes back. So replace each letter by the place where it stood for the first time.', vars: {}, plain: { cells: plain }, first: { cells: Array(n).fill('') }, secret: { cells: secret }, second: { cells: Array(n).fill('') } }
        for (const [word, name, text] of [['plain', 'first', plain], ['secret', 'second', secret]]) {
          for (let i = 0; i < n; i++) {
            const at = text.indexOf(text[i])
            rows[name].push(at)
            yield { at: 'number', say: at === i ? `${i ? '' : `The ${word} word. `}${text[i]} is new at place ${i}, so write ${i}.` : `${text[i]} was at place ${at} for the first time, so write ${at}.`, vars: { i }, [word]: { cells: text, at: { i }, tone: { now: [i], ...(at === i ? {} : { pair: [at] }) } }, [name]: { cells: [...rows[name], ...Array(n - i - 1).fill('')], tone: { now: [i] } } }
          }
          yield { at: 'number', say: `The ${word} word is now ${rows[name].join(' ')}.`, vars: {}, [word]: { cells: text }, [name]: { cells: rows[name] } }
        }
        const odd = range(0, n).find((i) => rows.first[i] !== rows.second[i]), same = odd === undefined, tone = same ? { good: range(0, n) } : { bad: [odd] }
        yield { at: 'compare', say: same ? 'Both rows of numbers are the same, so the letters return at the same places. The answer is true.' : `At place ${odd} one row has ${rows.first[odd]}, the other ${rows.second[odd]}. The answer is false.`, vars: {}, plain: { cells: plain, tone }, first: { cells: rows.first, tone }, secret: { cells: secret, tone }, second: { cells: rows.second, tone } }
        return same
      },
      code: {
        python: `
def same_script(plain, secret):
    return pattern(plain) == pattern(secret)     #@ compare


def pattern(word):
    first, numbers = {}, []                      #@ pattern
    for i, letter in enumerate(word):
        numbers.append(first.setdefault(letter, i))    #@ number
    return numbers
`,
        js: `
function sameScript(plain, secret) {
  const a = pattern(plain), b = pattern(secret);
  return a.every((number, i) => number === b[i]);    //@ compare
}

function pattern(word) {
  const first = new Map(), numbers = [];             //@ pattern
  for (let i = 0; i < word.length; i++) {
    if (!first.has(word[i])) first.set(word[i], i);  //@ number
    numbers.push(first.get(word[i]));                //@ number
  }
  return numbers;
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameScript(String plain, String secret) {
    return Arrays.equals(pattern(plain), pattern(secret));    //@ compare
  }

  static int[] pattern(String word) {
    Map<Character, Integer> first = new HashMap<>();          //@ pattern
    int[] numbers = new int[word.length()];                   //@ pattern
    for (int i = 0; i < word.length(); i++) {
      first.putIfAbsent(word.charAt(i), i);                   //@ number
      numbers[i] = first.get(word.charAt(i));                 //@ number
    }
    return numbers;
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> pattern(const string& word) {
  unordered_map<char, int> first;                   //@ pattern
  vector<int> numbers;                              //@ pattern
  for (int i = 0; i < (int)word.size(); i++) {
    first.emplace(word[i], i);                      //@ number
    numbers.push_back(first[word[i]]);              //@ number
  }
  return numbers;
}

bool sameScript(const string& plain, const string& secret) {
  return pattern(plain) == pattern(secret);         //@ compare
}
`,
      },
    },
    {
      id: 'table-both-ways',
      name: 'Write the table in both directions',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk through both words with two looks into a map per place. With 26 letters the two maps never have more than 26 entries each.',
      idea: [
        'Read both words side by side and write down what you learn. The first map says which sign a letter gets, the second one which letter a sign stands for.',
        'At each place both have to agree. If the letter is known, its sign must be the one in front of you. If the sign is known, its letter must be. If both are new, write them down in both maps. Any contradiction ends the walk with `false`.',
      ],
      right: 'The first map catches a letter that gets a second sign, the second map catches a sign that gets a second letter. Those are the only two ways to break the rule. If the walk comes to the end, the first map is a table that turns `plain` into `secret`, and no two of its signs are equal.',
      use: 'The usual choice. It stops at the first contradiction and hands you the table as well.',
      views: { plain: { type: 'row', label: 'plain' }, secret: { type: 'row', label: 'secret' }, signs: { type: 'map', label: 'signOf: letter → sign' }, letters: { type: 'map', label: 'letterOf: sign → letter' } },
      *steps({ plain, secret }) {
        const n = plain.length, signOf = new Map(), letterOf = new Map()
        for (let i = 0; i < n; i++) {
          const letter = plain[i], sign = secret[i], known = signOf.get(letter), owner = letterOf.get(sign), done = range(0, i), vars = { i, letter, sign }
          const rows = (tone) => ({ plain: { cells: plain, at: { i }, tone: { kept: done, [tone]: [i] } }, secret: { cells: secret, at: { i }, tone: { kept: done, [tone]: [i] } } })
          if (known === undefined && owner === undefined) {
            signOf.set(letter, sign)
            letterOf.set(sign, letter)
            yield { at: 'new', say: `${letter} has no sign yet, and ${sign} stands for nothing yet. Write down both: ${letter} becomes ${sign}, and ${sign} means ${letter}.`, vars, ...rows('now'), signs: { pairs: signOf, tone: { now: [letter] } }, letters: { pairs: letterOf, tone: { now: [sign] } } }
          } else if (known === sign) {
            yield { at: 'known', say: `${letter} is known and becomes ${known}. The sign here is ${sign}, so it fits.`, vars, ...rows('good'), signs: { pairs: signOf, tone: { good: [letter] } }, letters: { pairs: letterOf, tone: { good: [sign] } } }
          } else {
            const why = known !== undefined ? `${letter} already becomes ${known}, but here stands ${sign}.` : `${letter} is new, but ${sign} already means ${owner}.`
            yield { at: 'clash', say: `${why} There is no such table, the answer is false.`, vars, ...rows('bad'), signs: { pairs: signOf, tone: known !== undefined ? { bad: [letter] } : {} }, letters: { pairs: letterOf, tone: owner !== undefined ? { bad: [sign] } : {} } }
            return false
          }
        }
        yield { at: 'end', say: `Both words are read without a contradiction. The table has ${signOf.size} ${signOf.size === 1 ? 'entry' : 'entries'}, and the answer is true.`, vars: {}, plain: { cells: plain, tone: { good: range(0, n) } }, secret: { cells: secret, tone: { good: range(0, n) } }, signs: { pairs: signOf }, letters: { pairs: letterOf } }
        return true
      },
      code: {
        python: `
def same_script(plain, secret):
    sign_of, letter_of = {}, {}
    for letter, sign in zip(plain, secret):
        if letter not in sign_of and sign not in letter_of:
            sign_of[letter] = sign                #@ new
            letter_of[sign] = letter              #@ new
        elif sign_of.get(letter) != sign:         #@ known
            return False                          #@ clash
    return True                                   #@ end
`,
        js: `
function sameScript(plain, secret) {
  const signOf = new Map(), letterOf = new Map();
  for (let i = 0; i < plain.length; i++) {
    const letter = plain[i], sign = secret[i];
    if (!signOf.has(letter) && !letterOf.has(sign)) {
      signOf.set(letter, sign);                   //@ new
      letterOf.set(sign, letter);                 //@ new
    } else if (signOf.get(letter) !== sign) {     //@ known
      return false;                               //@ clash
    }
  }
  return true;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameScript(String plain, String secret) {
    Map<Character, Character> signOf = new HashMap<>(), letterOf = new HashMap<>();
    for (int i = 0; i < plain.length(); i++) {
      Character letter = plain.charAt(i), sign = secret.charAt(i);
      if (!signOf.containsKey(letter) && !letterOf.containsKey(sign)) {
        signOf.put(letter, sign);                       //@ new
        letterOf.put(sign, letter);                     //@ new
      } else if (!sign.equals(signOf.get(letter))) {    //@ known
        return false;                                   //@ clash
      }
    }
    return true;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

bool sameScript(const string& plain, const string& secret) {
  unordered_map<char, char> signOf, letterOf;
  for (size_t i = 0; i < plain.size(); i++) {
    char letter = plain[i], sign = secret[i];
    if (!signOf.count(letter) && !letterOf.count(sign)) {
      signOf[letter] = sign;                                          //@ new
      letterOf[sign] = letter;                                        //@ new
    } else if (!signOf.count(letter) || signOf[letter] != sign) {     //@ known
      return false;                                                   //@ clash
    }
  }
  return true;                                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Checks only from letter to sign',
      js: `
function sameScript(plain, secret) {
  const signOf = {};
  for (let i = 0; i < plain.length; i++) {
    const known = signOf[plain[i]];
    if (known && known !== secret[i]) return false;
    signOf[plain[i]] = secret[i];
  }
  return true;
}
`,
    },
    {
      name: 'Compares only how many different letters there are',
      js: `
function sameScript(plain, secret) {
  return new Set(plain).size === new Set(secret).size;
}
`,
    },
    {
      name: 'Exchanges the letters of the word one after the other',
      js: `
function sameScript(plain, secret) {
  let word = [...plain];
  for (let i = 0; i < word.length; i++) {
    const letter = word[i], sign = secret[i];
    if (letter !== sign) word = word.map((c) => (c === letter ? sign : c));
  }
  return word.join('') === secret && new Set(plain).size === new Set(secret).size;
}
`,
    },
    {
      name: 'Does not allow a letter to stand for itself',
      js: `
function sameScript(plain, secret) {
  const signOf = new Map(), letterOf = new Map();
  for (let i = 0; i < plain.length; i++) {
    const letter = plain[i], sign = secret[i];
    if (letter === sign) return false;
    if (!signOf.has(letter) && !letterOf.has(sign)) {
      signOf.set(letter, sign);
      letterOf.set(sign, letter);
    } else if (signOf.get(letter) !== sign) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing the table in one direction only', text: 'The map from letter to sign is content when i and r both become e, because each of them always gets the same sign. Only the map in the other direction sees that e then has two meanings.', wrong: 'Checks only from letter to sign', shows: { plain: 'bird', secret: 'meek' } },
    { title: 'Counting instead of comparing places', text: 'Two different letters above and two different signs below do not yet make a table. It matters at which places they come back.', wrong: 'Compares only how many different letters there are', shows: { plain: 'aabb', secret: 'cdcd' } },
    { title: 'Replacing letters inside the word', text: 'If every o is turned into t, the new t look like the old ones, and the next step turns them back. Leave the word as it is and keep the table beside it.', wrong: 'Exchanges the letters of the word one after the other', shows: { plain: 'otto', secret: 'toot' } },
    { title: 'Forbidding too much', text: 'A letter may stand for itself, and a letter may be the sign of another one while it has a sign of its own. Only two signs for one letter and two letters for one sign are ruled out.', wrong: 'Does not allow a letter to stand for itself', shows: { plain: 'river', secret: 'river' } },
  ],
  questions: [
    { q: 'What does isomorphic mean for two words?', a: 'That they are built the same way: wherever one repeats a letter, the other does too. The word comes from Greek and means “of the same form”. The table between the letters is called a bijection.' },
    { q: 'Can one map be enough?', a: 'Yes, together with a set of the signs in use. When a letter is new, its sign must not be in the set. That is the second map without the knowledge of whose sign it is.' },
    { q: 'Does it matter which word comes first?', a: 'No. If a table leads from the first word to the second, reading it backwards leads from the second to the first. Both ways give the same answer.' },
    { q: 'How do I find all words with the same pattern in a long list?', a: 'Turn every word into its row of first places, write the row as a text such as 0,1,0,0,1,5 and use this text as the key of a map. Words with the same pattern then land in the same entry, without comparing any two words.' },
  ],
}
