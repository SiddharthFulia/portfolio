const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const NAMES = { R: 'rock', P: 'paper', S: 'scissors' }
const RING = 'RPS'
// 1 if the first one wins the round, -1 if the second one does, 0 for a draw
const round = (a, b) => [0, 1, -1][(RING.indexOf(a) - RING.indexOf(b) + 3) % 3]
// Two lists of signs in which the rounds end as wished
const signsFor = (r, ends) => {
  const a = ends.map(() => r.pick([...RING]))
  return { first: a.join(''), second: a.map((x, i) => RING[(RING.indexOf(x) - ends[i] + 3) % 3]).join('') }
}
const leadsOf = (first, second) => { let lead = 0; return [...first].map((a, i) => (lead += round(a, second[i]))) }
const rounds = (n) => (n === 1 ? '1 round' : `${n} rounds`)
const VIEWS = { first: { type: 'row', label: 'signs of the first', index: false }, second: { type: 'row', label: 'signs of the second', index: false }, lead: { type: 'row', label: 'lead after each round, minus for the second', index: false } }
const signed = (x) => (x < 0 ? `−${-x}` : x)
function picture(first, second, upto, tone = {}, leads = leadsOf(first, second)) {
  const cells = upTo(first.length), won = cells.filter((i) => i < upto && round(first[i], second[i]) > 0), lost = cells.filter((i) => i < upto && round(first[i], second[i]) < 0)
  return {
    first: { cells: [...first], tone: { ...tone, good: won.filter((i) => !(tone.now || []).includes(i)) } },
    second: { cells: [...second], tone: { ...tone, good: lost.filter((i) => !(tone.now || []).includes(i)) } },
    lead: { cells: cells.map((i) => (i < upto ? signed(leads[i]) : '')), tone },
  }
}
const told = (a, b) => (a === b ? `both show ${NAMES[a]}, a draw` : round(a, b) > 0 ? `${NAMES[a]} beats ${NAMES[b]}, a point for the first` : `${NAMES[b]} beat${b === 'S' ? '' : 's'} ${NAMES[a]}, a point for the second`).replace('scissors beats', 'scissors beat')

export default {
  rank: 23007,
  title: 'Rock, paper, scissors over many rounds',
  also: ['rock paper scissors winner', 'rock paper scissors score', 'round that settles the match', 'lead that cannot be caught up'],
  level: 'easy',
  sections: ['strings'],
  parts: { games: 'score-and-chance' },
  tags: ['simulation', 'counting', 'game theory'],
  topics: [],
  about: 'Two lists of signs are compared round by round. Who wins the match, and after which round was that settled?',

  task: [
    'Two pen friends play rock, paper, scissors by letter. Each of them writes down a sign for every round: R for rock, P for paper, S for scissors. Then both letters are opened and compared, round by round. Rock beats scissors, scissors beat paper, and paper beats rock. Equal signs are a draw and count for nobody. Whoever has won more rounds in the end wins the match.',
    'The signs are the texts `first` and `second`. Return two numbers. The first one is 1 or 2 for the friend who wins the match, or 0 if both have won equally many rounds.',
    'The second one says after how many rounds this was settled. Settled means that the first number stays the same, whatever signs the remaining rounds bring. A match that ends level is therefore settled only by its last round.',
  ],
  call: {
    name: 'matchResult',
    takes: {
      first: { type: 'string', label: 'Signs of the first friend', letters: 'RPS', lettersSay: 'only R, P and S', least: 1, upTo: 200000, most: 12 },
      second: { type: 'string', label: 'Signs of the second friend', letters: 'RPS', lettersSay: 'only R, P and S', least: 1, upTo: 200000, most: 12 },
    },
    gives: 'int[]',
    valid: ({ first, second }) => (first.length === second.length ? undefined : 'Both friends need a sign for every round.'),
  },
  examples: [
    { in: { first: 'RSPPRSR', second: 'SPPRRRS' }, out: [1, 5], why: 'After round 5 the first friend leads by 3, and only 2 rounds are left. One round earlier it was 3 with 3 left, so the match could still have ended level.' },
    { in: { first: 'PPPPP', second: 'SSSSS' }, out: [2, 3], why: 'After 3 rounds the second friend leads by 3, and the other one can win 2 more at most.' },
    { in: { first: 'SPR', second: 'PSR' }, out: [0, 3], why: 'Each has won one round. With another last round one of them would have won the match.' },
  ],
  limits: [
    { is: '1 to 200,000 rounds', so: 'Counting all rounds so far again after each round takes up to 20 billion comparisons.' },
    { is: 'Both texts are equally long, with only R, P and S', so: 'There are nine possible rounds: three draws, and three wins for each side.' },
  ],
  hints: [
    'Forget the second number at first. How do you find out who wins a single round, and who the whole match?',
    'Suppose one friend leads by 4 and 3 rounds are left. Can the other one still catch up? And with 4 rounds left?',
    'You need only one number while you read: the lead. It changes by at most 1 in every round.',
  ],
  asks: {
    views: VIEWS,
    *steps({ first, second }) {
      const show = (say, upto, tone) => ({ say, ...picture(first, second, upto, tone) })
      yield show('Seven rounds. In each one the two signs that stand below each other are compared.', 0)
      yield show('Round 1: rock beats scissors. The first friend leads by 1.', 1, { now: [0] })
      yield show('Round 3: two papers, a draw. The lead stays at 2.', 3, { now: [2] })
      yield show('After round 4 the lead is 3, but 3 rounds are left. The second friend could still win all of them and get level.', 4, { now: [3], pair: [4, 5, 6] })
      yield show('After round 5 the lead is 3 with 2 rounds left. Nobody can turn that any more. Return 1 and 5.', 5, { now: [4], pair: [5, 6] })
      yield show('That the second friend wins round 6 changes nothing. The match was settled before.', 7, { now: [5] })
    },
  },
  hidden: [
    { name: 'A single round', in: { first: 'P', second: 'R' }, breaks: 'Asking for a lead of 2 or more. After the only round no others are left, so a lead of 1 is enough.' },
    { name: 'Nothing but draws', in: { first: 'RPSSR', second: 'RPSSR' }, breaks: 'Counting a draw for one of the two. A draw is a point for nobody, and the match stays open to the end.', catches: ['Gives every draw to the second friend'] },
    { name: 'The ring closes', in: { first: 'RRRR', second: 'SSSS' }, breaks: 'Numbering the signs 0, 1, 2 and letting the larger number win. Rock has 0, scissors have 2, and still rock wins.', catches: ['Forgets that rock beats scissors'] },
    { name: 'As much lead as rounds left', in: { first: 'PSPR', second: 'RPSP' }, breaks: 'Calling the match settled as soon as the lead equals the rounds that are left. Here it still ends level.', catches: ['Is content with a lead as large as the rest'] },
    { name: 'Draws shorten the way', in: { first: 'RSSRPP', second: 'SPSRPP' }, breaks: 'Waiting until somebody has won more than half of all rounds. With many draws two wins are enough.', catches: ['Waits for more than half of all rounds'] },
    { name: 'The lead changes hands', in: { first: 'RPSPSR', second: 'PSRRPS' }, breaks: 'Reading the result from the first rounds. The second friend begins with three wins, and then the other one catches up.' },
    { name: 'Ahead all the time', in: { first: 'SRRPP', second: 'PRRPR' }, breaks: 'Returning the round from which the winner was always ahead. At that time nobody knew the signs to come.', catches: ['Uses rounds that are still to come'] },
    { name: 'Longest match, all draws', size: 200000, make: (r, n) => signsFor(r, Array(n).fill(0)), want: ({ first }) => [0, first.length], breaks: 'Counting from the start after every round. No early end helps here, and that makes 20 billion comparisons.', catches: ['count-again', 'Gives every draw to the second friend'] },
    { name: 'Longest match, settled by the last round', size: 200000, make: (r, n) => signsFor(r, upTo(n).map((i) => (i === n - 1 || (i === 0 && n % 2) ? 0 : (n - i) % 2 ? -1 : 1))), want: ({ first }) => [1, first.length], breaks: 'Believing in a lead of 1 when one round is left. The match could still have ended level.', catches: ['count-again', 'Is content with a lead as large as the rest', 'Uses rounds that are still to come'] },
    { name: 'Longest match, draws first, then wins', size: 200000, make: (r, n) => signsFor(r, upTo(n).map((i) => (i < Math.floor(0.6 * n) ? 0 : 1))), want: ({ first }) => [1, Math.floor((first.length + Math.floor(0.6 * first.length)) / 2) + 1], breaks: 'Waiting for more than half of all rounds, or reading to the end. After 160,001 rounds it is settled.', catches: ['count-again', 'Waits for more than half of all rounds', 'Forgets that rock beats scissors', 'Is content with a lead as large as the rest'] },
    { name: 'Longest match by chance', size: 200000, make: 'random', breaks: 'Too much work for each round. With signs by chance the lead stays small, and the match is open for a long time.', catches: ['count-again'] },
  ],
  random: (r, n = r.int(1, 12)) => signsFor(r, upTo(n).map(() => r.pick(n > 12 ? [-1, 0, 1] : [-1, 0, 1, 1]))),
  worst: (n) => ({ first: 'R'.repeat(n), second: 'R'.repeat(n) }),

  approaches: [
    {
      id: 'count-again',
      name: 'Count again after every round',
      time: 'O(n²)', space: 'O(1)',
      cost: 'After round k it compares k pairs of signs. Over n rounds that adds up to about n² / 2, which is 20 billion for 200,000 rounds.',
      idea: [
        'Write down which sign beats which one. With that you can count the points of both friends for the first rounds of the match.',
        'Do this for 1 round, for 2 rounds, for 3 and so on. Each time compare the lead with the number of rounds that are left.',
        'Stop as soon as the lead is larger. If that never happens, both have won equally many rounds.',
      ],
      right: 'In the remaining rounds the one behind can gain at most one point per round. If the lead is larger than their number, even that is not enough. If it is not larger, winning all of them would at least make the match level. So the first round with a larger lead is the one that settles it.',
      use: 'For a short match. It is also a good answer to check a faster one with.',
      views: VIEWS,
      *steps({ first, second }) {
        const n = first.length, leads = leadsOf(first, second)
        yield { at: 'begin', say: `${rounds(n)} in all. After each one count the points from the start and ask whether the lead can still be caught up.`, vars: {}, ...picture(first, second, 0) }
        for (let played = 1; played <= n; played++) {
          const mine = [...first].slice(0, played), one = mine.filter((a, i) => round(a, second[i]) > 0).length, two = mine.filter((a, i) => round(a, second[i]) < 0).length, left = n - played, done = Math.abs(one - two) > left
          yield {
            at: done ? ['count', 'ask', 'found'] : ['count', 'ask'], vars: { one, two, left },
            say: `Count ${rounds(played)}: ${one} to ${two}, with ${left || 'none'} left. ${done ? `A lead of ${Math.abs(one - two)} cannot be caught up: return ${one > two ? 1 : 2} and ${played}.` : one === two ? 'Nobody leads.' : `A lead of ${Math.abs(one - two)} can still be caught up.`}`,
            ...picture(first, second, played, { now: upTo(played) }, leads),
          }
          if (done) return [one > two ? 1 : 2, played]
        }
        yield { at: 'level', say: `All rounds are played and nobody leads. Return 0 and ${n}.`, vars: {}, ...picture(first, second, n, {}, leads) }
        return [0, n]
      },
      code: {
        python: `
def match_result(first, second):
    beats = {"R": "S", "S": "P", "P": "R"}           #@ begin
    n = len(first)                                   #@ begin
    for played in range(1, n + 1):
        one = two = 0                                #@ count
        for i in range(played):                      #@ count
            if beats[first[i]] == second[i]:         #@ count
                one += 1
            elif beats[second[i]] == first[i]:
                two += 1
        left = n - played                            #@ ask
        if abs(one - two) > left:                    #@ ask
            return [1 if one > two else 2, played]   #@ found
    return [0, n]                                    #@ level
`,
        js: `
function matchResult(first, second) {
  const beats = { R: 'S', S: 'P', P: 'R' };          //@ begin
  const n = first.length;                            //@ begin
  for (let played = 1; played <= n; played++) {
    let one = 0, two = 0;                            //@ count
    for (let i = 0; i < played; i++) {               //@ count
      if (beats[first[i]] === second[i]) one++;      //@ count
      else if (beats[second[i]] === first[i]) two++;
    }
    const left = n - played;                         //@ ask
    if (Math.abs(one - two) > left) {                //@ ask
      return [one > two ? 1 : 2, played];            //@ found
    }
  }
  return [0, n];                                     //@ level
}
`,
        java: `
class Solution {
  static boolean beats(char a, char b) {
    return a == 'R' && b == 'S' || a == 'S' && b == 'P' || a == 'P' && b == 'R';
  }

  static int[] matchResult(String first, String second) {
    int n = first.length();                          //@ begin
    for (int played = 1; played <= n; played++) {
      int one = 0, two = 0;                          //@ count
      for (int i = 0; i < played; i++) {             //@ count
        if (beats(first.charAt(i), second.charAt(i))) one++;   //@ count
        else if (beats(second.charAt(i), first.charAt(i))) two++;
      }
      int left = n - played;                         //@ ask
      if (Math.abs(one - two) > left) {              //@ ask
        return new int[] {one > two ? 1 : 2, played};   //@ found
      }
    }
    return new int[] {0, n};                         //@ level
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

bool beats(char a, char b) {
  return (a == 'R' && b == 'S') || (a == 'S' && b == 'P') || (a == 'P' && b == 'R');
}

vector<int> matchResult(const string& first, const string& second) {
  int n = first.size();                              //@ begin
  for (int played = 1; played <= n; played++) {
    int one = 0, two = 0;                            //@ count
    for (int i = 0; i < played; i++) {               //@ count
      if (beats(first[i], second[i])) one++;         //@ count
      else if (beats(second[i], first[i])) two++;
    }
    int left = n - played;                           //@ ask
    if (abs(one - two) > left) {                     //@ ask
      return {one > two ? 1 : 2, played};            //@ found
    }
  }
  return {0, n};                                     //@ level
}
`,
      },
    },
    {
      id: 'keep-the-lead',
      name: 'Keep the lead, and let a remainder judge',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each round is looked at once, and only the lead is remembered. 200,000 rounds take 200,000 small steps.',
      idea: [
        'The points of both friends are not needed, only their difference. It goes up by 1, down by 1 or stays, and then it is compared with the rounds that are left.',
        'The signs stand in a ring: each one beats the one before it. Number them rock 0, paper 1, scissors 2. Then the difference of the two numbers, as a remainder of 3, tells everything: 0 is a draw, 1 a win for the first, 2 a win for the second.',
      ],
      right: 'Paper minus rock and scissors minus paper are 1, and rock minus scissors is −2, which has the remainder 1 as well. These are the three rounds the first friend wins. Swapped, they leave 2. So the lead is right after every round, and the first round in which it is larger than the rest settles the match.',
      use: 'Whenever a result is read piece by piece, for example votes that are still being counted. A lead above the open votes decides.',
      views: VIEWS,
      *steps({ first, second }) {
        const n = first.length, leads = leadsOf(first, second)
        let lead = 0
        yield { at: 'begin', say: `The lead begins at 0. A plus is for the first friend, a minus for the second. ${rounds(n)} are to be read.`.replace('1 round are', '1 round is'), vars: { lead }, ...picture(first, second, 0) }
        for (let i = 0; i < n; i++) {
          lead = leads[i]
          const left = n - i - 1, done = Math.abs(lead) > left, rest = (RING.indexOf(first[i]) - RING.indexOf(second[i]) + 3) % 3
          yield {
            at: done ? ['judge', 'ask', 'found'] : ['judge', 'ask'], vars: { rest, lead, left },
            say: `Round ${i + 1}: ${told(first[i], second[i])}. Lead ${signed(lead)}, ${left || 'none'} left${done ? `, so it is settled. Return ${lead > 0 ? 1 : 2} and ${i + 1}.` : ', still open.'}`,
            ...picture(first, second, i + 1, { now: [i] }, leads),
          }
          if (done) return [lead > 0 ? 1 : 2, i + 1]
        }
        yield { at: 'level', say: `After the last round the lead is 0. The match ends level: return 0 and ${n}.`, vars: { lead }, ...picture(first, second, n, {}, leads) }
        return [0, n]
      },
      code: {
        python: `
def match_result(first, second):
    number = {"R": 0, "P": 1, "S": 2}
    n = len(first)
    lead = 0                                         #@ begin
    for i in range(n):
        rest = (number[first[i]] - number[second[i]]) % 3   #@ judge
        if rest == 1:                                #@ judge
            lead += 1
        elif rest == 2:
            lead -= 1
        left = n - i - 1                             #@ ask
        if abs(lead) > left:                         #@ ask
            return [1 if lead > 0 else 2, i + 1]     #@ found
    return [0, n]                                    #@ level
`,
        js: `
function matchResult(first, second) {
  const number = { R: 0, P: 1, S: 2 };
  const n = first.length;
  let lead = 0;                                      //@ begin
  for (let i = 0; i < n; i++) {
    const rest = (number[first[i]] - number[second[i]] + 3) % 3;   //@ judge
    if (rest === 1) lead++;                          //@ judge
    else if (rest === 2) lead--;
    const left = n - i - 1;                          //@ ask
    if (Math.abs(lead) > left) {                     //@ ask
      return [lead > 0 ? 1 : 2, i + 1];              //@ found
    }
  }
  return [0, n];                                     //@ level
}
`,
        java: `
class Solution {
  static int[] matchResult(String first, String second) {
    int n = first.length();
    int lead = 0;                                    //@ begin
    for (int i = 0; i < n; i++) {
      int a = "RPS".indexOf(first.charAt(i));        //@ judge
      int b = "RPS".indexOf(second.charAt(i));       //@ judge
      int rest = (a - b + 3) % 3;                    //@ judge
      if (rest == 1) lead++;                         //@ judge
      else if (rest == 2) lead--;
      int left = n - i - 1;                          //@ ask
      if (Math.abs(lead) > left) {                   //@ ask
        return new int[] {lead > 0 ? 1 : 2, i + 1};  //@ found
      }
    }
    return new int[] {0, n};                         //@ level
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

vector<int> matchResult(const string& first, const string& second) {
  const string signs = "RPS";
  int n = first.size();
  int lead = 0;                                      //@ begin
  for (int i = 0; i < n; i++) {
    int a = signs.find(first[i]);                    //@ judge
    int b = signs.find(second[i]);                   //@ judge
    int rest = (a - b + 3) % 3;                      //@ judge
    if (rest == 1) lead++;                           //@ judge
    else if (rest == 2) lead--;
    int left = n - i - 1;                            //@ ask
    if (abs(lead) > left) {                          //@ ask
      return {lead > 0 ? 1 : 2, i + 1};              //@ found
    }
  }
  return {0, n};                                     //@ level
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Is content with a lead as large as the rest',
      js: `
function matchResult(first, second) {
  const beats = { R: 'S', S: 'P', P: 'R' }, n = first.length;
  let lead = 0;
  for (let i = 0; i < n; i++) {
    if (beats[first[i]] === second[i]) lead++;
    else if (beats[second[i]] === first[i]) lead--;
    if (lead !== 0 && Math.abs(lead) >= n - i - 1) return [lead > 0 ? 1 : 2, i + 1];
  }
  return [0, n];
}
`,
    },
    {
      name: 'Uses rounds that are still to come',
      js: `
function matchResult(first, second) {
  const beats = { R: 'S', S: 'P', P: 'R' }, n = first.length;
  let lead = 0, settled = n;
  for (let i = 0; i < n; i++) {
    if (beats[first[i]] === second[i]) { lead++; if (lead === 1) settled = i + 1; }
    else if (beats[second[i]] === first[i]) { lead--; if (lead === -1) settled = i + 1; }
  }
  return lead === 0 ? [0, n] : [lead > 0 ? 1 : 2, settled];
}
`,
    },
    {
      name: 'Waits for more than half of all rounds',
      js: `
function matchResult(first, second) {
  const beats = { R: 'S', S: 'P', P: 'R' }, n = first.length;
  let one = 0, two = 0;
  for (let i = 0; i < n; i++) {
    if (beats[first[i]] === second[i]) one++;
    else if (beats[second[i]] === first[i]) two++;
    if (one > n / 2) return [1, i + 1];
    if (two > n / 2) return [2, i + 1];
  }
  return [one > two ? 1 : one < two ? 2 : 0, n];
}
`,
    },
    {
      name: 'Gives every draw to the second friend',
      js: `
function matchResult(first, second) {
  const beats = { R: 'S', S: 'P', P: 'R' }, n = first.length;
  let lead = 0;
  for (let i = 0; i < n; i++) {
    if (beats[first[i]] === second[i]) lead++;
    else lead--;
    if (Math.abs(lead) > n - i - 1) return [lead > 0 ? 1 : 2, i + 1];
  }
  return [0, n];
}
`,
    },
    {
      name: 'Forgets that rock beats scissors',
      js: `
function matchResult(first, second) {
  const number = { R: 0, P: 1, S: 2 }, n = first.length;
  let lead = 0;
  for (let i = 0; i < n; i++) {
    lead += Math.sign(number[first[i]] - number[second[i]]);
    if (Math.abs(lead) > n - i - 1) return [lead > 0 ? 1 : 2, i + 1];
  }
  return [0, n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when the lead equals the rest', text: 'With a lead of 3 and 3 rounds left the match can still end level, and then the first number would be 0. Only a lead that is larger than the rest settles it.', wrong: 'Is content with a lead as large as the rest', shows: { first: 'PSPR', second: 'RPSP' } },
    { title: 'Judging with what comes later', text: 'The winner may have been ahead since round 1, but that is only known at the end. Settled means that even the worst remaining rounds could not change the result.', wrong: 'Uses rounds that are still to come', shows: { first: 'SRRPP', second: 'PRRPR' } },
    { title: 'Waiting for more than half of the rounds', text: 'This rule is right only if there are no draws. Every draw uses up a round without giving a point, so fewer wins are enough.', wrong: 'Waits for more than half of all rounds', shows: { first: 'RSSRPP', second: 'SPSRPP' } },
    { title: 'A remainder below 0', text: 'In Python −2 % 3 is 1, but in JavaScript, Java and C++ it is −2. Add 3 before you take the remainder, otherwise rock against scissors falls through all cases.', wrong: 'Forgets that rock beats scissors', shows: { first: 'RRRR', second: 'SSSS' } },
  ],
  questions: [
    { q: 'Can a settled match become open again?', a: 'No. In the next round the lead shrinks by at most 1, and the number of rounds left shrinks by exactly 1. So a lead that was larger than the rest stays larger, and the first such round is the answer.' },
    { q: 'Why is a level match settled only at the very end?', a: 'Before the last round the lead is then 1, 0 or −1, and one round is left. A different last round would give another result. So the second number is the number of all rounds.' },
    { q: 'Does the remainder work with five signs?', a: 'Yes, if they stand in a ring in the right order. Give them the numbers 0 to 4, and let a sign win if the difference has the remainder 1 or 3 when divided by 5. Then each sign beats two others and loses to two.' },
    { q: 'How should one play to lose as little as possible?', a: 'Choose each sign with the same chance, a third, and without any pattern. Then nobody can do better against you than a level match on average. Your own gain is 0 on average too.' },
    { q: 'Where else is such a lead used?', a: 'On an election evening a result is called safe when the lead is larger than the number of votes not counted yet. Programs that compare long lists stop early for the same reason.' },
  ],
  related: ['which-die-wins-more-often', 'win-as-many-duels-as-possible', 'who-has-won-in-noughts-and-crosses', 'numbers-up-to-a-total'],
}
