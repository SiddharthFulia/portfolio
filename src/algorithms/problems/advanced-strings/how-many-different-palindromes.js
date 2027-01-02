const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isMirror = (word) => [...word].reverse().join('') === word
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const quote = (word) => `“${word}”`
const cardsOf = (n) => (n === 1 ? '1 card' : `${n} cards`)
// The longest palindrome at the end of a palindrome that is shorter than it
const innerOf = (word) => range(1, word.length).map((k) => word.slice(k)).find(isMirror) ?? ''
// The first sentence that is short enough to read in one go
const brief = (...says) => says.find((s) => s.length <= 170) ?? says.at(-1)
// A long word on a small card
const short = (word) => (word.length > 6 ? `${word.slice(0, 2)}…${word.slice(-2)}` : word)

export default {
  rank: 768,
  title: 'How many different palindromes',
  known: ['palindromic tree', 'eertree'],
  also: ['count distinct palindromic substrings', 'number of unique palindromes in a string', 'palindrome automaton'],
  level: 'very hard',
  sections: ['strings'],
  tags: ['string matching', 'hash set', 'tree'],
  topics: ['hash-tables', 'tries'],
  about: 'Every different piece of a text that reads the same from both sides gets a card. How many cards does the whole text need?',

  task: [
    'Some words read the same from the left and from the right, such as `tut` or `uttu`. They are called palindromes. Somebody collects them from a long text and writes each one on a card. A palindrome that comes again later gets no second card.',
    'You get the `text`. Return how many cards are needed, that is, how many different palindromes occur in it. The letters of a palindrome have to stand side by side in the text. A single letter counts as well, an empty piece does not.',
  ],
  call: {
    name: 'countPalindromes',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'tuttutout' }, out: 7, why: 'The cards are t, u, tut, tt, uttu, tuttut and o. The last two letters bring nothing new, because u and t have their cards already.' },
    { in: { text: 'mmmm' }, out: 4, why: 'These are m, mm, mmm and mmmm. The first three stand at several places, but each of them needs only one card.' },
    { in: { text: 'church' }, out: 4, why: 'No piece with two or more letters reads the same from both sides. So there are cards for c, h, u and r only.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'Such a text has about 5 billion pieces. Cutting out each one and reading it from both sides takes far too long.' },
    { is: 'Only the letters a to z', met: () => true },
  ],
  hints: [
    'Read the text letter by letter. If a palindrome is new after one more letter, where does it have to end?',
    'Several palindromes can end at the same letter, such as `tut` and `tuttut`. Hold a mirror in the middle of the longest one. Where does it show you the shorter one?',
    'So only the longest palindrome at the end can be new. Take off its first and its last letter: what is left was a palindrome at the end too, one letter ago. How does that help to find the next one?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, cards: { type: 'set', label: 'cards' } },
    *steps({ text }) {
      const draw = (say, tone, cards, low = {}) => ({ say, text: { cells: text, tone }, cards: { cells: cards, tone: low } })
      yield draw('You get a text. Some of its pieces read the same from the left and from the right.', {}, [])
      yield draw('“tut” is one of them: t, u, t in both directions. It gets a card.', { good: [0, 1, 2] }, ['tut'], { good: ['tut'] })
      yield draw('Here “tut” comes once more. It has a card already, so it does not count again.', { kept: [3, 4, 5] }, ['tut'], { kept: ['tut'] })
      yield draw('“out” is no palindrome. From the right it reads “tuo”.', { bad: [6, 7, 8] }, ['tut'])
      yield draw('A single letter reads the same from both sides as well. So t, u and o get cards too.', { good: [0, 1, 6] }, ['tut', 't', 'u', 'o'], { good: ['t', 'u', 'o'] })
      yield draw('“tt”, “uttu” and “tuttut” are left, they lie inside each other. Asked for is the number of cards: 7.', { good: range(0, 6) }, ['tut', 't', 'u', 'o', 'tt', 'uttu', 'tuttut'], { good: ['tt', 'uttu', 'tuttut'] })
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'k' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two different letters', in: { text: 'no' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two equal letters', in: { text: 'ee' }, breaks: 'Code that looks only for palindromes with a letter in the middle.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle'] },
    { name: 'Equal letters outside, others inside', in: { text: 'bacaab' }, breaks: 'Code that never tries a beginning further left.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle', 'Never tries a beginning further left', 'Takes only the longest one around each middle'] },
    { name: 'The whole text is a palindrome', in: { text: 'abccba' }, breaks: 'Code that takes only the longest one around each middle.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle', 'Never tries a beginning further left', 'Takes only the longest one around each middle'] },
    { name: 'The same palindrome far apart', in: { text: 'eveandeve' }, breaks: 'Code that counts a palindrome again at each place where it stands.', catches: ['Counts a palindrome again at each place where it stands', 'Never tries a beginning further left', 'Takes only the longest one around each middle'] },
    { name: 'Shorter ones at the end are not enough', in: { text: 'aabaabaaab' }, breaks: 'Code that never tries a beginning further left, or that takes only the longest one around each middle.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle', 'Never tries a beginning further left', 'Takes only the longest one around each middle'] },
    { name: 'Nothing new for a long time', in: { text: 'abcabcabcabcabc' }, breaks: 'Code that counts a palindrome again at each place where it stands.', catches: ['Counts a palindrome again at each place where it stands'] },
    { name: 'All letters different', in: { text: 'abcdefghijklmnopqrstuvwxyz' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'A step back over several cards', in: { text: 'xaaaaaay' }, breaks: 'Code that looks only for palindromes with a letter in the middle, or that counts a palindrome again at each place where it stands.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Read every piece from both sides” runs out of time here.', catches: ['read-every-piece', 'Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle', 'Never tries a beginning further left', 'Takes only the longest one around each middle'], near: ['only-the-longest-at-the-end: js'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: '“Read every piece from both sides” and “Only the longest one at the end can be new” do not get through here.', catches: ['read-every-piece', 'only-the-longest-at-the-end'] },
  ],
  random(r, n = r.int(1, 10)) {
    const letters = r.pick(n > 10 ? ['ab', 'abc', 'abcdefghijklmnopqrstuvwxyz'] : ['ab', 'abc', 'abc', 'abcd'])
    let text = ''
    while (text.length < n) {
      const piece = r.word(r.int(1, n > 10 ? 40 : 4), letters)
      text += r.chance(0.4) ? piece : r.chance(0.5) ? piece + [...piece].reverse().join('') : n > 10 && r.chance(0.05) ? [...text.slice(-3000)].reverse().join('') : [...text.slice(-4)].reverse().join('')
    }
    return { text: text.slice(0, n) }
  },
  // The same letter all the way, with one other in the middle: each longest palindrome is read to its middle, and the last letter moves the beginning half the way.
  worst: (n) => ({ text: n < 4 ? 'a'.repeat(n) : `${'a'.repeat((n >> 1) - 1)}b${'a'.repeat(n - (n >> 1))}` }),

  approaches: [
    {
      id: 'read-every-piece',
      name: 'Read every piece from both sides',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 pieces, and turning one round takes as many steps as it has letters. For the space: up to n cards with up to n letters each.',
      idea: 'Cut out every piece of the text, from each place to each later one. Turn it round and compare. If nothing has changed, put it into the set of cards. A set keeps equal things only once, so its size at the end is the answer.',
      right: 'Every palindrome in the text is a piece of it, so it is cut out at some point. And whatever goes into the set was compared letter by letter. That a palindrome comes at several places does no harm, because the set does not take it twice.',
      use: 'For short texts, and to check the quicker ways. With 1,000 letters there are 500,500 pieces already.',
      views: { text: { type: 'row', label: 'text' }, cards: { type: 'set', label: 'cards' } },
      *steps({ text }) {
        const n = text.length, cards = new Set()
        yield { at: 'begin', say: `Wanted are all different palindromes, each on a card. Cut out every piece: first all that begin at place 0, then all from place 1, and so on.`, vars: {}, text: { cells: text }, cards: { cells: cards } }
        for (let start = 0; start < n; start++) {
          const found = range(start + 1, n + 1).map((end) => text.slice(start, end)).filter(isMirror), fresh = found.filter((x) => !cards.has(x)), old = found.filter((x) => cards.has(x))
          fresh.forEach((x) => cards.add(x))
          const say = `From place ${start}: ${listed(found.map(quote))} ${found.length === 1 ? 'reads' : 'read'} the same from both sides. ${!fresh.length ? 'Nothing is new.' : !old.length ? `${fresh.length === 1 ? 'It is new' : 'All of them are new'}.` : `New ${fresh.length === 1 ? 'is' : 'are'} ${listed(fresh.map(quote))}.`}`
          yield { at: ['check', 'card'], say: say.length > 170 ? `From place ${start} there are ${found.length} palindromes, and ${fresh.length} of them ${fresh.length === 1 ? 'is' : 'are'} new.` : say, vars: { start }, text: { cells: text, tone: { gone: range(0, start), pair: range(start, start + found.at(-1).length), now: [start] } }, cards: { cells: cards, tone: { kept: old, good: fresh } } }
        }
        yield { at: 'end', say: `All pieces were looked at. ${cardsOf(cards.size)} ${cards.size === 1 ? 'is' : 'are'} needed.`, vars: {}, text: { cells: text, tone: {} }, cards: { cells: cards, tone: { good: [...cards] } } }
        return cards.size
      },
      code: {
        python: `
def count_palindromes(text):
    n = len(text)
    cards = set()                                      #@ begin
    for start in range(n):
        for end in range(start + 1, n + 1):
            piece = text[start:end]
            if piece == piece[::-1]:                   #@ check
                cards.add(piece)                       #@ card
    return len(cards)                                  #@ end
`,
        js: `
function countPalindromes(text) {
  const n = text.length;
  const cards = new Set();                             //@ begin
  for (let start = 0; start < n; start++) {
    for (let end = start + 1; end <= n; end++) {
      const piece = text.slice(start, end);
      let turned = '';
      for (const letter of piece) turned = letter + turned;
      if (piece === turned) {                          //@ check
        cards.add(piece);                              //@ card
      }
    }
  }
  return cards.size;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countPalindromes(String text) {
    int n = text.length();
    Set<String> cards = new HashSet<>();               //@ begin
    for (int start = 0; start < n; start++) {
      for (int end = start + 1; end <= n; end++) {
        String piece = text.substring(start, end);
        String turned = new StringBuilder(piece).reverse().toString();
        if (piece.equals(turned)) {                    //@ check
          cards.add(piece);                            //@ card
        }
      }
    }
    return cards.size();                               //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

int countPalindromes(const string& text) {
  int n = text.size();
  unordered_set<string> cards;                         //@ begin
  for (int start = 0; start < n; start++) {
    for (int size = 1; start + size <= n; size++) {
      string piece = text.substr(start, size);
      string turned(piece.rbegin(), piece.rend());
      if (piece == turned) {                           //@ check
        cards.insert(piece);                           //@ card
      }
    }
  }
  return cards.size();                                 //@ end
}
`,
      },
    },
    {
      id: 'only-the-longest-at-the-end',
      name: 'Only the longest one at the end can be new',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'The beginning goes back by one place for each letter and otherwise only forward. So there are at most 2n tries, each with up to n letters to compare. The cards can hold n palindromes with up to n letters.',
      idea: [
        'Read letter by letter. A palindrome that is new after this letter has to end with it. But several can end there.',
        'Take the longest of them and hold a mirror in its middle. A shorter palindrome at its end appears at its beginning. It reads the same from both sides, so it looks no different there. That means it was read long ago and has its card. **Only the longest one can be new.**',
        'To find the longest, try the beginnings from left to right until the piece is a palindrome. Start one place before the last beginning, further left it cannot be.',
      ],
      right: [
        'Why not further left? Take the first and the last letter off the longest palindrome. What is left is a palindrome too, and it ended at the letter before. There the longest one was known, so this one does not begin before it.',
        'Each letter brings one longest palindrome, and all shorter ones at this end were there before. So each palindrome gets its card at the first place where it ends, and none is forgotten. This also shows that n letters never need more than n cards.',
      ],
      use: 'For texts with up to some ten thousand letters. It needs nothing but a set, and in normal text the palindromes are so short that it is quick.',
      views: { text: { type: 'row', label: 'text' }, cards: { type: 'set', label: 'cards' } },
      *steps({ text }) {
        const n = text.length, cards = new Set()
        let start = 0, told = false, stepped = false
        yield { at: 'begin', say: 'Wanted are all different palindromes. Read letter by letter: whatever is new after a letter has to end exactly there.', vars: {}, text: { cells: text }, cards: { cells: cards } }
        for (let end = 0; end < n; end++) {
          const before = end ? text.slice(start, end) : '', last = start, first = Math.max(0, start - 1)
          start = first
          while (!isMirror(text.slice(start, end + 1))) start++
          const word = text.slice(start, end + 1), fresh = !cards.has(word), x = text[end], late = range(end + 1, n)
          const how = end === 0 ? `The first letter is ${x}. Alone it is a palindrome.`
            : start === first && word.length === before.length + 2 ? `${x} comes, and before “${before}” stands ${x} too. So “${word}” is the longest palindrome at the end.`
              : `${x} comes. “${text.slice(first, end + 1)}” is no palindrome. Move the beginning to the right until one is found: “${word}”.`
          // Say once where the search begins
          const where = !stepped && last > 0 && start > first ? `${x} comes. The last one was “${before}” at place ${last}. So begin one place before it: “${text.slice(first, end + 1)}” is no palindrome. Further right “${word}” is one.` : how
          if (where !== how) stepped = true
          cards.add(word)
          const found = fresh ? 'It is new.' : 'It has a card already.'
          yield { at: ['search', 'card'], say: brief(`${where} ${found}`, `${how} ${found}`), vars: { start, end }, text: { cells: text, span: { longest: [start, end] }, tone: { gone: late, [fresh ? 'good' : 'kept']: range(start, end + 1) } }, cards: { cells: cards, tone: { [fresh ? 'good' : 'kept']: [word] } } }
          const inner = innerOf(word), k = inner.length
          if (fresh && k && (!told || k > 1)) {
            told = true
            yield { at: [], say: `“${inner}” ends here as well. But a mirror in the middle of “${word}” shows it at the front, so it was read before and has its card.`, vars: { start, end }, text: { cells: text, span: { longest: [start, end] }, tone: { gone: late, pair: [...range(start, start + k), ...range(end + 1 - k, end + 1)] } }, cards: { cells: cards, tone: { pair: [inner] } } }
          }
        }
        yield { at: 'end', say: `The text is over. ${n === 1 ? '1 letter' : `${n} letters`}, at most one new palindrome for each: ${cardsOf(cards.size)}.`, vars: {}, text: { cells: text, span: {}, tone: {} }, cards: { cells: cards, tone: { good: [...cards] } } }
        return cards.size
      },
      code: {
        python: `
def is_mirror(piece):
    return piece == piece[::-1]


def count_palindromes(text):
    cards = set()                                      #@ begin
    start = 0
    for end in range(len(text)):
        start = max(0, start - 1)
        while not is_mirror(text[start:end + 1]):      #@ search
            start += 1
        cards.add(text[start:end + 1])                 #@ card
    return len(cards)                                  #@ end
`,
        js: `
function isMirror(text, a, b) {
  while (a < b) {
    if (text[a] !== text[b]) return false;
    a++;
    b--;
  }
  return true;
}

function countPalindromes(text) {
  const cards = new Set();                             //@ begin
  let start = 0;
  for (let end = 0; end < text.length; end++) {
    start = Math.max(0, start - 1);
    while (!isMirror(text, start, end)) start++;       //@ search
    cards.add(text.slice(start, end + 1));             //@ card
  }
  return cards.size;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isMirror(String text, int a, int b) {
    while (a < b) {
      if (text.charAt(a) != text.charAt(b)) return false;
      a++;
      b--;
    }
    return true;
  }

  static int countPalindromes(String text) {
    Set<String> cards = new HashSet<>();               //@ begin
    int start = 0;
    for (int end = 0; end < text.length(); end++) {
      start = Math.max(0, start - 1);
      while (!isMirror(text, start, end)) start++;     //@ search
      cards.add(text.substring(start, end + 1));       //@ card
    }
    return cards.size();                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_set>
using namespace std;

bool isMirror(const string& text, int a, int b) {
  while (a < b) {
    if (text[a] != text[b]) return false;
    a++;
    b--;
  }
  return true;
}

int countPalindromes(const string& text) {
  unordered_set<string> cards;                         //@ begin
  int start = 0;
  for (int end = 0; end < (int)text.size(); end++) {
    start = max(0, start - 1);
    while (!isMirror(text, start, end)) start++;       //@ search
    cards.insert(text.substr(start, end - start + 1));   //@ card
  }
  return cards.size();                                 //@ end
}
`,
      },
    },
    {
      id: 'one-card-leads-to-the-next',
      name: 'Let one card lead to the next',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter makes the palindrome at the end longer by two letters at most, and every step to a shorter one makes it shorter. So there are at most twice as many steps back as letters. A card holds two numbers and its ways on, but no text.',
      idea: [
        'The longest palindrome at the end has a card. If the letter before it is the same as the new one, put this letter on both sides: that is the longest palindrome now. Note on the card where this letter leads. If it was noted before, nothing is new.',
        'If the letter before it is another one, take the next shorter palindrome at the end and look before that. Which one that is stands on the card as well, so no letter has to be compared twice.',
        'Two cards without a letter are there from the start. The empty one with length 0: with t on both sides it becomes `tt`. And one with length −1, a trick for single letters: with t on both sides it gets length 1, the `t` alone. It always fits, so the search always ends.',
        'A new card also needs its own next shorter palindrome. Go on searching in the same way, from the next shorter one of the old card.',
      ],
      right: [
        'If you take the outer letters off the longest palindrome at the end, a palindrome is left that ended one letter ago. All palindromes that ended there hang on the chain from card to shorter card, from long to short. So the first one that has the new letter in front of it gives the longest.',
        'The next shorter palindrome of a new card has its card for certain: a mirror shows it at the front, so it was read before. That is why the second search can only end at a way that is noted already.',
      ],
      use: 'For long texts. The cards can do more: count on each one how often you stand there, hand these numbers on to the shorter ones, and you know how often every palindrome occurs.',
      views: { text: { type: 'row', label: 'text' }, cards: { type: 'tree', label: 'cards: a letter on both sides leads down' } },
      *steps({ text }) {
        const n = text.length, words = [], kids = [], roots = [], number = new Map()
        const tree = (tone = {}) => ({ cells: words.map(short), kids: kids.map((k) => [...k]), root: [...roots], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter((w) => number.has(w)).map((w) => number.get(w))])) })
        // `word` ends at place `end` of the text
        const row = (i, word, end, tone = {}) => ({ cells: text, span: word ? { longest: [end + 1 - word.length, end] } : {}, tone: { gone: range(i + 1, n), now: [i], ...tone } })
        let at = '', told = false
        yield { at: 'begin', say: 'One card for each palindrome. Always keep the longest one at the end of what was read. Two empty cards are there from the start, not drawn: length 0 and length -1.', vars: { cards: 0 }, text: { cells: text }, cards: tree() }
        for (let i = 0; i < n; i++) {
          const x = text[i]
          let word = at
          while (word && text[i - word.length - 1] !== x) {
            const front = i - word.length - 1, next = innerOf(word)
            yield { at: 'search', say: `${x} comes. Before “${word}” stands ${front < 0 ? 'nothing' : `${text[front]}, not ${x}`}. ${next ? `Its card says: the next shorter palindrome at the end is “${next}”. Look before that.` : 'Its card says: next is the empty card, the one with length 0.'}`, vars: { cards: words.length }, text: row(i, word, i - 1, front < 0 ? {} : { bad: [front] }), cards: tree({ now: [word], ...(next ? { pair: [next] } : {}) }) }
            word = next
          }
          const twice = !word && i > 0 && text[i - 1] === x, full = word || twice ? x + word + x : x, fresh = !number.has(full)
          if (fresh) { number.set(full, words.length); words.push(full); kids.push([]); if (word) kids[number.get(word)].push(number.get(full)); else roots.push(number.get(full)) }
          const why = word ? `${x} comes, and before “${word}” stands ${x} too. With ${x} on both sides it becomes “${full}”.` : twice ? `Before the new ${x} stands ${x} too, so the empty card fits: ${x} on both sides of nothing is “${full}”.`
            : i ? `Before the new ${x} stands ${text[i - 1]}, so the empty card does not fit. Only the card with length -1 is left: -1 + 2 = 1, so ${x} alone.` : `The first letter is ${x}, a palindrome with one letter.`
          yield { at: fresh ? 'card' : 'go', say: `${why} ${fresh ? 'It gets a new card.' : 'It has a card already, so nothing is new.'}`, vars: { cards: words.length }, text: row(i, full, i, { now: [], [fresh ? 'good' : 'kept']: range(i + 1 - full.length, i + 1) }), cards: tree({ [fresh ? 'good' : 'kept']: [full] }) }
          const inner = innerOf(full), k = inner.length
          if (fresh && k) {
            // From the next shorter one of the old card on, the same search once more
            const next = innerOf(word), front = text[i - next.length - 1], fits = front === x
            const names = `The card of “${word}” names ${next ? `“${next}”` : 'the empty one'}.`
            const how = !word ? `After the empty card only the one with length -1 is left, so “${x}” alone.`
              : fits ? `${names} Before that ${next.length === 1 ? `${next} ` : ''}stands ${x} as well, so it is “${inner}”.`
                : `${names} Before it stands ${front}, not ${x}${k > 1 ? `. Going on in the same way leads to “${inner}”.` : `${next ? ', and no other fits' : ''}, so only “${x}” alone is left.`}`
            const has = told ? 'It has a card: note it.' : 'A mirror shows it in front, so it has a card: note it.'
            told = true
            yield { at: 'link', say: brief(`Which shorter one ends here too? ${how} ${has}`, `The next shorter one? ${how} ${has}`, `${how} ${has}`, `“${inner}” ends here too. ${has}`), vars: { cards: words.length }, text: row(i, full, i, { now: [], pair: [...range(i + 1 - full.length, i + 1 - full.length + k), ...range(i + 1 - k, i + 1)] }), cards: tree({ good: [full], pair: [inner] }) }
          }
          at = full
        }
        yield { at: 'end', say: `The text is over. Count the cards, without the two empty ones from the start: ${words.length}.`, vars: { cards: words.length }, text: { cells: text, span: {}, tone: {} }, cards: tree({ good: [...words] }) }
        return words.length
      },
      code: {
        python: `
def count_palindromes(text):
    length, shorter = [-1, 0], [0, 0]                  #@ begin
    leads = [{}, {}]

    def fitting(card, i):
        while i - length[card] < 1 or text[i - length[card] - 1] != text[i]:   #@ search
            card = shorter[card]
        return card

    at = 1
    for i, letter in enumerate(text):
        at = fitting(at, i)
        if letter not in leads[at]:
            card = len(length)
            length.append(length[at] + 2)              #@ card
            leads.append({})
            if length[card] == 1:
                shorter.append(1)
            else:
                shorter.append(leads[fitting(shorter[at], i)][letter])   #@ link
            leads[at][letter] = card
        at = leads[at][letter]                         #@ go
    return len(length) - 2                             #@ end
`,
        js: `
function countPalindromes(text) {
  const length = [-1, 0], shorter = [0, 0];            //@ begin
  const leads = [new Map(), new Map()];

  function fitting(card, i) {
    while (text[i - length[card] - 1] !== text[i]) {   //@ search
      card = shorter[card];
    }
    return card;
  }

  let at = 1;
  for (let i = 0; i < text.length; i++) {
    const letter = text[i];
    at = fitting(at, i);
    if (!leads[at].has(letter)) {
      const card = length.length;
      length.push(length[at] + 2);                     //@ card
      leads.push(new Map());
      if (length[card] === 1) {
        shorter.push(1);
      } else {
        shorter.push(leads[fitting(shorter[at], i)].get(letter));   //@ link
      }
      leads[at].set(letter, card);
    }
    at = leads[at].get(letter);                        //@ go
  }
  return length.length - 2;                            //@ end
}
`,
        java: `
class Solution {
  static int[] length, shorter;

  static int fitting(String text, int card, int i) {
    while (i - length[card] < 1 || text.charAt(i - length[card] - 1) != text.charAt(i)) {   //@ search
      card = shorter[card];
    }
    return card;
  }

  static int countPalindromes(String text) {
    int n = text.length(), cards = 2, at = 1;
    length = new int[n + 2];
    shorter = new int[n + 2];
    int[][] leads = new int[n + 2][26];
    length[0] = -1;                                    //@ begin
    for (int i = 0; i < n; i++) {
      int letter = text.charAt(i) - 'a';
      at = fitting(text, at, i);
      if (leads[at][letter] == 0) {
        int card = cards++;
        length[card] = length[at] + 2;                 //@ card
        if (length[card] == 1) {
          shorter[card] = 1;
        } else {
          shorter[card] = leads[fitting(text, shorter[at], i)][letter];   //@ link
        }
        leads[at][letter] = card;
      }
      at = leads[at][letter];                          //@ go
    }
    return cards - 2;                                  //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

int countPalindromes(const string& text) {
  int n = text.size(), at = 1;
  vector<int> length = {-1, 0}, shorter = {0, 0};      //@ begin
  vector<array<int, 26>> leads(n + 2, array<int, 26>{});

  auto fitting = [&](int card, int i) {
    while (i - length[card] < 1 || text[i - length[card] - 1] != text[i]) {   //@ search
      card = shorter[card];
    }
    return card;
  };

  for (int i = 0; i < n; i++) {
    int letter = text[i] - 'a';
    at = fitting(at, i);
    if (leads[at][letter] == 0) {
      int card = length.size();
      length.push_back(length[at] + 2);                //@ card
      if (length[card] == 1) {
        shorter.push_back(1);
      } else {
        shorter.push_back(leads[fitting(shorter[at], i)][letter]);   //@ link
      }
      leads[at][letter] = card;
    }
    at = leads[at][letter];                            //@ go
  }
  return (int)length.size() - 2;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a palindrome again at each place where it stands',
      js: `
function countPalindromes(text) {
  let count = 0;
  for (let middle = 0; middle < 2 * text.length - 1; middle++) {
    let a = Math.floor(middle / 2), b = Math.ceil(middle / 2);
    while (a >= 0 && b < text.length && text[a] === text[b]) { count++; a--; b++; }
  }
  return count;
}
`,
    },
    {
      name: 'Looks only for palindromes with a letter in the middle',
      js: `
function countPalindromes(text) {
  const cards = new Set();
  for (let middle = 0; middle < text.length; middle++) {
    let a = middle, b = middle;
    while (a >= 0 && b < text.length && text[a] === text[b]) { cards.add(text.slice(a, b + 1)); a--; b++; }
  }
  return cards.size;
}
`,
    },
    {
      name: 'Never tries a beginning further left',
      js: `
function countPalindromes(text) {
  const mirror = (a, b) => { while (a < b) if (text[a++] !== text[b--]) return false; return true; };
  const cards = new Set();
  let start = 0;
  for (let end = 0; end < text.length; end++) {
    while (!mirror(start, end)) start++;
    cards.add(text.slice(start, end + 1));
  }
  return cards.size;
}
`,
    },
    {
      name: 'Takes only the longest one around each middle',
      js: `
function countPalindromes(text) {
  const cards = new Set();
  for (let middle = 0; middle < 2 * text.length - 1; middle++) {
    let a = Math.floor(middle / 2), b = Math.ceil(middle / 2);
    while (a >= 0 && b < text.length && text[a] === text[b]) { a--; b++; }
    if (b - a > 1) cards.add(text.slice(a + 1, b));
  }
  return cards.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting places instead of palindromes', text: 'In “mmmm” the letter m stands at four places, “mm” at three, “mmm” at two. By places that would be 10, but there are only 4 different ones. A set, or cards that are looked up, takes care of that.', wrong: 'Counts a palindrome again at each place where it stands', shows: { text: 'mmmm' } },
    { title: 'Forgetting the ones with a gap in the middle', text: '“uttu” has no letter in its middle, the mirror stands between the two t. Whoever grows only from letters never finds it. That is what the second empty card is for.', wrong: 'Looks only for palindromes with a letter in the middle', shows: { text: 'uttu' } },
    { title: 'Moving the beginning only to the right', text: 'After the u of “tut” the longest palindrome at the end is “u” and begins at place 1. With the next t it is “tut” and begins at place 0. So the beginning has to go back by one place before each search.', wrong: 'Never tries a beginning further left', shows: { text: 'tut' } },
    { title: 'Stopping at the longest one of each middle', text: 'Around the middle of “uttu” lies “tt” as well. It is not the longest around any middle, but it needs a card too. Reading letter by letter finds it when its second t comes.', wrong: 'Takes only the longest one around each middle', shows: { text: 'uttu' } },
    { title: 'Reading before the beginning of the text', text: 'If the palindrome at the end is all that was read, there is no letter before it. In Java that is an error, and in Python the place −1 is the last letter of the text, which can seem to fit. Ask for the place first.' },
  ],
  questions: [
    { q: 'Can a text have more palindromes than letters?', a: 'Different ones, no. Each letter brings at most one new palindrome, the longest that ends there. Many words reach the limit: “tuttut” has 6 letters and 6 palindromes. Such texts are called rich. Counted by places there can be far more, about n² / 2 for equal letters.' },
    { q: 'What is an eertree?', a: 'Another name for the cards of the last way, better known as the palindromic tree. Every palindrome is a node, and a letter on both sides leads to the next node. The name was chosen because it reads the same from both sides, too.' },
    { q: 'How often does each palindrome occur?', a: 'Count on each card how often you stand on it while reading. That is the number of places where it is the longest at the end. Then go through the cards from long to short, and let each one hand its number on to its next shorter one.' },
    { q: 'Why is it linear if there is a loop inside the loop?', a: 'Think of the place where the palindrome at the end begins. With each letter it can go one place to the left. Every step to a shorter palindrome moves it to the right, and it never gets further than the end. So all steps together are at most about 2n.' },
    { q: 'Is there a way with fingerprints?', a: 'Yes. Take the way with the moving beginning and compare the fingerprint of the piece with that of its reversed form, instead of reading it. Then each try is one look, and the cards hold fingerprints only. It is as quick, but right only with a probability near one.' },
  ],
  related: ['count-palindromes-inside-a-text', 'longest-palindrome-inside-a-text', 'palindromes-around-every-middle', 'how-many-different-pieces'],
}
