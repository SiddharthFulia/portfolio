const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const numberOf = (letter) => letter.charCodeAt(0) - 97
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0]}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

// The words as one tree. size says how long the word is that ends at a node, 0 for none.
function treeOf(words) {
  const kids = [[]], letter = ['•'], piece = [''], size = [0], next = [new Array(26).fill(0)]
  for (const word of words) {
    let node = 0
    for (const c of word) {
      const place = numberOf(c)
      if (!next[node][place]) { next[node][place] = kids.length; kids[node].push(kids.length); kids.push([]); letter.push(c); piece.push(kids.length < 200 ? piece[node] + c : ''); size.push(0); next.push(new Array(26).fill(0)) }
      node = next[node][place]
    }
    size[node] = word.length
  }
  return { kids, letter, piece, size, next }
}
// The same tree with an arrow for every letter, and for each node the longest ending that is a node too.
function machineOf(words) {
  const tree = treeOf(words), { next, kids } = tree, link = new Array(kids.length).fill(0), queue = [0]
  for (const node of queue) {
    for (let c = 0; c < 26; c++) {
      const kid = next[node][c], via = node ? next[link[node]][c] : 0
      if (kid) { link[kid] = via; queue.push(kid) } else next[node][c] = via
    }
  }
  const inside = [false]
  for (const node of queue) if (node) inside[node] = tree.size[node] > 0 || inside[link[node]]
  return { ...tree, link, nested: queue.some((v) => v && ((tree.size[v] && kids[v].length) || inside[link[v]])) }
}
const backwards = (words) => words.map((word) => [...word].reverse().join(''))
// The nodes on the way from the root to this one, without the root.
function wayTo(kids, node) {
  const parent = []
  kids.forEach((list, v) => list.forEach((k) => { parent[k] = v }))
  const way = []
  for (let v = node; v; v = parent[v]) way.push(v)
  return way
}
// Words of 3 to 7 letters, typed into each other. y and z stand only at their ends, so none lies inside another.
function wordsInWords(r, n) {
  const words = new Set(), open = [], text = []
  while (words.size < Math.min(12000, 1 + (n >> 4))) words.add(`y${r.word(r.int(1, 5), 'abcdefgh')}z`)
  const all = [...words]
  while (text.length < n) {
    if (r.chance(0.002)) text.push(r.word(1, 'abc'))
    else if (!open.length || (open.length < 1000 && r.chance(0.17))) open.push({ word: r.pick(all), at: 0 })
    else {
      const top = open.at(-1)
      text.push(top.word[top.at++])
      if (top.at === top.word.length) open.pop()
    }
  }
  return { text: text.join(''), words: all }
}
const row = (paper, tone = {}) => ({ cells: paper.length ? [...paper] : [''], tone })

export default {
  rank: 6015,
  title: 'Cross out forbidden words until none is left',
  known: ['Aho-Corasick', 'trie'],
  also: ['remove all occurrences of words from a text', 'censor a text with a list of words', 'delete patterns repeatedly with a stack'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'strings'],
  parts: { 'advanced-strings': 'string-automata', 'stacks-and-queues': 'collisions-and-removals', strings: 'pattern-search' },
  tags: ['trie', 'string matching', 'stack', 'simulation'],
  topics: ['tries', 'kmp', 'stacks'],
  about: 'A strict typewriter wipes out a forbidden word as soon as it is complete. What stands on the paper in the end?',

  task: [
    'A strict typewriter has a list of forbidden `words`. You type a `text` on it, letter by letter. As soon as the last letters on the paper spell a forbidden word, the typewriter crosses that word out and moves back. The next letter then stands right behind what was there before, and together they may spell a forbidden word again.',
    'No word of the list stands inside another one, so never more than one is complete. Return the letters that are left on the paper when the whole text is typed. Nothing may be left at all.',
  ],
  call: {
    name: 'whatIsLeft',
    takes: {
      text: { type: 'string', label: 'Typed text', least: 1, upTo: 200000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      words: { type: 'string[]', label: 'Forbidden words', least: 1, upTo: 20000, most: 3 },
    },
    gives: 'string',
    valid({ words }) {
      const odd = words.find((word) => !/^[a-z]+$/.test(word))
      if (odd !== undefined) return 'Forbidden words: each one needs one letter or more, only small ones from a to z.'
      if (words.reduce((sum, word) => sum + word.length, 0) > 100000) return 'Forbidden words: all together they may have 100,000 letters.'
      if (new Set(words).size < words.length || machineOf(words).nested) return 'Forbidden words: none may stand inside another one, and none twice in the list.'
    },
  },
  examples: [
    { in: { text: 'steraope', words: ['top', 'era'] }, out: 'se', why: 'After “stera” the word “era” is crossed out and “st” is left. The next two letters make “stop”, so “top” goes as well. Then comes the e.' },
    { in: { text: 'cabbages', words: ['age', 'bag'] }, out: 'cabes', why: 'At the g the word “bag” is complete and goes at once. So “age” never gets its last letter behind “ag”.' },
    { in: { text: 'nonoonon', words: ['noon'] }, out: '', why: 'The first “noon” goes after six letters. What was typed before it, “no”, becomes “noon” with the last two.' },
  ],
  limits: [
    { is: '1 to 200,000 typed letters', so: 'Looking through the whole paper again after each crossed out word takes billions of steps.' },
    { is: '1 to 20,000 forbidden words', so: 'They cannot all be compared with the end of the paper after every letter.' },
    { is: '100,000 letters in all forbidden words together', so: 'One word alone may be that long.', met: ({ words }) => words.reduce((sum, word) => sum + word.length, 0) === 100000 },
  ],
  hints: [
    'Only the end of the paper changes: letters come and go there. Which structure is made for that?',
    'After each letter you need to know how much of a forbidden word stands at the end of the paper. Store all words in one tree of letters. Can one node of this tree hold that knowledge, and lead to the next one without looking back?',
    'After a word is crossed out, the paper looks as it did some letters ago, and so you know which node belonged to it then. Where do you keep that?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'typed text' }, paper: { type: 'row', label: 'on the paper', index: false }, words: { type: 'row', label: 'forbidden words', index: false } },
    *steps({ text, words }) {
      const draw = (say, done, paper, tone = {}, list = {}) => ({ say, text: { cells: text, tone: { gone: range(0, done) } }, paper: row(paper, tone), words: { cells: words, tone: list } })
      yield draw('Two words are forbidden, “top” and “era”. The text is typed from the left.', 0, '')
      yield draw('With the fifth letter “era” is complete. It is crossed out at once.', 5, 'stera', { bad: [2, 3, 4] }, { bad: [1] })
      yield draw('The next letters stand behind “st”. And now “top” is complete, which the typed text never had in one piece.', 7, 'stop', { bad: [1, 2, 3] }, { bad: [0] })
      yield draw('The e is the last letter. “se” is left, and that is asked for.', 8, 'se', { good: [0, 1] })
    },
  },
  hidden: [
    { name: 'Nothing is left', in: { text: 'a', words: ['a'] }, breaks: 'Code that reads the last letter of the paper after it has become empty.' },
    { name: 'The same letters in another order', in: { text: 'melon', words: ['lemon'] }, breaks: 'Comparing only which letters stand at the end. “melon” has those of “lemon”, but it is another word.' },
    { name: 'A gap that closes', in: { text: 'rarainin', words: ['rain'] }, breaks: 'Going through the typed text only once. The “ra” in front and the “in” at the end meet when the first word is gone.', catches: ['Goes through the typed text only once'] },
    { name: 'One word ends as another begins', in: { text: 'xtop', words: ['xt', 'top'] }, breaks: 'Keeping the knowledge about a crossed out word. The t of “xt” is gone, so “op” is not the rest of “top”.', catches: ['Goes on from the end of the crossed out word'] },
    { name: 'Two words share a letter', in: { text: 'dabcd', words: ['bc', 'ab'] }, breaks: 'Taking the words in the order of the list. “ab” is complete first, and then there is no “bc” any more.', catches: ['Takes the words in the order of the list'] },
    { name: 'The gap closes before the next word', in: { text: 'aabbc', words: ['ab', 'bc'] }, breaks: 'Crossing out in rounds. The second b is used up by the a in front before the c arrives.', catches: ['Crosses out in rounds'] },
    { name: 'One letter too many in front', in: { text: 'aaab', words: ['aab'] }, breaks: 'Going back to the root when a letter does not fit. The last two of the three a are still a beginning of “aab”.', catches: ['Goes back to the root when a letter does not fit'] },
    { name: 'Three words with one beginning', in: { text: 'ccacartab', words: ['cat', 'car', 'cab'] }, breaks: 'Going on from the wrong card after a word is gone. Three words share “ca”, and each one that goes lets the next one close.', catches: ['Goes through the typed text only once'] },
    { name: 'A short word inside a long one', in: { text: 'pappinple', words: ['apple', 'pin'] }, breaks: 'Looking for words of one length only. First “pin” goes, then “apple” closes around the gap.', catches: ['Takes the length of the first word for all'] },
    { name: 'A long word around a short one', in: { text: 'speatoons', words: ['eat', 'spoon'] }, breaks: 'Taking the length of the shortest word for all. “eat” goes, and then the five letters of “spoon” stand side by side.', catches: ['Takes the length of the first word for all'] },
    { name: 'Largest size, 20,000 words', size: 200000, make: 'random', breaks: 'Comparing every word with the end of the paper: 20,000 comparisons after each of 200,000 letters.', catches: ['every-word', 'Goes through the typed text only once'] },
    { name: 'Largest size, words inside words', size: 200000, make: wordsInWords, breaks: 'Looking for words of one length only, or only once. 12,000 words with 3 to 7 letters are typed into each other here.', catches: ['every-word', 'Goes through the typed text only once', 'Takes the length of the first word for all'] },
    { name: 'Largest size, one letter all through', size: 200000, make: (r, n) => ({ text: 'a'.repeat(n), words: ['b', 'c'].map((x) => x + 'a'.repeat(Math.max(1, (n >> 2) - 1))) }), want: ({ text }) => text, breaks: 'Reading the end of the paper again after every letter. It looks like the end of both words, up to their first letter.', catches: ['every-word', 'tree-read-backwards'] },
    { name: 'Largest size, one word of half the text', size: 200000, make: (r, n) => ({ text: `${'a'.repeat(n - 1)}b`, words: [`${'a'.repeat((n >> 1) - 1)}b`] }), want: ({ text }) => text.slice(0, text.length / 2), breaks: 'Giving up the whole beginning when one letter does not fit. Behind 199,999 letters a the b still ends the word.', catches: ['Goes back to the root when a letter does not fit'] },
    { name: 'Largest size, the gap closes each time', size: 200000, make: (r, n) => ({ text: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), words: ['ab'] }), want: () => '', breaks: 'Beginning again at the front after each crossed out word. There are 100,000 of them, each one inside the next.', catches: ['Goes through the typed text only once'] },
  ],
  random(r, n = r.int(1, 9)) {
    if (n > 10) { // all words equally long, so that none stands inside another
      const words = new Set(), many = Math.min(20000, n >> 1)
      while (words.size < many) words.add(r.word(5, 'abcdefgh'))
      return { text: r.word(n, 'abcdefgh'), words: [...words] }
    }
    const letters = r.pick(['ab', 'ab', 'abc']), words = []
    for (const word of r.list(r.int(1, 4), () => r.word(r.int(1, 4) + (r.chance(0.7) ? 1 : 0), letters))) if (!words.some((w) => w.includes(word) || word.includes(w)) && words.length < 3) words.push(word)
    return { text: r.word(n, letters), words }
  },
  worst: (n) => ({ text: 'a'.repeat(n), words: [`b${'a'.repeat(Math.max(1, n >> 2))}`] }),

  approaches: [
    {
      id: 'every-word',
      name: 'Compare every word with the end of the paper',
      time: 'O(n · L)', space: 'O(n)',
      growth: false,
      cost: 'L stands for the letters of all words together. After each of the n typed letters all of them may have to be compared: 200,000 times 100,000 is 20 billion.',
      idea: [
        'Keep the paper as a pile of letters. A new letter goes on top, and only the top can spell a new word. What lies deeper was checked before.',
        'So after each letter take one word after the other and compare it with the top of the pile, from its last letter backwards. If all letters agree, take as many off the pile as the word has.',
      ],
      right: 'Before a letter is typed there is no forbidden word on the paper, because it would have been crossed out when its last letter came. So a new one has to end with the new letter, and that is the only place looked at. The pile does exactly what the typewriter does.',
      use: 'For a handful of short words. Then this is quick enough and needs no preparation.',
      views: { text: { type: 'row', label: 'typed text' }, paper: { type: 'row', label: 'on the paper', index: false }, words: { type: 'row', label: 'forbidden words', index: false } },
      *steps({ text, words }) {
        const paper = []
        yield { at: 'begin', say: 'The paper is a pile of letters that lies on its side. New ones come and go at the right end.', vars: {}, text: { cells: text }, paper: row(''), words: { cells: words } }
        for (let i = 0; i < text.length; i++) {
          paper.push(text[i])
          const first = i, ending = () => words.findIndex((word) => paper.join('').endsWith(word))
          let hit = ending()
          // Letters after which nothing happens are shown together.
          while (hit < 0 && i + 1 < text.length) { paper.push(text[i + 1]); hit = ending(); if (hit < 0) i++; else { paper.pop(); hit = -1; break } }
          const now = paper.join(''), top = paper.length - 1, many = i - first + 1
          if (hit < 0) {
            yield { at: ['type', 'compare'], say: `${list([...text.slice(first, i + 1)])} ${many === 1 ? 'comes' : 'come one by one'}. ${many === 1 ? '' : 'After each of them '}${many === 1 ? 'The' : 'the'} end of the paper is compared with ${words.length === 1 ? 'the word' : words.length === 2 ? 'both words' : 'all words'}, and it is no forbidden one.`, vars: { letter: text[i] }, text: { cells: text, at: { letter: i }, tone: { gone: range(0, first), pair: range(first, i + 1) } }, paper: row(paper, { now: range(top + 1 - many, top + 1) }), words: { cells: words, tone: {} } }
          } else {
            const long = words[hit].length
            yield { at: ['type', 'compare'], say: `${text[i]} comes on the paper, and now ${quote(now)} ends in ${quote(words[hit])}.`, vars: { letter: text[i] }, text: { cells: text, at: { letter: i }, tone: { gone: range(0, i) } }, paper: row(paper, { bad: range(top + 1 - long, top + 1) }), words: { cells: words, tone: { bad: [hit] } } }
            paper.length -= long
            yield { at: 'cross', say: `${long === 1 ? 'The top letter goes' : `The top ${long} letters go`}. ${paper.length ? `The paper ends in ${paper.at(-1)} again` : 'The paper is empty'}.`, vars: { letter: text[i] }, paper: row(paper, paper.length ? { now: [paper.length - 1] } : {}), words: { cells: words, tone: {} } }
          }
        }
        yield { at: 'end', say: paper.length ? `All letters are typed. ${quote(paper.join(''))} is left.` : 'All letters are typed, and nothing is left.', vars: {}, text: { cells: text, at: {}, tone: { gone: range(0, text.length) } }, paper: row(paper, { good: range(0, paper.length) }), words: { cells: words, tone: {} } }
        return paper.join('')
      },
      code: {
        python: `
def what_is_left(text, words):
    paper = []                                            #@ begin
    for letter in text:
        paper.append(letter)                              #@ type
        for word in words:                                #@ compare
            start = len(paper) - len(word)                #@ compare
            i = len(word) - 1 if start >= 0 else -2       #@ compare
            while i >= 0 and paper[start + i] == word[i]:  #@ compare
                i -= 1
            if i == -1:                                   #@ compare
                del paper[start:]                         #@ cross
                break                                     #@ cross
    return "".join(paper)                                 #@ end
`,
        js: `
function whatIsLeft(text, words) {
  const paper = [];                                       //@ begin
  for (const letter of text) {
    paper.push(letter);                                   //@ type
    for (const word of words) {                           //@ compare
      const start = paper.length - word.length;           //@ compare
      let i = start >= 0 ? word.length - 1 : -2;          //@ compare
      while (i >= 0 && paper[start + i] === word[i]) i--;  //@ compare
      if (i === -1) {                                     //@ compare
        paper.length = start;                             //@ cross
        break;                                            //@ cross
      }
    }
  }
  return paper.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static String whatIsLeft(String text, String[] words) {
    char[] paper = new char[text.length()];               //@ begin
    int size = 0;                                         //@ begin
    for (char letter : text.toCharArray()) {
      paper[size++] = letter;                             //@ type
      for (String word : words) {                         //@ compare
        int start = size - word.length();                 //@ compare
        int i = start >= 0 ? word.length() - 1 : -2;      //@ compare
        while (i >= 0 && paper[start + i] == word.charAt(i)) i--;  //@ compare
        if (i == -1) {                                    //@ compare
          size = start;                                   //@ cross
          break;                                          //@ cross
        }
      }
    }
    return new String(paper, 0, size);                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string whatIsLeft(const string& text, const vector<string>& words) {
  string paper;                                           //@ begin
  for (char letter : text) {
    paper.push_back(letter);                              //@ type
    for (const string& word : words) {                    //@ compare
      int start = (int)paper.size() - (int)word.size();   //@ compare
      int i = start >= 0 ? (int)word.size() - 1 : -2;     //@ compare
      while (i >= 0 && paper[start + i] == word[i]) i--;  //@ compare
      if (i == -1) {                                      //@ compare
        paper.resize(start);                              //@ cross
        break;                                            //@ cross
      }
    }
  }
  return paper;                                           //@ end
}
`,
      },
    },
    {
      id: 'tree-read-backwards',
      name: 'One tree with all words written backwards',
      time: 'O(n · m + L)', space: 'O(n + 26 · L)',
      growth: false,
      cost: 'L letters go into the tree, and m is the length of the longest word. After each typed letter one walk down the tree takes up to m steps: 50,000 for a word of that length, and that 200,000 times.',
      idea: [
        'The pile is read from its top, from the newest letter back. So write all words backwards into one tree of letters. Words with the same ending then share their first steps.',
        'After each typed letter walk down the tree with the letters from the top of the pile. If you get to the end of a word, it stands on the paper. If the tree has no branch for the next letter, no word is complete.',
      ],
      right: 'A word stands at the end of the paper exactly if its letters, read backwards, lead from the root to its end in the tree. There is only one way down for given letters, so one walk checks all words at once. Since no word stands inside another, the first end that is met is the only one.',
      use: 'When there are many words and all of them are short. The number of words does not matter any more, only the length of the longest.',
      views: { text: { type: 'row', label: 'typed text' }, paper: { type: 'row', label: 'on the paper', index: false }, tree: { type: 'tree', label: 'the words, written backwards' } },
      *steps({ text, words }) {
        const { kids, letter, size, next } = treeOf(backwards(words)), paper = [], ends = range(1, kids.length).filter((v) => size[v])
        const draw = (way, tone = 'pair') => ({ cells: letter, kids, root: 0, tone: way.length ? { [tone]: way } : { pair: [] }, notes: Object.fromEntries(ends.map((v) => [v, 'end'])) })
        yield { at: 'tree', say: `${words.map((word) => `${quote(word)} goes in as ${quote(backwards([word])[0])}`).join(', ')}.`, vars: {}, text: { cells: text }, paper: row(''), tree: draw([]) }
        for (let i = 0; i < text.length; i++) {
          paper.push(text[i])
          const walk = () => { let v = 0, d = 0; while (d < paper.length && next[v][numberOf(paper.at(-1 - d))] && !size[v]) { v = next[v][numberOf(paper.at(-1 - d))]; d++ } return [v, d] }
          const first = i, [node, depth] = walk()
          // Letters in which no word ends are shown together.
          while (!depth && i + 1 < text.length && !next[0][numberOf(text[i + 1])]) paper.push(text[++i])
          const top = paper.length, seen = range(top - depth, top), word = size[node] ? paper.slice(top - depth).join('') : ''
          const many = i - first + 1, why = word ? `That is the end of ${quote(word)}.` : !depth ? `No word ends in ${many === 1 ? 'it' : 'any of them'}, so the walk stops at the root.` : depth === top ? 'There the paper ends.' : `Then the tree has no ${paper.at(-1 - depth)}.`
          yield { at: ['type', ...(depth ? ['walk'] : [])], say: `${list([...text.slice(first, i + 1)])} ${many === 1 ? 'is' : 'are'} typed.${depth ? ` Back from there the tree knows ${paper.slice(top - depth).reverse().join(', ')}.` : ''} ${why}`, vars: { depth }, text: { cells: text, at: { letter: i }, tone: { gone: range(0, first), pair: range(first, i + 1) } }, paper: row(paper, word ? { bad: seen } : depth ? { pair: seen } : { now: range(top - many, top) }), tree: draw(wayTo(kids, node), word ? 'bad' : 'pair') }
          if (word) {
            paper.length -= depth
            yield { at: 'cross', say: `${quote(word)} is crossed out. ${paper.length ? `${quote(paper.join(''))} stays on the paper.` : 'The paper is empty again.'}`, vars: { depth }, paper: row(paper), tree: draw([]) }
          }
        }
        yield { at: 'end', say: paper.length ? `Nothing is left to type, and ${quote(paper.join(''))} stands there.` : 'Nothing is left to type, and the paper is empty.', vars: {}, text: { cells: text, at: {}, tone: { gone: range(0, text.length) } }, paper: row(paper, { good: range(0, paper.length) }), tree: draw([]) }
        return paper.join('')
      },
      code: {
        python: `
def what_is_left(text, words):
    kids, ends = [{}], [False]                            #@ tree
    for word in words:                                    #@ tree
        node = 0                                          #@ tree
        for letter in reversed(word):                     #@ tree
            if letter not in kids[node]:                  #@ tree
                kids[node][letter] = len(kids)
                kids.append({})
                ends.append(False)
            node = kids[node][letter]                     #@ tree
        ends[node] = True                                 #@ tree

    paper = []
    for letter in text:
        paper.append(letter)                              #@ type
        node = depth = 0                                  #@ type
        while depth < len(paper) and paper[-1 - depth] in kids[node]:
            node = kids[node][paper[-1 - depth]]          #@ walk
            depth += 1                                    #@ walk
            if ends[node]:                                #@ walk
                del paper[len(paper) - depth:]            #@ cross
                break                                     #@ cross
    return "".join(paper)                                 #@ end
`,
        js: `
function whatIsLeft(text, words) {
  let total = 1;
  for (const word of words) total += word.length;
  const kids = new Int32Array(26 * total), ends = new Uint8Array(total);  //@ tree
  let nodes = 1;
  for (const word of words) {                             //@ tree
    let node = 0;                                         //@ tree
    for (let i = word.length - 1; i >= 0; i--) {          //@ tree
      const way = 26 * node + word.charCodeAt(i) - 97;
      if (!kids[way]) kids[way] = nodes++;                //@ tree
      node = kids[way];                                   //@ tree
    }
    ends[node] = 1;                                       //@ tree
  }

  const paper = new Uint8Array(text.length);
  let size = 0;
  for (let i = 0; i < text.length; i++) {
    paper[size++] = text.charCodeAt(i) - 97;              //@ type
    let node = 0, depth = 0;                              //@ type
    while (depth < size && kids[26 * node + paper[size - 1 - depth]]) {
      node = kids[26 * node + paper[size - 1 - depth]];   //@ walk
      depth++;                                            //@ walk
      if (ends[node]) {                                   //@ walk
        size -= depth;                                    //@ cross
        break;                                            //@ cross
      }
    }
  }
  const left = Array.from(paper.subarray(0, size), (c) => String.fromCharCode(c + 97));
  return left.join('');                                   //@ end
}
`,
        java: `
class Solution {
  static String whatIsLeft(String text, String[] words) {
    int total = 1, nodes = 1;
    for (String word : words) total += word.length();
    int[] kids = new int[26 * total];                     //@ tree
    boolean[] ends = new boolean[total];                  //@ tree
    for (String word : words) {                           //@ tree
      int node = 0;                                       //@ tree
      for (int i = word.length() - 1; i >= 0; i--) {      //@ tree
        int way = 26 * node + word.charAt(i) - 97;
        if (kids[way] == 0) kids[way] = nodes++;          //@ tree
        node = kids[way];                                 //@ tree
      }
      ends[node] = true;                                  //@ tree
    }

    char[] paper = new char[text.length()];
    int size = 0;
    for (char letter : text.toCharArray()) {
      paper[size++] = letter;                             //@ type
      int node = 0, depth = 0;                            //@ type
      while (depth < size && kids[26 * node + paper[size - 1 - depth] - 97] > 0) {
        node = kids[26 * node + paper[size - 1 - depth] - 97];  //@ walk
        depth++;                                          //@ walk
        if (ends[node]) {                                 //@ walk
          size -= depth;                                  //@ cross
          break;                                          //@ cross
        }
      }
    }
    return new String(paper, 0, size);                    //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

string whatIsLeft(const string& text, const vector<string>& words) {
  vector<array<int, 26>> kids(1, array<int, 26>{});       //@ tree
  vector<char> ends(1, 0);                                //@ tree
  for (const string& word : words) {                      //@ tree
    int node = 0;                                         //@ tree
    for (int i = (int)word.size() - 1; i >= 0; i--) {     //@ tree
      int place = word[i] - 'a';
      if (!kids[node][place]) {                           //@ tree
        kids[node][place] = kids.size();
        kids.push_back(array<int, 26>{});
        ends.push_back(0);
      }
      node = kids[node][place];                           //@ tree
    }
    ends[node] = 1;                                       //@ tree
  }

  string paper;
  for (char letter : text) {
    paper.push_back(letter);                              //@ type
    int node = 0, depth = 0, size = paper.size();         //@ type
    while (depth < size && kids[node][paper[size - 1 - depth] - 'a']) {
      node = kids[node][paper[size - 1 - depth] - 'a'];   //@ walk
      depth++;                                            //@ walk
      if (ends[node]) {                                   //@ walk
        paper.resize(size - depth);                       //@ cross
        break;                                            //@ cross
      }
    }
  }
  return paper;                                           //@ end
}
`,
      },
    },
    {
      id: 'node-behind-every-letter',
      name: 'Keep the node of the tree behind every letter',
      time: 'O(n + 26 · L)', space: 'O(n + 26 · L)',
      growth: false,
      cost: 'The table has 26 arrows for each of up to L + 1 nodes, 2.6 million in all. Then each typed letter takes one look into it, and it is laid on the pile once and taken off at most once.',
      idea: [
        'Write the words forwards into one tree. The end of the paper always belongs to one node: the longest ending that is the beginning of a forbidden word. For every node and every letter a table can say beforehand to which node the next letter leads, so nobody ever looks back.',
        'When a letter does not fit, the table leads to a shorter ending. It falls out of the table itself: what a node does not know, it takes from the node of its own longest ending, which lies higher in the tree and is filled already.',
        'Now the crossing out. The paper is then as it was some letters ago, and so the node has to be the one of that moment. Put the number of the node on the back of every letter card. After the word is lifted off, the top card says where to go on.',
      ],
      right: 'The node depends only on the letters on the paper, not on how they got there. So the number on a card stays right as long as the card lies there, because nothing below it changes. The node stands for the longest ending that can still become a word, so as soon as a word is complete the node is its end. No shorter word is missed either: it would stand inside a longer one, which the list does not allow.',
      use: 'For many or long words and a long text. Without the crossing out the same table finds all words of a list in one walk. With it, the pile turns a walk that cannot go back into one that can.',
      views: { text: { type: 'row', label: 'typed text' }, paper: { type: 'grid', look: 'table', label: 'letter cards and the node on their back' }, tree: { type: 'tree', label: 'the words as a tree, each node with a number' } },
      *steps({ text, words }) {
        const { kids, piece, size, next, link } = machineOf(words), paper = [], states = [0]
        const numbers = range(0, kids.length), ends = numbers.filter((v) => size[v])
        const tree = (tone = {}) => ({ cells: numbers.map((v) => (v ? `${piece[v].at(-1)}${v}` : '0')), kids, root: 0, tone })
        const cards = (tone = {}) => ({ rows: [['', ...paper], [...states]], left: ['card', 'node'], tone })
        const both = (from, to) => range(from, to).flatMap((c) => [[0, c], [1, c]])
        yield { at: 'tree', say: `All words go into one tree, and each node gets a number. At ${ends.join(' and ')} a word ends.`, vars: {}, text: { cells: text }, paper: cards(), tree: tree({ bad: ends }) }
        const odd = numbers.find((v) => link[v])
        yield { at: 'table', say: odd ? `A table says where every letter leads. At node ${odd}, ${quote(piece[odd])}, it also counts as ${quote(piece[link[odd]])} of node ${link[odd]}.` : 'A table says for every node where each letter leads: on, to the start of another word, or to node 0.', vars: {}, tree: tree(odd ? { pair: [odd, link[odd]] } : {}) }
        yield { at: 'begin', say: 'The paper is empty. That is node 0: nothing of a forbidden word stands there.', vars: { state: 0 }, paper: cards({ now: [[1, 0]] }), tree: tree({ now: [0] }) }
        let state = 0
        for (let i = 0; i < text.length; i++) {
          const old = states.at(-1)
          state = next[old][numberOf(text[i])]
          paper.push(text[i])
          states.push(state)
          const top = paper.length, long = size[state]
          const say = long ? `From node ${old}, ${text[i]} leads to ${state}. ${quote(piece[state])} is complete.`
            : state ? `From node ${old}, ${text[i]} leads to ${state}: the paper ends like the beginning ${quote(piece[state])}.`
            : `From node ${old}, ${text[i]} leads to 0. No word goes on or begins like that.`
          yield { at: 'type', say, vars: { state }, text: { cells: text, at: { letter: i }, tone: { gone: range(0, i) } }, paper: cards(long ? { bad: both(top - long + 1, top + 1) } : { now: both(top, top + 1) }), tree: tree(long ? { bad: [state] } : { now: [state] }) }
          if (long) {
            paper.length -= long
            states.length -= long
            yield { at: 'cross', say: `${long === 1 ? 'Its card is' : `Its ${long} cards are`} lifted off. ${paper.length ? `On the top card is node ${states.at(-1)}, as before ${quote(piece[state])} came` : 'The pile is empty, so it is node 0 again'}.`, vars: { state }, paper: cards({ good: both(paper.length, paper.length + 1) }), tree: tree({ good: [states.at(-1)] }) }
          }
        }
        yield { at: 'end', say: paper.length ? `The cards that are left say ${quote(paper.join(''))}.` : 'No card is left.', vars: {}, text: { cells: text, at: {}, tone: { gone: range(0, text.length) } }, paper: cards({ good: range(1, paper.length + 1).map((c) => [0, c]) }), tree: tree() }
        return paper.join('')
      },
      code: {
        python: `
def what_is_left(text, words):
    kids, size = [{}], [0]                                #@ tree
    for word in words:                                    #@ tree
        node = 0                                          #@ tree
        for letter in word:                               #@ tree
            if letter not in kids[node]:                  #@ tree
                kids[node][letter] = len(kids)
                kids.append({})
                size.append(0)
            node = kids[node][letter]                     #@ tree
        size[node] = len(word)                            #@ tree

    link, table, queue = [0] * len(kids), [None] * len(kids), [0]  #@ table
    for node in queue:                                    #@ table
        row = table[link[node]][:] if node else [0] * 26  #@ table
        for letter, kid in kids[node].items():            #@ table
            link[kid] = row[ord(letter) - 97]
            row[ord(letter) - 97] = kid
            queue.append(kid)
        table[node] = row                                 #@ table

    paper, states = [], [0]                               #@ begin
    for letter in text:
        state = table[states[-1]][ord(letter) - 97]       #@ type
        paper.append(letter)                              #@ type
        states.append(state)                              #@ type
        if size[state]:                                   #@ type
            del paper[-size[state]:]                      #@ cross
            del states[-size[state]:]                     #@ cross
    return "".join(paper)                                 #@ end
`,
        js: `
function whatIsLeft(text, words) {
  let total = 1, nodes = 1;
  for (const word of words) total += word.length;
  const table = new Int32Array(26 * total), size = new Int32Array(total);  //@ tree
  for (const word of words) {                             //@ tree
    let node = 0;                                         //@ tree
    for (let i = 0; i < word.length; i++) {               //@ tree
      const way = 26 * node + word.charCodeAt(i) - 97;
      if (!table[way]) table[way] = nodes++;              //@ tree
      node = table[way];                                  //@ tree
    }
    size[node] = word.length;                             //@ tree
  }

  const link = new Int32Array(nodes), queue = [0];        //@ table
  for (let i = 0; i < queue.length; i++) {                //@ table
    const node = queue[i];
    for (let c = 0; c < 26; c++) {                        //@ table
      const kid = table[26 * node + c], via = node ? table[26 * link[node] + c] : 0;
      if (kid) {
        link[kid] = via;
        queue.push(kid);
      } else {
        table[26 * node + c] = via;
      }
    }
  }

  const paper = [], states = [0];                         //@ begin
  for (let i = 0; i < text.length; i++) {
    const last = states[states.length - 1];
    const state = table[26 * last + text.charCodeAt(i) - 97];  //@ type
    paper.push(text[i]);                                  //@ type
    states.push(state);                                   //@ type
    if (size[state]) {                                    //@ type
      paper.length -= size[state];                        //@ cross
      states.length -= size[state];                       //@ cross
    }
  }
  return paper.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static String whatIsLeft(String text, String[] words) {
    int total = 1, nodes = 1;
    for (String word : words) total += word.length();
    int[] table = new int[26 * total], size = new int[total];  //@ tree
    for (String word : words) {                           //@ tree
      int node = 0;                                       //@ tree
      for (char letter : word.toCharArray()) {            //@ tree
        int way = 26 * node + letter - 97;
        if (table[way] == 0) table[way] = nodes++;        //@ tree
        node = table[way];                                //@ tree
      }
      size[node] = word.length();                         //@ tree
    }

    int[] link = new int[nodes], queue = new int[nodes];  //@ table
    for (int i = 0, known = 1; i < known; i++) {          //@ table
      int node = queue[i];
      for (int c = 0; c < 26; c++) {                      //@ table
        int kid = table[26 * node + c], via = node > 0 ? table[26 * link[node] + c] : 0;
        if (kid > 0) {
          link[kid] = via;
          queue[known++] = kid;
        } else {
          table[26 * node + c] = via;
        }
      }
    }

    char[] paper = new char[text.length()];               //@ begin
    int[] states = new int[text.length() + 1];            //@ begin
    int top = 0;                                          //@ begin
    for (char letter : text.toCharArray()) {
      int state = table[26 * states[top] + letter - 97];  //@ type
      paper[top++] = letter;                              //@ type
      states[top] = state;                                //@ type
      if (size[state] > 0) top -= size[state];            //@ type cross
    }
    return new String(paper, 0, top);                     //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

string whatIsLeft(const string& text, const vector<string>& words) {
  vector<array<int, 26>> table(1, array<int, 26>{});      //@ tree
  vector<int> size(1, 0);                                 //@ tree
  for (const string& word : words) {                      //@ tree
    int node = 0;                                         //@ tree
    for (char letter : word) {                            //@ tree
      if (!table[node][letter - 'a']) {                   //@ tree
        table[node][letter - 'a'] = table.size();
        table.push_back(array<int, 26>{});
        size.push_back(0);
      }
      node = table[node][letter - 'a'];                   //@ tree
    }
    size[node] = word.size();                             //@ tree
  }

  vector<int> link(table.size(), 0), queue(1, 0);         //@ table
  for (size_t i = 0; i < queue.size(); i++) {             //@ table
    int node = queue[i];
    for (int c = 0; c < 26; c++) {                        //@ table
      int kid = table[node][c], via = node ? table[link[node]][c] : 0;
      if (kid) {
        link[kid] = via;
        queue.push_back(kid);
      } else {
        table[node][c] = via;
      }
    }
  }

  string paper;                                           //@ begin
  vector<int> states(1, 0);                               //@ begin
  for (char letter : text) {
    int state = table[states.back()][letter - 'a'];       //@ type
    paper.push_back(letter);                              //@ type
    states.push_back(state);                              //@ type
    if (size[state]) {                                    //@ type
      paper.resize(paper.size() - size[state]);           //@ cross
      states.resize(states.size() - size[state]);         //@ cross
    }
  }
  return paper;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes through the typed text only once',
      js: `
function whatIsLeft(text, words) {
  const known = new Set(words), lengths = [...new Set(words.map((word) => word.length))];
  let paper = '';
  for (let i = 0; i < text.length;) {
    const long = lengths.find((l) => known.has(text.slice(i, i + l)));
    if (long) i += long;
    else paper += text[i++];
  }
  return paper;
}
`,
    },
    {
      name: 'Goes on from the end of the crossed out word',
      js: `
function whatIsLeft(text, words) {
  const beginnings = new Set(['']);
  for (const word of words) for (let i = 1; i <= word.length; i++) beginnings.add(word.slice(0, i));
  let state = '', paper = '';
  for (const letter of text) {
    paper += letter;
    state += letter;
    while (!beginnings.has(state)) state = state.slice(1);
    if (words.includes(state)) paper = paper.slice(0, Math.max(0, paper.length - state.length));
  }
  return paper;
}
`,
    },
    {
      name: 'Takes the words in the order of the list',
      js: `
function whatIsLeft(text, words) {
  for (let again = true; again;) {
    again = false;
    for (const word of words) {
      if (text.includes(word)) {
        text = text.split(word).join('');
        again = true;
      }
    }
  }
  return text;
}
`,
    },
    {
      name: 'Crosses out in rounds',
      js: `
function whatIsLeft(text, words) {
  const any = new RegExp(words.join('|'), 'g');
  for (let before = ''; before !== text;) {
    before = text;
    text = text.replace(any, '');
  }
  return text;
}
`,
    },
    {
      name: 'Takes the length of the first word for all',
      js: `
function whatIsLeft(text, words) {
  const known = new Set(words), length = words[0].length, paper = [];
  for (const letter of text) {
    paper.push(letter);
    if (known.has(paper.slice(-length).join(''))) paper.length -= length;
  }
  return paper.join('');
}
`,
    },
    {
      name: 'Goes back to the root when a letter does not fit',
      js: `
function whatIsLeft(text, words) {
  const kids = [{}], size = [0];
  for (const word of words) {
    let node = 0;
    for (const letter of word) {
      if (!kids[node][letter]) {
        kids[node][letter] = kids.length;
        kids.push({});
        size.push(0);
      }
      node = kids[node][letter];
    }
    size[node] = word.length;
  }
  const paper = [], states = [0];
  for (const letter of text) {
    const state = kids[states[states.length - 1]][letter] || kids[0][letter] || 0;
    paper.push(letter);
    states.push(state);
    if (size[state]) {
      paper.length -= size[state];
      states.length -= size[state];
    }
  }
  return paper.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting what stood before the gap', text: 'When a word is gone, the letters in front of it meet the next ones. A search that walks over the typed text once, such as a single replace, never sees the words that arise there.', wrong: 'Goes through the typed text only once', shows: { text: 'rarainin', words: ['rain'] } },
    { title: 'Keeping the node of a word that is gone', text: 'The usual search for many words goes on from the end of the word it has found, because its letters are still there. Here they are crossed out. The node has to go back to the one of the letter below, and that is why each card carries its own.', wrong: 'Goes on from the end of the crossed out word', shows: { text: 'xtop', words: ['xt', 'top'] } },
    { title: 'Crossing out in rounds', text: 'Repeating a full replace until nothing changes looks equal, but it removes words too early that the typewriter never gets to see. In “aabbc” the second b belongs to the a in front of the gap, not to the c behind it.', wrong: 'Crosses out in rounds', shows: { text: 'aabbc', words: ['ab', 'bc'] } },
    { title: 'Back to the root at the first wrong letter', text: 'When a letter does not fit, the longest beginning is given up, but a shorter one may still stand there. The table leads to the longest of these, and only if there is none to the root.', wrong: 'Goes back to the root when a letter does not fit', shows: { text: 'aaab', words: ['aab'] } },
  ],
  questions: [
    { q: 'What changes if a word may stand inside another one?', a: 'Then a node can hold the end of a shorter word that is no end of its own way. Note for each node the longest or shortest word that ends there, along the links, and say in the task which of them is to be crossed out.' },
    { q: 'Could I use fingerprints instead of the tree?', a: 'Yes. Keep the fingerprint of the paper after every letter on a second pile, and a set of the fingerprints of all words. After each letter look up one piece for every length that occurs. With 100,000 letters in all there are at most 446 different lengths, so this is slower, but it needs no tree.' },
    { q: 'Why does the walk never have to go down a whole word again?', a: 'Each letter is laid on the pile once and lifted off at most once. After lifting, the node is read from the top card instead of being worked out again. So 200,000 letters take about 400,000 small steps.' },
    { q: 'Why is a pile the right structure here?', a: 'Letters come and go only at the end of the paper, the last one first. That is what a pile, or stack, does. Anything you know about the paper after a letter can be laid on the same pile and is there again when the later letters are gone.' },
  ],
  related: ['find-many-words-in-one-walk', 'remove-runs-of-k-equal-letters', 'table-that-never-looks-back', 'how-many-texts-avoid-a-word'],
}
