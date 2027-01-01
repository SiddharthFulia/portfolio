const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
/** The line after all steps, with everybody who was ever in it. */
const wholeLine = (steps) => {
  const line = [1]
  let people = 1
  for (const [kind, x] of steps) if (kind === 1) line.splice(line.indexOf(x) + 1, 0, ++people)
  return line
}

export default {
  rank: 9023,
  title: 'Who stands in front while people join the line',
  known: ['Order maintenance'],
  also: ['order of two nodes in a growing linked list', 'insert after a node and compare positions', 'offline order queries in a list'],
  level: 'hard',
  sections: ['offline-methods'],
  parts: { 'linked-lists': 'neighbours-that-change', 'offline-methods': 'offline-queries' },
  tags: ['linked list', 'offline queries', 'tree'],
  topics: ['linked-lists', 'trees'],
  about: 'People join a line right behind a friend, others go home. Say again and again which of two people stands farther in front.',

  task: [
    'Person 1 is the first in front of a theatre. Whoever comes later knows somebody in the line and joins it directly behind this friend. Everybody farther back moves back by one place. The newcomers get the numbers 2, 3, 4 and so on, in the order in which they come.',
    'You get what happens as a list `steps`, each with three numbers `[kind, x, y]`. `[1, x, 0]`: the next newcomer joins directly behind `x`. `[2, x, 0]`: person `x` gives up and leaves the line. `[3, x, y]`: somebody asks which of the two stands farther in front.',
    'Return the answers in order, each time the number of the person farther in front. All people named in a step are in the line at that moment, and `x` and `y` are never the same person in a question.',
  ],
  call: {
    name: 'whoIsInFront',
    takes: { steps: { type: 'int[][]', label: 'Steps (kind, x, y)', min: 0, max: 100000, least: 1, upTo: 100000, most: 11 } },
    gives: 'int[]',
    valid({ steps }) {
      const here = new Set([1])
      let people = 1
      for (const step of steps) {
        if (step.length !== 3) return 'Every step has three numbers: the kind, x and y.'
        const [kind, x, y] = step
        if (kind < 1 || kind > 3) return 'There are only the kinds 1, 2 and 3.'
        if (!here.has(x) || (kind === 3 && !here.has(y))) return 'Every person named in a step has to be in the line at that moment.'
        if (kind === 3 ? x === y : y !== 0) return kind === 3 ? 'A question needs two different people.' : 'In steps of kind 1 and 2 the third number is 0.'
        if (kind === 1) here.add(++people)
        if (kind === 2) here.delete(x)
      }
    },
  },
  examples: [
    { in: { steps: [[1, 1, 0], [1, 1, 0], [3, 2, 3], [1, 2, 0], [1, 3, 0], [2, 3, 0], [3, 4, 5], [1, 5, 0], [3, 2, 6]] }, out: [3, 5, 6], why: '2 joins behind 1, and then 3 joins behind 1 as well, so 3 stands before 2. After 4, 5 and the leaving of 3 the line is 1, 5, 2, 4. At the end it is 1, 5, 6, 2, 4.' },
    { in: { steps: [[1, 1, 0], [1, 2, 0], [3, 3, 1], [2, 1, 0], [3, 3, 2], [1, 3, 0]] }, out: [1, 2], why: 'The line is 1, 2, 3 at first. When 1 has left, 2 is the first. Nobody asks about person 4.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'With 50,000 people in the line and 50,000 questions, walking along the line each time makes more than a billion steps.' },
    { is: 'All steps are known from the beginning', so: 'You need not answer a question before you have read what comes after it.' },
  ],
  hints: [
    'Can two people who both stand in the line ever change their order? What do newcomers and leavers do to it?',
    'So an answer that is right now is right later as well. At what moment would it be most convenient to answer all questions?',
    'Work through all joining first and number the finished line once from front to back. What should happen to people who have left, if somebody has asked about them before?',
  ],
  asks: {
    views: { line: { type: 'row', label: 'the line, the front is on the left', index: false }, answers: { type: 'row', label: 'answers', index: false } },
    *steps() {
      const draw = (say, line, answers, tone = {}) => ({ say, line: { cells: line, ids: line.map((x) => `p${x}`), tone }, answers: { cells: answers } })
      yield draw('Person 1 is the first. Then person 2 joins behind 1.', [1, 2], [], { now: [1] })
      yield draw('Person 3 joins behind 1 too, directly behind. So 2 has to move back.', [1, 3, 2], [], { now: [1], pair: [0] })
      yield draw('Who is farther in front, 2 or 3? It is 3, although 2 came first.', [1, 3, 2], [3], { good: [1], bad: [2] })
      yield draw('4 joins behind 2, and 5 joins behind 3.', [1, 3, 5, 2, 4], [3], { now: [2, 4], pair: [1, 3] })
      yield draw('3 gives up. The others keep their order. Of 4 and 5 it is 5 who stands in front.', [1, 5, 2, 4], [3, 5], { good: [1], bad: [3] })
      yield draw('6 joins behind 5 and stands before 2 at once.', [1, 5, 6, 2, 4], [3, 5, 6], { good: [2], bad: [3], pair: [1] })
    },
  },
  hidden: [
    { name: 'Nobody asks', in: { steps: [[1, 1, 0]] }, breaks: 'An answer for every step. Only questions have one, and here the list of answers is empty.' },
    { name: 'Two behind the same one', in: { steps: [[1, 1, 0], [1, 1, 0], [1, 1, 0], [3, 2, 3], [3, 4, 3]] }, breaks: 'Putting the later friend behind the earlier one. Directly behind person 1 means before all who joined there earlier: 1, 4, 3, 2.', catches: ['Puts the later friend behind the earlier one', 'Takes who came first'] },
    { name: 'Asked about, then gone', in: { steps: [[1, 1, 0], [1, 2, 0], [3, 2, 3], [3, 3, 1], [2, 3, 0]] }, breaks: 'Numbering only those who are still there at the end. Person 3 has left by then, but was asked about before.', catches: ['Forgets the places of those who left'] },
    { name: 'The one between them leaves', in: { steps: [[1, 1, 0], [1, 2, 0], [1, 3, 0], [2, 2, 0], [2, 3, 0], [3, 4, 1]] }, breaks: 'Cutting the line where somebody leaves. Person 4 joined behind 3, and now there is nobody left between 4 and 1.', catches: ['Cuts the line where somebody leaves'] },
    { name: 'Far from the first, yet in front', in: { steps: [[1, 1, 0], [1, 1, 0], [1, 3, 0], [1, 4, 0], [3, 2, 5], [3, 4, 2]] }, breaks: 'Counting through how many friends somebody is tied to person 1. For 5 it is three, for 2 only one, but the line is 1, 3, 4, 5, 2.', catches: ['Counts the friends back to person 1'] },
    { name: 'The first one goes home', in: { steps: [[1, 1, 0], [1, 1, 0], [2, 1, 0], [3, 3, 2], [1, 2, 0], [3, 4, 3]] }, breaks: 'Starting the walk at person 1, who is no longer there. Person 3 is the first now.', catches: ['Takes who came first', 'Cuts the line where somebody leaves'] },
    { name: 'Everybody but one goes', in: { steps: [[1, 1, 0], [1, 1, 0], [3, 1, 3], [2, 3, 0], [2, 1, 0], [1, 2, 0], [3, 2, 4]] }, breaks: 'A chain in which a person who left takes the ones behind with them. Of the first three only person 2 is left, and 4 comes in behind.', catches: ['Cuts the line where somebody leaves', 'Forgets the places of those who left'] },
    { name: 'Longest line, one question', size: 100000, make: (r, n) => ({ steps: [...range(1, n).map((x) => [1, x, 0]), [3, n, 1]] }), want: () => [1], breaks: 'A recursion through the friends. Everybody joined behind the last one, so 100,000 calls would lie inside each other.' },
    { name: 'Largest size, always at the end', size: 100000, make: 'worst', breaks: 'Walking from the front for each question. 50,000 people stand there, and the two who are asked about are the last ones.', catches: ['walk-along-the-line'] },
    { name: 'Largest size, all behind the first', size: 100000, make(r, n) {
      const people = (n >> 1) + 1
      return { steps: range(0, n).map((i) => (i < n >> 1 ? [1, 1, 0] : [3, r.int(2, Math.max(2, people >> 4)), r.int(Math.max(3, (people >> 4) + 1), Math.max(3, people >> 3))])) }
    }, want: ({ steps }) => steps.filter(([kind]) => kind === 3).map(([, , y]) => y), breaks: 'Believing that who came earlier stands in front. All join behind person 1, so the line runs backwards from the last to the second.', catches: ['walk-along-the-line', 'Takes who came first', 'Puts the later friend behind the earlier one'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Walking for each question, or a place that is lost: about 2,000 people leave before anybody asks, and many leave later.', catches: ['walk-along-the-line', 'Forgets the places of those who left', 'Counts the friends back to person 1', 'Cuts the line where somebody leaves'] },
  ],
  random(r, n = r.int(4, 11)) {
    const here = [1]
    let people = 1
    const steps = r.list(n, (i) => {
      const early = n > 11 ? i < 0.4 * n : here.length < 3, dice = r.int(1, 100)
      if (here.length < 2 || dice <= (early ? 92 : n > 11 ? 10 : 30)) { const x = r.pick(here); here.push(++people); return [1, x, 0] }
      const k = r.int(0, here.length - 1), x = here[k]
      if (early || dice > (n > 11 ? 95 : 82)) { here[k] = here[here.length - 1]; here.pop(); return [2, x, 0] }
      return [3, x, here[(k + r.int(1, here.length - 1)) % here.length]]
    })
    return { steps }
  },
  worst(n) {
    const joins = n >> 1
    return { steps: range(0, n).map((i) => (i < joins ? [1, i + 1, 0] : i % 2 ? [3, joins + 1, joins] : [3, joins, joins + 1])) }
  },

  approaches: [
    {
      id: 'walk-along-the-line',
      name: 'Keep the line and walk along it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Joining and leaving change a few arrows. But a question walks from the front to the first of the two, and that can be past all 50,000 people.',
      idea: [
        'Keep the line as it is at every moment. Everybody knows who stands directly behind and directly before them. A door, number 0, stands for the place before the first and behind the last person, so that nobody is a special case.',
        'A newcomer is tied in between the friend and the one behind. Who leaves is skipped in both directions. For a question walk from the front until you meet one of the two.',
      ],
      right: 'After each step the arrows show exactly the people who stand in the line, in their order. The walk begins at the front, so the one of the two who is met first stands farther in front.',
      use: 'When a question has to be answered at once and the line is short.',
      views: { line: { type: 'list', label: 'the line, the front is on the left' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ steps }) {
        const line = [1], answers = []
        let people = 1
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, line: { cells: [...line], tone }, answers: { cells: [...answers] } })
        yield draw('begin', 'Person 1 stands alone in front of the door.')
        for (const [kind, x, y] of steps) {
          const k = line.indexOf(x)
          if (kind === 1) {
            line.splice(k + 1, 0, ++people)
            yield draw('join', `${people} joins behind ${x}${k + 2 < line.length ? `, before ${line[k + 2]}` : ' and is the last one'}.`, { now: [k + 1], pair: [k] })
          } else if (kind === 2) {
            line.splice(k, 1)
            yield draw('leave', `${x} leaves.${k > 0 && k < line.length ? ` Now ${line[k]} stands directly behind ${line[k - 1]}.` : k ? ` Now ${line[k - 1]} is the last one.` : line.length ? ` Now ${line[0]} is the first one.` : ''}`, { pair: [k - 1, k].filter((i) => i >= 0 && i < line.length) })
          } else {
            const i = Math.min(k, line.indexOf(y))
            answers.push(line[i])
            yield draw([...(i ? ['walk'] : []), 'answer'], `${x} or ${y}? ${i ? `Walk past ${i === 1 ? line[0] : `${i} people`} and meet` : 'The very first person is'} ${line[i]}${i ? ' first' : ''}.`, { kept: range(0, i), good: [i] })
          }
        }
        yield draw('end', `${answers.length === 1 ? 'The only question is' : answers.length ? `All ${answers.length} questions are` : 'No question was asked, so nothing is'} answered.`)
        return answers
      },
      code: {
        python: `
def who_is_in_front(steps):
    behind, before = [1, 0], [1, 0]               #@ begin
    answers = []
    for kind, x, y in steps:
        if kind == 1:
            person, after = len(behind), behind[x]   #@ join
            behind.append(after)                  #@ join
            before.append(x)                      #@ join
            behind[x] = person                    #@ join
            before[after] = person                #@ join
        elif kind == 2:
            behind[before[x]] = behind[x]         #@ leave
            before[behind[x]] = before[x]         #@ leave
        else:
            person = behind[0]
            while person != x and person != y:
                person = behind[person]           #@ walk
            answers.append(person)                #@ answer
    return answers                                #@ end
`,
        js: `
function whoIsInFront(steps) {
  const behind = [1, 0], before = [1, 0];         //@ begin
  const answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) {
      const person = behind.length, after = behind[x];   //@ join
      behind.push(after);                         //@ join
      before.push(x);                             //@ join
      behind[x] = person;                         //@ join
      before[after] = person;                     //@ join
    } else if (kind === 2) {
      behind[before[x]] = behind[x];              //@ leave
      before[behind[x]] = before[x];              //@ leave
    } else {
      let person = behind[0];
      while (person !== x && person !== y) {
        person = behind[person];                  //@ walk
      }
      answers.push(person);                       //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoIsInFront(int[][] steps) {
    int[] behind = new int[steps.length + 2], before = new int[steps.length + 2];
    behind[0] = before[0] = 1;                    //@ begin
    int people = 1, count = 0;
    int[] answers = new int[steps.length];
    for (int[] step : steps) {
      int kind = step[0], x = step[1], y = step[2];
      if (kind == 1) {
        int person = ++people, after = behind[x]; //@ join
        behind[person] = after;                   //@ join
        before[person] = x;                       //@ join
        behind[x] = person;                       //@ join
        before[after] = person;                   //@ join
      } else if (kind == 2) {
        behind[before[x]] = behind[x];            //@ leave
        before[behind[x]] = before[x];            //@ leave
      } else {
        int person = behind[0];
        while (person != x && person != y) {
          person = behind[person];                //@ walk
        }
        answers[count++] = person;                //@ answer
      }
    }
    return Arrays.copyOf(answers, count);         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoIsInFront(vector<vector<int>>& steps) {
  vector<int> behind{1, 0}, before{1, 0};         //@ begin
  vector<int> answers;
  for (auto& step : steps) {
    int kind = step[0], x = step[1], y = step[2];
    if (kind == 1) {
      int person = behind.size(), after = behind[x];   //@ join
      behind.push_back(after);                    //@ join
      before.push_back(x);                        //@ join
      behind[x] = person;                         //@ join
      before[after] = person;                     //@ join
    } else if (kind == 2) {
      behind[before[x]] = behind[x];              //@ leave
      before[behind[x]] = before[x];              //@ leave
    } else {
      int person = behind[0];
      while (person != x && person != y) {
        person = behind[person];                  //@ walk
      }
      answers.push_back(person);                  //@ answer
    }
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'number-the-finished-line',
      name: 'Number the finished line once',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass over the steps for the joining, one walk along the finished line, and one more pass for the questions, each of which takes a single comparison.',
      idea: [
        'The order of two people never changes. Newcomers squeeze in between others, leavers make a gap, but nobody overtakes. So every question has the same answer at the end of the day as at the moment when it was asked.',
        'Build the line with all the joining first, and pass over everything else. **Nobody is taken out**: who leaves keeps the place, because a question may have come before. Then walk along the finished line once and give everybody a number. Now answer the questions by comparing two numbers.',
      ],
      right: 'The friend stands in the line when somebody joins, and the newcomer comes directly behind. People who left and still hang in the chain do not disturb that: they stand between others without changing who of two is in front. So for two people who are in the line at the same time, the finished line has them in the order they really had.',
      use: 'Whenever all questions are known in advance and the thing that is asked about does not change later. That is called answering offline.',
      views: { line: { type: 'list', label: 'everybody who ever joined' }, place: { type: 'map', label: 'person and place, counted from 0' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ steps }) {
        const line = [1], answers = [], place = new Map(), gone = new Set(steps.filter(([kind]) => kind === 2).map(([, x]) => x))
        let people = 1
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: {}, line: { cells: [...line], tone }, place: { pairs: [...place], tone: mark }, answers: { cells: [...answers] } })
        yield draw('begin', 'Person 1 is the line. First look only at the steps in which somebody joins.')
        for (const [kind, x] of steps) {
          if (kind !== 1) continue
          const k = line.indexOf(x)
          line.splice(k + 1, 0, ++people)
          yield draw('join', `${people} joins behind ${x}.${gone.has(x) ? ` That ${x} leaves some time does not matter here.` : ''}`, { now: [k + 1], pair: [k] })
        }
        line.forEach((x, i) => place.set(x, i))
        yield draw('number', `The line is complete. Walk along it once and number all ${line.length}, also those who have left.`, { now: range(0, line.length) })
        for (const [kind, x, y] of steps) {
          if (kind !== 3) continue
          const front = place.get(x) < place.get(y) ? x : y, back = front === x ? y : x
          answers.push(front)
          yield draw('compare', `${x} or ${y}? ${front} has place ${place.get(front)} and ${back} has place ${place.get(back)}, so ${front} is in front.`, { good: [place.get(front)], pair: [place.get(back)] }, { good: [front], pair: [back] })
        }
        yield draw('end', `${answers.length === 1 ? 'The only question is' : answers.length ? `All ${answers.length} questions are` : 'No question was asked, so nothing is'} answered.`)
        return answers
      },
      code: {
        python: `
def who_is_in_front(steps):
    behind = [0, 0]                               #@ begin
    for kind, x, _ in steps:
        if kind == 1:
            behind.append(behind[x])              #@ join
            behind[x] = len(behind) - 1           #@ join
    place = [0] * len(behind)
    person, count = 1, 0
    while person:
        place[person] = count                     #@ number
        count += 1                                #@ number
        person = behind[person]                   #@ number
    answers = []
    for kind, x, y in steps:
        if kind == 3:
            answers.append(x if place[x] < place[y] else y)   #@ compare
    return answers                                #@ end
`,
        js: `
function whoIsInFront(steps) {
  const behind = [0, 0];                          //@ begin
  for (const [kind, x] of steps) {
    if (kind === 1) {
      behind.push(behind[x]);                     //@ join
      behind[x] = behind.length - 1;              //@ join
    }
  }
  const place = Array(behind.length).fill(0);
  for (let person = 1, count = 0; person; person = behind[person]) {
    place[person] = count++;                      //@ number
  }
  const answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 3) answers.push(place[x] < place[y] ? x : y);   //@ compare
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoIsInFront(int[][] steps) {
    int[] behind = new int[steps.length + 2];
    int people = 1;                               //@ begin
    for (int[] step : steps) {
      if (step[0] == 1) {
        behind[++people] = behind[step[1]];       //@ join
        behind[step[1]] = people;                 //@ join
      }
    }
    int[] place = new int[people + 1];
    int count = 0;
    for (int person = 1; person != 0; person = behind[person]) {
      place[person] = count++;                    //@ number
    }
    int[] answers = new int[steps.length];
    int asked = 0;
    for (int[] step : steps) {
      int x = step[1], y = step[2];
      if (step[0] == 3) answers[asked++] = place[x] < place[y] ? x : y;   //@ compare
    }
    return Arrays.copyOf(answers, asked);         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoIsInFront(vector<vector<int>>& steps) {
  vector<int> behind{0, 0};                       //@ begin
  for (auto& step : steps) {
    if (step[0] == 1) {
      int after = behind[step[1]];                //@ join
      behind[step[1]] = behind.size();            //@ join
      behind.push_back(after);                    //@ join
    }
  }
  vector<int> place(behind.size());
  int count = 0;
  for (int person = 1; person; person = behind[person]) {
    place[person] = count++;                      //@ number
  }
  vector<int> answers;
  for (auto& step : steps) {
    int x = step[1], y = step[2];
    if (step[0] == 3) answers.push_back(place[x] < place[y] ? x : y);   //@ compare
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'read-it-as-a-tree',
      name: 'Read it as a tree of friends',
      time: 'O(n)', space: 'O(n)',
      cost: 'Everybody is hung below one friend and comes onto the stack and off it once. The questions take one comparison each.',
      idea: [
        'Forget the line and write down only who joined behind whom. That is a tree with person 1 at the top. Directly behind somebody stands the friend who joined there **last**, with everybody who came in behind that friend. After them comes the friend who joined there before, and so on.',
        'So the line is a walk through the tree that visits a person first and then the branches, the latest one first. A stack does that: put the friends on it in the order in which they joined, and the last one comes off first.',
      ],
      right: 'Who joins behind x pushes everybody who came in behind x earlier farther back, and all who join later behind the newcomer stay between the two. So each branch stands in the line without a gap, and the branches below one person stand in reverse order of joining. That is the order in which the stack gives them out.',
      use: 'When you get the friendships and not the arrows of a list. The numbers also tell where the branch of a person begins and ends.',
      views: { friends: { type: 'tree', label: 'who joined behind whom' }, place: { type: 'map', label: 'person and place, counted from 0' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ steps }) {
        const kids = [[]], place = new Map(), answers = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: {}, friends: { cells: kids.map((_, i) => i + 1), kids: kids.map((list) => [...list].reverse()), root: 0, tone }, place: { pairs: [...place], tone: mark }, answers: { cells: [...answers] } })
        yield draw('begin', 'Person 1 is the top of the tree.')
        for (const [kind, x] of steps) {
          if (kind !== 1) continue
          const first = kids[x - 1].length
          kids[x - 1].push(kids.length)
          kids.push([])
          yield draw('join', `${kids.length} hangs below ${x}${first ? `, left of ${kids[x - 1][first - 1] + 1}, because the later one stands in front` : ''}.`, { now: [kids.length - 1], pair: [x - 1] })
        }
        const stack = [0]
        while (stack.length) { const i = stack.pop(); place.set(i + 1, place.size); stack.push(...kids[i]) }
        yield draw('number', `Number the people: first the person, then the branches from left to right. The line is ${[...place.keys()].join(', ')}.`, { now: range(0, kids.length) })
        for (const [kind, x, y] of steps) {
          if (kind !== 3) continue
          const front = place.get(x) < place.get(y) ? x : y, back = front === x ? y : x
          answers.push(front)
          yield draw('compare', `${x} or ${y}? Place ${place.get(front)} comes before place ${place.get(back)}, so the answer is ${front}.`, { good: [front - 1], pair: [back - 1] }, { good: [front], pair: [back] })
        }
        yield draw('end', `${answers.length === 1 ? 'The only question is' : answers.length ? `All ${answers.length} questions are` : 'No question was asked, so nothing is'} answered.`)
        return answers
      },
      code: {
        python: `
def who_is_in_front(steps):
    friends = [[], []]                            #@ begin
    for kind, x, _ in steps:
        if kind == 1:
            friends[x].append(len(friends))       #@ join
            friends.append([])                    #@ join
    place = [0] * len(friends)
    stack, count = [1], 0
    while stack:
        person = stack.pop()                      #@ number
        place[person] = count                     #@ number
        count += 1                                #@ number
        stack.extend(friends[person])             #@ number
    answers = []
    for kind, x, y in steps:
        if kind == 3:
            answers.append(x if place[x] < place[y] else y)   #@ compare
    return answers                                #@ end
`,
        js: `
function whoIsInFront(steps) {
  const friends = [[], []];                       //@ begin
  for (const [kind, x] of steps) {
    if (kind === 1) {
      friends[x].push(friends.length);            //@ join
      friends.push([]);                           //@ join
    }
  }
  const place = Array(friends.length).fill(0);
  const stack = [1];
  let count = 0;
  while (stack.length) {
    const person = stack.pop();                   //@ number
    place[person] = count++;                      //@ number
    for (const friend of friends[person]) stack.push(friend);   //@ number
  }
  const answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 3) answers.push(place[x] < place[y] ? x : y);   //@ compare
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoIsInFront(int[][] steps) {
    List<List<Integer>> friends = new ArrayList<>();
    friends.add(new ArrayList<>());
    friends.add(new ArrayList<>());               //@ begin
    for (int[] step : steps) {
      if (step[0] == 1) {
        friends.get(step[1]).add(friends.size()); //@ join
        friends.add(new ArrayList<>());           //@ join
      }
    }
    int[] place = new int[friends.size()];
    Deque<Integer> stack = new ArrayDeque<>();
    stack.push(1);
    int count = 0;
    while (!stack.isEmpty()) {
      int person = stack.pop();                   //@ number
      place[person] = count++;                    //@ number
      for (int friend : friends.get(person)) stack.push(friend);   //@ number
    }
    int[] answers = new int[steps.length];
    int asked = 0;
    for (int[] step : steps) {
      int x = step[1], y = step[2];
      if (step[0] == 3) answers[asked++] = place[x] < place[y] ? x : y;   //@ compare
    }
    return Arrays.copyOf(answers, asked);         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoIsInFront(vector<vector<int>>& steps) {
  vector<vector<int>> friends(2);                 //@ begin
  for (auto& step : steps) {
    if (step[0] == 1) {
      friends[step[1]].push_back(friends.size()); //@ join
      friends.push_back({});                      //@ join
    }
  }
  vector<int> place(friends.size()), stack{1};
  int count = 0;
  while (!stack.empty()) {
    int person = stack.back();                    //@ number
    stack.pop_back();                             //@ number
    place[person] = count++;                      //@ number
    for (int other : friends[person]) stack.push_back(other);   //@ number
  }
  vector<int> answers;
  for (auto& step : steps) {
    int x = step[1], y = step[2];
    if (step[0] == 3) answers.push_back(place[x] < place[y] ? x : y);   //@ compare
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes who came first',
      js: `
function whoIsInFront(steps) {
  return steps.filter(([kind]) => kind === 3).map(([, x, y]) => Math.min(x, y));
}
`,
    },
    {
      name: 'Puts the later friend behind the earlier one',
      js: `
function whoIsInFront(steps) {
  const friends = [[], []];
  for (const [kind, x] of steps) if (kind === 1) { friends[x].push(friends.length); friends.push([]); }
  const place = [], stack = [1];
  let count = 0;
  while (stack.length) {
    const person = stack.pop();
    place[person] = count++;
    for (let i = friends[person].length - 1; i >= 0; i--) stack.push(friends[person][i]);
  }
  return steps.filter(([kind]) => kind === 3).map(([, x, y]) => (place[x] < place[y] ? x : y));
}
`,
    },
    {
      name: 'Forgets the places of those who left',
      js: `
function whoIsInFront(steps) {
  const behind = [1, 0], before = [1, 0];
  for (const [kind, x] of steps) {
    if (kind === 1) {
      const person = behind.length, after = behind[x];
      behind.push(after); before.push(x);
      behind[x] = person; before[after] = person;
    } else if (kind === 2) {
      behind[before[x]] = behind[x]; before[behind[x]] = before[x];
    }
  }
  const place = Array(behind.length).fill(0);
  for (let person = behind[0], count = 1; person; person = behind[person]) place[person] = count++;
  return steps.filter(([kind]) => kind === 3).map(([, x, y]) => (place[x] < place[y] ? x : y));
}
`,
    },
    {
      name: 'Cuts the line where somebody leaves',
      js: `
function whoIsInFront(steps) {
  const behind = [0, 0];
  for (const [kind, x] of steps) {
    if (kind === 1) { behind.push(behind[x]); behind[x] = behind.length - 1; }
    if (kind === 2) behind[x] = 0;
  }
  const place = Array(behind.length).fill(0);
  for (let person = 1, count = 1; person; person = behind[person]) place[person] = count++;
  return steps.filter(([kind]) => kind === 3).map(([, x, y]) => (place[x] < place[y] ? x : y));
}
`,
    },
    {
      name: 'Counts the friends back to person 1',
      js: `
function whoIsInFront(steps) {
  const far = [0, 0], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) far.push(far[x] + 1);
    if (kind === 3) answers.push(far[x] < far[y] || (far[x] === far[y] && x > y) ? x : y);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking people out of the finished line', text: 'It is tempting to untie whoever leaves. But the questions are answered at the end, and some of them were asked while this person still stood there. Then the place is missing. Let everybody stay in the chain.', wrong: 'Forgets the places of those who left', shows: { steps: [[1, 1, 0], [3, 2, 1], [2, 2, 0]] } },
    { title: 'Adding friends at the wrong end', text: 'If two people join behind the same friend, the second one stands directly behind the friend, and the first one is pushed back. In the tree the branches therefore have to be read from the latest to the earliest.', wrong: 'Puts the later friend behind the earlier one', shows: { steps: [[1, 1, 0], [1, 1, 0], [3, 2, 3]] } },
    { title: 'Measuring the way to person 1', text: 'Somebody who came in through five friends can still stand close to the front, if all five joined near it. How deep a person hangs in the tree says nothing about the place.', wrong: 'Counts the friends back to person 1', shows: { steps: [[1, 1, 0], [1, 1, 0], [1, 3, 0], [3, 4, 2]] } },
    { title: 'Losing everybody behind a leaver', text: 'When a node is taken out of a chain, the one before it has to be tied to the one behind it. If only the arrow of the leaver is cleared, the rest of the line hangs in the air.', wrong: 'Cuts the line where somebody leaves', shows: { steps: [[1, 1, 0], [1, 2, 0], [2, 2, 0], [3, 3, 1]] } },
  ],
  questions: [
    { q: 'What if each question has to be answered at once?', a: 'Then give everybody a large number with much room in between, and a newcomer gets one between the two neighbours. When there is no room left, number a part of the line anew. With care this takes few steps on average. A balanced tree works as well.' },
    { q: 'Could I count how many people stand between two?', a: 'Not with the numbers alone, because people who have left are counted too. Keep a Fenwick tree over the places: 1 for everybody who is there, 0 for the others. Then go through the steps once more in order.' },
    { q: 'What if people could also change their place?', a: 'Then the order of two people can change, and an answer may be right now and wrong later. The finished line is of no use any more, and you need a structure that follows each step.' },
    { q: 'Why not use recursion for the tree?', a: 'If everybody joins behind the last one, the tree is a single branch of up to 100,000 people. So many calls inside each other are too much for Python and for others too. The stack has no such limit.' },
  ],
  related: ['a-row-with-moves-swaps-and-turns', 'is-one-node-above-the-other', 'undo-and-redo'],
}
