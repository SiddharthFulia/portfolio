const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turned = (text) => [...text].reverse().join('')
const mirrors = (text) => text === turned(text)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const few = (xs) => (xs.length > 4 ? `${listed([...xs.slice(0, 3), `${xs.length - 3} more`])}` : listed(xs))
const outer = (text) => { let left = 0; while (left < text.length - 1 - left && text[left] === text[text.length - 1 - left]) left++; return left }

export default {
  rank: 5006,
  title: 'Longest palindrome from a beginning and an ending',
  known: ['longest palindromic prefix'],
  also: ['longest palindrome from prefix and suffix', 'prefix suffix palindrome', 'cut one piece out of a string to get a palindrome'],
  level: 'hard',
  sections: ['advanced-strings', 'two-pointers'],
  parts: { strings: 'palindromes', 'two-pointers': 'from-both-ends' },
  tags: ['string matching', 'two pointers', 'greedy'],
  topics: ['kmp'],
  about: 'Cut one piece out of a strip of letters and glue the two ends together. How long can the palindrome be that remains?',

  task: [
    'A long strip of paper carries the letters of `text`. You may cut out one piece that hangs together, anywhere, also at one of the ends, and glue the two parts that are left. Or you leave the strip as it is.',
    'The result has to read the same from both sides. Return the longest text that is possible. Sometimes there are two of them. Then return the one that keeps more letters from the beginning of the strip.',
  ],
  call: {
    name: 'longestMirror',
    takes: { text: { type: 'string', label: 'Letters on the strip', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 200000, most: 11 } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'notlevelon' }, out: 'nolevelon', why: 'Cutting out the t is enough. What remains begins with “no”, ends with “on” and has “level” between them.' },
    { in: { text: 'partytotrap' }, out: 'partytrap', why: 'Two letters have to go. Without “to” it is “partytrap”, and without “yt” it would be “partotrap”, just as long. The first one keeps more of the beginning.' },
    { in: { text: 'redder' }, out: 'redder', why: 'The strip reads the same from both sides already. Nothing is cut out.' },
  ],
  limits: [
    { is: '1 to 200,000 letters', so: 'There are 20 billion pieces that could be cut out. Even one test for each length takes too long if a test reads the whole strip.' },
    { is: 'Small letters from a to z', so: 'Any other sign can mark a border, because it occurs nowhere in the text.' },
  ],
  hints: [
    'Look at the first and the last letter of the strip. If they are equal, is there ever a reason to lose one of them?',
    'Keep equal pairs from outside in. At the first pair that differs, at most one of the two can stay. So what is kept of the rest lies at its beginning or at its end.',
    'The rest needs its longest beginning that is a palindrome. Such a beginning is also the end of the same rest written backwards. Which table finds what is beginning and end at once?',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'strip' }, glued: { type: 'row', label: 'glued together' } },
    *steps({ text }) {
      const n = text.length, draw = (say, from, to, tone = {}) => ({ say, strip: { cells: text, tone: { gone: range(from, to) }, span: to > from ? { 'cut out': [from, to - 1] } : {} }, glued: { cells: text.slice(0, from) + text.slice(to), tone } })
      yield draw('Ten letters on a strip of paper. It does not read the same from the right.', n, n, { bad: [2, 7] })
      yield draw('Cut out one piece and glue the two ends: “noton” works, but half of the strip is gone.', 3, 8, { good: range(0, 5) })
      yield draw('Without the first n it is no palindrome: o and n do not match.', 0, 1, { bad: [0, 8] })
      yield draw('Two pieces may not be cut out. Only one cut-out piece is allowed, and it has to hang together.', n, n, { bad: [2, 9] })
      yield draw('Without the t it reads the same from both sides, and only one letter is lost. Return “nolevelon”.', 2, 3, { good: range(0, 9) })
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Pairs that run past each other. The first letter is also the last one, and it must not be kept twice.', catches: ['Lets beginning and ending overlap'] },
    { name: 'Two different letters', in: { text: 'xy' }, breaks: 'The rule for two results of the same length. Both “x” and “y” have one letter, and x stands at the beginning.', catches: ['Takes the ending when both are equally long'] },
    { name: 'A palindrome of even length', in: { text: 'abccba' }, breaks: 'Keeping pairs beyond the middle. Nothing is left there, so the whole strip is the answer, once.', catches: ['Lets beginning and ending overlap'] },
    { name: 'Nothing fits outside', in: { text: 'abacd' }, breaks: 'Keeping one letter between the equal ends. Here no ends are equal, and “aba” at the front is the answer.', catches: ['Keeps only one letter of the rest'] },
    { name: 'The ending is better', in: { text: 'hexkayakh' }, breaks: 'Looking only at the beginning of the rest “exkayak”. There is just an e, and “kayak” stands at the end.', catches: ['Looks only at the beginning of the rest'] },
    { name: 'The best one lies in the middle', in: { text: 'wabcdcbxw' }, breaks: 'Taking the longest palindrome of the rest, “bcdcb”. It touches neither end, so two pieces would have to be cut out.', catches: ['Takes the longest palindrome anywhere in the rest', 'Keeps a part from one end only'] },
    { name: 'A longer one behind the beginning', in: { text: 'aabcbcbd' }, breaks: 'Preferring “bcbcb”, because it is longer than “aa”. It stands between the a and the d, and both sides would have to be cut off.', catches: ['Takes the longest palindrome anywhere in the rest'] },
    { name: 'Two letters at the end', in: { text: 'xcdcyy' }, breaks: 'Two mistakes at once. “cdc” is the longest palindrome but touches no end, and at the beginning there is only an x. The answer is “yy”.', catches: ['Takes the longest palindrome anywhere in the rest', 'Looks only at the beginning of the rest'] },
    { name: 'The mirror goes on behind the end', in: { text: 'abbaab' }, breaks: 'Gluing text and mirror without a sign between them. “abbaabbaabba” begins and ends with 8 equal letters, but the text has only 6.', catches: ['Glues text and mirror without a sign'] },
    { name: 'The same with equal ends', in: { text: 'zabbaabz' }, breaks: 'The same mistake inside two equal ends. The rest is “abbaab”, and only “abba” of it may be kept.', catches: ['Glues text and mirror without a sign'] },
    { name: 'Largest size, one letter only', size: 200000, make: (r, n) => ({ text: 'q'.repeat(n) }), want: ({ text }) => text, breaks: 'Keeping pairs up to the end and not only to the middle. Then the answer has 400,000 letters.', catches: ['Lets beginning and ending overlap'] },
    { name: 'Largest size, nearly a palindrome', size: 200000, make: (r, n) => ({ text: `${'a'.repeat(n >> 1)}b${'a'.repeat(n - (n >> 1) - 2)}c` }), want: ({ text }) => text.slice(0, text.indexOf('b')), breaks: 'Testing each beginning letter by letter. Most of them agree for thousands of letters before the b spoils it.', catches: ['every-cut', 'every-length'] },
    { name: 'Largest size, the same backwards', size: 200000, make: (r, n) => ({ text: `c${'a'.repeat(n - (n >> 1) - 2)}b${'a'.repeat(n >> 1)}` }), want: ({ text }) => text.slice(text.indexOf('b') + 1), breaks: 'Testing each ending letter by letter. And only the c is a palindrome at the beginning.', catches: ['every-cut', 'every-length', 'Looks only at the beginning of the rest'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying the pieces that can be cut out. 12,500 letters have to go, and more than two billion pieces are shorter than that.', catches: ['every-cut'] },
  ],
  // Equal ends around a rest that often begins or ends with a palindrome
  random(r, n = r.int(1, 10)) {
    if (n < 11 && r.chance(0.3)) return { text: r.word(n, r.pick(['ab', 'aab', 'abc'])) }
    const k = n > 10 ? (n * 3) >> 3 : r.int(0, n >> 1), ends = r.word(k, 'abcd'), size = n - 2 * k, half = r.word((size * 3) >> 3, 'ab')
    const front = r.chance(0.3) ? r.word(Math.min(2, size), 'cd') : ''
    const middle = `${front}${half}${turned(half)}${r.word(size, 'abc')}`.slice(0, size)
    return { text: ends + (r.chance(0.5) ? middle : turned(middle)) + turned(ends) }
  },
  worst(n) {
    const ends = 'z'.repeat(Math.floor(n / 6)), size = n - 2 * ends.length
    return { text: size < 4 ? 'z'.repeat(n) : `${ends}${'a'.repeat(size >> 1)}b${'a'.repeat(size - (size >> 1) - 2)}c${ends}` }
  },

  approaches: [
    {
      id: 'every-cut',
      name: 'Cut out every piece, short ones first',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are about n² / 2 pieces that can be cut out, and testing what is left takes up to n / 2 comparisons. The glued text takes n places.',
      idea: [
        'The less is cut out, the longer is the result. So begin with cutting nothing, then single letters, then pairs of letters, and so on.',
        'For each size move the cut from the right end to the left one, glue the two parts and compare the letters from outside in. The first palindrome is the answer.',
      ],
      right: 'Every result that is allowed comes from one size and one place of the cut, and both loops together try them all. Smaller cuts come first, so the first hit is the longest. Among cuts of the same size the one furthest to the right comes first, and that one keeps most of the beginning.',
      use: 'Only while the strip is short. It needs no idea about palindromes, so its answers are a good proof for the two ways below.',
      views: { strip: { type: 'row', label: 'strip' }, glued: { type: 'row', label: 'glued together' } },
      *steps({ text }) {
        const n = text.length
        const draw = (cut, front, tone) => ({ strip: { cells: text, tone: { gone: range(front, front + cut) }, span: cut ? { 'cut out': [front, front + cut - 1] } : {} }, glued: { cells: text.slice(0, front) + text.slice(front + cut), tone } })
        const clash = (t) => { const k = range(0, t.length >> 1).find((i) => t[i] !== t[t.length - 1 - i]); return [k, t.length - 1 - k] }
        for (let cut = 0; cut < n; cut++) {
          const tries = range(0, n - cut + 1).reverse(), kept = (front) => text.slice(0, front) + text.slice(front + cut), hit = tries.find((front) => mirrors(kept(front)))
          if (!cut && hit === undefined) { const t = text, bad = clash(t); yield { at: ['size', 'place', 'test'], say: `Cut out nothing first. ${t[bad[0]]} and ${t[bad[1]]} face each other and differ, so “${t}” is no palindrome.`, vars: { cut }, ...draw(0, n, { bad }) }; continue }
          if (hit === undefined || hit < tries[0]) {
            const t = kept(tries[0]), bad = clash(t)
            yield { at: ['size', 'place', 'test'], say: `Cut out ${letters(cut)}, first at the right end: “${t}”. ${t[bad[0]]} and ${t[bad[1]]} differ.`, vars: { cut, front: tries[0] }, ...draw(cut, tries[0], { bad }) }
          }
          if (hit === undefined) {
            const t = kept(0), bad = clash(t)
            yield { at: ['place', 'test'], say: `Move the cut to the left, place by place. None of the ${tries.length} ways works, the last one leaves “${t}”.`, vars: { cut, front: 0 }, ...draw(cut, 0, { bad }) }
            continue
          }
          const t = kept(hit), tried = tries.indexOf(hit)
          if (tried > 1) {
            const last = kept(hit + 1), bad = clash(last)
            yield { at: ['place', 'test'], say: `Move the cut to the left, place by place. ${tried} places fail, the last of them leaves “${last}”.`, vars: { cut, front: hit + 1 }, ...draw(cut, hit + 1, { bad }) }
          }
          yield { at: ['place', 'test', 'found'], say: cut ? `Cutting out “${text.slice(hit, hit + cut)}” leaves “${t}”. It reads the same from both sides, and nothing longer does.` : `“${t}” reads the same from both sides as it is. Nothing is cut out.`, vars: { cut, front: hit }, ...draw(cut, hit, { good: range(0, t.length) }) }
          return t
        }
      },
      code: {
        python: `
def longest_mirror(text):
    for cut in range(len(text)):                     #@ size
        for front in range(len(text) - cut, -1, -1):   #@ place
            kept = text[:front] + text[front + cut:]   #@ place
            if kept == kept[::-1]:                   #@ test
                return kept                          #@ found
`,
        js: `
function longestMirror(text) {
  for (let cut = 0; cut < text.length; cut++) {      //@ size
    for (let front = text.length - cut; front >= 0; front--) {   //@ place
      const kept = text.slice(0, front) + text.slice(front + cut);   //@ place
      let i = 0, j = kept.length - 1;                //@ test
      while (i < j && kept[i] === kept[j]) {         //@ test
        i++;
        j--;
      }
      if (i >= j) return kept;                       //@ found
    }
  }
}
`,
        java: `
class Solution {
  static String longestMirror(String text) {
    for (int cut = 0; cut < text.length(); cut++) {  //@ size
      for (int front = text.length() - cut; front >= 0; front--) {   //@ place
        String kept = text.substring(0, front) + text.substring(front + cut);   //@ place
        int i = 0, j = kept.length() - 1;            //@ test
        while (i < j && kept.charAt(i) == kept.charAt(j)) {   //@ test
          i++;
          j--;
        }
        if (i >= j) return kept;                     //@ found
      }
    }
    return "";
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string longestMirror(const string& text) {
  int n = text.size();
  for (int cut = 0; cut < n; cut++) {                //@ size
    for (int front = n - cut; front >= 0; front--) {   //@ place
      string kept = text.substr(0, front) + text.substr(front + cut);   //@ place
      int i = 0, j = (int)kept.size() - 1;           //@ test
      while (i < j && kept[i] == kept[j]) {          //@ test
        i++;
        j--;
      }
      if (i >= j) return kept;                       //@ found
    }
  }
  return "";
}
`,
      },
    },
    {
      id: 'every-length',
      name: 'Keep equal ends, try every length between',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The equal ends cost one walk. Then up to n beginnings and n endings of the rest are tested, each with up to n / 2 comparisons. Only the answer itself takes memory.',
      idea: [
        'If the first and the last letter are equal, keep both and go one step inwards. Do that as long as it works.',
        'At the first pair that differs, one of the two letters has to go, because in the result they would face each other. So the cut begins or ends right there, and what is kept of the rest is a beginning of it or an ending of it.',
        'Test the beginnings, the longest first, until one is a palindrome. Do the same with the endings. The longer of the two goes between the equal ends.',
      ],
      right: 'Why may equal ends always stay? Take any result that loses the last letter. Then it is a beginning of the strip, and since it is a palindrome, it ends with the first letter. That last letter can be replaced by the last letter of the strip, which is the same. The text does not change, and now both ends are kept. So nothing is ever lost by keeping them, and the same holds for every pair further in.',
      use: 'For ordinary texts this is fast enough: most tests end after a letter or two.',
      views: { strip: { type: 'row', label: 'strip' } },
      *steps({ text }) {
        const n = text.length, left = outer(text), right = n - 1 - left, rest = text.slice(left, right + 1), ends = [...range(0, left), ...range(right + 1, n)]
        for (let i = 0; i < left; i++) yield { at: ['pair', 'keep'], say: `${text[i]} and ${text[n - 1 - i]} at the ${i ? 'next' : 'outer'} places are equal. Keep both.`, vars: { left: i + 1, right: n - 2 - i }, strip: { cells: text, tone: { good: [i, n - 1 - i], kept: [...range(0, i), ...range(n - i, n)] } } }
        if (rest.length > 1) yield { at: 'pair', say: `${text[left]} and ${text[right]} differ. Only one of them can stay, so the cut begins or ends here.`, vars: { left, right }, strip: { cells: text, tone: { kept: ends, bad: [left, right] }, span: { rest: [left, right] } } }
        else yield { at: 'pair', say: rest ? `Only ${rest} is left in the middle. It faces itself.` : 'The pairs have met in the middle. Nothing is left between them.', vars: { left, right }, strip: { cells: text, tone: { kept: ends } } }
        const sizes = range(1, rest.length + 1).reverse(), front = sizes.find((k) => mirrors(rest.slice(0, k))) ?? 0, back = sizes.find((k) => mirrors(rest.slice(rest.length - k))) ?? 0
        const end = left + front - 1, start = right - back + 1
        if (rest.length > 1) {
          const said = (name, all, hit) => `${name}, the longest first: ${few(all)} ${all.length === 1 ? 'fails' : 'fail'}, “${hit}” works.`
          const fronts = sizes.filter((k) => k > front).map((k) => `“${rest.slice(0, k)}”`), backs = sizes.filter((k) => k > back).map((k) => `“${rest.slice(rest.length - k)}”`)
          yield { at: ['front', 'shorter'], say: said('Beginnings of the rest', fronts, rest.slice(0, front)), vars: { end }, strip: { cells: text, tone: { kept: ends, good: range(left, end + 1), bad: range(end + 1, right + 1) }, span: { beginning: [left, end] } } }
          yield { at: ['back', 'later'], say: said('Endings of the rest', backs, rest.slice(rest.length - back)), vars: { end, start }, strip: { cells: text, tone: { kept: ends, good: range(start, right + 1), bad: range(left, start) }, span: { ending: [start, right] } } }
        }
        const middle = front >= back ? rest.slice(0, front) : rest.slice(rest.length - back), answer = text.slice(0, left) + middle + text.slice(right + 1)
        const stay = front >= back ? range(left, left + front) : range(start, right + 1)
        yield { at: [...(rest.length > 1 ? [] : ['front', 'back']), 'choose', 'end'], say: rest.length > 1 ? `${front === back ? `Both have ${letters(front)}, so the beginning is taken` : `${Math.max(front, back)} letters are more than ${Math.min(front, back)}, so the ${front > back ? 'beginning' : 'ending'} is taken`}. Glued together: “${answer}”.` : `No cut is needed: “${answer}”.`, vars: { front, back }, strip: { cells: text, tone: { good: [...ends, ...stay], gone: range(left, right + 1).filter((i) => !stay.includes(i)) } } }
        return answer
      },
      code: {
        python: `
def mirrors(text, i, j):
    while i < j and text[i] == text[j]:
        i += 1
        j -= 1
    return i >= j

def longest_mirror(text):
    left, right = 0, len(text) - 1
    while left < right and text[left] == text[right]:   #@ pair
        left += 1                                    #@ keep
        right -= 1                                   #@ keep
    end, start = right, left
    while not mirrors(text, left, end):              #@ front
        end -= 1                                     #@ shorter
    while not mirrors(text, start, right):           #@ back
        start += 1                                   #@ later
    front, back = text[left:end + 1], text[start:right + 1]   #@ choose
    middle = front if len(front) >= len(back) else back       #@ choose
    return text[:left] + middle + text[right + 1:]   #@ end
`,
        js: `
function mirrors(text, i, j) {
  while (i < j && text[i] === text[j]) {
    i++;
    j--;
  }
  return i >= j;
}

function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {   //@ pair
    left++;                                          //@ keep
    right--;                                         //@ keep
  }
  let end = right, start = left;
  while (!mirrors(text, left, end)) {                //@ front
    end--;                                           //@ shorter
  }
  while (!mirrors(text, start, right)) {             //@ back
    start++;                                         //@ later
  }
  const front = text.slice(left, end + 1), back = text.slice(start, right + 1);   //@ choose
  const middle = front.length >= back.length ? front : back;   //@ choose
  return text.slice(0, left) + middle + text.slice(right + 1);   //@ end
}
`,
        java: `
class Solution {
  static boolean mirrors(String text, int i, int j) {
    while (i < j && text.charAt(i) == text.charAt(j)) {
      i++;
      j--;
    }
    return i >= j;
  }

  static String longestMirror(String text) {
    int left = 0, right = text.length() - 1;
    while (left < right && text.charAt(left) == text.charAt(right)) {   //@ pair
      left++;                                        //@ keep
      right--;                                       //@ keep
    }
    int end = right, start = left;
    while (!mirrors(text, left, end)) {              //@ front
      end--;                                         //@ shorter
    }
    while (!mirrors(text, start, right)) {           //@ back
      start++;                                       //@ later
    }
    String front = text.substring(left, end + 1);    //@ choose
    String back = text.substring(start, right + 1);  //@ choose
    String middle = front.length() >= back.length() ? front : back;   //@ choose
    return text.substring(0, left) + middle + text.substring(right + 1);   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool mirrors(const string& text, int i, int j) {
  while (i < j && text[i] == text[j]) {
    i++;
    j--;
  }
  return i >= j;
}

string longestMirror(const string& text) {
  int left = 0, right = (int)text.size() - 1;
  while (left < right && text[left] == text[right]) {   //@ pair
    left++;                                          //@ keep
    right--;                                         //@ keep
  }
  int end = right, start = left;
  while (!mirrors(text, left, end)) {                //@ front
    end--;                                           //@ shorter
  }
  while (!mirrors(text, start, right)) {             //@ back
    start++;                                         //@ later
  }
  string front = text.substr(left, end - left + 1);  //@ choose
  string back = text.substr(start, right - start + 1);   //@ choose
  string middle = front.size() >= back.size() ? front : back;   //@ choose
  return text.substr(0, left) + middle + text.substr(right + 1);   //@ end
}
`,
      },
    },
    {
      id: 'text-and-mirror',
      name: 'Glue the rest to its mirror image',
      time: 'O(n)', space: 'O(n)',
      cost: 'The equal ends take one walk. The table is filled twice for a text of 2 · n + 1 signs at most, and each time the match grows by 1 per sign and can only fall as often as it grew.',
      idea: [
        'The equal ends stay, as before. Left to find is the longest beginning of the rest that is a palindrome, without testing one beginning after the other.',
        'Write the rest, then a sign that occurs nowhere, then the rest backwards: `tlevel#levelt`. A beginning that is a palindrome stands at the very end once more, because there it is read backwards.',
        'So the question is how long the longest text is with which the whole begins and ends. The table of the KMP search answers that in one walk. For the ending do the same with the rest turned round.',
      ],
      right: 'The last k signs of the glued text are the first k letters of the rest, written backwards. They are equal to the first k signs exactly when these k letters read the same in both directions. So the beginnings that are palindromes and the texts that stand at both ends of the glued text are the same thing. The sign in the middle keeps any match from reaching across it, so no length above that of the rest can come out.',
      use: 'For long texts, and whenever letters repeat a lot, where testing length by length becomes slow.',
      views: { strip: { type: 'row', label: 'strip' }, glued: { type: 'row', label: 'rest # mirror image' }, border: { type: 'row', label: 'letters that match the beginning', index: false } },
      *steps({ text }) {
        const n = text.length, left = outer(text), rest = text.slice(left, n - left), ends = [...range(0, left), ...range(n - left, n)]
        const strip = (tone = {}, span = {}) => ({ cells: text, tone: { kept: ends, ...tone }, span })
        if (left) yield { at: ['pair', 'keep'], say: `Keep equal letters from outside in: “${text.slice(0, left)}” in front and “${text.slice(n - left)}” at the end.`, vars: { left }, strip: { cells: text, tone: { good: ends } }, glued: { cells: [] }, border: { cells: [] } }
        yield { at: ['pair', 'rest'], say: rest.length > 1 ? `${rest[0]} and ${rest.at(-1)} differ, so the cut begins or ends here. Of the rest “${rest}” a beginning or an ending stays.` : rest ? `Only ${rest} is left in the middle, and it may stay.` : 'The pairs have met. Nothing is left in the middle.', vars: { left }, strip: strip(rest.length > 1 ? { bad: [left, n - 1 - left] } : {}, rest ? { rest: [left, n - left - 1] } : {}), glued: { cells: [] }, border: { cells: [] } }
        const found = []
        for (const [side, part] of [['beginning', rest], ['ending', turned(rest)]]) {
          const glued = `${part}#${turned(part)}`, border = [0], m = glued.length
          const draw = (upTo, tone, low) => ({ glued: { cells: glued, tone }, border: { cells: range(0, m).map((i) => (i < upTo ? border[i] : '')), tone: low } })
          if (rest.length > 1) {
            yield { at: 'glue', say: side === 'beginning' ? 'Write the rest, a # and the rest backwards. What stands at both ends of this is a palindrome.' : 'For the endings turn the rest round first. Then an ending of it is a beginning here.', strip: strip({ now: range(left, n - left) }), ...draw(1, { pair: range(part.length + 1, m) }, {}) }
          }
          // Signs with which the match keeps growing, or stays at 0, make one step.
          for (let i = 1, from = 1, fell = false; i < m; i++) {
            let k = border[i - 1]
            while (k > 0 && glued[i] !== glued[k]) { k = border[k - 1]; fell = true }
            if (glued[i] === glued[k]) k++
            border[i] = k
            const grows = k > border[i - 1], next = i + 1 < m && (() => { let q = k; while (q > 0 && glued[i + 1] !== glued[q]) q = border[q - 1]; if (glued[i + 1] === glued[q]) q++; return q > k })()
            const zero = !k && !border[from], stop = i === m - 1 || (grows ? !next : zero ? next : true)
            if (!stop) continue
            if (rest.length > 1) {
              const one = from === i, signs = one ? glued[i] : `${glued.slice(from, i + 1)}`
              const say = grows ? `“${signs}” ${one ? 'matches' : 'match'} the beginning: ${one ? '' : 'the table counts up to '}${k}.${i === m - 1 ? ` This is the end, so ${letters(k)} at the front ${k === 1 ? 'is' : 'are'} a palindrome.` : ''}` : k ? `${glued[i]} does not go on with the match. A shorter one does: ${k}.${i === m - 1 ? ` So ${letters(k)} at the front ${k === 1 ? 'is' : 'are'} a palindrome.` : ''}` : `“${signs}”: ${one ? 'this is not' : 'none of them is'} ${glued[0]}, the first letter. So nothing matches the beginning, 0.`
              yield { at: [...(i === m - 1 ? ['length'] : []), 'look', ...(fell ? ['fall'] : []), ...(grows || k ? ['grow'] : [])], say, vars: { k }, ...draw(i + 1, { now: range(from, i + 1), ...(k ? { good: range(0, k).filter((j) => j < from) } : {}) }, { now: range(from, i + 1) }) }
            }
            from = i + 1; fell = false
          }
          found.push(border[m - 1])
        }
        const [front, back] = found, middle = front >= back ? rest.slice(0, front) : rest.slice(rest.length - back), answer = text.slice(0, left) + middle + text.slice(n - left)
        const stay = front >= back ? range(left, left + front) : range(n - left - back, n - left)
        yield { at: [...(rest.length > 1 ? [] : ['glue', 'length']), 'choose', 'end'], say: rest.length > 1 ? `${front === back ? `Beginning and ending both give ${letters(front)}, so the beginning stays` : `The ${front > back ? 'beginning' : 'ending'} gives more, ${Math.max(front, back)} against ${Math.min(front, back)}`}. The answer is “${answer}”.` : `Nothing has to be cut out: “${answer}”.`, vars: { front, back }, strip: { cells: text, tone: { good: [...ends, ...stay], gone: range(left, n - left).filter((i) => !stay.includes(i)) } }, glued: { cells: [] }, border: { cells: [] } }
        return answer
      },
      code: {
        python: `
def mirror_at_front(rest):
    glued = rest + '#' + rest[::-1]                  #@ glue
    border = [0] * len(glued)                        #@ glue
    for i in range(1, len(glued)):
        k = border[i - 1]                            #@ look
        while k > 0 and glued[i] != glued[k]:        #@ look
            k = border[k - 1]                        #@ fall
        if glued[i] == glued[k]:                     #@ look
            k += 1                                   #@ grow
        border[i] = k                                #@ look
    return border[-1]                                #@ length

def longest_mirror(text):
    n, left = len(text), 0
    while left < n - 1 - left and text[left] == text[n - 1 - left]:   #@ pair
        left += 1                                    #@ keep
    rest = text[left:n - left]                       #@ rest
    front, back = mirror_at_front(rest), mirror_at_front(rest[::-1])
    middle = rest[:front] if front >= back else rest[len(rest) - back:]   #@ choose
    return text[:left] + middle + text[n - left:]    #@ end
`,
        js: `
function mirrorAtFront(rest, mirror) {
  const glued = rest + '#' + mirror;                 //@ glue
  const border = new Array(glued.length).fill(0);    //@ glue
  for (let i = 1; i < glued.length; i++) {
    let k = border[i - 1];                           //@ look
    while (k > 0 && glued[i] !== glued[k]) {         //@ look
      k = border[k - 1];                             //@ fall
    }
    if (glued[i] === glued[k]) {                     //@ look
      k++;                                           //@ grow
    }
    border[i] = k;                                   //@ look
  }
  return border[glued.length - 1];                   //@ length
}

function longestMirror(text) {
  const n = text.length;
  let left = 0;
  while (left < n - 1 - left && text[left] === text[n - 1 - left]) {   //@ pair
    left++;                                          //@ keep
  }
  const rest = text.slice(left, n - left);           //@ rest
  const mirror = [...rest].reverse().join('');
  const front = mirrorAtFront(rest, mirror), back = mirrorAtFront(mirror, rest);
  const middle = front >= back ? rest.slice(0, front) : rest.slice(rest.length - back);   //@ choose
  return text.slice(0, left) + middle + text.slice(n - left);   //@ end
}
`,
        java: `
class Solution {
  static int mirrorAtFront(String rest, String mirror) {
    String glued = rest + "#" + mirror;              //@ glue
    int[] border = new int[glued.length()];          //@ glue
    for (int i = 1; i < glued.length(); i++) {
      int k = border[i - 1];                         //@ look
      while (k > 0 && glued.charAt(i) != glued.charAt(k)) {   //@ look
        k = border[k - 1];                           //@ fall
      }
      if (glued.charAt(i) == glued.charAt(k)) {      //@ look
        k++;                                         //@ grow
      }
      border[i] = k;                                 //@ look
    }
    return border[glued.length() - 1];               //@ length
  }

  static String longestMirror(String text) {
    int n = text.length(), left = 0;
    while (left < n - 1 - left && text.charAt(left) == text.charAt(n - 1 - left)) {   //@ pair
      left++;                                        //@ keep
    }
    String rest = text.substring(left, n - left);    //@ rest
    String mirror = new StringBuilder(rest).reverse().toString();
    int front = mirrorAtFront(rest, mirror), back = mirrorAtFront(mirror, rest);
    String middle = front >= back                    //@ choose
        ? rest.substring(0, front) : rest.substring(rest.length() - back);   //@ choose
    return text.substring(0, left) + middle + text.substring(n - left);   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int mirrorAtFront(const string& rest, const string& mirror) {
  string glued = rest + "#" + mirror;                //@ glue
  vector<int> border(glued.size(), 0);               //@ glue
  for (size_t i = 1; i < glued.size(); i++) {
    int k = border[i - 1];                           //@ look
    while (k > 0 && glued[i] != glued[k]) {          //@ look
      k = border[k - 1];                             //@ fall
    }
    if (glued[i] == glued[k]) {                      //@ look
      k++;                                           //@ grow
    }
    border[i] = k;                                   //@ look
  }
  return border.back();                              //@ length
}

string longestMirror(const string& text) {
  int n = text.size(), left = 0;
  while (left < n - 1 - left && text[left] == text[n - 1 - left]) {   //@ pair
    left++;                                          //@ keep
  }
  string rest = text.substr(left, n - 2 * left);     //@ rest
  string mirror(rest.rbegin(), rest.rend());
  int front = mirrorAtFront(rest, mirror), back = mirrorAtFront(mirror, rest);
  string middle = front >= back                      //@ choose
      ? rest.substr(0, front) : rest.substr(rest.size() - back);   //@ choose
  return text.substr(0, left) + middle + text.substr(n - left);   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps a part from one end only',
      js: `
function longestMirror(text) {
  const mirrors = (t) => t === [...t].reverse().join('');
  for (let size = text.length; size > 0; size--) {
    if (mirrors(text.slice(0, size))) return text.slice(0, size);
    if (mirrors(text.slice(-size))) return text.slice(-size);
  }
}
`,
    },
    {
      name: 'Looks only at the beginning of the rest',
      js: `
function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {
    left++;
    right--;
  }
  const rest = text.slice(left, right + 1), glued = rest + '#' + [...rest].reverse().join(''), border = [0];
  for (let i = 1, k = 0; i < glued.length; i++) {
    while (k > 0 && glued[i] !== glued[k]) k = border[k - 1];
    if (glued[i] === glued[k]) k++;
    border[i] = k;
  }
  return text.slice(0, left) + rest.slice(0, border.at(-1)) + text.slice(right + 1);
}
`,
    },
    {
      name: 'Keeps only one letter of the rest',
      js: `
function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {
    left++;
    right--;
  }
  return text.slice(0, left) + text.slice(left, Math.min(left, right) + 1) + text.slice(right + 1);
}
`,
    },
    {
      name: 'Takes the longest palindrome anywhere in the rest',
      js: `
function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {
    left++;
    right--;
  }
  const rest = text.slice(left, right + 1);
  let best = '';
  for (let middle = 0; middle < rest.length; middle++) {
    for (const width of [0, 1]) {
      let i = middle, j = middle + width;
      while (i >= 0 && j < rest.length && rest[i] === rest[j]) {
        i--;
        j++;
      }
      if (j - i - 1 > best.length) best = rest.slice(i + 1, j);
    }
  }
  return text.slice(0, left) + best + text.slice(right + 1);
}
`,
    },
    {
      name: 'Glues text and mirror without a sign',
      js: `
function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {
    left++;
    right--;
  }
  const size = (glued) => {
    const border = [0];
    for (let i = 1, k = 0; i < glued.length; i++) {
      while (k > 0 && glued[i] !== glued[k]) k = border[k - 1];
      if (glued[i] === glued[k]) k++;
      border[i] = k;
    }
    return border.at(-1);
  };
  const rest = text.slice(left, right + 1), mirror = [...rest].reverse().join('');
  if (rest.length < 2) return text;
  const front = size(rest + mirror), back = size(mirror + rest);
  const middle = front >= back ? rest.slice(0, front) : rest.slice(Math.max(0, rest.length - back));
  return text.slice(0, left) + middle + text.slice(right + 1);
}
`,
    },
    {
      name: 'Lets beginning and ending overlap',
      js: `
function longestMirror(text) {
  const n = text.length;
  let left = 0;
  while (left < n && text[left] === text[n - 1 - left]) left++;
  const rest = text.slice(left, Math.max(left, n - left));
  const mirrors = (t) => t === [...t].reverse().join('');
  let front = rest.length, back = rest.length;
  while (front > 1 && (rest[0] !== rest[front - 1] || !mirrors(rest.slice(0, front)))) front--;
  while (back > 1 && (rest.at(-1) !== rest[rest.length - back] || !mirrors(rest.slice(-back)))) back--;
  const middle = front >= back ? rest.slice(0, front) : rest.slice(-back);
  return text.slice(0, left) + middle + text.slice(n - left);
}
`,
    },
    {
      name: 'Takes the ending when both are equally long',
      js: `
function longestMirror(text) {
  let left = 0, right = text.length - 1;
  while (left < right && text[left] === text[right]) {
    left++;
    right--;
  }
  if (left >= right) return text;
  const rest = text.slice(left, right + 1);
  const mirrors = (t) => t === [...t].reverse().join('');
  let size = rest.length;
  while (!mirrors(rest.slice(-size)) && !mirrors(rest.slice(0, size))) size--;
  const middle = mirrors(rest.slice(-size)) ? rest.slice(-size) : rest.slice(0, size);
  return text.slice(0, left) + middle + text.slice(right + 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting from one end only', text: 'The longest palindrome at the front or at the back of the whole strip is not enough. In “notlevelon” that is just an n. The cut may lie in the middle, and then both ends help.', wrong: 'Keeps a part from one end only', shows: { text: 'notlevelon' } },
    { title: 'Taking a palindrome from the middle of the rest', text: 'Around “bcdcb” in “wabcdcbxw” something would have to be cut out on both sides. That makes two pieces. What stays of the rest has to touch one of the two ends that are kept.', wrong: 'Takes the longest palindrome anywhere in the rest', shows: { text: 'wabcdcbxw' } },
    { title: 'Leaving out the sign between text and mirror', text: 'Without it a match can run from the text into the mirror image, and the table gives lengths that are larger than the rest. One sign that occurs nowhere else stops every match.', wrong: 'Glues text and mirror without a sign', shows: { text: 'abbaab' } },
    { title: 'Walking past the middle', text: 'In a strip that is a palindrome all pairs are equal. Stop when `left` and `right` meet, or the second half is kept twice.', wrong: 'Lets beginning and ending overlap', shows: { text: 'redder' } },
  ],
  questions: [
    { q: 'Why is it right to keep equal ends without looking further?', a: 'Because a result that drops one of them can be made with both. A palindrome that is cut from the front ends with the first letter of the strip, and the last letter of the strip is the same. Exchange the two, and the text is unchanged.' },
    { q: 'Why does the rest need its longest beginning or ending?', a: 'The outer letters of the rest differ. If one of them stays and the other is lost, everything kept of the rest hangs together with the one that stays. So it is a beginning or an ending of the rest, and it has to be a palindrome by itself.' },
    { q: 'Can other tools replace the KMP table?', a: 'Yes. The Z array of the same glued text works, and so does the algorithm of Manacher, which finds the longest palindrome around every middle. A rolling hash compares a beginning with its mirror image in constant time.' },
    { q: 'How can there be two results of the same length?', a: 'When the longest beginning and the longest ending of the rest have the same number of letters but are different texts. In “xy” these are x and y. The task says which one to return, so that there is only one right answer.' },
  ],
  related: ['shortest-palindrome-by-adding-in-front', 'longest-palindrome-inside-a-text', 'longest-border-of-every-beginning', 'palindrome-after-one-deletion', 'palindromes-around-every-middle'],
}
