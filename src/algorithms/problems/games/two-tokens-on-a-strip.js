const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const STRIP = { type: 'row', label: 'the strip', index: false }
// The strip with its numbers, and the two tokens as pointers
const strip = (fields, red, blue, tone = {}, span) => ({ cells: upTo(fields).map((i) => i + 1), at: { red: red - 1, blue: blue - 1 }, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((f) => f - 1)])), span: span ? { distance: [Math.min(red, blue) - 1, Math.max(red, blue) - 1] } : {} })
const free = (fields, from, other) => [from - 1, from + 1].filter((f) => f >= 1 && f <= fields && f !== other)

export default {
  rank: 23009,
  title: 'Two tokens on a strip',
  known: ['Parity', 'Invariant'],
  also: ['two players on a line', 'opposition of two kings', 'move your token left or right', 'token game with even distance'],
  level: 'easy',
  parts: { games: 'first-moves' },
  tags: ['game theory', 'maths', 'simulation'],
  topics: [],
  about: 'Red and Blue each push their own token along a strip of fields. Whoever is stuck has lost. Who wins if Red begins?',

  task: [
    'A strip of paper has `fields` fields in a row, numbered from 1. A red token stands on the field `red`, and a blue one on another field `blue`. Two players take turns, and Red begins.',
    'In a turn you push your own token one field to the left or to the right. You have to move. The new field must be on the strip and free, and nobody jumps over the other token. Whoever has to move and cannot has lost.',
    'Both play as well as they can. Return true if Red wins, and false if Blue wins.',
  ],
  call: {
    name: 'redWins',
    takes: {
      fields: { type: 'long', label: 'Fields of the strip', min: 2, max: 1000000000000000, most: 12 },
      red: { type: 'long', label: 'Field of the red token', min: 1, max: 1000000000000000, most: 12 },
      blue: { type: 'long', label: 'Field of the blue token', min: 1, max: 1000000000000000, most: 12 },
    },
    gives: 'bool',
    valid: ({ fields, red, blue }) => (red > fields || blue > fields ? 'Both tokens have to stand on the strip.' : red === blue ? 'The tokens need two different fields.' : undefined),
  },
  examples: [
    { in: { fields: 7, red: 2, blue: 4 }, out: true, why: 'Red moves to 3. Blue has to go back to 5, Red follows to 4, and so on. In the end Blue stands on field 7 with Red on field 6 and cannot move.' },
    { in: { fields: 8, red: 6, blue: 1 }, out: false, why: 'Blue stands in the corner, and still Blue wins. Whatever Red does, Blue can answer by coming closer, until Red is stuck on field 8.' },
    { in: { fields: 5, red: 3, blue: 2 }, out: false, why: 'Red has to go to 4, then to 5, and Blue follows each time.' },
  ],
  limits: [
    { is: '2 to 1,000,000,000,000,000 fields', so: 'Playing the game move by move would take weeks. The numbers fit into 64 bits, not into 32.' },
    { is: 'The tokens stand on two different fields', so: 'At the start they may already stand side by side.' },
  ],
  hints: [
    'When exactly is a player stuck? Draw it. Where does the other token stand then?',
    'Write down the distance between the two tokens before each move of a game, say 2, 1, 2, 1. What does a single move do to it?',
    'If a player can only be stuck at one certain distance, which players ever see that distance on their turn?',
  ],
  asks: {
    views: { strip: STRIP },
    *steps({ fields, red, blue }) {
      yield { say: `Seven fields. The red token stands on field ${red}, the blue one on field ${blue}.`, strip: strip(fields, red, blue) }
      yield { say: 'Red begins and has to push the red token one field, to 1 or to 3.', strip: strip(fields, red, blue, { now: [1, 3] }) }
      yield { say: 'Say Red goes to 3. Now Blue has only one field left to go to, because field 3 is taken and nobody jumps.', strip: strip(fields, 3, 4, { bad: [3], now: [5] }) }
      yield { say: 'This is how the game ends. It is Blue’s turn at the end of the strip, and there is no free field beside the token.', strip: strip(fields, 6, 7, { bad: [6, 7] }) }
      yield { say: 'Who will be the one that is stuck, if both play as well as they can? Here it is Blue, so return true.', strip: strip(fields, red, blue, { good: [red] }) }
    },
  },
  hidden: [
    { name: 'The shortest strip', in: { fields: 2, red: 1, blue: 2 }, breaks: 'Giving the win to the player who begins. Red has no free field at all here and has lost at once.' },
    { name: 'Side by side, with room to run', in: { fields: 9, red: 4, blue: 5 }, breaks: 'Thinking that Red is safe as long as there is room behind. Blue follows step by step to the end of the strip.', catches: ['Lets Red run away from the neighbouring field', 'Only asks whether Red can move now'] },
    { name: 'Red has its back to the wall', in: { fields: 8, red: 1, blue: 7 }, breaks: 'Counting the room behind each token. Red has none and wins all the same, by coming closer with each move.', catches: ['The one with more room behind wins'] },
    { name: 'Blue stands further to the right', in: { fields: 6, red: 1, blue: 4 }, breaks: 'Taking `red - blue` without its sign. 1 − 4 is −3, and its remainder by 2 is −1 in most languages, not 1.', catches: ['Forgets that a remainder can be negative'] },
    { name: 'The other way round', in: { fields: 6, red: 5, blue: 2 }, breaks: 'A rule that only asks whether there is a free field for the first move. Red has two of them and loses.', catches: ['Only asks whether Red can move now'] },
    { name: 'A strip with an even number of fields', in: { fields: 4, red: 2, blue: 4 }, breaks: 'Looking at the length of the strip. The game does not fill the fields, so their number says nothing.', catches: ['Counts the fields of the strip'] },
    { name: 'Two corners', in: { fields: 11, red: 11, blue: 1 }, breaks: 'Believing that a token in a corner is bound to lose. Red begins in one and wins, because the distance is 10.', catches: ['The one with more room behind wins'] },
    { name: 'A strip of medium length', size: 50001, make: (r, n) => { const red = r.int(1, n - 2); return { fields: n, red, blue: red + 2 } }, breaks: 'Comparing who has the longer way to an end. Nobody is near one here, and the distance of 2 decides.' },
    { name: 'Longest strip, chased from end to end', size: 1000000000000000, make: (r, n) => ({ fields: n, red: 2, blue: 1 }), want: () => false, breaks: 'Playing the game move by move. Red runs over the whole strip, and Blue follows every step.', catches: ['play-one-game', 'Lets Red run away from the neighbouring field'] },
    { name: 'Longest strip, far apart', size: 1000000000000000, make: (r, n) => ({ fields: n, red: n, blue: 2 - (n % 2) }), want: () => true, breaks: 'Playing it move by move once more. The tokens need nearly the whole strip until they meet.', catches: ['play-one-game'] },
  ],
  random: (r, n = r.int(2, 10)) => { const red = r.int(1, n), step = r.int(1, n - 1); return { fields: n, red, blue: ((red - 1 + step) % n) + 1 } },
  worst: (n) => ({ fields: n, red: 2, blue: 1 }),

  approaches: [
    {
      id: 'play-one-game',
      name: 'Play one game to the end',
      time: 'O(n)', space: 'O(1)',
      cost: 'With n fields a token may be chased from one end to the other, which takes up to 2n moves. For a million times a billion fields that is three weeks at a billion moves a second.',
      idea: [
        'Play one game with a fixed way to move. If a free field lies between the tokens, step closer. If not, step back. If that is not possible either, you have lost.',
        'It looks careless to play only one game. But in this game no finished game can end differently from another one.',
      ],
      right: [
        'A player is stuck only when the other token stands right beside and the strip ends behind. The distance is 1 then, an odd number. Each move changes the distance by one, so it is odd and even in turns. That means one player sees only odd distances and the other one only even ones, and the second can never be stuck.',
        'This player can also force the end. An even distance is at least 2, so there is always a free field to step closer. Each such step takes one field away from the side on which the other one stands, and that side has only so many fields.',
      ],
      use: 'To get a feeling for the game, or to check a rule on short strips.',
      views: { strip: STRIP },
      *steps({ fields, red, blue }) {
        let mover = red, other = blue, reds = true
        const told = { back: 0, closer: 0 }
        const draw = (at, say, tone, vars = { mover, other }) => ({ at, say, vars, strip: strip(fields, reds ? mover : other, reds ? other : mover, tone) })
        const name = (isRed) => (isRed ? 'Red' : 'Blue')
        yield draw('begin', `Red stands on ${red}, Blue on ${blue}. Red has to move first.`, { now: [mover] })
        for (;;) {
          const closer = other > mover ? 1 : -1, back = mover + closer === other, to = mover + (back ? -closer : closer)
          if (to < 1 || to > fields) {
            yield draw(['turn', 'back', 'end'], `${name(reds)} stands at the end of the strip, and ${name(!reds)} is right beside. No free field is left, so ${name(!reds)} wins.`, { bad: [mover], good: [other] })
            return !reds
          }
          const was = mover
          mover = other; other = to; reds = !reds
          yield draw(['turn', ...(back ? ['back'] : []), 'swap'], back ? (told.back++ ? `${name(!reds)} has to step back again, to ${to}.` : `${name(reds)} stands right beside ${name(!reds)}, who has to step back, from ${was} to ${to}.`) : told.closer++ ? `${name(!reds)} ${Math.abs(mover - was) === 2 ? 'closes the gap' : 'comes closer'}, from ${was} to ${to}.` : `A free field lies between them, so ${name(!reds)} can come closer and goes from ${was} to ${to}.`, { now: [to], gone: [was] })
        }
      },
      code: {
        python: `
def red_wins(fields, red, blue):
    mover, other = red, blue                  #@ begin
    red_moves = True                          #@ begin
    while True:
        step = 1 if other > mover else -1     #@ turn
        if mover + step == other:             #@ turn
            step = -step                      #@ back
        if not 1 <= mover + step <= fields:   #@ turn
            return not red_moves              #@ end
        mover, other = other, mover + step    #@ swap
        red_moves = not red_moves             #@ swap
`,
        js: `
function redWins(fields, red, blue) {
  let mover = red, other = blue;                       //@ begin
  let redMoves = true;                                 //@ begin
  while (true) {
    let step = other > mover ? 1 : -1;                 //@ turn
    if (mover + step === other) step = -step;          //@ turn back
    const to = mover + step;                           //@ turn
    if (to < 1 || to > fields) return !redMoves;       //@ turn end
    mover = other;                                     //@ swap
    other = to;                                        //@ swap
    redMoves = !redMoves;                              //@ swap
  }
}
`,
        java: `
class Solution {
  static boolean redWins(long fields, long red, long blue) {
    long mover = red, other = blue;                    //@ begin
    boolean redMoves = true;                           //@ begin
    while (true) {
      int step = other > mover ? 1 : -1;               //@ turn
      if (mover + step == other) step = -step;         //@ turn back
      long to = mover + step;                          //@ turn
      if (to < 1 || to > fields) return !redMoves;     //@ turn end
      mover = other;                                   //@ swap
      other = to;                                      //@ swap
      redMoves = !redMoves;                            //@ swap
    }
  }
}
`,
        cpp: `
bool redWins(long long fields, long long red, long long blue) {
  long long mover = red, other = blue;                 //@ begin
  bool redMoves = true;                                //@ begin
  while (true) {
    int step = other > mover ? 1 : -1;                 //@ turn
    if (mover + step == other) step = -step;           //@ turn back
    long long to = mover + step;                       //@ turn
    if (to < 1 || to > fields) return !redMoves;       //@ turn end
    mover = other;                                     //@ swap
    other = to;                                        //@ swap
    redMoves = !redMoves;                              //@ swap
  }
}
`,
      },
    },
    {
      id: 'even-or-odd-distance',
      name: 'Ask whether the distance is even',
      time: 'O(1)', space: 'O(1)',
      cost: 'One subtraction and one remainder, however long the strip is.',
      idea: [
        'Forget where the tokens stand and look only at the distance between them. Tokens on 2 and 4 have the distance 2, tokens side by side the distance 1.',
        'Every move makes the distance one larger or one smaller. So if Red sees an even number now, Blue will see an odd one, then Red an even one, and so on to the end.',
        'The one who is stuck has the other token right beside: distance 1. That is odd. So Red wins exactly if the distance is even at the start.',
      ],
      right: 'Nobody can change who sees the odd distances, because a move can neither leave the distance as it is nor change it by two. The player with the even ones always finds a free field, the one towards the other token. If that player keeps stepping closer, the other one runs out of fields sooner or later and is stuck.',
      use: 'Whenever a game has a quantity that changes between odd and even with each move. Look for it before you search through positions.',
      views: { strip: STRIP, turns: { type: 'grid', look: 'table', label: 'distance before a move' } },
      *steps({ fields, red, blue }) {
        const distance = Math.abs(red - blue), even = distance % 2 === 0, winner = even ? 'Red' : 'Blue', loser = even ? 'Blue' : 'Red'
        const table = (a, b, tone = {}) => ({ rows: [[a], [b]], left: ['Red', 'Blue'], top: ['distance'], tone })
        const near = (d) => [d - 1, d + 1].filter((x) => x > 0 && x < fields), or = (list) => list.join(' or ')
        const first = free(fields, red, blue).map((f) => Math.abs(f - blue)).sort((a, b) => a - b), then = [...new Set(first.flatMap(near))].sort((a, b) => a - b)
        yield { at: 'distance', say: `From ${red} to ${blue} the distance is ${distance}. Red is the first to see it.`, vars: { distance }, strip: strip(fields, red, blue, {}, true), turns: table(distance, '', { now: [[0, 0]] }) }
        if (first.length) {
          yield { at: [], say: `Red can go to ${or(free(fields, red, blue))}. Then Blue sees the distance ${or(first)}, and that is ${even ? 'odd' : 'even'}.`, vars: { distance }, strip: strip(fields, red, blue, { now: free(fields, red, blue) }), turns: table(distance, or(first), { now: [[1, 0]] }) }
          if (then.length) yield { at: [], say: `Blue’s move changes it by one again. Back at Red it is ${or(then)}: ${even ? 'even' : 'odd'}, as before. It stays like that for the whole game.`, vars: { distance }, strip: strip(fields, red, blue), turns: table(or(then), or(first), { now: [[0, 0]] }) }
        } else yield { at: [], say: 'Red has no free field to go to, so the game is over before the first move.', vars: { distance }, strip: strip(fields, red, blue, { bad: [red] }) }
        // The end of the game, at the end of the strip behind the loser
        const right = (even ? blue : red) > (even ? red : blue), stuck = right ? fields : 1, beside = right ? fields - 1 : 2
        yield { at: [], say: `A stuck player stands at the end, the other one right beside. That is distance 1, an odd number, and only ${loser} ever sees odd ones.`, vars: { distance }, strip: strip(fields, even ? beside : stuck, even ? stuck : beside, { bad: [stuck] }, true), turns: table(even ? 'even' : 'odd, 1', even ? 'odd, 1' : 'even', { bad: [[even ? 1 : 0, 0]] }) }
        yield { at: 'end', say: `${distance} is ${even ? 'even' : 'odd'}, so it is ${loser} who gets stuck. ${winner} wins: return ${even}.`, vars: { distance }, strip: strip(fields, red, blue, { good: [even ? red : blue] }, true), turns: table(even ? 'even' : 'odd', even ? 'odd' : 'even', { good: [[even ? 0 : 1, 0]] }) }
        return even
      },
      code: {
        python: `
def red_wins(fields, red, blue):
    distance = abs(red - blue)     #@ distance
    return distance % 2 == 0       #@ end
`,
        js: `
function redWins(fields, red, blue) {
  const distance = Math.abs(red - blue);   //@ distance
  return distance % 2 === 0;               //@ end
}
`,
        java: `
class Solution {
  static boolean redWins(long fields, long red, long blue) {
    long distance = Math.abs(red - blue);  //@ distance
    return distance % 2 == 0;              //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
using namespace std;

bool redWins(long long fields, long long red, long long blue) {
  long long distance = llabs(red - blue);  //@ distance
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
function redWins(fields, red, blue) {
  const behindRed = red < blue ? red - 1 : fields - red;
  const behindBlue = red < blue ? fields - blue : blue - 1;
  return behindRed > behindBlue;
}
`,
    },
    {
      name: 'Only asks whether Red can move now',
      js: `
function redWins(fields, red, blue) {
  return [red - 1, red + 1].some((to) => to >= 1 && to <= fields && to !== blue);
}
`,
    },
    {
      name: 'Lets Red run away from the neighbouring field',
      js: `
function redWins(fields, red, blue) {
  const distance = Math.abs(red - blue);
  if (distance === 1) return red < blue ? red > 1 : red < fields;
  return distance % 2 === 0;
}
`,
    },
    {
      name: 'Forgets that a remainder can be negative',
      js: `
function redWins(fields, red, blue) {
  return (red - blue) % 2 !== 1;
}
`,
    },
    {
      name: 'Counts the fields of the strip',
      js: `
function redWins(fields, red, blue) {
  return (fields - 2) % 2 === 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the room behind the tokens', text: 'It looks as if the player with more fields to run over must last longer. But the other one does not have to run at all. Who sees an even distance can come closer with every move, and then all the room behind is of no use.', wrong: 'The one with more room behind wins', shows: { fields: 8, red: 6, blue: 1 } },
    { title: 'Testing the sign of a remainder', text: 'For two tokens on 1 and 4, `red - blue` is −3, and `-3 % 2` gives −1 in JavaScript, Java and C++. A test for 1 misses it. Ask whether the remainder is 0, then the sign does not matter.', wrong: 'Forgets that a remainder can be negative', shows: { fields: 6, red: 1, blue: 4 } },
    { title: 'Looking one move ahead only', text: 'A free field now is no promise for later. Side by side Red may still have a lot of moves, but each of them is a step back.', wrong: 'Only asks whether Red can move now', shows: { fields: 5, red: 3, blue: 2 } },
  ],
  questions: [
    { q: 'Why does the length of the strip not matter?', a: 'It only decides how long the game takes. Who is stuck in the end depends on who sees the odd distances, and that is settled before the first move.' },
    { q: 'What is an invariant?', a: 'Something that stays true however one plays. Here it is this: on each of Red’s turns the distance is even, or on each of them it is odd. If you find such a thing, you often know the end of a game without playing it.' },
    { q: 'Can the game go on forever?', a: 'It could, if both stepped to and fro. But the player with the even distance can step closer each time, and then it has to end. Playing to and fro would only put off a sure win.' },
    { q: 'What changes if a token may move more than one field?', a: 'Then the distance no longer changes between odd and even by itself, and this rule is gone. With longer moves the free fields between the tokens behave like a pile of stones, as long as stepping back can always be answered.' },
  ],
  related: ['copy-your-opponent', 'two-stones-in-every-row', 'break-the-bar-of-chocolate', 'take-one-to-k-stones', 'game-that-may-go-on-forever'],
}
