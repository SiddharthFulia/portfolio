const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spaces = (n) => (n === 1 ? '1 space' : `${n} spaces`)
// The words with the places where they stand: [from, to)
const wordsOf = (text) => [...text.matchAll(/[^ ]+/g)].map((m) => [m.index, m.index + m[0].length, m[0]])

export default {
  rank: 216,
  title: 'Reverse the words of a sentence',
  also: ['reverse words in a string', 'reverse word order', 'turn the words around'],
  level: 'medium',
  tags: ['two pointers', 'simulation'],
  topics: ['arrays'],
  about: 'Give the words of a sentence in the opposite order, with exactly one space between them.',

  task: [
    'A parrot has learned a sentence, but it says the last word first and the first word last. The letters inside each word stay as they are.',
    'You get the `sentence`. A word is a stretch of signs without a space, so a comma belongs to the word it stands at. Return the words in the opposite order with one space between two words. There may be several spaces between words, in front and at the end. They must not be in the answer. If there is no word at all, return an empty text.',
  ],
  call: {
    name: 'reverseWords',
    takes: { sentence: { type: 'string', label: 'Sentence', least: 0, upTo: 50000, most: 14 } },
    gives: 'string',
  },
  examples: [
    { in: { sentence: 'now we  go' }, out: 'go we now', why: 'Three words in the opposite order. The two spaces in front of “go” become one.' },
    { in: { sentence: 'tea or milk' }, out: 'milk or tea', why: 'The middle word stays in the middle.' },
    { in: { sentence: 'oh, no' }, out: 'no oh,', why: 'The comma belongs to “oh,” and moves with it.' },
  ],
  limits: [
    { is: '0 to 50,000 letters', so: 'Up to 25,000 words. Moving all earlier words for each new one makes more than 300 million moves.' },
    { is: 'Spaces in front, at the end and several in a row', so: 'Cutting at every single space gives empty words. They have to go.', met: ({ sentence }) => /^ .*\S {2,}\S.* $/.test(sentence) },
  ],
  hints: [
    'Where does a word begin, and where does it end? Say it with the letter beside it, and think of the beginning and the end of the sentence.',
    'If you go through the sentence from the back, the words come in the order in which you need them.',
    'With the letters in a row that you may change: what do you see if you turn the whole row around? What is right about it already, and what is not?',
  ],
  asks: {
    views: { sentence: { type: 'row', label: 'sentence' }, answer: { type: 'row', label: 'answer', index: false } },
    *steps({ sentence }) {
      const good = 'go we now'
      const draw = (say, tone = {}, cells = '', low = {}) => ({ say, sentence: { cells: sentence, tone }, answer: { cells, tone: low } })
      yield draw('You get a sentence. An empty cell is a space.')
      yield draw('It has three words. The last one comes first in the answer.', { pair: [8, 9] }, 'go', { pair: [0, 1] })
      yield draw('Its letters keep their order. “og” would be wrong.', { pair: [8, 9] }, 'og', { bad: [0, 1] })
      yield draw('Two spaces stand in front of “go”. In the answer there is only one.', { bad: [6, 7] }, 'go ', { now: [2] })
      yield draw('Then come “we” and “now”.', { pair: [...range(0, 3), 4, 5] }, good, { pair: [3, 4, 6, 7, 8] })
      yield draw('Asked for is the whole text: “go we now”, without a space at either end.', {}, good, { good: range(0, 9) })
    },
  },
  cases: [
    { name: 'Empty text', in: { sentence: '' } },
    { name: 'Only spaces', in: { sentence: '   ' } },
    { name: 'A single word', in: { sentence: 'echo' } },
    { name: 'Words of one letter', in: { sentence: 'a b c d' } },
    { name: 'Spaces in front', in: { sentence: '  go on' } },
    { name: 'Spaces at the end', in: { sentence: 'go on   ' } },
    { name: 'Spaces everywhere', in: { sentence: ' so   it  is ' } },
    { name: 'The same word twice', in: { sentence: 'no, no means no' } },
    { name: 'A single letter between spaces', in: { sentence: ' x ' } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 14)) {
    let text = r.chance(0.3) ? ' '.repeat(r.int(1, 2)) : ''
    while (text.length < n) text += r.word(r.int(1, n > 20 ? 9 : 4), 'abeno') + ' '.repeat(r.chance(0.7) ? 1 : r.int(2, 3))
    return { sentence: text.slice(0, n) }
  },
  worst: (n) => ({ sentence: 'a '.repeat(Math.ceil(n / 2)).slice(0, n) }),

  approaches: [
    {
      id: 'each-word-in-front',
      name: 'Put each word in front of the others',
      time: 'O(n²)', space: 'O(n)',
      cost: 'To make room at the front, all words in the list move on by one place. With n / 2 words of one letter that is about n² / 8 moves.',
      idea: [
        'Read the sentence as usual, from left to right. The first word has to end up last, the second in front of it, and so on.',
        'So keep a list of words and put each new one at its front. At the end join the list with one space between two words. The empty words that come from several spaces are left out.',
      ],
      right: 'Each new word stands in front of all that were read before it. So at every moment the list holds the words read so far in the opposite order. When the sentence is over, these are all words. Spaces come only from the joining, and that puts one between two words and none at the ends.',
      use: 'For normal sentences. With some dozen words nobody notices the moving.',
      views: { sentence: { type: 'row', label: 'sentence' }, words: { type: 'items', label: 'list of words' } },
      *steps({ sentence }) {
        const words = []
        yield { at: 'begin', say: 'Look for the words from left to right and put each new one at the front of a list. Once all are there, the list holds them in the opposite order.', vars: {}, sentence: { cells: sentence }, words: { cells: words } }
        let before = 0
        for (const [from, to, word] of wordsOf(sentence)) {
          words.unshift(word)
          const gap = from - before, moved = words.length - 1
          yield { at: 'front', say: `“${word}” is the next word${gap > 1 ? `, behind ${spaces(gap)}` : ''}. Put it at the front. ${moved ? `${moved === 1 ? 'One word has' : `${moved} words have`} to move on by one place for it.` : 'The list was empty, so nothing moves.'}`, vars: {}, sentence: { cells: sentence, tone: { gone: range(0, from), now: range(from, to) } }, words: { cells: words, tone: { now: [0] } } }
          before = to
        }
        yield { at: 'end', say: words.length ? `The sentence is over. Join the list with single spaces: “${words.join(' ')}”.` : 'There is no word in it, so the answer is the empty text.', vars: {}, sentence: { cells: sentence, tone: { gone: range(0, sentence.length) } }, words: { cells: words, tone: { good: range(0, words.length) } } }
        return words.join(' ')
      },
      code: {
        python: `
def reverse_words(sentence):
    words = []                                        #@ begin
    for word in sentence.split(" "):
        if word:
            words.insert(0, word)                     #@ front
    return " ".join(words)                            #@ end
`,
        js: `
function reverseWords(sentence) {
  const words = [];                                   //@ begin
  for (const word of sentence.split(' ')) {
    if (word) words.unshift(word);                    //@ front
  }
  return words.join(' ');                             //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static String reverseWords(String sentence) {
    List<String> words = new ArrayList<>();           //@ begin
    for (String word : sentence.split(" ")) {
      if (!word.isEmpty()) words.add(0, word);        //@ front
    }
    return String.join(" ", words);                   //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

string reverseWords(const string& sentence) {
  vector<string> words;                               //@ begin
  stringstream in(sentence);
  string word, answer;
  while (in >> word) {
    words.insert(words.begin(), word);                //@ front
  }
  for (const string& w : words) answer += (answer.empty() ? "" : " ") + w;
  return answer;                                      //@ end
}
`,
      },
    },
    {
      id: 'walk-from-the-back',
      name: 'Walk through the sentence from the back',
      time: 'O(n)', space: 'O(n)',
      cost: 'Both places only move to the left, and each letter is passed once and copied once. The space is for the answer.',
      idea: [
        'Read from the right, and the last word comes first. Then each word is added behind the ones before, and nothing has to move.',
        'Two places mark a word. `end` first goes over the spaces to the left, until a letter stands in front of it. Then `start` goes on from there until a space stands in front of it, or the sentence begins.',
        'Copy the letters between `start` and `end` in their normal order. Then `end` jumps to `start`, and the next word is looked for.',
      ],
      right: 'After the spaces are passed, the letter in front of `end` is the last one of a word. `start` stops at a space or at the beginning, so the whole word lies between the two, not less and not more. Every letter that is no space belongs to exactly one such stretch, so no word is lost, and spaces are never copied.',
      use: 'The normal answer. It also works when only the last few words are wanted, because you can stop early.',
      views: { sentence: { type: 'row', label: 'sentence' }, words: { type: 'items', label: 'words of the answer' } },
      *steps({ sentence }) {
        const words = [], n = sentence.length
        let end = n
        yield { at: 'begin', say: 'The last word has to come first in the answer. So begin behind the last letter and read to the left.', vars: { end }, sentence: { cells: sentence, at: { end } }, words: { cells: words } }
        for (;;) {
          const old = end
          while (end > 0 && sentence[end - 1] === ' ') end--
          if (old > end) yield { at: 'skip', say: `${old - end === 1 ? 'A space stands' : `${spaces(old - end)} stand`} in front of place ${old}. Go over ${old - end === 1 ? 'it' : 'them'}. The next word can end at place ${end}${end ? '' : ', but there the sentence begins'}.`, vars: { end }, sentence: { cells: sentence, at: { end }, tone: { gone: range(end, n) } }, words: { cells: words } }
          if (!end) break
          let start = end
          while (start > 0 && sentence[start - 1] !== ' ') start--
          words.push(sentence.slice(start, end))
          yield { at: ['word', 'take'], say: `From place ${end} go left as long as there are letters, ${start ? `to place ${start}. In front of it stands a space` : 'to the beginning of the sentence'}. “${words.at(-1)}” is word ${words.length} of the answer.`, vars: { start, end }, sentence: { cells: sentence, at: { start, end }, tone: { gone: range(end, n), now: range(start, end) } }, words: { cells: words, tone: { now: [words.length - 1] } } }
          end = start
        }
        yield { at: 'end', say: words.length ? `Nothing is left in front. The answer is “${words.join(' ')}”.` : 'No word was found, so the answer is the empty text.', vars: {}, sentence: { cells: sentence, at: {}, tone: { gone: range(0, n) } }, words: { cells: words, tone: { good: range(0, words.length) } } }
        return words.join(' ')
      },
      code: {
        python: `
def reverse_words(sentence):
    words = []
    end = len(sentence)                                   #@ begin
    while True:
        while end > 0 and sentence[end - 1] == " ":       #@ skip
            end -= 1                                      #@ skip
        if end == 0:
            break
        start = end
        while start > 0 and sentence[start - 1] != " ":   #@ word
            start -= 1                                    #@ word
        words.append(sentence[start:end])                 #@ take
        end = start
    return " ".join(words)                                #@ end
`,
        js: `
function reverseWords(sentence) {
  let answer = '';
  let end = sentence.length;                              //@ begin
  while (true) {
    while (end > 0 && sentence[end - 1] === ' ') end--;   //@ skip
    if (end === 0) break;
    let start = end;
    while (start > 0 && sentence[start - 1] !== ' ') start--;   //@ word
    if (answer) answer += ' ';
    for (let i = start; i < end; i++) answer += sentence[i];   //@ take
    end = start;
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static String reverseWords(String sentence) {
    StringBuilder answer = new StringBuilder();
    int end = sentence.length();                          //@ begin
    while (true) {
      while (end > 0 && sentence.charAt(end - 1) == ' ') end--;   //@ skip
      if (end == 0) break;
      int start = end;
      while (start > 0 && sentence.charAt(start - 1) != ' ') start--;   //@ word
      if (answer.length() > 0) answer.append(' ');
      answer.append(sentence, start, end);                //@ take
      end = start;
    }
    return answer.toString();                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string reverseWords(const string& sentence) {
  string answer;
  int end = sentence.size();                              //@ begin
  while (true) {
    while (end > 0 && sentence[end - 1] == ' ') end--;    //@ skip
    if (end == 0) break;
    int start = end;
    while (start > 0 && sentence[start - 1] != ' ') start--;   //@ word
    if (!answer.empty()) answer += ' ';
    answer.append(sentence, start, end - start);          //@ take
    end = start;
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'turn-everything-then-each-word',
      name: 'Turn the whole row, then each word',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter is moved at most three times: when spaces are taken out, with the whole row, and with its word. Where a text cannot be changed, the row of letters is one copy of it.',
      idea: [
        'Suppose no second list is allowed and the letters stand in one row. First push them together, so that single spaces are left between the words and none at the ends.',
        'Now turn the whole row around by swapping the outer letters and moving inwards. The words stand in the right order now, but each one is written backwards.',
        'So turn each word around once more, on its own. That puts its letters right and does not touch the order of the words.',
      ],
      right: 'Turning the row takes the letter at place i to place size − 1 − i. A word that stood in front of another one now stands behind it, and its letters are backwards. Turning a word a second time puts its letters into their old order. All swaps then stay inside this word, so the order of the words, which is right by now, does not change.',
      use: 'When you get an array of letters that has to be changed in place. The same trick moves a list on by k places.',
      views: { row: { type: 'row', label: 'row of letters' } },
      *steps({ sentence }) {
        const row = [...sentence], n = row.length
        const turn = (left, right) => { for (; left < right; left++, right--) [row[left], row[right]] = [row[right], row[left]] }
        yield { at: 'letters', say: 'Put the letters into a row that can be changed. Everything happens inside this row.', vars: {}, row: { cells: row } }
        let size = 0
        for (let i = 0; i < n; i++) if (row[i] !== ' ' || (size > 0 && row[size - 1] !== ' ')) row[size++] = row[i]
        if (size > 0 && row[size - 1] === ' ') size--
        yield { at: 'squeeze', say: size === n ? 'There is no space too many, so all letters stay where they are.' : `Push the letters to the front and leave out ${spaces(n - size)}. Only the first ${size} places count from now on.`, vars: { size }, row: { cells: row, tone: { kept: range(0, size), gone: range(size, n) } } }
        if (size) {
          turn(0, size - 1)
          yield { at: 'turn', say: size === 1 ? 'Turning a row with one letter changes nothing.' : `Turn these ${size} places around. The last word is in front now, but written backwards: “${row.slice(0, size).join('')}”.`, vars: { size }, row: { cells: row, tone: { pair: range(0, size), gone: range(size, n) } } }
        }
        for (let start = 0, end; start < size; start = end + 1) {
          end = start
          while (end < size && row[end] !== ' ') end++
          const old = row.slice(start, end).join('')
          turn(start, end - 1)
          yield { at: 'word', say: end - start === 1 ? `“${old}” is a single letter. It stays as it is.` : `Turn the word from place ${start} to ${end - 1} around: “${old}” becomes “${row.slice(start, end).join('')}”.`, vars: { size, start, end }, row: { cells: row, at: { start, end }, tone: { kept: range(0, start), good: range(start, end), gone: range(size, n) } } }
        }
        const answer = row.slice(0, size).join('')
        yield { at: 'end', say: size ? `All words are the right way round. The answer is “${answer}”.` : 'No letter is left, so the answer is the empty text.', vars: { size }, row: { cells: row, at: {}, tone: { good: range(0, size), gone: range(size, n) } } }
        return answer
      },
      code: {
        python: `
def reverse_words(sentence):
    row = list(sentence)                              #@ letters

    def turn(left, right):
        while left < right:
            row[left], row[right] = row[right], row[left]
            left += 1
            right -= 1

    size = 0
    for letter in sentence:
        if letter != " " or (size > 0 and row[size - 1] != " "):   #@ squeeze
            row[size] = letter                        #@ squeeze
            size += 1
    if size > 0 and row[size - 1] == " ":
        size -= 1
    turn(0, size - 1)                                 #@ turn
    start = 0
    while start < size:
        end = start
        while end < size and row[end] != " ":
            end += 1
        turn(start, end - 1)                          #@ word
        start = end + 1
    return "".join(row[:size])                        #@ end
`,
        js: `
function reverseWords(sentence) {
  const row = [...sentence];                          //@ letters
  const turn = (left, right) => {
    for (; left < right; left++, right--) {
      [row[left], row[right]] = [row[right], row[left]];
    }
  };
  let size = 0;
  for (let i = 0; i < row.length; i++) {
    if (row[i] !== ' ' || (size > 0 && row[size - 1] !== ' ')) {   //@ squeeze
      row[size++] = row[i];                           //@ squeeze
    }
  }
  if (size > 0 && row[size - 1] === ' ') size--;
  turn(0, size - 1);                                  //@ turn
  for (let start = 0, end; start < size; start = end + 1) {
    end = start;
    while (end < size && row[end] !== ' ') end++;
    turn(start, end - 1);                             //@ word
  }
  return row.slice(0, size).join('');                 //@ end
}
`,
        java: `
class Solution {
  static String reverseWords(String sentence) {
    char[] row = sentence.toCharArray();              //@ letters
    int size = 0;
    for (int i = 0; i < row.length; i++) {
      if (row[i] != ' ' || (size > 0 && row[size - 1] != ' ')) {   //@ squeeze
        row[size++] = row[i];                         //@ squeeze
      }
    }
    if (size > 0 && row[size - 1] == ' ') size--;
    turn(row, 0, size - 1);                           //@ turn
    for (int start = 0, end; start < size; start = end + 1) {
      end = start;
      while (end < size && row[end] != ' ') end++;
      turn(row, start, end - 1);                      //@ word
    }
    return new String(row, 0, size);                  //@ end
  }

  static void turn(char[] row, int left, int right) {
    for (; left < right; left++, right--) {
      char kept = row[left];
      row[left] = row[right];
      row[right] = kept;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string reverseWords(string row) {                     //@ letters
  int size = 0;
  for (char letter : row) {
    if (letter != ' ' || (size > 0 && row[size - 1] != ' ')) {   //@ squeeze
      row[size++] = letter;                           //@ squeeze
    }
  }
  if (size > 0 && row[size - 1] == ' ') size--;
  row.resize(size);
  reverse(row.begin(), row.end());                    //@ turn
  for (int start = 0, end; start < size; start = end + 1) {
    end = start;
    while (end < size && row[end] != ' ') end++;
    reverse(row.begin() + start, row.begin() + end);  //@ word
  }
  return row;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts at every single space and keeps the empty words',
      js: `
function reverseWords(sentence) {
  return sentence.split(' ').reverse().join(' ');
}
`,
    },
    {
      name: 'Turns the whole text letter by letter',
      js: `
function reverseWords(sentence) {
  return [...sentence].reverse().join('').split(' ').filter(Boolean).join(' ');
}
`,
    },
    {
      name: 'Forgets the word that has no space in front of it',
      js: `
function reverseWords(sentence) {
  const words = [];
  let word = '';
  for (let i = sentence.length - 1; i >= 0; i--) {
    if (sentence[i] !== ' ') word = sentence[i] + word;
    else if (word) { words.push(word); word = ''; }
  }
  return words.join(' ');
}
`,
    },
    {
      name: 'Takes only double spaces out, not those at the ends',
      js: `
function reverseWords(sentence) {
  return sentence.replace(/ +/g, ' ').split(' ').reverse().join(' ');
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting at every single space', text: 'With two spaces side by side there is an empty word between them. It is turned and joined like the others, and the answer has two spaces again. Leave empty words out, or cut at any number of spaces.', wrong: 'Cuts at every single space and keeps the empty words', shows: { sentence: 'we  go' } },
    { title: 'Turning the letters around', text: 'Reading the text backwards does bring the last word to the front, but as “og”. Each word has to be turned once more on its own.', wrong: 'Turns the whole text letter by letter', shows: { sentence: 'we go' } },
    { title: 'Losing the first word', text: 'Whoever writes a word down only when a space comes misses the one at the very beginning of the sentence, where no space stands in front. It needs an extra look after the loop.', wrong: 'Forgets the word that has no space in front of it', shows: { sentence: 'we go' } },
    { title: 'A space at the beginning or at the end', text: 'Making one space out of many is not enough. One in front of the sentence would still give an empty word, and with it a space at the end of the answer.', wrong: 'Takes only double spaces out, not those at the ends', shows: { sentence: ' go on' } },
  ],
  questions: [
    { q: 'Is there a one-line answer?', a: 'In Python `" ".join(sentence.split()[::-1])`, because `split()` without an argument cuts at any number of spaces. In JavaScript `split(\' \').filter(Boolean).reverse().join(\' \')`. Both make a list of all words, so they need n space.' },
    { q: 'Why turn twice, if I can copy the words?', a: 'For a normal text copying is simpler. Turning twice is meant for rows of letters that have to be changed in place, with no room for a second one.' },
    { q: 'What about tabs and line breaks?', a: 'Here only the space parts two words. For other gaps ask in one place whether a sign is a gap, and use this question everywhere instead of comparing with a space.' },
    { q: 'How do I turn only the letters of each word?', a: 'Leave out the step that turns the whole row. Then the words keep their places and each one is written backwards.' },
    { q: 'Do the punctuation marks have to move?', a: 'In this task they belong to the word they touch. If they should stay in their places, take them off first, turn the words and put them back.' },
  ],
  related: ['is-one-word-a-turn-of-the-other', 'shorten-runs-of-letters'],
}
