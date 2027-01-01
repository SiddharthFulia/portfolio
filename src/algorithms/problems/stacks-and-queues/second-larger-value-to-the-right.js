const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TOP = 1000000000

export default {
  rank: 10016,
  title: 'Second larger value to the right',
  also: ['next greater element iv', 'second greater element', 'second next larger number'],
  level: 'hard',
  sections: ['heaps'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['stack', 'monotonic stack', 'heap'],
  topics: ['stacks', 'heaps'],
  about: 'Each number looks to the right, lets the first larger one pass and waits for the second. Find it for all of them at once.',

  task: [
    'In a café stands a pinball machine. After each game the player pins a card with the points to the wall. A card stays until two later games had more points than it shows. The second of these two takes it down.',
    'You get the `points` of all games in the order they were played. Return a list of the same length: for each card the points of the game that took it down, or -1 if it still hangs there at the end. The same number of points is not more.',
  ],
  call: {
    name: 'takenDownBy',
    takes: { points: { type: 'int[]', label: 'Points of each game', min: 0, max: TOP, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { points: [6, 2, 4, 3, 5, 8] }, out: [-1, 3, 8, 8, -1, -1], why: 'The 2 is beaten by the 4 and then by the 3. The 4 and the 3 are both beaten by the 5 and then by the 8. The 6 is beaten only once, by the 8.' },
    { in: { points: [1, 2, 3, 4] }, out: [3, 4, -1, -1], why: 'The points only rise, so each card falls two games later. The last two cards are left.' },
    { in: { points: [5, 5, 7, 5, 7] }, out: [7, 7, -1, -1, -1], why: 'Another 5 does not beat a 5. The first two cards fall at the second 7. The 5 in between has been beaten only once.' },
  ],
  limits: [
    { is: '1 to 200,000 games', so: 'A card can look at all games behind it and find nothing. If that happens to all of them, it makes 20 billion looks.' },
    { is: 'Each game has 0 to 1,000,000,000 points', so: 'No game has less than 0 points, so -1 can only mean that the card still hangs there.' },
  ],
  hints: [
    'First solve it for one larger number instead of two: keep the cards that nobody has beaten yet. Which of them does a new game beat first?',
    'A card that was beaten once is not done. It goes to a second place and waits there for the next larger number. How are the cards sorted there?',
    'When a new game comes, look at the cards that need one more first, and then at those that need two. What would go wrong the other way round?',
  ],
  asks: {
    views: { points: { type: 'row', bars: true, label: 'points' }, answer: { type: 'row', label: 'who takes the card down', index: false } },
    *steps({ points }) {
      const all = [-1, 3, 8, 8, -1, -1], draw = (say, tone = {}, known = []) => ({ say, points: { cells: points, tone }, answer: { cells: points.map((_, i) => (known.includes(i) ? all[i] : null)), tone: { good: known.slice(-1) } } })
      yield draw('Six games. Each card waits for two later games that have more points.')
      yield draw('The 2 is beaten by the 4, and then by the 3. So the 3 takes it down.', { now: [1], pair: [2], good: [3] }, [1])
      yield draw('The 4 lets the 3 pass, it is lower. The 5 beats it, and the 8 is the second one.', { now: [2], bad: [3], pair: [4], good: [5] }, [1, 2])
      yield draw('The 3 is beaten by the same two games, so it falls together with the 4.', { now: [3], pair: [4], good: [5] }, [1, 2, 3])
      yield draw('The 6 is beaten once, by the 8. Its card still hangs there, so the answer is −1.', { now: [0], bad: [1, 2, 3, 4], pair: [5] }, [1, 2, 3, 0])
      yield draw('Behind the 5 comes one larger number, behind the 8 none. Both cards stay.', { now: [4, 5] }, [1, 2, 3, 0, 4, 5])
    },
  },
  hidden: [
    { name: 'A single game', in: { points: [5] }, breaks: 'Code that always looks at the next game. There is none, so the card stays.' },
    { name: 'Beaten only once', in: { points: [3, 8] }, breaks: 'Letting one game count twice. The 8 beats the 3, but for the second time nobody comes.', catches: ['Lets one game count twice'] },
    { name: 'The same points again and again', in: { points: [4, 4, 4, 4] }, breaks: 'Taking the same number for more. Nobody is beaten here, and all four cards stay.', catches: ['Counts the same points as more'] },
    { name: 'Equal first, then better', in: { points: [4, 4, 5] }, breaks: 'Moving a card on when the same number comes. Then the 5 looks like the second larger one, but it is the first.', catches: ['Counts the same points as more'] },
    { name: 'The best one comes first', in: { points: [1, 9, 5, 3] }, breaks: 'Looking from the 9 for the next larger number. The second one for the 1 is the 5, although it is lower than the 9.', catches: ['Takes the next larger one of the next larger one'] },
    { name: 'Two cards beaten together', in: { points: [4, 3, 5, 4] }, breaks: 'Turning the order round when both move on. Then the 4 lies above the 3, and the last game no longer sees that it beats the 3.', catches: ['Turns the order round when cards move on', 'Counts the same points as more'] },
    { name: 'Four cards fall at once', in: { points: [5, 4, 3, 2, 6, 7] }, breaks: 'Taking down only one card for each game. The 7 is the second larger one for four cards.', catches: ['Takes down only one card for each game'] },
    { name: 'A tall card waits below', in: { points: [7, 2, 8, 3, 4, 9] }, breaks: 'Mixing up the two places. The 8 moves the 7 and the 2 on together, and the 2 falls at the next game. The 7 stays, the 3 joins it, and both wait for the 9.', catches: ['Turns the order round when cards move on', 'Takes the next larger one of the next larger one'] },
    { name: 'No points and a billion', in: { points: [0, TOP, 0, TOP, 1] }, breaks: 'Using 0 as a sign for “nothing found”. It is a real number of points, and both cards with a 0 have different fates.', catches: ['Lets one game count twice'] },
    { name: 'Two games without a point', in: { points: [4, 0, 6, 0, 5, 3] }, breaks: 'Taking a 0 for an empty place. Both cards with a 0 fall, the first one at the 5 and the second one at the 3.' },
    { name: 'Largest size, falling, then two records', size: 200000, make: 'worst', want: ({ points }) => points.map((_, i) => (i < points.length - 2 ? 900000000 : -1)), breaks: 'Looking along the row for each card. All but two find their second larger number only at the very end.', catches: ['walk-to-the-right', 'Takes down only one card for each game'] },
    { name: 'Largest size, rising all the way', size: 200000, make: (r, n) => ({ points: range(0, n).map((i) => 5000 * i) }), want: ({ points }) => points.map((_, i) => points[i + 2] ?? -1), breaks: 'Every mistake with the order of the two steps. Here one card falls and one moves on in each game.', catches: ['Lets one game count twice'] },
    { name: 'Largest size, many falling pieces', size: 200000, make: (r, n) => { const step = 100; return { points: range(0, n).map((i) => (i % step) * -2000 + 900000000 - (Math.floor(i / step) % 2) * 99000 + r.int(0, 1999)) } }, breaks: 'Turning the order round when a whole piece of up to a hundred cards moves on. The next piece then finds the wrong card on top.', catches: ['Turns the order round when cards move on', 'Takes the next larger one of the next larger one'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Anything that holds only for neat rows. Most cards fall soon, and a few hang there for thousands of games.', catches: ['Takes the next larger one of the next larger one', 'Turns the order round when cards move on', 'Takes down only one card for each game'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ points: r.ints(n, 0, n > 8 ? TOP : r.pick([3, 9, 20])) }),
  worst: (n) => ({ points: range(0, n).map((i) => (i < n - 2 ? 3 * (n - i) : 900000000)) }),

  approaches: [
    {
      id: 'walk-to-the-right',
      name: 'Let each card look to the right',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A card that is never beaten twice looks at all later games. For 200,000 games that can be 20 billion looks. The answer is not counted as space.',
      idea: [
        'For each card go through the later games and count how many of them have more points. At the second one stop and note its points.',
        'If the games run out before that, the card still hangs there and gets a −1.',
      ],
      right: 'The games are looked at in the order in which they were played, and none is left out. So the second one that is counted really is the second one that beats this card.',
      use: 'For a few thousand games, or to check a quicker answer.',
      views: { points: { type: 'row', bars: true, label: 'points' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ points }) {
        const n = points.length, answer = Array(n).fill(null)
        yield { at: 'begin', say: 'Each card begins with −1, as if it stayed for ever.', vars: {}, points: { cells: points }, answer: { cells: answer.map(() => -1) } }
        for (let i = 0; i < n; i++) {
          const more = [], less = []
          let j = i + 1
          for (; j < n && more.length < 2; j++) (points[j] > points[i] ? more : less).push(j)
          answer[i] = more.length === 2 ? points[more[1]] : -1
          const at = ['look', ...(j > i + 1 ? ['compare'] : []), ...(more.length ? ['count'] : []), ...(more.length === 2 ? ['found'] : [])]
          const say = more.length === 2 ? `The ${points[i]} is beaten by the ${points[more[0]]} and then by the ${points[more[1]]}, which takes the card down.` : more.length ? `The ${points[i]} is beaten only once, by the ${points[more[0]]}. The card stays.` : i === n - 1 ? `Nothing follows the ${points[i]}. The card stays.` : `Nobody behind the ${points[i]} has more points. The card stays.`
          yield { at, say, vars: { i, larger: more.length }, points: { cells: points, at: { i }, tone: { now: [i], pair: more.slice(0, more.length === 2 ? 1 : undefined), good: more.slice(1), gone: less } }, answer: { cells: points.map((_, k) => (k <= i ? answer[k] : -1)), tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'Each card has looked for itself, and many of them have looked at the same games.', vars: {}, points: { cells: points }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def taken_down_by(points):
    n = len(points)
    answer = [-1] * n                     #@ begin
    for i in range(n):
        larger = 0                        #@ look
        for j in range(i + 1, n):         #@ look
            if points[j] > points[i]:     #@ compare
                larger += 1               #@ count
                if larger == 2:           #@ count
                    answer[i] = points[j]   #@ found
                    break                 #@ found
    return answer                         #@ end
`,
        js: `
function takenDownBy(points) {
  const n = points.length, answer = new Array(n).fill(-1);   //@ begin
  for (let i = 0; i < n; i++) {
    let larger = 0;                       //@ look
    for (let j = i + 1; j < n; j++) {     //@ look
      if (points[j] > points[i]) {        //@ compare
        larger++;                         //@ count
        if (larger === 2) {               //@ count
          answer[i] = points[j];          //@ found
          break;                          //@ found
        }
      }
    }
  }
  return answer;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takenDownBy(int[] points) {
    int n = points.length;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);              //@ begin
    for (int i = 0; i < n; i++) {
      int larger = 0;                     //@ look
      for (int j = i + 1; j < n; j++) {   //@ look
        if (points[j] > points[i]) {      //@ compare
          larger++;                       //@ count
          if (larger == 2) {              //@ count
            answer[i] = points[j];        //@ found
            break;                        //@ found
          }
        }
      }
    }
    return answer;                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> takenDownBy(const vector<int>& points) {
  int n = points.size();
  vector<int> answer(n, -1);              //@ begin
  for (int i = 0; i < n; i++) {
    int larger = 0;                       //@ look
    for (int j = i + 1; j < n; j++) {     //@ look
      if (points[j] > points[i]) {        //@ compare
        larger++;                         //@ count
        if (larger == 2) {                //@ count
          answer[i] = points[j];          //@ found
          break;                          //@ found
        }
      }
    }
  }
  return answer;                          //@ end
}
`,
      },
    },
    {
      id: 'stack-and-heap',
      name: 'A stack for the first time, a heap for the second',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each card goes through the stack and through the heap once at most. A move in the heap takes about 17 steps for 200,000 cards.',
      idea: [
        'Turn it round: when a new game comes, ask which cards it beats. Cards that nobody has beaten yet lie on a stack. Their points never rise from bottom to top, so the new game beats some of those on top, and below the first one that holds it need not look.',
        'A card that was beaten once moves into a second collection. The next game that is better takes it down. These are always the cards with the fewest points, and a heap hands out the smallest first.',
        'For each game look into the heap first and at the stack after that. Otherwise a card would move on and be taken down by the same game.',
      ],
      right: 'A card lies on the stack until the first larger number comes, and then in the heap until the next larger one comes. In the heap all cards with fewer points than the new game are taken out, because the smallest comes first and the loop ends only at one that is not smaller. So each card leaves at the second larger number exactly.',
      use: 'When you want to be on the safe side with the order. A heap does not care in which order the cards come in.',
      views: { points: { type: 'row', label: 'points' }, answer: { type: 'row', label: 'answer', index: false }, fresh: { type: 'stack', label: 'never beaten' }, once: { type: 'heap', label: 'beaten once, smallest on top' } },
      *steps({ points }) {
        const n = points.length, answer = Array(n).fill(null), fresh = [], once = []
        const sift = () => once.sort((a, b) => points[a] - points[b] || a - b)
        const show = (i, tone = {}, more = {}) => ({ points: { cells: points, at: i < n ? { i } : {}, tone }, answer: { cells: [...answer], tone: more.answer || {} }, fresh: { cells: fresh.map((k) => points[k]), tone: more.fresh || {} }, once: { cells: once.map((k) => points[k]), tone: more.once || {} } })
        yield { at: 'begin', say: 'No card hangs there yet. A card starts on the stack, and after its first defeat it goes into the heap.', vars: {}, ...show(n) }
        for (let i = 0; i < n; i++) {
          const p = points[i], down = [], moved = []
          while (once.length && points[once[0]] < p) { const k = once.shift(); answer[k] = p; down.push(k) }
          if (down.length) yield { at: 'down', say: `The ${p} takes down ${down.length === 1 ? `the ${points[down[0]]}` : down.map((k) => points[k]).slice(0, 6).join(' and ')} from the heap. ${down.length === 1 ? 'It was' : 'They were'} beaten once before.`, vars: { i }, ...show(i, { now: [i], good: down }, { answer: { good: down } }) }
          while (fresh.length && points[fresh.at(-1)] < p) moved.push(fresh.pop())
          once.push(...moved)
          sift()
          fresh.push(i)
          yield { at: [...(moved.length ? ['move'] : []), 'join'], say: moved.length ? `The ${p} beats ${moved.length === 1 ? `the ${points[moved[0]]}` : moved.map((k) => points[k]).slice(0, 6).join(' and ')} for the first time. ${moved.length === 1 ? 'This card moves' : 'These cards move'} into the heap, and the ${p} goes on the stack.` : `The ${p} beats no card on the stack and goes on top.`, vars: { i }, ...show(i, { now: [i], pair: moved }, { fresh: { now: [fresh.length - 1] }, once: { pair: moved.map((k) => once.indexOf(k)) } }) }
        }
        const left = range(0, n).filter((k) => answer[k] === null)
        left.forEach((k) => { answer[k] = -1 })
        yield { at: 'end', say: `No more games. ${left.length === 1 ? 'One card still hangs there and keeps its −1.' : `${left.length} cards still hang there and keep their −1.`}`, vars: {}, ...show(n, {}, { answer: { good: left } }) }
        return answer
      },
      code: {
        python: `
from heapq import heappush, heappop

def taken_down_by(points):
    answer = [-1] * len(points)                      #@ begin
    fresh, once = [], []                             #@ begin
    for i, p in enumerate(points):
        while once and once[0][0] < p:               #@ down
            answer[heappop(once)[1]] = p             #@ down
        while fresh and points[fresh[-1]] < p:       #@ move
            card = fresh.pop()                       #@ move
            heappush(once, (points[card], card))     #@ move
        fresh.append(i)                              #@ join
    return answer                                    #@ end
`,
        js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1);  //@ begin
  const fresh = [], once = [];                       //@ begin
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    while (once.length && points[once[0]] < p) {     //@ down
      answer[pop(once, points)] = p;                 //@ down
    }
    while (fresh.length && points[fresh.at(-1)] < p) {   //@ move
      push(once, fresh.pop(), points);               //@ move
    }
    fresh.push(i);                                   //@ join
  }
  return answer;                                     //@ end
}

function push(heap, card, points) {
  let i = heap.length;
  heap.push(card);
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (points[heap[parent]] <= points[card]) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = card;
}

function pop(heap, points) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (!n) return top;
  let i = 0;
  for (let kid = 1; kid < n; kid = 2 * i + 1) {
    if (kid + 1 < n && points[heap[kid + 1]] < points[heap[kid]]) kid++;
    if (points[heap[kid]] >= points[last]) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takenDownBy(int[] points) {
    int[] answer = new int[points.length];
    Arrays.fill(answer, -1);                         //@ begin
    Deque<Integer> fresh = new ArrayDeque<>();       //@ begin
    PriorityQueue<int[]> once =
        new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));   //@ begin
    for (int i = 0; i < points.length; i++) {
      int p = points[i];
      while (!once.isEmpty() && once.peek()[0] < p) {   //@ down
        answer[once.poll()[1]] = p;                  //@ down
      }
      while (!fresh.isEmpty() && points[fresh.peek()] < p) {   //@ move
        int card = fresh.pop();                      //@ move
        once.add(new int[] {points[card], card});    //@ move
      }
      fresh.push(i);                                 //@ join
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> takenDownBy(const vector<int>& points) {
  vector<int> answer(points.size(), -1), fresh;      //@ begin
  typedef pair<int, int> Card;
  priority_queue<Card, vector<Card>, greater<Card>> once;   //@ begin
  for (int i = 0; i < (int)points.size(); i++) {
    int p = points[i];
    while (!once.empty() && once.top().first < p) {  //@ down
      answer[once.top().second] = p;                 //@ down
      once.pop();                                    //@ down
    }
    while (!fresh.empty() && points[fresh.back()] < p) {   //@ move
      once.push({points[fresh.back()], fresh.back()});   //@ move
      fresh.pop_back();                              //@ move
    }
    fresh.push_back(i);                              //@ join
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-stacks',
      name: 'Move the cards in one piece to a second stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each card is put on the first stack once, moves to the second once at most and is taken down once at most.',
      idea: [
        'The heap sorts the cards that were beaten once. But they can be kept sorted without it, on a second stack.',
        'When a new game comes, first take down all cards on the second stack that it beats. What is left there has at least as many points as the new game. Then cut off all cards on top of the first stack that it beats. All of these have fewer points, so the whole piece can be laid on top of the second stack.',
        'The piece must not be turned round. Its lowest card has the most points, and that is how it has to lie on the second stack as well.',
      ],
      right: 'On both stacks the points never rise from bottom to top. For the first stack that is clear: a card is laid down only after all with fewer points were cut off. For the second one look at the moment when a piece comes: everything below it has at least as many points as the new game, everything in the piece has fewer, and the piece was sorted already. So each time it is enough to look at the top.',
      use: 'The quickest way, and it goes on like this: with k stacks in a row you find the larger number number k.',
      views: { points: { type: 'row', label: 'points' }, answer: { type: 'row', label: 'answer', index: false }, fresh: { type: 'stack', label: 'first stack: never beaten' }, once: { type: 'stack', label: 'second stack: beaten once' } },
      *steps({ points }) {
        const n = points.length, answer = Array(n).fill(null), fresh = [], once = []
        const show = (i, tone = {}, more = {}) => ({ points: { cells: points, at: i < n ? { i } : {}, tone }, answer: { cells: [...answer], tone: more.answer || {} }, fresh: { cells: fresh.map((k) => points[k]), tone: more.fresh || {} }, once: { cells: once.map((k) => points[k]), tone: more.once || {} } })
        yield { at: 'begin', say: 'Both stacks are empty. A card begins on the first one, and its first defeat brings it to the second.', vars: {}, ...show(n) }
        for (let i = 0; i < n; i++) {
          const p = points[i], down = []
          while (once.length && points[once.at(-1)] < p) { const k = once.pop(); answer[k] = p; down.push(k) }
          if (down.length) yield { at: 'down', say: `On the second stack the ${p} beats ${down.length === 1 ? `the ${points[down[0]]}` : down.map((c) => points[c]).slice(0, 6).join(' and ')}. ${down.length === 1 ? 'This card falls' : 'These cards fall'}, for the ${p} is the second one that is better.`, vars: { i }, ...show(i, { now: [i], good: down }, { answer: { good: down } }) }
          let k = fresh.length
          while (k && points[fresh[k - 1]] < p) k--
          const piece = fresh.splice(k), from = once.length
          once.push(...piece)
          fresh.push(i)
          yield { at: [...(piece.length ? ['cut', 'move'] : []), 'join'], say: piece.length ? `On the first stack the ${p} beats ${piece.length === 1 ? `the ${points[piece[0]]}` : piece.map((c) => points[c]).slice(0, 6).join(' and ')}. ${piece.length === 1 ? 'This card moves' : 'They move in one piece'} to the second stack, and the ${p} goes on the first.` : fresh.length > 1 ? `The ${points[fresh.at(-2)]} on top is not beaten by the ${p}, so nobody below is either. The ${p} goes on top.` : `The ${p} is the first card on the stack.`, vars: { i }, ...show(i, { now: [i], pair: piece }, { fresh: { now: [fresh.length - 1] }, once: { pair: range(from, once.length) } }) }
        }
        const left = range(0, n).filter((k) => answer[k] === null)
        left.forEach((k) => { answer[k] = -1 })
        yield { at: 'end', say: `The games are over. What still lies on ${once.length ? 'the two stacks' : 'the first stack'} keeps its −1.`, vars: {}, ...show(n, {}, { answer: { good: left } }) }
        return answer
      },
      code: {
        python: `
def taken_down_by(points):
    answer = [-1] * len(points)                      #@ begin
    fresh, once = [], []                             #@ begin
    for i, p in enumerate(points):
        while once and points[once[-1]] < p:         #@ down
            answer[once.pop()] = p                   #@ down
        k = len(fresh)
        while k > 0 and points[fresh[k - 1]] < p:    #@ cut
            k -= 1                                   #@ cut
        once += fresh[k:]                            #@ move
        del fresh[k:]                                #@ move
        fresh.append(i)                              #@ join
    return answer                                    #@ end
`,
        js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1);  //@ begin
  const fresh = [], once = [];                       //@ begin
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    while (once.length && points[once.at(-1)] < p) { //@ down
      answer[once.pop()] = p;                        //@ down
    }
    let k = fresh.length;
    while (k > 0 && points[fresh[k - 1]] < p) k--;   //@ cut
    for (let j = k; j < fresh.length; j++) once.push(fresh[j]);   //@ move
    fresh.length = k;                                //@ move
    fresh.push(i);                                   //@ join
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] takenDownBy(int[] points) {
    int n = points.length, a = 0, b = 0;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);                         //@ begin
    int[] fresh = new int[n], once = new int[n];     //@ begin
    for (int i = 0; i < n; i++) {
      int p = points[i];
      while (b > 0 && points[once[b - 1]] < p) {     //@ down
        answer[once[--b]] = p;                       //@ down
      }
      int k = a;
      while (k > 0 && points[fresh[k - 1]] < p) k--; //@ cut
      for (int j = k; j < a; j++) once[b++] = fresh[j];   //@ move
      a = k;                                         //@ move
      fresh[a++] = i;                                //@ join
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> takenDownBy(const vector<int>& points) {
  vector<int> answer(points.size(), -1);             //@ begin
  vector<int> fresh, once;                           //@ begin
  for (int i = 0; i < (int)points.size(); i++) {
    int p = points[i];
    while (!once.empty() && points[once.back()] < p) {   //@ down
      answer[once.back()] = p;                       //@ down
      once.pop_back();                               //@ down
    }
    int k = fresh.size();
    while (k > 0 && points[fresh[k - 1]] < p) k--;   //@ cut
    once.insert(once.end(), fresh.begin() + k, fresh.end());   //@ move
    fresh.resize(k);                                 //@ move
    fresh.push_back(i);                              //@ join
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the next larger one of the next larger one',
      js: `
function takenDownBy(points) {
  const next = new Array(points.length).fill(-1), stack = [];
  points.forEach((p, i) => {
    while (stack.length && points[stack.at(-1)] < p) next[stack.pop()] = i;
    stack.push(i);
  });
  return next.map((k) => (k < 0 || next[k] < 0 ? -1 : points[next[k]]));
}
`,
    },
    {
      name: 'Lets one game count twice',
      js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1), fresh = [], once = [];
  points.forEach((p, i) => {
    let k = fresh.length;
    while (k > 0 && points[fresh[k - 1]] < p) k--;
    for (const card of fresh.splice(k)) once.push(card);
    while (once.length && points[once.at(-1)] < p) answer[once.pop()] = p;
    fresh.push(i);
  });
  return answer;
}
`,
    },
    {
      name: 'Turns the order round when cards move on',
      js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1), fresh = [], once = [];
  points.forEach((p, i) => {
    while (once.length && points[once.at(-1)] < p) answer[once.pop()] = p;
    while (fresh.length && points[fresh.at(-1)] < p) once.push(fresh.pop());
    fresh.push(i);
  });
  return answer;
}
`,
    },
    {
      name: 'Counts the same points as more',
      js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1), fresh = [], once = [];
  points.forEach((p, i) => {
    while (once.length && points[once.at(-1)] <= p) answer[once.pop()] = p;
    let k = fresh.length;
    while (k > 0 && points[fresh[k - 1]] <= p) k--;
    for (const card of fresh.splice(k)) once.push(card);
    fresh.push(i);
  });
  return answer;
}
`,
    },
    {
      name: 'Takes down only one card for each game',
      js: `
function takenDownBy(points) {
  const answer = new Array(points.length).fill(-1), fresh = [], once = [];
  points.forEach((p, i) => {
    if (once.length && points[once.at(-1)] < p) answer[once.pop()] = p;
    let k = fresh.length;
    while (k > 0 && points[fresh[k - 1]] < p) k--;
    for (const card of fresh.splice(k)) once.push(card);
    fresh.push(i);
  });
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going on from the first larger number', text: 'The second larger number has to be larger than the card itself, not larger than the first one that beat it. It can well be lower than that one.', wrong: 'Takes the next larger one of the next larger one', shows: { points: [1, 5, 3] } },
    { title: 'Looking at the first stack first', text: 'Then a card moves to the second stack and the same game takes it down at once. One game would count twice, and you get the first larger number for all cards.', wrong: 'Lets one game count twice', shows: { points: [2, 4, 6] } },
    { title: 'Moving the cards one by one', text: 'Who takes a card off one stack and puts it on the other turns the order round. The largest then lies on top and hides smaller ones. Move the piece as a whole, or over a third stack.', wrong: 'Turns the order round when cards move on', shows: { points: [3, 2, 5, 3] } },
    { title: 'Writing <= instead of <', text: 'The same number of points does not beat a card. Cards with equal points may lie on each other, and they fall together.', wrong: 'Counts the same points as more', shows: { points: [3, 3, 3] } },
  ],
  questions: [
    { q: 'How do I find the third larger number?', a: 'With a third stack. For each new number go through the stacks from the last one to the first: on the last one the numbers get their answer, on the others the beaten piece moves one stack further. For k stacks that takes O(k · n).' },
    { q: 'Is there a way without stacks?', a: 'Yes. Go through the numbers from the largest to the smallest and keep the places of those you had before in a sorted set. All of them are larger, so the second place to the right of the new one in this set is the answer. That takes O(n log n).' },
    { q: 'Why may the heap stay out of it?', a: 'A heap is made for things that come in any order. Here they come in an order that fits: everything left on the second stack is at least as large as the new number, everything that comes is smaller. Sorting would only confirm that.' },
    { q: 'How many cards can move at once?', a: 'All of them that are on the first stack. That happens when the numbers fall for a long time and then a very large one comes. Still no card moves twice, so the sum over all games stays below n.' },
  ],
  related: ['next-larger-value-to-the-right', 'take-away-the-next-value-that-is-not-larger', 'next-larger-value-in-a-ring', 'k-th-largest-in-a-stream'],
}
