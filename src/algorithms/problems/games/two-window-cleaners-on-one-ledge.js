const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const LEDGE = { type: 'row', label: 'the windows along the ledge', index: false }
// The windows with their numbers, and the two cleaners as pointers
const ledge = (windows, ida, otto, tone = {}, span) => ({ cells: upTo(windows).map((i) => i + 1), at: { ida: ida - 1, otto: otto - 1 }, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((f) => f - 1)])), span: span ? { distance: [Math.min(ida, otto) - 1, Math.max(ida, otto) - 1] } : {} })
const free = (windows, from, other) => [from - 1, from + 1].filter((f) => f >= 1 && f <= windows && f !== other)

export default {
  rank: 23009,
  title: 'Two window cleaners on one ledge',
  known: ['Parity', 'Invariant'],
  also: ['two players on a line', 'opposition of two kings', 'two people on a narrow path', 'game with an even distance'],
  level: 'easy',
  parts: { games: 'first-moves' },
  tags: ['game theory', 'maths', 'simulation'],
  topics: [],
  about: 'Two window cleaners share a narrow ledge and cannot pass each other. Each move is one window, and whoever is stuck has lost. Who wins?',

  task: [
    'High up on a house a narrow ledge runs past `windows` windows in a row, numbered from 1. Ida cleans at the window `ida`, and Otto at another window `otto`. After work they play a game up there. They take turns, and Ida begins.',
    'In a turn you step to the next window on your left or on your right. Standing still is not allowed. The ledge ends at the first and at the last window, and it is too narrow for two: nobody can step to the window of the other one or get past. Whoever has to step and cannot has lost.',
    'Both play as well as they can. Return true if Ida wins, and false if Otto wins.',
  ],
  call: {
    name: 'idaWins',
    takes: {
      windows: { type: 'long', label: 'Windows along the ledge', min: 2, max: 1000000000000000, most: 12 },
      ida: { type: 'long', label: 'Window at which Ida stands', min: 1, max: 1000000000000000, most: 12 },
      otto: { type: 'long', label: 'Window at which Otto stands', min: 1, max: 1000000000000000, most: 12 },
    },
    gives: 'bool',
    valid: ({ windows, ida, otto }) => (ida > windows || otto > windows ? 'Both have to stand at one of the windows.' : ida === otto ? 'The two need different windows.' : undefined),
  },
  examples: [
    { in: { windows: 7, ida: 3, otto: 5 }, out: true, why: 'Ida steps to 4. Otto has to go back to 6, Ida follows to 5, Otto goes to 7, and Ida to 6. Now Otto stands at the end of the ledge and cannot step anywhere.' },
    { in: { windows: 8, ida: 6, otto: 1 }, out: false, why: 'Otto stands at the end of the ledge, and still he wins. Whatever Ida does, he can answer by coming closer, until she is stuck at window 8.' },
    { in: { windows: 6, ida: 4, otto: 3 }, out: false, why: 'Ida has to go to 5, then to 6, and Otto follows each time.' },
  ],
  limits: [
    { is: '2 to 1,000,000,000,000,000 windows', so: 'No house is that long, but the rule has to hold. Playing step by step would take weeks. The numbers fit into 64 bits, not into 32.' },
    { is: 'The two stand at different windows', so: 'At the start they may already be neighbours, and either of them can be the one on the left.' },
  ],
  hints: [
    'When exactly is a player stuck? Draw it. Where does the other one stand then?',
    'Write down the distance between the two before each step of a game, say 2, 1, 2, 1. What does a single step do to it?',
    'If a player can only be stuck at one certain distance, which players ever see that distance on their turn?',
  ],
  asks: {
    views: { ledge: LEDGE },
    *steps({ windows, ida, otto }) {
      yield { say: `Seven windows. Ida stands at window ${ida}, Otto at window ${otto}.`, ledge: ledge(windows, ida, otto) }
      yield { say: 'Ida begins and has to step to a neighbouring window, to 2 or to 4.', ledge: ledge(windows, ida, otto, { now: [2, 4] }) }
      yield { say: 'Say Ida goes to 4. Now Otto has only one window left to go to, because he cannot get past her.', ledge: ledge(windows, 4, 5, { bad: [4], now: [6] }) }
      yield { say: 'This is how the game ends. It is Otto’s turn at the end of the ledge, and the only window beside him is taken.', ledge: ledge(windows, 6, 7, { bad: [6, 7] }) }
      yield { say: 'Who will be the one that is stuck, if both play as well as they can? Here it is Otto, so return true.', ledge: ledge(windows, ida, otto, { good: [ida] }) }
    },
  },
  hidden: [
    { name: 'Two windows only', in: { windows: 2, ida: 2, otto: 1 }, breaks: 'Giving the win to the one who begins. Ida has no free window at all here and has lost at once.' },
    { name: 'Side by side, with room to run', in: { windows: 9, ida: 4, otto: 5 }, breaks: 'Thinking that Ida is safe as long as there is room behind. Otto follows step by step to the end of the ledge.', catches: ['Lets Ida run away from the neighbouring window', 'Only asks whether Ida can move now'] },
    { name: 'Ida begins at the very end', in: { windows: 8, ida: 1, otto: 7 }, breaks: 'Counting the room behind each of them. Ida has none and wins all the same, by coming closer with each step.', catches: ['The one with more room behind wins'] },
    { name: 'Otto stands further to the right', in: { windows: 6, ida: 1, otto: 4 }, breaks: 'Taking `ida - otto` without its sign. 1 − 4 is −3, and its remainder by 2 is −1 in most languages, not 1.', catches: ['Forgets that a remainder can be negative'] },
    { name: 'The other way round', in: { windows: 6, ida: 5, otto: 2 }, breaks: 'A rule that only asks whether there is a free window for the first move. Ida has two of them and loses.', catches: ['Only asks whether Ida can move now'] },
    { name: 'An even number of windows', in: { windows: 4, ida: 2, otto: 4 }, breaks: 'Looking at the length of the ledge. The game does not use up windows, so their number says nothing.', catches: ['Counts the windows'] },
    { name: 'One at each end', in: { windows: 11, ida: 11, otto: 1 }, breaks: 'Believing that whoever stands at an end is bound to lose. Ida begins at one and wins, because the distance is 10.', catches: ['The one with more room behind wins'] },
    { name: 'A ledge of medium length', size: 50001, make: (r, n) => { const ida = r.int(1, n - 2); return { windows: n, ida, otto: ida + 2 } }, breaks: 'Comparing who has the longer way to an end. Nobody is near one here, and the distance of 2 decides.' },
    { name: 'Longest ledge, chased from end to end', size: 1000000000000000, make: (r, n) => ({ windows: n, ida: 2, otto: 1 }), want: () => false, breaks: 'Playing the game step by step. Ida goes along the whole ledge, and Otto follows her at every window.', catches: ['play-one-game', 'Lets Ida run away from the neighbouring window'] },
    { name: 'Longest ledge, far apart', size: 1000000000000000, make: (r, n) => ({ windows: n, ida: n, otto: 2 - (n % 2) }), want: () => true, breaks: 'Playing it out once more. The two need nearly the whole ledge until they meet.', catches: ['play-one-game'] },
  ],
  random: (r, n = r.int(2, 10)) => { const ida = r.int(1, n), step = r.int(1, n - 1); return { windows: n, ida, otto: ((ida - 1 + step) % n) + 1 } },
  worst: (n) => ({ windows: n, ida: 2, otto: 1 }),

  approaches: [
    {
      id: 'play-one-game',
      name: 'Play one game to the end',
      time: 'O(n)', space: 'O(1)',
      cost: 'With n windows one of them may be chased from one end to the other, which takes up to 2n steps. For a million times a billion windows that is three weeks at a billion steps a second.',
      idea: [
        'Play one game with a fixed way to move. If a free window lies between the two, step closer. If not, step back. If that is not possible either, you have lost.',
        'It looks careless to play only one game. But in this game no finished game can end differently from another one.',
      ],
      right: [
        'A player is stuck only when the other one stands right beside and the ledge ends behind. The distance is 1 then, an odd number. Each move changes the distance by one, so it is odd and even in turns. That means one player sees only odd distances and the other one only even ones, and the second can never be stuck.',
        'This player can also force the end. An even distance is at least 2, so there is always a free window to step closer. Each such step takes one window away from the side on which the other one stands, and that side has only so many windows.',
      ],
      use: 'To get a feeling for the game, or to check a rule on short ledges.',
      views: { ledge: LEDGE },
      *steps({ windows, ida, otto }) {
        let mover = ida, other = otto, idas = true
        const told = { back: 0, closer: 0 }
        const draw = (at, say, tone, vars = { mover, other }) => ({ at, say, vars, ledge: ledge(windows, idas ? mover : other, idas ? other : mover, tone) })
        const name = (isIda) => (isIda ? 'Ida' : 'Otto')
        yield draw('begin', `Ida stands on ${ida}, Otto on ${otto}. Ida has to move first.`, { now: [mover] })
        for (;;) {
          const closer = other > mover ? 1 : -1, back = mover + closer === other, to = mover + (back ? -closer : closer)
          if (to < 1 || to > windows) {
            yield draw(['turn', 'back', 'end'], `${name(idas)} stands at the end of the ledge, and ${name(!idas)} is right beside. No free window is left, so ${name(!idas)} wins.`, { bad: [mover], good: [other] })
            return !idas
          }
          const was = mover
          mover = other; other = to; idas = !idas
          yield draw(['turn', ...(back ? ['back'] : []), 'swap'], back ? (told.back++ ? `${name(!idas)} has to step back again, to ${to}.` : `${name(idas)} stands right beside ${name(!idas)}, who has to step back, from ${was} to ${to}.`) : told.closer++ ? `${name(!idas)} ${Math.abs(mover - was) === 2 ? 'closes the gap' : 'comes closer'}, from ${was} to ${to}.` : `A free window lies between them, so ${name(!idas)} can come closer and goes from ${was} to ${to}.`, { now: [to], gone: [was] })
        }
      },
      code: {
        python: `
def ida_wins(windows, ida, otto):
    mover, other = ida, otto                  #@ begin
    ida_moves = True                          #@ begin
    while True:
        step = 1 if other > mover else -1     #@ turn
        if mover + step == other:             #@ turn
            step = -step                      #@ back
        if not 1 <= mover + step <= windows:   #@ turn
            return not ida_moves              #@ end
        mover, other = other, mover + step    #@ swap
        ida_moves = not ida_moves             #@ swap
`,
        js: `
function idaWins(windows, ida, otto) {
  let mover = ida, other = otto;                       //@ begin
  let idaMoves = true;                                 //@ begin
  while (true) {
    let step = other > mover ? 1 : -1;                 //@ turn
    if (mover + step === other) step = -step;          //@ turn back
    const to = mover + step;                           //@ turn
    if (to < 1 || to > windows) return !idaMoves;       //@ turn end
    mover = other;                                     //@ swap
    other = to;                                        //@ swap
    idaMoves = !idaMoves;                              //@ swap
  }
}
`,
        java: `
class Solution {
  static boolean idaWins(long windows, long ida, long otto) {
    long mover = ida, other = otto;                    //@ begin
    boolean idaMoves = true;                           //@ begin
    while (true) {
      int step = other > mover ? 1 : -1;               //@ turn
      if (mover + step == other) step = -step;         //@ turn back
      long to = mover + step;                          //@ turn
      if (to < 1 || to > windows) return !idaMoves;     //@ turn end
      mover = other;                                   //@ swap
      other = to;                                      //@ swap
      idaMoves = !idaMoves;                            //@ swap
    }
  }
}
`,
        cpp: `
bool idaWins(long long windows, long long ida, long long otto) {
  long long mover = ida, other = otto;                 //@ begin
  bool idaMoves = true;                                //@ begin
  while (true) {
    int step = other > mover ? 1 : -1;                 //@ turn
    if (mover + step == other) step = -step;           //@ turn back
    long long to = mover + step;                       //@ turn
    if (to < 1 || to > windows) return !idaMoves;       //@ turn end
    mover = other;                                     //@ swap
    other = to;                                        //@ swap
    idaMoves = !idaMoves;                              //@ swap
  }
}
`,
      },
    },
    {
      id: 'even-or-odd-distance',
      name: 'Ask whether the distance is even',
      time: 'O(1)', space: 'O(1)',
      cost: 'One subtraction and one remainder, however long the ledge is.',
      idea: [
        'Forget where the two stand and look only at the distance between them. From window 3 to window 5 it is 2, and between neighbours it is 1.',
        'Every move makes the distance one larger or one smaller. So if Ida sees an even number now, Otto will see an odd one, then Ida an even one, and so on to the end.',
        'The one who is stuck has the other one right beside: distance 1. That is odd. So Ida wins exactly if the distance is even at the start.',
      ],
      right: 'Nobody can change who sees the odd distances, because a move can neither leave the distance as it is nor change it by two. The player with the even ones always finds a free window, the one towards the other player. If that player keeps stepping closer, the other one runs out of windows sooner or later and is stuck.',
      use: 'Whenever a game has a quantity that changes between odd and even with each move. Look for it before you search through positions.',
      views: { ledge: LEDGE, turns: { type: 'grid', look: 'table', label: 'distance before a move' } },
      *steps({ windows, ida, otto }) {
        const distance = Math.abs(ida - otto), even = distance % 2 === 0, winner = even ? 'Ida' : 'Otto', loser = even ? 'Otto' : 'Ida'
        const table = (a, b, tone = {}) => ({ rows: [[a], [b]], left: ['Ida', 'Otto'], top: ['distance'], tone })
        const near = (d) => [d - 1, d + 1].filter((x) => x > 0 && x < windows), or = (list) => list.join(' or ')
        const first = free(windows, ida, otto).map((f) => Math.abs(f - otto)).sort((a, b) => a - b), then = [...new Set(first.flatMap(near))].sort((a, b) => a - b)
        yield { at: 'distance', say: `From ${ida} to ${otto} the distance is ${distance}. Ida is the first to see it.`, vars: { distance }, ledge: ledge(windows, ida, otto, {}, true), turns: table(distance, '', { now: [[0, 0]] }) }
        if (first.length) {
          yield { at: [], say: `Ida can go to ${or(free(windows, ida, otto))}. Then Otto sees the distance ${or(first)}, and that is ${even ? 'odd' : 'even'}.`, vars: { distance }, ledge: ledge(windows, ida, otto, { now: free(windows, ida, otto) }), turns: table(distance, or(first), { now: [[1, 0]] }) }
          if (then.length) yield { at: [], say: `Otto’s move changes it by one again. Back at Ida it is ${or(then)}: ${even ? 'even' : 'odd'}, as before. It stays like that for the whole game.`, vars: { distance }, ledge: ledge(windows, ida, otto), turns: table(or(then), or(first), { now: [[0, 0]] }) }
        } else yield { at: [], say: 'Ida has no free window to go to, so the game is over before the first move.', vars: { distance }, ledge: ledge(windows, ida, otto, { bad: [ida] }) }
        // The end of the game, at the end of the ledge behind the loser
        const right = (even ? otto : ida) > (even ? ida : otto), stuck = right ? windows : 1, beside = right ? windows - 1 : 2
        yield { at: [], say: `A stuck player stands at the end, the other one right beside. That is distance 1, an odd number, and only ${loser} ever sees odd ones.`, vars: { distance }, ledge: ledge(windows, even ? beside : stuck, even ? stuck : beside, { bad: [stuck] }, true), turns: table(even ? 'even' : 'odd, 1', even ? 'odd, 1' : 'even', { bad: [[even ? 1 : 0, 0]] }) }
        yield { at: 'end', say: `${distance} is ${even ? 'even' : 'odd'}, so it is ${loser} who gets stuck. ${winner} wins: return ${even}.`, vars: { distance }, ledge: ledge(windows, ida, otto, { good: [even ? ida : otto] }, true), turns: table(even ? 'even' : 'odd', even ? 'odd' : 'even', { good: [[even ? 0 : 1, 0]] }) }
        return even
      },
      code: {
        python: `
def ida_wins(windows, ida, otto):
    distance = abs(ida - otto)     #@ distance
    return distance % 2 == 0       #@ end
`,
        js: `
function idaWins(windows, ida, otto) {
  const distance = Math.abs(ida - otto);   //@ distance
  return distance % 2 === 0;               //@ end
}
`,
        java: `
class Solution {
  static boolean idaWins(long windows, long ida, long otto) {
    long distance = Math.abs(ida - otto);  //@ distance
    return distance % 2 == 0;              //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
using namespace std;

bool idaWins(long long windows, long long ida, long long otto) {
  long long distance = llabs(ida - otto);  //@ distance
  return distance % 2 == 0;                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'The one with more room behind wins',
      js: `
function idaWins(windows, ida, otto) {
  const behindIda = ida < otto ? ida - 1 : windows - ida;
  const behindOtto = ida < otto ? windows - otto : otto - 1;
  return behindIda > behindOtto;
}
`,
    },
    {
      name: 'Only asks whether Ida can move now',
      js: `
function idaWins(windows, ida, otto) {
  return [ida - 1, ida + 1].some((to) => to >= 1 && to <= windows && to !== otto);
}
`,
    },
    {
      name: 'Lets Ida run away from the neighbouring window',
      js: `
function idaWins(windows, ida, otto) {
  const distance = Math.abs(ida - otto);
  if (distance === 1) return ida < otto ? ida > 1 : ida < windows;
  return distance % 2 === 0;
}
`,
    },
    {
      name: 'Forgets that a remainder can be negative',
      js: `
function idaWins(windows, ida, otto) {
  return (ida - otto) % 2 !== 1;
}
`,
    },
    {
      name: 'Counts the windows',
      js: `
function idaWins(windows, ida, otto) {
  return (windows - 2) % 2 === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the room behind the two', text: 'It looks as if the one with more windows behind must last longer. But the other one does not have to run at all. Who sees an even distance can come closer with every move, and then all the room behind is of no use.', wrong: 'The one with more room behind wins', shows: { windows: 8, ida: 6, otto: 1 } },
    { title: 'Testing the sign of a remainder', text: 'If the two stand at 1 and 4, `ida - otto` is −3, and `-3 % 2` gives −1 in JavaScript, Java and C++. A test for 1 misses it. Ask whether the remainder is 0, then the sign does not matter.', wrong: 'Forgets that a remainder can be negative', shows: { windows: 6, ida: 1, otto: 4 } },
    { title: 'Looking one move ahead only', text: 'A free window now is no promise for later. Side by side Ida may still have a lot of moves, but each of them is a step back.', wrong: 'Only asks whether Ida can move now', shows: { windows: 6, ida: 4, otto: 3 } },
  ],
  questions: [
    { q: 'Why does the length of the ledge not matter?', a: 'It only decides how long the game takes. Who is stuck in the end depends on who sees the odd distances, and that is settled before the first move.' },
    { q: 'What is an invariant?', a: 'Something that stays true however one plays. Here it is this: on each of Ida’s turns the distance is even, or on each of them it is odd. If you find such a thing, you often know the end of a game without playing it.' },
    { q: 'Can the game go on forever?', a: 'It could, if both stepped to and fro. But the player with the even distance can step closer each time, and then it has to end. Playing to and fro would only put off a sure win.' },
    { q: 'What changes if a step may be longer than one window?', a: 'Then the distance no longer changes between odd and even by itself, and this rule is gone. With longer steps the free windows between the two behave like a pile of stones, as long as stepping back can always be answered.' },
  ],
  related: ['copy-your-opponent', 'two-stones-in-every-row', 'break-the-bar-of-chocolate', 'take-one-to-k-stones', 'game-that-may-go-on-forever'],
}
