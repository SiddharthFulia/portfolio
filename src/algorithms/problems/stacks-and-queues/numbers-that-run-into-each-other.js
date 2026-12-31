const way = (x) => (x > 0 ? 'right' : 'left')

export default {
  rank: 250,
  title: 'Numbers that run into each other',
  also: ['asteroid collision', 'collisions on a line'],
  level: 'medium',
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'Sleds glide towards each other on a narrow track. Of two that meet, the lighter one drops out. Which ones are left at the end?',

  task: [
    'Sleds stand in a row on a frozen canal and all start at the same moment, equally fast. In the list `sleds` the size of a number is the weight of a sled and its sign the direction: 5 glides to the right, -5 to the left.',
    'The canal is too narrow to pass. When two sleds meet, the lighter one is taken off the ice, and the heavier one glides on as if nothing had happened. If both weigh the same, both are taken off. Return the sleds that are left when nobody can meet anybody any more, in the order of the list.',
  ],
  call: {
    name: 'whatIsLeft',
    takes: { sleds: { type: 'int[]', label: 'Sleds', min: -1000, max: 1000, least: 0, upTo: 50000, most: 10 } },
    gives: 'int[]',
    valid: ({ sleds }) => (sleds.includes(0) ? 'Sleds: a 0 has no direction. Take numbers below or above 0.' : undefined),
  },
  examples: [
    { in: { sleds: [-2, 4, 7, -5, 3, -9, 6, -1] }, out: [-2, -9, 6], why: 'The -5 meets the 7 and drops out. The -9 meets 3, 7 and 4 one after the other and wins each time. The last -1 loses against the 6. Nobody ever comes towards the -2.' },
    { in: { sleds: [5, -5, 8, -3, 3] }, out: [8, 3], why: '5 and -5 weigh the same, so both are taken off. The -3 meets the 8 and loses. The 3 at the end glides the same way as the 8 and never meets it.' },
    { in: { sleds: [-4, -1, 2, 6] }, out: [-4, -1, 2, 6], why: 'The first two glide to the left, the others to the right. They only get further apart.' },
  ],
  limits: [
    { is: '0 to 50,000 sleds', so: 'Up to 49,999 meetings. If you search the row from the beginning after each of them, that can be more than a billion steps.' },
    { is: 'Each weight from 1 to 1,000, so numbers from -1,000 to 1,000', so: 'There is no 0. The sign alone tells the direction.', met: ({ sleds }) => sleds.includes(-1000) && sleds.includes(1000) && sleds.includes(1) },
  ],
  hints: [
    'Which two neighbours can meet at all? Of the four ways to combine two directions only one leads to a meeting.',
    'Read the row from the left. A sled that glides to the right has no enemy so far. When one comes that glides to the left, whom does it meet first?',
    'It meets the sled that you noted last, then perhaps the one before it. Keep those that glide to the right in such a way that the newest is at hand.',
  ],
  asks: {
    views: { sleds: { type: 'row', label: 'sleds' }, left: { type: 'row', label: 'left on the ice', index: false } },
    *steps({ sleds }) {
      const draw = (say, tone = {}, left = [], leftTone = {}, vars = {}) => ({ say, vars, sleds: { cells: sleds, tone }, left: { cells: left, tone: leftTone } })
      yield draw('Eight sleds. 4, 7, 3 and 6 glide to the right, the ones with a minus to the left.', { good: [1, 2, 4, 6], pair: [0, 3, 5, 7] })
      yield draw('7 and -5 glide towards each other. The 7 is heavier, so the 5 is taken off. The 7 keeps its whole weight.', { good: [2], bad: [3] })
      yield draw('-9 meets the 3 first. It is heavier and glides on, now towards the 7 and then the 4.', { good: [5], bad: [4, 2, 1] })
      yield draw('-2 and 4 do not meet, although their directions differ. They move away from each other.', { gone: [0, 1] })
      yield draw('Nor does anybody meet by gliding the same way: all are equally fast.', { gone: [1, 2] })
      yield draw('Left are -2, -9 and 6, in this order. Two sleds of the same weight would both be gone.', { kept: [0, 5, 6] }, [-2, -9, 6], { good: [0, 1, 2] }, { answer: [-2, -9, 6] })
    },
  },
  cases: [
    { name: 'No sleds', in: { sleds: [] } },
    { name: 'A single sled', in: { sleds: [-3] } },
    { name: 'All glide to the right', in: { sleds: [3, 1, 2] } },
    { name: 'One clears the whole track', in: { sleds: [6, 4, 5, 2, -8] } },
    { name: 'The first one stops all others', in: { sleds: [9, -2, -8, -5, -1] } },
    { name: 'A win, then a draw', in: { sleds: [3, 1, -3, 2] } },
    { name: 'Two draws, one inside the other', in: { sleds: [7, 4, -4, -7] } },
    { name: 'Same weight, same direction', in: { sleds: [5, 5, -5] } },
    { name: 'Heaviest and lightest', in: { sleds: [-1, 1000, -1000, 1, -1000] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 9)) {
    const top = n > 9 ? 1000 : 6
    return { sleds: r.list(n, () => r.int(1, top) * (r.chance(0.5) ? 1 : -1)) }
  },
  worst: (n) => ({ sleds: Array.from({ length: n }, (_, i) => (i < n / 2 ? 1000 : -1 - (i % 999))) }),

  approaches: [
    {
      id: 'one-meeting-at-a-time',
      name: 'Settle one meeting, then look again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There can be up to n − 1 meetings. After each one the search starts at the left end again and may pass half of the row before it finds the next pair.',
      idea: [
        'Two neighbours meet exactly when the left one glides to the right and the right one to the left. Search the row for the first such pair.',
        'Take the lighter one off, or both if they weigh the same. By that others have become neighbours, so begin the search again. When no pair is found any more, the row is the answer.',
      ],
      right: 'Take two neighbours that glide towards each other. Nobody stands between them, and nobody can reach either of them from behind, because all are equally fast. So the next thing that happens to both is that they meet, whatever goes on elsewhere. Settling this meeting now and not later changes nothing. When there is no such pair, all sleds to the left glide left and all others right, and nobody meets again.',
      use: 'For short rows, or to play the task by hand. As a check for the faster way it is hard to get wrong.',
      views: { ice: { type: 'row', label: 'sleds on the ice' } },
      *steps({ sleds }) {
        const ice = [...sleds]
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { ...vars, 'on the ice': ice.length }, ice: { cells: ice, tone } })
        yield draw('begin', ice.length ? `${ice.length === 1 ? 'One sled' : `${ice.length} sleds`}. Search from the left for one that glides right with one behind it that glides left.` : 'There is no sled, so nobody can meet.')
        let i = 0
        while (i + 1 < ice.length) {
          const a = ice[i], b = ice[i + 1]
          if (a < 0 || b > 0) { i++; continue }
          const found = `${a} and ${b} are the first neighbours that glide towards each other.`
          if (a === -b) {
            yield draw('both', `${found} They weigh the same, so both are taken off.`, { bad: [i, i + 1] }, { i })
            ice.splice(i, 2)
          } else if (a > -b) {
            yield draw('second', `${found} ${a} is heavier, so ${b} is taken off.`, { good: [i], bad: [i + 1] }, { i })
            ice.splice(i + 1, 1)
          } else {
            yield draw('first', `${found} ${-b} is heavier than ${a}, so ${a} is taken off and ${b} glides on.`, { good: [i + 1], bad: [i] }, { i })
            ice.splice(i, 1)
          }
          i = 0
        }
        const right = ice.findIndex((x) => x > 0)
        yield draw(['look', 'end'], !ice.length ? 'The ice is empty. The answer is an empty list.' : right > 0 ? 'No pair glides towards each other any more. The front ones glide left, the others right.' : `No pair glides towards each other. All that are left glide to the ${way(ice[0])}.`, { good: ice.map((_, j) => j) })
        return ice
      },
      code: {
        python: `
def what_is_left(sleds):
    ice = list(sleds)                            #@ begin
    i = 0                                        #@ begin
    while i + 1 < len(ice):                      #@ look
        a, b = ice[i], ice[i + 1]
        if a < 0 or b > 0:                       #@ look
            i += 1                               #@ look
            continue
        if a == -b:                              #@ both
            del ice[i:i + 2]                     #@ both
        elif a > -b:                             #@ second
            del ice[i + 1]                       #@ second
        else:                                    #@ first
            del ice[i]                           #@ first
        i = 0
    return ice                                   #@ end
`,
        js: `
function whatIsLeft(sleds) {
  const ice = [...sleds];                        //@ begin
  let i = 0;                                     //@ begin
  while (i + 1 < ice.length) {                   //@ look
    const a = ice[i], b = ice[i + 1];
    if (a < 0 || b > 0) {                        //@ look
      i++;                                       //@ look
      continue;
    }
    if (a === -b) {                              //@ both
      ice.splice(i, 2);                          //@ both
    } else if (a > -b) {                         //@ second
      ice.splice(i + 1, 1);                      //@ second
    } else {                                     //@ first
      ice.splice(i, 1);                          //@ first
    }
    i = 0;
  }
  return ice;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> whatIsLeft(int[] sleds) {
    List<Integer> ice = new ArrayList<>();       //@ begin
    for (int sled : sleds) ice.add(sled);        //@ begin
    int i = 0;                                   //@ begin
    while (i + 1 < ice.size()) {                 //@ look
      int a = ice.get(i), b = ice.get(i + 1);
      if (a < 0 || b > 0) {                      //@ look
        i++;                                     //@ look
        continue;
      }
      if (a == -b) {                             //@ both
        ice.remove(i + 1);                       //@ both
        ice.remove(i);                           //@ both
      } else if (a > -b) {                       //@ second
        ice.remove(i + 1);                       //@ second
      } else {                                   //@ first
        ice.remove(i);                           //@ first
      }
      i = 0;
    }
    return ice;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whatIsLeft(vector<int> sleds) {
  vector<int> ice = sleds;                       //@ begin
  size_t i = 0;                                  //@ begin
  while (i + 1 < ice.size()) {                   //@ look
    int a = ice[i], b = ice[i + 1];
    if (a < 0 || b > 0) {                        //@ look
      i++;                                       //@ look
      continue;
    }
    if (a == -b) {                               //@ both
      ice.erase(ice.begin() + i, ice.begin() + i + 2);   //@ both
    } else if (a > -b) {                         //@ second
      ice.erase(ice.begin() + i + 1);            //@ second
    } else {                                     //@ first
      ice.erase(ice.begin() + i);                //@ first
    }
    i = 0;
  }
  return ice;                                    //@ end
}
`,
      },
    },
    {
      id: 'stack-of-those-going-right',
      name: 'A stack of those that glide right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each sled goes onto the stack at most once and leaves it at most once. So the inner loop takes at most n rounds over the whole run, not for each sled.',
      idea: [
        'Read the row from left to right and keep two groups: the sleds that glide right and may still meet somebody, and those that are off to the left for good.',
        'A sled that glides right waits on a stack. One that glides left first meets the newest of the waiting ones, the top. As long as the top is lighter, take it off and let the next one come.',
        'Then there are three ends. The stack is empty: the sled is free. The top weighs the same: both are gone. The top is heavier: only the new one is gone.',
      ],
      right: 'All waiting sleds stand to the left of the new one and glide towards it, the newest nearest to it. So it meets them exactly in the order from top to bottom, and never one further down before the top is gone. Who gets through to the left has nobody before it who glides right, so nobody can stop it any more. And what comes later in the row can only change the stack, never the free ones.',
      use: 'Always. The same picture, new things that wipe out older ones until a stronger one stands in the way, is behind many tasks with a stack.',
      views: { sleds: { type: 'row', label: 'sleds' }, free: { type: 'items', label: 'off to the left, free' }, right: { type: 'stack', label: 'glide right, the newest on top' } },
      *steps({ sleds }) {
        const free = [], right = [], out = [], from = []
        const draw = (at, say, i, tone = {}, top) => ({ at, say, vars: i < sleds.length ? { sled: sleds[i] } : {}, sleds: { cells: sleds, tone: { gone: out, ...tone } }, free: { cells: free }, right: { cells: right, tone: top && right.length ? { [top]: [right.length - 1] } : {} } })
        yield draw('begin', sleds.length ? 'Sleds that glide right wait on a stack, a pile with the last one on top. Whoever comes from the right meets the top one first.' : 'There is no sled, so both groups stay empty.', sleds.length)
        for (const [i, sled] of sleds.entries()) {
          if (sled > 0) {
            const before = right.at(-1)
            right.push(sled)
            from.push(i)
            yield draw('right', before ? `${sled} glides right, just as fast as the ${before} before it. It goes on top, because whoever comes meets it first.` : `${sled} glides right. Whoever comes towards it stands further back in the row, so it waits on the stack.`, i, { now: [i] }, 'good')
            continue
          }
          let won = 0
          while (right.length && right.at(-1) < -sled) {
            yield draw('beat', `${won++ ? `Next in its way is ${right.at(-1)}` : `${sled} glides left and meets the top, ${right.at(-1)}`}. ${-sled} is heavier, so ${right.at(-1)} is taken off.`, i, { now: [i], bad: [from.at(-1)] }, 'bad')
            right.pop()
            out.push(from.pop())
          }
          if (!right.length) {
            free.push(sled)
            yield draw('free', `${won ? 'The stack is empty now' : `${sled} glides left, and the stack is empty`}. Nobody can stop ${won ? sled : 'it'} any more, it is free.`, i, { good: [i] })
          } else if (right.at(-1) === -sled) {
            yield draw(['last', 'both'], `${won ? 'Next comes' : `${sled} meets the top,`} ${right.at(-1)}, which weighs the same. Both are taken off.`, i, { bad: [i, from.at(-1)] }, 'bad')
            right.pop()
            out.push(from.pop(), i)
          } else {
            out.push(i)
            yield draw('last', `${won ? 'Next comes' : `${sled} meets the top,`} ${right.at(-1)}. That one is heavier, so it stays, and ${sled} is taken off.`, i, { bad: [i] }, 'kept')
          }
        }
        const answer = [...free, ...right]
        yield draw('end', answer.length ? `First those that are free, then those that still glide right: ${answer.length > 8 ? `${answer.length} sleds` : answer.join(', ')}.` : 'Both groups are empty, so nobody is left.', sleds.length, { good: sleds.map((_, i) => i).filter((i) => !out.includes(i)) })
        return answer
      },
      code: {
        python: `
def what_is_left(sleds):
    free = []                                    #@ begin
    right = []                                   #@ begin
    for sled in sleds:
        if sled > 0:                             #@ right
            right.append(sled)                   #@ right
            continue
        while right and right[-1] < -sled:       #@ beat
            right.pop()                          #@ beat
        if not right:                            #@ free
            free.append(sled)                    #@ free
        elif right[-1] == -sled:                 #@ last
            right.pop()                          #@ both
    return free + right                          #@ end
`,
        js: `
function whatIsLeft(sleds) {
  const free = [];                               //@ begin
  const right = [];                              //@ begin
  for (const sled of sleds) {
    if (sled > 0) {                              //@ right
      right.push(sled);                          //@ right
      continue;
    }
    while (right.length && right.at(-1) < -sled) {   //@ beat
      right.pop();                               //@ beat
    }
    if (!right.length) {                         //@ free
      free.push(sled);                           //@ free
    } else if (right.at(-1) === -sled) {         //@ last
      right.pop();                               //@ both
    }
  }
  return [...free, ...right];                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> whatIsLeft(int[] sleds) {
    List<Integer> free = new ArrayList<>();      //@ begin
    Deque<Integer> right = new ArrayDeque<>();   //@ begin
    for (int sled : sleds) {
      if (sled > 0) {                            //@ right
        right.addLast(sled);                     //@ right
        continue;
      }
      while (!right.isEmpty() && right.peekLast() < -sled) {   //@ beat
        right.removeLast();                      //@ beat
      }
      if (right.isEmpty()) {                     //@ free
        free.add(sled);                          //@ free
      } else if (right.peekLast() == -sled) {    //@ last
        right.removeLast();                      //@ both
      }
    }
    free.addAll(right);                          //@ end
    return free;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whatIsLeft(vector<int> sleds) {
  vector<int> free, right;                       //@ begin
  for (int sled : sleds) {
    if (sled > 0) {                              //@ right
      right.push_back(sled);                     //@ right
      continue;
    }
    while (!right.empty() && right.back() < -sled) {   //@ beat
      right.pop_back();                          //@ beat
    }
    if (right.empty()) {                         //@ free
      free.push_back(sled);                      //@ free
    } else if (right.back() == -sled) {          //@ last
      right.pop_back();                          //@ both
    }
  }
  free.insert(free.end(), right.begin(), right.end());   //@ end
  return free;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets each sled that glides left meet only one other',
      js: `
function whatIsLeft(sleds) {
  const ice = [];
  for (const x of sleds) {
    const top = ice.at(-1);
    if (x > 0 || !(top > 0)) ice.push(x);
    else if (top === -x) ice.pop();
    else if (top < -x) { ice.pop(); ice.push(x); }
  }
  return ice;
}
`,
    },
    {
      name: 'Takes only one off when both weigh the same',
      js: `
function whatIsLeft(sleds) {
  const ice = [];
  for (const x of sleds) {
    while (x < 0 && ice.at(-1) > 0 && ice.at(-1) < -x) ice.pop();
    if (x > 0 || !(ice.at(-1) > 0)) ice.push(x);
  }
  return ice;
}
`,
    },
    {
      name: 'Lets sleds meet that move away from each other',
      js: `
function whatIsLeft(sleds) {
  const ice = [];
  for (const x of sleds) {
    let alive = true;
    while (alive && ice.length && (ice.at(-1) > 0) !== (x > 0)) {
      const top = Math.abs(ice.at(-1)), own = Math.abs(x);
      if (top <= own) ice.pop();
      if (top >= own) alive = false;
    }
    if (alive) ice.push(x);
  }
  return ice;
}
`,
    },
    {
      name: 'Lets the winner lose weight',
      js: `
function whatIsLeft(sleds) {
  const ice = [];
  for (let x of sleds) {
    while (x < 0 && ice.at(-1) > 0) {
      const rest = ice.pop() + x;
      x = rest < 0 ? rest : 0;
      if (rest > 0) ice.push(rest);
    }
    if (x) ice.push(x);
  }
  return ice;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking once instead of again and again', text: 'A heavy sled that glides left can push several others off the ice. An `if` stops after the first one. It has to be a loop that runs until the top is heavy enough or the stack is empty.', wrong: 'Lets each sled that glides left meet only one other', shows: { sleds: [2, 1, -3] } },
    { title: 'Forgetting that a draw takes both', text: 'With equal weights neither of them glides on. In code this is a case of its own: take the top off and do not put the new one down.', wrong: 'Takes only one off when both weigh the same', shows: { sleds: [4, -4] } },
    { title: 'Comparing signs alone', text: 'Different signs are not enough. A sled that glides left and stands before one that glides right moves away from it. Only right before left leads to a meeting.', wrong: 'Lets sleds meet that move away from each other', shows: { sleds: [-3, 5] } },
    { title: 'Subtracting the weights', text: 'The winner glides on with its whole weight. If you subtract, a heavy sled gets lighter with each meeting and loses against one it should have beaten.', wrong: 'Lets the winner lose weight', shows: { sleds: [5, -3, -4] } },
  ],
  questions: [
    { q: 'Does it matter which two sleds meet first?', a: 'No. Two neighbours that glide towards each other will meet, because nobody stands between them and nobody catches up from behind. So the meetings can be settled in any order, and the same sleds are left.' },
    { q: 'Why is it O(n) although there is a loop inside a loop?', a: 'Each round of the inner loop takes a sled off the stack, and each sled is put there at most once. So all rounds together are at most n, however unevenly they are spread.' },
    { q: 'What does the answer always look like?', a: 'First come sleds that glide left, then sleds that glide right. One of the two parts can be empty. If a right one stood before a left one, those two would still have to meet.' },
    { q: 'What if the sleds were not equally fast?', a: 'Then one could catch up from behind, and the order in time would matter. You would work out when each pair of neighbours meets, keep these moments in a heap and always settle the earliest one.' },
    { q: 'Can it be done without a second list?', a: 'Yes, if the input may be changed. The part already read is never needed again, so its front can hold the free ones and the stack on top of them. One variable says how high it is. If the top is negative, the stack is empty.' },
  ],
}
