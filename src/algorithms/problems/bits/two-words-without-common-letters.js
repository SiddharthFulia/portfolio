const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const lettersOf = (words) => [...new Set(words.join(''))].sort()
const twice = (word) => [...new Set(word)].filter((x) => word.split(x).length > 2)
const share = (a, b) => [...new Set(a)].filter((x) => b.includes(x)).sort()
const ABC = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 632,
  title: 'Two words without common letters',
  also: ['maximum product of word lengths', 'words with no common letters', 'bitmask of letters'],
  level: 'medium',
  tags: ['bitmask', 'bit tricks', 'hash set'],
  topics: ['hash-tables'],
  about: 'Find two words that share no letter and whose lengths make the largest product.',

  task: [
    'A weaver hides two words in every rug. One runs along the top edge, the other down the left side, with one square of the pattern for each letter. So 6 letters and 4 letters make a rug of 24 squares.',
    'Every letter stands for a colour, and no colour may be on both edges: the two words must not have a single letter in common. Inside a word a letter may come several times. You get the list `words`. Return the number of squares of the largest rug that can be made of two of them, or 0 if no two words fit together.',
  ],
  call: {
    name: 'largestRug',
    takes: { words: { type: 'string[]', label: 'Words', least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
    valid({ words }) {
      const odd = words.find((w) => !/^[a-z]{1,40}$/.test(w))
      if (odd !== undefined) return `Words: “${odd.slice(0, 20)}” does not work, each word has 1 to 40 small letters from a to z.`
    },
  },
  examples: [
    { in: { words: ['planet', 'tap', 'lesson', 'potato', 'lens'] }, out: 24, why: '“potato” and “lens” have no letter in common, and 6 · 4 is 24. The three long words all share a letter with each other.' },
    { in: { words: ['book', 'tent', 'sky'] }, out: 16, why: '“book” and “tent” fit. The two letters o and the two letters t count as often as they stand there: 4 · 4 is 16.' },
    { in: { words: ['tap', 'apt', 'pat'] }, out: 0, why: 'All three are made of the same letters, so no two of them can share a rug.' },
  ],
  limits: [
    { is: '1 to 1,000 words', so: 'That makes up to 499,500 pairs. Each of them may be looked at, as long as one look is short.' },
    { is: '1 to 40 small letters in each word', so: 'Going through the letters again for every pair makes up to 20 million steps. But only 26 letters exist, and that is few.', met: ({ words }) => words.some((w) => w.length === 40) },
  ],
  hints: [
    'For every pair you ask the same question: is there a letter that both words have? What could you find out about each word once, before you look at the pairs?',
    'The order of the letters does not matter, nor how often one comes. All that is left of a word is 26 answers: is there an a, is there a b, and so on.',
    'Write these 26 answers as a row of ones and zeros, that is as one number. What does `&` of two such numbers say?',
  ],
  asks: {
    views: { words: { type: 'set', label: 'the words' }, rug: { type: 'grid', label: 'a rug: one word on top, one at the side' } },
    *steps({ words }) {
      const draw = (say, side, top, tone, look) => {
        const bad = share(side, top), good = !bad.length
        const cells = [...side].flatMap((a, r) => [...top].flatMap((b, c) => (good || (bad.includes(a) && a === b) ? [[r, c]] : [])))
        return { say, words: { cells: words, tone }, rug: { rows: [...side].map(() => [...top].map(() => '')), top: [...top], left: [...side], tone: { [look]: cells } } }
      }
      yield draw('Five words are given. Two of them make a rug: here “tap” is on top and “lens” at the side.', 'lens', 'tap', { now: ['tap', 'lens'] }, 'now')
      yield draw('The rug has as many squares as the two lengths multiplied: 3 · 4 is 12.', 'lens', 'tap', { now: ['tap', 'lens'] }, 'now')
      yield draw('“planet” and “lesson” would make 36 squares. But l, e and n are in both words, so this rug is not allowed.', 'lesson', 'planet', { bad: ['planet', 'lesson'] }, 'bad')
      yield draw('“potato” and “lens” have no common letter. That o and t come twice in “potato” does no harm.', 'lens', 'potato', { good: ['potato', 'lens'] }, 'good')
      yield draw('No other two words make a larger rug. Return 24, the number of squares, and not the words.', 'lens', 'potato', { good: ['potato', 'lens'] }, 'good')
    },
  },
  hidden: [
    { name: 'A single word', in: { words: ['alone'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The same word twice', in: { words: ['sun', 'sun'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two double letters', in: { words: ['noon', 'pet'] }, breaks: 'Code that adds the lamps instead of switching them on.', catches: ['Multiplies the numbers of different letters', 'Adds the lamps instead of switching them on'] },
    { name: 'One letter each', in: { words: ['a', 'b', 'c'] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'The first and the last letter of all', in: { words: ['azaz', 'fun', 'by'] }, breaks: 'Code that multiplies the numbers of different letters.', catches: ['Multiplies the numbers of different letters'] },
    { name: 'Many equal letters', in: { words: ['mmmmmmm', 'mmmm', 'mn'] }, breaks: 'Code that adds the lamps instead of switching them on.', catches: ['Adds the lamps instead of switching them on'] },
    { name: 'Two shorter words win', in: { words: ['marmalade', 'salt', 'pie'] }, breaks: 'Code that looks only for a partner of the longest word, or that compares only letters at the same place.', catches: ['Looks only for a partner of the longest word', 'Compares only letters at the same place'] },
    { name: 'Only the letter a in common', in: { words: ['banana', 'pal'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All 26 letters in one word', in: { words: ['abcdefghijklmnopqrstuvwxyz', 'zoo', 'ivy', 'a', 'b', 'c', 'd'] }, breaks: 'Code that looks only for a partner of the longest word, or that compares only letters at the same place.', catches: ['Looks only for a partner of the longest word', 'Multiplies the numbers of different letters', 'Compares only letters at the same place'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Code that multiplies the numbers of different letters.', catches: ['Multiplies the numbers of different letters'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Code that multiplies the numbers of different letters.', catches: ['Multiplies the numbers of different letters'] },
  ],
  random(r, n) {
    if (!n) return { words: range(0, r.int(1, 6)).map(() => r.word(r.int(1, 6), r.shuffle([...'abcdefgh']).slice(0, r.int(1, 4)).join(''))) }
    return { words: range(0, n).map(() => r.word(r.int(1, 40), r.shuffle([...ABC]).slice(0, r.int(1, 12)).join(''))) }
  },
  // Every second word has only letters of the first half, all others only of the second half
  worst: (n) => ({ words: range(0, n).map((i) => (i % 2 ? ABC.slice(13) : ABC.slice(0, 13)).repeat(4).slice(i % 13, (i % 13) + 40 - (i % 9))) }),

  approaches: [
    {
      id: 'letter-by-letter',
      name: 'Compare letter by letter',
      time: 'O(n · L)', space: 'O(1)', growth: false,
      cost: 'L is the number of letters in all words together. For each of the n words you go through the letters of all words behind it. The set of letters never has more than 26 entries.',
      idea: [
        'Take each word in turn and note its letters in a set. Then go through all words behind it, letter by letter, and look whether a letter is in the set.',
        'If none is, the two words fit together. Multiply their lengths and keep the largest result.',
      ],
      right: 'Every two words meet once, when the one further ahead is the first word. They are allowed exactly when no letter of the second word is in the set of the first, and that is what is tested. The largest product of all allowed pairs is kept.',
      use: 'For a few hundred short words, or when the letters can be anything and not only 26 of them.',
      views: { bits: { type: 'grid', label: 'the letters of the words' } },
      *steps({ words }) {
        const draw = (at, say, best, tone) => ({ at, say, vars: { best }, bits: { rows: words.map((w) => [...w]), tone } })
        const line = (r) => [...words[r]].map((_, c) => [r, c])
        let best = 0
        yield draw('begin', words.length > 1 ? 'Look at every two words. No rug has been found yet, so the best is 0.' : 'There is only one word, and a rug needs two.', best, {})
        for (let i = 0; i < words.length - 1; i++) {
          yield draw('first', `Take “${words[i]}” and note its letters: ${new Set(words[i]).size > 9 ? `${new Set(words[i]).size} different ones` : listed([...new Set(words[i])].sort())}. Now compare it with every word below.`, best, { gone: range(0, i).flatMap(line), now: line(i) })
          for (let j = i + 1; j < words.length; j++) {
            const bad = share(words[i], words[j]), size = words[i].length * words[j].length, better = !bad.length && size > best
            if (better) best = size
            yield draw(bad.length ? 'check' : ['check', 'fit'], bad.length ? `“${words[j]}” has the ${bad.length > 1 ? 'letters' : 'letter'} ${listed(bad)} as well. These two cannot share a rug.` : `“${words[j]}” has none of these letters. ${words[i].length} · ${words[j].length} is ${size}, ${better ? 'the best so far' : `and the best stays ${best}`}.`, best, { gone: range(0, i).flatMap(line), now: line(i), good: bad.length ? [] : line(j), bad: [i, j].flatMap((r) => line(r).filter(([, c]) => bad.includes(words[r][c]))) })
          }
        }
        yield draw('done', best ? `Every two words were compared. The largest rug has ${best} squares.` : 'No two words fit together. The answer is 0.', best, {})
        return best
      },
      code: {
        python: `
def largest_rug(words):
    best = 0                                      #@ begin
    for i in range(len(words)):
        letters = set(words[i])                   #@ first
        for j in range(i + 1, len(words)):
            fits = True
            for letter in words[j]:
                if letter in letters:             #@ check
                    fits = False
            if fits:
                best = max(best, len(words[i]) * len(words[j]))   #@ fit
    return best                                   #@ done
`,
        js: `
function largestRug(words) {
  let best = 0;                                   //@ begin
  for (let i = 0; i < words.length; i++) {
    const letters = new Set(words[i]);            //@ first
    for (let j = i + 1; j < words.length; j++) {
      let fits = true;
      for (const letter of words[j]) {
        if (letters.has(letter)) fits = false;    //@ check
      }
      if (fits) {
        best = Math.max(best, words[i].length * words[j].length);   //@ fit
      }
    }
  }
  return best;                                    //@ done
}
`,
        java: `
class Solution {
  static int largestRug(String[] words) {
    int best = 0;                                 //@ begin
    for (int i = 0; i < words.length; i++) {
      boolean[] letters = new boolean[26];
      for (int k = 0; k < words[i].length(); k++) {
        letters[words[i].charAt(k) - 'a'] = true; //@ first
      }
      for (int j = i + 1; j < words.length; j++) {
        boolean fits = true;
        for (int k = 0; k < words[j].length(); k++) {
          if (letters[words[j].charAt(k) - 'a']) fits = false;   //@ check
        }
        if (fits) {
          best = Math.max(best, words[i].length() * words[j].length());   //@ fit
        }
      }
    }
    return best;                                  //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int largestRug(const vector<string>& words) {
  int best = 0;                                   //@ begin
  for (size_t i = 0; i < words.size(); i++) {
    bool letters[26] = {};
    for (char letter : words[i]) letters[letter - 'a'] = true;   //@ first
    for (size_t j = i + 1; j < words.size(); j++) {
      bool fits = true;
      for (char letter : words[j]) {
        if (letters[letter - 'a']) fits = false;  //@ check
      }
      if (fits) {
        best = max(best, (int)(words[i].size() * words[j].size()));   //@ fit
      }
    }
  }
  return best;                                    //@ done
}
`,
      },
    },
    {
      id: 'a-row-of-lamps',
      name: 'Turn each word into a row of 26 lamps',
      time: 'O(L + n²)', space: 'O(n)', growth: false,
      cost: 'L is the number of letters in all words together. Each letter is read once. After that a pair takes one step, whether the words have 3 letters or 40.',
      idea: [
        'Give each letter of the alphabet a lamp: a is worth 1, b is worth 2, c is worth 4, and so on up to z. A word switches on the lamps of its letters. So each word becomes one number, and a 1 in it means that this letter occurs.',
        'Now put the rows of two words below each other. `&` leaves a lamp on only where both rows have one, and that is a letter which both words have. If the result is 0, they have none in common.',
      ],
      right: 'A row says for every letter whether it occurs, and nothing else is needed for the question. `|` switches a lamp on that may be on already, so a letter that comes twice changes nothing. `&` compares all 26 columns at once, and it is 0 exactly when no column has two ones.',
      use: 'Whenever small sets have to be compared often: letters, days of the week, numbers in a puzzle. Up to 64 possible members fit into one number, in JavaScript up to 32.',
      views: { bits: { type: 'grid', label: 'one lamp for each letter that occurs' } },
      *steps({ words }) {
        const letters = lettersOf(words), n = words.length, blank = letters.map(() => ''), row = (w) => letters.map((x) => (w.includes(x) ? 1 : 0))
        const draw = (at, say, best, seen, both, tone) => ({ at, say, vars: { best }, bits: { rows: [...words.map((w, r) => (r < seen ? row(w) : blank)), both], top: letters, left: [...words, 'both'], tone } })
        const line = (r) => letters.map((_, c) => [r, c]), ones = (r) => line(r).filter(([, c]) => words[r].includes(letters[c]))
        let best = 0
        yield draw('begin', `Each letter gets a lamp. ${letters.length < 26 ? `${26 - letters.length} letters do not occur, so ${26 - letters.length === 1 ? 'its lamp stays' : 'their lamps stay'} off and ${26 - letters.length === 1 ? 'is' : 'are'} not in the picture.` : 'All 26 letters occur here.'}`, best, 0, blank, {})
        for (const [i, w] of words.entries()) {
          const more = twice(w)
          yield draw('lamps', `“${w}” switches on the lamps of its letters. ${more.length ? `${listed(more)} ${more.length > 1 ? 'come' : 'comes'} more than once, but a lamp can only be on.` : `That makes ${count(new Set(w).size, 'lamp')}.`}`, best, i + 1, blank, { now: ones(i) })
        }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const bad = share(words[i], words[j]), cols = bad.map((x) => letters.indexOf(x)), size = words[i].length * words[j].length, better = !bad.length && size > best
            if (better) best = size
            yield draw(bad.length ? 'both' : ['both', 'fit'], bad.length ? `“${words[i]}” and “${words[j]}”: ${bad.length > 1 ? `the lamps ${listed(bad)} are` : `the lamp ${bad[0]} is`} on in both rows. So they do not fit.` : `“${words[i]}” and “${words[j]}”: no column has two ones, so they fit. ${words[i].length} · ${words[j].length} is ${size}, ${better ? 'the best so far' : `and the best stays ${best}`}.`, best, n, letters.map((x) => (bad.includes(x) ? 1 : 0)), { gone: range(0, n).filter((r) => r !== i && r !== j).flatMap(line), now: ones(i), pair: ones(j), bad: cols.flatMap((c) => [[i, c], [j, c], [n, c]]), good: bad.length ? [] : line(n) })
          }
        }
        yield draw('done', best ? `Every two rows were compared. The largest rug has ${best} squares.` : `${n > 1 ? 'No two words fit together' : 'One word alone makes no rug'}. The answer is 0.`, best, n, blank, {})
        return best
      },
      code: {
        python: `
def largest_rug(words):
    rows = []                                     #@ begin
    for word in words:
        row = 0
        for letter in word:
            row |= 1 << ord(letter) - ord("a")    #@ lamps
        rows.append(row)
    best = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            if rows[i] & rows[j] == 0:            #@ both
                best = max(best, len(words[i]) * len(words[j]))   #@ fit
    return best                                   #@ done
`,
        js: `
function largestRug(words) {
  const rows = [];                                //@ begin
  for (const word of words) {
    let row = 0;
    for (const letter of word) {
      row |= 1 << (letter.charCodeAt(0) - 97);    //@ lamps
    }
    rows.push(row);
  }
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if ((rows[i] & rows[j]) === 0) {            //@ both
        best = Math.max(best, words[i].length * words[j].length);   //@ fit
      }
    }
  }
  return best;                                    //@ done
}
`,
        java: `
class Solution {
  static int largestRug(String[] words) {
    int[] rows = new int[words.length];           //@ begin
    for (int i = 0; i < words.length; i++) {
      for (char letter : words[i].toCharArray()) {
        rows[i] |= 1 << (letter - 'a');           //@ lamps
      }
    }
    int best = 0;
    for (int i = 0; i < words.length; i++) {
      for (int j = i + 1; j < words.length; j++) {
        if ((rows[i] & rows[j]) == 0) {           //@ both
          best = Math.max(best, words[i].length() * words[j].length());   //@ fit
        }
      }
    }
    return best;                                  //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int largestRug(const vector<string>& words) {
  vector<int> rows(words.size());                 //@ begin
  for (size_t i = 0; i < words.size(); i++) {
    for (char letter : words[i]) {
      rows[i] |= 1 << (letter - 'a');             //@ lamps
    }
  }
  int best = 0;
  for (size_t i = 0; i < words.size(); i++) {
    for (size_t j = i + 1; j < words.size(); j++) {
      if ((rows[i] & rows[j]) == 0) {             //@ both
        best = max(best, (int)(words[i].size() * words[j].size()));   //@ fit
      }
    }
  }
  return best;                                    //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only for a partner of the longest word',
      js: `
function largestRug(words) {
  const long = words.reduce((a, b) => (b.length > a.length ? b : a));
  let best = 0;
  for (const word of words) {
    if (![...word].some((x) => long.includes(x))) best = Math.max(best, word.length * long.length);
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies the numbers of different letters',
      js: `
function largestRug(words) {
  const sets = words.map((word) => new Set(word));
  let best = 0;
  for (const a of sets) {
    for (const b of sets) {
      if (![...a].some((x) => b.has(x))) best = Math.max(best, a.size * b.size);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Adds the lamps instead of switching them on',
      js: `
function largestRug(words) {
  const rows = words.map((word) => {
    let row = 0;
    for (const letter of word) row += 1 << (letter.charCodeAt(0) - 97);
    return row;
  });
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if ((rows[i] & rows[j]) === 0) best = Math.max(best, words[i].length * words[j].length);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Compares only letters at the same place',
      js: `
function largestRug(words) {
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if (![...words[i]].some((x, k) => x === words[j][k])) best = Math.max(best, words[i].length * words[j].length);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Holding on to the longest word', text: 'A long word has many letters, so it often fits with nobody. “planet” has no partner here, but “tap” and “lens” make 12 squares.', wrong: 'Looks only for a partner of the longest word', shows: { words: ['planet', 'tap', 'lens'] } },
    { title: 'Taking the number of lamps for the length', text: 'The row of lamps forgets how often a letter comes. “book” has 3 lamps but 4 letters. Keep the word or its length beside the row.', wrong: 'Multiplies the numbers of different letters', shows: { words: ['book', 'tent'] } },
    { title: 'Using + instead of |', text: 'Adding the same lamp twice carries into the next column: two letters n switch n off and o on. Then “noon” seems to hold a p, and “pet” no longer fits. `|` leaves a lamp on that is on already.', wrong: 'Adds the lamps instead of switching them on', shows: { words: ['noon', 'pet'] } },
    { title: 'Comparing place by place', text: '“tap” and “apt” have different letters at every place and still are made of the same ones. A common letter counts wherever it stands.', wrong: 'Compares only letters at the same place', shows: { words: ['tap', 'apt'] } },
  ],
  questions: [
    { q: 'Why & and not ^ to compare two rows?', a: '`^` shows where the rows are different, and for two words that fit it is not 0. Asked for is a letter that is on in both, and just this column survives `&`.' },
    { q: 'What if there are capital letters or other signs too?', a: 'Up to 64 different signs still fit into one number of 64 bits, one place for each. In JavaScript `&` sees only 32 places of a plain number, so take a BigInt there. For more take several numbers or a ready bit set. If only few signs occur, number them in the order in which they come up.' },
    { q: 'Can I avoid looking at every pair?', a: 'Often. Words with the same lamps are the same for this question, so keep only the longest one of them in a map. Or sort the words by length, the longest first, and stop a row as soon as the product is not larger than the best one.' },
    { q: 'Is it safe that z is worth 33,554,432?', a: 'Yes. All 26 lamps together are 67,108,863, and an `int` goes up to more than 2 billion. In Python the numbers may be as long as you like.' },
    { q: 'How do I find words that use exactly the same letters?', a: 'Compare the rows for being equal: `rows[i] == rows[j]`. If it matters how often each letter comes, a row of lamps is not enough. Then sort the letters of the word or count them.' },
  ],
  related: ['how-many-ones-in-base-two', 'all-selections-of-a-list'],
}
