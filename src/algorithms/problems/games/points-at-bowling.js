const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
// Where the rounds begin and end, and which bonus belongs to them
function sheet(rounds, pins) {
  const list = []
  for (let i = 0; list.length < rounds;) {
    const strike = pins[i] === 10, spare = !strike && pins[i] + pins[i + 1] === 10, long = strike ? 1 : 2, bonus = upTo(strike ? 2 : spare ? 1 : 0).map((k) => i + long + k)
    list.push({ from: i, to: i + long - 1, strike, spare, bonus }); i += long
  }
  return list
}
const add = (pins, places) => places.reduce((sum, i) => sum + pins[i], 0)
const thrown = (list) => list.at(-1).to + 1 + list.at(-1).bonus.length
// A complete game: kind(r) says what the next round is to be
function game(r, rounds, kind) {
  const pins = []
  for (let k = 0; k < rounds; k++) {
    const what = kind(r, k), first = r.int(0, 9)
    if (what === 'strike') pins.push(10)
    else pins.push(first, what === 'spare' ? 10 - first : r.int(0, 9 - first))
  }
  const last = sheet(rounds, [...pins, 0, 0]).at(-1)
  if (last.strike) { const a = r.chance(0.4) ? 10 : r.int(0, 9); pins.push(a, a === 10 ? r.int(0, 10) : r.int(0, 10 - a)) }
  if (last.spare) pins.push(r.int(0, 10))
  return { rounds, pins }
}
const mixed = (r) => r.pick(['strike', 'strike', 'spare', 'spare', 'open'])
const ROW = { type: 'row', label: 'pins that fell with each throw', index: false }

export default {
  rank: 23015,
  title: 'Points at bowling',
  also: ['bowling game score', 'ten pin bowling kata', 'strike and spare', 'score of a bowling game'],
  level: 'easy',
  parts: { games: 'score-and-chance' },
  tags: ['simulation'],
  topics: [],
  about: 'You know how many pins fell with each throw of a bowling game. Work out the points, with the bonus for strikes and spares.',

  task: [
    'At bowling you roll a ball at ten pins. The list `pins` says how many fell with each throw of a complete game with `rounds` rounds. A usual game has ten, but on club nights they play fewer or many more.',
    'In each round you have two throws. If all ten pins fall with the first one, that is a **strike**, and the round is over at once. If the second throw brings down the rest, that is a spare. A round gives one point for each pin that fell in it. After a spare the pins of the next throw are added as a bonus, after a strike those of the next two throws.',
    'If the last round is a spare, you get one extra throw, and after a strike two. They only count as the bonus of that round. Before each round, and whenever all ten have fallen, all pins are set up again. Return the points of the whole game.',
  ],
  call: {
    name: 'totalPoints',
    takes: {
      rounds: { type: 'int', label: 'Rounds of the game', min: 1, max: 50000, most: 5 },
      pins: { type: 'int[]', label: 'Pins for each throw', min: 0, max: 10, least: 2, upTo: 100001, most: 10 },
    },
    gives: 'int',
    valid({ rounds, pins }) {
      let i = 0
      for (let k = 0; k < rounds; k++) {
        if (i >= pins.length) return 'There are not enough throws for so many rounds.'
        if (pins[i] === 10) { i++; continue }
        if (i + 1 >= pins.length) return 'The last round is not complete.'
        if (pins[i] + pins[i + 1] > 10) return 'Two throws of a round cannot bring down more than ten pins.'
        i += 2
      }
      const last = sheet(rounds, pins).at(-1)
      if (pins.length !== i + last.bonus.length) return 'After the last round there are two extra throws for a strike, one for a spare, and otherwise none.'
      if (last.strike && pins[i] < 10 && pins[i] + pins[i + 1] > 10) return 'The two extra throws cannot bring down more than ten pins, unless the first one takes all.'
      return undefined
    },
  },
  examples: [
    { in: { rounds: 4, pins: [10, 3, 7, 4, 2, 10, 5, 3] }, out: 58, why: 'Round 1 is a strike: 10 and a bonus of 3 + 7. Round 2 is a spare: 10 and a bonus of 4. Round 3 gives 4 + 2. Round 4 is a strike with two extra throws: 10 + 5 + 3. Together 20 + 14 + 6 + 18.' },
    { in: { rounds: 3, pins: [6, 2, 7, 3, 0, 10, 8] }, out: 36, why: 'The rounds give 8, 10 + 0 and 10 + 8. In round 3 all pins fell with the second throw. So that is a spare and not a strike, and there is one extra throw.' },
    { in: { rounds: 2, pins: [10, 10, 4, 6] }, out: 44, why: 'The first strike gets 10 + 4 as a bonus, the second one 4 + 6. The extra throws 4 and 6 bring down all pins together, but they are no round, so nothing more is added.' },
  ],
  limits: [
    { is: '1 to 50,000 rounds', so: 'Don’t take the ten of a usual game for granted.' },
    { is: 'Up to 100,001 throws, always a complete game', so: 'If two more throws count for a strike, they are there. You never look beyond the end of the list.' },
  ],
  hints: [
    'Where does the next round begin if this one is a strike? And where if it is not?',
    'The bonus is always made of the throws that come next in the list, no matter to which round they belong.',
    'Go by rounds, not by throws. What happens to the extra throws if you stop after the last round?',
  ],
  asks: {
    views: { pins: ROW },
    *steps({ rounds, pins }) {
      const list = sheet(rounds, pins), spans = Object.fromEntries(list.map((x, k) => [`${k + 1}`, [x.from, x.to]]))
      yield { say: 'Eight throws of a game with four rounds.', pins: { cells: pins } }
      yield { say: 'In rounds 1 and 4 all ten fell with the first throw, so these are strikes. The other two rounds have two throws.', pins: { cells: pins, span: spans } }
      yield { say: 'The strike in round 1 gets the next two throws as a bonus: 10 + 3 + 7 = 20 points.', pins: { cells: pins, tone: { now: [0], good: [1, 2] } } }
      yield { say: 'Round 2 is a spare, 3 + 7 = 10. Only the next throw is added: 14 points.', pins: { cells: pins, tone: { now: [1, 2], good: [3] } } }
      yield { say: 'The 5 and the 3 at the end are extra throws. They are the bonus of the last strike and no round of their own.', pins: { cells: pins, tone: { now: [5], good: [6, 7] } } }
      yield { say: 'The four rounds give 20, 14, 6 and 18. Return 58.', pins: { cells: pins, span: spans } }
    },
  },
  hidden: [
    { name: 'One round without a bonus', in: { rounds: 1, pins: [4, 3] }, breaks: 'Looking for a bonus that is not there. After these two throws the list ends.' },
    { name: 'One round, three strikes', in: { rounds: 1, pins: [10, 10, 10] }, breaks: 'Counting the extra throws as rounds. Each of these tens counts once, and the game has 30 points.', catches: ['Counts the extra throws once more', 'Always goes on for ten rounds'] },
    { name: 'One round, a spare', in: { rounds: 1, pins: [2, 8, 10] }, breaks: 'Giving the extra throw a bonus because it takes all ten pins. It is a bonus itself and nothing else.', catches: ['Counts the extra throws once more'] },
    { name: 'Nothing, then all ten', in: { rounds: 3, pins: [0, 10, 3, 4, 5, 0] }, breaks: 'Taking each 10 in the list for a strike. Here it is the second throw, so only the 3 is added and not the 4.', catches: ['Takes 0 and then 10 for a strike', 'Gives a spare two throws as a bonus'] },
    { name: 'Ten across two rounds', in: { rounds: 3, pins: [3, 5, 5, 2, 8, 1] }, breaks: 'Looking for a spare in any two throws in a row. The two 5s, and the 2 and the 8, belong to different rounds.' },
    { name: 'Three strikes in a row', in: { rounds: 4, pins: [10, 10, 10, 2, 5] }, breaks: 'Taking the next round as the bonus of a strike. After a strike that round has only one throw, so the second one comes from the round after it.', catches: ['Takes only the next round as the bonus'] },
    { name: 'Nothing falls at all', in: { rounds: 5, pins: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, breaks: 'Stopping when a throw brings nothing. The answer is 0, but all five rounds were played.' },
    { name: 'Strikes and open rounds in turn', in: { rounds: 5, pins: [10, 4, 1, 10, 0, 9, 7, 1] }, breaks: 'Cutting the list into pairs. After the first strike all pairs would be shifted by one throw.', catches: ['Takes two throws for every round'] },
    { name: 'A usual game', in: { rounds: 10, pins: [8, 1, 10, 6, 4, 7, 0, 10, 10, 9, 0, 3, 7, 5, 4, 2, 8, 10] }, breaks: 'A slip that only shows when strikes and spares follow each other, or in the last round with its extra throw.', catches: ['Gives a spare two throws as a bonus', 'Counts the extra throws once more'] },
    { name: 'Twelve rounds', in: { rounds: 12, pins: [5, 3, 10, 1, 9, 0, 10, 10, 10, 0, 6, 8, 2, 9, 0, 10, 3, 3, 7, 1] }, breaks: 'Stopping after ten rounds, because that is how long a usual game is. Here two more follow.', catches: ['Always goes on for ten rounds', 'Takes 0 and then 10 for a strike'] },
    { name: 'Most rounds, strikes only', size: 50000, make: (r, n) => ({ rounds: n, pins: Array(n + 2).fill(10) }), want: ({ rounds }) => 30 * rounds, breaks: 'Taking the extra throws for two more strikes. Every round gives 30 points, and there are 50,000 of them.', catches: ['Takes only the next round as the bonus', 'Always goes on for ten rounds'] },
    { name: 'Most throws, spares only', size: 50000, make: (r, n) => ({ rounds: n, pins: [...upTo(2 * n).map((i) => (i % 2 ? 7 : 3)), 10] }), want: ({ rounds }) => 13 * rounds + 7, breaks: 'Forgetting that the last spare has another bonus than the others: 10 and not 3.', catches: ['Gives a spare two throws as a bonus'] },
    { name: 'Most rounds, by chance', size: 50000, make: 'random', breaks: 'Mistakes in any of the rules. So many rounds have every order of strikes, spares and open rounds.', catches: ['Takes two throws for every round', 'Takes 0 and then 10 for a strike'] },
  ],
  random: (r, n = r.int(1, 5)) => { const made = game(r, n, mixed); return n > 5 || made.pins.length <= 10 ? made : game(r, 3, mixed) },
  worst: (n) => ({ rounds: n, pins: [...upTo(2 * n).map((i) => (i % 2 ? 7 : 3)), 10] }),

  approaches: [
    {
      id: 'round-by-round',
      name: 'Go round by round and look ahead for the bonus',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each of the n rounds looks at three throws at most and adds them up. Then the place moves on by one or two.',
      idea: [
        'Keep the place `i` in the list where the next round begins. What stands there tells you which kind of round it is.',
        'A 10 is a strike. The round gives 10 and the next two entries, and the next round begins one place further on. If the two entries from `i` on make 10, it is a spare: 10 and the entry after them. Otherwise it gives the sum of both. In these two cases the next round begins two places further on.',
        'Do that exactly `rounds` times. The extra throws are looked at as a bonus, but no round begins there.',
      ],
      right: 'The first round begins at the first throw. If a round begins at `i`, its kind decides how many throws it has, so the beginning of the next one is known for sure. The bonus is made of the throws that follow the round, and these are the next entries of the list, whatever rounds they belong to. So every round gets its points by the rules, and only real rounds are counted.',
      use: 'When the game is over and the whole list is there.',
      views: { pins: ROW, sheet: { type: 'grid', look: 'table', label: 'points of the rounds' } },
      *steps({ rounds, pins }) {
        const list = sheet(rounds, pins), rows = list.map(() => ['', '', ''])
        let points = 0
        const table = (k) => ({ rows: rows.map((row) => [...row]), top: ['pins', 'bonus', 'so far'], left: list.map((_, j) => `round ${j + 1}`), tone: k === undefined ? {} : { now: [[k, 0], [k, 1], [k, 2]] } })
        yield { at: 'begin', say: 'The first round begins at the first throw. There are no points yet.', vars: { points }, pins: { cells: pins, at: { i: 0 } }, sheet: table() }
        for (const [k, x] of list.entries()) {
          const own = x.strike || x.spare ? 10 : pins[x.from] + pins[x.to], more = add(pins, x.bonus)
          points += own + more
          rows[k] = [own, x.bonus.length ? more : '', points]
          const extra = k === rounds - 1 && x.bonus.length ? ` ${x.bonus.length === 1 ? 'It comes from the extra throw.' : 'They come from the extra throws.'}` : ''
          yield { at: [x.strike ? 'strike' : x.spare ? 'spare' : 'open'], say: `Round ${k + 1}: ${x.strike ? `a strike. 10 and the next two throws, ${pins[x.bonus[0]]} + ${pins[x.bonus[1]]}, make ${own + more}.` : x.spare ? `${pins[x.from]} + ${pins[x.to]} is a spare. 10 and the next throw, ${pins[x.bonus[0]]}, make ${own + more}.` : `${pins[x.from]} + ${pins[x.to]} = ${own}, no bonus.`}${extra}`, vars: { points }, pins: { cells: pins, at: { i: x.from }, tone: { now: x.strike ? [x.from] : [x.from, x.to], good: x.bonus } }, sheet: table(k) }
        }
        yield { at: 'end', say: `${rounds === 1 ? 'The only round is' : `All ${rounds} rounds are`} counted. The game has ${points} points.`, vars: { points }, pins: { cells: pins }, sheet: { ...table(), tone: { good: [[rounds - 1, 2]] } } }
        return points
      },
      code: {
        python: `
def total_points(rounds, pins):
    points = 0                                         #@ begin
    i = 0                                              #@ begin
    for _ in range(rounds):
        if pins[i] == 10:
            points += 10 + pins[i + 1] + pins[i + 2]   #@ strike
            i += 1                                     #@ strike
        elif pins[i] + pins[i + 1] == 10:
            points += 10 + pins[i + 2]                 #@ spare
            i += 2                                     #@ spare
        else:
            points += pins[i] + pins[i + 1]            #@ open
            i += 2                                     #@ open
    return points                                      #@ end
`,
        js: `
function totalPoints(rounds, pins) {
  let points = 0;                                      //@ begin
  let i = 0;                                           //@ begin
  for (let round = 0; round < rounds; round++) {
    if (pins[i] === 10) {
      points += 10 + pins[i + 1] + pins[i + 2];        //@ strike
      i += 1;                                          //@ strike
    } else if (pins[i] + pins[i + 1] === 10) {
      points += 10 + pins[i + 2];                      //@ spare
      i += 2;                                          //@ spare
    } else {
      points += pins[i] + pins[i + 1];                 //@ open
      i += 2;                                          //@ open
    }
  }
  return points;                                       //@ end
}
`,
        java: `
class Solution {
  static int totalPoints(int rounds, int[] pins) {
    int points = 0;                                    //@ begin
    int i = 0;                                         //@ begin
    for (int round = 0; round < rounds; round++) {
      if (pins[i] == 10) {
        points += 10 + pins[i + 1] + pins[i + 2];      //@ strike
        i += 1;                                        //@ strike
      } else if (pins[i] + pins[i + 1] == 10) {
        points += 10 + pins[i + 2];                    //@ spare
        i += 2;                                        //@ spare
      } else {
        points += pins[i] + pins[i + 1];               //@ open
        i += 2;                                        //@ open
      }
    }
    return points;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int totalPoints(int rounds, const vector<int>& pins) {
  int points = 0;                                      //@ begin
  int i = 0;                                           //@ begin
  for (int round = 0; round < rounds; round++) {
    if (pins[i] == 10) {
      points += 10 + pins[i + 1] + pins[i + 2];        //@ strike
      i += 1;                                          //@ strike
    } else if (pins[i] + pins[i + 1] == 10) {
      points += 10 + pins[i + 2];                      //@ spare
      i += 2;                                          //@ spare
    } else {
      points += pins[i] + pins[i + 1];                 //@ open
      i += 2;                                          //@ open
    }
  }
  return points;                                       //@ end
}
`,
      },
    },
    {
      id: 'how-often-a-throw-counts',
      name: 'Ask of each throw how often it counts',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over the throws with four small numbers. Nothing is looked up before or behind the current throw.',
      idea: [
        'Turn the view round. Do not ask which throws belong to a round, ask how often a single throw is counted: once for its own round, and once more for each strike or spare that still waits for a bonus.',
        'Two numbers are enough for the waiting ones. `now` says how many bonuses this throw belongs to, and `later` the same for the throw after it. A strike adds 1 to both for the throws to come, a spare only to the first of them.',
        'When all rounds are played, a throw has no round of its own any more. Then it counts only as often as a bonus waits for it.',
      ],
      right: 'The points are a sum in which each throw stands once for its round and once for each bonus it belongs to. It makes no difference whether you add that up by rounds or by throws. A bonus reaches two throws ahead at most, so the two numbers hold everything that is still open.',
      use: 'For a display that shows the points while the game goes on, because it never needs a throw that has not been made yet.',
      views: { table: { type: 'grid', look: 'table', label: 'each throw, and how often it counts' } },
      *steps({ rounds, pins }) {
        const times = pins.map(() => ''), worth = pins.map(() => '')
        const many = pins.length > 10 ? pins.length : 0
        const draw = (i, tone = {}) => ({ rows: [[...pins], [...times], [...worth]], left: ['pins', 'times', 'points'], top: many ? [] : pins.map(() => ''), tone: i === undefined ? tone : { now: [[0, i], [1, i], [2, i]], ...tone } })
        let points = 0, now = 0, later = 0, played = 0, first = -1
        const vars = () => ({ points, now, later })
        yield { at: 'begin', say: 'No throw has been counted, and no bonus is waiting.', vars: vars(), table: draw() }
        for (const [i, p] of pins.entries()) {
          const waiting = now, own = played < rounds, count = now + (own ? 1 : 0)
          points += count * p; times[i] = count; worth[i] = count * p
          now = later; later = 0
          const often = ['not at all', 'once', 'twice', 'three times'][count], why = !own ? `The ${p} is an extra throw and counts ${often}, as a bonus.` : waiting ? `The ${p} counts ${often}: for its round and for ${waiting === 1 ? 'a bonus' : 'two bonuses'} that waited.` : `The ${p} counts once, for its round.`
          let at, what
          if (!own) { at = []; what = '' }
          else if (first < 0 && p === 10) { at = ['strike']; now++; later++; played++; what = ' It is a strike, so the next two throws count once more.' }
          else if (first < 0) { at = ['first']; first = p; what = '' }
          else { const spare = first + p === 10; at = [...(spare ? ['spare'] : []), 'second']; if (spare) now++; first = -1; played++; what = spare ? ' With the throw before it is a spare, so the next one counts once more.' : ' The round is over.' }
          yield { at: ['count', ...at], say: why + what, vars: vars(), table: draw(i) }
        }
        yield { at: 'end', say: `The last row adds up to ${points} points.`, vars: vars(), table: draw(undefined, { good: pins.map((_, i) => [2, i]) }) }
        return points
      },
      code: {
        python: `
def total_points(rounds, pins):
    points = 0                                   #@ begin
    now = later = 0                              #@ begin
    played, first = 0, -1                        #@ begin
    for fallen in pins:
        times = now + (1 if played < rounds else 0)   #@ count
        points += times * fallen                 #@ count
        now, later = later, 0                    #@ count
        if played == rounds:                     #@ count
            continue
        if first < 0 and fallen == 10:
            now += 1                             #@ strike
            later += 1                           #@ strike
            played += 1                          #@ strike
        elif first < 0:
            first = fallen                       #@ first
        else:
            if first + fallen == 10:             #@ second
                now += 1                         #@ spare
            first = -1                           #@ second
            played += 1                          #@ second
    return points                                #@ end
`,
        js: `
function totalPoints(rounds, pins) {
  let points = 0;                                //@ begin
  let now = 0, later = 0;                        //@ begin
  let played = 0, first = -1;                    //@ begin
  for (const fallen of pins) {
    const times = now + (played < rounds ? 1 : 0);   //@ count
    points += times * fallen;                    //@ count
    now = later;                                 //@ count
    later = 0;                                   //@ count
    if (played === rounds) continue;             //@ count
    if (first < 0 && fallen === 10) {
      now++;                                     //@ strike
      later++;                                   //@ strike
      played++;                                  //@ strike
    } else if (first < 0) {
      first = fallen;                            //@ first
    } else {
      if (first + fallen === 10) {               //@ second
        now++;                                   //@ spare
      }
      first = -1;                                //@ second
      played++;                                  //@ second
    }
  }
  return points;                                 //@ end
}
`,
        java: `
class Solution {
  static int totalPoints(int rounds, int[] pins) {
    int points = 0;                              //@ begin
    int now = 0, later = 0;                      //@ begin
    int played = 0, first = -1;                  //@ begin
    for (int fallen : pins) {
      int times = now + (played < rounds ? 1 : 0);   //@ count
      points += times * fallen;                  //@ count
      now = later;                               //@ count
      later = 0;                                 //@ count
      if (played == rounds) continue;            //@ count
      if (first < 0 && fallen == 10) {
        now++;                                   //@ strike
        later++;                                 //@ strike
        played++;                                //@ strike
      } else if (first < 0) {
        first = fallen;                          //@ first
      } else {
        if (first + fallen == 10) {              //@ second
          now++;                                 //@ spare
        }
        first = -1;                              //@ second
        played++;                                //@ second
      }
    }
    return points;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int totalPoints(int rounds, const vector<int>& pins) {
  int points = 0;                                //@ begin
  int now = 0, later = 0;                        //@ begin
  int played = 0, first = -1;                    //@ begin
  for (int fallen : pins) {
    int times = now + (played < rounds ? 1 : 0);   //@ count
    points += times * fallen;                    //@ count
    now = later;                                 //@ count
    later = 0;                                   //@ count
    if (played == rounds) continue;              //@ count
    if (first < 0 && fallen == 10) {
      now++;                                     //@ strike
      later++;                                   //@ strike
      played++;                                  //@ strike
    } else if (first < 0) {
      first = fallen;                            //@ first
    } else {
      if (first + fallen == 10) {                //@ second
        now++;                                   //@ spare
      }
      first = -1;                                //@ second
      played++;                                  //@ second
    }
  }
  return points;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the extra throws once more',
      js: `
function totalPoints(rounds, pins) {
  let points = 0, i = 0;
  for (let round = 0; round < rounds; round++) {
    if (pins[i] === 10) { points += 10 + pins[i + 1] + pins[i + 2]; i++; continue; }
    const sum = pins[i] + pins[i + 1];
    points += sum === 10 ? 10 + pins[i + 2] : sum;
    i += 2;
  }
  while (i < pins.length) points += pins[i++];
  return points;
}
`,
    },
    {
      name: 'Gives a spare two throws as a bonus',
      js: `
function totalPoints(rounds, pins) {
  let points = 0, i = 0;
  for (let round = 0; round < rounds; round++) {
    const long = pins[i] === 10 ? 1 : 2;
    const own = long === 1 ? 10 : pins[i] + pins[i + 1];
    points += own;
    if (own === 10) points += (pins[i + long] || 0) + (pins[i + long + 1] || 0);
    i += long;
  }
  return points;
}
`,
    },
    {
      name: 'Takes only the next round as the bonus',
      js: `
function totalPoints(rounds, pins) {
  const list = [];
  for (let i = 0; i < pins.length;) {
    const long = pins[i] === 10 ? 1 : 2;
    list.push(pins.slice(i, i + long));
    i += long;
  }
  let points = 0;
  for (let k = 0; k < rounds; k++) {
    const own = list[k].reduce((a, b) => a + b, 0), next = list[k + 1] || [];
    points += own;
    if (list[k][0] === 10) points += next.reduce((a, b) => a + b, 0);
    else if (own === 10) points += next[0];
  }
  return points;
}
`,
    },
    {
      name: 'Takes 0 and then 10 for a strike',
      js: `
function totalPoints(rounds, pins) {
  let points = 0, i = 0;
  for (let round = 0; round < rounds; round++) {
    const long = pins[i] === 10 ? 1 : 2, last = pins[i + long - 1];
    const own = long === 1 ? 10 : pins[i] + last;
    points += own;
    if (own === 10) points += pins[i + long];
    if (last === 10) points += pins[i + long + 1] || 0;
    i += long;
  }
  return points;
}
`,
    },
    {
      name: 'Takes two throws for every round',
      js: `
function totalPoints(rounds, pins) {
  let points = 0;
  for (let round = 0; round < rounds; round++) {
    const i = 2 * round, a = pins[i] || 0, b = pins[i + 1] || 0, c = pins[i + 2] || 0;
    points += a + b;
    if (a === 10) points += c;
    else if (a + b === 10) points += c;
  }
  return points;
}
`,
    },
    {
      name: 'Always goes on for ten rounds',
      js: `
function totalPoints(rounds, pins) {
  let points = 0, i = 0;
  const at = (k) => pins[k] || 0;
  for (let round = 0; round < 10 && i < pins.length; round++) {
    if (at(i) === 10) { points += 10 + at(i + 1) + at(i + 2); i++; continue; }
    const sum = at(i) + at(i + 1);
    points += sum === 10 ? 10 + at(i + 2) : sum;
    i += 2;
  }
  return points;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the extra throws twice', text: 'The throws after the last round are part of its bonus. If the loop goes on to the end of the list, they are added once more as if they were a round.', wrong: 'Counts the extra throws once more', shows: { rounds: 1, pins: [2, 8, 10] } },
    { title: 'Each 10 a strike', text: 'After a throw that hits nothing, all ten can still fall with the second one. That is a spare. Only a 10 at the beginning of a round is a strike.', wrong: 'Takes 0 and then 10 for a strike', shows: { rounds: 3, pins: [0, 10, 3, 4, 5, 0] } },
    { title: 'Looking for the bonus in the next round', text: 'If strike follows strike, the next round has a single throw. The second throw of the bonus then comes from the round after that. Look at the list of throws, not at the rounds.', wrong: 'Takes only the next round as the bonus', shows: { rounds: 4, pins: [10, 10, 10, 2, 5] } },
    { title: 'Two entries for each round', text: 'A strike takes up only one place in the list. If the place moves on by two each time, all rounds after the first strike are cut in the wrong way.', wrong: 'Takes two throws for every round', shows: { rounds: 5, pins: [10, 4, 1, 10, 0, 9, 7, 1] } },
  ],
  questions: [
    { q: 'What is the most one can get?', a: '30 points for each round, if every throw is a strike: 10 for the round and twice 10 as a bonus. That makes 300 in a usual game of ten rounds, with 12 throws.' },
    { q: 'How many throws does a game have?', a: 'Between one and two for each round, and up to two extra ones. A usual game has between 11 throws, if the last round is open after nine strikes, and 21, if there is no strike and the last round is a spare.' },
    { q: 'How do I show the points while the game goes on?', a: 'A round with an open bonus has no final number yet, so real displays leave it blank. The second approach gives the points so far at any moment, and they grow when a bonus comes in.' },
    { q: 'Does it matter that the list is complete?', a: 'Yes, the first approach reads up to two throws ahead. For a game that was broken off you would have to test each time whether these throws exist.' },
  ],
  related: ['knock-down-one-or-two-pins', 'when-both-take-the-larger-end', 'which-secret-codes-are-still-possible'],
}
