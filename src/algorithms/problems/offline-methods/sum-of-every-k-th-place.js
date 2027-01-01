const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const names = (list) => words(list.map((q) => 'ABCDEFGH'[q]))
const landings = (n, [start, width]) => range(0, n).filter((i) => i >= start && (i - start) % width === 0)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const plus = (list) => (list.length > 1 ? `${list.join(' + ')} = ${list.reduce((a, b) => a + b, 0)}` : String(list[0]))
// The questions as a table: one column for each kangaroo, in the order asked. `turns` says when it is served
function asked(hops, answer, tone = {}, turns) {
  const rows = [hops.map((h) => h[0]), hops.map((h) => h[1]), ...(turns ? [turns] : []), answer]
  const columns = (list) => list.flatMap((q) => rows.map((_, r) => [r, q]))
  return { rows, top: hops.map((_, q) => 'ABCDEFGH'[q]), left: ['start', 'width', ...(turns ? ['turn'] : []), 'sum'], tone: { gone: columns(tone.gone ?? []), pair: columns(tone.pair ?? []), now: columns(tone.now ?? []), good: (tone.good ?? []).map((q) => [rows.length - 1, q]) } }
}
const turnsOf = (order, n) => { const turns = Array(n).fill(null); order.forEach((q, i) => { turns[q] = i + 1 }); return turns }

export default {
  rank: 621,
  title: 'Sum of every k-th place',
  known: ['square root decomposition'],
  also: ['sqrt decomposition', 'sum of a[x], a[x + k], a[x + 2k]', 'queries with a step', 'precompute small steps'],
  level: 'hard',
  tags: ['offline queries', 'square root blocks', 'prefix sums'],
  topics: ['arrays'],
  about: 'Kangaroos hop along a row of numbers, some with short hops and some with long ones. What do the numbers they land on add up to?',

  task: [
    'Fields lie in a row, numbered from 0. On field `i` grow `berries[i]` berry bushes. Kangaroos come to look at them. Each one is given as `[start, width]`: it begins on field `start` and then always hops `width` fields to the right, until a hop takes it out of the row.',
    'Return for each kangaroo how many bushes grow on the fields it lands on, the first field included. What it flies over does not count. Nobody eats anything, so the numbers stay the same for all.',
    'The list `hops` with all kangaroos is known before you give the first answer. The answers belong into the order of this list.',
  ],
  call: {
    name: 'bushesOnTheWay',
    takes: {
      berries: { type: 'int[]', label: 'Bushes on each field', min: 0, max: 1000, least: 1, upTo: 50000, most: 10 },
      hops: { type: 'int[][]', label: 'Kangaroos: [start, width]', min: 0, max: 50000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ berries, hops }) {
      for (const h of hops) {
        if (h.length !== 2) return 'Kangaroos: each one needs two numbers, the start and the width.'
        if (h[0] >= berries.length) return `Kangaroos: there is no field ${h[0]}. The last one is ${berries.length - 1}.`
        if (h[1] < 1) return 'Kangaroos: a hop has a width of at least 1.'
      }
    },
  },
  examples: [
    { in: { berries: [2, 0, 3, 1, 4, 1, 5, 0, 2, 6], hops: [[1, 2], [0, 5], [4, 2], [3, 1], [2, 7]] }, out: [8, 3, 11, 19, 9], why: 'The first kangaroo lands on the fields 1, 3, 5, 7 and 9: 0 + 1 + 1 + 0 + 6 = 8. The second one lands on 0 and 5 and is out of the row with its next hop.' },
    { in: { berries: [7, 1, 1, 8], hops: [[0, 3], [1, 9], [0, 2]] }, out: [15, 1, 8], why: 'A hop can be wider than the whole row. Then only the first field counts, as for the second kangaroo.' },
  ],
  limits: [
    { is: '1 to 50,000 fields', so: 'A kangaroo that hops by 1 lands on all of them, one that hops by 1,000 on 50 at most.' },
    { is: '1 to 50,000 kangaroos', so: 'If all of them have short hops, following each one takes up to 2.5 billion landings.' },
    { is: 'Widths from 1 to 50,000', so: 'A table for every possible width would be 2.5 billion notes as well.' },
  ],
  hints: [
    'Which kangaroos make the most work, those with short hops or those with long ones? How many different widths can the expensive ones have?',
    'Two kangaroos hop by 3 and meet on some field. From there on both have the same way, so note once for each field what is still to come with hops of 3.',
    'Such a set of notes costs the same work for every width, but following a kangaroo gets cheaper the wider it hops. From which width on is following no dearer than taking notes?',
  ],
  asks: {
    views: { berries: { type: 'row', label: 'bushes on each field' }, asked: { type: 'grid', label: 'kangaroos, in the order of the list' } },
    *steps({ berries, hops }) {
      const out = [8, 3, 11, 19, 9]
      const draw = (say, tone, look, known) => ({ say, vars: {}, berries: { cells: berries, tone }, asked: asked(hops, out.map((x, q) => (known.includes(q) ? x : null)), look) })
      yield draw('Ten fields with bushes, and five kangaroos, A to E. Each has a field where it begins and a width for its hops.', {}, {}, [])
      yield draw('A begins on field 1 and hops by 2. So it lands on 1, 3, 5, 7 and 9, and the next hop takes it out of the row.', { pair: [1, 3, 5, 7, 9] }, { now: [0] }, [])
      yield draw('What it flies over does not count, not even the 5 bushes on field 6.', { pair: [1, 3, 5, 7, 9], bad: [2, 4, 6, 8] }, { now: [0] }, [])
      yield draw('So the answer for A is 0 + 1 + 1 + 0 + 6 = 8.', { pair: [1, 3, 5, 7, 9] }, { now: [0], good: [0] }, [0])
      yield draw('E hops by 7. It lands on two fields only, 2 and 9, and finds 3 + 6 = 9.', { pair: [2, 9] }, { now: [4], good: [4] }, [0, 4])
      yield draw('Asked for is the row at the bottom, from A to E. In which order you work the five sums out is up to you.', {}, { good: [0, 1, 2, 3, 4] }, [0, 1, 2, 3, 4])
    },
  },
  cases: [
    { name: 'One field', in: { berries: [4], hops: [[0, 1], [0, 3]] } },
    { name: 'All hop by one', in: { berries: [1, 2, 3, 4, 5], hops: [[0, 1], [4, 1], [2, 1]] } },
    { name: 'Everybody begins on the last field', in: { berries: [9, 9, 9, 5], hops: [[3, 1], [3, 2], [3, 4]] } },
    { name: 'Nothing grows on the first field', in: { berries: [0, 3, 0, 2], hops: [[0, 1], [0, 2], [2, 1]] } },
    { name: 'The same kangaroo twice', in: { berries: [3, 1, 4, 1, 5, 9], hops: [[1, 2], [0, 4], [1, 2]] } },
    { name: 'Lands exactly on the last field', in: { berries: [1, 0, 0, 0, 2, 0, 0, 0, 4], hops: [[0, 4], [0, 8], [0, 2], [4, 4]] } },
    { name: 'Widths around the root of the length', in: { berries: [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1000, 7, 6, 5, 3, 9], hops: [[0, 5], [0, 4], [0, 3], [1, 4], [2, 5], [1, 3]] } },
    { name: 'Wide hops asked first', in: { berries: [5, 1, 1, 1, 7, 1, 1, 1, 9], hops: [[0, 8], [0, 4], [0, 2], [0, 1]] } },
    { name: 'Hops wider than the row', in: { berries: [6, 0, 8], hops: [[0, 3], [2, 50000], [1, 4]] } },
    { name: 'Many bushes on each field', in: { berries: Array(1000).fill(1000), hops: [[0, 1], [1, 2], [999, 1], [0, 999]] } },
    { name: 'A single kangaroo', in: { berries: [4], hops: [[0, 1]] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(1, 10), wide = size === undefined ? r.pick([2, 4, 11]) : 0
    return {
      berries: r.ints(n, 0, 9),
      hops: r.list(size ?? r.int(1, 6), () => [r.int(0, n - 1), size === undefined ? r.int(1, wide) : r.chance(0.5) ? r.int(1, Math.max(1, Math.round(1.2 * Math.sqrt(n)))) : r.int(1, n)]),
    }
  },
  // Every short width is there, half of all hop by 1 from the front, and the rest just wide enough to be followed
  worst(n) {
    const border = Math.floor(Math.sqrt(n))
    return { berries: range(0, n).map((i) => (i * 7919) % 10), hops: range(0, n).map((i) => (i < border - 1 ? [i % n, i + 1] : i % 2 ? [i % Math.min(n, 7), 1] : [i % border, border])) }
  },

  approaches: [
    {
      id: 'follow-each-kangaroo',
      name: 'Follow each kangaroo',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n fields and q kangaroos. With hops of width 1 a kangaroo lands on up to n fields. With width k it is only about n / k.',
      idea: ['Take the kangaroos one after the other. Begin on the start field, add its bushes, go `width` fields on, and repeat this until the row ends.'],
      right: 'The place goes up by exactly one hop each time, so it stands on every field the kangaroo lands on, and on no other. The sum takes in each of these fields once.',
      use: 'When there are only a few questions, or when all hops are long: a kangaroo that hops by 1,000 is out of the row after 50 landings.',
      views: { berries: { type: 'row', label: 'bushes on each field' }, asked: { type: 'grid', label: 'kangaroos, in the order of the list' } },
      *steps({ berries, hops }) {
        const answer = hops.map(() => null), n = berries.length
        let all = 0
        yield { at: 'begin', say: 'Looked for: the sum of all fields a kangaroo lands on. Take one kangaroo after the other and go with it.', vars: {}, berries: { cells: berries }, asked: asked(hops, answer) }
        for (const [q, hop] of hops.entries()) {
          const on = landings(n, hop), sum = on.reduce((s, i) => s + berries[i], 0), short = on.length > 5
          all += on.length
          answer[q] = sum
          yield { at: ['hop', 'save'], say: `${names([q])} begins on ${hop[0]} and hops by ${hop[1]}. It lands ${times(on.length)}: ${short ? `the bushes add up to ${sum}` : plus(on.map((i) => berries[i]))}.`, vars: { start: hop[0], width: hop[1], sum }, berries: { cells: berries, tone: { pair: on } }, asked: asked(hops, answer, { now: [q], good: [q] }) }
        }
        const most = hops.map((h) => landings(n, h).length), top = Math.max(...most), who = most.indexOf(top)
        yield { at: 'end', say: `That was ${all === 1 ? 'one landing' : `${all} landings`} in all. ${hops.length > 1 && top > 1 ? `The most, ${top}, came from ${names([who])}, who hops by ${hops[who][1]}: short hops are the expensive ones.` : 'Every kangaroo is followed on its own.'}`, vars: {}, berries: { cells: berries }, asked: asked(hops, answer, { good: range(0, hops.length) }) }
        return answer
      },
      code: {
        python: `
def bushes_on_the_way(berries, hops):
    answer = []                                  #@ begin
    for start, width in hops:
        total = 0
        for i in range(start, len(berries), width):   #@ hop
            total += berries[i]                  #@ hop
        answer.append(total)                     #@ save
    return answer                                #@ end
`,
        js: `
function bushesOnTheWay(berries, hops) {
  const answer = [];                             //@ begin
  for (const [start, width] of hops) {
    let sum = 0;
    for (let i = start; i < berries.length; i += width) {   //@ hop
      sum += berries[i];                         //@ hop
    }
    answer.push(sum);                            //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] bushesOnTheWay(int[] berries, int[][] hops) {
    int[] answer = new int[hops.length];         //@ begin
    for (int q = 0; q < hops.length; q++) {
      int sum = 0;
      for (int i = hops[q][0]; i < berries.length; i += hops[q][1]) {   //@ hop
        sum += berries[i];                       //@ hop
      }
      answer[q] = sum;                           //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bushesOnTheWay(const vector<int>& berries, const vector<vector<int>>& hops) {
  vector<int> answer;                            //@ begin
  int n = berries.size();
  for (const vector<int>& hop : hops) {
    int sum = 0;
    for (int i = hop[0]; i < n; i += hop[1]) {   //@ hop
      sum += berries[i];                         //@ hop
    }
    answer.push_back(sum);                       //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'notes-for-each-width',
      name: 'Serve all kangaroos of one width together',
      time: 'O(n · d + q)', space: 'O(n + q)',
      growth: false, // d, the number of different widths, does not grow with n
      cost: 'd is the number of different widths. Each of them costs one walk over all n fields for the notes. After that every kangaroo of this width is a single look.',
      idea: [
        'Two kangaroos of the same width that come to the same field go on in the same way. So note for each field what is still to come from there, for one width: its own bushes plus the note one hop further. Beyond the end there is nothing.',
        'The notes are good for one width only. But all kangaroos are known, and nobody says who has to be served first. So **sort them by width**: take the notes for one width, serve everybody who hops like that, and wipe the notes for the next width. In the end each answer stands at the place of its kangaroo in the list.',
      ],
      right: 'Walk from the back to the front, and the note one hop further is finished when it is needed. If it is right, the new one is right too: the kangaroo lands here and then goes on exactly like one that begins one hop further. Near the end of the row, where the next hop leaves it, the note is the field itself.',
      use: 'When many kangaroos share a few widths. If all widths are different, each set of notes is made for a single kangaroo, and that is a waste for those who land twice.',
      views: { berries: { type: 'row', label: 'bushes on each field' }, note: { type: 'row', label: 'sum from here on, for the width in work' }, asked: { type: 'grid', label: 'kangaroos as asked, and whose turn it is' } },
      *steps({ berries, hops }) {
        const n = berries.length, answer = hops.map(() => null), widths = [...new Set(hops.map((h) => h[1]))].sort((a, b) => a - b)
        const groups = widths.map((w) => range(0, hops.length).filter((q) => hops[q][1] === w)), turns = turnsOf(groups.flat(), hops.length)
        const blank = range(0, n).map(() => null)
        yield { at: 'group', say: 'Looked for: the sum of the fields a kangaroo lands on. Those with the same width share their ways, so serve them together. The row `turn` shows the new order.', vars: {}, berries: { cells: berries }, note: { cells: blank }, asked: asked(hops, answer, {}, turns) }
        for (const [g, width] of widths.entries()) {
          const note = [...blank], group = groups[g], tell = (from, to) => { for (let i = to - 1; i >= from; i--) note[i] = berries[i] + (i + width < n ? note[i + width] : 0) }
          const draw = (at, say, tone, look, own) => ({ at, say, vars: { width }, berries: { cells: berries, tone: own ?? {} }, note: { cells: note, tone }, asked: asked(hops, answer, look, turns) })
          const edge = Math.max(0, n - width)
          tell(edge, n)
          if (!g) {
            yield draw('note', `Width ${width}, for ${names(group)}. Begin at the back: from ${edge === n - 1 ? `field ${n - 1} the next hop leaves` : `the fields ${edge} to ${n - 1} the next hop leaves`} the row, so the note is ${edge === n - 1 ? 'its' : 'their'} own bushes.`, { now: range(edge, n) }, { pair: group }, { now: range(edge, n) })
            if (edge) {
              tell(edge - 1, edge)
              yield draw('note', `Field ${edge - 1}: its own ${berries[edge - 1]}, plus the note one hop further, ${note[edge - 1 + width]}. That is ${note[edge - 1]}.`, { now: [edge - 1], pair: [edge - 1 + width] }, { pair: group }, { now: [edge - 1] })
            }
            if (edge > 1) { tell(0, edge - 1); yield draw('note', `All other fields in the same way, from the back to the front. After ${n} steps the notes for width ${width} are complete.`, { kept: range(0, n) }, { pair: group }) }
          } else {
            tell(0, edge)
            const twice = Math.max(...group.map((q) => landings(n, hops[q]).length))
            yield draw('note', `New notes for width ${width}, again ${n} steps. ${group.length === 1 ? `Only ${names(group)} needs them, and it lands ${times(twice)}.` : `${names(group)} need them.`}`, { kept: range(0, n) }, { pair: group })
          }
          for (const q of group) {
            answer[q] = note[hops[q][0]]
            const on = landings(n, hops[q]).length
            yield draw('read', `${names([q])} begins on field ${hops[q][0]}. The note there says ${answer[q]}${on > 1 ? `, and that is its whole way with ${on} landings` : ''}.`, { good: [hops[q][0]] }, { now: [q], good: [q] }, { pair: landings(n, hops[q]) })
          }
        }
        const landed = hops.reduce((s, h) => s + landings(n, h).length, 0)
        yield { at: 'end', say: `${widths.length === 1 ? 'One width' : `${widths.length} widths`} with ${n} notes each: ${widths.length * n} steps. ${widths.length * n > landed ? `Following everybody takes ${landed} here. For wide hops the notes do not pay.` : `Following everybody takes ${landed} here.`}`, vars: {}, berries: { cells: berries }, note: { cells: blank }, asked: asked(hops, answer, { good: range(0, hops.length) }, turns) }
        return answer
      },
      code: {
        python: `
def bushes_on_the_way(berries, hops):
    n = len(berries)
    same_width = {}
    for q, (start, width) in enumerate(hops):
        same_width.setdefault(width, []).append(q)   #@ group
    answer = [0] * len(hops)
    for width, group in sorted(same_width.items()):
        note = berries[:]                        #@ note
        for i in range(n - 1 - width, -1, -1):   #@ note
            note[i] += note[i + width]           #@ note
        for q in group:
            answer[q] = note[hops[q][0]]         #@ read
    return answer                                #@ end
`,
        js: `
function bushesOnTheWay(berries, hops) {
  const n = berries.length, sameWidth = new Map();
  hops.forEach(([, width], q) => {
    if (!sameWidth.has(width)) sameWidth.set(width, []);
    sameWidth.get(width).push(q);                //@ group
  });
  const answer = Array(hops.length).fill(0);
  for (const [width, group] of [...sameWidth].sort((a, b) => a[0] - b[0])) {
    const note = [...berries];                   //@ note
    for (let i = n - 1 - width; i >= 0; i--) {   //@ note
      note[i] += note[i + width];                //@ note
    }
    for (const q of group) {
      answer[q] = note[hops[q][0]];              //@ read
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bushesOnTheWay(int[] berries, int[][] hops) {
    int n = berries.length;
    Map<Integer, List<Integer>> sameWidth = new TreeMap<>();
    for (int q = 0; q < hops.length; q++) {
      sameWidth.computeIfAbsent(hops[q][1], w -> new ArrayList<>()).add(q);   //@ group
    }
    int[] answer = new int[hops.length];
    for (int width : sameWidth.keySet()) {
      int[] note = berries.clone();              //@ note
      for (int i = n - 1 - width; i >= 0; i--) {   //@ note
        note[i] += note[i + width];              //@ note
      }
      for (int q : sameWidth.get(width)) {
        answer[q] = note[hops[q][0]];            //@ read
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

vector<int> bushesOnTheWay(const vector<int>& berries, const vector<vector<int>>& hops) {
  int n = berries.size();
  map<int, vector<int>> sameWidth;
  for (size_t q = 0; q < hops.size(); q++) {
    sameWidth[hops[q][1]].push_back(q);          //@ group
  }
  vector<int> answer(hops.size());
  for (const auto& [width, group] : sameWidth) {
    vector<int> note = berries;                  //@ note
    for (int i = n - 1 - width; i >= 0; i--) {   //@ note
      note[i] += note[i + width];                //@ note
    }
    for (int q : group) {
      answer[q] = note[hops[q][0]];              //@ read
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'border-at-the-root',
      name: 'Notes for short hops, follow the long ones',
      time: 'O((n + q)√n)', space: 'O(n + q)',
      cost: 'The border is √n, 223 for 50,000 fields. Fewer than 223 sets of notes with n steps each, and at most 225 landings for each of the q long ones: about 11 million steps for either side.',
      idea: [
        'Following is dear for short hops, and notes are dear for many different widths. But these two never come together: **there are only a few short widths**, and whoever hops far has soon left the row. So draw a border. Below it take notes for each width, from it on follow the kangaroo.',
        'Where to put it? With a border `b` there are fewer than `b` sets of notes, each with `n` steps, and a long way has about `n / b` landings. A higher border means more notes, a lower one longer ways. For as many kangaroos as fields the two sides weigh the same at `b · b = n`, so the border is the square root of `n`.',
      ],
      right: 'Both ways give the exact sum, so the border decides nothing but the time. Below it the notes are complete before the first kangaroo reads them, and the kangaroos of this width are all served before the notes are wiped. A long hop is followed field by field. Every kangaroo is on one side of the border and gets its answer once.',
      use: 'When widths of all kinds are mixed. The same border helps wherever small values are few and large ones soon come to an end.',
      views: { berries: { type: 'row', label: 'bushes on each field' }, note: { type: 'row', label: 'sum from here on, for the width in work' }, asked: { type: 'grid', label: 'kangaroos as asked, and whose turn it is' } },
      *steps({ berries, hops }) {
        const n = berries.length, border = Math.floor(Math.sqrt(n)), answer = hops.map(() => null), blank = range(0, n).map(() => null)
        const long = range(0, hops.length).filter((q) => hops[q][1] >= border), groups = range(1, border).map((w) => range(0, hops.length).filter((q) => hops[q][1] === w))
        const turns = turnsOf([...long, ...groups.flat()], hops.length)
        const waiting = []
        const draw = (at, say, look, more = {}) => ({ at, say, vars: { border, ...more.vars }, berries: { cells: berries, tone: more.own ?? {} }, note: { cells: more.note ?? blank, tone: more.tone ?? {} }, asked: asked(hops, answer, look, turns) })
        yield draw('border', `Looked for: the sum of each way. ${n} fields, and the square root of ${n} is ${border * border === n ? border : `a little over ${border}`}, so \`border\` is ${border}. ${border > 1 ? `Widths below ${border} get notes, wider hops are followed.` : 'No width is below that, so everybody is followed.'}`, {})
        for (const [q, hop] of hops.entries()) {
          const on = landings(n, hop)
          if (hop[1] < border) {
            waiting.push(q)
            yield draw('wait', `${names([q])} hops by ${hop[1]}. That is short and could be up to ${Math.ceil(n / hop[1])} landings. ${names([q])} waits until the notes for width ${hop[1]} are made.`, { pair: waiting.filter((x) => x !== q), now: [q] }, { vars: { width: hop[1] } })
            continue
          }
          answer[q] = on.reduce((s, i) => s + berries[i], 0)
          yield draw('hop', `${names([q])} hops by ${hop[1]}. That is long, so it cannot land more than ${Math.ceil(n / border)} times. Follow it at once: ${plus(on.map((i) => berries[i]))}.`, { pair: waiting, now: [q], good: [q] }, { vars: { width: hop[1] }, own: { pair: on } })
        }
        for (const [g, group] of groups.entries()) {
          const width = g + 1
          if (!group.length) continue
          const note = [...berries]
          for (let i = n - 1 - width; i >= 0; i--) note[i] += note[i + width]
          yield draw('note', `Now the notes for width ${width}, from the back: the bushes of the field plus the note ${width === 1 ? 'one field' : `${width} fields`} further. ${group.length === 1 ? `${names(group)} is` : `${names(group)} are`} waiting for them.`, { pair: group }, { vars: { width }, note, tone: { kept: range(0, n) } })
          for (const q of group) {
            answer[q] = note[hops[q][0]]
            yield draw('read', `${names([q])} begins on ${hops[q][0]} and reads ${answer[q]} there. ${landings(n, hops[q]).length > 1 ? `Its ${landings(n, hops[q]).length} landings cost a single look.` : 'It lands only there.'}`, { pair: group.filter((x) => answer[x] === null), now: [q], good: [q] }, { vars: { width }, note, tone: { good: [hops[q][0]] }, own: { pair: landings(n, hops[q]) } })
          }
        }
        yield draw('end', `All are served, in the order ${words([...long, ...groups.flat()].map((q) => 'ABCDEFGH'[q]))}. The answers stand in the order of the list all the same.`, { good: range(0, hops.length) })
        return answer
      },
      code: {
        python: `
def bushes_on_the_way(berries, hops):
    n = len(berries)
    border = int(n ** 0.5)                       #@ border
    same_width = [[] for _ in range(border)]
    answer = [0] * len(hops)
    for q, (start, width) in enumerate(hops):
        if width < border:
            same_width[width].append(q)          #@ wait
        else:
            answer[q] = sum(berries[start::width])   #@ hop

    for width in range(1, border):
        if not same_width[width]:
            continue
        note = berries[:]                        #@ note
        for i in range(n - 1 - width, -1, -1):   #@ note
            note[i] += note[i + width]           #@ note
        for q in same_width[width]:
            answer[q] = note[hops[q][0]]         #@ read
    return answer                                #@ end
`,
        js: `
function bushesOnTheWay(berries, hops) {
  const n = berries.length;
  const border = Math.floor(Math.sqrt(n));       //@ border
  const sameWidth = Array.from({ length: border }, () => []);
  const answer = Array(hops.length).fill(0);
  hops.forEach(([start, width], q) => {
    if (width < border) {
      sameWidth[width].push(q);                  //@ wait
    } else {
      for (let i = start; i < n; i += width) {   //@ hop
        answer[q] += berries[i];                 //@ hop
      }
    }
  });

  for (let width = 1; width < border; width++) {
    if (sameWidth[width].length === 0) continue;
    const note = [...berries];                   //@ note
    for (let i = n - 1 - width; i >= 0; i--) {   //@ note
      note[i] += note[i + width];                //@ note
    }
    for (const q of sameWidth[width]) {
      answer[q] = note[hops[q][0]];              //@ read
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bushesOnTheWay(int[] berries, int[][] hops) {
    int n = berries.length;
    int border = (int) Math.sqrt(n);             //@ border
    List<List<Integer>> sameWidth = new ArrayList<>();
    for (int w = 0; w < border; w++) sameWidth.add(new ArrayList<>());
    int[] answer = new int[hops.length];
    for (int q = 0; q < hops.length; q++) {
      int start = hops[q][0], width = hops[q][1];
      if (width < border) {
        sameWidth.get(width).add(q);             //@ wait
      } else {
        for (int i = start; i < n; i += width) {   //@ hop
          answer[q] += berries[i];               //@ hop
        }
      }
    }

    for (int width = 1; width < border; width++) {
      if (sameWidth.get(width).isEmpty()) continue;
      int[] note = berries.clone();              //@ note
      for (int i = n - 1 - width; i >= 0; i--) {   //@ note
        note[i] += note[i + width];              //@ note
      }
      for (int q : sameWidth.get(width)) {
        answer[q] = note[hops[q][0]];            //@ read
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<int> bushesOnTheWay(const vector<int>& berries, const vector<vector<int>>& hops) {
  int n = berries.size();
  int border = sqrt(n);                          //@ border
  vector<vector<int>> sameWidth(border);
  vector<int> answer(hops.size());
  for (size_t q = 0; q < hops.size(); q++) {
    int start = hops[q][0], width = hops[q][1];
    if (width < border) {
      sameWidth[width].push_back(q);             //@ wait
    } else {
      for (int i = start; i < n; i += width) {   //@ hop
        answer[q] += berries[i];                 //@ hop
      }
    }
  }

  for (int width = 1; width < border; width++) {
    if (sameWidth[width].empty()) continue;
    vector<int> note = berries;                  //@ note
    for (int i = n - 1 - width; i >= 0; i--) {   //@ note
      note[i] += note[i + width];                //@ note
    }
    for (int q : sameWidth[width]) {
      answer[q] = note[hops[q][0]];              //@ read
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds everything from the start on, whatever the width',
      js: `
function bushesOnTheWay(berries, hops) {
  return hops.map(([start]) => berries.slice(start).reduce((a, b) => a + b, 0));
}
`,
    },
    {
      name: 'Returns the answers in the order in which they were worked out',
      js: `
function bushesOnTheWay(berries, hops) {
  return [...hops].sort((a, b) => a[1] - b[1]).map(([start, width]) => {
    let sum = 0;
    for (let i = start; i < berries.length; i += width) sum += berries[i];
    return sum;
  });
}
`,
    },
    {
      name: 'Leaves out the field on which the kangaroo begins',
      js: `
function bushesOnTheWay(berries, hops) {
  return hops.map(([start, width]) => {
    let sum = 0;
    for (let i = start + width; i < berries.length; i += width) sum += berries[i];
    return sum;
  });
}
`,
    },
    {
      name: 'Leaves `width` fields out between two landings',
      js: `
function bushesOnTheWay(berries, hops) {
  return hops.map(([start, width]) => {
    let sum = 0;
    for (let i = start; i < berries.length; i += width + 1) sum += berries[i];
    return sum;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the wrong notes', text: 'The notes for width 1 are the plain sum up to the end of the row. For width 2 they are different at almost every field. Whoever uses one set of notes for all kangaroos adds fields they only flew over.', wrong: 'Adds everything from the start on, whatever the width', shows: { berries: [1, 5, 2], hops: [[0, 2]] } },
    { title: 'Forgetting whose answer it is', text: 'The kangaroos are served by width, and the list wants them as they were given. So sort their places in the list, not the pairs themselves, and write each answer to its place.', wrong: 'Returns the answers in the order in which they were worked out', shows: { berries: [1, 5, 2], hops: [[0, 3], [1, 1]] } },
    { title: 'Starting with the first hop', text: 'The kangaroo already stands on a field before it hops. That field counts too, even when the first hop leaves the row.', wrong: 'Leaves out the field on which the kangaroo begins', shows: { berries: [4, 0, 1], hops: [[0, 2]] } },
    { title: 'One field too far', text: 'A hop of width 2 goes from field 1 to field 3 and flies over a single field, not over two.', wrong: 'Leaves `width` fields out between two landings', shows: { berries: [1, 5, 2], hops: [[0, 2]] } },
    { title: 'Keeping the notes of all short widths at once', text: 'For 50,000 fields that would be 222 sets, more than 11 million numbers. Because the kangaroos are sorted by width, a single set is enough. It is made, used and written over.' },
  ],
  questions: [
    { q: 'Why is the border the square root of n?', a: 'Notes cost n steps for each width below the border `b`, together about n · b. A long way costs up to n / b steps, and with n kangaroos that is n · n / b. One side grows with `b`, the other one shrinks, and the sum is smallest where they are equal: at b · b = n.' },
    { q: 'Must the border be exactly the square root?', a: 'No. With half or twice the root one side doubles and the other one halves, and nobody notices much. If there are far fewer kangaroos than fields, a lower border is better, about the root of q, because notes are then made for few readers.' },
    { q: 'Can I decide without a fixed border?', a: 'Yes. Notes cost n steps, and following costs about n / width for each kangaroo. So the notes for a width pay as soon as at least `width` kangaroos have it. Count them first and decide for each width on its own. The time is never worse than with the root.' },
    { q: 'What if the kangaroos come one at a time?', a: 'Then nobody can be asked to wait for others with the same width. Either keep the notes of all short widths, which takes n · √n numbers of memory, or make them when a width turns up for the first time.' },
    { q: 'What if a kangaroo stops before the end of the row?', a: 'Take the note at the start and subtract the note at the first field it would land on after its stop. Both notes are for the same width, so all fields behind the stop cancel out.' },
    { q: 'What if the bushes change in between?', a: 'Then notes for whole ways are too dear to repair. Keep a sum for each short width and each remainder of the field number instead: one change touches one sum for each short width, about √n in all. This answers questions for all fields with the same remainder.' },
  ],
  related: ['different-values-in-a-range', 'sum-of-a-range-many-questions'],
}
