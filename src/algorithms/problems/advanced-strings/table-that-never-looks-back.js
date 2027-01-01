const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The name of a row: its number and the sounds that fit then
const rowNames = (signal) => range(0, signal.length + 1).map((k) => `${k} ${signal.slice(0, k)}`.trim())
const emptyTable = (signal, sounds) => range(0, signal.length + 1).map(() => Array(sounds.length).fill(''))
const wholeRow = (k, sounds) => range(0, sounds.length).map((c) => [k, c])

export default {
  rank: 766,
  title: 'A table that never looks back',
  known: ['string matching automaton', 'finite automaton'],
  also: ['KMP automaton', 'DFA for pattern matching', 'transition table of a pattern', 'next state table'],
  level: 'medium',
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'A toy dog waits for its signal and keeps only one number in its head. Which table tells it the next number after each sound?',

  task: [
    'A toy dog sits up as soon as the last sounds it has heard are its signal, for example clap, whistle, clap, whistle, knock: `cwcwk`. It cannot remember sounds. In its head there is only one number: how many sounds of the signal fit at the moment. That is the longest beginning of the signal with which the sounds heard so far end.',
    'You get the `signal` and all `sounds` the dog can hear. Write its table. Row k is for the number k, and for each sound it says which number comes next. There is a row for every number from 0 up to the whole signal, because the dog goes on listening after it has sat up. The entries of a row stand in the order of `sounds`.',
  ],
  call: {
    name: 'nextNumbers',
    takes: {
      signal: { type: 'string', label: 'Signal', least: 1, upTo: 2000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      sounds: { type: 'string', label: 'Sounds', least: 1, upTo: 26, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int[][]',
    valid({ signal, sounds }) {
      if (new Set(sounds).size < sounds.length) return 'Sounds: each letter may stand there only once.'
      const odd = [...signal].find((x) => !sounds.includes(x))
      if (odd) return `Signal: ${odd} is not among the sounds.`
    },
  },
  examples: [
    { in: { signal: 'cwcwk', sounds: 'cwk' }, out: [[1, 0, 0], [1, 2, 0], [3, 0, 0], [1, 4, 0], [3, 0, 5], [1, 0, 0]], why: 'In row 4 the dog has heard “cwcw”. With k the signal is complete: 5. With c the last three sounds are “cwc”, a beginning of the signal again: 3.' },
    { in: { signal: 'cck', sounds: 'ckw' }, out: [[1, 0, 0], [2, 0, 0], [2, 3, 0], [1, 0, 0]], why: 'After two claps a third one comes, although a knock is wanted. The last two sounds are still two claps, so the number stays 2.' },
    { in: { signal: 'wcw', sounds: 'wc' }, out: [[1, 0], [1, 2], [3, 0], [1, 2]], why: 'The signal ends with the whistle it begins with. So after the whole signal a clap leads to 2, not to 0.' },
  ],
  limits: [
    { is: '1 to 2,000 sounds in the signal', so: 'With 26 different sounds the table has 52,026 entries. Trying every length for each of them can take billions of looks.' },
    { is: '1 to 26 different sounds', so: 'Every sound of the signal is one of them.' },
  ],
  hints: [
    'The dog has heard `cwcw`, and now c comes. Which ends of `cwcwc` are at the same time beginnings of the signal? The longest one counts.',
    'A second dog came into the room one sound late, so it has heard `wcw`. Which number does it have? And what happens to both dogs when a sound comes that the first one does not want?',
    'After a wrong sound both have the same number. So most entries of a row are known already. Which row do you copy, and which single entry is different?',
  ],
  asks: {
    views: { heard: { type: 'row', label: 'sounds the dog has heard', index: false }, table: { type: 'grid', label: 'the table: number, sounds that fit, next' } },
    *steps({ signal, sounds }) {
      const rows = emptyTable(signal, sounds), out = [[1, 0, 0], [1, 2, 0], [3, 0, 0], [1, 4, 0], [3, 0, 5], [1, 0, 0]]
      const draw = (say, cells, heard, tone, fill = []) => { for (const [r, c] of fill) rows[r][c] = out[r][c]; return { say, heard: { cells, tone: heard }, table: { rows: rows.map((r) => [...r]), top: [...sounds], left: rowNames(signal), tone } } }
      yield draw('The signal is clap, whistle, clap, whistle, knock. As soon as it is complete, the dog sits up.', 'cwcwk', { good: range(0, 5) }, {})
      yield draw('In its head there is only a number. After c and w it is 2, because two sounds of the signal fit.', 'cw', { good: [0, 1] }, { now: wholeRow(2, sounds) })
      yield draw('If a c comes now, three sounds fit. So the entry for c in row 2 is 3.', 'cwc', { good: [0, 1, 2] }, { good: [[2, 0]] }, [[2, 0]])
      yield draw('In row 4 a c is a wrong sound. But the last three, “cwc”, are a beginning of the signal again. The entry is 3, not 0.', 'cwcwc', { gone: [0, 1], good: [2, 3, 4] }, { good: [[4, 0]] }, [[4, 0]])
      yield draw('A second w in row 4: no end of these sounds is a beginning of the signal. Here it is really 0.', 'cwcww', { bad: range(0, 5) }, { bad: [[4, 1]] }, [[4, 1]])
      yield draw('Asked for is the whole table: a row for each number from 0 to 5, an entry for each sound.', '', {}, { good: rows.flatMap((_, r) => wholeRow(r, sounds)) }, rows.flatMap((_, r) => wholeRow(r, sounds)))
      yield draw('With it the dog looks up one entry for each sound: 1, 2, 3, 4, then 3 again, 4, 5. There it sits up.', 'cwcwcwk', { good: range(2, 7) }, { good: [[0, 0], [1, 1], [2, 0], [3, 1], [4, 0], [4, 2]] })
    },
  },
  hidden: [
    { name: 'One sound, nothing else', in: { signal: 'c', sounds: 'c' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One sound among others', in: { signal: 'w', sounds: 'cwk' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The same sound again and again', in: { signal: 'cccc', sounds: 'cw' }, breaks: 'Code that begins from nothing after the whole signal.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Begins from nothing after the whole signal'] },
    { name: 'All sounds different', in: { signal: 'cwk', sounds: 'kwc' }, breaks: 'Code that copies the row directly above.', catches: ['Goes back to 0 after a wrong sound', 'Copies the row directly above'] },
    { name: 'Two beginnings inside each other', in: { signal: 'ccwcck', sounds: 'ckw' }, breaks: 'Code that counts only the new sound itself after a wrong one.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Copies the row directly above'] },
    { name: 'Falling back over two rows', in: { signal: 'cwcwwk', sounds: 'cwk' }, breaks: 'Code that goes back to 0 after a wrong sound.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Copies the row directly above'] },
    { name: 'The signal is one piece twice', in: { signal: 'cwkcwk', sounds: 'cwk' }, breaks: 'Code that begins from nothing after the whole signal, or that copies the row directly above.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Begins from nothing after the whole signal', 'Copies the row directly above'] },
    { name: 'A sound the signal does not have', in: { signal: 'kkw', sounds: 'ckwb' }, breaks: 'Code that counts only the new sound itself after a wrong one, or that goes back to 0 after a wrong sound.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Copies the row directly above'] },
    { name: 'All 26 sounds', in: { signal: 'zebrazoo', sounds: 'abcdefghijklmnopqrstuvwxyz' }, breaks: 'Code that copies the row directly above, or that counts only the new sound itself after a wrong one.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Copies the row directly above'] },
    { name: 'A long signal', in: { signal: 'wcwwcwcwwcwwc', sounds: 'cw' }, breaks: 'Code that begins from nothing after the whole signal, or that goes back to 0 after a wrong sound.', catches: ['Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Begins from nothing after the whole signal', 'Copies the row directly above'] },
    { name: 'Random, size 2,000', size: 2000, make: 'random', breaks: 'Ways that are right but too slow. “Try every length for each entry” runs out of time here in some languages.', catches: ['try-every-length: python, java', 'Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Begins from nothing after the whole signal', 'Copies the row directly above'], near: ['try-every-length: js'] },
    { name: 'Hardest, size 2,000', size: 2000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every length for each entry” runs out of time here in some languages.', catches: ['try-every-length: js', 'Goes back to 0 after a wrong sound', 'Counts only the new sound itself after a wrong one', 'Begins from nothing after the whole signal'] },
  ],
  random(r, n = r.int(1, 6)) {
    const all = [...'abcdefghijklmnopqrstuvwxyz'], sounds = n > 6 ? r.shuffle(all).slice(0, r.pick([2, 3, 26])) : r.shuffle(['c', 'w', 'k', 'b']).slice(0, r.int(1, 4)), used = sounds.slice(0, r.int(1, 3)).join('')
    const piece = r.word(r.int(1, n > 6 ? 30 : 3), used)
    let signal = ''
    while (signal.length < n) signal += r.chance(0.85) ? piece : r.word(1, used)
    return { signal: signal.slice(0, n), sounds: sounds.join('') }
  },
  worst: (n) => ({ signal: 'a'.repeat(n), sounds: 'ab' }),

  approaches: [
    {
      id: 'try-every-length',
      name: 'Try every length for each entry',
      time: 'O(a · n³)', space: 'O(a · n)',
      growth: false, // the comparing inside endsWith is not counted
      cost: 'n is the length of the signal, a the number of different sounds. The table has (n + 1) · a entries. For each one up to n lengths are tried, and each try compares up to n sounds.',
      idea: [
        'In row k the last k sounds were the first k of the signal, so they are known. Write them down and put the new sound behind them.',
        'Now look for the longest beginning of the signal that stands at the end of this row. Begin with the longest one that has room and get shorter by one each time. A beginning without any sound always fits, so the search ends at 0 at the latest.',
      ],
      right: 'It follows the meaning of the number word by word. The lengths are tried from long to short, so the first one that fits is the longest. What was heard before the last k sounds does not matter: a longer fit would have made the number larger than k already.',
      use: 'For a short signal, and to check a table that was made in a quicker way.',
      views: { heard: { type: 'row', label: 'heard, with the new sound at the end', index: false }, table: { type: 'grid', label: 'the table: number, sounds that fit, next' } },
      *steps({ signal, sounds }) {
        const n = signal.length, rows = emptyTable(signal, sounds), table = []
        const draw = (tone = {}) => ({ rows: rows.map((r) => [...r]), top: [...sounds], left: rowNames(signal), tone })
        yield { at: 'begin', say: 'Wanted is for each number and each sound the next number. In row k the last k sounds were the first k of the signal.', vars: {}, heard: { cells: signal }, table: draw() }
        for (let k = 0; k <= n; k++) {
          const row = []
          for (const [c, sound] of [...sounds].entries()) {
            const heard = signal.slice(0, k) + sound
            let fit = Math.min(k + 1, n)
            while (!heard.endsWith(signal.slice(0, fit))) fit--
            row.push(fit)
            rows[k][c] = fit
            const say = fit > k ? `Row ${k} and ${sound}: “${heard}” is itself a beginning of the signal. Write ${fit}.`
              : fit ? `Row ${k} and ${sound}: the longest end of “${heard}” that is also a beginning of the signal is “${signal.slice(0, fit)}”. Write ${fit}.`
                : `Row ${k} and ${sound}: no end of “${heard}” is a beginning of the signal. Write 0.`
            yield { at: ['try', 'write'], say, vars: { k, fit }, heard: { cells: heard, tone: fit ? { gone: range(0, k + 1 - fit), good: range(k + 1 - fit, k + 1) } : { bad: range(0, k + 1) } }, table: draw(fit ? { good: [[k, c]] } : { now: [[k, c]] }) }
          }
          table.push(row)
        }
        yield { at: 'end', say: 'Every entry is there. Many ends were compared again and again, although they had been looked at in the rows above.', vars: {}, heard: { cells: signal, tone: {} }, table: draw({ good: rows.flatMap((_, r) => wholeRow(r, sounds)) }) }
        return table
      },
      code: {
        python: `
def next_numbers(signal, sounds):
    n = len(signal)
    table = []                                             #@ begin
    for k in range(n + 1):
        row = []
        for sound in sounds:
            heard = signal[:k] + sound
            fit = min(k + 1, n)
            while not heard.endswith(signal[:fit]):        #@ try
                fit -= 1
            row.append(fit)                                #@ write
        table.append(row)
    return table                                           #@ end
`,
        js: `
function nextNumbers(signal, sounds) {
  const n = signal.length;
  const table = [];                                        //@ begin
  for (let k = 0; k <= n; k++) {
    const row = [];
    for (const sound of sounds) {
      const heard = signal.slice(0, k) + sound;
      let fit = Math.min(k + 1, n);
      while (!heard.endsWith(signal.slice(0, fit))) {      //@ try
        fit--;
      }
      row.push(fit);                                       //@ write
    }
    table.push(row);
  }
  return table;                                            //@ end
}
`,
        java: `
class Solution {
  static int[][] nextNumbers(String signal, String sounds) {
    int n = signal.length(), a = sounds.length();
    int[][] table = new int[n + 1][a];                     //@ begin
    for (int k = 0; k <= n; k++) {
      for (int c = 0; c < a; c++) {
        String heard = signal.substring(0, k) + sounds.charAt(c);
        int fit = Math.min(k + 1, n);
        while (!heard.endsWith(signal.substring(0, fit))) {   //@ try
          fit--;
        }
        table[k][c] = fit;                                 //@ write
      }
    }
    return table;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nextNumbers(const string& signal, const string& sounds) {
  int n = signal.size(), a = sounds.size();
  vector<vector<int>> table(n + 1, vector<int>(a, 0));     //@ begin
  for (int k = 0; k <= n; k++) {
    for (int c = 0; c < a; c++) {
      string heard = signal.substr(0, k) + sounds[c];
      int fit = min(k + 1, n);
      while (heard.compare(k + 1 - fit, fit, signal, 0, fit) != 0) {   //@ try
        fit--;
      }
      table[k][c] = fit;                                   //@ write
    }
  }
  return table;                                            //@ end
}
`,
      },
    },
    {
      id: 'copy-a-row',
      name: 'Copy the row of a dog that came late',
      time: 'O(a · n)', space: 'O(a · n)',
      growth: false,
      cost: 'n is the length of the signal, a the number of different sounds. Each row is one copy of a entries, one change and one look for the late dog. The space is the answer itself.',
      idea: [
        'Think of a second dog that came into the room one sound late. When the first dog has heard c, w, c, w and has the number 4, the late one has heard w, c, w and has 2.',
        'If the next sound is the one the first dog wants, its number goes up by one. Any other sound ends its long try. What can still fit begins later, and all of that the late dog has heard as well. So after a wrong sound both have the same number.',
        'That makes a whole row in one go: copy the row of the late dog, then change the one entry for the wanted sound. And which number does the late dog have after this sound? Its own row says it, and this row is finished.',
      ],
      right: [
        'After a wrong sound the first dog cannot keep all its k sounds. So whatever fits now begins behind the first one, and the late dog has heard every sound of it. It has heard nothing else either, so its number is not larger. Both are the same. After the wanted sound k + 1 is right, and nothing longer has room.',
        'The late dog has always heard one sound less, so its number is below k. Rows are written from the smallest number up, so the row to copy is ready each time.',
      ],
      use: 'When the text is very long or comes as a stream, and each letter may cost only one look. The table is made once, and the reading never goes back.',
      views: { heard: { type: 'row', label: 'heard so far, and what the late dog has', index: false }, table: { type: 'grid', label: 'the table: number, sounds that fit, next' } },
      *steps({ signal, sounds }) {
        const n = signal.length, rows = emptyTable(signal, sounds)
        const draw = (tone = {}) => ({ rows: rows.map((r) => [...r]), top: [...sounds], left: rowNames(signal), tone })
        const place = (x) => sounds.indexOf(x)
        rows[0] = [...sounds].map((x) => (x === signal[0] ? 1 : 0))
        yield { at: 'first', say: `Wanted is the next number for each number and each sound. In row 0 nothing fits yet: ${signal[0]}, the first sound of the signal, leads to 1${sounds.length > 1 ? ', all others to 0' : ''}.`, vars: {}, heard: { cells: [''], tone: {} }, table: draw({ good: [[0, place(signal[0])]] }) }
        let late = 0
        for (let k = 1; k <= n; k++) {
          const heard = signal.slice(0, k), from = late, tone = { gone: [0], pair: range(k - late, k) }
          if (k === 1) yield { at: [], say: `Row 1: ${heard} was heard. Think of a second dog that came into the room one sound late. It has missed this ${heard}, so its number is 0.`, vars: { k, late }, heard: { cells: heard, tone }, table: draw({ now: wholeRow(1, sounds) }) }
          rows[k] = [...rows[late]]
          const other = `The late dog heard “${heard.slice(1)}” and has ${late}.`
          yield { at: 'copy', say: k === n ? `Row ${k}, the whole signal. ${k > 1 ? `${other} ` : ''}No sound is wanted any more, so all sounds count as wrong ones: copy row ${late} and change nothing.`
            : k === 1 ? 'A wrong sound ends the try of the first dog. What can still fit begins later, and the late dog hears all of that too. So both get the same number: copy row 0.'
              : `Row ${k}: “${heard}” was heard. ${other} After a wrong sound both have the same number, so copy row ${late}.`, vars: { k, late }, heard: { cells: heard, tone }, table: draw({ pair: [...wholeRow(late, sounds), ...wholeRow(k, sounds)] }) }
          if (k === n) break
          const c = place(signal[k])
          rows[k][c] = k + 1
          yield { at: 'change', say: `One entry is different: ${signal[k]} is the sound that the first dog wants now. It leads to ${k + 1}.`, vars: { k, late }, heard: { cells: heard, tone }, table: draw({ pair: wholeRow(k, sounds), good: [[k, c]] }) }
          late = rows[late][c]
          yield { at: 'late', say: `${k === 1 ? `Row 2 is for “${signal.slice(0, 2)}”, so now ${signal[k]} has come for both dogs.` : `Then ${signal[k]} comes for both dogs.`} The late dog looks into its row ${from}: with ${signal[k]} it ${late === from ? `stays at ${late}` : `gets to ${late}`}.`, vars: { k, late }, heard: { cells: signal.slice(0, k + 1), tone: { gone: [0], pair: range(k + 1 - late, k + 1) } }, table: draw({ now: [[from, c]] }) }
        }
        yield { at: 'end', say: 'The table is ready. From now on each sound costs one look: the row is the number, the column is the sound. Nothing heard before is needed.', vars: {}, heard: { cells: signal, tone: {} }, table: draw({ good: rows.flatMap((_, r) => wholeRow(r, sounds)) }) }
        return rows
      },
      code: {
        python: `
def next_numbers(signal, sounds):
    n = len(signal)
    table = [[0] * len(sounds)]
    table[0][sounds.index(signal[0])] = 1                  #@ first
    late = 0
    for k in range(1, n + 1):
        row = table[late][:]                               #@ copy
        if k < n:
            wanted = sounds.index(signal[k])
            row[wanted] = k + 1                            #@ change
            late = table[late][wanted]                     #@ late
        table.append(row)
    return table                                           #@ end
`,
        js: `
function nextNumbers(signal, sounds) {
  const n = signal.length;
  const table = [new Array(sounds.length).fill(0)];
  table[0][sounds.indexOf(signal[0])] = 1;                 //@ first
  let late = 0;
  for (let k = 1; k <= n; k++) {
    const row = [...table[late]];                          //@ copy
    if (k < n) {
      const wanted = sounds.indexOf(signal[k]);
      row[wanted] = k + 1;                                 //@ change
      late = table[late][wanted];                          //@ late
    }
    table.push(row);
  }
  return table;                                            //@ end
}
`,
        java: `
class Solution {
  static int[][] nextNumbers(String signal, String sounds) {
    int n = signal.length();
    int[][] table = new int[n + 1][];
    table[0] = new int[sounds.length()];
    table[0][sounds.indexOf(signal.charAt(0))] = 1;        //@ first
    int late = 0;
    for (int k = 1; k <= n; k++) {
      int[] row = table[late].clone();                     //@ copy
      if (k < n) {
        int wanted = sounds.indexOf(signal.charAt(k));
        row[wanted] = k + 1;                               //@ change
        late = table[late][wanted];                        //@ late
      }
      table[k] = row;
    }
    return table;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nextNumbers(const string& signal, const string& sounds) {
  int n = signal.size();
  vector<vector<int>> table;
  table.push_back(vector<int>(sounds.size(), 0));
  table[0][sounds.find(signal[0])] = 1;                    //@ first
  int late = 0;
  for (int k = 1; k <= n; k++) {
    vector<int> row = table[late];                         //@ copy
    if (k < n) {
      int wanted = sounds.find(signal[k]);
      row[wanted] = k + 1;                                 //@ change
      late = table[late][wanted];                          //@ late
    }
    table.push_back(row);
  }
  return table;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes back to 0 after a wrong sound',
      js: `
function nextNumbers(signal, sounds) {
  const table = [...signal].map((wanted, k) => [...sounds].map((sound) => (sound === wanted ? k + 1 : 0)));
  table.push([...table[0]]);
  return table;
}
`,
    },
    {
      name: 'Counts only the new sound itself after a wrong one',
      js: `
function nextNumbers(signal, sounds) {
  return [...signal, ''].map((wanted, k) => [...sounds].map((sound) => (sound === wanted ? k + 1 : sound === signal[0] ? 1 : 0)));
}
`,
    },
    {
      name: 'Begins from nothing after the whole signal',
      js: `
function nextNumbers(signal, sounds) {
  const table = [[...sounds].map((sound) => (sound === signal[0] ? 1 : 0))];
  let late = 0;
  for (let k = 1; k < signal.length; k++) {
    const row = [...table[late]], wanted = sounds.indexOf(signal[k]);
    row[wanted] = k + 1;
    late = table[late][wanted];
    table.push(row);
  }
  table.push([...table[0]]);
  return table;
}
`,
    },
    {
      name: 'Copies the row directly above',
      js: `
function nextNumbers(signal, sounds) {
  const table = [[...sounds].map((sound) => (sound === signal[0] ? 1 : 0))];
  for (let k = 1; k <= signal.length; k++) {
    const row = [...table[k - 1]];
    if (k < signal.length) row[sounds.indexOf(signal[k])] = k + 1;
    table.push(row);
  }
  return table;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting everything after a wrong sound', text: 'The dog has heard “cwcw” and wants a knock, but a clap comes. The long try is over, yet the last three sounds “cwc” are the beginning of a new one. With 0 the dog misses a signal that is already half there.', wrong: 'Goes back to 0 after a wrong sound', shows: { signal: 'cwcwk', sounds: 'cwk' } },
    { title: 'Looking only at the new sound', text: 'A wrong sound that begins the signal gives at least 1. But together with the sounds before it, it can give more. After “cc” a third clap leads to 2, because the last two sounds are both claps.', wrong: 'Counts only the new sound itself after a wrong one', shows: { signal: 'cck', sounds: 'ck' } },
    { title: 'Treating the last row like row 0', text: 'After the whole signal the dog goes on listening, and its last sounds can be the beginning of the next signal. In “wcw” the last whistle counts as the first one of a new try.', wrong: 'Begins from nothing after the whole signal', shows: { signal: 'wcw', sounds: 'wc' } },
    { title: 'Copying the wrong row', text: 'The row above belongs to a dog that has heard one sound less at the end. The late dog misses one at the beginning. In “cwk” that makes a difference in row 2: the row above says that w leads to 2, but after “cww” nothing fits.', wrong: 'Copies the row directly above', shows: { signal: 'cwk', sounds: 'cwk' } },
  ],
  questions: [
    { q: 'How do I search a text with this table?', a: 'Begin with the number 0. For each letter of the text go to the row of your number, read the entry for the letter, and take it as the new number. Whenever it is the length of the word, a copy of the word ends here. That is one look per letter, also where letters are wrong.' },
    { q: 'What is the difference to the search of Knuth, Morris and Pratt?', a: 'That search keeps only one value for each row: the number of the late dog, usually called the border. After a wrong letter it goes back from border to border while the text waits, sometimes many times for one letter. Here all of that has been done before, and it costs room for a entries in each row.' },
    { q: 'Why is this called an automaton?', a: 'It is the name for a machine that is always in one of a few states, and the next state depends only on the state and on what comes in. Here the states are the numbers from 0 to n. A ticket machine and a traffic light can be described in the same way.' },
    { q: 'What if there are thousands of different letters?', a: 'Then store only the entries that are not 0. In each row one entry is for the wanted letter. Of all the others in the whole table at most n are not 0, however many letters there are.' },
    { q: 'Can one table listen for several words?', a: 'Yes. The rows then belong to the beginnings of all words together, and these form a tree of letters. The late dog leads from each node to a shorter beginning in the same tree. This is the method of Aho and Corasick.' },
  ],
  related: ['longest-border-of-every-beginning', 'spot-a-word-in-a-stream', 'find-many-words-in-one-walk', 'how-many-texts-avoid-a-word'],
}
