const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const letters = (k) => (k === 1 ? '1 letter' : `${k} letters`)
const sharedBy = (a, b) => { let same = 0; while (same < a.length && same < b.length && a[same] === b[same]) same++; return same }
// The words below each other, one letter in each cell, and the numbers of the rows on the left
const table = (words, tone = {}) => {
  const wide = Math.max(...words.map((word) => word.length))
  return { rows: words.map((word) => range(0, wide).map((i) => word[i] ?? '')), left: words.map((_, i) => i), tone }
}
const cells = (row, from, to) => range(from, to).map((i) => [row, i])

export default {
  rank: 6004,
  title: 'Pack a sorted word list',
  known: ['front coding'],
  also: ['incremental encoding', 'prefix compression of a dictionary', 'front compression'],
  level: 'easy',
  sections: ['strings', 'sorting'],
  parts: { 'advanced-strings': 'first-tools', strings: 'compare-words', sorting: 'sorted-neighbours' },
  tags: ['two pointers', 'sorting'],
  topics: ['arrays'],
  about: 'The word list of an old pocket translator must get smaller. Replace what each word shares with the one before it by a number.',

  task: [
    'An old pocket translator has little memory. Its list `words` is in dictionary order, and a word can stand there more than once, one right behind the other, because it has several meanings.',
    'Pack the list. For each word count with how many letters it begins exactly like the word just before it. Write this number, and behind it the rest of the word without these letters. The first word has none before it, so its number is 0.',
    'Return the packed words as a list of texts, in the same order.',
  ],
  call: {
    name: 'packWords',
    takes: { words: { type: 'string[]', label: 'Words in dictionary order', least: 1, upTo: 10000, most: 5 } },
    gives: 'string[]',
    valid({ words }) {
      if (words.some((word) => !/^[a-z]+$/.test(word))) return 'Each word needs one letter or more, only small ones from a to z.'
      if (words.some((word, i) => i > 0 && word < words[i - 1])) return 'The words have to be in dictionary order.'
      return words.reduce((sum, word) => sum + word.length, 0) > 100000 ? 'All words together may have 100,000 letters.' : undefined
    },
  },
  examples: [
    { in: { words: ['cabin', 'camel', 'camellia', 'coral'] }, out: ['0cabin', '2mel', '5lia', '1oral'], why: '“camel” shares “ca” with “cabin”. “camellia” shares all five letters of “camel”. “coral” shares only the c with “camellia”.' },
    { in: { words: ['bat', 'bat', 'bath'] }, out: ['0bat', '3', '3h'], why: 'The second “bat” shares all its letters, so nothing stands behind the 3.' },
    { in: { words: ['echo'] }, out: ['0echo'], why: 'There is no word before it.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'Comparing each word with all before it makes 50 million pairs.' },
    { is: '100,000 letters in all words together', so: 'Reading each word two or three times is quick. One single word can have almost all of the letters.', met: ({ words }) => words.reduce((sum, word) => sum + word.length, 0) === 100000 },
  ],
  hints: [
    'Take two words and go through them from the front at the same time. When do you have to stop? There are three reasons.',
    'The words are sorted. Is there any need to remember more than one word?',
    'Keep the whole word before, not its packed form. At the first word there is nothing to compare with, so begin with an empty text.',
  ],
  asks: {
    views: { words: { type: 'grid', label: 'words', look: 'table' }, packed: { type: 'items', label: 'packed' } },
    *steps({ words }) {
      const all = ['0cabin', '2mel', '5lia', '1oral']
      const draw = (say, tone, done) => ({ say, words: table(words, tone), packed: { cells: all.slice(0, done), tone: done ? { now: [done - 1] } : {} } })
      yield draw('Four words in dictionary order.', {}, 0)
      yield draw('The first word has none before it. It keeps all its letters: 0 and “cabin”.', { now: cells(0, 0, 5) }, 1)
      yield draw('“camel” begins like “cabin” with two letters. Write 2 and the rest, “mel”.', { good: [...cells(0, 0, 2), ...cells(1, 0, 2)], now: cells(1, 2, 5) }, 2)
      yield draw('“camellia” begins with all five letters of “camel”. Only “lia” is left.', { good: [...cells(1, 0, 5), ...cells(2, 0, 5)], now: cells(2, 5, 8) }, 3)
      yield draw('“coral” is compared with “camellia” only. They share the c. Return all four texts.', { good: [[2, 0], [3, 0]], now: cells(3, 1, 5) }, 4)
    },
  },
  hidden: [
    { name: 'A single letter', in: { words: ['q'] }, breaks: 'Looking at a word before the first one. There is none, so its number is 0.' },
    { name: 'The same word three times', in: { words: ['bow', 'bow', 'bow'] }, breaks: 'Leaving out a word that was there before, or writing nothing for it. Its number still has to be written.', catches: ['Leaves out a word that is there twice'] },
    { name: 'Equal letters behind a difference', in: { words: ['barn', 'born', 'burn'] }, breaks: 'Counting all places with equal letters. Behind the first difference r and n agree, but they belong to the rest.', catches: ['Counts equal letters behind a difference too'] },
    { name: 'Each word goes on a little further', in: { words: ['plan', 'plane', 'planet', 'planets'] }, breaks: 'Comparing with the packed form of the word before. “planet” has to be compared with “plane”, not with the “e” that is left of it.', catches: ['Compares with the rest of the word before'] },
    { name: 'A new beginning', in: { words: ['rice', 'salt', 'salty', 'sauce'] }, breaks: 'Comparing each word with the first one. Nothing here begins like “rice”, but “salty” begins like “salt”.', catches: ['Compares each word with the first one'] },
    { name: 'Nothing in common', in: { words: ['cup', 'dog', 'egg'] }, breaks: 'Leaving out the 0. Each text has to begin with a number, or it cannot be unpacked.' },
    { name: '200 words with few letters', size: 200, make: (r, n) => ({ words: r.list(n, () => r.word(r.int(1, 7), 'ab')).sort() }), breaks: 'Every slip at the end of a word. With two letters many words are equal or begin with a whole other one.', catches: ['Compares each word with the first one', 'Counts equal letters behind a difference too', 'Compares with the rest of the word before', 'Leaves out a word that is there twice'] },
    { name: 'Largest size, words by chance', size: 10000, make: (r, n) => ({ words: r.list(n, () => r.word(r.int(1, 18), ALPHABET)).sort() }), breaks: 'Comparing with the first word. Neighbours share two letters or three, the first word shares none with most of them.', catches: ['Compares each word with the first one', 'Counts equal letters behind a difference too', 'Compares with the rest of the word before'], near: ['ask-every-word-before'] },
    { name: 'Largest size, one word again and again', size: 10000, make: (r, n) => ({ words: r.list(n, () => 'eeeeeeeeee') }), breaks: 'Asking all words before. With 10,000 equal words each pair is compared to its last letter.', catches: ['ask-every-word-before: python', 'Leaves out a word that is there twice'], near: ['ask-every-word-before: js, java, cpp'] },
    { name: 'Largest size, two long words', size: 100000, make: (r, n) => { const same = 'do'.repeat(n >> 2).slice(0, Math.max(0, (n >> 1) - 1)); return { words: [`${same}a`, `${same}b`] } }, breaks: 'Cutting one letter after the other off a long word. The two words have 50,000 letters each and differ only in the last one.' },
    { name: 'Largest size, one letter more each time', size: 440, make: (r, n) => ({ words: range(1, n + 1).map((k) => 'n'.repeat(k)) }), breaks: 'Comparing with the packed form. Each word is the one before and one letter more, so 440 texts with a single n come out.', catches: ['Compares each word with the first one', 'Compares with the rest of the word before'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ words: r.list(n, () => r.word(r.int(1, 6), r.pick(['ab', 'ab', 'abc']))).sort() }),
  worst: (n) => ({ words: range(0, n).map(() => 'eeeeeeeeee') }),

  approaches: [
    {
      id: 'ask-every-word-before',
      name: 'Ask every word before',
      time: 'O(w · n)', space: 'O(n)',
      growth: false,
      cost: 'With w words and n letters in all of them, each word is compared with up to w others. Ten thousand equal words with ten letters make 50 million pairs and 500 million comparisons of letters.',
      idea: [
        'Without thinking about the order: which of the words before shares the longest beginning with this one?',
        'Go through all of them, count the equal letters from the front, and keep the largest number. Cut off so many letters and write the number in their place.',
      ],
      right: 'The task asks for the word just before. In a sorted list no earlier word shares more: if an earlier one begins with the same k letters as this word, all words between them begin with these letters too, or they would stand somewhere else. So the largest number over all words is that of the neighbour.',
      use: 'Only to see what the sorted order saves. In a list without order this would be the way to find a good partner for a word.',
      views: { words: { type: 'grid', label: 'words', look: 'table' }, packed: { type: 'items', label: 'packed' } },
      *steps({ words }) {
        const packed = [`0${words[0]}`]
        yield { at: 'begin', say: `${quote(words[0])} has no word before it. It is written with a 0.`, vars: {}, words: table(words, { now: cells(0, 0, words[0].length) }), packed: { cells: [...packed], tone: { now: [0] } } }
        for (let i = 1; i < words.length; i++) {
          const word = words[i], counts = range(0, i).map((j) => sharedBy(words[j], word)), most = Math.max(...counts)
          yield { at: 'ask', say: `${quote(word)} asks ${i === 1 ? 'the word' : `the ${i} words`} before it. ${i === 1 ? `It shares ${most ? letters(most) : 'nothing'}` : `They share ${counts.slice(0, -1).join(', ')} and ${counts.at(-1)} letters`}.`, vars: { most }, words: table(words, { now: cells(i, 0, word.length), good: counts.flatMap((k, j) => cells(j, 0, k)) }) }
          packed.push(`${most}${word.slice(most)}`)
          yield { at: 'write', say: `${i === 1 ? 'So' : 'The most is'} ${most}${most === word.length ? ', and no letter is left' : `, and the rest is ${quote(word.slice(most))}`}.`, vars: { most }, words: table(words, { good: cells(i, 0, most), now: cells(i, most, word.length) }), packed: { cells: [...packed], tone: { now: [i] } } }
        }
        yield { at: 'end', say: `${words.length === 1 ? 'The word is' : `All ${words.length} words are`} packed.`, vars: {}, words: table(words), packed: { cells: [...packed], tone: { good: range(0, packed.length) } } }
        return packed
      },
      code: {
        python: `
def pack_words(words):
    packed = []                                           #@ begin
    for i, word in enumerate(words):
        most = 0                                          #@ ask
        for before in words[:i]:                          #@ ask
            same = 0                                      #@ ask
            while same < len(before) and same < len(word) and before[same] == word[same]:  #@ ask
                same += 1                                 #@ ask
            most = max(most, same)                        #@ ask
        packed.append(str(most) + word[most:])            #@ write
    return packed                                         #@ end
`,
        js: `
function packWords(words) {
  const packed = [];                                      //@ begin
  for (let i = 0; i < words.length; i++) {
    const word = words[i];                                //@ ask
    let most = 0;                                         //@ ask
    for (let j = 0; j < i; j++) {                         //@ ask
      const before = words[j], end = Math.min(before.length, word.length);  //@ ask
      let same = 0;                                       //@ ask
      while (same < end && before[same] === word[same]) same++;  //@ ask
      if (same > most) most = same;                       //@ ask
    }
    packed.push(most + word.slice(most));                 //@ write
  }
  return packed;                                          //@ end
}
`,
        java: `
class Solution {
  static String[] packWords(String[] words) {
    String[] packed = new String[words.length];           //@ begin
    for (int i = 0; i < words.length; i++) {
      String word = words[i];                             //@ ask
      int most = 0;                                       //@ ask
      for (int j = 0; j < i; j++) {                       //@ ask
        int same = 0, end = Math.min(words[j].length(), word.length());  //@ ask
        while (same < end && words[j].charAt(same) == word.charAt(same)) same++;  //@ ask
        most = Math.max(most, same);                      //@ ask
      }
      packed[i] = most + word.substring(most);            //@ write
    }
    return packed;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> packWords(const vector<string>& words) {
  vector<string> packed;                                  //@ begin
  for (size_t i = 0; i < words.size(); i++) {
    const string& word = words[i];                        //@ ask
    size_t most = 0;                                      //@ ask
    for (size_t j = 0; j < i; j++) {                      //@ ask
      size_t same = 0, end = min(words[j].size(), word.size());  //@ ask
      while (same < end && words[j][same] == word[same]) same++;  //@ ask
      most = max(most, same);                             //@ ask
    }
    packed.push_back(to_string(most) + word.substr(most));  //@ write
  }
  return packed;                                          //@ end
}
`,
      },
    },
    {
      id: 'only-the-word-before',
      name: 'Look only at the word before',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each word is compared with one other, and that takes at most as many steps as the word has letters. So all comparisons together take no more than all letters. The returned list is not counted as space.',
      idea: [
        'In a sorted list, words with the same beginning stand side by side. So the neighbour is the only one that has to be asked.',
        'Put both words next to each other and go on while the letters are equal. Stop at the first difference, or when one of the words is over.',
        'Write the number of steps and the letters that were not reached. Then this word, in full, is the one before for the next.',
      ],
      right: 'The count ends at the first letter that differs or is missing, so the letters before it are exactly the shared beginning. For unpacking, take so many letters of the word before and add the rest. As the word before is known in full by then, nothing gets lost.',
      use: 'Always for sorted lists. Word lists, file names and the keys of a data base are stored like this, usually with a full word now and then, so that one can begin to read in the middle.',
      views: { words: { type: 'grid', label: 'words', look: 'table' }, packed: { type: 'items', label: 'packed' } },
      *steps({ words }) {
        const packed = []
        yield { at: 'begin', say: 'Before the first word stands nothing, which is a text with no letters.', vars: {}, words: table(words), packed: { cells: [] } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], before = i ? words[i - 1] : '', same = sharedBy(before, word), both = same < before.length && same < word.length
          const why = !i ? `${quote(word)} is the first word, so it shares 0 letters.`
            : both ? `${quote(word)} and ${quote(before)}: ${same ? `${letters(same)} ${same === 1 ? 'is' : 'are'} equal, then` : 'at once'} ${word[same]} stands against ${before[same]}.`
              : word === before ? `${quote(word)} once more: all ${letters(same)} are equal.`
                : `${quote(word)} begins with all of ${quote(before)}: ${letters(same)}.`
          yield { at: 'compare', say: why, vars: { same }, words: table(words, { good: i ? [...cells(i - 1, 0, same), ...cells(i, 0, same)] : [], bad: both ? [[i - 1, same], [i, same]] : [], now: i ? [] : cells(0, 0, word.length) }) }
          packed.push(`${same}${word.slice(same)}`)
          yield { at: 'write', say: `Write ${same} and ${same === word.length ? 'nothing behind it' : quote(word.slice(same))}.`, vars: { same }, words: table(words, { gone: cells(i, 0, same), now: cells(i, same, word.length) }), packed: { cells: [...packed], tone: { now: [i] } } }
        }
        const long = words.reduce((sum, word) => sum + word.length, 0), left = packed.reduce((sum, text, i) => sum + text.length - `${sharedBy(i ? words[i - 1] : '', words[i])}`.length, 0)
        yield { at: 'end', say: `Packed. Of ${letters(long)} ${left} ${left === 1 ? 'is' : 'are'} left, and ${words.length === 1 ? 'one number' : `${words.length} numbers`}.`, vars: {}, words: table(words), packed: { cells: [...packed], tone: { good: range(0, packed.length) } } }
        return packed
      },
      code: {
        python: `
def pack_words(words):
    packed, before = [], ""                               #@ begin
    for word in words:
        same = 0                                          #@ compare
        while same < len(before) and same < len(word) and before[same] == word[same]:  #@ compare
            same += 1                                     #@ compare
        packed.append(str(same) + word[same:])            #@ write
        before = word                                     #@ write
    return packed                                         #@ end
`,
        js: `
function packWords(words) {
  const packed = [];                                      //@ begin
  let before = '';                                        //@ begin
  for (const word of words) {
    const end = Math.min(before.length, word.length);     //@ compare
    let same = 0;                                         //@ compare
    while (same < end && before[same] === word[same]) same++;  //@ compare
    packed.push(same + word.slice(same));                 //@ write
    before = word;                                        //@ write
  }
  return packed;                                          //@ end
}
`,
        java: `
class Solution {
  static String[] packWords(String[] words) {
    String[] packed = new String[words.length];           //@ begin
    String before = "";                                   //@ begin
    for (int i = 0; i < words.length; i++) {
      String word = words[i];                             //@ compare
      int same = 0, end = Math.min(before.length(), word.length());  //@ compare
      while (same < end && before.charAt(same) == word.charAt(same)) same++;  //@ compare
      packed[i] = same + word.substring(same);            //@ write
      before = word;                                      //@ write
    }
    return packed;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> packWords(const vector<string>& words) {
  vector<string> packed;                                  //@ begin
  string before;                                          //@ begin
  for (const string& word : words) {
    size_t same = 0, end = min(before.size(), word.size());  //@ compare
    while (same < end && before[same] == word[same]) same++;  //@ compare
    packed.push_back(to_string(same) + word.substr(same));  //@ write
    before = word;                                        //@ write
  }
  return packed;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares each word with the first one',
      js: `
function packWords(words) {
  return words.map((word, i) => {
    let same = 0;
    while (i > 0 && same < word.length && words[0][same] === word[same]) same++;
    return same + word.slice(same);
  });
}
`,
    },
    {
      name: 'Counts equal letters behind a difference too',
      js: `
function packWords(words) {
  return words.map((word, i) => {
    const before = i > 0 ? words[i - 1] : '';
    let same = 0;
    for (let k = 0; k < word.length; k++) if (before[k] === word[k]) same++;
    return same + word.slice(same);
  });
}
`,
    },
    {
      name: 'Compares with the rest of the word before',
      js: `
function packWords(words) {
  const packed = [];
  let before = '';
  for (const word of words) {
    let same = 0;
    while (same < word.length && before[same] === word[same]) same++;
    packed.push(same + word.slice(same));
    before = word.slice(same);
  }
  return packed;
}
`,
    },
    {
      name: 'Leaves out a word that is there twice',
      js: `
function packWords(words) {
  const packed = [];
  let before = '';
  for (const word of new Set(words)) {
    let same = 0;
    while (same < word.length && before[same] === word[same]) same++;
    packed.push(same + word.slice(same));
    before = word;
  }
  return packed;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the first word', text: 'The number speaks about the word just before, not about the first one of the list. Only with this word at hand can the translator unpack the next one.', wrong: 'Compares each word with the first one', shows: { words: ['rice', 'salt', 'salty'] } },
    { title: 'Going on behind a difference', text: 'In “barn” and “born” three letters stand at the same places. Still only the b is shared, because the count ends at the first difference. All letters behind it belong to the rest.', wrong: 'Counts equal letters behind a difference too', shows: { words: ['barn', 'born'] } },
    { title: 'Comparing with what was written', text: 'The packed form of “plane” is “4e”. For “planet” the whole word “plane” is needed, so keep the word itself and not its rest.', wrong: 'Compares with the rest of the word before', shows: { words: ['plan', 'plane', 'planet'] } },
    { title: 'A word that is there twice', text: 'Equal neighbours look like an error in the list, but each word has to come back when it is unpacked. The second one becomes a number with nothing behind it.', wrong: 'Leaves out a word that is there twice', shows: { words: ['bat', 'bat'] } },
  ],
  questions: [
    { q: 'How is the list unpacked?', a: 'From the front. Read the number, take so many letters of the word you unpacked last, and add the rest. As words have no digits, it is clear where the number ends.' },
    { q: 'How much does this save?', a: 'That depends on the list. In a large dictionary neighbours share many letters, and about half of the text goes away. In a list without order it saves almost nothing, because neighbours rarely begin alike.' },
    { q: 'What if I need a word from the middle?', a: 'Then you would have to unpack everything before it. So real programs write a full word with the number 0 every 16 or 32 words and search among these first.' },
  ],
  related: ['longest-common-beginning-of-words', 'common-beginnings-of-sorted-endings', 'write-down-all-endings-in-order'],
}
