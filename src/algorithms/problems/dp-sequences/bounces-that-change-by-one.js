const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const bounces = (n) => `${n} ${n === 1 ? 'bounce' : 'bounces'}`
const FAR = 2147483647

export default {
  rank: 19020,
  title: 'Bounces that change by one',
  also: ['frog jump over stones', 'reach the last stone with jumps k-1, k, k+1', 'fewest jumps with changing length'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'dp-sequences': 'climbing-stairs' },
  tags: ['dynamic programming', 'hash map', 'recursion'],
  topics: [],
  about: 'An acrobat bounces from drum to drum, each time as far as before, one metre more or one less. How few bounces lead to the last drum?',

  task: [
    'Drums stand in one line across the stage, and an acrobat crosses it by bouncing from drum to drum, always forward. `drums` has the place of each drum in metres, from left to right. She stands on the first one.',
    'Her first bounce is exactly 1 metre long. Every later one is as long as the bounce before it, 1 metre longer or 1 metre shorter, and at least 1 metre. Each bounce has to end on a drum. She may fly over drums.',
    'Return the smallest number of bounces that take her to the last drum, or `-1` if she can’t get there.',
  ],
  call: {
    name: 'fewestBounces',
    takes: { drums: { type: 'int[]', label: 'Places of the drums', min: 0, max: FAR, least: 2, upTo: 2000, most: 9, order: 'rising' } },
    gives: 'int',
    valid: ({ drums }) => (drums.every((d, i) => !i || d > drums[i - 1]) ? undefined : 'Each drum has to stand further right than the one before.'),
  },
  examples: [
    { in: { drums: [2, 3, 5, 6, 8, 9, 10, 12, 14] }, out: 6, why: 'She lands on 3, 5, 8, 10, 12 and 14. The bounces are 1, 2, 3, 2, 2 and 2 long. With 4 instead of the first 2 after the 3 she would reach 12 at once, but from there no bounce of 3, 4 or 5 ends on a drum.' },
    { in: { drums: [0, 1, 2, 5, 7] }, out: -1, why: 'She gets to 1 and 2. From there she would need a bounce of 3, and the longest one she can do is 2.' },
    { in: { drums: [4, 6] }, out: -1, why: 'The first bounce is 1 long, and at 5 there is no drum.' },
  ],
  limits: [
    { is: '2 to 2,000 drums', so: 'With up to three choices for each bounce the ways can’t be tried one by one. All pairs of drums are 2 million, and that is fine.' },
    { is: 'Places from 0 to 2,147,483,647', so: 'A list with an entry for each metre is out of the question. Look the places up in a hash map.' },
  ],
  hints: [
    'She stands on a drum. Is that enough to know where she can go next? What else matters?',
    'The length of the last bounce matters too. How many lengths can there be at drum number i? Each bounce passes at least one drum, and the length grows by 1 at most.',
    'Keep a small table for each drum: length of the last bounce, and the fewest bounces that end here with this length. Go from left to right and pass each entry on to up to three drums.',
  ],
  asks: {
    views: { drums: { type: 'row', label: 'places of the drums', index: false }, lengths: { type: 'row', label: 'length of each bounce', index: false } },
    *steps({ drums }) {
      const draw = (say, way, lengths, bad = []) => ({ say, drums: { cells: drums, tone: { good: way.filter((i) => !bad.includes(i)), bad } }, lengths: { cells: lengths } })
      yield draw('Nine drums. She stands on the first one, at 2 metres, and wants to get to the one at 14.', [0], [''])
      yield draw('The first bounce is 1 long and takes her to 3. The next one may be 1 or 2 long. At 4 there is no drum, so it is 2.', [0, 1, 2], [1, 2])
      yield draw('Always as far as possible: 1, 2, 3, 4. Now she stands at 12 and needs 3, 4 or 5. The last drum is only 2 away.', [0, 1, 2, 4, 7], [1, 2, 3, 4], [7])
      yield draw('With 2 after the 3 it works. Six bounces, and no way has fewer. Return 6.', [0, 1, 2, 4, 6, 7, 8], [1, 2, 3, 2, 2, 2])
    },
  },
  hidden: [
    { name: 'One bounce', in: { drums: [7, 8] }, breaks: 'Code that expects a drum between the first and the last. One bounce of 1 is enough.' },
    { name: 'First bounce too long', in: { drums: [0, 2, 4, 6] }, breaks: 'A first bounce of any length. Here it would have to be 2, and only 1 is allowed.', catches: ['First bounce of any length'] },
    { name: 'The way slows down', in: { drums: [0, 1, 3, 6, 8] }, breaks: 'Bounces that only stay the same or grow. After 1, 2 and 3 a shorter one of 2 has to follow.', catches: ['Never gets shorter', 'First bounce of any length'] },
    { name: 'The same length twice', in: { drums: [0, 1, 2] }, breaks: 'A length that has to change each time. The same length again is allowed, and here two bounces of 1 are the only way.', catches: ['Changes the length each time'] },
    { name: 'Two ways to one drum', in: { drums: [0, 1, 2, 4, 5, 7, 8] }, breaks: 'Ticking off a drum after the first visit. Drum 4 and drum 5 can be reached with different lengths, and it is the later one that leads on.', catches: ['Remembers only the drum'] },
    { name: 'Two lengths at the same drum', in: { drums: [0, 1, 3, 4, 6, 7] }, breaks: 'Keeping one length for each drum. The one that came first leads past the end.', catches: ['Remembers only the drum'] },
    { name: 'A step back would help', in: { drums: [0, 1, 2, 5, 7, 10] }, breaks: 'Bouncing backwards to get a run-up. She only moves forward, so 5 is too far from 2.', catches: ['Bounces backwards as well'] },
    { name: 'As far as possible fails', in: { drums: [0, 1, 3, 6, 7, 8, 10, 11] }, breaks: 'Taking the longest bounce each time. It ends at 10 with a length of 4, and the last drum is 1 further.', catches: ['Takes the longest bounce'] },
    { name: 'Longer each time', size: 2000, make: (r, n) => ({ drums: range(0, n).map((i) => (i * (i + 1)) / 2) }), want: ({ drums }) => drums.length - 1, breaks: 'A list of lengths that is too short: at the last of 2,000 drums the bounce is 1,999 long. And calls that wait for each other 2,000 deep.', catches: ['every-way: python'] },
    { name: 'A drum at each metre', size: 2000, make: (r, n) => ({ drums: range(0, n) }), breaks: 'Trying the ways one by one. With a drum everywhere each bounce has three choices.', catches: ['every-way', 'Changes the length each time'] },
    { name: 'The last one is out of reach', size: 2000, make: (r, n) => ({ drums: [...range(0, n - 1), FAR] }), want: () => -1, breaks: 'Stopping only when the last drum is found. Here nobody gets there, so every way is tried to its end. And it stands at the largest place there is.', catches: ['every-way'] },
    { name: 'Gaps by chance', size: 2000, make: 'random', breaks: 'Mistakes that only show when some ways end in front of a gap and others get through.', catches: ['every-way'] },
  ],
  random: (r, n = null) => {
    const drums = [n ? 0 : r.int(0, 3)], size = n ?? r.int(2, 9)
    while (drums.length < size) drums.push(drums.at(-1) + (drums.length === 1 && r.int(0, 9) ? 1 : n ? (r.int(0, 9) ? 1 : 2) : r.int(1, 3)))
    return { drums }
  },
  worst: (n) => ({ drums: range(0, n) }),

  approaches: [
    {
      id: 'every-way',
      name: 'Try every way',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Up to three choices for each bounce. With 2,000 drums at every metre there are more ways than anybody can write down.',
      idea: [
        'Stand on a drum and remember how long the last bounce was. Try the next one with one metre less, the same and one metre more. If there is a drum at that place, go on from there in the same way.',
        'To find out whether a drum stands at a place, put all places into a hash map first.',
      ],
      right: 'The rule leaves three lengths for each bounce, and all of them are tried. So every allowed way from here to the last drum is looked at, and the smallest count is kept. A way ends by itself, since each bounce leads further to the right.',
      use: 'Only for about 30 drums, and as the first step towards the table.',
      views: { drums: { type: 'row', label: 'places of the drums', index: false }, lengths: { type: 'row', label: 'length of each bounce', index: false } },
      *steps({ drums }) {
        const n = drums.length, at = new Map(drums.map((d, i) => [d, i]))
        const draw = (mark, say, vars, way = [0], tone = 'pair') => ({ at: mark, say, vars, drums: { cells: drums, tone: { [tone]: way } }, lengths: { cells: way.length > 1 ? way.slice(1).map((j, i) => drums[j] - drums[way[i]]) : [''] } })
        yield draw('try', 'Before the first bounce the length counts as 0. Then only 1 is allowed next, and that is the rule for the start.', {})
        let best = Infinity, kept = [0], dead = 0, tried = 0
        const shown = []
        const go = (i, k, way) => {
          if (i === n - 1) { tried++; if (way.length - 1 < best) { best = way.length - 1; kept = way; shown.push(['good', way, best]) } return best }
          let any = false
          for (const next of [k - 1, k, k + 1]) { const j = next > 0 ? at.get(drums[i] + next) : undefined; if (j !== undefined) { any = true; go(j, next, [...way, j]) } }
          if (!any) { dead++; if (dead <= 2) shown.push(['bad', way]) }
        }
        go(0, 0, [0])
        let ends = 0
        for (const [kind, way, count] of shown) {
          const k = way.length > 1 ? drums[way.at(-1)] - drums[way.at(-2)] : 0
          if (kind === 'good') yield draw('there', `The last drum after ${bounces(count)}. Go on and look for a way with fewer.`, {}, way, 'good')
          else yield draw('try', `${ends++ ? 'Another' : 'A'} dead end at ${drums[way.at(-1)]}. The last bounce was ${k}, and ${k > 1 ? `${k - 1}, ${k} and ${k + 1}` : k ? '1 and 2' : '1'} more metres lead to no drum.`, {}, way, 'bad')
        }
        yield draw('end', best === Infinity ? `All ways are tried, and ${dead === 1 ? 'the only one ends' : `all ${dead} end`} somewhere before the last drum. Return -1.` : `${tried === 1 ? 'One way gets' : `${tried} ways get`} there, ${dead === 1 ? 'one ends' : `${dead} end`} before. The shortest has ${bounces(best)}.`, {}, kept, 'good')
        return best === Infinity ? -1 : best
      },
      code: {
        python: `
def fewest_bounces(drums):
    places = set(drums)
    last = drums[-1]

    def rest(place, length):
        if place == last:
            return 0                                   #@ there
        best = float('inf')
        for next_length in (length - 1, length, length + 1):
            if next_length > 0 and place + next_length in places:  #@ try
                best = min(best, 1 + rest(place + next_length, next_length))
        return best

    best = rest(drums[0], 0)                           #@ end
    return best if best < float('inf') else -1         #@ end
`,
        js: `
function fewestBounces(drums) {
  const places = new Set(drums);
  const last = drums[drums.length - 1];

  function rest(place, length) {
    if (place === last) return 0;                      //@ there
    let best = Infinity;
    for (let next = length - 1; next <= length + 1; next++) {
      if (next > 0 && places.has(place + next)) {      //@ try
        best = Math.min(best, 1 + rest(place + next, next));
      }
    }
    return best;
  }

  const best = rest(drums[0], 0);                      //@ end
  return best < Infinity ? best : -1;                  //@ end
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class Solution {
  static final int NEVER = 1_000_000;

  static int fewestBounces(int[] drums) {
    Set<Integer> places = new HashSet<>();
    for (int drum : drums) places.add(drum);
    int best = rest(places, drums[drums.length - 1], drums[0], 0);  //@ end
    return best < NEVER ? best : -1;                   //@ end
  }

  static int rest(Set<Integer> places, int last, int place, int length) {
    if (place == last) return 0;                       //@ there
    int best = NEVER;
    for (int next = length - 1; next <= length + 1; next++) {
      if (next > 0 && places.contains(place + next)) {  //@ try
        best = Math.min(best, 1 + rest(places, last, place + next, next));
      }
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

const int NEVER = 1000000;

int rest(const unordered_set<int>& places, int last, int place, int length) {
  if (place == last) return 0;                         //@ there
  int best = NEVER;
  for (int next = length - 1; next <= length + 1; next++) {
    if (next > 0 && places.count(place + next)) {      //@ try
      best = min(best, 1 + rest(places, last, place + next, next));
    }
  }
  return best;
}

int fewestBounces(vector<int> drums) {
  unordered_set<int> places(drums.begin(), drums.end());
  int best = rest(places, drums.back(), drums[0], 0);  //@ end
  return best < NEVER ? best : -1;                     //@ end
}
`,
      },
    },
    {
      id: 'pairs-of-drums',
      name: 'Look at each pair of drums',
      time: 'O(n²)', space: 'O(n²)',
      cost: '2,000 drums make 2 million pairs. The table has a row for each drum and a column for each length, so 4 million numbers.',
      idea: [
        'The future depends on two things, the drum and the length of the last bounce. So ask for each pair of them: how few bounces end on this drum with this length?',
        'The last bounce came from some earlier drum, and the gap between the two is its length. So go through all pairs of drums. To bounce over a gap of 5, the bounce before it must have been 4, 5 or 6 long. Take the smallest of these three entries in the row of the earlier drum, and add 1.',
        'At the start stands a 0 for the length 0. So the first bounce can only be 1 long.',
      ],
      right: 'A bounce that ends on a drum with a given length has exactly one drum it can come from. The one before it had one of three lengths, and the row of that drum is finished, because it stands further left. Each bounce makes the length grow by 1 at most and passes at least one drum. So the length at drum number i, counted from 0, is never larger than i, and n columns are enough.',
      use: 'When you want to do without a hash map. The time does not depend on how the drums stand.',
      views: { table: { type: 'grid', label: 'fewest bounces, the last one from row to column' } },
      *steps({ drums }) {
        const n = drums.length, best = drums.map(() => new Map()), rows = range(0, n - 1).map(() => Array(n - 1).fill(''))
        best[0].set(0, 0)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, table: { rows, top: drums.slice(1), left: drums.slice(0, -1), tone } })
        yield draw('start', `From where to where can a bounce go? One row for each drum it may come from, one column for each it may end on.`, {})
        for (let to = 1; to < n; to++) {
          const now = [], bad = [], told = []
          for (let from = to - 1; from >= 0; from--) {
            const gap = drums[to] - drums[from]
            if (gap > from + 1) break
            const before = Math.min(...[gap - 1, gap, gap + 1].map((k) => best[from].get(k) ?? Infinity))
            if (before === Infinity) { bad.push([from, to - 1]); continue }
            best[to].set(gap, before + 1); rows[from][to - 1] = before + 1
            now.push([from, to - 1]); told.push(`from ${drums[from]} with ${gap} it is bounce ${before + 1}`)
          }
          const no = bad.length ? ` From ${bad.map(([f]) => drums[f]).join(', ')} the length does not fit.` : ''
          yield draw(now.length ? 'bounce' : 'start', `${now.length ? `To ${drums[to]}: ${told.join(', ')}.` : `No bounce ends at ${drums[to]}.`}${no}`, {}, { now, bad })
        }
        const ends = [...best[n - 1].values()], answer = ends.length ? Math.min(...ends) : -1
        yield draw('end', answer < 0 ? 'The last column is empty. Return -1.' : `The smallest number in the last column is ${answer}. Return it.`, {}, answer < 0 ? {} : { good: [[rows.findIndex((row) => row[n - 2] === answer), n - 2]] })
        return answer
      },
      code: {
        python: `
def fewest_bounces(drums):
    n, never = len(drums), float('inf')
    best = [[never] * (n + 2) for _ in drums]  # [drum][length of the last bounce]
    best[0][0] = 0                                     #@ start
    for to in range(1, n):
        for start in range(to - 1, -1, -1):
            gap = drums[to] - drums[start]
            if gap > start + 1:
                break
            a, b, c = best[start][gap - 1:gap + 2]
            best[to][gap] = 1 + min(a, b, c)           #@ bounce
    answer = min(best[n - 1])                          #@ end
    return answer if answer < never else -1            #@ end
`,
        js: `
function fewestBounces(drums) {
  const n = drums.length, never = 1e6;
  // best[drum][length of the last bounce]
  const best = drums.map(() => new Int32Array(n + 2).fill(never));
  best[0][0] = 0;                                      //@ start
  for (let to = 1; to < n; to++) {
    for (let from = to - 1; from >= 0; from--) {
      const gap = drums[to] - drums[from];
      if (gap > from + 1) break;
      const row = best[from];
      best[to][gap] = 1 + Math.min(row[gap - 1], row[gap], row[gap + 1]);  //@ bounce
    }
  }
  const answer = Math.min(...best[n - 1]);             //@ end
  return answer < never ? answer : -1;                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestBounces(int[] drums) {
    int n = drums.length, never = 1_000_000;
    int[][] best = new int[n][n + 2];   // [drum][length of the last bounce]
    for (int[] row : best) Arrays.fill(row, never);
    best[0][0] = 0;                                    //@ start
    for (int to = 1; to < n; to++) {
      for (int from = to - 1; from >= 0; from--) {
        int gap = drums[to] - drums[from];
        if (gap > from + 1) break;
        int[] row = best[from];
        best[to][gap] = 1 + Math.min(row[gap], Math.min(row[gap - 1], row[gap + 1]));  //@ bounce
      }
    }
    int answer = Arrays.stream(best[n - 1]).min().getAsInt();  //@ end
    return answer < never ? answer : -1;               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestBounces(vector<int> drums) {
  int n = drums.size(), never = 1000000;
  // best[drum][length of the last bounce]
  vector<vector<int>> best(n, vector<int>(n + 2, never));
  best[0][0] = 0;                                      //@ start
  for (int to = 1; to < n; to++) {
    for (int from = to - 1; from >= 0; from--) {
      int gap = drums[to] - drums[from];
      if (gap > from + 1) break;
      const vector<int>& row = best[from];
      best[to][gap] = 1 + min({row[gap - 1], row[gap], row[gap + 1]});  //@ bounce
    }
  }
  int answer = *min_element(best[n - 1].begin(), best[n - 1].end());  //@ end
  return answer < never ? answer : -1;                 //@ end
}
`,
      },
    },
    {
      id: 'pass-it-on',
      name: 'Pass the lengths on from drum to drum',
      time: 'O(n + p)', space: 'O(n + p)', growth: false,
      cost: 'p stands for the pairs of drum and length that really happen. There are at most n²/2 of them, and mostly far fewer: with 2,000 drums at every metre no drum has more than 62 lengths.',
      idea: [
        'Most entries of the table stay empty. So turn it around: each drum gets a small map of its own, from the length of the last bounce to the fewest bounces so far.',
        'Go from left to right. For each entry of a drum try the three next lengths, and look up whether a drum stands there. If so, write the new length into its map with one bounce more, unless there is a smaller number already.',
        'A drum that nobody reached has an empty map and costs nothing.',
      ],
      right: 'All bounces go to the right. When it is a drum’s turn, all the drums that could send something to it are done, so its map is final. By the same argument as for the table, each way that is allowed is passed on step by step, and for every pair of drum and length the smallest count is kept. Ways with the same drum and the same length can go on in the same manner, so nothing is lost.',
      use: 'The usual choice. If the drums stand so wide apart that hardly any bounce is possible, it is done after one look at each drum.',
      views: { drums: { type: 'grid', label: 'fewest bounces by drum and last length' } },
      *steps({ drums }) {
        const n = drums.length, at = new Map(drums.map((d, i) => [d, i])), best = drums.map(() => new Map())
        best[0].set(0, 0)
        const test = drums.map(() => new Map()); test[0].set(0, 0)
        let longest = 1
        drums.forEach((d, i) => { for (const k of test[i].keys()) for (const next of [k - 1, k, k + 1]) { const j = next > 0 ? at.get(d + next) : undefined; if (j !== undefined) { test[j].set(next, 1); longest = Math.max(longest, next) } } })
        const draw = (mark, say, vars, tone = {}, arrows = []) => ({ at: mark, say, vars, drums: { rows: range(0, longest + 1).map((k) => best.map((m) => m.get(k) ?? '')), top: drums, left: range(0, longest + 1), tone, arrows } })
        yield draw('start', 'One column for each drum, one row for each length of the last bounce. Before the first bounce the length is 0.', {}, { now: [[0, 0]] })
        for (let i = 0; i < n - 1; i++) {
          if (!best[i].size) { yield draw('turn', `Nobody gets to ${drums[i]}. Its map is empty, so there is nothing to pass on.`, {}, {}); continue }
          const now = [], good = [], arrows = [], told = []
          for (const [k, count] of best[i]) {
            now.push([k, i])
            const ends = []
            for (const next of [k - 1, k, k + 1]) {
              const j = next > 0 ? at.get(drums[i] + next) : undefined
              if (j === undefined) continue
              ends.push(`${next} to ${drums[j]}`)
              if (count + 1 < (best[j].get(next) ?? Infinity)) best[j].set(next, count + 1)
              good.push([next, j]); arrows.push([[k, i], [next, j]])
            }
            told.push(`${k ? `After ${k}` : 'First'}: ${ends.join(', ') || 'no drum fits'}.`)
          }
          yield draw(good.length ? ['turn', 'pass'] : 'turn', `From ${drums[i]}. ${told.join(' ')}`, {}, { now, good }, arrows)
        }
        const ends = [...best[n - 1].values()], answer = ends.length ? Math.min(...ends) : -1
        const row = [...best[n - 1].entries()].find(([, c]) => c === answer)?.[0]
        yield draw('end', answer < 0 ? 'The map of the last drum is empty. Return -1.' : `The last drum has ${ends.length === 1 ? `one number, ${answer}` : `the numbers ${ends.join(' and ')}`}. Return ${answer}.`, {}, answer < 0 ? {} : { good: [[row, n - 1]] })
        return answer
      },
      code: {
        python: `
def fewest_bounces(drums):
    best = {drum: {} for drum in drums}  # drum: {last length: fewest bounces}
    best[drums[0]][0] = 0                              #@ start
    for drum in drums:
        for length, count in best[drum].items():       #@ turn
            for next_length in (length - 1, length, length + 1):
                there = best.get(drum + next_length) if next_length > 0 else None
                if there is not None:
                    there[next_length] = min(count + 1, there.get(next_length, count + 1))  #@ pass
    return min(best[drums[-1]].values(), default=-1)   #@ end
`,
        js: `
function fewestBounces(drums) {
  const best = new Map();   // drum -> map of last length -> fewest bounces
  for (const drum of drums) best.set(drum, new Map());
  best.get(drums[0]).set(0, 0);                        //@ start
  for (const drum of drums) {
    for (const [length, count] of best.get(drum)) {    //@ turn
      for (let next = Math.max(1, length - 1); next <= length + 1; next++) {
        const there = best.get(drum + next);
        if (there) there.set(next, Math.min(count + 1, there.get(next) ?? Infinity));  //@ pass
      }
    }
  }
  const last = [...best.get(drums[drums.length - 1]).values()];  //@ end
  return last.length ? Math.min(...last) : -1;         //@ end
}
`,
        java: `
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int fewestBounces(int[] drums) {
    Map<Integer, Map<Integer, Integer>> best = new HashMap<>();
    for (int drum : drums) best.put(drum, new HashMap<>());
    best.get(drums[0]).put(0, 0);                      //@ start
    for (int drum : drums) {
      for (Map.Entry<Integer, Integer> e : best.get(drum).entrySet()) {  //@ turn
        int length = e.getKey(), count = e.getValue();
        for (int next = Math.max(1, length - 1); next <= length + 1; next++) {
          Map<Integer, Integer> there = best.get(drum + next);
          if (there != null) there.merge(next, count + 1, Math::min);  //@ pass
        }
      }
    }
    Map<Integer, Integer> last = best.get(drums[drums.length - 1]);  //@ end
    return last.isEmpty() ? -1 : Collections.min(last.values());  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestBounces(vector<int> drums) {
  unordered_map<long long, unordered_map<int, int>> best;  // drum, last length
  for (int drum : drums) best[drum];
  best[drums[0]][0] = 0;                               //@ start
  for (int drum : drums) {
    for (auto& [length, count] : best[drum]) {         //@ turn
      for (int next = max(1, length - 1); next <= length + 1; next++) {
        auto there = best.find((long long)drum + next);
        if (there == best.end()) continue;
        auto [entry, isNew] = there->second.try_emplace(next, count + 1);  //@ pass
        if (!isNew) entry->second = min(entry->second, count + 1);
      }
    }
  }
  int answer = INT_MAX;                                //@ end
  for (auto& [length, count] : best[drums.back()]) answer = min(answer, count);  //@ end
  return answer < INT_MAX ? answer : -1;               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Remembers only the drum',
      js: `
function fewestBounces(drums) {
  const places = new Set(drums), seen = new Set([drums[0]]);
  let wave = [[drums[0], 0]], count = 0;
  while (wave.length) {
    const nextWave = [];
    for (const [place, length] of wave) {
      if (place === drums[drums.length - 1]) return count;
      for (let next = Math.max(1, length - 1); next <= length + 1; next++) {
        if (places.has(place + next) && !seen.has(place + next)) {
          seen.add(place + next);
          nextWave.push([place + next, next]);
        }
      }
    }
    wave = nextWave;
    count++;
  }
  return -1;
}
`,
    },
    {
      name: 'Takes the longest bounce',
      js: `
function fewestBounces(drums) {
  const places = new Set(drums), last = drums[drums.length - 1];
  let place = drums[0], length = 0, count = 0;
  while (place !== last) {
    const next = [length + 1, length, length - 1].find((k) => k > 0 && places.has(place + k));
    if (!next) return -1;
    place += next;
    length = next;
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'First bounce of any length',
      js: `
function fewestBounces(drums) {
  const best = new Map();
  drums.forEach((drum, i) => best.set(drum, new Map(i ? [[drum - drums[0], 1]] : [])));
  for (const drum of drums) {
    for (const [length, count] of best.get(drum)) {
      for (let next = Math.max(1, length - 1); next <= length + 1; next++) {
        const there = best.get(drum + next);
        if (there) there.set(next, Math.min(count + 1, there.get(next) ?? Infinity));
      }
    }
  }
  const last = [...best.get(drums[drums.length - 1]).values()];
  return last.length ? Math.min(...last) : -1;
}
`,
    },
    {
      name: 'Never gets shorter',
      js: `
function fewestBounces(drums) {
  const best = new Map();
  for (const drum of drums) best.set(drum, new Map());
  best.get(drums[0]).set(0, 0);
  for (const drum of drums) {
    for (const [length, count] of best.get(drum)) {
      for (let next = Math.max(1, length); next <= length + 1; next++) {
        const there = best.get(drum + next);
        if (there) there.set(next, Math.min(count + 1, there.get(next) ?? Infinity));
      }
    }
  }
  const last = [...best.get(drums[drums.length - 1]).values()];
  return last.length ? Math.min(...last) : -1;
}
`,
    },
    {
      name: 'Changes the length each time',
      js: `
function fewestBounces(drums) {
  const best = new Map();
  for (const drum of drums) best.set(drum, new Map());
  best.get(drums[0]).set(0, 0);
  for (const drum of drums) {
    for (const [length, count] of best.get(drum)) {
      for (const next of [length - 1, length + 1]) {
        const there = next > 0 && best.get(drum + next);
        if (there) there.set(next, Math.min(count + 1, there.get(next) ?? Infinity));
      }
    }
  }
  const last = [...best.get(drums[drums.length - 1]).values()];
  return last.length ? Math.min(...last) : -1;
}
`,
    },
    {
      name: 'Bounces backwards as well',
      js: `
function fewestBounces(drums) {
  const places = new Set(drums), seen = new Set([drums[0] + ' 0']);
  let wave = [[drums[0], 0]], count = 0;
  while (wave.length) {
    const nextWave = [];
    for (const [place, length] of wave) {
      if (place === drums[drums.length - 1]) return count;
      for (let next = Math.max(1, length - 1); next <= length + 1; next++) {
        for (const to of [place + next, place - next]) {
          if (!places.has(to) || seen.has(to + ' ' + next)) continue;
          seen.add(to + ' ' + next);
          nextWave.push([to, next]);
        }
      }
    }
    wave = nextWave;
    count++;
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ticking off a drum after one visit', text: 'The drum alone does not say where she can go next. Two visits with different lengths are two different situations, so remember the pair of both.', wrong: 'Remembers only the drum', shows: { drums: [0, 1, 3, 4, 6, 7] } },
    { title: 'Always as far as possible', text: 'A long bounce gets her ahead, but it also decides how long the next one has to be at least. She can’t slow down by more than 1 metre each time.', wrong: 'Takes the longest bounce', shows: { drums: [0, 1, 3, 6, 7, 8, 10, 11] } },
    { title: 'Forgetting the rule for the first bounce', text: 'The first bounce is exactly 1 long. A start with the length 0 takes care of that by itself: from 0 only 1 is left.', wrong: 'First bounce of any length', shows: { drums: [0, 2, 4, 6] } },
    { title: 'Making a list for each metre', text: 'The places go up to 2 billion. A list with that many entries does not fit into the memory, although only 2,000 of them would be used.' },
  ],
  questions: [
    { q: 'Why can’t the length be larger than the number of the drum?', a: 'It starts with 1 and grows by 1 at most with each bounce. After i bounces it is at most i, and each bounce needs a new drum. So at the drum with i drums before it the length is i or less.' },
    { q: 'Could I search in waves instead?', a: 'Yes. Take all pairs of drum and length that can be reached with one bounce, then those with two, and so on. The first wave with the last drum in it has the answer, and you need no counts. It looks at the same pairs.' },
    { q: 'How can I tell early that it is impossible?', a: 'If the gap in front of drum number i, counted from 0, is larger than i, nobody can jump it, and you can return -1 at once. The other way round it does not work: small gaps are no promise that there is a way.' },
    { q: 'How do I get the way itself?', a: 'From the last drum and the length with the smallest count go back by this length. That is the drum before. There one of the three possible lengths has a count that is smaller by one, and so on to the start.' },
  ],
  related: ['ways-along-a-path-with-puddles', 'cheapest-way-from-terrace-to-terrace', 'longest-rising-row-with-steps-of-at-most-k', 'fewest-steps-down-to-one'],
}
