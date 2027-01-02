const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const quoted = (s) => `“${s}”`
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const waysFor = (sign, word) => {
  const row = [1, ...Array(word.length).fill(0)]
  for (const x of sign) for (let k = word.length; k; k--) if (word[k - 1] === x) row[k] += row[k - 1]
  return row[word.length]
}
// The places of the letters that stay lit, for every way
const allWays = (sign, word, i = 0, j = 0) => (j === word.length ? [[]] : upTo(sign.length).filter((k) => k >= i && sign[k] === word[j]).flatMap((k) => allWays(sign, word, k + 1, j + 1).map((way) => [k, ...way])))

export default {
  rank: 349,
  title: 'How often is a word hidden in a text',
  also: ['distinct subsequences', 'count the subsequences equal to a word'],
  level: 'hard',
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Take letters away from a text until a certain word is left. In how many different ways can that be done?',

  task: [
    'Above a café hangs a neon sign. Each of its letters can be switched off on its own. In the evening only some of them should be lit, so that they spell `word` from left to right. The dark letters in between do not matter.',
    'Return in how many ways this is possible with the letters of `sign`. Two ways are different if a letter is lit in one of them and dark in the other, even if both spell the same word.',
  ],
  call: {
    name: 'waysToRead',
    takes: {
      sign: { type: 'string', label: 'Sign', least: 1, upTo: 1000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'Word', least: 1, upTo: 900, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'long',
    valid: ({ sign, word }) => (waysFor(sign, word) > 9e15 ? 'The answer may be 9,000,000,000,000,000 at most. For this sign and word it is larger.' : undefined),
  },
  examples: [
    { in: { sign: 'cocoa', word: 'coa' }, out: 3, why: 'The first c with the first or the second o, or the second c with the second o. The a is lit every time.' },
    { in: { sign: 'lolly', word: 'lly' }, out: 3, why: 'There are three l, and two of them have to be lit. Any two will do.' },
    { in: { sign: 'lamp', word: 'pal' }, out: 0, why: 'All three letters are there, but from left to right they never spell “pal”.' },
  ],
  limits: [
    { is: 'The sign has 1 to 1,000 letters, the word 1 to 900', so: 'A table with a million entries is fine. The ways to switch 1,000 letters on or off are a number with 302 digits.' },
    { is: 'The answer is at most 9,000,000,000,000,000', so: 'That needs a `long` in Java and a `long long` in C++. An `int` ends at about two billion.', met: ({ sign, word }) => waysFor(sign, word) > 1e14 },
  ],
  hints: [
    'Look at the last letter of the sign. It is lit or it is dark. What is left to spell in each of the two cases?',
    'It can only be lit if it is the last letter of the word. Then the rest of the sign has to spell the word without its last letter.',
    'So all questions have the same form: how often is a beginning of the word hidden in a beginning of the sign? There are not many such pairs.',
  ],
  asks: {
    views: { sign: { type: 'row', label: 'sign' }, word: { type: 'row', label: 'word', index: false } },
    *steps({ sign, word }) {
      const draw = (say, lit, tone = 'good') => ({ say, sign: { cells: sign, tone: lit ? { [tone]: lit, gone: upTo(sign.length).filter((i) => !lit.includes(i)) } : {} }, word: { cells: word, tone: lit ? { [tone]: upTo(word.length) } : {} } })
      yield draw('Five letters on the sign, and only “coa” should be lit.')
      yield draw('c, o and the a: that is one way. The letters in between stay dark.', [0, 1, 4])
      yield draw('The other o lights up a different letter, so this is a second way, although it reads the same.', [0, 3, 4])
      yield draw('With the second c only the o behind it can follow. That is the third way.', [2, 3, 4])
      yield draw('Second c, first o: read from left to right this is “oca”. It does not count.', [1, 2, 4], 'bad')
      yield draw('There are no other ways. Return their number, 3.')
    },
  },
  hidden: [
    { name: 'One letter, the right one', in: { sign: 'a', word: 'a' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One letter, the wrong one', in: { sign: 'a', word: 'b' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Everything has to be lit', in: { sign: 'melon', word: 'melon' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The word is longer than the sign', in: { sign: 'bar', word: 'bars' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One letter many times', in: { sign: 'eeeeee', word: 'eee' }, breaks: 'Code that goes through the row from left to right.', catches: ['Multiplies how often each letter is on the sign', 'Goes through the row from left to right', 'Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'The last letter comes too early', in: { sign: 'opens', word: 'nop' }, breaks: 'Code that multiplies how often each letter is on the sign.', catches: ['Multiplies how often each letter is on the sign'] },
    { name: 'Doubles at both ends', in: { sign: 'baaggs', word: 'bags' }, breaks: 'Code that always lights a letter that fits.', catches: ['Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'The same letter at both ends', in: { sign: 'radar', word: 'rar' }, breaks: 'Code that counts only the letters at which a way can begin.', catches: ['Multiplies how often each letter is on the sign', 'Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'Two letters in turns', in: { sign: 'nananana', word: 'nan' }, breaks: 'Code that multiplies how often each letter is on the sign, or that always lights a letter that fits.', catches: ['Multiplies how often each letter is on the sign', 'Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'Everything twice', in: { sign: 'tteeaa', word: 'tea' }, breaks: 'Code that counts only the letters at which a way can begin, or that always lights a letter that fits.', catches: ['Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Lit or dark, letter by letter” runs out of time here.', catches: ['lit-or-dark-one-by-one', 'Multiplies how often each letter is on the sign', 'Goes through the row from left to right', 'Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Lit or dark, letter by letter” runs out of time here.', catches: ['lit-or-dark-one-by-one', 'Multiplies how often each letter is on the sign', 'Goes through the row from left to right', 'Always lights a letter that fits', 'Counts only the letters at which a way can begin'] },
  ],
  random: (r, n) => {
    if (n) {
      const size = Math.max(1, Math.floor(n * 0.9)), word = r.word(size, 'abcdefghij'), twice = new Set(upTo(30).map(() => r.int(0, size - 1)))
      return { sign: [...word].map((x, i) => (twice.has(i) ? x + x : x)).join('').slice(0, n), word }
    }
    const pool = r.pick(['ab', 'abc', 'abcd']), sign = r.word(r.int(2, 8), pool), size = r.int(1, 4)
    return { sign, word: r.chance(0.6) && sign.length > size ? r.shuffle(upTo(sign.length)).slice(0, size).sort((a, b) => a - b).map((i) => sign[i]).join('') : r.word(size, pool) }
  },
  worst: (n) => { const tail = upTo(Math.floor(n * 0.9) - 25).map((i) => 'bcdefg'[i % 6]).join(''), end = 'h'.repeat(Math.max(0, n - 50 - tail.length)); return { sign: 'a'.repeat(50) + tail + end, word: 'a'.repeat(25) + tail } },

  approaches: [
    {
      id: 'lit-or-dark-one-by-one',
      name: 'Lit or dark, letter by letter',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'n is the number of letters on the sign. A letter that fits doubles the questions. The answer itself is only counted up by ones, so 9 million billion ways would take years.',
      idea: [
        'Go along the sign from the left. A letter that is not the next one of the word has to be dark. If it is the next one, there are two possibilities: light it and go on with the rest of the word, or leave it dark and wait for the next one of its kind. Add both answers.',
        'If the word is complete, everything else stays dark, and that is one way. If fewer letters are left on the sign than are missing in the word, there is none.',
      ],
      right: 'In each way the first letter is either lit or dark, so no way is counted twice and none is forgotten. A lit letter must be the next one of the word, otherwise the sign would read wrong. After it the same question is left for a shorter sign.',
      use: 'To see the rule, or when the ways themselves are wanted. In the tree each level belongs to one letter of the sign. The same rest of the word on the same level is the same question.',
      views: { sign: { type: 'row', label: 'sign' }, calls: { type: 'tree', label: 'rest of the word in each call, ways below' } },
      *steps({ sign, word }) {
        const n = sign.length, m = word.length, nodes = [], first = new Map(), ROOM = 26
        const count = (i, j) => waysFor(sign.slice(i), word.slice(j))
        // Level by level, so that the picture is cut at the bottom if it gets too large
        const add = (i, j) => {
          const key = `${i},${j}`, open = j < m && n - i >= m - j
          nodes.push({ i, j, kids: [], open, twin: open ? first.get(key) : undefined })
          if (open && !first.has(key)) first.set(key, nodes.length - 1)
          return nodes.length - 1
        }
        add(0, 0)
        for (let k = 0; k < nodes.length; k++) {
          const { i, j, open, twin } = nodes[k]
          if (!open || twin !== undefined) continue
          if (nodes.length + 2 > ROOM) { nodes[k].cut = true; continue }
          if (sign[i] === word[j]) nodes[k].kids.push(add(i + 1, j + 1))
          nodes[k].kids.push(add(i + 1, j))
        }
        const cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}, done = [], again = []
        const draw = (at, say, i, tone = {}) => ({ at, say, vars: {}, sign: { cells: sign, tone: { gone: upTo(Math.min(i, n)), now: i < n ? [i] : [] } }, calls: { cells, kids, notes, tone: { kept: [...done], ...tone } } })
        const close = (id) => { notes[id] = count(nodes[id].i, nodes[id].j); done.push(id) }
        const total = (id) => `${nodes[id].kids.map((k) => notes[k]).join(' + ')} = ${notes[id]}`
        function* ask(id, parent) {
          const { i, j, open, twin, cut } = nodes[id], rest = word.slice(j), x = sign[i]
          cells[id] = rest || '✓'
          if (!open || twin !== undefined || cut) {
            close(id)
            const sum = parent !== undefined && nodes[parent].kids.length > 1 && nodes[parent].kids.at(-1) === id
            if (sum) close(parent)
            if (twin !== undefined) again.push(twin, id)
            const found = j === m ? 'The word is complete, all other letters stay dark: 1 way.' : !open ? `${quoted(rest)} is missing, but ${n - i ? `only ${n - i} ${n - i === 1 ? 'letter is' : 'letters are'} left` : 'the sign is at its end'}: 0 ways.`
              : twin !== undefined ? `${quoted(rest)} from this letter on was asked before, in the marked call. Everything below would come again: ${ways(notes[id])}.` : `${quoted(rest)} is missing. There is no room to draw the calls below, they find ${ways(notes[id])}.`
            yield draw(j === m ? 'done' : open ? 'on' : 'short', `${found}${sum ? ` Lit or dark together: ${total(parent)}.` : ''}`, i, { now: [id], good: sum ? [parent] : [], pair: twin !== undefined ? [twin] : [] })
            return
          }
          const two = kids[id].length > 1
          yield draw(two ? ['on', 'off'] : 'off', two ? `${quoted(rest)} is missing, and the next letter is ${x}. It fits. Light it, then ${rest.length > 1 ? `${quoted(rest.slice(1))} is missing` : 'nothing is missing'}. Later try it dark.` : `${quoted(rest)} is missing, and the next letter is ${x}. It does not fit, so it stays dark.`, i, { now: [id] })
          for (const k of kids[id]) yield* ask(k, id)
          if (!done.includes(id)) {
            close(id)
            if (two) yield draw('off', `Both answers for ${quoted(rest)} at place ${i} are there, lit and dark: ${total(id)}.`, i, { now: kids[id], good: [id] })
          }
        }
        yield* ask(0)
        const size = new Map(), all = (i, j) => { const key = `${i},${j}`; if (!size.has(key)) size.set(key, j === m || n - i < m - j ? 1 : 1 + (sign[i] === word[j] ? all(i + 1, j + 1) : 0) + all(i + 1, j)); return size.get(key) }
        yield draw('end', `${ways(notes[0])}. ${again.length ? `The code has no such shortcut and makes ${all(0, 0)} calls, but there are only ${size.size} different ones. Which letters were lit before does not matter for the rest.` : `That took ${all(0, 0)} ${all(0, 0) === 1 ? 'call' : 'calls'}.`}`, n, { good: [0], pair: [...new Set(again)] })
        return notes[0]
      },
      code: {
        python: `
def ways_to_read(sign, word):
    def ways(i, j):
        if j == len(word):
            return 1                                     #@ done
        if len(sign) - i < len(word) - j:
            return 0                                     #@ short
        lit = ways(i + 1, j + 1) if sign[i] == word[j] else 0   #@ on
        dark = ways(i + 1, j)                            #@ off
        return lit + dark

    return ways(0, 0)                                    #@ end
`,
        js: `
function waysToRead(sign, word) {
  function ways(i, j) {
    if (j === word.length) return 1;                     //@ done
    if (sign.length - i < word.length - j) return 0;     //@ short
    const lit = sign[i] === word[j] ? ways(i + 1, j + 1) : 0;   //@ on
    const dark = ways(i + 1, j);                         //@ off
    return lit + dark;
  }
  return ways(0, 0);                                     //@ end
}
`,
        java: `
class Solution {
  static long waysToRead(String sign, String word) {
    return ways(sign, word, 0, 0);                       //@ end
  }

  static long ways(String sign, String word, int i, int j) {
    if (j == word.length()) return 1;                    //@ done
    if (sign.length() - i < word.length() - j) return 0;   //@ short
    long lit = sign.charAt(i) == word.charAt(j) ? ways(sign, word, i + 1, j + 1) : 0;   //@ on
    long dark = ways(sign, word, i + 1, j);              //@ off
    return lit + dark;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long ways(const string& sign, const string& word, size_t i, size_t j) {
  if (j == word.size()) return 1;                        //@ done
  if (sign.size() - i < word.size() - j) return 0;       //@ short
  long long lit = sign[i] == word[j] ? ways(sign, word, i + 1, j + 1) : 0;   //@ on
  long long dark = ways(sign, word, i + 1, j);           //@ off
  return lit + dark;
}

long long waysToRead(const string& sign, const string& word) {
  return ways(sign, word, 0, 0);                         //@ end
}
`,
      },
    },
    {
      id: 'beginnings-of-word-and-sign',
      name: 'A table for beginnings of word and sign',
      time: 'O(n · m)', space: 'O(n · m)', growth: false,
      cost: 'n is the length of the sign and m that of the word. There is one entry for each pair of beginnings, and each is a sum of at most two finished ones.',
      idea: [
        'One entry says in how many ways a beginning of the word can be lit on a beginning of the sign. The rows belong to the word, the columns to the sign. The answer is the last entry, where both are complete.',
        'Look at the last letter of the beginning of the sign. Leave it dark, then everything is as it was one column further left. If it is also the last letter of the beginning of the word, it can be lit as well. Then the rest of both has to fit, and that is the entry diagonally above.',
        'For the empty word there is always one way, namely all letters dark. A word with letters cannot be lit on an empty sign.',
      ],
      right: 'Each way to light a beginning of the word falls into one of two groups, last letter dark or last letter lit. The groups have no way in common, so their numbers may be added. The entry straight above does not help: there a letter of the word is missing, and no letter of the sign was used for it.',
      use: 'The clear way to the answer. From the table you can also go back and list the ways one by one.',
      views: { table: { type: 'grid', label: 'ways to light a beginning of the word' } },
      *steps({ sign, word }) {
        const n = sign.length, m = word.length, table = upTo(m + 1).map((i) => upTo(n + 1).map((j) => (i ? (j ? '' : 0) : 1)))
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: table, left: ['–', ...word], top: ['–', ...sign], tone, arrows } })
        yield draw('begin', 'An entry says in how many ways the word up to this row can be lit on the sign up to this column.', {})
        yield draw('begin', 'First row: no letter should be lit. That is one way, all dark. First column: without a sign no letter can be lit, so 0.', {}, { good: upTo(n + 1).map((j) => [0, j]), gone: upTo(m).map((i) => [i + 1, 0]) })
        let told = false
        for (let i = 1; i <= m; i++) {
          const x = word[i - 1], part = quoted(word.slice(0, i)), many = m * n > 24
          if (many && i > 1) {
            const hits = upTo(n).filter((k) => sign[k] === x).map((k) => k + 1)
            for (let j = 1; j <= n; j++) table[i][j] = table[i][j - 1] + (sign[j - 1] === x ? table[i - 1][j - 1] : 0)
            yield draw(hits.length ? ['dark', 'lit'] : 'dark', hits.length ? `Row ${x}, ${part}: from the left each entry is taken over. At each ${x} of the sign the entry diagonally above is added.` : `Row ${x}: the sign has no ${x}, so the 0 is taken over all the way.`, { i }, { kept: upTo(n + 1).map((j) => [i, j]), good: hits.map((j) => [i, j]), pair: hits.map((j) => [i - 1, j - 1]) })
            continue
          }
          for (let j = 1; j <= n; j++) {
            const y = sign[j - 1], left = table[i][j - 1]
            if (y !== x) {
              let last = j
              while (last < n && sign[last] !== x) last++
              for (let k = j; k <= last; k++) table[i][k] = left
              const letters = [...sign.slice(j - 1, last)]
              yield draw('dark', `${letters.length > 1 ? `${spoken([...new Set(letters)])} are` : `${y} is`} not ${x}. ${told ? 'So' : `The last letter of ${part} cannot be lit here, so`} it stays ${ways(left)}, as further left.`, { i, j }, { now: upTo(letters.length).map((k) => [i, j + k]), pair: [[i, j - 1]] })
              told = true
              j = last
              continue
            }
            const more = table[i - 1][j - 1]
            table[i][j] = left + more
            yield draw('lit', `${y} fits. Dark: ${ways(left)} for ${part}, as before. Lit: the letters before it have to give ${i > 1 ? quoted(word.slice(0, i - 1)) : 'nothing'}, ${ways(more)}. ${left} + ${more} = ${left + more}.`, { i, j }, { good: [[i, j]], pair: [[i, j - 1], [i - 1, j - 1]] }, [[[i, j - 1], [i, j]], [[i - 1, j - 1], [i, j]]])
          }
        }
        const answer = table[m][n]
        yield draw('end', `The last entry stands for the whole word and the whole sign: ${ways(answer)}.`, {}, { good: [[m, n]] })
        if (answer && answer < 5) yield draw('end', `${answer > 1 ? `The ${answer} ways light` : 'The only way lights'} these places of the sign: ${spoken(allWays(sign, word).map((way) => way.join(' ')))}. ${answer > 1 ? 'The first of them' : 'It'} is coloured in the table.`, {}, { good: [[m, n]], pair: allWays(sign, word)[0].map((k, i) => [i + 1, k + 1]) })
        return answer
      },
      code: {
        python: `
def ways_to_read(sign, word):
    n, m = len(sign), len(word)
    table = [[1] * (n + 1)]                              #@ begin
    for i in range(1, m + 1):
        row = [0] * (n + 1)
        for j in range(1, n + 1):
            row[j] = row[j - 1]                          #@ dark
            if sign[j - 1] == word[i - 1]:
                row[j] += table[i - 1][j - 1]            #@ lit
        table.append(row)
    return table[m][n]                                   #@ end
`,
        js: `
function waysToRead(sign, word) {
  const n = sign.length, m = word.length;
  const table = [new Array(n + 1).fill(1)];              //@ begin
  for (let i = 1; i <= m; i++) {
    const row = new Array(n + 1).fill(0);
    for (let j = 1; j <= n; j++) {
      row[j] = row[j - 1];                               //@ dark
      if (sign[j - 1] === word[i - 1]) row[j] += table[i - 1][j - 1];   //@ lit
    }
    table.push(row);
  }
  return table[m][n];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long waysToRead(String sign, String word) {
    int n = sign.length(), m = word.length();
    long[][] table = new long[m + 1][n + 1];
    Arrays.fill(table[0], 1);                            //@ begin
    for (int i = 1; i <= m; i++) {
      for (int j = 1; j <= n; j++) {
        table[i][j] = table[i][j - 1];                   //@ dark
        if (sign.charAt(j - 1) == word.charAt(i - 1)) table[i][j] += table[i - 1][j - 1];   //@ lit
      }
    }
    return table[m][n];                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long waysToRead(const string& sign, const string& word) {
  int n = sign.size(), m = word.size();
  // unsigned, because entries that lead nowhere may run over
  vector<vector<unsigned long long>> table(m + 1, vector<unsigned long long>(n + 1, 0));
  table[0].assign(n + 1, 1);                             //@ begin
  for (int i = 1; i <= m; i++) {
    for (int j = 1; j <= n; j++) {
      table[i][j] = table[i][j - 1];                     //@ dark
      if (sign[j - 1] == word[i - 1]) table[i][j] += table[i - 1][j - 1];   //@ lit
    }
  }
  return table[m][n];                                    //@ end
}
`,
      },
    },
    {
      id: 'one-row-for-the-word',
      name: 'One row for the word, from the right',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n is the length of the sign and m that of the word. Each letter of the sign goes through the word once. Only one number for each beginning of the word is kept.',
      idea: [
        'Read the sign letter by letter and always know: in how many ways can each beginning of the word be lit with the letters so far? That is one row, with an entry for the empty word, for its first letter, for the first two, and so on.',
        'A new letter stays dark, then nothing changes. Or it is lit as a letter of the word that is equal to it. Then the ways for the beginning just before that letter are added.',
        'Go through the word from right to left. If it has the same letter twice, the entry on the left has to be the one from before the new letter.',
      ],
      right: 'It is the table read column by column, with each new column written over the old one. An entry needs itself, that is the letter dark, and its left neighbour from the old column, that is the letter lit. From right to left this neighbour has not been changed yet, so one letter of the sign is never lit twice.',
      use: 'When the text is long and the word is short. The text can even come in piece by piece, because no letter is looked at again.',
      views: { sign: { type: 'row', label: 'sign' }, row: { type: 'grid', label: 'ways to light the word up to this letter' } },
      *steps({ sign, word }) {
        const n = sign.length, m = word.length, row = [1, ...Array(m).fill(0)]
        const draw = (at, say, vars, i, tone = {}, arrows = []) => ({ at, say, vars, sign: { cells: sign, tone: { gone: upTo(i), now: i >= 0 && i < n ? [i] : [] } }, row: { rows: [row], top: ['–', ...word], left: ['ways'], tone, arrows } })
        yield draw('begin', 'An entry says in how many ways the word up to this letter can be lit with the letters of the sign seen so far. None seen yet: only the empty word, in one way.', {}, -1, { good: [[0, 0]] })
        for (const [i, x] of [...sign].entries()) {
          const hits = upTo(m + 1).filter((k) => k && word[k - 1] === x).reverse()
          if (!hits.length) yield draw('letter', `The word has no ${x}. It stays dark, and no entry changes.`, { x }, i, { kept: upTo(m + 1).map((k) => [0, k]) })
          for (const [h, k] of hits.entries()) {
            const had = row[k], more = row[k - 1]
            row[k] = had + more
            const which = hits.length > 1 ? (h ? `Then further left, for ${quoted(word.slice(0, k))}` : `First on the right, for ${quoted(word.slice(0, k))}`) : `Letter ${x}, for ${quoted(word.slice(0, k))}`
            yield draw('add', `${which}: ${had} with it dark. Lit it follows ${k > 1 ? quoted(word.slice(0, k - 1)) : 'the empty word'}, ${ways(more)}. ${had} + ${more} = ${had + more}.`, { x, k }, i, { good: [[0, k]], pair: [[0, k - 1]] }, [[[0, k - 1], [0, k]]])
          }
        }
        yield draw('end', `The sign is read. The last entry stands for the whole word: ${ways(row[m])}.`, {}, n, { good: [[0, m]] })
        return row[m]
      },
      code: {
        python: `
def ways_to_read(sign, word):
    ways = [1] + [0] * len(word)                 #@ begin
    for x in sign:                               #@ letter
        for k in range(len(word), 0, -1):
            if word[k - 1] == x:
                ways[k] += ways[k - 1]           #@ add
    return ways[len(word)]                       #@ end
`,
        js: `
function waysToRead(sign, word) {
  const ways = new Array(word.length + 1).fill(0);
  ways[0] = 1;                                   //@ begin
  for (const x of sign) {                        //@ letter
    for (let k = word.length; k > 0; k--) {
      if (word[k - 1] === x) ways[k] += ways[k - 1];   //@ add
    }
  }
  return ways[word.length];                      //@ end
}
`,
        java: `
class Solution {
  static long waysToRead(String sign, String word) {
    long[] ways = new long[word.length() + 1];
    ways[0] = 1;                                 //@ begin
    for (int i = 0; i < sign.length(); i++) {  //@ letter
      char x = sign.charAt(i);
      for (int k = word.length(); k > 0; k--) {
        if (word.charAt(k - 1) == x) ways[k] += ways[k - 1];   //@ add
      }
    }
    return ways[word.length()];                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long waysToRead(const string& sign, const string& word) {
  // unsigned, because entries that lead nowhere may run over
  vector<unsigned long long> ways(word.size() + 1, 0);
  ways[0] = 1;                                   //@ begin
  for (char x : sign) {                          //@ letter
    for (size_t k = word.size(); k > 0; k--) {
      if (word[k - 1] == x) ways[k] += ways[k - 1];   //@ add
    }
  }
  return ways[word.size()];                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies how often each letter is on the sign',
      js: `
function waysToRead(sign, word) {
  let ways = 1;
  for (const x of word) ways *= [...sign].filter((y) => y === x).length;
  return ways;
}
`,
    },
    {
      name: 'Goes through the row from left to right',
      js: `
function waysToRead(sign, word) {
  const ways = new Array(word.length + 1).fill(0);
  ways[0] = 1;
  for (const x of sign) {
    for (let k = 1; k <= word.length; k++) {
      if (word[k - 1] === x) ways[k] += ways[k - 1];
    }
  }
  return ways[word.length];
}
`,
    },
    {
      name: 'Always lights a letter that fits',
      js: `
function waysToRead(sign, word) {
  let ways = new Array(sign.length + 1).fill(1);
  for (const x of word) {
    const next = [0];
    for (let j = 1; j <= sign.length; j++) next.push(sign[j - 1] === x ? ways[j - 1] : next[j - 1]);
    ways = next;
  }
  return ways[sign.length];
}
`,
    },
    {
      name: 'Counts only the letters at which a way can begin',
      js: `
function waysToRead(sign, word) {
  let ways = 0;
  for (let start = 0; start < sign.length; start++) {
    if (sign[start] !== word[0]) continue;
    let k = 0;
    for (let i = start; i < sign.length; i++) if (sign[i] === word[k]) k++;
    if (k === word.length) ways++;
  }
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting letters without their order', text: 'Two c, two o and one a would give 2 · 2 · 1 = 4 ways. One of them lights an o that stands before the c. The order on the sign has to be part of the question.', wrong: 'Multiplies how often each letter is on the sign', shows: { sign: 'baba', word: 'ab' } },
    { title: 'Going through the row from the left', text: 'If the word has a double letter, one lamp then counts for both at once. The first `l` of the sign would already light “ll”.', wrong: 'Goes through the row from left to right', shows: { sign: 'be', word: 'bee' } },
    { title: 'Forgetting the ways with the letter dark', text: 'A letter that fits may still stay dark. The old number has to remain and the new one is added, it does not take its place.', wrong: 'Always lights a letter that fits', shows: { sign: 'aa', word: 'a' } },
    { title: 'One walk for each beginning', text: 'Walking along the sign from a certain letter, with a finger in the word, tells you whether a way begins there. But several ways can begin at the same letter and part later on.', wrong: 'Counts only the letters at which a way can begin', shows: { sign: 'abb', word: 'ab' } },
  ],
  questions: [
    { q: 'Why is there one way for the empty word and not none?', a: 'There is exactly one way to show nothing: switch everything off. This 1 is also what every other count is made of. With a 0 in the first row all sums would stay 0.' },
    { q: 'Why is the entry straight above never used?', a: 'It belongs to the same part of the sign and a word that is one letter shorter. To get the longer word, one more letter of the sign would have to be lit, and exactly this letter is not in that part.' },
    { q: 'What if the numbers get too large for a long?', a: 'Often a remainder is asked for then, for instance after division by 1,000,000,007. Take the remainder after every addition. That does not change the result, because only sums are formed.' },
    { q: 'What has this to do with the longest common subsequence?', a: 'The table looks the same, with a beginning of one text in each row and a beginning of the other in each column. There the larger neighbour is taken, here ways are added. The question for one entry decides how the neighbours are combined.' },
    { q: 'How would I print all the ways?', a: 'Go back from the last entry. If the letter fits, follow both the dark and the lit case, else only the dark one, and never step on an entry with 0. Each path to the first row is one way. The time depends on how many there are.' },
  ],
  related: ['longest-common-subsequence', 'fewest-edits-between-two-words', 'all-selections-of-a-list'],
}
