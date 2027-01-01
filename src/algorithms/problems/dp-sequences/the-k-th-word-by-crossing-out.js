const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const words = (n) => (n === 1 ? '1 word' : `${n} words`)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 19024,
  title: 'The k-th word by crossing out',
  also: ['k-th distinct subsequence in lexicographic order', 'k-th smallest subsequence of a string'],
  level: 'very hard',
  sections: ['strings', 'backtracking'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'counting', 'digit by digit'],
  topics: [],
  about: 'Switch off letters of a neon sign and read what is still lit. Which word is number k in the dictionary of all of them?',

  task: [
    'A neon sign shows the small letters in `sign`. You may switch off any of them, but not all. The letters that stay lit, read from left to right, count as a word, whether it means something or not. From NOON you can get NO, ON or NN, for example.',
    'Write all different words of the sign into a list, in the order of a dictionary. A word that can be made in several ways is in it once. A shorter word comes before the longer ones that begin with it, so NO comes before NON.',
    'Return word number `k` of this list. The first one has number 1. If the list is shorter than that, return an empty text.',
  ],
  call: {
    name: 'wordNumber',
    takes: {
      sign: { type: 'string', label: 'Letters of the sign', least: 1, upTo: 100000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'long', label: 'Number of the word', min: 1, max: 1000000000000000 },
    },
    gives: 'string',
  },
  examples: [
    { in: { sign: 'noon', k: 8 }, out: 'on', why: 'The ten words in order: n, nn, no, non, noo, noon, o, on, oo, oon. Number 8 is on.' },
    { in: { sign: 'aha', k: 4 }, out: 'aha', why: 'The words are a, aa, ah, aha, h, ha. The a can be lit in two places, but it is in the list once.' },
    { in: { sign: 'bar', k: 8 }, out: '', why: 'Three different letters give seven words, a, ar, b, ba, bar, br and r. There is no number 8.' },
  ],
  limits: [
    { is: 'The sign has 1 to 100,000 letters', so: 'The list can’t be written down. Even 60 different places would give up to a billion billion words.' },
    { is: 'k goes up to 1,000,000,000,000,000', so: 'Going through the words one by one is too slow. You have to skip many at once.' },
  ],
  hints: [
    'All words that begin with n stand in one block. If you knew how long the block is, you could skip it, or know that the word you look for is in it.',
    'How many different words begin with n? It is enough to look at the first n of the sign. Whatever can follow a later n can also follow the first one.',
    'So count for each place how many different endings are possible from there on, going from right to left. These numbers get huge. Which of them do you have to know exactly?',
  ],
  asks: {
    views: { sign: { type: 'row', label: 'the sign, lit letters in colour' }, list: { type: 'set', label: 'words in the order of a dictionary' } },
    *steps({ sign }) {
      const cells = [...sign], list = ['n', 'nn', 'no', 'non', 'noo', 'noon', 'o', 'on', 'oo', 'oon']
      const draw = (say, on, upTo, tone = {}) => ({ say, sign: { cells, tone: on ? { now: on, gone: range(0, 4).filter((i) => !on.includes(i)) } : {} }, list: { cells: list.slice(0, upTo), tone } })
      yield draw('A neon sign with four letters. Switch some off and read what is left.', null, 0)
      yield draw('Only the first n is lit: the word n. It comes first in the dictionary.', [0], 1, { now: ['n'] })
      yield draw('The last n alone gives the same word. It is in the list just once.', [3], 1, { bad: ['n'] })
      yield draw('no comes before non, because the shorter word comes first.', [0, 1, 3], 4, { now: ['no', 'non'] })
      yield draw('In the end the list has ten words. Word number 8 is on, so return on.', [1, 3], 10, { good: ['on'] })
    },
  },
  hidden: [
    { name: 'A single letter', in: { sign: 'z', k: 1 }, breaks: 'Code that gives a place to the word without letters. The first word is z.', catches: ['Gives the empty word a number'] },
    { name: 'One more than there are', in: { sign: 'ab', k: 4 }, breaks: 'Counting the empty word as well. Only a, ab and b exist, so number 4 is an empty text.', catches: ['Gives the empty word a number'] },
    { name: 'The same letter three times', in: { sign: 'aaa', k: 2 }, breaks: 'Counting ways and not words. One letter can be lit in three ways, but a is one word and aa is the second.', catches: ['Counts equal words several times'] },
    { name: 'The short word first', in: { sign: 'ab', k: 1 }, breaks: 'Putting a word behind the longer ones that begin with it. a comes before ab.', catches: ['Puts a word behind its longer ones'] },
    { name: 'Not by length', in: { sign: 'abc', k: 2 }, breaks: 'Sorting by length first. In a dictionary ab comes before b.', catches: ['Sorts by length first'] },
    { name: 'A letter that comes again', in: { sign: 'abca', k: 3 }, breaks: 'Going on from the last a. Nothing follows there, but from the first a you still get aa, ab and aba.', catches: ['Goes on from the last copy'] },
    { name: 'Twice through the alphabet', make: () => ({ sign: LETTERS + LETTERS, k: 5000000000 }), want: () => 'abcdefghijklmnopqrstwzbcdefgioprstuxy', breaks: 'Counts that overflow. This sign has over 4 million billion words, far beyond 32 bits.', catches: ['make-and-sort', 'word-by-word', 'Counts in 32 bits'] },
    { name: 'Twelve letters, sixty times', make: () => ({ sign: LETTERS.slice(0, 12).repeat(60), k: 1000 }), breaks: 'Cutting off only after the sum. Twelve counts of 10 to the power of 18 each are too much for 64 bits, and the total turns negative.', catches: ['make-and-sort', 'Counts in 32 bits'] },
    { name: 'A hundred thousand letters by chance', make: (r) => ({ sign: r.word(100000, LETTERS), k: 50000 }), breaks: 'Making the whole list although word number 50,000 is near the front. The number of all words has thousands of digits here.', catches: ['make-and-sort'] },
    { name: 'The same letter everywhere', make: () => ({ sign: 'a'.repeat(100000), k: 100000 }), want: () => 'a'.repeat(100000), breaks: 'Searching for the next a from the beginning each time. The word has 100,000 letters, and each one needs its next place.', catches: ['make-and-sort'] },
    { name: 'Largest size, largest number', make: () => ({ sign: 'a'.repeat(99950) + 'bc'.repeat(25), k: 1000000000000000 }), want: () => `${'a'.repeat(81195)}cccccbbcbcccbcbccbcbcbcbbbcccbcbcbbc`, breaks: 'Counts that are cut off too low. Behind most places there are more than a million billion endings, and the last 50 letters need exact numbers.', catches: ['make-and-sort', 'word-by-word', 'Counts in 32 bits'] },
    { name: 'Fewer than a million billion', make: () => ({ sign: 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvw', k: 1000000000000000 }), want: () => '', breaks: 'Walking on without a look at the total. The 49 letters give about half a million billion words, so this number does not exist.', catches: ['make-and-sort', 'word-by-word'] },
  ],
  random: (r, n = null) => (n ? { sign: r.word(n, LETTERS), k: r.int(1, 1000) } : { sign: r.word(r.int(1, 6), r.pick(['ab', 'abc', 'eno'])), k: r.int(1, r.pick([4, 12, 30])) }),
  worst: (n) => ({ sign: range(0, n).map((i) => 'az'[(i * i + i * 3) % 7 & 1]).join(''), k: 1000000000000000 }),

  approaches: [
    {
      id: 'make-and-sort',
      name: 'Make every word, then sort',
      time: 'O(2ⁿ · n)', space: 'O(2ⁿ · n)',
      cost: 'Each letter can double the number of words. 20 different letters give a million words, 40 already a million million.',
      idea: [
        'Go through the sign from left to right and keep a set of all words so far. With each new letter every word is there twice: once as it was and once with the letter at its end.',
        'A set keeps equal words only once. In the end take out the empty word, sort the rest and look up number k.',
      ],
      right: 'Each letter is either lit or not. After a letter the set holds every word that the letters so far can show, with this one and without it, and the set itself takes care of repeated words. Sorting texts puts a word before the longer ones that begin with it, just like a dictionary.',
      use: 'For up to about fifteen letters, and to check the other two.',
      views: { sign: { type: 'row', label: 'the sign' }, found: { type: 'set', label: 'words so far' } },
      *steps({ sign, k }) {
        const n = sign.length
        let found = new Set([''])
        const shown = (list) => list.filter((w) => w)
        yield { at: 'begin', say: 'No letter was looked at yet. There is only the empty word, and that one is not shown.', vars: { k }, sign: { cells: [...sign] }, found: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const fresh = [...found].map((w) => w + sign[i]).filter((w) => !found.has(w)), twice = found.size - fresh.length
          found = new Set([...found, ...fresh])
          yield { at: 'grow', say: `The ${sign[i]} at place ${i}, counted from 0, goes behind each word and behind the empty one. ${fresh.length ? `${fresh.length === 1 ? 'One word is' : `${fresh.length} words are`} new` : 'No word is new'}${twice ? `, ${twice} ${twice === 1 ? 'was' : 'were'} there already` : ''}.`, sign: { cells: [...sign], tone: { now: [i], kept: range(0, i) } }, found: { cells: shown([...found]), tone: { now: fresh } } }
        }
        const sorted = shown([...found]).sort(), word = sorted[k - 1] ?? ''
        yield { at: ['sort', 'end'], say: word ? `Sorted there are ${words(sorted.length)}, and number ${k} is ${word}.` : `Sorted there ${sorted.length === 1 ? 'is' : 'are'} only ${words(sorted.length)}. Number ${k} does not exist, so the text stays empty.`, sign: { cells: [...sign] }, found: { cells: sorted, tone: { good: word ? [word] : [] } } }
        return word
      },
      code: {
        python: `
def word_number(sign, k):
    found = {""}                                       #@ begin
    for letter in sign:
        found |= {word + letter for word in found}     #@ grow
    found.remove("")
    ordered = sorted(found)                            #@ sort
    return ordered[k - 1] if k <= len(ordered) else ""  #@ end
`,
        js: `
function wordNumber(sign, k) {
  const found = new Set(['']);                         //@ begin
  for (const letter of sign) {
    for (const word of [...found]) found.add(word + letter);  //@ grow
  }
  found.delete('');
  const ordered = [...found].sort();                   //@ sort
  return k <= ordered.length ? ordered[k - 1] : '';    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String wordNumber(String sign, long k) {
    TreeSet<String> found = new TreeSet<>(List.of(""));  //@ begin
    for (char letter : sign.toCharArray()) {
      for (String word : new ArrayList<>(found)) found.add(word + letter);  //@ grow
    }
    found.remove("");
    List<String> ordered = new ArrayList<>(found);     //@ sort
    return k <= ordered.size() ? ordered.get((int) k - 1) : "";  //@ end
  }
}
`,
        cpp: `
#include <set>
#include <string>
#include <vector>
using namespace std;

string wordNumber(string sign, long long k) {
  set<string> found = {""};                            //@ begin
  for (char letter : sign) {
    vector<string> before(found.begin(), found.end());
    for (const string& word : before) found.insert(word + letter);  //@ grow
  }
  found.erase("");
  vector<string> ordered(found.begin(), found.end());  //@ sort
  return k <= (long long)ordered.size() ? ordered[k - 1] : "";  //@ end
}
`,
      },
    },
    {
      id: 'word-by-word',
      name: 'Visit the words in their order',
      time: 'O(n + k)', space: 'O(n)',
      cost: 'For each word up to 26 letters are tried as the next one, so about 26 · k steps. With k up to a million billion that is hopeless. Each place also keeps a table with the next copy of 26 letters.',
      growth: false,
      idea: [
        'The words can be made in the order of the dictionary right away. Begin with the smallest letter of the sign and then always add the smallest letter that still comes. If nothing comes any more, take the last letter off again and try the next larger one in its place.',
        'For each letter jump to its nearest copy. This way every word is met once: later copies could only show words that the nearest one shows too.',
        'Count along, and stop at number k.',
      ],
      right: 'Two words with a different first letter are in the order of this letter, and a word comes before all that go on from it. That is just the order of the walk. Why once? If a word can be lit in several ways, the walk uses the one that takes the nearest copy each time. This one always exists, because moving a letter to an earlier copy leaves more room for the rest.',
      use: 'If k is small, or if you want to print the first words one after the other.',
      views: { sign: { type: 'row', label: 'the sign, lit letters in colour' } },
      *steps({ sign, k }) {
        const n = sign.length, lit = [], order = [...new Set(sign)].sort()
        let left = k, answer = null
        const word = () => lit.map((i) => sign[i]).join('')
        const draw = (at, say, tone = {}) => ({ at, say, vars: { word: word() || '-', left }, sign: { cells: [...sign], tone } })
        yield draw('begin', `Go through the words in order until ${words(k)} ${k === 1 ? 'is' : 'are'} counted.`)
        function* walk(place) {
          for (const c of order) {
            const j = sign.indexOf(c, place)
            if (j < 0) continue
            lit.push(j)
            left--
            const longer = lit.length > 1 && j > lit.at(-2)
            yield draw('visit', `${word()} is number ${k - left}. ${lit.length === 1 ? `All words with ${c} in front begin at the first ${c}.` : longer ? `The next ${c} behind place ${lit.at(-2)} is at ${j}, counted from 0.` : ''}`, { now: [j], pair: lit.slice(0, -1) })
            if (left === 0) { answer = word(); return }
            yield* walk(j + 1)
            if (answer !== null) return
            lit.pop()
          }
        }
        yield* walk(0)
        if (answer === null) { yield draw('none', `Nothing comes any more, and there were only ${words(k - left)}. Number ${k} does not exist.`); return '' }
        yield draw('found', `That was number ${k}: ${answer}.`, { good: [...lit] })
        return answer
      },
      code: {
        python: `
def word_number(sign, k):
    n = len(sign)
    nearest = [[n] * 26]
    for letter in reversed(sign):
        nearest.append(nearest[-1][:])
        nearest[-1][ord(letter) - 97] = n - len(nearest) + 1
    nearest.reverse()

    word, places, letters = [], [0], [0]               #@ begin
    while places:
        c = letters[-1]
        if c == 26:
            places.pop()
            letters.pop()
            if word:
                word.pop()
            continue
        letters[-1] += 1
        j = nearest[places[-1]][c]
        if j == n:
            continue
        word.append(chr(97 + c))                       #@ visit
        k -= 1                                         #@ visit
        if k == 0:
            return "".join(word)                       #@ found
        places.append(j + 1)
        letters.append(0)
    return ""                                          #@ none
`,
        js: `
function wordNumber(sign, k) {
  const n = sign.length;
  const nearest = new Int32Array(26 * (n + 1)).fill(n);
  for (let i = n - 1; i >= 0; i--) {
    for (let c = 0; c < 26; c++) nearest[26 * i + c] = nearest[26 * i + 26 + c];
    nearest[26 * i + sign.charCodeAt(i) - 97] = i;
  }

  const word = [], places = [0], letters = [0];        //@ begin
  while (places.length) {
    const top = places.length - 1, c = letters[top];
    if (c === 26) {
      places.pop();
      letters.pop();
      word.pop();
      continue;
    }
    letters[top]++;
    const j = nearest[26 * places[top] + c];
    if (j === n) continue;
    word.push(String.fromCharCode(97 + c));            //@ visit
    k--;                                               //@ visit
    if (k === 0) return word.join('');                 //@ found
    places.push(j + 1);
    letters.push(0);
  }
  return '';                                           //@ none
}
`,
        java: `
class Solution {
  static String wordNumber(String sign, long k) {
    int n = sign.length();
    int[][] nearest = new int[n + 1][];
    nearest[n] = new int[26];
    java.util.Arrays.fill(nearest[n], n);
    for (int i = n - 1; i >= 0; i--) {
      nearest[i] = nearest[i + 1].clone();
      nearest[i][sign.charAt(i) - 'a'] = i;
    }

    StringBuilder word = new StringBuilder();          //@ begin
    int[] places = new int[n + 2], letters = new int[n + 2];  //@ begin
    int top = 0;
    while (top >= 0) {
      int c = letters[top];
      if (c == 26) {
        top--;
        if (word.length() > 0) word.setLength(word.length() - 1);
        continue;
      }
      letters[top]++;
      int j = nearest[places[top]][c];
      if (j == n) continue;
      word.append((char) ('a' + c));                   //@ visit
      k--;                                             //@ visit
      if (k == 0) return word.toString();              //@ found
      top++;
      places[top] = j + 1;
      letters[top] = 0;
    }
    return "";                                         //@ none
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

string wordNumber(string sign, long long k) {
  int n = sign.size();
  vector<array<int, 26>> nearest(n + 1);
  nearest[n].fill(n);
  for (int i = n - 1; i >= 0; i--) {
    nearest[i] = nearest[i + 1];
    nearest[i][sign[i] - 'a'] = i;
  }

  string word;                                         //@ begin
  vector<int> places = {0}, letters = {0};             //@ begin
  while (!places.empty()) {
    int c = letters.back();
    if (c == 26) {
      places.pop_back();
      letters.pop_back();
      if (!word.empty()) word.pop_back();
      continue;
    }
    letters.back()++;
    int j = nearest[places.back()][c];
    if (j == n) continue;
    word += char('a' + c);                             //@ visit
    k--;                                               //@ visit
    if (k == 0) return word;                           //@ found
    places.push_back(j + 1);
    letters.push_back(0);
  }
  return "";                                           //@ none
}
`,
      },
    },
    {
      id: 'count-then-pay',
      name: 'Count the endings, then pay with k',
      time: 'O(n)', space: 'O(n)',
      cost: 'Counting looks at 26 letters for each place, and so does the walk for each letter of the answer. With 100,000 letters that is at most about 5 million steps, however large k is.',
      idea: [
        'The walk through the dictionary is right, but it goes word by word. If you know how many words a block has, you can skip it in one step. The words that begin with n at some place are just as many as the endings that are possible behind this n.',
        'So count the endings for each place, from right to left. From a place on, an ending is empty, or it begins with one of the letters that still come. For each letter only the nearest copy counts, and it opens as many endings as were counted right behind it.',
        'Then walk from the left. Letter by letter, k pays for the blocks: if a block has fewer words than k, skip it and take its size off. Otherwise the letter belongs to the answer, and the word up to here takes one off.',
        'Counts above the largest k are all cut down to one number, just above it. Such a block is never paid for, so its real size does not matter.',
      ],
      right: 'Different letters begin different endings, so adding up over the letters counts nothing twice. And the nearest copy opens every ending that a later one opens, so nothing is missing. Cutting off is safe: a count is cut only if it is larger than every k, and then the walk goes into this block instead of skipping it. All blocks that are really subtracted are smaller than k and therefore exact.',
      use: 'Whenever you look for number k among very many things in order: count blocks, skip whole ones, and go into the one that holds it.',
      views: { sign: { type: 'grid', label: 'endings from here, with the empty one' } },
      *steps({ sign, k }) {
        const n = sign.length, count = Array(n + 1).fill(1)
        const near = (c, place) => sign.indexOf(c, place)
        const draw = (at, say, vars, from, tone = {}, arrows = []) => ({ at, say, vars, sign: { rows: [[...sign, ''], range(0, n + 1).map((i) => (i >= from ? count[i] : ''))], top: range(0, n + 1), left: ['sign', 'endings'], tone, arrows } })
        yield draw('begin', 'Behind the last letter nothing can follow. That leaves one ending, the empty one.', { k }, n, { now: [[1, n]] })
        for (let i = n - 1; i >= 0; i--) {
          const open = [...new Set(sign.slice(i))].sort().map((c) => [c, near(c, i)])
          count[i] = 1 + open.reduce((s, [, j]) => s + count[j + 1], 0)
          yield draw('count', `From place ${i}, counted from 0: the nearest ${spoken(open.map(([c, j]) => `${c} at ${j} opens ${count[j + 1]}`))}. With the empty ending ${count[i]}.`, { k }, i, { now: [[1, i]], pair: open.map(([, j]) => [1, j + 1]), good: open.map(([, j]) => [0, j]) })
        }
        yield draw('check', k < count[0] ? `The empty ending is no word, so there are ${words(count[0] - 1)}. Number ${k} is one of them.` : `The empty ending is no word, so there ${count[0] === 2 ? 'is' : 'are'} only ${words(count[0] - 1)}. Number ${k} does not exist.`, { k }, 0, { [k < count[0] ? 'good' : 'bad']: [[1, 0]] })
        if (k >= count[0]) return ''
        const lit = []
        let place = 0, left = k
        const word = () => lit.map((i) => sign[i]).join(''), on = () => lit.map((i) => [0, i])
        while (left > 0) {
          for (const c of [...new Set(sign.slice(place))].sort()) {
            const j = near(c, place), block = count[j + 1], begin = word() + c
            if (left > block) {
              left -= block
              yield draw('skip', `${words(block)} ${block === 1 ? 'begins' : 'begin'} with ${begin}. Number ${left + block} comes after them, so skip this block: ${left + block} - ${block} = ${left}.`, { k: left, word: word() || '-' }, 0, { good: on(), bad: [[0, j], [1, j + 1]] })
              continue
            }
            left--
            lit.push(j)
            yield draw('take', `${words(block)} ${block === 1 ? 'begins' : 'begin'} with ${begin}, and number ${left + 1} is among them. So light this ${c}. The word ${begin} itself comes first and takes 1 off.`, { k: left, word: word() }, 0, { good: on(), pair: [[1, j + 1]] })
            place = j + 1
            break
          }
        }
        yield draw('end', `k has come down to 0, so the word ends here: ${word()}.`, { k: 0, word: word() }, 0, { good: on() })
        return word()
      },
      code: {
        python: `
def word_number(sign, k):
    n, limit = len(sign), 10**15 + 1
    later, nearest = [n] * n, [n] * 26
    opens = [0] * 26
    count = [1] * (n + 1)                              #@ begin
    for i in range(n - 1, -1, -1):
        c = ord(sign[i]) - 97
        later[i], nearest[c] = nearest[c], i
        opens[c] = count[i + 1]                        #@ count
        count[i] = min(limit, 1 + sum(opens))          #@ count
    if k >= count[0]:                                  #@ check
        return ""

    word, place = [], 0
    while k > 0:
        for c in range(26):
            j = nearest[c]
            if j == n:
                continue
            if k <= count[j + 1]:
                break
            k -= count[j + 1]                          #@ skip
        word.append(sign[j])                           #@ take
        k -= 1                                         #@ take
        while place <= j:
            nearest[ord(sign[place]) - 97] = later[place]
            place += 1
    return "".join(word)                               #@ end
`,
        js: `
function wordNumber(sign, k) {
  const n = sign.length, limit = 1e15 + 1;
  const letters = Array.from(sign, (letter) => letter.charCodeAt(0) - 97);
  const later = new Array(n).fill(n), nearest = new Array(26).fill(n);
  const opens = new Array(26).fill(0);
  const count = new Array(n + 1).fill(1);              //@ begin
  for (let i = n - 1; i >= 0; i--) {
    const c = letters[i];
    later[i] = nearest[c];
    nearest[c] = i;
    opens[c] = count[i + 1];                           //@ count
    let sum = 1;                                       //@ count
    for (const ways of opens) sum = Math.min(limit, sum + ways);  //@ count
    count[i] = sum;                                    //@ count
  }
  if (k >= count[0]) return '';                        //@ check

  const word = [];
  let place = 0;
  while (k > 0) {
    let c = 0;
    while (nearest[c] === n || k > count[nearest[c] + 1]) {
      if (nearest[c] < n) k -= count[nearest[c] + 1];  //@ skip
      c++;
    }
    const j = nearest[c];
    word.push(sign[j]);                                //@ take
    k--;                                               //@ take
    for (; place <= j; place++) nearest[letters[place]] = later[place];
  }
  return word.join('');                                //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static String wordNumber(String sign, long k) {
    int n = sign.length();
    long limit = 1_000_000_000_000_001L;
    int[] later = new int[n], nearest = new int[26];
    Arrays.fill(nearest, n);
    long[] opens = new long[26], count = new long[n + 1];
    count[n] = 1;                                      //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int c = sign.charAt(i) - 'a';
      later[i] = nearest[c];
      nearest[c] = i;
      opens[c] = count[i + 1];                         //@ count
      long sum = 1;                                    //@ count
      for (long ways : opens) sum = Math.min(limit, sum + ways);  //@ count
      count[i] = sum;                                  //@ count
    }
    if (k >= count[0]) return "";                      //@ check

    StringBuilder word = new StringBuilder();
    int place = 0;
    while (k > 0) {
      int c = 0;
      while (nearest[c] == n || k > count[nearest[c] + 1]) {
        if (nearest[c] < n) k -= count[nearest[c] + 1];  //@ skip
        c++;
      }
      int j = nearest[c];
      word.append(sign.charAt(j));                     //@ take
      k--;                                             //@ take
      for (; place <= j; place++) nearest[sign.charAt(place) - 'a'] = later[place];
    }
    return word.toString();                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string wordNumber(string sign, long long k) {
  int n = sign.size();
  const long long limit = 1000000000000001LL;
  vector<int> later(n, n), nearest(26, n);
  vector<long long> opens(26, 0), total(n + 1, 1);     //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int c = sign[i] - 'a';
    later[i] = nearest[c];
    nearest[c] = i;
    opens[c] = total[i + 1];                           //@ count
    long long sum = 1;                                 //@ count
    for (long long ways : opens) sum = min(limit, sum + ways);  //@ count
    total[i] = sum;                                    //@ count
  }
  if (k >= total[0]) return "";                        //@ check

  string word;
  int place = 0;
  while (k > 0) {
    int c = 0;
    while (nearest[c] == n || k > total[nearest[c] + 1]) {
      if (nearest[c] < n) k -= total[nearest[c] + 1];  //@ skip
      c++;
    }
    int j = nearest[c];
    word += sign[j];                                   //@ take
    k--;                                               //@ take
    for (; place <= j; place++) nearest[sign[place] - 'a'] = later[place];
  }
  return word;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal words several times',
      js: `
function wordNumber(sign, k) {
  const list = [];
  for (let choice = 1; choice < 2 ** sign.length; choice++) {
    let word = '';
    for (let i = 0; i < sign.length; i++) if (Math.floor(choice / 2 ** i) % 2 === 1) word += sign[i];
    list.push(word);
  }
  list.sort();
  return list[k - 1] || '';
}
`,
    },
    {
      name: 'Puts a word behind its longer ones',
      js: `
function wordNumber(sign, k) {
  const n = sign.length, count = new Array(n + 1).fill(1);
  const near = (c, from) => sign.indexOf(String.fromCharCode(97 + c), from);
  for (let i = n - 1; i >= 0; i--) {
    for (let c = 0; c < 26; c++) { const j = near(c, i); if (j >= 0) count[i] = Math.min(1e15 + 1, count[i] + count[j + 1]); }
  }
  if (k >= count[0]) return '';
  let word = '', place = 0;
  for (;;) {
    let c = 0, j = near(0, place);
    while (c < 26 && (j < 0 || k > count[j + 1])) { if (j >= 0) k -= count[j + 1]; c++; j = near(c, place); }
    if (c === 26) return word;
    word += sign[j];
    place = j + 1;
    if (k === count[place]) return word;
  }
}
`,
    },
    {
      name: 'Sorts by length first',
      js: `
function wordNumber(sign, k) {
  let found = new Set(['']);
  for (const letter of sign) for (const word of [...found]) found.add(word + letter);
  found.delete('');
  return [...found].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[k - 1] || '';
}
`,
    },
    {
      name: 'Goes on from the last copy',
      js: `
function wordNumber(sign, k) {
  const n = sign.length, count = new Array(n + 1).fill(1), last = {};
  for (let i = n - 1; i >= 0; i--) {
    if (last[sign[i]] === undefined) last[sign[i]] = i;
    for (const c in last) count[i] = Math.min(1e15 + 1, count[i] + count[last[c] + 1]);
  }
  if (k >= count[0]) return '';
  let word = '', place = 0;
  const order = Object.keys(last).sort();
  while (k > 0) {
    for (const c of order) {
      if (last[c] < place) continue;
      if (k > count[last[c] + 1]) { k -= count[last[c] + 1]; continue; }
      word += c;
      k--;
      place = last[c] + 1;
      break;
    }
  }
  return word;
}
`,
    },
    {
      name: 'Gives the empty word a number',
      js: `
function wordNumber(sign, k) {
  const n = sign.length, count = new Array(n + 1).fill(1), next = new Array(n), near = {};
  for (let i = n - 1; i >= 0; i--) {
    next[i] = near[sign[i]];
    near[sign[i]] = i;
    for (const c in near) count[i] = Math.min(1e15 + 1, count[i] + count[near[c] + 1]);
  }
  if (k > count[0]) return '';
  k--;
  const order = Object.keys(near).sort();
  let word = '', place = 0;
  while (k > 0) {
    for (const c of order) {
      const j = near[c];
      if (j === undefined) continue;
      if (k > count[j + 1]) { k -= count[j + 1]; continue; }
      word += c;
      k--;
      for (; place <= j; place++) near[sign[place]] = next[place];
      break;
    }
  }
  return word;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function wordNumber(sign, k) {
  const n = sign.length, count = new Array(n + 1).fill(1), next = new Array(n), near = {};
  for (let i = n - 1; i >= 0; i--) {
    next[i] = near[sign[i]];
    near[sign[i]] = i;
    for (const c in near) count[i] = (count[i] + count[near[c] + 1]) | 0;
  }
  if (k >= count[0]) return '';
  const order = Object.keys(near).sort();
  let word = '', place = 0;
  while (k > 0) {
    let found = false;
    for (const c of order) {
      const j = near[c];
      if (j === undefined) continue;
      if (k > count[j + 1]) { k -= count[j + 1]; continue; }
      word += c;
      k--;
      found = true;
      for (; place <= j; place++) near[sign[place]] = next[place];
      break;
    }
    if (!found) return word;
  }
  return word;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting ways instead of words', text: 'Without the last letter and without the first one NOON can show the same word. If every way counts, the same word takes several numbers. So for each letter go on only from its nearest copy.', wrong: 'Counts equal words several times', shows: { sign: 'aaa', k: 2 } },
    { title: 'Forgetting that a word ends here', text: 'When a letter is taken, the word up to this letter stands at the front of its block. It uses up one number before the longer words begin. Whoever takes nothing off lands one word too late.', wrong: 'Puts a word behind its longer ones', shows: { sign: 'ab', k: 1 } },
    { title: 'Taking a later copy', text: 'From the last copy of a letter fewer letters come, so the block seems too small and words get lost. Only the nearest copy opens all of them.', wrong: 'Goes on from the last copy', shows: { sign: 'aha', k: 2 } },
    { title: 'Cutting off after the sum', text: 'Adding up 26 numbers of 10 to the power of 18 is too much even for 64 bits. Cut off after each addition, or choose the limit so low that the sum of all 26 still fits.' },
  ],
  questions: [
    { q: 'Why may all large counts become the same number?', a: 'Because a count is only used in two ways. Either it is smaller than k, then it is subtracted and has to be exact. Or it is at least k, then only this fact matters. Every count that was cut off is larger than any k, so it is always the second case.' },
    { q: 'Is there a shorter formula for the counts?', a: 'Yes. Each ending from the next place on is there twice, once with the letter in front and once without. The endings that the next copy of the same letter opens are then counted twice, so take them off: `2 · count[i + 1] - count[copy + 1]`. But once counts are cut off, a subtraction gives wrong numbers. The sum over the letters does not have this problem.' },
    { q: 'How do I find the number of a given word?', a: 'Walk the same way in the other direction. For each letter of the word add the blocks of all smaller letters that still come, and one for the letter itself.' },
    { q: 'What if equal words should count several times?', a: 'Then every copy of a letter opens a block of its own, and behind each place there are 2 to the power of the remaining letters. For a letter in the answer you then keep all its copies in mind at the same time, not just one place.' },
    { q: 'Why not store the nearest copy of all 26 letters for each place?', a: 'You can, it only needs 26 times the memory. But the walk goes from left to right anyway. So it is enough to keep the 26 nearest copies for the current place, and to move on a letter to its next copy when the walk passes it.' },
  ],
  related: ['k-th-number-in-dictionary-order', 'k-th-arrangement', 'how-often-is-a-word-hidden', 'ways-to-read-digits-as-letters'],
}
