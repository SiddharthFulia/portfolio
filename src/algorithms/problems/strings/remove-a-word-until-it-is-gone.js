const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const quoted = (t) => (t ? `“${t}”` : 'an empty text')
const bordersOf = (word) => {
  const border = [0]
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k && word[i] !== word[k]) k = border[k - 1]
    if (word[i] === word[k]) k++
    border[i] = k
  }
  return border
}

export default {
  rank: 581,
  title: 'Remove a word until it is gone',
  also: ['remove all occurrences of a substring', 'delete a substring repeatedly', 'string explosion'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['stack', 'string matching', 'simulation'],
  topics: ['stacks', 'kmp'],
  about: 'Delete the first copy of a word from a text, again and again, also copies that only come together when one is deleted.',

  task: [
    'Children have a secret language. They write down a word and put another one, such as `tea`, somewhere into it. Then they do it again, and the next `tea` may land in the middle of an earlier one.',
    'You get the `text` and the `word` that was put in. Delete the first copy of the word, the one that begins furthest left. The two ends close up. Repeat this until no copy is left, and return what remains. It may be empty.',
  ],
  call: {
    name: 'removeWord',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'Word to remove', least: 1, upTo: 1000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'string',
  },
  examples: [
    { in: { text: 'stteaeaun', word: 'tea' }, out: 'sun', why: 'At first there is only one “tea”, at place 2. When it is gone, a t and “ea” come together and make the next one.' },
    { in: { text: 'banana', word: 'ana' }, out: 'bna', why: '“ana” begins at place 1 and at place 3. The first one goes, and with it the a at place 3. Without its first letter the second one is no copy any more.' },
    { in: { text: 'stream', word: 'tea' }, out: 'stream', why: 'The letters t, e and a are there in this order, but an r stands in between. That is no copy.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in the text', so: 'With a word of two letters up to 50,000 copies can be deleted. Moving the rest of the text up each time takes billions of moves.' },
    { is: '1 to 1,000 letters in the word', so: 'Looking back 1,000 letters after each letter of the text makes 100 million looks.' },
  ],
  hints: [
    'After a deletion, where can a new copy come together? Do you have to begin at the front again?',
    'Read the text once and keep what is left on a pile. A new copy can only be complete with the letter you have just put on top.',
    'For each letter on the pile you knew once how many letters of the word had fitted up to there. After a deletion one of these letters is on top again.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false } },
    *steps({ word }) {
      const draw = (say, cells, ids, tone = {}) => ({ say, text: { cells, ids: ids.map((i) => `a${i}`), tone }, word: { cells: word } })
      yield draw('Somebody has put “tea” into a word, twice. Take it out again.', 'stteaeaun', range(0, 9))
      yield draw('Only one copy is complete, at place 2.', 'stteaeaun', range(0, 9), { now: [2, 3, 4] })
      yield draw('The t in front and the “ea” behind are no copy. Something stands between them.', 'stteaeaun', range(0, 9), { bad: [1, 5, 6] })
      yield draw('The copy is deleted and the ends close up. Now “tea” is there again.', 'steaun', [0, 1, 5, 6, 7, 8], { now: [1, 2, 3] })
      yield draw('This copy goes as well. No other one comes together, so return “sun”.', 'sun', [0, 7, 8], { good: [0, 1, 2] })
    },
  },
  cases: [
    { name: 'One letter each', in: { text: 'k', word: 'k' } },
    { name: 'The word is longer than the text', in: { text: 'no', word: 'noon' } },
    { name: 'Three copies inside each other', in: { text: 'ttteaeaea', word: 'tea' } },
    { name: 'A word of one letter', in: { text: 'banana', word: 'a' } },
    { name: 'A copy begins in a false start', in: { text: 'aaab', word: 'aab' } },
    { name: 'A false start inside, then the rest', in: { text: 'aaabab', word: 'aab' } },
    { name: 'Two copies share one letter', in: { text: 'kiwikiwik', word: 'kiwik' } },
    { name: 'Two letters are left of a copy', in: { text: 'ababcabcab', word: 'abc' } },
    { name: 'A false start that keeps nothing', in: { text: 'aabaacabaacd', word: 'aabaacd' } },
    { name: 'Falling back twice at one letter', in: { text: 'aacabaab', word: 'aab' } },
    { name: 'Three copies, one into the other', in: { text: 'ababaa', word: 'aba' } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const long = n ?? r.int(1, 10), word = n ? r.word(n > 5000 ? 1000 : 5, 'aab') : r.word(r.int(1, 3), r.pick(['ab', 'aab', 'abc']))
    let text = r.word(n ? n % 5000 % 700 : r.int(0, 4), 'abc')
    while (text.length + word.length <= long) { const at = r.int(0, text.length); text = text.slice(0, at) + word + text.slice(at) }
    text = r.word(long - text.length, 'ab') + text
    if (!n && r.chance(0.3)) { const at = r.int(0, long - 1); text = `${text.slice(0, at)}a${text.slice(at + 1)}` }
    return { text, word }
  },
  worst: (n) => ({ text: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), word: 'ab' }),

  approaches: [
    {
      id: 'search-and-cut',
      name: 'Search from the front, cut, begin again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of letters in the text. Up to n / m copies are deleted, with m letters each. Before each one the text is searched from the front, and afterwards it is built anew.',
      idea: [
        'Do what the task says. Look for the first copy of the word, take it out and join the two ends. Then look again from the front.',
        'When no copy is found, what is left is the answer.',
      ],
      right: 'Each round deletes exactly the copy that begins furthest left, as the task wants it. The text gets shorter each time, so it comes to an end.',
      use: 'For short texts, or when copies are rare. It is three lines long and hard to get wrong.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false } },
      *steps({ text, word }) {
        const m = word.length
        let ids = range(0, text.length), round = 0, place = text.indexOf(word)
        const draw = (at, say, tone = {}, shift = 0, low = {}) => ({ at, say, vars: place >= 0 ? { place } : {}, text: { cells: text, ids: ids.map((i) => `a${i}`), tone }, word: { cells: word, shift, tone: low } })
        yield draw('begin', `Look for “${word}” from the front.`)
        while (place >= 0) {
          round++
          yield draw('find', `${round === 1 ? 'The first copy begins' : 'There is one again, it begins'} at place ${place}. ${place ? `The ${letters(place)} before it had to be ${round === 1 ? 'looked at' : 'looked at once more'}.` : 'It is right at the front.'}`, { now: range(place, place + m), gone: range(0, place) }, place, { now: range(0, m) })
          const left = text.slice(0, place), rest = text.slice(place + m)
          text = left + rest
          ids = [...ids.slice(0, place), ...ids.slice(place + m)]
          yield draw('cut', `Take it out. ${left && rest ? `“${left}” and “${rest}” close up` : `${quoted(left || rest)} is left`[0].toUpperCase() + `${quoted(left || rest)} is left`.slice(1)}. Begin at the front again.`, left && rest ? { pair: [place - 1, place] } : {})
          place = text.indexOf(word)
        }
        yield draw('end', `${round ? 'No copy is left' : 'There is no copy'}. The answer is ${quoted(text)}.`, { good: range(0, text.length) })
        return text
      },
      code: {
        python: `
def remove_word(text, word):
    place = text.find(word)                          #@ begin
    while place >= 0:                                #@ find
        text = text[:place] + text[place + len(word):]   #@ cut
        place = text.find(word)                      #@ cut
    return text                                      #@ end
`,
        js: `
function removeWord(text, word) {
  let place = text.indexOf(word);                    //@ begin
  while (place >= 0) {                               //@ find
    text = text.slice(0, place) + text.slice(place + word.length);   //@ cut
    place = text.indexOf(word);                      //@ cut
  }
  return text;                                       //@ end
}
`,
        java: `
class Solution {
  static String removeWord(String text, String word) {
    int place = text.indexOf(word);                  //@ begin
    while (place >= 0) {                             //@ find
      text = text.substring(0, place) + text.substring(place + word.length());   //@ cut
      place = text.indexOf(word);                    //@ cut
    }
    return text;                                     //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string removeWord(string text, const string& word) {
  size_t place = text.find(word);                    //@ begin
  while (place != string::npos) {                    //@ find
    text.erase(place, word.size());                  //@ cut
    place = text.find(word);                         //@ cut
  }
  return text;                                       //@ end
}
`,
      },
    },
    {
      id: 'pile-of-letters',
      name: 'A pile of letters, compare its top',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'n is the number of letters in the text, m that of the word. Each letter is put on the pile once and taken off once at most. After each one up to m letters of the top are compared with the word.',
      idea: [
        'Nothing in front of the cut can be a copy, or it would have been found before. So there is no need to go back to the front. Read the text once and put letter after letter on a pile.',
        'After each letter compare the top of the pile with the word. If it is the word, take these letters off. What lies below is on top again, as if the copy had never been there.',
      ],
      right: 'There is never a complete copy on the pile. With a new letter one can only arise at the top, and it ends with this letter. All copies are equally long, so the one that ends first also begins first. That is the one the task wants to go.',
      use: 'For short words. It is quick, short and needs no table.',
      views: { text: { type: 'row', label: 'text' }, kept: { type: 'row', label: 'pile, the top is on the right', index: false }, word: { type: 'row', label: 'word, laid under the top', index: false } },
      *steps({ text, word }) {
        const m = word.length, kept = []
        const draw = (at, say, i, tone = {}, low = {}, room = kept.length >= m) => ({ at, say, vars: { i }, text: { cells: text, at: { i }, tone: { gone: range(0, i), now: [i] } }, kept: { cells: kept, tone }, word: { cells: word, shift: Math.max(0, kept.length - m), tone: room ? low : { gone: range(0, m) } } })
        yield { at: 'begin', say: 'The pile is empty. Read the text letter by letter and put each one on top.', vars: {}, text: { cells: text }, kept: { cells: [] }, word: { cells: word, shift: 0, tone: {} } }
        for (let i = 0; i < text.length; i++) {
          kept.push(text[i])
          const at = kept.length - m
          let k = m - 1
          while (at >= 0 && k >= 0 && kept[at + k] === word[k]) k--
          if (at < 0) { yield draw('put', `Put ${text[i]} on top. ${kept.length === 1 ? 'One letter lies' : `${kept.length} letters lie`} on the pile, fewer than the word has.`, i, { now: [kept.length - 1] }); continue }
          if (k >= 0) { yield draw(['put', 'compare'], `Put ${text[i]} on top. The top ${m === 1 ? 'letter is' : `${m} letters are`} “${kept.slice(at).join('')}”, that is not “${word}”.`, i, { now: [kept.length - 1], bad: [at + k] }, { bad: [k] }); continue }
          yield draw(['put', 'compare'], `Put ${text[i]} on top. Now the top ${m === 1 ? 'letter is' : `${m} letters are`} “${word}”.`, i, { good: range(at, at + m) }, { good: range(0, m) })
          kept.length -= m
          yield draw('cut', `Take ${m === 1 ? 'it' : 'them'} off. ${kept.length ? `${kept.at(-1)} is on top again, and the next letter of the text comes right behind it.` : 'The pile is empty again.'}`, i, kept.length ? { pair: [kept.length - 1] } : {}, {}, true)
        }
        const out = kept.join('')
        yield { at: 'end', say: `The text is over. What lies on the pile is the answer: ${quoted(out)}.`, vars: {}, text: { cells: text, at: {}, tone: { gone: range(0, text.length) } }, kept: { cells: kept, tone: { good: range(0, kept.length) } }, word: { cells: word, shift: 0, tone: {} } }
        return out
      },
      code: {
        python: `
def remove_word(text, word):
    m = len(word)
    kept = []                                        #@ begin
    for letter in text:
        kept.append(letter)                          #@ put
        at, k = len(kept) - m, m - 1
        while at >= 0 and k >= 0 and kept[at + k] == word[k]:   #@ compare
            k -= 1                                   #@ compare
        if at >= 0 and k < 0:
            del kept[at:]                            #@ cut
    return "".join(kept)                             #@ end
`,
        js: `
function removeWord(text, word) {
  const m = word.length;
  const kept = [];                                   //@ begin
  for (const letter of text) {
    kept.push(letter);                               //@ put
    const at = kept.length - m;
    let k = m - 1;
    while (at >= 0 && k >= 0 && kept[at + k] === word[k]) {   //@ compare
      k--;                                           //@ compare
    }
    if (at >= 0 && k < 0) kept.length = at;          //@ cut
  }
  return kept.join('');                              //@ end
}
`,
        java: `
class Solution {
  static String removeWord(String text, String word) {
    int m = word.length();
    StringBuilder kept = new StringBuilder();        //@ begin
    for (char letter : text.toCharArray()) {
      kept.append(letter);                           //@ put
      int at = kept.length() - m, k = m - 1;
      while (at >= 0 && k >= 0 && kept.charAt(at + k) == word.charAt(k)) {   //@ compare
        k--;                                         //@ compare
      }
      if (at >= 0 && k < 0) kept.setLength(at);      //@ cut
    }
    return kept.toString();                          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string removeWord(const string& text, const string& word) {
  int m = word.size();
  string kept;                                       //@ begin
  for (char letter : text) {
    kept += letter;                                  //@ put
    int at = (int)kept.size() - m, k = m - 1;
    while (at >= 0 && k >= 0 && kept[at + k] == word[k]) {   //@ compare
      k--;                                           //@ compare
    }
    if (at >= 0 && k < 0) kept.resize(at);           //@ cut
  }
  return kept;                                       //@ end
}
`,
      },
    },
    {
      id: 'pile-that-remembers',
      name: 'A pile that remembers how much fitted',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'n letters in the text, m in the word. Each letter is put on and taken off once at most. `k` grows by one per letter at most, so the steps back are no more than the letters, also after deletions.',
      idea: [
        'Keep `k`, the number of letters at the top of the pile that are the beginning of the word. If the next letter goes on with the word, `k` grows. If not, it falls back as in the search for a word: `border` says how many letters can stay.',
        'Write `k` next to each letter when it is put on the pile. When `k` is the whole word, take its letters off, with their numbers.',
        'Now an older letter is on top, and its number is still there. It says how far the word had come at that moment. Go on from it. No letter below has to be looked at.',
      ],
      right: '`k` depends only on the letters on the pile, not on what happened in between. After a deletion the pile is exactly as it was when its top letter was put on. So the number that was written down then is the right one now.',
      use: 'When text and word are both long. The thought helps elsewhere too: whoever has to go back to an earlier state saves what was known there, and need not work it out again.',
      views: { text: { type: 'row', label: 'text' }, kept: { type: 'row', label: 'pile, the top is on the right', index: false }, fits: { type: 'row', label: 'letters of the word that fit up to here', index: false }, word: { type: 'row', label: 'word, laid under what fits', index: false } },
      *steps({ text, word }) {
        const m = word.length, border = bordersOf(word), kept = [], fits = []
        let k = 0
        const draw = (at, say, i, tone = {}, low = {}, line = {}, shift = kept.length - k) => ({ at, say, vars: { i, k }, text: { cells: text, at: { i }, tone: { gone: range(0, i), now: [i] } }, kept: { cells: kept, tone }, fits: { cells: fits, tone: line }, word: { cells: word, shift, tone: low } })
        const top = border.findIndex((b) => b > 0)
        yield { at: 'table', say: top < 0 ? `Look at “${word}” alone first. No beginning of it ends the way it starts. So if a letter does not fit, nothing can stay, and k falls to 0.` : `Look at “${word}” alone first. After “${word.slice(0, top + 1)}”, if the next letter does not fit, ${letters(border[top])} can stay: it ends the way it starts.`, vars: { k }, text: { cells: text }, kept: { cells: [] }, fits: { cells: [] }, word: { cells: word, shift: 0, tone: top < 0 ? {} : { pair: [...range(0, border[top]), ...range(top + 1 - border[top], top + 1)] } } }
        for (let i = 0; i < text.length; i++) {
          const x = text[i]
          while (k && x !== word[k]) {
            const next = border[k - 1], low = { kept: range(0, k), bad: [k] }, high = { kept: range(kept.length - k, kept.length) }
            const step = { ...draw('back', `${x} comes, but after “${word.slice(0, k)}” the word goes on with ${word[k]}. ${next ? `Of these letters the last ${next === 1 ? 'one' : next} can stay: k falls to ${next}.` : 'None of these letters can stay: k falls to 0.'}`, i, high, low, { pair: [kept.length - 1] }), vars: { i, k: next } }
            k = next
            yield step
          }
          const before = k, good = x === word[k]
          if (good) k++
          kept.push(x)
          fits.push(k)
          const at = kept.length - k, whole = k === m
          yield draw(good ? ['fit', 'put'] : 'put', good ? `${x} fits${before ? ` behind “${word.slice(0, before)}”` : ' as the first letter'}. Put it on the pile and write ${k} below it.${whole ? ' That is the whole word.' : ''}` : `${x} is not ${word[0]}, the first letter of the word. Put it on the pile and write 0 below it.`, i, whole ? { good: range(at, kept.length) } : { kept: range(at, kept.length - 1), now: [kept.length - 1] }, whole ? { good: range(0, m) } : good ? { kept: range(0, k - 1), now: [k - 1] } : {}, { now: [fits.length - 1] })
          if (whole) {
            kept.length -= m
            fits.length -= m
            k = fits.at(-1) ?? 0
            yield draw('cut', `Take ${letters(m)} off. ${kept.length ? `${kept.at(-1)} is on top again, with a ${k} below it: ${k ? `“${word.slice(0, k)}” fitted when it came. So go on with k = ${k}` : 'nothing of the word had begun there. So k = 0'}.` : 'The pile is empty, so k = 0.'}`, i, kept.length ? { pair: range(kept.length - Math.max(k, 1), kept.length) } : {}, { pair: range(0, k) }, kept.length ? { pair: [kept.length - 1] } : {})
          }
        }
        const out = kept.join('')
        yield { at: 'end', say: `The text is over. What lies on the pile is the answer: ${quoted(out)}.`, vars: {}, text: { cells: text, at: {}, tone: { gone: range(0, text.length) } }, kept: { cells: kept, tone: { good: range(0, kept.length) } }, fits: { cells: fits, tone: {} }, word: { cells: word, shift: 0, tone: {} } }
        return out
      },
      code: {
        python: `
def remove_word(text, word):
    m = len(word)
    border = [0] * m
    k = 0
    for i in range(1, m):
        while k > 0 and word[i] != word[k]:
            k = border[k - 1]
        if word[i] == word[k]:
            k += 1
        border[i] = k                                #@ table
    kept, fits = [], []
    k = 0
    for letter in text:
        while k > 0 and letter != word[k]:           #@ back
            k = border[k - 1]                        #@ back
        if letter == word[k]:                        #@ fit
            k += 1                                   #@ fit
        kept.append(letter)                          #@ put
        fits.append(k)                               #@ put
        if k == m:
            del kept[-m:], fits[-m:]                 #@ cut
            k = fits[-1] if fits else 0              #@ cut
    return "".join(kept)                             #@ end
`,
        js: `
function removeWord(text, word) {
  const m = word.length;
  const border = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;                                   //@ table
  }
  const kept = [], fits = [];
  let k = 0;
  for (const letter of text) {
    while (k > 0 && letter !== word[k]) {            //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter === word[k]) k++;                     //@ fit
    kept.push(letter);                               //@ put
    fits.push(k);                                    //@ put
    if (k === m) {
      kept.length = fits.length = kept.length - m;   //@ cut
      k = fits.length ? fits[fits.length - 1] : 0;   //@ cut
    }
  }
  return kept.join('');                              //@ end
}
`,
        java: `
class Solution {
  static String removeWord(String text, String word) {
    int m = word.length();
    int[] border = new int[m];
    for (int i = 1, k = 0; i < m; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = border[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      border[i] = k;                                 //@ table
    }
    char[] kept = new char[text.length()];
    int[] fits = new int[text.length()];
    int size = 0, k = 0;
    for (char letter : text.toCharArray()) {
      while (k > 0 && letter != word.charAt(k)) {    //@ back
        k = border[k - 1];                           //@ back
      }
      if (letter == word.charAt(k)) k++;             //@ fit
      kept[size] = letter;                           //@ put
      fits[size++] = k;                              //@ put
      if (k == m) {
        size -= m;                                   //@ cut
        k = size > 0 ? fits[size - 1] : 0;           //@ cut
      }
    }
    return new String(kept, 0, size);                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string removeWord(const string& text, const string& word) {
  int m = word.size();
  vector<int> border(m, 0);
  for (int i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] != word[k]) k = border[k - 1];
    if (word[i] == word[k]) k++;
    border[i] = k;                                   //@ table
  }
  string kept;
  vector<int> fits;
  int k = 0;
  for (char letter : text) {
    while (k > 0 && letter != word[k]) {             //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter == word[k]) k++;                      //@ fit
    kept += letter;                                  //@ put
    fits.push_back(k);                               //@ put
    if (k == m) {
      kept.resize(kept.size() - m);                  //@ cut
      fits.resize(kept.size());                      //@ cut
      k = fits.empty() ? 0 : fits.back();            //@ cut
    }
  }
  return kept;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the text only once',
      js: `
function removeWord(text, word) {
  return text.split(word).join('');
}
`,
    },
    {
      name: 'Deletes the last copy and not the first',
      js: `
function removeWord(text, word) {
  let place = text.lastIndexOf(word);
  while (place >= 0) {
    text = text.slice(0, place) + text.slice(place + word.length);
    place = text.lastIndexOf(word);
  }
  return text;
}
`,
    },
    {
      name: 'Deletes copies that overlap at the same time',
      js: `
function removeWord(text, word) {
  while (text.includes(word)) {
    const gone = new Set();
    for (let i = 0; i < text.length; i++) {
      if (text.startsWith(word, i)) for (let k = 0; k < word.length; k++) gone.add(i + k);
    }
    text = [...text].filter((_, i) => !gone.has(i)).join('');
  }
  return text;
}
`,
    },
    {
      name: 'Begins the word anew when a letter does not fit',
      js: `
function removeWord(text, word) {
  const kept = [], fits = [];
  let k = 0;
  for (const letter of text) {
    if (letter !== word[k]) k = 0;
    if (letter === word[k]) k++;
    kept.push(letter);
    fits.push(k);
    if (k === word.length) {
      kept.length = fits.length = kept.length - k;
      k = fits.length ? fits[fits.length - 1] : 0;
    }
  }
  return kept.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Replacing all copies in one walk', text: 'The usual command for replacing goes through the text once and never looks at the seams. A copy that comes together at a seam stays.', wrong: 'Goes through the text only once', shows: { text: 'tteaea', word: 'tea' } },
    { title: 'Deleting from the wrong side', text: 'If two copies overlap, it matters which one goes. From “ababa” without the first “aba” remains “ba”, without the last one “ab”.', wrong: 'Deletes the last copy and not the first', shows: { text: 'ababa', word: 'aba' } },
    { title: 'Deleting two copies that share letters', text: 'When the first copy is gone, the other one has lost a letter and is none any more. So look again after each deletion, or read letter by letter.', wrong: 'Deletes copies that overlap at the same time', shows: { text: 'banana', word: 'ana' } },
    { title: 'Forgetting all that fits', text: 'After “aa” a third a comes. Whoever sets `k` to 0 and begins with this a has one letter, but two are lying there. The b that follows then completes nothing.', wrong: 'Begins the word anew when a letter does not fit', shows: { text: 'aaab', word: 'aab' } },
    { title: 'Setting k to 0 after a deletion', text: 'In front of the deleted copy the beginning of another one may lie. Its length was written down when it was put on the pile. Whoever begins at 0 finds no copy that was split by another.' },
  ],
  questions: [
    { q: 'Does it matter which copy is deleted first?', a: 'Yes, if the word overlaps with itself, as “ana” does in “banana”. If no end of the word is also its beginning, as with “tea”, two copies never share a letter. Then the same text remains in every order.' },
    { q: 'Why can no copy arise further down in the pile?', a: 'Because the letters there have not changed. Each time a letter was put on, the top was checked. A deletion only takes letters away from the top, and what lies below was free of copies before.' },
    { q: 'Why is a stack the right thing here?', a: 'A deletion undoes the last letters, and then an older state counts again. That is what a stack does: the last thing in is the first one out, and what lies below waits unchanged.' },
    { q: 'How would I remove several words?', a: 'With short words compare the top of the pile with each of them. With many words use a tree of all words with ways back, and write down on the pile at which node you stood.' },
    { q: 'Is the first way really so slow?', a: 'Only if there are many copies. With one or two in a long text it is even the quickest, because the built-in search is very fast. With 50,000 nested copies it copies billions of letters.' },
  ],
  related: ['remove-equal-neighbours', 'how-often-does-a-word-occur', 'longest-border-of-every-beginning'],
}
