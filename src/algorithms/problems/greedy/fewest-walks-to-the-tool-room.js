const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const walked = (n) => (n === 1 ? '1 walk' : `${n} walks`)
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']
const job = (i) => `The ${PLACES[i] ?? `${i + 1}th`} job`
// The belt as a row with an empty cell for each free place
const hang = (belt, places) => ({ cells: [...belt, ...Array(Math.max(0, places - belt.length)).fill(null)] })
// A heap with the largest on top
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && heap[i] > heap[(i - 1) >> 1]; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] > heap[first]) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 22001,
  title: 'Fewest walks to the tool room',
  known: ['Bélády’s rule'],
  also: ['optimal page replacement', 'offline caching', 'farthest in future', 'clairvoyant cache', 'belady algorithm'],
  level: 'hard',
  sections: ['heaps', 'design'],
  parts: { greedy: 'best-first', heaps: 'greedy' },
  tags: ['greedy', 'heap', 'hash map'],
  topics: ['heaps', 'hash-tables'],
  about: 'The jobs of the day and their tools are known, but only a few tools fit on the belt. Find the fewest walks to the tool room.',

  task: [
    'You work through a list of jobs, one after the other. Job `i` needs the tool with the number `tools[i]`, and it has to hang on your belt. The belt has room for `places` tools and is empty in the morning.',
    'If the tool for the next job is missing, you walk to the tool room. One walk brings **one** tool. If the belt is full by then, another tool has to stay there in exchange, and you choose which one.',
    'You know the whole list beforehand. Return the fewest walks with which all jobs can be done.',
  ],
  call: {
    name: 'fewestWalks',
    takes: {
      tools: { type: 'int[]', label: 'Tool for each job', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      places: { type: 'int', label: 'Places on the belt', min: 1, max: 200000, most: 5 },
    },
    gives: 'int',
  },
  examples: [
    { in: { tools: [2, 5, 9, 7, 2, 9, 9, 5, 7], places: 3 }, out: 5, why: 'Fetch 2, 5 and 9. For the 7 the 5 stays behind, because it is needed last of the three. The next three jobs find their tools on the belt. Then the 5 is fetched again in place of the 2, and the 7 is still there.' },
    { in: { tools: [3, 8, 3, 3, 8, 3], places: 5 }, out: 2, why: 'Both tools fit on the belt, so each is fetched once.' },
    { in: { tools: [8, 8, 5, 8], places: 1 }, out: 3, why: 'With one place every change of the tool is a walk.' },
  ],
  limits: [
    { is: '1 to 200,000 jobs', so: 'Reading the rest of the list again for each walk can take 20 billion steps.' },
    { is: '1 to 200,000 places on the belt', so: 'Asking every tool on the belt for each walk is too slow as well.' },
    { is: 'Tool numbers from 1 to 1,000,000,000', so: 'Keep them in a map. A list with a cell for each number would be far too long.' },
  ],
  hints: [
    'A walk for a tool that is not on the belt cannot be avoided at that moment. What you can choose is only what stays behind. Which tool on the belt do you miss least?',
    'Think of two tools on the belt, one needed again in 3 jobs and one in 10. If a good plan leaves the first one behind, could it do the opposite without more walks?',
    'So you look for the tool that is needed again latest. Note for each job when its tool comes next, from the back to the front. Which structure always has the largest of these numbers at hand?',
  ],
  asks: {
    views: { jobs: { type: 'row', label: 'tool for each job' }, belt: { type: 'row', label: 'belt' } },
    *steps({ tools, places }) {
      yield { say: 'Nine jobs, and the number of the tool that each one needs. The belt has 3 places and is empty.', jobs: { cells: tools }, belt: hang([], places) }
      yield { say: 'The first three tools have to be fetched in any case. That makes 3 walks.', jobs: { cells: tools, tone: { now: [0, 1, 2] } }, belt: { ...hang([2, 5, 9], places), tone: { now: [0, 1, 2] } } }
      yield { say: 'The fourth job needs the 7. The belt is full, so one of the three tools has to stay in the tool room.', jobs: { cells: tools, tone: { now: [3], gone: [0, 1, 2] } }, belt: hang([2, 5, 9], places) }
      yield { say: 'If it is the 2, the very next job sends you back for it.', jobs: { cells: tools, tone: { now: [3], bad: [4], gone: [0, 1, 2] } }, belt: { ...hang([7, 5, 9], places), tone: { now: [0] } } }
      yield { say: 'With the best choices 5 walks are enough, for the jobs marked here. Asked for is only this number.', jobs: { cells: tools, tone: { good: [0, 1, 2, 3, 7] } }, belt: hang([5, 9, 7], places) }
    },
  },
  hidden: [
    { name: 'One job', in: { tools: [1000000000], places: 1 }, breaks: 'Code that counts only exchanges. The first tool has to be fetched although the belt is empty.' },
    { name: 'The tool used longest ago comes next', in: { tools: [6, 1, 4, 6, 1], places: 2 }, breaks: 'Leaving behind what was used longest ago. At the 4 that is the 6, and the very next job needs it.', catches: ['Leaves the tool that was used longest ago'] },
    { name: 'The first tool is needed all the time', in: { tools: [3, 7, 3, 8, 3], places: 2 }, breaks: 'Leaving behind what has been on the belt longest. At the 8 that is the 3, which comes right back.', catches: ['Leaves the tool that came first'] },
    { name: 'A tool that is never needed again', in: { tools: [5, 2, 7, 5, 7], places: 2 }, breaks: 'A search that answers −1 for a tool that never comes again. Then just this one, the 2, looks as if it were needed soonest.', catches: ['Takes a tool that never comes again for the next one'] },
    { name: 'Often, but much later', in: { tools: [9, 4, 6, 4, 6, 9, 9, 9], places: 2 }, breaks: 'Keeping what is needed most often. The 9 comes three times more, but only after the 4 and the 6 had to share the other place.', catches: ['Leaves the tool that is needed least often'] },
    { name: 'A tool that was used in between', in: { tools: [6, 2, 9, 2, 6, 9], places: 2 }, breaks: 'Noting the next use only when a tool is fetched. The 2 has been used a last time, but its old note still looks sooner than the 9.', catches: ['Forgets to note the next use again'] },
    { name: 'A belt that never gets full', in: { tools: [3, 9, 3, 7, 9, 3], places: 4 }, breaks: 'Exchanging a tool although there is a free place. Three walks are enough here.' },
    { name: 'Places for fewer tools than there are', in: { tools: [1, 2, 3, 1, 2, 3, 1, 2, 3], places: 2 }, breaks: 'Counting the different tools. There are three, but with two places they have to be fetched again and again.', catches: ['Counts the different tools'] },
    { name: 'A tool that always comes too late', in: { tools: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2], places: 3 }, breaks: 'Leaving behind what was used longest ago. In a round that is always the tool needed next, so every job costs a walk.', catches: ['Leaves the tool that was used longest ago', 'Leaves the tool that came first'] },
    { name: 'The same tool all day', in: { tools: [7, 7, 7, 7, 7], places: 1 }, breaks: 'Code that puts a tool on the belt once more although it hangs there, and then sees a full belt.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through the rest of the list, or through all tools on the belt, for each single job.', catches: ['look-ahead', 'count-what-is-saved'] },
    { name: 'Largest size, the same round again', size: 200000, make: (r, n) => ({ tools: Array.from({ length: n }, (_, i) => 1 + (i % (n >> 1))), places: Math.max(1, (n * 3) >> 3) }), breaks: 'Reading on in the list for each walk. The jobs go round with 100,000 tools, so the search goes on over thousands of them every time.', catches: ['look-ahead', 'count-what-is-saved'] },
    { name: 'Largest belt, no tool twice', size: 200000, make: (r, n) => ({ tools: Array.from({ length: n }, (_, i) => 1000000000 - 4999 * i), places: n }), want: ({ tools }) => tools.length, breaks: 'A list with a cell for each tool number, or one that goes through the belt to see whether a tool is there. All numbers are different and large.' },
    { name: 'Largest size, two tools in turns', size: 200000, make: (r, n) => ({ tools: Array.from({ length: n }, (_, i) => 1 + (i & 1)), places: 1 }), want: ({ tools }) => tools.length, breaks: 'Code that needs a second place on the belt. With only one, each of these jobs costs a walk.', catches: ['Counts the different tools'] },
  ],
  random(r, n = r.int(1, 10)) {
    const kinds = n > 10 ? n >> 1 : r.int(1, 5)
    return { tools: r.ints(n, 1, kinds), places: n > 10 ? n >> 2 : r.int(1, 4) }
  },
  worst: (n) => ({ tools: Array.from({ length: n }, (_, i) => 1 + (i % Math.max(1, n >> 1))), places: Math.max(1, n >> 2) }),

  approaches: [
    {
      id: 'look-ahead',
      name: 'Look ahead and cross off',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each walk with a full belt reads on in the list until all tools on the belt but one are found. In a long list that is a large part of the n jobs, for each of up to n walks.',
      idea: [
        'Do the jobs in order. If the tool hangs on the belt, go on. If not, a walk is due, and with a full belt one tool has to stay behind.',
        'To find it, read on in the list from here. Whenever a tool comes up that hangs on the belt, cross it off: it is needed soon. Stop when a single tool is left. That one is needed latest, or never again, so you miss it least.',
      ],
      right: [
        'Take any best plan, and say it leaves the 2 behind where you leave the 5, and the 2 is needed earlier. Copy this plan with one change: as long as it has the 5 on its belt, you have the 2.',
        'The 2 comes first, and there the plan has to walk for it. You have it already, so use this walk to get the 5. From then on both belts are the same, and you have not walked once more. So leaving the tool that is needed latest is never a mistake, and the same holds for every later choice.',
      ],
      use: 'For a list you go through by hand, or a few thousand jobs.',
      views: { jobs: { type: 'row', label: 'tool for each job' }, belt: { type: 'row', label: 'belt' } },
      *steps({ tools, places }) {
        const belt = []
        let walks = 0
        const jobs = (i, tone = {}) => ({ cells: tools, tone: { now: [i], gone: range(0, i), ...tone } })
        yield { at: 'begin', say: `The belt is empty and has room for ${places === 1 ? 'one tool' : `${places} tools`}. Go through the jobs from the left.`, vars: { walks }, jobs: { cells: tools }, belt: hang(belt, places) }
        for (let i = 0; i < tools.length; i++) {
          const tool = tools[i]
          if (belt.includes(tool)) {
            yield { at: 'there', say: `${job(i)} needs the ${tool}, and it hangs on the belt. No walk.`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { good: [belt.indexOf(tool)] } } }
            continue
          }
          walks++
          if (belt.length < places) {
            belt.push(tool)
            yield { at: ['walk', 'hang'], say: `${job(i)} needs the ${tool}. Fetch it, there is a free place. That is ${walked(walks)}.`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { now: [belt.length - 1] } } }
            continue
          }
          const crossed = [], seen = []
          let j = i + 1
          for (; j < tools.length && crossed.length < places - 1; j++) if (belt.includes(tools[j]) && !crossed.includes(tools[j])) { crossed.push(tools[j]); seen.push(j) }
          const left = belt.filter((t) => !crossed.includes(t)), gone = left[0], ended = crossed.length < places - 1
          yield {
            at: ['walk', 'ahead'],
            say: places === 1 ? `${job(i)} needs the ${tool}, and the only place is taken by the ${gone}.` : `${job(i)} needs the ${tool}, the belt is full. Read on and cross off${crossed.length ? ` ${crossed.join(' and ')}` : ''}${ended ? `${crossed.length ? '. After that' : ':'} nothing of the belt comes any more` : ''}. ${left.length > 1 ? `${left.join(' and ')} are left.` : `The ${gone} is left.`}`,
            vars: { tool, walks }, jobs: jobs(i, { pair: seen }), belt: { ...hang(belt, places), tone: { pair: crossed.map((t) => belt.indexOf(t)), bad: [belt.indexOf(gone)] } },
          }
          const at = belt.indexOf(gone)
          belt[at] = tool
          yield { at: ['leave', 'hang'], say: `Leave the ${gone} behind and take the ${tool}. That is ${walked(walks)}.`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { now: [at] } } }
        }
        yield { at: 'end', say: `All jobs are done with ${walked(walks)}.`, vars: { walks }, jobs: { cells: tools, tone: { gone: range(0, tools.length) } }, belt: hang(belt, places) }
        return walks
      },
      code: {
        python: `
def fewest_walks(tools, places):
    belt, walks = set(), 0                             #@ begin
    for i, tool in enumerate(tools):
        if tool in belt:                               #@ there
            continue                                   #@ there
        walks += 1                                     #@ walk
        if len(belt) == places:
            crossed, j = set(), i + 1                  #@ ahead
            while j < len(tools) and len(crossed) < places - 1:  #@ ahead
                if tools[j] in belt:
                    crossed.add(tools[j])
                j += 1
            belt.remove(next(t for t in belt if t not in crossed))  #@ leave
        belt.add(tool)                                 #@ hang
    return walks                                       #@ end
`,
        js: `
function fewestWalks(tools, places) {
  const belt = new Set();                              //@ begin
  let walks = 0;                                       //@ begin
  for (let i = 0; i < tools.length; i++) {
    if (belt.has(tools[i])) continue;                  //@ there
    walks++;                                           //@ walk
    if (belt.size === places) {
      const crossed = new Set();                       //@ ahead
      for (let j = i + 1; j < tools.length && crossed.size < places - 1; j++) {   //@ ahead
        if (belt.has(tools[j])) crossed.add(tools[j]);
      }
      for (const t of belt) {                          //@ leave
        if (!crossed.has(t)) {                         //@ leave
          belt.delete(t);                              //@ leave
          break;
        }
      }
    }
    belt.add(tools[i]);                                //@ hang
  }
  return walks;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWalks(int[] tools, int places) {
    Set<Integer> belt = new HashSet<>();               //@ begin
    int walks = 0;                                     //@ begin
    for (int i = 0; i < tools.length; i++) {
      if (belt.contains(tools[i])) continue;           //@ there
      walks++;                                         //@ walk
      if (belt.size() == places) {
        Set<Integer> crossed = new HashSet<>();        //@ ahead
        for (int j = i + 1; j < tools.length && crossed.size() < places - 1; j++) {   //@ ahead
          if (belt.contains(tools[j])) crossed.add(tools[j]);
        }
        for (int t : belt) {                           //@ leave
          if (!crossed.contains(t)) {                  //@ leave
            belt.remove(t);                            //@ leave
            break;
          }
        }
      }
      belt.add(tools[i]);                              //@ hang
    }
    return walks;                                      //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int fewestWalks(const vector<int>& tools, int places) {
  const int n = tools.size();
  unordered_set<int> belt;                             //@ begin
  int walks = 0;                                       //@ begin
  for (int i = 0; i < n; i++) {
    if (belt.count(tools[i])) continue;                //@ there
    walks++;                                           //@ walk
    if ((int)belt.size() == places) {
      unordered_set<int> crossed;                      //@ ahead
      for (int j = i + 1; j < n && (int)crossed.size() < places - 1; j++) {   //@ ahead
        if (belt.count(tools[j])) crossed.insert(tools[j]);
      }
      for (int t : belt) {                             //@ leave
        if (!crossed.count(t)) {                       //@ leave
          belt.erase(t);                               //@ leave
          break;
        }
      }
    }
    belt.insert(tools[i]);                             //@ hang
  }
  return walks;                                        //@ end
}
`,
      },
    },
    {
      id: 'count-what-is-saved',
      name: 'Count the walks you can save',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'For each job whose tool was used before, all k − 1 hooks are looked at, when the belt has k places. With 200,000 jobs and 50,000 places that can be 10 billion looks.',
      idea: [
        'Turn the question round. Every job costs a walk, unless its tool has stayed on the belt since it was used last. So draw a range from each use of a tool to the next one. Keeping a tool over such a range saves one walk.',
        'During a job its own tool needs one place. For the tools that are only kept, one place less than the belt has is left. Think of these places as hooks: a hook can carry one range after the other.',
        'Go by the ends of the ranges. Put each one on the hook that has become free last, as long as that was before the range begins. If there is no such hook, this tool has to be fetched again.',
      ],
      right: 'Ranges that lie on hooks can all be kept at once, and every way to work keeps some set of ranges, so the most ranges mean the fewest walks. The range that ends first blocks a hook for the shortest time. If a best choice leaves it out, it can take the place of the one that stands in its way, which ends later. And the hook that was free last leaves the others open for ranges that begin early.',
      use: 'When you want to know how much a larger belt would save, or when keeping a tool has other rules than here.',
      views: { jobs: { type: 'row', label: 'tool for each job' }, ranges: { type: 'intervals', label: 'kept tools, a row for each hook' } },
      *steps({ tools, places }) {
        const n = tools.length, free = Array(places - 1).fill(0), bars = [], row = [], good = [], last = new Map()
        let saved = 0
        const draw = (now = -1) => ({ bars: [...bars], row: [...row], tone: now < 0 ? { good: [...good] } : { now: [now], good: good.filter((k) => k !== now) } })
        const jobs = (pair, j) => ({ cells: tools, tone: { now: [j], pair, gone: range(0, j).filter((k) => !pair.includes(k)) } })
        yield { at: 'begin', say: `During a job its own tool takes one place. So ${places === 1 ? 'no hook is' : places === 2 ? 'one hook is' : `${places - 1} hooks are`} left for tools that are only kept.`, vars: { saved }, jobs: { cells: tools }, ranges: draw() }
        for (let j = 0; j < n; j++) {
          const tool = tools[j], i = last.get(tool)
          last.set(tool, j)
          if (i === undefined) continue
          if (i === j - 1) {
            saved++
            yield { at: 'next', say: `The ${tool} is needed twice in a row. Nothing lies between, so no hook is needed. Saved: ${walked(saved)}.`, vars: { saved }, jobs: jobs([i], j) }
            continue
          }
          let best = -1
          for (let h = 0; h < free.length; h++) if (free[h] <= i + 1 && (best < 0 || free[h] > free[best])) best = h
          if (best < 0) {
            yield { at: 'look', say: `The ${tool} would have to hang over ${j - i - 1 === 1 ? 'the job' : `the ${j - i - 1} jobs`} between its two uses. ${places === 1 ? 'There is no hook' : 'No hook was free by then'}, so it is fetched again.`, vars: { saved }, jobs: jobs([i], j), ranges: draw() }
            continue
          }
          free[best] = j; saved++; bars.push([i + 1, j, String(tool)]); row.push(best); good.push(bars.length - 1)
          yield { at: ['look', 'keep'], say: `The ${tool} hangs on hook ${best + 1} over ${j - i - 1 === 1 ? 'the job' : `the ${j - i - 1} jobs`} between its two uses. Saved: ${walked(saved)}.`, vars: { saved }, jobs: jobs([i], j), ranges: draw(bars.length - 1) }
        }
        yield { at: 'end', say: `${n} jobs, ${saved} without a walk. So ${walked(n - saved)} remain.`, vars: { saved }, jobs: { cells: tools }, ranges: draw() }
        return n - saved
      },
      code: {
        python: `
def fewest_walks(tools, places):
    free, last = [0] * (places - 1), {}                #@ begin
    saved = 0                                          #@ begin
    for j, tool in enumerate(tools):
        i = last.get(tool)
        last[tool] = j
        if i is None:
            continue
        if i == j - 1:
            saved += 1                                 #@ next
            continue
        best = -1                                      #@ look
        for h in range(places - 1):                    #@ look
            if free[h] <= i + 1 and (best < 0 or free[h] > free[best]):  #@ look
                best = h
        if best >= 0:
            free[best] = j                             #@ keep
            saved += 1                                 #@ keep
    return len(tools) - saved                          #@ end
`,
        js: `
function fewestWalks(tools, places) {
  const free = new Array(places - 1).fill(0), last = new Map();   //@ begin
  let saved = 0;                                       //@ begin
  for (let j = 0; j < tools.length; j++) {
    const i = last.get(tools[j]);
    last.set(tools[j], j);
    if (i === undefined) continue;
    if (i === j - 1) {
      saved++;                                         //@ next
      continue;
    }
    let best = -1;                                     //@ look
    for (let h = 0; h < places - 1; h++) {             //@ look
      if (free[h] <= i + 1 && (best < 0 || free[h] > free[best])) best = h;   //@ look
    }
    if (best >= 0) {
      free[best] = j;                                  //@ keep
      saved++;                                         //@ keep
    }
  }
  return tools.length - saved;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWalks(int[] tools, int places) {
    int[] free = new int[places - 1];                  //@ begin
    Map<Integer, Integer> last = new HashMap<>();      //@ begin
    int saved = 0;                                     //@ begin
    for (int j = 0; j < tools.length; j++) {
      Integer i = last.put(tools[j], j);
      if (i == null) continue;
      if (i == j - 1) {
        saved++;                                       //@ next
        continue;
      }
      int best = -1;                                   //@ look
      for (int h = 0; h < places - 1; h++) {           //@ look
        if (free[h] <= i + 1 && (best < 0 || free[h] > free[best])) best = h;   //@ look
      }
      if (best >= 0) {
        free[best] = j;                                //@ keep
        saved++;                                       //@ keep
      }
    }
    return tools.length - saved;                       //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int fewestWalks(const vector<int>& tools, int places) {
  vector<int> free(places - 1, 0);                     //@ begin
  unordered_map<int, int> last;                        //@ begin
  int saved = 0;                                       //@ begin
  for (int j = 0; j < (int)tools.size(); j++) {
    auto seen = last.find(tools[j]);
    int i = seen == last.end() ? -1 : seen->second;
    last[tools[j]] = j;
    if (i < 0) continue;
    if (i == j - 1) {
      saved++;                                         //@ next
      continue;
    }
    int best = -1;                                     //@ look
    for (int h = 0; h < places - 1; h++) {             //@ look
      if (free[h] <= i + 1 && (best < 0 || free[h] > free[best])) best = h;   //@ look
    }
    if (best >= 0) {
      free[best] = j;                                  //@ keep
      saved++;                                         //@ keep
    }
  }
  return tools.size() - saved;                         //@ end
}
`,
      },
    },
    {
      id: 'heap-of-next-uses',
      name: 'A heap with the next use of each tool',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each job puts one number into the heap and takes out one at most. With 200,000 numbers that is up to 18 levels each time, a few million steps in all.',
      idea: [
        'The tool to leave is the one whose next use is latest. So work out beforehand, for each job, when its tool is needed again. Going from the back to the front, a map knows the last place where each tool was seen.',
        'Then do the jobs. After each one put the next use of its tool into a heap with the largest number on top. When a place is needed, the top names the job, and that job names the tool to leave.',
        'If a tool never comes again, give it a number behind the end of the list: n plus the place where it was used. Then it is later than all others, and the number still leads to the tool.',
      ],
      right: 'The heap also holds old numbers, of tools that were used again since. But such a number is a job that lies behind you, while each tool on the belt has a number that is still ahead. So with a full belt an old number can never be on top, and nobody has to look for it. And leaving the tool that is needed latest is safe: a plan that leaves another one has to walk for that one first, and can be brought back to your belt with the same walk.',
      use: 'Always when the whole list is known. It is also the measure for stores that do not know the future: no rule can do with fewer walks.',
      views: { jobs: { type: 'grid', label: 'tool for each job, below when it comes again' }, belt: { type: 'row', label: 'belt' }, heap: { type: 'heap', label: 'next uses, the latest on top' } },
      *steps({ tools, places }) {
        const n = tools.length, again = Array(n), seen = new Map(), belt = [], heap = []
        for (let i = n - 1; i >= 0; i--) { again[i] = seen.get(tools[i]) ?? n + i; seen.set(tools[i], i) }
        let walks = 0, hits = 0
        const comes = (i) => (again[i] < n ? `It is needed again at ${again[i]}` : `It never comes again, so its number is ${n} + ${i} = ${n + i}`)
        const jobs = (i, pair = []) => ({ rows: [tools, again], top: range(0, n), tone: i < 0 ? {} : { now: [[0, i], [1, i]], gone: range(0, i).flatMap((k) => (pair.includes(k) ? [] : [[0, k], [1, k]])), pair: pair.map((k) => [0, k]) } })
        const never = again.findIndex((a) => a >= n)
        yield { at: 'note', say: `Note for each job, counted from 0, when its tool is needed again. ${tools[never]} does not come again after job ${never}, so it gets ${n} + ${never}, later than every job.`, vars: {}, jobs: jobs(-1), belt: hang(belt, places), heap: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const tool = tools[i], at = belt.indexOf(tool)
          if (at >= 0) {
            const put = add(heap, again[i])
            yield { at: 'put', say: `Job ${i}: the ${tool} hangs on the belt. ${comes(i)}.${hits++ ? '' : ` The old ${i} may stay in the heap, it is not in the way.`}`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { good: [at] } }, heap: { cells: [...heap], tone: { now: [put] } } }
            continue
          }
          walks++
          if (belt.length < places) {
            belt.push(tool)
            const put = add(heap, again[i])
            yield { at: ['walk', 'hang', 'put'], say: `Job ${i}: fetch the ${tool}, there is a free place. ${comes(i)}, and that goes into the heap.`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { now: [belt.length - 1] } }, heap: { cells: [...heap], tone: { now: [put] } } }
            continue
          }
          const late = heap[0], gone = tools[late % n], place = belt.indexOf(gone)
          yield { at: ['walk'], say: `Job ${i} needs the ${tool}, and the belt is full. On top is ${late}: ${late < n ? `job ${late} needs the ${gone}, later than all others on the belt.` : `that is the ${gone}, which never comes again.`}`, vars: { tool, walks }, jobs: jobs(i, late < n ? [late] : []), belt: { ...hang(belt, places), tone: { bad: [place] } }, heap: { cells: [...heap], tone: { bad: [0] } } }
          takeTop(heap)
          belt[place] = tool
          const put = add(heap, again[i])
          yield { at: ['leave', 'hang', 'put'], say: `Leave the ${gone}, take the ${tool} and put its next use, ${again[i]}, into the heap. That is ${walked(walks)}.`, vars: { tool, walks }, jobs: jobs(i), belt: { ...hang(belt, places), tone: { now: [place] } }, heap: { cells: [...heap], tone: { now: [put] } } }
        }
        yield { at: 'end', say: `The list is done, with ${walked(walks)}.`, vars: { walks }, jobs: jobs(-1), belt: hang(belt, places), heap: { cells: [...heap] } }
        return walks
      },
      code: {
        python: `
from heapq import heappush, heappop

def fewest_walks(tools, places):
    n, seen = len(tools), {}                           #@ note
    again = [0] * n                                    #@ note
    for i in range(n - 1, -1, -1):                     #@ note
        again[i] = seen.get(tools[i], n + i)           #@ note
        seen[tools[i]] = i                             #@ note
    belt, heap, walks = set(), [], 0
    for i, tool in enumerate(tools):
        if tool not in belt:
            walks += 1                                 #@ walk
            if len(belt) == places:
                late = -heappop(heap)                  #@ leave
                belt.remove(tools[late % n])           #@ leave
            belt.add(tool)                             #@ hang
        heappush(heap, -again[i])                      #@ put
    return walks                                       #@ end
`,
        js: `
function fewestWalks(tools, places) {
  const n = tools.length, seen = new Map();            //@ note
  const again = new Array(n);                          //@ note
  for (let i = n - 1; i >= 0; i--) {                   //@ note
    again[i] = seen.get(tools[i]) ?? n + i;            //@ note
    seen.set(tools[i], i);                             //@ note
  }
  const belt = new Set(), heap = [];
  let walks = 0;
  for (let i = 0; i < n; i++) {
    if (!belt.has(tools[i])) {
      walks++;                                         //@ walk
      if (belt.size === places) {
        const late = takeTop(heap);                    //@ leave
        belt.delete(tools[late % n]);                  //@ leave
      }
      belt.add(tools[i]);                              //@ hang
    }
    add(heap, again[i]);                               //@ put
  }
  return walks;                                        //@ end
}

function add(heap, x) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up] >= x) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = x;
}

function takeTop(heap) {
  const top = heap[0], x = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    if (kid + 1 < n && heap[kid + 1] > heap[kid]) kid++;
    if (heap[kid] <= x) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = x;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWalks(int[] tools, int places) {
    int n = tools.length, walks = 0;                   //@ note
    Map<Integer, Integer> seen = new HashMap<>();      //@ note
    int[] again = new int[n];                          //@ note
    for (int i = n - 1; i >= 0; i--) {                 //@ note
      again[i] = seen.getOrDefault(tools[i], n + i);   //@ note
      seen.put(tools[i], i);                           //@ note
    }
    Set<Integer> belt = new HashSet<>();
    PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
    for (int i = 0; i < n; i++) {
      if (!belt.contains(tools[i])) {
        walks++;                                       //@ walk
        if (belt.size() == places) {
          int late = heap.poll();                      //@ leave
          belt.remove(tools[late % n]);                //@ leave
        }
        belt.add(tools[i]);                            //@ hang
      }
      heap.add(again[i]);                              //@ put
    }
    return walks;                                      //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestWalks(const vector<int>& tools, int places) {
  const int n = tools.size();                          //@ note
  unordered_map<int, int> seen;                        //@ note
  vector<int> again(n);                                //@ note
  for (int i = n - 1; i >= 0; i--) {                   //@ note
    auto next = seen.find(tools[i]);                   //@ note
    again[i] = next == seen.end() ? n + i : next->second;   //@ note
    seen[tools[i]] = i;                                //@ note
  }
  unordered_set<int> belt;
  priority_queue<int> heap;
  int walks = 0;
  for (int i = 0; i < n; i++) {
    if (!belt.count(tools[i])) {
      walks++;                                         //@ walk
      if ((int)belt.size() == places) {
        belt.erase(tools[heap.top() % n]);             //@ leave
        heap.pop();                                    //@ leave
      }
      belt.insert(tools[i]);                           //@ hang
    }
    heap.push(again[i]);                               //@ put
  }
  return walks;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves the tool that was used longest ago',
      js: `
function fewestWalks(tools, places) {
  const belt = new Map();
  let walks = 0;
  for (const tool of tools) {
    if (belt.has(tool)) {
      belt.delete(tool);
    } else {
      walks++;
      if (belt.size === places) belt.delete(belt.keys().next().value);
    }
    belt.set(tool, true);
  }
  return walks;
}
`,
    },
    {
      name: 'Leaves the tool that came first',
      js: `
function fewestWalks(tools, places) {
  const belt = new Set();
  let walks = 0;
  for (const tool of tools) {
    if (belt.has(tool)) continue;
    walks++;
    if (belt.size === places) belt.delete(belt.keys().next().value);
    belt.add(tool);
  }
  return walks;
}
`,
    },
    {
      name: 'Leaves the tool that is needed least often',
      js: `
function fewestWalks(tools, places) {
  const left = new Map(), belt = new Set();
  let walks = 0;
  for (const tool of tools) left.set(tool, (left.get(tool) ?? 0) + 1);
  for (const tool of tools) {
    if (!belt.has(tool)) {
      walks++;
      if (belt.size === places) {
        let rare = null;
        for (const t of belt) if (rare === null || left.get(t) < left.get(rare)) rare = t;
        belt.delete(rare);
      }
      belt.add(tool);
    }
    left.set(tool, left.get(tool) - 1);
  }
  return walks;
}
`,
    },
    {
      name: 'Takes a tool that never comes again for the next one',
      js: `
function fewestWalks(tools, places) {
  const belt = new Set();
  let walks = 0;
  for (let i = 0; i < tools.length; i++) {
    if (belt.has(tools[i])) continue;
    walks++;
    if (belt.size === places) {
      let late = null;
      for (const t of belt) if (late === null || tools.indexOf(t, i) > tools.indexOf(late, i)) late = t;
      belt.delete(late);
    }
    belt.add(tools[i]);
  }
  return walks;
}
`,
    },
    {
      name: 'Forgets to note the next use again',
      js: `
function fewestWalks(tools, places) {
  const belt = new Map();
  let walks = 0;
  for (let i = 0; i < tools.length; i++) {
    if (belt.has(tools[i])) continue;
    walks++;
    if (belt.size === places) {
      let late = null;
      for (const [t, use] of belt) if (late === null || use > belt.get(late)) late = t;
      belt.delete(late);
    }
    const next = tools.indexOf(tools[i], i + 1);
    belt.set(tools[i], next < 0 ? Infinity : next);
  }
  return walks;
}
`,
    },
    {
      name: 'Counts the different tools',
      js: `
function fewestWalks(tools, places) {
  return new Set(tools).size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Judging by the past', text: 'What was used longest ago is a good guess when nobody knows the list. Here you know it, and a tool that rested all morning may be the very next one.', wrong: 'Leaves the tool that was used longest ago', shows: { tools: [6, 1, 4, 6, 1], places: 2 } },
    { title: 'Counting how often instead of asking when', text: 'A tool that comes three times in the evening does not help you now. Leave it, and fetch it once in the evening. One that is needed once, but soon, is worth more.', wrong: 'Leaves the tool that is needed least often', shows: { tools: [9, 4, 6, 4, 6, 9, 9, 9], places: 2 } },
    { title: 'A −1 for "never again"', text: 'Searches answer −1 when nothing is found. Compared as a number that is earlier than every job, so the tools nobody needs any more stay on the belt for ever. Give them a number behind the end of the list.', wrong: 'Takes a tool that never comes again for the next one', shows: { tools: [5, 2, 7, 5, 7], places: 2 } },
    { title: 'An old note on the next use', text: 'As soon as a tool has been used, the time of its next use changes, also when no walk was needed. Put the new time into the heap after every job, not only after a walk.', wrong: 'Forgets to note the next use again', shows: { tools: [6, 2, 9, 2, 6, 9], places: 2 } },
  ],
  questions: [
    { q: 'Why does nobody use this rule in a computer?', a: 'Because a computer does not know which page or file will be asked for next. The rule still has its use there: run it afterwards on a recorded list, and you see how far your own rule is from the best possible one.' },
    { q: 'Does it help to fetch a tool before it is needed?', a: 'No. A walk brings one tool, so fetching it earlier saves nothing and only takes a place from another tool. Any plan that does so can wait with this walk until the tool is needed.' },
    { q: 'Two tools never come again. Which one do I leave?', a: 'Either. Both are of no use any more, and the number of walks is the same. In the code the one that was used later goes first, only because its number is larger.' },
    { q: 'What if some tools are heavier to fetch than others?', a: 'Then the rule fails, because a light tool that is needed soon may be the better one to leave. With a price for each tool it becomes a question of ranges with values on a few hooks, and a cheapest flow answers it.' },
    { q: 'Why does the heap not have to be cleaned?', a: 'An old number belongs to a job that is done, so it is smaller than all numbers of the tools on the belt. It sinks below them. The heap gets as long as the list at most, and that is fine for 200,000 jobs.' },
  ],
  related: ['store-that-forgets-what-was-used-longest-ago', 'fewest-stops-for-fuel', 'most-ranges-without-overlap', 'shortest-code-for-letters'],
}
