const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
// All places that a ball touches, and at last the one behind the row
function pathOf(springs, place) {
  const path = [place]
  while (path.at(-1) < springs.length) path.push(path.at(-1) + springs[path.at(-1)])
  return path
}
const spoken = (path) => (path.length > 8 ? `${path.slice(0, 4).join(', ')} and so on` : path.slice(0, -1).join(', '))
const dropped = (nth, place) => `${nth ? 'The next' : 'The first'} ball falls on place ${place}.`

export default {
  rank: 781,
  title: 'Jump through a row of springs',
  known: ['square root decomposition'],
  also: ['bouncing balls', 'holes', 'sqrt decomposition with jumps', 'jump pointers with changes', 'count jumps until the end of an array'],
  level: 'hard',
  sections: ['design'],
  tags: ['square root blocks', 'simulation', 'design'],
  topics: ['arrays'],
  about: 'Each spring throws a ball some places further. Count the jumps until the ball is out, while springs are being exchanged.',

  task: [
    'In a workshop springs stand in a row. The spring at place `i` has the power `springs[i]`: a ball that falls on it is thrown exactly so many places to the right. There it falls on the next spring, and so on, until it lands behind the end of the row.',
    'The list `calls` says what happens, one thing after the other. `[place]` means: a ball falls on the spring at this place. `[place, power]` means: the spring at this place is taken out, and one with this power is put in.',
    'For each ball return how many jumps it makes until it is out of the row. The jump that takes it out counts as well. Places are numbered from 0.',
  ],
  call: {
    name: 'jumpsOut',
    takes: {
      springs: { type: 'int[]', label: 'Power of each spring', min: 1, max: 20000, least: 1, upTo: 20000, most: 10 },
      calls: { type: 'int[][]', label: '[place] or [place, power]', min: 0, max: 20000, least: 1, upTo: 20000, most: 6 },
    },
    gives: 'int[]',
    valid({ springs, calls }) {
      for (const c of calls) {
        if (c.length !== 1 && c.length !== 2) return 'Calls: write [2] for a ball on place 2, and [2, 5] for a new spring with power 5 there.'
        if (c[0] >= springs.length) return `Calls: there is no spring at place ${c[0]}. The last one is at place ${springs.length - 1}.`
        if (c[1] === 0) return `Calls: a spring with power 0 would never let the ball go, see [${c.join(', ')}].`
      }
    },
  },
  examples: [
    { in: { springs: [1, 2, 1, 1, 1, 1, 1, 2, 1], calls: [[0], [4, 3], [0], [5]] }, out: [7, 5, 3], why: 'The first ball touches the places 0, 1, 3, 4, 5, 6 and 7. Then place 4 gets a spring with power 3, which throws the second ball from 4 straight to 7.' },
    { in: { springs: [3, 1, 4, 1], calls: [[1], [0], [2, 1], [1]] }, out: [2, 2, 3], why: 'From place 1 the ball gets to 2, and the spring there throws it out. With power 1 at place 2 it needs one jump more.' },
  ],
  limits: [
    { is: '1 to 20,000 springs, 1 to 20,000 calls', so: 'If every ball makes 20,000 jumps, that is 400 million jumps.' },
    { is: 'Power 1 to 20,000', so: 'Every jump leads to the right, so every ball gets out some time.' },
  ],
  hints: [
    'If no spring were ever exchanged: what would you write next to each spring, so that every ball needs only one look? In which order would you fill it in?',
    'Now a spring near the end is exchanged. Which of your notes are wrong after that? What would have to be different about a note so that it does not look that far ahead?',
    'Divide the row into lines of about √n springs. A note only says how the ball leaves its own line. How many notes does a ball read, and how many are wrong after an exchange?',
  ],
  asks: {
    views: { springs: { type: 'row', label: 'power of each spring' } },
    *steps({ springs }) {
      const draw = (say, tone = {}, ball, cells = springs) => ({ say, vars: {}, springs: { cells, tone, at: ball === undefined ? {} : { ball } } })
      const after = springs.map((x, i) => (i === 4 ? 3 : x))
      yield draw('Nine springs in a row. The number says how many places a spring throws a ball to the right.')
      yield draw('A ball falls on place 0. The spring there has power 1, so the ball flies one place on.', { now: [0], pair: [1] }, 0)
      yield draw('The one at place 1 has power 2. The ball flies over place 2 and lands on 3. Place 2 is not touched and does not count.', { kept: [0], now: [1], bad: [2], pair: [3] }, 1)
      yield draw('It goes on like this. From place 7 it is thrown out of the row. It has touched 7 springs, so the first answer is 7.', { good: pathOf(springs, 0).slice(0, -1) })
      yield draw('Now the spring at place 4 is exchanged for one with power 3.', { now: [4] }, undefined, after)
      yield draw('The next ball on place 0 flies from 4 straight to 7. It touches 5 springs, so the second answer is 5.', { good: pathOf(after, 0).slice(0, -1) }, undefined, after)
      yield draw('Asked for is the number of jumps of each ball. An exchange gives no answer of its own.', {}, undefined, after)
    },
  },
  cases: [
    { name: 'A single spring', in: { springs: [1], calls: [[0], [0, 9], [0]] } },
    { name: 'Everyone throws one place', in: { springs: [1, 1, 1, 1, 1, 1, 1, 1], calls: [[0], [7], [3, 2], [0], [3, 1], [0]] } },
    { name: 'Far over the end', in: { springs: [50, 1, 20000, 1], calls: [[0], [1], [2, 20000], [3, 7], [3], [1]] } },
    { name: 'A spring that flies over a whole line', in: { springs: [1, 8, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[0], [1, 1], [0], [1, 6], [0]] } },
    { name: 'The first spring of a line is exchanged', in: { springs: [1, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[3, 2], [0], [6, 3], [0], [3, 1], [0]] } },
    { name: 'The last spring of a line is exchanged', in: { springs: [1, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[5, 2], [0], [2, 3], [0], [8, 1], [0]] } },
    { name: 'Two exchanges in the same line', in: { springs: [2, 1, 1, 2, 1, 1, 2, 1, 1, 3], calls: [[5, 4], [4, 1], [4], [0], [6, 1], [6], [0]] } },
    { name: 'The same power again', in: { springs: [2, 3, 1, 1, 2], calls: [[0], [2, 1], [0], [1]] } },
    { name: 'Only exchanges, no ball', in: { springs: [1, 2, 3], calls: [[0, 3], [1, 1]] } },
    { name: 'A single ball', in: { springs: [1], calls: [[0]] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    const n = size ?? r.int(1, 10), power = () => (r.chance(0.9) ? r.int(1, 3) : r.int(1, size ? 60 : 6))
    return { springs: r.list(n, power), calls: r.list(size ?? r.int(2, 6), () => (r.chance(0.5) ? [r.int(0, n - 1), power()] : [r.chance(0.5) ? r.int(0, n - 1) : r.int(0, Math.min(3, n - 1))])) }
  },
  // Every ball crosses the whole row, and every exchange happens near its end
  worst: (n) => ({ springs: Array(n).fill(1), calls: range(0, n).map((i) => (i % 2 ? [n - 2, 1 + ((i >> 1) % 2 === 0)] : [(i >> 1) % 7])) }),

  approaches: [
    {
      id: 'follow-every-ball',
      name: 'Follow every ball',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n springs and q calls. A ball makes up to n jumps, if every spring has power 1. An exchange takes one step. The copy at the start only leaves the input as it was.',
      idea: 'Do exactly what the ball does. Begin at its place, add the power of the spring, count one jump, and go on until the place lies behind the row. To exchange a spring, write the new power into the list.',
      right: 'Every jump is made and counted one by one, with the springs that stand there at this moment. Each jump leads to the right, so it comes to an end.',
      use: 'For short rows, or when most springs throw far. It is also the way to check the faster ones.',
      views: { springs: { type: 'row', label: 'power of each spring' } },
      *steps(input) {
        const springs = [...input.springs], answer = []
        const draw = (at, say, tone, vars, ball) => ({ at, say, vars, springs: { cells: [...springs], tone, at: ball === undefined ? {} : { ball } } })
        yield draw([], 'Wanted: how many jumps each ball makes. Follow one ball after the other, spring by spring.', {}, {})
        for (const [place, power] of input.calls) {
          if (power !== undefined) {
            const old = springs[place]
            springs[place] = power
            yield draw('change', `The spring at place ${place} is exchanged: power ${power} instead of ${old}. Only this one number changes.`, { now: [place] }, {})
            continue
          }
          const path = pathOf(springs, place), touched = path.slice(0, -1), jumps = touched.length
          if (!answer.length && jumps < 9) {
            for (const [k, i] of touched.entries()) {
              const out = path[k + 1] >= springs.length
              yield draw('jump', `${k ? '' : `${dropped(0, place)} `}Power ${springs[i]} throws it from ${i} ${out ? 'out of the row' : `to ${path[k + 1]}`}: ${some(k + 1, 'jump')}${out ? ' in all' : ''}.`, { kept: touched.slice(0, k), now: [i], ...(!out && { pair: [path[k + 1]] }) }, { count: k + 1 }, i)
            }
          } else yield draw(['jump', 'save'], `${dropped(answer.length, place)} It touches ${jumps < 9 ? `the ${jumps === 1 ? 'spring' : 'springs'} ${words(touched)}` : `${spoken(path)}`}, that is ${some(jumps, 'jump')}.`, { good: touched }, { count: jumps })
          answer.push(jumps)
        }
        yield draw('end', `The answers are ${answer.length ? words(answer) : 'an empty list'}. The way over the springs was walked again for each ball, although little had changed.`, {}, {})
        return answer
      },
      code: {
        python: `
def jumps_out(springs, calls):
    springs = list(springs)
    answer = []
    for call in calls:
        if len(call) == 2:
            springs[call[0]] = call[1]       #@ change
        else:
            at, count = call[0], 0
            while at < len(springs):
                at += springs[at]            #@ jump
                count += 1                   #@ jump
            answer.append(count)             #@ save
    return answer                            #@ end
`,
        js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) {
      springs[place] = power;                //@ change
    } else {
      let at = place, count = 0;
      while (at < springs.length) {
        at += springs[at];                   //@ jump
        count++;                             //@ jump
      }
      answer.push(count);                    //@ save
    }
  }
  return answer;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] jumpsOut(int[] given, int[][] calls) {
    int[] springs = given.clone();
    List<Integer> answer = new ArrayList<>();
    for (int[] call : calls) {
      if (call.length == 2) {
        springs[call[0]] = call[1];          //@ change
      } else {
        int at = call[0], count = 0;
        while (at < springs.length) {
          at += springs[at];                 //@ jump
          count++;                           //@ jump
        }
        answer.add(count);                   //@ save
      }
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> jumpsOut(vector<int> springs, const vector<vector<int>>& calls) {
  int n = springs.size();
  vector<int> answer;
  for (const vector<int>& call : calls) {
    if (call.size() == 2) {
      springs[call[0]] = call[1];            //@ change
    } else {
      int at = call[0], count = 0;
      while (at < n) {
        at += springs[at];                   //@ jump
        count++;                             //@ jump
      }
      answer.push_back(count);               //@ save
    }
  }
  return answer;                             //@ end
}
`,
      },
    },
    {
      id: 'note-the-jumps-to-the-end',
      name: 'Note the jumps to the end',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'n springs and q calls. A ball reads one number. But an exchange near the end makes all notes in front of it anew, up to n of them.',
      idea: [
        'Write next to each spring how many jumps are left from there until the ball is out: the list `left`. Then a ball needs a single look.',
        'Fill it in from right to left. A spring throws the ball to a place whose number is known already, so its own number is one more. If it throws the ball out, its number is 1.',
        'When a spring is exchanged, its number changes, and with it perhaps the numbers of all springs in front of it. Those behind it stay, because a ball never comes back.',
      ],
      right: 'The first jump leads to a place further right, and from there on the ball does the same as any other ball at that place. So the number is 1 plus the number of the place where it lands. From right to left this number is always there before it is needed.',
      use: 'When many balls fall and springs are exchanged seldom, or never.',
      views: { springs: { type: 'row', label: 'power of each spring' }, left: { type: 'row', index: false, label: 'jumps left until the ball is out' } },
      *steps(input) {
        const springs = [...input.springs], n = springs.length, left = Array(n).fill(null), answer = []
        const fill = (from) => { for (let i = from; i >= 0; i--) left[i] = 1 + (left[i + springs[i]] ?? 0) }
        const draw = (at, say, top = {}, low = {}, vars = {}) => ({ at, say, vars, springs: { cells: [...springs], tone: top }, left: { cells: [...left], tone: low } })
        yield draw([], 'Wanted: how many jumps each ball makes. Write next to each spring how many jumps are left from there.')
        for (const i of [n - 1, n - 2].filter((x) => x >= 0)) {
          const next = i + springs[i]
          left[i] = 1 + (left[next] ?? 0)
          yield draw('fill', `Place ${i} has power ${springs[i]} and throws the ball ${next < n ? `to ${next}. There ${left[next]} ${left[next] === 1 ? 'is' : 'are'} left, so here it is one more: ${left[i]}` : 'out. So its number is 1'}.`, { now: [i], ...(next < n && { pair: [next] }) }, { now: [i], ...(next < n && { pair: [next] }) })
        }
        if (n > 2) { fill(n - 3); const i = n - 3, next = i + springs[i]; yield draw('fill', `Go on to the left like this. Place ${i} ${next < n ? `lands on ${next}, so it has 1 + ${left[next]} = ${left[i]}` : 'throws the ball out, so it has 1'}, and so on up to place 0.`, {}, { good: range(0, n - 2) }) }
        for (const [place, power] of input.calls) {
          if (power === undefined) {
            answer.push(left[place])
            yield draw('read', `${dropped(answer.length - 1, place)} One look at its number: ${some(left[place], 'jump')}.`, { now: [place] }, { good: [place] })
            continue
          }
          const old = springs[place], before = [...left]
          springs[place] = power
          left[place] = 1 + (left[place + power] ?? 0)
          yield draw(['change', 'fill'], `Place ${place} gets power ${power} instead of ${old}. It now throws the ball ${place + power < n ? `to ${place + power}, where ${left[place + power]} ${left[place + power] === 1 ? 'is' : 'are'} left, so its number is ${left[place]}` : 'out, so its number is 1'}.`, { now: [place], ...(place + power < n && { pair: [place + power] }) }, { now: [place], ...(place + power < n && { pair: [place + power] }) })
          if (!place) continue
          fill(place - 1)
          const other = range(0, place).filter((i) => left[i] !== before[i])
          yield draw('fill', `Any ball from further left may come past here. So all ${place === 1 ? 'of place 0' : `${place} numbers in front`} ${place === 1 ? 'is' : 'are'} made anew. ${other.length === place ? (place === 1 ? 'It has changed.' : 'All of them have changed.') : other.length ? `Only ${other.length === 1 ? 'one has' : `${other.length} have`} changed.` : 'This time nothing has changed.'}`.replace('all of place 0 is', 'the number of place 0 is'), {}, { pair: range(0, place), good: other, kept: range(place, n) })
        }
        yield draw('end', `The balls were quick, the exchanges slow. A new spring at the end of 20,000 would make 20,000 numbers anew.`)
        return answer
      },
      code: {
        python: `
def jumps_out(springs, calls):
    springs = list(springs)
    n = len(springs)
    left = [0] * n

    def fill(last):
        for i in range(last, -1, -1):
            to = i + springs[i]
            left[i] = 1 + (left[to] if to < n else 0)   #@ fill

    fill(n - 1)
    answer = []
    for call in calls:
        if len(call) == 2:
            springs[call[0]] = call[1]       #@ change
            fill(call[0])
        else:
            answer.append(left[call[0]])     #@ read
    return answer                            #@ end
`,
        js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length, left = Array(n).fill(0);
  const fill = (last) => {
    for (let i = last; i >= 0; i--) {
      const to = i + springs[i];
      left[i] = 1 + (to < n ? left[to] : 0);   //@ fill
    }
  };
  fill(n - 1);
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) {
      springs[place] = power;                //@ change
      fill(place);
    } else {
      answer.push(left[place]);              //@ read
    }
  }
  return answer;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void fill(int[] springs, int[] left, int last) {
    for (int i = last; i >= 0; i--) {
      int to = i + springs[i];
      left[i] = 1 + (to < left.length ? left[to] : 0);   //@ fill
    }
  }

  static int[] jumpsOut(int[] given, int[][] calls) {
    int[] springs = given.clone(), left = new int[given.length];
    fill(springs, left, springs.length - 1);
    List<Integer> answer = new ArrayList<>();
    for (int[] call : calls) {
      if (call.length == 2) {
        springs[call[0]] = call[1];          //@ change
        fill(springs, left, call[0]);
      } else {
        answer.add(left[call[0]]);           //@ read
      }
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> jumpsOut(vector<int> springs, const vector<vector<int>>& calls) {
  int n = springs.size();
  vector<int> left(n), answer;
  auto fill = [&](int last) {
    for (int i = last; i >= 0; i--) {
      int to = i + springs[i];
      left[i] = 1 + (to < n ? left[to] : 0);   //@ fill
    }
  };
  fill(n - 1);
  for (const vector<int>& call : calls) {
    if (call.size() == 2) {
      springs[call[0]] = call[1];            //@ change
      fill(call[0]);
    } else {
      answer.push_back(left[call[0]]);       //@ read
    }
  }
  return answer;                             //@ end
}
`,
      },
    },
    {
      id: 'notes-up-to-the-end-of-the-line',
      name: 'Notes only to the end of the line',
      time: 'O(n + q√n)', space: 'O(n)',
      cost: 'There are about √n lines of √n springs. A ball reads one note in each line at most. An exchange makes at most the notes of one line anew. q is the number of calls.',
      idea: [
        'The first way notes nothing: balls are slow. The second way notes everything up to the end: exchanges are slow. Stop in between. Divide the row into **lines** of `size` springs, about √n of them, like a text on a page.',
        'Next to each spring stands how the ball leaves its own line: after how many jumps (`jumps`), and on which place it lands then (`lands`). The note 2→7 means: after 2 jumps it is on place 7, in a later line.',
        'A ball leaps from note to note. Each leap leads to a later line, so with √n lines there are at most √n leaps. And an exchange disturbs only its own line, because the notes of all other lines end before they get here.',
      ],
      right: 'Within a line the notes are made from right to left. A spring that throws the ball out of the line gets the note “1 jump, there”. Any other one lands on a place of the same line whose note is ready: one jump more, the same end. The sum of the notes on the way is therefore the number of all jumps. After an exchange only notes whose way passes this spring are wrong. They stand in the same line, at this place or further left, and just these are made anew.',
      use: 'When balls and exchanges are mixed. If one of the two is much more frequent, choose longer lines (many balls) or shorter ones (many exchanges).',
      views: { springs: { type: 'row', label: 'power of each spring' }, notes: { type: 'grid', label: 'notes: jumps → where it lands' } },
      *steps(input) {
        const springs = [...input.springs], n = springs.length, size = Math.ceil(Math.sqrt(n)), jumps = Array(n).fill(null), lands = Array(n).fill(null), answer = []
        const cell = (i) => [Math.floor(i / size), i % size], spot = (i) => (i < n ? String(i) : 'out'), note = (i) => `${jumps[i]}→${spot(lands[i])}`
        const starts = range(0, Math.ceil(n / size)).map((k) => k * size), endOf = (start) => Math.min(start + size, n), named = (start) => (endOf(start) - start === 1 ? `${start}` : `${start}-${endOf(start) - 1}`)
        const make = (i, end) => { const next = i + springs[i]; if (next >= end) { jumps[i] = 1; lands[i] = next } else { jumps[i] = jumps[next] + 1; lands[i] = lands[next] } return next }
        const draw = (at, say, line, top = {}, low = {}, arrows = [], vars = {}) => ({
          at, say, vars: { size, ...vars },
          springs: { cells: [...springs], tone: top, span: line === undefined ? {} : { line: [line, endOf(line) - 1] } },
          notes: { rows: starts.map((s) => range(s, s + size).map((i) => (i < n && jumps[i] !== null ? note(i) : ''))), left: starts.map(named), tone: Object.fromEntries(Object.entries(low).map(([k, list]) => [k, list.map(cell)])), arrows: arrows.map(([a, b]) => [cell(a), cell(b)]) },
        })
        yield draw('size', `Wanted: how many jumps each ball makes. Divide the ${some(n, 'spring')} into lines of ${size}, ${Number.isInteger(Math.sqrt(n)) ? '' : 'just above '}the square root of ${n}. Each line notes only how a ball leaves it.`, 0)
        for (const [k, start] of starts.entries()) {
          const end = endOf(start)
          if (k) {
            for (let i = end - 1; i >= start; i--) make(i, end)
            yield draw('build', `Line ${named(start)} in the same way. ${note(start)} at place ${start} means: ${some(jumps[start], 'jump')}, then the ball is ${lands[start] < n ? `on place ${lands[start]}` : 'out'}.`, start, {}, { good: range(start, end), kept: range(0, start) })
            continue
          }
          for (let i = end - 1; i >= start; i--) {
            const next = make(i, end), stays = next < end
            yield draw(stays ? 'stay' : 'leave', stays ? `Place ${i} lands on ${next}, still in the line. Its note is ready, so take it and add one jump: ${note(i)}.` : `${i === end - 1 ? `Line ${named(start)}, from right to left. ` : ''}Place ${i} throws the ball ${next < n ? `to ${next}, behind the line` : 'out of the row'}. The note is ${note(i)}: 1 jump, then ${next < n ? `place ${next}` : 'out'}.`, start, { now: [i], ...(stays && { pair: [next] }) }, { now: [i], ...(stays && { pair: [next] }) })
          }
        }
        for (const [place, power] of input.calls) {
          if (power !== undefined) {
            const old = springs[place], start = place - (place % size), end = endOf(start), before = range(0, n).map(note)
            springs[place] = power
            const next = make(place, end)
            yield draw(['change', next < end ? 'stay' : 'leave'], `Place ${place} gets power ${power} instead of ${old}. It now throws the ball ${next >= n ? 'out of the row' : `to ${next}`}, so its note becomes ${note(place)}.`, start, { now: [place] }, { now: [place] })
            for (let i = place - 1; i >= start; i--) make(i, end)
            const front = range(start, place), other = front.filter((i) => note(i) !== before[i])
            yield draw('repair', `${front.length ? `In front of it in this line ${front.length === 1 ? `stands place ${front[0]}` : `stand the places ${words(front)}`}: ${other.length ? `${other.length === 1 ? 'its note becomes' : 'the notes become'} ${words(other.map(note))}` : 'nothing changes there'}.` : 'It is the first of its line, so no other note leads over it.'} ${starts.length > 1 ? 'All other lines stay, their notes never lead through here.' : ''}`.trim(), start, {}, { good: front, now: [place], kept: range(0, n).filter((i) => i < start || i > place) })
            continue
          }
          const seen = []
          for (let at = place; at < n; at = lands[at]) seen.push(at)
          const parts = seen.map((i) => jumps[i]), total = parts.reduce((a, b) => a + b, 0), sum = parts.length > 1 ? `${parts.join(' + ')} = ${total}` : `${total}`, first = !answer.length
          if (first) for (const [k, at] of seen.entries()) {
            const so = parts.slice(0, k + 1).reduce((a, b) => a + b, 0), last = k === seen.length - 1
            yield draw(last ? ['leap', 'save'] : 'leap', `${k ? '' : `${dropped(0, place)} `}The note says ${note(at)}: ${some(parts[k], 'jump')}, then ${last ? 'it is out' : `place ${lands[at]}`}. ${last ? `In all ${sum === `${total}` ? some(total, 'jump') : `${sum} jumps`} with ${some(seen.length, 'look')}` : `So far ${so}`}.`, at - (at % size), { now: [at], kept: seen.slice(0, k) }, { now: [at], kept: seen.slice(0, k), ...(!last && { pair: [lands[at]] }) }, seen.slice(0, k + 1).flatMap((x) => (lands[x] < n ? [[x, lands[x]]] : [])), { count: so })
          }
          else yield draw(['leap', 'save'], `${dropped(1, place)} ${seen.length > 1 ? `It leaps over the notes at ${words(seen)}: ${sum} jumps` : `One note is enough: ${some(total, 'jump')}`}.`, undefined, { good: seen }, { good: seen }, seen.flatMap((x) => (lands[x] < n ? [[x, lands[x]]] : [])), { count: total })
          answer.push(total)
        }
        yield draw('end', 'With 20,000 springs a line has 142 of them, and there are 141 lines. No ball and no exchange ever needs more notes than that.')
        return answer
      },
      code: {
        python: `
from math import isqrt

def jumps_out(springs, calls):
    springs = list(springs)
    n = len(springs)
    size = isqrt(n - 1) + 1                  #@ size
    jumps, lands = [0] * n, [0] * n

    def renew(start, last):
        end = min(start + size, n)
        for i in range(last, start - 1, -1):
            to = i + springs[i]
            if to >= end:
                jumps[i], lands[i] = 1, to   #@ leave
            else:
                jumps[i], lands[i] = jumps[to] + 1, lands[to]   #@ stay

    for start in range(0, n, size):
        renew(start, min(start + size, n) - 1)   #@ build
    answer = []
    for call in calls:
        if len(call) == 2:
            place, springs[place] = call     #@ change
            renew(place - place % size, place)   #@ repair
        else:
            at, count = call[0], 0
            while at < n:
                count += jumps[at]           #@ leap
                at = lands[at]               #@ leap
            answer.append(count)             #@ save
    return answer                            #@ end
`,
        js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length;
  const size = Math.ceil(Math.sqrt(n));      //@ size
  const jumps = Array(n).fill(0), lands = Array(n).fill(0);
  const renew = (start, last) => {
    const end = Math.min(start + size, n);
    for (let i = last; i >= start; i--) {
      const to = i + springs[i];
      if (to >= end) {
        jumps[i] = 1;                        //@ leave
        lands[i] = to;                       //@ leave
      } else {
        jumps[i] = jumps[to] + 1;            //@ stay
        lands[i] = lands[to];                //@ stay
      }
    }
  };
  for (let start = 0; start < n; start += size) {
    renew(start, Math.min(start + size, n) - 1);   //@ build
  }
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) {
      springs[place] = power;                //@ change
      renew(place - place % size, place);    //@ repair
    } else {
      let at = place, count = 0;
      while (at < n) {
        count += jumps[at];                  //@ leap
        at = lands[at];                      //@ leap
      }
      answer.push(count);                    //@ save
    }
  }
  return answer;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int n, size;
  static int[] springs, jumps, lands;

  static void renew(int start, int last) {
    int end = Math.min(start + size, n);
    for (int i = last; i >= start; i--) {
      int to = i + springs[i];
      if (to >= end) {
        jumps[i] = 1;                        //@ leave
        lands[i] = to;                       //@ leave
      } else {
        jumps[i] = jumps[to] + 1;            //@ stay
        lands[i] = lands[to];                //@ stay
      }
    }
  }

  static int[] jumpsOut(int[] given, int[][] calls) {
    springs = given.clone();
    n = springs.length;
    size = (int) Math.ceil(Math.sqrt(n));    //@ size
    jumps = new int[n];
    lands = new int[n];
    for (int start = 0; start < n; start += size) {
      renew(start, Math.min(start + size, n) - 1);   //@ build
    }
    List<Integer> answer = new ArrayList<>();
    for (int[] call : calls) {
      int place = call[0];
      if (call.length == 2) {
        springs[place] = call[1];            //@ change
        renew(place - place % size, place);  //@ repair
      } else {
        int at = place, count = 0;
        while (at < n) {
          count += jumps[at];                //@ leap
          at = lands[at];                    //@ leap
        }
        answer.add(count);                   //@ save
      }
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<int> jumpsOut(vector<int> springs, const vector<vector<int>>& calls) {
  int n = springs.size();
  int size = ceil(sqrt(n));                  //@ size
  vector<int> jumps(n), lands(n), answer;
  auto renew = [&](int start, int last) {
    int end = min(start + size, n);
    for (int i = last; i >= start; i--) {
      int to = i + springs[i];
      if (to >= end) {
        jumps[i] = 1;                        //@ leave
        lands[i] = to;                       //@ leave
      } else {
        jumps[i] = jumps[to] + 1;            //@ stay
        lands[i] = lands[to];                //@ stay
      }
    }
  };
  for (int start = 0; start < n; start += size) {
    renew(start, min(start + size, n) - 1);  //@ build
  }
  for (const vector<int>& call : calls) {
    int place = call[0];
    if (call.size() == 2) {
      springs[place] = call[1];              //@ change
      renew(place - place % size, place);    //@ repair
    } else {
      int at = place, count = 0;
      while (at < n) {
        count += jumps[at];                  //@ leap
        at = lands[at];                      //@ leap
      }
      answer.push_back(count);               //@ save
    }
  }
  return answer;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'renews only the note of the exchanged spring',
      js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length, size = Math.ceil(Math.sqrt(n)), jumps = [], lands = [];
  const note = (i) => {
    const end = Math.min(i - i % size + size, n), to = i + springs[i];
    jumps[i] = to >= end ? 1 : jumps[to] + 1;
    lands[i] = to >= end ? to : lands[to];
  };
  for (let i = n - 1; i >= 0; i--) note(i);
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) { springs[place] = power; note(place); continue; }
    let at = place, count = 0;
    while (at < n) { count += jumps[at]; at = lands[at]; }
    answer.push(count);
  }
  return answer;
}`,
    },
    {
      name: 'counts every leap over a line as one jump',
      js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length, size = Math.ceil(Math.sqrt(n));
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) { springs[place] = power; continue; }
    let at = place, count = 0;
    while (at < n) {
      const end = Math.min(at - at % size + size, n);
      while (at < end) at += springs[at];
      count++;
    }
    answer.push(count);
  }
  return answer;
}`,
    },
    {
      name: 'lets a note run on into the first spring of the next line',
      js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length, size = Math.ceil(Math.sqrt(n)), jumps = [], lands = [];
  const renew = (start, last) => {
    for (let i = last; i >= start; i--) {
      const to = i + springs[i];
      if (to >= n || to > start + size) { jumps[i] = 1; lands[i] = to; }
      else { jumps[i] = jumps[to] + 1; lands[i] = lands[to]; }
    }
  };
  for (let start = Math.floor((n - 1) / size) * size; start >= 0; start -= size) renew(start, Math.min(start + size, n) - 1);
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) { springs[place] = power; renew(place - place % size, place); continue; }
    let at = place, count = 0;
    while (at < n) { count += jumps[at]; at = lands[at]; }
    answer.push(count);
  }
  return answer;
}`,
    },
    {
      name: 'renews the notes of the line from left to right',
      js: `
function jumpsOut(springs, calls) {
  springs = [...springs];
  const n = springs.length, size = Math.ceil(Math.sqrt(n)), jumps = [], lands = [];
  const note = (i) => {
    const end = Math.min(i - i % size + size, n), to = i + springs[i];
    jumps[i] = to >= end ? 1 : jumps[to] + 1;
    lands[i] = to >= end ? to : lands[to];
  };
  for (let i = n - 1; i >= 0; i--) note(i);
  const answer = [];
  for (const [place, power] of calls) {
    if (power !== undefined) {
      springs[place] = power;
      for (let i = place - place % size; i <= place; i++) note(i);
      continue;
    }
    let at = place, count = 0;
    while (at < n) { count += jumps[at]; at = lands[at]; }
    answer.push(count);
  }
  return answer;
}`,
    },
  ],
  mistakes: [
    { title: 'Correcting only the exchanged spring', text: 'The notes further left in the same line may lead over this spring. They have taken over its old number of jumps and its old landing place, so they have to be made anew as well. The ones to its right are safe, because no ball flies back.', wrong: 'renews only the note of the exchanged spring', shows: { springs: [1, 1, 1, 1], calls: [[1, 5], [0]] } },
    { title: 'A leap is not a jump', text: 'A leap from note to note stands for all jumps that the ball makes inside the line. So add the number in the note, not 1. The number of leaps only says how much work the computer has.', wrong: 'counts every leap over a line as one jump', shows: { springs: [1, 1, 1, 1], calls: [[0]] } },
    { title: 'One place too far at the border', text: 'The first place of the next line already belongs to the next line. If a note goes on through it, an exchange over there makes this note wrong, and nobody mends it. Compare with `>=`, not with `>`.', wrong: 'lets a note run on into the first spring of the next line', shows: { springs: [1, 1, 1, 1], calls: [[2, 4], [1]] } },
    { title: 'Repairing in the wrong direction', text: 'A note takes over the note of the place where the ball lands, and that lies to its right. If you go from left to right, you take over a note that is still old. Begin at the exchanged spring and go left.', wrong: 'renews the notes of the line from left to right', shows: { springs: [1, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[2, 9], [0]] } },
    { title: 'Forgetting that the last line can be shorter', text: 'With 10 springs in lines of 4 the last line has only two places. Its end is the end of the row. If you take start plus size there, a ball that is already out counts as still in the line, and you read a note that does not exist.' },
  ],
  questions: [
    { q: 'Why are the lines about √n long?', a: 'With lines of `b` springs a ball reads up to n / b notes, and an exchange makes up to b of them anew. Longer lines help the balls and hurt the exchanges. Both cost the same when b · b = n.' },
    { q: 'What happens with very short and very long lines?', a: 'With lines of one spring each note says “1 jump, then there”, and you follow every ball as in the first way. With a single line for the whole row you get the second way. So the two simple ways are the two ends of the same method.' },
    { q: 'How do I find out where a ball left the row?', a: 'Write a third thing into each note: the last spring that the ball touches in this line. The one from the last note on its way is the answer. It is made anew together with the other two.' },
    { q: 'What if some springs throw the ball to the left?', a: 'Then this method breaks. A ball could fly in circles and never get out, and there is no order any more in which each note is ready before it is needed.' },
    { q: 'Is there something faster?', a: 'Yes. If you see each jump as a branch to a parent, the row is a tree, and there are structures that cut and join such trees in O(log n) steps, called link-cut trees. The code is many times longer, and for 20,000 springs you would hardly notice the difference.' },
  ],
  related: ['where-am-i-after-k-steps', 'range-sums-while-values-change', 'sum-of-every-k-th-place', 'most-frequent-value-in-a-range', 'fewest-jumps-to-the-end'],
}
