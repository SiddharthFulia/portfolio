const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const logsLeft = (n) => `${n} ${n === 1 ? 'log' : 'logs'} left`
// One entry for each number of logs: the loads that win when nothing is forbidden, as 0, as the only one, or as -1 for several
function entry(only, left, most) {
  const loads = upTo(Math.min(most, left)).map((i) => i + 1).filter((load) => only[left - load] === 0 || only[left - load] === load)
  return { loads, one: loads.length > 1 ? -1 : loads[0] ?? 0 }
}
const write = (x) => (x < 0 ? '2+' : x)
const ENTRIES = { type: 'map', label: 'logs left → only winning load (2+: several)' }

export default {
  rank: 23054,
  title: 'Never take what the other one just took',
  also: ['subtraction game without repeating the last move', 'nim with a forbidden move', 'no repeat nim', 'last move forbidden'],
  level: 'hard',
  sections: ['dp-advanced', 'numbers'],
  parts: { games: 'first-moves' },
  tags: ['game theory', 'dynamic programming', 'cycle finding'],
  topics: [],
  about: 'Two brothers carry firewood in turns, never as many logs as the other one just did. With which first load can you be sure to win?',

  task: [
    'A stack of firewood with `logs` logs has to go into the shed. You and your brother carry in turns, and you begin. Each load has 1 to `most` logs, but **never as many as the other one has just carried**. Your first load may have any of these sizes.',
    'Whoever has no load left that he may carry loses. That happens when the stack is gone, or when only the forbidden number would fit. Both of you play as well as you can.',
    'Return the smallest first load with which you win for certain. If there is none, return 0.',
  ],
  call: {
    name: 'firstLoad',
    takes: {
      logs: { type: 'long', label: 'Logs in the stack', min: 1, max: 1000000000000000, most: 120 },
      most: { type: 'int', label: 'Most logs in one load', min: 1, max: 30, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { logs: 19, most: 4 }, out: 2, why: 'You carry 2 and leave 17. From there only another 2 would win, and just that is forbidden now. A first load of 4 wins too, but 2 is smaller. After 1 or 3 he leaves 15 with the next load, and you lose.' },
    { in: { logs: 6, most: 5 }, out: 3, why: 'You carry 3 and leave 3, just the number that your brother may not take. He takes 1 or 2, and you carry the rest. With a first load of 1 or 2 he would carry all the others at once.' },
    { in: { logs: 7, most: 5 }, out: 0, why: 'After 1 he carries 3 and leaves 3, which you may not take. After 2, 3, 4 or 5 he can carry all that is left.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000,000,000 logs', so: 'No loop may run over the stack, neither log by log nor load by load.' },
    { is: '`most` from 1 to 30', so: 'So small that all loads can be tried. What follows from a number of logs reaches back at most 30 numbers.' },
  ],
  hints: [
    'The number of logs that are left does not tell who wins. What else belongs to the position? Write a small table with both.',
    'For one number of logs, collect the loads that win when nothing is forbidden. The ban changes the winner only if there is exactly one of them. So one entry for each number of logs is enough: none, this one, or several.',
    'Each entry follows from the `most` entries before it, and from nothing else. What happens once the same `most` entries stand side by side a second time?',
  ],
  asks: {
    views: { stack: { type: 'grid', look: 'map', label: 'the stack, carried away from the end' } },
    *steps({ logs }) {
      const cells = upTo(logs).map((i) => [Math.floor(i / 10), i % 10]), rows = upTo(Math.ceil(logs / 10)).map((r) => upTo(Math.min(10, logs - 10 * r)).map((c) => 10 * r + c + 1))
      const show = (say, left, ...loads) => { const tone = { gone: cells.slice(left) }; let end = left; for (const [load, name] of loads) { tone[name] = [...(tone[name] ?? []), ...cells.slice(end - load, end)]; end -= load } return { say, stack: { rows, tone } } }
      yield show('Nineteen logs. You and your brother carry 1 to 4 of them in turn, and you begin.', 19)
      yield show('Say you carry 1. He may carry 2, 3 or 4, but not 1. He takes 3 and leaves 15, and it will turn out that you lose from there.', 19, [1, 'pair'], [3, 'bad'])
      yield show('So carry 2 instead. Then 2 is the one load that he may not take.', 19, [2, 'good'])
      yield show('He takes 4, you take 3, and he takes 4 again. That is allowed, because you took something else in between.', 17, [4, 'bad'], [3, 'good'], [4, 'bad'])
      yield show('Six are left. You take 1. Now he may not take 1. Say he takes 2, then the last three are yours.', 6, [1, 'good'], [2, 'bad'], [3, 'good'])
      yield show('He has no load left and loses. A first load of 2 always wins, whatever he does. Return 2.', 19, [2, 'good'])
    },
  },
  hidden: [
    { name: 'A single log', in: { logs: 1, most: 1 }, breaks: 'A start without any entries behind it. You carry the only log, and your brother has nothing to do.' },
    { name: 'One log at a time', in: { logs: 10, most: 1 }, breaks: 'Believing that the game ends only with an empty stack. You take 1, and then 1 is forbidden although nine logs are left.', catches: ['Leaves a multiple of most + 1'] },
    { name: 'Two logs', in: { logs: 2, most: 2 }, breaks: 'Carrying everything because it fits. That wins, but 1 is smaller and wins too: your brother may not take the other one.', catches: ['Carries everything if it fits', 'Returns the largest load that wins'] },
    { name: 'Fewer logs than one may carry', in: { logs: 8, most: 11 }, breaks: 'Carrying all 8 at once. With 4 you leave 4, the forbidden number, and 4 is the smallest load that wins.', catches: ['Carries everything if it fits'] },
    { name: 'Two loads that win', in: { logs: 11, most: 6 }, breaks: 'Going down to the next multiple of 7. A load of 4 does that and wins, but 2 wins as well: from 9 logs only another 2 would help.', catches: ['Leaves a multiple of most + 1', 'Takes the gap between lost stacks as the repeat'] },
    { name: 'An odd limit', in: { logs: 20, most: 5 }, breaks: 'Calling only multiples of 6 lost. With an odd limit half of a multiple can be carried, and 7, 13 and 20 are lost here.', catches: ['Leaves a multiple of most + 1', 'Takes the gap between lost stacks as the repeat'] },
    { name: 'An even limit', in: { logs: 35, most: 4 }, breaks: 'Changing the rule for every limit. With at most 4 logs each multiple of 5 really is lost.' },
    { name: 'The beginning does not come back', in: { logs: 35, most: 5 }, breaks: 'Counting the repeat of 13 from an empty stack. 35 is 9 and twice 13, but for 9 logs the smallest load is 2 and for 35 it is 1.', catches: ['Lets the repeat begin at 0'] },
    { name: 'Two lost stacks in one repeat', in: { logs: 37, most: 4 }, breaks: 'Repeating after 5 logs because every fifth stack is lost. For 2 logs a load of 1 wins, for 37 logs it takes 2.', catches: ['Takes the gap between lost stacks as the repeat'] },
    { name: 'A large stack', size: 20000, make: (r, n) => ({ logs: n, most: 30 }), breaks: 'Following every game to its end. Even with small loads there are more ways than anybody can count.' },
    { name: 'Largest stack, the longest repeat', size: 1000000000000000, make: (r, n) => ({ logs: n, most: 22 }), want: () => 5, breaks: 'An entry for each number of logs. The repeat is 1,288 entries long here, and a list up to the stack would never be finished.', catches: ['every-stack-with-every-ban', 'one-entry-for-each-stack', 'Counts in 32 bits'] },
    { name: 'Largest stack, most logs in a load', size: 1000000000000000, make: (r, n) => ({ logs: n, most: 30 }), want: () => 1, breaks: 'An entry for each number of logs, and 30 loads to try for each of them.', catches: ['every-stack-with-every-ban', 'one-entry-for-each-stack'] },
    { name: 'A late beginning of the repeat', size: 999999999999999, make: (r, n) => ({ logs: n, most: 29 }), want: () => 9, breaks: 'Waiting for the very first entries to come back. With at most 29 logs the repeat begins only after more than a hundred entries.', catches: ['every-stack-with-every-ban', 'one-entry-for-each-stack'] },
  ],
  random: (r, n) => ({ logs: n ? r.int(Math.max(1, n >> 1), n) : r.int(1, 60), most: n && n > 60 ? r.int(1, 30) : r.int(1, 8) }),
  worst: (n) => ({ logs: n, most: 30 }),

  approaches: [
    {
      id: 'every-stack-with-every-ban',
      name: 'A table of stacks and forbidden loads',
      time: 'O(n · k²)', space: 'O(n · k)', growth: false,
      cost: 'n is the number of logs, k the largest load. Each of the n · k positions tries up to k loads. 20,000 logs are quickly done, but a stack of 10¹⁵ logs is out of reach.',
      idea: [
        'To say who wins from here you need two things: how many logs are **left**, and how many were carried **last**. So make a table with a row for each number of logs and a column for each forbidden load. Column 0 means that nothing is forbidden.',
        'A load wins if it is allowed and if the position behind it is lost: as many logs fewer, and this very load forbidden. Write the smallest such load into the field, or 0 if there is none.',
        'Your first load has no ban, so the answer stands in the last row, in column 0.',
      ],
      right: 'Each load makes the stack smaller, so the game ends, and all fields that a row asks for lie in rows above it. A field says 0 exactly if every allowed load leads to a position from which the other one wins. The loads are tried from 1 upwards, so the first one that wins is the smallest.',
      use: 'For small stacks, and for other rules about the last load, such as “at most one more than the other one”.',
      views: { table: { type: 'grid', look: 'table', label: 'down: logs left, across: the forbidden load' } },
      *steps({ logs, most }) {
        const wins = [], top = upTo(most + 1).map((x) => (x ? String(x) : 'none'))
        const show = (tone = {}) => { const from = Math.max(0, wins.length - 7); return { rows: wins.slice(from), top, left: wins.slice(from).map((_, i) => String(from + i)), tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.filter(([r]) => r >= from).map(([r, c]) => [r - from, c])])) } }
        for (let left = 0; left <= logs; left++) {
          const asked = [], row = top.map((_, last) => { for (let load = 1; load <= Math.min(most, left); load++) if (load !== last && wins[left - load][load] === 0) { asked.push([left - load, load]); return load } return 0 })
          wins.push(row)
          if (left > 7 && left < logs) continue
          const free = row[0], lost = upTo(most + 1).filter((c) => c && !row[c])
          const say = !left ? 'No logs left: whoever has to carry now loses, whatever was carried before.' : !free ? `${logsLeft(left)}: every load leads to a field that is not 0. So this stack is lost with any ban.` : lost.length ? `${logsLeft(left)}: a load of ${free} wins, because field ${left - free}, ${free} says 0. It is the only one, so with ${free} forbidden the stack is lost.` : `${logsLeft(left)}: a load of ${free} wins. If ${free} is forbidden, ${row[free]} does it as well, so no ban helps here.`
          yield { at: free ? ['row', 'win', 'keep'] : ['row', 'keep'], say, vars: { left }, table: show({ now: top.map((_, c) => [left, c]).filter(([, c]) => row[c]), bad: top.map((_, c) => [left, c]).filter(([, c]) => !row[c]), pair: asked }) }
        }
        const out = wins[logs][0]
        yield { at: 'end', say: out ? `${logs} logs, and nothing is forbidden yet: the field says ${out}. Return ${out}.` : `${logs} logs, and nothing is forbidden yet: the field says 0. Your brother wins. Return 0.`, vars: {}, table: show({ [out ? 'good' : 'bad']: [[logs, 0]] }) }
        return out
      },
      code: {
        python: `
def first_load(logs, most):
    wins = []          # wins[left][last]: the smallest load that wins, or 0
    for left in range(logs + 1):
        row = [0] * (most + 1)                       #@ row
        for last in range(most + 1):
            for load in range(1, min(most, left) + 1):
                if load != last and wins[left - load][load] == 0:
                    row[last] = load                 #@ win
                    break
        wins.append(row)                             #@ keep
    return wins[logs][0]                             #@ end
`,
        js: `
function firstLoad(logs, most) {
  const wins = [];     // wins[left][last]: the smallest load that wins, or 0
  for (let left = 0; left <= logs; left++) {
    const row = new Array(most + 1).fill(0);         //@ row
    for (let last = 0; last <= most; last++) {
      for (let load = 1; load <= most && load <= left; load++) {
        if (load !== last && wins[left - load][load] === 0) {
          row[last] = load;                          //@ win
          break;
        }
      }
    }
    wins.push(row);                                  //@ keep
  }
  return wins[logs][0];                              //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int firstLoad(long logs, int most) {
    List<int[]> wins = new ArrayList<>();   // the smallest load that wins, or 0
    for (int left = 0; left <= logs; left++) {
      int[] row = new int[most + 1];                 //@ row
      for (int last = 0; last <= most; last++) {
        for (int load = 1; load <= most && load <= left; load++) {
          if (load != last && wins.get(left - load)[load] == 0) {
            row[last] = load;                        //@ win
            break;
          }
        }
      }
      wins.add(row);                                 //@ keep
    }
    return wins.get((int) logs)[0];                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLoad(long long logs, int most) {
  vector<vector<int>> wins;   // wins[left][last]: the smallest load that wins, or 0
  for (long long left = 0; left <= logs; left++) {
    vector<int> row(most + 1, 0);                    //@ row
    for (int last = 0; last <= most; last++) {
      for (int load = 1; load <= most && load <= left; load++) {
        if (load != last && wins[left - load][load] == 0) {
          row[last] = load;                          //@ win
          break;
        }
      }
    }
    wins.push_back(row);                             //@ keep
  }
  return wins[logs][0];                              //@ end
}
`,
      },
    },
    {
      id: 'one-entry-for-each-stack',
      name: 'One entry for each number of logs',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'n is the number of logs, k the largest load. A whole row of the table becomes one number. That saves a factor of 30, but the list still has an entry for every number of logs.',
      idea: [
        'Look at one row of the table. If **two or more** loads win, a ban takes away only one of them, and the stack is won whatever was carried before. If **none** wins, it is always lost.',
        'If there is **exactly one**, the stack is lost when just this load is forbidden, and won otherwise. So each row is told by a single entry: none, this one load, or several.',
        'A load x from a stack wins if the entry x logs further down says “none”, or if it says x. For in the second case you have just forbidden the only good answer.',
      ],
      right: 'The position behind a load x is lost for the other one in two cases only: no load wins there, or the single one that does is x, which he may not repeat. These are the two things that are looked up. So the winning loads of each stack are found completely, and their number decides the entry.',
      use: 'Up to some million logs. And whenever a second number in a position does no more than take away one choice.',
      views: { entries: ENTRIES },
      *steps({ logs, most }) {
        const only = [], show = (tone = {}) => ({ pairs: new Map(only.map((x, i) => [i, write(x)]).filter(([i]) => i > only.length - 11)), tone })
        let smallest = 0
        for (let left = 0; left <= logs; left++) {
          const { loads, one } = entry(only, left, most)
          only.push(one); smallest = loads[0] ?? 0
          if (left > 9 && left < logs) continue
          const why = (load) => (only[left - load] === 0 ? `entry ${left - load} is 0` : `entry ${left - load} says ${load}, and that is forbidden then`)
          const say = !left ? 'No logs left: no load wins, so the entry is 0.' : !loads.length ? `${logsLeft(left)}: no entry below is 0 or the load that leads there. Nothing wins, so write 0.` : loads.length === 1 ? `${logsLeft(left)}: only ${one} wins, because ${why(one)}. Write ${one}.` : `${logsLeft(left)}: ${loads[0]} wins, because ${why(loads[0])}. ${loads[1]} wins too. That is several, so no ban matters.`
          yield { at: loads.length > 1 ? ['look', 'found', 'several', 'keep'] : loads.length ? ['look', 'found', 'keep'] : left ? ['look', 'keep'] : 'keep', say, vars: { left }, entries: show({ now: [left], pair: loads.slice(0, 2).map((x) => left - x) }) }
        }
        yield { at: 'end', say: smallest ? `For ${logs} logs the smallest load that wins is ${smallest}. Return ${smallest}.` : `For ${logs} logs no load wins. Return 0.`, vars: {}, entries: show({ [smallest ? 'good' : 'bad']: [logs] }) }
        return smallest
      },
      code: {
        python: `
def first_load(logs, most):
    only = []          # the only load that wins, 0 for none, -1 for several
    for left in range(logs + 1):
        smallest = one = 0
        for load in range(1, min(most, left) + 1):
            if only[left - load] in (0, load):       #@ look
                if smallest:
                    one = -1                         #@ several
                    break
                smallest = one = load                #@ found
        only.append(one)                             #@ keep
    return smallest                                  #@ end
`,
        js: `
function firstLoad(logs, most) {
  const only = [];     // the only load that wins, 0 for none, -1 for several
  let smallest = 0;
  for (let left = 0; left <= logs; left++) {
    let one = smallest = 0;
    for (let load = 1; load <= most && load <= left; load++) {
      const there = only[left - load];               //@ look
      if (there !== 0 && there !== load) continue;
      if (smallest > 0) {
        one = -1;                                    //@ several
        break;
      }
      smallest = one = load;                         //@ found
    }
    only.push(one);                                  //@ keep
  }
  return smallest;                                   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int firstLoad(long logs, int most) {
    List<Integer> only = new ArrayList<>();   // 0 for none, -1 for several
    int smallest = 0;
    for (int left = 0; left <= logs; left++) {
      int one = smallest = 0;
      for (int load = 1; load <= most && load <= left; load++) {
        int there = only.get(left - load);           //@ look
        if (there != 0 && there != load) continue;
        if (smallest > 0) {
          one = -1;                                  //@ several
          break;
        }
        smallest = one = load;                       //@ found
      }
      only.add(one);                                 //@ keep
    }
    return smallest;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLoad(long long logs, int most) {
  vector<int> only;   // the only load that wins, 0 for none, -1 for several
  int smallest = 0;
  for (long long left = 0; left <= logs; left++) {
    int one = smallest = 0;
    for (int load = 1; load <= most && load <= left; load++) {
      const int there = only[left - load];           //@ look
      if (there != 0 && there != load) continue;
      if (smallest > 0) {
        one = -1;                                    //@ several
        break;
      }
      smallest = one = load;                         //@ found
    }
    only.push_back(one);                             //@ keep
  }
  return smallest;                                   //@ end
}
`,
      },
    },
    {
      id: 'find-the-repeat',
      name: 'Stop when the entries begin to repeat',
      time: 'O(p · k)', space: 'O(p · k)', growth: false,
      cost: 'p is the number of entries until the first repeat, k the largest load. For every limit up to 30 it is over after 1,310 entries at most, however large the stack is.',
      idea: [
        'An entry is made from the `most` entries before it and from nothing else. So when the same `most` entries come **side by side a second time**, the next entry is the same as it was then, and the one after it too. From there on everything repeats.',
        'So write the entries as before, and after each one look at the last `most` of them together. Keep for each such group where it ended. If the group is known, the distance of the two places is the length of the repeat.',
        'Then count the stack back by whole lengths until it lies among the entries that are written down, and read the smallest load there.',
      ],
      right: 'Two places with equal groups have equal entries behind them, one after the other, without end. So a stack may be made shorter by any number of lengths, as long as it stays behind the first of the two places. And the repeat must come: a group has `most` entries with at most `most` + 2 values each, so there are only so many different groups.',
      use: 'For every game in which a position depends only on the last few ones, and the numbers are too large to go there on foot.',
      views: { entries: ENTRIES, count: { type: 'map', label: 'the repeat' } },
      *steps({ logs, most }) {
        const only = [], first = [], seen = new Map()
        const show = (tone = {}) => ({ pairs: new Map(only.map((x, i) => [i, write(x)])), tone }), group = (end) => upTo(most).map((i) => end - most + 1 + i)
        for (let left = 0; left <= logs; left++) {
          const { loads, one } = entry(only, left, most)
          only.push(one); first.push(loads[0] ?? 0)
          const key = only.slice(-most).join(' ')
          if (left < most - 1) {
            if (left < 2 || left === logs) yield { at: 'keep', say: `${logsLeft(left)}: the entry is ${write(one)}${left < logs ? `. A group of ${most} entries is not there yet` : ''}.`, vars: { left }, entries: show({ now: [left] }), count: { pairs: {} } }
            continue
          }
          if (!seen.has(key)) {
            seen.set(key, left)
            if (left <= most || left % 4 === 0) yield { at: ['keep', 'note'], say: left <= most ? `Entry ${left} is ${write(one)}. The last ${most} entries are ${only.slice(-most).map(write).join(', ')}. This group is new, so note where it ends.` : `Up to entry ${left} no group of ${most} entries has come twice. Each one is noted with its place.`, vars: { left }, entries: show({ now: group(left) }), count: { pairs: {} } }
            continue
          }
          const start = seen.get(key), length = left - start, place = start + 1 + (logs - start - 1) % length
          yield { at: ['keep', 'known'], say: `Entry ${left} is ${write(one)}. The last ${most} entries stood side by side before, up to entry ${start}. So everything repeats after ${length} entries.`, vars: { left, start, length }, entries: show({ now: group(left), pair: group(start).filter((i) => i <= left - most) }), count: { pairs: { 'repeat after': length } } }
          yield { at: 'back', say: `${logs} logs are like ${place}: that is ${logs - place} fewer, a multiple of ${length}. ${first[place] ? `With ${place} logs the smallest load that wins is ${first[place]}. Return ${first[place]}.` : 'And there no load wins. Return 0.'}`, vars: { start, length }, entries: show({ [first[place] ? 'good' : 'bad']: [place] }), count: { pairs: { 'repeat after': length, 'like a stack of': place } } }
          return first[place]
        }
        yield { at: 'end', say: `The stack is reached before anything repeats. ${first[logs] ? `The smallest load that wins is ${first[logs]}. Return ${first[logs]}.` : 'No load wins. Return 0.'}`, vars: {}, entries: show({ [first[logs] ? 'good' : 'bad']: [logs] }), count: { pairs: {} } }
        return first[logs]
      },
      code: {
        python: `
def first_load(logs, most):
    only, first, seen = [], [], {}
    for left in range(logs + 1):
        smallest = one = 0
        for load in range(1, min(most, left) + 1):
            if only[left - load] in (0, load):
                if smallest:
                    one = -1
                    break
                smallest = one = load
        only.append(one)                             #@ keep
        first.append(smallest)
        if left < most - 1:
            continue
        group = tuple(only[-most:])
        if group in seen:
            start = seen[group]                      #@ known
            length = left - start                    #@ known
            return first[start + 1 + (logs - start - 1) % length]   #@ back
        seen[group] = left                           #@ note
    return first[logs]                               #@ end
`,
        js: `
function firstLoad(logs, most) {
  const only = [], first = [], seen = new Map();
  for (let left = 0; left <= logs; left++) {
    let smallest = 0, one = 0;
    for (let load = 1; load <= most && load <= left; load++) {
      const there = only[left - load];
      if (there !== 0 && there !== load) continue;
      if (smallest > 0) {
        one = -1;
        break;
      }
      smallest = one = load;
    }
    only.push(one);                                  //@ keep
    first.push(smallest);
    if (left < most - 1) continue;
    const group = only.slice(-most).join();
    if (seen.has(group)) {
      const start = seen.get(group);                 //@ known
      const length = left - start;                   //@ known
      return first[start + 1 + (logs - start - 1) % length];   //@ back
    }
    seen.set(group, left);                           //@ note
  }
  return first[logs];                                //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int firstLoad(long logs, int most) {
    List<Integer> only = new ArrayList<>(), first = new ArrayList<>();
    Map<List<Integer>, Integer> seen = new HashMap<>();
    for (int left = 0; left <= logs; left++) {
      int smallest = 0, one = 0;
      for (int load = 1; load <= most && load <= left; load++) {
        int there = only.get(left - load);
        if (there != 0 && there != load) continue;
        if (smallest > 0) {
          one = -1;
          break;
        }
        smallest = one = load;
      }
      only.add(one);                                 //@ keep
      first.add(smallest);
      if (left < most - 1) continue;
      List<Integer> group = new ArrayList<>(only.subList(left + 1 - most, left + 1));
      if (seen.containsKey(group)) {
        int start = seen.get(group);                 //@ known
        int length = left - start;                   //@ known
        return first.get((int) (start + 1 + (logs - start - 1) % length));   //@ back
      }
      seen.put(group, left);                         //@ note
    }
    return first.get((int) logs);                    //@ end
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

int firstLoad(long long logs, int most) {
  vector<int> only, first;
  map<vector<int>, int> seen;
  for (int left = 0; left <= logs; left++) {
    int smallest = 0, one = 0;
    for (int load = 1; load <= most && load <= left; load++) {
      const int there = only[left - load];
      if (there != 0 && there != load) continue;
      if (smallest > 0) {
        one = -1;
        break;
      }
      smallest = one = load;
    }
    only.push_back(one);                             //@ keep
    first.push_back(smallest);
    if (left < most - 1) continue;
    const vector<int> group(only.end() - most, only.end());
    if (seen.count(group)) {
      const int start = seen[group];                 //@ known
      const int length = left - start;               //@ known
      return first[start + 1 + (logs - start - 1) % length];   //@ back
    }
    seen[group] = left;                              //@ note
  }
  return first[logs];                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Leaves a multiple of most + 1',
      js: `
function firstLoad(logs, most) {
  return logs % (most + 1);
}
`,
    },
    {
      name: 'Carries everything if it fits',
      js: `
function firstLoad(logs, most) {
  if (logs <= most) return logs;
  const wins = (left, last, known) => {
    const key = left * 100 + last;
    if (!known.has(key)) {
      let found = 0;
      for (let load = 1; load <= most && load <= left && !found; load++) if (load !== last && !wins(left - load, load, known)) found = load;
      known.set(key, found);
    }
    return known.get(key);
  };
  const known = new Map();
  for (let left = 0; left < logs; left++) for (let last = 0; last <= most; last++) wins(left, last, known);
  return wins(logs, 0, known);
}
`,
    },
    ...[
      ['Returns the largest load that wins', 'return last[start + 1 + (logs - start - 1) % length];', 'return last[logs];'],
      ['Lets the repeat begin at 0', 'return first[logs % length];', 'return first[logs];'],
      ['Counts in 32 bits', 'return first[start + 1 + Math.abs((logs | 0) - start - 1) % length];', 'return first[logs];'],
    ].map(([name, back, end]) => ({
      name,
      js: `
function firstLoad(logs, most) {
  const only = [], first = [], last = [], seen = new Map();
  for (let left = 0; left <= logs; left++) {
    const loads = [];
    for (let load = 1; load <= most && load <= left; load++) if (only[left - load] === 0 || only[left - load] === load) loads.push(load);
    only.push(loads.length > 1 ? -1 : loads[0] || 0);
    first.push(loads[0] || 0);
    last.push(loads[loads.length - 1] || 0);
    if (left < most - 1) continue;
    const group = only.slice(-most).join();
    if (seen.has(group)) {
      const start = seen.get(group), length = left - start;
      ${back}
    }
    seen.set(group, left);
  }
  ${end}
}
`,
    })),
    {
      name: 'Takes the gap between lost stacks as the repeat',
      js: `
function firstLoad(logs, most) {
  const only = [], first = [];
  for (let left = 0; left <= logs; left++) {
    const loads = [];
    for (let load = 1; load <= most && load <= left; load++) if (only[left - load] === 0 || only[left - load] === load) loads.push(load);
    if (left > 0 && loads.length === 0) return first[logs % left];
    only.push(loads.length > 1 ? -1 : loads[0] || 0);
    first.push(loads[0] || 0);
  }
  return first[logs];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the rule of the game without a ban', text: 'When repeating is allowed, you leave a multiple of `most` + 1. Here that fails twice: half of such a multiple may win because it forbids itself, and for some limits other stacks are lost.', wrong: 'Leaves a multiple of most + 1', shows: { logs: 12, most: 5 } },
    { title: 'Ending the game at once', text: 'If the whole stack fits into one load, carrying it wins. But the smallest load is asked for, and a smaller one may win too. From 6 logs a load of 3 leaves 3, and that is forbidden then.', wrong: 'Carries everything if it fits', shows: { logs: 6, most: 8 } },
    { title: 'Believing that everything repeats from the start', text: 'Two equal groups say that the entries behind them are equal. They say nothing about those before the first group. With at most 5 logs the first nine entries never come back in this form.', wrong: 'Lets the repeat begin at 0', shows: { logs: 48, most: 5 } },
    { title: 'Looking only at the lost stacks', text: 'With at most 4 logs every fifth stack is lost, but the loads that win between them change. Only a whole group of `most` equal entries proves a repeat.', wrong: 'Takes the gap between lost stacks as the repeat', shows: { logs: 29, most: 4 } },
  ],
  questions: [
    { q: 'How do I answer my brother later in the game?', a: 'In the same way, with his load as the ban. Look up the loads that win for the stack that is left. If there are two or more, take one that is not forbidden. If you started with a winning load, there is always one.' },
    { q: 'Is there a short rule without a table?', a: 'For an even limit up to 30 exactly the multiples of `most` + 1 are lost. For odd limits the lost stacks are irregular, 7, 13, 20 and 26 for at most 5 logs. And the smallest winning load follows no short rule in either case.' },
    { q: 'How long can the repeat be?', a: 'For limits up to 30 the longest has 1,288 entries, with at most 22 logs in a load. With larger limits it grows in jumps: at most 46 logs give 11,844 entries.' },
    { q: 'What if the last three loads were forbidden, and not only the last one?', a: 'Then the position has to remember three numbers, and one entry for each stack is no longer enough. The entries would be sets of bans. The idea of the repeat still works, as long as the position depends on a fixed number of earlier ones.' },
    { q: 'Could one look for the repeat without a map?', a: 'Yes. Two walkers over the groups, one twice as fast as the other, meet inside the repeat. That saves the memory, but with 1,310 entries there is nothing to save.' },
  ],
  related: ['one-pile-two-tastes', 'take-at-most-twice-what-was-just-taken', 'numbers-up-to-a-total', 'take-one-to-k-stones', 'last-stone-loses'],
}
