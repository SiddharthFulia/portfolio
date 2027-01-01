const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const quoted = (xs) => listed(xs.map((x) => `“${x}”`))
const lettersSaid = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// Where a word stands when each letter takes the next copy, or null when it is not hidden in the text
const spots = (word, text) => { const at = []; let j = 0; for (const c of word) { const i = text.indexOf(c, j); if (i < 0) return null; at.push(i); j = i + 1 } return at }
// after[letter][j] counts the letters of second up to and with the next copy behind the first j. One more than there are: no copy is left
const copies = (first, second) => { const m = second.length, after = {}; for (const c of new Set(first)) { const row = Array(m + 1).fill(m + 1); for (let j = m - 1; j >= 0; j--) row[j] = second[j] === c ? j + 1 : row[j + 1]; after[c] = row } return after }

export default {
  rank: 5012,
  title: 'Shortest word hidden in one text but not in the other',
  also: ['shortest uncommon subsequence', 'shortest distinguishing subsequence', 'subsequence of one string but not of another', 'shortest absent subsequence'],
  level: 'hard',
  sections: ['dp-sequences', 'graph-search'],
  parts: { strings: 'compare-words', 'dp-sequences': 'first-tables', 'graph-search': 'states-as-points' },
  tags: ['dynamic programming', 'greedy', 'string matching'],
  topics: ['dp-lcs'],
  about: 'Two versions of a leaflet differ a little. Find the shortest word that can be left over in one of them when letters are crossed out.',

  task: [
    'You have printed two versions of a leaflet, `first` and `second`. Somebody on the phone holds one of them in hand, and you want to know which. So you name a word and ask: can you cross out letters so that just this word is left? The letters that stay keep their order, but they need not stand side by side.',
    'You need a word that can be left over in `first`, but not in `second`. Return how many letters the shortest one has. If every word that can be left over in `first` can also be left over in `second`, return -1.',
  ],
  call: {
    name: 'shortestWord',
    takes: {
      first: { type: 'string', label: 'First version', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 3000, most: 8 },
      second: { type: 'string', label: 'Second version', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 3000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: 'eteta', second: 'etatet' }, out: 3, why: '“tea” can be left over in the first text. In the second one no a comes behind t and e. All words of one or two letters from the first text are in the second one too.' },
    { in: { first: 'banana', second: 'bandana' }, out: -1, why: 'Cross out the d in the second text, and the whole first text is left. So every word from the first one is there as well.' },
    { in: { first: 'stream', second: 'steam' }, out: 1, why: 'The r alone is enough, as the second text has none.' },
  ],
  limits: [
    { is: 'first: 1 to 3,000 letters', so: 'A text of n letters can hide up to 2ⁿ words, so looking at all of them is out of the question.' },
    { is: 'second: 1 to 3,000 letters', so: 'There are about 9 million pairs of a place in the first text and one in the second. A few steps for each pair are fine.' },
    { is: 'Small letters from a to z', so: 'For each letter you can note beforehand where its next copy stands.' },
  ],
  hints: [
    'How do you check whether a single word is hidden in the second text? Each letter takes the next copy it can get. What is the only thing you have to remember when half of the word is done?',
    'Two words of the same length, both hidden in the first text up to the same place. One has used 5 letters of the second text, the other one 8. Which one is worth going on with?',
    'For words of k letters, note at each place of the first text how far into the second text such a word can push you. The row for k comes from the row for k − 1. When does the search end?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first version', index: false }, second: { type: 'row', label: 'second version', index: false } },
    *steps({ first, second }) {
      const draw = (say, a = {}, b = {}) => ({ say, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
      yield draw('Two texts that look alike. Which one does the person on the phone have?')
      yield draw('Ask for “eta”: cross out a t and an e in the first text, and it is left. The letters need not be neighbours.', { good: [0, 1, 4], gone: [2, 3] })
      yield draw('But “eta” can be left over in the second text too. That tells you nothing.', { good: [0, 1, 4], gone: [2, 3] }, { bad: [0, 1, 2], gone: [3, 4, 5] })
      yield draw('Ask for “tea”. In the first text it is there.', { good: [1, 2, 4], gone: [0, 3] })
      yield draw('In the second one the first t and the first e behind it stand here. No a follows.', { good: [1, 2, 4], gone: [0, 3] }, { kept: [1, 4], bad: [5] })
      yield draw('“tea” tells them apart, and no word of one or two letters does. Return 3.', { good: [1, 2, 4] })
    },
  },
  hidden: [
    { name: 'One equal letter each', in: { first: 'k', second: 'k' }, breaks: 'Giving the length of the first text when no word is found. The only word is “k”, and the second text has it.', catches: ['Gives the whole first text when there is none'] },
    { name: 'The same letters, another order', in: { first: 'ba', second: 'ab' }, breaks: 'Counting how often each letter occurs. The counts are equal, but “ba” is hidden only in the first text.', catches: ['Compares how often each letter occurs'] },
    { name: 'Three of a letter against two', in: { first: 'zzz', second: 'zaz' }, breaks: 'Looking for the next z from the place where the last one was found. Then one z serves for all three.', catches: ['Uses a letter of the second text twice'] },
    { name: 'The word has a gap', in: { first: 'cabb', second: 'abcab' }, breaks: 'Trying only letters that stand side by side. “cab” and “abb” are hidden in both texts, “cbb” only in the first.', catches: ['Takes only letters that stand side by side'] },
    { name: 'The furthest letter stands last', in: { first: 'ssi', second: 'si' }, breaks: 'Taking the letter that pushes furthest. That is the i, and behind it the first text is over. The answer is “ss”.', catches: ['Takes the letter that pushes furthest each time'] },
    { name: 'The second text is shorter', in: { first: 'aabab', second: 'abab' }, breaks: 'Answering with the difference in length. There is one letter more, but the shortest word has three.', catches: ['Takes the letter that pushes furthest each time', 'Takes only letters that stand side by side'] },
    { name: 'All of it is in the second text', in: { first: 'ace', second: 'dance' }, breaks: 'Searching a word that is new to the second text in any order. “ea” is missing there, but it is not hidden in the first text either.', catches: ['Forgets the order in the first text', 'Looks for a missing piece'] },
    { name: 'Largest size, one letter only', size: 3000, make: (r, n) => ({ first: 'e'.repeat(n), second: 'e'.repeat(n >> 1) }), want: ({ second }) => second.length + 1, breaks: 'Comparing which letters occur. Both texts have only the e, and the word needs one e more than the second text has.' },
    { name: 'Largest size, the same text twice', size: 3000, make: (r, n) => { const text = r.word(n, 'ab'); return { first: text, second: text } }, want: () => -1, breaks: 'Trying one word after the other. Two letters make over a million words of 20 letters, and none of them is the answer.', catches: ['every-word', 'Gives the whole first text when there is none'] },
    { name: 'Largest size, two letters by chance', size: 3000, make: (r, n) => ({ first: r.word(n, 'ab'), second: r.word(n, 'ab') }), breaks: 'Trying one word after the other. Here the shortest one has over a thousand letters.', catches: ['every-word'] },
    { name: 'Largest size, by chance', size: 3000, make: 'random', breaks: 'Trying one word after the other. With 26 letters there are over 11 million words of five letters, and the answer is much longer than that.', catches: ['every-word'] },
  ],
  // The second text is mostly the first one with a few letters put in, left out or exchanged
  random(r, n = r.int(1, 7)) {
    if (n > 8) return { first: r.word(n, 'abcdefghijklmnopqrstuvwxyz'), second: r.word(n, 'abcdefghijklmnopqrstuvwxyz') }
    const abc = r.pick(['ab', 'abc', 'abc', 'abcd']), first = r.word(n, abc), second = [...(r.chance(0.3) ? r.word(r.int(1, 8), abc) : first)]
    for (let t = r.int(0, 3); t > 0; t--) {
      const at = r.int(0, second.length - 1)
      if (r.chance(0.55) && second.length < 8) second.splice(at, 0, r.pick([...abc]))
      else if (at && r.chance(0.6)) [second[at - 1], second[at]] = [second[at], second[at - 1]]
      else if (second.length > 1) second.splice(at, 1)
    }
    return { first, second: second.join('') }
  },
  worst: (n) => ({ first: 'ab'.repeat(n).slice(0, n), second: 'ab'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'every-word',
      name: 'Try all words, the short ones first',
      time: 'O(26ᵏ · (n + m))', space: 'O(26ᵏ)',
      cost: 'k is the length of the answer. There are up to 26ᵏ words of k letters, and for each one both texts are read once. From about five letters on that is too much.',
      idea: [
        'Begin with the empty word and put each letter behind it. A word that is not hidden in the first text is dropped. One that is hidden in the first text but not in the second is the answer.',
        'All others are hidden in both texts. They are kept, and in the next round each of them gets one more letter.',
      ],
      right: 'If a word is hidden in the first text, then so is every beginning of it. So no word is lost when only hidden ones are made longer. The rounds go from short to long, and the first word that works is therefore a shortest one. If no word is left to be made longer, all of them have been checked.',
      use: 'For texts of up to ten letters, and to see the words themselves.',
      views: { first: { type: 'row', label: 'first version', index: false }, second: { type: 'row', label: 'second version', index: false }, words: { type: 'set', label: 'hidden in both, one letter longer' } },
      *steps({ first, second }) {
        const letters = [...new Set(first)].sort(), few = (xs) => (xs.length > 8 ? [...xs.slice(0, 8), `and ${xs.length - 8} more`] : xs)
        const draw = (longer, now = [], a = [], b = null) => ({ first: { cells: first, tone: { good: a } }, second: { cells: second, tone: b ? { bad: b } : {} }, words: { cells: few(longer), tone: { now: few(longer).filter((w) => now.includes(w)) } } })
        let words = ['']
        yield { at: 'begin', say: `The letters of the first text are ${listed(letters)}. Begin with the empty word.`, vars: {}, ...draw([]) }
        for (let size = 1; words.length; size++) {
          const longer = []
          for (const [n, word] of words.entries()) {
            const fresh = [], gone = []
            for (const c of letters) {
              const w = word + c, a = spots(w, first)
              if (!a) { gone.push(w); continue }
              if (!spots(w, second)) {
                let k = w.length
                while (k && !spots(w.slice(0, k), second)) k--
                yield { at: [...(n ? [] : ['round']), 'word', ...(gone.length ? ['skip'] : []), ...(fresh.length ? ['keep'] : []), 'both', 'found'], say: `“${w}” is hidden in the first text. In the second one ${k ? `only “${w.slice(0, k)}” is` : 'it is not'}. So the answer is ${size}.`, vars: {}, ...draw(longer, [], a, k ? spots(w.slice(0, k), second) : []) }
                return size
              }
              fresh.push(w); longer.push(w)
            }
            yield { at: [...(n ? [] : ['round']), 'word', ...(gone.length ? ['skip'] : []), ...(fresh.length ? ['both', 'keep'] : [])], say: `${word ? `Behind “${word}”` : 'One letter'}: ${fresh.length ? `${quoted(fresh)} ${fresh.length === 1 ? 'is' : 'are'} hidden in both texts.` : 'nothing can follow in the first text.'}${fresh.length && gone.length ? ` ${quoted(gone)} ${gone.length === 1 ? 'is' : 'are'} not in the first one.` : ''}`, vars: {}, ...draw(longer, fresh) }
          }
          words = longer
        }
        yield { at: 'end', say: 'No word is left to be made longer. Everything that is hidden in the first text is hidden in the second too. Return -1.', vars: {}, ...draw([]) }
        return -1
      },
      code: {
        python: `
def is_hidden(word, text):
    found = 0
    for letter in text:
        if found < len(word) and letter == word[found]:
            found += 1
    return found == len(word)

def shortest_word(first, second):
    letters = sorted(set(first))                         #@ begin
    words = ['']                                         #@ begin
    while words:                                         #@ round
        longer = []                                      #@ round
        for word in words:                               #@ word
            for letter in letters:                       #@ word
                new = word + letter                      #@ word
                if not is_hidden(new, first):            #@ word
                    continue                             #@ skip
                if not is_hidden(new, second):           #@ both
                    return len(new)                      #@ found
                longer.append(new)                       #@ keep
        words = longer
    return -1                                            #@ end
`,
        js: `
function isHidden(word, text) {
  let found = 0;
  for (let i = 0; i < text.length; i++) {
    if (found < word.length && text[i] === word[found]) found++;
  }
  return found === word.length;
}

function shortestWord(first, second) {
  const letters = [...new Set(first)].sort();            //@ begin
  let words = [''];                                      //@ begin
  while (words.length > 0) {                             //@ round
    const longer = [];                                   //@ round
    for (const word of words) {                          //@ word
      for (const letter of letters) {                    //@ word
        const next = word + letter;                      //@ word
        if (!isHidden(next, first)) continue;            //@ word skip
        if (!isHidden(next, second)) return next.length; //@ both found
        longer.push(next);                               //@ keep
      }
    }
    words = longer;
  }
  return -1;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isHidden(String word, String text) {
    int found = 0;
    for (int i = 0; i < text.length(); i++) {
      if (found < word.length() && text.charAt(i) == word.charAt(found)) found++;
    }
    return found == word.length();
  }

  static int shortestWord(String first, String second) {
    Set<Character> letters = new TreeSet<>();            //@ begin
    for (char letter : first.toCharArray()) letters.add(letter);   //@ begin
    List<String> words = List.of("");                    //@ begin
    while (!words.isEmpty()) {                           //@ round
      List<String> longer = new ArrayList<>();           //@ round
      for (String word : words) {                        //@ word
        for (char letter : letters) {                    //@ word
          String next = word + letter;                   //@ word
          if (!isHidden(next, first)) continue;          //@ word skip
          if (!isHidden(next, second)) return next.length();       //@ both found
          longer.add(next);                              //@ keep
        }
      }
      words = longer;
    }
    return -1;                                           //@ end
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <vector>
using namespace std;

bool isHidden(const string& word, const string& text) {
  size_t found = 0;
  for (char letter : text) {
    if (found < word.size() && letter == word[found]) found++;
  }
  return found == word.size();
}

int shortestWord(const string& first, const string& second) {
  set<char> letters(first.begin(), first.end());         //@ begin
  vector<string> words = {""};                           //@ begin
  while (!words.empty()) {                               //@ round
    vector<string> longer;                               //@ round
    for (const string& word : words) {                   //@ word
      for (char letter : letters) {                      //@ word
        string next = word + letter;                     //@ word
        if (!isHidden(next, first)) continue;            //@ word skip
        if (!isHidden(next, second)) return next.size(); //@ both found
        longer.push_back(next);                          //@ keep
      }
    }
    words = longer;
  }
  return -1;                                             //@ end
}
`,
      },
    },
    {
      id: 'rest-against-rest',
      name: 'Compare what is left of both texts',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'The table has a row for each of the n letters of the first text and a column for each place of the second. One comparison fills a cell. Only the current row is kept, and 26 rows with the next copies.',
      idea: [
        'Cut off the front of both texts and ask the same for what is left: how long is the shortest word that is hidden in this end of the first text, but not in that end of the second?',
        'The end of the first text begins with some letter. Either the word does without it: then the answer is the one for the end that is shorter by this letter. Or the word begins with it: then the second text has to go on behind its next copy, and the word is one letter longer than the rest of it.',
        'If the second text has no such copy left, the rest of the word is empty and the length is 1. Begin with the shortest end of the first text. The last row ends with both whole texts, and that is the answer.',
      ],
      right: 'Any word either uses the first letter of the end or it does not, so the better of the two cases is the best of all. Taking the nearest copy in the second text is right, because a word that is missing behind a later copy is only missing there. Whoever wants to show that a word is hidden takes the nearest one and keeps the most.',
      use: 'When you want the answer for all pairs of ends at once, for example to put the word together letter by letter.',
      views: { second: { type: 'row', label: 'second version', index: false }, table: { type: 'grid', look: 'table', label: 'shortest word for each pair of ends' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, none = n + 1, after = copies(first, second), say = (x) => (x > n ? '–' : x)
        let best = [...Array(m + 1).fill(none), 0]
        const rows = [best.slice(0, m + 1).map(say)], left = ['nothing'], top = range(0, m + 1).map(String)
        const draw = (tone = {}, arrows = [], low = {}) => ({ second: { cells: second, tone: low }, table: { rows: rows.map((r) => [...r]), left: [...left], top, tone, arrows } })
        yield { at: 'after', say: 'For each letter and each place of the second text, note where the next copy stands. That saves searching later.', vars: {}, ...draw() }
        yield { at: 'begin', say: 'A row for each end of the first text, a column for each number of letters cut off the second. From nothing no word can come, so the first row has dashes.', vars: {}, ...draw({ now: range(0, m + 1).map((j) => [0, j]) }) }
        for (let i = n - 1; i >= 0; i--) {
          const c = first[i], row = after[c], old = [...best], r = rows.length
          for (let j = 0; j <= m; j++) if (best[row[j]] + 1 < best[j]) best[j] = best[row[j]] + 1
          rows.push(best.slice(0, m + 1).map(say)); left.push(first.slice(i))
          const better = range(0, m + 1).filter((j) => best[j] < old[j]), to = row[0], off = to > m, take = old[to] + 1
          const text = `“${first.slice(i)}” against the whole second text: without the ${c} ${old[0] > n ? 'there is no word' : `it takes ${old[0]}`}. ${off ? `No ${c} is there at all, so “${c}” does it: 1.` : `With it, go on behind the ${c} at letter ${to}: ${take > n ? 'no word either' : `it takes ${take}`}.`}`
          yield { at: ['letter', 'each', ...(better.length ? ['take'] : [])], say: text, vars: {}, ...draw({ now: [[r, 0]], good: better.filter((j) => j).map((j) => [r, j]), pair: [[r - 1, 0], ...(off ? [] : [[r - 1, to]])] }, off ? [] : [[[r - 1, to], [r, 0]]], off ? { gone: range(0, m) } : { kept: range(0, to - 1), pair: [to - 1] }) }
        }
        yield { at: 'end', say: best[0] > n ? 'For both whole texts there is still a dash. No word tells them apart, so return -1.' : `The first cell of the last row belongs to both whole texts. The shortest word has ${lettersSaid(best[0])}.`, vars: {}, ...draw({ good: [[rows.length - 1, 0]] }) }
        return best[0] > n ? -1 : best[0]
      },
      code: {
        python: `
def next_copies(first, second):
    m, after = len(second), {}
    for letter in set(first):                            #@ after
        row = [m + 1] * (m + 1)                          #@ after
        for j in range(m - 1, -1, -1):                   #@ after
            row[j] = j + 1 if second[j] == letter else row[j + 1]   #@ after
        after[letter] = row                              #@ after
    return after

def shortest_word(first, second):
    n, m = len(first), len(second)
    after = next_copies(first, second)
    best = [n + 1] * (m + 1) + [0]                       #@ begin
    for letter in reversed(first):                       #@ letter
        row = after[letter]                              #@ letter
        for j in range(m + 1):                           #@ each
            if best[row[j]] + 1 < best[j]:               #@ each
                best[j] = best[row[j]] + 1               #@ take
    return best[0] if best[0] <= n else -1               #@ end
`,
        js: `
function nextCopies(first, second) {
  const m = second.length, after = {};
  for (const letter of new Set(first)) {                 //@ after
    const row = new Array(m + 1).fill(m + 1);            //@ after
    for (let j = m - 1; j >= 0; j--) {                   //@ after
      row[j] = second[j] === letter ? j + 1 : row[j + 1];      //@ after
    }
    after[letter] = row;                                 //@ after
  }
  return after;
}

function shortestWord(first, second) {
  const n = first.length, m = second.length;
  const after = nextCopies(first, second);
  const best = new Array(m + 2).fill(n + 1);             //@ begin
  best[m + 1] = 0;                                       //@ begin
  for (let i = n - 1; i >= 0; i--) {                     //@ letter
    const row = after[first[i]];                         //@ letter
    for (let j = 0; j <= m; j++) {                       //@ each
      if (best[row[j]] + 1 < best[j]) {                  //@ each
        best[j] = best[row[j]] + 1;                      //@ take
      }
    }
  }
  return best[0] <= n ? best[0] : -1;                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nextCopies(String second) {
    int m = second.length();
    int[][] after = new int[26][m + 1];                  //@ after
    for (int letter = 0; letter < 26; letter++) {        //@ after
      after[letter][m] = m + 1;                          //@ after
      for (int j = m - 1; j >= 0; j--) {                 //@ after
        boolean here = second.charAt(j) - 'a' == letter; //@ after
        after[letter][j] = here ? j + 1 : after[letter][j + 1];   //@ after
      }
    }
    return after;
  }

  static int shortestWord(String first, String second) {
    int n = first.length(), m = second.length();
    int[][] after = nextCopies(second);
    int[] best = new int[m + 2];                         //@ begin
    Arrays.fill(best, 0, m + 1, n + 1);                  //@ begin
    for (int i = n - 1; i >= 0; i--) {                   //@ letter
      int[] row = after[first.charAt(i) - 'a'];          //@ letter
      for (int j = 0; j <= m; j++) {                     //@ each
        if (best[row[j]] + 1 < best[j]) {                //@ each
          best[j] = best[row[j]] + 1;                    //@ take
        }
      }
    }
    return best[0] <= n ? best[0] : -1;                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nextCopies(const string& second) {
  int m = second.size();
  vector<vector<int>> after(26, vector<int>(m + 1, m + 1));    //@ after
  for (int letter = 0; letter < 26; letter++) {          //@ after
    for (int j = m - 1; j >= 0; j--) {                   //@ after
      bool here = second[j] - 'a' == letter;             //@ after
      after[letter][j] = here ? j + 1 : after[letter][j + 1];  //@ after
    }
  }
  return after;
}

int shortestWord(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<vector<int>> after = nextCopies(second);
  vector<int> best(m + 2, n + 1);                        //@ begin
  best[m + 1] = 0;                                       //@ begin
  for (int i = n - 1; i >= 0; i--) {                     //@ letter
    const vector<int>& row = after[first[i] - 'a'];      //@ letter
    for (int j = 0; j <= m; j++) {                       //@ each
      if (best[row[j]] + 1 < best[j]) {                  //@ each
        best[j] = best[row[j]] + 1;                      //@ take
      }
    }
  }
  return best[0] <= n ? best[0] : -1;                    //@ end
}
`,
      },
    },
    {
      id: 'push-as-far-as-you-can',
      name: 'Push as far into the second text as you can',
      time: 'O(n · k + m)', space: 'O(n + m)',
      cost: 'k is the length of the answer. Each round walks along the first text once, and there are k rounds. In texts with many different letters the word is short. If there is none, n rounds of ever shorter walks are about n² / 2 steps.',
      idea: [
        'Read a word in the second text and let each letter take the next copy. All that counts afterwards is how many letters of the second text are used up. A word is not hidden there when it pushes you over the end.',
        'So take the words of k letters and ask, for each place of the first text: how far into the second text can a word push that is hidden up to here? One number is enough, the largest.',
        'A word of k letters that ends here is a word of k − 1 letters from further in front, and then this letter. So start from the best number of the round before and look up the next copy behind it. The first round in which a word falls off the end gives the answer.',
      ],
      right: 'Of two words that have got to the same place of the first text, take the one that has used more of the second. What is left behind it is an ending of what is left behind the other one. So whatever falls off there falls off here as well, and the other word can be forgotten. The rounds go from short words to long ones, so the first word that falls off is a shortest one.',
      use: 'When the answer is short compared with the texts, and when only its length or one such word is needed.',
      views: { first: { type: 'row', label: 'first version', index: false }, used: { type: 'grid', look: 'table', label: 'most letters of the second text used' }, second: { type: 'row', label: 'second version', index: false } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, after = copies(first, second)
        let used = Array(n + 1).fill(0), words = Array(n + 1).fill('')
        const rows = [], left = [], top = [...first]
        const draw = (i, k, tone = {}, low = {}) => ({ first: { cells: first, tone: i ? { now: [i - 1] } : {} }, used: { rows: rows.length ? rows.map((r) => [...r]) : [top.map(() => '')], left: rows.length ? [...left] : ['1 letter'], top, tone }, second: { cells: second, tone: low } })
        yield { at: 'after', say: 'Note for each letter where its next copy stands behind every place of the second text. Then one look replaces a search.', vars: {}, ...draw(0) }
        yield { at: 'begin', say: 'The empty word uses nothing of the second text, wherever you stand in the first.', vars: {}, ...draw(0) }
        for (let k = 1; k <= n; k++) {
          const longer = Array(n + 1).fill(0), made = Array(n + 1).fill('')
          rows.push(top.map(() => '')); left.push(lettersSaid(k))
          for (let i = k; i <= n; i++) {
            const c = first[i - 1], from = used[i - 1], place = after[c][from], word = words[i - 1] + c, off = place > m, better = place > longer[i - 1], was = longer[i - 1]
            longer[i] = better ? place : was; made[i] = better ? word : made[i - 1]
            rows[k - 1][i - 1] = off || longer[i] > m ? 'off' : longer[i]
            const where = k === 1 ? `“${word}”` : `“${word}”: ${from === m ? 'nothing is left' : `go on behind letter ${from}`}`
            const say = was > m ? `“${made[i]}” has fallen off already, so there is nothing to improve.` : off ? `${where}${k === 1 ? ' does not occur' : from === m ? ' of the second text' : `. There is no ${c} there`}. The word falls off the end.` : `${where}${k === 1 ? ' is' : `, the next ${c} is`} at letter ${place}. ${better ? (was ? `That is further than ${was}.` : 'So far nothing got as far.') : `“${made[i - 1]}” got to ${was}, so keep that.`}`
            yield { at: [...(i === k ? ['round'] : []), 'try', ...(better ? ['better'] : [])], say, vars: { k, i }, ...draw(i, k, { now: [[k - 1, i - 1]], ...(k > 1 ? { pair: [[k - 2, i - 2]] } : {}) }, { kept: range(0, from), ...(off ? { bad: range(from, m) } : { [better ? 'good' : 'gone']: [place - 1] }) }) }
          }
          if (longer[n] > m) {
            yield { at: ['check', 'found'], say: `A word of ${lettersSaid(k)} has fallen off, “${made[n]}”. No shorter one did, so the answer is ${k}.`, vars: { k }, ...draw(0, k, { good: [[k - 1, n - 1]] }, { bad: range(0, m) }) }
            return k
          }
          used = longer; words = made
        }
        yield { at: 'end', say: 'Even the whole first text stays inside the second. So every word is hidden in both. Return -1.', vars: {}, ...draw(0) }
        return -1
      },
      code: {
        python: `
def next_copies(first, second):
    m, after = len(second), {}
    for letter in set(first):                            #@ after
        row = [m + 1] * (m + 1)                          #@ after
        for j in range(m - 1, -1, -1):                   #@ after
            row[j] = j + 1 if second[j] == letter else row[j + 1]   #@ after
        after[letter] = row                              #@ after
    return after

def shortest_word(first, second):
    n, m = len(first), len(second)
    after = next_copies(first, second)
    used = [0] * (n + 1)                                 #@ begin
    for k in range(1, n + 1):                            #@ round
        longer = [0] * (n + 1)                           #@ round
        for i in range(k, n + 1):                        #@ try
            place = after[first[i - 1]][used[i - 1]]     #@ try
            longer[i] = longer[i - 1]                    #@ try
            if place > longer[i]:                        #@ try
                longer[i] = place                        #@ better
        if longer[n] > m:                                #@ check
            return k                                     #@ found
        used = longer
    return -1                                            #@ end
`,
        js: `
function nextCopies(first, second) {
  const m = second.length, after = {};
  for (const letter of new Set(first)) {                 //@ after
    const row = new Array(m + 1).fill(m + 1);            //@ after
    for (let j = m - 1; j >= 0; j--) {                   //@ after
      row[j] = second[j] === letter ? j + 1 : row[j + 1];      //@ after
    }
    after[letter] = row;                                 //@ after
  }
  return after;
}

function shortestWord(first, second) {
  const n = first.length, m = second.length;
  const after = nextCopies(first, second);
  let used = new Array(n + 1).fill(0);                   //@ begin
  for (let k = 1; k <= n; k++) {                         //@ round
    const longer = new Array(n + 1).fill(0);             //@ round
    for (let i = k; i <= n; i++) {                       //@ try
      const place = after[first[i - 1]][used[i - 1]];    //@ try
      longer[i] = longer[i - 1];                         //@ try
      if (place > longer[i]) {                           //@ try
        longer[i] = place;                               //@ better
      }
    }
    if (longer[n] > m) return k;                         //@ check found
    used = longer;
  }
  return -1;                                             //@ end
}
`,
        java: `
class Solution {
  static int[][] nextCopies(String second) {
    int m = second.length();
    int[][] after = new int[26][m + 1];                  //@ after
    for (int letter = 0; letter < 26; letter++) {        //@ after
      after[letter][m] = m + 1;                          //@ after
      for (int j = m - 1; j >= 0; j--) {                 //@ after
        boolean here = second.charAt(j) - 'a' == letter; //@ after
        after[letter][j] = here ? j + 1 : after[letter][j + 1];   //@ after
      }
    }
    return after;
  }

  static int shortestWord(String first, String second) {
    int n = first.length(), m = second.length();
    int[][] after = nextCopies(second);
    int[] used = new int[n + 1];                         //@ begin
    for (int k = 1; k <= n; k++) {                       //@ round
      int[] longer = new int[n + 1];                     //@ round
      for (int i = k; i <= n; i++) {                     //@ try
        int place = after[first.charAt(i - 1) - 'a'][used[i - 1]];     //@ try
        longer[i] = longer[i - 1];                       //@ try
        if (place > longer[i]) {                         //@ try
          longer[i] = place;                             //@ better
        }
      }
      if (longer[n] > m) return k;                       //@ check found
      used = longer;
    }
    return -1;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nextCopies(const string& second) {
  int m = second.size();
  vector<vector<int>> after(26, vector<int>(m + 1, m + 1));    //@ after
  for (int letter = 0; letter < 26; letter++) {          //@ after
    for (int j = m - 1; j >= 0; j--) {                   //@ after
      bool here = second[j] - 'a' == letter;             //@ after
      after[letter][j] = here ? j + 1 : after[letter][j + 1];  //@ after
    }
  }
  return after;
}

int shortestWord(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<vector<int>> after = nextCopies(second);
  vector<int> used(n + 1, 0);                            //@ begin
  for (int k = 1; k <= n; k++) {                         //@ round
    vector<int> longer(n + 1, 0);                        //@ round
    for (int i = k; i <= n; i++) {                       //@ try
      int place = after[first[i - 1] - 'a'][used[i - 1]];      //@ try
      longer[i] = longer[i - 1];                         //@ try
      if (place > longer[i]) {                           //@ try
        longer[i] = place;                               //@ better
      }
    }
    if (longer[n] > m) return k;                         //@ check found
    used = longer;
  }
  return -1;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes only letters that stand side by side',
      js: `
function shortestWord(first, second) {
  const hidden = (word) => {
    let found = 0;
    for (const letter of second) if (letter === word[found]) found++;
    return found === word.length;
  };
  for (let size = 1; size <= first.length; size++) {
    for (let i = 0; i + size <= first.length; i++) {
      if (!hidden(first.slice(i, i + size))) return size;
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Looks for a missing piece',
      js: `
function shortestWord(first, second) {
  for (let size = 1; size <= first.length; size++) {
    for (let i = 0; i + size <= first.length; i++) {
      if (!second.includes(first.slice(i, i + size))) return size;
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Compares how often each letter occurs',
      js: `
function shortestWord(first, second) {
  let best = -1;
  for (const letter of new Set(first)) {
    const here = first.split(letter).length - 1, there = second.split(letter).length - 1;
    if (here > there && (best < 0 || there + 1 < best)) best = there + 1;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the letter that pushes furthest each time',
      js: `
function shortestWord(first, second) {
  let i = 0, j = 0;
  for (let size = 1; i < first.length; size++) {
    let far = -1, next = i;
    for (const letter of new Set(first.slice(i))) {
      const at = second.indexOf(letter, j);
      if (at < 0) return size;
      if (at > far) { far = at; next = first.indexOf(letter, i); }
    }
    i = next + 1;
    j = far + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Forgets the order in the first text',
      js: `
function shortestWord(first, second) {
  const letters = new Set(first);
  let j = 0;
  for (let size = 1; size <= first.length; size++) {
    let far = 0;
    for (const letter of letters) {
      const at = second.indexOf(letter, j);
      if (at < 0) return size;
      far = Math.max(far, at + 1);
    }
    j = far;
  }
  return -1;
}
`,
    },
    {
      name: 'Uses a letter of the second text twice',
      js: `
function shortestWord(first, second) {
  const n = first.length, m = second.length;
  let used = new Array(n + 1).fill(0);
  for (let k = 1; k <= n; k++) {
    const longer = new Array(n + 1).fill(0);
    for (let i = k; i <= n; i++) {
      const at = second.indexOf(first[i - 1], used[i - 1]);
      longer[i] = Math.max(longer[i - 1], at < 0 ? m : at);
    }
    if (longer[n] === m) return k;
    used = longer;
  }
  return -1;
}
`,
    },
    {
      name: 'Gives the whole first text when there is none',
      js: `
function shortestWord(first, second) {
  const n = first.length, m = second.length;
  let used = new Array(n + 1).fill(0);
  for (let k = 1; k < n; k++) {
    const longer = new Array(n + 1).fill(0);
    for (let i = k; i <= n; i++) {
      const at = second.indexOf(first[i - 1], used[i - 1]);
      longer[i] = Math.max(longer[i - 1], at < 0 ? m + 1 : at + 1);
    }
    if (longer[n] > m) return k;
    used = longer;
  }
  return n;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only pieces without a gap', text: 'The word is left over after crossing out, so its letters may stand far apart. In the first sample no piece of three neighbouring letters works, but “tea” with a gap does.', wrong: 'Takes only letters that stand side by side', shows: { first: 'eteta', second: 'etatet' } },
    { title: 'The furthest letter is not always the best', text: 'A letter that pushes far into the second text can stand far back in the first one as well. Then hardly anything is left there to go on with. Both places count, so each place of the first text needs a number of its own.', wrong: 'Takes the letter that pushes furthest each time', shows: { first: 'aab', second: 'ab' } },
    { title: 'Counting letters', text: 'A letter that occurs more often in the first text gives a word, but not always the shortest. And with equal counts the order can still tell the texts apart, as in “ba” and “ab”.', wrong: 'Compares how often each letter occurs', shows: { first: 'ba', second: 'ab' } },
    { title: 'Any word that the second text lacks', text: 'It is easy to find the shortest word that is missing in the second text. But it also has to be hidden in the first one, and there the order of the letters counts too.', wrong: 'Forgets the order in the first text', shows: { first: 'ace', second: 'dance' } },
    { title: 'Standing still on a letter', text: 'The search for the next copy has to begin one letter further on. Otherwise the same z is found again and again, and “zzz” seems to be hidden in a text with two of them.', wrong: 'Uses a letter of the second text twice', shows: { first: 'zzz', second: 'zaz' } },
  ],
  questions: [
    { q: 'How do I get the word itself?', a: 'Note for each number of the rounds whether the letter at this place was taken. Then go back from the place where the word fell off: a taken letter belongs to the word and leads to the round before, otherwise step one letter to the left. For that all k rows have to be kept.' },
    { q: 'Can I search it as a way through a network?', a: 'Yes. A point is a pair of places, one in each text, and every letter is a road to its next copies in both. A breadth-first search finds the first road that leaves the second text. It visits up to n · m points with up to 26 roads each. The best way here keeps only the best of these points for each place.' },
    { q: 'Is there a word for the other direction as well?', a: 'Exchange the two texts. If both answers are -1, each text is hidden in the other one, and then they are equal. If just one is -1, one text comes from the other by crossing out letters.' },
    { q: 'What changes if the letters must stand side by side?', a: 'Then it is another task: find the shortest piece of the first text that does not occur in the second. For each start the shortest such piece can be read from the sorted endings of both texts, in nearly one walk.' },
  ],
  related: ['is-it-a-subsequence', 'longest-common-subsequence', 'shortest-text-that-does-not-occur', 'many-words-hidden-in-one-text', 'is-one-edit-enough'],
}
