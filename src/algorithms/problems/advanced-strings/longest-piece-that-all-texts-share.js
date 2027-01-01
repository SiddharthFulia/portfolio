const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const shared = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k }
const longer = (a, b) => (a.length > b.length || (a.length === b.length && a < b) ? a : b)
// The endings of all texts in dictionary order, equal ones in the order of the texts
// In the order of the code: a sign that is smaller than every letter stands behind each text, and then the next text follows
const allEndings = (texts) => {
  const rest = (t) => texts.slice(t).map((x) => `${x}\u0001`).join('')
  return texts.flatMap((text, t) => range(0, text.length).map((i) => ({ t, end: text.slice(i), key: rest(t).slice(i) }))).sort((a, b) => (a.key < b.key ? -1 : 1))
}
// The texts as lines of a grid, one letter in each cell
const written = (texts, tone = {}) => { const most = Math.max(...texts.map((x) => x.length)); return { rows: texts.map((x) => [...x, ...Array(most - x.length).fill('')]), left: texts.map((_, t) => String(t + 1)), tone } }
const cells = (t, at, size) => (at < 0 ? [] : range(at, at + size).map((c) => [t, c]))

export default {
  rank: 590,
  title: 'Longest piece that all texts share',
  known: ['generalized suffix array'],
  also: ['longest common substring of many strings', 'longest common substring of k strings'],
  level: 'very hard',
  tags: ['suffix array', 'string matching', 'dynamic programming'],
  topics: ['dp-lcs', 'sorting'],
  about: 'Several texts are given. Find the longest run of letters that stands in every single one of them.',

  task: [
    'An old rhyme has come down in several versions. Each village wrote its own, as one run of letters without spaces. The part that is the same everywhere is probably the oldest.',
    'You get the versions as a list `texts`. Return the longest piece, a run of neighbouring letters, that stands in each of them, no matter where. If several pieces are equally long, return the one that comes first in the dictionary. If the texts have no letter in common, return an empty text.',
  ],
  call: {
    name: 'longestShared',
    takes: { texts: { type: 'string[]', label: 'Texts', least: 2, upTo: 10, most: 3 } },
    gives: 'string',
    valid: ({ texts }) => (texts.some((x) => !/^[a-z]+$/.test(x)) ? 'Texts: each one needs at least one letter, and only small letters from a to z.' : texts.join('').length > 20000 ? 'Texts: at most 20,000 letters in all of them together.' : undefined),
  },
  examples: [
    { in: { texts: ['tea', 'eat', 'sea'] }, out: 'ea', why: '“ea” stands at the end of “tea” and “sea” and at the front of “eat”. No piece of three letters is in all of them.' },
    { in: { texts: ['tonus', 'justone', 'bus'] }, out: 'us', why: 'The first two share “ton”, but “bus” does not have it. “us” stands in all three.' },
    { in: { texts: ['anan', 'nut'] }, out: 'n', why: '“an” comes twice, but both times in the first text. The second one has no a at all.' },
    { in: { texts: ['tac', 'cat'] }, out: 'a', why: 'Each of the letters t, a and c is in both texts, and no two of them stand side by side in the same order. Of a, c and t the a is first in the dictionary.' },
    { in: { texts: ['fig', 'plum'] }, out: '', why: 'The two have no letter in common.' },
  ],
  limits: [
    { is: '2 to 10 texts, each with at least one letter', so: 'Comparing two texts at a time is not enough. A piece counts only if none of them is missing it.' },
    { is: 'Up to 20,000 letters in all texts together', so: 'The first text alone may have 10,000 letters and so 50 million pieces to try.', met: ({ texts }) => texts.join('').length === 20000 },
  ],
  hints: [
    'Every shared piece stands in the first text too. For one place of the first text: how far can you follow it in each of the others, and which of these numbers counts?',
    'Put the endings of all texts into one dictionary, and write down for each line which text it comes from. Where do the lines stand that begin with the same piece?',
    'Go down the lines. For each text, remember how many letters its last line shares with the current one. What happens to these numbers from one line to the next?',
  ],
  asks: {
    views: { texts: { type: 'grid', label: 'the texts' } },
    *steps({ texts }) {
      yield { say: 'Three versions of a text. Which piece stands in all of them?', texts: written(texts) }
      yield { say: 'The letter a is in each one. That would do, but there may be something longer.', texts: written(texts, { pair: [[0, 2], [1, 1], [2, 2]] }) }
      yield { say: '“ea” has two letters and is in all three. It may stand at different places.', texts: written(texts, { good: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1], [2, 2]] }) }
      yield { say: '“eat” is longer, but only the second text has it. That does not count.', texts: written(texts, { bad: [[1, 0], [1, 1], [1, 2]] }) }
      yield { say: 'So the answer is the piece “ea”. Of equally long ones it would be the first in the dictionary.', texts: written(texts, { good: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1], [2, 2]] }) }
    },
  },
  hidden: [
    { name: 'One letter each, equal', in: { texts: ['o', 'o'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'One text begins the other', in: { texts: ['aa', 'aab'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Four letters, four answers', in: { texts: ['poem', 'mope'] }, breaks: 'Code that returns the first one of the first text when several pieces are equally long.', catches: ['Of equally long pieces returns the first one of the first text'] },
    { name: 'Several of the same length', in: { texts: ['cat', 'tac', 'act'] }, breaks: 'Code that returns the first one of the first text when several pieces are equally long.', catches: ['Of equally long pieces returns the first one of the first text'] },
    { name: 'Only across the border of two texts', in: { texts: ['ab', 'cbc'] }, breaks: 'Code that lets a piece run on into the next text.', catches: ['Lets a piece run on into the next text'] },
    { name: 'Another piece across the border', in: { texts: ['son', 'dandy'] }, breaks: 'Code that counts lines that begin alike, not the texts they come from.', catches: ['Counts lines that begin alike, not the texts they come from', 'Lets a piece run on into the next text'] },
    { name: 'The last text is the shortest', in: { texts: ['seasideroad', 'roadseaside', 'roadmap', 'broad'] }, breaks: 'Code that shares the first two, then the result with the third.', catches: ['Shares the first two, then the result with the third'] },
    { name: 'The first two share something longer', in: { texts: ['flowersun', 'sunflower', 'sunny', 'thesun'] }, breaks: 'Code that shares the first two, then the result with the third.', catches: ['Shares the first two, then the result with the third'] },
    { name: 'Ten texts', in: { texts: ['rainbow', 'train', 'drain', 'brain', 'grains', 'rain', 'raincoat', 'rainy', 'sprain', 'terrain'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Try the pieces of the first text, longest first” runs out of time here.', catches: ['try-pieces'], near: ['how-far-in-each-text: python'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: '“Try the pieces of the first text, longest first” and “How far can each place be followed in each text” run out of time here in some languages.', catches: ['try-pieces', 'how-far-in-each-text: python', 'Counts lines that begin alike, not the texts they come from'] },
  ],
  random(r, n) {
    if (!n) return { texts: r.list(r.int(2, 3), () => r.word(r.int(1, 4), r.pick(['ab', 'abc', 'abc']))) }
    const k = Math.min(r.int(3, 4), n), size = Math.floor(n / k), piece = r.word(Math.max(1, size >> 3), 'abc')
    return { texts: range(0, k).map((t) => { const all = t ? size : n - size * (k - 1), at = r.int(0, all - piece.length); return r.word(at, 'abcd') + piece + r.word(all - at - piece.length, 'abcd') }) }
  },
  worst: (n) => ({ texts: ['a'.repeat(n >> 1), 'ab'.repeat(n).slice(0, n - (n >> 1))] }),

  approaches: [
    {
      id: 'try-pieces',
      name: 'Try the pieces of the first text, longest first',
      // The time holds L and S. With texts as short as the count of steps takes them, the parts of lower order still rule
      growth: false,
      time: 'O(L² · S)', space: 'O(L)',
      cost: 'L is the number of letters in the first text, S in all texts together. The first text has about L² / 2 pieces, and looking for one of them can read all the others. With the same letter over and over, some languages need longer for such a search.',
      idea: 'What stands in all texts stands in the first one. So cut out its pieces, all of the greatest length first, then those one letter shorter, and so on. Look for each piece in every other text. As soon as a length has pieces that are nowhere missing, take the one that is first in the dictionary.',
      right: 'Every shared piece is a piece of the first text, so it is among those that are tried. The lengths go down, so the first length with a hit is the greatest. All pieces of this length are looked at before one is chosen.',
      use: 'For a few short texts. It is written in some lines with the search that every language has.',
      views: { texts: { type: 'grid', label: 'the texts' } },
      *steps({ texts }) {
        const [first, ...others] = texts, all = (found) => (found.length > 1 ? `${found.slice(0, -1).map(quote).join(', ')} and ${quote(found.at(-1))}` : quote(found[0]))
        yield { at: 'begin', say: `Wanted is the longest piece that no text is missing. It has to stand in the first text, ${quote(first)}, so try the pieces of that one.`, vars: {}, texts: written(texts) }
        for (let size = first.length; size > 0; size--) {
          const found = []
          for (let i = 0; i + size <= first.length; i++) {
            const piece = first.slice(i, i + size), gap = others.findIndex((x) => !x.includes(piece)), good = gap < 0
            if (good && !found.includes(piece)) found.push(piece)
            const marked = texts.slice(0, good ? texts.length : gap + 1).flatMap((x, t) => cells(t, t ? x.indexOf(piece) : i, size))
            yield { at: good ? ['cut', 'take'] : 'cut', say: good ? `${quote(piece)}: found in all the others. ${size === first.length ? 'It is the whole first text.' : `Length ${size} works, so nothing shorter is needed.`}` : `${quote(piece)}: ${quote(others[gap])} does not have it.${gap && others.length > 1 ? ' The texts before did, but none may be missing it.' : ''}`, vars: { size, piece: quote(piece) }, texts: written(texts, { [good ? 'good' : 'pair']: marked, bad: good ? [] : range(0, texts[gap + 1].length).map((c) => [gap + 1, c]) }) }
          }
          if (found.length) {
            const best = found.reduce(longer)
            yield { at: 'end', say: `All pieces of length ${size} are tried. ${found.length > 1 ? `${all(found)} are in all texts, and ${quote(best)} is first in the dictionary.` : `Only ${quote(best)} is in all texts.`}`, vars: { size }, texts: written(texts, { good: texts.flatMap((x, t) => cells(t, x.indexOf(best), size)) }) }
            return best
          }
        }
        yield { at: 'none', say: 'Not even a single letter of the first text is in all the others. The answer is an empty text.', vars: {}, texts: written(texts) }
        return ''
      },
      code: {
        python: `
def longest_shared(texts):
    first, *others = texts                                #@ begin
    for size in range(len(first), 0, -1):
        best = None
        for i in range(len(first) - size + 1):
            piece = first[i:i + size]                     #@ cut
            if all(piece in text for text in others):     #@ cut
                if best is None or piece < best:          #@ take
                    best = piece                          #@ take
        if best:
            return best                                   #@ end
    return ""                                             #@ none
`,
        js: `
function longestShared(texts) {
  const [first, ...others] = texts;                       //@ begin
  for (let size = first.length; size > 0; size--) {
    let best = null;
    for (let i = 0; i + size <= first.length; i++) {
      const piece = first.slice(i, i + size);             //@ cut
      if (others.every((text) => text.includes(piece))) {   //@ cut
        if (best === null || piece < best) best = piece;   //@ take
      }
    }
    if (best !== null) return best;                       //@ end
  }
  return '';                                              //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static String longestShared(String[] texts) {
    String first = texts[0];                              //@ begin
    for (int size = first.length(); size > 0; size--) {
      String best = null;
      for (int i = 0; i + size <= first.length(); i++) {
        String piece = first.substring(i, i + size);      //@ cut
        if (Arrays.stream(texts).allMatch(text -> text.contains(piece))) {   //@ cut
          if (best == null || piece.compareTo(best) < 0) best = piece;   //@ take
        }
      }
      if (best != null) return best;                      //@ end
    }
    return "";                                            //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string longestShared(const vector<string>& texts) {
  string first = texts[0];                                //@ begin
  for (int size = first.size(); size > 0; size--) {
    string best;
    for (int i = 0; i + size <= (int)first.size(); i++) {
      string piece = first.substr(i, size);               //@ cut
      bool inAll = all_of(texts.begin(), texts.end(), [&](const string& text) {
        return text.find(piece) != string::npos;          //@ cut
      });
      if (inAll && (best.empty() || piece < best)) best = piece;   //@ take
    }
    if (!best.empty()) return best;                       //@ end
  }
  return "";                                              //@ none
}
`,
      },
    },
    {
      id: 'how-far-in-each-text',
      name: 'How far can each place be followed in each text',
      time: 'O(L · S)', space: 'O(S)',
      cost: 'L is the number of letters in the first text, S in all texts together. Each letter of the first text meets each letter of the others once, and each meeting takes one step.',
      idea: [
        'Stand at one place of the first text and read on from there. In each other text there is a place where you can follow longest. Note this number for each text. The piece that stands in all of them can only be as long as the smallest of the numbers.',
        'So make a line for each text and take the smallest number of each column. The largest of these smallest numbers is the answer.',
        'How far two places agree follows from the pair one letter further on: one more if the letters are equal, else 0. So go through the first text from the back and keep the numbers of the last letter in `same`.',
      ],
      right: 'If a piece begins at place i of the first text and stands in another text, it can be followed there for its whole length, and shorter pieces from i can too. So up to the smallest number the piece is in every text, and one letter more is missing in at least one. The best piece begins at some place, and all places are compared.',
      use: 'For a few texts with some thousand letters each. For two texts it is the usual table of common pieces.',
      views: { far: { type: 'grid', label: 'how far the first text can be followed' } },
      *steps({ texts }) {
        const [first, ...others] = texts, size = first.length, least = range(0, size).map((i) => size - i), far = others.map(() => Array(size).fill(''))
        const grid = (tone = {}) => ({ rows: [...far, least], top: [...first], left: [...others.map((x) => x.slice(0, 8)), 'least'], tone })
        const last = others.length
        yield { at: 'begin', say: `Wanted is, for each place of ${quote(first)}, how much of the rest stands in all texts. Nothing is ruled out yet, so the last line holds the letters up to the end.`, vars: {}, far: grid() }
        for (const [t, text] of others.entries()) {
          for (let i = size - 1; i >= 0; i--) {
            const rest = first.slice(i), most = Math.max(...range(0, text.length).map((j) => shared(rest, text.slice(j)))), before = least[i]
            far[t][i] = most
            least[i] = Math.min(least[i], most)
            const what = !most ? `no ${first[i]} in ${quote(text)}, so 0.` : most === rest.length ? `${quote(text)} has ${most === 1 ? 'this letter' : 'all of it'}, so ${most}.` : `${quote(text)} has only ${quote(rest.slice(0, most))} of it, so ${most}.`
            yield { at: ['follow', 'least'], say: `${quote(rest)} from place ${i}: ${what} ${least[i] < before ? `The least goes down from ${before} to ${least[i]}.` : `The least stays ${before}.`}`, vars: { i }, far: grid({ now: [[t, i]], [least[i] ? 'pair' : 'bad']: [[last, i]] }) }
          }
        }
        const best = least.map((m, i) => first.slice(i, i + m)).reduce(longer), at = least.findIndex((m, i) => first.slice(i, i + m) === best)
        yield { at: best ? 'best' : 'end', say: best ? `Up to the least number of its column a piece is in every text. The largest of them is ${best.length}: ${quote(best)}, from place ${at}.` : 'Every column has a 0, so each letter is missing in some text. The answer is an empty text.', vars: {}, far: grid({ good: best ? [[last, at]] : [] }) }
        return best
      },
      code: {
        python: `
def longest_shared(texts):
    first, *others = texts
    size = len(first)
    least = [size - i for i in range(size)]               #@ begin
    for text in others:
        same = [0] * (len(text) + 1)
        for i in range(size - 1, -1, -1):
            far = 0
            for j in range(len(text)):
                same[j] = same[j + 1] + 1 if first[i] == text[j] else 0   #@ follow
                far = max(far, same[j])
            least[i] = min(least[i], far)                 #@ least

    best = ""
    for i in range(size):
        piece = first[i:i + least[i]]
        if len(piece) > len(best) or len(piece) == len(best) and piece < best:
            best = piece                                  #@ best
    return best                                           #@ end
`,
        js: `
function longestShared(texts) {
  const [first, ...others] = texts;
  const size = first.length;
  const least = Array.from(first, (_, i) => size - i);    //@ begin
  for (const text of others) {
    const same = new Array(text.length + 1).fill(0);
    for (let i = size - 1; i >= 0; i--) {
      let far = 0;
      for (let j = 0; j < text.length; j++) {
        same[j] = first[i] === text[j] ? same[j + 1] + 1 : 0;   //@ follow
        if (same[j] > far) far = same[j];
      }
      least[i] = Math.min(least[i], far);                 //@ least
    }
  }

  let best = '';
  for (let i = 0; i < size; i++) {
    const piece = first.slice(i, i + least[i]);
    if (piece.length > best.length || (piece.length === best.length && piece < best)) {
      best = piece;                                       //@ best
    }
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static String longestShared(String[] texts) {
    String first = texts[0];
    int size = first.length();
    int[] least = new int[size];
    for (int i = 0; i < size; i++) least[i] = size - i;   //@ begin
    for (int t = 1; t < texts.length; t++) {
      String text = texts[t];
      int[] same = new int[text.length() + 1];
      for (int i = size - 1; i >= 0; i--) {
        int far = 0;
        for (int j = 0; j < text.length(); j++) {
          same[j] = first.charAt(i) == text.charAt(j) ? same[j + 1] + 1 : 0;   //@ follow
          far = Math.max(far, same[j]);
        }
        least[i] = Math.min(least[i], far);               //@ least
      }
    }

    String best = "";
    for (int i = 0; i < size; i++) {
      if (least[i] < best.length()) continue;
      String piece = first.substring(i, i + least[i]);
      if (piece.length() > best.length() || piece.compareTo(best) < 0) {
        best = piece;                                     //@ best
      }
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string longestShared(const vector<string>& texts) {
  const string& first = texts[0];
  int size = first.size();
  vector<int> least(size);
  for (int i = 0; i < size; i++) least[i] = size - i;     //@ begin
  for (size_t t = 1; t < texts.size(); t++) {
    const string& text = texts[t];
    vector<int> same(text.size() + 1, 0);
    for (int i = size - 1; i >= 0; i--) {
      int far = 0;
      for (size_t j = 0; j < text.size(); j++) {
        same[j] = first[i] == text[j] ? same[j + 1] + 1 : 0;   //@ follow
        far = max(far, same[j]);
      }
      least[i] = min(least[i], far);                      //@ least
    }
  }

  string best;
  for (int i = 0; i < size; i++) {
    if (least[i] < (int)best.size()) continue;
    string piece = first.substr(i, least[i]);
    if (piece.size() > best.size() || piece < best) {
      best = piece;                                       //@ best
    }
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'one-dictionary-for-all',
      name: 'One dictionary for the endings of all texts',
      // The time holds k and S, and the hardest input here has two texts only
      growth: false,
      time: 'O(S log² S + k · S)', space: 'O(S)',
      cost: 'S is the number of letters in all texts together, k the number of texts. Sorting all endings comes first. Then each line changes one number for each text.',
      idea: [
        'A shared piece is the beginning of an ending in every text. So sort the endings of all texts into one dictionary and note at each line from which text it comes. All lines that begin with the piece stand in one block, and every text has a line in this block.',
        'Go down the lines. For each text keep in `near` how many letters its last line shares with the current one. The smallest of these numbers says what the current line shares with a line of every text.',
        'A new line changes all numbers in the same way: what an older line shares with it is at most what the line above shares with it. So each number falls to `same` if it was larger. Only the text of the new line itself starts anew, with its full length.',
        'In the code the texts are joined into one, with a sign that is no letter behind each of them. It is smaller than all letters, so an ending that is over comes before those that go on.',
      ],
      right: 'An older line shares with the current one the smallest number met on the way down, and `near` holds just that. A line of the same text further up can only share less, so the last one is enough. For the best piece, look at the last line of its block: by then every text has had a line in the block, so all numbers are at least its length. No line can show more, since its smallest number is a piece that every text has.',
      use: 'For many or long texts. It takes no first text as a yardstick, so it does not matter which one is long.',
      views: { lines: { type: 'grid', label: 'endings of all texts, on the left the text' }, near: { type: 'grid', label: 'letters shared with the last line of each text' } },
      *steps({ texts }) {
        const lines = allEndings(texts), k = texts.length, most = Math.max(...texts.map((x) => x.length)), same = lines.map(({ end }, q) => (q ? shared(end, lines[q - 1].end) : 0))
        const grid = (tone = {}) => ({ rows: lines.map(({ end }, q) => [...end, ...Array(most - end.length).fill(''), same[q]]), top: [...Array(most).fill(''), 'same'], left: lines.map(({ t }) => String(t + 1)), tone })
        const table = (tone = {}) => ({ rows: [near], top: texts.map((_, t) => String(t + 1)), left: ['near'], tone })
        const front = (q, size) => range(0, size).map((c) => [q, c])
        let near = Array(k).fill(0), best = 0, where = 0
        const last = Array(k).fill(-1)
        yield { at: ['join', 'sort'], say: `A shared piece begins an ending in each text. So put all endings into one dictionary, the text’s number on the left. The signs between the texts are left out here.`, vars: {}, lines: grid(), near: table() }
        for (const [q, { t, end }] of lines.entries()) {
          near = near.map((x) => Math.min(x, same[q]))
          near[t] = end.length
          last[t] = q
          const least = Math.min(...near), more = least > best, gap = near.findIndex((x) => !x)
          if (more) { best = least; where = q }
          const head = `${quote(end)} of text ${t + 1}`
          const say = !q ? `${head} is the first line. The other texts have had no line yet, so they stay at 0.`
            : least ? `${head}: the numbers of the others fall to ${same[q]} at most. The least is ${least}, so ${quote(end.slice(0, least))} is in every text. ${more ? 'The longest so far.' : least === best ? 'Not longer than the best.' : `Shorter than ${best}.`}`
              : same[q] ? `${head} shares ${letters(same[q])} with the line above. But ${last[gap] < 0 ? `text ${gap + 1} has had no line yet` : `the last line of text ${gap + 1} shares nothing with this one`}, so 0 for all.`
                : `${head} shares nothing with the line above. So all others fall to 0, and a new block begins.`
          yield { at: more ? ['near', 'keep'] : 'near', say, vars: { k: q + k, best }, lines: grid({ now: [[q, most]], good: least ? range(0, k).flatMap((x) => front(last[x], least)) : [], pair: [...range(0, k).filter((x) => x !== t).flatMap((x) => front(last[x], near[x]).slice(least)), ...front(q, Math.max(0, ...near.filter((_, x) => x !== t))).slice(least)] }), near: table({ now: [[0, t]], [least ? 'good' : 'bad']: near.flatMap((x, c) => (x === least && c !== t ? [[0, c]] : [])) }) }
        }
        const piece = lines[where].end.slice(0, best)
        near = near.map(() => '')
        yield { at: 'end', say: best ? `The largest of all least numbers was ${best}. ${quote(piece)} is the longest piece that every text has.` : 'The least number was always 0, so no letter is in every text. The answer is an empty text.', vars: { best }, lines: grid({ good: best ? lines.flatMap(({ end }, q) => (end.startsWith(piece) ? front(q, best) : [])) : [] }), near: table() }
        return piece
      },
      code: {
        python: `
def sort_endings(codes):
    n, size, rank = len(codes), 1, codes[:]
    while True:
        after = rank[size:] + [0] * size
        keys = [(r * (n + 200) + a) * n + i
                for i, (r, a) in enumerate(zip(rank, after))]
        keys.sort()
        groups, last = 0, -1
        for key in keys:
            groups += key // n != last
            last = key // n
            rank[key % n] = groups
        if groups == n:
            return [key % n for key in keys]
        size *= 2


def common_beginnings(codes, order):
    n, same = len(codes), 0
    line, shared = [0] * n, [0] * n
    for k, i in enumerate(order):
        line[i] = k
    for i in range(n):
        if line[i] > 0:
            j = order[line[i] - 1]
            while max(i, j) + same < n and codes[i + same] == codes[j + same]:
                same += 1
            shared[line[i]] = same
            same = max(0, same - 1)
    return shared


def longest_shared(texts):
    codes, owner, rest = [], [], []
    for t, text in enumerate(texts):
        codes += [ord(letter) for letter in text] + [1]   #@ join
        owner += [t] * (len(text) + 1)
        rest += range(len(text), -1, -1)

    order = sort_endings(codes)                           #@ sort
    same = common_beginnings(codes, order)
    near, best, where = [0] * len(texts), 0, 0
    for k, i in enumerate(order):
        near = [min(x, same[k]) for x in near]            #@ near
        near[owner[i]] = rest[i]                          #@ near
        if min(near) > best:
            best, where = min(near), i                    #@ keep
    return "".join(map(chr, codes[where:where + best]))   #@ end
`,
        js: `
function sortEndings(codes) {
  const n = codes.length, rank = [...codes];
  for (let size = 1; ; size *= 2) {
    const keys = rank.map((r, i) => {
      const after = i + size < n ? rank[i + size] : 0;
      return (r * (n + 200) + after) * n + i;
    });
    keys.sort((a, b) => a - b);
    let groups = 0, last = -1;
    for (const key of keys) {
      const pair = Math.floor(key / n);
      if (pair !== last) groups++;
      last = pair;
      rank[key % n] = groups;
    }
    if (groups === n) return keys.map((key) => key % n);
  }
}

function commonBeginnings(codes, order) {
  const n = codes.length, line = [], shared = new Array(n).fill(0);
  order.forEach((i, k) => { line[i] = k; });
  let same = 0;
  for (let i = 0; i < n; i++) {
    if (line[i] === 0) continue;
    const j = order[line[i] - 1];
    while (Math.max(i, j) + same < n && codes[i + same] === codes[j + same]) same++;
    shared[line[i]] = same;
    same = Math.max(0, same - 1);
  }
  return shared;
}

function longestShared(texts) {
  const joined = [], owner = [], rest = [];
  texts.forEach((text, t) => {
    for (let i = 0; i <= text.length; i++) {
      joined.push(i < text.length ? text.charCodeAt(i) : 1);   //@ join
      owner.push(t);
      rest.push(text.length - i);
    }
  });

  const order = sortEndings(joined);                      //@ sort
  const same = commonBeginnings(joined, order);
  const near = new Array(texts.length).fill(0);
  let best = 0, where = 0;
  order.forEach((i, k) => {
    for (let t = 0; t < near.length; t++) near[t] = Math.min(near[t], same[k]);   //@ near
    near[owner[i]] = rest[i];                             //@ near
    const least = Math.min(...near);
    if (least > best) {
      best = least;                                       //@ keep
      where = i;
    }
  });
  return String.fromCharCode(...joined.slice(where, where + best));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortEndings(int[] codes) {
    int n = codes.length;
    long[] rank = Arrays.stream(codes).asLongStream().toArray(), keys = new long[n];
    for (int size = 1; ; size *= 2) {
      for (int i = 0; i < n; i++) {
        long after = i + size < n ? rank[i + size] : 0;
        keys[i] = (rank[i] * (n + 200) + after) * n + i;
      }
      Arrays.sort(keys);
      long groups = 0, last = -1;
      for (long key : keys) {
        if (key / n != last) groups++;
        last = key / n;
        rank[(int) (key % n)] = groups;
      }
      if (groups == n) break;
    }
    return Arrays.stream(keys).mapToInt(key -> (int) (key % n)).toArray();
  }

  static int[] commonBeginnings(int[] codes, int[] order) {
    int n = codes.length, same = 0;
    int[] line = new int[n], shared = new int[n];
    for (int k = 0; k < n; k++) line[order[k]] = k;
    for (int i = 0; i < n; i++) {
      if (line[i] == 0) continue;
      int j = order[line[i] - 1], most = n - Math.max(i, j);
      while (same < most && codes[i + same] == codes[j + same]) same++;
      shared[line[i]] = same;
      same = Math.max(0, same - 1);
    }
    return shared;
  }

  static String longestShared(String[] texts) {
    int n = String.join("", texts).length() + texts.length, size = 0;
    int[] codes = new int[n], owner = new int[n], rest = new int[n];
    for (int t = 0; t < texts.length; t++) {
      int length = texts[t].length();
      for (int i = 0; i <= length; i++) {
        codes[size] = i < length ? texts[t].charAt(i) : 1;   //@ join
        owner[size] = t;
        rest[size++] = length - i;
      }
    }

    int[] order = sortEndings(codes);                     //@ sort
    int[] same = commonBeginnings(codes, order), near = new int[texts.length];
    int best = 0, where = 0;
    for (int k = 0; k < n; k++) {
      int i = order[k], least = n;
      for (int t = 0; t < near.length; t++) near[t] = Math.min(near[t], same[k]);   //@ near
      near[owner[i]] = rest[i];                           //@ near
      for (int x : near) least = Math.min(least, x);
      if (least > best) {
        best = least;                                     //@ keep
        where = i;
      }
    }
    return new String(codes, where, best);                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const vector<int>& codes) {
  long long n = codes.size();
  vector<long long> rank(codes.begin(), codes.end()), keys(n);
  for (int size = 1; ; size *= 2) {
    for (int i = 0; i < n; i++) {
      long long after = i + size < n ? rank[i + size] : 0;
      keys[i] = (rank[i] * (n + 200) + after) * n + i;
    }
    sort(keys.begin(), keys.end());
    long long groups = 0, last = -1;
    for (long long key : keys) {
      if (key / n != last) groups++;
      last = key / n;
      rank[key % n] = groups;
    }
    if (groups == n) break;
  }
  vector<int> order;
  for (long long key : keys) order.push_back(key % n);
  return order;
}

vector<int> commonBeginnings(const vector<int>& codes, const vector<int>& order) {
  int n = codes.size(), same = 0;
  vector<int> line(n), shared(n, 0);
  for (int k = 0; k < n; k++) line[order[k]] = k;
  for (int i = 0; i < n; i++) {
    if (line[i] == 0) continue;
    int j = order[line[i] - 1];
    while (max(i, j) + same < n && codes[i + same] == codes[j + same]) same++;
    shared[line[i]] = same;
    same = max(0, same - 1);
  }
  return shared;
}

string longestShared(const vector<string>& texts) {
  vector<int> codes, owner, rest;
  for (int t = 0; t < (int)texts.size(); t++) {
    int length = texts[t].size();
    for (int i = 0; i <= length; i++) {
      codes.push_back(i < length ? texts[t][i] : 1);     //@ join
      owner.push_back(t);
      rest.push_back(length - i);
    }
  }

  vector<int> order = sortEndings(codes);                 //@ sort
  vector<int> same = commonBeginnings(codes, order), near(texts.size(), 0);
  int best = 0, where = 0;
  for (size_t k = 0; k < order.size(); k++) {
    int i = order[k];
    for (int& x : near) x = min(x, same[k]);              //@ near
    near[owner[i]] = rest[i];                             //@ near
    int least = *min_element(near.begin(), near.end());
    if (least > best) {
      best = least;                                       //@ keep
      where = i;
    }
  }
  return string(codes.begin() + where, codes.begin() + where + best);   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Shares the first two, then the result with the third',
      js: `
function longestShared(texts) {
  const pair = (a, b) => {
    for (let size = a.length; size > 0; size--) {
      const hits = [];
      for (let i = 0; i + size <= a.length; i++) if (b.includes(a.slice(i, i + size))) hits.push(a.slice(i, i + size));
      if (hits.length) return hits.sort()[0];
    }
    return '';
  };
  return texts.reduce(pair);
}
`,
    },
    {
      name: 'Counts lines that begin alike, not the texts they come from',
      js: `
function longestShared(texts) {
  const ends = texts.flatMap((x) => Array.from(x, (_, i) => x.slice(i))).sort(), k = texts.length;
  let best = '';
  for (let q = 0; q + k <= ends.length; q++) {
    const a = ends[q], b = ends[q + k - 1];
    let same = 0;
    while (same < a.length && a[same] === b[same]) same++;
    if (same > best.length) best = a.slice(0, same);
  }
  return best;
}
`,
    },
    {
      name: 'Lets a piece run on into the next text',
      js: `
function longestShared(texts) {
  const all = texts.join(''), starts = [];
  let at = 0;
  for (const x of texts) { starts.push([at, at + x.length]); at += x.length; }
  for (let size = texts[0].length; size > 0; size--) {
    const hits = [];
    for (let i = 0; i < texts[0].length; i++) {
      const piece = all.slice(i, i + size);
      if (piece.length === size && starts.every(([a, b]) => { const p = all.indexOf(piece, a); return p >= 0 && p < b; })) hits.push(piece);
    }
    if (hits.length) return hits.sort()[0];
  }
  return '';
}
`,
    },
    {
      name: 'Of equally long pieces returns the first one of the first text',
      js: `
function longestShared([first, ...others]) {
  for (let size = first.length; size > 0; size--) {
    for (let i = 0; i + size <= first.length; i++) {
      const piece = first.slice(i, i + size);
      if (others.every((x) => x.includes(piece))) return piece;
    }
  }
  return '';
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from text to text', text: 'The longest piece of the first two texts may be missing in the third, and then its remains say nothing. The first two of “tonus”, “justone” and “bus” share “ton”, but all three share “us”. All texts have to be looked at together.', wrong: 'Shares the first two, then the result with the third', shows: { texts: ['tonus', 'justone', 'bus'] } },
    { title: 'Counting lines and not texts', text: 'With three texts, three neighbouring lines that begin alike are not enough if two of them come from the same text. Every text has to have a line in the block.', wrong: 'Counts lines that begin alike, not the texts they come from', shows: { texts: ['oxox', 'xi'] } },
    { title: 'Joining the texts without a border', text: 'If the texts are just joined, an ending runs on into the next text, and pieces appear that nobody wrote. Put a sign that is no letter behind each text, and let no count be longer than the rest of its own text.', wrong: 'Lets a piece run on into the next text', shows: { texts: ['ab', 'cbc'] } },
    { title: 'Forgetting which one is asked for', text: 'With several pieces of the best length the first in the dictionary is wanted. In the sorted lines that comes by itself: take a new piece only if it is really longer. If the pieces of the first text are tried from left to right, compare them.', wrong: 'Of equally long pieces returns the first one of the first text', shows: { texts: ['poem', 'mope'] } },
    { title: 'Looking only at the line above', text: 'With two texts it is enough to compare neighbours that come from different ones. With three or more the block may hold other lines in between, so each text needs its own number.' },
  ],
  questions: [
    { q: 'Can I halve the length here, as for a piece that occurs twice?', a: 'Yes. If a piece of length 6 is in all texts, one of length 5 is too. For one length put the fingerprints of all windows of each text into a set and keep only those that are in every set. That takes O(S log S) and is short to write, with a tiny risk that two different pieces have the same fingerprint.' },
    { q: 'What if the piece need not be in all texts, only in most of them?', a: 'Then sort the numbers in `near` and take the m-th largest instead of the smallest: so many texts share at least that much with the current line. This is how a common part is found although a few texts are damaged.' },
    { q: 'Why does a sign stand between the joined texts?', a: 'It keeps the order right. Without it “aa” and “aab” would become “aaaab”, and the last a of the first text would be sorted as if it went on with “aab”. That short ending then stands between two longer ones and hides what they share.' },
    { q: 'Is this the same as the longest common subsequence?', a: 'No. A subsequence may leave letters out, and for many texts it is very hard to find. A piece without gaps begins at some place in each text, and that makes the fast way possible.' },
    { q: 'Does the length of the first text matter?', a: 'For the first two ways it does: they go through its places, so put the shortest text first. In the dictionary all texts are equal, only the number of all letters counts.' },
  ],
  related: ['longest-common-piece-of-two-texts', 'longest-piece-that-occurs-twice', 'common-beginnings-of-sorted-endings', 'longest-common-beginning-of-words'],
}
