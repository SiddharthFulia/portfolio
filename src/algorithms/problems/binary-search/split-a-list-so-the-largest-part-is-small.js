const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const discs = (n) => (n === 1 ? '1 disc' : `${n} discs`)
// On which disc each chapter goes when no disc may be longer than the limit
const fill = (chapters, limit) => {
  let disc = 0, used = 0
  return chapters.map((x) => { if (used + x > limit) { disc++; used = 0 } used += x; return disc })
}
// Each disc is a line, each chapter a bar as long as it plays
const drawn = (chapters, row) => {
  const used = []
  return { row, bars: chapters.map((x, i) => { const from = used[row[i]] ?? 0; used[row[i]] = from + x; return [from, from + x, `${x}`] }) }
}

export default {
  rank: 235,
  title: 'Cut a list so the largest part is small',
  known: ['linear partitioning'],
  also: ['split array largest sum', 'painters partition', 'book allocation', 'minimize the maximum sum of parts'],
  level: 'medium',
  sections: ['dp-grids'],
  tags: ['binary search', 'greedy', 'dynamic programming'],
  topics: ['searching', 'greedy-intervals'],
  about: 'Cut a list into at most k runs so that the largest sum of a run becomes as small as it can be.',

  task: [
    'An audio book goes onto discs. `chapters` holds the length of each chapter in seconds. The chapters keep their order, and none is cut in two: a disc holds one or more chapters that follow each other.',
    'You have at most `discs` discs, and all of them get the same playing time. Return the shortest playing time with which everything fits, in other words the length of the longest disc when the cuts are made as well as possible.',
  ],
  call: {
    name: 'playingTime',
    takes: {
      chapters: { type: 'int[]', label: 'Chapters in seconds', min: 1, max: 10000, least: 1, upTo: 100000, most: 8 },
      discs: { type: 'int', label: 'Discs', min: 1, max: 100000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { chapters: [4, 1, 8, 7, 3, 2], discs: 3 }, out: 12, why: '4 and 1 on the first disc, 8 alone on the second, 7, 3 and 2 on the third. They play 5, 8 and 12 seconds. With 11 seconds a fourth disc would be needed.' },
    { in: { chapters: [5, 5, 5, 5, 5], discs: 2 }, out: 15, why: 'Half of 25 would be 12.5, but a chapter cannot be cut. One disc has to take three of them.' },
    { in: { chapters: [2, 9, 3], discs: 3 }, out: 9, why: 'There is a disc for each chapter. The longest chapter has to fit as a whole.' },
  ],
  limits: [
    { is: '1 to 100,000 chapters', so: 'Trying all places for each cut is out of the question. Going through the list once for a given playing time costs 100,000 steps.' },
    { is: '1 to 10,000 seconds each', so: 'All of them together play at most 1,000,000,000 seconds, which fits into 32 bits.' },
    { is: '1 to 100,000 discs', so: 'There may be more discs than chapters. Then some stay empty, and the longest chapter decides.' },
  ],
  hints: [
    'Turn the question around. If somebody tells you a playing time, how do you find out how many discs are needed?',
    'If the discs are enough for one playing time, what about a longer one? And if they are not enough, what about a shorter one?',
    'So the playing times answer the question “are the discs enough?” with no up to some length and with yes from there on. You are looking for the first yes.',
  ],
  asks: {
    views: { chapters: { type: 'row', label: 'chapters' }, discs: { type: 'intervals', label: 'one line for each disc, in seconds' } },
    *steps({ chapters }) {
      const draw = (say, row, tone, longest, front = {}) => ({ say, chapters: { cells: chapters, tone: front }, discs: { ...drawn(chapters, row), tone, ...(longest && { at: { longest } }) } })
      yield draw('Six chapters with 25 seconds in all, and three discs. On a single disc they would play one after the other.', [0, 0, 0, 0, 0, 0], {})
      yield draw('Two chapters on each disc is allowed. The discs play 5, 15 and 5 seconds, so the longest one needs 15.', [0, 0, 1, 1, 2, 2], { now: [2, 3] }, 15)
      yield draw('4, 3 and 2 on one disc, 1 and 8 on another would need only 9 seconds. That does not count: the chapters keep their order.', [0, 1, 1, 2, 0, 0], { bad: [0, 4, 5] }, 9, { bad: [0, 4, 5] })
      yield draw('This cut is better: 5, 8 and 12 seconds. The longest disc plays 12 seconds.', [0, 0, 1, 2, 2, 2], { good: [3, 4, 5] }, 12)
      yield draw('No other cut comes below 12. Return the number 12, not the cuts.', [0, 0, 1, 2, 2, 2], { good: range(0, 6) }, 12)
    },
  },
  hidden: [
    { name: 'One chapter', in: { chapters: [7], discs: 1 }, breaks: 'Code that gives a chapter that is too long a disc of its own.', catches: ['Gives a chapter that is too long a disc of its own'] },
    { name: 'One disc for all', in: { chapters: [3, 6, 2, 4], discs: 1 }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'More discs than chapters', in: { chapters: [4, 6, 5], discs: 100000 }, breaks: 'Code that gives a chapter that is too long a disc of its own.', catches: ['Gives a chapter that is too long a disc of its own'] },
    { name: 'A long chapter at the end', in: { chapters: [1, 2, 1, 2, 30], discs: 2 }, breaks: 'Code that closes a disc as soon as it has reached the average.', catches: ['Closes a disc as soon as it has reached the average', 'Gives a chapter that is too long a disc of its own'] },
    { name: 'A long chapter in the middle', in: { chapters: [3, 3, 20, 3, 3], discs: 4 }, breaks: 'Code that closes a disc as soon as it has reached the average, or that gives a chapter that is too long a disc of its own.', catches: ['Closes a disc as soon as it has reached the average', 'Gives a chapter that is too long a disc of its own'] },
    { name: 'Chapters that get shorter', in: { chapters: [9, 8, 7, 6, 5, 4, 3], discs: 3 }, breaks: 'Code that changes the order to fill the discs evenly.', catches: ['Takes the average for each disc, rounded up', 'Changes the order to fill the discs evenly', 'Closes a disc as soon as it has reached the average'] },
    { name: 'The even cut fits exactly', in: { chapters: [6, 4, 5, 5, 2, 8], discs: 3 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The longest chapters', in: { chapters: [10000, 10000, 10000], discs: 2 }, breaks: 'Code that takes the average for each disc, rounded up.', catches: ['Takes the average for each disc, rounded up'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Raise the playing time until it is enough” and “Fill a table, one disc more in each row” run out of time here in some languages.', catches: ['raise-the-limit: python', 'table-of-discs', 'Takes the average for each disc, rounded up', 'Closes a disc as soon as it has reached the average'], near: ['raise-the-limit: js'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: '“Raise the playing time until it is enough” and “Fill a table, one disc more in each row” run out of time here in some languages.', catches: ['raise-the-limit: python', 'table-of-discs', 'Takes the average for each disc, rounded up'], near: ['raise-the-limit: js, cpp'] },
  ],
  random(r, n) {
    if (!n) return { chapters: r.ints(r.int(1, 7), 1, 9), discs: r.int(1, 4) }
    return { chapters: r.ints(n, 1, 10000), discs: Math.floor(n / 20) }
  },
  worst: (n) => ({ chapters: Array(n).fill(10000), discs: Math.max(1, Math.floor(n * 0.4)) }),

  approaches: [
    {
      id: 'raise-the-limit',
      name: 'Raise the playing time until it is enough',
      time: 'O(n · M)', space: 'O(1)', growth: false,
      cost: 'M is the longest chapter. Counting the discs takes n steps. At most M raises are needed: then each full disc holds more than the average, and that is enough.',
      idea: [
        'Take a playing time and fill the discs one after the other. A chapter that no longer fits starts a new disc. That gives the number of discs needed.',
        'Start with a time that no answer can be below: the longest chapter, or the average for each disc if that is more. As long as too many discs are needed, add one second and count again.',
      ],
      right: 'Filling each disc as far as possible needs the fewest discs: whoever stops earlier has more left for the discs behind it. So the count tells for sure whether a time is enough. The times are tried from below without leaving one out, and the first one that is enough is the shortest.',
      use: 'When the chapters are short, or as a check for the last approach. The counting is the same there, so nothing you write here is lost.',
      views: { discs: { type: 'intervals', label: 'the discs, filled one after the other' } },
      *steps({ chapters, discs: have }) {
        const longest = Math.max(...chapters), average = Math.ceil(sum(chapters) / have)
        let limit = Math.max(longest, average)
        const draw = (at, say, vars, tone) => ({ at, say, vars: { limit, ...vars }, discs: { ...drawn(chapters, fill(chapters, limit)), at: { limit }, tone } })
        yield draw('begin', `Look for the shortest time that is enough. The longest chapter has ${longest} seconds, and ${sum(chapters)} on ${discs(have)} are at least ${average} for one. Start with ${limit}.`, {}, {})
        for (;;) {
          const row = fill(chapters, limit), needed = row.at(-1) + 1
          if (needed <= have) { yield draw('done', `With ${limit} seconds ${needed === have ? '' : 'only '}${needed === 1 ? '1 disc is' : `${needed} discs are`} needed. That is enough, and every shorter time was too short. The answer is ${limit}.`, { needed }, { good: range(0, row.length) }); return limit }
          yield draw('longer', `With ${limit} seconds ${needed} discs are needed, but there ${have === 1 ? 'is' : 'are'} only ${have}. Try one second more.`, { needed }, { kept: row.flatMap((d, i) => (d < have ? [i] : [])), bad: row.flatMap((d, i) => (d < have ? [] : [i])) })
          limit++
        }
      },
      code: {
        python: `
def playing_time(chapters, discs):
    total = sum(chapters)
    limit = max(max(chapters), (total + discs - 1) // discs)   #@ begin
    while discs_needed(chapters, limit) > discs:
        limit += 1                            #@ longer
    return limit                              #@ done

def discs_needed(chapters, limit):
    needed, used = 1, 0
    for length in chapters:
        if used + length > limit:
            needed += 1
            used = 0
        used += length
    return needed
`,
        js: `
function playingTime(chapters, discs) {
  let total = 0, longest = 0;
  for (const length of chapters) {
    total += length;
    if (length > longest) longest = length;
  }
  let limit = Math.max(longest, Math.ceil(total / discs));   //@ begin
  while (discsNeeded(chapters, limit) > discs) {
    limit++;                                  //@ longer
  }
  return limit;                               //@ done
}

function discsNeeded(chapters, limit) {
  let needed = 1, used = 0;
  for (const length of chapters) {
    if (used + length > limit) {
      needed++;
      used = 0;
    }
    used += length;
  }
  return needed;
}
`,
        java: `
class Solution {
  static int playingTime(int[] chapters, int discs) {
    int total = 0, longest = 0;
    for (int length : chapters) {
      total += length;
      longest = Math.max(longest, length);
    }
    int limit = Math.max(longest, (total + discs - 1) / discs);   //@ begin
    while (discsNeeded(chapters, limit) > discs) {
      limit++;                                //@ longer
    }
    return limit;                             //@ done
  }

  static int discsNeeded(int[] chapters, int limit) {
    int needed = 1, used = 0;
    for (int length : chapters) {
      if (used + length > limit) {
        needed++;
        used = 0;
      }
      used += length;
    }
    return needed;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int discsNeeded(const vector<int>& chapters, int limit) {
  int needed = 1, used = 0;
  for (int length : chapters) {
    if (used + length > limit) {
      needed++;
      used = 0;
    }
    used += length;
  }
  return needed;
}

int playingTime(const vector<int>& chapters, int discs) {
  int total = 0, longest = 0;
  for (int length : chapters) {
    total += length;
    longest = max(longest, length);
  }
  int limit = max(longest, (total + discs - 1) / discs);   //@ begin
  while (discsNeeded(chapters, limit) > discs) {
    limit++;                                  //@ longer
  }
  return limit;                               //@ done
}
`,
      },
    },
    {
      id: 'table-of-discs',
      name: 'Fill a table, one disc more in each row',
      time: 'O(k · n²)', space: 'O(n)', growth: false,
      cost: 'k is the number of discs. For each of them and each chapter all places for the last cut are tried. For 1,000 chapters and 50 discs that is 25 million steps.',
      idea: [
        'With one disc there is no choice: the playing time is the sum of all chapters so far. That is the first row of a table, with one column for each chapter.',
        'With one disc more, try all places where the last disc could begin. The chapters before it have been solved in the row above. The longer of the two, the row above or the last disc, is what this cut costs. Keep the smallest cost.',
      ],
      right: 'In the best way to cut, the last disc begins at some chapter, and each of them is tried. What stands before that chapter should then be cut as well as possible too, and exactly this is written in the row above. Doing without the additional disc is allowed as well, so “at most” is covered.',
      use: 'When there are few chapters and you also want to know the cuts, or when the cost of a part is not a plain sum, so that a longer limit does not always help.',
      views: { table: { type: 'grid', look: 'table', label: 'best time for the chapters up to here' } },
      *steps({ chapters, discs: have }) {
        const n = chapters.length, rows = Array.from({ length: have }, () => Array(n).fill(null))
        const draw = (at, say, vars, tone, arrows) => ({ at, say, vars, table: { rows, top: chapters, left: range(1, have + 1).map((k) => discs(k)), tone, ...(arrows && { arrows }) } })
        chapters.forEach((x, i) => { rows[0][i] = (rows[0][i - 1] ?? 0) + x })
        yield draw('one', `With one disc everything goes onto it. The times are the sums from the left: ${rows[0].slice(0, 4).join(', ')}${n > 4 ? ' and so on' : ''}.`, { discs: have }, { now: range(0, n).map((i) => [0, i]) })
        for (let k = 1; k < have; k++) for (let end = 0; end < n; end++) {
          let best = rows[k - 1][end], from = -1, last = 0, lastBest = 0
          for (let start = end; start > 0; start--) {
            last += chapters[start]
            const longer = Math.max(rows[k - 1][start - 1], last)
            if (longer < best) { best = longer; from = start; lastBest = last }
          }
          rows[k][end] = best
          const row = `${discs(k + 1)}, up to the ${chapters[end]}`
          yield draw(from >= 0 ? 'cell' : end ? ['copy', 'cell'] : 'copy', from < 0 ? `${row}: another disc does not help here. It stays at ${best}, as in the row above.` : `${row}: best if the last disc begins with ${from === end ? 'this chapter' : `the ${chapters[from]}`}. It plays ${lastBest}, those before it ${rows[k - 1][from - 1]}, so ${best} is needed.`, { end, best }, { now: [[k, end]], [from < 0 ? 'kept' : 'pair']: [[k - 1, from < 0 ? end : from - 1]] }, [[[k - 1, from < 0 ? end : from - 1], [k, end]]])
        }
        yield draw('done', `The last cell stands for all chapters and all discs. The answer is ${rows[have - 1][n - 1]}.`, {}, { good: [[have - 1, n - 1]] })
        return rows[have - 1][n - 1]
      },
      code: {
        python: `
def playing_time(chapters, discs):
    n = len(chapters)
    best = [chapters[0]] * n                  #@ one
    for i in range(1, n):
        best[i] = best[i - 1] + chapters[i]   #@ one
    for _ in range(min(discs, n) - 1):
        row = best[:]                         #@ copy
        for end in range(n):
            last = 0
            for start in range(end, 0, -1):
                last += chapters[start]
                row[end] = min(row[end], max(best[start - 1], last))   #@ cell
        best = row
    return best[-1]                           #@ done
`,
        js: `
function playingTime(chapters, discs) {
  const n = chapters.length;
  let best = [chapters[0]];                   //@ one
  for (let i = 1; i < n; i++) best.push(best[i - 1] + chapters[i]);   //@ one
  for (let disc = 2; disc <= Math.min(discs, n); disc++) {
    const row = [...best];                    //@ copy
    for (let end = 0; end < n; end++) {
      let last = 0;
      for (let start = end; start > 0; start--) {
        last += chapters[start];
        const longer = last > best[start - 1] ? last : best[start - 1];   //@ cell
        if (longer < row[end]) row[end] = longer;   //@ cell
      }
    }
    best = row;
  }
  return best[n - 1];                         //@ done
}
`,
        java: `
class Solution {
  static int playingTime(int[] chapters, int discs) {
    int n = chapters.length;
    int[] best = chapters.clone();            //@ one
    for (int i = 1; i < n; i++) best[i] += best[i - 1];   //@ one
    for (int disc = 2; disc <= Math.min(discs, n); disc++) {
      int[] row = best.clone();               //@ copy
      for (int end = 0; end < n; end++) {
        int last = 0;
        for (int start = end; start > 0; start--) {
          last += chapters[start];
          row[end] = Math.min(row[end], Math.max(best[start - 1], last));   //@ cell
        }
      }
      best = row;
    }
    return best[n - 1];                       //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int playingTime(const vector<int>& chapters, int discs) {
  int n = chapters.size();
  vector<int> best = chapters;                //@ one
  for (int i = 1; i < n; i++) best[i] += best[i - 1];   //@ one
  for (int disc = 2; disc <= min(discs, n); disc++) {
    vector<int> row = best;                   //@ copy
    for (int end = 0; end < n; end++) {
      int last = 0;
      for (int start = end; start > 0; start--) {
        last += chapters[start];
        row[end] = min(row[end], max(best[start - 1], last));   //@ cell
      }
    }
    best = row;
  }
  return best[n - 1];                         //@ done
}
`,
      },
    },
    {
      id: 'halve-the-limits',
      name: 'Halve the range of playing times',
      time: 'O(n log S)', space: 'O(1)', growth: false,
      cost: 'S is the length of all chapters together. Each try goes through the list once and halves the range of times. For the largest input that is at most 30 tries.',
      idea: [
        'Keep two playing times: `lo` is known to be too short, `hi` is known to be enough. One second less than the longest chapter is too short for sure, and all chapters on one disc is enough for sure.',
        'Try the time in the middle by filling the discs one after the other. If they are enough, the middle becomes `hi`, otherwise `lo`. When the two are neighbours, `hi` is the answer.',
      ],
      right: 'A longer time never needs more discs, because the same cuts still fit. So the times are too short up to some point and enough from there on, and one try decides about a whole half. `lo` stays too short and `hi` stays enough all the time. With nothing between them, `hi` is the shortest time that works.',
      use: 'Whenever an answer is hard to build but quick to test, and the test turns from no to yes only once. It does not matter how long the chapters are.',
      views: { times: { type: 'line', label: 'playing times still possible' }, discs: { type: 'intervals', label: 'the discs for the time in the middle' } },
      *steps({ chapters, discs: have }) {
        const longest = Math.max(...chapters), total = sum(chapters)
        let lo = longest - 1, hi = total
        const scale = { from: lo, to: hi }
        const draw = (at, say, vars, times, limit, tone) => ({ at, say, vars: { lo, hi, ...vars }, times: { ...scale, ...times }, discs: { ...drawn(chapters, fill(chapters, limit)), at: { time: limit }, tone } })
        yield draw('begin', `Look for the shortest time that is enough. lo = ${lo} is too short, because the chapter with ${longest} would not fit. hi = ${hi} is enough: everything on one disc.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, hi, {})
        while (hi - lo > 1) {
          const middle = (lo + hi) >> 1, row = fill(chapters, middle), needed = row.at(-1) + 1, enough = needed <= have, was = { lo, hi }
          if (enough) hi = middle; else lo = middle
          yield draw(enough ? 'enough' : 'short', `With ${middle} seconds ${needed === 1 ? '1 disc is' : `${needed} discs are`} needed, and ${have === 1 ? '1 is' : `${have} are`} there. ${enough ? `That is enough, and so is every longer time: hi moves down to ${hi}` : `That is too short, and so is every shorter time: lo moves up to ${lo}`}.`, { middle, needed },
            { at: { middle }, points: [was.lo, middle, was.hi], span: { open: [was.lo, was.hi] }, tone: { bad: enough ? [was.lo] : [was.lo, middle], good: enough ? [middle, was.hi] : [was.hi] } }, middle, enough ? { kept: range(0, row.length) } : { kept: row.flatMap((d, i) => (d < have ? [i] : [])), bad: row.flatMap((d, i) => (d < have ? [] : [i])) })
        }
        yield draw('done', `${lo} is too short and ${hi} is enough, with nothing in between. The answer is ${hi}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, hi, { good: range(0, chapters.length) })
        return hi
      },
      code: {
        python: `
def playing_time(chapters, discs):
    lo, hi = max(chapters) - 1, sum(chapters)   #@ begin
    while hi - lo > 1:
        middle = (lo + hi) // 2
        if discs_needed(chapters, middle) <= discs:
            hi = middle                       #@ enough
        else:
            lo = middle                       #@ short
    return hi                                 #@ done

def discs_needed(chapters, limit):
    needed, used = 1, 0
    for length in chapters:
        if used + length > limit:
            needed += 1
            used = 0
        used += length
    return needed
`,
        js: `
function playingTime(chapters, discs) {
  let longest = 0, total = 0;
  for (const length of chapters) {
    if (length > longest) longest = length;
    total += length;
  }
  let lo = longest - 1, hi = total;           //@ begin
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    if (discsNeeded(chapters, middle) <= discs) hi = middle;   //@ enough
    else lo = middle;                         //@ short
  }
  return hi;                                  //@ done
}

function discsNeeded(chapters, limit) {
  let needed = 1, used = 0;
  for (const length of chapters) {
    if (used + length > limit) {
      needed++;
      used = 0;
    }
    used += length;
  }
  return needed;
}
`,
        java: `
class Solution {
  static int playingTime(int[] chapters, int discs) {
    int longest = 0, total = 0;
    for (int length : chapters) {
      longest = Math.max(longest, length);
      total += length;
    }
    int lo = longest - 1, hi = total;         //@ begin
    while (hi - lo > 1) {
      int middle = (lo + hi) / 2;
      if (discsNeeded(chapters, middle) <= discs) hi = middle;   //@ enough
      else lo = middle;                       //@ short
    }
    return hi;                                //@ done
  }

  static int discsNeeded(int[] chapters, int limit) {
    int needed = 1, used = 0;
    for (int length : chapters) {
      if (used + length > limit) {
        needed++;
        used = 0;
      }
      used += length;
    }
    return needed;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int discsNeeded(const vector<int>& chapters, int limit) {
  int needed = 1, used = 0;
  for (int length : chapters) {
    if (used + length > limit) {
      needed++;
      used = 0;
    }
    used += length;
  }
  return needed;
}

int playingTime(const vector<int>& chapters, int discs) {
  int longest = 0, total = 0;
  for (int length : chapters) {
    longest = max(longest, length);
    total += length;
  }
  int lo = longest - 1, hi = total;           //@ begin
  while (hi - lo > 1) {
    int middle = (lo + hi) / 2;
    if (discsNeeded(chapters, middle) <= discs) hi = middle;   //@ enough
    else lo = middle;                         //@ short
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the average for each disc, rounded up',
      js: `
function playingTime(chapters, discs) {
  let total = 0, longest = 0;
  for (const length of chapters) { total += length; longest = Math.max(longest, length); }
  return Math.max(longest, Math.ceil(total / discs));
}
`,
    },
    {
      name: 'Changes the order to fill the discs evenly',
      js: `
function playingTime(chapters, discs) {
  const used = Array(Math.min(discs, chapters.length)).fill(0);
  for (const length of [...chapters].sort((a, b) => b - a)) used[used.indexOf(Math.min(...used))] += length;
  return Math.max(...used);
}
`,
    },
    {
      name: 'Closes a disc as soon as it has reached the average',
      js: `
function playingTime(chapters, discs) {
  const average = chapters.reduce((a, b) => a + b, 0) / discs;
  let used = 0, longest = 0, disc = 1;
  for (const length of chapters) {
    used += length;
    longest = Math.max(longest, used);
    if (used >= average && disc < discs) { disc++; used = 0; }
  }
  return longest;
}
`,
    },
    {
      name: 'Gives a chapter that is too long a disc of its own',
      js: `
function playingTime(chapters, discs) {
  let lo = 0, hi = chapters.reduce((a, b) => a + b, 0);
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    let needed = 0, used = middle;
    for (const length of chapters) {
      if (used + length > middle) { needed++; used = 0; }
      used += length;
    }
    if (needed <= discs) hi = middle; else lo = middle;
  }
  return hi;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the average for the answer', text: 'The average is a lower bound and no more. A cut can only be made between two chapters, so the discs rarely come out equal.', wrong: 'Takes the average for each disc, rounded up', shows: { chapters: [3, 3, 3], discs: 2 } },
    { title: 'Testing times below the longest chapter', text: 'The counting puts a chapter that is too long onto a new disc and goes on, as if it fitted. So start `lo` just below the longest chapter, then such a time is never tested.', wrong: 'Gives a chapter that is too long a disc of its own', shows: { chapters: [1, 8], discs: 2 } },
    { title: 'Closing each disc at the average', text: 'Whoever closes a disc when it has reached the average has already gone over it, and the last discs stay short. Fix a limit first, and close a disc before the limit is broken.', wrong: 'Closes a disc as soon as it has reached the average', shows: { chapters: [5, 5, 1, 1], discs: 2 } },
    { title: 'Mixing the chapters', text: 'Sorting them and filling the gaps gives more even discs, but nobody wants to hear the end before the middle. The order is part of the question.', wrong: 'Changes the order to fill the discs evenly', shows: { chapters: [2, 6, 2], discs: 2 } },
  ],
  questions: [
    { q: 'How do I get the cuts as well?', a: 'Fill the discs once more with the answer as the limit and write down where a new disc begins. This may use fewer discs than there are. If each of them must hold something, cut any run with several chapters once more: that makes no disc longer.' },
    { q: 'Why is it right to fill each disc as far as possible?', a: 'Compare it with any other way that keeps to the limit. After the first disc the filled one is at least as far, and that stays so after the second, the third and so on. So it never comes to the end later.' },
    { q: 'Does the answer have to be the sum of a run?', a: 'Yes. The shortest time at which the count changes is always the length of some disc. Halving finds it anyway, without looking at the sums of all runs.' },
    { q: 'Can the range be smaller at the start?', a: 'Yes. The average is too short or just enough, and the average plus the longest chapter is always enough. Then about 14 tries are left here instead of 30.' },
    { q: 'What if lengths may be 0 or negative?', a: 'Zero does no harm. With negative numbers a run can get shorter when it grows, so filling as far as possible is no longer the best way, and the table is the way to go.' },
  ],

}
