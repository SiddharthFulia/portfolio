const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const quoted = (w) => (w ? `“${w}”` : 'nothing')
// ok[i][j]: can the first i wagons of one track and the first j of the other make the beginning of the train?
const tableOf = (first, second, train) => {
  const ok = upTo(first.length + 1).map(() => Array(second.length + 1).fill(false))
  for (let i = 0; i <= first.length; i++) for (let j = 0; j <= second.length; j++) {
    ok[i][j] = !i && !j ? true : (i > 0 && ok[i - 1][j] && first[i - 1] === train[i + j - 1]) || (j > 0 && ok[i][j - 1] && second[j - 1] === train[i + j - 1])
  }
  return ok
}
// The cells of one way through the table, from the first to the last
const wayBack = (ok, first, train) => {
  const path = [[ok.length - 1, ok[0].length - 1]]
  while (path[0][0] || path[0][1]) { const [i, j] = path[0]; path.unshift(i && ok[i - 1][j] && first[i - 1] === train[i + j - 1] ? [i - 1, j] : [i, j - 1]) }
  return path
}
const TRACKS = { first: { type: 'row', label: 'first track, front on the left', index: false }, second: { type: 'row', label: 'second track', index: false }, train: { type: 'row', label: 'the train', index: false } }
// from[k] says which track wagon k of the train came from: 0 or 1
const show = ({ first, second, train }, from = [], tone = {}, front = {}) => {
  const i = from.filter((t) => !t).length, j = from.length - i, blue = upTo(from.length).filter((k) => !from[k]), violet = upTo(from.length).filter((k) => from[k])
  return { first: { cells: first, tone: { pair: upTo(i), ...front.first } }, second: { cells: second, tone: { kept: upTo(j), ...front.second } }, train: { cells: train, tone: { pair: blue, kept: violet, ...tone } } }
}

export default {
  rank: 519,
  title: 'Are two words woven into a third',
  known: ['interleaving strings'],
  also: ['string interleaving', 'shuffle of two strings', 'merge of two words'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'breadth-first search'],
  topics: ['dp-lcs'],
  about: 'Can the letters of a third word be shared out so that two given words come out, each in its own order and with no letter left over?',

  task: [
    'Two trains stand on two tracks, with their fronts towards the same switch. A letter is painted on every wagon, so `first` and `second` are two words. At the switch the wagons roll onto one common track, one after the other: each time the front wagon of one of the two tracks. No wagon can overtake another one of its own track.',
    '`train` is the word that stands on the common track in the morning. Return `true` if it can have come about like that, with all wagons of both tracks and no others, and `false` if not.',
  ],
  call: {
    name: 'couldBeJoined',
    takes: {
      first: { type: 'string', label: 'First track', least: 0, upTo: 500, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      second: { type: 'string', label: 'Second track', least: 0, upTo: 500, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      train: { type: 'string', label: 'Train', least: 0, upTo: 1000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'bool',
  },
  examples: [
    { in: { first: 'cot', second: 'cap', train: 'cacopt' }, out: true, why: 'The first c and the a come from the second track, then c and o from the first one, then p from the second and t from the first.' },
    { in: { first: 'cot', second: 'cap', train: 'taccop' }, out: false, why: 'The letters are right, but no train can begin with t: on the first track two wagons stand in front of it.' },
    { in: { first: 'at', second: 'an', train: 'atna' }, out: false, why: '“at” and “an” can both be found in it, but both need the first a. The a at the end comes too late for either.' },
  ],
  limits: [
    { is: '0 to 500 wagons on each track', so: 'For each pair of beginnings of the two tracks there is one question. That makes at most 251,001 of them.' },
    { is: '0 to 1,000 wagons in the train', so: 'If the number does not fit the two tracks together, the answer is `false` at once.' },
  ],
  hints: [
    'Look at the front wagon of each track and at the next one of the train. When is it clear where it came from, and when are there two possibilities?',
    'Say you know how many wagons of each track are used up. Does it matter in which order they rolled? And how many wagons of the train are explained then?',
    'With `i` wagons gone from one track and `j` from the other, the place in the train is fixed. For how many such pairs do you have to know whether they are possible, and which pairs come just before a pair?',
  ],
  asks: {
    views: TRACKS,
    *steps(input) {
      yield { say: 'Two trains on two tracks. Their fronts are on the left, and every wagon has a letter.', ...show(input, []), train: { cells: Array(6).fill('') } }
      yield { say: 'The front wagon of one of the tracks rolls onto the common track, again and again. Here it was c from the first, then c from the second.', ...show({ ...input, train: ['c', 'c', '', '', '', ''] }, [0, 1]) }
      yield { say: 'In the morning this train stands there. Can it have come about like that?', ...show(input, [], { now: upTo(6) }) }
      yield { say: 'Yes: blue wagons came from the first track, violet ones from the second. Both words are read in their own order.', ...show(input, [1, 1, 0, 0, 1, 0]) }
      yield { say: 'This train has the same letters, but t cannot be in front: c and o stand before it on its track.', ...show({ ...input, train: 'taccop' }, [], { bad: [0] }, { first: { bad: [2] } }) }
      yield { say: 'So the letters alone are not enough, the order of each track counts. For the first train return true.', ...show(input, [1, 1, 0, 0, 1, 0]) }
    },
  },
  hidden: [
    { name: 'No wagon at all', in: { first: '', second: '', train: '' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Only one track is used', in: { first: '', second: 'tea', train: 'tea' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A wagon too many', in: { first: 'on', second: 'up', train: 'onups' }, breaks: 'Code that does not notice wagons that are left over at the end.', catches: ['Does not notice wagons that are left over at the end'] },
    { name: 'A wagon is missing', in: { first: 'on', second: 'up', train: 'onu' }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'A strange wagon at the end', in: { first: 'aa', second: 'aa', train: 'aaab' }, breaks: 'Code that looks for each word on its own, and lets both use the same wagon.', catches: ['Looks for each word on its own, and lets both use the same wagon'] },
    { name: 'Only the longer way round works', in: { first: 'aab', second: 'aac', train: 'aaacab' }, breaks: 'Code that always takes the first track when both have the letter.', catches: ['Always takes the first track when both have the letter'] },
    { name: 'One after the other', in: { first: 'pin', second: 'pit', train: 'pitpin' }, breaks: 'Code that always takes the first track when both have the letter.', catches: ['Always takes the first track when both have the letter'] },
    { name: 'The right end after a wrong middle', in: { first: 'on', second: 'no', train: 'oonn' }, breaks: 'Code that only compares which letters there are.', catches: ['Only compares which letters there are'] },
    { name: 'Both words would use the same wagon', in: { first: 'xy', second: 'xz', train: 'xzyx' }, breaks: 'Code that only compares which letters there are.', catches: ['Only compares which letters there are', 'Looks for each word on its own, and lets both use the same wagon'] },
    { name: 'All alike', in: { first: 'eee', second: 'eeee', train: 'eeeeeee' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 500', size: 500, make: 'random', breaks: 'Code that always takes the first track when both have the letter.', catches: ['try-both-tracks: python', 'Always takes the first track when both have the letter'] },
    { name: 'Hardest, size 500', size: 500, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try both tracks for each wagon” runs out of time here.', catches: ['try-both-tracks', 'Looks for each word on its own, and lets both use the same wagon'] },
  ],
  random: (r, n) => {
    const pool = n ? 'abc' : r.pick(['ab', 'abc', 'abcd']), size = () => n ?? r.int(0, 5), first = r.word(size(), pool), second = r.word(size(), pool), train = []
    for (let i = 0, j = 0; i < first.length || j < second.length;) if (j === second.length || (i < first.length && r.chance(0.5))) train.push(first[i++]); else train.push(second[j++])
    if (r.chance(n ? 0.1 : 0.5) && train.length > 1) { const a = r.int(0, train.length - 2), b = r.int(a + 1, train.length - 1); [train[a], train[b]] = [train[b], train[a]] }
    return { first, second, train: train.join('') }
  },
  worst: (n) => ({ first: 'a'.repeat(n), second: 'a'.repeat(n), train: `${'a'.repeat(2 * n - 1)}b` }),

  approaches: [
    {
      id: 'try-both-tracks',
      name: 'Try both tracks for each wagon',
      time: 'O(2^(n + m))', space: 'O(n + m)',
      cost: 'n and m are the lengths of the two tracks. If both front wagons have the right letter, both possibilities are followed. With many equal letters that happens at almost every wagon.',
      idea: [
        'Go through the train from the front. The next wagon must be the front wagon of one of the two tracks. If only one of them has this letter, it is clear. If both have it, try the first track, and if that leads nowhere, try the second one.',
        'If neither has it, this way is wrong, and you go back to the last choice. When all wagons of the train are explained and both tracks are empty, the answer is yes.',
      ],
      right: 'Every wagon of the train came from the front of one of the tracks. So at each wagon at most two things can have happened, and all of them are tried. If one way gets to the end, it is the proof. If none does, there is none.',
      use: 'For short words, and when the words have few letters in common, for then there is hardly a choice. It also tells which wagon came from where.',
      views: TRACKS,
      *steps(input) {
        const { first, second, train } = input, n = first.length, m = second.length
        let shown = 0
        const draw = (at, say, from, tone, front, vars) => { shown++; return { at, say, vars: vars ?? { i: from.filter((t) => !t).length, j: from.filter((t) => t).length }, ...show(input, from, tone, front) } }
        if (n + m !== train.length) { yield draw(['length', 'no-fit'], `The tracks have ${n} + ${m} = ${n + m} wagons, the train has ${train.length}. That does not fit, so false.`, [], {}, {}); return false }
        yield draw('length', `${n} + ${m} = ${train.length} wagons: the number fits. Now ask for each wagon of the train which track it came from.`, [])
        function* go(i, j, from) {
          const k = i + j
          if (k === train.length) { yield draw('end', 'All wagons of the train are explained, and both tracks are empty. That is one way, so return true.', from, {}); return true }
          const c = train[k], a = first[i] === c, b = second[j] === c, quiet = shown > 70
          const fronts = { first: a ? { good: [i] } : i < n ? { bad: [i] } : {}, second: b ? { good: [j] } : j < m ? { bad: [j] } : {} }
          if (!a && !b) {
            const has = [i < n && `the first track has ${first[i]} in front`, j < m && `the second ${i < n ? 'has ' : 'track has '}${second[j]}${i < n ? '' : ' in front'}`].filter(Boolean)
            if (!quiet) yield draw('stuck', `Next comes ${c}. But ${has.join(' and ')}. This way is wrong.`, from, { bad: [k] }, fronts)
            return false
          }
          if (a) {
            if (!quiet) yield draw('first', `Next comes ${c}. ${b ? 'Both tracks have it in front. Try the first one.' : 'Only the first track has it in front.'}`, from, { now: [k] }, fronts)
            if (yield* go(i + 1, j, [...from, 0])) return true
          }
          if (b) {
            if (shown <= 70) yield draw('second', a ? `Back at this ${c}, which both tracks had in front. The first track led nowhere, so try the second one.` : `Next comes ${c}. Only the second track has it in front.`, from, { now: [k] }, fronts)
            if (yield* go(i, j + 1, [...from, 1])) return true
          }
          return false
        }
        const answer = yield* go(0, 0, [])
        if (!answer) yield draw('end', 'All ways were tried, and none explains the whole train. Return false.', [], { bad: upTo(train.length) })
        return answer
      },
      code: {
        python: `
def could_be_joined(first, second, train):
    if len(first) + len(second) != len(train):       #@ length
        return False                                 #@ no-fit

    def fits(i, j):
        if i + j == len(train):                      #@ end
            return True                              #@ end
        if i < len(first) and first[i] == train[i + j]:   #@ stuck
            if fits(i + 1, j):                       #@ first
                return True
        if j < len(second) and second[j] == train[i + j]:   #@ stuck
            if fits(i, j + 1):                       #@ second
                return True
        return False

    return fits(0, 0)                                #@ end
`,
        js: `
function couldBeJoined(first, second, train) {
  if (first.length + second.length !== train.length) return false;   //@ length no-fit
  function fits(i, j) {
    if (i + j === train.length) return true;         //@ end
    if (first[i] === train[i + j]) {                 //@ stuck
      if (fits(i + 1, j)) return true;               //@ first
    }
    if (second[j] === train[i + j]) {                //@ stuck
      if (fits(i, j + 1)) return true;               //@ second
    }
    return false;
  }
  return fits(0, 0);                                 //@ end
}
`,
        java: `
class Solution {
  static boolean couldBeJoined(String first, String second, String train) {
    if (first.length() + second.length() != train.length()) return false;   //@ length no-fit
    return fits(first, second, train, 0, 0);         //@ end
  }

  static boolean fits(String first, String second, String train, int i, int j) {
    if (i + j == train.length()) return true;        //@ end
    char next = train.charAt(i + j);
    if (i < first.length() && first.charAt(i) == next) {     //@ stuck
      if (fits(first, second, train, i + 1, j)) return true;   //@ first
    }
    if (j < second.length() && second.charAt(j) == next) {   //@ stuck
      if (fits(first, second, train, i, j + 1)) return true;   //@ second
    }
    return false;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool fits(const string& first, const string& second, const string& train,
          size_t i, size_t j) {
  if (i + j == train.size()) return true;            //@ end
  char next = train[i + j];
  if (i < first.size() && first[i] == next) {        //@ stuck
    if (fits(first, second, train, i + 1, j)) return true;   //@ first
  }
  if (j < second.size() && second[j] == next) {      //@ stuck
    if (fits(first, second, train, i, j + 1)) return true;   //@ second
  }
  return false;
}

bool couldBeJoined(const string& first, const string& second, const string& train) {
  if (first.size() + second.size() != train.size()) return false;   //@ length no-fit
  return fits(first, second, train, 0, 0);           //@ end
}
`,
      },
    },
    {
      id: 'table-of-beginnings',
      name: 'A table for all pairs of beginnings',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the two tracks. The table has (n + 1) · (m + 1) cells, and each looks at two others.',
      idea: [
        'Two ways that have used up the same number of wagons from each track are in the same situation. So ask only once: can the first `i` wagons of one track and the first `j` of the other make the first `i + j` wagons of the train? That is one cell.',
        'The last of these wagons came from the first track or from the second. From the first: then `first[i - 1]` has its letter, and the cell above is a yes. From the second: then `second[j - 1]` has it, and the cell on the left is a yes. One of the two is enough.',
      ],
      right: 'A cell only says yes if some way leads there: from a yes above or on the left, with the right letter. And every real way passes through such cells only, because each wagon is one step down or one step to the right. So the last cell is a yes exactly if there is a way from corner to corner.',
      use: 'When you want to see all possibilities, or to read one way back from the last cell. A step down is a wagon of the first track, a step to the right one of the second.',
      views: { table: { type: 'grid', label: 'first track downwards, second track across' }, train: { type: 'row', label: 'the train, as far as this cell', index: false } },
      *steps(input) {
        const { first, second, train } = input, n = first.length, m = second.length
        const rows = upTo(n + 1).map(() => Array(m + 1).fill('')), heads = { top: ['', ...second], left: ['', ...first] }
        const draw = (at, say, vars, k, tone = {}, arrows = [], inTrain) => ({ at, say, vars, table: { rows, ...heads, tone, arrows }, train: { cells: train, tone: inTrain ?? (k ? { pair: upTo(k - 1), now: [k - 1] } : {}) } })
        if (n + m !== train.length) { yield draw('length', `The tracks have ${n} + ${m} = ${n + m} wagons, the train has ${train.length}. Return false.`, {}, 0); return false }
        const ok = tableOf(first, second, train), word = (x) => (x ? 'yes' : 'no')
        rows[0][0] = 'yes'
        yield draw('begin', 'No wagon from either track makes an empty train. That is always possible, so the first cell says yes.', { i: 0, j: 0 }, 0, { good: [[0, 0]] })
        for (let i = 0; i <= n; i++) for (let j = i ? 0 : 1; j <= m; j++) {
          const k = i + j, c = train[k - 1], a = i > 0 && first[i - 1] === c, b = j > 0 && second[j - 1] === c, up = a && ok[i - 1][j], back = b && ok[i][j - 1]
          rows[i][j] = word(ok[i][j])
          const why = up && back ? `Either track can give this ${c}, and both cells before say yes.`
            : up ? `The first track gives this ${c}, and the cell above says yes.` : back ? `The second track gives this ${c}, and the cell on the left says yes.`
              : a || b ? `${a && b ? 'Both tracks' : `The ${a ? 'first' : 'second'} track`} could give this ${c}, but the ${a && b ? 'cells before say' : a ? 'cell above says' : 'cell on the left says'} no.` : `${i && j ? `Neither ${first[i - 1]} nor ${second[j - 1]} fits` : `The ${i ? first[i - 1] : second[j - 1]} does not fit`}.`
          const from = [...(up ? [[i - 1, j]] : []), ...(back ? [[i, j - 1]] : [])]
          yield draw(up ? 'above' : back ? 'left' : 'look', `${quoted(train.slice(0, k))} from ${quoted(first.slice(0, i))} and ${quoted(second.slice(0, j))}: it ends with ${c}. ${why} ${ok[i][j] ? 'Yes.' : 'No.'}`, { i, j }, k, { pair: from, [ok[i][j] ? 'good' : 'bad']: [[i, j]] }, from.map((q) => [q, [i, j]]))
        }
        if (ok[n][m]) {
          const path = wayBack(ok, first, train), from = path.slice(1).map(([i], s) => (i > path[s][0] ? 0 : 1))
          yield draw('end', 'The last cell says yes. A way through yes cells spells the train: down is a wagon of the first track, right one of the second.', {}, 0, { good: path }, path.slice(1).map((q, s) => [path[s], q]), { pair: upTo(n + m).filter((k) => !from[k]), kept: upTo(n + m).filter((k) => from[k]) })
        } else yield draw('end', 'The last cell stands for all wagons of both tracks. It says no, so return false.', {}, 0, { bad: [[n, m]] })
        return ok[n][m]
      },
      code: {
        python: `
def could_be_joined(first, second, train):
    n, m = len(first), len(second)
    if n + m != len(train):
        return False                                 #@ length
    ok = [[False] * (m + 1) for _ in range(n + 1)]
    ok[0][0] = True                                  #@ begin
    for i in range(n + 1):
        for j in range(m + 1):
            if i > 0 and ok[i - 1][j] and first[i - 1] == train[i + j - 1]:   #@ look
                ok[i][j] = True                      #@ above
            if j > 0 and ok[i][j - 1] and second[j - 1] == train[i + j - 1]:   #@ look
                ok[i][j] = True                      #@ left
    return ok[n][m]                                  #@ end
`,
        js: `
function couldBeJoined(first, second, train) {
  const n = first.length, m = second.length;
  if (n + m !== train.length) return false;          //@ length
  const ok = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(false));
  ok[0][0] = true;                                   //@ begin
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const last = train[i + j - 1];
      if (i > 0 && ok[i - 1][j] && first[i - 1] === last) ok[i][j] = true;    //@ above look
      if (j > 0 && ok[i][j - 1] && second[j - 1] === last) ok[i][j] = true;   //@ left look
    }
  }
  return ok[n][m];                                   //@ end
}
`,
        java: `
class Solution {
  static boolean couldBeJoined(String first, String second, String train) {
    int n = first.length(), m = second.length();
    if (n + m != train.length()) return false;       //@ length
    boolean[][] ok = new boolean[n + 1][m + 1];
    ok[0][0] = true;                                 //@ begin
    for (int i = 0; i <= n; i++) {
      for (int j = 0; j <= m; j++) {
        if (i + j == 0) continue;
        char last = train.charAt(i + j - 1);
        if (i > 0 && ok[i - 1][j] && first.charAt(i - 1) == last) ok[i][j] = true;    //@ above look
        if (j > 0 && ok[i][j - 1] && second.charAt(j - 1) == last) ok[i][j] = true;   //@ left look
      }
    }
    return ok[n][m];                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool couldBeJoined(const string& first, const string& second, const string& train) {
  int n = first.size(), m = second.size();
  if (n + m != (int) train.size()) return false;     //@ length
  vector<vector<bool>> ok(n + 1, vector<bool>(m + 1, false));
  ok[0][0] = true;                                   //@ begin
  for (int i = 0; i <= n; i++) {
    for (int j = 0; j <= m; j++) {
      if (i > 0 && ok[i - 1][j] && first[i - 1] == train[i + j - 1]) ok[i][j] = true;    //@ above look
      if (j > 0 && ok[i][j - 1] && second[j - 1] == train[i + j - 1]) ok[i][j] = true;   //@ left look
    }
  }
  return ok[n][m];                                   //@ end
}
`,
      },
    },
    {
      id: 'all-splits-at-once',
      name: 'Follow all possible splits, wagon by wagon',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'n and m are the lengths of the two tracks. A split is met at most once for each pair of beginnings. Often there are only a few at a time, and then it is much faster.',
      idea: [
        'After `k` wagons of the train, one number says it all: how many of them came from the first track. If it is `i`, then `k - i` came from the second. Keep the set of all `i` that are possible, and go through the train once.',
        'For the next wagon every `i` in the set looks at both tracks. If `first[i]` has the letter, `i + 1` is possible afterwards. If `second[k - i]` has it, `i` stays possible. If neither fits, this `i` is gone.',
      ],
      right: 'The set holds exactly the splits that can explain the train so far. Each of them came from a split one wagon earlier, with one more wagon from one of the tracks, and both possibilities are looked at. If the set is empty, no way is left. At the end all n wagons of the first track have to be used.',
      use: 'The shortest one to write, and it stops at the first wagon that nobody can explain. It works in the same way when the wagons of the train come in one by one.',
      views: { train: { type: 'row', label: 'the train', index: false }, splits: { type: 'grid', label: 'wagons that came from the first track' } },
      *steps(input) {
        const { first, second, train } = input, n = first.length, m = second.length, all = upTo(n + 1)
        let set = new Set([0])
        const draw = (at, say, vars, k, before, after, tone = {}, arrows = [], spent = '') => ({
          at, say, vars, train: { cells: train, tone: { gone: upTo(k), ...(k < train.length && { now: [k] }), ...spent } },
          splits: { rows: [all.map((i) => (before?.has(i) ? 'yes' : '')), all.map((i) => (before?.has(i) ? first[i] ?? '–' : '')), all.map((i) => (before?.has(i) ? second[k - i] ?? '–' : '')), all.map((i) => (after?.has(i) ? 'yes' : ''))], top: all, left: ['possible', 'next 1st', 'next 2nd', 'then'], tone, arrows },
        })
        if (n + m !== train.length) { yield draw('length', `The tracks have ${n} + ${m} = ${n + m} wagons, the train has ${train.length}. Return false.`, {}, 0); return false }
        yield draw('begin', `Before the first wagon, 0 wagons came from the first track. Below it stand the two front wagons, as they would be then.`, { k: 0 }, 0, set, null, { pair: [[0, 0]] })
        for (let k = 0; k < train.length; k++) {
          const c = train[k], next = new Set(), told = [], arrows = [], good = [], bad = []
          for (const i of [...set].sort((a, b) => a - b)) {
            const a = first[i] === c, b = second[k - i] === c
            if (a) { next.add(i + 1); arrows.push([[1, i], [3, i + 1]]); good.push([1, i]) }
            if (b) { next.add(i); arrows.push([[2, i], [3, i]]); good.push([2, i]) }
            if (!a && !b) bad.push([0, i])
            const fits = a && b ? `both tracks have it next, so ${i + 1} or still ${i}.` : a ? `the first track has it next, so now ${i + 1}.` : b ? `the second track has it next, so still ${i}.` : 'neither track has it next, so this is out.'
            told.push(set.size === 1 ? `${i} came from the first track so far. ${fits[0].toUpperCase()}${fits.slice(1)}` : `With ${i}: ${fits}`)
          }
          yield draw(next.size ? [...(good.some(([row]) => row === 1) ? ['first'] : []), ...(good.some(([row]) => row === 2) ? ['second'] : [])] : 'none', `Wagon ${k + 1} is ${c}. ${told.length < 4 ? told.join(' ') : `${told.length} splits look at both tracks, and ${next.size} ${next.size === 1 ? 'is' : 'are'} possible now.`}${next.size ? '' : ' No split is left, so return false.'}`, { k }, k, set, next, { good: [...good, ...[...next].map((i) => [3, i])], bad }, arrows)
          if (!next.size) return false
          set = next
        }
        const yes = set.has(n)
        yield draw('end', `The whole train is explained with ${n} ${n === 1 ? 'wagon' : 'wagons'} from the first track${m ? ` and ${m} from the second` : ''}. Return ${yes}.`, {}, train.length, set, null, { good: [[0, n]] }, [], { gone: [], good: upTo(train.length) })
        return yes
      },
      code: {
        python: `
def could_be_joined(first, second, train):
    n, m = len(first), len(second)
    if n + m != len(train):
        return False                                 #@ length
    possible = {0}                                   #@ begin
    for k, wagon in enumerate(train):
        before, possible = possible, set()
        for i in before:
            if i < n and first[i] == wagon:
                possible.add(i + 1)                  #@ first
            if k - i < m and second[k - i] == wagon:
                possible.add(i)                      #@ second
        if not possible:
            return False                             #@ none
    return n in possible                             #@ end
`,
        js: `
function couldBeJoined(first, second, train) {
  const n = first.length, m = second.length;
  if (n + m !== train.length) return false;          //@ length
  let possible = new Set([0]);                       //@ begin
  for (let k = 0; k < train.length; k++) {
    const wagon = train[k], before = possible;
    possible = new Set();
    for (const i of before) {
      if (first[i] === wagon) possible.add(i + 1);   //@ first
      if (second[k - i] === wagon) possible.add(i);  //@ second
    }
    if (possible.size === 0) return false;           //@ none
  }
  return possible.has(n);                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean couldBeJoined(String first, String second, String train) {
    int n = first.length(), m = second.length();
    if (n + m != train.length()) return false;       //@ length
    Set<Integer> possible = new HashSet<>(List.of(0));   //@ begin
    for (int k = 0; k < train.length(); k++) {
      char wagon = train.charAt(k);
      Set<Integer> next = new HashSet<>();
      for (int i : possible) {
        if (i < n && first.charAt(i) == wagon) next.add(i + 1);        //@ first
        if (k - i < m && second.charAt(k - i) == wagon) next.add(i);   //@ second
      }
      if (next.isEmpty()) return false;              //@ none
      possible = next;
    }
    return possible.contains(n);                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

bool couldBeJoined(const string& first, const string& second, const string& train) {
  int n = first.size(), m = second.size();
  if (n + m != (int) train.size()) return false;     //@ length
  unordered_set<int> possible = {0};                 //@ begin
  for (int k = 0; k < n + m; k++) {
    char wagon = train[k];
    unordered_set<int> next;
    for (int i : possible) {
      if (i < n && first[i] == wagon) next.insert(i + 1);        //@ first
      if (k - i < m && second[k - i] == wagon) next.insert(i);   //@ second
    }
    if (next.empty()) return false;                  //@ none
    possible = next;
  }
  return possible.count(n) > 0;                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the first track when both have the letter',
      js: `
function couldBeJoined(first, second, train) {
  let i = 0, j = 0;
  for (const wagon of train) {
    if (first[i] === wagon) i++;
    else if (second[j] === wagon) j++;
    else return false;
  }
  return i === first.length && j === second.length;
}
`,
    },
    {
      name: 'Only compares which letters there are',
      js: `
function couldBeJoined(first, second, train) {
  return [...first + second].sort().join('') === [...train].sort().join('');
}
`,
    },
    {
      name: 'Looks for each word on its own, and lets both use the same wagon',
      js: `
function couldBeJoined(first, second, train) {
  const hidden = (word) => { let i = 0; for (const c of train) if (word[i] === c) i++; return i === word.length; };
  return first.length + second.length === train.length && hidden(first) && hidden(second);
}
`,
    },
    {
      name: 'Does not notice wagons that are left over at the end',
      js: `
function couldBeJoined(first, second, train) {
  let possible = new Set([0]);
  for (let k = 0; k < first.length + second.length; k++) {
    const next = new Set();
    for (const i of possible) {
      if (first[i] === train[k] && i < first.length) next.add(i + 1);
      if (second[k - i] === train[k] && k - i < second.length) next.add(i);
    }
    possible = next;
  }
  return possible.has(first.length);
}
`,
      why: 'It is only wrong when the train is too long but begins in the right way, and random trains have the right length.',
    },
  ],
  mistakes: [
    { title: 'Deciding too early', text: 'If both tracks have the letter in front, it is not known yet which one gave it. Whoever always takes the first track is stuck a few wagons later, although the second one would have led to the end.', wrong: 'Always takes the first track when both have the letter', shows: { first: 'ab', second: 'ac', train: 'acab' } },
    { title: 'Counting letters', text: 'The right letters are necessary, but not enough. On each track the order is fixed, and a train that turns it round cannot come about.', wrong: 'Only compares which letters there are', shows: { first: 'ab', second: '', train: 'ba' } },
    { title: 'Searching for the two words one by one', text: 'Both may be hidden in the train and still share a wagon. Each wagon belongs to one track only, so the two words have to be followed at the same time.', wrong: 'Looks for each word on its own, and lets both use the same wagon', shows: { first: 'xy', second: 'xz', train: 'xzyx' } },
    { title: 'Not comparing the lengths', text: 'If the train is longer than both tracks together, the table ends before the train does, and the wagons behind are never looked at. One comparison at the beginning is enough.', wrong: 'Does not notice wagons that are left over at the end', shows: { first: 'on', second: 'up', train: 'onups' } },
  ],
  questions: [
    { q: 'Why are two numbers enough, and not three?', a: 'You might think that the place in the train is a third number. But every wagon of the train came from one of the tracks, so its place is always `i + j`. Whoever knows two of them knows the third.' },
    { q: 'How do I find out which wagon came from which track?', a: 'Walk back through the table from the last cell, always to a neighbour that says yes and has the right letter. A step up means the first track, a step to the left the second. There can be several such ways.' },
    { q: 'In how many ways can the train have come about?', a: 'Write numbers and not yes or no into the cells, and add the two neighbours where the letters fit. The first cell is 1. For words with many equal letters the number gets very large.' },
    { q: 'What does this have to do with common subsequences?', a: 'Both use a table for the beginnings of two words. There the letters of the two words are compared with each other, here each of them with the train. If the first word is taken out of the train, the second one has to be left, but it can be taken out in many ways.' },
    { q: 'Does it work with three tracks?', a: 'Yes, with one more number for each further track: three tracks need a table with three directions. The time then grows with the product of all three lengths.' },
  ],
  related: ['longest-common-subsequence', 'how-often-is-a-word-hidden', 'ways-through-a-grid'],
}
