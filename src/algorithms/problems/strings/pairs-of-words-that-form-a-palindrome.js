const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turned = (text) => [...text].reverse().join('')
const same = (text) => text === turned(text)
// the first two letters from outside that differ, as places
const clash = (text) => { const i = range(0, text.length >> 1).find((q) => text[q] !== text[text.length - 1 - q]); return i === undefined ? [] : [i, text.length - 1 - i] }
const listed = (pairs) => (pairs.length === 0 ? 'none' : pairs.length < 5 ? pairs.map((p) => `[${p.join(', ')}]`).join(' ') : `${pairs.length} pairs`)
const code = (i) => [...i.toString(2).padStart(12, '0')].map((x) => 'bc'[x]).join('')

export default {
  rank: 585,
  title: 'Pairs of words that form a palindrome',
  also: ['palindrome pairs', 'concatenated palindromes', 'mirror words'],
  level: 'hard',
  sections: ['hashing', 'advanced-strings'],
  tags: ['string matching', 'hash map'],
  topics: ['hash-tables'],
  about: 'Words stand on cards. Find all pairs of cards that read the same from both sides when they are laid side by side.',

  task: [
    'On each of several cards stands a word, and no word comes twice. Lay two different cards side by side, without a gap. Sometimes the letters then read the same from left to right and from right to left, as in “rot” and “or”: “rotor”.',
    'You get the list `words`. Return all such pairs as [left, right], where both are places in the list. The order of the cards matters, the order of the pairs in your answer does not.',
  ],
  call: {
    name: 'mirrorPairs',
    takes: { words: { type: 'string[]', label: 'Words', least: 1, upTo: 2000, most: 5 } },
    gives: 'int[][]',
    valid: ({ words }) => (words.some((w) => !/^[a-z]{1,100}$/.test(w)) ? 'Words: each needs 1 to 100 small letters from a to z.' : new Set(words).size < words.length ? 'Words: each word may stand on one card only.' : undefined),
  },
  same: 'any order',
  examples: [
    { in: { words: ['rot', 'on', 'or', 'no'] }, out: [[0, 2], [1, 3], [3, 1]], why: '“rotor”, “onno” and “noon”. With “on” and “no” both orders work, with “rot” and “or” only one.' },
    { in: { words: ['dew', 'we', 'pop'] }, out: [[1, 0]], why: '“we” and “dew” give “wedew”. “pop” is a palindrome alone, but there is only one card with it.' },
    { in: { words: ['sun', 'moon'] }, out: [], why: 'Neither “sunmoon” nor “moonsun” reads the same from both sides.' },
  ],
  limits: [
    { is: '1 to 2,000 words', so: 'There are nearly 4 million ordered pairs. Most of them have nothing to do with each other, and you do not want to look at them.' },
    { is: 'Each word has 1 to 100 letters', so: 'Words are short compared with the length of the list. A word has at most 100 places where it can be cut.', met: ({ words }) => [1, 100].every((n) => words.some((w) => w.length === n)) },
    { is: 'All words are different', so: 'A word can be found by its letters, and there is only one card for it.', met: ({ words }) => words.length > 1 },
  ],
  hints: [
    'Take the card with “rot” and forget the others for a moment. Which letters would you have to add behind it so that it reads the same from both sides?',
    'If the partner is shorter, it mirrors one end of the word. What must hold for the letters of the word that are left without a partner?',
    'So each word can say which partners it needs, one for each place where it can be cut. How do you find out quickly whether there is a card with that word?',
  ],
  asks: {
    views: { cards: { type: 'map', label: 'cards' }, both: { type: 'row', label: 'two cards side by side', index: false } },
    *steps({ words }) {
      const draw = (say, both = '', tone = {}, cards = {}) => ({ say, cards: { pairs: words.map((w, i) => [i, w]), tone: cards }, both: { cells: both, tone } })
      yield draw('Four cards, each with a word. Lay two of them side by side.')
      yield draw('“rot” and “or” give “rotor”. It reads the same from both sides, so [0, 2] is a pair.', 'rotor', { good: range(0, 5) }, { now: [0], pair: [2] })
      yield draw('The other way round it is “orrot”. The second letter r and the o across from it differ, so [2, 0] is none.', 'orrot', { good: [2], bad: [0, 1, 3, 4] }, { now: [2], pair: [0] })
      yield draw('“on” and “no” give “onno”, that is a pair.', 'onno', { good: range(0, 4) }, { now: [1], pair: [3] })
      yield draw('“no” and “on” give “noon”. This is a pair of its own.', 'noon', { good: range(0, 4) }, { now: [3], pair: [1] })
      yield draw('Return all pairs: [0, 2], [1, 3] and [3, 1], in any order.', '', {}, { good: [0, 1, 2, 3] })
    },
  },
  cases: [
    { name: 'One card', in: { words: ['noon'] } },
    { name: 'Single letters', in: { words: ['a', 'b', 'c'] } },
    { name: 'All letters equal', in: { words: ['o', 'oo', 'ooo'] } },
    { name: 'Two palindromes that do not fit', in: { words: ['pop', 'did'] } },
    { name: 'The middle is longer than one letter', in: { words: ['tannoon', 'nat', 'ten'] } },
    { name: 'The short word belongs in front', in: { words: ['not', 'xyxton', 'ton'] } },
    { name: 'A word and its mirror image', in: { words: ['stop', 'pots', 'tops'] } },
    { name: 'One word fits with several', in: { words: ['net', 'ten', 't', 'en'] } },
    { name: 'The rest is no palindrome', in: { words: ['paper', 'ap', 'rep'] } },
  ],
  large: [200, 2000],
  random(r, n) {
    const many = n ?? r.int(1, 5), long = n ? 100 : 4, words = new Set()
    for (let tries = 0; words.size < many; tries++) {
      const old = words.size && r.chance(0.5) ? r.pick([...words].slice(-50)) : ''
      const cut = r.int(1, Math.max(1, old.length)), middle = r.chance(0.5) ? '' : r.word(r.int(1, 3), 'ab')
      const next = !old ? r.word(r.int(1, long + (tries >> 5)), 'abc') : r.pick([turned(old.slice(0, cut)), turned(old.slice(cut)), turned(old) + middle + turned(middle), middle + turned(middle) + turned(old)])
      if (next && next.length <= Math.min(100, long + (tries >> 4))) words.add(next)
    }
    return { words: r.shuffle([...words]) }
  },
  worst: (n) => ({ words: range(0, n).map((i) => (i === 0 ? 'a' : `${'a'.repeat(44)}${code(i % 4096)}${'a'.repeat(44 - Math.floor(i / 4096))}`)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Lay every two cards side by side',
      time: 'O(n² · k)', space: 'O(k)', growth: false,
      cost: 'n is the number of cards, k the number of letters on the longest one. There are n · (n - 1) ordered pairs. Each is joined into one text and read from both ends, which takes up to k comparisons.',
      idea: [
        'Take every card as the left one and every other card as the right one. Compare the outer letters, then the next ones further in, until they meet in the middle.',
        'At the first two letters that differ the pair is out.',
      ],
      right: 'Every ordered pair of two different cards is laid once, and it is judged exactly by the rule of the task.',
      use: 'For up to a few hundred cards. It is short, and most pairs fail at the first letters.',
      views: { cards: { type: 'map', label: 'cards' }, both: { type: 'row', label: 'two cards side by side', index: false } },
      *steps({ words }) {
        const pairs = []
        const draw = (at, say, vars, both, tone, cards = {}) => ({ at, say, vars: { ...vars, pairs: listed(pairs) }, cards: { pairs: words.map((w, i) => [i, w]), tone: cards }, both: { cells: both, tone } })
        yield draw('begin', words.length > 1 ? `Lay each of the ${words.length} cards beside each other one, in both orders.` : 'There is only one card, so there is no pair.', {}, '', {})
        for (const [i, left] of words.entries()) for (const [j, right] of words.entries()) {
          if (i === j) continue
          const both = left + right, [a, b] = clash(both)
          if (a === undefined) pairs.push([i, j])
          yield draw(a === undefined ? ['try', 'note'] : 'try', a === undefined ? `“${left}” and “${right}”: “${both}” reads the same from both sides. Note [${i}, ${j}].` : `“${left}” and “${right}”: ${a ? `${a === 1 ? 'the outer letters agree' : `${a} letters from outside agree`}, then ${both[a]} and ${both[b]} differ` : `the outer letters ${both[a]} and ${both[b]} differ`}.`, { i, j }, both, a === undefined ? { good: range(0, both.length) } : { bad: [a, b], good: [...range(0, a), ...range(b + 1, both.length)] }, { now: [i], pair: [j] })
        }
        yield draw('end', `All pairs are tried. ${pairs.length ? `Found: ${listed(pairs)}.` : 'None of them fits.'}`, {}, '', {}, { good: [...new Set(pairs.flat())] })
        return pairs
      },
      code: {
        python: `
def mirror_pairs(words):
    def reads_same(text):
        a, b = 0, len(text) - 1
        while a < b and text[a] == text[b]:
            a += 1
            b -= 1
        return a >= b

    pairs = []                                       #@ begin
    for i, left in enumerate(words):
        for j, right in enumerate(words):
            if i != j and reads_same(left + right):  #@ try
                pairs.append([i, j])                 #@ note
    return pairs                                     #@ end
`,
        js: `
function mirrorPairs(words) {
  const readsSame = (text) => {
    let a = 0, b = text.length - 1;
    while (a < b && text[a] === text[b]) { a++; b--; }
    return a >= b;
  };
  const pairs = [];                                  //@ begin
  for (let i = 0; i < words.length; i++) {
    for (let j = 0; j < words.length; j++) {
      if (i !== j && readsSame(words[i] + words[j])) {   //@ try
        pairs.push([i, j]);                          //@ note
      }
    }
  }
  return pairs;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean readsSame(String text) {
    int a = 0, b = text.length() - 1;
    while (a < b && text.charAt(a) == text.charAt(b)) { a++; b--; }
    return a >= b;
  }

  static int[][] mirrorPairs(String[] words) {
    List<int[]> pairs = new ArrayList<>();           //@ begin
    for (int i = 0; i < words.length; i++) {
      for (int j = 0; j < words.length; j++) {
        if (i != j && readsSame(words[i] + words[j])) {   //@ try
          pairs.add(new int[] {i, j});               //@ note
        }
      }
    }
    return pairs.toArray(new int[0][]);              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool readsSame(const string& text) {
  int a = 0, b = (int)text.size() - 1;
  while (a < b && text[a] == text[b]) { a++; b--; }
  return a >= b;
}

vector<vector<int>> mirrorPairs(const vector<string>& words) {
  int n = words.size();
  vector<vector<int>> pairs;                         //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
      if (i != j && readsSame(words[i] + words[j])) {   //@ try
        pairs.push_back({i, j});                     //@ note
      }
    }
  }
  return pairs;                                      //@ end
}
`,
      },
    },
    {
      id: 'ask-for-the-missing-piece',
      name: 'Cut each word and ask for the missing piece',
      time: 'O(n · k²)', space: 'O(n · k)', growth: false,
      cost: 'n is the number of cards, k the number of letters on the longest one. A word has at most k cuts. For each cut up to k letters are checked, and up to k are read to look the piece up.',
      idea: [
        'Look at one word at a time and ask which partner it needs. Say a shorter card is to lie behind it. Its letters mirror the front of the word. What is left of the word stands in the middle and must read the same from both sides by itself.',
        'So cut the word at every place into `front` and `back`. If `back` is a palindrome, the missing piece behind the word is `front`, written backwards. If `front` is one, the missing piece before the word is `back`, written backwards.',
        'Whether there is such a card, a map tells in one look. Store each word written backwards. Then `front` or `back` can be looked up as it is.',
      ],
      right: [
        'Take a pair that fits. If the left card is the longer one, the right card mirrors its front, and the rest in the middle is a palindrome. This is found when the left word is cut there. If the right card is longer, it is found in the same way from the other side.',
        'Two words of equal length would be found from both sides. So the case with an empty rest is asked only once, for the place behind the word. Then every pair comes exactly once.',
      ],
      use: 'When there are many short words. The question “what is missing, and do I have it?” replaces the walk over all partners.',
      views: { both: { type: 'row', label: 'the word, and the piece that is missing', index: false }, place: { type: 'map', label: 'cards, written backwards' } },
      *steps({ words }) {
        const pairs = [], place = new Map(words.map((w, i) => [turned(w), i]))
        const draw = (at, say, vars, both, tone, key) => ({ at, say, vars: { ...vars, pairs: listed(pairs) }, both: { cells: both, tone }, place: { pairs: [...place], tone: key ?? {} } })
        yield draw('store', 'Write each word backwards into a map, with the place of its card.', {}, '', {}, { now: [...place.keys()] })
        for (const [i, word] of words.entries()) for (let cut = 1; cut <= word.length; cut++) {
          const front = word.slice(0, cut), back = word.slice(cut), m = word.length
          const ask = (piece, at, both, tone, middle, side) => {
            const j = place.get(piece), found = j !== undefined && j !== i
            if (found) pairs.push(side === 'behind' ? [i, j] : [j, i])
            const lead = middle ? `“${middle}” in the middle reads the same from both sides. The word needs “${turned(piece)}” ${side === 'behind' ? 'behind' : 'in front of'} it` : `The whole “${word}” has to come back, so it needs “${turned(piece)}” behind it`
            return draw([at, `ask-${at}`, ...(found ? [side === 'behind' ? 'note' : 'add'] : [])], `${lead}. ${found ? `Card ${j} has it: [${pairs.at(-1).join(', ')}].` : j === i ? 'Only this card itself has it, and it is used already.' : 'No card has it.'}`, { i, front, back: back || 'empty' }, both, { ...tone, [found ? 'now' : 'gone']: side === 'behind' ? range(m, m + piece.length) : range(0, piece.length) }, found ? { good: [piece] } : j === i ? { bad: [piece] } : {})
          }
          if (same(back)) yield ask(front, 'behind', word + turned(front), { pair: range(0, cut), good: range(cut, m) }, back, 'behind')
          else yield draw('behind', `Cut “${word}” into “${front}” and “${back}”. “${back}” would be the middle, but it does not read the same from both sides.`, { i, front, back }, word, { pair: range(0, cut), bad: clash(back).map((q) => q + cut) })
          if (!back) continue
          if (same(front)) yield ask(back, 'before', turned(back) + word, { good: range(m - cut, 2 * m - 2 * cut + cut - (m - cut)), pair: range(m, 2 * m - cut) }, front, 'front')
          else yield draw('before', `Now a card in front of it: “${front}” would be the middle, but it does not read the same from both sides.`, { i, front, back }, word, { pair: range(cut, m), bad: clash(front) })
        }
        yield draw('end', `Each word was cut everywhere. ${pairs.length ? `Found: ${listed(pairs)}.` : 'No pair fits.'}`, {}, '', {})
        return pairs
      },
      code: {
        python: `
def mirror_pairs(words):
    place = {word[::-1]: i for i, word in enumerate(words)}   #@ store
    pairs = []
    for i, word in enumerate(words):
        for cut in range(1, len(word) + 1):
            front, back = word[:cut], word[cut:]
            if back == back[::-1]:                   #@ behind
                j = place.get(front, i)              #@ ask-behind
                if j != i:
                    pairs.append([i, j])             #@ note
            if back and front == front[::-1]:        #@ before
                j = place.get(back, i)               #@ ask-before
                if j != i:
                    pairs.append([j, i])             #@ add
    return pairs                                     #@ end
`,
        js: `
function mirrorPairs(words) {
  const readsSame = (text) => {
    let a = 0, b = text.length - 1;
    while (a < b && text[a] === text[b]) { a++; b--; }
    return a >= b;
  };
  const place = new Map(words.map((word, i) => [[...word].reverse().join(''), i]));   //@ store
  const pairs = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    for (let cut = 1; cut <= word.length; cut++) {
      const front = word.slice(0, cut), back = word.slice(cut);
      if (readsSame(back)) {                         //@ behind
        const j = place.get(front) ?? i;             //@ ask-behind
        if (j !== i) pairs.push([i, j]);             //@ note
      }
      if (back && readsSame(front)) {                //@ before
        const j = place.get(back) ?? i;              //@ ask-before
        if (j !== i) pairs.push([j, i]);             //@ add
      }
    }
  }
  return pairs;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean readsSame(String text) {
    int a = 0, b = text.length() - 1;
    while (a < b && text.charAt(a) == text.charAt(b)) { a++; b--; }
    return a >= b;
  }

  static int[][] mirrorPairs(String[] words) {
    Map<String, Integer> place = new HashMap<>();
    for (int i = 0; i < words.length; i++) {
      place.put(new StringBuilder(words[i]).reverse().toString(), i);   //@ store
    }
    List<int[]> pairs = new ArrayList<>();
    for (int i = 0; i < words.length; i++) {
      String word = words[i];
      for (int cut = 1; cut <= word.length(); cut++) {
        String front = word.substring(0, cut), back = word.substring(cut);
        if (readsSame(back)) {                       //@ behind
          int j = place.getOrDefault(front, i);      //@ ask-behind
          if (j != i) pairs.add(new int[] {i, j});   //@ note
        }
        if (!back.isEmpty() && readsSame(front)) {   //@ before
          int j = place.getOrDefault(back, i);       //@ ask-before
          if (j != i) pairs.add(new int[] {j, i});   //@ add
        }
      }
    }
    return pairs.toArray(new int[0][]);              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

bool readsSame(const string& text) {
  int a = 0, b = (int)text.size() - 1;
  while (a < b && text[a] == text[b]) { a++; b--; }
  return a >= b;
}

vector<vector<int>> mirrorPairs(const vector<string>& words) {
  unordered_map<string, int> place;
  for (int i = 0; i < (int)words.size(); i++) {
    place[string(words[i].rbegin(), words[i].rend())] = i;   //@ store
  }
  vector<vector<int>> pairs;
  for (int i = 0; i < (int)words.size(); i++) {
    const string& word = words[i];
    for (int cut = 1; cut <= (int)word.size(); cut++) {
      string front = word.substr(0, cut), back = word.substr(cut);
      if (readsSame(back)) {                         //@ behind
        auto hit = place.find(front);                //@ ask-behind
        if (hit != place.end() && hit->second != i) {
          pairs.push_back({i, hit->second});         //@ note
        }
      }
      if (!back.empty() && readsSame(front)) {       //@ before
        auto hit = place.find(back);                 //@ ask-before
        if (hit != place.end() && hit->second != i) {
          pairs.push_back({hit->second, i});         //@ add
        }
      }
    }
  }
  return pairs;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only for the word written backwards',
      js: `
function mirrorPairs(words) {
  const place = new Map(words.map((word, i) => [[...word].reverse().join(''), i])), pairs = [];
  words.forEach((word, i) => {
    const j = place.get(word);
    if (j !== undefined && j !== i) pairs.push([i, j]);
  });
  return pairs;
}
`,
    },
    {
      name: 'Lays a card beside itself',
      js: `
function mirrorPairs(words) {
  const pairs = [];
  words.forEach((left, i) => words.forEach((right, j) => {
    const both = left + right;
    if (both === [...both].reverse().join('')) pairs.push([i, j]);
  }));
  return pairs;
}
`,
    },
    {
      name: 'Adds the missing piece only behind the word',
      js: `
function mirrorPairs(words) {
  const same = (text) => text === [...text].reverse().join('');
  const place = new Map(words.map((word, i) => [[...word].reverse().join(''), i])), pairs = [];
  words.forEach((word, i) => {
    for (let cut = 1; cut <= word.length; cut++) {
      const j = place.get(word.slice(0, cut));
      if (j !== undefined && j !== i && same(word.slice(cut))) pairs.push([i, j]);
    }
  });
  return pairs;
}
`,
    },
    {
      name: 'Finds words of equal length twice',
      js: `
function mirrorPairs(words) {
  const same = (text) => text === [...text].reverse().join('');
  const place = new Map(words.map((word, i) => [[...word].reverse().join(''), i])), pairs = [];
  words.forEach((word, i) => {
    for (let cut = 0; cut <= word.length; cut++) {
      const front = word.slice(0, cut), back = word.slice(cut);
      const a = place.get(front), b = place.get(back);
      if (a !== undefined && a !== i && same(back)) pairs.push([i, a]);
      if (b !== undefined && b !== i && same(front)) pairs.push([b, i]);
    }
  });
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Expecting a partner of the same length', text: 'The mirror image of a word is one partner, but not the only one. “rot” needs just “or”, because the t stands in the middle and is its own mirror image.', wrong: 'Looks only for the word written backwards', shows: { words: ['rot', 'or'] } },
    { title: 'Pairing a palindrome with itself', text: '“pop” written backwards is “pop”, so the map finds the card that you hold in your hand. Check that the two places differ.', wrong: 'Lays a card beside itself', shows: { words: ['pop'] } },
    { title: 'Asking on one side only', text: 'If the longer word lies on the right, the short one belongs in front of it. This is a second question, with the front of the word as the middle.', wrong: 'Adds the missing piece only behind the word', shows: { words: ['we', 'dew'] } },
    { title: 'Asking twice for the mirror image', text: 'When nothing is left for the middle, both questions find the same pairs. Ask this case for one side only.', wrong: 'Finds words of equal length twice', shows: { words: ['no', 'on'] } },
  ],
  questions: [
    { q: 'Why store the words backwards and not as they are?', a: 'It saves turning pieces round. The missing piece is `front` written backwards. A card has it if the card, written backwards, is `front`. So `front` can be looked up without touching it.' },
    { q: 'What if a word may be empty?', a: 'An empty card fits beside every palindrome, on both sides. The cut at 0 would have to be allowed for it, and then the two sides need care again so that no pair comes twice.' },
    { q: 'What if a word may stand on several cards?', a: 'Then the map holds a list of places for each word, and every place in the list gives a pair. A palindrome that stands on two cards fits with its twin, in both orders.' },
    { q: 'Can this be done without copying pieces?', a: 'Put the words, written backwards, into a tree of letters. While you walk down with a word, you meet all shorter partners on the way. The palindromes at the end of each word can be found with a table before.' },
    { q: 'Is it still quicker for a few long words?', a: 'No. With 10 words of 10,000 letters there are only 90 pairs, and reading them all is far less work than cutting each word at 10,000 places. The second way needs many short words.' },
  ],
  related: ['is-a-sentence-a-palindrome', 'shortest-palindrome-by-adding-in-front', 'pair-with-given-sum'],
}
