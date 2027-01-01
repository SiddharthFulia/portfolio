const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nth = (k) => `${k}${[11, 12, 13].includes(k % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
const pictures = (k) => (k === 1 ? '1 picture' : `${k} pictures`)
const change = (kind, x) => (kind === 1 ? `+${x}` : `-${x}`)
// What hangs on the wall of each plan, by number
const wallsOf = (steps) => {
  const walls = [[]]
  for (const [kind, p, x] of steps) {
    if (kind < 3) walls.push([...walls[p].filter((y) => y !== x), ...(kind === 1 ? [x] : [])].sort((a, b) => a - b))
  }
  return walls
}
const answerOf = (wall, kind, x) => (kind === 4 ? wall.filter((y) => y < x).length : wall[x - 1] ?? -1)
// A line for each plan, a column for each picture that is named anywhere. `marks` are [plan, picture].
const table = (steps, plans, marks = {}) => {
  const all = [...new Set(steps.filter(([kind]) => kind < 3).map(([, , x]) => x))].sort((a, b) => a - b), walls = wallsOf(steps)
  return {
    left: range(0, plans).map((p) => `plan ${p}`),
    rows: range(0, plans).map((p) => all.map((x) => (walls[p].includes(x) ? x : ''))),
    tone: Object.fromEntries(Object.entries(marks).map(([t, cells]) => [t, cells.map(([p, x]) => [p, all.indexOf(x)])])),
  }
}

export default {
  rank: 13016,
  title: 'Search tree with all its versions',
  also: ['persistent segment tree', 'persistent ordered set', 'k-th smallest in any version'],
  level: 'very hard',
  sections: ['design', 'range-queries'],
  parts: { 'search-trees': 'trees-that-split-and-join', design: 'undo-and-versions', 'range-queries': 'count-and-rank' },
  tags: ['tree', 'design', 'segment tree', 'fenwick tree'],
  topics: ['trees', 'segment-trees'],
  about: 'A museum changes its plans for a wall and keeps every old one. Ask any of them which picture hangs at a place.',

  task: [
    'A museum makes plans for a wall. Each picture has a number, and in every plan the pictures hang by their numbers, the smallest on the left. Plan 0 is the empty wall. A change takes an older plan and makes a new one from it, and the older plan stays as it is. The new plans get the numbers 1, 2, 3 and so on.',
    'Each step has three numbers. `[1, p, x]` makes a plan like `p`, but with picture `x`. `[2, p, x]` makes a plan like `p`, but without `x`. If that changes nothing, the new plan looks like `p` and still gets its number.',
    '`[3, p, k]` asks for the number of the `k`-th picture from the left in plan `p`, or -1 if fewer hang there. `[4, p, x]` asks how many pictures in plan `p` have a smaller number than `x`. Return all answers in the order of the questions.',
  ],
  call: {
    name: 'askThePlans',
    takes: {
      steps: { type: 'int[][]', label: 'Steps', min: 0, max: 100000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ steps }) {
      let plans = 1
      for (const step of steps) {
        const [kind, p, x] = step
        if (step.length !== 3 || kind < 1 || kind > 4) return 'Each step has three numbers, and the first one is 1, 2, 3 or 4.'
        if (p >= plans) return `There is no plan ${p} yet when it is used.`
        if (x < 1) return 'The third number of a step is at least 1.'
        if (kind < 3) plans++
      }
    },
  },
  examples: [
    { in: { steps: [[1, 0, 5], [1, 1, 2], [3, 2, 2], [1, 1, 7], [3, 3, 2], [2, 2, 5], [3, 4, 2], [4, 2, 6]] }, out: [5, 7, -1, 2], why: 'Plan 1 shows 5, plan 2 shows 2 and 5, plan 3 shows 5 and 7, and plan 4 only 2. Plan 2 is asked again at the end and still has both of its pictures.' },
    { in: { steps: [[1, 0, 3], [1, 1, 3], [2, 0, 3], [3, 2, 1], [3, 3, 1]] }, out: [3, -1], why: '3 hangs in plan 1 already, so plan 2 looks the same. Plan 3 is the empty wall without 3, so it is empty too.' },
    { in: { steps: [[1, 0, 4], [1, 1, 9], [4, 2, 9], [4, 2, 10], [4, 0, 10]] }, out: [1, 2, 0], why: 'Plan 2 shows 4 and 9. Only 4 is smaller than 9, but both are smaller than 10. In plan 0 nothing hangs.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'If every plan were written down in full, 100,000 plans could hold 5 billion pictures.' },
    { is: 'Pictures and places from 1 to 100,000', so: 'The range is known and small: 17 times halved, and a single number is left.' },
  ],
  hints: [
    'How much of a wall is different after one change? Everything else could belong to both plans, if nobody ever changes it.',
    'Take a tree over the numbers 1 to 100,000 that halves the range at each node and stores how many pictures hang below. Which of its nodes change if one picture comes or goes?',
    'Never change a node that an older plan uses. Make new ones for the way from the top down to the picture, and let each of them point to the old node on the other side. A plan is then nothing but its top.',
  ],
  asks: {
    views: { walls: { type: 'grid', label: 'what hangs in each plan', look: 'table' }, out: { type: 'row', label: 'answers', index: false } },
    *steps({ steps }) {
      yield { say: 'Plan 0 is the empty wall. The first step takes it and hangs up picture 5. That is plan 1.', walls: table(steps, 2, { now: [[1, 5]] }), out: { cells: [] } }
      yield { say: 'Plan 2 is plan 1 with picture 2 as well. Its 2nd picture from the left is 5.', walls: table(steps, 3, { now: [[2, 2]], good: [[2, 5]] }), out: { cells: [5] } }
      yield { say: 'Plan 3 is made from plan 1 again, so 2 does not hang there. Its 2nd picture is 7.', walls: table(steps, 4, { bad: [[3, 2]], good: [[3, 7]] }), out: { cells: [5, 7] } }
      yield { say: 'Plan 4 is plan 2 without 5. Only one picture is left, and for the 2nd one the answer is -1.', walls: table(steps, 5, { bad: [[4, 5]] }), out: { cells: [5, 7, -1] } }
      yield { say: 'Plan 2 has not changed by that. Two of its pictures have a smaller number than 6.', walls: table(steps, 5, { good: [[2, 2], [2, 5]] }), out: { cells: [5, 7, -1, 2] } }
    },
  },
  hidden: [
    { name: 'Nothing but the empty wall', in: { steps: [[3, 0, 1]] }, breaks: 'Looking for a picture where none hangs. The empty wall has no 1st one either.', catches: ['Takes the last picture if there are too few'] },
    { name: 'The older plan once more', in: { steps: [[1, 0, 8], [2, 1, 8], [3, 1, 1], [3, 2, 1]] }, breaks: 'Changing something that an older plan still uses. 8 is taken down in plan 2, but in plan 1 it goes on hanging.', catches: ['Changes the older plan too'] },
    { name: 'Two plans from the same one', in: { steps: [[1, 0, 6], [1, 1, 3], [1, 1, 9], [3, 3, 1], [3, 2, 2]] }, breaks: 'Making each plan from the one before it. Plan 3 comes from plan 1, where 3 never hung.', catches: ['Makes each plan from the last one'] },
    { name: 'A plan that changes nothing', in: { steps: [[1, 0, 4], [1, 1, 4], [1, 1, 2], [3, 2, 1]] }, breaks: 'Leaving out a plan because it looks like an older one. Then all later plans have the wrong number.', catches: ['Gives no number if nothing changes', 'Changes the older plan too'] },
    { name: 'The same picture twice', in: { steps: [[1, 0, 4], [1, 1, 4], [1, 2, 7], [3, 3, 2], [4, 3, 7]] }, breaks: 'Counting a picture twice that was hung up twice. There is only one with the number 4.', catches: ['Hangs the same picture twice'] },
    { name: 'Taking down what is not there', in: { steps: [[1, 0, 3], [2, 1, 1], [1, 2, 5], [4, 3, 10], [3, 3, 2]] }, breaks: 'Counting one picture less although 1 never hung there. Then plan 3 seems to have only one.', catches: ['Takes down what is not there'] },
    { name: 'The number itself', in: { steps: [[1, 0, 7], [4, 1, 7], [4, 1, 8]] }, breaks: 'Counting picture 7 among those that are smaller than 7.', catches: ['Counts the number itself'] },
    { name: 'Down and up again', in: { steps: [[1, 0, 5], [2, 1, 5], [1, 2, 5], [3, 3, 1], [3, 2, 1]] }, breaks: 'Letting an early change win over a later one for the same picture.', catches: ['Believes the oldest change'] },
    { name: 'Back to an old plan', in: { steps: [[1, 0, 2], [1, 1, 4], [1, 2, 6], [2, 0, 4], [1, 4, 3], [4, 5, 7], [3, 5, 1]] }, breaks: 'Going on from the newest plan. Plan 4 begins with the empty wall again, so plan 5 shows nothing but 3.', catches: ['Makes each plan from the last one'] },
    { name: 'Up twice, down once', in: { steps: [[1, 0, 6], [1, 1, 6], [1, 2, 8], [3, 3, 2], [2, 3, 6], [4, 4, 9]] }, breaks: 'Keeping a second 6. After it is taken down once, only 8 is left.', catches: ['Hangs the same picture twice'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Writing every plan down in full, and mixing up which plan comes from which.' },
    { name: 'Largest size, one long line of plans', size: 100000, make: 'worst', breaks: 'Going back through the changes. Each of 50,000 questions has 50,000 changes behind it.', catches: ['back-through-the-changes'] },
    { name: 'Largest size, the same ten up and down', size: 100000, make: (r, n) => ({ steps: range(0, n).map((i) => (i < n >> 1 ? [1 + (Math.floor(i / 10) % 2), i, (i % 10) * 9999 + 1] : [r.int(3, 4), n >> 1, r.int(1, 12)])) }), breaks: 'Going back until every picture is settled. Only ten are ever named, but nobody knows that before the end of the way.', catches: ['back-through-the-changes'] },
    { name: 'Largest size, many plans from one', size: 100000, make: (r, n) => {
      const full = Math.max(1, Math.floor(n * 0.3)), all = r.shuffle(range(1, 100001))
      let plans = full
      return { steps: range(0, n).map((i) => {
        if (i < full) return [1, i, all[i]]
        if ((i - full) % 2) return [r.int(3, 4), plans, r.int(1, full)]
        plans++
        return [r.int(1, 2), full, all[r.int(0, full + 50)]]
      }) }
    }, breaks: 'Copying the wall for every plan. 35,000 plans come from one with 30,000 pictures.', catches: ['back-through-the-changes'] },
    { name: 'Largest size, changes only', size: 100000, make: (r, n) => ({ steps: [...r.shuffle(range(1, 100001)).slice(0, n - 1).map((x, i) => [1, i, x]), [4, n - 1, 100000]] }), breaks: 'Too little room for new nodes, or recursion from plan to plan. Each of the 99,999 plans hangs below the one before.' },
  ],
  random(r, n = r.int(1, 8)) {
    const few = n < 20, top = few ? r.pick([3, 9]) : 100000
    let plans = 0
    return { steps: range(0, n).map((i) => {
      const p = r.chance(few ? 0.5 : 0.9) ? plans : r.int(0, plans)
      if (i === n - 1 || r.chance(few ? 0.35 : 0.5)) return [r.int(3, 4), p, r.int(1, few ? top : r.chance(0.5) ? 100 : top)]
      plans++
      return [r.chance(0.65) ? 1 : 2, p, r.int(1, top)]
    }) }
  },
  worst(n) {
    const half = n >> 1
    return { steps: range(0, n).map((i) => (i < half ? [1, i, ((i * 7919) % 100000) + 1] : [3 + (i % 2), half, ((i * 31) % Math.max(1, half)) + 1])) }
  },

  approaches: [
    {
      id: 'back-through-the-changes',
      name: 'Keep the changes and go back through them',
      time: 'O(q² · log q)', growth: false, space: 'O(q)',
      cost: 'A change is only a note. But a question goes back to plan 0 and then sorts what it has found. With 50,000 changes before 50,000 questions that makes 2.5 billion steps without the sorting.',
      idea: [
        'For each plan note three things: which plan it was made from, whether a picture came or went, and its number.',
        'For a question go back from plan to plan until you reach plan 0. For every picture only the first note you meet counts, because it is the latest. Collect those that hang, and then sort or count them.',
      ],
      right: 'Plans differ only by the changes on the way from plan 0. If a picture is named several times on this way, the last time decides whether it hangs. Going backwards, that is the first one met. A picture that is never named does not hang, because plan 0 is empty.',
      use: 'When changes are many and questions are few. It needs the least memory of all ways.',
      views: { notes: { type: 'grid', label: 'a note for each plan', look: 'table' }, wall: { type: 'row', label: 'the wall that is asked for', index: false }, out: { type: 'row', label: 'answers so far', index: false } },
      *steps({ steps }) {
        const made = [[0, 0, 0]], out = []
        const notes = (tone = {}) => ({ top: made.map((_, p) => p), left: ['from', 'change'], rows: [made.map(([p], i) => (i ? p : '')), made.map(([, kind, x], i) => (i ? change(kind, x) : ''))], tone: Object.fromEntries(Object.entries(tone).map(([t, ps]) => [t, ps.flatMap((p) => [[0, p], [1, p]])])) })
        yield { at: 'begin', say: 'Plan 0 is the empty wall. Nothing needs to be noted for it.', notes: notes(), wall: { cells: [] }, out: { cells: [] } }
        for (const [kind, plan, x] of steps) {
          if (kind < 3) {
            made.push([plan, kind, x])
            yield { at: 'note', say: `Plan ${made.length - 1} is made from plan ${plan}, and picture ${x} ${kind === 1 ? 'comes' : 'goes'}. Only that is noted.`, notes: notes({ now: [made.length - 1] }), wall: { cells: [] }, out: { cells: [...out] } }
            continue
          }
          const seen = new Set(), wall = [], counts = [], old = []
          for (let p = plan; p; p = made[p][0]) {
            const [, came, picture] = made[p]
            if (seen.has(picture)) { old.push(p); continue }
            seen.add(picture)
            counts.push(p)
            if (came === 1) wall.push(picture)
          }
          wall.sort((a, b) => a - b)
          const answer = answerOf(wall, kind, x), what = wall.length ? `${listed(wall)} ${wall.length === 1 ? 'hangs' : 'hang'} there` : 'nothing hangs there'
          out.push(answer)
          yield { at: ['ask', ...(plan ? ['back', 'news'] : []), ...(wall.length ? ['hangs'] : []), kind === 4 ? 'fewer' : 'sort'], say: `${plan ? `Back from plan ${plan} to plan 0` : 'This is plan 0'}: ${what}. ${kind === 4 ? `${answer || 'None'} of them ${answer === 1 ? 'is' : 'are'} smaller than ${x}.` : answer < 0 ? `There is no ${nth(x)} picture: -1.` : `The ${nth(x)} picture is ${answer}.`}`.replace('nothing hangs there. None of them are', 'nothing hangs there. So 0 are'), notes: notes({ pair: counts, gone: old }), wall: { cells: wall, tone: { good: kind === 4 ? range(0, answer) : answer < 0 ? [] : [x - 1] } }, out: { cells: [...out], tone: { now: [out.length - 1] } } }
        }
        yield { at: 'done', say: out.length ? `All steps are done. Return ${out.length === 1 ? 'the only answer' : `the ${out.length} answers`}.` : 'Nobody has asked anything, so the list stays empty.', notes: notes(), wall: { cells: [] }, out: { cells: [...out], tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def ask_the_plans(steps):
    made, out = [(0, 0, 0)], []                    #@ begin
    seen = [0] * (max(x for _, _, x in steps) + 1)   #@ begin
    for now, (kind, plan, x) in enumerate(steps, 1):
        if kind < 3:
            made.append((plan, kind, x))           #@ note
            continue
        wall = []                                  #@ ask
        while plan:
            plan, change, picture = made[plan]     #@ back
            if seen[picture] != now:               #@ back
                seen[picture] = now                #@ news
                if change == 1:                    #@ news
                    wall.append(picture)           #@ hangs
        if kind == 4:
            out.append(sum(picture < x for picture in wall))   #@ fewer
        else:
            wall.sort()                            #@ sort
            out.append(wall[x - 1] if x <= len(wall) else -1)   #@ sort
    return out                                     #@ done
`,
        js: `
function askThePlans(steps) {
  const made = [[0, 0, 0]], out = [], seen = [];   //@ begin
  steps.forEach(([kind, start, x], now) => {
    if (kind < 3) {
      made.push([start, kind, x]);                 //@ note
      return;
    }
    const wall = [];                               //@ ask
    for (let plan = start; plan; plan = made[plan][0]) {
      const change = made[plan][1], picture = made[plan][2];   //@ back
      if (seen[picture] !== now) {                 //@ back
        seen[picture] = now;                       //@ news
        if (change === 1) {                        //@ news
          wall.push(picture);                      //@ hangs
        }
      }
    }
    if (kind === 4) {
      out.push(wall.filter((picture) => picture < x).length);   //@ fewer
    } else {
      wall.sort((a, b) => a - b);                  //@ sort
      out.push(x <= wall.length ? wall[x - 1] : -1);   //@ sort
    }
  });
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] askThePlans(int[][] steps) {
    int[][] made = new int[steps.length + 1][];
    int[] seen = new int[100001], wall = new int[steps.length], out = new int[steps.length];
    int plans = 1, answers = 0, now = 0;           //@ begin
    for (int[] step : steps) {
      int kind = step[0], plan = step[1], x = step[2];
      now++;
      if (kind < 3) {
        made[plans++] = step;                      //@ note
        continue;
      }
      int size = 0, fewer = 0;                     //@ ask
      for (; plan > 0; plan = made[plan][1]) {
        int change = made[plan][0], picture = made[plan][2];   //@ back
        if (seen[picture] != now) {                //@ back
          seen[picture] = now;                     //@ news
          if (change == 1) {                       //@ news
            wall[size++] = picture;                //@ hangs
            if (picture < x) fewer++;              //@ hangs
          }
        }
      }
      if (kind == 4) {
        out[answers++] = fewer;                    //@ fewer
      } else {
        Arrays.sort(wall, 0, size);                //@ sort
        out[answers++] = x <= size ? wall[x - 1] : -1;   //@ sort
      }
    }
    return Arrays.copyOf(out, answers);            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> askThePlans(const vector<vector<int>>& steps) {
  vector<vector<int>> made = {{0, 0, 0}};          //@ begin
  vector<int> seen(100001), out;                   //@ begin
  int now = 0;
  for (const auto& step : steps) {
    int kind = step[0], plan = step[1], x = step[2];
    now++;
    if (kind < 3) {
      made.push_back(step);                        //@ note
      continue;
    }
    vector<int> wall;                              //@ ask
    for (; plan; plan = made[plan][1]) {
      int change = made[plan][0], picture = made[plan][2];   //@ back
      if (seen[picture] != now) {                  //@ back
        seen[picture] = now;                       //@ news
        if (change == 1) {                         //@ news
          wall.push_back(picture);                 //@ hangs
        }
      }
    }
    if (kind == 4) {
      out.push_back(count_if(wall.begin(), wall.end(), [&](int y) { return y < x; }));   //@ fewer
    } else {
      sort(wall.begin(), wall.end());              //@ sort
      out.push_back(x <= (int)wall.size() ? wall[x - 1] : -1);   //@ sort
    }
  }
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'one-walk-through-all-plans',
      name: 'One wall, and a walk through all plans',
      time: 'O((q + m) · log m)', growth: false, space: 'O(q + m)',
      cost: 'Each change is made once and undone once, and each question is answered once. With q = 100,000 steps and numbers up to m = 100,000 each of them takes at most 17 steps in the table of sums.',
      idea: [
        'All questions are known from the beginning, so nobody forces you to answer them in their order. Hang every plan below the one it was made from. That gives a tree with plan 0 on top.',
        'Walk through this tree with a single real wall. On the way down make the change, answer all questions about this plan, and go on to the plans made from it. On the way back undo the change.',
        'For the wall take a table of partial sums over the numbers, a Fenwick tree. It counts the smaller ones in 17 steps, and it finds the k-th in 17 steps by taking large jumps first.',
      ],
      right: 'When the walk stands at a plan, exactly the changes on the way from plan 0 are made, since everything beside this way has been undone. That is how the plan is defined. And each plan is visited once, because it was made from exactly one other.',
      use: 'When all questions are there before the first answer is needed. It takes little memory and is quick.',
      views: { plans: { type: 'tree', label: 'which plan was made from which' }, wall: { type: 'row', label: 'the one wall', index: false }, out: { type: 'row', label: 'answers by question', index: false } },
      *steps({ steps }) {
        const then = [[]], made = [], parent = [], out = steps.map(() => '?'), todo = [], finished = []
        steps.forEach(([kind, plan], i) => { then[plan].push(i); if (kind < 3) { made[i] = then.length; parent[then.length] = i; then.push([]) } })
        const kids = then.map((list) => list.filter((i) => steps[i][0] < 3).map((i) => made[i])), notes = Object.fromEntries(range(1, then.length).map((p) => [p, change(steps[parent[p]][0], steps[parent[p]][2])]))
        const plans = (tone = {}) => ({ cells: then.map((_, p) => p), kids, root: 0, notes, tone: { gone: [...finished], ...tone } }), asked = steps.map((_, i) => i).filter((i) => steps[i][0] > 2)
        const answers = (tone = {}) => ({ cells: asked.map((i) => out[i]), tone })
        let wall = []
        const hang = (x) => { wall = wall.includes(x) ? wall.filter((y) => y !== x) : [...wall, x].sort((a, b) => a - b) }
        function* visit(plan) {
          for (const i of then[plan]) {
            const [kind, , x] = steps[i]
            if (kind < 3) { todo.push([i, plan]); continue }
            out[i] = answerOf(wall, kind, x)
            yield { at: 'ask', say: `A question about plan ${plan}: ${kind === 4 ? `${out[i]} of its pictures ${out[i] === 1 ? 'is' : 'are'} smaller than ${x}.` : out[i] < 0 ? `a ${nth(x)} picture does not exist, so -1.` : `the ${nth(x)} picture is ${out[i]}.`}`, plans: plans({ now: [plan] }), wall: { cells: wall, tone: { good: kind === 4 ? range(0, out[i]) : out[i] < 0 ? [] : [x - 1] } }, out: answers({ now: [asked.indexOf(i)] }) }
          }
        }
        yield { at: 'sort', say: `Hang every plan below the one it was made from. ${asked.length ? 'The questions wait at their plans.' : 'There are no questions.'}`, plans: plans(), wall: { cells: [] }, out: answers() }
        yield* visit(0)
        while (todo.length) {
          const [i, from] = todo.pop()
          if (i < 0) {
            hang(-i)
            finished.push(from)
            yield { at: 'undo', say: `Everything below plan ${from} is done. Undo its change: ${-i} ${wall.includes(-i) ? 'hangs again' : 'is taken down'}.`, plans: plans(), wall: { cells: wall, tone: { now: wall.includes(-i) ? [wall.indexOf(-i)] : [] } }, out: answers() }
            continue
          }
          const [kind, , x] = steps[i], real = wall.includes(x) !== (kind === 1)
          if (real) { hang(x); todo.push([-x, made[i]]) }
          yield { at: [...(real ? ['turn'] : []), 'visit'], say: real ? `Go from plan ${from} to plan ${made[i]}: ${x} ${kind === 1 ? 'is hung up' : 'is taken down'}.` : `Go from plan ${from} to plan ${made[i]}. The wall stays as it is, because ${x} ${kind === 1 ? 'hangs there already' : 'is not there'}.`, plans: plans({ now: [made[i]] }), wall: { cells: wall, tone: { now: real && kind === 1 ? [wall.indexOf(x)] : [] } }, out: answers() }
          yield* visit(made[i])
        }
        const all = asked.map((i) => out[i])
        yield { at: 'done', say: all.length ? `Every plan was visited once. Return the answers in the order of the questions.` : 'Every plan was visited once, but there is nothing to return.', plans: plans(), wall: { cells: wall }, out: answers({ good: range(0, all.length) }) }
        return all
      },
      code: {
        python: `
def ask_the_plans(steps):
    top = max(x for _, _, x in steps)
    then, made, answers = [[]], {}, {}
    for i, (kind, plan, _) in enumerate(steps):
        then[plan].append(i)                       #@ sort
        if kind < 3:
            made[i] = len(then)
            then.append([])
    sums, hangs, todo = [0] * (top + 1), [False] * (top + 1), []

    def turn(x):
        hangs[x] = not hangs[x]
        by = 1 if hangs[x] else -1
        while x <= top:
            sums[x] += by
            x += x & -x

    def smaller(x):
        count, x = 0, x - 1
        while x:
            count += sums[x]
            x &= x - 1
        return count

    def place(k):
        before = 0
        for level in reversed(range(top.bit_length())):
            far = before + (1 << level)
            if far <= top and sums[far] < k:
                before = far
                k -= sums[far]
        return before + 1 if before < top else -1

    def visit(plan):
        for i in then[plan]:
            kind, _, x = steps[i]
            if kind < 3:
                todo.append(i)
            else:
                answers[i] = place(x) if kind == 3 else smaller(x)   #@ ask

    visit(0)
    while todo:
        i = todo.pop()
        if i < 0:
            turn(-i)                               #@ undo
            continue
        kind, _, x = steps[i]
        if hangs[x] != (kind == 1):
            turn(x)                                #@ turn
            todo.append(-x)                        #@ turn
        visit(made[i])                             #@ visit
    return [answers[i] for i in sorted(answers)]   #@ done
`,
        js: `
function askThePlans(steps) {
  const then = [[]], made = [], answers = [], todo = [], hangs = [];
  let top = 0, levels = 0;
  steps.forEach(([kind, plan, x], i) => {
    then[plan].push(i);                            //@ sort
    if (kind < 3) made[i] = then.push([]) - 1;
    top = Math.max(top, x);
  });
  while (top >> levels) levels++;
  const sums = new Int32Array(top + 1);

  function turn(x) {
    hangs[x] = !hangs[x];
    const by = hangs[x] ? 1 : -1;
    for (; x <= top; x += x & -x) sums[x] += by;
  }

  function smaller(x) {
    let count = 0;
    for (x--; x > 0; x &= x - 1) count += sums[x];
    return count;
  }

  function place(k) {
    let before = 0;
    for (let level = levels - 1; level >= 0; level--) {
      const far = before + (1 << level);
      if (far <= top && sums[far] < k) {
        before = far;
        k -= sums[far];
      }
    }
    return before < top ? before + 1 : -1;
  }

  function visit(plan) {
    for (const i of then[plan]) {
      const [kind, , x] = steps[i];
      if (kind < 3) todo.push(i);
      else answers[i] = kind === 3 ? place(x) : smaller(x);   //@ ask
    }
  }

  visit(0);
  while (todo.length > 0) {
    const i = todo.pop();
    if (i < 0) {
      turn(-i);                                    //@ undo
      continue;
    }
    const [kind, , x] = steps[i];
    if (Boolean(hangs[x]) !== (kind === 1)) {
      turn(x);                                     //@ turn
      todo.push(-x);                               //@ turn
    }
    visit(made[i]);                                //@ visit
  }
  return answers.filter((_, i) => steps[i][0] > 2);   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sums;
  static boolean[] hangs;

  static void turn(int x) {
    hangs[x] = !hangs[x];
    int by = hangs[x] ? 1 : -1;
    for (; x < sums.length; x += x & -x) sums[x] += by;
  }

  static int smaller(int x) {
    int count = 0;
    for (x--; x > 0; x &= x - 1) count += sums[x];
    return count;
  }

  static int place(int k) {
    int before = 0, top = sums.length - 1;
    for (int jump = Integer.highestOneBit(top); jump > 0; jump /= 2) {
      if (before + jump <= top && sums[before + jump] < k) {
        before += jump;
        k -= sums[before];
      }
    }
    return before < top ? before + 1 : -1;
  }

  static int[] askThePlans(int[][] steps) {
    int top = 0, plans = 1, found = 0, open = 1;
    int[] made = new int[steps.length], out = new int[steps.length];
    int[] todo = new int[2 * steps.length + 1];
    List<List<Integer>> then = new ArrayList<>(List.of(new ArrayList<>()));
    for (int i = 0; i < steps.length; i++) {
      then.get(steps[i][1]).add(i);                //@ sort
      top = Math.max(top, steps[i][2]);
      if (steps[i][0] < 3) {
        made[i] = plans++;
        then.add(new ArrayList<>());
      }
    }
    sums = new int[top + 1];
    hangs = new boolean[top + 1];
    todo[0] = steps.length;
    while (open > 0) {
      int i = todo[--open], plan = 0;
      if (i < 0) {
        turn(-i);                                  //@ undo
        continue;
      }
      if (i < steps.length) {
        int x = steps[i][2];
        if (hangs[x] != (steps[i][0] == 1)) {
          turn(x);                                 //@ turn
          todo[open++] = -x;                       //@ turn
        }
        plan = made[i];                            //@ visit
      }
      for (int j : then.get(plan)) {
        int kind = steps[j][0], x = steps[j][2];
        if (kind < 3) todo[open++] = j;
        else out[j] = kind == 3 ? place(x) : smaller(x);   //@ ask
      }
    }
    for (int i = 0; i < steps.length; i++) {
      if (steps[i][0] > 2) out[found++] = out[i];
    }
    return Arrays.copyOf(out, found);              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Wall {
  vector<int> sums;
  vector<char> hangs;
  int top;

  Wall(int top) : sums(top + 1), hangs(top + 1), top(top) {}

  void turn(int x) {
    hangs[x] = !hangs[x];
    int by = hangs[x] ? 1 : -1;
    for (; x <= top; x += x & -x) sums[x] += by;
  }

  int smaller(int x) {
    int count = 0;
    for (x--; x > 0; x &= x - 1) count += sums[x];
    return count;
  }

  int place(int k) {
    int before = 0;
    for (int jump = 1 << 17; jump; jump /= 2) {
      if (before + jump <= top && sums[before + jump] < k) {
        before += jump;
        k -= sums[before];
      }
    }
    return before < top ? before + 1 : -1;
  }
};

vector<int> askThePlans(const vector<vector<int>>& steps) {
  int top = 0, size = steps.size();
  vector<vector<int>> then(1);
  vector<int> made(size), answers(size), todo, out;
  for (int i = 0; i < size; i++) {
    then[steps[i][1]].push_back(i);                //@ sort
    top = max(top, steps[i][2]);
    if (steps[i][0] < 3) {
      made[i] = then.size();
      then.push_back({});
    }
  }
  Wall wall(top);
  auto visit = [&](int plan) {
    for (int i : then[plan]) {
      int kind = steps[i][0], x = steps[i][2];
      if (kind < 3) todo.push_back(i);
      else answers[i] = kind == 3 ? wall.place(x) : wall.smaller(x);   //@ ask
    }
  };
  visit(0);
  while (!todo.empty()) {
    int i = todo.back();
    todo.pop_back();
    if (i < 0) {
      wall.turn(-i);                               //@ undo
      continue;
    }
    int x = steps[i][2];
    if (wall.hangs[x] != (steps[i][0] == 1)) {
      wall.turn(x);                                //@ turn
      todo.push_back(-x);                          //@ turn
    }
    visit(made[i]);                                //@ visit
  }
  for (int i = 0; i < size; i++) {
    if (steps[i][0] > 2) out.push_back(answers[i]);
  }
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'copy-only-the-way-down',
      name: 'Copy only the way down, share the rest',
      time: 'O(q · log m)', growth: false, space: 'O(q · log m)',
      cost: 'With numbers up to m = 100,000 the tree has 17 forks above each number. A change makes at most 18 new nodes, a question looks at 18. For 100,000 changes that is about 1.8 million nodes.',
      idea: [
        'Take a tree of fixed shape over all numbers. The top stands for the whole range, its two sides for the halves, and so on down to single numbers. Each node stores how many pictures hang in its range.',
        'If a picture comes or goes, only the counts on the way from the top down to its number change. So make new nodes for this way and leave the old ones alone. On the other side each new node points to what the old one pointed to.',
        'Every plan is then just a top. From there you see exactly this plan, although most of the nodes belong to many plans.',
        'For the k-th picture compare `k` with the count on the left: go left if that is enough, otherwise subtract it and go right. For the smaller ones walk to `x` and add the left count at every turn to the right.',
      ],
      right: 'A node is never changed after it was made. So whatever an older plan can reach from its top stays what it was. The new top reaches new nodes on the way to `x`, whose counts are right by one more or one less, and beside this way the old nodes, where nothing has changed. By that every plan is a complete tree with correct counts.',
      use: 'When the questions come one at a time and need an answer at once. Files, editors and databases that keep old versions share their unchanged parts in the same way.',
      views: { tree: { type: 'graph', label: 'pictures in each range, all plans together' }, out: { type: 'row', label: 'answers so far', index: false } },
      *steps({ steps }) {
        const size = [0], left = [0], right = [0], plans = [0], out = [], low = [0], depth = [0]
        let levels = 0
        for (const [, , x] of steps) while (x >> levels) levels++
        const downTo = (x) => range(0, levels).map((i) => (x >> (levels - 1 - i)) & 1)
        const copy = (node, x, by) => {
          downTo(x).forEach((bit, i) => {
            depth.push(i)
            low.push((x >> (levels - i)) << (levels - i))
            size.push(size[node] + by)
            left.push(bit ? left[node] : size.length)
            right.push(bit ? size.length : right[node])
            node = bit ? right[node] : left[node]
          })
          depth.push(levels)
          low.push(x)
          size.push(size[node] + by)
          left.push(0)
          right.push(0)
        }
        const has = (node, x) => { for (const bit of downTo(x)) node = bit ? right[node] : left[node]; return size[node] }
        // First all plans once, so that each node has its place from the beginning
        for (const [kind, p, x] of steps) if (kind < 3) { const by = (kind === 1 ? 1 : 0) - has(plans[p], x); plans.push(by ? size.length : plans[p]); if (by) copy(plans[p], x, by) }
        const pos = size.map(() => [0, 0])
        const rows = range(0, levels + 1).map((d) => range(1, size.length).filter((i) => depth[i] === d).sort((a, b) => low[a] - low[b] || a - b))
        const wide = Math.min(1.7, Math.max(1, 5 / Math.max(1, rows[0].length - 1)))
        for (const [d, row] of rows.entries()) {
          row.forEach((node, i) => { pos[node] = [(i - (row.length - 1) / 2) * wide, d] })
        }
        const tops = [...plans]
        for (const list of [size, left, right, plans, low, depth]) list.length = 1
        const draw = (tone = {}, way = []) => {
          const there = range(1, size.length), edges = there.flatMap((i) => [left[i], right[i]].filter(Boolean).map((j) => [i - 1, j - 1]))
          const note = (i) => (depth[i] === levels ? `${low[i]}` : depth[i] ? `${low[i]}-${low[i] + (1 << (levels - depth[i])) - 1}` : `plan ${range(1, plans.length).filter((p) => plans[p] === i).join()}`)
          const real = way.filter(Boolean)
          return { nodes: there.map((i) => size[i]), edges, pos: there.map((i) => pos[i]), notes: Object.fromEntries(there.map((i) => [i - 1, note(i)])), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter(Boolean).map((i) => i - 1)])), paths: real.length > 1 ? { good: real.slice(1).map((j, i) => [real[i] - 1, j - 1]) } : {} }
        }
        yield { at: 'begin', say: `The largest number is ${steps.reduce((m, [, , x]) => Math.max(m, x), 0)}, so ${levels === 1 ? 'one fork is' : `${levels} forks are`} enough for the range 0 to ${(1 << levels) - 1}. Plan 0 is an empty tree.`, tree: draw(), out: { cells: [] } }
        for (const [kind, plan, x] of steps) {
          const top = plans[plan], bits = downTo(x)
          if (kind < 3) {
            const by = (kind === 1 ? 1 : 0) - has(top, x), first = size.length
            if (!by) {
              plans.push(top)
              yield { at: ['look', 'same'], say: `Picture ${x} ${kind === 1 ? `hangs in plan ${plan} already` : `does not hang in plan ${plan}`}. So plan ${plans.length - 1} gets the same top and not one new node.`, tree: draw({ kept: [top] }), out: { cells: [...out] } }
              continue
            }
            plans.push(first)
            copy(top, x, by)
            const shared = size[first] !== 0 && top !== 0 && range(first, size.length).some((i) => [left[i], right[i]].some((j) => j && j < first))
            yield { at: ['look', 'copy', ...(bits.includes(1) ? ['right'] : []), ...(bits.includes(0) ? ['left'] : []), 'leaf'], say: `Plan ${plans.length - 1} is plan ${plan} ${kind === 1 ? 'with' : 'without'} ${x}. Only the way down to ${x} is new, ${size.length - first} nodes. ${shared ? 'The rest points to old ones.' : 'Nothing hangs beside it.'}`, tree: draw({ now: range(first, size.length) }), out: { cells: [...out] } }
            continue
          }
          const way = [top], beside = []
          let k = x, node = top, number = 0, answer = 0
          if (kind === 3 && x > size[top]) {
            out.push(-1)
            yield { at: 'none', say: `Plan ${plan} asks for the ${nth(x)} picture. Its top says ${pictures(size[top])}, so the answer is -1 at once.`, tree: draw({ bad: [top] }), out: { cells: [...out], tone: { now: [out.length - 1] } } }
            continue
          }
          const turns = []
          for (const i of range(0, levels)) {
            const bit = kind === 4 ? bits[i] : k > size[left[node]] ? 1 : 0
            turns.push(bit)
            if (bit) { k -= size[left[node]]; answer += size[left[node]]; beside.push(left[node]); number += 1 << (levels - 1 - i) }
            node = bit ? right[node] : left[node]
            way.push(node)
          }
          const parts = beside.map((i) => size[i]).filter(Boolean)
          out.push(kind === 3 ? number : answer)
          const marks = kind === 3 ? ['few', ...(turns.includes(0) ? ['enough'] : []), ...(turns.includes(1) ? ['skip'] : []), 'found'] : [...(turns.includes(1) ? ['add'] : []), ...(turns.includes(0) ? ['on'] : []), 'fewer']
          yield { at: marks, say: kind === 3 ? `The ${nth(x)} picture of plan ${plan}: ${turns.length > 5 ? 'go down' : `go ${listed(turns.map((bit) => (bit ? 'right' : 'left')))}`}. On the left ${x === 1 ? 'nothing was passed' : `${x - 1} ${x === 2 ? 'was' : 'were'} passed`}, so it is ${number}.` : `Smaller than ${x} in plan ${plan}: walk towards ${x} and add what is passed on the left${parts.length > 1 ? `, ${parts.join(' + ')}` : ''}. That makes ${answer}.`, tree: draw({ good: way, pair: beside.filter((i) => size[i]) }, way), out: { cells: [...out], tone: { now: [out.length - 1] } } }
        }
        yield { at: 'done', say: `All steps are done. ${new Set(tops).size - 1 === 1 ? 'The one tree has' : `The ${new Set(tops).size - 1} trees have`} ${size.length - 1} nodes together.`.replace('The 0 trees have 0 nodes together.', 'There was never a picture on the wall.'), tree: draw(), out: { cells: [...out], tone: { good: range(0, out.length) } } }
        return out
      },
      code: {
        python: `
def ask_the_plans(steps):
    levels = range(max(x for _, _, x in steps).bit_length() - 1, -1, -1)   #@ begin
    size, left, right, plans, out = [0], [0], [0], [0], []   #@ begin
    for kind, plan, x in steps:
        node = plans[plan]
        if kind == 4:
            fewer = 0
            for level in levels:
                if x >> level & 1:
                    fewer += size[left[node]]      #@ add
                    node = right[node]             #@ add
                else:
                    node = left[node]              #@ on
            out.append(fewer)                      #@ fewer
        elif kind == 3 and x > size[node]:
            out.append(-1)                         #@ none
        elif kind == 3:
            number = 0
            for level in levels:
                few = size[left[node]]             #@ few
                if x <= few:
                    node = left[node]              #@ enough
                else:
                    x -= few                       #@ skip
                    number += 1 << level           #@ skip
                    node = right[node]             #@ skip
            out.append(number)                     #@ found
        else:
            old = node
            for level in levels:
                old = right[old] if x >> level & 1 else left[old]   #@ look
            by = (kind == 1) - size[old]           #@ look
            if by == 0:
                plans.append(node)                 #@ same
                continue
            plans.append(len(size))                #@ copy
            for level in levels:
                size.append(size[node] + by)       #@ copy
                if x >> level & 1:
                    left.append(left[node])        #@ right
                    right.append(len(size))        #@ right
                    node = right[node]             #@ right
                else:
                    left.append(len(size))         #@ left
                    right.append(right[node])      #@ left
                    node = left[node]              #@ left
            size.append(size[node] + by)           #@ leaf
            left.append(0)                         #@ leaf
            right.append(0)                        #@ leaf
    return out                                     #@ done
`,
        js: `
function askThePlans(steps) {
  const size = [0], left = [0], right = [0], plans = [0], out = [];   //@ begin
  let levels = 0;                                  //@ begin
  for (const [, , x] of steps) while (x >> levels) levels++;   //@ begin

  function smaller(node, x) {
    let fewer = 0;
    for (let level = levels - 1; level >= 0; level--) {
      if ((x >> level) & 1) {
        fewer += size[left[node]];                 //@ add
        node = right[node];                        //@ add
      } else {
        node = left[node];                         //@ on
      }
    }
    return fewer;                                  //@ fewer
  }

  function place(node, k) {
    if (k > size[node]) return -1;
    let number = 0;
    for (let level = levels - 1; level >= 0; level--) {
      const few = size[left[node]];                //@ few
      if (k <= few) {
        node = left[node];                         //@ enough
      } else {
        k -= few;                                  //@ skip
        number += 1 << level;                      //@ skip
        node = right[node];                        //@ skip
      }
    }
    return number;                                 //@ found
  }

  function change(node, x, wanted) {
    let old = node;
    for (let level = levels - 1; level >= 0; level--) {
      old = (x >> level) & 1 ? right[old] : left[old];   //@ look
    }
    const by = wanted - size[old], top = size.length;   //@ look
    if (by === 0) return node;
    for (let level = levels - 1; level >= 0; level--) {
      size.push(size[node] + by);                  //@ copy
      if ((x >> level) & 1) {
        left.push(left[node]);                     //@ right
        right.push(size.length);                   //@ right
        node = right[node];                        //@ right
      } else {
        left.push(size.length);                    //@ left
        right.push(right[node]);                   //@ left
        node = left[node];                         //@ left
      }
    }
    size.push(size[node] + by);                    //@ leaf
    left.push(0);                                  //@ leaf
    right.push(0);                                 //@ leaf
    return top;
  }

  for (const [kind, plan, x] of steps) {
    if (kind === 3) out.push(place(plans[plan], x));   //@ found none
    else if (kind === 4) out.push(smaller(plans[plan], x));   //@ fewer
    else plans.push(change(plans[plan], x, kind === 1 ? 1 : 0));   //@ same copy
  }
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] size, left, right;
  static int levels, nodes;

  static int smaller(int node, int x) {
    int fewer = 0;
    for (int level = levels - 1; level >= 0; level--) {
      if ((x >> level & 1) == 1) {
        fewer += size[left[node]];                 //@ add
        node = right[node];                        //@ add
      } else {
        node = left[node];                         //@ on
      }
    }
    return fewer;                                  //@ fewer
  }

  static int place(int node, int k) {
    if (k > size[node]) return -1;
    int number = 0;
    for (int level = levels - 1; level >= 0; level--) {
      int few = size[left[node]];                  //@ few
      if (k <= few) {
        node = left[node];                         //@ enough
      } else {
        k -= few;                                  //@ skip
        number += 1 << level;                      //@ skip
        node = right[node];                        //@ skip
      }
    }
    return number;                                 //@ found
  }

  static int change(int node, int x, int wanted) {
    int old = node, top = nodes;
    for (int level = levels - 1; level >= 0; level--) {
      old = (x >> level & 1) == 1 ? right[old] : left[old];   //@ look
    }
    int by = wanted - size[old];                   //@ look
    if (by == 0) return node;
    for (int level = levels - 1; level >= 0; level--) {
      size[nodes] = size[node] + by;               //@ copy
      if ((x >> level & 1) == 1) {
        left[nodes] = left[node];                  //@ right
        right[nodes] = nodes + 1;                  //@ right
        node = right[node];                        //@ right
      } else {
        left[nodes] = nodes + 1;                   //@ left
        right[nodes] = right[node];                //@ left
        node = left[node];                         //@ left
      }
      nodes++;
    }
    size[nodes++] = size[node] + by;               //@ leaf
    return top;
  }

  static int[] askThePlans(int[][] steps) {
    levels = 0;                                    //@ begin
    nodes = 1;                                     //@ begin
    for (int[] step : steps) while (step[2] >> levels > 0) levels++;   //@ begin
    int room = steps.length * (levels + 1) + 1, made = 1, found = 0;   //@ begin
    size = new int[room]; left = new int[room]; right = new int[room];   //@ begin
    int[] plans = new int[steps.length + 1], out = new int[steps.length];   //@ begin
    for (int[] step : steps) {
      int kind = step[0], top = plans[step[1]], x = step[2];
      if (kind == 3) out[found++] = place(top, x);   //@ found none
      else if (kind == 4) out[found++] = smaller(top, x);   //@ fewer
      else plans[made++] = change(top, x, kind == 1 ? 1 : 0);   //@ same copy
    }
    return Arrays.copyOf(out, found);              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Node {
  int size, left, right;
};

struct Plans {
  vector<Node> nodes = {{0, 0, 0}};                //@ begin
  int levels = 0;                                  //@ begin

  int smaller(int node, int x) {
    int fewer = 0;
    for (int level = levels - 1; level >= 0; level--) {
      if (x >> level & 1) {
        fewer += nodes[nodes[node].left].size;     //@ add
        node = nodes[node].right;                  //@ add
      } else {
        node = nodes[node].left;                   //@ on
      }
    }
    return fewer;                                  //@ fewer
  }

  int place(int node, int k) {
    if (k > nodes[node].size) return -1;
    int number = 0;
    for (int level = levels - 1; level >= 0; level--) {
      int few = nodes[nodes[node].left].size;      //@ few
      if (k <= few) {
        node = nodes[node].left;                   //@ enough
      } else {
        k -= few;                                  //@ skip
        number += 1 << level;                      //@ skip
        node = nodes[node].right;                  //@ skip
      }
    }
    return number;                                 //@ found
  }

  int change(int top, int x, int wanted) {
    Node old = nodes[top], now = old;
    for (int level = levels - 1; level >= 0; level--) {
      now = nodes[x >> level & 1 ? now.right : now.left];   //@ look
    }
    int by = wanted - now.size, made = nodes.size();   //@ look
    if (by == 0) return top;
    for (int level = levels - 1; level >= 0; level--) {
      int below = nodes.size() + 1;                //@ copy
      if (x >> level & 1) {
        nodes.push_back({old.size + by, old.left, below});   //@ right
        old = nodes[old.right];                    //@ right
      } else {
        nodes.push_back({old.size + by, below, old.right});   //@ left
        old = nodes[old.left];                     //@ left
      }
    }
    nodes.push_back({old.size + by, 0, 0});        //@ leaf
    return made;
  }
};

vector<int> askThePlans(const vector<vector<int>>& steps) {
  Plans all;                                       //@ begin
  vector<int> tops = {0}, out;                     //@ begin
  for (const auto& step : steps) while (step[2] >> all.levels) all.levels++;   //@ begin
  for (const auto& step : steps) {
    int kind = step[0], top = tops[step[1]], x = step[2];
    if (kind == 3) out.push_back(all.place(top, x));   //@ found none
    else if (kind == 4) out.push_back(all.smaller(top, x));   //@ fewer
    else tops.push_back(all.change(top, x, kind == 1));   //@ same copy
  }
  return out;                                      //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Changes the older plan too',
      js: `
function askThePlans(steps) {
  const wall = new Set(), plans = [wall], out = [];
  for (const [kind, p, x] of steps) {
    if (kind === 1) { plans[p].add(x); plans.push(plans[p]); }
    if (kind === 2) { plans[p].delete(x); plans.push(plans[p]); }
    if (kind === 3) out.push([...plans[p]].sort((a, b) => a - b)[x - 1] ?? -1);
    if (kind === 4) out.push([...plans[p]].filter((y) => y < x).length);
  }
  return out;
}
`,
    },
    {
      name: 'Makes each plan from the last one',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const step of steps) {
    const [kind, p, x] = step;
    if (kind < 3) { made.push([made.length - 1, kind, x]); continue; }
    const seen = new Set(), wall = [];
    for (let plan = p; plan; plan = made[plan][0]) {
      const [, change, picture] = made[plan];
      if (seen.has(picture)) continue;
      seen.add(picture);
      if (change === 1) wall.push(picture);
    }
    wall.sort((a, b) => a - b);
    out.push(kind === 3 ? wall[x - 1] ?? -1 : wall.filter((y) => y < x).length);
  }
  return out;
}
`,
    },
    {
      name: 'Counts the number itself',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const [kind, p, x] of steps) {
    if (kind < 3) { made.push([p, kind, x]); continue; }
    const seen = new Set(), wall = [];
    for (let plan = p; plan; plan = made[plan][0]) {
      const [, change, picture] = made[plan];
      if (seen.has(picture)) continue;
      seen.add(picture);
      if (change === 1) wall.push(picture);
    }
    wall.sort((a, b) => a - b);
    out.push(kind === 3 ? wall[x - 1] ?? -1 : wall.filter((y) => y <= x).length);
  }
  return out;
}
`,
    },
    {
      name: 'Takes the last picture if there are too few',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const [kind, p, x] of steps) {
    if (kind < 3) { made.push([p, kind, x]); continue; }
    const seen = new Set(), wall = [];
    for (let plan = p; plan; plan = made[plan][0]) {
      const [, change, picture] = made[plan];
      if (seen.has(picture)) continue;
      seen.add(picture);
      if (change === 1) wall.push(picture);
    }
    wall.sort((a, b) => a - b);
    out.push(kind === 3 ? wall[Math.min(x, wall.length) - 1] ?? 0 : wall.filter((y) => y < x).length);
  }
  return out;
}
`,
    },
    {
      name: 'Gives no number if nothing changes',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  const wallOf = (p) => {
    const seen = new Set(), wall = [];
    for (let plan = Math.min(p, made.length - 1); plan; plan = made[plan][0]) {
      const [, change, picture] = made[plan];
      if (seen.has(picture)) continue;
      seen.add(picture);
      if (change === 1) wall.push(picture);
    }
    return wall.sort((a, b) => a - b);
  };
  for (const [kind, p, x] of steps) {
    const wall = wallOf(p);
    if (kind === 3) out.push(wall[x - 1] ?? -1);
    else if (kind === 4) out.push(wall.filter((y) => y < x).length);
    else if (wall.includes(x) !== (kind === 1)) made.push([Math.min(p, made.length - 1), kind, x]);
  }
  return out;
}
`,
    },
    {
      name: 'Hangs the same picture twice',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const [kind, p, x] of steps) {
    if (kind < 3) { made.push([p, kind, x]); continue; }
    const gone = new Set(), wall = [];
    for (let plan = p; plan; plan = made[plan][0]) {
      const [, change, picture] = made[plan];
      if (gone.has(picture)) continue;
      if (change === 1) wall.push(picture);
      else gone.add(picture);
    }
    wall.sort((a, b) => a - b);
    out.push(kind === 3 ? wall[x - 1] ?? -1 : wall.filter((y) => y < x).length);
  }
  return out;
}
`,
    },
    {
      name: 'Takes down what is not there',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const [kind, p, x] of steps) {
    if (kind < 3) { made.push([p, kind, x]); continue; }
    const way = [], count = new Map();
    for (let plan = p; plan; plan = made[plan][0]) way.push(made[plan]);
    for (const [, change, picture] of way.reverse()) {
      const now = count.get(picture) ?? 0;
      count.set(picture, change === 2 ? now - 1 : Math.max(now, now === 1 ? 1 : now + 1));
    }
    let sum = 0, found = -1;
    for (const picture of [...count.keys()].sort((a, b) => a - b)) {
      if (kind === 4 && picture >= x) break;
      sum += count.get(picture);
      if (kind === 3 && sum >= x) { found = picture; break; }
    }
    out.push(kind === 3 ? found : sum);
  }
  return out;
}
`,
    },
    {
      name: 'Believes the oldest change',
      js: `
function askThePlans(steps) {
  const made = [0], out = [];
  for (const [kind, p, x] of steps) {
    if (kind < 3) { made.push([p, kind, x]); continue; }
    const hangs = new Map();
    for (let plan = p; plan; plan = made[plan][0]) hangs.set(made[plan][2], made[plan][1] === 1);
    const wall = [...hangs.keys()].filter((y) => hangs.get(y)).sort((a, b) => a - b);
    out.push(kind === 3 ? wall[x - 1] ?? -1 : wall.filter((y) => y < x).length);
  }
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing a node that others use', text: 'If a count is raised in place, every older plan that reaches this node counts the new picture as well. Write into new nodes only, and look at the old ones without touching them.', wrong: 'Changes the older plan too', shows: { steps: [[1, 0, 8], [2, 1, 8], [3, 1, 1]] } },
    { title: 'Building on the last plan', text: 'A step names the plan it starts from, and that is often an older one. Start at the top of plan `p`, not at the newest top.', wrong: 'Makes each plan from the last one', shows: { steps: [[1, 0, 6], [1, 1, 3], [1, 1, 9], [3, 3, 1]] } },
    { title: 'Counting down for a picture that is not there', text: 'Before the counts on the way change, look whether the picture hangs there at all. Otherwise a range seems to hold fewer than it does, and the k-th picture is looked for on the wrong side.', wrong: 'Takes down what is not there', shows: { steps: [[1, 0, 3], [2, 1, 1], [1, 2, 5], [4, 3, 10]] } },
    { title: 'Leaving out a plan without a change', text: 'A step of kind 1 or 2 always makes a plan, even if it looks like the old one. Store the same top once more, then the numbers of all later plans are right.', wrong: 'Gives no number if nothing changes', shows: { steps: [[1, 0, 4], [1, 1, 4], [1, 1, 2], [3, 2, 1]] } },
  ],
  questions: [
    { q: 'Why not take a search tree that balances itself?', a: 'You can. But when such a tree turns, nodes beside the way change as well, and they must be copied too. In a tree of fixed shape the way to a number is always the same, and nothing ever turns.' },
    { q: 'What if the numbers go up to a billion?', a: 'Then the way is 30 steps long instead of 17, and nothing else changes, because empty ranges have no nodes. Or read all steps first and replace each number by its place among those that are named.' },
    { q: 'When may nodes be thrown away?', a: 'When no plan leads to them any more. In Python, JavaScript and Java nodes that are objects disappear by themselves as soon as the last top is forgotten. With arrays as here you would have to count who points to each node.' },
    { q: 'Can two plans be compared quickly?', a: 'Yes. Walk down from both tops at the same time and stop wherever both point to the same node, since everything below is equal. For two plans that differ by one change that takes about 17 steps.' },
    { q: 'How does this find the k-th smallest in a stretch of a row?', a: 'Make one version after each place of the row. What lies between two places is the newer version minus the older one, and as both have the same shape you can subtract their counts node by node on the way down.' },
  ],
  related: ['k-th-smallest-in-a-range', 'undo-and-redo', 'value-at-a-point-in-time', 'set-that-can-pick-by-number'],
}
