const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const wordsOf = (text) => text.toLowerCase().match(/[a-z]+/g) ?? []
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const where = (words, word) => range(0, words.length).filter((i) => words[i] === word)

export default {
  rank: 192,
  title: 'Most frequent word of a text',
  also: ['most common word', 'count words', 'word frequency'],
  level: 'easy',
  sections: ['strings'],
  tags: ['hash map', 'counting', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Find the word a text uses most often, no matter whether it is written with capitals or has a comma behind it.',

  task: [
    'A reading group wants to know which word its author likes best. You get the `text`. A word is a run of letters that is as long as possible. Everything else, such as spaces, commas and full stops, only separates words.',
    'Capitals do not matter: Rain and rain are the same word. Return the word that comes most often, in small letters.',
    'If several words come equally often, return the one that is first in the alphabet. If the text has no word at all, return an empty text.',
  ],
  call: {
    name: 'favouriteWord',
    takes: { text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 36, letters: 'A-Za-z .,;', lettersSay: 'only letters from a to z, spaces, commas, semicolons and full stops' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'Up, up and UP. We sit and go.' }, out: 'up', why: '“up” is there three times, each time written in another way. “and” comes twice, all others once.' },
    { in: { text: 'to be or not to be' }, out: 'be', why: '“to” and “be” both come twice. In the alphabet, be is in front of to.' },
    { in: { text: 'tea.tea;milk milk, milk tea.tea' }, out: 'tea', why: 'A full stop or a semicolon ends a word too, also without a space behind it. That makes four times tea and three times milk.' },
    { in: { text: '. ,' }, out: '', why: 'There is no letter in it, so there is no word.' },
  ],
  limits: [
    { is: '0 to 100,000 letters and signs', so: 'That can be 50,000 words. Going through the whole text for each word would be billions of comparisons.' },
    { is: 'Only letters from a to z, spaces, commas, semicolons and full stops', met: ({ text }) => /[a-z]/.test(text) && /[A-Z]/.test(text) && /;/.test(text) && /\./.test(text) && /,/.test(text), so: 'Words with an accent or an apostrophe need no thought here.' },
  ],
  hints: [
    'Two things come one after the other: first make a clean list of words out of the text, then count. What do you do with capitals and signs?',
    'You read a word. Where do you look up how often it has come before, without going through the text again?',
    'Keep a map from word to number. When a number has just gone up, compare it with the best so far, and think of the case that both are equal.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the text, cut at the spaces', index: false }, words: { type: 'row', label: 'the words', index: false } },
    *steps({ text }) {
      const raw = text.split(' '), words = wordsOf(text)
      const draw = (say, tone = {}, cells = [], marks = {}) => ({ say, text: { cells: raw, tone }, words: { cells, tone: marks } })
      yield draw('A text comes in, with capitals, commas and full stops.')
      yield draw('Cut only at the spaces, “Up,” and “up” and “UP.” would be three different things. That is not meant.', { bad: [0, 1, 3] })
      yield draw('Signs belong to no word, and capitals count as small letters. These are the eight words.', {}, words)
      yield draw('“and” comes twice.', {}, words, { pair: where(words, 'and') })
      yield draw('“up” comes three times. No other word comes as often, so the answer is up, in small letters.', {}, words, { good: where(words, 'up') })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'One word', in: { text: 'Hello' } },
    { name: 'All words once', in: { text: 'one two three four five six' } },
    { name: 'Tie, the later one is first in line', in: { text: 'pear, apple, pear, apple' } },
    { name: 'A word inside another', in: { text: 'an ant and an ape can' } },
    { name: 'Signs at both ends', in: { text: '..;so, so; no, .' } },
    { name: 'One word in many spellings', in: { text: 'aB Ab ab AB ba ba ba' } },
    { name: 'A name that every JavaScript object has', in: { text: 'constructor and constructor' } },
    { name: 'The last word takes the lead', in: { text: 'a b b a c c c' } },
    { name: 'Capitals decide', in: { text: 'Go, stop. go, stop; GO' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 36)) {
    const few = n > 36 ? r.list(2000, () => r.word(r.int(2, 5), 'abcdefgh')) : ['so', 'no', 'on', 'cat', 'act', 'at']
    let text = r.chance(0.2) ? '. ' : ''
    while (text.length < n) {
      const word = r.pick(few), kind = r.int(0, 5)
      text += (kind === 0 ? word.toUpperCase() : kind === 1 ? word[0].toUpperCase() + word.slice(1) : word) + r.pick([' ', ' ', ' ', ', ', '. ', ';'])
    }
    return { text: text.slice(0, n) }
  },
  worst(n) {
    const abc = 'abcdefghijklmnopqrstuvwxyz', word = (i) => [17576, 676, 26, 1].map((k) => abc[Math.floor(i / k) % 26]).join('')
    return { text: range(0, Math.ceil(n / 5)).map(word).join(' ').padEnd(n, '.').slice(0, n) }
  },

  approaches: [
    {
      id: 'count-each-anew',
      name: 'Go through all words for each word',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of words. For each of them all n are compared, so 20,000 words need 400 million comparisons. The list of words is all that is stored.',
      idea: ['First turn the text into a list of words: all letters small, and a new word after each sign or space.', 'Then take the words one by one and count how often each of them is in the list. Remember the best word. If the numbers are equal, keep the one that is first in the alphabet.'],
      right: 'Every word of the text is taken once and gets its true number, because the whole list is gone through for it. The comparison keeps the higher number, and with equal numbers the word that is first in the alphabet. So at the end no other word can be ahead.',
      use: 'For a sentence or two. A word that comes often is counted again and again, and that is what the other ways avoid.',
      views: { words: { type: 'row', label: 'words', index: false } },
      *steps({ text }) {
        const words = wordsOf(text)
        let answer = '', best = 0
        yield { at: 'words', say: words.length ? `Wanted is the word that comes most often. Make all letters small and cut at every sign and space. That gives ${words.length} ${words.length === 1 ? 'word' : 'words'}.` : 'There is not a single letter in the text, so the list of words is empty.', vars: { answer, best }, words: { cells: words } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], at = where(words, word), count = at.length
          const more = count > best, first = count === best && word < answer, old = answer
          if (more || first) { answer = word; best = count }
          const why = more ? (old ? `That is more than “${old}” has, so it leads.` : 'It is the first word, so it leads.') : first ? `As often as “${old}”, but first in the alphabet.` : word === old ? 'We knew that already.' : `“${old}” stays in front${count === best ? ', it is first in the alphabet' : ''}.`
          yield { at: more || first ? ['count', 'better'] : 'count', say: `“${word}” is there ${times(count)}. ${why}`, vars: { word, count, answer, best }, words: { cells: words, at: { i }, tone: { [more || first ? 'good' : 'pair']: at } } }
        }
        yield { at: 'end', say: answer ? `All words are counted. The answer is “${answer}”.` : 'Without a word the answer is an empty text.', vars: { answer, best }, words: { cells: words, tone: { good: where(words, answer) } } }
        return answer
      },
      code: {
        python: `
import re

def favourite_word(text):
    words = re.findall("[a-z]+", text.lower())          #@ words
    answer, best = "", 0
    for word in words:
        count = 0                                       #@ count
        for other in words:                             #@ count
            if other == word:
                count += 1                              #@ count
        if count > best or (count == best and word < answer):
            answer, best = word, count                  #@ better
    return answer                                       #@ end
`,
        js: `
function favouriteWord(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];       //@ words
  let answer = "", best = 0;
  for (const word of words) {
    let count = 0;                                               //@ count
    for (const other of words) {                                 //@ count
      if (other === word) count++;                               //@ count
    }
    if (count > best || (count === best && word < answer)) {
      answer = word;                                             //@ better
      best = count;                                              //@ better
    }
  }
  return answer;                                                 //@ end
}
`,
        java: `
class Solution {
  static String[] wordsOf(String text) {
    String clean = text.toLowerCase().replaceAll("[^a-z]+", " ").trim();
    return clean.isEmpty() ? new String[0] : clean.split(" ");
  }

  static String favouriteWord(String text) {
    String[] words = wordsOf(text);                              //@ words
    String answer = "";
    int best = 0;
    for (String word : words) {
      int count = 0;                                             //@ count
      for (String other : words) {                               //@ count
        if (other.equals(word)) count++;                         //@ count
      }
      if (count > best || (count == best && word.compareTo(answer) < 0)) {
        answer = word;                                           //@ better
        best = count;                                            //@ better
      }
    }
    return answer;                                               //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

vector<string> wordsOf(const string& text) {
  vector<string> words;
  string word;
  for (char c : text + " ") {
    if (isalpha(c)) word += tolower(c);
    else if (!word.empty()) { words.push_back(word); word = ""; }
  }
  return words;
}

string favouriteWord(const string& text) {
  vector<string> words = wordsOf(text);                          //@ words
  string answer;
  int best = 0;
  for (const string& word : words) {
    int count = 0;                                               //@ count
    for (const string& other : words) {                          //@ count
      if (other == word) count++;                                //@ count
    }
    if (count > best || (count == best && word < answer)) {
      answer = word;                                             //@ better
      best = count;                                              //@ better
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-the-words',
      name: 'Sort the words, then measure the runs',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting n words takes the most time. After that one walk is enough, and besides the list only a few numbers are kept.',
      idea: ['Sort the list of words. Now all copies of a word stand in one run, side by side.', 'Walk through and count how long the current run is. When it gets longer than the longest so far, its word is the new answer.', 'The rule for equal numbers comes for free: the runs follow each other in the order of the alphabet, and a later run of the same length changes nothing.'],
      right: 'In a sorted list nothing can stand between two equal words except more copies. So the length of a run is the true number of that word. The answer changes only when a run is really longer, so among runs of the same length the first one stays, and that is the word in front in the alphabet.',
      use: 'When the words are to be listed in order anyway, or when a hash map is not at hand.',
      views: { sorted: { type: 'row', label: 'words', index: false } },
      *steps({ text }) {
        const words = wordsOf(text), before = [...words]
        yield { at: 'words', say: before.length ? 'Wanted is the word that comes most often. In this list its copies lie apart, so they are hard to count.' : 'The text has no letters, so there is nothing to sort.', vars: {}, sorted: { cells: before } }
        words.sort()
        yield { at: 'sort', say: 'Sort it. Copies of the same word are neighbours now.', vars: {}, sorted: { cells: words } }
        let answer = '', best = 0, run = 0
        for (let i = 0; i < words.length; i++) {
          const again = i > 0 && words[i] === words[i - 1]
          run = again ? run + 1 : 1
          const more = run > best
          if (more) { best = run; answer = words[i] }
          yield {
            at: more ? ['run', 'longer'] : 'run',
            say: `${again ? `“${words[i]}” again, the run is ${run} long.` : `A new run begins with “${words[i]}”.`} ${more ? `${best === 1 ? 'It is the first one' : 'No run before was as long'}, so “${answer}” leads.` : `“${answer}” had ${best}, so nothing changes.`}`,
            vars: { run, answer, best },
            sorted: { cells: words, at: { i }, tone: { [more ? 'good' : 'now']: range(i - run + 1, i + 1), gone: range(0, i - run + 1) } },
          }
        }
        yield { at: 'end', say: answer ? `The longest run belongs to “${answer}”. That is the answer.` : 'No word, no run. The answer is an empty text.', vars: { answer, best }, sorted: { cells: words, tone: { good: where(words, answer) } } }
        return answer
      },
      code: {
        python: `
import re

def favourite_word(text):
    words = re.findall("[a-z]+", text.lower())             #@ words
    words.sort()                                           #@ sort
    answer, best, run = "", 0, 0
    for i, word in enumerate(words):
        run = run + 1 if i > 0 and word == words[i - 1] else 1  #@ run
        if run > best:
            answer, best = word, run                       #@ longer
    return answer                                          #@ end
`,
        js: `
function favouriteWord(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];       //@ words
  words.sort();                                                  //@ sort
  let answer = "", best = 0, run = 0;
  for (let i = 0; i < words.length; i++) {
    run = i > 0 && words[i] === words[i - 1] ? run + 1 : 1;      //@ run
    if (run > best) {
      answer = words[i];                                         //@ longer
      best = run;                                                //@ longer
    }
  }
  return answer;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] wordsOf(String text) {
    String clean = text.toLowerCase().replaceAll("[^a-z]+", " ").trim();
    return clean.isEmpty() ? new String[0] : clean.split(" ");
  }

  static String favouriteWord(String text) {
    String[] words = wordsOf(text);                              //@ words
    Arrays.sort(words);                                          //@ sort
    String answer = "";
    int best = 0, run = 0;
    for (int i = 0; i < words.length; i++) {
      run = i > 0 && words[i].equals(words[i - 1]) ? run + 1 : 1;  //@ run
      if (run > best) {
        answer = words[i];                                       //@ longer
        best = run;                                              //@ longer
      }
    }
    return answer;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cctype>
#include <string>
#include <vector>
using namespace std;

vector<string> wordsOf(const string& text) {
  vector<string> words;
  string word;
  for (char c : text + " ") {
    if (isalpha(c)) word += tolower(c);
    else if (!word.empty()) { words.push_back(word); word = ""; }
  }
  return words;
}

string favouriteWord(const string& text) {
  vector<string> words = wordsOf(text);                          //@ words
  sort(words.begin(), words.end());                              //@ sort
  string answer;
  int best = 0, run = 0;
  for (size_t i = 0; i < words.size(); i++) {
    run = i > 0 && words[i] == words[i - 1] ? run + 1 : 1;       //@ run
    if (run > best) {
      answer = words[i];                                         //@ longer
      best = run;                                                //@ longer
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
    {
      id: 'map-of-counts',
      name: 'Count in a map while reading',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each word costs one step in the map and one comparison. The map has one entry for each different word.',
      idea: ['Keep a map from word to number. Read the words one after the other and add 1 to the entry of each. A word that is not in the map yet has come 0 times.', 'Only the entry that has just grown can take the lead. So compare it with the best right away: a higher number wins, and with equal numbers the word that is first in the alphabet.'],
      right: 'The number of a word is complete when its last copy is read. Let m be the highest number at the end. Each word that reaches m is compared with the leader at the moment it does so, and from then on only another word with m can replace it, if it is first in the alphabet. So the right one is left over.',
      use: 'The usual choice, also when the text comes piece by piece: the answer is up to date after every word.',
      views: { words: { type: 'row', label: 'words', index: false }, counts: { type: 'map', label: 'counts: word → how often' } },
      *steps({ text }) {
        const words = wordsOf(text), counts = new Map()
        let answer = '', best = 0
        yield { at: 'words', say: words.length ? 'Wanted is the word that comes most often. The map will hold a count for each word, so one reading is enough. It is still empty.' : 'There is no word to read, and the map stays empty.', vars: { answer, best }, words: { cells: words }, counts: { pairs: counts } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], known = counts.has(word), count = (counts.get(word) ?? 0) + 1, old = answer
          counts.set(word, count)
          const lead = count > best || (count === best && word < answer)
          const why = count > best ? (old === word ? 'It leads by more now.' : old ? `That is more than “${old}” has, so “${word}” leads.` : 'It is the first word, so it leads.') : lead ? `As many as “${old}”, but first in the alphabet, so “${word}” leads.` : `“${old}” stays in front${count === best ? ', it is first in the alphabet' : ''}.`
          if (lead) { answer = word; best = count }
          yield {
            at: lead ? ['count', 'better'] : 'count',
            say: `${known ? `“${word}” is known, its number goes up to ${count}.` : `“${word}” is new and gets a 1.`} ${why}`,
            vars: { word, count, answer, best },
            words: { cells: words, at: { i }, tone: { kept: range(0, i), now: [i] } },
            counts: { pairs: counts, tone: { [lead ? 'good' : 'now']: [word] } },
          }
        }
        yield { at: 'end', say: answer ? `The text is read. “${answer}” came ${times(best)}, and that is the answer.` : 'Nothing was counted, so the answer is an empty text.', vars: { answer, best }, words: { cells: words, tone: { good: where(words, answer) } }, counts: { pairs: counts, tone: answer ? { good: [answer] } : {} } }
        return answer
      },
      code: {
        python: `
import re

def favourite_word(text):
    counts = {}
    answer, best = "", 0
    for word in re.findall("[a-z]+", text.lower()):        #@ words
        count = counts.get(word, 0) + 1                    #@ count
        counts[word] = count                               #@ count
        if count > best or (count == best and word < answer):
            answer, best = word, count                     #@ better
    return answer                                          #@ end
`,
        js: `
function favouriteWord(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];       //@ words
  const counts = new Map();
  let answer = "", best = 0;
  for (const word of words) {
    const count = (counts.get(word) || 0) + 1;                   //@ count
    counts.set(word, count);                                     //@ count
    if (count > best || (count === best && word < answer)) {
      answer = word;                                             //@ better
      best = count;                                              //@ better
    }
  }
  return answer;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] wordsOf(String text) {
    String clean = text.toLowerCase().replaceAll("[^a-z]+", " ").trim();
    return clean.isEmpty() ? new String[0] : clean.split(" ");
  }

  static String favouriteWord(String text) {
    Map<String, Integer> counts = new HashMap<>();
    String answer = "";
    int best = 0;
    for (String word : wordsOf(text)) {                          //@ words
      int count = counts.getOrDefault(word, 0) + 1;              //@ count
      counts.put(word, count);                                   //@ count
      if (count > best || (count == best && word.compareTo(answer) < 0)) {
        answer = word;                                           //@ better
        best = count;                                            //@ better
      }
    }
    return answer;                                               //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> wordsOf(const string& text) {
  vector<string> words;
  string word;
  for (char c : text + " ") {
    if (isalpha(c)) word += tolower(c);
    else if (!word.empty()) { words.push_back(word); word = ""; }
  }
  return words;
}

string favouriteWord(const string& text) {
  unordered_map<string, int> counts;
  string answer;
  int best = 0;
  for (const string& word : wordsOf(text)) {                     //@ words
    int count = ++counts[word];                                  //@ count
    if (count > best || (count == best && word < answer)) {
      answer = word;                                             //@ better
      best = count;                                              //@ better
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a word with capitals as another word',
      js: `
function favouriteWord(text) {
  const counts = new Map();
  let answer = "", best = 0;
  for (const word of text.match(/[A-Za-z]+/g) || []) {
    const count = (counts.get(word) || 0) + 1;
    counts.set(word, count);
    if (count > best || (count === best && word.toLowerCase() < answer)) { answer = word.toLowerCase(); best = count; }
  }
  return answer;
}
`,
    },
    {
      name: 'Cuts at the spaces only, so signs stay on the words',
      js: `
function favouriteWord(text) {
  const counts = new Map();
  let answer = "", best = 0;
  for (const word of text.toLowerCase().split(" ")) {
    if (!word) continue;
    const count = (counts.get(word) || 0) + 1;
    counts.set(word, count);
    if (count > best || (count === best && word < answer)) { answer = word; best = count; }
  }
  return answer.replace(/[^a-z]/g, "");
}
`,
    },
    {
      name: 'With equal numbers, keeps the word that came first in the text',
      js: `
function favouriteWord(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[a-z]+/g) || []) counts.set(word, (counts.get(word) || 0) + 1);
  let answer = "", best = 0;
  for (const [word, count] of counts) if (count > best) { answer = word; best = count; }
  return answer;
}
`,
    },
    {
      name: 'Counts in a plain object that has names of its own',
      why: 'Only words that every JavaScript object knows as a name show it, such as constructor.',
      js: `
function favouriteWord(text) {
  const counts = {};
  let answer = "", best = 0;
  for (const word of text.toLowerCase().match(/[a-z]+/g) || []) {
    counts[word] = (counts[word] || 0) + 1;
    if (counts[word] > best || (counts[word] === best && word < answer)) { answer = word; best = counts[word]; }
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the capitals', text: 'The first word of a sentence has a capital, the same word later has not. Make the whole text small before you cut it, then both land in the same entry.', wrong: 'Counts a word with capitals as another word', shows: { text: 'We go. Oh, oh, we go, WE' } },
    { title: 'Cutting at spaces only', text: '“rain,” with its comma is another text than “rain”. Collect runs of letters instead of splitting at spaces, then it does not matter which signs there are.', wrong: 'Cuts at the spaces only, so signs stay on the words', shows: { text: 'rain, sun, rain. sun and rain' } },
    { title: 'Leaving a tie to chance', text: 'A map hands out its entries in the order of arrival, or in no order you can rely on. The rule for equal numbers has to stand in the comparison itself.', wrong: 'With equal numbers, keeps the word that came first in the text', shows: { text: 'yes no' } },
    { title: 'A plain object as a map', text: 'In JavaScript every plain object comes with names such as `constructor`. The first look at that word finds a function instead of nothing, and the counting goes wrong. A `Map` starts out really empty.', wrong: 'Counts in a plain object that has names of its own', shows: { text: 'constructor' } },
    { title: 'An empty word in the list', text: 'Splitting a text that begins with a sign gives an empty piece in front. If it is counted, a text without words suddenly has a favourite of length 0, or an empty piece wins.' },
  ],
  questions: [
    { q: 'What about words such as don’t or well-known?', a: 'Here they do not occur. In a real text you decide first whether the apostrophe and the hyphen belong to a word. Then allow them in the pattern for a word, but only between two letters. Otherwise a dash with spaces around it counts as a word too. The counting stays the same.' },
    { q: 'How do I get the ten most frequent words?', a: 'Count everything first. Then sort the entries of the map by their number, or keep the best ten in a heap, which is quicker when there are many different words.' },
    { q: 'What if the text does not fit into memory?', a: 'Read it in pieces. The map holds each different word only once, and even in very long texts these are not many. Take care of a word that is cut in two at the end of a piece.' },
    { q: 'Does sorting have an advantage over the map?', a: 'It needs no hash function and gives the words in order, so equal numbers need no extra rule. For the plain question the map is faster.' },
  ],
  related: ['k-most-frequent-values', 'group-words-with-the-same-letters', 'first-letter-that-occurs-once'],
}
