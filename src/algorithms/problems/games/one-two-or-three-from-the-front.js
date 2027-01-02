const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const t = (x) => `${x}`.replace('-', '−')
const less = (a, b) => `${t(a)} − ${b < 0 ? `(${t(b)})` : b} = ${t(a - b)}`
const count = (n) => ['', 'one', 'two', 'three'][n]
const envelopes = (n) => (n === 1 ? '1 envelope' : `${n} envelopes`)
const BOX = { type: 'row', label: 'the box, front on the left', index: false }
// The lead of whoever moves, for each rest of the box
function leadsOf(worth) {
  const lead = Array(worth.length + 1).fill(0)
  for (let i = worth.length - 1; i >= 0; i--) lead[i] = Math.max(...movesAt(worth, lead, i).map((m) => m.result))
  return lead
}
const movesAt = (worth, lead, i) => [1, 2, 3].filter((k) => i + k <= worth.length).map((k) => { const taken = sum(worth.slice(i, i + k)); return { k, taken, after: lead[i + k], result: taken - lead[i + k] } })
// How often the search asks about each rest
const askedFor = (n) => { const a = [1]; for (let i = 1; i < n; i++) a.push((a[i - 1] ?? 0) + (a[i - 2] ?? 0) + (a[i - 3] ?? 0)); return a }

export default {
  rank: 23021,
  title: 'One, two or three from the front',
  also: ['stone game iii', 'take up to three from the front', 'lead of the first player', 'game with negative cards'],
  level: 'medium',
  sections: ['dp-sequences'],
  parts: { games: 'minimax' },
  tags: ['game theory', 'dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Envelopes with money and with bills stand in a box. Two players take one, two or three from the front in turn. By how much is the first one ahead?',

  task: [
    'Envelopes stand in a box, one behind the other. Some hold money and some a bill that has to be paid, and everybody knows which. The list `worth` says what each envelope is worth, from the front to the back. A bill is a negative number.',
    'Ida and Paul take turns, and Ida begins. In a turn you take the front envelope, or the front two, or the front three, as far as there are that many. Taking nothing is not allowed. The game is over when the box is empty.',
    'Each of them wants to end up as far ahead of the other as possible, and both play as well as they can. Return Ida’s lead: what her envelopes are worth together, minus what Paul’s are worth. It is negative if she gets less than he does.',
  ],
  call: {
    name: 'leadOfIda',
    takes: { worth: { type: 'int[]', label: 'Worth of each envelope', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { worth: [5, 3, -3, 8, 7] }, out: 4, why: 'Ida takes only the 5. The best Paul can do then is 3, −3 and 8, and the 7 is left for Ida: 12 against 8. If she took the 3 as well, he would get 12 out of the other three.' },
    { in: { worth: [4, -7] }, out: 11, why: 'Ida takes the 4, and Paul has to take the bill. 4 − (−7) = 11.' },
    { in: { worth: [-5] }, out: -5, why: 'There is one envelope, and Ida may not pass.' },
  ],
  limits: [
    { is: '1 to 200,000 envelopes', so: 'With three choices in each turn the number of games explodes. Already 60 envelopes are too many to try them all.' },
    { is: 'Each one is worth between -10,000 and 10,000', so: 'The lead stays between −2 and 2 billion and fits into 32 bits.' },
  ],
  hints: [
    'If a single envelope is left, you know what happens. And if two are left? And three?',
    'After your move the other one stands before a shorter box and is in the same situation as you were. What does it mean for you if the lead is 6 for the one who moves there?',
    'For each envelope, note the lead of whoever moves when it stands in front. Which three notes do you need for the next one, and in which order do you go?',
  ],
  asks: {
    views: { box: BOX },
    *steps({ worth }) {
      const draw = (say, tone = {}) => ({ say, box: { cells: worth, tone } })
      yield draw('Five envelopes stand in a box. Four hold money, and the one with −3 holds a bill.')
      yield draw('Ida begins. She may take the 5, or 5 and 3, or 5, 3 and −3.', { now: [0, 1, 2] })
      yield draw('She cannot reach over the others for the 8. Only the front of the box counts.', { bad: [3] })
      yield draw('Say she takes 5 and 3, which makes 8. Then Paul takes the other three and has 12. Her lead is 8 − 12 = −4.', { good: [0, 1], pair: [2, 3, 4] })
      yield draw('She can do better. If both play as well as they can, her lead is 4. Return 4.')
    },
  },
  hidden: [
    { name: 'A single bill', in: { worth: [-6] }, breaks: 'A best lead that starts at 0. Taking nothing is not allowed, so Ida has to pay the 6.', catches: ['Begins the best lead at 0'] },
    { name: 'Money in front of a bill', in: { worth: [8, -3] }, breaks: 'Taking everything because there are no more than three. Ida leaves the bill in the box for Paul.', catches: ['Takes all when three or fewer are left'] },
    { name: 'Nothing but bills', in: { worth: [-4, -1, -6, -2, -5] }, breaks: 'A best lead that starts at 0 once more. Every move costs something here, for both of them.', catches: ['Begins the best lead at 0'] },
    { name: 'A tempting third envelope', in: { worth: [4, 2, 1, 7, 8] }, breaks: 'Taking whatever adds up to the most right now. 4, 2 and 1 make 7, but behind them stand 7 and 8.', catches: ['Takes what is most right now'] },
    { name: 'Ida cannot get ahead', in: { worth: [1, 2, 1, 9] }, breaks: 'Returning the points of Ida. She plays as well as possible and still has less than Paul, so the lead is negative.', catches: ['Returns what Ida has'] },
    { name: 'Seven times the same', in: { worth: [3, 3, 3, 3, 3, 3, 3] }, breaks: 'Adding the lead of the one who moves next. It belongs to the other player, so it has to be taken off.', catches: ['Adds the lead of the other one'] },
    { name: 'Empty envelopes', in: { worth: [0, 0, 0, 0] }, breaks: 'Code that takes a 0 for a missing value. All of them are worth nothing, and the lead is 0.' },
    { name: 'The bill at the very end', in: { worth: [2, 6, 3, -9] }, breaks: 'Not looking ahead to who gets the last envelope. Here Ida takes three, and Paul has to take the bill.' },
    { name: 'Sixty envelopes', size: 60, make: (r, n) => ({ worth: r.ints(n, -50, 99) }), breaks: 'Trying all games. Every further envelope makes the search almost twice as long.', catches: ['try-all-moves'] },
    { name: 'Most envelopes, all with the same', size: 200000, make: (r, n) => ({ worth: Array(n).fill(10000) }), breaks: 'Following a single game to its end by calling a function in a function. 200,000 open calls are too deep.', catches: ['try-all-moves', 'Adds the lead of the other one'] },
    { name: 'Most envelopes, all bills', size: 200000, make: (r, n) => ({ worth: upTo(n).map((i) => -10000 + (i % 7)) }), breaks: 'Mistakes with negative sums. Both take as few as possible, one envelope at a time.', catches: ['try-all-moves', 'Begins the best lead at 0'] },
    { name: 'Most envelopes, by chance', size: 200000, make: 'random', breaks: 'Trying all games, or playing them by a rule of thumb that is wrong once in a while.', catches: ['try-all-moves', 'Takes what is most right now', 'Returns what Ida has'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ worth: r.ints(n, n > 8 ? -10000 : -6, n > 8 ? 10000 : 9) }),
  worst: (n) => ({ worth: upTo(n).map((i) => ((i * 7) % 19) - 6) }),

  approaches: [
    {
      id: 'try-all-moves',
      name: 'Try every move to the end',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each envelope more makes the search about 1.84 times as long. For 30 envelopes that is a hundred million calls, for 60 it would take months.',
      idea: [
        'Ask for the lead of whoever moves now. For each of the up to three moves, add up what you take and ask the same question for what is left. There the other one moves, so that lead is taken off.',
        'The largest of the three results is the lead of this position. If nothing is left, the lead is 0.',
      ],
      right: 'Both want the same thing, a large lead for themselves, so one question serves both players. If I take envelopes worth 8 and the other one then gets a lead of 12 out of the rest, I end up 8 − 12 = −4 ahead. All moves are tried, and for the rest the best answer is assumed, so nobody can do better.',
      use: 'To write down the rules as a program and to check the quick ways with a dozen envelopes.',
      views: { box: BOX, asked: { type: 'row', label: 'how often the search asks about each rest', index: false } },
      *steps({ worth }) {
        const lead = leadsOf(worth), n = worth.length, list = movesAt(worth, lead, 0), asked = askedFor(n)
        const draw = (at, say, vars, tone = {}, cells = Array(n).fill(''), marks = {}) => ({ at, say, vars, box: { cells: worth, tone }, asked: { cells, tone: marks } })
        yield draw('none', 'The end is clear: if no envelope is left, nobody can get ahead any more. That is a lead of 0.', {})
        let best = null
        for (const { k, taken, after, result } of list) {
          const better = best === null || result > best
          if (better) best = result
          const rest = n - k
          yield draw(['take', ...(better ? ['best'] : [])], `Ida takes ${count(k)}${k > 1 ? `, together ${t(taken)}` : `: ${t(taken)}`}. ${rest ? `The ${envelopes(rest)} behind are worth a lead of ${t(after)} to Paul, so hers is ${less(taken, after)}.` : `Nothing is left, so her lead is ${t(result)}.`}`, { taken, result, best }, { good: upTo(k), pair: upTo(rest).map((x) => x + k) })
        }
        if (n > 3) yield draw([], `For Paul’s leads the search goes on in the same way, and the rests come up again and again. About the last envelope alone it asks ${asked.at(-1)} times.`, { best }, {}, asked, { bad: asked.flatMap((x, i) => (x > 1 ? [i] : [])) })
        const { k } = list.find((m) => m.result === best)
        yield draw('end', `The best first move is to take ${count(k)}. Ida’s lead is ${t(best)}.`, { best }, { good: upTo(k) })
        return best
      },
      code: {
        python: `
def lead_of_ida(worth):
    def lead_from(i):
        if i == len(worth):
            return 0                                 #@ none
        best = None
        taken = 0
        for k in range(i, min(i + 3, len(worth))):
            taken += worth[k]                        #@ take
            result = taken - lead_from(k + 1)        #@ take
            if best is None or result > best:        #@ take
                best = result                        #@ best
        return best                                  #@ end

    return lead_from(0)                              #@ end
`,
        js: `
function leadOfIda(worth) {
  function leadFrom(i) {
    if (i === worth.length) return 0;                //@ none
    let best = -Infinity, taken = 0;
    for (let k = i; k < Math.min(i + 3, worth.length); k++) {
      taken += worth[k];                             //@ take
      const result = taken - leadFrom(k + 1);        //@ take
      if (result > best) best = result;              //@ take best
    }
    return best;                                     //@ end
  }
  return leadFrom(0);                                //@ end
}
`,
        java: `
class Solution {
  static int leadFrom(int[] worth, int i) {
    if (i == worth.length) return 0;                 //@ none
    int best = Integer.MIN_VALUE, taken = 0;
    for (int k = i; k < Math.min(i + 3, worth.length); k++) {
      taken += worth[k];                             //@ take
      int result = taken - leadFrom(worth, k + 1);   //@ take
      if (result > best) best = result;              //@ take best
    }
    return best;                                     //@ end
  }

  static int leadOfIda(int[] worth) {
    return leadFrom(worth, 0);                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leadFrom(const vector<int>& worth, int i) {
  int n = worth.size();
  if (i == n) return 0;                              //@ none
  int best = INT_MIN, taken = 0;
  for (int k = i; k < min(i + 3, n); k++) {
    taken += worth[k];                               //@ take
    int result = taken - leadFrom(worth, k + 1);     //@ take
    if (result > best) best = result;                //@ take best
  }
  return best;                                       //@ end
}

int leadOfIda(const vector<int>& worth) {
  return leadFrom(worth, 0);                         //@ end
}
`,
      },
    },
    {
      id: 'leave-the-least',
      name: 'Note the most anyone can still get',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each envelope one addition and a look at up to three notes behind it. The notes are a list as long as the box.',
      idea: [
        'Go from the back to the front. For each envelope write down how much the player can still get who moves when it stands in front.',
        'That player shares the rest of the box with the other one. After the move the other one is to move, and what he gets then is written down already, one, two or three places further back.',
        'So choose the move that leaves the other one the least. Everything else in the rest is yours.',
      ],
      right: 'From some envelope on, all that is left will be shared out between the two. What one of them gets is therefore the whole rest minus what the other one gets. The rest is fixed, so getting the most is the same as leaving the least. The notes used are about shorter boxes, and they were right when they were written.',
      use: 'When you want to know how much each one gets, and not only the difference.',
      views: { box: BOX, points: { type: 'row', label: 'most for whoever moves here', index: false } },
      *steps({ worth }) {
        const n = worth.length, points = Array(n + 1).fill('')
        points[n] = 0
        let rest = 0
        const draw = (at, say, vars, tone = {}, marks = {}, mark) => ({ at, say, vars, box: { cells: [...worth, ''], tone, span: mark ?? {} }, points: { cells: points.map((x) => (x === '' ? '' : t(x))), tone: marks } })
        yield draw('begin', 'Begin behind the last envelope. Nothing is left there, so nobody gets anything: 0.', { rest }, {}, { now: [n] })
        for (let i = n - 1; i >= 0; i--) {
          rest += worth[i]
          const ways = [1, 2, 3].filter((k) => i + k <= n), other = Math.min(...ways.map((k) => points[i + k])), k = ways.find((x) => points[i + x] === other)
          points[i] = rest - other
          yield draw(['rest', 'other', 'points'], `From the ${t(worth[i])} on the rest is worth ${t(rest)}. Taking ${count(k)} leaves the other one ${t(other)}${ways.length > 1 ? ', the least' : ''}, so ${less(rest, other)} ${i ? 'is the most here' : 'is the most for Ida'}.`, { rest, other }, { now: upTo(k).map((x) => x + i) }, { good: [i], pair: [i + k] }, { rest: [i, n - 1] })
        }
        const his = rest - points[0], result = points[0] - his
        yield draw('end', `Ida gets ${t(points[0])}, and Paul gets the other ${t(rest)} − ${points[0] < 0 ? `(${t(points[0])})` : points[0]} = ${t(his)}. Her lead is ${less(points[0], his)}.`, { rest }, {}, { good: [0] })
        return result
      },
      code: {
        python: `
def lead_of_ida(worth):
    n = len(worth)
    points = [0] * (n + 1)                           #@ begin
    rest = 0                                         #@ begin
    for i in range(n - 1, -1, -1):
        rest += worth[i]                             #@ rest
        other = min(points[i + 1:i + 4])             #@ other
        points[i] = rest - other                     #@ points
    return points[0] - (rest - points[0])            #@ end
`,
        js: `
function leadOfIda(worth) {
  const n = worth.length;
  const points = Array(n + 1).fill(0);               //@ begin
  let rest = 0;                                      //@ begin
  for (let i = n - 1; i >= 0; i--) {
    rest += worth[i];                                //@ rest
    let other = points[i + 1];                       //@ other
    for (let k = i + 2; k <= i + 3 && k <= n; k++) {   //@ other
      if (points[k] < other) other = points[k];      //@ other
    }
    points[i] = rest - other;                        //@ points
  }
  return points[0] - (rest - points[0]);             //@ end
}
`,
        java: `
class Solution {
  static int leadOfIda(int[] worth) {
    int n = worth.length;
    int[] points = new int[n + 1];                   //@ begin
    int rest = 0;                                    //@ begin
    for (int i = n - 1; i >= 0; i--) {
      rest += worth[i];                              //@ rest
      int other = points[i + 1];                     //@ other
      for (int k = i + 2; k <= i + 3 && k <= n; k++) {   //@ other
        if (points[k] < other) other = points[k];    //@ other
      }
      points[i] = rest - other;                      //@ points
    }
    return points[0] - (rest - points[0]);           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leadOfIda(const vector<int>& worth) {
  int n = worth.size();
  vector<int> points(n + 1);                         //@ begin
  int rest = 0;                                      //@ begin
  for (int i = n - 1; i >= 0; i--) {
    rest += worth[i];                                //@ rest
    int other = points[i + 1];                       //@ other
    for (int k = i + 2; k <= i + 3 && k <= n; k++) {   //@ other
      if (points[k] < other) other = points[k];      //@ other
    }
    points[i] = rest - other;                        //@ points
  }
  return points[0] - (rest - points[0]);             //@ end
}
`,
      },
    },
    {
      id: 'carry-three-leads',
      name: 'Carry only the last three leads',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three subtractions and two comparisons for each envelope. Four numbers in memory are enough, for 5 envelopes as for 200,000.',
      idea: [
        'One number says it all: the lead of whoever moves now. Paul’s lead counts against Ida, and hers against him, so you never have to ask whose turn it is.',
        'Take one, two or three, and take off the lead that the other one has in what is left. The largest of these three differences is the lead here.',
        'Only the leads of the next three places are ever needed. So go from the back to the front and carry three numbers along.',
      ],
      right: 'With nothing left the lead is 0. If the leads of all shorter rests are right, then `taken` minus the lead of the rest is exactly what comes out of a move when the other one answers as well as possible. All allowed moves are compared, and the largest wins. Near the end a move that would take more than there is does not exist, so it is left out and not counted as 0.',
      use: 'The best way here. Whenever two players want the opposite of each other, one number with a changing sign replaces two.',
      views: { box: BOX, leads: { type: 'row', label: 'lead of whoever moves here', index: false }, moves: { type: 'grid', look: 'table', label: 'the moves from here' } },
      *steps({ worth }) {
        const n = worth.length, lead = leadsOf(worth), shown = Array(n + 1).fill('')
        let after1 = 0, after2 = 0, after3 = 0
        const table = (list = [], k) => ({ rows: [1, 2, 3].map((x) => { const m = list[x - 1]; return m ? [t(m.taken), t(m.after), t(m.result)] : ['', '', ''] }), left: ['take 1', 'take 2', 'take 3'], top: ['taken', '− lead', 'result'], tone: k ? { good: [[k - 1, 2]], gone: [1, 2, 3].filter((x) => !list[x - 1]).flatMap((x) => [[x - 1, 0], [x - 1, 1], [x - 1, 2]]) } : {} })
        shown[n] = 0
        yield { at: 'begin', say: 'Behind the last envelope nothing is left, so the lead there is 0. Go to the front from here.', vars: { after1, after2, after3 }, box: { cells: [...worth, ''] }, leads: { cells: [...shown], tone: { now: [n] } }, moves: table() }
        for (let i = n - 1; i >= 0; i--) {
          const list = movesAt(worth, lead, i), m = list.find((x) => x.result === lead[i])
          after3 = after2; after2 = after1; after1 = lead[i]
          shown[i] = t(lead[i])
          const say = list.length === 1 ? `Only the ${t(worth[i])} is left. There is one move, and the lead is ${t(lead[i])}.`
            : m.k === n - i ? `With the ${t(worth[i])} in front, take ${m.k === 2 ? 'both' : 'all three'}. That brings ${t(m.taken)} and leaves nothing: a lead of ${t(m.result)}.`
              : `With the ${t(worth[i])} in front, taking ${count(m.k)} is best: ${t(m.taken)}, and the other one has a lead of ${t(m.after)} in the rest. ${less(m.taken, m.after)}.`
          yield { at: ['one', ...(list.length > 1 ? ['two'] : []), ...(list.length > 2 ? ['three'] : []), 'shift'], say, vars: { after1, after2, after3 }, box: { cells: [...worth, ''], tone: { now: upTo(m.k).map((x) => x + i) } }, leads: { cells: [...shown], tone: { good: [i], pair: [i + m.k] } }, moves: table(list, m.k) }
        }
        yield { at: 'end', say: `Now the whole box stands there and Ida moves. Her lead is ${t(after1)}.`, vars: { after1, after2, after3 }, box: { cells: [...worth, ''] }, leads: { cells: [...shown], tone: { good: [0] } }, moves: table() }
        return after1
      },
      code: {
        python: `
def lead_of_ida(worth):
    n = len(worth)
    after1 = after2 = after3 = 0                     #@ begin
    for i in range(n - 1, -1, -1):
        taken = worth[i]                             #@ one
        best = taken - after1                        #@ one
        if i + 1 < n:
            taken += worth[i + 1]                    #@ two
            best = max(best, taken - after2)         #@ two
        if i + 2 < n:
            taken += worth[i + 2]                    #@ three
            best = max(best, taken - after3)         #@ three
        after1, after2, after3 = best, after1, after2   #@ shift
    return after1                                    #@ end
`,
        js: `
function leadOfIda(worth) {
  const n = worth.length;
  let after1 = 0, after2 = 0, after3 = 0;            //@ begin
  for (let i = n - 1; i >= 0; i--) {
    let taken = worth[i];                            //@ one
    let best = taken - after1;                       //@ one
    if (i + 1 < n) {
      taken += worth[i + 1];                         //@ two
      best = Math.max(best, taken - after2);         //@ two
    }
    if (i + 2 < n) {
      taken += worth[i + 2];                         //@ three
      best = Math.max(best, taken - after3);         //@ three
    }
    after3 = after2;                                 //@ shift
    after2 = after1;                                 //@ shift
    after1 = best;                                   //@ shift
  }
  return after1;                                     //@ end
}
`,
        java: `
class Solution {
  static int leadOfIda(int[] worth) {
    int n = worth.length;
    int after1 = 0, after2 = 0, after3 = 0;          //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int taken = worth[i];                          //@ one
      int best = taken - after1;                     //@ one
      if (i + 1 < n) {
        taken += worth[i + 1];                       //@ two
        best = Math.max(best, taken - after2);       //@ two
      }
      if (i + 2 < n) {
        taken += worth[i + 2];                       //@ three
        best = Math.max(best, taken - after3);       //@ three
      }
      after3 = after2;                               //@ shift
      after2 = after1;                               //@ shift
      after1 = best;                                 //@ shift
    }
    return after1;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int leadOfIda(const vector<int>& worth) {
  int n = worth.size();
  int after1 = 0, after2 = 0, after3 = 0;            //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int taken = worth[i];                            //@ one
    int best = taken - after1;                       //@ one
    if (i + 1 < n) {
      taken += worth[i + 1];                         //@ two
      best = max(best, taken - after2);              //@ two
    }
    if (i + 2 < n) {
      taken += worth[i + 2];                         //@ three
      best = max(best, taken - after3);              //@ three
    }
    after3 = after2;                                 //@ shift
    after2 = after1;                                 //@ shift
    after1 = best;                                   //@ shift
  }
  return after1;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes what is most right now',
      js: `
function leadOfIda(worth) {
  let lead = 0, sign = 1;
  for (let i = 0; i < worth.length; sign = -sign) {
    let taken = 0, best = -Infinity, size = 0;
    for (let k = 1; k <= 3 && i + k <= worth.length; k++) {
      taken += worth[i + k - 1];
      if (taken > best) { best = taken; size = k; }
    }
    lead += sign * best;
    i += size;
  }
  return lead;
}
`,
    },
    {
      name: 'Begins the best lead at 0',
      js: `
function leadOfIda(worth) {
  const n = worth.length, lead = Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let best = 0, taken = 0;
    for (let k = i; k < Math.min(i + 3, n); k++) {
      taken += worth[k];
      best = Math.max(best, taken - lead[k + 1]);
    }
    lead[i] = best;
  }
  return lead[0];
}
`,
    },
    {
      name: 'Returns what Ida has',
      js: `
function leadOfIda(worth) {
  const n = worth.length, points = Array(n + 1).fill(0);
  let rest = 0;
  for (let i = n - 1; i >= 0; i--) {
    rest += worth[i];
    points[i] = rest - Math.min(...points.slice(i + 1, i + 4));
  }
  return points[0];
}
`,
    },
    {
      name: 'Takes all when three or fewer are left',
      js: `
function leadOfIda(worth) {
  const n = worth.length, lead = Array(n + 1).fill(0);
  let all = 0;
  for (let i = n - 1; i >= 0; i--) {
    all += worth[i];
    if (n - i <= 3) { lead[i] = all; continue; }
    const one = worth[i], two = one + worth[i + 1], three = two + worth[i + 2];
    lead[i] = Math.max(one - lead[i + 1], two - lead[i + 2], three - lead[i + 3]);
  }
  return lead[0];
}
`,
    },
    {
      name: 'Adds the lead of the other one',
      js: `
function leadOfIda(worth) {
  const n = worth.length, lead = Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let best = -Infinity, taken = 0;
    for (let k = i; k < Math.min(i + 3, n); k++) {
      taken += worth[k];
      best = Math.max(best, taken + lead[k + 1]);
    }
    lead[i] = best;
  }
  return lead[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking as much as possible each time', text: 'A large sum now can open something larger for the other one. Every move has two sides: what you take, and what you leave in front.', wrong: 'Takes what is most right now', shows: { worth: [4, 2, 1, 7, 8] } },
    { title: 'Starting the maximum at 0', text: 'With bills in the box every move may cost something, and nobody is allowed to pass. A best value of 0 stands for “I take nothing”. Start with the first move, or with minus infinity.', wrong: 'Begins the best lead at 0', shows: { worth: [-6] } },
    { title: 'Grabbing the last envelopes', text: 'If up to three are left, one could take them all. But with a bill at the end it is better to take fewer and leave it to the other one.', wrong: 'Takes all when three or fewer are left', shows: { worth: [8, -3] } },
    { title: 'Mixing up points and lead', text: 'The points of a player and the lead are two different numbers. Inside the calculation either of them works, but `taken` minus something is only right with the lead of the other one.', wrong: 'Returns what Ida has', shows: { worth: [1, 2, 1, 9] } },
  ],
  questions: [
    { q: 'Why does one table serve both players?', a: 'Because the rules are the same for both, and both want a large lead. What counts is only which envelopes are left, not who took the others.' },
    { q: 'How do I find the best moves themselves?', a: 'Note for each place how many envelopes gave the best result. Then walk from the front: take that many, look at the note at the new front, and so on.' },
    { q: 'What if up to k envelopes may be taken?', a: 'Then the last k leads are needed instead of three, and each place takes k comparisons. With sums from the front and a queue for the maximum it goes without the factor k.' },
    { q: 'Is it always good to begin?', a: 'No. With 1, 2, 1, 9 Ida loses whatever she does: with one or two she opens the way for Paul, and if she takes three he gets the 9 alone.' },
  ],
  related: ['take-from-either-end', 'take-up-to-twice-as-many', 'rows-of-coins-only-from-the-ends', 'fewest-steps-down-to-one'],
}
