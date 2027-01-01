const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const total = (words) => words.reduce((sum, word) => sum + word.length, 0)
// A dot stands in front of the letter the word waits for
const dotted = (word, done) => `${word.slice(0, done)}·${word.slice(done)}`
const TEXT = { type: 'row', label: 'text' }, DONE = { type: 'items', label: 'finished words' }

export default {
  rank: 698,
  title: 'Many words, one long text',
  also: ['number of matching subsequences', 'count words that are subsequences', 'many subsequence checks at once'],
  level: 'medium',
  sections: ['strings', 'offline-methods'],
  tags: ['two pointers', 'hash map', 'queue', 'binary search'],
  topics: ['hash-tables', 'arrays'],
  about: 'Which of many words can be read in a long text if you may skip letters? One walk through the text answers it for all of them.',

  task: [
    'Each child in a class holds a card with one word. The teacher reads out a `text` letter by letter. A child crosses off the first letter of its word as soon as it hears it, then waits for the second one, and so on. One called letter crosses off **at most one** letter on a card.',
    'A child is finished when its whole word is crossed off. So the letters of the word have to come up in the text in the same order, but other letters may stand in between.',
    'Return how many of the `words` are finished at the end. If two children hold the same word, both count.',
  ],
  call: {
    name: 'wordsFinished',
    takes: {
      text: { type: 'string', label: 'The text', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'The words', least: 1, upTo: 5000, most: 5 },
    },
    valid: ({ words }) => (words.some((word) => !/^[a-z]{1,50}$/.test(word)) ? 'The words: each has 1 to 50 small letters from a to z.' : total(words) > 100000 ? 'The words: 100,000 letters together at most.' : undefined),
    gives: 'int',
  },
  examples: [
    { in: { text: 'sandcastle', words: ['sale', 'cat', 'dad', 'salt', 'ace'] }, out: 3, why: 'The words sale, cat and ace can be read from left to right. For dad there is only one d. For salt the t comes before the l.' },
    { in: { text: 'hop', words: ['hoop', 'hop', 'hop'] }, out: 2, why: 'Two children hold hop, and both count. The text has only one o, and that crosses off just one o of hoop.' },
    { in: { text: 'melon', words: ['lemon', 'men', 'on'] }, out: 2, why: 'The word lemon has the same letters as the text, but after the l no e comes any more. The letters of on stand side by side, which is fine too.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in the text, 1 to 5,000 words', so: 'A walk of its own through the text for every word may take 500 million steps.' },
    { is: '1 to 50 letters in a word, 100,000 letters in all words together', so: 'Every letter of every card is crossed off once at most. That is little work, if each call reaches only the children who wait for it.', met: ({ words }) => words.some((word) => word.length === 50) || total(words) === 100000 },
  ],
  hints: [
    'For a single word one walk is enough: a finger on the word moves on whenever the text has the letter it points at. What is wasted if you do that for every word?',
    'When the teacher calls an l, only some children have to do anything. How could they stand in the room so that you find them at once?',
    'Send every child into the corner with the letter it waits for. A call empties one corner, and each child from there goes to its next corner. What about a word such as hoop?',
  ],
  asks: {
    views: { text: TEXT, word: { type: 'row', label: 'word' }, done: DONE },
    *steps({ text }) {
      const draw = (say, word, tone, own, done) => ({ say, text: { cells: text, tone }, word: { cells: word, tone: own }, done: { cells: done } })
      yield draw('Five words. Which of them can be read in the text if letters may be skipped?', 'sale', {}, {}, [])
      yield draw('s, a, l and e come up in this order. So sale is finished.', 'sale', { good: [0, 1, 8, 9] }, { good: range(0, 4) }, ['sale'])
      yield draw('For dad there is a d and an a behind it, but no second d. One letter counts only once.', 'dad', { good: [3, 5] }, { good: [0, 1], bad: [2] }, ['sale'])
      yield draw('For salt all four letters are there, but the t comes before the l.', 'salt', { good: [0, 1, 8], bad: [7] }, { good: range(0, 3), bad: [3] }, ['sale'])
      yield draw('cat and ace can be read as well. Three words are finished, so the answer is 3.', 'ace', { good: [1, 4, 9] }, { good: range(0, 3) }, ['sale', 'cat', 'ace'])
    },
  },
  cases: [
    { name: 'One letter, one word', in: { text: 'a', words: ['a'] } },
    { name: 'No word fits', in: { text: 'moon', words: ['sun', 'no', 'noon'] } },
    { name: 'A word longer than the text', in: { text: 'tea', words: ['teapot', 'tea'] } },
    { name: 'Doubled letters', in: { text: 'balloon', words: ['ball', 'loon', 'lll', 'oo', 'bon'] } },
    { name: 'Three times the same word', in: { text: 'garden', words: ['den', 'den', 'den', 'end'] } },
    { name: 'The same letter again and again', in: { text: 'aaaa', words: ['a', 'aaa', 'aaaa', 'aaaaa'] } },
    { name: 'All wait for the same letter', in: { text: 'planet', words: ['pan', 'pet', 'pen', 'plate'] } },
    { name: 'The last letter finishes it', in: { text: 'window', words: ['wow', 'widow', 'own'] } },
    { name: 'A letter the text does not have', in: { text: 'river', words: ['rive', 'liver', 'rivet'] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n !== undefined) {
      const letters = 'abcdefghijklmnopqrstuvwxyz', text = r.word(n, letters)
      return { text, words: r.list(Math.min(n, 5000), (i) => (i === 0 ? r.word(50, letters) : r.word(r.int(1, 19), i % 2 ? letters : 'abcd'))) }
    }
    const letters = r.pick(['ab', 'abc', 'abcde'])
    return { text: r.word(r.int(1, 10), letters), words: r.list(r.int(1, 5), () => r.word(r.int(1, 5), letters)) }
  },
  // Words that wait until the very end: every walk of its own goes through the whole text
  worst: (n) => ({ text: `${'ab'.repeat(Math.ceil(n / 2)).slice(0, n - 1)}z`, words: range(0, Math.min(5000, Math.max(1, Math.floor(n / 20)))).map((i) => `${'ab'.repeat(9)}${i % 2 ? 'z' : 'y'}`) }),

  approaches: [
    {
      id: 'walk-per-word',
      name: 'A walk through the text for each word',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'n is the number of letters in the text, q the number of words. A word that is not finished early reads the text to its end.',
      idea: ['Take one word and put a finger on its first letter. Walk through the text. Whenever the text has the letter under the finger, move the finger on.', 'If the finger gets past the last letter, the word is finished. Then begin again at the front of the text with the next word.'],
      right: 'Taking the first letter that fits is never worse than waiting for a later one: whatever comes behind the later one comes behind the earlier one too. So if the walk does not finish the word, nothing does.',
      use: 'For a few words, or when each word comes with a text of its own.',
      views: { text: TEXT, word: { type: 'row', label: 'word' }, done: DONE },
      *steps({ text, words }) {
        const done = []
        const draw = (at, say, word, used, k, extra = {}) => ({ at, say, vars: { finished: done.length }, text: { cells: text, tone: { gone: range(0, extra.to ?? 0).filter((i) => !used.includes(i)), good: used, ...(extra.text ?? {}) } }, word: { cells: word, at: k === undefined ? {} : { k }, tone: { good: range(0, used.length), ...(extra.word ?? {}) } }, done: { cells: [...done], tone: extra.done ?? {} } })
        yield draw('begin', `${words.length === 1 ? 'There is one word' : `There are ${words.length} words`}. Walk through the whole text for each of them.`, words[0], [])
        for (const word of words) {
          const used = []
          let k = 0
          for (let i = 0; i < text.length && k < word.length; i++) {
            if (text[i] !== word[k]) continue
            used.push(i)
            k++
            yield draw('match', `${word}: the ${word[k - 1]} comes up at place ${i}. ${k < word.length ? `Now wait for ${word[k]}.` : 'That was the last letter.'}`, word, [...used], k, { to: i })
          }
          if (k === word.length) {
            done.push(word)
            yield draw('finish', `${word} is finished. That makes ${done.length}.`, word, used, k, { to: used.at(-1), done: { good: [done.length - 1] } })
          } else yield draw('check', `${word}: the text is over, and ${word[k]} did not come. Not finished.`, word, used, k, { to: text.length, word: { bad: [k] } })
        }
        yield draw('end', `All words had their walk. The answer is ${done.length}.`, words.at(-1), [])
        return done.length
      },
      code: {
        python: `
def words_finished(text, words):
    finished = 0                               #@ begin
    for word in words:
        k = 0
        for letter in text:
            if letter == word[k]:
                k += 1                         #@ match
                if k == len(word):
                    break
        if k == len(word):                     #@ check
            finished += 1                      #@ finish
    return finished                            #@ end
`,
        js: `
function wordsFinished(text, words) {
  let finished = 0;                            //@ begin
  for (const word of words) {
    let k = 0;
    for (let i = 0; i < text.length && k < word.length; i++) {
      if (text[i] === word[k]) k++;            //@ match
    }
    if (k === word.length) {                   //@ check
      finished++;                              //@ finish
    }
  }
  return finished;                             //@ end
}
`,
        java: `
class Solution {
  static int wordsFinished(String text, String[] words) {
    int finished = 0;                          //@ begin
    for (String word : words) {
      int k = 0;
      for (int i = 0; i < text.length() && k < word.length(); i++) {
        if (text.charAt(i) == word.charAt(k)) k++;   //@ match
      }
      if (k == word.length()) {                //@ check
        finished++;                            //@ finish
      }
    }
    return finished;                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int wordsFinished(const string& text, const vector<string>& words) {
  int finished = 0;                            //@ begin
  for (const string& word : words) {
    size_t k = 0;
    for (size_t i = 0; i < text.size() && k < word.size(); i++) {
      if (text[i] == word[k]) k++;             //@ match
    }
    if (k == word.size()) {                    //@ check
      finished++;                              //@ finish
    }
  }
  return finished;                             //@ end
}
`,
      },
    },
    {
      id: 'list-of-places',
      name: 'List the places of each letter, then halve',
      time: 'O(n + L log n)', space: 'O(n)', growth: false,
      cost: 'L is the number of letters in all words together. The lists take one walk through the text, and each letter of a word one search by halving, about 17 looks at most.',
      idea: [
        'Most letters of the text do not matter for a word. So note once for each letter at which places it stands, from left to right.',
        'Then jump: if the last letter was found at place `at`, look in the list of the next letter for the first place behind `at`. The list is in order, so halving finds it.',
        'If there is no such place, the word cannot be finished.',
      ],
      right: 'The jump goes to the same place at which the walk through the whole text would stop next. It only skips letters that the word does not wait for.',
      use: 'When the text stays the same and words come in one after another, for instance typed by visitors. Then the lists are built only once.',
      views: { text: TEXT, word: { type: 'row', label: 'word' }, places: { type: 'map', label: 'places of its letters' }, done: DONE },
      *steps({ text, words }) {
        const done = [], where = (letter) => range(0, text.length).filter((i) => text[i] === letter)
        const pairs = (word) => [...new Set(word)].map((letter) => [letter, where(letter).join(', ') || 'none'])
        const draw = (at, say, word, used, k, extra = {}) => ({ at, say, vars: { finished: done.length }, text: { cells: text, tone: { good: used } }, word: { cells: word, at: k === undefined ? {} : { k }, tone: { good: range(0, used.length), ...(extra.word ?? {}) } }, places: { pairs: pairs(word), tone: extra.places ?? {} }, done: { cells: [...done], tone: extra.done ?? {} } })
        yield draw('list', 'One walk through the text notes the places of every letter. Shown are those for the first word.', words[0], [])
        for (const word of words) {
          const used = []
          let at = -1, k = 0
          for (; k < word.length; k++) {
            const next = where(word[k]).find((i) => i > at)
            if (next === undefined) break
            used.push(next)
            yield draw('search', `${word}: ${k ? `the first ${word[k]} behind place ${at}` : `the first ${word[k]}`} stands at ${next}.`, word, [...used], k, { places: { now: [word[k]] } })
            at = next
          }
          if (k === word.length) {
            done.push(word)
            yield draw('finish', `${word} is finished. That makes ${done.length}.`, word, used, undefined, { done: { good: [done.length - 1] } })
          } else yield draw('miss', `${word}: there is no ${word[k]} ${k ? `behind place ${at}` : 'in the text'}. Not finished.`, word, used, k, { word: { bad: [k] }, places: { bad: [word[k]] } })
        }
        yield draw('end', `All words are done. The answer is ${done.length}.`, words.at(-1), [])
        return done.length
      },
      code: {
        python: `
from bisect import bisect_right
from collections import defaultdict

def words_finished(text, words):
    places = defaultdict(list)
    for i, letter in enumerate(text):
        places[letter].append(i)               #@ list
    finished = 0
    for word in words:
        at = -1
        for letter in word:
            spots = places[letter]
            spot = bisect_right(spots, at)     #@ search
            if spot == len(spots):
                break                          #@ miss
            at = spots[spot]
        else:
            finished += 1                      #@ finish
    return finished                            #@ end
`,
        js: `
// The first place behind at, or -1
function nextPlace(spots, at) {
  let lo = 0, hi = spots.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spots[mid] <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo < spots.length ? spots[lo] : -1;
}

function wordsFinished(text, words) {
  const places = new Map();
  for (let i = 0; i < text.length; i++) {
    if (!places.has(text[i])) places.set(text[i], []);
    places.get(text[i]).push(i);               //@ list
  }
  let finished = 0;
  for (const word of words) {
    let at = -1, k = 0;
    while (k < word.length) {
      at = nextPlace(places.get(word[k]) ?? [], at);   //@ search
      if (at < 0) break;                       //@ miss
      k++;
    }
    if (k === word.length) finished++;         //@ finish
  }
  return finished;                             //@ end
}
`,
        java: `
class Solution {
  static int wordsFinished(String text, String[] words) {
    int n = text.length();
    int[] size = new int[26];
    for (int i = 0; i < n; i++) size[text.charAt(i) - 'a']++;
    int[][] places = new int[26][];
    for (int c = 0; c < 26; c++) places[c] = new int[size[c]];
    int[] filled = new int[26];
    for (int i = 0; i < n; i++) {
      int c = text.charAt(i) - 'a';
      places[c][filled[c]++] = i;              //@ list
    }
    int finished = 0;
    for (String word : words) {
      int at = -1, k = 0;
      while (k < word.length()) {
        at = nextPlace(places[word.charAt(k) - 'a'], at);   //@ search
        if (at < 0) break;                     //@ miss
        k++;
      }
      if (k == word.length()) finished++;      //@ finish
    }
    return finished;                           //@ end
  }

  // The first place behind at, or -1
  static int nextPlace(int[] spots, int at) {
    int lo = 0, hi = spots.length;
    while (lo < hi) {
      int mid = (lo + hi) >>> 1;
      if (spots[mid] <= at) lo = mid + 1;
      else hi = mid;
    }
    return lo < spots.length ? spots[lo] : -1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int wordsFinished(const string& text, const vector<string>& words) {
  vector<vector<int>> places(26);
  for (int i = 0; i < (int)text.size(); i++) {
    places[text[i] - 'a'].push_back(i);        //@ list
  }
  int finished = 0;
  for (const string& word : words) {
    int at = -1;
    size_t k = 0;
    while (k < word.size()) {
      const vector<int>& spots = places[word[k] - 'a'];
      auto next = upper_bound(spots.begin(), spots.end(), at);   //@ search
      if (next == spots.end()) break;          //@ miss
      at = *next;
      k++;
    }
    if (k == word.size()) finished++;          //@ finish
  }
  return finished;                             //@ end
}
`,
      },
    },
    {
      id: 'waiting-in-corners',
      name: 'Words wait in the corner of their next letter',
      time: 'O(n + L)', space: 'O(q)', growth: false,
      cost: 'One walk through the n letters of the text. A word changes its corner at most once for each of its letters, so all moves together are at most L, the letters of all words.',
      idea: [
        'Turn it around: do not let every word look for its letters, let each letter of the text find the words that wait for it. For that, all words that wait for the same letter stand together in one corner.',
        'When a letter is called, empty its corner. Every word from there crosses off this letter and goes to the corner of its next one. If it has no next one, it is finished.',
        'Empty the corner completely before the first word goes on. Otherwise a word such as hoop goes from the corner o back to the corner o and is served twice by a single call.',
      ],
      right: 'After every call each word stands in the corner of the first letter that it has not heard yet. A call changes nothing for the words in the other corners, because they do not wait for this letter. So every word ends up as far as in a walk of its own.',
      use: 'The way to go when all words are known and the text is long, or comes in letter by letter and is not kept.',
      views: { text: TEXT, corners: { type: 'map', label: 'corners: who waits for which letter' }, done: DONE },
      *steps({ text, words }) {
        let waiting = words.map((word) => ({ word, done: 0 }))
        const done = []
        const corners = () => {
          const map = new Map()
          for (const w of waiting) { const key = w.word[w.done]; map.set(key, [...(map.get(key) ?? []), dotted(w.word, w.done)]) }
          return [...map].sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, all]) => [key, all.join('  ')])
        }
        const draw = (at, say, i, tone = {}, more = {}) => ({ at, say, vars: { finished: done.length }, text: { cells: text, at: i === undefined ? {} : { i }, tone: { gone: range(0, i ?? (more.over ? text.length : 0)), now: i === undefined ? [] : [i] } }, corners: { pairs: corners(), tone }, done: { cells: [...done], tone: more.done ?? {} } })
        yield draw('begin', 'Every word goes to the corner of its first letter. The dot stands before the letter it waits for.')
        for (let i = 0; i < text.length; i++) {
          const letter = text[i], called = waiting.filter((w) => w.word[w.done] === letter)
          if (!called.length) { yield draw('call', `${letter} is called. Nobody waits for it.`, i); continue }
          const before = done.length, onward = called.filter((w) => w.done + 1 < w.word.length), ready = called.filter((w) => w.done + 1 === w.word.length)
          const rest = waiting.filter((w) => !called.includes(w))
          yield draw('call', `${letter} is called. ${list(called.map((w) => w.word))} ${called.length > 1 ? 'have' : 'has'} waited for it.`, i, { now: [letter] })
          waiting = [...rest, ...onward.map((w) => ({ ...w, done: w.done + 1 }))]
          done.push(...ready.map((w) => w.word))
          const groups = new Map()
          for (const w of onward) { const key = w.word[w.done + 1]; groups.set(key, [...(groups.get(key) ?? []), w.word]) }
          const goes = [...groups].map(([key, all]) => `${list(all)} ${all.length > 1 ? 'go' : 'goes'} on to the corner ${key}.`).join(' ')
          const over = ready.length ? `${goes ? ' ' : ''}${list(ready.map((w) => w.word))} ${ready.length > 1 ? 'are' : 'is'} finished.` : ''
          yield draw([...(onward.length ? ['move'] : []), ...(ready.length ? ['finish'] : [])], `${goes}${over}`, i, { good: [...new Set(onward.map((w) => w.word[w.done + 1]))] }, { done: { good: range(before, done.length) } })
        }
        yield draw('end', `The text is over. ${waiting.length ? `${list(waiting.map((w) => w.word))} still ${waiting.length > 1 ? 'wait' : 'waits'}. ` : ''}The answer is ${done.length}.`, undefined, {}, { over: true })
        return done.length
      },
      code: {
        python: `
from collections import defaultdict

def words_finished(text, words):
    corners = defaultdict(list)
    for word in words:
        corners[word[0]].append((word, 0))     #@ begin
    finished = 0
    for letter in text:
        called = corners[letter]               #@ call
        corners[letter] = []                   #@ call
        for word, done in called:
            if done + 1 == len(word):
                finished += 1                  #@ finish
            else:
                corners[word[done + 1]].append((word, done + 1))   #@ move
    return finished                            #@ end
`,
        js: `
function wordsFinished(text, words) {
  const corners = {};
  for (const c of 'abcdefghijklmnopqrstuvwxyz') corners[c] = [];
  for (const word of words) {
    corners[word[0]].push([word, 0]);          //@ begin
  }
  let finished = 0;
  for (const letter of text) {
    const called = corners[letter];            //@ call
    corners[letter] = [];                      //@ call
    for (const [word, done] of called) {
      if (done + 1 === word.length) finished++;   //@ finish
      else corners[word[done + 1]].push([word, done + 1]);   //@ move
    }
  }
  return finished;                             //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int wordsFinished(String text, String[] words) {
    List<List<int[]>> corners = new ArrayList<>();
    for (int c = 0; c < 26; c++) corners.add(new ArrayList<>());
    for (int w = 0; w < words.length; w++) {
      corners.get(words[w].charAt(0) - 'a').add(new int[]{w, 0});   //@ begin
    }
    int finished = 0;
    for (int i = 0; i < text.length(); i++) {
      int c = text.charAt(i) - 'a';
      List<int[]> called = corners.get(c);     //@ call
      corners.set(c, new ArrayList<>());       //@ call
      for (int[] child : called) {
        String word = words[child[0]];
        int done = child[1] + 1;
        if (done == word.length()) finished++;   //@ finish
        else corners.get(word.charAt(done) - 'a').add(new int[]{child[0], done});   //@ move
      }
    }
    return finished;                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int wordsFinished(const string& text, const vector<string>& words) {
  vector<vector<pair<int, int>>> corners(26);
  for (int w = 0; w < (int)words.size(); w++) {
    corners[words[w][0] - 'a'].push_back({w, 0});   //@ begin
  }
  int finished = 0;
  for (char letter : text) {
    vector<pair<int, int>> called;
    called.swap(corners[letter - 'a']);        //@ call
    for (auto [w, done] : called) {
      const string& word = words[w];
      if (done + 1 == (int)word.size()) finished++;   //@ finish
      else corners[word[done + 1] - 'a'].push_back({w, done + 1});   //@ move
    }
  }
  return finished;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Serves a word twice with one call',
      js: `
function wordsFinished(text, words) {
  const corners = {};
  for (const c of 'abcdefghijklmnopqrstuvwxyz') corners[c] = [];
  for (const word of words) corners[word[0]].push([word, 0]);
  let finished = 0;
  for (const letter of text) {
    const corner = corners[letter];
    for (let j = 0; j < corner.length; j++) {
      const [word, done] = corner[j];
      if (done + 1 === word.length) finished++;
      else corners[word[done + 1]].push([word, done + 1]);
    }
    corners[letter] = [];
  }
  return finished;
}
`,
    },
    {
      name: 'Looks only whether the letters are there',
      js: `
function wordsFinished(text, words) {
  const count = (s) => { const m = {}; for (const c of s) m[c] = (m[c] ?? 0) + 1; return m; };
  const have = count(text);
  return words.filter((word) => Object.entries(count(word)).every(([c, k]) => (have[c] ?? 0) >= k)).length;
}
`,
    },
    {
      name: 'Looks for the word in one piece',
      js: `
function wordsFinished(text, words) {
  return words.filter((word) => text.includes(word)).length;
}
`,
    },
    {
      name: 'Counts equal words only once',
      js: `
function wordsFinished(text, words) {
  let finished = 0;
  for (const word of new Set(words)) {
    let k = 0;
    for (let i = 0; i < text.length && k < word.length; i++) if (text[i] === word[k]) k++;
    if (k === word.length) finished++;
  }
  return finished;
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling a corner while emptying it', text: 'If the next letter is the same one again, the word goes back to the corner that is just being emptied. Without a fresh list it is called a second time, and one o of the text crosses off two.', wrong: 'Serves a word twice with one call', shows: { text: 'bok', words: ['book'] } },
    { title: 'Forgetting the order', text: 'Counting letters says only that they are all there. The word has to be read from left to right, and nothing may be used that has already gone by.', wrong: 'Looks only whether the letters are there', shows: { text: 'was', words: ['saw'] } },
    { title: 'Asking for one piece', text: 'A search for text inside a text finds only letters that stand side by side. Here others may come in between.', wrong: 'Looks for the word in one piece', shows: { text: 'boat', words: ['bat'] } },
    { title: 'Throwing equal words together', text: 'A set of the words saves work, but two children with the same card are two children. Count how often each word occurs if you want to check it only once.', wrong: 'Counts equal words only once', shows: { text: 'sun', words: ['sun', 'sun'] } },
  ],
  questions: [
    { q: 'Why is it right to take the first letter that fits?', a: 'Waiting for a later one can only lose something. Everything that comes behind the later one also comes behind the earlier one, so whoever takes the earlier one can still finish in every way the other could.' },
    { q: 'Why do the corners cost so little?', a: 'Each move crosses off one letter of one word. There are at most as many moves as letters on all cards. All other calls find an empty corner and cost one look.' },
    { q: 'Do I have to copy the words when they change corners?', a: 'No. Store the number of the word and how many of its letters are crossed off. Cutting off the first letter each time makes a new text for every move, and with long words that adds up.' },
    { q: 'What if the words come in one after another, but the text is fixed?', a: 'Then the lists of places are better. They are built once, and each new word needs only a few searches by halving, without another walk through the text.' },
  ],
  related: ['is-it-a-subsequence', 'find-many-words-in-one-walk', 'values-in-both-lists', 'common-values-of-three-sorted-lists'],
}
