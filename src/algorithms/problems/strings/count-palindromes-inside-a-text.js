const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 212,
  title: 'Count the palindromes inside a text',
  known: ['palindromic substrings'],
  also: ['number of palindromic substrings', 'count mirror words'],
  level: 'medium',
  tags: ['two pointers', 'dynamic programming', 'counting'],
  topics: ['arrays'],
  about: 'How many pieces of a text read the same in both directions? Pieces at different places count separately.',

  task: [
    'Cut any piece without gaps out of a `text`. If it reads the same from the left and from the right, it is a palindrome. A single letter is one too, although nobody is surprised by it.',
    'Return how many of all pieces are palindromes. A piece is given by the places where it begins and ends. So the same word at two places counts twice.',
  ],
  call: {
    name: 'countPalindromes',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 2000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'cocoon' }, out: 9, why: 'Six single letters, then “coc”, “oco” and “oo”. The three o are three pieces, because they stand at different places.' },
    { in: { text: 'zzzz' }, out: 10, why: 'Each piece is a palindrome here: four with one letter, three with two, two with three, and the whole text.' },
    { in: { text: 'garden' }, out: 6, why: 'No letter comes twice, so only the single letters count.' },
  ],
  limits: [
    { is: '1 to 2,000 letters', so: 'That makes 2 million pieces. Reading each of them letter by letter can take more than 600 million steps.' },
    { is: 'Letters, digits, signs and spaces', so: 'A sign counts like a letter. The answer stays below 3 million, so 32 bits are enough.', met: ({ text }) => /[a-z]/.test(text) && /\d/.test(text) && / /.test(text) && /[-+.,]/.test(text) },
  ],
  hints: [
    'Take the first and the last letter off a palindrome. What do you know about the piece that is left?',
    'So the palindromes with the same middle lie inside each other like rings. How many of them are there around one middle?',
    'A middle can be a letter or a gap between two letters. Go outwards from each and add one for every step that works.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, span) => ({ say, text: { cells: text, tone, span: span ? { piece: span } : {} } })
      yield draw('You get a text and look at all its pieces without gaps.')
      yield draw('Each single letter reads the same in both directions. That makes six.', { good: range(0, 6) })
      yield draw('“coc” reads the same from the right, so it counts.', { good: [0, 1, 2] }, [0, 2])
      yield draw('“oco” shares two letters with it. It is another piece, so it counts as well.', { good: [1, 2, 3] }, [1, 3])
      yield draw('“ocoo” begins and ends with o, but from the right it reads “ooco”. It does not count.', { bad: [1, 2, 3, 4] }, [1, 4])
      yield draw('“oo” is the last one.', { good: [3, 4] }, [3, 4])
      yield draw('Asked for is the number of all these pieces: 6 + 3 = 9.')
    },
  },
  cases: [
    { name: 'One letter', in: { text: 'q' } },
    { name: 'Two equal letters', in: { text: 'ee' } },
    { name: 'Two different letters', in: { text: 'no' } },
    { name: 'The whole text is one', in: { text: 'rotator' } },
    { name: 'Rings around a gap', in: { text: 'xabbay' } },
    { name: 'The same palindrome twice', in: { text: 'dad+dad' } },
    { name: 'Equal ends, different inside', in: { text: 'abca' } },
    { name: 'Digits, a sign and a space', in: { text: 'on 1.1 no' } },
    { name: 'Capital and small letters differ', in: { text: 'Anna' } },
  ],
  large: [100, 2000],
  random(r, n = r.int(1, 8)) {
    return { text: r.word(n, r.pick(['ab', 'aab', 'abc', 'abcd'])) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'every-piece',
      name: 'Check every piece',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n · (n + 1) / 2 pieces. If all letters are equal, no check ends early, and each one compares half of its letters.',
      idea: [
        'Take every start, and for every start every end that is not in front of it. Each pair is one piece.',
        'Compare the first letter of the piece with the last, then go one step inwards on both sides. If two letters differ, it is no palindrome. If the two places meet, add one.',
      ],
      right: 'Every piece has one start and one end, so each comes up once and none is counted twice. Reading backwards puts the last letter where the first one was, and so on. So a piece is a palindrome exactly when all these pairs are equal, and they are all compared.',
      use: 'For texts of some hundred letters, or to check a faster way.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        const n = text.length
        let count = 0
        for (let start = 0; start < n; start++) {
          for (let end = start; end < n; end++) {
            let left = start, right = end
            while (left < right && text[left] === text[right]) { left++; right-- }
            const good = left >= right, piece = text.slice(start, end + 1), pairs = range(0, left - start).flatMap((k) => [start + k, end - k])
            if (good) count++
            const say = good
              ? `“${piece}” ${start === end ? 'is a single letter' : 'reads the same from both sides'}. That makes ${count}.`
              : `“${piece}”: ${pairs.length ? 'the outer letters are equal, but further inside ' : ''}${text[left]} and ${text[right]} differ. It does not count.`
            yield { at: ['piece', ...(pairs.length ? ['fit'] : []), ...(good ? ['count'] : [])], say, vars: { start, end, count }, text: { cells: text, span: { piece: [start, end] }, tone: good ? { good: range(start, end + 1) } : { pair: pairs, bad: [left, right] } } }
          }
        }
        yield { at: 'end', say: `Every start was tried with every end. The answer is ${count}.`, vars: { count }, text: { cells: text, span: {}, tone: {} } }
        return count
      },
      code: {
        python: `
def count_palindromes(text):
    count = 0
    for start in range(len(text)):
        for end in range(start, len(text)):
            left, right = start, end                            #@ piece
            while left < right and text[left] == text[right]:   #@ piece
                left += 1                                       #@ fit
                right -= 1
            if left >= right:
                count += 1                                      #@ count
    return count                                                #@ end
`,
        js: `
function countPalindromes(text) {
  let count = 0;
  for (let start = 0; start < text.length; start++) {
    for (let end = start; end < text.length; end++) {
      let left = start, right = end;                            //@ piece
      while (left < right && text[left] === text[right]) {      //@ piece
        left++;                                                 //@ fit
        right--;
      }
      if (left >= right) count++;                               //@ count
    }
  }
  return count;                                                 //@ end
}
`,
        java: `
class Solution {
  static int countPalindromes(String text) {
    int count = 0;
    for (int start = 0; start < text.length(); start++) {
      for (int end = start; end < text.length(); end++) {
        int left = start, right = end;                          //@ piece
        while (left < right && text.charAt(left) == text.charAt(right)) {   //@ piece
          left++;                                               //@ fit
          right--;
        }
        if (left >= right) count++;                             //@ count
      }
    }
    return count;                                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countPalindromes(const string& text) {
  int n = text.size(), count = 0;
  for (int start = 0; start < n; start++) {
    for (int end = start; end < n; end++) {
      int left = start, right = end;                            //@ piece
      while (left < right && text[left] == text[right]) {       //@ piece
        left++;                                                 //@ fit
        right--;
      }
      if (left >= right) count++;                               //@ count
    }
  }
  return count;                                                 //@ end
}
`,
      },
    },
    {
      id: 'one-row-of-answers',
      name: 'Remember which pieces ended one letter earlier',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One comparison and one look into the row for each of the n² / 2 pieces. The row has one place for each start, and no full table of starts and ends is needed.',
      idea: [
        'Whether “ocoo” is a palindrome depends on two things: its outer letters, and the piece “co” between them. That inner piece ends one letter earlier.',
        'So let the end move through the text from left to right. For each start keep one entry in a row: is the piece from there to the current end a palindrome? With the next end the row is written anew, and the old entry of the start behind says what the inside was.',
        'Going through the starts from left to right, the entry of the next start is still the old one when it is needed.',
      ],
      right: 'A piece of three letters or more is a palindrome exactly when its two outer letters are equal and the inside is a palindrome. The inside begins one place later and ends one place earlier, so it is the old entry of the next start. That entry is written over only after it was read. Pieces with one or two letters have no inside and depend on their letters alone.',
      use: 'When you want to do something with each palindrome that ends at a place, such as cutting a text into as few of them as possible.',
      views: { text: { type: 'row', label: 'text' }, row: { type: 'row', label: 'palindrome from this start to the end?', index: false } },
      *steps({ text }) {
        const n = text.length, row = Array(n).fill('')
        let count = 0
        yield { at: 'begin', say: 'Below each start there will stand yes or no: is the piece from here to the current end a palindrome?', vars: { count }, text: { cells: text }, row: { cells: row } }
        for (let end = 0; end < n; end++) {
          for (let start = 0; start <= end; start++) {
            const equal = text[start] === text[end], long = end - start > 1, inside = row[start + 1], piece = text.slice(start, end + 1)
            const good = equal && (!long || inside === 'yes')
            row[start] = good ? 'yes' : 'no'
            if (good) count++
            const say = start === end ? `“${piece}” is a single letter, so yes. That makes ${count}.`
              : !equal ? `“${piece}”: ${text[start]} and ${text[end]} differ, so no.`
                : !long ? `“${piece}”: two equal letters with nothing between them, so yes. That makes ${count}.`
                  : `“${piece}”: the outer letters are equal. The entry of the next start still speaks of “${text.slice(start + 1, end)}” and says ${inside}. ${good ? `So yes, that makes ${count}` : 'So no'}.`
            yield { at: good ? ['entry', 'count'] : 'entry', say, vars: { start, end, count }, text: { cells: text, at: { start, end }, tone: { [good ? 'good' : equal ? 'pair' : 'bad']: [start, end], kept: range(start + 1, end) } }, row: { cells: row, tone: { [good ? 'good' : 'bad']: [start], ...(equal && long ? { pair: [start + 1] } : {}) } } }
          }
        }
        yield { at: 'end', say: `The end has reached the last letter. The word yes was written ${count === 1 ? 'once' : `${count} times`}, and that is the answer.`, vars: { count }, text: { cells: text, at: {}, tone: {} }, row: { cells: row, tone: {} } }
        return count
      },
      code: {
        python: `
def count_palindromes(text):
    row = [False] * len(text)                                   #@ begin
    count = 0
    for end in range(len(text)):
        for start in range(end + 1):
            equal = text[start] == text[end]                    #@ entry
            row[start] = equal and (end - start < 2 or row[start + 1])   #@ entry
            if row[start]:
                count += 1                                      #@ count
    return count                                                #@ end
`,
        js: `
function countPalindromes(text) {
  const row = new Array(text.length).fill(false);               //@ begin
  let count = 0;
  for (let end = 0; end < text.length; end++) {
    for (let start = 0; start <= end; start++) {
      const equal = text[start] === text[end];                  //@ entry
      row[start] = equal && (end - start < 2 || row[start + 1]);   //@ entry
      if (row[start]) count++;                                  //@ count
    }
  }
  return count;                                                 //@ end
}
`,
        java: `
class Solution {
  static int countPalindromes(String text) {
    boolean[] row = new boolean[text.length()];                 //@ begin
    int count = 0;
    for (int end = 0; end < text.length(); end++) {
      for (int start = 0; start <= end; start++) {
        boolean equal = text.charAt(start) == text.charAt(end);   //@ entry
        row[start] = equal && (end - start < 2 || row[start + 1]);   //@ entry
        if (row[start]) count++;                                //@ count
      }
    }
    return count;                                               //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPalindromes(const string& text) {
  int n = text.size(), count = 0;
  vector<char> row(n, false);                                   //@ begin
  for (int end = 0; end < n; end++) {
    for (int start = 0; start <= end; start++) {
      bool equal = text[start] == text[end];                    //@ entry
      row[start] = equal && (end - start < 2 || row[start + 1]);   //@ entry
      if (row[start]) count++;                                  //@ count
    }
  }
  return count;                                                 //@ end
}
`,
      },
    },
    {
      id: 'rings-around-a-middle',
      name: 'Count the rings around every middle',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are 2n − 1 middles. Around each one the walk stops at the first pair that differs, so a text without many palindromes takes only about 3n comparisons.',
      idea: [
        'Palindromes with the same middle lie inside each other: “o”, then “coc” and so on. Each has one letter more on both sides.',
        'So start at a middle and go outwards. As long as the two new letters are equal, there is one more palindrome, so add one. At the first pair that differs stop, because no larger one can follow.',
        'With “oo” the middle is the gap between the letters. So do the same from every gap, beginning with the letters left and right of it.',
      ],
      right: 'Each palindrome has one middle, a letter if its length is odd, a gap if it is even. So it can only be counted from there, and that once. It is counted for sure: everything inside it around the same middle is a palindrome too, so the walk does not stop before it.',
      use: 'The usual answer. It needs no memory, and it is quick when the text has few palindromes.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        const n = text.length
        let count = 0
        yield { at: 'begin', say: n === 1 ? 'The text has one letter, so there is one middle.' : `Every palindrome has a middle and grows around it in rings. ${n} letters and ${n - 1} ${n === 2 ? 'gap' : 'gaps'} between them can be the middle.`, vars: { count }, text: { cells: text } }
        for (let middle = 0; middle < n; middle++) {
          for (const gap of [0, 1]) {
            if (gap && middle + 1 === n) continue
            let left = middle, right = middle + gap, rings = 0
            while (left >= 0 && right < n && text[left] === text[right]) { left--; right++; rings++ }
            count += rings
            const out = left < 0 || right >= n, inner = range(left + 1, right)
            const where = gap ? `The gap between ${text[middle]} and ${text[middle + 1]}` : `Middle ${text[middle]} at place ${middle}`
            const found = range(0, rings).map((k) => `“${text.slice(middle - k, middle + gap + k + 1)}”`).slice(-3).join(', ')
            const stop = out ? 'Then the text ends' : `Then ${text[left]} and ${text[right]} differ`
            const say = rings ? `${where}: ${rings > 3 ? `${rings} palindromes, the largest are ${found}` : found}. ${stop}, so it is ${rings} from here and ${count} in all.` : `${where}: they differ at once, so nothing is added. It stays at ${count}.`
            yield { at: rings ? ['middle', 'look', 'ring'] : ['middle', 'look'], say, vars: { middle, gap, count }, text: { cells: text, at: { left: left < 0 ? null : left, right }, tone: { good: inner, bad: out ? [] : [left, right] } } }
          }
        }
        yield { at: 'end', say: `Every middle has had its turn. There are ${count} palindromes.`.replace('are 1 palindromes', 'is 1 palindrome'), vars: { count }, text: { cells: text, at: {}, tone: {} } }
        return count
      },
      code: {
        python: `
def count_palindromes(text):
    n = len(text)
    count = 0                                                   #@ begin
    for middle in range(n):
        for gap in (0, 1):
            left, right = middle, middle + gap                  #@ middle
            while left >= 0 and right < n and text[left] == text[right]:   #@ look
                count += 1                                      #@ ring
                left -= 1
                right += 1
    return count                                                #@ end
`,
        js: `
function countPalindromes(text) {
  const n = text.length;
  let count = 0;                                                //@ begin
  for (let middle = 0; middle < n; middle++) {
    for (let gap = 0; gap < 2; gap++) {
      let left = middle, right = middle + gap;                  //@ middle
      while (left >= 0 && right < n && text[left] === text[right]) {   //@ look
        count++;                                                //@ ring
        left--;
        right++;
      }
    }
  }
  return count;                                                 //@ end
}
`,
        java: `
class Solution {
  static int countPalindromes(String text) {
    int n = text.length();
    int count = 0;                                              //@ begin
    for (int middle = 0; middle < n; middle++) {
      for (int gap = 0; gap < 2; gap++) {
        int left = middle, right = middle + gap;                //@ middle
        while (left >= 0 && right < n && text.charAt(left) == text.charAt(right)) {   //@ look
          count++;                                              //@ ring
          left--;
          right++;
        }
      }
    }
    return count;                                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countPalindromes(const string& text) {
  int n = text.size();
  int count = 0;                                                //@ begin
  for (int middle = 0; middle < n; middle++) {
    for (int gap = 0; gap < 2; gap++) {
      int left = middle, right = middle + gap;                  //@ middle
      while (left >= 0 && right < n && text[left] == text[right]) {   //@ look
        count++;                                                //@ ring
        left--;
        right++;
      }
    }
  }
  return count;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal palindromes only once',
      js: `
function countPalindromes(text) {
  const seen = new Set();
  for (let middle = 0; middle < text.length; middle++) {
    for (const from of [middle, middle + 1]) {
      let left = middle, right = from;
      while (left >= 0 && right < text.length && text[left] === text[right]) seen.add(text.slice(left--, ++right));
    }
  }
  return seen.size;
}
`,
    },
    {
      name: 'Goes outwards from letters only, never from a gap',
      js: `
function countPalindromes(text) {
  let count = 0;
  for (let middle = 0; middle < text.length; middle++) {
    for (let k = 0; middle - k >= 0 && middle + k < text.length && text[middle - k] === text[middle + k]; k++) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts only the largest one around each middle',
      js: `
function countPalindromes(text) {
  let count = text.length;
  for (let gap = 0; gap + 1 < text.length; gap++) {
    if (text[gap] === text[gap + 1]) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Compares only the two outer letters of a piece',
      js: `
function countPalindromes(text) {
  let count = 0;
  for (let start = 0; start < text.length; start++) {
    for (let end = start; end < text.length; end++) if (text[start] === text[end]) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the pieces into a set', text: 'A set keeps “dad” once, no matter how often it stands in the text. The task counts places, so “dad+dad” has two of them. Count while you walk and store nothing.', wrong: 'Counts equal palindromes only once', shows: { text: 'dad+dad' } },
    { title: 'Leaving out the gaps', text: 'A palindrome with an even number of letters has no letter in the middle. Whoever begins only at letters gets 4 for “anna” and misses “nn” and the whole word.', wrong: 'Goes outwards from letters only, never from a gap', shows: { text: 'anna' } },
    { title: 'Adding one for each middle', text: 'The walk outwards finds a new palindrome with every step, not only at its end. “rotator” has four of them around its middle a.', wrong: 'Counts only the largest one around each middle', shows: { text: 'rotator' } },
    { title: 'Writing the row in the wrong direction', text: 'In the second way the entry of the next start has to be the old one, from the end before. If you go through the starts from right to left, it has been written over already. Then you need a second row.' },
  ],
  questions: [
    { q: 'What is the largest possible answer?', a: 'All letters equal: then each of the n · (n + 1) / 2 pieces counts. For 2,000 letters that is 2,001,000. The smallest answer is n, for a text in which no letter meets its like.' },
    { q: 'Can it be done in linear time?', a: 'Yes. Manacher\'s algorithm gives the length of the longest palindrome around each middle in O(n). Around a letter with length k there are (k + 1) / 2 palindromes, around a gap k / 2. Add these up.' },
    { q: 'How many different palindromes can a text have?', a: 'At most n, one new one for each letter that is added at the end. A palindromic tree, also called eertree, holds them all and counts them in linear time.' },
    { q: 'Why is growing from the middle quicker than the row of entries?', a: 'Both take n² steps at worst. But the row fills all its places in any case, while the walk around a middle ends at the first pair that differs. In normal text that is mostly at once.' },
    { q: 'What if letters may be left out between two others?', a: 'Then subsequences are counted, a different task. It is solved with a table over start and end, where the counts of the two shorter pieces are added and the part they share is taken off again.' },
  ],
  related: ['longest-palindrome-inside-a-text'],
}
