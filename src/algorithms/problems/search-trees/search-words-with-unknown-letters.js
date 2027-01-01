const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (letters) => [...letters].join(', ').replace(/, (?=[^,]*$)/, ' and ')
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const nth = (i) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][i]
// A text with a point at place i
const blank = (text, i) => `${text.slice(0, i)}.${text.slice(i + 1)}`

export default {
  rank: 283,
  title: 'Search words with unknown letters',
  known: ['trie', 'wildcard search'],
  also: ['add and search words', 'word dictionary with dots', 'crossword solver'],
  level: 'medium',
  sections: ['advanced-strings'],
  tags: ['trie', 'depth-first search', 'hash set', 'recursion', 'string matching'],
  topics: ['tries', 'hash-tables', 'graph-traversal'],
  about: 'In a crossword some letters are still missing. Find out for each gap whether a word of your list would fit into it.',

  task: [
    'You are solving a crossword and have a list of `words`. For each gap you know how long it is and some of its letters. Such a gap is written as a pattern: a point stands for a letter you do not know yet, so `l.me` is a word with four letters whose second one is open.',
    'For each of the `patterns` say whether at least one word fits. A word fits if it is exactly as long as the pattern and has the same letter wherever the pattern has one. A pattern has at most two points. Return a list of true and false in the order of the patterns.',
  ],
  call: {
    name: 'findFits',
    takes: {
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 5000, most: 5 },
      patterns: { type: 'string[]', label: 'Patterns, a point for any letter', least: 1, upTo: 2000, most: 5 },
    },
    gives: 'bool[]',
    valid({ words, patterns }) {
      const odd = words.find((x) => !/^[a-z]{1,10}$/.test(x))
      if (odd !== undefined) return `Word “${odd}” is not allowed. Take 1 to 10 small letters from a to z.`
      const bad = patterns.find((x) => !/^[a-z.]{1,10}$/.test(x))
      if (bad !== undefined) return `Pattern “${bad}” is not allowed. Take 1 to 10 small letters or points.`
      const open = patterns.find((x) => x.split('.').length > 3)
      return open === undefined ? undefined : `Pattern “${open}” has more than two points.`
    },
  },
  examples: [
    { in: { words: ['lamp', 'lime', 'lane', 'ox'], patterns: ['l.me', '.am', 'la.k', '.x'] }, out: [true, false, false, true], why: 'lime fits l.me and ox fits .x. The letters a and m stand in lamp too, but lamp has four letters and .am only three. For la.k there is lamp and lane, and neither ends in k.' },
    { in: { words: ['tea', 'team'], patterns: ['tea.', 'te.', 'tea', 't..m'] }, out: [true, true, true, true], why: 'A pattern without a point asks for the word itself. With t..m two letters are open.' },
    { in: { words: ['go'], patterns: ['g.o', 'g', '..', 'g.'] }, out: [false, false, true, true], why: 'A point always stands for exactly one letter, never for none. So g.o has three letters and go does not fit.' },
  ],
  limits: [
    { is: '1 to 5,000 words' },
    { is: '1 to 2,000 patterns', so: 'Comparing each pattern with each word makes 10 million comparisons, each with up to 10 letters.' },
    { is: '1 to 10 letters each', so: 'All words together have at most 50,000 letters. A tree of letters has no more nodes than that, apart from its root.', met: ({ words, patterns }) => words.some((x) => x.length === 10) && patterns.some((x) => x.length === 10) },
    { is: 'At most 2 points in a pattern', so: 'Even if every letter is tried at both points, there are only 26 · 26 = 676 ways.', met: ({ patterns }) => patterns.some((x) => x.split('.').length === 3) },
  ],
  hints: [
    'Without points a hash set of the words would be enough. How could you prepare the words so that a pattern with one point can be looked up in the same way?',
    'Or store the words letter by letter in a tree, so that words with the same beginning share their path. What do you do there when the pattern has a letter, and what when it has a point?',
    'At a point several ways are open. If one of them turns out wrong further down, that says nothing about the others. How do you get back to them?',
  ],
  asks: {
    views: { words: { type: 'row', label: 'words', index: false }, pattern: { type: 'row', label: 'pattern', index: false } },
    *steps({ words }) {
      const draw = (say, pattern, tone, letters = {}, vars = {}) => ({ say, vars, words: { cells: words, tone }, pattern: { cells: pattern, tone: letters } })
      yield draw('Your list has four words. For each gap of the crossword you want to know whether one of them fits.', '', {})
      yield draw('l.me: a gap with four letters, the second one is open. lime fits, the point stands for its i. So true.', 'l.me', { good: [1] }, { good: [0, 2, 3], now: [1] }, { answer: true })
      yield draw('.am has three letters. lamp has an a and an m in the right places, but it is one letter too long.', '.am', { bad: [0] }, { now: [0] }, { answer: false })
      yield draw('la.k: lamp and lane begin like this, but none of them has a k at the end. One wrong letter is enough: false.', 'la.k', { bad: [0, 2] }, { good: [0, 1], now: [2], bad: [3] }, { answer: false })
      yield draw('.x fits ox. The answer has one entry for each pattern: true, false, false, true.', '.x', { good: [3] }, { now: [0], good: [1] }, { answer: true })
    },
  },
  cases: [
    { name: 'A single letter', in: { words: ['a'], patterns: ['.', 'a', 'b', '..'] } },
    { name: 'Point at the front', in: { words: ['bank', 'tank'], patterns: ['.ank', '.ana', '.an'] } },
    { name: 'Point at the end', in: { words: ['bee', 'been'], patterns: ['be.', 'bee.', 'been.'] } },
    { name: 'Two points side by side', in: { words: ['stone', 'store'], patterns: ['sto..', '..one', 'st..k'] } },
    { name: 'Only the last way fits', in: { words: ['cab', 'cob', 'cub', 'cup'], patterns: ['c.p', 'c.t', '..b'] } },
    { name: 'One way for each point, but not together', in: { words: ['abcd', 'xbcy'], patterns: ['.bcd', 'xbc.', 'x.cd', 'a.c.'] } },
    { name: 'No points at all', in: { words: ['hat', 'hut', 'hats'], patterns: ['hat', 'hot', 'ha', 'hats'] } },
    { name: 'Longer and shorter words', in: { words: ['sun', 'sunny', 'su'], patterns: ['sun.', 's.', 'sunn.', 'su.n.'] } },
    { name: 'No word begins like this', in: { words: ['mouse', 'moose'], patterns: ['h.use', 'mo.se', 'm.use'] } },
    { name: 'A single point', in: { words: ['go'], patterns: ['.'] } },
  ],
  large: [500, 5000],
  random(r, n) {
    const small = n === undefined, letters = small ? 'ab' : 'aeinrst'
    const words = r.list(n ?? r.int(2, 5), () => r.word(small ? r.int(1, 3) : r.int(3, 10), letters))
    const patterns = r.list(small ? r.int(2, 5) : Math.min(n, 2000), () => {
      let x = r.chance(0.5) ? r.pick(words) : r.word(small ? r.int(1, 3) : r.int(3, 10), letters)
      for (let points = r.int(0, 2); points > 0; points--) x = blank(x, r.int(0, x.length - 1))
      return x
    })
    return { words, patterns }
  },
  // All words are different at the front, the patterns have their points there and fail at the end
  worst(n) {
    const word = (i, last) => LETTERS[i % 26] + LETTERS[Math.floor(i / 26) % 26] + LETTERS[Math.floor(i / 676) % 26] + 'mornin' + last
    return { words: range(0, n).map((i) => word(i, 's')), patterns: range(0, Math.min(n, 400)).map((i) => `..${word(i, i % 2 ? 'x' : 's').slice(2)}`) }
  },

  approaches: [
    {
      id: 'compare-with-every-word',
      name: 'Compare each pattern with every word',
      time: 'O(q · n · k)', space: 'O(1)',
      growth: false,
      cost: 'q is the number of patterns, n the number of words, and k the number of letters in the longest one. Most comparisons end early, but each word is at least looked at.',
      idea: [
        'Take each pattern and go through the list of words until one fits.',
        'First compare the lengths. If they are the same, go through both letter by letter. A point agrees with everything, a letter only with itself.',
      ],
      right: 'The comparison is the rule of the task, letter by letter. Since all words are tried until one fits, the answer false is only given when none does.',
      use: 'For a handful of questions, or when a pattern may have any number of points.',
      views: { pattern: { type: 'row', label: 'pattern' }, word: { type: 'row', label: 'word' }, words: { type: 'row', label: 'words', index: false } },
      *steps({ words, patterns }) {
        const out = []
        for (const [n, pattern] of patterns.entries()) {
          const gone = []
          let hit = -1
          for (const [w, word] of words.entries()) {
            const wrong = [...pattern].findIndex((c, i) => c !== '.' && c !== word[i]), long = word.length !== pattern.length
            const intro = w ? '' : `${n ? 'Next pattern' : 'Which word fits? The first pattern is'} ${pattern}${n ? '. ' : ', a point is any letter. '}`
            const draw = (at, say, tone, letters) => ({ at, say, pattern: { cells: pattern, tone: letters }, word: { cells: word, tone: letters.bad && letters.bad[0] >= word.length ? {} : letters }, words: { cells: words, tone: { gone: [...gone], ...tone } } })
            if (long) yield draw('length', `${intro}${word} has ${word.length} letters and not ${pattern.length}, so it cannot fit.`, { bad: [w] }, {})
            else if (wrong >= 0) yield draw('letter', `${intro}${word}: ${wrong ? `the ${nth(wrong)} letter should be ${pattern[wrong]}` : `it should begin with ${pattern[0]}`}, but it is ${word[wrong]}. It does not fit.`, { bad: [w] }, { good: range(0, wrong), bad: [wrong] })
            else {
              hit = w
              yield draw('fits', `${intro}${word} has the right length, and all letters agree. It fits, so the answer for ${pattern} is true.`, { good: [w] }, { good: range(0, pattern.length) })
              break
            }
            gone.push(w)
          }
          if (hit < 0) yield { at: 'none', say: `No word is left. The answer for ${pattern} is false.`, pattern: { cells: pattern }, word: { cells: '' }, words: { cells: words, tone: { gone } } }
          out.push(hit >= 0)
        }
        return out
      },
      code: {
        python: `
def find_fits(words, patterns):
    return [any(fits(word, pattern) for word in words)   #@ none
            for pattern in patterns]


def fits(word, pattern):
    if len(word) != len(pattern):
        return False                                     #@ length
    for letter, wanted in zip(word, pattern):
        if wanted != "." and wanted != letter:
            return False                                 #@ letter
    return True                                          #@ fits
`,
        js: `
function findFits(words, patterns) {
  return patterns.map((pattern) => words.some((word) => fits(word, pattern)));   //@ none
}

function fits(word, pattern) {
  if (word.length !== pattern.length) return false;             //@ length
  for (let i = 0; i < word.length; i++) {
    if (pattern[i] !== '.' && pattern[i] !== word[i]) return false;   //@ letter
  }
  return true;                                                  //@ fits
}
`,
        java: `
class Solution {
  static boolean[] findFits(String[] words, String[] patterns) {
    boolean[] found = new boolean[patterns.length];             //@ none
    for (int p = 0; p < patterns.length; p++) {
      for (int w = 0; w < words.length && !found[p]; w++) {
        found[p] = fits(words[w], patterns[p]);
      }
    }
    return found;
  }

  static boolean fits(String word, String pattern) {
    if (word.length() != pattern.length()) return false;        //@ length
    for (int i = 0; i < word.length(); i++) {
      char wanted = pattern.charAt(i);
      if (wanted != '.' && wanted != word.charAt(i)) return false;   //@ letter
    }
    return true;                                                //@ fits
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool fits(const string& word, const string& pattern) {
  if (word.size() != pattern.size()) return false;              //@ length
  for (size_t i = 0; i < word.size(); i++) {
    if (pattern[i] != '.' && pattern[i] != word[i]) return false;   //@ letter
  }
  return true;                                                  //@ fits
}

vector<bool> findFits(vector<string>& words, vector<string>& patterns) {
  vector<bool> found(patterns.size(), false);                   //@ none
  for (size_t p = 0; p < patterns.size(); p++) {
    for (size_t w = 0; w < words.size() && !found[p]; w++) {
      found[p] = fits(words[w], patterns[p]);
    }
  }
  return found;
}
`,
      },
    },
    {
      id: 'store-every-pattern',
      name: 'Store each word under all its patterns',
      time: 'O(n · k³ + q · k)', space: 'O(n · k³)',
      growth: false,
      cost: 'n words, q patterns, k letters in the longest. A word with 10 letters has 1 + 10 + 45 = 56 patterns with at most two points, each with 10 letters. After that a question is one look, but the set can hold 280,000 texts.',
      idea: [
        'Turn the work round and do it before the questions come. Which patterns does the word lime fit? `lime` itself, then `.ime`, `l.me`, `li.e` and `lim.` with one point, and six more with two points.',
        'Make all of these for each word and put them into one hash set.',
        'A question is then a single look: if the pattern is in the set, some word has put it there.',
      ],
      right: 'A pattern is in the set exactly when it came from a word by putting points in place of at most two letters. That is what it means to fit: the same length, and the same letters wherever there is no point.',
      use: 'When few points are allowed and very many questions come. With any number of points a word with 10 letters would have 1,024 patterns.',
      views: { word: { type: 'row', label: 'word or pattern', index: false }, names: { type: 'set', label: 'patterns stored for this word' } },
      *steps({ words, patterns }) {
        const known = new Map(), out = []
        const draw = (at, say, text, cells, tone = {}, vars = {}) => ({ at, say, vars, word: { cells: text }, names: { cells, tone } })
        for (const [n, word] of words.entries()) {
          const one = range(0, word.length).map((a) => blank(word, a)), two = range(0, word.length).flatMap((a) => range(a + 1, word.length).map((b) => blank(blank(word, a), b)))
          for (const x of [word, ...one, ...two]) if (!known.has(x)) known.set(x, { word, all: [word, ...one, ...two] })
          const all = [word, ...one, ...two]
          if (n < 2) {
            yield draw('store', `${n ? 'The next word is' : 'Which words fit a pattern? Prepare the answers. Which patterns would be asked for the word'} ${word}${n ? '. Again it goes in as it is, then' : '? First the word itself, then'} with a point in place of each single letter.`, word, [word, ...one], { good: [word], now: one })
            yield draw('store', two.length ? `Then with two points, in each way to choose two of the ${word.length} letters. ${word} is stored ${all.length} times now.` : `Two points need two letters, ${word} has only one. It is stored ${all.length} times.`, word, all, { kept: [word, ...one], now: two })
          } else yield draw('store', `${word} goes in under ${all.length} patterns in the same way. The set holds ${known.size} different texts now.`, word, all, { now: all })
        }
        for (const pattern of patterns) {
          const hit = known.get(pattern)
          out.push(!!hit)
          yield draw('look', hit ? `${pattern}: one look into the set. It is there, ${hit.word} has put it in. The answer is true.` : `${pattern}: one look into the set. No word has put it in, so none fits. The answer is false.`, pattern, hit ? hit.all : [], hit ? { good: [pattern] } : {}, { answer: !!hit })
        }
        return out
      },
      code: {
        python: `
def find_fits(words, patterns):
    known = set()
    for word in words:
        known.add(word)                               #@ store
        for a in range(len(word)):
            one = blank(word, a)
            known.add(one)                            #@ store
            for b in range(a + 1, len(word)):
                known.add(blank(one, b))              #@ store
    return [pattern in known for pattern in patterns] #@ look


def blank(text, i):
    return text[:i] + "." + text[i + 1:]
`,
        js: `
function findFits(words, patterns) {
  const known = new Set();
  for (const word of words) {
    known.add(word);                                  //@ store
    for (let a = 0; a < word.length; a++) {
      const one = blank(word, a);
      known.add(one);                                 //@ store
      for (let b = a + 1; b < word.length; b++) {
        known.add(blank(one, b));                     //@ store
      }
    }
  }
  return patterns.map((pattern) => known.has(pattern));   //@ look
}

function blank(text, i) {
  return text.slice(0, i) + '.' + text.slice(i + 1);
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] findFits(String[] words, String[] patterns) {
    Set<String> known = new HashSet<>();
    for (String word : words) {
      known.add(word);                                //@ store
      for (int a = 0; a < word.length(); a++) {
        String one = blank(word, a);
        known.add(one);                               //@ store
        for (int b = a + 1; b < word.length(); b++) {
          known.add(blank(one, b));                   //@ store
        }
      }
    }
    boolean[] found = new boolean[patterns.length];
    for (int p = 0; p < patterns.length; p++) {
      found[p] = known.contains(patterns[p]);         //@ look
    }
    return found;
  }

  static String blank(String text, int i) {
    return text.substring(0, i) + "." + text.substring(i + 1);
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

string blank(string text, size_t i) {
  text[i] = '.';
  return text;
}

vector<bool> findFits(vector<string>& words, vector<string>& patterns) {
  unordered_set<string> known;
  for (const string& word : words) {
    known.insert(word);                               //@ store
    for (size_t a = 0; a < word.size(); a++) {
      string one = blank(word, a);
      known.insert(one);                              //@ store
      for (size_t b = a + 1; b < word.size(); b++) {
        known.insert(blank(one, b));                  //@ store
      }
    }
  }
  vector<bool> found;
  for (const string& pattern : patterns) {
    found.push_back(known.count(pattern) > 0);        //@ look
  }
  return found;
}
`,
      },
    },
    {
      id: 'tree-of-letters-with-branches',
      name: 'A tree of letters, try all ways at a point',
      time: 'O(n · k + q · v)', space: 'O(n · k)',
      growth: false,
      cost: 'Building reads each letter of the n words once. v is the number of nodes that one question visits: at most k without a point, up to 26 times as many for each point, and never more than the tree has.',
      idea: [
        'Store the words in a tree of letters, a trie. Each step down is one letter, words with the same beginning share their path, and a mark shows where a word ends.',
        'Go through the pattern and down the tree at the same time. At a letter there is only one way: to the child with this letter. If it is missing, this path is over.',
        'At a point every child is possible. Try one after the other, each with the rest of the pattern. If one leads to a fit, stop. If it fails, come back to the point and take the next.',
        'When the pattern is over, it depends on the mark: only with a mark does a whole word end here.',
      ],
      right: 'Every path that agrees with the pattern so far is tried, since at a point no child is left out. A path is only given up when no word goes on with the next letter, and then no longer one can help either. So if a word fits, its path is found, and the mark at its end proves that it is a whole word and not only the beginning of one.',
      use: 'When the number of points is open or memory matters. It also works letter by letter while somebody is typing, and it can name the words that fit.',
      views: { tree: { type: 'tree', label: 'words as a tree of letters' }, pattern: { type: 'row', label: 'pattern' } },
      *steps({ words, patterns }) {
        const cells = [''], kids = [[]], ends = new Set(), out = []
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        const draw = (at, say, tone, text = '', i, letters = {}) => ({
          at, say,
          tree: { cells, kids: kids.map((k) => [...k, null, null]), notes: Object.fromEntries([...ends].map((e) => [e, 'end'])), tone: { kept: [...ends], ...tone } },
          pattern: { cells: text, at: i === undefined ? {} : { i }, tone: letters },
        })
        for (const [n, word] of words.entries()) {
          const path = [0]
          let fresh = 0
          for (const letter of word) {
            let next = find(path.at(-1), letter)
            if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); kids[path.at(-1)].push(next); fresh++ }
            path.push(next)
          }
          ends.add(path.at(-1))
          const old = word.length - fresh, had = word.slice(0, old), news = word.slice(old)
          yield draw('add', `${n ? '' : 'Which words fit a pattern? Store them so that all with the same beginning are tried together. '}${word}: ${old ? `${list(had)} ${old === 1 ? 'is' : 'are'} there already${fresh ? `, ${list(news)} ${fresh === 1 ? 'is' : 'are'} new` : ''}` : `${fresh === 1 ? `hang ${word} below the root` : `hang ${list(word)} below each other`}`}. The last letter gets a mark.`, { now: path.slice(1), good: [path.at(-1)] })
        }
        for (const pattern of patterns) {
          const dead = [], lose = (i) => { if (!dead.includes(i)) dead.push(i); kids[i].forEach(lose) }
          let begun = false
          const intro = () => { const x = begun ? '' : `${pattern}: begin at the root. `; begun = true; return x }
          const text = (path) => path.slice(1).map((j) => cells[j]).join('')
          function* go(path, i, from) {
            const node = path.at(-1), way = path.slice(1), good = { good: range(0, i) }
            if (i === pattern.length) {
              const whole = ends.has(node)
              yield draw('end', `${from}The pattern is over. ${whole ? `${cells[node]} has a mark, so ${text(path)} is a whole word: true.` : `${cells[node]} has no mark, so ${text(path)} is only the beginning of a word. This way fails.`}`, { gone: dead, ...(whole ? { now: way, good: [node] } : { now: way, bad: [node] }) }, pattern, undefined, whole ? good : { bad: range(0, i) })
              if (!whole) lose(node)
              return whole
            }
            const c = pattern[i], here = i ? cells[node] : 'the root'
            if (c !== '.') {
              const next = find(node, c)
              if (next === undefined) {
                yield draw('letter', `${from}${intro()}Next comes ${c}, but ${here} has no child ${c}. No word goes on like this, so this way fails.`, { gone: dead, now: way, ...(i ? { bad: [node] } : {}) }, pattern, i, { ...good, bad: [i] })
                if (i) lose(node)
                return false
              }
              if (i + 1 < pattern.length && pattern[i + 1] !== '.' && find(next, pattern[i + 1]) !== undefined) {
                yield draw('letter', `${from}${intro()}Next comes ${c}. A letter leaves only one way: go down to ${c}.`, { gone: dead, now: [...way, next] }, pattern, i, { good: range(0, i + 1) })
                return yield* go([...path, next], i + 1, '')
              }
              return yield* go([...path, next], i + 1, `${from}${intro()}Go down to ${c}. `)
            }
            const all = kids[node]
            for (const [n, next] of all.entries()) {
              const last = n === all.length - 1
              yield draw('point', `${n ? '' : `${from}${intro()}`}${n ? `Back to the point below ${here}, and on to the next way, ${cells[next]}.` : `A point is any letter. ${all.length === 1 ? `Below ${here} there is only ${cells[next]}, try it.` : `Below ${here} there are ${list(all.map((j) => cells[j]))}. Try ${cells[next]} first.`}`}`, { gone: dead, now: [...way, next], ...(last ? {} : { pair: all.slice(n + 1) }) }, pattern, i, { good: range(0, i), now: [i] })
              if (yield* go([...path, next], i + 1, '')) return true
              lose(next)
            }
            if (!all.length) yield draw('none', `${from}${intro()}A point needs one more letter, but nothing hangs below ${here}. This way fails.`, { gone: dead, now: way, bad: [node] }, pattern, i, { ...good, bad: [i] })
            return false
          }
          const found = yield* go([0], 0, '')
          out.push(found)
          if (!found) yield draw('none', `Every way that agrees with ${pattern} was tried, and all have failed. The answer is false.`, { gone: dead }, pattern, undefined, { bad: range(0, pattern.length) })
        }
        return out
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.next = {}
        self.end = False


def find_fits(words, patterns):
    root = Node()
    for word in words:
        node = root
        for letter in word:
            if letter not in node.next:
                node.next[letter] = Node()          #@ add
            node = node.next[letter]
        node.end = True                             #@ add
    return [fits(root, pattern, 0) for pattern in patterns]


def fits(node, pattern, i):
    if i == len(pattern):
        return node.end                             #@ end
    if pattern[i] != ".":
        child = node.next.get(pattern[i])           #@ letter
        return child is not None and fits(child, pattern, i + 1)   #@ letter
    for child in node.next.values():                #@ point
        if fits(child, pattern, i + 1):             #@ point
            return True
    return False                                    #@ none
`,
        js: `
const newNode = () => ({ next: new Map(), end: false });

function findFits(words, patterns) {
  const root = newNode();
  for (const word of words) {
    let node = root;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, newNode());   //@ add
      node = node.next.get(letter);
    }
    node.end = true;                                //@ add
  }
  return patterns.map((pattern) => fits(root, pattern, 0));
}

function fits(node, pattern, i) {
  if (i === pattern.length) return node.end;        //@ end
  if (pattern[i] !== '.') {
    const child = node.next.get(pattern[i]);        //@ letter
    return child !== undefined && fits(child, pattern, i + 1);   //@ letter
  }
  for (const child of node.next.values()) {         //@ point
    if (fits(child, pattern, i + 1)) return true;   //@ point
  }
  return false;                                     //@ none
}
`,
        java: `
class Solution {
  static class Node {
    Node[] next = new Node[26];
    boolean end;
  }

  static boolean[] findFits(String[] words, String[] patterns) {
    Node root = new Node();
    for (String word : words) {
      Node node = root;
      for (char letter : word.toCharArray()) {
        int c = letter - 'a';
        if (node.next[c] == null) node.next[c] = new Node();   //@ add
        node = node.next[c];
      }
      node.end = true;                              //@ add
    }
    boolean[] found = new boolean[patterns.length];
    for (int p = 0; p < patterns.length; p++) found[p] = fits(root, patterns[p], 0);
    return found;
  }

  static boolean fits(Node node, String pattern, int i) {
    if (i == pattern.length()) return node.end;     //@ end
    if (pattern.charAt(i) != '.') {
      Node child = node.next[pattern.charAt(i) - 'a'];     //@ letter
      return child != null && fits(child, pattern, i + 1); //@ letter
    }
    for (Node child : node.next) {                  //@ point
      if (child != null && fits(child, pattern, i + 1)) return true;   //@ point
    }
    return false;                                   //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* next[26] = {};
  bool end = false;
};

bool fits(Node* node, const string& pattern, size_t i) {
  if (i == pattern.size()) return node->end;        //@ end
  if (pattern[i] != '.') {
    Node* child = node->next[pattern[i] - 'a'];     //@ letter
    return child && fits(child, pattern, i + 1);    //@ letter
  }
  for (Node* child : node->next) {                  //@ point
    if (child && fits(child, pattern, i + 1)) return true;   //@ point
  }
  return false;                                     //@ none
}

vector<bool> findFits(vector<string>& words, vector<string>& patterns) {
  Node root;
  for (const string& word : words) {
    Node* node = &root;
    for (char letter : word) {
      Node*& child = node->next[letter - 'a'];
      if (!child) child = new Node();               //@ add
      node = child;
    }
    node->end = true;                               //@ add
  }
  vector<bool> found;
  for (const string& pattern : patterns) found.push_back(fits(&root, pattern, 0));
  return found;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Follows only the first way at a point and never comes back',
      js: `
function findFits(words, patterns) {
  const root = { next: new Map(), end: false };
  for (const word of words) {
    let node = root;
    for (const c of word) {
      if (!node.next.has(c)) node.next.set(c, { next: new Map(), end: false });
      node = node.next.get(c);
    }
    node.end = true;
  }
  return patterns.map((pattern) => {
    let node = root;
    for (const c of pattern) {
      node = c === '.' ? node.next.values().next().value : node.next.get(c);
      if (!node) return false;
    }
    return node.end;
  });
}
`,
    },
    {
      name: 'Is content with a word that only begins like the pattern',
      js: `
function findFits(words, patterns) {
  return patterns.map((pattern) => words.some((word) => word.length >= pattern.length && [...pattern].every((c, i) => c === '.' || c === word[i])));
}
`,
    },
    {
      name: 'Lets a point stand for no letter as well',
      js: `
function findFits(words, patterns) {
  return patterns.map((pattern) => {
    const rule = new RegExp('^' + pattern.replaceAll('.', '[a-z]?') + '$');
    return words.some((word) => rule.test(word));
  });
}
`,
    },
    {
      name: 'Takes the point for a letter like any other',
      js: `
function findFits(words, patterns) {
  const known = new Set(words);
  return patterns.map((pattern) => known.has(pattern));
}
`,
    },
  ],
  mistakes: [
    { title: 'Not coming back to the point', text: 'If the first way fails further down, the others are still open. A loop with a single variable for the node forgets them. Recursion or a pile of open ways remembers them.', wrong: 'Follows only the first way at a point and never comes back', shows: { words: ['ab', 'cd'], patterns: ['.d'] } },
    { title: 'Forgetting to ask for the mark', text: 'When the pattern is over, you stand at a node. That alone proves only that some word begins like this. Only a mark says that a word ends here.', wrong: 'Is content with a word that only begins like the pattern', shows: { words: ['cart'], patterns: ['ca.'] } },
    { title: 'Letting a point stand for nothing', text: 'A point is one empty box of the crossword, and one letter has to go in. In some search languages other signs mean “any number of letters”, but not here.', wrong: 'Lets a point stand for no letter as well', shows: { words: ['go'], patterns: ['go.'] } },
    { title: 'Looking the pattern up in a set of words', text: 'A set finds only exactly the same text. It needs the patterns of each word as well, or the question has to try letters for each point.', wrong: 'Takes the point for a letter like any other', shows: { words: ['go'], patterns: ['g.'] } },
  ],
  questions: [
    { q: 'What happens if a pattern has only points?', a: 'Then every path of this length is visited, until the first mark is met on that level. To answer such a question at once, note which lengths of words there are.' },
    { q: 'How do I get the words that fit, and not only yes or no?', a: 'Do not stop at the first hit. Keep the letters of the path, and write them down at each mark on the last level. In the tree this takes only little more time, because words with the same beginning are found together.' },
    { q: 'Why not turn the pattern into a regular expression?', a: 'That works if the expression has to match the whole word, otherwise `.am` is also found inside lamp. But it is still compared with each word, so it is the first approach with shorter code.' },
    { q: 'What if a star stands for any number of letters?', a: 'Then the lengths need not agree any more. In the tree a star may stay at the node or go down to any child and be asked again. That is a different problem, and it needs care that no node is tried twice for the same place.' },
    { q: 'Would it help to sort the words by length?', a: 'Yes, for the first approach. Keep one list for each length and look only into the right one. With 10 lengths that saves about nine tenths of the comparisons, but the rest still grows with the list.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'suggest-words-while-typing', 'count-words-with-a-given-beginning', 'replace-words-by-their-stem'],
}
