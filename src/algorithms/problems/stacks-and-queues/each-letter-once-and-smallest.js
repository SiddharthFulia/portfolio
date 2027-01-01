const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const AZ = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 740,
  title: 'Each letter once, smallest order',
  also: ['remove duplicate letters', 'smallest subsequence of distinct characters', 'lexicographically smallest unique letters'],
  level: 'hard',
  sections: ['strings', 'greedy'],
  tags: ['stack', 'monotonic stack', 'greedy'],
  topics: ['stacks'],
  about: 'Children wear letters on a stage. One of each letter may stay. Who has to go, so that their word comes first in the dictionary?',

  task: [
    'Children stand in a row on a stage, each with a small letter on the shirt, and `letters` names them from left to right. There are too many for the narrow stage. So of each letter that is there exactly one child stays, and all others step down. Nobody changes places, the row only closes up.',
    'Which child of a letter stays makes a difference to the word that the row spells in the end. Return the one that comes first in the dictionary among all the words that are possible.',
  ],
  call: {
    name: 'smallestOnce',
    takes: { letters: { type: 'string', label: 'Letters on the shirts', least: 0, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { letters: 'cinnamon' }, out: 'ciamon', why: 'Only n is there more than once. With the first or second n the word is “cinamo”, with the last one “ciamon”. That comes earlier.' },
    { in: { letters: 'banana' }, out: 'ban', why: 'b is there only once and stands in front, so it stays in front. Behind it “an” is better than “na”.' },
    { in: { letters: 'tomato' }, out: 'mato', why: 'The first t and the first o step down. Both letters come again behind the a.' },
    { in: { letters: 'acorn' }, out: 'acorn', why: 'No letter is there twice, so everybody stays.' },
  ],
  limits: [
    { is: '0 to 100,000 children', so: 'If each of 26 letters is there thousands of times, nobody can try every choice.' },
    { is: '26 different letters', so: 'The answer never has more than 26 letters, however long the row is.', met: ({ letters }) => new Set(letters).size === 26 },
  ],
  hints: [
    'The first letter of the answer counts most. How far to the right may you look for it, so that no other letter gets lost?',
    'Read from left to right and keep a word that is good so far. When a smaller letter comes, the larger one before it is in the way. When may it leave?',
    'A letter may only leave if it comes again. So note for each letter at which place it comes for the last time. And what do you do with a letter that is in the word already?',
  ],
  asks: {
    views: { letters: { type: 'row', label: 'on the stage' }, word: { type: 'row', label: 'the word that is left', index: false } },
    *steps({ letters }) {
      const draw = (say, tone = {}, word = [], look = {}) => ({ say, letters: { cells: letters, tone }, word: { cells: word, tone: look } })
      yield draw('Eight children. The n is there three times, and everything else once.', { now: [2, 3, 7] })
      yield draw('One n stays, the other two step down. We can choose which one stays.', { now: [2, 3, 7] })
      yield draw('If the first n stays, the word is “cinamo”.', { good: [2], gone: [3, 7] }, [...'cinamo'], { now: [2] })
      yield draw('If the last n stays, the word is “ciamon”. In a dictionary it stands before “cinamo”, because a comes before n.', { good: [7], gone: [2, 3] }, [...'ciamon'], { good: [2] })
      yield draw('Sorted by the alphabet it would be “acimno”. But nobody changes places, and c and i stand before the a.', { bad: [0, 1, 4] }, [...'acimno'], { bad: range(0, 6) })
      yield draw('So the answer is “ciamon”.', { gone: [2, 3] }, [...'ciamon'], { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'Empty stage', in: { letters: '' } },
    { name: 'One kind only', in: { letters: 'eeeee' } },
    { name: 'Everything can leave once', in: { letters: 'cbacba' } },
    { name: 'The old copy stands better', in: { letters: 'aba' } },
    { name: 'A letter in the middle has to stay', in: { letters: 'dcbdabd' } },
    { name: 'The smallest comes last', in: { letters: 'cbcba' } },
    { name: 'Leaves twice and comes back', in: { letters: 'dbdadc' } },
    { name: 'All letters, backwards', in: { letters: [...AZ].reverse().join('') } },
    { name: 'Backwards, then forwards', in: { letters: [...AZ].reverse().join('') + AZ } },
  ],
  large: [1000, 100000],
  // A short word in which every letter is drawn out and mixed with the next one:
  // letters thrown about at random would nearly always give the whole alphabet
  random(r, n = r.int(0, 10)) {
    if (n <= 10) return { letters: r.word(n, r.pick(['abc', 'abcd', 'abcde'])) }
    const word = r.word(r.int(30, 80), AZ)
    return { letters: range(0, n).map((i) => word[Math.min(word.length - 1, Math.floor((i * word.length) / n) + r.int(0, 1))]).join('') }
  },
  worst: (n) => ({ letters: Array.from({ length: n }, (_, i) => AZ[25 - (i % 26)]).join('') }),

  approaches: [
    {
      id: 'one-letter-after-the-other',
      name: 'Find the best next letter, again and again',
      time: 'O(a · n)', space: 'O(a)',
      growth: false,
      cost: 'Here a is the number of different letters, at most 26. For each letter of the answer the row is walked through once more.',
      idea: [
        'The first letter counts most, so it should be as small as possible. But you may not go too far to the right: every other kind must still stand behind the place you choose.',
        'So walk in from the right end until each missing kind has turned up. This place is the limit. Take the smallest letter up to there, and of several equal ones the first.',
        'Then go on in the same way behind the chosen place, with one kind less.',
      ],
      right: 'Behind the limit some missing kind does not come any more. If the next letter were taken there, that kind would be lost. Up to the limit every choice still leads to a full word. The smallest letter is then the best start whatever follows, and its first copy leaves the most behind it.',
      use: 'When the greedy choice should be easy to check. With only 26 kinds of letters it is fast enough as well.',
      views: { letters: { type: 'row', label: 'on the stage' }, word: { type: 'row', label: 'the word', index: false } },
      *steps({ letters }) {
        const n = letters.length, kinds = new Set(letters).size, word = [], taken = []
        const draw = (at, say, tone = {}, more = {}, look = {}) => ({ at, say, vars: { missing: kinds - word.length }, letters: { cells: letters, tone, ...more }, word: { cells: [...word, ...Array(kinds - word.length).fill('')], tone: look } })
        const missing = new Set(letters)
        yield draw('begin', n ? `${kinds} ${kinds === 1 ? 'kind' : 'different kinds'} of letters, so the word gets ${kinds} ${kinds === 1 ? 'letter' : 'letters'}. We choose them from the front.` : 'The row is empty, and so is the word.')
        let start = 0
        while (missing.size) {
          const open = new Set(missing)
          let limit = n
          while (open.size) open.delete(letters[--limit])
          let best = -1
          for (let i = start; i <= limit; i++) if (missing.has(letters[i]) && (best < 0 || letters[i] < letters[best])) best = i
          const c = letters[best], last = letters[limit]
          missing.delete(c); word.push(c); taken.push(best)
          const fair = range(start, limit + 1).filter((i) => i !== best && (missing.has(letters[i]) || letters[i] === c))
          yield draw(['limit', 'take'], start === limit ? `${c} at place ${limit} does not come again behind it. So it has to be the next one.` : `The last ${last} stands at place ${limit}. So choose from places ${start} to ${limit}. The smallest letter there is ${c}.`, { kept: taken.slice(0, -1), pair: fair, good: [best], gone: range(0, start).filter((i) => !taken.includes(i)) }, { span: { choice: [start, limit, 'pair'] } }, { good: [word.length - 1] })
          start = best + 1
        }
        if (n) yield draw('end', `No kind is missing any more. The word is “${word.join('')}”.`, { good: taken, gone: range(0, n).filter((i) => !taken.includes(i)) }, {}, { good: range(0, kinds) })
        return word.join('')
      },
      code: {
        python: `
def smallest_once(letters):
    missing, start, word = set(letters), 0, []     #@ begin
    while missing:
        limit, to_see = len(letters), set(missing)
        while to_see:
            limit -= 1
            to_see.discard(letters[limit])         #@ limit
        best = min(letters[i] for i in range(start, limit + 1) if letters[i] in missing)   #@ take
        start = letters.index(best, start) + 1
        missing.remove(best)
        word.append(best)
    return "".join(word)                           #@ end
`,
        js: `
function smallestOnce(letters) {
  const missing = new Set(letters);                //@ begin
  let start = 0, word = "";                        //@ begin
  while (missing.size > 0) {
    const toSee = new Set(missing);
    let limit = letters.length, best = -1;
    while (toSee.size > 0) {
      toSee.delete(letters[--limit]);              //@ limit
    }
    for (let i = start; i <= limit; i++) {
      const fits = missing.has(letters[i]);
      if (fits && (best < 0 || letters[i] < letters[best])) best = i;   //@ take
    }
    missing.delete(letters[best]);
    word += letters[best];
    start = best + 1;
  }
  return word;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String smallestOnce(String letters) {
    Set<Character> missing = new HashSet<>();      //@ begin
    for (int i = 0; i < letters.length(); i++) missing.add(letters.charAt(i));
    StringBuilder word = new StringBuilder();
    int start = 0;                                 //@ begin
    while (!missing.isEmpty()) {
      Set<Character> toSee = new HashSet<>(missing);
      int limit = letters.length(), best = -1;
      while (!toSee.isEmpty()) {
        toSee.remove(letters.charAt(--limit));     //@ limit
      }
      for (int i = start; i <= limit; i++) {
        char x = letters.charAt(i);
        if (!missing.contains(x)) continue;
        if (best < 0 || x < letters.charAt(best)) best = i;   //@ take
      }
      missing.remove(letters.charAt(best));
      word.append(letters.charAt(best));
      start = best + 1;
    }
    return word.toString();                        //@ end
  }
}
`,
        cpp: `
#include <set>
#include <string>
using namespace std;

string smallestOnce(const string& letters) {
  set<char> missing(letters.begin(), letters.end());   //@ begin
  string word;
  int start = 0;                                   //@ begin
  while (!missing.empty()) {
    set<char> toSee = missing;
    int limit = letters.size(), best = -1;
    while (!toSee.empty()) {
      toSee.erase(letters[--limit]);               //@ limit
    }
    for (int i = start; i <= limit; i++) {
      if (!missing.count(letters[i])) continue;
      if (best < 0 || letters[i] < letters[best]) best = i;   //@ take
    }
    missing.erase(letters[best]);
    word += letters[best];
    start = best + 1;
  }
  return word;                                     //@ end
}
`,
      },
    },
    {
      id: 'leave-if-you-come-again',
      name: 'A stack that lets go of what comes again',
      time: 'O(n)', space: 'O(a)',
      cost: 'Each letter goes onto the stack at most once and leaves it at most once. The stack never holds more than a letters, the number of kinds, at most 26.',
      idea: [
        'First note for each letter at which place it comes for the last time. Then read from left to right and keep the best word so far on a stack.',
        'A smaller letter would like to stand further in front. So it asks the one on top: are you larger than I am, and **do you come again later**? If both are true, the one on top leaves, because its later copy will do. Then the next one is asked.',
        'The first one that says no stops this, and the new letter goes on top. A letter that is on the stack already is skipped.',
      ],
      right: 'If a larger letter leaves in favour of a smaller one, the word gets smaller at that place, and nothing is lost because the larger one comes again. One that does not come again has to stay. Those below it stay as well: they are smaller than it, or they do not come again either. If one of them left, the word would only get larger.',
      use: 'Whenever something in front may be given up for something better, but only under a condition. Here the condition is a look at the last place.',
      views: { letters: { type: 'row', label: 'on the stage' }, word: { type: 'stack', label: 'the word so far' } },
      *steps({ letters }) {
        const n = letters.length, word = [], from = []
        const again = (c, i) => letters.indexOf(c, i + 1)
        const draw = (at, say, i, tone = {}, look = {}) => ({ at, say, vars: {}, letters: { cells: letters, at: i === undefined ? {} : { i }, tone: { gone: range(0, i ?? n).filter((x) => !from.includes(x)), kept: from.filter((x) => x !== i), ...(i !== undefined && { now: [i] }), ...tone } }, word: { cells: word, tone: look } })
        yield { ...draw('begin', n ? 'First note the last place of every letter. Then read from the left. The stack is still empty.' : 'The row is empty, and so is the word.', undefined, { gone: [], good: range(0, n).filter((i) => again(letters[i], i) < 0) }) }
        for (let i = 0; i < n; i++) {
          const c = letters[i]
          if (word.includes(c)) { yield draw('skip', `${c} is in the word already, and there it stands better. This one steps down.`, i, {}, { good: [word.indexOf(c)] }); continue }
          while (word.length && word.at(-1) > c && again(word.at(-1), i) > 0) {
            const x = word.pop(), later = again(x, i)
            from.pop()
            yield draw('leave', `${x} is larger than ${c}, and it comes again at place ${later}. So it can leave now.`, i, { pair: [later] }, {})
          }
          const top = word.at(-1), stays = top > c
          word.push(c); from.push(i)
          yield draw('keep', top === undefined ? `${c} goes onto the empty stack.` : stays ? `${top} is larger than ${c}, but no ${top} comes any more. It has to stay, and ${c} goes on top.` : `${top} is smaller than ${c}, so it stays in front. ${c} goes on top.`, i, {}, { ...(stays && { bad: [word.length - 2] }), now: [word.length - 1] })
        }
        yield draw('end', n ? `The row is read. From the bottom to the top the stack says “${word.join('')}”.` : 'Nothing is left to do.', undefined, { good: from, kept: [] }, { good: range(0, word.length) })
        return word.join('')
      },
      code: {
        python: `
def smallest_once(letters):
    last = {x: i for i, x in enumerate(letters)}   #@ begin
    word, inside = [], set()                       #@ begin
    for i, letter in enumerate(letters):
        if letter in inside:
            continue                               #@ skip
        while word and word[-1] > letter and last[word[-1]] > i:
            inside.remove(word.pop())              #@ leave
        word.append(letter)                        #@ keep
        inside.add(letter)
    return "".join(word)                           #@ end
`,
        js: `
function smallestOnce(letters) {
  const last = {}, word = [], inside = new Set();
  for (let i = 0; i < letters.length; i++) {       //@ begin
    last[letters[i]] = i;                          //@ begin
  }
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    if (inside.has(letter)) continue;              //@ skip
    while (word.at(-1) > letter && last[word.at(-1)] > i) {
      inside.delete(word.pop());                   //@ leave
    }
    word.push(letter);                             //@ keep
    inside.add(letter);
  }
  return word.join("");                            //@ end
}
`,
        java: `
class Solution {
  static String smallestOnce(String letters) {
    int[] last = new int[128];
    boolean[] inside = new boolean[128];
    for (int i = 0; i < letters.length(); i++) {   //@ begin
      last[letters.charAt(i)] = i;                 //@ begin
    }
    StringBuilder word = new StringBuilder();
    for (int i = 0; i < letters.length(); i++) {
      char letter = letters.charAt(i);
      if (inside[letter]) continue;                //@ skip
      while (word.length() > 0) {
        char top = word.charAt(word.length() - 1);
        if (top < letter || last[top] < i) break;
        inside[top] = false;                       //@ leave
        word.setLength(word.length() - 1);         //@ leave
      }
      word.append(letter);                         //@ keep
      inside[letter] = true;
    }
    return word.toString();                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string smallestOnce(const string& letters) {
  vector<int> last(128), inside(128);
  int n = letters.size();
  for (int i = 0; i < n; i++) last[letters[i]] = i;   //@ begin
  string word;
  for (int i = 0; i < n; i++) {
    char letter = letters[i];
    if (inside[letter]) continue;                  //@ skip
    while (!word.empty() && word.back() > letter && last[word.back()] > i) {
      inside[word.back()] = 0;                     //@ leave
      word.pop_back();                             //@ leave
    }
    word.push_back(letter);                        //@ keep
    inside[letter] = 1;
  }
  return word;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the first one of each kind',
      js: `
function smallestOnce(letters) {
  return [...new Set(letters)].join("");
}
`,
    },
    {
      name: 'Lets larger letters leave that never come again',
      js: `
function smallestOnce(letters) {
  const word = [];
  for (const letter of letters) {
    if (word.includes(letter)) continue;
    while (word.at(-1) > letter) word.pop();
    word.push(letter);
  }
  return word.join("");
}
`,
    },
    {
      name: 'Takes the newer copy when a letter comes again',
      js: `
function smallestOnce(letters) {
  let word = [];
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    word = word.filter((x) => x !== letter);
    while (word.at(-1) > letter && letters.indexOf(word.at(-1), i) > 0) word.pop();
    word.push(letter);
  }
  return word.join("");
}
`,
    },
    {
      name: 'Asks only the one on top',
      js: `
function smallestOnce(letters) {
  const word = [];
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    if (word.includes(letter)) continue;
    if (word.at(-1) > letter && letters.indexOf(word.at(-1), i) > 0) word.pop();
    word.push(letter);
  }
  return word.join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Always keeping the first copy', text: 'The first copy of a large letter often stands too far in front. If the letter comes again, it is better to wait for the later one.', wrong: 'Keeps the first one of each kind', shows: { letters: 'baby' } },
    { title: 'Losing a letter', text: 'A larger letter may only leave if there is another one further right. Without this question it is gone for good, and the word is too short.', wrong: 'Lets larger letters leave that never come again', shows: { letters: 'cab' } },
    { title: 'Replacing the old copy by the new one', text: 'The letter right above the old copy is larger than it, otherwise the old one would have left by then. If the old copy goes, the larger letter moves to its place.', wrong: 'Takes the newer copy when a letter comes again', shows: { letters: 'anna' } },
    { title: 'Asking only once', text: 'When the one on top has left, the next one lies on top, and it may be too large as well. So the question belongs in a loop.', wrong: 'Asks only the one on top', shows: { letters: 'dcbdabd' } },
  ],
  questions: [
    { q: 'What is different from taking k digits out of a number?', a: 'There anyone may leave until k are gone, so one counter for all is enough. Here each kind has its own condition: the last copy of a letter can never leave, however large it is. That is why the last place of each letter has to be known before the walk begins.' },
    { q: 'Why may a letter that is on the stack already be skipped?', a: 'Look at the letter right above the old copy. If it were smaller, it would have made the old copy leave, because that one comes again. So it is larger. Without the old copy the larger one would move to its place, and the word would come later in the dictionary.' },
    { q: 'Does it matter that there are only 26 kinds?', a: 'Not for the stack, which looks at each child once and asks a set whether the letter is inside. The other way needs one walk for each kind. With 26 kinds that hardly counts, but with numbers in place of letters there could be as many kinds as places.' },
    { q: 'How could I look for the largest word?', a: 'Turn the comparison round, so that a smaller letter on top leaves for a larger one if it comes again. Everything else stays the same, also the question whether it comes again.' },
  ],
  related: ['remove-k-digits-for-the-smallest-number', 'next-larger-value-to-the-right', 'remove-equal-neighbours'],
}
