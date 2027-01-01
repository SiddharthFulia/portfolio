const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
// Line number `line`, for short lines only
const written = (line) => { const all = ['', 'a', 'b']; while (all.length <= line) all.push(all.at(-1) + all.at(-2)); return all[line] }
const found = (text, word) => range(0, text.length - word.length + 1).filter((i) => text.startsWith(word, i))
const covered = (places, size) => [...new Set(places.flatMap((p) => range(p, p + size)))]
const ends = (text, size) => text.slice(text.length - Math.min(size, text.length))
// A word of n letters that does occur in the later lines, cut out at a place by chance
const piece = (r, n) => { let line = 9; while (written(line).length < 3 * n) line++; const text = written(line), from = r.int(0, text.length - n); return text.slice(from, from + n) }

export default {
  rank: 5011,
  title: 'Count a word inside a text that grows by joining',
  also: ['Fibonacci words', 'Fibonacci strings', 'count occurrences in a recursively built string', 'pattern in the n-th Fibonacci string'],
  level: 'hard',
  sections: ['dp-sequences', 'number-theory'],
  parts: { strings: 'pattern-search', 'dp-sequences': 'first-tables', 'number-theory': 'fibonacci' },
  tags: ['string matching', 'dynamic programming', 'remainders'],
  topics: [],
  about: 'Each line is the line before it, joined with the one before that. Count a word in a line that is far too long to write down.',

  task: [
    'Somebody fills a roll of paper with lines. Line 1 is `a`, line 2 is `b`. Every later line is a copy of the line before it, and directly behind it a copy of the one before that. So line 3 is `ba`, line 4 is `bab` and line 5 is `babba`.',
    'Return how often `word` occurs in line number `line`. Two occurrences may share letters.',
    'The number can get very large, so return its remainder after division by 1,000,000,007.',
  ],
  call: {
    name: 'countInLine',
    takes: {
      word: { type: 'string', label: 'Word', letters: 'ab', lettersSay: 'only the letters a and b', least: 1, upTo: 10000, most: 9 },
      line: { type: 'int', label: 'Number of the line', min: 1, max: 500000, most: 14 },
    },
    gives: 'int',
  },
  examples: [
    { in: { word: 'abb', line: 7 }, out: 3, why: 'Line 7 is babba|bab|babba, written down from lines 5, 4 and 5. The word begins at the letters 2, 7 and 10, counted from 1.' },
    { in: { word: 'babba', line: 8 }, out: 4, why: 'Line 8 is babbababbabbababbabab. The word begins at the letters 1, 6, 9 and 14, counted from 1. The second and the third occurrence share two letters.' },
    { in: { word: 'aa', line: 6 }, out: 0, why: 'A line begins with b from line 2 on. So an a at the end of one copy never meets another a.' },
  ],
  limits: [
    { is: '`line` from 1 to 500,000', so: 'Line 40 already has more than 100 million letters, so you cannot write the lines down.' },
    { is: 'A word of 1 to 10,000 letters', so: 'Reading 20,000 letters for every line makes 10 billion steps. That is too slow as well.' },
  ],
  hints: [
    'Write a bar between the two copies that make up a line. Which occurrences do you know already from the two shorter lines?',
    'A new occurrence has to lie across the bar. So it needs only the last letters of one copy and the first letters of the other. How many of each?',
    'How does a long line begin, and how does it end? Compare each line with the one before it, and then with the one two before it.',
  ],
  asks: {
    views: { older: { type: 'row', label: 'two lines before', index: false }, newer: { type: 'row', label: 'line before', index: false }, next: { type: 'row', label: 'new line' } },
    *steps({ word, line }) {
      const draw = (k, say, tone = {}) => ({ say, older: { cells: written(k - 2) }, newer: { cells: written(k - 1) }, next: { cells: written(k), tone } })
      yield draw(3, 'Line 1 is a and line 2 is b. Line 3 is line 2 and then line 1, so ba.')
      yield draw(5, 'Line 5 is line 4 and behind it line 3: bab and ba make babba.')
      const text = written(line), hits = found(text, word)
      yield draw(line, `We want line ${line}, and in it the word “${word}”. Here it occurs for the first time.`, { now: range(hits[0], hits[0] + word.length) })
      yield draw(line, 'Nearly right is not enough. “aba” is another word.', { bad: range(4, 7) })
      yield draw(line, `“${word}” occurs ${times(hits.length)}, so the answer is ${hits.length}.`, { good: covered(hits, word.length) })
    },
  },
  hidden: [
    { name: 'The first line', in: { word: 'a', line: 1 }, breaks: 'Starting with line 2 in any case. Line 1 is a text of its own, and its only letter is the a.' },
    { name: 'Word longer than the line', in: { word: 'babbab', line: 5 }, breaks: 'Searching past the end. Line 5 has five letters, so a word of six cannot be in there.' },
    { name: 'The first line begins differently', in: { word: 'bb', line: 5 }, breaks: 'Taking line 1 for the beginning of all lines. It begins with a, all others begin with b, and only so do two b meet.', catches: ['Takes the beginning from line 1', 'Adds up the two lines and no more'] },
    { name: 'A single letter', in: { word: 'b', line: 8 }, breaks: 'Looking for new occurrences at the bar. One letter never lies across it.', catches: ['Counts again what lies beside the bar'] },
    { name: 'Occurrences that share letters', in: { word: 'bab', line: 8 }, breaks: 'Going on behind the word after each occurrence. In babab it stands twice.', catches: ['Jumps over the whole word'] },
    { name: 'The bar looks different in turns', in: { word: 'abab', line: 8 }, breaks: 'Looking at one bar and using it for all. This word lies across every second bar only.', catches: ['Every bar like the first one'] },
    { name: 'Not the same backwards', in: { word: 'bbaba', line: 6 }, breaks: 'Putting the older line in front. Then each line is the mirror image of the right one, and only ababb is in it.', catches: ['Joins the lines the other way round'] },
    { name: 'The word is the whole line', size: 2584, make: (r, n) => { let line = 2; while (written(line + 1).length <= n) line++; return { word: written(line), line } }, want: () => 1, breaks: 'Keeping only pieces that are one letter shorter than the word, and then looking for the word in them. It is there exactly once.' },
    { name: 'Line 60', size: 60, make: (r, n) => ({ word: 'ab', line: n }), breaks: 'Reading the whole line. Line 60 has more than a million times a million letters.', catches: ['read-the-whole-line'] },
    { name: 'Line 90, more than 15 digits', size: 90, make: (r, n) => ({ word: 'babba', line: n }), breaks: 'Dividing only at the end. The count has 18 digits here, and a decimal number in JavaScript keeps no more than 15 of them for certain.', catches: ['read-the-whole-line', 'Divides only at the end'] },
    { name: 'Line 30,000, a word of 12 letters', size: 30000, make: (r, n) => ({ word: piece(r, 12), line: n }), breaks: 'Dividing only at the end. The number of occurrences has more than 6,000 digits.', catches: ['read-the-whole-line', 'Divides only at the end'] },
    { name: 'Largest line, one letter', size: 500000, make: (r, n) => ({ word: 'a', line: n }), want: ({ line }) => { let a = 1, b = 0; for (let i = 2; i < line + 1; i++) [a, b] = [b, (a + b) % 1000000007]; return a }, breaks: 'Calling a function inside itself for each line. Half a million calls are then open at once.', catches: ['read-the-whole-line'] },
    { name: 'Largest line, longest word', size: 500000, make: (r, n) => ({ word: piece(r, Math.min(10000, n)), line: n }), breaks: 'Searching at the bar of every line. That is 20,000 letters, half a million times.', catches: ['read-the-whole-line', 'a-look-at-every-bar'] },
    { name: 'Largest line, one wrong letter', size: 500000, make: (r, n) => { const size = Math.min(10000, n), word = piece(r, size), at = size - 2; return { word: `${word.slice(0, at)}aa`, line: n } }, want: () => 0, breaks: 'Trusting the first 9,998 letters. The word ends with two a, and these never stand side by side.', catches: ['read-the-whole-line', 'a-look-at-every-bar'] },
  ],
  // Mostly words that do occur, and some with one letter changed
  random(r, n = r.int(1, 14)) {
    const size = r.int(1, 9), word = [...piece(r, size)]
    if (r.chance(0.25)) word[r.int(0, size - 1)] = r.pick(['a', 'b'])
    return { word: word.join(''), line: n }
  },

  approaches: [
    {
      id: 'read-the-whole-line',
      name: 'Read the line letter by letter',
      time: 'O(1.62ⁿ · m)', space: 'O(n + m)', growth: false,
      cost: 'Each line has about 1.62 times as many letters as the one before it, and after every letter up to m letters are compared. n is the number of the line, m the length of the word.',
      idea: [
        'To read line 7 aloud, read line 6 and then line 5. To read line 6, read line 5 and then line 4. In the end it all comes down to the single letters of lines 1 and 2.',
        'So keep a pile of the lines that are still to be read. Take the top one: if it is line 1 or 2, it is one letter. Otherwise put its two parts on the pile, the one that comes first on top.',
        'Remember only the last letters you have read, as many as the word has. Each time they are the word, count one.',
      ],
      right: 'The pile always holds the rest of the line, in the right order from top to bottom. Each step replaces a line by the two parts it consists of, and that changes nothing in the text. So every letter is read once and in its place, and after each one the word that could end there is compared.',
      use: 'Up to about line 30, and to check a quicker way.',
      views: { pile: { type: 'stack', label: 'lines still to read' }, text: { type: 'row', label: 'read so far, at most the last 20 letters', index: false } },
      *steps({ word, line }) {
        const pile = [line], m = word.length
        let text = '', count = 0
        const now = (name, places = []) => { const gone = Math.max(0, text.length - 20); return { pile: { cells: [...pile] }, text: { cells: text.slice(gone), tone: name ? { [name]: places.map((p) => p - gone).filter((p) => p >= 0) } : {} } } }
        yield { at: 'begin', say: `Only line ${line} is on the pile. Nothing has been read yet.`, vars: { count }, ...now() }
        while (pile.length) {
          const opened = []
          while (pile.at(-1) > 2) { const k = pile.pop(); opened.push(k); pile.push(k - 2, k - 1) }
          const k = pile.pop()
          text += k === 1 ? 'a' : 'b'
          const hit = text.endsWith(word), from = Math.max(0, text.length - m)
          if (hit) count++
          const open = opened.length > 2 ? `Open lines ${opened[0]} to ${opened.at(-1)}, always the first part on top. ` : opened.length ? `Open ${opened.length === 1 ? `line ${opened[0]}` : `lines ${opened.join(' and ')}`}. ` : ''
          yield { at: ['take', ...(opened.length ? ['open'] : []), 'letter', ...(hit ? ['hit'] : [])], say: `${open}Line ${k} is the letter ${text.at(-1)}. ${hit ? `The last letters are “${word}”, so count one.` : text.length < m ? 'These are still too few letters for the word.' : `The last letters are “${text.slice(from)}”, not the word.`}`, vars: { count }, ...now(hit ? 'good' : 'now', range(from, text.length)) }
        }
        yield { at: 'end', say: `The pile is empty. Line ${line} has ${text.length} letters, and the word occurs ${times(count)}.`, vars: { count }, ...now('good', covered(found(text, word), m)) }
        return count
      },
      code: {
        python: `
def count_in_line(word, line):
    pile, last, count = [line], '', 0                    #@ begin
    while pile:                                          #@ take
        k = pile.pop()                                   #@ take
        if k > 2:                                        #@ take
            pile.append(k - 2)                           #@ open
            pile.append(k - 1)                           #@ open
            continue                                     #@ open
        last += 'a' if k == 1 else 'b'                   #@ letter
        if len(last) > len(word):                        #@ letter
            last = last[1:]
        if last == word:                                 #@ letter
            count += 1                                   #@ hit
    return count % 1000000007                            #@ end
`,
        js: `
function countInLine(word, line) {
  const pile = [line];                                   //@ begin
  let last = '', count = 0;                              //@ begin
  while (pile.length > 0) {                              //@ take
    const k = pile.pop();                                //@ take
    if (k > 2) {                                         //@ take
      pile.push(k - 2, k - 1);                           //@ open
      continue;                                          //@ open
    }
    last += k === 1 ? 'a' : 'b';                         //@ letter
    if (last.length > word.length) last = last.slice(1); //@ letter
    if (last === word) count++;                          //@ letter hit
  }
  return count % 1000000007;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countInLine(String word, int line) {
    ArrayDeque<Integer> pile = new ArrayDeque<>(List.of(line));   //@ begin
    String last = "";                                    //@ begin
    long count = 0;                                      //@ begin
    while (!pile.isEmpty()) {                            //@ take
      int k = pile.pop();                                //@ take
      if (k > 2) {                                       //@ take
        pile.push(k - 2);                                //@ open
        pile.push(k - 1);                                //@ open
        continue;                                        //@ open
      }
      last += k == 1 ? "a" : "b";                        //@ letter
      if (last.length() > word.length()) last = last.substring(1);   //@ letter
      if (last.equals(word)) count++;                    //@ letter hit
    }
    return (int) (count % 1000000007);                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countInLine(const string& word, int line) {
  vector<int> pile = {line};                             //@ begin
  string last;                                           //@ begin
  long long count = 0;                                   //@ begin
  while (!pile.empty()) {                                //@ take
    int k = pile.back();                                 //@ take
    pile.pop_back();                                     //@ take
    if (k > 2) {                                         //@ take
      pile.push_back(k - 2);                             //@ open
      pile.push_back(k - 1);                             //@ open
      continue;                                          //@ open
    }
    last += k == 1 ? 'a' : 'b';                          //@ letter
    if (last.size() > word.size()) last.erase(0, 1);     //@ letter
    if (last == word) count++;                           //@ letter hit
  }
  return count % 1000000007;                             //@ end
}
`,
      },
    },
    {
      id: 'a-look-at-every-bar',
      name: 'Keep both ends and search at every bar',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'For each of the n lines one text of at most 2m letters is joined and searched once from left to right. m is the length of the word.',
      idea: [
        'Draw a bar where the two copies meet. An occurrence lies in the left copy, in the right copy, or across the bar. The first two kinds have been counted with the shorter lines.',
        'Across the bar there is at least one letter of the word on each side. So it reaches at most m − 1 letters to the left and m − 1 to the right, m being its length.',
        'So of every line you need three things: its count, its first m − 1 letters and its last m − 1 letters. From these of two lines you get those of the next one.',
      ],
      right: 'Every occurrence in the new line is counted once: inside one of the copies by the count of that copy, or across the bar. The text at the bar has at most m − 1 letters on each side, so the word does not fit beside the bar, and whatever the search finds there is new. If a line is shorter than m − 1, its piece is the whole line, and joining two pieces still gives the right ends.',
      use: 'When the copies are joined in an order that does not repeat, or when each line has a rule of its own.',
      views: { bar: { type: 'row', label: 'letters around the bar' }, counts: { type: 'map', label: 'line → count' } },
      *steps({ word, line }) {
        const reach = word.length - 1
        let older = { start: 'a'.slice(0, reach), end: 'a'.slice(0, reach), count: +(word === 'a') }, newer = { start: 'b'.slice(0, reach), end: 'b'.slice(0, reach), count: +(word === 'b') }
        const counts = [[1, older.count]]
        if (line > 1) counts.push([2, newer.count])
        yield { at: 'begin', say: `Lines 1 and 2 are single letters. ${older.count + newer.count ? `The word is line ${older.count ? 1 : 2} itself.` : `“${word}” is in neither of them.`}${reach ? ` Of every line keep at most ${reach} letter${reach > 1 ? 's' : ''} at each end.` : ''}`, vars: { reach }, bar: { cells: [] }, counts: { pairs: [...counts] } }
        for (let k = 3; k <= line; k++) {
          const bar = newer.end + older.start, hits = found(bar, word), cut = newer.end.length
          const count = newer.count + older.count + hits.length
          const next = { start: (newer.start + older.start).slice(0, reach), end: ends(newer.end + older.end, reach), count }
          older = newer; newer = next
          counts.push([k, count])
          yield { at: ['bar', 'count', 'ends'], say: `Line ${k}: ${bar ? `“${bar.slice(0, cut)}” meets “${bar.slice(cut)}”. ${hits.length ? `The word lies across the bar ${times(hits.length)}` : 'No word across the bar'}` : 'A single letter never lies across the bar'}, so ${counts[k - 2][1]} + ${counts[k - 3][1]} + ${hits.length} = ${count}.`, vars: { k }, bar: { cells: bar, ...(cut ? { span: { 'line before': [0, cut - 1] } } : {}), tone: hits.length ? { good: covered(hits, word.length) } : {} }, counts: { pairs: [...counts], tone: { now: [k], pair: [k - 1, k - 2] } } }
        }
        const answer = line === 1 ? older.count : newer.count
        yield { at: 'end', say: `The word occurs ${times(answer)} in line ${line}.`, vars: {}, counts: { pairs: [...counts], tone: { good: [line] } } }
        return answer
      },
      code: {
        python: `
def hits(text, word):
    back, k, count = [0] * len(word), 0, 0
    for i in range(1, len(word)):
        while k > 0 and word[i] != word[k]:
            k = back[k - 1]
        k += word[i] == word[k]
        back[i] = k
    k = 0
    for letter in text:
        while k > 0 and (k == len(word) or letter != word[k]):
            k = back[k - 1]
        k += letter == word[k]
        count += k == len(word)
    return count

def count_in_line(word, line):
    reach = len(word) - 1                                #@ begin
    start, end = ['a'[:reach], 'b'[:reach]], ['a'[:reach], 'b'[:reach]]   #@ begin
    count = [int(word == 'a'), int(word == 'b')]         #@ begin
    for k in range(3, line + 1):
        found = hits(end[1] + start[0], word) if reach > 0 else 0   #@ bar
        total = (count[1] + count[0] + found) % 1000000007          #@ count
        joined = end[1] + end[0]                         #@ ends
        start = [start[1], (start[1] + start[0])[:reach]]           #@ ends
        end = [end[1], joined[max(0, len(joined) - reach):]]        #@ ends
        count = [count[1], total]                        #@ count
    return count[0] if line == 1 else count[1]           #@ end
`,
        js: `
function hits(text, word) {
  const back = new Array(word.length).fill(0);
  let k = 0, count = 0;
  for (let i = 1; i < word.length; i++) {
    while (k > 0 && word[i] !== word[k]) k = back[k - 1];
    if (word[i] === word[k]) k++;
    back[i] = k;
  }
  k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && (k === word.length || text[i] !== word[k])) k = back[k - 1];
    if (text[i] === word[k]) k++;
    if (k === word.length) count++;
  }
  return count;
}

function countInLine(word, line) {
  const reach = word.length - 1;                         //@ begin
  let start = ['a'.slice(0, reach), 'b'.slice(0, reach)], end = [...start];   //@ begin
  let count = [word === 'a' ? 1 : 0, word === 'b' ? 1 : 0];                   //@ begin
  for (let k = 3; k <= line; k++) {
    const found = reach > 0 ? hits(end[1] + start[0], word) : 0;              //@ bar
    const total = (count[1] + count[0] + found) % 1000000007;                 //@ count
    const joined = end[1] + end[0];                      //@ ends
    start = [start[1], (start[1] + start[0]).slice(0, reach)];                //@ ends
    end = [end[1], joined.slice(Math.max(0, joined.length - reach))];         //@ ends
    count = [count[1], total];                           //@ count
  }
  return line === 1 ? count[0] : count[1];               //@ end
}
`,
        java: `
class Solution {
  static int hits(String text, String word) {
    int[] back = new int[word.length()];
    int k = 0, count = 0;
    for (int i = 1; i < word.length(); i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = back[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      back[i] = k;
    }
    k = 0;
    for (char letter : text.toCharArray()) {
      while (k > 0 && (k == word.length() || letter != word.charAt(k))) k = back[k - 1];
      if (letter == word.charAt(k)) k++;
      if (k == word.length()) count++;
    }
    return count;
  }

  static int countInLine(String word, int line) {
    int reach = word.length() - 1, one = Math.min(1, reach);               //@ begin
    String[] start = {"a".substring(0, one), "b".substring(0, one)};       //@ begin
    String[] end = start.clone();                        //@ begin
    int[] count = {word.equals("a") ? 1 : 0, word.equals("b") ? 1 : 0};    //@ begin
    for (int k = 3; k <= line; k++) {
      int found = reach > 0 ? hits(end[1] + start[0], word) : 0;           //@ bar
      int total = (int) ((0L + count[1] + count[0] + found) % 1000000007); //@ count
      String first = start[1] + start[0], last = end[1] + end[0];          //@ ends
      start = new String[] {start[1], first.substring(0, Math.min(reach, first.length()))};   //@ ends
      end = new String[] {end[1], last.substring(Math.max(0, last.length() - reach))};        //@ ends
      count = new int[] {count[1], total};               //@ count
    }
    return line == 1 ? count[0] : count[1];              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int hits(const string& text, const string& word) {
  vector<int> back(word.size(), 0);
  size_t k = 0;
  int count = 0;
  for (size_t i = 1; i < word.size(); i++) {
    while (k > 0 && word[i] != word[k]) k = back[k - 1];
    if (word[i] == word[k]) k++;
    back[i] = k;
  }
  k = 0;
  for (char letter : text) {
    while (k > 0 && (k == word.size() || letter != word[k])) k = back[k - 1];
    if (letter == word[k]) k++;
    if (k == word.size()) count++;
  }
  return count;
}

int countInLine(const string& word, int line) {
  size_t reach = word.size() - 1;                        //@ begin
  vector<string> start = {string("a").substr(0, reach), string("b").substr(0, reach)};   //@ begin
  vector<string> end = start;                            //@ begin
  vector<long long> count = {word == "a", word == "b"};  //@ begin
  for (int k = 3; k <= line; k++) {
    int found = reach > 0 ? hits(end[1] + start[0], word) : 0;             //@ bar
    long long total = (count[1] + count[0] + found) % 1000000007;          //@ count
    string last = end[1] + end[0];                       //@ ends
    start = {start[1], (start[1] + start[0]).substr(0, reach)};            //@ ends
    end = {end[1], last.substr(last.size() - min(reach, last.size()))};    //@ ends
    count = {count[1], total};                           //@ count
  }
  return line == 1 ? count[0] : count[1];                //@ end
}
`,
      },
    },
    {
      id: 'bars-take-turns',
      name: 'Two bars that take turns',
      time: 'O(n + m)', space: 'O(m)', growth: false,
      cost: 'The short lines written down have at most about 7m letters together, and four texts are searched. After that each line costs one sum. m is the length of the word.',
      idea: [
        'From line 3 on each line begins with the line before it. So once the lines are long enough, all of them have the same first m − 1 letters, m being the length of the word.',
        'Each line ends with the line two before it. So the last m − 1 letters change, but only between two kinds: one for the lines with an even number, one for the odd ones.',
        'So there are only two kinds of bars. Write lines down until the last two have m − 1 letters each, and count the word in them and at the next two bars. From there on, each line is a sum of three known numbers.',
      ],
      right: 'The count of a line is the sum of the counts of its two copies and of what lies across the bar. The bar is decided by the end of the left copy and the beginning of the right one. All beginnings are equal, and the end of line k is the end of line k − 2, because line k is written with line k − 2 behind. So the bar of line k looks like the bar of line k − 2, and two of them stand for all.',
      use: 'Always when a text grows by the same rule in each step. Look for ends that stop changing or repeat.',
      views: { bar: { type: 'row', label: 'letters around the bar' }, counts: { type: 'map', label: 'line → count' } },
      *steps({ word, line }) {
        const reach = word.length - 1, lines = ['', 'a', 'b', 'ba'], blank = { cells: [] }
        while (lines.at(-2).length < reach) lines.push(lines.at(-1) + lines.at(-2))
        const last = lines.length - 1, counts = []
        const show = (text, cut, hits, tone = {}) => ({ bar: { cells: text, ...(cut ? { span: { 'line before': [0, cut - 1] } } : {}), tone: hits.length ? { good: covered(hits, word.length) } : {} }, counts: { pairs: [...counts], tone } })
        yield { at: 'write', say: `Write lines down until the last two have at least ${reach} letter${reach === 1 ? '' : 's'}. That is enough with lines ${last - 1} and ${last}: “${lines[last - 1]}” and “${lines[last]}”.`, vars: { reach }, bar: blank, counts: { pairs: [] } }
        if (line <= last) {
          const hits = found(lines[line], word)
          counts.push([line, hits.length])
          yield { at: 'short', say: `Line ${line} is among them. Count in it directly: the word occurs ${times(hits.length)}.`, vars: {}, ...show(lines[line], 0, hits, { good: [line] }) }
          return hits.length
        }
        for (const k of [last - 1, last]) {
          const hits = found(lines[k], word)
          counts.push([k, hits.length])
          yield { at: 'two', say: `Count in line ${k} itself, “${lines[k]}”: ${hits.length ? `the word occurs ${times(hits.length)}` : 'the word is not there'}.`, vars: {}, ...show(lines[k], 0, hits, { now: [k] }) }
        }
        const start = lines[last].slice(0, reach), bars = [lines[last], lines[last - 1]].map((text) => ends(text, reach) + start), across = bars.map((text) => found(text, word))
        for (let k = last + 1; k <= line; k++) {
          const turn = (k - last - 1) % 2, first = k - last <= 2, n = counts.length, a = counts[n - 1][1], b = counts[n - 2][1], more = across[turn].length
          counts.push([k, a + b + more])
          yield { at: [...(first ? ['bars'] : []), 'sum'], say: `Line ${k}: ${!bars[turn] ? 'no bar for a single letter' : first ? `the bar is “${bars[turn].slice(0, reach)}” against “${start}”, ${more ? `and the word is across it ${times(more)}` : 'without the word'}` : `the same bar as in line ${k - 2}, so ${more || 'nothing'} more`}. ${a} + ${b} + ${more} = ${a + b + more}.`, vars: { turn }, ...show(bars[turn], reach, across[turn], { now: [k], pair: [k - 1, k - 2] }) }
        }
        const answer = counts.at(-1)[1]
        yield { at: 'end', say: `The word occurs ${times(answer)} in line ${line}.`, vars: {}, counts: { pairs: [...counts], tone: { good: [line] } } }
        return answer
      },
      code: {
        python: `
def hits(text, word):
    back, k, count = [0] * len(word), 0, 0
    for i in range(1, len(word)):
        while k > 0 and word[i] != word[k]:
            k = back[k - 1]
        k += word[i] == word[k]
        back[i] = k
    k = 0
    for letter in text:
        while k > 0 and (k == len(word) or letter != word[k]):
            k = back[k - 1]
        k += letter == word[k]
        count += k == len(word)
    return count

def count_in_line(word, line):
    reach, lines = len(word) - 1, ['', 'a', 'b', 'ba']   #@ write
    while len(lines[-2]) < reach:                        #@ write
        lines.append(lines[-1] + lines[-2])              #@ write
    if line < len(lines):                                #@ write
        return hits(lines[line], word)                   #@ short
    before, last = hits(lines[-2], word), hits(lines[-1], word)   #@ two
    start = lines[-1][:reach]                            #@ bars
    bars = [text[len(text) - reach:] + start for text in (lines[-1], lines[-2])]   #@ bars
    more = [hits(text, word) for text in bars]           #@ bars
    for k in range(len(lines), line + 1):                #@ sum
        total = (last + before + more[(k - len(lines)) % 2]) % 1000000007          #@ sum
        before, last = last, total                       #@ sum
    return last                                          #@ end
`,
        js: `
function hits(text, word) {
  const back = new Array(word.length).fill(0);
  let k = 0, count = 0;
  for (let i = 1; i < word.length; i++) {
    while (k > 0 && word[i] !== word[k]) k = back[k - 1];
    if (word[i] === word[k]) k++;
    back[i] = k;
  }
  k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && (k === word.length || text[i] !== word[k])) k = back[k - 1];
    if (text[i] === word[k]) k++;
    if (k === word.length) count++;
  }
  return count;
}

function countInLine(word, line) {
  const reach = word.length - 1, lines = ['', 'a', 'b', 'ba'];             //@ write
  while (lines[lines.length - 2].length < reach) {       //@ write
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);         //@ write
  }
  if (line < lines.length) return hits(lines[line], word);                 //@ write short
  const [older, newer] = lines.slice(-2);                //@ two
  let before = hits(older, word), last = hits(newer, word);                //@ two
  const start = newer.slice(0, reach);                   //@ bars
  const bars = [newer, older].map((text) => text.slice(text.length - reach) + start);   //@ bars
  const more = bars.map((text) => hits(text, word));     //@ bars
  for (let k = lines.length; k <= line; k++) {           //@ sum
    const total = (last + before + more[(k - lines.length) % 2]) % 1000000007;          //@ sum
    before = last;                                       //@ sum
    last = total;                                        //@ sum
  }
  return last;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int hits(String text, String word) {
    int[] back = new int[word.length()];
    int k = 0, count = 0;
    for (int i = 1; i < word.length(); i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = back[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      back[i] = k;
    }
    k = 0;
    for (char letter : text.toCharArray()) {
      while (k > 0 && (k == word.length() || letter != word.charAt(k))) k = back[k - 1];
      if (letter == word.charAt(k)) k++;
      if (k == word.length()) count++;
    }
    return count;
  }

  static int countInLine(String word, int line) {
    int reach = word.length() - 1;                       //@ write
    List<String> lines = new ArrayList<>(List.of("", "a", "b", "ba"));     //@ write
    while (lines.get(lines.size() - 2).length() < reach) {                 //@ write
      lines.add(lines.get(lines.size() - 1) + lines.get(lines.size() - 2));   //@ write
    }
    if (line < lines.size()) return hits(lines.get(line), word);           //@ write short
    String older = lines.get(lines.size() - 2), newer = lines.get(lines.size() - 1);   //@ two
    long before = hits(older, word), last = hits(newer, word);             //@ two
    String start = newer.substring(0, reach);            //@ bars
    int[] more = {                                       //@ bars
      hits(newer.substring(newer.length() - reach) + start, word),         //@ bars
      hits(older.substring(older.length() - reach) + start, word)          //@ bars
    };
    for (int k = lines.size(); k <= line; k++) {         //@ sum
      long total = (last + before + more[(k - lines.size()) % 2]) % 1000000007;        //@ sum
      before = last;                                     //@ sum
      last = total;                                      //@ sum
    }
    return (int) last;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int hits(const string& text, const string& word) {
  vector<int> back(word.size(), 0);
  size_t k = 0;
  int count = 0;
  for (size_t i = 1; i < word.size(); i++) {
    while (k > 0 && word[i] != word[k]) k = back[k - 1];
    if (word[i] == word[k]) k++;
    back[i] = k;
  }
  k = 0;
  for (char letter : text) {
    while (k > 0 && (k == word.size() || letter != word[k])) k = back[k - 1];
    if (letter == word[k]) k++;
    if (k == word.size()) count++;
  }
  return count;
}

int countInLine(const string& word, int line) {
  size_t reach = word.size() - 1;                        //@ write
  vector<string> lines = {"", "a", "b", "ba"};           //@ write
  while (lines[lines.size() - 2].size() < reach) {       //@ write
    lines.push_back(lines.back() + lines[lines.size() - 2]);               //@ write
  }
  int next = lines.size();                               //@ write
  if (line < next) return hits(lines[line], word);       //@ write short
  string older = lines[next - 2], newer = lines[next - 1];                 //@ two
  long long before = hits(older, word), last = hits(newer, word);          //@ two
  string start = newer.substr(0, reach);                 //@ bars
  int more[] = {                                         //@ bars
    hits(newer.substr(newer.size() - reach) + start, word),                //@ bars
    hits(older.substr(older.size() - reach) + start, word)                 //@ bars
  };
  for (int k = next; k <= line; k++) {                   //@ sum
    long long total = (last + before + more[(k - next) % 2]) % 1000000007; //@ sum
    before = last;                                       //@ sum
    last = total;                                        //@ sum
  }
  return last;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up the two lines and no more',
      js: `
function countInLine(word, line) {
  const lines = ['', 'a', 'b', 'ba'];
  while (lines[lines.length - 2].length < word.length) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const counts = lines.map((text) => {
    let count = 0;
    for (let i = 0; i + word.length <= text.length; i++) if (text.startsWith(word, i)) count++;
    return count;
  });
  if (line < lines.length) return counts[line];
  let [before, last] = counts.slice(-2);
  for (let k = lines.length; k <= line; k++) [before, last] = [last, (last + before) % 1000000007];
  return last;
}
`,
    },
    {
      name: 'Every bar like the first one',
      js: `
function countInLine(word, line) {
  const reach = word.length - 1, lines = ['', 'a', 'b', 'ba'];
  while (lines[lines.length - 2].length < reach) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const hits = (text) => {
    let count = 0;
    for (let i = 0; i + word.length <= text.length; i++) if (text.startsWith(word, i)) count++;
    return count;
  };
  if (line < lines.length) return hits(lines[line]);
  const [older, newer] = lines.slice(-2);
  let before = hits(older), last = hits(newer);
  const more = hits(newer.slice(newer.length - reach) + newer.slice(0, reach));
  for (let k = lines.length; k <= line; k++) {
    [before, last] = [last, (last + before + more) % 1000000007];
  }
  return last;
}
`,
    },
    {
      name: 'Counts again what lies beside the bar',
      js: `
function countInLine(word, line) {
  const reach = word.length, lines = ['', 'a', 'b', 'ba'];
  while (lines[lines.length - 2].length < reach) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const hits = (text) => {
    let count = 0;
    for (let i = 0; i + word.length <= text.length; i++) if (text.startsWith(word, i)) count++;
    return count;
  };
  if (line < lines.length) return hits(lines[line]);
  const [older, newer] = lines.slice(-2);
  let before = hits(older), last = hits(newer);
  const more = [newer, older].map((text) => hits(text.slice(-reach) + newer.slice(0, reach)));
  for (let k = lines.length; k <= line; k++) {
    [before, last] = [last, (last + before + more[(k - lines.length) % 2]) % 1000000007];
  }
  return last;
}
`,
    },
    {
      name: 'Takes the beginning from line 1',
      js: `
function countInLine(word, line) {
  const reach = word.length - 1, lines = ['', 'a', 'b'];
  while (lines[lines.length - 2].length < reach) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const hits = (text) => {
    let count = 0;
    for (let i = 0; i + word.length <= text.length; i++) if (text.startsWith(word, i)) count++;
    return count;
  };
  if (line < lines.length) return hits(lines[line]);
  const [older, newer] = lines.slice(-2), start = older.slice(0, reach);
  let before = hits(older), last = hits(newer);
  const more = [newer, older].map((text) => hits(text.slice(text.length - reach) + start));
  for (let k = lines.length; k <= line; k++) {
    [before, last] = [last, (last + before + more[(k - lines.length) % 2]) % 1000000007];
  }
  return last;
}
`,
    },
    {
      name: 'Jumps over the whole word',
      js: `
function countInLine(word, line) {
  const lines = ['', 'a', 'b'];
  while (lines.length <= line) lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  return (lines[line].split(word).length - 1) % 1000000007;
}
`,
    },
    {
      name: 'Joins the lines the other way round',
      js: `
function countInLine(word, line) {
  const mirror = [...word].reverse().join('');
  const reach = mirror.length - 1, lines = ['', 'a', 'b', 'ba'];
  while (lines[lines.length - 2].length < reach) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const hits = (text) => {
    let count = 0;
    for (let i = 0; i + mirror.length <= text.length; i++) if (text.startsWith(mirror, i)) count++;
    return count;
  };
  if (line < lines.length) return hits(lines[line]);
  const [older, newer] = lines.slice(-2);
  let before = hits(older), last = hits(newer);
  const more = [newer, older].map((text) => hits(text.slice(text.length - reach) + newer.slice(0, reach)));
  for (let k = lines.length; k <= line; k++) {
    [before, last] = [last, (last + before + more[(k - lines.length) % 2]) % 1000000007];
  }
  return last;
}
`,
    },
    {
      name: 'Divides only at the end',
      js: `
function countInLine(word, line) {
  const reach = word.length - 1, lines = ['', 'a', 'b', 'ba'];
  while (lines[lines.length - 2].length < reach) {
    lines.push(lines[lines.length - 1] + lines[lines.length - 2]);
  }
  const hits = (text) => {
    let count = 0;
    for (let i = 0; i + word.length <= text.length; i++) if (text.startsWith(word, i)) count++;
    return count;
  };
  if (line < lines.length) return hits(lines[line]);
  const [older, newer] = lines.slice(-2);
  let before = hits(older), last = hits(newer);
  const more = [newer, older].map((text) => hits(text.slice(text.length - reach) + newer.slice(0, reach)));
  for (let k = lines.length; k <= line; k++) {
    [before, last] = [last, last + before + more[(k - lines.length) % 2]];
  }
  return last % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the bar', text: 'Counting in both copies and adding up misses every occurrence that lies half in one and half in the other. In line 7 that is one of three.', wrong: 'Adds up the two lines and no more', shows: { word: 'abb', line: 7 } },
    { title: 'One letter too many at the bar', text: 'Keep one letter less than the word has. With a whole word on each side, the search also finds occurrences that lie beside the bar, and these have been counted before.', wrong: 'Counts again what lies beside the bar', shows: { word: 'b', line: 5 } },
    { title: 'Taking all bars for equal', text: 'The lines do begin alike, but they end in turns with a and with b. So “abab” lies across every second bar.', wrong: 'Every bar like the first one', shows: { word: 'abab', line: 8 } },
    { title: 'Beginning the rule one line too early', text: 'Line 2 does not begin with line 1. With a word of two letters one letter of each line is enough, and then it is tempting to take the a of line 1 for the beginning.', wrong: 'Takes the beginning from line 1', shows: { word: 'bb', line: 5 } },
    { title: 'Jumping behind each occurrence', text: 'The word may begin again inside itself. Many ready-made search functions go on behind it and miss that.', wrong: 'Jumps over the whole word', shows: { word: 'bab', line: 6 } },
  ],
  questions: [
    { q: 'What if `line` were as large as 10 to the power of 18?', a: 'Then one sum for each line is too slow. Two lines together are always the same step, a multiplication with a small table of numbers. Such a table can be squared again and again, and about 60 squarings are enough.' },
    { q: 'Is there a way without the bar?', a: 'Yes. Ask for each state of the search, that is how many letters of the word already fit, where a whole line leads and how often the word is completed on the way. For a longer line put two such tables one behind the other. That costs m steps per line, but it works for any rule of joining.' },
    { q: 'Why does nobody need the middle of a long line?', a: 'It lies deep inside one of the two copies, and there it has been counted when the copy was made. Only the place where two copies touch is new.' },
    { q: 'Would other first lines change anything?', a: 'Not the method. The second line may be any text, and from the third on each line still begins with the one before it. Only the lines you write down at the beginning are different.' },
  ],
  related: ['how-often-does-a-word-occur', 'fibonacci-number-with-a-huge-index', 'how-often-does-every-beginning-occur', 'find-a-word-in-a-text'],
}
