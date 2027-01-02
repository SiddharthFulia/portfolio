const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// Heights from `low` to `high`, n of them, each at least as tall as the one before
const rising = (n, low, high) => range(0, n).map((i) => low + Math.floor((i * (high - low + 1)) / n))

export default {
  rank: 10020,
  title: 'Rounds until nobody is smaller than the one before',
  also: ['remove smaller elements in rounds', 'steps until the array does not fall', 'non-decreasing array by removing', 'everybody in the line can see'],
  level: 'hard',
  sections: ['linked-lists'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['monotonic stack', 'dynamic programming', 'linked list'],
  topics: ['stacks', 'linked-lists'],
  about: 'Whoever sees nothing but the back of a taller person goes home, and the line closes up. How many rounds does that take?',

  task: [
    'People stand in a line, one behind the other, and watch a show in front of the first one. `heights` has their heights in centimetres, from the front to the back.',
    'Somebody who is **smaller** than the person directly in front of them sees nothing. Once a minute everybody checks, all at the same moment, and all who see nothing go home together. Then the others close the gaps, without changing their order. That is one round.',
    'So some people get a new person in front of them, and it may be a taller one. Return in how many rounds somebody goes home until all who are left can see.',
  ],
  call: {
    name: 'roundsUntilAllSee',
    takes: { heights: { type: 'int[]', label: 'Heights, from front to back', min: 50, max: 250, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [190, 158, 170, 150, 174, 182, 178, 195] }, out: 4, why: 'First 158, 150 and 178 go home. Now 170 stands right behind 190 and goes in the second round, although it could see before. 174 goes in the third and 182 in the fourth. 190 and 195 stay.' },
    { in: { heights: [200, 170, 150, 160, 165, 180] }, out: 4, why: '170 and 150 go in the first round. After that 160, 165 and 180 stand behind 200, and only the first of them is smaller than the one in front. They go one by one.' },
    { in: { heights: [180, 160, 160] }, out: 2, why: 'In the first round the last one looks over somebody of the same height and can see. In the second round 180 is in front.' },
    { in: { heights: [150, 150, 171] }, out: 0, why: 'Nobody is smaller than the person in front.' },
  ],
  limits: [
    { is: '1 to 200,000 people', so: 'There can be nearly as many rounds as people. Going through the whole line in every round would be 20 billion looks.' },
    { is: 'Each height between 50 and 250 centimetres', so: 'So in a long line many people have the same height. Somebody of the same height in front does not hide the show.' },
  ],
  hints: [
    'Take somebody with a taller person further in front. What has to happen to all the people between these two before he or she goes home?',
    'If everybody between the two is gone after round 5, in which round does the next one go? So for each person you need one number, the round of going home.',
    'Walk from the front to the back and keep the people on a stack who can still hide somebody. Who can be taken off for good when a taller one comes, and what do you have to remember of them?',
  ],
  asks: {
    views: { line: { type: 'row', bars: true, label: 'the line, the show is on the left', index: false } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, line: { cells: heights, tone } })
      yield draw('Eight people look to the left. Each one wants to see over the person directly in front.')
      yield draw('158 stands behind 190 and sees nothing. Nor do 150 and 178.', { bad: [1, 3, 6], pair: [0, 2, 5] })
      yield draw('170 stands behind 158 and can see. That 190 is further in front does not count.', { now: [2], pair: [1] })
      yield draw('After round 1 three are gone, and the others close up. Now 170 is right behind 190.', { gone: [1, 3, 6], bad: [2], pair: [0] })
      yield draw('Round 2 sends 170 home. In round 3 it is 174, in round 4 it is 182.', { gone: [1, 2, 3, 6], bad: [4, 5] })
      yield draw('190 and 195 are left, and both can see. Return 4.', { gone: [1, 2, 3, 4, 5, 6], good: [0, 7] })
    },
  },
  hidden: [
    { name: 'One person', in: { heights: [180] }, breaks: 'Code that looks at the person in front without asking whether there is one.' },
    { name: 'Four of the same height', in: { heights: [200, 150, 150, 150] }, breaks: 'Sending all three home at once. The second and the third 150 can see, until the 200 is directly in front of them.', catches: ['Sends people of the same height home'] },
    { name: 'The gap is still open', in: { heights: [200, 150, 170] }, breaks: 'Closing the gap during the round. 170 still stands behind 150 when everybody checks, and goes one round later.', catches: ['Closes each gap at once'] },
    { name: 'Three go together', in: { heights: [240, 200, 180, 160, 220] }, breaks: 'Waiting for each of the three on its own. They all go in round 1, so 220 goes in round 2.', catches: ['Adds up all waiting times', 'Counts the people in between'] },
    { name: 'A long wait behind a short one', in: { heights: [230, 210, 120, 130, 140, 150, 220] }, breaks: 'Taking the round of the last one that comes off the stack. 210 goes in round 1, but the 150 behind it stays until round 4.', catches: ['Takes the round of the last one only', 'Counts the people in between'] },
    { name: 'The tallest comes last', in: { heights: [210, 160, 170, 180, 240] }, breaks: 'Giving a round to somebody who never goes home. Nobody in front of 240 is taller, whatever happens to the others.', catches: ['Sends home people who see everything'] },
    { name: 'Smallest and largest height', in: { heights: [250, 50, 50, 50, 249, 250] }, breaks: 'Mixing up smaller and not taller. 249 waits until the third 50 has gone, and the last 250 is as tall as the first and stays.', catches: ['Sends people of the same height home'] },
    { name: 'Largest size, all alike', size: 200000, make: (r, n) => ({ heights: Array(n).fill(r.int(150, 190)) }), want: () => 0, breaks: 'Mixing up smaller and not taller. Nobody is smaller than the one in front, so nobody goes.', catches: ['Sends people of the same height home'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Each of the small slips. In such a long line there is a place for all of them.', catches: ['Adds up all waiting times', 'Counts the people in between', 'Sends people of the same height home', 'Closes each gap at once'] },
    { name: 'Largest size, groups going down', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => 250 - (Math.floor(i / Math.max(1, Math.floor(n / 2000))) % 200)) }), breaks: 'Sending a whole group home at once. A hundred people of each height stand together here, and from every group one goes in each round.', catches: ['Sends people of the same height home', 'Closes each gap at once'] },
    { name: 'Largest size, one in each round', size: 200000, make: 'worst', want: ({ heights }) => heights.length - 1, breaks: 'Asking the whole line in every round. The tallest stands at the front, and behind it they go home one by one in 199,999 rounds.', catches: ['ask-everybody', 'Closes each gap at once'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ heights: n > 8 ? r.ints(n, 50, 250) : r.list(n, () => (r.chance(0.2) ? r.int(195, 210) : r.int(150, r.pick([155, 190])))) }),
  worst: (n) => ({ heights: [250, ...rising(n - 1, 50, 249)] }),

  approaches: [
    {
      id: 'ask-everybody',
      name: 'Ask everybody in every round',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A round costs one look for each person who is left. When only one goes each time, 200,000 people need 199,999 rounds and 20 billion looks.',
      idea: 'Do what happens in the line. Compare everybody with the person directly in front and write all who can see into a new line. Nobody is taken out of the old one before all have been asked. When the new line is as long as the old one, it is over.',
      right: 'Each pass is one round, word for word. All look at the same old line, so the checks happen at the same moment, and the new line has the gaps closed.',
      use: 'For short lines, and when you expect few rounds. Among people in any order many go in the first rounds, and then even a long line is done soon.',
      views: { line: { type: 'row', bars: true, label: 'the line', index: false } },
      *steps({ heights }) {
        const gone = []
        let line = range(0, heights.length), rounds = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { rounds, line: line.length }, line: { cells: heights, tone: { gone: [...gone], ...tone } } })
        yield draw('begin', `${heights.length === 1 ? 'One person stands' : `${heights.length} people stand`} in the line.`)
        for (;;) {
          const leaving = line.filter((i, k) => k && heights[i] < heights[line[k - 1]])
          if (!leaving.length) break
          yield draw(['ask', 'stay'], `Ask all ${line.length}. ${and(leaving.map((i) => heights[i]))} ${leaving.length === 1 ? 'is' : 'are'} smaller than the person in front.`, { bad: leaving, pair: leaving.map((i) => line[line.indexOf(i) - 1]).filter((i) => !leaving.includes(i)) })
          line = line.filter((i) => !leaving.includes(i))
          gone.push(...leaving)
          rounds++
          yield draw('round', `Round ${rounds} is over: ${leaving.length === 1 ? 'one goes' : `${leaving.length} go`} home, and the line closes up.`)
        }
        yield draw(['ask', 'stay', 'end'], `Ask the ${many(line.length, 'person', 'people')} who ${line.length === 1 ? 'is' : 'are'} left: all can see. That took ${many(rounds, 'round')}.`, { good: [...line] })
        return rounds
      },
      code: {
        python: `
def rounds_until_all_see(heights):
    line, rounds = heights, 0                          #@ begin
    while True:
        rest = [line[0]]
        for i in range(1, len(line)):                  #@ ask
            if line[i] >= line[i - 1]:                 #@ ask
                rest.append(line[i])                   #@ stay
        if len(rest) == len(line):
            return rounds                              #@ end
        line = rest                                    #@ round
        rounds += 1                                    #@ round
`,
        js: `
function roundsUntilAllSee(heights) {
  let line = heights, rounds = 0;                      //@ begin
  while (true) {
    const rest = [line[0]];
    for (let i = 1; i < line.length; i++) {            //@ ask
      if (line[i] >= line[i - 1]) rest.push(line[i]);  //@ ask stay
    }
    if (rest.length === line.length) return rounds;    //@ end
    line = rest;                                       //@ round
    rounds++;                                          //@ round
  }
}
`,
        java: `
class Solution {
  static int roundsUntilAllSee(int[] heights) {
    int[] line = heights.clone();                      //@ begin
    int size = line.length, rounds = 0;                //@ begin
    while (true) {
      int[] rest = new int[size];
      rest[0] = line[0];
      int left = 1;
      for (int i = 1; i < size; i++) {                 //@ ask
        if (line[i] >= line[i - 1]) rest[left++] = line[i];   //@ ask stay
      }
      if (left == size) return rounds;                 //@ end
      line = rest;                                     //@ round
      size = left;                                     //@ round
      rounds++;                                        //@ round
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int roundsUntilAllSee(const vector<int>& heights) {
  vector<int> line = heights;                          //@ begin
  int rounds = 0;                                      //@ begin
  while (true) {
    vector<int> rest = {line[0]};
    for (size_t i = 1; i < line.size(); i++) {         //@ ask
      if (line[i] >= line[i - 1]) rest.push_back(line[i]);   //@ ask stay
    }
    if (rest.size() == line.size()) return rounds;     //@ end
    line = rest;                                       //@ round
    rounds++;                                          //@ round
  }
}
`,
      },
    },
    {
      id: 'ask-behind-the-gaps',
      name: 'Ask only those behind a gap',
      time: 'O(n)', space: 'O(n)',
      cost: 'After the first round every question belongs to a gap, and each person leaves one gap at most. So there are fewer than 2n questions, however many rounds it takes.',
      idea: [
        'Who could see in the last round and still has the same person in front can see now as well. Only somebody right behind a gap has to be asked again.',
        'Let each person know who is in front and who is behind. When somebody goes home, these two are linked with each other, and nobody else notices. The one behind goes on the list for the next round, unless he or she goes home in the same round.',
      ],
      right: 'The answer of a person depends on two heights only, their own and that of the person in front. As long as both stay the same, so does the answer. A new person in front comes only from a gap, and everybody behind a gap is asked. So each round finds the same people as asking the whole line would.',
      use: 'When you want to know who goes in which round, or when the rule is more complicated than a comparison of two heights. The list of those to ask works for every rule that looks at neighbours only.',
      views: { line: { type: 'row', bars: true, label: 'the line', index: false }, asked: { type: 'row', label: 'asked in this round', index: false } },
      *steps({ heights }) {
        const n = heights.length, front = range(-1, n - 1), behind = range(1, n + 1), gone = []
        let asked = range(1, n), rounds = 0, questions = 0
        const draw = (at, say, tone = {}, list = {}) => ({ at, say, vars: { rounds, questions }, line: { cells: heights, tone: { gone: [...gone], ...tone } }, asked: { cells: asked.map((i) => heights[i]), tone: list } })
        yield draw('begin', n === 1 ? 'Nobody stands in front of anybody. There is nobody to ask.' : 'In the first round everybody has to be asked except the one at the front.', { now: [...asked] })
        for (;;) {
          const leaving = asked.filter((i) => heights[i] < heights[front[i]])
          questions += asked.length
          if (!leaving.length) break
          rounds++
          yield draw(['ask', 'round'], `Round ${rounds}: ${asked.length === 1 ? 'one question' : `${asked.length} questions`}. ${and(leaving.map((i) => heights[i]))} ${leaving.length === 1 ? 'sees' : 'see'} nothing.`, { bad: leaving, now: asked.filter((i) => !leaving.includes(i)) }, { bad: leaving.map((i) => asked.indexOf(i)) })
          for (const i of leaving) { gone.push(i); behind[front[i]] = behind[i]; if (behind[i] < n) front[behind[i]] = front[i] }
          asked = leaving.map((i) => behind[i]).filter((i) => i < n && !gone.includes(i))
          yield draw(['link', 'next'], asked.length ? `Link the people on both sides of each gap. Only ${and(asked.map((i) => heights[i]))} ${asked.length === 1 ? 'has' : 'have'} a new person in front.` : 'Nobody stands behind the gap, so nobody has to be asked again.', { now: [...asked], pair: asked.map((i) => front[i]).filter((i) => i >= 0) })
        }
        yield draw(['ask', 'end'], `${asked.length ? `${and(asked.map((i) => heights[i]))} can see now. ` : ''}Nobody goes any more, after ${many(rounds, 'round')} and ${many(questions, 'question')}.`, { good: range(0, n).filter((i) => !gone.includes(i)) })
        return rounds
      },
      code: {
        python: `
def rounds_until_all_see(heights):
    n, rounds = len(heights), 0                        #@ begin
    front = [i - 1 for i in range(n)]                  #@ begin
    behind = [i + 1 for i in range(n)]                 #@ begin
    gone = [False] * n                                 #@ begin
    asked = list(range(1, n))                          #@ begin
    while True:
        leaving = [i for i in asked if heights[i] < heights[front[i]]]   #@ ask
        if not leaving:
            return rounds                              #@ end
        rounds += 1                                    #@ round
        for i in leaving:                              #@ link
            gone[i] = True                             #@ link
            behind[front[i]] = behind[i]               #@ link
            if behind[i] < n:                          #@ link
                front[behind[i]] = front[i]            #@ link
        asked = [behind[i] for i in leaving            #@ next
                 if behind[i] < n and not gone[behind[i]]]   #@ next
`,
        js: `
function roundsUntilAllSee(heights) {
  const n = heights.length;                            //@ begin
  const front = heights.map((_, i) => i - 1);          //@ begin
  const behind = heights.map((_, i) => i + 1);         //@ begin
  const gone = new Uint8Array(n);                      //@ begin
  let asked = behind.slice(0, n - 1), rounds = 0;      //@ begin
  while (true) {
    const leaving = asked.filter((i) => heights[i] < heights[front[i]]);   //@ ask
    if (leaving.length === 0) return rounds;           //@ end
    rounds++;                                          //@ round
    for (const i of leaving) {                         //@ link
      gone[i] = 1;                                     //@ link
      behind[front[i]] = behind[i];                    //@ link
      if (behind[i] < n) front[behind[i]] = front[i];  //@ link
    }
    asked = leaving.map((i) => behind[i]).filter((i) => i < n && !gone[i]);   //@ next
  }
}
`,
        java: `
class Solution {
  static int roundsUntilAllSee(int[] heights) {
    int n = heights.length, rounds = 0;                //@ begin
    int[] front = new int[n], behind = new int[n], asked = new int[n];   //@ begin
    boolean[] gone = new boolean[n];                   //@ begin
    for (int i = 0; i < n; i++) {                      //@ begin
      front[i] = i - 1;                                //@ begin
      behind[i] = i + 1;                               //@ begin
      asked[i] = i + 1;                                //@ begin
    }
    int size = n - 1;                                  //@ begin
    while (true) {
      int leaving = 0;                                 //@ ask
      for (int k = 0; k < size; k++) {                 //@ ask
        int i = asked[k];                              //@ ask
        if (heights[i] < heights[front[i]]) asked[leaving++] = i;   //@ ask
      }
      if (leaving == 0) return rounds;                 //@ end
      rounds++;                                        //@ round
      for (int k = 0; k < leaving; k++) {              //@ link
        int i = asked[k];                              //@ link
        gone[i] = true;                                //@ link
        behind[front[i]] = behind[i];                  //@ link
        if (behind[i] < n) front[behind[i]] = front[i];   //@ link
      }
      size = 0;
      for (int k = 0; k < leaving; k++) {              //@ next
        int i = behind[asked[k]];                      //@ next
        if (i < n && !gone[i]) asked[size++] = i;      //@ next
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int roundsUntilAllSee(const vector<int>& heights) {
  int n = heights.size(), rounds = 0;                  //@ begin
  vector<int> front(n), behind(n), asked;              //@ begin
  vector<char> gone(n, 0);                             //@ begin
  for (int i = 0; i < n; i++) {                        //@ begin
    front[i] = i - 1;                                  //@ begin
    behind[i] = i + 1;                                 //@ begin
    if (i > 0) asked.push_back(i);                     //@ begin
  }
  while (true) {
    vector<int> leaving;                               //@ ask
    for (int i : asked) {                              //@ ask
      if (heights[i] < heights[front[i]]) leaving.push_back(i);   //@ ask
    }
    if (leaving.empty()) return rounds;                //@ end
    rounds++;                                          //@ round
    for (int i : leaving) {                            //@ link
      gone[i] = 1;                                     //@ link
      behind[front[i]] = behind[i];                    //@ link
      if (behind[i] < n) front[behind[i]] = front[i];  //@ link
    }
    asked.clear();
    for (int i : leaving) {                            //@ next
      if (behind[i] < n && !gone[behind[i]]) asked.push_back(behind[i]);   //@ next
    }
  }
}
`,
      },
    },
    {
      id: 'stack-of-rounds',
      name: 'A stack that carries the rounds along',
      time: 'O(n)', space: 'O(n)',
      cost: 'Everybody is put on the stack once and taken off once at most. For 200,000 people that is at most 400,000 moves, whether there are 3 rounds or 199,999.',
      idea: [
        'Find out for each person in which round he or she goes home. That depends only on the people in front, so one walk from the front to the back is enough.',
        'Take somebody, and the nearest taller person in front. Everybody between the two has to be gone first. As soon as the last of them has left, the two stand together, and one round later our person goes. So the round is one more than the **largest** round in between.',
        'The stack holds the people who can still hide somebody, the nearest on top, each with a round. Who is not taller than the newcomer is taken off and never needed again: behind the newcomer nobody can be hidden by them for longer. What stays of them is the largest of their rounds. If the stack is empty in the end, nobody in front is taller, and the newcomer never goes: round 0.',
      ],
      right: 'The people between somebody and the nearest taller one are not taller than that somebody. So none of them can send our person home, and all of them do go before, because the taller one is in front of them too. The round after the last one has left is the first in which the taller person is directly in front. Those taken off the stack before stand in between as well, but each of them left earlier than the one who took them off, or stays because nobody in front is taller. So the largest round on the stack is enough.',
      use: 'When only the number of rounds counts. It is the walk for the next larger value, with one number more for each entry.',
      views: { line: { type: 'row', bars: true, label: 'the line', index: false }, leaves: { type: 'row', label: 'goes home in round (0: stays)', index: false }, stack: { type: 'stack', label: 'can still hide somebody' } },
      *steps({ heights }) {
        const stack = [], leaves = heights.map(() => null)
        let most = 0
        const draw = (at, say, tone = {}, row = {}) => ({ at, say, vars: { most }, line: { cells: heights, tone }, leaves: { cells: [...leaves], tone: row }, stack: { cells: stack.map((i) => heights[i]), tone: { now: tone.top ?? [] } } })
        yield draw('begin', 'Walk from the front to the back, and write under each person the round of going home.')
        for (let i = 0; i < heights.length; i++) {
          let round = 0
          const off = []
          while (stack.length && heights[stack.at(-1)] <= heights[i]) { const j = stack.pop(); off.unshift(j); round = Math.max(round, leaves[j]) }
          const waited = round, hider = stack.at(-1)
          round = stack.length ? round + 1 : 0
          leaves[i] = round
          most = Math.max(most, round)
          stack.push(i)
          const say = hider === undefined
            ? `${heights[i]}: ${off.length ? `take ${and(off.map((j) => heights[j]))} off. Nobody` : 'nobody'} in front is taller, so this one stays.`
            : off.length
              ? `${heights[i]}: ${and(off.map((j) => heights[j]))} ${off.length === 1 ? 'goes' : 'go'} first, the last in round ${waited}. Then ${heights[hider]} is in front: round ${round}.`
              : `${heights[i]} stands right behind ${heights[hider]} and goes in round 1.`
          yield draw([...(off.length ? ['off'] : []), ...(hider === undefined ? [] : ['round']), 'put'], say, { now: [i], pair: hider === undefined ? [] : [hider], kept: off }, { now: [i], kept: off })
        }
        yield draw('end', `The last round in which somebody goes is ${most ? `round ${most}` : 'none at all, so return 0'}.`, { good: range(0, heights.length).filter((i) => !leaves[i]), gone: range(0, heights.length).filter((i) => leaves[i]) }, { good: most ? leaves.flatMap((x, i) => (x === most ? [i] : [])) : [] })
        return most
      },
      code: {
        python: `
def rounds_until_all_see(heights):
    stack, most = [], 0                                #@ begin
    for height in heights:
        leaves = 0
        while stack and stack[-1][0] <= height:        #@ off
            leaves = max(leaves, stack.pop()[1])       #@ off
        if stack:
            leaves += 1                                #@ round
        else:
            leaves = 0
        most = max(most, leaves)                       #@ put
        stack.append((height, leaves))                 #@ put
    return most                                        #@ end
`,
        js: `
function roundsUntilAllSee(heights) {
  const stack = [], rounds = [];                       //@ begin
  let most = 0;                                        //@ begin
  for (const height of heights) {
    let leaves = 0;
    while (stack.length && stack.at(-1) <= height) {   //@ off
      stack.pop();                                     //@ off
      leaves = Math.max(leaves, rounds.pop());         //@ off
    }
    if (stack.length) {
      leaves++;                                        //@ round
    } else {
      leaves = 0;
    }
    most = Math.max(most, leaves);                     //@ put
    stack.push(height);                                //@ put
    rounds.push(leaves);                               //@ put
  }
  return most;                                         //@ end
}
`,
        java: `
class Solution {
  static int roundsUntilAllSee(int[] heights) {
    int[] stack = new int[heights.length];             //@ begin
    int[] rounds = new int[heights.length];            //@ begin
    int size = 0, most = 0;                            //@ begin
    for (int height : heights) {
      int leaves = 0;
      while (size > 0 && stack[size - 1] <= height) {  //@ off
        size--;                                        //@ off
        leaves = Math.max(leaves, rounds[size]);       //@ off
      }
      if (size > 0) {
        leaves++;                                      //@ round
      } else {
        leaves = 0;
      }
      most = Math.max(most, leaves);                   //@ put
      stack[size] = height;                            //@ put
      rounds[size++] = leaves;                         //@ put
    }
    return most;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int roundsUntilAllSee(const vector<int>& heights) {
  vector<pair<int, int>> stack;                        //@ begin
  int most = 0;                                        //@ begin
  for (int height : heights) {
    int leaves = 0;
    while (!stack.empty() && stack.back().first <= height) {   //@ off
      leaves = max(leaves, stack.back().second);       //@ off
      stack.pop_back();                                //@ off
    }
    if (!stack.empty()) {
      leaves++;                                        //@ round
    } else {
      leaves = 0;
    }
    most = max(most, leaves);                          //@ put
    stack.push_back({height, leaves});                 //@ put
  }
  return most;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Adds up all waiting times', js: variant({ take: 'leaves += rounds.pop();' }) },
    { name: 'Counts the people in between', js: variant({ take: 'rounds.pop(); leaves++;' }) },
    { name: 'Takes the round of the last one only', js: variant({ take: 'leaves = rounds.pop();' }) },
    { name: 'Sends people of the same height home', js: variant({ compare: '<' }) },
    { name: 'Sends home people who see everything', js: variant({ empty: 'leaves++;' }) },
    { name: 'Closes each gap at once', js: `
function roundsUntilAllSee(heights) {
  const front = [], rounds = [];
  let most = 0;
  for (const height of heights) {
    while (front.length && front.at(-1) <= height) { front.pop(); rounds.pop(); }
    const round = front.length ? 1 : 0;
    most = Math.max(most, round);
    front.push(height);
    rounds.push(round);
  }
  return most;
}
` },
  ],
  mistakes: [
    { title: 'Adding where the largest counts', text: 'People who go home in the same round do not wait for each other. Three who leave in round 1 cost one round and not three, so take the largest of their rounds, plus one.', wrong: 'Adds up all waiting times', shows: { heights: [230, 200, 190, 180, 210] } },
    { title: 'Trusting the last one you take off', text: 'The stack is in order by height, not by round. Somebody at the bottom can have gone in round 1, while the smaller ones behind stayed much longer. Look at the round of each one that comes off.', wrong: 'Takes the round of the last one only', shows: { heights: [220, 190, 140, 150, 160, 200] } },
    { title: 'Closing the gaps too early', text: 'All check at the same moment. Somebody behind a person who goes home right now still has that person in front and can see over them. The taller one further in front matters only from the next round on.', wrong: 'Closes each gap at once', shows: { heights: [190, 160, 170, 180] } },
    { title: 'Smaller is not the same as not taller', text: 'Two of the same height do not hide the show from each other. So on the stack somebody of the same height has to come off like a smaller one, and the comparison needs the equals sign.', wrong: 'Sends people of the same height home', shows: { heights: [185, 155, 155, 155] } },
    { title: 'Forgetting who never leaves', text: 'When the stack is empty, nobody in front is taller. This person stays for ever, whatever rounds were collected on the way, and must not hand on a round either.', wrong: 'Sends home people who see everything', shows: { heights: [180, 160, 170, 190] } },
  ],
  questions: [
    { q: 'Why does the walk go from the front to the back?', a: 'Because the round of a person depends only on the people in front. Those behind change nothing for them. In this direction everything you need is known when you come to somebody.' },
    { q: 'Could I go from the back to the front as well?', a: 'Yes. Then the stack holds people who have not met a taller one yet, and the taller one takes them off and counts: the larger of its own count plus one and the round of the one taken off. It works, but it is harder to explain.' },
    { q: 'Who is left in the end?', a: 'Everybody who is at least as tall as all the people in front. You can find them in one walk with the largest height so far. So it is known who stays long before it is known how many rounds it takes.' },
    { q: 'Does it help that there are only 201 heights?', a: 'A little. The stack is strictly falling after each step, so it never holds more than 201 people. The time stays O(n), and the code works for any numbers.' },
    { q: 'What if both neighbours could send somebody home?', a: 'Then the round of a person would depend on both sides, and one walk in one direction can\'t know it. The list of those behind a gap still works: ask the people on both sides of each gap.' },
  ],
  related: ['trees-that-take-each-others-water', 'numbers-that-run-into-each-other', 'next-larger-value-to-the-right', 'pairs-of-towers-that-see-each-other', 'ways-to-place-rooks-under-a-skyline'],
}

// The last approach with one slip
function variant({ compare = '<=', take = 'leaves = Math.max(leaves, rounds.pop());', empty = 'leaves = 0;' }) {
  return `
function roundsUntilAllSee(heights) {
  const stack = [], rounds = [];
  let most = 0;
  for (const height of heights) {
    let leaves = 0;
    while (stack.length && stack.at(-1) ${compare} height) {
      stack.pop();
      ${take}
    }
    if (stack.length) leaves++;
    else ${empty}
    most = Math.max(most, leaves);
    stack.push(height);
    rounds.push(leaves);
  }
  return most;
}
`
}
