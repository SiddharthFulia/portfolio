const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const countsOf = (text) => { const counts = new Map(); for (const c of [...text].sort()) counts.set(c, (counts.get(c) ?? 0) + 1); return counts }
const minutes = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
const REST = '·'
// The plan in rows of pause + 1 minutes: an exercise may come again right below itself, not sooner.
const PLAN = { type: 'grid', label: 'plan, row after row (a dot is rest)' }
const inRows = (plan, pause, tone = {}) => {
  const size = pause + 1, rows = range(0, Math.ceil(plan.length / size)).map((r) => plan.slice(r * size, (r + 1) * size))
  return { rows, left: rows.map((_, r) => r * size + 1), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => [Math.floor(i / size), i % size])])) }
}

export default {
  rank: 261,
  title: 'Tasks with a pause between equal ones',
  also: ['task scheduler with cooldown', 'least time to finish all tasks'],
  level: 'medium',
  sections: ['greedy'],
  tags: ['heap', 'greedy', 'counting', 'queue'],
  topics: ['heaps', 'greedy-knapsack'],
  about: 'Exercises of the same kind need a pause between them. Choose the order and find out how soon the whole list can be done.',

  task: [
    'A training plan lists exercises, each letter of `tasks` stands for one, and equal letters are the same exercise. Each takes one minute. You may do them in **any order**, but the same muscles need a break: between two equal exercises at least `pause` other minutes have to pass.',
    'In those minutes you can do other exercises or rest. Return how many minutes the whole list takes if you choose the best order. Minutes of rest in between count as well.',
  ],
  call: {
    name: 'fewestMinutes',
    takes: {
      tasks: { type: 'string', label: 'Exercises', least: 1, upTo: 100000, most: 12, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      pause: { type: 'int', label: 'Pause', min: 0, max: 100, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { tasks: 'aabbacda', pause: 2 }, out: 10, why: 'One good plan is a b c, a b d, a rest rest, a. Four times a with two minutes between them cannot be done faster.' },
    { in: { tasks: 'aabbccd', pause: 1 }, out: 7, why: 'a b c d a b c needs no rest at all. Seven exercises take seven minutes.' },
    { in: { tasks: 'xyxyxy', pause: 2 }, out: 8, why: 'x y rest, x y rest, x y. Both kinds come three times, so the last round has two exercises.' },
  ],
  limits: [
    { is: '1 to 100,000 exercises of at most 26 kinds', so: 'Trying orders is hopeless. Counting the letters takes one walk.', met: ({ tasks }) => tasks.length === 100000 || (tasks.length > 26 && new Set(tasks).size === 26) },
    { is: 'A pause of 0 to 100 minutes', so: 'The plan can be a hundred times as long as the list, up to about 10 million minutes.' },
  ],
  hints: [
    'The order is yours to choose. Does the order in which the letters stand in `tasks` matter at all, or only how many there are of each?',
    'Which exercise is the one that makes you wait in the end? So which one should be done as early as possible, whenever it is allowed?',
    'Write down only the most frequent exercise with its pauses. That gives rows of equal length. What happens to the other exercises, and when do they not fit into the gaps?',
  ],
  asks: {
    views: { tasks: { type: 'row', label: 'exercises on the list' }, plan: PLAN },
    *steps({ tasks, pause }) {
      const draw = (say, plan = '', tone = {}, list = {}) => ({ say, vars: { pause }, tasks: { cells: tasks, tone: list }, plan: inRows([...plan].map((c) => (c === '.' ? REST : c)), pause, tone) })
      yield draw('Eight exercises, four of them are a. You may do them in any order, each takes a minute.', '', {}, { now: [0, 1, 4, 7] })
      yield draw('The pause is 2, so the plan is drawn in rows of 3 minutes. a, b, a is not allowed: only one minute lies between the two a.', 'aba', { bad: [0, 2] })
      yield draw('This is allowed. Two minutes lie between the two a, so the second one stands right below the first. b and c are other exercises.', 'abca', { good: [0, 3] })
      yield draw('Resting is allowed too, but a minute of rest counts like any other.', 'a..a', { good: [0, 3], bad: [1, 2] })
      yield draw('One of the best plans for the whole list. No a stands closer than right below another. It takes 10 minutes, two of them rest: the answer is 10.', 'abcabda..a', { good: range(0, 10), bad: [7, 8] }, { gone: range(0, 8) })
    },
  },
  cases: [
    { name: 'One exercise', in: { tasks: 'q', pause: 4 } },
    { name: 'No pause needed', in: { tasks: 'mmmnn', pause: 0 } },
    { name: 'Only one kind', in: { tasks: 'zzzz', pause: 3 } },
    { name: 'The frequent one stands last', in: { tasks: 'abcccc', pause: 1 } },
    { name: 'Just enough others for the gaps', in: { tasks: 'aaabbcc', pause: 2 } },
    { name: 'Many kinds, each once', in: { tasks: 'abcdefgh', pause: 4 } },
    { name: 'More than the gaps can hold', in: { tasks: 'aaabbbccdd', pause: 2 } },
    { name: 'Three kinds, equally often', in: { tasks: 'ijkijk', pause: 4 } },
    { name: 'The longest pause', in: { tasks: 'abab', pause: 100 } },
    { name: 'Every letter of the alphabet', in: { tasks: 'thequickbrownfoxjumpsoverthelazydog', pause: 9 } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    if (n) return { tasks: r.word(n, 'abcdefghijklmnopqrstuvwxyzaaaeee'), pause: r.int(20, 100) }
    return { tasks: r.word(r.int(1, 12), r.pick(['ab', 'aabc', 'abcd', 'aaabcdef'])), pause: r.int(0, 4) }
  },
  worst: (n) => ({ tasks: 'k'.repeat(n), pause: 100 }),

  approaches: [
    {
      id: 'minute-by-minute',
      name: 'Play it, minute by minute',
      time: 'O(T · a)', space: 'O(a)', growth: false,
      cost: 'T is the number of minutes in the answer, a the number of kinds, here 26. Every minute all kinds are looked at once.',
      idea: [
        'Count how often each exercise is still to be done. Then go through the minutes. In each of them look for the exercises that have rested long enough, and do the one of which **most are left**.',
        'Note for each kind the minute from which it is allowed again. If none is allowed, the minute is rest.',
      ],
      right: 'Say a best plan does a kind with fewer left, although one with more left is allowed. Swap the names of these two in the plan, from now on up to a place where the more frequent one comes twice with none of the other in between. Such a place exists, because there are more of it. All pauses stay long enough and the plan has the same length. So a best plan can always do the kind with the most left.',
      use: 'For short lists, or when the plan itself is wanted and not only its length.',
      views: { left: { type: 'map', label: 'exercise and how many are left' }, plan: PLAN },
      *steps({ tasks, pause }) {
        const left = countsOf(tasks), from = new Map([...left.keys()].map((c) => [c, 1])), plan = []
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({ at, say, vars: { pause, ...vars }, left: { pairs: left, tone: { gone: [...left.keys()].filter((c) => !left.get(c)), ...tone } }, plan: inRows(plan, pause, mark) })
        let open = tasks.length
        yield draw('count', `Looked for is the shortest plan. Not the order of the list matters, only how many are to be done: ${words([...left].map(([c, k]) => `${k} ${c}`))}.`)
        while (open) {
          const minute = plan.length + 1, waiting = [...left.keys()].filter((c) => left.get(c) && from.get(c) > minute), free = [...left.keys()].filter((c) => left.get(c) && from.get(c) <= minute)
          if (!free.length) {
            plan.push(REST)
            yield draw('rest', `Minute ${minute}: ${words(waiting)} ${waiting.length === 1 ? 'is' : 'are'} not allowed yet, and nothing else is left. So this minute is rest.`, { bad: waiting }, { bad: [minute - 1] }, { minute })
            continue
          }
          const pick = free.reduce((a, b) => (left.get(b) > left.get(a) ? b : a)), had = left.get(pick), others = free.length > 1, best = free.filter((c) => left.get(c) === had)
          left.set(pick, had - 1); from.set(pick, minute + pause + 1); open--; plan.push(pick)
          yield draw('do', `Minute ${minute}: ${waiting.length && had < Math.max(...waiting.map((c) => left.get(c))) ? `${words(waiting)} must wait. ` : ''}${!others ? `Only ${pick} is allowed` : best.length > 1 ? `Of ${words(best)} equally many are left, ${had}` : `Of ${words(free)}, ${pick} has the most left, ${had}`}. Do ${pick}${had > 1 ? `, it is allowed again from minute ${minute + pause + 1}` : ', it is finished now'}.`, { bad: waiting, now: [pick] }, { now: [minute - 1] }, { minute })
        }
        const rests = plan.filter((c) => c === REST).length
        yield draw('end', `The list is done after ${minutes(plan.length)}, ${rests ? `${rests} of them rest` : 'without any rest'}.`, {}, { good: range(0, plan.length), bad: range(0, plan.length).filter((i) => plan[i] === REST) })
        return plan.length
      },
      code: {
        python: `
def fewest_minutes(tasks, pause):
    left = {}
    for kind in tasks:                               #@ count
        left[kind] = left.get(kind, 0) + 1           #@ count
    allowed = {kind: 1 for kind in left}
    minute, still = 0, len(tasks)
    while still > 0:
        minute += 1                                  #@ rest
        best = None                                  #@ rest
        for kind in left:                            #@ do
            if left[kind] > 0 and allowed[kind] <= minute:
                if best is None or left[kind] > left[best]:      #@ do
                    best = kind                      #@ do
        if best is not None:
            left[best] -= 1
            allowed[best] = minute + pause + 1
            still -= 1
    return minute                                    #@ end
`,
        js: `
function fewestMinutes(tasks, pause) {
  const left = new Array(26).fill(0), allowed = new Array(26).fill(1);
  for (const kind of tasks) {                        //@ count
    left[kind.charCodeAt(0) - 97]++;                 //@ count
  }
  let minute = 0;
  for (let still = tasks.length; still > 0; ) {
    minute++;                                        //@ rest
    let best = -1;                                   //@ rest
    for (let kind = 0; kind < 26; kind++) {          //@ do
      if (left[kind] > 0 && allowed[kind] <= minute) {
        if (best < 0 || left[kind] > left[best]) best = kind;    //@ do
      }
    }
    if (best >= 0) {
      left[best]--;                                  //@ do
      allowed[best] = minute + pause + 1;
      still--;
    }
  }
  return minute;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestMinutes(String tasks, int pause) {
    int[] left = new int[26], allowed = new int[26];
    for (int i = 0; i < tasks.length(); i++) left[tasks.charAt(i) - 'a']++;  //@ count
    int minute = 0;
    for (int still = tasks.length(); still > 0; ) {
      minute++;                                      //@ rest
      int best = -1;                                 //@ rest
      for (int kind = 0; kind < 26; kind++) {        //@ do
        if (left[kind] > 0 && allowed[kind] <= minute) {
          if (best < 0 || left[kind] > left[best]) best = kind;  //@ do
        }
      }
      if (best >= 0) {
        left[best]--;                                //@ do
        allowed[best] = minute + pause + 1;
        still--;
      }
    }
    return minute;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fewestMinutes(const string& tasks, int pause) {
  vector<int> left(26, 0), allowed(26, 1);
  for (char kind : tasks) left[kind - 'a']++;        //@ count
  int minute = 0;
  for (int still = tasks.size(); still > 0; ) {
    minute++;                                        //@ rest
    int best = -1;                                   //@ rest
    for (int kind = 0; kind < 26; kind++) {          //@ do
      if (left[kind] > 0 && allowed[kind] <= minute) {
        if (best < 0 || left[kind] > left[best]) best = kind;    //@ do
      }
    }
    if (best >= 0) {
      left[best]--;                                  //@ do
      allowed[best] = minute + pause + 1;
      still--;
    }
  }
  return minute;                                     //@ end
}
`,
      },
    },
    {
      id: 'heap-and-waiting-line',
      name: 'A heap of the rested, a queue of the waiting',
      time: 'O(T log a)', space: 'O(a)',
      cost: 'Each of the T minutes moves at most one kind out of the queue, into the heap and out again. The heap holds at most a = 26 kinds.',
      idea: [
        'The plan is the same: always do the exercise with the most left. But nobody has to look at all kinds each minute. The kinds that are allowed stand in a **heap**, a store with its largest value on top, here the kind with the most left.',
        'A kind that was just done goes to the end of a waiting line. All pauses are equally long, so whoever joined first is allowed again first. Only the front of the line has to be checked.',
      ],
      right: 'At the start of each minute the heap holds exactly the kinds that are allowed and the queue those that are not, in the order in which they come back. So the top of the heap is the kind that the slow way would find by searching. The plan is the same, and so is its length.',
      use: 'When there are many kinds, thousands instead of 26, or when new tasks come in while the work is going on.',
      views: { heap: { type: 'heap', label: 'allowed: kind and how many are left' }, line: { type: 'queue', label: 'waiting: kind and first allowed minute' }, plan: PLAN },
      *steps({ tasks, pause }) {
        const left = countsOf(tasks), heap = [], line = [], plan = []
        const more = (a, b) => left.get(a) > left.get(b) || (left.get(a) === left.get(b) && a < b)
        const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (c) => { let i = heap.push(c) - 1; while (i > 0 && more(heap[i], heap[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let i = 0; ;) { const kid = [2 * i + 1, 2 * i + 2].filter((k) => k < heap.length).sort((a, b) => (more(heap[a], heap[b]) ? -1 : 1))[0]; if (kid === undefined || more(heap[i], heap[kid])) return top; swap(i, kid); i = kid } }
        const draw = (at, say, vars = {}, tone = {}, wait = {}, mark = {}) => ({ at, say, vars: { pause, ...vars }, heap: { cells: heap.map((c) => `${c} ${left.get(c)}`), tone }, line: { cells: line.map(([c, m]) => `${c} at ${m}`), tone: wait }, plan: inRows(plan, pause, mark) })
        for (const c of left.keys()) push(c)
        yield draw('count', `Looked for is the shortest plan. Count each kind and put all into the heap. On top is the one with the most left: ${heap[0]}, ${left.get(heap[0])} times.`, {}, { now: [0] })
        while (heap.length || line.length) {
          const minute = plan.length + 1
          let back = ''
          if (line.length && line[0][1] === minute) {
            const [c] = line.shift()
            push(c); back = c
            yield draw('back', `Minute ${minute}: ${c} stands in front of the line and is allowed again. It goes back into the heap with ${left.get(c)} left.`, { minute }, { good: [heap.indexOf(c)] })
          }
          if (!heap.length) {
            plan.push(REST)
            yield draw('minute', `Minute ${minute}: the heap is empty. ${line[0][0]} in front of the line is allowed from minute ${line[0][1]}, all others later. So rest.`, { minute }, {}, { bad: [0] }, { bad: [minute - 1] })
            continue
          }
          const pick = pop(), had = left.get(pick)
          left.set(pick, had - 1); plan.push(pick)
          if (had > 1) line.push([pick, minute + pause + 1])
          yield draw(had > 1 ? ['do', 'wait'] : 'do', `${back ? 'Now' : `Minute ${minute}:`} the top is ${pick} with ${had} left. Do it.${had > 1 ? ` It goes to the end of the line and is allowed again at minute ${minute + pause + 1}.` : ' That was the last one of its kind.'}`, { minute }, {}, { now: had > 1 ? [line.length - 1] : [] }, { now: [minute - 1] })
        }
        yield draw('end', `Heap and line are empty after ${minutes(plan.length)}. That is the answer.`, {}, {}, {}, { good: range(0, plan.length), bad: range(0, plan.length).filter((i) => plan[i] === REST) })
        return plan.length
      },
      code: {
        python: `
import heapq
from collections import Counter, deque

def fewest_minutes(tasks, pause):
    heap = [-left for left in Counter(tasks).values()]     #@ count
    heapq.heapify(heap)                                    #@ count
    line = deque()
    minute = 0
    while heap or line:
        minute += 1                                        #@ minute
        if line and line[0][0] == minute:                  #@ back
            heapq.heappush(heap, line.popleft()[1])        #@ back
        if heap:                                           #@ minute
            left = heapq.heappop(heap) + 1                 #@ do
            if left < 0:                                   #@ do
                line.append((minute + pause + 1, left))    #@ wait
    return minute                                          #@ end
`,
        js: `
function fewestMinutes(tasks, pause) {
  const counts = new Map(), heap = [], line = [];
  for (const kind of tasks) counts.set(kind, (counts.get(kind) ?? 0) + 1);   //@ count
  for (const left of counts.values()) push(heap, left);    //@ count
  let minute = 0, front = 0;
  while (heap.length || front < line.length) {
    minute++;                                              //@ minute
    if (front < line.length && line[front][0] === minute) {   //@ back
      push(heap, line[front++][1]);                        //@ back
    }
    if (heap.length) {                                     //@ minute
      const left = pop(heap) - 1;                          //@ do
      if (left > 0) line.push([minute + pause + 1, left]); //@ do wait
    }
  }
  return minute;                                           //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] > heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (child >= heap.length || heap[child] <= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestMinutes(String tasks, int pause) {
    int[] counts = new int[26];
    for (int i = 0; i < tasks.length(); i++) counts[tasks.charAt(i) - 'a']++;  //@ count
    PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
    for (int left : counts) if (left > 0) heap.add(left);              //@ count
    Deque<int[]> line = new ArrayDeque<>();
    int minute = 0;
    while (!heap.isEmpty() || !line.isEmpty()) {
      minute++;                                                        //@ minute
      if (!line.isEmpty() && line.peekFirst()[0] == minute) {          //@ back
        heap.add(line.pollFirst()[1]);                                 //@ back
      }
      if (!heap.isEmpty()) {                                           //@ minute
        int left = heap.poll() - 1;                                    //@ do
        if (left > 0) line.addLast(new int[] {minute + pause + 1, left});   //@ do wait
      }
    }
    return minute;                                                     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int fewestMinutes(const string& tasks, int pause) {
  vector<int> counts(26, 0);
  for (char kind : tasks) counts[kind - 'a']++;            //@ count
  priority_queue<int> heap;
  for (int left : counts) if (left > 0) heap.push(left);   //@ count
  queue<pair<int, int>> line;
  int minute = 0;
  while (!heap.empty() || !line.empty()) {
    minute++;                                              //@ minute
    if (!line.empty() && line.front().first == minute) {   //@ back
      heap.push(line.front().second);                      //@ back
      line.pop();
    }
    if (!heap.empty()) {                                   //@ minute
      int left = heap.top() - 1;                           //@ do
      heap.pop();
      if (left > 0) line.push({minute + pause + 1, left}); //@ do wait
    }
  }
  return minute;                                           //@ end
}
`,
      },
    },
    {
      id: 'rows-of-the-most-frequent',
      name: 'Rows that begin with the most frequent',
      time: 'O(n)', space: 'O(a)',
      cost: 'One walk to count the n letters. After that only the 26 counts are looked at, however long the plan gets.',
      idea: [
        'Take the kind that occurs most often, say `most` times. Write the plan in rows, and let each row begin with it. Two of them need `pause` minutes between, so a row has at least pause + 1 places. All rows but the last have to be that long.',
        'That is a frame of (most - 1) · (pause + 1) minutes, and the last row. In the last row stands every kind that occurs `most` times too. All other exercises go into the gaps. If they do not fit, the rows get longer and nobody has to rest, so then the plan is just as long as the list.',
      ],
      right: 'It cannot be faster: the most frequent kind alone needs most - 1 full rows and the last minute, and every kind just as frequent needs a minute more behind it. It can be done: put the others into the gaps from top to bottom, one column after the other, the more frequent kinds first. Equal ones then stand in different rows, at least a full row apart. And if there is not a single gap left, there is no rest, and less than one minute for each exercise is not possible.',
      use: 'When only the length of the plan is asked for. It is the shortest code of the three and the fastest.',
      views: { left: { type: 'map', label: 'exercise and how often it occurs' }, frame: PLAN },
      *steps({ tasks, pause }) {
        const n = tasks.length, counts = countsOf(tasks), most = Math.max(...counts.values()), full = [...counts.keys()].filter((c) => counts.get(c) === most), rest = [...counts.keys()].filter((c) => counts.get(c) < most).sort((a, b) => counts.get(b) - counts.get(a))
        const rows = range(0, most).map(() => []), size = pause + 1, frame = (most - 1) * size + full.length
        const cells = () => rows.map((r, i) => (i < most - 1 ? [...r, ...Array(Math.max(0, size - r.length)).fill(REST)] : r.length ? r : ['']))
        const spots = (test) => cells().flatMap((r, i) => r.map((c, j) => [i, j, c])).filter(([i, j, c]) => test(c, i, j)).map(([i, j]) => [i, j])
        const draw = (at, say, vars = {}, keys = {}, tone = {}) => ({ at, say, vars: { pause, ...vars }, left: { pairs: counts, tone: keys }, frame: { rows: cells(), tone } })
        yield { at: 'count', say: `Looked for is the length of the shortest plan. The most frequent kind decides: ${full[0]} occurs ${most === 1 ? 'once' : `${most} times`}, so \`most\` = ${most}.`, vars: { pause, most }, left: { pairs: counts, tone: { now: [full[0]] } }, frame: { rows: [] } }
        for (const r of rows) r.push(full[0])
        yield draw('frame', most > 1 ? `Let every row begin with ${full[0]}. Between two ${full[0]} ${pause === 1 ? 'lies at least 1 other minute' : `lie at least ${pause} other minutes`}, so all rows but the last have ${pause} + 1 ${size === 1 ? 'place' : 'places'}.` : 'No exercise occurs twice, so no pause is ever needed. One row is enough.', { most }, { now: [full[0]] }, { now: spots((c) => c === full[0]), bad: spots((c) => c === REST) })
        for (const c of full.slice(1)) for (const r of rows) r.push(c)
        const equal = `${full.length === 1 ? `Only ${full[0]} occurs` : `${full.length} kinds occur`} ${most === 1 ? 'once' : `${most} times`}, so the last row has ${full.length} ${full.length === 1 ? 'place' : 'places'}`
        yield draw('ties', most > 1 ? `${equal} (\`ties\` = ${full.length}). The frame: (${most} − 1) · ${size} + ${full.length} = ${frame} minutes. No plan is shorter.` : `All ${full.length} stand in that row, \`ties\` = ${full.length}.`, { most, ties: full.length, frame }, { now: full }, { now: spots((c, i, j) => j < full.length && c !== REST), bad: spots((c) => c === REST) })
        let to = 0
        for (const c of rest) {
          const free = (most - 1) * size - rows.slice(0, -1).reduce((s, r) => s + r.length, 0), k = counts.get(c), mine = []
          for (let t = 0; t < k; t++) { mine.push([to, rows[to].length]); rows[to].push(c); to = (to + 1) % (most - 1) }
          yield draw('ties', `${c} occurs ${k === 1 ? 'once' : `${k} times`}. ${free >= k ? `Put it into the gaps from top to bottom${k > 1 ? `, so no two ${c} stand in one row` : ''}.` : `The gaps are ${free ? 'nearly ' : ''}full, so rows get longer. That does not shorten any pause.`}`, { most, ties: full.length, frame }, { now: [c] }, { now: mine, bad: spots((x) => x === REST) })
        }
        const answer = Math.max(n, frame), rests = answer - n
        yield draw('end', rests ? `The frame is ${frame} minutes long and holds all ${n} exercises. ${rests === 1 ? 'One minute stays' : `${rests} minutes stay`} empty, that is rest. The answer is ${answer}.` : `All ${n} exercises stand in the rows without a gap, and no plan is shorter than the list. The answer is ${answer}.`, { most, ties: full.length, frame }, {}, { good: spots((c) => c !== REST), bad: spots((c) => c === REST) })
        return answer
      },
      code: {
        python: `
from collections import Counter

def fewest_minutes(tasks, pause):
    counts = Counter(tasks).values()                 #@ count
    most = max(counts)                               #@ count
    ties = sum(1 for count in counts if count == most)    #@ ties
    frame = (most - 1) * (pause + 1) + ties          #@ frame
    return max(len(tasks), frame)                    #@ end
`,
        js: `
function fewestMinutes(tasks, pause) {
  const counts = new Array(26).fill(0);
  for (const kind of tasks) {                        //@ count
    counts[kind.charCodeAt(0) - 97]++;               //@ count
  }
  const most = Math.max(...counts);                  //@ count
  const ties = counts.filter((count) => count === most).length;   //@ ties
  const frame = (most - 1) * (pause + 1) + ties;     //@ frame
  return Math.max(tasks.length, frame);              //@ end
}
`,
        java: `
class Solution {
  static int fewestMinutes(String tasks, int pause) {
    int[] counts = new int[26];
    for (int i = 0; i < tasks.length(); i++) counts[tasks.charAt(i) - 'a']++;  //@ count
    int most = 0, ties = 0;
    for (int count : counts) most = Math.max(most, count);        //@ count
    for (int count : counts) if (count == most) ties++;           //@ ties
    int frame = (most - 1) * (pause + 1) + ties;     //@ frame
    return Math.max(tasks.length(), frame);          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestMinutes(const string& tasks, int pause) {
  vector<int> counts(26, 0);
  for (char kind : tasks) counts[kind - 'a']++;      //@ count
  int most = *max_element(counts.begin(), counts.end());          //@ count
  int ties = 0;
  for (int count : counts) if (count == most) ties++;             //@ ties
  int frame = (most - 1) * (pause + 1) + ties;       //@ frame
  return max((int)tasks.size(), frame);              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps to the order of the list',
      js: `
function fewestMinutes(tasks, pause) {
  const allowed = {};
  let minute = 0;
  for (const kind of tasks) {
    minute = Math.max(minute + 1, allowed[kind] ?? 0);
    allowed[kind] = minute + pause + 1;
  }
  return minute;
}
`,
    },
    {
      name: 'Trusts the frame even when it is too small',
      js: `
function fewestMinutes(tasks, pause) {
  const counts = {};
  for (const kind of tasks) counts[kind] = (counts[kind] ?? 0) + 1;
  const all = Object.values(counts), most = Math.max(...all);
  return (most - 1) * (pause + 1) + all.filter((x) => x === most).length;
}
`,
    },
    {
      name: 'Forgets kinds that are just as frequent',
      js: `
function fewestMinutes(tasks, pause) {
  const counts = {};
  for (const kind of tasks) counts[kind] = (counts[kind] ?? 0) + 1;
  const most = Math.max(...Object.values(counts));
  return Math.max(tasks.length, (most - 1) * (pause + 1) + 1);
}
`,
    },
    {
      name: 'Does the first kind that is allowed, not the most frequent',
      js: `
function fewestMinutes(tasks, pause) {
  const left = new Array(26).fill(0), allowed = new Array(26).fill(0);
  for (const c of tasks) left[c.charCodeAt(0) - 97]++;
  let still = tasks.length, minute = 0;
  while (still) {
    minute++;
    const pick = left.findIndex((k, i) => k && allowed[i] <= minute);
    if (pick < 0) continue;
    left[pick]--;
    still--;
    allowed[pick] = minute + pause + 1;
  }
  return minute;
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping to the order of the list', text: 'The letters only say what has to be done. If you do them as they stand there, equal ones that lie side by side make you wait although others could be done in the meantime.', wrong: 'Keeps to the order of the list', shows: { tasks: 'aabb', pause: 1 } },
    { title: 'Doing whatever happens to be allowed', text: 'It feels right to use every minute for something. But if the rare exercises are used up first, nothing is left to fill the pauses of the frequent one. With abcccc and a pause of 1 that takes 9 minutes, and 7 are enough.', wrong: 'Does the first kind that is allowed, not the most frequent', shows: { tasks: 'abcccc', pause: 1 } },
    { title: 'Trusting the frame alone', text: 'With many different exercises there are more of them than gaps. Then the frame gives fewer minutes than there are exercises, which cannot be. Take the larger of the two numbers.', wrong: 'Trusts the frame even when it is too small', shows: { tasks: 'aabbccd', pause: 1 } },
    { title: 'Overlooking a second frequent kind', text: 'If two kinds occur equally often, both have to stand in the last row. Each such kind adds one minute.', wrong: 'Forgets kinds that are just as frequent', shows: { tasks: 'xyxy', pause: 2 } },
  ],
  questions: [
    { q: 'Why does the most frequent exercise go first?', a: 'It has the most pauses to get through, and other exercises are the only way to use them. Every minute in which it could be done and is not pushes its last turn further back.' },
    { q: 'How do I get the plan and not only its length?', a: 'In the first two ways, write down which letter is chosen as you go. In the third, fill the frame as the drawing does and read it like a page. Several plans can be equally short.' },
    { q: 'What if the order of the exercises is fixed?', a: 'Then there is nothing to choose. Take the letters one by one, and whenever one comes too soon after its last turn, rest until the pause is over. The first sample takes 12 minutes that way.' },
    { q: 'What if each kind has its own pause?', a: 'Then the formula no longer holds, and the most frequent kind need not be the most urgent. No quick rule is known that always finds the best plan.' },
    { q: 'What does the pause mean exactly?', a: 'It is the number of minutes between two equal exercises. With a pause of 2 an exercise from minute 1 may come again in minute 4. With a pause of 0 it may come at once.' },
  ],
  related: ['k-most-frequent-values', 'join-ropes-at-the-lowest-cost', 'how-many-rooms-are-needed'],
}
