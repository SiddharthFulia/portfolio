const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)

export default {
  rank: 24,
  title: 'Longest palindrome inside a text',
  known: ['palindromic substring'],
  also: ['longest palindromic substring', 'longest mirror word', 'Manacher'],
  level: 'medium',
  sections: ['two-pointers', 'dp-grids'],
  tags: ['two pointers', 'dynamic programming'],
  topics: [],
  about: 'Find the longest piece of a text that reads the same from left to right and from right to left.',

  task: [
    'A palindrome reads the same in both directions, such as “noon” or “kayak”. You get a `text`. Look at all its pieces without gaps and find the longest one that is a palindrome.',
    'Return the piece itself. If several are equally long, return the one that begins furthest to the left. A single letter is a palindrome too, so there is always an answer.',
  ],
  call: {
    name: 'longestPalindrome',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 2000, most: 10 } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'settees' }, out: 'ette', why: 'From both ends “ette” reads e, t, t, e. No piece of five letters or more is a palindrome.' },
    { in: { text: 'redcoder' }, out: 'r', why: '“red” comes back as “der”, but between them stand c and o, which are not equal. So no piece longer than one letter works, and the first letter counts.' },
    { in: { text: 'dadmom' }, out: 'dad', why: '“dad” and “mom” are equally long. “dad” begins further to the left.' },
  ],
  limits: [
    { is: '1 to 2,000 letters', so: 'A text of 2,000 letters has 2 million pieces. Looking at each one briefly is fine, reading each in full is not.' },
    { is: 'Letters, digits, signs and spaces', so: 'Every sign counts, also spaces and capital letters. “Ada” is no palindrome.' },
  ],
  hints: [
    'If “ette” is a palindrome, what do you know about the piece you get by taking one letter off at each end?',
    'Turn that around: begin with a small palindrome and add one letter on each side. When does it stay one?',
    'Where can the middle of a palindrome lie? In “dad” it is a letter. Where is it in “ette”?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, span) => ({ say, text: { cells: text, tone, span: span ? { piece: span } : {} } })
      yield draw('You get a text and look at pieces of it without gaps.')
      yield draw('“tee” is a piece. Read from the right it is “eet”, so it is no palindrome.', { bad: [3, 4, 5] }, [3, 5])
      yield draw('“ee” is a palindrome of two letters.', { pair: [4, 5] }, [4, 5])
      yield draw('e, t, e with a gap between them would read the same as well, but a piece has no gaps.', { bad: [1, 2, 4] })
      yield draw('“ette” reads the same from both sides and has four letters. No longer piece does.', { good: [1, 2, 3, 4] }, [1, 4])
      yield draw('Asked for is the piece itself: “ette”. Of several equally long ones the leftmost counts.', { good: [1, 2, 3, 4] }, [1, 4])
    },
  },
  cases: [
    { name: 'One letter', in: { text: 'q' } },
    { name: 'Two equal letters', in: { text: 'zz' } },
    { name: 'Two different letters', in: { text: 'zy' } },
    { name: 'The whole text', in: { text: 'racecar' } },
    { name: 'All letters equal', in: { text: 'oooooo' } },
    { name: 'At the right end', in: { text: 'abcdeffed' } },
    { name: 'A word and its reverse, apart', in: { text: 'netxyten' } },
    { name: 'on and no, with a gap', in: { text: 'on, no' } },
    { name: 'Odd and even side by side', in: { text: 'abaccaba' } },
    { name: 'Capitals and spaces', in: { text: 'Ada a dA' } },
  ],
  large: [100, 2000],
  random(r, n = r.int(1, 10)) {
    const word = r.word(n, r.pick(['ab', 'abc', 'abcd']))
    if (n < 6 || r.chance(0.7)) return { text: word }
    // a word, something in between, and the word backwards
    const half = word.slice(0, (n >> 1) - 1)
    return { text: `${half}${'xyz'.slice(0, n - 2 * half.length)}${[...half].reverse().join('')}` }
  },
  worst: (n) => ({ text: n < 4 ? 'a'.repeat(n) : `${'a'.repeat((n >> 1) - 1)}bc${'a'.repeat(n - (n >> 1) - 1)}` }),

  approaches: [
    {
      id: 'every-piece',
      name: 'Check every piece, longest first',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are about n² / 2 pieces, and to check one you may have to read up to half of its letters. In a text with long runs of equal letters that really happens.',
      idea: [
        'Try the whole text first, then all pieces that are one letter shorter, and so on. Among pieces of the same length go from left to right.',
        'To check a piece, compare its first letter with its last, the second with the last but one, until the two meet in the middle.',
      ],
      right: 'The pieces are tried in the order of the task: longer ones before shorter ones, and left before right. So the first palindrome that turns up is the longest, and the leftmost of that length. At the latest a single letter ends the search.',
      use: 'For short words, or as a check for the faster ways.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        for (let length = text.length; length > 0; length--) {
          for (let from = 0; from + length <= text.length; from++) {
            const to = from + length - 1, piece = text.slice(from, to + 1)
            let k = 0
            while (from + k < to - k && text[from + k] === text[to - k]) k++
            const good = from + k >= to - k
            const pairs = range(0, k).flatMap((i) => [from + i, to - i])
            const say = good
              ? length === 1 ? `Only single letters are left, and each is a palindrome. The first one is ${piece}, that is the answer.` : `“${piece}” reads the same from both ends. All longer pieces have failed, so it is the answer.`
              : `“${piece}”: ${k ? `the outer ${k === 1 ? 'letters fit' : `${k} pairs fit`}, but then ` : ''}${text[from + k]} and ${text[to - k]} differ.${from ? '' : length === text.length ? ' Try pieces with one letter less.' : ''}`
            yield { at: ['piece', ...(k ? ['fit'] : []), ...(good ? ['found'] : [])], say, vars: { length, from }, text: { cells: text, span: { piece: [from, to] }, tone: good ? { good: range(from, to + 1) } : { pair: pairs, bad: [from + k, to - k] } } }
            if (good) return piece
          }
        }
        return ''
      },
      code: {
        python: `
def longest_palindrome(text):
    for length in range(len(text), 0, -1):
        for start in range(len(text) - length + 1):
            left, right = start, start + length - 1             #@ piece
            while left < right and text[left] == text[right]:   #@ piece
                left += 1                                       #@ fit
                right -= 1                                      #@ fit
            if left >= right:
                return text[start:start + length]               #@ found
    return ""
`,
        js: `
function longestPalindrome(text) {
  for (let length = text.length; length > 0; length--) {
    for (let from = 0; from + length <= text.length; from++) {
      let left = from, right = from + length - 1;               //@ piece
      while (left < right && text[left] === text[right]) {      //@ piece
        left++;                                                 //@ fit
        right--;                                                //@ fit
      }
      if (left >= right) return text.slice(from, from + length);   //@ found
    }
  }
  return '';
}
`,
        java: `
class Solution {
  static String longestPalindrome(String text) {
    for (int length = text.length(); length > 0; length--) {
      for (int from = 0; from + length <= text.length(); from++) {
        int left = from, right = from + length - 1;                       //@ piece
        while (left < right && text.charAt(left) == text.charAt(right)) {   //@ piece
          left++;                                                         //@ fit
          right--;                                                        //@ fit
        }
        if (left >= right) return text.substring(from, from + length);    //@ found
      }
    }
    return "";
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string longestPalindrome(const string& text) {
  int n = text.size();
  for (int length = n; length > 0; length--) {
    for (int from = 0; from + length <= n; from++) {
      int left = from, right = from + length - 1;          //@ piece
      while (left < right && text[left] == text[right]) {  //@ piece
        left++;                                            //@ fit
        right--;                                           //@ fit
      }
      if (left >= right) return text.substr(from, length);   //@ found
    }
  }
  return "";
}
`,
      },
    },
    {
      id: 'table',
      name: 'A table of shorter pieces',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'One entry for each of the n² / 2 pieces, and each is found with one comparison and one look into the table. For 2,000 letters the table has 4 million places.',
      idea: [
        'The first way reads the same letters again and again. A longer piece contains a shorter one, and whether that is a palindrome is already known if you go from short to long.',
        'So a piece is a palindrome when its two outer letters are equal and the piece between them is one. Write each answer down in a table with the start as the row and the end as the column.',
      ],
      right: 'Reading a piece backwards swaps its outer letters and turns the inside around. So it reads the same exactly when the outer letters are equal and the inside reads the same. The inside is two letters shorter, so its entry is there before it is needed. Pieces of one or two letters have nothing left inside to check.',
      use: 'When you need to know for many pieces whether they are palindromes, for example to cut a text into such pieces.',
      views: { text: { type: 'row', label: 'text' }, table: { type: 'grid', label: 'is the piece from row to column a palindrome' } },
      *steps({ text }) {
        const n = text.length, names = [...text], table = Array.from({ length: n }, () => Array(n).fill(''))
        const grid = (more = {}) => ({ rows: table, top: names, left: names, ...more })
        let from = 0, best = 1
        for (let i = 0; i < n; i++) table[i][i] = 'yes'
        yield { at: 'one', say: 'Every single letter is a palindrome. These are the places on the diagonal.', vars: { best }, text: { cells: text, tone: { good: range(0, n) } }, table: grid({ tone: { good: range(0, n).map((i) => [i, i]) } }) }
        for (let length = 2; length <= n; length++) {
          for (let start = 0; start + length <= n; start++) {
            const end = start + length - 1, equal = text[start] === text[end], piece = text.slice(start, end + 1), inside = text.slice(start + 1, end)
            const good = equal && (length < 3 || table[start + 1][end - 1] === 'yes')
            table[start][end] = good ? 'yes' : 'no'
            const more = good && length > best
            const why = !equal ? `${text[start]} and ${text[end]} differ, so no.` : length < 3 ? 'both letters are equal, so yes.' : good ? `equal ends, and the table says yes to “${inside}”. So yes.` : `the ends are equal, but “${inside}” is none, so no.`
            if (more) { best = length; from = start }
            yield { at: ['piece', ...(good ? ['yes'] : []), ...(more ? ['best'] : [])], say: `“${piece}”: ${why}${more ? ` With ${letters(length)} it is the longest so far.` : ''}`, vars: { length, best }, text: { cells: text, span: { piece: [start, end] }, tone: { [good ? 'good' : equal ? 'pair' : 'bad']: [start, end] } }, table: grid({ tone: { [good ? 'good' : 'bad']: [[start, end]], ...(equal && length > 2 ? { pair: [[start + 1, end - 1]] } : {}) }, arrows: equal && length > 2 ? [[[start + 1, end - 1], [start, end]]] : [] }) }
          }
        }
        yield { at: 'end', say: `The table is full. The longest palindrome is “${text.slice(from, from + best)}” with ${letters(best)}.`, vars: { best }, text: { cells: text, tone: { good: range(from, from + best) } }, table: grid({ tone: { good: [[from, from + best - 1]] }, arrows: [] }) }
        return text.slice(from, from + best)
      },
      code: {
        python: `
def longest_palindrome(text):
    n = len(text)
    table = [[False] * n for _ in range(n)]
    first, best = 0, 1
    for i in range(n):
        table[i][i] = True                              #@ one
    for length in range(2, n + 1):
        for start in range(n - length + 1):
            end = start + length - 1
            if text[start] == text[end] and (length < 3 or table[start + 1][end - 1]):   #@ piece
                table[start][end] = True                #@ yes
                if length > best:
                    first, best = start, length         #@ best
    return text[first:first + best]                     #@ end
`,
        js: `
function longestPalindrome(text) {
  const n = text.length;
  const table = Array.from({ length: n }, () => new Array(n).fill(false));
  let from = 0, best = 1;
  for (let i = 0; i < n; i++) table[i][i] = true;       //@ one
  for (let length = 2; length <= n; length++) {
    for (let start = 0; start + length <= n; start++) {
      const end = start + length - 1;
      if (text[start] === text[end] && (length < 3 || table[start + 1][end - 1])) {   //@ piece
        table[start][end] = true;                       //@ yes
        if (length > best) {
          best = length;                                //@ best
          from = start;                                 //@ best
        }
      }
    }
  }
  return text.slice(from, from + best);                 //@ end
}
`,
        java: `
class Solution {
  static String longestPalindrome(String text) {
    int n = text.length();
    boolean[][] table = new boolean[n][n];
    int from = 0, best = 1;
    for (int i = 0; i < n; i++) table[i][i] = true;     //@ one
    for (int length = 2; length <= n; length++) {
      for (int start = 0; start + length <= n; start++) {
        int end = start + length - 1;
        boolean equal = text.charAt(start) == text.charAt(end);
        if (equal && (length < 3 || table[start + 1][end - 1])) {   //@ piece
          table[start][end] = true;                     //@ yes
          if (length > best) {
            best = length;                              //@ best
            from = start;                               //@ best
          }
        }
      }
    }
    return text.substring(from, from + best);           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string longestPalindrome(const string& text) {
  int n = text.size();
  vector<vector<char>> table(n, vector<char>(n, false));
  int from = 0, best = 1;
  for (int i = 0; i < n; i++) table[i][i] = true;       //@ one
  for (int length = 2; length <= n; length++) {
    for (int start = 0; start + length <= n; start++) {
      int end = start + length - 1;
      if (text[start] == text[end] && (length < 3 || table[start + 1][end - 1])) {   //@ piece
        table[start][end] = true;                       //@ yes
        if (length > best) {
          best = length;                                //@ best
          from = start;                                 //@ best
        }
      }
    }
  }
  return text.substr(from, best);                       //@ end
}
`,
      },
    },
    {
      id: 'from-the-middle',
      name: 'Grow from every middle',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are 2n − 1 middles, and from each one the piece grows by at most n / 2 steps. Nothing is stored except the best piece so far.',
      idea: [
        'Every palindrome has a middle, and around it the letters are equal in pairs. So stand on a middle and go outwards, one step to each side, as long as the two letters are equal.',
        'The middle of “dad” is a letter, the middle of “ette” is the gap between the two t. So try each letter and each gap.',
      ],
      right: 'Take the longest palindrome and look at its middle. When this middle is tried, all pairs around it are equal, so growing does not stop before the whole piece is found. It stops right behind it, because a longer one with the same middle would be a longer palindrome. Middles are tried from left to right, and only a longer piece replaces the best, so of equal ones the first stays.',
      use: 'The usual answer: short, fast enough for some thousand letters, and without a table.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        const n = text.length
        let from = 0, best = 0
        yield { at: 'begin', say: `A palindrome can have its middle on a letter or in the gap between two. That makes ${n} ${n === 1 ? 'letter' : 'letters'} and ${n - 1} ${n === 2 ? 'gap' : 'gaps'} to try.`, vars: { best }, text: { cells: text } }
        for (let middle = 0; middle < n; middle++) {
          for (let gap = 0; gap < 2; gap++) {
            if (gap && middle + 1 === n) continue
            let left = gap ? middle : middle - 1, right = middle + 1, k = 0
            const x = text[middle], y = text[middle + 1]
            const equal = () => left >= 0 && right < n && text[left] === text[right]
            const draw = (at, say, tone) => ({ at, say, vars: { middle, gap, best }, text: { cells: text, at: { left: left < 0 ? null : left, right }, tone, span: { best: [from, from + best - 1] } } })
            while (equal()) {
              const piece = text.slice(left, right + 1)
              yield draw(k ? ['look', 'grow'] : ['middle', 'look', 'grow'], k ? `One step further out ${text[left]} and ${text[right]} are equal as well: “${piece}”.` : gap ? `The gap between ${x} and ${y}: the two are equal, so “${piece}” is a palindrome.` : `The ${x} at place ${middle}: on both sides of it stands ${text[left]}, so “${piece}” is a palindrome.`, { good: range(left, right + 1) })
              left--
              right++
              k++
            }
            const length = right - left - 1, old = best, more = length > best, out = left < 0 || right >= n
            if (more) { best = length; from = left + 1 }
            const stop = out ? 'the text ends here' : `${text[left]} and ${text[right]} differ`
            const result = more ? ` ${letters(length)}, the longest so far.` : length && k ? ` ${letters(length)}, not more than ${old}.` : ''
            const say = k ? `Further out ${stop}, so “${text.slice(left + 1, right)}” is all.${result}` : gap ? `The gap between ${x} and ${y}: they differ, so nothing grows here.` : `The ${x} at place ${middle}: ${out ? 'there is no pair around it' : `${stop} beside it`}, so it stays alone.${result}`
            yield draw([...(k ? [] : ['middle']), 'look', ...(k || gap ? [] : ['grow']), ...(more ? ['best'] : [])], say, { [length ? 'good' : 'kept']: range(left + 1, right), bad: out ? [] : [left, right] })
          }
        }
        yield { at: 'end', say: `All middles are tried. The longest palindrome is “${text.slice(from, from + best)}”.`, vars: { best }, text: { cells: text, at: {}, tone: { good: range(from, from + best) }, span: { best: [from, from + best - 1] } } }
        return text.slice(from, from + best)
      },
      code: {
        python: `
def longest_palindrome(text):
    n = len(text)
    first = best = 0                                    #@ begin
    for middle in range(n):
        for gap in (0, 1):
            left, right = middle, middle + gap          #@ middle
            while left >= 0 and right < n and text[left] == text[right]:   #@ look
                left -= 1                               #@ grow
                right += 1                              #@ grow
            length = right - left - 1
            if length > best:
                first, best = left + 1, length          #@ best
    return text[first:first + best]                     #@ end
`,
        js: `
function longestPalindrome(text) {
  const n = text.length;
  let from = 0, best = 0;                               //@ begin
  for (let middle = 0; middle < n; middle++) {
    for (let gap = 0; gap < 2; gap++) {
      let left = middle, right = middle + gap;          //@ middle
      while (left >= 0 && right < n && text[left] === text[right]) {   //@ look
        left--;                                         //@ grow
        right++;                                        //@ grow
      }
      const length = right - left - 1;
      if (length > best) {
        best = length;                                  //@ best
        from = left + 1;                                //@ best
      }
    }
  }
  return text.slice(from, from + best);                 //@ end
}
`,
        java: `
class Solution {
  static String longestPalindrome(String text) {
    int n = text.length();
    int from = 0, best = 0;                             //@ begin
    for (int middle = 0; middle < n; middle++) {
      for (int gap = 0; gap < 2; gap++) {
        int left = middle, right = middle + gap;        //@ middle
        while (left >= 0 && right < n && text.charAt(left) == text.charAt(right)) {   //@ look
          left--;                                       //@ grow
          right++;                                      //@ grow
        }
        int length = right - left - 1;
        if (length > best) {
          best = length;                                //@ best
          from = left + 1;                              //@ best
        }
      }
    }
    return text.substring(from, from + best);           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string longestPalindrome(const string& text) {
  int n = text.size();
  int from = 0, best = 0;                               //@ begin
  for (int middle = 0; middle < n; middle++) {
    for (int gap = 0; gap < 2; gap++) {
      int left = middle, right = middle + gap;          //@ middle
      while (left >= 0 && right < n && text[left] == text[right]) {   //@ look
        left--;                                         //@ grow
        right++;                                        //@ grow
      }
      int length = right - left - 1;
      if (length > best) {
        best = length;                                  //@ best
        from = left + 1;                                //@ best
      }
    }
  }
  return text.substr(from, best);                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Grows only from letters, never from a gap',
      js: `
function longestPalindrome(text) {
  let best = '';
  for (let middle = 0; middle < text.length; middle++) {
    let left = middle, right = middle;
    while (left >= 0 && right < text.length && text[left] === text[right]) { left--; right++; }
    if (right - left - 1 > best.length) best = text.slice(left + 1, right);
  }
  return best;
}
`,
    },
    {
      name: 'Looks for the longest piece that the reversed text has too',
      js: `
function longestPalindrome(text) {
  const reversed = [...text].reverse().join('');
  for (let length = text.length; length > 0; length--) {
    for (let from = 0; from + length <= text.length; from++) {
      const piece = text.slice(from, from + length);
      if (reversed.includes(piece)) return piece;
    }
  }
  return '';
}
`,
    },
    {
      name: 'Takes the last of several equally long ones',
      js: `
function longestPalindrome(text) {
  let best = '';
  for (let middle = 0; middle < text.length; middle++) {
    for (const start of [middle, middle + 1]) {
      let left = middle, right = start;
      while (left >= 0 && right < text.length && text[left] === text[right]) { left--; right++; }
      if (right - left - 1 >= best.length) best = text.slice(left + 1, right);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Compares only the first and the last letter of a piece',
      js: `
function longestPalindrome(text) {
  for (let length = text.length; length > 0; length--) {
    for (let from = 0; from + length <= text.length; from++) {
      if (text[from] === text[from + length - 1]) return text.slice(from, from + length);
    }
  }
  return '';
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the gaps', text: 'A palindrome with an even number of letters has no letter in its middle. Whoever starts only from letters finds “dad” but never “ette”.', wrong: 'Grows only from letters, never from a gap', shows: { text: 'noon' } },
    { title: 'Comparing with the reversed text', text: 'A piece that the text and its reverse have in common need not be a palindrome. In “redcoder” both contain “red”, because the text has “red” in one place and “der” in another.', wrong: 'Looks for the longest piece that the reversed text has too', shows: { text: 'redcoder' } },
    { title: 'Replacing the best by an equal one', text: 'With `>=` instead of `>` a later piece of the same length pushes the first one out. The task wants the leftmost.', wrong: 'Takes the last of several equally long ones', shows: { text: 'dadmom' } },
    { title: 'Being off by one after growing', text: 'When the loop stops, `left` and `right` already stand on letters that do not belong to the piece any more. It goes from `left + 1` to `right - 1`, and its length is `right - left - 1`.' },
  ],
  questions: [
    { q: 'Is there a way in linear time?', a: 'Yes, Manacher\'s algorithm. It reuses what it found around earlier middles: inside a long palindrome the right half mirrors the left one, so most middles do not have to start from nothing. For 2,000 letters it is not worth the longer code.' },
    { q: 'Why are there 2n − 1 middles?', a: 'A text of n letters has n letters and n − 1 gaps between them. Each palindrome has exactly one of these as its middle, so no other place has to be tried.' },
    { q: 'What if letters may be left out in between?', a: 'Then it is another question, the longest palindromic subsequence. There a table over start and end is filled, in which the longer side wins when the two outer letters differ.' },
    { q: 'How do I count all palindromes in a text?', a: 'Grow from every middle in the same way and add one for every successful step. Each step outwards is one more palindrome with this middle.' },
    { q: 'How do I ignore spaces and capital letters?', a: 'Make a clean copy first, with small letters only, and remember for each letter where it stood in the original. Search the copy, then cut the piece out of the original.' },
  ],
  related: ['longest-stretch-without-repeats', 'longest-increasing-subsequence'],
}
