const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

const passages = (n) => `${n} ${n === 1 ? 'passage' : 'passages'}`

export default {
  rank: 705,
  title: 'Stretches with a fixed smallest and largest value',
  also: ['count subarrays with fixed bounds', 'subarrays with given minimum and maximum', 'number of subarrays where min is a and max is b'],
  level: 'hard',
  sections: ['arrays'],
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Count the stretches of a list whose smallest value is exactly low and whose largest value is exactly high.',

  task: [
    'A flute teacher looks for passages to practise. The melody is a list `notes`, and a larger number is a higher note. A passage is any run of neighbouring notes, from a single one up to the whole melody.',
    'Return the number of passages whose lowest note is exactly `low` and whose highest note is exactly `high`. Passages at different places count separately, even if they sound the same. The answer can be larger than 32 bits hold.',
  ],
  call: {
    name: 'countPassages',
    takes: {
      notes: { type: 'int[]', label: 'Notes', min: 1, max: 100, least: 1, upTo: 100000, most: 10 },
      low: { type: 'int', label: 'Lowest note', min: 1, max: 100 },
      high: { type: 'int', label: 'Highest note', min: 1, max: 100 },
    },
    gives: 'long',
    valid: ({ low, high }) => (low > high ? 'Lowest note: it may not be above the highest one.' : undefined),
  },
  examples: [
    { in: { notes: [4, 2, 6, 3, 2, 8, 6, 5, 2], low: 2, high: 6 }, out: 8, why: 'Seven lie in front of the 8: from place 0 or 1 up to 2, 3 or 4, and from 2 up to 4. Behind the 8 only 6, 5, 2 has both. No passage may hold the 8 itself.' },
    { in: { notes: [5, 5, 3, 5], low: 5, high: 5 }, out: 4, why: 'Lowest and highest are the same, so only 5s are allowed: three single ones and the pair at the beginning.' },
    { in: { notes: [3, 9, 4, 7, 4], low: 3, high: 7 }, out: 0, why: 'Both notes occur, but the 9 always lies between them.' },
  ],
  limits: [
    { is: '1 to 100,000 notes', so: 'They have about 5 billion passages. You cannot look at each of them.' },
    { is: 'Notes from 1 to 100', so: 'The size of the notes plays no part. It only matters whether a note is `low`, `high`, in between or outside.' },
    { is: 'An answer of up to 5 billion', so: 'If `low` and `high` take turns, every passage of two notes or more counts. The sum needs 64 bits.', met: ({ notes, low, high }) => notes.length === 100000 && notes.every((x) => x >= low && x <= high) },
  ],
  hints: [
    'What does a note do that is lower than `low` or higher than `high`? Can a passage reach across it?',
    'Fix the last note of the passage. The passage grows to the left. From where on does it hold both the lowest and the highest note, and where must it stop?',
    'For each end you need only three places: where `low` was heard last, where `high` was heard last, and where the last forbidden note was.',
  ],
  asks: {
    views: { notes: { type: 'row', label: 'notes' } },
    *steps({ notes, low, high }) {
      const draw = (say, tone = {}, span = {}) => ({ say, vars: { low, high }, notes: { cells: notes, tone, span } })
      yield draw('A melody of nine notes. We want passages whose lowest note is 2 and whose highest is 6.')
      yield draw('The passage 2, 6 is one. It holds both, and nothing lower or higher.', { good: [1, 2] }, { passage: [1, 2] })
      yield draw('Notes in between are welcome. So 4, 2, 6, 3 counts as well.', { good: [1, 2], pair: [0, 3] }, { passage: [0, 3] })
      yield draw('In the passage 4, 2 there is no 6. Its highest note is 4, so it does not count.', { good: [1], bad: [0] }, { passage: [0, 1] })
      yield draw('The passage 2, 8, 6 has a 2 and a 6, but its highest note is the 8. It does not count either.', { good: [4, 6], bad: [5] }, { passage: [4, 6] })
      yield draw('Asked for is only the number of passages. Here there are 8.', { good: [1, 2, 4, 6, 8], bad: [5] })
    },
  },
  cases: [
    { name: 'One note, the right one', in: { notes: [3], low: 3, high: 3 } },
    { name: 'One note, two wanted', in: { notes: [3], low: 3, high: 4 } },
    { name: 'All notes the same', in: { notes: [7, 7, 7, 7, 7], low: 7, high: 7 } },
    { name: 'The highest never comes', in: { notes: [2, 3, 2, 4], low: 2, high: 5 } },
    { name: 'High before low', in: { notes: [9, 5, 5, 1], low: 1, high: 9 } },
    { name: 'A low note cuts it', in: { notes: [4, 8, 1, 8, 4], low: 4, high: 8 } },
    { name: 'Forbidden at both ends', in: { notes: [1, 3, 5, 3, 9], low: 3, high: 5 } },
    { name: 'Neighbouring values', in: { notes: [1, 2, 1, 2, 2, 1], low: 1, high: 2 } },
    { name: 'Everything is allowed', in: { notes: [50, 1, 100, 99], low: 1, high: 100 } },

    { name: 'One note is both', in: { notes: [1, 1, 1], low: 1, high: 1 } },
  ],
  large: [1000, 20000, 100000],
  random(r, n = r.int(1, 10)) {
    if (n > 10) return { notes: r.list(n, () => (r.chance(0.0005) ? r.pick([4, 97]) : r.int(5, 96))), low: 5, high: 96 }
    const low = r.int(1, 4), high = low + r.int(0, 3)
    return { notes: r.list(n, () => (r.chance(0.12) ? r.int(1, 9) : r.pick([low, high, r.int(low, high)]))), low, high }
  },
  worst: (n) => ({ notes: Array.from({ length: n }, (_, i) => (i % 2 ? 60 : 10)), low: 10, high: 60 }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Grow a passage from every beginning',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each of the n notes the passage grows to the right until a forbidden note comes. Without forbidden notes that makes n · n / 2 steps.',
      idea: [
        'Take each note as the beginning. Add the next notes one by one, and remember the lowest and the highest one of the passage.',
        'After each note compare: is the lowest one `low` and the highest one `high`? Then this passage counts. If a note is outside, stop, because every longer passage would hold it too.',
      ],
      right: 'Every passage has one beginning and one end, so it comes up exactly once. The ones that are left out behind a forbidden note could not count anyway.',
      use: 'For short melodies, or to check a faster solution.',
      views: { notes: { type: 'row', label: 'notes' }, fit: { type: 'row', label: 'fitting passages that begin here', index: false } },
      *steps({ notes, low, high }) {
        const n = notes.length, fit = Array(n).fill('')
        let count = 0
        for (let start = 0; start < n; start++) {
          let smallest = Infinity, largest = 0, end = start
          const ends = []
          for (; end < n && notes[end] >= low && notes[end] <= high; end++) {
            smallest = Math.min(smallest, notes[end])
            largest = Math.max(largest, notes[end])
            if (smallest === low && largest === high) ends.push(end)
          }
          count += ends.length
          fit[start] = ends.length
          const stop = end < n ? `Place ${end} has the forbidden ${notes[end]}` : 'The melody ends'
          const say = end === start ? `At place ${start} stands ${notes[start]}. It is outside ${low} to ${high}, so nothing may begin here.` : ends.length ? `Beginning at ${start}: with the end at ${listed(ends.length > 4 ? [...ends.slice(0, 3), '…'] : ends)} it holds both ${low === high ? `only ${low}s` : `${low} and ${high}`}. ${stop}. ${ends.length} more.`.replace('both only', 'only') : `Beginning at ${start}: ${stop[0].toLowerCase()}${stop.slice(1)} before both ${low} and ${high} have come. None.`
          yield { at: ends.length ? ['fits', 'grow'] : 'grow', say, vars: { start, count }, notes: { cells: notes, at: { start }, span: end > start ? { grows: [start, end - 1] } : {}, tone: { good: ends, bad: end < n ? [end] : [] } }, fit: { cells: [...fit], tone: { now: [start] } } }
        }
        yield { at: 'end', say: `Every beginning has had its turn. Together ${passages(count)}.`, vars: { count }, notes: { cells: notes }, fit: { cells: [...fit], tone: { good: range(0, n).filter((i) => fit[i]) } } }
        return count
      },
      code: {
        python: `
def count_passages(notes, low, high):
    count = 0
    for start in range(len(notes)):
        smallest, largest = high, low
        for end in range(start, len(notes)):
            if not low <= notes[end] <= high:    #@ grow
                break
            smallest = min(smallest, notes[end])
            largest = max(largest, notes[end])
            if smallest == low and largest == high:
                count += 1                       #@ fits
    return count                                 #@ end
`,
        js: `
function countPassages(notes, low, high) {
  let count = 0;
  for (let start = 0; start < notes.length; start++) {
    let smallest = high, largest = low;
    for (let end = start; end < notes.length; end++) {
      const note = notes[end];
      if (note < low || note > high) break;                //@ grow
      if (note < smallest) smallest = note;
      if (note > largest) largest = note;
      if (smallest === low && largest === high) count++;   //@ fits
    }
  }
  return count;                                            //@ end
}
`,
        java: `
class Solution {
  static long countPassages(int[] notes, int low, int high) {
    long count = 0;
    for (int start = 0; start < notes.length; start++) {
      int smallest = high, largest = low;
      for (int end = start; end < notes.length; end++) {
        int note = notes[end];
        if (note < low || note > high) break;              //@ grow
        smallest = Math.min(smallest, note);
        largest = Math.max(largest, note);
        if (smallest == low && largest == high) count++;   //@ fits
      }
    }
    return count;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countPassages(const vector<int>& notes, int low, int high) {
  long long count = 0;
  int n = notes.size();
  for (int start = 0; start < n; start++) {
    int smallest = high, largest = low;
    for (int end = start; end < n; end++) {
      int note = notes[end];
      if (note < low || note > high) break;                //@ grow
      smallest = min(smallest, note);
      largest = max(largest, note);
      if (smallest == low && largest == high) count++;     //@ fits
    }
  }
  return count;                                            //@ end
}
`,
      },
    },
    {
      id: 'take-away-and-add-back',
      name: 'Count too many and take the wrong ones away',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each note changes four counters and one sum. That is a fixed number of steps for each of the n notes.',
      idea: [
        'Passages in which every note is allowed are easy to count. For each end there are as many of them as allowed notes stand in a row up to here. But some of them have no `low`, and some have no `high`.',
        'These are easy to count too. Passages without a `low` are those in which every note is above it, up to `high`. So a second counter counts such notes in a row, and a third one the notes from `low` up to below `high`.',
        'Take both numbers away. Passages with neither of the two were taken away twice, so a fourth counter adds them back once.',
      ],
      right: 'Look at one passage with allowed notes only. If it has both notes, it is in the first counter only and counts 1. If one is missing, it counts 1 − 1 = 0. If both are missing, it counts 1 − 1 − 1 + 1 = 0. So exactly the right ones are left.',
      use: 'When a condition says “this has to occur”. The opposite, “this does not occur”, is often much easier to count.',
      views: { notes: { type: 'grid', label: 'passages that end at each note' } },
      *steps({ notes, low, high }) {
        const n = notes.length, rows = range(0, 5).map(() => Array(n).fill(''))
        const left = ['allowed', 'no low', 'no high', 'neither', 'both']
        const ways = [[low, high], [low + 1, high], [low, high - 1], [low + 1, high - 1]], run = [0, 0, 0, 0]
        let count = 0
        for (let end = 0; end < n; end++) {
          const note = notes[end]
          ways.forEach(([a, b], k) => { run[k] = note >= a && note <= b ? run[k] + 1 : 0; rows[k][end] = run[k] })
          const [all, noLow, noHigh, neither] = run, more = all - noLow - noHigh + neither
          count += more
          rows[4][end] = more
          const say = all === 0 ? `${note} is outside ${low} to ${high}. No passage with allowed notes ends here, so all counters go back to 0.` : `${passages(all)} ${all === 1 ? 'ends' : 'end'} at this ${note}. No low in ${noLow} of them, no high in ${noHigh}, neither in ${neither}: ${all} − ${noLow} − ${noHigh} + ${neither} = ${more}.`
          yield { at: ['all', 'sum'], say, vars: { count }, notes: { rows: rows.map((row) => [...row]), top: notes, left, tone: { now: [[0, end]], bad: [[1, end], [2, end]], pair: [[3, end]], good: [[4, end]] } } }
        }
        yield { at: 'end', say: `The last row holds what is left for each end. Together that is ${passages(count)}.`, vars: { count }, notes: { rows: rows.map((row) => [...row]), top: notes, left, tone: { good: range(0, n).filter((i) => rows[4][i]).map((i) => [4, i]) } } }
        return count
      },
      code: {
        python: `
def count_passages(notes, low, high):
    count = allowed = no_low = no_high = neither = 0
    for note in notes:
        allowed = allowed + 1 if low <= note <= high else 0   #@ all
        no_low = no_low + 1 if low < note <= high else 0
        no_high = no_high + 1 if low <= note < high else 0
        neither = neither + 1 if low < note < high else 0
        count += allowed - no_low - no_high + neither   #@ sum
    return count                                 #@ end
`,
        js: `
function countPassages(notes, low, high) {
  let count = 0, allowed = 0, noLow = 0, noHigh = 0, neither = 0;
  for (const note of notes) {
    allowed = note >= low && note <= high ? allowed + 1 : 0;   //@ all
    noLow = note > low && note <= high ? noLow + 1 : 0;
    noHigh = note >= low && note < high ? noHigh + 1 : 0;
    neither = note > low && note < high ? neither + 1 : 0;
    count += allowed - noLow - noHigh + neither;           //@ sum
  }
  return count;                                            //@ end
}
`,
        java: `
class Solution {
  static long countPassages(int[] notes, int low, int high) {
    long count = 0;
    int allowed = 0, noLow = 0, noHigh = 0, neither = 0;
    for (int note : notes) {
      allowed = note >= low && note <= high ? allowed + 1 : 0;   //@ all
      noLow = note > low && note <= high ? noLow + 1 : 0;
      noHigh = note >= low && note < high ? noHigh + 1 : 0;
      neither = note > low && note < high ? neither + 1 : 0;
      count += allowed - noLow - noHigh + neither;         //@ sum
    }
    return count;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countPassages(const vector<int>& notes, int low, int high) {
  long long count = 0;
  int allowed = 0, noLow = 0, noHigh = 0, neither = 0;
  for (int note : notes) {
    allowed = note >= low && note <= high ? allowed + 1 : 0;   //@ all
    noLow = note > low && note <= high ? noLow + 1 : 0;
    noHigh = note >= low && note < high ? noHigh + 1 : 0;
    neither = note > low && note < high ? neither + 1 : 0;
    count += allowed - noLow - noHigh + neither;           //@ sum
  }
  return count;                                            //@ end
}
`,
      },
    },
    {
      id: 'three-last-places',
      name: 'Remember three last places',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each note there are three comparisons and one subtraction. Only three places are kept, however long the melody is.',
      idea: [
        'Fix the end of the passage and ask where it may begin. It has to begin behind the last forbidden note, `wrong`. And it has to reach back at least to the last `low` and to the last `high`, so it begins at the one of the two that lies further left, or before it.',
        'All places from behind `wrong` up to there are good beginnings, and no others. Their number is a single subtraction. If the forbidden note came later than `low` or `high`, the number would be negative, and that means 0.',
        'Then go on to the next note. Only one of the three places can have changed, or two if `low` and `high` are the same.',
      ],
      right: 'A passage counts exactly if it has no forbidden note, at least one `low` and at least one `high`. With a fixed end the first says “begin behind `wrong`”, the other two say “begin no later than the last `low` and the last `high`”. Together that is one run of places, and each of them gives one passage.',
      use: 'The usual choice. It also works when the notes come in one by one and cannot be kept.',
      views: { notes: { type: 'row', label: 'notes' }, fresh: { type: 'row', label: 'passages that end here', index: false } },
      *steps({ notes, low, high }) {
        const n = notes.length, fresh = Array(n).fill('')
        let lastLow = -1, lastHigh = -1, wrong = -1, count = 0
        for (let end = 0; end < n; end++) {
          const note = notes[end], out = note < low || note > high
          if (out) wrong = end
          if (note === low) lastLow = end
          if (note === high) lastHigh = end
          const from = Math.min(lastLow, lastHigh), more = Math.max(0, from - wrong)
          count += more
          fresh[end] = more
          const news = out ? `${note} is forbidden.` : note === low && note === high ? `${note} is the note we want.` : note === low ? `${note} is the lowest note, last heard here.` : note === high ? `${note} is the highest note, last heard here.` : `${note} lies in between.`
          const say = out ? `${news} No passage may hold it, so none ends here. From now on all begin behind place ${end}.`
            : more ? `${news} A passage up to here may begin ${more === 1 ? `only at ${from}` : `from ${wrong + 1} to ${from}`}: ${more} more.`
              : `${news} ${wrong > from && from >= 0 ? `The last ${lastLow < lastHigh ? low : high} lies in front of the forbidden ${notes[wrong]}` : `There ${lastLow < 0 && lastHigh < 0 ? `was no ${low} and no ${high}` : `was no ${lastLow < 0 ? low : high}`} yet`}, so nothing ends here.`
          const tone = { pair: lastLow > wrong ? [lastLow] : [], kept: lastHigh > wrong && lastHigh !== lastLow ? [lastHigh] : [], bad: wrong >= 0 ? [wrong] : [], gone: range(0, wrong) }
          yield { at: out ? ['wrong', 'add'] : note === low ? ['low', 'add'] : note === high ? ['high', 'add'] : 'add', say, vars: { wrong, lastLow, lastHigh, count }, notes: { cells: notes, at: { end }, span: more ? { begin: [wrong + 1, from] } : {}, tone }, fresh: { cells: [...fresh], tone: { [more ? 'good' : 'now']: [end] } } }
        }
        yield { at: 'end', say: `Each passage was counted at its last note. Together ${passages(count)}.`, vars: { count }, notes: { cells: notes }, fresh: { cells: [...fresh], tone: { good: range(0, n).filter((i) => fresh[i]) } } }
        return count
      },
      code: {
        python: `
def count_passages(notes, low, high):
    last_low = last_high = wrong = -1
    count = 0
    for end, note in enumerate(notes):
        if note < low or note > high:
            wrong = end                          #@ wrong
        if note == low:
            last_low = end                       #@ low
        if note == high:
            last_high = end                      #@ high
        count += max(0, min(last_low, last_high) - wrong)   #@ add
    return count                                 #@ end
`,
        js: `
function countPassages(notes, low, high) {
  let lastLow = -1, lastHigh = -1, wrong = -1, count = 0;
  for (let end = 0; end < notes.length; end++) {
    const note = notes[end];
    if (note < low || note > high) wrong = end;            //@ wrong
    if (note === low) lastLow = end;                       //@ low
    if (note === high) lastHigh = end;                     //@ high
    const from = Math.min(lastLow, lastHigh);
    count += Math.max(0, from - wrong);                    //@ add
  }
  return count;                                            //@ end
}
`,
        java: `
class Solution {
  static long countPassages(int[] notes, int low, int high) {
    int lastLow = -1, lastHigh = -1, wrong = -1;
    long count = 0;
    for (int end = 0; end < notes.length; end++) {
      int note = notes[end];
      if (note < low || note > high) wrong = end;          //@ wrong
      if (note == low) lastLow = end;                      //@ low
      if (note == high) lastHigh = end;                    //@ high
      int from = Math.min(lastLow, lastHigh);
      count += Math.max(0, from - wrong);                  //@ add
    }
    return count;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countPassages(const vector<int>& notes, int low, int high) {
  int lastLow = -1, lastHigh = -1, wrong = -1;
  long long count = 0;
  for (int end = 0; end < (int)notes.size(); end++) {
    int note = notes[end];
    if (note < low || note > high) wrong = end;            //@ wrong
    if (note == low) lastLow = end;                        //@ low
    if (note == high) lastHigh = end;                      //@ high
    int from = min(lastLow, lastHigh);
    count += max(0, from - wrong);                         //@ add
  }
  return count;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not mind notes outside the two limits',
      js: `
function countPassages(notes, low, high) {
  let lastLow = -1, lastHigh = -1, count = 0;
  for (let end = 0; end < notes.length; end++) {
    if (notes[end] === low) lastLow = end;
    if (notes[end] === high) lastHigh = end;
    count += Math.min(lastLow, lastHigh) + 1;
  }
  return count;
}
`,
    },
    {
      name: 'Counts one passage for each end that works',
      js: `
function countPassages(notes, low, high) {
  let lastLow = -1, lastHigh = -1, wrong = -1, count = 0;
  for (let end = 0; end < notes.length; end++) {
    if (notes[end] < low || notes[end] > high) wrong = end;
    if (notes[end] === low) lastLow = end;
    if (notes[end] === high) lastHigh = end;
    if (Math.min(lastLow, lastHigh) > wrong) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes every passage with allowed notes',
      js: `
function countPassages(notes, low, high) {
  let run = 0, count = 0;
  for (const note of notes) {
    run = note >= low && note <= high ? run + 1 : 0;
    count += run;
  }
  return count;
}
`,
    },
    {
      name: 'Adds negative numbers too',
      js: `
function countPassages(notes, low, high) {
  let lastLow = -1, lastHigh = -1, wrong = -1, count = 0;
  for (let end = 0; end < notes.length; end++) {
    if (notes[end] < low || notes[end] > high) wrong = end;
    if (notes[end] === low) lastLow = end;
    if (notes[end] === high) lastHigh = end;
    count += Math.min(lastLow, lastHigh) - wrong;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only looking for the two notes', text: 'A passage with a `low` and a `high` may still hold a note outside. Then its lowest or highest note is another one. Such a note cuts the melody in two.', wrong: 'Does not mind notes outside the two limits', shows: { notes: [2, 9, 6], low: 2, high: 6 } },
    { title: 'Adding 1 instead of all beginnings', text: 'For one end there are often several beginnings. Everything between the last forbidden note and the further one of the two counts.', wrong: 'Counts one passage for each end that works', shows: { notes: [3, 2, 6], low: 2, high: 6 } },
    { title: 'Forgetting that both have to occur', text: 'Allowed notes alone are not enough. In 3, 4 nothing is outside 2 to 6, but the lowest note is 3.', wrong: 'Takes every passage with allowed notes', shows: { notes: [3, 4], low: 2, high: 6 } },
    { title: 'Leaving out the comparison with 0', text: 'Right after a forbidden note the last `low` and the last `high` lie in front of it. The subtraction then gives a negative number, and it would take away passages counted earlier.', wrong: 'Adds negative numbers too', shows: { notes: [2, 6, 9], low: 2, high: 6 } },
    { title: 'Writing else in front of the third question', text: 'If `low` and `high` are the same, one note is both at once. With `else if` only one of the two places moves on, and the answer stays 0.' },
  ],
  questions: [
    { q: 'Why does an ordinary window with two ends not work here?', a: 'A longer passage may get a missing note, and it may also get a forbidden one. So “fits” is neither kept nor lost for good when the window grows. The three places separate the two: one of them stops the passage, the other two let it begin.' },
    { q: 'Do I have to begin anew behind a forbidden note?', a: 'No. The old places of `low` and `high` may stay. As long as one of them lies in front of `wrong`, the difference is negative and counts as 0.' },
    { q: 'What if there are two forbidden notes in a row?', a: 'Only the last one matters. A passage that begins behind it does not hold the earlier ones either.' },
    { q: 'What if only the lowest note is given and the highest does not matter?', a: 'Then two places are enough: the last `low` and the last note below it. Add their distance for each end, as long as it is above 0.' },
    { q: 'And if I want the passages themselves?', a: 'There can be billions, so writing them all down takes that long. But for each end you know the first and the last beginning, and these two numbers describe all of them.' },
  ],
  related: ['stretches-with-all-three-letters', 'longest-stretch-with-bounded-spread', 'count-stretches-with-exactly-k-kinds'],
}
