const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const linesOf = (n) => (n === 1 ? 'one line' : n ? `${n} lines` : 'no line')

// Starting places of all endings in dictionary order: ranks for 1, 2, 4, 8 … letters
function sortedEndings(text) {
  const n = text.length
  let rank = Array.from(text, (x) => x.charCodeAt(0) - 96)
  for (let size = 1; ; size *= 2) {
    const keys = Float64Array.from(rank, (r, i) => (r * (n + 30) + (rank[i + size] ?? 0)) * n + i).sort(), fresh = Array(n)
    let last = -1, groups = 0
    for (const key of keys) { const pair = Math.floor(key / n); if (pair !== last) groups++; last = pair; fresh[key % n] = groups }
    rank = fresh
    if (groups === n) return Array.from(keys, (key) => key % n)
  }
}
const withOrder = (text, words) => ({ text, order: sortedEndings(text), words })
const placesOf = (text, word) => range(0, text.length).filter((i) => text.startsWith(word, i))

// The sorted endings as lines. Behind `cut` letters they go faint, and so do whole lines that are decided.
const picture = (text, order, { cut = text.length, out = [], tone = {} } = {}) => ({
  rows: order.map((i) => [...text.slice(i), ...Array(i).fill('')]),
  left: order.map(String),
  tone: { gone: order.flatMap((i, k) => range(0, text.length - i).filter((c) => c >= cut || out.includes(k)).map((c) => [k, c])), ...tone },
})
const front = (text, order, lines, cut) => lines.flatMap((k) => range(0, Math.min(cut, text.length - order[k])).map((c) => [k, c]))
const board = (words, counts, now) => ({ pairs: words.map((w, k) => [w, counts[k] ?? '?']), tone: { good: words.filter((_, k) => counts[k] !== undefined && k !== now), now: now === undefined ? [] : [words[now]] } })

export default {
  rank: 761,
  title: 'Find words with the sorted endings',
  known: ['suffix array'],
  also: ['pattern search in a suffix array', 'count occurrences of many patterns', 'substring search with binary search'],
  level: 'medium',
  tags: ['suffix array', 'binary search', 'string matching'],
  topics: ['searching'],
  about: 'The endings of a long text are sorted already. Say for each of many words how often it stands in the text.',

  task: [
    'A newspaper prints a long strip of letters with words hidden in it. Hundreds of readers write in, and all of them ask the same: how often does my word stand in the strip? The editor has a list that helps. It holds all endings of the strip, sorted as in a dictionary. An ending goes from some place to the last letter.',
    'You get the strip as `text`, the list as `order`, which are the starting places of the sorted endings, and the `words`, all different. Return for each word how often it stands in the text, in the order of the words. Two places may overlap, and both count. A word that is not there gets 0.',
  ],
  call: {
    name: 'countWords',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      order: { type: 'int[]', label: 'Sorted endings', least: 1, upTo: 50000, most: 8, min: 0, max: 49999 },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 1000, most: 4 },
    },
    gives: 'int[]',
    valid({ text, order, words }) {
      if (words.some((w) => !/^[a-z]{1,20}$/.test(w))) return 'Words: each has 1 to 20 small letters from a to z.'
      if (new Set(words).size < words.length) return 'Words: each one may stand there only once.'
      const n = text.length, line = Array(n + 1).fill(-1)
      order.forEach((i, k) => { line[i] = k })
      const before = (a, b) => text[a] < text[b] || (text[a] === text[b] && (line[a + 1] ?? -1) < (line[b + 1] ?? -1))
      if (order.length === n && line.slice(0, n).every((k) => k >= 0) && order.every((i, k) => !k || before(order[k - 1], i))) return undefined
      return `Sorted endings: this is not the order of all endings of the text.${n < 20 && n ? ` For this text it is ${sortedEndings(text).join(', ')}.` : ''}`
    },
  },
  examples: [
    { in: { text: 'alfalfa', order: [6, 3, 0, 5, 2, 4, 1], words: ['alfa', 'a', 'all'] }, out: [2, 3, 0], why: '“alfa” begins at place 0 and at place 3, and the two share an a. The single a stands at 0, 3 and 6. Two l never stand side by side.' },
    { in: { text: 'tattoo', order: [1, 5, 4, 0, 3, 2], words: ['t', 'to', 'toot'] }, out: [3, 1, 0], why: 'Three t, one “to”. For “toot” the text is over one letter too early.' },
    { in: { text: 'eeeee', order: [4, 3, 2, 1, 0], words: ['ee', 'eeeee'] }, out: [4, 1], why: '“ee” begins at places 0, 1, 2 and 3.' },
  ],
  limits: [
    { is: '1 to 50,000 letters and as many endings', so: 'Finding a line among 50,000 sorted ones takes 16 looks if each look halves the rest.' },
    { is: '1 to 1,000 words', so: 'Trying every word at every place makes 50 million tries.' },
    { is: 'Words of 1 to 20 small letters, a to z', met: ({ words }) => words.some((w) => w.length === 20) },
    { is: 'The order is right and complete', met: () => true },
  ],
  hints: [
    'Suppose “alfa” begins at place 3. What does the ending from place 3 look like at its front?',
    'In a dictionary all words that begin with “al” stand on neighbouring lines. What does that mean for the endings that begin with your word?',
    'You do not have to visit the lines of this block. How many lines stand above its first one, and how many above the first line behind it?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the strip' }, lines: { type: 'grid', label: 'its sorted endings, by starting place' } },
    *steps({ text, order }) {
      const draw = (say, tone, counts) => ({ say, vars: counts.length ? { counts } : {}, text: { cells: text, tone }, lines: picture(text, order) })
      yield draw('A strip of letters. The readers ask for three words: “alfa”, “a” and “all”. How often does each one stand in it?', {}, [])
      yield draw('Below are all endings of the strip, sorted as in a dictionary. The number on the left says where an ending starts.', {}, [])
      yield draw('“alfa” begins at place 0 and once more at place 3. The two share an a, and both count: 2.', { good: [0, 1, 2, 3, 4, 5, 6] }, [2])
      yield draw('“a” stands at the places 0, 3 and 6: 3.', { good: [0, 3, 6] }, [2, 3])
      yield draw('“all” needs two l side by side. Here an f follows each l, so its count is 0.', { bad: [1, 2, 4, 5] }, [2, 3, 0])
      yield draw('Return the counts in the order of the words: 2, 3, 0.', {}, [2, 3, 0])
    },
  },
  hidden: [
    { name: 'One letter', in: withOrder('q', ['q', 'p', 'r', 'qq']), breaks: 'Code that takes a line that is over too early for a hit.', catches: ['Takes a line that is over too early for a hit'] },
    { name: 'The word is the whole text', in: withOrder('violet', ['violet', 'violets', 'let']), breaks: 'Code that takes a line that is over too early for a hit.', catches: ['Takes a line that is over too early for a hit'] },
    { name: 'All letters equal', in: withOrder('aaaaaaaa', ['a', 'aaa', 'aaaaaaaa', 'aaaaaaaaa']), breaks: 'Code that goes on behind a hit, so overlapping places are lost.', catches: ['Goes on behind a hit, so overlapping places are lost', 'Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it', 'Takes a line that is over too early for a hit'] },
    { name: 'Before the first line, behind the last', in: withOrder('kimono', ['a', 'z', 'oo', 'in']), breaks: 'Code that takes a line that is over too early for a hit.', catches: ['Takes a line that is over too early for a hit'] },
    { name: 'The block goes down to the last line', in: withOrder('zigzag', ['z', 'zig', 'zag', 'g']), breaks: 'Code that hits some line of the block and counts only downwards from it.', catches: ['Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it'] },
    { name: 'The block starts at the first line', in: withOrder('abacab', ['a', 'ab', 'aba']), breaks: 'Code that compares whole lines with the word, not their heads.', catches: ['Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it', 'Takes a line that is over too early for a hit'] },
    { name: 'The text is over too early', in: withOrder('catcat', ['catcatc', 'tcat', 'atc', 'cats']), breaks: 'Code that compares whole lines with the word, not their heads.', catches: ['Compares whole lines with the word, not their heads', 'Takes a line that is over too early for a hit'] },
    { name: 'A word twice as long as the text', in: withOrder('no', ['nono', 'on', 'o']), breaks: 'Code that takes a line that is over too early for a hit.', catches: ['Takes a line that is over too early for a hit'] },
    { name: 'A single word', in: { text: 'banana', order: [5, 3, 1, 0, 4, 2], words: ['ana'] }, breaks: 'Code that only counts places where the word does not overlap with itself: that would be 1 and not 2.', catches: ['Goes on behind a hit, so overlapping places are lost', 'Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it', 'Takes a line that is over too early for a hit'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that goes on behind a hit, so overlapping places are lost.', catches: ['Goes on behind a hit, so overlapping places are lost', 'Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it', 'Takes a line that is over too early for a hit'], near: ['every-place: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every word at every place” runs out of time here in some languages.', catches: ['every-place: js, python', 'Goes on behind a hit, so overlapping places are lost', 'Compares whole lines with the word, not their heads', 'Hits some line of the block and counts only downwards from it'], near: ['every-place: java, cpp'] },
  ],
  random(r, n) {
    const big = n > 20, length = n ?? r.int(1, 8)
    const piece = r.word(r.int(1, big ? 40 : 4), big ? 'abc' : 'ab')
    let text = ''
    while (text.length < length) text += r.chance(0.7) ? piece : r.word(r.int(1, 3), 'abn')
    text = text.slice(0, length)
    const words = new Set([big ? text.slice(0, 20) : r.word(1, 'abn')])
    for (let k = 0; k < (big ? length / 40 : r.int(0, 3)); k++) {
      const start = r.int(0, length - 1)
      words.add(r.chance(0.7) ? text.slice(start, start + r.int(1, big ? 20 : 4)) : r.word(r.int(1, big ? 9 : 3), 'abn'))
    }
    return withOrder(text, [...words].slice(0, 1000))
  },
  worst(n) {
    const words = range(0, Math.max(1, Math.floor(n / 50))).map((k) => 'a'.repeat(17) + String.fromCharCode(97 + Math.floor(k / 676), 97 + (Math.floor(k / 26) % 26), 97 + (k % 26)))
    return { text: 'a'.repeat(n), order: range(0, n).reverse(), words }
  },

  approaches: [
    {
      id: 'every-place',
      name: 'Try every word at every place',
      time: 'O(q · n · m)', space: 'O(1)',
      growth: false,
      cost: 'For q words of up to m letters: each word is tried at up to n places, and one try reads up to m letters. The counts themselves are not counted as space.',
      idea: 'Leave the sorted list aside. Lay the word on place 0 of the text and compare letter by letter, then on place 1, and so on. Each time all letters agree, count one more. Then take the next word.',
      right: 'A word stands in the text exactly where all its letters agree with the text from some place on. Every place is tried, also those that overlap, so none is missed and none is counted twice.',
      use: 'For a few words. For 1,000 words in 50,000 letters it already takes 50 million tries, and each new word costs a walk over the whole text.',
      views: { text: { type: 'row', label: 'the strip' }, under: { type: 'row', label: 'the word, laid below it', index: false }, counts: { type: 'map', label: 'words and counts' } },
      *steps({ text, words }) {
        const n = text.length, counts = []
        yield { at: 'begin', say: 'Wanted is how often each word stands in the strip. Lay it below every place and compare.', vars: {}, text: { cells: text }, under: { cells: words[0].length <= n ? words[0] : '' }, counts: board(words, counts) }
        for (const [q, word] of words.entries()) {
          const m = word.length, hits = placesOf(text, word)
          let count = 0
          if (!q) {
            for (let i = 0; i + m <= n; i++) {
              let k = 0
              while (k < m && text[i + k] === word[k]) k++
              if (k === m) count++
              yield { at: k === m ? ['compare', 'hit'] : 'compare', say: `Place ${i}: ${k === m ? `all letters agree. That makes ${count}.` : `${k ? `${k} ${k === 1 ? 'letter agrees' : 'letters agree'}, then ` : ''}${text[i + k]} is not ${word[k]}.`}`, vars: { i, count }, text: { cells: text, tone: { good: range(i, i + k), bad: k < m ? [i + k] : [] } }, under: { cells: word, shift: i, tone: { good: range(0, k), bad: k < m ? [k] : [] } }, counts: board(words, counts, q) }
            }
          } else if (m <= n) {
            count = hits.length
            const rest = n - m + 1
            yield { at: 'compare', say: `${quote(word)} is tried at ${rest === 1 ? 'the only place where it has room' : `all ${rest} places as well`}: ${count ? `it fits at ${hits.join(', ')}.` : 'it fits nowhere.'}`, vars: { count }, text: { cells: text, tone: { good: hits.flatMap((i) => range(i, i + m)), bad: [] } }, under: { cells: word, shift: hits[0] ?? 0, tone: { [count ? 'good' : 'bad']: range(0, m) } }, counts: board(words, counts, q) }
          }
          counts.push(count)
          yield { at: 'note', say: m > n ? `${quote(word)} is longer than the strip, so it has no place at all: 0.` : `${quote(word)} stands there ${count ? times(count) : 'not once: 0'}.`.replace('there not once', 'nowhere'), vars: { count }, text: { cells: text, tone: {} }, under: { cells: [], shift: 0, tone: {} }, counts: board(words, counts, q) }
        }
        yield { at: 'end', say: `All words are done: ${counts.join(', ')}. Every word went over the whole strip again.`, vars: {}, text: { cells: text }, under: { cells: [] }, counts: board(words, counts) }
        return counts
      },
      code: {
        python: `
def count_words(text, order, words):
    n = len(text)
    counts = []                                           #@ begin
    for word in words:
        count = 0
        for i in range(n - len(word) + 1):
            k = 0
            while k < len(word) and text[i + k] == word[k]:   #@ compare
                k += 1
            if k == len(word):
                count += 1                                #@ hit
        counts.append(count)                              #@ note
    return counts                                         #@ end
`,
        js: `
function countWords(text, order, words) {
  const n = text.length;
  const counts = [];                                      //@ begin
  for (const word of words) {
    const m = word.length;
    let count = 0;
    for (let i = 0; i + m <= n; i++) {
      let k = 0;
      while (k < m && text[i + k] === word[k]) k++;       //@ compare
      if (k === m) {
        count++;                                          //@ hit
      }
    }
    counts.push(count);                                   //@ note
  }
  return counts;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] countWords(String text, int[] order, String[] words) {
    int n = text.length();
    int[] counts = new int[words.length];                 //@ begin
    for (int q = 0; q < words.length; q++) {
      String word = words[q];
      int m = word.length(), count = 0;
      for (int i = 0; i + m <= n; i++) {
        int k = 0;
        while (k < m && text.charAt(i + k) == word.charAt(k)) k++;   //@ compare
        if (k == m) {
          count++;                                        //@ hit
        }
      }
      counts[q] = count;                                  //@ note
    }
    return counts;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> countWords(const string& text, const vector<int>& order,
                       const vector<string>& words) {
  int n = text.size();
  vector<int> counts;                                     //@ begin
  for (const string& word : words) {
    int m = word.size(), count = 0;
    for (int i = 0; i + m <= n; i++) {
      int k = 0;
      while (k < m && text[i + k] == word[k]) k++;        //@ compare
      if (k == m) {
        count++;                                          //@ hit
      }
    }
    counts.push_back(count);                              //@ note
  }
  return counts;                                          //@ end
}
`,
      },
    },
    {
      id: 'two-borders',
      name: 'Find the two borders of its block',
      time: 'O(q · m · log n)', space: 'O(m)',
      growth: false,
      cost: 'For q words of up to m letters: each look halves the lines that are left, so a border takes about log n looks. One look compares at most m letters.',
      idea: [
        'Every place where the word stands is the start of an ending, and this ending has the word at its front. So count the lines of the sorted list that begin with the word.',
        'Say the word has 4 letters. Cut every line behind its fourth letter. What is left, the heads, is still in dictionary order, and equal things in a sorted list stand together. So all lines that begin with the word form one block without a gap.',
        'A block is known by its two borders. Look for the first head that is not smaller than the word, and for the first head that is larger. Both are found by halving: look at the middle line, and one half of the lines drops out.',
        'How many lines stand above each border? The difference of the two numbers is the count. No line of the block has to be visited for it.',
      ],
      right: 'If two lines are in dictionary order, their first m letters are too, because a difference further back only decides when these letters are equal. So the heads are sorted: first all that are smaller than the word, then all that are equal, then all that are larger. Halving finds where one kind changes into the next. Exactly the equal ones belong to places of the word.',
      use: 'When one text gets many questions. Sorting the endings costs time once, and after that even a text of a billion letters needs only 30 looks for a border.',
      views: { lines: { type: 'grid', label: 'sorted endings, by starting place' }, counts: { type: 'map', label: 'words and counts' } },
      *steps({ text, order, words }) {
        const n = text.length, counts = []
        const show = (word, options) => picture(text, order, { cut: word.length, ...options })
        const first = words[0], own = range(0, n).filter((k) => text.startsWith(first, order[k]))
        const starts = own.map((k) => order[k]).sort((a, b) => a - b)
        yield { at: [], say: own.length ? `Where ${quote(first)} stands, an ending begins with it. Here ${own.length === 1 ? `that is the ending from ${starts[0]}` : `these are the endings from ${starts.join(', ').replace(/, (\d+)$/, ' and $1')}`}. So count such lines, not places.` : `If ${quote(first)} stood somewhere, an ending would begin with it. So count the lines that do.`, vars: {}, lines: picture(text, order, { tone: { pair: front(text, order, own, first.length) } }), counts: board(words, counts, 0) }
        for (const [q, word] of words.entries()) {
          const m = word.length, head = (k) => text.slice(order[k], order[k] + m), block = range(0, n).filter((k) => head(k) === word)
          yield { at: 'begin', say: `${quote(word)} has ${m === 1 ? 'one letter, so cut each line behind its first' : `${m} letters, so cut each line behind ${m}`}. The heads that are left are still in order${block.length > 1 ? ', and equal ones stand together' : ''}.`, vars: { low: 0, high: n }, lines: show(word, { tone: { pair: front(text, order, block, m) } }), counts: board(words, counts, q) }
          const borders = []
          for (const behind of [false, true]) {
            let low = 0, high = n, looks = 0
            while (low < high) {
              const middle = (low + high) >> 1, x = head(middle), up = !(x < word || (behind && x === word)), rows = range(0, n).filter((k) => k < low || k >= high)
              if (up) high = middle
              else low = middle + 1
              looks++
              if (q) continue
              const say = x === word ? (behind ? 'itself. The block goes on at least to here, so its end is further down.' : 'itself. So the block begins here or further up.') : x < word ? 'which is smaller. So the block begins further down.' : `which is larger. So the block ${behind ? 'is over' : 'begins'} here or further up.`
              yield { at: ['cut', up ? 'upper' : 'lower'], say: `${behind ? 'Where is the block over' : 'Where does the block begin'}? The middle line has ${quote(x)}${x === word ? '' : ','} ${say}`, vars: { low, high }, lines: show(word, { out: rows, tone: { now: front(text, order, [middle], m) } }), counts: board(words, counts, q) }
            }
            borders.push(low)
            const above = `${low === 1 ? 'One line stands' : low ? `${low} lines stand` : 'No line stands'}`
            if (!q) yield { at: 'border', say: behind ? `Again nothing is left to halve. ${above} above the end of the block.` : `Nothing is left to halve. ${above} above the block. Now look for its end.`, vars: { low, high }, lines: show(word, { tone: { kept: front(text, order, range(0, low), m) } }), counts: board(words, counts, q) }
          }
          const [top, bottom] = borders
          counts.push(bottom - top)
          const tone = { good: front(text, order, range(top, bottom), m) }
          const where = top === n ? 'behind the last line' : top ? `between the endings from place ${order[top - 1]} and place ${order[top]}` : 'above the first line'
          const say = bottom > top
            ? `${quote(word)}: ${q ? 'two borders again. ' : ''}${bottom} ${bottom === 1 ? 'line' : 'lines'} down to the end of the block, ${top || 'none'} above it: ${bottom} − ${top} = ${bottom - top}.`
            : `${quote(word)} would stand ${where}, and there is no such line. Both borders have ${linesOf(top)} above them: ${top} − ${top} = 0.`
          yield { at: 'count', say, vars: {}, lines: show(word, { tone }), counts: board(words, counts, q) }
        }
        const most = Math.ceil(Math.log2(n + 1))
        yield { at: 'end', say: `Done: ${counts.join(', ')}. Halving ${n} ${n === 1 ? 'line' : 'lines'} takes at most ${most} ${most === 1 ? 'look' : 'looks'} for a border, and 50,000 lines take only 16.`, vars: {}, lines: picture(text, order), counts: board(words, counts) }
        return counts
      },
      code: {
        python: `
def count_words(text, order, words):
    def border(word, behind):
        low, high = 0, len(order)                         #@ begin
        while low < high:
            middle = (low + high) // 2
            start = order[middle]
            head = text[start:start + len(word)]          #@ cut
            if head < word or (behind and head == word):
                low = middle + 1                          #@ lower
            else:
                high = middle                             #@ upper
        return low                                        #@ border

    counts = []
    for word in words:
        counts.append(border(word, True) - border(word, False))   #@ count
    return counts                                         #@ end
`,
        js: `
function countWords(text, order, words) {
  function border(word, behind) {
    let low = 0, high = order.length;                     //@ begin
    while (low < high) {
      const middle = (low + high) >> 1;
      const start = order[middle];
      const head = text.slice(start, start + word.length);   //@ cut
      if (head < word || (behind && head === word)) {
        low = middle + 1;                                 //@ lower
      } else {
        high = middle;                                    //@ upper
      }
    }
    return low;                                           //@ border
  }

  const counts = [];
  for (const word of words) {
    counts.push(border(word, true) - border(word, false));   //@ count
  }
  return counts;                                          //@ end
}
`,
        java: `
class Solution {
  static int border(String text, int[] order, String word, boolean behind) {
    int low = 0, high = order.length;                     //@ begin
    while (low < high) {
      int middle = (low + high) / 2, start = order[middle];
      int stop = Math.min(text.length(), start + word.length());
      String head = text.substring(start, stop);          //@ cut
      int side = head.compareTo(word);
      if (side < 0 || (behind && side == 0)) {
        low = middle + 1;                                 //@ lower
      } else {
        high = middle;                                    //@ upper
      }
    }
    return low;                                           //@ border
  }

  static int[] countWords(String text, int[] order, String[] words) {
    int[] counts = new int[words.length];
    for (int q = 0; q < words.length; q++) {
      int above = border(text, order, words[q], false);
      counts[q] = border(text, order, words[q], true) - above;   //@ count
    }
    return counts;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int border(const string& text, const vector<int>& order,
           const string& word, bool behind) {
  int low = 0, high = order.size();                       //@ begin
  while (low < high) {
    int middle = (low + high) / 2;
    string head = text.substr(order[middle], word.size());   //@ cut
    if (head < word || (behind && head == word)) {
      low = middle + 1;                                   //@ lower
    } else {
      high = middle;                                      //@ upper
    }
  }
  return low;                                             //@ border
}

vector<int> countWords(const string& text, const vector<int>& order,
                       const vector<string>& words) {
  vector<int> counts;
  for (const string& word : words) {
    int above = border(text, order, word, false);
    counts.push_back(border(text, order, word, true) - above);   //@ count
  }
  return counts;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on behind a hit, so overlapping places are lost',
      js: `
function countWords(text, order, words) {
  return words.map((word) => text.split(word).length - 1);
}
`,
    },
    {
      name: 'Compares whole lines with the word, not their heads',
      js: `
function countWords(text, order, words) {
  const above = (test) => {
    let low = 0, high = order.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (test(text.slice(order[middle]))) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  return words.map((word) => above((line) => line <= word) - above((line) => line < word));
}
`,
    },
    {
      name: 'Hits some line of the block and counts only downwards from it',
      js: `
function countWords(text, order, words) {
  return words.map((word) => {
    let low = 0, high = order.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1, head = text.slice(order[middle], order[middle] + word.length);
      if (head === word) {
        let count = 0;
        while (middle + count < order.length && text.startsWith(word, order[middle + count])) count++;
        return count;
      }
      if (head < word) low = middle + 1;
      else high = middle - 1;
    }
    return 0;
  });
}
`,
    },
    {
      name: 'Takes a line that is over too early for a hit',
      js: `
function countWords(text, order, words) {
  const n = text.length;
  return words.map((word) => {
    let count = 0;
    for (const start of order) {
      let k = 0;
      while (k < word.length && start + k < n && text[start + k] === word[k]) k++;
      if (k === word.length || start + k === n) count++;
    }
    return count;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing places that overlap', text: 'In “alfalfa” the second “alfa” begins on the last letter of the first one. Whoever goes on reading behind a hit, or splits the text at the word, finds only one of them.', wrong: 'Goes on behind a hit, so overlapping places are lost', shows: withOrder('alfalfa', ['alfa']) },
    { title: 'Comparing the whole line', text: 'The line “alfalfa” is larger than the word “alfa”, but it begins with it and belongs to the block. For the lower border compare only as many letters as the word has.', wrong: 'Compares whole lines with the word, not their heads', shows: withOrder('alfalfa', ['al']) },
    { title: 'Stopping at the first hit', text: 'Halving can land anywhere inside of the block. There may be more lines above, so an equal head is no reason to stop. Go on halving until the border itself is found.', wrong: 'Hits some line of the block and counts only downwards from it', shows: withOrder('eeeee', ['ee']) },
    { title: 'Forgetting that a line can be short', text: 'The line “a” is over after one letter. It is no “alfa”, although no letter differs. A head that is shorter than the word and agrees with its beginning is smaller than the word, as in a dictionary.', wrong: 'Takes a line that is over too early for a hit', shows: withOrder('alfalfa', ['alfa']) },
    { title: 'Walking through the block to count it', text: 'From the first line of the block it is tempting to count downwards until a line no longer fits. In a text of 50,000 equal letters that is 50,000 lines for the word “a”. The second border costs 16 looks.' },
  ],
  questions: [
    { q: 'How do I get the places and not only the count?', a: 'They stand in `order`, from the upper border to the line above the lower one. They come in dictionary order of the endings, so sort them if you need them from left to right.' },
    { q: 'Where do the sorted endings come from?', a: 'From sorting all endings of the text once, for example by their first 1, 2, 4, 8 letters. That takes about n log² n steps, much more than one search. It pays off as soon as many words are asked for.' },
    { q: 'Why not walk over the text once for all words together?', a: 'That works too, with a tree of all the words, if they are known before the walk begins. The sorted endings are for the other case: the text is known, and the words come one after another later on.' },
    { q: 'Can it be done without comparing the word again at every look?', a: 'Yes. If the lines at both ends of the open part share 5 letters with the word, all lines between them do too, and comparing can begin at the sixth. With the common beginnings of neighbouring lines it takes about m + log n steps.' },
    { q: 'Does it matter how often the word occurs?', a: 'No. A word that stands there 40,000 times costs as many looks as one that is missing, because only the two borders are looked for.' },
  ],
  related: ['sort-all-endings-of-a-text', 'common-beginnings-of-sorted-endings', 'find-many-words-in-one-walk', 'how-often-does-a-word-occur'],
}
