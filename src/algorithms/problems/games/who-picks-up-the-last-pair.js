const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const LINE = { type: 'row', label: 'socks on the line', index: false }
const NAMES = ['Mia', 'Jan']
const pairsIn = (socks) => { const left = []; let pairs = 0; for (const s of socks) if (left.at(-1) === s) { left.pop(); pairs++ } else left.push(s); return pairs }
const turns = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

export default {
  rank: 23016,
  title: 'Who picks up the last pair',
  known: ['Stack'],
  also: ['remove adjacent equal letters game', 'two players delete neighbouring duplicates', 'string game with pairs', 'odd number of moves'],
  level: 'easy',
  sections: ['strings', 'stacks-and-queues'],
  parts: { games: 'first-moves' },
  tags: ['stack', 'game theory', 'counting'],
  topics: [],
  about: 'Socks hang in a row. In turn, two children take a pair of neighbours with the same colour. Whoever gets the last pair wins.',

  task: [
    'Socks in many colours hang on a line, one beside the other. The text `socks` gives them from left to right, and each letter stands for a colour.',
    'Mia and Jan take turns, and Mia begins. In a turn you take off two socks of the same colour that hang right beside each other. Then the rest is pushed together, so that the socks to the left and right of the gap become neighbours. You have to take a pair if there is one. Whoever finds no pair in their turn has lost, so the one who picked up the last pair wins.',
    'Both play as well as they can. Return true if Mia wins, and false if Jan wins.',
  ],
  call: {
    name: 'miaWins',
    takes: { socks: { type: 'string', label: 'Socks on the line', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 10 } },
    gives: 'bool',
  },
  examples: [
    { in: { socks: 'rbbryyr' }, out: true, why: 'Mia takes b and b. Now two r hang side by side, and Jan takes them. Mia gets y and y, and a single r is left. Jan finds no pair.' },
    { in: { socks: 'uvvuw' }, out: false, why: 'Mia can only take v and v. That brings the two u together for Jan, and the w alone is no pair.' },
    { in: { socks: 'pqrqp' }, out: false, why: 'No two neighbours have the same colour. Mia cannot take anything and has lost at once.' },
  ],
  limits: [
    { is: '1 to 200,000 socks', so: 'Searching the whole line again after each pair takes up to 5 billion looks.' },
    { is: 'Small letters from a to z', so: 'There are up to 26 colours, and a colour may hang there any number of times.' },
  ],
  hints: [
    'Play `aabbb` in every possible way. How many pairs are taken each time?',
    'If the number of pairs does not depend on the choices, you need only play one game. Who takes the first, the third, the fifth pair?',
    'Go along the line from the left and keep the socks that have no partner yet. With which one of them can the next sock make a pair?',
  ],
  asks: {
    views: { socks: LINE },
    *steps({ socks }) {
      const draw = (say, cells, tone = {}) => ({ say, socks: { cells, tone } })
      yield draw('Seven socks hang on the line. Mia may take b and b, or y and y.', [...socks], { pair: [1, 2], now: [4, 5] })
      yield draw('The r on the left and the r in the middle have the same colour, but they are not neighbours yet.', [...socks], { bad: [0, 3] })
      yield draw('Say Mia takes the two b. The rest is pushed together, and now these two r hang side by side.', [...'rryyr'], { good: [0, 1] })
      yield draw('Jan takes them, and Mia takes the two y.', [...'yyr'], { pair: [0, 1] })
      yield draw('One sock is left. Jan finds no pair and has lost, so return true.', [...'r'], { bad: [0] })
    },
  },
  hidden: [
    { name: 'A single sock', in: { socks: 'k' }, breaks: 'Comparing with a neighbour that is not there. Mia has nothing to take and loses.' },
    { name: 'Three of a colour', in: { socks: 'ggg' }, breaks: 'Counting two pairs, the first with the second and the second with the third. The sock in the middle can only be taken once.', catches: ['Counts neighbours that are equal'] },
    { name: 'Four of a colour', in: { socks: 'hhhh' }, breaks: 'Believing that Mia wins as soon as she can take a pair. Jan gets the second one, and that is the last.', catches: ['Mia wins if there is a pair'] },
    { name: 'Two colours in turn', in: { socks: 'mnmnmnm' }, breaks: 'Counting the socks of each colour. There are four m and three n, but never two alike side by side.', catches: ['Counts the socks of each colour', 'Assumes that no sock is left over'] },
    { name: 'A new pair at the gap', in: { socks: 'kgbbgt' }, breaks: 'Counting only the pairs that hang there at the start. The two g meet when the b are gone.', catches: ['Counts only the pairs at the start'] },
    { name: 'Most of them stay', in: { socks: 'ffhkt' }, breaks: 'Halving the number of socks. Three of these five never find a partner.', catches: ['Assumes that no sock is left over'] },
    { name: 'Two nests side by side', in: { socks: 'cwwcxqssqx' }, breaks: 'Going back only one step after a pair is gone. On the right, three pairs open one after the other.', catches: ['Counts only the pairs at the start'] },
    { name: 'Seven of a colour', in: { socks: 'zzzzzzz' }, breaks: 'Counting each sock with both of its neighbours. That gives six pairs, but there are only three.', catches: ['Counts neighbours that are equal'] },
    { name: 'Far apart, never together', in: { socks: 'dabbcd' }, breaks: 'Thinking that the two d find each other at the end. Between them a and c are left, and they do not fit.', catches: ['Counts the socks of each colour'] },
    { name: 'Three thousand socks', size: 3000, make: (r, n) => ({ socks: r.word(n, 'rgb') }), breaks: 'A slip that only long rows show, for example when many pairs open one after the other.' },
    { name: 'Most socks, a large nest and a pair', size: 200000, make: (r, n) => ({ socks: nest(Math.max(1, (n >> 1) - 2)) + 'yy' }), want: ({ socks }) => (socks.length >> 1) % 2 === 1, breaks: 'Beginning the search at the left end again after each pair. The next one is always in the middle, 99,998 times.', catches: ['play-it-out: js, python', 'Counts only the pairs at the start'], near: ['play-it-out: java, cpp'] },
    { name: 'Most socks, all alike', size: 200000, make: (r, n) => ({ socks: 'e'.repeat(n) }), want: ({ socks }) => (socks.length >> 1) % 2 === 1, breaks: 'Trying every way to play. There are far too many, and all of them take 100,000 pairs.', catches: ['Mia wins if there is a pair', 'Counts neighbours that are equal'], near: ['play-it-out'] },
    { name: 'Most socks, by chance', size: 200000, make: 'random', breaks: 'Pushing 200,000 socks together by hand for each pair. With few colours there are very many pairs.', near: ['play-it-out'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ socks: r.word(n, n > 9 ? 'rgbw' : r.pick(['rg', 'rgb'])) }),
  worst: (n) => ({ socks: nest(Math.max(1, n >> 1)) }),

  approaches: [
    {
      id: 'play-it-out',
      name: 'Play one game to the end',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / 2 pairs are taken, and for each of them the search begins at the left end again. In a large nest that is n² / 8 looks, 5 billion for 200,000 socks.',
      idea: [
        'Search the line from the left for two neighbours with the same colour. Take them off, push the rest together and begin again. Count the pairs until none is left.',
        'Is it allowed to always take the first pair, when both play as well as they can? Yes, because nobody has a real choice here: every game on this line has the same number of pairs.',
        'Mia takes the first, the third, the fifth pair. So she picks up the last one if the number is odd.',
      ],
      right: [
        'Say two different pairs could be taken. If they have no sock in common, one of them is still there after the other is gone. If they share a sock, all three have the same colour, and the same row is left whichever two you take.',
        'So two different choices always lead to the same row again, after one more turn or at once. That is why the order never matters: in the end the same socks are left, and the same number of pairs is gone.',
      ],
      use: 'For short rows, and to convince yourself that the choice makes no difference.',
      views: { socks: LINE },
      *steps({ socks }) {
        const line = [...socks]
        let pairs = 0
        yield { at: 'begin', say: `${line.length === 1 ? 'One sock hangs' : `${line.length} socks hang`} on the line. No pair has been taken.`, vars: { pairs }, socks: { cells: [...line] } }
        for (;;) {
          const i = upTo(line.length - 1).find((k) => line[k] === line[k + 1]), who = NAMES[pairs % 2]
          if (i === undefined) {
            yield { at: ['search', 'end'], say: `${line.length ? 'No two neighbours are alike' : 'The line is empty'}. ${who} has nothing to take, and ${NAMES[1 - (pairs % 2)]} wins after ${turns(pairs)}. Return ${pairs % 2 === 1}.`, vars: { pairs }, socks: { cells: [...line], tone: { bad: upTo(line.length) } } }
            return pairs % 2 === 1
          }
          yield { at: 'search', say: `${who} looks from the left: ${i ? `the first two that are alike are ${line[i]} and ${line[i + 1]}` : `${line[0]} and ${line[1]} are alike at once`}.`, vars: { pairs }, socks: { cells: [...line], tone: { [pairs % 2 ? 'pair' : 'good']: [i, i + 1], gone: upTo(i) } } }
          const meet = i > 0 && i + 2 < line.length ? [line[i - 1], line[i + 2]] : null
          line.splice(i, 2); pairs++
          yield { at: 'take', say: `They are gone. ${meet ? `At the gap ${meet[0]} and ${meet[1]} are neighbours now.` : line.length ? 'The gap was at the end of the line, so nobody gets a new neighbour.' : 'Nothing is left.'}`, vars: { pairs }, socks: { cells: [...line], tone: meet ? { now: [i - 1, i] } : {} } }
        }
      },
      code: {
        python: `
def mia_wins(socks):
    line = list(socks)                           #@ begin
    pairs = 0                                    #@ begin
    while True:
        i = 0                                    #@ search
        while i + 1 < len(line) and line[i] != line[i + 1]:   #@ search
            i += 1
        if i + 1 >= len(line):                   #@ search
            return pairs % 2 == 1                #@ end
        del line[i:i + 2]                        #@ take
        pairs += 1                               #@ take
`,
        js: `
function miaWins(socks) {
  const line = [...socks];                       //@ begin
  let pairs = 0;                                 //@ begin
  while (true) {
    let i = 0;                                   //@ search
    while (i + 1 < line.length && line[i] !== line[i + 1]) {   //@ search
      i++;
    }
    if (i + 1 >= line.length) {                  //@ search
      return pairs % 2 === 1;                    //@ end
    }
    line.splice(i, 2);                           //@ take
    pairs++;                                     //@ take
  }
}
`,
        java: `
class Solution {
  static boolean miaWins(String socks) {
    StringBuilder line = new StringBuilder(socks);   //@ begin
    int pairs = 0;                               //@ begin
    while (true) {
      int i = 0;                                 //@ search
      while (i + 1 < line.length() && line.charAt(i) != line.charAt(i + 1)) {   //@ search
        i++;
      }
      if (i + 1 >= line.length()) {              //@ search
        return pairs % 2 == 1;                   //@ end
      }
      line.delete(i, i + 2);                     //@ take
      pairs++;                                   //@ take
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool miaWins(const string& socks) {
  string line = socks;                           //@ begin
  int pairs = 0;                                 //@ begin
  while (true) {
    size_t i = 0;                                //@ search
    while (i + 1 < line.size() && line[i] != line[i + 1]) {   //@ search
      i++;
    }
    if (i + 1 >= line.size()) {                  //@ search
      return pairs % 2 == 1;                     //@ end
    }
    line.erase(i, 2);                            //@ take
    pairs++;                                     //@ take
  }
}
`,
      },
    },
    {
      id: 'stack-of-single-socks',
      name: 'Keep the socks without a partner on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each sock is looked at once. It goes onto the stack once at most and comes off once at most.',
      idea: [
        'Every game has the same number of pairs, so choose the order that is easiest to follow: always take a pair as soon as you see it from the left.',
        'Keep all socks that have no partner yet on a stack. Among them no two neighbours are alike. So the next sock can only make a pair with the last one of them, the top of the stack.',
        'If the colours are the same, take the top away and count a pair. What was below it is the neighbour at the gap now, and the next sock is compared with that one. Otherwise the sock itself goes onto the stack.',
      ],
      right: 'After each sock the stack holds exactly what would hang on the line if all pairs up to there had been taken. No pair is left inside it, because a sock is only put down beside one of another colour. At the end it is a line without pairs, so the game is over. The pairs were all taken by the rules, and their number is the same as in any other game.',
      use: 'Always when things vanish in pairs and what lies outside moves together, as with brackets that open and close.',
      views: { socks: LINE, left: { type: 'stack', label: 'socks without a partner' } },
      *steps({ socks }) {
        const left = [], gone = []
        let pairs = 0
        yield { at: 'begin', say: 'Go along the line from the left. No sock is waiting for a partner yet.', vars: { pairs }, socks: { cells: [...socks] }, left: { cells: [] } }
        for (const [k, sock] of [...socks].entries()) {
          const top = left.at(-1), tone = { now: [k], gone: gone.map((x) => x) }
          if (top && top.sock === sock) {
            left.pop(); pairs++; gone.push(top.k, k)
            yield { at: ['look', 'pair'], say: `${sock} fits the ${sock} on top: pair ${pairs}, for ${NAMES[(pairs - 1) % 2]}. ${left.length ? `Now ${left.at(-1).sock} is on top.` : 'The stack is empty again.'}`, vars: { pairs }, socks: { cells: [...socks], tone: { gone: gone.slice(0, -2), [pairs % 2 ? 'good' : 'pair']: [top.k, k] } }, left: { cells: left.map((x) => x.sock) } }
          } else {
            left.push({ sock, k })
            yield { at: ['look', 'wait'], say: top ? `${sock} does not fit the ${top.sock} on top, so it waits there too.` : `The stack is empty, so ${sock} has to wait.`, vars: { pairs }, socks: { cells: [...socks], tone }, left: { cells: left.map((x) => x.sock), tone: { now: [left.length - 1] } } }
          }
        }
        yield { at: 'end', say: `${turns(pairs)}${pairs === 0 ? ' at all' : ''}: ${pairs % 2 ? 'an odd number, so Mia picks up the last one' : pairs ? 'an even number, so Jan picks up the last one' : 'Mia has nothing to take, so Jan wins'}. Return ${pairs % 2 === 1}.`, vars: { pairs }, socks: { cells: [...socks], tone: { gone, bad: left.map((x) => x.k) } }, left: { cells: left.map((x) => x.sock) } }
        return pairs % 2 === 1
      },
      code: {
        python: `
def mia_wins(socks):
    left = []                            #@ begin
    pairs = 0                            #@ begin
    for sock in socks:
        if left and left[-1] == sock:    #@ look
            left.pop()                   #@ pair
            pairs += 1                   #@ pair
        else:
            left.append(sock)            #@ wait
    return pairs % 2 == 1                #@ end
`,
        js: `
function miaWins(socks) {
  const left = [];                       //@ begin
  let pairs = 0;                         //@ begin
  for (const sock of socks) {
    if (left.length > 0 && left[left.length - 1] === sock) {   //@ look
      left.pop();                        //@ pair
      pairs++;                           //@ pair
    } else {
      left.push(sock);                   //@ wait
    }
  }
  return pairs % 2 === 1;                //@ end
}
`,
        java: `
class Solution {
  static boolean miaWins(String socks) {
    char[] left = new char[socks.length()];   //@ begin
    int size = 0, pairs = 0;             //@ begin
    for (char sock : socks.toCharArray()) {
      if (size > 0 && left[size - 1] == sock) {   //@ look
        size--;                          //@ pair
        pairs++;                         //@ pair
      } else {
        left[size++] = sock;             //@ wait
      }
    }
    return pairs % 2 == 1;               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool miaWins(const string& socks) {
  string left;                           //@ begin
  int pairs = 0;                         //@ begin
  for (char sock : socks) {
    if (!left.empty() && left.back() == sock) {   //@ look
      left.pop_back();                   //@ pair
      pairs++;                           //@ pair
    } else {
      left.push_back(sock);              //@ wait
    }
  }
  return pairs % 2 == 1;                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts only the pairs at the start',
      js: `
function miaWins(socks) {
  let pairs = 0;
  for (let i = 0; i + 1 < socks.length; i++) {
    if (socks[i] === socks[i + 1]) { pairs++; i++; }
  }
  return pairs % 2 === 1;
}
`,
    },
    {
      name: 'Counts neighbours that are equal',
      js: `
function miaWins(socks) {
  let pairs = 0;
  for (let i = 0; i + 1 < socks.length; i++) {
    if (socks[i] === socks[i + 1]) pairs++;
  }
  return pairs % 2 === 1;
}
`,
    },
    {
      name: 'Mia wins if there is a pair',
      js: `
function miaWins(socks) {
  for (let i = 0; i + 1 < socks.length; i++) {
    if (socks[i] === socks[i + 1]) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Counts the socks of each colour',
      js: `
function miaWins(socks) {
  const count = {};
  for (const sock of socks) count[sock] = (count[sock] || 0) + 1;
  let pairs = 0;
  for (const number of Object.values(count)) pairs += Math.floor(number / 2);
  return pairs % 2 === 1;
}
`,
    },
    {
      name: 'Assumes that no sock is left over',
      js: `
function miaWins(socks) {
  return Math.floor(socks.length / 2) % 2 === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only what hangs there at the start', text: 'When a pair is gone, its two neighbours meet and can be a new pair. Walk over the line once with a stack, and these pairs are found by themselves.', wrong: 'Counts only the pairs at the start', shows: { socks: 'kgbbgt' } },
    { title: 'Counting a sock in two pairs', text: 'Three socks of one colour have two places where neighbours are alike, but only one pair can be taken. After a pair, go on behind it.', wrong: 'Counts neighbours that are equal', shows: { socks: 'ggg' } },
    { title: 'Counting colours', text: 'Two socks of a colour are no pair as long as something hangs between them that never goes away. So their number alone says nothing.', wrong: 'Counts the socks of each colour', shows: { socks: 'mnmnmnm' } },
    { title: 'Searching for a clever move', text: 'The words “as well as they can” make you think of trying all moves. Before you do that, play a few short rows by hand and count the turns. Here they never change.' },
  ],
  questions: [
    { q: 'Why does it not matter how well they play?', a: 'Because each choice leads to the same number of pairs. The winner is known as soon as the socks hang on the line, and neither of them can change it.' },
    { q: 'Can I get the answer from what is left over?', a: 'Yes. If n socks were there and m are left on the stack, (n − m) / 2 pairs were taken. So you need not count them on the way.' },
    { q: 'Would it still work if three alike had to go at once?', a: 'Yes, with one change: the stack has to remember how many alike lie on top, and with the third one they all go. If two groups of three overlap, they have one colour, so the choice makes no difference there either.' },
    { q: 'Does it go without extra memory?', a: 'If you may change the line itself, yes. Use its front part as the stack: a second place marks the top, and each new sock is written there or the mark moves back.' },
  ],
  related: ['two-stones-in-every-row', 'break-the-bar-of-chocolate', 'copy-your-opponent', 'neighbours-of-your-own-colour'],
}

// One large nest: the only pair hangs in the middle, and when it is gone, the next one is there
function nest(half) {
  const left = upTo(half).map((i) => (i % 2 ? 'b' : 'a'))
  return left.join('') + left.toReversed().join('')
}
