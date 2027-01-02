const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The log as a table, a line for each change. `tone` names lines
const table = (log, tone = {}) => (log.length ? { rows: log, top: ['slider', 'before'], left: log.map((_, j) => String(j)), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((j) => [[j, 0], [j, 1]])])) } : { rows: [[null, null]], top: ['slider', 'before'], tone: {} })

// The best way once more, with other ends for the loop: what people hand in who know the idea and miss a detail
const undo = (loop) => `
function slidersBefore(sliders, log, k) {
  const state = [...sliders];
  ${loop} {
    const [slider, before] = log[j];
    state[slider] = before;
  }
  return state;
}
`

export default {
  rank: 29003,
  title: 'Play a list of changes backwards',
  known: ['undo log'],
  also: ['rollback', 'restore an earlier state', 'reverse replay of changes', 'undo list'],
  level: 'easy',
  sections: ['arrays', 'stacks-and-queues'],
  parts: { 'offline-methods': 'small-steps-first' },
  tags: ['simulation', 'stack'],
  topics: ['arrays', 'stacks'],
  about: 'Somebody has played with the lighting desk, and only its log is left. How did the sliders stand before a certain change?',

  task: [
    'The lighting desk of a theatre has a row of sliders, and `sliders[i]` says where slider `i` stands now. The desk keeps a log. Each time a slider is moved it writes down `[slider, before]`: which one it was, and where it stood until then. The latest change is at the end of the log.',
    'Return how all sliders stood right before change `k`, counted from 0. So change `k` and everything after it must be undone.',
    'If `k` is the length of the log, nothing has to be undone.',
  ],
  call: {
    name: 'slidersBefore',
    takes: {
      sliders: { type: 'int[]', label: 'Sliders, as they stand now', min: 0, max: 100, least: 1, upTo: 100000, most: 7 },
      log: { type: 'int[][]', label: 'Log: slider, before', min: 0, max: 99999, least: 0, upTo: 100000, most: 7 },
      k: { type: 'int', label: 'Before change', min: 0, max: 100000, most: 7 },
    },
    gives: 'int[]',
    valid({ sliders, log, k }) {
      if (log.some((e) => e.length !== 2)) return 'Log: each entry has two numbers, the slider and where it stood before.'
      const far = log.find(([i]) => i >= sliders.length)
      if (far) return `Log: there is no slider ${far[0]}. The last one is ${sliders.length - 1}.`
      if (log.some(([, before]) => before > 100)) return 'Log: a slider goes from 0 to 100.'
      if (k > log.length) return `Before change: the log has only ${log.length} changes.`
    },
  },
  examples: [
    { in: { sliders: [30, 70, 0, 55, 20], log: [[1, 40], [3, 80], [1, 25], [4, 60], [3, 5]], k: 1 }, out: [30, 25, 0, 80, 60], why: 'Changes 4, 3, 2 and 1 are undone. Slider 3 goes back to 5 first and then to 80, where it stood before change 1. Change 0 stays, so slider 1 is at 25 and not at 40.' },
    { in: { sliders: [10, 90], log: [[1, 45]], k: 1 }, out: [10, 90], why: 'There is only change 0. Nothing came after it, so the sliders are left as they are.' },
  ],
  limits: [
    { is: '1 to 100,000 sliders, and up to as many changes', so: 'A search through the log for each slider takes up to 10 billion steps.' },
    { is: 'The log may be empty, then k is 0', so: 'The answer is the row of sliders as it stands.' },
  ],
  hints: [
    'The last change is the easiest to undo, because nothing came after it. What does the log tell you about it?',
    'Once the last change is undone, the one before it is the last. At which change do you stop?',
  ],
  asks: {
    views: { sliders: { type: 'row', label: 'sliders' }, log: { type: 'grid', look: 'table', label: 'log, the oldest change on top' } },
    *steps({ sliders, log, k }) {
      const state = [...sliders]
      const later = range(k, log.length), moved = [...new Set(later.map((j) => log[j][0]))]
      yield { say: `So the sliders stand now. The log has ${log.length} ${log.length === 1 ? 'change' : 'changes'}.`, sliders: { cells: [...state] }, log: table(log) }
      yield { say: later.length ? `Change ${k} and all after it must be undone: ${later.length} of ${log.length}.` : 'Nothing has to be undone.', sliders: { cells: [...state] }, log: table(log, { now: later, gone: range(0, k) }) }
      for (const j of [...later].reverse()) state[log[j][0]] = log[j][1]
      yield { say: `So they stood before change ${k}. ${moved.length ? 'The green ones had been moved since then.' : ''}`.trim(), sliders: { cells: [...state], tone: { good: moved } }, log: table(log, { gone: range(0, k) }) }
    },
  },
  hidden: [
    { name: 'An empty log', in: { sliders: [7], log: [], k: 0 }, breaks: 'Looking at the last entry without asking whether there is one. Nothing was moved, so the slider stays.' },
    { name: 'One slider, moved three times', in: { sliders: [90], log: [[0, 10], [0, 35], [0, 60]], k: 0 }, breaks: 'Undoing from the first change to the last. The slider ends at 60 then, where it stood only before the last change.', catches: ['Undoes them from the front'] },
    { name: 'Only the last change', in: { sliders: [5, 15, 25], log: [[0, 50], [2, 75]], k: 1 }, breaks: 'Stopping one change too early. Change k itself must be undone as well.', catches: ['Leaves change k as it is'] },
    { name: 'Nearly everything', in: { sliders: [1, 2, 3], log: [[2, 30], [1, 20], [0, 10]], k: 1 }, breaks: 'Taking k for the number of changes to undo. Here two of them have to go, and the first one stays.', catches: ['Undoes the last k changes'] },
    { name: 'Up to the beginning', in: { sliders: [8, 8], log: [[0, 3], [1, 4], [0, 8], [1, 8]], k: 0 }, breaks: 'Undoing from the front. Both sliders came back to 8 in between, but they began at 3 and 4.', catches: ['Undoes them from the front'] },
    { name: 'Largest size, always the last slider', size: 100000, make: (r, n) => ({ sliders: r.ints(n, 0, 100), log: r.list(n, () => [n - 1, r.int(0, 100)]), k: 0 }), want: ({ sliders, log }) => [...sliders.slice(0, -1), log[0][1]], breaks: 'Searching the log for each slider. 99,999 of them were never moved, and for each the whole log is read in vain.', catches: ['search-for-each-slider'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching the log for each slider. And many sliders were moved more than once, so the order counts.', catches: ['search-for-each-slider', 'Undoes them from the front'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 5), m = size ?? r.int(1, 7)
    return { sliders: r.ints(n, 0, 100), log: r.list(m, () => [r.int(0, n - 1), r.int(0, 100)]), k: size ? r.int(0, size >> 4) : r.int(0, m) }
  },
  worst: (n) => ({ sliders: range(0, n).map((i) => i % 101), log: range(0, n).map((j) => [n - 1, (j * 7) % 101]), k: 0 }),

  approaches: [
    {
      id: 'search-for-each-slider',
      name: 'Search the log for each slider',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'Each of the n sliders reads the log from change k on until it finds itself. A slider that was never moved reads all m entries, and that makes up to 10 billion steps.',
      idea: [
        'Ask for each slider by itself: what was the first thing that happened to it from change k on? The value written there is where it stood before.',
        'If it does not appear from there on, it was not moved, and it stands today where it stood then.',
      ],
      right: 'Between the moment before change k and the first later change of a slider it was not touched. So the old value of this first change is the one it had at the moment that is asked for.',
      use: 'If you want to know only one slider. Then it is a single walk through the log.',
      views: { sliders: { type: 'row', label: 'sliders now' }, log: { type: 'grid', look: 'table', label: 'log, the oldest change on top' }, answer: { type: 'row', label: 'answer' } },
      *steps({ sliders, log, k }) {
        const answer = [], early = range(0, k)
        yield { at: 'begin', say: `Only the changes from ${k} on count.`, vars: { k }, sliders: { cells: sliders }, log: table(log, { gone: early }), answer: { cells: sliders.map(() => null) } }
        for (let i = 0; i < sliders.length; i++) {
          let j = k
          while (j < log.length && log[j][0] !== i) j++
          const found = j < log.length
          answer.push(found ? log[j][1] : sliders[i])
          yield { at: found ? ['search', 'found'] : ['search', 'same'], say: `Slider ${i}: ${found ? `change ${j} is the first one that moves it. Before that it stood at ${log[j][1]}.` : `it does not appear any more, so it stays at ${sliders[i]}.`}`, vars: { i }, sliders: { cells: sliders, tone: { now: [i] } }, log: table(log, { gone: early, ...(found ? { good: [j] } : {}) }), answer: { cells: range(0, sliders.length).map((x) => answer[x] ?? null), tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'Every slider has its old value.', vars: {}, sliders: { cells: sliders }, log: table(log, { gone: early }), answer: { cells: [...answer] } }
        return answer
      },
      code: {
        python: `
def sliders_before(sliders, log, k):
    answer = []                                       #@ begin
    for i, now in enumerate(sliders):
        for j in range(k, len(log)):                  #@ search
            if log[j][0] == i:                        #@ search
                answer.append(log[j][1])              #@ found
                break                                 #@ found
        else:
            answer.append(now)                        #@ same
    return answer                                     #@ end
`,
        js: `
function slidersBefore(sliders, log, k) {
  const answer = [];                                  //@ begin
  for (let i = 0; i < sliders.length; i++) {
    let j = k;                                        //@ search
    while (j < log.length && log[j][0] !== i) j++;    //@ search
    if (j < log.length) answer.push(log[j][1]);       //@ found
    else answer.push(sliders[i]);                     //@ same
  }
  return answer;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] slidersBefore(int[] sliders, int[][] log, int k) {
    int[] answer = new int[sliders.length];           //@ begin
    for (int i = 0; i < sliders.length; i++) {
      int j = k;                                      //@ search
      while (j < log.length && log[j][0] != i) j++;   //@ search
      if (j < log.length) answer[i] = log[j][1];      //@ found
      else answer[i] = sliders[i];                    //@ same
    }
    return answer;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> slidersBefore(const vector<int>& sliders, const vector<vector<int>>& log,
                          int k) {
  vector<int> answer;                                 //@ begin
  for (int i = 0; i < (int)sliders.size(); i++) {
    size_t j = k;                                     //@ search
    while (j < log.size() && log[j][0] != i) j++;     //@ search
    if (j < log.size()) answer.push_back(log[j][1]);  //@ found
    else answer.push_back(sliders[i]);                //@ same
  }
  return answer;                                      //@ end
}
`,
      },
    },
    {
      id: 'undo-from-the-end',
      name: 'Undo from the last change to change k',
      time: 'O(n + m)', space: 'O(n)', growth: false,
      cost: 'The row of n sliders is copied once, and each of the changes from k on is undone in a single step.',
      idea: [
        'Begin with the sliders as they stand now and take the last change in the log. Put its slider back to the old value. Now the desk looks as it did before this change.',
        'Then the change before it is the last one. Go on like that until change k is undone too.',
      ],
      right: 'After change j has been undone, the row is exactly the one from before change j. That holds for the last change, and each step hands it on to the one before. A slider that was moved twice gets the newer value first and the older one on top of it, so the older one wins.',
      use: 'Always when a state is wanted from a log with old values. Databases do the same when they take back work that was not finished.',
      views: { state: { type: 'row', label: 'sliders' }, log: { type: 'grid', look: 'table', label: 'log, the oldest change on top' } },
      *steps({ sliders, log, k }) {
        const state = [...sliders], m = log.length
        yield { at: 'begin', say: 'Begin with the sliders as they stand now.', vars: { k }, state: { cells: [...state] }, log: table(log) }
        for (let j = m - 1; j >= k; j--) {
          const [slider, before] = log[j], was = state[slider]
          state[slider] = before
          yield { at: 'undo', say: `Change ${j}: slider ${slider} goes from ${was} back to ${before}.`, vars: { j, slider, before }, state: { cells: [...state], tone: { now: [slider] } }, log: table(log, { now: [j], gone: range(j + 1, m) }) }
        }
        yield { at: 'end', say: k < m ? `Change ${k} was the last one to undo. So the sliders stood before it.` : 'There is nothing to undo.', vars: {}, state: { cells: [...state], tone: { good: range(0, state.length) } }, log: table(log, { gone: range(k, m) }) }
        return state
      },
      code: {
        python: `
def sliders_before(sliders, log, k):
    state = list(sliders)                             #@ begin
    for j in range(len(log) - 1, k - 1, -1):          #@ undo
        slider, before = log[j]                       #@ undo
        state[slider] = before                        #@ undo
    return state                                      #@ end
`,
        js: `
function slidersBefore(sliders, log, k) {
  const state = [...sliders];                         //@ begin
  for (let j = log.length - 1; j >= k; j--) {         //@ undo
    const [slider, before] = log[j];                  //@ undo
    state[slider] = before;                           //@ undo
  }
  return state;                                       //@ end
}
`,
        java: `
class Solution {
  static int[] slidersBefore(int[] sliders, int[][] log, int k) {
    int[] state = sliders.clone();                    //@ begin
    for (int j = log.length - 1; j >= k; j--) {       //@ undo
      int slider = log[j][0], before = log[j][1];     //@ undo
      state[slider] = before;                         //@ undo
    }
    return state;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> slidersBefore(const vector<int>& sliders, const vector<vector<int>>& log,
                          int k) {
  vector<int> state = sliders;                        //@ begin
  for (int j = (int)log.size() - 1; j >= k; j--) {    //@ undo
    int slider = log[j][0], before = log[j][1];       //@ undo
    state[slider] = before;                           //@ undo
  }
  return state;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Undoes them from the front', js: undo('for (let j = k; j < log.length; j++)') },
    { name: 'Leaves change k as it is', js: undo('for (let j = log.length - 1; j > k; j--)') },
    { name: 'Undoes the last k changes', js: undo('for (let j = log.length - 1; j >= log.length - k; j--)') },
  ],
  mistakes: [
    { title: 'Undoing from the front', text: 'If a slider was moved twice, the log holds two old values for it. The older one has to win, and so it must be written last. Going forwards, the newer one wins.', wrong: 'Undoes them from the front', shows: { sliders: [9], log: [[0, 1], [0, 4]], k: 0 } },
    { title: 'One change too few', text: '“Before change k” means that change k has not happened yet. So its old value has to go back as well.', wrong: 'Leaves change k as it is', shows: { sliders: [60, 2], log: [[0, 12]], k: 0 } },
    { title: 'Number or count', text: 'k is the number of a change, and not how many changes are undone. With m changes in the log, m − k of them go back.', wrong: 'Undoes the last k changes', shows: { sliders: [4, 6], log: [[1, 33], [0, 21]], k: 0 } },
  ],
  questions: [
    { q: 'Can it be done from front to back?', a: 'Yes, if each slider takes only the first entry it finds from change k on. Keep a set of the sliders that are done and skip them later. It takes the same time but needs the set.' },
    { q: 'What if the log held the new values instead?', a: 'Then you cannot go back, because nobody knows what was overwritten. You would begin with the very first state and play the changes forwards up to change k.' },
    { q: 'Where does this small trick lead?', a: 'To groups that can take back a join. Union-find writes down each cell before it changes it, and undoes them from the last to the first. With that you can answer questions about links that come and go.' },
  ],
  related: ['groups-with-an-undo-key', 'groups-while-links-are-cut', 'undo-and-redo', 'list-with-numbered-states'],
}
