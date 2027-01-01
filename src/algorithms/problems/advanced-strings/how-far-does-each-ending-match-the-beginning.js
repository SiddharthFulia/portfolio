const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)

export default {
  rank: 219,
  title: 'How far each ending matches the beginning',
  known: ['Z algorithm', 'Z function'],
  also: ['z array', 'longest common prefix with every suffix', 'prefix match lengths'],
  level: 'medium',
  sections: ['strings'],
  tags: ['string matching', 'two pointers'],
  topics: ['kmp'],
  about: 'Say for each place of a text how many letters from there on agree with the start of the text.',

  task: [
    'A dancer repeats the same steps with small changes, and every step is written down as a letter. From which places on does the dance look like its beginning, and for how long?',
    'You get a `text`. For every place, compare the letters from there on with the letters from the start: the first with the first, the second with the second. Count how many agree until two differ for the first time or the text ends. Return these numbers in a list. At place 0 the text is compared with itself, so the first number is the length of the text.',
  ],
  call: {
    name: 'matchLengths',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { text: 'cocacococa' }, out: [10, 0, 1, 0, 3, 0, 4, 0, 1, 0], why: 'From place 4 on the text reads “cococa”. The start reads “cocaco”. The first three letters agree, the fourth does not.' },
    { in: { text: 'dodo' }, out: [4, 0, 2, 0], why: 'From place 2 on both letters agree, then the text is over.' },
    { in: { text: 'tulip' }, out: [5, 0, 0, 0, 0], why: 'The t does not come again, so nothing else begins like the text.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'If all letters are equal, comparing from every place to the end takes 1.25 billion steps.' },
  ],
  hints: [
    'Suppose the four letters from place 6 on agree with the first four. What do you know about the letters at the places 7, 8 and 9 without reading them again?',
    'They are the same as those at the places 1, 2 and 3. And for these places the answer stands in the list already.',
    'How far can you trust the old answer? Think of the place where the known stretch ends. Beyond it nothing has been read yet.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, start: { type: 'row', label: 'the text once more, moved along', index: false }, number: { type: 'row', label: 'how many letters agree' } },
    *steps({ text }) {
      const draw = (say, shift, upper = {}, lower = {}) => ({ say, text: { cells: text, tone: upper }, start: { cells: text.slice(0, text.length - shift), shift, tone: lower } })
      yield draw('You get a text. At place 0 it is compared with itself, and all 10 letters agree.', 0, { good: range(0, 10) }, { good: range(0, 10) })
      yield draw('Now from place 4 on. Three letters agree with the start, then o and a differ. The number is 3.', 4, { good: [4, 5, 6], bad: [7] }, { good: [0, 1, 2], bad: [3] })
      yield draw('Behind the difference one more letter agrees. It does not count, it is over at the first one that differs.', 4, { good: [4, 5, 6], bad: [7], gone: [8, 9] }, { good: [0, 1, 2], bad: [3], gone: [4, 5] })
      yield draw('At place 1 stands o, but the text starts with c. The number is 0.', 1, { bad: [1] }, { bad: [0] })
      yield draw('From place 6 on four letters agree. There the text ends, so it is 4.', 6, { good: range(6, 10) }, { good: range(0, 4) })
      yield { say: 'Asked for is the list with one number for each place.', text: { cells: text, tone: {} }, start: { cells: [] }, number: { cells: [10, 0, 1, 0, 3, 0, 4, 0, 1, 0], tone: { good: range(0, 10) } } }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'k' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal letters', in: { text: 'ee' }, breaks: 'A comparison that runs past the end of the text, because no two letters ever differ.' },
    { name: 'All letters equal', in: { text: 'aaaaaa' }, breaks: 'Code that trusts the twin beyond the end of the stretch.', catches: ['Trusts the twin beyond the end of the stretch', 'Gives the border of each beginning instead'] },
    { name: 'One other letter at the end', in: { text: 'aaaaab' }, breaks: 'Code that gives the border of each beginning instead.', catches: ['Trusts the twin beyond the end of the stretch', 'Gives the border of each beginning instead'] },
    { name: 'The old number is too small', in: { text: 'aabaaac' }, breaks: 'Code that takes over the number of the twin and reads no further.', catches: ['Counts equal letters behind the first difference too', 'Takes over the number of the twin and reads no further', 'Gives the border of each beginning instead'] },
    { name: 'The old number is too large', in: { text: 'abababa' }, breaks: 'Code that trusts the twin beyond the end of the stretch, or that gives the border of each beginning instead.', catches: ['Trusts the twin beyond the end of the stretch', 'Gives the border of each beginning instead'] },
    { name: 'Agreement goes on behind a difference', in: { text: 'abcabdabc' }, breaks: 'Code that counts equal letters behind the first difference too.', catches: ['Counts equal letters behind the first difference too', 'Gives the border of each beginning instead'] },
    { name: 'A stretch inside a stretch', in: { text: 'aabxaabxcaabx' }, breaks: 'Code that counts equal letters behind the first difference too, or that gives the border of each beginning instead.', catches: ['Counts equal letters behind the first difference too', 'Gives the border of each beginning instead'] },
    { name: 'Capital letters and a space', in: { text: 'Go go Go' }, breaks: 'Code that counts equal letters behind the first difference too, or that gives the border of each beginning instead.', catches: ['Counts equal letters behind the first difference too', 'Gives the border of each beginning instead'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that takes over the number of the twin and reads no further, or that trusts the twin beyond the end of the stretch.', catches: ['Takes over the number of the twin and reads no further', 'Trusts the twin beyond the end of the stretch', 'Gives the border of each beginning instead'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare from every place” runs out of time here in some languages.', catches: ['from-every-place: js, python', 'Trusts the twin beyond the end of the stretch', 'Gives the border of each beginning instead'], near: ['from-every-place: java, cpp'] },
  ],
  random(r, n = r.int(1, 10)) {
    const piece = r.word(r.int(1, n > 20 ? 12 : 4), r.pick(['ab', 'abc']))
    let text = ''
    while (text.length < n) text += r.chance(0.75) ? piece : r.word(r.int(1, 3), 'abc')
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'from-every-place',
      name: 'Compare from every place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From place i on there are up to n − i letters to compare. In normal text it is over after one or two, with many repeats it goes to the end nearly every time. The space is for the answer.',
      idea: [
        'Lay a copy of the text under the text so that its start stands under place i. Compare the letters above each other from left to right and count.',
        'At the first pair that differs, or when the text above ends, write the count down. Then move the copy on by one place and begin anew.',
      ],
      right: 'It does exactly what the task says, for each place on its own: it counts equal pairs from the start and stops at the first one that differs. No number depends on another one, so a mistake cannot spread.',
      use: 'For short texts, for text without many repeats, and to check the quick way.',
      views: { text: { type: 'row', label: 'text' }, copy: { type: 'row', label: 'copy, moved to the place', index: false }, match: { type: 'row', label: 'numbers so far', index: false } },
      *steps({ text }) {
        const n = text.length, match = []
        yield { at: 'begin', say: 'Lay a copy of the text under it, first at place 0, then at place 1 and so on. Count the equal pairs from its start.', vars: {}, text: { cells: text }, copy: { cells: text, shift: 0 }, match: { cells: match } }
        for (let i = 0; i < n; i++) {
          let k = 0
          while (i + k < n && text[k] === text[i + k]) k++
          match.push(k)
          const end = i + k === n
          yield { at: ['compare', 'write'], say: i ? `From place ${i}: ${k ? `${letters(k)} ${k === 1 ? 'agrees' : 'agree'}, then ${end ? 'the text ends' : `${text[i + k]} and ${text[k]} differ`}` : `${text[i]} and ${text[0]} differ at once`}. Write ${k}.` : `At place 0 every letter meets itself, so all of them agree. Write ${n}.`, vars: { i, k }, text: { cells: text, at: { i }, tone: { good: range(i, i + k), bad: end ? [] : [i + k] } }, copy: { cells: text.slice(0, n - i), shift: i, tone: { good: range(0, k), bad: end ? [] : [k] } }, match: { cells: match, tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'The copy has no room further to the right. The list is complete.', vars: {}, text: { cells: text, at: {}, tone: {} }, copy: { cells: text, shift: 0, tone: {} }, match: { cells: match, tone: { good: range(0, n) } } }
        return match
      },
      code: {
        python: `
def match_lengths(text):
    n = len(text)
    match = [0] * n                                     #@ begin
    for i in range(n):
        k = 0
        while i + k < n and text[k] == text[i + k]:     #@ compare
            k += 1                                      #@ compare
        match[i] = k                                    #@ write
    return match                                        #@ end
`,
        js: `
function matchLengths(text) {
  const n = text.length;
  const match = new Array(n).fill(0);                   //@ begin
  for (let i = 0; i < n; i++) {
    let k = 0;
    while (i + k < n && text[k] === text[i + k]) {      //@ compare
      k++;                                              //@ compare
    }
    match[i] = k;                                       //@ write
  }
  return match;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] matchLengths(String text) {
    int n = text.length();
    int[] match = new int[n];                           //@ begin
    for (int i = 0; i < n; i++) {
      int k = 0;
      while (i + k < n && text.charAt(k) == text.charAt(i + k)) {   //@ compare
        k++;                                            //@ compare
      }
      match[i] = k;                                     //@ write
    }
    return match;                                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> matchLengths(const string& text) {
  int n = text.size();
  vector<int> match(n, 0);                              //@ begin
  for (int i = 0; i < n; i++) {
    int k = 0;
    while (i + k < n && text[k] == text[i + k]) {       //@ compare
      k++;                                              //@ compare
    }
    match[i] = k;                                       //@ write
  }
  return match;                                         //@ end
}
`,
      },
    },
    {
      id: 'reuse-the-farthest-stretch',
      name: 'Reuse the stretch that reaches farthest',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each pair that agrees moves `right` on by one place, and it never goes back. So there are at most n such pairs, and at most one pair that differs for each place.',
      idea: [
        'If the letters from `left` up to `right` agree with the start, this stretch is a second copy of the beginning. A place i inside it has a twin at the beginning, at i − left. What follows the twin follows i as well.',
        'So look up the number of the twin. If it ends before the stretch does, it is the answer for i without any comparing.',
        'If it reaches the end of the stretch or goes beyond it, only the part up to `right` is certain. Begin with that and compare on from `right`, where no letter has been read yet.',
        'Whenever a place reaches farther than `right`, it becomes the new stretch. Places outside of it are compared from the beginning.',
      ],
      right: 'Inside the stretch the text and its beginning are the same letters. If the twin stops before the end, the letter that stopped it stands inside the stretch too, so i stops at the same letter. If it does not stop before, all letters up to `right` agree for certain, and comparing goes on from there one by one. In both cases the number is what a comparison from the start would give.',
      use: 'For searching a word: write the word, a sign that occurs nowhere and the text into one row. Where the number is as long as the word, there is a copy.',
      views: { text: { type: 'row', label: 'text' }, copy: { type: 'row', label: 'its beginning, laid below', index: false }, match: { type: 'row', label: 'letters that agree with the beginning' } },
      *steps({ text }) {
        const n = text.length, match = [n]
        let left = 0, right = 0
        // The beginning of the text below place `from`, as far as `size` letters
        const laid = (from, size, tone = {}, at = {}) => ({ cells: text.slice(0, size), shift: from, tone, at })
        yield { at: 'begin', say: n === 1 ? 'Wanted for each place: how many letters from there on agree with the beginning. There is one place, and it agrees with itself.' : `Wanted for each place: how many letters from there on agree with the beginning. At place 0 all ${n} do.`, vars: { left, right }, text: { cells: text }, copy: laid(0, n), match: { cells: match, tone: { now: [0] } } }
        for (let i = 1; i < n; i++) {
          const inside = i < right, twin = i - left, sure = inside ? Math.min(right - i, match[twin]) : 0
          const known = right > left ? { known: [left, right - 1] } : {}
          let k = sure
          const ready = inside && match[twin] < right - i
          if (inside) yield { at: 'twin', say: ready ? `Below place ${i} lies letter ${twin} of the beginning. What follows both is the same, so its number ${match[twin]} holds here too. Nothing new is read.` : `Below place ${i} lies letter ${twin} of the beginning, with the number ${match[twin]}. That reaches the end of the known stretch: ${letters(sure)} ${sure === 1 ? 'is' : 'are'} certain, read on behind.`, vars: { i, left, right }, text: { cells: text, at: { i }, span: known, tone: { kept: range(i, i + sure), now: sure ? [] : [i] } }, copy: laid(left, right - left, { pair: sure ? range(twin, twin + sure) : [twin] }, { twin }), match: { cells: match, tone: { pair: [twin] } } }
          while (i + k < n && text[k] === text[i + k]) k++
          match.push(k)
          const end = i + k === n, far = i + k > right, more = k - sure, stop = end ? 'the text ends' : `${text[i + k]} and ${text[k]} differ`
          if (far) { left = i; right = i + k }
          const say = ready ? `Write ${k} below place ${i}. The stretch stays the one that reaches farthest.`
            : inside ? `Now the beginning lies below place ${i}. ${more ? `${letters(more)} more ${more === 1 ? 'agrees' : 'agree'}, then ${stop}` : `Behind the stretch ${stop}`}. Write ${k}.${far ? ' This stretch reaches farther than the old one, so keep it.' : ''}`
              : `Nothing is known about place ${i}, so lay the beginning below it. ${k ? `${letters(k)} ${k === 1 ? 'agrees' : 'agree'}, then ${stop}. Write ${k} and keep this stretch` : `${text[i]} and ${text[0]} differ. Write 0`}.`
          yield { at: ['compare', ...(more ? ['more'] : []), 'write', ...(far ? ['keep'] : [])], say, vars: { i, left, right }, text: { cells: text, at: { i }, span: right > left ? { known: [left, right - 1] } : {}, tone: { good: range(i, i + k), bad: ready || end ? [] : [i + k] } }, copy: ready ? laid(left, right - left) : laid(i, end ? k : k + 1, { good: range(0, k), bad: end ? [] : [k] }), match: { cells: match, tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'Every place has its number. `right` only moved on, so all places together found no more equal pairs than the text has letters.', vars: {}, text: { cells: text, at: {}, span: {}, tone: {} }, copy: laid(0, 0), match: { cells: match, tone: { good: range(0, n) } } }
        return match
      },
      code: {
        python: `
def match_lengths(text):
    n = len(text)
    match = [0] * n
    match[0] = n                                        #@ begin
    left = right = 0
    for i in range(1, n):
        k = 0
        if i < right:
            k = min(right - i, match[i - left])         #@ twin
        while i + k < n and text[k] == text[i + k]:     #@ compare
            k += 1                                      #@ more
        match[i] = k                                    #@ write
        if i + k > right:
            left, right = i, i + k                      #@ keep
    return match                                        #@ end
`,
        js: `
function matchLengths(text) {
  const n = text.length;
  const match = new Array(n).fill(0);
  match[0] = n;                                         //@ begin
  let left = 0, right = 0;
  for (let i = 1; i < n; i++) {
    let k = 0;
    if (i < right) k = Math.min(right - i, match[i - left]);   //@ twin
    while (i + k < n && text[k] === text[i + k]) k++;   //@ compare more
    match[i] = k;                                       //@ write
    if (i + k > right) {
      left = i;                                         //@ keep
      right = i + k;
    }
  }
  return match;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] matchLengths(String text) {
    int n = text.length();
    int[] match = new int[n];
    match[0] = n;                                       //@ begin
    int left = 0, right = 0;
    for (int i = 1; i < n; i++) {
      int k = 0;
      if (i < right) k = Math.min(right - i, match[i - left]);   //@ twin
      while (i + k < n && text.charAt(k) == text.charAt(i + k)) k++;   //@ compare more
      match[i] = k;                                     //@ write
      if (i + k > right) {
        left = i;                                       //@ keep
        right = i + k;
      }
    }
    return match;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> matchLengths(const string& text) {
  int n = text.size();
  vector<int> match(n, 0);
  match[0] = n;                                         //@ begin
  int left = 0, right = 0;
  for (int i = 1; i < n; i++) {
    int k = 0;
    if (i < right) k = min(right - i, match[i - left]);   //@ twin
    while (i + k < n && text[k] == text[i + k]) k++;    //@ compare more
    match[i] = k;                                       //@ write
    if (i + k > right) {
      left = i;                                         //@ keep
      right = i + k;
    }
  }
  return match;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal letters behind the first difference too',
      js: `
function matchLengths(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    let count = 0;
    for (let k = 0; i + k < text.length; k++) if (text[k] === text[i + k]) count++;
    out.push(count);
  }
  return out;
}
`,
    },
    {
      name: 'Takes over the number of the twin and reads no further',
      js: `
function matchLengths(text) {
  const n = text.length, match = [n];
  let left = 0, right = 0;
  for (let i = 1; i < n; i++) {
    if (i < right) { match.push(Math.min(right - i, match[i - left])); continue; }
    let k = 0;
    while (i + k < n && text[k] === text[i + k]) k++;
    match.push(k);
    if (i + k > right) { left = i; right = i + k; }
  }
  return match;
}
`,
    },
    {
      name: 'Trusts the twin beyond the end of the stretch',
      js: `
function matchLengths(text) {
  const n = text.length, match = [n];
  let left = 0, right = 0;
  for (let i = 1; i < n; i++) {
    let k = i < right ? match[i - left] : 0;
    while (i + k < n && text[k] === text[i + k]) k++;
    match.push(k);
    if (i + k > right) { left = i; right = i + k; }
  }
  return match;
}
`,
    },
    {
      name: 'Gives the border of each beginning instead',
      js: `
function matchLengths(text) {
  const border = [0];
  for (let i = 1, k = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== text[k]) k = border[k - 1];
    if (text[i] === text[k]) k++;
    border[i] = k;
  }
  border[0] = text.length;
  return border;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting on after a difference', text: 'The number says how far both agree without a gap. In “abcabd” the letters from place 3 on agree twice, then d and c differ. Whatever comes later does not matter.', wrong: 'Counts equal letters behind the first difference too', shows: { text: 'cocacococa' } },
    { title: 'Stopping at the end of the known stretch', text: 'If the number of the twin reaches up to `right`, more letters may agree behind it. They have to be read. In “cocacococa” place 6 would get 1 from its twin, although four letters agree there.', wrong: 'Takes over the number of the twin and reads no further', shows: { text: 'cocacococa' } },
    { title: 'Leaving out the smaller of the two', text: 'The number of the twin can be larger than what is left of the stretch. Behind `right` the letters may differ from those behind the twin. In “aaab” the twin of place 2 has 2, but from place 2 on only one letter agrees.', wrong: 'Trusts the twin beyond the end of the stretch', shows: { text: 'aaab' } },
    { title: 'Mixing it up with the border table', text: 'The border table says for each place how long the longest beginning is that ends there. Here the stretch begins at the place. Both hold the same knowledge, but the numbers are not the same.', wrong: 'Gives the border of each beginning instead', shows: { text: 'dodo' } },
  ],
  questions: [
    { q: 'What is the Z function good for?', a: 'Searching a word in a text, finding the shortest piece a text is made of, comparing beginnings of two texts. Whenever something is compared with the start of a text, the list answers it in one step.' },
    { q: 'How is it related to the border table of Knuth, Morris and Pratt?', a: 'If the number at place i is k, a border of length k ends at place i + k − 1. So one table can be worked out from the other in linear time. Many people find this one easier to keep in mind, since each number is about one place only.' },
    { q: 'Why is the first number n and not 0?', a: 'By the plain meaning the text agrees with itself completely. Some programs write 0 there because the value is never used. Look at what the task asks for.' },
    { q: 'How do I search a word with it?', a: 'Write the word, then a sign that occurs in neither, then the text, and work out the list for the whole row. Each place where the number is the length of the word is a hit. The sign makes sure that no number gets larger than that.' },
    { q: 'Why is it linear although there is a loop inside the loop?', a: 'The inner loop goes on only when a letter behind `right` agrees, and then `right` moves on. It can do that n times at most in the whole run, no matter how these steps are shared out among the places.' },
  ],
  related: ['longest-border-of-every-beginning', 'find-a-word-in-a-text', 'is-the-text-one-piece-repeated'],
}
