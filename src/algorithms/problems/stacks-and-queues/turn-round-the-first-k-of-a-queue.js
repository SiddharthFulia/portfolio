const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const SIZE = 200000
const MILLION = 1000000
const songs = (r, n) => r.ints(n, 1, MILLION)

export default {
  rank: 10008,
  title: 'Turn round the first k of a queue',
  also: ['reverse the first k elements of a queue', 'reverse part of a queue with a stack', 'queue and stack together', 'rotate a queue'],
  level: 'easy',
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['queue', 'stack', 'simulation'],
  topics: ['queues', 'stacks'],
  about: 'The next k songs of a playlist should come in the opposite order. But the player lets you take only the front song out and add songs at the end.',

  task: [
    'A music player has a waiting list. `songs` has the numbers of the songs in it, the one that plays next at the front. A song may be in the list more than once.',
    'You want to hear the first `k` songs in the opposite order, and after them all the others in the order they have now.',
    'The player can do only two things with its list: give you the song at the front, and add a song at the end. Beside it you may make a pile of your own. Return the numbers in the waiting list afterwards, again from the front to the end. With `k = 0` nothing changes.',
  ],
  call: {
    name: 'turnFirst',
    takes: {
      songs: { type: 'int[]', label: 'Songs, the next one first', min: 1, max: MILLION, least: 1, upTo: SIZE, most: 7 },
      k: { type: 'int', label: 'Songs to turn round', min: 0, max: SIZE, most: 7 },
    },
    gives: 'int[]',
    valid: ({ songs: list, k }) => (k > list.length ? `There ${list.length === 1 ? 'is only 1 song' : `are only ${list.length} songs`} in the list, so k can't be ${k}.` : undefined),
  },
  examples: [
    { in: { songs: [14, 3, 27, 8, 5, 19], k: 4 }, out: [8, 27, 3, 14, 5, 19], why: 'The first four, 14, 3, 27 and 8, come in the opposite order. 5 and 19 stay behind them.' },
    { in: { songs: [6, 2, 9], k: 3 }, out: [9, 2, 6], why: 'All songs are turned round, and there are no others.' },
    { in: { songs: [4, 7, 7, 1, 30], k: 2 }, out: [7, 4, 7, 1, 30], why: 'Only 4 and the first 7 change places. The second 7 is a song like all others and stays where it is.' },
    { in: { songs: [11, 5], k: 0 }, out: [11, 5], why: 'No song is to be turned round.' },
  ],
  limits: [
    { is: '1 to 200,000 songs', so: 'Going round the whole list again for each of the k songs would be up to 20 billion moves.' },
    { is: 'k from 0 to the number of songs', so: 'Both ends are allowed: nothing to turn, and nobody left behind.', met: ({ songs: list, k }) => k === 0 || k === list.length },
    { is: 'Each song number between 1 and 1,000,000', so: 'They are only moved, never counted with.' },
  ],
  hints: [
    'Take the first `k` songs out one by one and put them somewhere. From what kind of place do they come back in the opposite order?',
    'When you add these songs again, they stand at the end of the list. Who is in front of them now, and who should be?',
    'The others have to get behind again without changing their order. You may take a song out at the front and add it at the end at once. How many times?',
  ],
  asks: {
    views: { queue: { type: 'queue', label: 'waiting list, the next song on the left' } },
    *steps({ songs: list }) {
      yield { say: 'Six songs wait, and 14 would play next. The first four should be turned round.', queue: { cells: list, tone: { now: [0, 1, 2, 3] } } }
      yield { say: 'They come in the opposite order: 8, 27, 3, 14.', queue: { cells: [8, 27, 3, 14, 5, 19], tone: { good: [0, 1, 2, 3] } } }
      yield { say: 'The others stay behind them, 5 before 19 as it was.', queue: { cells: [8, 27, 3, 14, 5, 19], tone: { kept: [4, 5] } } }
      yield { say: 'This would be wrong: the order of the four is right, but the others have got in front.', queue: { cells: [5, 19, 8, 27, 3, 14], tone: { bad: [0, 1] } } }
      yield { say: 'So return 8, 27, 3, 14, 5, 19.', queue: { cells: [8, 27, 3, 14, 5, 19], tone: { good: [0, 1, 2, 3, 4, 5] } } }
    },
  },
  hidden: [
    { name: 'One song, turned round', in: { songs: [42], k: 1 }, breaks: 'Code that wants something to be left over. One song turned round is the same song.' },
    { name: 'Only the first one', in: { songs: [8, 3, 5], k: 1 }, breaks: 'Forgetting to send the others round. Turning one song changes nothing, so the list must come out as it was.', catches: ['Leaves the others in front', 'Turns the whole list', 'Sends k songs round'] },
    { name: 'Everything', in: { songs: [12, 7, 31, 2], k: 4 }, breaks: 'Treating the full length as a special case and doing nothing. Here all four have to be turned.', catches: ['Does nothing when all are to be turned'] },
    { name: 'All but one', in: { songs: [9, 4, 16, 1, 25], k: 4 }, breaks: 'Sending round as many songs as were turned. Only one other song is there, so only one has to go to the end.', catches: ['Sends k songs round'] },
    { name: 'Two of seven', in: { songs: [3, 18, 6, 6, 40, 2, 11], k: 2 }, breaks: 'Turning the wrong end, or turning all of them. Five songs must keep their order.', catches: ['Turns the last k', 'Turns the whole list', 'Sends k songs round'] },
    { name: 'Smallest and largest number', in: { songs: [MILLION, 1, MILLION, 1, 1], k: 2 }, breaks: 'Recognising songs by their numbers. The same number stands in the part that is turned and in the other one.', catches: ['Piles the songs on a second queue'] },
    { name: 'Largest size, by chance', size: SIZE, make: 'random', breaks: 'Going round the whole list for every single song, and each of the small slips.', catches: ['only-the-queue', 'Turns the last k', 'Leaves the others in front', 'Piles the songs on a second queue'] },
    { name: 'Largest size, nothing to turn', size: SIZE, make: (r, n) => ({ songs: songs(r, n), k: 0 }), breaks: 'Taking one song too many. With k = 0 none of the 200,000 songs may change its place.', catches: ['Turns the whole list'] },
    { name: 'Largest size, all of them', size: SIZE, make: 'worst', breaks: 'Bringing the songs out one by one from the back. For each of them nearly the whole list has to go round.', catches: ['only-the-queue', 'Does nothing when all are to be turned', 'Piles the songs on a second queue'] },
  ],
  random: (r, n = r.int(1, 7)) => (n > 7 ? { songs: songs(r, n), k: n - (n >> 2) } : { songs: r.ints(n, 1, r.pick([4, 30])), k: r.int(0, n) }),
  worst: (n) => ({ songs: range(1, n + 1), k: n }),

  approaches: [
    {
      id: 'only-the-queue',
      name: 'Without a pile, round and round',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'To reach the last of the songs that are left to turn, all before it go round, and then the others as well. For 200,000 songs that are all turned, this makes about 20 billion moves.',
      idea: [
        'The song that should play first is the one at place `k`. Bring it to the front: take out the `k - 1` songs before it and add each of them at the end again. Now take it out and write it into a new list.',
        'Then let the others go by until the first song is at the front again, and fetch the one that was before the last one you took. After `k` turns the old list holds only the others, in their old order, and they follow.',
      ],
      right: 'Going round never changes who stands behind whom, apart from where the list begins. So after every turn the songs that are left stand as at the start, and the last of those to be turned is always found at the same kind of place. They reach the new list from the last to the first.',
      use: 'Only if there is really no second place to put songs on. With very small k it is not much slower.',
      views: { queue: { type: 'queue', label: 'waiting list' }, turned: { type: 'row', label: 'new list', index: false } },
      *steps({ songs: list, k }) {
        const queue = [...list], turned = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, queue: { cells: [...queue], tone }, turned: { cells: range(0, list.length).map((i) => turned[i] ?? null) } })
        yield draw('begin', k ? `${list.length} songs wait, and the first ${k} are to be turned round.` : 'Nothing is to be turned round.', { pair: range(0, k) })
        for (let left = k; left > 0; left--) {
          const before = queue.splice(0, left - 1)
          queue.push(...before)
          yield draw(before.length ? 'round' : [], before.length ? `${and(before)} ${before.length === 1 ? 'goes' : 'go'} to the end, so that ${queue[0]} is at the front.` : `${queue[0]} is at the front already.`, { now: [0], pair: range(queue.length - before.length, queue.length) })
          const song = queue.shift()
          turned.push(song)
          const others = queue.splice(0, list.length - k)
          queue.push(...others)
          yield draw(['take', ...(others.length ? ['others'] : [])], `Take ${song} out.${others.length ? ` Then ${and(others)} ${others.length === 1 ? 'goes' : 'go'} to the end as well.` : ''}`, { kept: range(queue.length - others.length, queue.length) })
        }
        turned.push(...queue.splice(0))
        yield { ...draw('end', list.length > k ? 'The rest of the old list follows in its order.' : 'No other songs follow, and the new list is done.'), turned: { cells: [...turned], tone: { good: range(0, turned.length) } } }
        return turned
      },
      code: {
        python: `
from collections import deque

def turn_first(songs, k):
    queue, turned = deque(songs), []                   #@ begin
    for left in range(k, 0, -1):
        for _ in range(left - 1):                      #@ round
            queue.append(queue.popleft())              #@ round
        turned.append(queue.popleft())                 #@ take
        for _ in range(len(songs) - k):                #@ others
            queue.append(queue.popleft())              #@ others
    return turned + list(queue)                        #@ end
`,
        js: `
function turnFirst(songs, k) {
  const queue = [...songs], turned = [];               //@ begin
  for (let left = k; left > 0; left--) {
    for (let i = 1; i < left; i++) {                   //@ round
      queue.push(queue.shift());                       //@ round
    }
    turned.push(queue.shift());                        //@ take
    for (let i = k; i < songs.length; i++) {           //@ others
      queue.push(queue.shift());                       //@ others
    }
  }
  return turned.concat(queue);                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] turnFirst(int[] songs, int k) {
    Deque<Integer> queue = new ArrayDeque<>();         //@ begin
    for (int song : songs) queue.addLast(song);        //@ begin
    int[] turned = new int[songs.length];              //@ begin
    int size = 0;
    for (int left = k; left > 0; left--) {
      for (int i = 1; i < left; i++) {                 //@ round
        queue.addLast(queue.pollFirst());              //@ round
      }
      turned[size++] = queue.pollFirst();              //@ take
      for (int i = k; i < songs.length; i++) {         //@ others
        queue.addLast(queue.pollFirst());              //@ others
      }
    }
    while (!queue.isEmpty()) turned[size++] = queue.pollFirst();   //@ end
    return turned;                                     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> turnFirst(const vector<int>& songs, int k) {
  queue<int> waiting;                                  //@ begin
  for (int song : songs) waiting.push(song);           //@ begin
  vector<int> turned;                                  //@ begin
  for (int left = k; left > 0; left--) {
    for (int i = 1; i < left; i++) {                   //@ round
      waiting.push(waiting.front());                   //@ round
      waiting.pop();                                   //@ round
    }
    turned.push_back(waiting.front());                 //@ take
    waiting.pop();                                     //@ take
    for (size_t i = k; i < songs.size(); i++) {        //@ others
      waiting.push(waiting.front());                   //@ others
      waiting.pop();                                   //@ others
    }
  }
  while (!waiting.empty()) {                           //@ end
    turned.push_back(waiting.front());                 //@ end
    waiting.pop();                                     //@ end
  }
  return turned;                                       //@ end
}
`,
      },
    },
    {
      id: 'pile-and-once-round',
      name: 'A pile, then the others once round',
      time: 'O(n)', space: 'O(n)',
      cost: 'The first k songs are moved twice, onto the pile and back. The others are moved once. That is n + k moves, so at most 400,000 for 200,000 songs.',
      idea: [
        'Put the first `k` songs on a pile, one on top of the other. What comes onto a pile last is the first to come off, so taking them off turns them round. Add each one at the end of the list.',
        'Now their order is right, but they stand behind the others. So take the others out at the front, one by one, and add each at the end again. There are `n - k` of them. After that they are behind, and their order is the old one.',
      ],
      right: 'A pile gives back in the opposite order, and a queue keeps the order. So the first k songs are turned exactly once and the others never. Sending exactly n - k songs round brings exactly the others to the back, whatever k is: with k = 0 the whole list goes round once and looks as before, with k = n nobody goes.',
      use: 'Whenever you have a queue and may use a stack beside it. If you can reach every place of a list, exchange songs from both ends of the first k instead. That needs no second place.',
      views: { queue: { type: 'queue', label: 'waiting list' }, pile: { type: 'stack', label: 'pile' } },
      *steps({ songs: list, k }) {
        const queue = [...list], pile = []
        const draw = (at, say, tone = {}, top = {}) => ({ at, say, vars: {}, queue: { cells: [...queue], tone }, pile: { cells: [...pile], tone: top } })
        yield draw('begin', k ? `${list.length} songs wait. The first ${k} go onto the pile.` : 'k is 0, so nothing goes onto the pile.', { pair: range(0, k) })
        for (let i = 0; i < k; i++) {
          const song = queue.shift()
          pile.push(song)
          yield draw('pile', i ? `${song} goes on top of ${pile.at(-2)}.` : `Take ${song} out at the front and lay it down.`, { pair: range(0, k - i - 1) }, { now: [i] })
        }
        for (let i = 0; i < k; i++) {
          const song = pile.pop()
          queue.push(song)
          yield draw('back', i ? `${song} lay below it and follows.` : `${song} came last, so it comes off first. Add it at the end.`, { now: [queue.length - 1], good: range(queue.length - 1 - i, queue.length - 1) })
        }
        const others = list.length - k
        if (others && k) yield draw([], `The first ${k === 1 ? 'one is' : `${k} are`} turned round, but ${others === 1 ? 'one other song stands' : `${others} others stand`} in front of ${k === 1 ? 'it' : 'them'}.`, { bad: range(0, others), good: range(others, list.length) })
        for (let i = 0; i < others; i++) {
          const song = queue.shift()
          queue.push(song)
          yield draw('others', `${song} goes from the front to the end.${i === others - 1 ? ` That was the last of ${others}.` : ''}`, { now: [list.length - 1], bad: k ? range(0, others - i - 1) : [], good: range(others - i - 1, others - i - 1 + k) })
        }
        yield draw('end', k > 1 ? `The first ${k} are turned round, and ${others ? 'the others stand behind them as before' : 'there are no others'}.` : 'The list looks as it did before.', { good: range(0, list.length) })
        return queue
      },
      code: {
        python: `
from collections import deque

def turn_first(songs, k):
    queue, pile = deque(songs), []                     #@ begin
    for _ in range(k):                                 #@ pile
        pile.append(queue.popleft())                   #@ pile
    while pile:                                        #@ back
        queue.append(pile.pop())                       #@ back
    for _ in range(len(songs) - k):                    #@ others
        queue.append(queue.popleft())                  #@ others
    return list(queue)                                 #@ end
`,
        js: `
function turnFirst(songs, k) {
  const queue = [...songs], pile = [];                 //@ begin
  let front = 0;                                       //@ begin
  for (let i = 0; i < k; i++) {                        //@ pile
    pile.push(queue[front++]);                         //@ pile
  }
  while (pile.length) {                                //@ back
    queue.push(pile.pop());                            //@ back
  }
  for (let i = k; i < songs.length; i++) {             //@ others
    queue.push(queue[front++]);                        //@ others
  }
  return queue.slice(front);                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] turnFirst(int[] songs, int k) {
    Deque<Integer> queue = new ArrayDeque<>();         //@ begin
    Deque<Integer> pile = new ArrayDeque<>();          //@ begin
    for (int song : songs) queue.addLast(song);        //@ begin
    for (int i = 0; i < k; i++) {                      //@ pile
      pile.push(queue.pollFirst());                    //@ pile
    }
    while (!pile.isEmpty()) {                          //@ back
      queue.addLast(pile.pop());                       //@ back
    }
    for (int i = k; i < songs.length; i++) {           //@ others
      queue.addLast(queue.pollFirst());                //@ others
    }
    int[] result = new int[songs.length];              //@ end
    for (int i = 0; i < result.length; i++) result[i] = queue.pollFirst();   //@ end
    return result;                                     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <stack>
#include <vector>
using namespace std;

vector<int> turnFirst(const vector<int>& songs, int k) {
  queue<int> waiting;                                  //@ begin
  stack<int> pile;                                     //@ begin
  for (int song : songs) waiting.push(song);           //@ begin
  for (int i = 0; i < k; i++) {                        //@ pile
    pile.push(waiting.front());                        //@ pile
    waiting.pop();                                     //@ pile
  }
  while (!pile.empty()) {                              //@ back
    waiting.push(pile.top());                          //@ back
    pile.pop();                                        //@ back
  }
  for (size_t i = k; i < songs.size(); i++) {          //@ others
    waiting.push(waiting.front());                     //@ others
    waiting.pop();                                     //@ others
  }
  vector<int> result;                                  //@ end
  while (!waiting.empty()) {                           //@ end
    result.push_back(waiting.front());                 //@ end
    waiting.pop();                                     //@ end
  }
  return result;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves the others in front', js: variant({ round: '0' }) },
    { name: 'Sends k songs round', js: variant({ round: 'k' }) },
    { name: 'Piles the songs on a second queue', js: variant({ off: 'pile.shift()' }) },
    { name: 'Does nothing when all are to be turned', js: variant({ first: 'if (k >= songs.length) return songs;' }) },
    { name: 'Turns the whole list', js: `
function turnFirst(songs, k) {
  return [...songs].reverse();
}
` },
    { name: 'Turns the last k', js: `
function turnFirst(songs, k) {
  const others = songs.slice(0, songs.length - k);
  return others.concat(songs.slice(songs.length - k).reverse());
}
` },
  ],
  mistakes: [
    { title: 'Stopping after the pile', text: 'What you add comes to the end of the list, so after the pile is empty the others stand in front. They have to go round once, or the first song to play is one that should wait.', wrong: 'Leaves the others in front', shows: { songs: [5, 9, 13], k: 2 } },
    { title: 'Sending the wrong number round', text: 'The others are `n - k` songs, not `k`. With exactly half of the list both are the same, so a test with four songs and k = 2 doesn\'t show it.', wrong: 'Sends k songs round', shows: { songs: [5, 9, 13], k: 1 } },
    { title: 'Taking a queue as the pile', text: 'A second queue gives the songs back in the order in which they went in, and nothing is turned. It has to be a stack, where the last one comes off first.', wrong: 'Piles the songs on a second queue', shows: { songs: [5, 9, 13], k: 3 } },
    { title: 'Asking how long the list is while it changes', text: 'If the loop for the others compares with the present length of the queue, it is right only by luck. Work out `n - k` before, or from the list that was given.' },
  ],
  questions: [
    { q: 'Why not take the numbers out and turn them in an array?', a: 'If you have an array, do that: exchange the first with the one at place k, and go inwards. But a queue lets you reach only its ends, and then a stack is what turns things round.' },
    { q: 'Could the others go round first?', a: 'No. They stand behind the first k and can\'t be reached before those are out. And while the first k lie on the pile, the list holds only the others, so going round changes nothing for them. They have to wait until the pile is back in the list.' },
    { q: 'How can I turn the last k instead?', a: 'Let the first n - k songs go round once. Now the last k are at the front. Put them on the pile and add them again, and everything stands where it should.' },
  ],
  related: ['queue-from-two-stacks', 'stack-from-queues', 'reverse-a-part-of-a-linked-list', 'remove-pairs-of-small-and-capital-letter'],
}

// The second approach with one slip
function variant({ round = 'songs.length - k', off = 'pile.pop()', first = '' }) {
  return `
function turnFirst(songs, k) {
  ${first}
  const queue = [...songs], pile = [];
  let front = 0;
  for (let i = 0; i < k; i++) pile.push(queue[front++]);
  ${off === 'pile.pop()' ? 'while (pile.length) queue.push(pile.pop());' : 'for (const song of pile) queue.push(song);'}
  for (let i = 0; i < ${round}; i++) queue.push(queue[front++]);
  return queue.slice(front);
}
`
}
