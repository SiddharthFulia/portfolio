const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const links = (row) => row.slice(1).map((b, i) => [row[i], b])
// All stand in a ring. In the first sample the ring is arranged so that the arrows are easy to tell apart
const RINGS = { '00100,10010,01011,10000,11010': [2, 4, 1, 3, 0] }
function painter(won) {
  const n = won.length, ring = RINGS[won.join()] ?? upTo(n), pos = Array(n)
  ring.forEach((who, k) => { const a = (2 * Math.PI * k) / n - Math.PI / 2; pos[who] = [1.35 * Math.cos(a), Math.sin(a)] })
  const edges = upTo(n).flatMap((a) => upTo(n).filter((b) => won[a][b] === '1').map((b) => [a, b]))
  return (tone = {}, paths = {}) => ({ nodes: upTo(n), edges, pos, tone, paths })
}
const BEAT = { type: 'graph', label: 'arrow: has beaten', directed: true }

export default {
  rank: 468,
  title: 'Line-up in which each beat the next',
  known: ['Hamiltonian path in a tournament'],
  also: ['tournament graph', 'order players so that each has beaten the next'],
  level: 'medium',
  tags: ['divide and conquer', 'graph', 'sorting', 'backtracking'],
  topics: ['graphs', 'sorting', 'divide-conquer'],
  about: 'Everybody has arm-wrestled everybody else. For the photo they stand in a row, and each one must have beaten the next.',

  task: [
    'At the village fair n people have held an arm-wrestling day: everybody against everybody else, once, and nobody gave up without a winner. The people are numbered from 0. In the table `won` the letter `won[a][b]` is `1` if a has beaten b, and `0` if not.',
    'For the photo they shall stand in a row, and each one lays a hand on the shoulder of the next. The rule: **only somebody whom you have beaten may stand right behind you**. What happened between people who do not stand next to each other does not matter.',
    'Return the row as a list of numbers, from the first to the last. If several rows are possible, any of them is right. That there is always one is part of the puzzle.',
  ],
  call: {
    name: 'photoRow',
    takes: { won: { type: 'string[]', label: 'Table of results', least: 1, upTo: 400, most: 6 } },
    gives: 'int[]',
    valid({ won }) {
      const n = won.length
      if (won.some((row) => row.length !== n)) return `Table: with ${n} people each of the ${n} rows needs ${n} letters.`
      if (won.some((row) => /[^01]/.test(row))) return 'Table: use 1 for a win and 0 for everything else.'
      if (won.some((row, a) => row[a] === '1')) return 'Table: nobody wrestles against himself, so the letter for that is 0.'
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (won[a][b] === won[b][a]) return `Table: between ${a} and ${b} exactly one has to be the winner.`
    },
  },
  same: (got, want, { won }) => Array.isArray(got) && got.length === won.length && new Set(got).size === got.length && got.every((x, i) => Number.isInteger(x) && x >= 0 && x < won.length && (!i || won[got[i - 1]][x] === '1')),
  examples: [
    { in: { won: ['00100', '10010', '01011', '10000', '11010'] }, out: [2, 4, 1, 3, 0], why: '2 has beaten 4, 4 has beaten 1, 1 has beaten 3, and 3 has beaten 0. That 0 has beaten 2 does no harm, as they do not stand side by side.' },
    { in: { won: ['010', '001', '100'] }, out: [0, 1, 2], why: 'Everybody has won once, in a circle. So 1, 2, 0 and 2, 0, 1 are right as well.' },
    { in: { won: ['0000', '1000', '1100', '1110'] }, out: [3, 2, 1, 0], why: 'Here 3 has beaten everybody, 2 all but 3, and so on. Then there is only this one row.' },
  ],
  limits: [
    { is: '1 to 400 people', so: 'For 15 people there are more than a million million rows. Trying them is out of the question.' },
    { is: 'Each pair has exactly one winner', so: 'If a has not beaten b, then b has beaten a. This is the only thing you know, but it is enough.', met: ({ won }) => won.length > 1 },
  ],
  hints: [
    'Suppose a row for all but one is there already. Is there always a place for the last one, wherever the others stand?',
    'Let the new one walk along the row from the front and stop before the first person he or she has beaten. What do you know about the one just in front?',
    'Two rows that are right can be put together, as with two sorted lists. Whom do you compare at each step?',
  ],
  asks: {
    views: { results: BEAT, row: { type: 'row', label: 'the row for the photo', index: false } },
    *steps({ won }) {
      const paint = painter(won)
      yield { say: 'Five people. An arrow leads from the winner to the loser, one for each pair. So 0 has beaten 2.', results: paint({ now: [0, 2] }, { now: [[0, 2]] }), row: { cells: [] } }
      yield { say: 'In the row each one must have beaten the next. Say 2 and then 4 stand at the front: there is an arrow from 2 to 4.', results: paint({ good: [2, 4] }, { good: [[2, 4]] }), row: { cells: [2, 4], tone: { good: [0, 1] } } }
      yield { say: 'After 4 may come 0, 1 or 3. Not 2, because every person stands there only once.', results: paint({ good: [2, 4], pair: [0, 1, 3] }, { good: [[2, 4]], pair: [[4, 0], [4, 1], [4, 3]] }), row: { cells: [2, 4], tone: { good: [0, 1] } } }
      yield { say: '0 is no good choice: 0 has beaten only 2. So neither 1 nor 3 could come next.', results: paint({ good: [2, 4], bad: [0] }, { good: [[2, 4], [4, 0]], bad: [[1, 0], [3, 0]] }), row: { cells: [2, 4, 0], tone: { good: [0, 1], bad: [2] } } }
      yield { say: 'With 1, 3 and 0 it works out. Between neighbours all arrows point to the back, so [2, 4, 1, 3, 0] is an answer.', results: paint({ good: [2, 4, 1, 3, 0] }, { good: links([2, 4, 1, 3, 0]) }), row: { cells: [2, 4, 1, 3, 0], tone: { good: upTo(5) } } }
    },
  },
  hidden: [
    { name: 'One person', in: { won: ['0'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two people', in: { won: ['00', '10'] }, breaks: 'Code that goes on to somebody beaten and never takes anyone back.', catches: ['Goes on to somebody beaten and never takes anyone back', 'Lets everybody stand in front of the one who won'] },
    { name: 'The one with the fewest wins comes first', in: { won: ['0100', '0011', '1001', '1000'] }, breaks: 'Code that sorts by the number of wins.', catches: ['Sorts by the number of wins', 'Lets everybody stand in front of the one who won'] },
    { name: 'The number of the person is the rank', in: { won: ['011111', '001111', '000111', '000011', '000001', '000000'] }, breaks: 'Code that lets everybody stand in front of the one who won.', catches: ['Lets everybody stand in front of the one who won'] },
    { name: 'Everybody has won twice', in: { won: ['01100', '00110', '00011', '10001', '11000'] }, breaks: 'Code that lets everybody stand in front of the one who won.', catches: ['Lets everybody stand in front of the one who won'] },
    { name: 'Two rings of three', in: { won: ['010111', '001111', '100111', '000010', '000001', '000100'] }, breaks: 'Code that lets everybody stand in front of the one who won.', catches: ['Lets everybody stand in front of the one who won'] },
    { name: 'The last one belongs into the middle', in: { won: ['01110', '00111', '00010', '00000', '10110'] }, breaks: 'Code that goes on to somebody beaten and never takes anyone back, or that lets everybody stand in front of the one who won.', catches: ['Goes on to somebody beaten and never takes anyone back', 'Lets everybody stand in front of the one who won'] },
    { name: 'The strongest has lost once', in: { won: ['01111', '00011', '01010', '00000', '00110'] }, breaks: 'Code that looks only at the front of the row, otherwise goes to the end.', catches: ['Sorts by the number of wins', 'Looks only at the front of the row, otherwise goes to the end', 'Goes on to somebody beaten and never takes anyone back', 'Lets everybody stand in front of the one who won'] },
    { name: 'Random, size 400', size: 400, make: 'random', breaks: 'Code that looks only at the front of the row, otherwise goes to the end.', catches: ['Sorts by the number of wins', 'Looks only at the front of the row, otherwise goes to the end', 'Goes on to somebody beaten and never takes anyone back', 'Lets everybody stand in front of the one who won'] },
    { name: 'Hardest, size 400', size: 400, make: 'worst', breaks: 'Code that lets everybody stand in front of the one who won.', catches: ['Lets everybody stand in front of the one who won'] },
  ],
  random(r, n) {
    const size = n || r.int(1, 6), power = r.shuffle(upTo(size)), upset = r.pick([0.1, 0.3, 0.5]), table = upTo(size).map(() => Array(size).fill('0'))
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) { if ((power[a] > power[b]) !== r.chance(upset)) table[a][b] = '1'; else table[b][a] = '1' }
    return { won: table.map((row) => row.join('')) }
  },
  // Everybody has lost to all before them, so a new one walks along the whole row
  worst: (n) => ({ won: upTo(n).map((a) => '0'.repeat(a + 1) + '1'.repeat(n - a - 1)) }),

  approaches: [
    {
      id: 'try-all-rows',
      name: 'Try all rows from front to back',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'There are n · (n - 1) · … · 1 orders, and for each place you go through all n people to see who is left.',
      idea: [
        'Choose somebody for the front, then somebody who is left and was beaten by the first, and so on. If nobody fits any more, take the last one back and try the next.',
        'With good luck this is quick, because every correct step brings you nearer. With bad luck an early choice was wrong, and you only find out at the very end.',
      ],
      right: 'Every row can be built from the front, and at each place everybody who fits gets a turn. So if there is a row at all, it is found.',
      use: 'For a handful of people. It also works for tables with gaps, where some have never met. There it can be that no row exists, and no quick way is known.',
      views: { results: BEAT, row: { type: 'row', label: 'the row so far', index: false } },
      *steps({ won }) {
        const n = won.length, paint = painter(won), row = []
        const draw = (at, say, tone, paths, rowTone) => ({ at, say, vars: { placed: row.length }, results: paint({ good: [...row], ...tone }, { good: links(row), ...paths }), row: { cells: [...row], tone: rowTone ?? { good: upTo(row.length) } } })
        yield draw('begin', 'Build the row from the front. Behind each one put somebody who is left and whom he or she has beaten.')
        const place = function* () {
          if (row.length === n) return true
          const last = row.at(-1), left = upTo(n).filter((x) => !row.includes(x))
          for (const next of left) {
            if (row.length && won[last][next] !== '1') continue
            row.push(next)
            yield draw('put', row.length === 1 ? `Put ${next} at the front.` : `${last} has beaten ${next}, so put ${next} behind ${last}.`, { now: [next] }, row.length > 1 ? { now: [[last, next]] } : {}, { good: upTo(row.length - 1), now: [row.length - 1] })
            if (yield* place()) return true
            row.pop()
          }
          const tried = left.filter((x) => row.length && won[last][x] === '1'), free = left.filter((x) => !tried.includes(x))
          const why = tried.length ? `${list(tried)} ${tried.length === 1 ? 'was' : 'were'} tried behind ${last} without luck${free.length ? `, and ${last} has not beaten ${list(free)}` : ''}` : left.length > 1 ? `${list(left)} are left, but ${last} has beaten none of them` : `Only ${left[0]} is left, and ${last} has not beaten ${left[0]}`
          if (row.length) yield draw('back', `${why}. Take ${last} back and try another one.`, { bad: [last], pair: left }, { bad: free.map((x) => [x, last]) }, { good: upTo(row.length - 1), bad: [row.length - 1] })
          return false
        }
        yield* place()
        yield draw('end', `Everybody has a place, and each has beaten the next: ${row.join(', ')}.`)
        return row
      },
      code: {
        python: `
def photo_row(won):
    n = len(won)
    row = []                                   #@ begin

    def place():
        if len(row) == n:
            return True
        for next_one in range(n):
            if next_one in row or (row and won[row[-1]][next_one] == "0"):
                continue
            row.append(next_one)               #@ put
            if place():
                return True
            row.pop()                          #@ back
        return False                           #@ back

    place()
    return row                                 #@ end
`,
        js: `
function photoRow(won) {
  const row = [];                              //@ begin

  function place() {
    if (row.length === won.length) return true;
    for (let next = 0; next < won.length; next++) {
      if (row.includes(next)) continue;
      if (row.length && won[row.at(-1)][next] === '0') continue;
      row.push(next);                          //@ put
      if (place()) return true;
      row.pop();                               //@ back
    }
    return false;                              //@ back
  }

  place();
  return row;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean place(List<Integer> row, String[] won) {
    if (row.size() == won.length) return true;
    for (int next = 0; next < won.length; next++) {
      if (row.contains(next)) continue;
      if (!row.isEmpty() && won[row.get(row.size() - 1)].charAt(next) == '0') continue;
      row.add(next);                           //@ put
      if (place(row, won)) return true;
      row.remove(row.size() - 1);              //@ back
    }
    return false;                              //@ back
  }

  static int[] photoRow(String[] won) {
    List<Integer> row = new ArrayList<>();     //@ begin
    place(row, won);
    return row.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool place(vector<int>& row, const vector<string>& won) {
  if (row.size() == won.size()) return true;
  for (int next = 0; next < (int)won.size(); next++) {
    if (count(row.begin(), row.end(), next) > 0) continue;
    if (!row.empty() && won[row.back()][next] == '0') continue;
    row.push_back(next);                       //@ put
    if (place(row, won)) return true;
    row.pop_back();                            //@ back
  }
  return false;                                //@ back
}

vector<int> photoRow(const vector<string>& won) {
  vector<int> row;                             //@ begin
  place(row, won);
  return row;                                  //@ end
}
`,
      },
    },
    {
      id: 'find-a-place-for-each',
      name: 'Find a place for one after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each new person asks at most everybody who stands there already. That makes up to n · (n - 1) / 2 questions, 79,800 for 400 people.',
      idea: [
        'Let the row grow. A new person walks along it from the front and asks each one: have I beaten you? At the first yes, he or she stands **right in front of** this person. If there is no yes, the place is at the end.',
        'Nobody has to move away or change places. Those who stand there only step apart a little.',
      ],
      right: 'Behind the new one stands somebody whom he or she has beaten. And the one in front? The new one has asked there too and heard no. As there is always a winner, the one in front has beaten the new one. So both new neighbours fit, and all the others stand as before.',
      use: 'When people arrive one by one, or for a few thousand of them. It is also the best proof that there is a row for every table.',
      views: { results: BEAT, row: { type: 'row', label: 'the row so far', index: false } },
      *steps({ won }) {
        const n = won.length, paint = painter(won), row = []
        const draw = (at, say, tone, paths, rowTone) => ({ at, say, vars: { placed: row.length }, results: paint({ good: [...row], ...tone }, { good: links(row), ...paths }), row: { cells: [...row], tone: rowTone ?? { good: upTo(row.length) } } })
        yield draw('begin', 'The row is empty. One person after the other comes and looks for a place, walking along the row from the front.')
        for (let who = 0; who < n; who++) {
          let k = 0
          while (k < row.length && won[who][row[k]] === '0') k++
          const lost = row.slice(0, k), before = row[k]
          row.splice(k, 0, who)
          const say = row.length === 1 ? `${who} is the first and stands there alone.`
            : before === undefined ? `${who} has beaten nobody in the row, so the place is at the end. ${lost.at(-1)} in front of ${who} has beaten ${who}, so that fits.`
              : !k ? `${who} has beaten ${before}, who stands at the front. So ${who} goes in front of ${before}.`
                : `${who} asks from the front and has lost to ${list(lost)}, but beaten ${before}. So ${who} goes in between, behind ${lost.at(-1)} and in front of ${before}.`
          yield draw(k ? ['ask', 'stand'] : 'stand', say, { now: [who] }, { now: [...(k ? [[lost.at(-1), who]] : []), ...(before === undefined ? [] : [[who, before]])] }, { good: upTo(row.length).filter((i) => i !== k), now: [k] })
        }
        yield draw('end', `All have found a place: ${row.join(', ')}. Each has beaten the next.`)
        return row
      },
      code: {
        python: `
def photo_row(won):
    row = []                                   #@ begin
    for who in range(len(won)):
        place = 0
        while place < len(row) and won[who][row[place]] == "0":   #@ ask
            place += 1                         #@ ask
        row.insert(place, who)                 #@ stand
    return row                                 #@ end
`,
        js: `
function photoRow(won) {
  const row = [];                              //@ begin
  for (let who = 0; who < won.length; who++) {
    let place = 0;
    while (place < row.length && won[who][row[place]] === '0') place++;   //@ ask
    row.splice(place, 0, who);                 //@ stand
  }
  return row;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] photoRow(String[] won) {
    List<Integer> row = new ArrayList<>();     //@ begin
    for (int who = 0; who < won.length; who++) {
      int place = 0;
      while (place < row.size() && won[who].charAt(row.get(place)) == '0') place++;   //@ ask
      row.add(place, who);                     //@ stand
    }
    return row.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> photoRow(const vector<string>& won) {
  vector<int> row;                             //@ begin
  for (int who = 0; who < (int)won.size(); who++) {
    size_t place = 0;
    while (place < row.size() && won[who][row[place]] == '0') place++;   //@ ask
    row.insert(row.begin() + place, who);      //@ stand
  }
  return row;                                  //@ end
}
`,
      },
    },
    {
      id: 'join-two-rows',
      name: 'Line up two halves and join them',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The group is halved about log n times, and on each level at most n questions are asked. For 400 people that is less than 3,600, although the table has 160,000 entries.',
      idea: [
        'Split the group in two and let each half line up on its own. A single person is a row already.',
        'Then join the two rows. Only the first two are compared: whoever has beaten the other one goes next into the common row. When one of the rows is empty, the rest of the other follows as it stands.',
      ],
      right: 'Look at two who end up side by side. If they come from the same half, they stood side by side there and fit. If not, the front one was the winner of a comparison, and the other one was waiting at the head of the other row at that moment. So this very pair was compared. It does not matter that the results may go round in circles.',
      use: 'When each question is expensive, for example when the results have to be looked up in old books. Then every question that is not asked counts.',
      views: { results: BEAT, halves: { type: 'grid', label: 'two rows become one' } },
      *steps({ won }) {
        const n = won.length, paint = painter(won)
        const draw = (at, say, left, i, right, j, row, tone = {}, paths = {}, wait = []) => {
          const cells = [left, right, row], show = (r, some) => some.map((c) => [r, c])
          return { at, say, vars: {}, results: paint({ good: [...row], ...tone }, { good: links(row), ...paths }), halves: { rows: cells.map((x) => (x.length ? x : ['·'])), left: ['left', 'right', 'joined'], tone: { gone: [...show(0, upTo(Math.min(i, left.length))), ...show(1, upTo(Math.min(j, right.length)))], good: show(2, upTo(row.length)), now: wait } } }
        }
        yield draw('begin', n === 1 ? 'Only one person, who is a row already.' : `Halve the group: ${list(upTo(n >> 1))} on the left, ${list(upTo(n - (n >> 1)).map((x) => x + (n >> 1)))} on the right. Halve on until each stands alone, then join.`, upTo(n >> 1), 0, upTo(n - (n >> 1)).map((x) => x + (n >> 1)), 0, [])
        const lineUp = function* (first, last) {
          if (last - first === 1) return [first]
          const middle = (first + last) >> 1, left = yield* lineUp(first, middle), right = yield* lineUp(middle, last), row = []
          let i = 0, j = 0
          while (i < left.length && j < right.length) {
            const a = left[i], b = right[j], wins = won[a][b] === '1', winner = wins ? a : b, other = wins ? b : a
            row.push(winner)
            const wait = [[0, i], [1, j]]
            if (wins) i++; else j++
            yield draw(['compare', wins ? 'left' : 'right'], `${i + j === 1 ? `Join ${left.join(', ')} with ${right.join(', ')}. ` : ''}At the front stand ${a} and ${b}. ${winner} has beaten ${other}, so ${winner} goes next.`, left, wins ? i - 1 : i, right, wins ? j : j - 1, row, { now: [winner], pair: [other] }, { now: [[winner, other]] }, wait)
          }
          const rest = [...left.slice(i), ...right.slice(j)], from = row.at(-1)
          row.push(...rest)
          yield draw('rest', `The ${i < left.length ? 'right' : 'left'} row is empty, so the rest follows: ${rest.join(', ')}. ${from} has beaten ${rest[0]}, that was the last comparison. Joined: ${row.join(', ')}.`, left, left.length, right, right.length, row)
          return row
        }
        const row = yield* lineUp(0, n)
        yield draw('end', `Both halves are joined, and that is the row for the photo: ${row.join(', ')}.`, [], 0, [], 0, row)
        return row
      },
      code: {
        python: `
def photo_row(won):
    def line_up(first, last):
        if last - first == 1:
            return [first]
        middle = (first + last) // 2           #@ begin
        left = line_up(first, middle)          #@ begin
        right = line_up(middle, last)          #@ begin
        row = []
        i = j = 0
        while i < len(left) and j < len(right):
            if won[left[i]][right[j]] == "1":  #@ compare
                row.append(left[i])            #@ left
                i += 1
            else:
                row.append(right[j])           #@ right
                j += 1
        return row + left[i:] + right[j:]      #@ rest

    return line_up(0, len(won))                #@ end
`,
        js: `
function photoRow(won) {
  function lineUp(first, last) {
    if (last - first === 1) return [first];
    const middle = (first + last) >> 1;        //@ begin
    const left = lineUp(first, middle);        //@ begin
    const right = lineUp(middle, last);        //@ begin
    const row = [];
    let i = 0, j = 0;
    while (i < left.length && j < right.length) {
      const wins = won[left[i]][right[j]] === '1';   //@ compare
      row.push(wins ? left[i++] : right[j++]); //@ left right
    }
    return [...row, ...left.slice(i), ...right.slice(j)];   //@ rest
  }
  return lineUp(0, won.length);                //@ end
}
`,
        java: `
class Solution {
  static int[] lineUp(int first, int last, String[] won) {
    if (last - first == 1) return new int[] {first};
    int middle = (first + last) / 2;           //@ begin
    int[] left = lineUp(first, middle, won);   //@ begin
    int[] right = lineUp(middle, last, won);   //@ begin
    int[] row = new int[last - first];
    int i = 0, j = 0;
    while (i < left.length && j < right.length) {
      boolean wins = won[left[i]].charAt(right[j]) == '1';   //@ compare
      if (wins) row[i + j] = left[i++];        //@ left
      else row[i + j] = right[j++];            //@ right
    }
    while (i < left.length) row[i + j] = left[i++];   //@ rest
    while (j < right.length) row[i + j] = right[j++];   //@ rest
    return row;
  }

  static int[] photoRow(String[] won) {
    return lineUp(0, won.length, won);         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> lineUp(int first, int last, const vector<string>& won) {
  if (last - first == 1) return {first};
  int middle = (first + last) / 2;             //@ begin
  vector<int> left = lineUp(first, middle, won);   //@ begin
  vector<int> right = lineUp(middle, last, won);   //@ begin
  vector<int> row;
  size_t i = 0, j = 0;
  while (i < left.size() && j < right.size()) {
    bool wins = won[left[i]][right[j]] == '1'; //@ compare
    row.push_back(wins ? left[i++] : right[j++]);   //@ left right
  }
  row.insert(row.end(), left.begin() + i, left.end());   //@ rest
  row.insert(row.end(), right.begin() + j, right.end());   //@ rest
  return row;
}

vector<int> photoRow(const vector<string>& won) {
  return lineUp(0, won.size(), won);           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts by the number of wins',
      js: `
function photoRow(won) {
  const wins = won.map((row) => row.replaceAll('0', '').length);
  return [...won.keys()].sort((a, b) => wins[b] - wins[a]);
}
`,
    },
    {
      name: 'Looks only at the front of the row, otherwise goes to the end',
      js: `
function photoRow(won) {
  const row = [0];
  for (let who = 1; who < won.length; who++) {
    if (won[who][row[0]] === '1') row.unshift(who);
    else row.push(who);
  }
  return row;
}
`,
    },
    {
      name: 'Goes on to somebody beaten and never takes anyone back',
      js: `
function photoRow(won) {
  const row = [0], left = new Set([...won.keys()].slice(1));
  while (left.size) {
    const next = [...left].find((x) => won[row.at(-1)][x] === '1') ?? [...left][0];
    left.delete(next);
    row.push(next);
  }
  return row;
}
`,
    },
    {
      name: 'Lets everybody stand in front of the one who won',
      js: `
function photoRow(won) {
  const row = [];
  for (let who = 0; who < won.length; who++) {
    let place = 0;
    while (place < row.length && won[who][row[place]] === '1') place++;
    row.splice(place, 0, who);
  }
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting wins', text: 'Somebody with many wins can have lost to somebody with few. If the two then stand side by side, the row is wrong. Only the result between two neighbours counts, not how good they are on the whole.', wrong: 'Sorts by the number of wins', shows: { won: ['0100', '0011', '1001', '1000'] } },
    { title: 'Asking only at the front', text: 'Whoever has lost to the first one does not always belong at the end. The last one in the row may have lost to the new one as well, and then the place is somewhere in between.', wrong: 'Looks only at the front of the row, otherwise goes to the end', shows: { won: ['0111', '0000', '0101', '0100'] } },
    { title: 'Always walking on', text: 'To go from each one to somebody he has beaten is a good start, but the way can end while others are still left. They have to be put in between afterwards, or you have to go back.', wrong: 'Goes on to somebody beaten and never takes anyone back', shows: { won: ['011', '000', '010'] } },
    { title: 'Mixing up rows and columns', text: '`won[a][b]` is `1` if a has beaten b, so the winner comes first. If you read it the other way round, each one has lost to the next. The row then only has to be turned round, but that has to be done.', wrong: 'Lets everybody stand in front of the one who won', shows: { won: ['00', '10'] } },
    { title: 'Handing it to the sort function', text: 'A sort function relies on this: if a comes before b and b before c, then a comes before c. Here that is not so. Some libraries notice it and stop with an error, others return a row that nobody has promised you.' },
  ],
  questions: [
    { q: 'What is a tournament in graph theory?', a: 'A network in which there is exactly one arrow between every two points. A way that visits every point once is called a Hamiltonian path. In networks of other kinds it is very hard to find one, or to tell whether there is one. In a tournament there always is.' },
    { q: 'Could they also stand in a circle?', a: 'Only if there is a way along the arrows from everybody to everybody else. In the first example that works: the last one, 0, has beaten the first one, 2. If somebody has won or lost every time, it cannot work.' },
    { q: 'Is there always more than one row?', a: 'No. If the results contain no circle, as in the third example, there is exactly one. As soon as three people have beaten each other in a circle, there are at least three rows.' },
    { q: 'Can a place be found with fewer questions?', a: 'Yes, by halving. Keep two places, one whose person has beaten the new one and one further back whose person has lost to the new one. Ask in the middle and keep the half in which this is still true. Then about log n questions are enough for each person.' },
    { q: 'Does this say who is the best?', a: 'Not really. The first in the row can have lost against nearly everybody else. To find a fair order, one asks for the row with the fewest results that point the wrong way, and that is a hard problem.' },
  ],
  related: ['merge-sort', 'strongly-connected-groups', 'order-tasks-by-what-they-need'],
}
