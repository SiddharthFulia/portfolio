const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quoted = (word) => `“${word}”`
const tally = (words) => { const count = new Map(); for (const word of words) count.set(word, (count.get(word) ?? 0) + 1); return count }
const places = (list) => (list.length ? `[${list.join(', ')}]` : 'an empty list')
const named = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`

export default {
  rank: 704,
  title: 'Pieces made of all given words',
  also: ['substring with concatenation of all words', 'find concatenated words in any order', 'all words once without gaps'],
  level: 'hard',
  sections: ['hashing'],
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find every place in a text without spaces where all words of a list follow each other, each used once, in any order.',

  task: [
    'Fans in a stadium shout short words without any pause. A machine writes down what it hears, `chant`, one letter after the other and without spaces. The list `words` holds the words of their song. All of them have the same number of letters.',
    'A full round is a piece of the chant in which every word of the list is shouted exactly once, one directly after the other, in any order. A word that stands in the list twice has to be shouted twice. Return all places where a full round begins, counted from 0. The order of the places does not matter.',
  ],
  call: {
    name: 'fullRounds',
    takes: {
      chant: { type: 'string', label: 'Chant', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 10000, most: 10 },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 2500, most: 3 },
    },
    gives: 'int[]',
    valid({ words }) {
      const odd = words.find((word) => !/^[a-z]{1,30}$/.test(word))
      if (odd !== undefined) return `Words: “${odd}” must have 1 to 30 small letters from a to z.`
      if (words.some((word) => word.length !== words[0].length)) return 'Words: all of them need the same number of letters.'
    },
  },
  same: 'any order',
  examples: [
    { in: { chant: 'ohgohgoohh', words: ['go', 'oh'] }, out: [0, 3, 5], why: '“ohgo” begins at 0 and at 3, “gooh” at 5. The rounds at 3 and 5 share the word “go”. At 4 stands “hgoo”: the right letters, but not the words.' },
    { in: { chant: 'ohohhiohhi', words: ['oh', 'oh', 'hi'] }, out: [0, 2], why: 'A round needs “oh” twice. From 4 on you hear “hi”, “oh”, “hi”, and that is one “oh” too few.' },
    { in: { chant: 'hohoho', words: ['ho', 'oh'] }, out: [], why: 'After a “ho” always comes another “ho”, and after an “oh” another “oh”.' },
  ],
  limits: [
    { is: '1 to 10,000 letters in the chant', so: 'A round can begin at any letter, not only at every second or third one.' },
    { is: '1 to 2,500 words in the list', so: 'Cutting out 2,500 words again at each of 5,000 places makes 12.5 million pieces.' },
    { is: 'Words of 1 to 30 letters, all equally long', so: 'If you know where the first word of a round begins, you know where all the others begin.', met: ({ words }) => words[0].length === 30 },
  ],
  hints: [
    'All words have the same length. If a round begins at place 5 and the words have 2 letters, at which places do its other words begin?',
    'Compare the round that begins at 3 with the one at 5. How many words do they share? And the ones at 3 and at 4?',
    'Take only the places 1, 3, 5, 7 … and read whole words there. Now you have a row of words instead of letters, and a window can slide over it. Which other rows of this kind are there?',
  ],
  asks: {
    views: { chant: { type: 'row', label: 'chant' }, words: { type: 'row', label: 'words', index: false } },
    *steps({ chant, words }) {
      const draw = (say, tone = {}, span = {}, below = {}) => ({ say, chant: { cells: chant, tone, span }, words: { cells: words, tone: below } })
      yield draw('A machine wrote down ten letters, without spaces. The list holds two words, “go” and “oh”.')
      yield draw('At place 0 you read “oh” and then “go”. Both words, each once: a full round. The order is free.', { good: [0, 1], pair: [2, 3] }, { round: [0, 3] }, { good: [1], pair: [0] })
      yield draw('A round may begin anywhere, also at an odd place. At 3 stands “ohgo” again.', { good: [3, 4], pair: [5, 6] }, { round: [3, 6] }, { good: [1], pair: [0] })
      yield draw('Rounds may share letters. The one at 5 begins with the “go” of the round before.', { good: [7, 8], pair: [5, 6] }, { round: [5, 8] }, { good: [1], pair: [0] })
      yield draw('At 4 stand the same four letters, but cut into words they are “hg” and “oo”. That does not count.', { bad: [4, 5, 6, 7] }, { 'no round': [4, 7] })
      yield draw('Asked for are all places where a full round begins: 0, 3 and 5.', { good: [0, 3, 5] })
    },
  },
  cases: [
    { name: 'One word, one letter', in: { chant: 'aabaa', words: ['a'] } },
    { name: 'One word that overlaps itself', in: { chant: 'yoyoyo', words: ['yoyo'] } },
    { name: 'The same letter everywhere', in: { chant: 'aaaaaaa', words: ['aa', 'aa'] } },
    { name: 'The chant is too short', in: { chant: 'hey', words: ['he', 'ey'] } },
    { name: 'Three letters, three ways to cut', in: { chant: 'xheyyeahey', words: ['yea', 'hey'] } },
    { name: 'A foreign word in between', in: { chant: 'upgoupitgoup', words: ['go', 'up'] } },
    { name: 'One word too often', in: { chant: 'goupupgogoup', words: ['up', 'go', 'go'] } },
    { name: 'Only at the very end', in: { chant: 'nnnnonup', words: ['up', 'on'] } },
    { name: 'Words of one letter', in: { chant: 'abcbacab', words: ['a', 'b', 'c'] } },
    { name: 'Words of thirty letters', in: { chant: `${'ab'.repeat(15)}${'c'.repeat(30)}${'ab'.repeat(15)}`, words: ['c'.repeat(30), 'ab'.repeat(15)] } },
    { name: 'The text is shorter than the words', in: { chant: 'a', words: ['ab'] } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 10)) {
    const small = n <= 10, size = small ? r.pick([1, 2, 2, 2, 3]) : r.int(2, 4), letters = small ? r.pick(['oh', 'gho']) : 'aeiou'
    const kinds = r.list(small ? 2 : 6, () => r.word(size, letters)), words = r.list(small ? r.int(1, 3) : 12, () => r.pick(kinds))
    let chant = ''
    while (chant.length < n) chant += (r.chance(small ? 0.3 : 0.05) ? r.word(1, letters) : '') + r.shuffle(words).join('')
    return { chant: chant.slice(0, n), words }
  },
  worst: (n) => ({ chant: 'a'.repeat(n), words: Array(Math.max(1, n >> 2)).fill('aa') }),

  approaches: [
    {
      id: 'cut-at-every-place',
      name: 'Cut out the words at every place',
      time: 'O(n · m · w)', space: 'O(m · w)',
      growth: false,
      cost: 'For n letters and m words of w letters there are up to n places. At each of them up to m words are cut out, and each costs w letters.',
      idea: [
        'A full round is always as long as all words together. Go through all places where one still fits.',
        'At each place write down how often each word is still open. Cut out word after word and cross it off. If a word is not open, because it is foreign or was there too often, this place is no beginning.',
      ],
      right: 'All words are equally long, so for a given beginning there is only one way to cut. If as many words are cut out as the list has, and each of them was still open, then every entry of the list was used exactly once.',
      use: 'When the list has only a few words. It is short, and nothing in it can go wrong with the borders.',
      views: { chant: { type: 'row', label: 'chant' }, open: { type: 'map', label: 'words still open' } },
      *steps({ chant, words }) {
        const size = words[0].length, list = tally(words), starts = [], length = size * words.length
        for (let start = 0; start + length <= chant.length; start++) {
          const open = new Map(list), good = [], read = []
          let miss = null
          for (let at = start; at < start + length && miss === null; at += size) {
            const word = chant.slice(at, at + size)
            read.push(quoted(word))
            if (!open.get(word)) miss = [word, at]
            else { open.set(word, open.get(word) - 1); good.push(...range(at, at + size)) }
          }
          if (miss === null) starts.push(start)
          const say = miss ? `From ${start} on: ${read.join(', ')}. ${read.length > 1 ? `The word ${quoted(miss[0])}` : 'That'} is not ${list.has(miss[0]) ? 'open any more' : 'in the list'}, so no round begins here.` : `From ${start} on: ${read.join(', ')}. No word is open any more, so a full round begins at ${start}.`
          yield { at: miss ? 'miss' : 'found', say, vars: { start, starts: [...starts] }, chant: { cells: chant, at: { start }, tone: { good, bad: miss ? range(miss[1], miss[1] + size) : [] } }, open: { pairs: open, tone: {} } }
        }
        yield { at: 'end', say: chant.length < length ? `A round has ${length} letters, and the chant has only ${chant.length}. The answer is an empty list.` : `Further to the right a round does not fit any more. The answer is ${places(starts)}.`, vars: { starts: [...starts] }, chant: { cells: chant, tone: { good: starts } }, open: { pairs: list } }
        return starts
      },
      code: {
        python: `
from collections import Counter

def full_rounds(chant, words):
    size, starts = len(words[0]), []
    length = size * len(words)
    for start in range(len(chant) - length + 1):
        open_words = Counter(words)
        for at in range(start, start + length, size):
            word = chant[at:at + size]
            if open_words[word] == 0:
                break                            #@ miss
            open_words[word] -= 1
        else:
            starts.append(start)                 #@ found
    return starts                                #@ end
`,
        js: `
function fullRounds(chant, words) {
  const size = words[0].length, length = size * words.length;
  const list = new Map(), starts = [];
  for (const word of words) list.set(word, (list.get(word) ?? 0) + 1);
  for (let start = 0; start + length <= chant.length; start++) {
    const open = new Map(list);
    let at = start;
    while (at < start + length) {
      const word = chant.slice(at, at + size);
      if (!open.get(word)) break;                          //@ miss
      open.set(word, open.get(word) - 1);
      at += size;
    }
    if (at === start + length) starts.push(start);         //@ found
  }
  return starts;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fullRounds(String chant, String[] words) {
    int size = words[0].length(), length = size * words.length;
    Map<String, Integer> list = new HashMap<>();
    for (String word : words) list.merge(word, 1, Integer::sum);
    List<Integer> starts = new ArrayList<>();
    for (int start = 0; start + length <= chant.length(); start++) {
      Map<String, Integer> open = new HashMap<>(list);
      int at = start;
      while (at < start + length) {
        String word = chant.substring(at, at + size);
        if (open.getOrDefault(word, 0) == 0) break;        //@ miss
        open.merge(word, -1, Integer::sum);
        at += size;
      }
      if (at == start + length) starts.add(start);         //@ found
    }
    return starts.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> fullRounds(string chant, vector<string> words) {
  int size = words[0].size(), length = size * words.size(), n = chant.size();
  unordered_map<string, int> list;
  for (const string& word : words) list[word]++;
  vector<int> starts;
  for (int start = 0; start + length <= n; start++) {
    unordered_map<string, int> open = list;
    int at = start;
    while (at < start + length) {
      auto word = open.find(chant.substr(at, size));
      if (word == open.end() || word->second == 0) break;  //@ miss
      word->second--;
      at += size;
    }
    if (at == start + length) starts.push_back(start);     //@ found
  }
  return starts;                                           //@ end
}
`,
      },
    },
    {
      id: 'number-the-places-first',
      name: 'Note once which word begins where',
      time: 'O(n · (m + w))', space: 'O(n + m · w)',
      growth: false,
      cost: 'Each of the n places is cut out once, w letters each. After that at most m numbers are compared at each place, no letters any more.',
      idea: [
        'The first way cuts out the word at place 5 for every round that covers it, always the same two letters. Do that only once. Give each word of the list a number and write under each place which word begins there, or a dash if none does.',
        'Then look at each beginning as before, but read numbers. The words of a round stand under every second place if words have two letters, under every third if they have three.',
      ],
      right: 'The row of numbers says for every place exactly what cutting would say there. So each beginning is judged as in the first way, only without touching the letters again.',
      use: 'When the words are long. The row of numbers also shows what the last way makes use of: beginnings that are a whole word apart read almost the same numbers.',
      views: { chant: { type: 'row', label: 'chant' }, which: { type: 'row', label: 'number of the word that begins here', index: false }, open: { type: 'map', label: 'words still open' } },
      *steps({ chant, words }) {
        const size = words[0].length, list = tally(words), names = [...list.keys()], starts = [], length = size * words.length
        const which = range(0, Math.max(0, chant.length - size + 1)).map((i) => names.indexOf(chant.slice(i, i + size)))
        const row = [...which.map((k) => (k < 0 ? '–' : k)), ...Array(chant.length - which.length).fill('–')]
        const pairs = (counts) => names.map((name, k) => [`${k} ${name}`, counts[k]])
        const all = names.map((name) => list.get(name))
        yield { at: 'name', say: `${names.slice(0, 3).map((name, k) => `${quoted(name)} is word ${k}`).join(', ')}. Write under each place which word begins there, and a dash if none does.`, vars: {}, chant: { cells: chant }, which: { cells: row, tone: { good: range(0, which.length).filter((i) => which[i] >= 0) } }, open: { pairs: pairs(all) } }
        for (let start = 0; start + length <= chant.length; start++) {
          const open = [...all], good = [], read = []
          let miss = -1
          for (let at = start; at < start + length && miss < 0; at += size) {
            const k = which[at]
            read.push(k < 0 ? 'a dash' : k)
            if (k < 0 || open[k] === 0) miss = at
            else { open[k]--; good.push(at) }
          }
          if (miss < 0) starts.push(start)
          const say = `Under ${start}${words.length > 1 && read.length > 1 ? `${read.length > 2 ? ', …' : ''} and ${start + size * (read.length - 1)}` : ''} ${read.length > 1 ? 'stand' : 'stands'} ${read.join(', ').replace(/, ([^,]*)$/, ' and $1')}. ${miss < 0 ? `Each word was open, so a full round begins at ${start}.` : which[miss] < 0 ? 'No word begins there, so this is no round.' : `Word ${which[miss]} is not open any more, so this is no round.`}`
          yield { at: miss < 0 ? 'found' : 'miss', say, vars: { start, starts: [...starts] }, chant: { cells: chant, at: { start }, span: miss < 0 ? { round: [start, start + length - 1] } : {} }, which: { cells: row, tone: { good, bad: miss < 0 ? [] : [miss] } }, open: { pairs: pairs(open) } }
        }
        yield { at: 'end', say: chant.length < length ? `A round has ${length} letters, and the chant has only ${chant.length}. The answer is an empty list.` : `Every beginning has been looked at. The answer is ${places(starts)}.`, vars: { starts: [...starts] }, chant: { cells: chant, tone: { good: starts } }, which: { cells: row }, open: { pairs: pairs(all) } }
        return starts
      },
      code: {
        python: `
def full_rounds(chant, words):
    size, length = len(words[0]), len(words[0]) * len(words)
    number, count, starts = {}, [], []
    for word in words:
        if word not in number:
            number[word] = len(count)
            count.append(0)
        count[number[word]] += 1
    which = [number.get(chant[i:i + size], -1) for i in range(len(chant))]   #@ name
    for start in range(len(chant) - length + 1):
        open_words = count[:]
        for at in range(start, start + length, size):
            k = which[at]
            if k < 0 or open_words[k] == 0:
                break                            #@ miss
            open_words[k] -= 1
        else:
            starts.append(start)                 #@ found
    return starts                                #@ end
`,
        js: `
function fullRounds(chant, words) {
  const size = words[0].length, length = size * words.length;
  const number = new Map(), count = [], which = [], starts = [];
  for (const word of words) {
    if (!number.has(word)) number.set(word, count.push(0) - 1);
    count[number.get(word)]++;
  }
  for (let i = 0; i < chant.length; i++) {
    which.push(number.get(chant.slice(i, i + size)) ?? -1);   //@ name
  }
  for (let start = 0; start + length <= chant.length; start++) {
    const open = [...count];
    let at = start;
    while (at < start + length) {
      const k = which[at];
      if (k < 0 || open[k] === 0) break;                   //@ miss
      open[k]--;
      at += size;
    }
    if (at === start + length) starts.push(start);         //@ found
  }
  return starts;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fullRounds(String chant, String[] words) {
    int n = chant.length(), size = words[0].length(), length = size * words.length;
    Map<String, Integer> number = new HashMap<>();
    int[] count = new int[words.length], which = new int[n];
    for (String word : words) {
      number.putIfAbsent(word, number.size());
      count[number.get(word)]++;
    }
    for (int i = 0; i < n; i++) {
      String word = chant.substring(i, Math.min(n, i + size));
      which[i] = number.getOrDefault(word, -1);            //@ name
    }
    List<Integer> starts = new ArrayList<>();
    for (int start = 0; start + length <= n; start++) {
      int[] open = count.clone();
      int at = start;
      while (at < start + length) {
        int k = which[at];
        if (k < 0 || open[k] == 0) break;                  //@ miss
        open[k]--;
        at += size;
      }
      if (at == start + length) starts.add(start);         //@ found
    }
    return starts.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> fullRounds(string chant, vector<string> words) {
  int n = chant.size(), size = words[0].size(), length = size * words.size();
  unordered_map<string, int> number;
  vector<int> count, which(n), starts;
  for (const string& word : words) {
    if (!number.count(word)) {
      number.emplace(word, count.size());
      count.push_back(0);
    }
    count[number[word]]++;
  }
  for (int i = 0; i < n; i++) {
    auto found = number.find(chant.substr(i, size));
    which[i] = found == number.end() ? -1 : found->second;   //@ name
  }
  for (int start = 0; start + length <= n; start++) {
    vector<int> open = count;
    int at = start;
    while (at < start + length) {
      int k = which[at];
      if (k < 0 || open[k] == 0) break;                    //@ miss
      open[k]--;
      at += size;
    }
    if (at == start + length) starts.push_back(start);     //@ found
  }
  return starts;                                           //@ end
}
`,
      },
    },
    {
      id: 'window-of-whole-words',
      name: 'One window for each way to cut',
      time: 'O(n · w)', space: 'O(n + m · w)',
      cost: 'For words of w letters there are w ways to cut. Each gives a row of about n / w words, together n. Every word is taken in once and given back at most once, for w letters each time.',
      idea: [
        'Cut the whole chant into words, beginning at place 0. With words of two letters you get one row of words, and beginning at place 1 you get the other. More ways to cut there are not: beginning at 2 gives the first row again. Every round lies in exactly one of these rows.',
        'In such a row a window slides on by whole words. Take in the next word and cross it off. If it was not open, give back words at the left end until it fits. A foreign word fits only when the window has let go of everything, the foreign word too.',
        'If the window holds as many words as the list, nothing is open any more, and a round begins at its left end.',
      ],
      right: 'In the window no word ever stands more often than in the list. So with as many words as the list has, it must hold exactly the list. And no round gets lost: words are given back only when a round that began further left would have a word too often or a foreign one in it.',
      use: 'The usual choice. The thought carries over: if a window has to move in steps of w, take w windows, one for each beginning.',
      views: { chant: { type: 'row', label: 'chant' }, cut: { type: 'row', label: 'the same, cut into words', index: false }, open: { type: 'map', label: 'words still open' } },
      *steps({ chant, words }) {
        const size = words[0].length, list = tally(words), starts = [], n = chant.length
        for (let track = 0; track < size; track++) {
          const open = new Map(list), cells = Array(n).fill('')
          for (let i = track; i + size <= n; i += size) cells[i] = chant.slice(i, i + size)
          let left = track
          const known = () => [...open].filter(([word]) => list.has(word))
          const draw = (at, say, end, tone) => ({
            at, say, vars: { track, starts: [...starts] },
            chant: { cells: chant, at: left < n ? { left } : {}, span: end > left ? { window: [left, end - 1] } : {}, tone: { gone: range(0, Math.min(left, n)) } },
            cut: { cells, tone: { gone: range(track, left).filter((i) => cells[i]), ...tone } },
            open: { pairs: known() },
          })
          yield draw('track', `Cut into words, beginning at place ${track}. ${cells.some(Boolean) ? 'The window is empty, and all words are open.' : 'Not a single word fits.'}`, track, {})
          for (let right = track; right + size <= n; right += size) {
            const word = chant.slice(right, right + size), inWindow = () => range(left, right).filter((i) => cells[i] && i >= left)
            open.set(word, (open.get(word) ?? 0) - 1)
            const full = () => right + size - left === size * words.length
            if (!list.has(word)) {
              const had = (right - left) / size
              open.set(word, 0)
              for (; left < right; left += size) open.set(cells[left], open.get(cells[left]) + 1)
              left = right + size
              yield draw(['take', 'give'], `${quoted(word)} is not in the list, and no round may hold it. ${had ? `Give back ${named(had, 'word')} and leave it behind` : 'Leave it behind'}.${left + size <= n ? ` The window begins anew at ${left}.` : ''}`, left, { bad: [right], gone: range(track, right).filter((i) => cells[i]) })
              continue
            }
            if (open.get(word) >= 0) {
              if (full()) starts.push(left)
              yield draw(full() ? ['take', 'found'] : 'take', `Take in ${quoted(word)} at ${right}. It was open. ${full() ? `Now nothing is open any more: a full round begins at ${left}.` : `The window has ${named((right - left) / size + 1, 'word')}.`}`, right + size, { good: inWindow(), now: [right] })
              continue
            }
            yield draw('take', `Take in ${quoted(word)} at ${right}. It was not open any more, so now the window has one ${quoted(word)} too many.`, right + size, { pair: inWindow(), bad: [right] })
            while (open.get(word) < 0) {
              const first = cells[left], from = left
              open.set(first, open.get(first) + 1)
              left += size
              const fits = open.get(word) >= 0
              if (fits && full()) starts.push(left)
              yield draw(fits && full() ? ['give', 'found'] : 'give', `Give back the first word, ${quoted(first)} at ${from}. ${!fits ? `That does not help, there is still one ${quoted(word)} too many.` : full() ? `Now the window is right again, and full: a round begins at ${left}.` : 'Now the window is right again.'}`, right + size, { good: inWindow(), now: fits && left <= right ? [right] : [], bad: fits ? [] : [right] })
            }
          }
        }
        yield { at: 'end', say: `${size === 1 ? 'The only way to cut is done' : size === 2 ? 'Both ways to cut are done' : `All ${size} ways to cut are done`}. The answer is ${places(starts)}.`, vars: { starts: [...starts] }, chant: { cells: chant, tone: { good: starts } }, cut: { cells: Array(n).fill('') }, open: { pairs: list } }
        return starts
      },
      code: {
        python: `
from collections import Counter

def full_rounds(chant, words):
    size, starts = len(words[0]), []
    for track in range(size):
        open_words, left = Counter(words), track      #@ track
        for right in range(track, len(chant) - size + 1, size):
            word = chant[right:right + size]
            open_words[word] -= 1                #@ take
            while open_words[word] < 0:
                open_words[chant[left:left + size]] += 1   #@ give
                left += size
            if right + size - left == size * len(words):
                starts.append(left)              #@ found
    return starts                                #@ end
`,
        js: `
function fullRounds(chant, words) {
  const size = words[0].length, list = new Map(), starts = [];
  for (const word of words) list.set(word, (list.get(word) ?? 0) + 1);
  for (let track = 0; track < size; track++) {
    const open = new Map(list);                            //@ track
    let left = track;
    for (let right = track; right + size <= chant.length; right += size) {
      const word = chant.slice(right, right + size);
      open.set(word, (open.get(word) ?? 0) - 1);           //@ take
      while (open.get(word) < 0) {
        const first = chant.slice(left, left + size);
        open.set(first, open.get(first) + 1);              //@ give
        left += size;
      }
      const full = right + size - left === size * words.length;
      if (full) starts.push(left);                         //@ found
    }
  }
  return starts;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fullRounds(String chant, String[] words) {
    int size = words[0].length();
    Map<String, Integer> list = new HashMap<>();
    for (String word : words) list.merge(word, 1, Integer::sum);
    List<Integer> starts = new ArrayList<>();
    for (int track = 0; track < size; track++) {
      Map<String, Integer> open = new HashMap<>(list);     //@ track
      int left = track;
      for (int right = track; right + size <= chant.length(); right += size) {
        String word = chant.substring(right, right + size);
        open.merge(word, -1, Integer::sum);                //@ take
        while (open.get(word) < 0) {
          String first = chant.substring(left, left + size);
          open.merge(first, 1, Integer::sum);              //@ give
          left += size;
        }
        boolean full = right + size - left == size * words.length;
        if (full) starts.add(left);                        //@ found
      }
    }
    return starts.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> fullRounds(string chant, vector<string> words) {
  int n = chant.size(), size = words[0].size(), length = size * words.size();
  unordered_map<string, int> list;
  for (const string& word : words) list[word]++;
  vector<int> starts;
  for (int track = 0; track < size; track++) {
    unordered_map<string, int> open = list;                //@ track
    int left = track;
    for (int right = track; right + size <= n; right += size) {
      string word = chant.substr(right, size);
      open[word]--;                                        //@ take
      while (open[word] < 0) {
        open[chant.substr(left, size)]++;                  //@ give
        left += size;
      }
      bool full = right + size - left == length;
      if (full) starts.push_back(left);                    //@ found
    }
  }
  return starts;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts only from the first letter on',
      js: `
function fullRounds(chant, words) {
  const size = words[0].length, length = size * words.length, want = [...words].sort().join(), starts = [];
  for (let start = 0; start + length <= chant.length; start += size) {
    const got = [];
    for (let at = start; at < start + length; at += size) got.push(chant.slice(at, at + size));
    if (got.sort().join() === want) starts.push(start);
  }
  return starts;
}
`,
    },
    {
      name: 'Goes on behind each round it has found',
      js: `
function fullRounds(chant, words) {
  const size = words[0].length, length = size * words.length, want = [...words].sort().join(), starts = [];
  let start = 0;
  while (start + length <= chant.length) {
    const got = [];
    for (let at = start; at < start + length; at += size) got.push(chant.slice(at, at + size));
    if (got.sort().join() === want) {
      starts.push(start);
      start += length;
    } else start++;
  }
  return starts;
}
`,
    },
    {
      name: 'Compares only the letters, not the words',
      js: `
function fullRounds(chant, words) {
  const length = words[0].length * words.length, starts = [];
  const sorted = (text) => [...text].sort().join('');
  const want = sorted(words.join(''));
  for (let start = 0; start + length <= chant.length; start++) {
    if (sorted(chant.slice(start, start + length)) === want) starts.push(start);
  }
  return starts;
}
`,
    },
    {
      name: 'Forgets how often a word stands in the list',
      js: `
function fullRounds(chant, words) {
  const size = words[0].length, length = size * words.length, list = new Set(words), starts = [];
  for (let start = 0; start + length <= chant.length; start++) {
    const got = new Set();
    for (let at = start; at < start + length; at += size) got.add(chant.slice(at, at + size));
    if (got.size === list.size && [...got].every((word) => list.has(word))) starts.push(start);
  }
  return starts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting only from place 0', text: 'Nobody says that the chant begins with a whole word. With words of w letters there are w ways to cut, and each can hide rounds.', wrong: 'Cuts only from the first letter on', shows: { chant: 'xgo', words: ['go'] } },
    { title: 'Jumping over a round that was found', text: 'The next round may begin with the second word of this one. Move the window on by one word, not by a whole round.', wrong: 'Goes on behind each round it has found', shows: { chant: 'gohigo', words: ['go', 'hi'] } },
    { title: 'Counting letters', text: 'This is not the search for a shuffled word. The words have to stay whole, only their order is free. In “hgoo” there is neither a “go” nor an “oh” at the right place.', wrong: 'Compares only the letters, not the words', shows: { chant: 'hgoo', words: ['go', 'oh'] } },
    { title: 'Keeping the words in a set', text: 'A set forgets that “oh” stands in the list twice. Count the words instead, in a map from word to number.', wrong: 'Forgets how often a word stands in the list', shows: { chant: 'hihioh', words: ['oh', 'oh', 'hi'] } },
    { title: 'Not starting anew for the next way to cut', text: 'When a row of words ends, some are still in the window. If you go on with the same counts, these words are missing in the next row. Begin each row with a fresh copy of the counts.' },
  ],
  questions: [
    { q: 'Why does a window that moves letter by letter not help?', a: 'If it moves on by one letter, every single word in it is cut in another way. Nothing of the old counts is of use. If it moves by a whole word, all words but one stay the same.' },
    { q: 'What if the words have different lengths?', a: 'Then nobody knows where the second word begins, and the rows of words are gone. You have to try which word fits at each place and take steps back, as in a search with backtracking.' },
    { q: 'Can it be done without cutting out words?', a: 'Yes. A rolling hash gives a number for the w letters from each place, all of them in n steps. The windows then compare numbers, and the whole takes O(n) time instead of O(n · w).' },
    { q: 'What if the list has more words than the chant has room for?', a: 'Then no window ever gets as many words as the list, and the answer is an empty list. No extra question is needed for that.' },
    { q: 'Why is it enough to look at the word that came in?', a: 'Before it came, no word was in the window too often. Only this one can have changed that. As soon as it fits again, all of them fit.' },
  ],
  related: ['where-the-shuffled-word-hides', 'smallest-window-with-all-letters', 'find-many-words-in-one-walk'],
}
