const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signs = (n) => (n === 1 ? '1 sign' : `${n} signs`)
const list = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export default {
  rank: 3007,
  title: 'Shortest piece that hides a word',
  known: ['subsequence'],
  also: ['minimum window subsequence', 'shortest substring containing a subsequence', 'hidden word in order'],
  level: 'hard',
  sections: ['sliding-window', 'strings'],
  parts: { 'two-pointers': 'side-by-side', 'sliding-window': 'shortest-window' },
  tags: ['two pointers', 'dynamic programming'],
  topics: ['arrays'],
  about: 'Find the shortest piece of a text from which a word is left when you cross out letters, in the right order.',

  task: [
    'A friend hides words in the texts he sends you. You get the word when you cross out some letters and read what is left, in the order in which it stands there.',
    'Given are a `text` and a `word`. Find the shortest piece of the text, without gaps, in which the word is hidden like this, and return the piece.',
    'If several pieces are equally short, return the one that begins first. If the word is hidden nowhere, return an empty text. Spaces are signs like any other.',
  ],
  call: {
    name: 'shortestPiece',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 14 },
      word: { type: 'string', label: 'Hidden word', least: 1, upTo: 50, most: 5 },
    },
    gives: 'string',
  },
  examples: [
    { in: { text: 'papa can plan', word: 'pan' }, out: 'plan', why: 'Cross out the l, and “pan” is left. “pa can” hides it too, but has 6 signs. “an p” holds all three letters, only in the wrong order.' },
    { in: { text: 'abbaba', word: 'aba' }, out: 'aba', why: '“abba” at the beginning hides the word as well. The better piece begins with the a at which that one ends.' },
    { in: { text: 'coat or cart', word: 'cat' }, out: 'coat', why: 'Both “coat” and “cart” have 4 letters. The first one counts.' },
    { in: { text: 'pea', word: 'ape' }, out: '', why: 'The letters are there, but no e comes behind the p that follows the a.' },
  ],
  limits: [
    { is: 'A text of 1 to 100,000 signs', so: 'From every start to the end of the text can be 5 billion looks.' },
    { is: 'A word of 1 to 50 signs', so: 'Text times word is at most 5 million. A way that looks at each letter of the text once for every letter of the word is fast enough.' },
  ],
  hints: [
    'Begin at some place and wait for the letters of the word, one after the other. Can any piece from this place end earlier than your walk does?',
    'You know the earliest end now. But the first p you met need not be the best beginning for this end. In which direction do you have to walk to find the best one?',
    'After that, which beginnings are done for good? The next search starts right behind the beginning you have found, not behind the end.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false } },
    *steps({ text, word }) {
      const draw = (say, tone = {}, span) => ({ say, text: { cells: text, tone, span: span ? { piece: span } : {} }, word: { cells: word } })
      yield draw('A text and a word. The word is hidden in some pieces of the text.')
      yield draw('In “pa can” cross out the space, the c and one a. What is left reads pan.', { good: [2, 3, 7], gone: [4, 5, 6] }, [2, 7])
      yield draw('“an p” is shorter and has all three letters. But they read anp, and the order has to be right.', { bad: [6, 7, 9], gone: [8] }, [6, 9])
      yield draw('“plan” hides pan with only one letter to cross out.', { good: [9, 11, 12], gone: [10] }, [9, 12])
      yield draw('No piece with fewer signs does it. Return “plan”, the piece and not the word.', { good: range(9, 13) }, [9, 12])
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'k', word: 'k' }, breaks: 'Code that wants at least two places for a beginning and an end. Here both are the same place.' },
    { name: 'The word is longer', in: { text: 'ab', word: 'abc' }, breaks: 'Code that reads on behind the end of the text while it waits for the c.', catches: ['Gives the whole text when nothing is hidden'] },
    { name: 'All letters, wrong order', in: { text: 'stop', word: 'pots' }, breaks: 'Counting letters. All four are in the text, but the word cannot be read from left to right.', catches: ['Takes any piece with all the letters', 'Gives the whole text when nothing is hidden'] },
    { name: 'The same letter twice', in: { text: 'abca', word: 'aa' }, breaks: 'Looking for the second a from the place of the first one on. That finds the same letter again.', catches: ['Uses one letter twice'] },
    { name: 'Many beginnings, one end', in: { text: 'aaab', word: 'ab' }, breaks: 'Keeping the first a that was met. The end stays at the b, but the last a is the better beginning.', catches: ['Keeps the beginning it met first'] },
    { name: 'Two pieces share letters', in: { text: 'tootot', word: 'tot' }, breaks: 'Searching on behind the end of a found piece. The better one begins inside the first.', catches: ['Goes on behind the end'] },
    { name: 'Three equally short pieces', in: { text: 'a1b a2b a3b', word: 'ab' }, breaks: 'Comparing with “not longer” in place of “shorter”. Then the last of the three wins.', catches: ['Takes the last of equally short pieces'] },
    { name: 'The text is the word', in: { text: 'level', word: 'level' }, breaks: 'Code that gives up one letter too early and never looks at the last one.' },
    { name: 'Equal pieces at both ends', size: 2000, make: (r, n) => ({ text: `a1b${'x'.repeat(Math.max(0, n - 6))}a2b`, word: 'ab' }), breaks: 'Letting a later piece win when it is just as short. Here 1,994 other signs lie between the two.', catches: ['Takes the last of equally short pieces'] },
    { name: 'Largest size, hidden nowhere', size: 100000, make: (r, n) => ({ text: r.word(n, 'abcde'), word: `${r.word(49, 'abcde')}z` }), want: () => '', breaks: 'Trying all beginnings although the first one has shown already that no z will come.', catches: ['Gives the whole text when nothing is hidden'] },
    { name: 'Largest size, the end comes last', size: 100000, make: 'worst', breaks: 'Walking to the end of the text from every beginning. The only b is the last sign, so that makes 5 billion looks.', catches: ['every-start'] },
    { name: 'Largest size, one letter only', size: 100000, make: (r, n) => ({ text: 'a'.repeat(n), word: 'a'.repeat(Math.min(50, n)) }), want: ({ word }) => word, breaks: 'Cutting out all 99,951 pieces to compare them. Each one is as long as the first, so none of them has to be copied.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Keeping the first beginning of every piece, which is nearly always too early here. Counting letters fails too: many shorter pieces have them all.', catches: ['Takes any piece with all the letters', 'Keeps the beginning it met first'] },
  ],
  random(r, n = r.int(1, 12)) {
    if (n > 12) return { text: r.word(n, 'abcdefgh'), word: r.word(10, 'abcdefgh') }
    const letters = r.pick(['ab', 'abc'])
    return { text: r.word(n, letters), word: r.word(r.int(1, 4), letters) }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b`, word: 'ab' }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk right from every beginning',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n beginnings, and a walk may have to go to the end of the text: n + (n − 1) + … looks, 5 billion for 100,000 signs.',
      idea: [
        'Take a beginning and walk to the right. Wait for the first letter of the word, then for the second, and so on. Where the last one is found, the piece ends.',
        'Do this for every beginning and keep the shortest piece. If a walk runs off the end of the text, stop altogether: a later beginning has even less text in front of it.',
      ],
      right: 'Taking each letter at the first chance leaves the most room for the letters after it, so no piece with this beginning can end earlier. All beginnings are tried from left to right, and only a shorter piece replaces the old one. So the first of the shortest pieces stays.',
      use: 'For texts of a few thousand signs, and to check the faster ways.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false } },
      *steps({ text, word }) {
        const n = text.length, m = word.length
        let first = 0, size = n + 1
        yield { at: 'begin', say: 'Try each place as a beginning. No piece has been found yet.', vars: { size: '–' }, text: { cells: text }, word: { cells: word } }
        for (let start = 0; start < n; start++) {
          const found = []
          let k = 0, i = start
          while (i < n && k < m) {
            if (text[i] === word[k]) { k++; found.push(i) }
            i++
          }
          if (k < m) {
            yield { at: ['walk', 'stop'], say: `From place ${start} on (counted from 0), ${k ? `“${word.slice(0, k)}” is found, but no ${word[k]} behind it` : `there is no ${word[k]}`}. Later beginnings see even less text, so stop.`, vars: { start, size: size > n ? '–' : size }, text: { cells: text, at: { start }, tone: { gone: range(0, start), now: found } }, word: { cells: word, tone: { good: range(0, k), bad: [k] } } }
            break
          }
          const better = i - start < size
          if (better) { first = start; size = i - start }
          yield { at: better ? ['walk', 'best'] : 'walk', say: `From place ${start} (counted from 0), ${m === 1 ? `the ${word} comes at ${found[0]}` : `the letters come at ${list(found)}`}. That makes ${signs(i - start)}${better ? ', the shortest piece so far.' : `, not fewer than ${size}.`}`, vars: { start, size }, text: { cells: text, at: { start }, span: { piece: [start, i - 1] }, tone: { gone: range(0, start), [better ? 'good' : 'pair']: found } }, word: { cells: word, tone: { good: range(0, m) } } }
        }
        const none = size > n
        yield { at: 'end', say: none ? 'The word is hidden nowhere, so the answer is an empty text.' : `The shortest piece is “${text.slice(first, first + size)}”.`, vars: { size: none ? '–' : size }, text: { cells: text, span: none ? {} : { piece: [first, first + size - 1] }, tone: { good: none ? [] : range(first, first + size) } }, word: { cells: word } }
        return none ? '' : text.slice(first, first + size)
      },
      code: {
        python: `
def shortest_piece(text, word):
    n, m = len(text), len(word)
    first, size = 0, n + 1                    #@ begin
    for start in range(n):
        i, k = start, 0                       #@ walk
        while i < n and k < m:                #@ walk
            if text[i] == word[k]:            #@ walk
                k += 1                        #@ walk
            i += 1                            #@ walk
        if k < m:
            break                             #@ stop
        if i - start < size:
            first, size = start, i - start    #@ best
    return "" if size > n else text[first:first + size]  #@ end
`,
        js: `
function shortestPiece(text, word) {
  const n = text.length, m = word.length;
  let first = 0, size = n + 1;                //@ begin
  for (let start = 0; start < n; start++) {
    let i = start, k = 0;                     //@ walk
    while (i < n && k < m) {                  //@ walk
      if (text[i] === word[k]) k++;           //@ walk
      i++;                                    //@ walk
    }
    if (k < m) break;                         //@ stop
    if (i - start < size) {
      first = start;                          //@ best
      size = i - start;                       //@ best
    }
  }
  return size > n ? '' : text.slice(first, first + size);  //@ end
}
`,
        java: `
class Solution {
  static String shortestPiece(String text, String word) {
    int n = text.length(), m = word.length();
    int first = 0, size = n + 1;                          //@ begin
    for (int start = 0; start < n; start++) {
      int i = start, k = 0;                               //@ walk
      while (i < n && k < m) {                            //@ walk
        if (text.charAt(i) == word.charAt(k)) k++;        //@ walk
        i++;                                              //@ walk
      }
      if (k < m) break;                                   //@ stop
      if (i - start < size) {
        first = start;                                    //@ best
        size = i - start;                                 //@ best
      }
    }
    return size > n ? "" : text.substring(first, first + size);  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortestPiece(const string& text, const string& word) {
  const int n = text.size(), m = word.size();
  int first = 0, size = n + 1;                //@ begin
  for (int start = 0; start < n; start++) {
    int i = start, k = 0;                     //@ walk
    while (i < n && k < m) {                  //@ walk
      if (text[i] == word[k]) k++;            //@ walk
      i++;                                    //@ walk
    }
    if (k < m) break;                         //@ stop
    if (i - start < size) {
      first = start;                          //@ best
      size = i - start;                       //@ best
    }
  }
  return size > n ? "" : text.substr(first, size);  //@ end
}
`,
      },
    },
    {
      id: 'latest-start',
      name: 'Pass the latest beginning along the word',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'With a word of m signs there are m comparisons for each of the n signs of the text, 5 million at most here. The table has one number for each letter of the word.',
      growth: false,
      idea: [
        'Read the text once. For every first part of the word, here p, pa and pan, remember the latest place where a piece can begin that hides this part up to now.',
        'When an a is read, it can follow a p. So the best beginning for “pa” is now the one that “p” has. Each fitting letter takes over the number from its left neighbour.',
        'Whenever the last letter gets a number, a whole piece ends here, and its length is known at once. Go through the word from back to front, or one letter of the text would count twice.',
      ],
      right: 'A piece that hides “pan” and ends with this n is a piece that hides “pa” before it, plus the way to this n. For a fixed end the latest beginning is the shortest piece, and the latest beginning for “pan” is that for “pa”. So each number is right if the one on its left was.',
      use: 'When the text comes in sign by sign and cannot be read twice, or when a worst case without luck matters.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false }, start: { type: 'row', label: 'latest beginning up to here, counted from 0', index: false } },
      *steps({ text, word }) {
        const n = text.length, m = word.length, start = Array(m + 1).fill(-1)
        let first = 0, size = n + 1
        const show = (tone = {}) => ({ cells: start.slice(1).map((s) => (s < 0 ? '–' : s)), tone })
        const vars = (i) => ({ i, size: size > n ? '–' : size })
        yield { at: 'begin', say: 'Nothing has been read, so no part of the word has a beginning yet.', vars: {}, text: { cells: text }, word: { cells: word }, start: show() }
        let skipped = []
        for (let i = 0; i < n; i++) {
          start[0] = i
          const says = [], hit = []
          for (let k = m; k > 0; k--) {
            if (text[i] !== word[k - 1]) continue
            const before = start[k]
            start[k] = start[k - 1]
            hit.push(k - 1)
            if (k === 1) says.push(`“${word[0]}” can begin right here`)
            else if (start[k] < 0) says.push(`“${word.slice(0, k)}” would need “${word.slice(0, k - 1)}” in front, which has not come`)
            else if (start[k] === before) says.push(`“${word.slice(0, k)}” still begins at ${before} at the latest`)
            else says.push(`“${word.slice(0, k)}” takes over the ${start[k]} from “${word.slice(0, k - 1)}”`)
          }
          if (!hit.length) { skipped.push(i); continue }
          const whole = hit.includes(m - 1) && start[m] >= 0, better = start[m] >= 0 && i - start[m] + 1 < size
          if (better) { first = start[m]; size = i - first + 1 }
          yield { at: ['pass', ...(better ? ['best'] : [])], say: `${text[i]} at place ${i}, counted from 0: ${says.slice(0, 2).join(', and ')}.${whole ? ` A piece of ${signs(i - start[m] + 1)}${better ? ', the best so far.' : ', not shorter.'}` : ''}`, vars: vars(i), text: { cells: text, at: { i }, span: whole ? { piece: [start[m], i] } : {}, tone: { now: [i], gone: skipped } }, word: { cells: word, tone: { now: hit } }, start: show({ now: hit, ...(whole && better ? { good: [m - 1] } : {}) }) }
        }
        const none = size > n
        yield { at: 'end', say: none ? 'The whole word never got a beginning. It is hidden nowhere.' : `The text is read. The shortest piece has ${signs(size)}: “${text.slice(first, first + size)}”.`, vars: { size: none ? '–' : size }, text: { cells: text, span: none ? {} : { piece: [first, first + size - 1] }, tone: { good: none ? [] : range(first, first + size) } }, word: { cells: word }, start: show() }
        return none ? '' : text.slice(first, first + size)
      },
      code: {
        python: `
def shortest_piece(text, word):
    n, m = len(text), len(word)
    start = [-1] * (m + 1)                          #@ begin
    first, size = 0, n + 1                          #@ begin
    for i in range(n):
        start[0] = i
        for k in range(m, 0, -1):
            if text[i] == word[k - 1]:              #@ pass
                start[k] = start[k - 1]             #@ pass
        if start[m] >= 0 and i - start[m] + 1 < size:
            first = start[m]                        #@ best
            size = i - first + 1                    #@ best
    return "" if size > n else text[first:first + size]  #@ end
`,
        js: `
function shortestPiece(text, word) {
  const n = text.length, m = word.length;
  const start = new Array(m + 1).fill(-1);                    //@ begin
  let first = 0, size = n + 1;                                //@ begin
  for (let i = 0; i < n; i++) {
    start[0] = i;
    for (let k = m; k > 0; k--) {
      if (text[i] === word[k - 1]) start[k] = start[k - 1];   //@ pass
    }
    if (start[m] >= 0 && i - start[m] + 1 < size) {
      first = start[m];                                       //@ best
      size = i - first + 1;                                   //@ best
    }
  }
  return size > n ? '' : text.slice(first, first + size);     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static String shortestPiece(String text, String word) {
    int n = text.length(), m = word.length();
    int[] start = new int[m + 1];                                         //@ begin
    Arrays.fill(start, -1);                                               //@ begin
    int first = 0, size = n + 1;                                          //@ begin
    for (int i = 0; i < n; i++) {
      start[0] = i;
      for (int k = m; k > 0; k--) {
        if (text.charAt(i) == word.charAt(k - 1)) start[k] = start[k - 1];  //@ pass
      }
      if (start[m] >= 0 && i - start[m] + 1 < size) {
        first = start[m];                                                 //@ best
        size = i - first + 1;                                             //@ best
      }
    }
    return size > n ? "" : text.substring(first, first + size);           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string shortestPiece(const string& text, const string& word) {
  const int n = text.size(), m = word.size();
  vector<int> start(m + 1, -1);                              //@ begin
  int first = 0, size = n + 1;                               //@ begin
  for (int i = 0; i < n; i++) {
    start[0] = i;
    for (int k = m; k > 0; k--) {
      if (text[i] == word[k - 1]) start[k] = start[k - 1];   //@ pass
    }
    if (start[m] >= 0 && i - start[m] + 1 < size) {
      first = start[m];                                      //@ best
      size = i - first + 1;                                  //@ best
    }
  }
  return size > n ? "" : text.substr(first, size);           //@ end
}
`,
      },
    },
    {
      id: 'there-and-back',
      name: 'Forward to the end, back to the beginning',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'A sign of the text lies in at most m of the found pieces, one for each way to split the word there. So all walks together take at most 2 · n · m steps, and mostly far fewer, because the text between two pieces is read once.',
      growth: false,
      idea: [
        'Walk right and wait for the letters of the word. That gives the earliest end, but not the shortest piece: the first p you met may stand far away from the rest.',
        'So turn round at the end and walk back, waiting for the letters from the last to the first. Now each letter is taken as late as possible, and the walk stops at the best beginning for this end.',
        'Measure the piece and go on one place behind its beginning. Not behind its end, because the next piece may overlap this one.',
      ],
      right: 'Every beginning from where the search started up to the place found on the way back has its end at this end or later, for the way there has shown that none comes earlier. So none of them gives a shorter piece than the one just measured. They are all done, and the next search may start right behind.',
      use: 'The usual choice: no table, and on ordinary texts it reads little more than the text itself.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word', index: false } },
      *steps({ text, word }) {
        const n = text.length, m = word.length
        let first = 0, size = n + 1, i = 0, from = 0
        const draw = (at, say, tone, letters, where = { i }, span) => ({ at, say, vars: { i, size: size > n ? '–' : size }, text: { cells: text, at: Object.fromEntries(Object.entries(where).filter(([, p]) => p < n)), span: span ? { piece: span } : {}, tone: { gone: range(0, from), ...tone } }, word: { cells: word, tone: letters } })
        yield draw('begin', 'Walk right first, and wait for the letters of the word one after the other.', {}, {})
        for (;;) {
          const there = []
          let k = 0
          while (i < n && k < m) {
            if (text[i] === word[k]) {
              there.push(i)
              k++
              yield draw('ahead', `${k === 1 ? `Here is the first ${word[0]}${from ? ' behind the last beginning' : ''}` : `Here is the next ${word[k - 1]}`}.${k === m ? ' That was the last letter: no piece from here can end earlier.' : ''}`, { pair: [...there] }, { pair: range(0, k) }, { i })
            }
            i++
          }
          if (k < m) {
            yield draw(['ahead', 'stop'], `${k ? `No ${word[k]} comes any more` : from ? `No ${word[0]} comes behind the last beginning` : `There is no ${word[0]}`}. So no ${from ? 'further ' : ''}piece hides the word.`, { pair: [...there] }, { pair: range(0, k), bad: [k] }, { i: n - 1 })
            break
          }
          const end = i - 1, back = []
          while (k > 0) {
            i--
            if (text[i] === word[k - 1]) {
              back.push(i)
              k--
              yield draw('back', i === end ? `Turn round here. This ${word[m - 1]} stays the end.` : k ? `Going back, this is the first ${word[k]} that comes.` : `And this is the first ${word[0]} on the way back. ${i > there[0] ? `It is ${i - there[0]} ${i - there[0] === 1 ? 'place' : 'places'} closer than the one from the way there.` : 'It is the one from the way there.'}`, { good: [...back] }, { good: range(k, m) }, { i, end })
            }
          }
          const long = end - i + 1, better = long < size
          if (better) { first = i; size = long }
          yield draw([...(better ? ['best'] : []), 'next'], `“${text.slice(i, end + 1)}” has ${signs(long)}${better ? ', the shortest so far' : `, not fewer than ${size}`}. ${i + 1 < n ? 'Every beginning up to this one is done, go on right behind it.' : 'The text ends here.'}`, { [better ? 'good' : 'kept']: range(i, end + 1) }, {}, { i }, [i, end])
          i++
          from = i
        }
        const none = size > n
        yield { at: 'end', say: none ? 'The word is hidden nowhere. Return an empty text.' : `Return “${text.slice(first, first + size)}”.`, vars: { size: none ? '–' : size }, text: { cells: text, span: none ? {} : { piece: [first, first + size - 1] }, tone: { good: none ? [] : range(first, first + size) } }, word: { cells: word } }
        return none ? '' : text.slice(first, first + size)
      },
      code: {
        python: `
def shortest_piece(text, word):
    n, m = len(text), len(word)
    first, size, i = 0, n + 1, 0           #@ begin
    while True:
        k = 0
        while i < n and k < m:             #@ ahead
            if text[i] == word[k]:         #@ ahead
                k += 1                     #@ ahead
            i += 1                         #@ ahead
        if k < m:
            break                          #@ stop
        end = i
        while k > 0:                       #@ back
            i -= 1                         #@ back
            if text[i] == word[k - 1]:     #@ back
                k -= 1                     #@ back
        if end - i < size:
            first, size = i, end - i       #@ best
        i += 1                             #@ next
    return "" if size > n else text[first:first + size]  #@ end
`,
        js: `
function shortestPiece(text, word) {
  const n = text.length, m = word.length;
  let first = 0, size = n + 1, i = 0;           //@ begin
  while (true) {
    let k = 0;
    while (i < n && k < m) {                    //@ ahead
      if (text[i] === word[k]) k++;             //@ ahead
      i++;                                      //@ ahead
    }
    if (k < m) break;                           //@ stop
    const end = i;
    while (k > 0) {                             //@ back
      i--;                                      //@ back
      if (text[i] === word[k - 1]) k--;         //@ back
    }
    if (end - i < size) {
      first = i;                                //@ best
      size = end - i;                           //@ best
    }
    i++;                                        //@ next
  }
  return size > n ? '' : text.slice(first, first + size);  //@ end
}
`,
        java: `
class Solution {
  static String shortestPiece(String text, String word) {
    int n = text.length(), m = word.length();
    int first = 0, size = n + 1, i = 0;                   //@ begin
    while (true) {
      int k = 0;
      while (i < n && k < m) {                            //@ ahead
        if (text.charAt(i) == word.charAt(k)) k++;        //@ ahead
        i++;                                              //@ ahead
      }
      if (k < m) break;                                   //@ stop
      int end = i;
      while (k > 0) {                                     //@ back
        i--;                                              //@ back
        if (text.charAt(i) == word.charAt(k - 1)) k--;    //@ back
      }
      if (end - i < size) {
        first = i;                                        //@ best
        size = end - i;                                   //@ best
      }
      i++;                                                //@ next
    }
    return size > n ? "" : text.substring(first, first + size);  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortestPiece(const string& text, const string& word) {
  const int n = text.size(), m = word.size();
  int first = 0, size = n + 1, i = 0;           //@ begin
  while (true) {
    int k = 0;
    while (i < n && k < m) {                    //@ ahead
      if (text[i] == word[k]) k++;              //@ ahead
      i++;                                      //@ ahead
    }
    if (k < m) break;                           //@ stop
    int end = i;
    while (k > 0) {                             //@ back
      i--;                                      //@ back
      if (text[i] == word[k - 1]) k--;          //@ back
    }
    if (end - i < size) {
      first = i;                                //@ best
      size = end - i;                           //@ best
    }
    i++;                                        //@ next
  }
  return size > n ? "" : text.substr(first, size);  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes any piece with all the letters',
      js: `
function shortestPiece(text, word) {
  const need = new Map();
  for (const c of word) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = word.length, left = 0, first = 0, size = Infinity;
  for (let right = 0; right < text.length; right++) {
    const c = text[right];
    if (need.has(c)) {
      if (need.get(c) > 0) missing--;
      need.set(c, need.get(c) - 1);
    }
    while (missing === 0) {
      if (right - left + 1 < size) {
        first = left;
        size = right - left + 1;
      }
      const out = text[left++];
      if (need.has(out)) {
        need.set(out, need.get(out) + 1);
        if (need.get(out) > 0) missing++;
      }
    }
  }
  return size === Infinity ? '' : text.slice(first, first + size);
}
`,
    },
    {
      name: 'Keeps the beginning it met first',
      js: `
function shortestPiece(text, word) {
  let best = '', k = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== word[k]) continue;
    if (k === 0) start = i;
    k++;
    if (k === word.length) {
      if (!best || i - start + 1 < best.length) best = text.slice(start, i + 1);
      k = 0;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Goes on behind the end',
      js: `
function shortestPiece(text, word) {
  let best = '', i = 0;
  while (true) {
    let k = 0;
    while (i < text.length && k < word.length) {
      if (text[i] === word[k]) k++;
      i++;
    }
    if (k < word.length) return best;
    const end = i;
    while (k > 0) {
      i--;
      if (text[i] === word[k - 1]) k--;
    }
    if (!best || end - i < best.length) best = text.slice(i, end);
    i = end;
  }
}
`,
    },
    {
      name: 'Takes the last of equally short pieces',
      js: `
function shortestPiece(text, word) {
  let best = '', i = 0;
  while (true) {
    let k = 0;
    while (i < text.length && k < word.length) {
      if (text[i] === word[k]) k++;
      i++;
    }
    if (k < word.length) return best;
    const end = i;
    while (k > 0) {
      i--;
      if (text[i] === word[k - 1]) k--;
    }
    if (!best || end - i <= best.length) best = text.slice(i, end);
    i++;
  }
}
`,
    },
    {
      name: 'Uses one letter twice',
      js: `
function shortestPiece(text, word) {
  let best = '';
  for (let start = 0; start < text.length; start++) {
    let i = start;
    for (const letter of word) {
      i = text.indexOf(letter, i);
      if (i < 0) return best;
    }
    if (!best || i - start + 1 < best.length) best = text.slice(start, i + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Gives the whole text when nothing is hidden',
      js: `
function shortestPiece(text, word) {
  let best = text, i = 0;
  while (true) {
    let k = 0;
    while (i < text.length && k < word.length) {
      if (text[i] === word[k]) k++;
      i++;
    }
    if (k < word.length) return best;
    const end = i;
    while (k > 0) {
      i--;
      if (text[i] === word[k - 1]) k--;
    }
    if (end - i < best.length) best = text.slice(i, end);
    i++;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting letters like in an anagram', text: 'A window that holds every letter often enough is not enough, because the order counts. In “stop” all letters of “pots” are there, but you cannot read the word by crossing out.', wrong: 'Takes any piece with all the letters', shows: { text: 'stop', word: 'pots' } },
    { title: 'Trusting the way there', text: 'The walk to the right finds the earliest end. Its first letter is only the first one that fitted, and a later one may be much nearer to the end. That is what the way back is for.', wrong: 'Keeps the beginning it met first', shows: { text: 'aaab', word: 'ab' } },
    { title: 'Jumping behind the found piece', text: 'The next piece may begin inside this one. Only the beginnings up to the one just found are done, so the search goes on one place behind it.', wrong: 'Goes on behind the end', shows: { text: 'abbaba', word: 'aba' } },
    { title: 'Counting one letter for two', text: 'After a letter is found, go on behind it. If the word has the same letter twice, the search would otherwise stay at the same place.', wrong: 'Uses one letter twice', shows: { text: 'abca', word: 'aa' } },
    { title: 'Forgetting that there may be no piece', text: 'Remember the best length with a start value that no real piece can have, such as `n + 1`. If it is still there at the end, return an empty text.', wrong: 'Gives the whole text when nothing is hidden', shows: { text: 'pea', word: 'ape' } },
  ],
  questions: [
    { q: 'Why does an ordinary sliding window not work?', a: 'Such a window keeps counts, and counts know nothing about order. When a letter leaves on the left, you cannot tell from them whether the rest still spells the word. The way back answers that.' },
    { q: 'Why are the walks together not O(n²)?', a: 'Take a place in the text and two found pieces across it. If both had the same number of letters of the word before this place, you could join the beginning of the second with the end of the first, and the second would have ended earlier. So at most m pieces lie across any place.' },
    { q: 'How do I find the end for many words in the same text?', a: 'Prepare a table once: for every place and every letter, where does this letter come next? Then a walk takes one jump per letter of the word. The table needs 26 numbers for each place.' },
    { q: 'What changes if the order does not matter?', a: 'Then it is the classic window with counts: grow on the right until all letters are inside, shrink on the left while they still are. That takes O(n) time.' },
  ],
  related: ['smallest-window-with-all-letters', 'is-it-a-subsequence', 'many-words-hidden-in-one-text', 'how-often-is-a-word-hidden'],
}
