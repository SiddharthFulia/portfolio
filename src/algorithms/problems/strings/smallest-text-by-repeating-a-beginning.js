const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rolled = (roller, k) => range(0, k).map((i) => roller[i % roller.length]).join('')
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const firstClash = (a, b) => range(0, Math.min(a.length, b.length)).find((i) => a[i] !== b[i])

export default {
  rank: 5007,
  title: 'Smallest text by repeating a beginning',
  known: ['smallest repeated prefix'],
  also: ['repeat a prefix to length k', 'lexicographically smallest string from a prefix', 'Lyndon words', 'printing roller'],
  level: 'hard',
  sections: ['greedy', 'advanced-strings'],
  parts: { strings: 'rearrange-letters' },
  tags: ['string matching', 'greedy'],
  topics: [],
  about: 'Shorten a printing roller so that the ribbon it prints, turn after turn, comes as early as possible in a dictionary.',

  task: [
    'A printing roller carries the letters of `text`. Before it prints, you may shorten it: you keep a beginning of the text with at least one letter, or all of it. Then the roller turns, and its letters come again and again until exactly `k` letters stand on the ribbon. The last turn may stop in the middle.',
    'Return the ribbon that comes first in the dictionary among all that are possible. If `k` is smaller than the roller, only its first `k` letters are printed.',
  ],
  call: {
    name: 'smallestRibbon',
    takes: {
      text: { type: 'string', label: 'Letters on the roller', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 9 },
      k: { type: 'int', label: 'Letters on the ribbon', min: 1, max: 200000, most: 11 },
    },
    gives: 'string',
  },
  examples: [
    { in: { text: 'mimicry', k: 9 }, out: 'mimicmimi', why: 'Keep “mimic”. With “mi” the ribbon would be “mimimimim”, and at the fifth letter c is smaller than m.' },
    { in: { text: 'papaya', k: 5 }, out: 'papap', why: 'Keep “pa” and print it two and a half times. The y must not get onto the ribbon, although the roller has more letters than are needed.' },
    { in: { text: 'apple', k: 4 }, out: 'aaaa', why: 'Nothing is smaller than the a, so it is kept alone.' },
  ],
  limits: [
    { is: 'text: 1 to 200,000 letters', so: 'There are as many beginnings. Comparing them one after the other, letter by letter, can take 20 billion steps and more.' },
    { is: 'k: 1 to 200,000', so: 'Printing one ribbon is no problem. Printing one for every beginning is too much.' },
  ],
  hints: [
    'Write the ribbon of the best beginning so far under the text. The two agree at first. What does the first letter that differs tell you?',
    'If the letter of the text is smaller there, a longer beginning wins. If it is larger, every longer beginning has it on its ribbon too.',
    'And if the letters are equal? Then nothing is decided yet. Go on comparing with the ribbon, but leave the best beginning as it is.',
  ],
  asks: {
    views: { roller: { type: 'row', label: 'roller' }, ribbon: { type: 'row', label: 'ribbon' } },
    *steps({ text, k }) {
      const draw = (say, size, tone = {}) => ({ say, roller: { cells: text, tone: { kept: range(0, size), gone: size ? range(size, text.length) : [] } }, ribbon: { cells: size ? rolled(text.slice(0, size), k) : range(0, k).map(() => ''), tone } })
      yield draw('Seven letters on a roller, and a ribbon for nine letters.', 0)
      yield draw('With the whole roller the ribbon begins “mimicry”. Then the letters come again from the front.', 7, { now: range(7, 9) })
      yield draw('Only the m: nine times m. That comes later in the dictionary than “mi…”.', 1, { bad: [1] })
      yield draw('Only “mi”: better, but the fifth letter is an m, and a c would be possible there.', 2, { bad: [4] })
      yield draw('Only the end may be cut off. Keeping “ic” is not allowed, because the roller begins with m.', 0)
      yield draw('Keep “mimic”. No other beginning gives a smaller ribbon, so return “mimicmimi”.', 5, { good: range(0, 9) })
    },
  },
  hidden: [
    { name: 'One letter, printed once', in: { text: 'q', k: 1 }, breaks: 'Code that begins with the second letter and needs one. Here the roller has just one, and the ribbon too.' },
    { name: 'A ribbon of one letter', in: { text: 'zebra', k: 1 }, breaks: 'Returning whole turns. The longer roller is the better one, but only a single z fits on the ribbon.', catches: ['Does not cut the last turn'] },
    { name: 'Equal letters lead to a smaller one', in: { text: 'dcdcb', k: 7 }, breaks: 'Stopping at the second d. It is equal, so nothing is decided, and the b two letters later makes the whole roller the best.', catches: ['Stops at the first equal letter', 'Goes on only while the letters fall'] },
    { name: 'Equal up to the end', in: { text: 'feef', k: 9 }, breaks: 'Keeping the last f because it matches. “feeffeeff” is larger than “feefeefee”.', catches: ['Keeps letters that only match'] },
    { name: 'Two and a half turns', in: { text: 'hahah', k: 8 }, breaks: 'Keeping the whole roller. Its second turn puts an h behind an h, where “ha” goes on with an a.', catches: ['Keeps letters that only match'] },
    { name: 'The second letter of the match is larger', in: { text: 'cbcca', k: 6 }, breaks: 'Comparing each letter with the first one. The second c in a row stands against a b, so the walk ends, and the a comes too late.', catches: ['Compares every letter with the first one'] },
    { name: 'The smallest letter comes too late', in: { text: 'bca', k: 5 }, breaks: 'Cutting behind the smallest letter, or going on after the c. Every roller that has the a prints the c before it.', catches: ['Cuts behind the smallest letter', 'Goes on after a larger letter'] },
    { name: 'The smallest letter twice', in: { text: 'gaagb', k: 8 }, breaks: 'Cutting behind the first a. The second a is better than the g that would come in its place.', catches: ['Cuts behind the smallest letter'] },
    { name: 'More roller than ribbon', in: { text: 'babcaaaa', k: 4 }, breaks: 'Returning the first k letters because the roller is long enough. “babc” is larger than “baba”.', catches: ['Prints the text when it is long enough'] },
    { name: 'Largest size, one letter only', size: 200000, make: (r, n) => ({ text: 'e'.repeat(n), k: n }), want: ({ k }) => 'e'.repeat(k), breaks: 'Comparing ribbons that never differ. Each pair is read to the end, for 200,000 beginnings.', catches: ['print-every-ribbon', 'compare-two-ribbons'] },
    { name: 'Largest size, the last letter decides', size: 200000, make: (r, n) => ({ text: `${'b'.repeat(n - 1)}a`, k: n }), want: ({ text }) => text, breaks: 'Stopping at equal letters. 199,998 of them come before the a, and only the whole roller is right.', catches: ['print-every-ribbon', 'compare-two-ribbons', 'Stops at the first equal letter', 'Goes on only while the letters fall'] },
    { name: 'Largest size, the match fails late', size: 200000, make: (r, n) => ({ text: `${'ba'.repeat((n - 2) / 2)}cb`, k: n - 1 }), want: ({ k }) => 'ba'.repeat((k + 1) / 2).slice(0, k), breaks: 'Keeping a long beginning that only matched. “ba” alone is best, and the ribbon ends in the middle of a turn.', catches: ['print-every-ribbon', 'compare-two-ribbons', 'Does not cut the last turn'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Printing a ribbon for every beginning. That makes 40 billion letters, although the answer is found after a few.', catches: ['print-every-ribbon'] },
  ],
  // A small beginning, repeated, with something else behind it
  random(r, n = r.int(1, 9)) {
    const part = r.word(r.int(1, 4), r.pick(['cb', 'cba', 'ccb'])), much = n > 9 ? 20 : r.chance(0.5) ? n : r.int(0, n)
    const text = (part.repeat(Math.ceil(much / part.length)).slice(0, much) + r.word(n, 'abcc')).slice(0, n)
    return { text, k: n > 9 ? n : r.int(1, 11) }
  },
  worst: (n) => ({ text: 'e'.repeat(n), k: n }),

  approaches: [
    {
      id: 'print-every-ribbon',
      name: 'Print a ribbon for every beginning',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'n beginnings with a ribbon of k letters each. Only the smallest ribbon so far and the new one are in memory.',
      idea: [
        'Cut the roller after the first letter, after the second, and so on up to the whole text. Print each ribbon in full.',
        'Keep the one that comes first in the dictionary. Two ribbons have the same length, so the first letter that differs decides.',
      ],
      right: 'The ribbon depends only on where the roller is cut, and there are n places for that. All of them are tried, and the smallest ribbon is kept. So nothing can be missed.',
      use: 'When roller and ribbon have no more than some thousand letters. Then the computer prints all ribbons in the blink of an eye.',
      views: { roller: { type: 'row', label: 'roller' }, ribbon: { type: 'row', label: 'ribbon' }, best: { type: 'row', label: 'smallest so far' } },
      *steps({ text, k }) {
        let best = ''
        for (let size = 1; size <= text.length; size++) {
          const roller = text.slice(0, size), ribbon = rolled(roller, k), at = best ? firstClash(ribbon, best) : undefined, wins = !best || (at !== undefined && ribbon[at] < best[at])
          const say = !best ? `Keep only ${roller}. The first ribbon is the smallest so far.` : at === undefined ? `Keep “${roller}”. The same ribbon comes out again.` : `Keep “${roller}”. At place ${at} the ribbon has ${ribbon[at]} instead of ${best[at]}, so it is ${wins ? 'smaller' : 'larger'}.`
          const old = best
          if (wins) best = ribbon
          yield { at: ['cut', 'print', 'compare', ...(wins ? ['keep'] : [])], say, vars: { size }, roller: { cells: text, tone: { kept: range(0, size) } }, ribbon: { cells: ribbon, tone: at === undefined ? {} : { [wins ? 'good' : 'bad']: [at] } }, best: { cells: old || range(0, k).map(() => ''), tone: at === undefined ? {} : { pair: [at] } } }
        }
        yield { at: 'end', say: `All beginnings are tried. The smallest ribbon is “${best}”.`, vars: {}, roller: { cells: text }, ribbon: { cells: [] }, best: { cells: best, tone: { good: range(0, k) } } }
        return best
      },
      code: {
        python: `
def smallest_ribbon(text, k):
    best = ''
    for size in range(1, len(text) + 1):             #@ cut
        ribbon = ''.join([text[i % size] for i in range(k)])   #@ print
        if best == '' or ribbon < best:              #@ compare
            best = ribbon                            #@ keep
    return best                                      #@ end
`,
        js: `
function smallestRibbon(text, k) {
  let best = '';
  for (let size = 1; size <= text.length; size++) {  //@ cut
    const ribbon = [];                               //@ print
    for (let i = 0; i < k; i++) ribbon.push(text[i % size]);   //@ print
    const printed = ribbon.join('');                 //@ print
    if (best === '' || printed < best) {             //@ compare
      best = printed;                                //@ keep
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static String smallestRibbon(String text, int k) {
    String best = "";
    for (int size = 1; size <= text.length(); size++) {   //@ cut
      StringBuilder ribbon = new StringBuilder();    //@ print
      for (int i = 0; i < k; i++) ribbon.append(text.charAt(i % size));   //@ print
      String printed = ribbon.toString();            //@ print
      if (best.isEmpty() || printed.compareTo(best) < 0) {   //@ compare
        best = printed;                              //@ keep
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestRibbon(const string& text, int k) {
  string best;
  for (int size = 1; size <= (int)text.size(); size++) {   //@ cut
    string ribbon;                                   //@ print
    for (int i = 0; i < k; i++) ribbon += text[i % size];   //@ print
    if (best.empty() || ribbon < best) {             //@ compare
      best = ribbon;                                 //@ keep
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'compare-two-ribbons',
      name: 'Compare two beginnings without printing',
      time: 'O(n² + k)', space: 'O(k)',
      cost: 'Each of the n beginnings is compared with the best one, over at most 2 · n letters. Only one ribbon is printed.',
      idea: [
        'A ribbon does not have to be printed to know its letters. At place i stands the letter i % size of the roller.',
        'So compare the best beginning so far with the next longer one place by place, as if both ribbons had no end. The first difference decides.',
        'If both agree for as many letters as the two rollers have together, they agree for ever. Then keep the shorter one.',
      ],
      right: 'It is enough to compare ribbons without an end: if one is smaller there, its first k letters are smaller or the same. And two rollers of p and q letters whose ribbons agree for p + q letters print the same for ever. In such a stretch both orders, first roller then second and second then first, give the same text, and that is only possible when both are repetitions of one and the same piece.',
      use: 'When the ribbon is long and the roller short, or when the letters differ early.',
      views: { roller: { type: 'row', label: 'roller' }, longer: { type: 'row', label: 'ribbon of the longer beginning' }, best: { type: 'row', label: 'ribbon of the best beginning' } },
      *steps({ text, k }) {
        let best = 1
        for (let size = 2; size <= text.length; size++) {
          const a = rolled(text.slice(0, size), size + best), b = rolled(text.slice(0, best), size + best), at = firstClash(a, b), wins = at !== undefined && a[at] < b[at], upTo = at === undefined ? size + best : at + 1
          const say = at === undefined ? `“${text.slice(0, size)}” against “${text.slice(0, best)}”: equal for ${size} + ${best} letters, so equal for ever. Keep the shorter one.` : `“${text.slice(0, size)}” against “${text.slice(0, best)}”: at place ${at} stands ${a[at]} against ${b[at]}, so the ${wins ? 'longer' : 'shorter'} one is better.`
          const tone = (won) => (at === undefined ? { kept: range(0, upTo) } : { kept: range(0, at), [won ? 'good' : 'bad']: [at] })
          yield { at: ['cut', 'places', ...(at === undefined ? ['same'] : ['decide']), ...(wins ? ['keep'] : [])], say, vars: { size, best: wins ? size : best }, roller: { cells: text, tone: { now: range(best, size), kept: range(0, best) } }, longer: { cells: a.slice(0, upTo), tone: tone(wins) }, best: { cells: b.slice(0, upTo), tone: tone(!wins) } }
          if (wins) best = size
        }
        const ribbon = rolled(text.slice(0, best), k)
        yield { at: 'print', say: `“${text.slice(0, best)}” is the best beginning. Print it until ${k === 1 ? '1 letter stands' : `${k} letters stand`} there: “${ribbon}”.`, vars: { best }, roller: { cells: text, tone: { good: range(0, best), gone: range(best, text.length) } }, longer: { cells: [] }, best: { cells: ribbon, tone: { good: range(0, k) } } }
        return ribbon
      },
      code: {
        python: `
def is_smaller(text, size, best):
    for i in range(size + best):                     #@ places
        if text[i % size] != text[i % best]:         #@ places
            return text[i % size] < text[i % best]   #@ decide
    return False                                     #@ same

def smallest_ribbon(text, k):
    best = 1
    for size in range(2, len(text) + 1):             #@ cut
        if is_smaller(text, size, best):             #@ cut
            best = size                              #@ keep
    return ''.join([text[i % best] for i in range(k)])   #@ print
`,
        js: `
function isSmaller(text, size, best) {
  for (let i = 0; i < size + best; i++) {            //@ places
    const one = text[i % size], other = text[i % best];   //@ places
    if (one !== other) {                             //@ places
      return one < other;                            //@ decide
    }
  }
  return false;                                      //@ same
}

function smallestRibbon(text, k) {
  let best = 1;
  for (let size = 2; size <= text.length; size++) {  //@ cut
    if (isSmaller(text, size, best)) {               //@ cut
      best = size;                                   //@ keep
    }
  }
  const ribbon = [];                                 //@ print
  for (let i = 0; i < k; i++) ribbon.push(text[i % best]);   //@ print
  return ribbon.join('');                            //@ print
}
`,
        java: `
class Solution {
  static boolean isSmaller(String text, int size, int best) {
    for (int i = 0; i < size + best; i++) {          //@ places
      char one = text.charAt(i % size), other = text.charAt(i % best);   //@ places
      if (one != other) {                            //@ places
        return one < other;                          //@ decide
      }
    }
    return false;                                    //@ same
  }

  static String smallestRibbon(String text, int k) {
    int best = 1;
    for (int size = 2; size <= text.length(); size++) {   //@ cut
      if (isSmaller(text, size, best)) {             //@ cut
        best = size;                                 //@ keep
      }
    }
    StringBuilder ribbon = new StringBuilder();      //@ print
    for (int i = 0; i < k; i++) ribbon.append(text.charAt(i % best));   //@ print
    return ribbon.toString();                        //@ print
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isSmaller(const string& text, int size, int best) {
  for (int i = 0; i < size + best; i++) {            //@ places
    char one = text[i % size], other = text[i % best];   //@ places
    if (one != other) {                              //@ places
      return one < other;                            //@ decide
    }
  }
  return false;                                      //@ same
}

string smallestRibbon(const string& text, int k) {
  int best = 1;
  for (int size = 2; size <= (int)text.size(); size++) {   //@ cut
    if (isSmaller(text, size, best)) {               //@ cut
      best = size;                                   //@ keep
    }
  }
  string ribbon;                                     //@ print
  for (int i = 0; i < k; i++) ribbon += text[i % best];   //@ print
  return ribbon;                                     //@ print
}
`,
      },
    },
    {
      id: 'one-walk',
      name: 'Compare the text with the best ribbon',
      time: 'O(n + k)', space: 'O(k)',
      cost: 'One walk over the text with one or two comparisons per letter, then k letters for the ribbon. Besides that only two numbers.',
      idea: [
        'Put the ribbon of the best beginning under the text and walk along both. At first the best beginning is the first letter alone.',
        'A smaller letter in the text: a roller that goes up to here is better. It becomes the best one, and the ribbon under the text continues with it.',
        'A larger letter: stop, nothing after it can help. An equal letter: go on, and change nothing.',
      ],
      right: 'Up to place i text and ribbon agree. If the text is larger at i, every longer beginning prints that larger letter there, so all of them lose. If it is smaller, the beginning that ends there wins against the best one. A beginning that ends inside a match never wins. Its ribbon starts again with the first letters of the text, while the best ribbon goes on with a later piece of itself. And no later piece is larger than the front, because each letter that made the roller longer was smaller than the one it was compared with.',
      use: 'Always. The walk never goes back, so the letters can even arrive one by one.',
      views: { text: { type: 'row', label: 'roller' }, under: { type: 'row', label: 'ribbon of the best beginning' } },
      *steps({ text, k }) {
        const n = text.length
        let size = 1, over = false
        const draw = (i, tone, low) => ({ text: { cells: text, at: { i }, tone: { kept: range(0, size).filter((j) => j !== i), ...tone } }, under: { cells: rolled(text.slice(0, size), n), tone: low } })
        yield { at: 'begin', say: `Begin with ${text[0]} alone as the best beginning.`, vars: { size }, text: { cells: text, tone: { kept: [0] } }, under: { cells: rolled(text[0], n) } }
        for (let i = 1; i < n && !over; i++) {
          const mine = text[i], other = text[i % size], was = draw(i, { [mine < other ? 'good' : mine > other ? 'bad' : 'now']: [i] }, { pair: [i] })
          if (mine < other) {
            size = i + 1
            yield { at: ['look', 'less', 'longer'], say: `${mine} is smaller than the ${other} on the ribbon. So “${text.slice(0, size)}” is better, and it is the best beginning now.`, vars: { i, size }, ...was }
          } else if (mine > other) {
            over = true
            yield { at: ['look', 'stop'], say: `${mine} is larger than the ${other} on the ribbon. Every longer beginning would print this ${mine}, so stop.`, vars: { i, size }, ...was }
          } else yield { at: ['look', 'less'], say: `${mine} and ${other} are equal. Nothing is decided, the best beginning still has ${letters(size)}.`, vars: { i, size }, ...was }
        }
        const ribbon = rolled(text.slice(0, size), k)
        yield { at: 'print', say: `Print “${text.slice(0, size)}” until ${k === 1 ? '1 letter stands' : `${k} letters stand`} on the ribbon: “${ribbon}”.`, vars: { size }, text: { cells: text, tone: { good: range(0, size), gone: range(size, n) } }, under: { cells: ribbon, tone: { good: range(0, k) } } }
        return ribbon
      },
      code: {
        python: `
def smallest_ribbon(text, k):
    size = 1                                         #@ begin
    for i in range(1, len(text)):                    #@ look
        on_ribbon = text[i % size]                   #@ look
        if text[i] > on_ribbon:                      #@ look
            break                                    #@ stop
        if text[i] < on_ribbon:                      #@ less
            size = i + 1                             #@ longer
    return ''.join([text[i % size] for i in range(k)])   #@ print
`,
        js: `
function smallestRibbon(text, k) {
  let size = 1;                                      //@ begin
  for (let i = 1; i < text.length; i++) {            //@ look
    const onRibbon = text[i % size];                 //@ look
    if (text[i] > onRibbon) {                        //@ look
      break;                                         //@ stop
    }
    if (text[i] < onRibbon) {                        //@ less
      size = i + 1;                                  //@ longer
    }
  }
  const ribbon = [];                                 //@ print
  for (let i = 0; i < k; i++) ribbon.push(text[i % size]);   //@ print
  return ribbon.join('');                            //@ print
}
`,
        java: `
class Solution {
  static String smallestRibbon(String text, int k) {
    int size = 1;                                    //@ begin
    for (int i = 1; i < text.length(); i++) {        //@ look
      char onRibbon = text.charAt(i % size);         //@ look
      if (text.charAt(i) > onRibbon) {               //@ look
        break;                                       //@ stop
      }
      if (text.charAt(i) < onRibbon) {               //@ less
        size = i + 1;                                //@ longer
      }
    }
    StringBuilder ribbon = new StringBuilder();      //@ print
    for (int i = 0; i < k; i++) ribbon.append(text.charAt(i % size));   //@ print
    return ribbon.toString();                        //@ print
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string smallestRibbon(const string& text, int k) {
  int size = 1;                                      //@ begin
  for (int i = 1; i < (int)text.size(); i++) {       //@ look
    char onRibbon = text[i % size];                  //@ look
    if (text[i] > onRibbon) {                        //@ look
      break;                                         //@ stop
    }
    if (text[i] < onRibbon) {                        //@ less
      size = i + 1;                                  //@ longer
    }
  }
  string ribbon;                                     //@ print
  for (int i = 0; i < k; i++) ribbon += text[i % size];   //@ print
  return ribbon;                                     //@ print
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first equal letter',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  while (size < text.length && text[size] < text[0]) size++;
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Goes on only while the letters fall',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  while (size < text.length && text[size] < text[size - 1]) size++;
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Keeps letters that only match',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  for (let i = 1; i < text.length; i++) {
    if (text[i] > text[i % size]) break;
    if (text[i] < text[i % size] || i === text.length - 1) size = i + 1;
  }
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Compares every letter with the first one',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  for (let i = 1; i < text.length && text[i] <= text[0]; i++) {
    if (text[i] < text[0]) size = i + 1;
  }
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Cuts behind the smallest letter',
      js: `
function smallestRibbon(text, k) {
  let least = 0;
  for (let i = 1; i < text.length; i++) {
    if (text[i] < text[least]) least = i;
  }
  return text.slice(0, least + 1).repeat(Math.ceil(k / (least + 1))).slice(0, k);
}
`,
    },
    {
      name: 'Goes on after a larger letter',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  for (let i = 1; i < text.length; i++) {
    if (text[i] < text[i % size]) size = i + 1;
  }
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Prints the text when it is long enough',
      js: `
function smallestRibbon(text, k) {
  if (k <= text.length) return text.slice(0, k);
  let size = 1;
  for (let i = 1; i < text.length && text[i] <= text[i % size]; i++) {
    if (text[i] < text[i % size]) size = i + 1;
  }
  return text.slice(0, size).repeat(Math.ceil(k / size)).slice(0, k);
}
`,
    },
    {
      name: 'Does not cut the last turn',
      js: `
function smallestRibbon(text, k) {
  let size = 1;
  for (let i = 1; i < text.length && text[i] <= text[i % size]; i++) {
    if (text[i] < text[i % size]) size = i + 1;
  }
  return text.slice(0, size).repeat(Math.ceil(k / size));
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when two letters are equal', text: 'In “mimicry” the second m is equal to the first one. That says nothing yet. Two letters later comes the c, and it makes “mimic” better than “mi”. Only a larger letter ends the walk.', wrong: 'Stops at the first equal letter', shows: { text: 'mimicry', k: 9 } },
    { title: 'Comparing with the first letter', text: 'The letter of the text stands against the letter that the best ribbon has at the same place, `text[i % size]`. That is the first letter of the roller only at the beginning of a turn.', wrong: 'Compares every letter with the first one', shows: { text: 'cbcca', k: 6 } },
    { title: 'Keeping the match', text: 'Letters that only match do not make the roller better. In “feef” the last f would come before another f, where “fee” already goes on with an e.', wrong: 'Keeps letters that only match', shows: { text: 'feef', k: 9 } },
    { title: 'Thinking a long roller needs no second turn', text: 'If the roller has k letters or more, its first k letters are one possible ribbon, but not always the smallest. A shorter roller can come round before the large letter appears.', wrong: 'Prints the text when it is long enough', shows: { text: 'papaya', k: 5 } },
  ],
  questions: [
    { q: 'Why does a larger letter end the whole walk?', a: 'Every longer beginning contains this letter at the same place, and before it all ribbons agree. So at that place every longer one is larger than the best ribbon, whatever comes behind it.' },
    { q: 'Why can two ribbons be compared by p + q and q + p?', a: 'The ribbon of p is smaller than that of q exactly when the text p + q is smaller than q + p. The same rule puts numbers in order when they are to be written side by side as one large number.' },
    { q: 'What has this to do with Lyndon words?', a: 'A Lyndon word is smaller than every one of its endings. Here the order is turned round: no later piece of the best beginning is larger than its front. The same walk with an equal case is part of the algorithm of Duval, which cuts a text into Lyndon words in linear time.' },
    { q: 'What if the largest ribbon is asked for?', a: 'Exchange smaller and larger in both comparisons. A larger letter makes the roller longer, a smaller one ends the walk, and an equal one still decides nothing.' },
  ],
  related: ['first-turn-in-the-dictionary', 'smallest-period-of-every-beginning', 'each-letter-once-and-smallest', 'decode-nested-repeats'],
}
