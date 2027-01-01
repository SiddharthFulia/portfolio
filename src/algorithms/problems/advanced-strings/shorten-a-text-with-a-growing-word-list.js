const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const lettersOf = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const slipsOf = (n) => (n === 1 ? '1 slip' : `${n} slips`)

// The word list as a table: the slip that made the word, and the word
const table = (slips, words, tone = {}) => ({
  rows: words.slice(1).map((w, k) => [slips[k], w]), left: words.slice(1).map((_, k) => String(k + 1)), top: ['slip', 'word'], tone,
})

export default {
  rank: 763,
  title: 'Shorten a text with a growing word list',
  known: ['LZ78 compression'],
  also: ['lempel ziv 78', 'dictionary compression', 'how does zip work', 'encode a string with a dictionary'],
  level: 'medium',
  tags: ['trie', 'hash map', 'greedy', 'simulation'],
  topics: ['tries', 'hash-tables'],
  about: 'Send a text as pairs of a number and a letter. Both sides build the same word list, and nobody ever sends it.',

  task: [
    'A text travels by pigeon. Each pigeon carries one slip, with room for a number and a letter. To save pigeons, both sides keep a list of words, empty at first and numbered from 1.',
    'Each slip works like this. Take the longest word of the list with which the rest of the text begins. Write down its number, or 0 if none fits, and the letter that follows. Now the word plus this letter goes to the end of the list, on both sides. Then go on behind the letter. If the text is over right behind a listed word, the last slip has only the number.',
    'You get the `text`. Return the slips in the order in which they are sent, each as a text: `0h` is no word plus h, `3h` is word 3 plus h, and `2` is word 2 alone.',
  ],
  call: {
    name: 'writeSlips',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string[]',
  },
  examples: [
    { in: { text: 'hahahahaha' }, out: ['0h', '0a', '1a', '3h', '2h', '2'], why: 'The text is cut into h, a, ha, hah, ah and a. The first five go on the list. The last piece, a, is word 2 already, and no letter follows it.' },
    { in: { text: 'zzzzzz' }, out: ['0z', '1z', '2z'], why: 'The pieces are z, zz and zzz, each one letter longer than the one before.' },
    { in: { text: 'cloudy' }, out: ['0c', '0l', '0o', '0u', '0d', '0y'], why: 'No letter comes twice, so no word of the list ever fits. Nothing is saved.' },
  ],
  limits: [
    { is: '1 to 50,000 letters from a to z', so: 'With letters that look like chance the list grows to over 10,000 words. Going through it for each slip takes about 100 million looks.' },
  ],
  hints: [
    'Write the slips for “hahahahaha” by hand and keep the list beside them. How does each new word differ from an older one?',
    'Suppose “ah” is not on the list. Can “aha” be on it?',
    'Read the text letter by letter and always know the number of the word you are at. What do you have to look up to find out whether the next letter leads to another word?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the text to send' }, list: { type: 'grid', label: 'the list on both sides' }, read: { type: 'row', label: 'what the other side has', index: false } },
    *steps({ text }) {
      const slips = ['0h', '0a', '1a', '3h', '2h'], words = ['', 'h', 'a', 'ha', 'hah', 'ah'], ends = [0, 1, 2, 4, 7, 9, 10]
      const draw = (say, k, tone = {}, rows = {}, got = 'good') => ({ say, text: { cells: text, tone: { kept: range(0, ends[Math.max(0, k - 1)]), ...tone } }, list: table(slips, words.slice(0, Math.min(k, 5) + 1), rows), read: { cells: text.slice(0, ends[k]), tone: { [got]: range(ends[Math.max(0, k - 1)], ends[k]) } } })
      yield draw('This text has to go out. A slip has room for one number and one letter. The word list is still empty on both sides.', 0)
      yield draw('No word fits yet, so the first slip is 0h: nothing plus h. Both sides write down h as word 1.', 1, { good: [0] }, { good: [[0, 0], [0, 1]] })
      yield draw('The same with a: slip 0a, and a becomes word 2.', 2, { good: [1] }, { good: [[1, 0], [1, 1]] })
      yield draw('The rest begins with h, and that is word 1. The letter behind it is a. So the slip is 1a, and “ha” becomes word 3.', 3, { pair: [2], good: [3] }, { pair: [[0, 1]], good: [[2, 0], [2, 1]] })
      yield draw('The other side gets 1a. It looks up word 1, adds a, and also has “ha” as word 3. The list itself is never sent.', 3, {}, { pair: [[0, 1]], good: [[2, 0], [2, 1]] })
      yield draw('Now h and ha both fit. Only the longest word counts, that is ha. Slip 3h stands for three letters at once.', 4, { pair: [4, 5], good: [6] }, { bad: [[0, 1]], pair: [[2, 1]], good: [[3, 0], [3, 1]] })
      yield draw('Slip 2h makes “ah”. Then only an a is left. It is word 2, and nothing follows, so the last slip is 2.', 6, { pair: [9] }, { pair: [[1, 1]], good: [[4, 0], [4, 1]] })
      yield draw('Return the slips in their order: 0h, 0a, 1a, 3h, 2h, 2. The other side can read the whole text.', 6, { kept: range(0, 10) }, {}, 'kept')
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal letters', in: { text: 'oo' }, breaks: 'Code that loses the last piece when no letter follows it.', catches: ['Loses the last piece when no letter follows it', 'Numbers the words from 0, so 0 means two things'] },
    { name: 'The last piece is a long word', in: { text: 'aabaab' }, breaks: 'Code that puts only the new letter on the list, not the word with it.', catches: ['Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'Nothing is left at the end', in: { text: 'abababa' }, breaks: 'Code that takes the first word of the list that fits, not the longest.', catches: ['Takes the first word of the list that fits, not the longest', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'A word of the list inside of the text', in: { text: 'abcbcabcab' }, breaks: 'Code that numbers the words from 0, so 0 means two things.', catches: ['Loses the last piece when no letter follows it', 'Numbers the words from 0, so 0 means two things'] },
    { name: 'Numbers with two digits', in: { text: 'abcdefghijklmjjakakb' }, breaks: 'Code that takes the first word of the list that fits, not the longest.', catches: ['Takes the first word of the list that fits, not the longest', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'A refrain', in: { text: 'tralalatralalatralala' }, breaks: 'Code that puts only the new letter on the list, not the word with it.', catches: ['Takes the first word of the list that fits, not the longest', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'All letters equal', in: { text: 'mmmmmmmmmmmmmmmmmmmmmmmm' }, breaks: 'Code that loses the last piece when no letter follows it.', catches: ['Takes the first word of the list that fits, not the longest', 'Loses the last piece when no letter follows it', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that numbers the words from 0, so 0 means two things.', catches: ['Takes the first word of the list that fits, not the longest', 'Loses the last piece when no letter follows it', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go through the whole list for each slip” runs out of time here in Python.', catches: ['go-through-the-list: python', 'Takes the first word of the list that fits, not the longest', 'Loses the last piece when no letter follows it', 'Numbers the words from 0, so 0 means two things', 'Puts only the new letter on the list, not the word with it'], near: ['go-through-the-list: js, java, cpp'] },
  ],
  random(r, n = r.int(1, 10)) {
    if (n < 11) return { text: r.word(n, r.pick(['ab', 'aab', 'abc'])) }
    const phrase = r.word(r.int(5, 60), 'aeilnrst')
    return { text: r.chance(0.5) ? r.word(n, r.pick(['ab', 'abcdefghijklmnopqrstuvwxyz'])) : phrase.repeat(Math.ceil(n / phrase.length)).slice(0, n) }
  },
  worst(n) {
    let x = 7, text = ''
    for (let i = 0; i < n; i++) { x = (x * 48271) % 2147483647; text += String.fromCharCode(97 + (x >> 8) % 26) }
    return { text }
  },

  approaches: [
    {
      id: 'go-through-the-list',
      name: 'Go through the whole list for each slip',
      time: 'O(s · n)', space: 'O(n)',
      growth: false,
      cost: 'With s slips. All words of the list together have as many letters as the text sent so far, so one walk through the list compares at most n letters.',
      idea: 'Do what the task says. For each slip compare every word of the list with the rest of the text and remember the longest one that fits. If the empty word stands at place 0 of the list, the case without a fitting word needs no extra line.',
      right: 'All words are compared, so the longest one that fits is among them. Then the slip gets its number and the next letter, and the new word is written down, just as the other side will do it.',
      use: 'For short texts. In 50,000 letters without any order more than 10,000 slips come together, and each one goes through the whole list.',
      views: { text: { type: 'row', label: 'the text to send' }, list: { type: 'grid', label: 'the word list' }, slips: { type: 'items', label: 'slips sent' } },
      *steps({ text }) {
        const words = [''], slips = [], n = text.length
        yield { at: 'begin', say: 'Wanted are the slips for this text. For each one, look for the longest word of the list with which the rest begins.', vars: { i: 0 }, text: { cells: text }, list: table(slips, words), slips: { cells: slips } }
        for (let i = 0; i < n;) {
          const fits = range(1, words.length).filter((k) => text.startsWith(words[k], i)), best = fits.reduce((a, b) => (words[b].length > words[a].length ? b : a), 0)
          const end = i + words[best].length, letter = text[end] ?? '', slip = `${best}${letter}`
          const tone = { kept: range(0, i), pair: range(i, end), good: letter ? [end] : [] }
          const found = !fits.length ? `No word of the list begins with ${text[i]}, so the number is 0.` : `${listed(fits.map((k) => quote(words[k])))} ${fits.length === 1 ? 'fits' : `fit, and ${quote(words[best])} is the longest`}: word ${best}.`
          yield { at: ['compare', 'send'], say: `${words.length === 1 ? 'The list is empty, so the number is 0.' : found} ${letter ? `The next letter is ${letter}. Send ${slip}.` : `The text is over behind it. Send ${slip} alone.`}`, vars: { i }, text: { cells: text, tone }, list: table(slips, words, { pair: fits.filter((k) => k !== best).map((k) => [k - 1, 1]), good: best ? [[best - 1, 1]] : [] }), slips: { cells: [...slips, slip], tone: { now: [slips.length] } } }
          slips.push(slip)
          words.push(text.slice(i, end + 1))
          i = end + 1
          if (letter) yield { at: 'list', say: `${quote(words.at(-1))} goes on the list as word ${words.length - 1}. ${i < n ? `Go on at place ${i}.` : 'The text is over.'}`, vars: { i }, text: { cells: text, tone: { kept: range(0, i) } }, list: table(slips, words, { good: [[words.length - 2, 0], [words.length - 2, 1]] }), slips: { cells: slips } }
          else words.pop()
        }
        yield { at: 'end', say: `${lettersOf(n)} went out on ${slipsOf(slips.length)}. For each slip the whole list was compared again.`, vars: {}, text: { cells: text, tone: { kept: range(0, n) } }, list: table(slips, words), slips: { cells: slips, tone: { good: range(0, slips.length) } } }
        return slips
      },
      code: {
        python: `
def write_slips(text):
    words, slips, i = [""], [], 0                         #@ begin
    while i < len(text):
        best = 0
        for k, word in enumerate(words):
            if len(word) > len(words[best]) and text.startswith(word, i):   #@ compare
                best = k
        end = i + len(words[best])
        slips.append(f"{best}{text[end:end + 1]}")        #@ send
        words.append(text[i:end + 1])                     #@ list
        i = end + 1
    return slips                                          #@ end
`,
        js: `
function writeSlips(text) {
  const words = [''], slips = [];                         //@ begin
  let i = 0;
  while (i < text.length) {
    let best = 0;
    for (let k = 1; k < words.length; k++) {
      const longer = words[k].length > words[best].length;
      if (longer && text.startsWith(words[k], i)) best = k;   //@ compare
    }
    const end = i + words[best].length;
    slips.push(best + text.slice(end, end + 1));          //@ send
    words.push(text.slice(i, end + 1));                   //@ list
    i = end + 1;
  }
  return slips;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] writeSlips(String text) {
    List<String> words = new ArrayList<>(List.of("")), slips = new ArrayList<>();   //@ begin
    int i = 0, n = text.length();
    while (i < n) {
      int best = 0;
      for (int k = 1; k < words.size(); k++) {
        boolean longer = words.get(k).length() > words.get(best).length();
        if (longer && text.startsWith(words.get(k), i)) best = k;   //@ compare
      }
      int end = i + words.get(best).length(), next = Math.min(n, end + 1);
      slips.add(best + text.substring(end, next));        //@ send
      words.add(text.substring(i, next));                 //@ list
      i = end + 1;
    }
    return slips.toArray(new String[0]);                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> writeSlips(const string& text) {
  vector<string> words = {""}, slips;                     //@ begin
  int i = 0, n = text.size();
  while (i < n) {
    int best = 0;
    for (int k = 1; k < (int)words.size(); k++) {
      bool longer = words[k].size() > words[best].size();
      if (longer && text.compare(i, words[k].size(), words[k]) == 0) best = k;   //@ compare
    }
    int end = i + words[best].size();
    slips.push_back(to_string(best) + text.substr(end, 1));   //@ send
    words.push_back(text.substr(i, end + 1 - i));         //@ list
    i = end + 1;
  }
  return slips;                                           //@ end
}
`,
      },
    },
    {
      id: 'slips-as-a-tree',
      name: 'Let the slips themselves show the way',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter takes one look into a map. A key is a number and a letter, never a whole word. The map gets one entry for each slip.',
      idea: [
        'Every word on the list was made from an older word plus one letter. So with “hah” its beginning “ha” is on the list as well, and “h” too. Turned round: if “ah” is missing, nothing that begins with “ah” can be there. So read letter by letter and stop at the first word that is missing.',
        'Now draw each word below the word it was made from. That gives a tree, with the empty word 0 on top, and reading a letter is one step down.',
        'Which step leads from word 3 with the letter h? The slip `3h` made that word. So **the slips are the steps** of the tree, and no other drawing of it is needed. Keep a map that says which number the word of each slip got.',
        'For each letter write the slip: the number of the word you are at, plus the letter. If this slip was sent before, go to its word and read on. If not, send it, note its number, and begin again at 0.',
      ],
      right: 'The way down from 0 spells the rest of the text letter by letter, so the word reached at the end does fit. It is the longest one, because a longer one would have its next beginning on the list too, and then the step would exist. A new slip and a missing step are the same thing. So each slip is sent only once, and both sides give it the same number.',
      use: 'Always. The same tree in a more compact form is found in tools that pack files, since the next step costs the same however long the words get.',
      views: { text: { type: 'row', label: 'the text to send', index: false }, tree: { type: 'tree', label: 'the words as a tree, with their numbers' }, slips: { type: 'items', label: 'slips sent' } },
      *steps({ text }) {
        const n = text.length, number = new Map(), slips = [], cells = [''], kids = [[]], words = ['']
        const way = (k) => { const out = [k]; while (out.at(-1)) out.push(kids.findIndex((x) => x.includes(out.at(-1)))); return out }
        const draw = (at, say, i, here, tone, spot, look = {}) => ({ at, say, vars: { here }, text: { cells: text, tone }, tree: { cells, kids, notes: Object.fromEntries(cells.map((_, k) => [k, String(k)])), tone: { ...look, now: spot === null ? [] : [spot] } }, slips: { cells: slips, tone: {} } })
        let here = 0, start = 0
        yield draw('begin', 'Wanted are the slips. The words will hang in a tree, each one below the word it was made from. So far there is only the empty word, number 0.', 0, 0, {}, 0)
        for (const [i, letter] of [...text].entries()) {
          const slip = `${here}${letter}`, old = here
          if (number.has(slip)) {
            here = number.get(slip)
            yield draw('known', `${letter} from word ${old}: slip ${slip} was sent before and made word ${here}, ${quote(words[here])}. So go down to it.`, i, here, { kept: range(0, start), pair: range(start, i + 1) }, here, { pair: way(here).slice(1) })
            continue
          }
          slips.push(slip)
          number.set(slip, slips.length)
          cells.push(letter); kids.push([]); kids[old].push(slips.length); words.push(words[old] + letter)
          const step = draw(['send', 'list'], `${letter} from word ${old}: there is no slip ${slip} yet, so send it. ${quote(words.at(-1))} is word ${slips.length}. Back to 0.`, i, 0, { kept: range(0, start), pair: range(start, i), good: [i] }, 0, { pair: old ? way(old).filter((k) => k) : [], good: [slips.length] })
          step.slips.tone = { good: [slips.length - 1] }
          yield step
          here = 0
          start = i + 1
        }
        if (here) {
          slips.push(String(here))
          const step = draw('rest', `The text is over at word ${here}, ${quote(words[here])}. No letter follows, so send the number ${here} alone.`, n, here, { kept: range(0, start), pair: range(start, n) }, here, { pair: way(here).slice(1) })
          step.slips.tone = { good: [slips.length - 1] }
          yield step
        }
        yield { ...draw('end', `${lettersOf(n)} went out on ${slipsOf(slips.length)}, with one look for each letter. No word was ever compared or copied.`, n, 0, { kept: range(0, n) }, null), vars: {} }
        return slips
      },
      code: {
        python: `
def write_slips(text):
    number, slips, here = {}, [], 0                       #@ begin
    for letter in text:
        slip = f"{here}{letter}"
        if slip in number:
            here = number[slip]                           #@ known
        else:
            slips.append(slip)                            #@ send
            number[slip] = len(slips)                     #@ list
            here = 0
    if here:
        slips.append(str(here))                           #@ rest
    return slips                                          #@ end
`,
        js: `
function writeSlips(text) {
  const number = new Map(), slips = [];                   //@ begin
  let here = 0;
  for (const letter of text) {
    const slip = here + letter;
    if (number.has(slip)) {
      here = number.get(slip);                            //@ known
    } else {
      slips.push(slip);                                   //@ send
      number.set(slip, slips.length);                     //@ list
      here = 0;
    }
  }
  if (here) {
    slips.push(String(here));                             //@ rest
  }
  return slips;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] writeSlips(String text) {
    Map<String, Integer> number = new HashMap<>();        //@ begin
    List<String> slips = new ArrayList<>();
    int here = 0;
    for (char letter : text.toCharArray()) {
      String slip = "" + here + letter;
      if (number.containsKey(slip)) {
        here = number.get(slip);                          //@ known
      } else {
        slips.add(slip);                                  //@ send
        number.put(slip, slips.size());                   //@ list
        here = 0;
      }
    }
    if (here > 0) {
      slips.add("" + here);                               //@ rest
    }
    return slips.toArray(new String[0]);                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> writeSlips(const string& text) {
  unordered_map<string, int> number;                      //@ begin
  vector<string> slips;
  int here = 0;
  for (char letter : text) {
    string slip = to_string(here) + letter;
    if (number.count(slip)) {
      here = number[slip];                                //@ known
    } else {
      slips.push_back(slip);                              //@ send
      number[slip] = slips.size();                        //@ list
      here = 0;
    }
  }
  if (here) {
    slips.push_back(to_string(here));                     //@ rest
  }
  return slips;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first word of the list that fits, not the longest',
      js: `
function writeSlips(text) {
  const words = [], slips = [];
  for (let i = 0; i < text.length;) {
    const k = words.findIndex((word) => text.startsWith(word, i));
    const end = i + (k < 0 ? 0 : words[k].length);
    slips.push(k + 1 + text.slice(end, end + 1));
    words.push(text.slice(i, end + 1));
    i = end + 1;
  }
  return slips;
}
`,
    },
    {
      name: 'Loses the last piece when no letter follows it',
      js: `
function writeSlips(text) {
  const number = new Map(), slips = [];
  let here = 0;
  for (const letter of text) {
    const slip = here + letter;
    if (number.has(slip)) here = number.get(slip);
    else { slips.push(slip); number.set(slip, slips.length); here = 0; }
  }
  return slips;
}
`,
    },
    {
      name: 'Numbers the words from 0, so 0 means two things',
      js: `
function writeSlips(text) {
  const words = [], slips = [];
  for (let i = 0; i < text.length;) {
    let best = -1;
    words.forEach((word, k) => { if (text.startsWith(word, i) && (best < 0 || word.length > words[best].length)) best = k; });
    const end = i + (best < 0 ? 0 : words[best].length);
    slips.push((best < 0 ? 0 : best) + text.slice(end, end + 1));
    words.push(text.slice(i, end + 1));
    i = end + 1;
  }
  return slips;
}
`,
    },
    {
      name: 'Puts only the new letter on the list, not the word with it',
      js: `
function writeSlips(text) {
  const words = [], slips = [];
  for (let i = 0; i < text.length; i += 2) {
    const k = words.indexOf(text[i]);
    if (k < 0) { slips.push('0' + text[i]); words.push(text[i]); i--; continue; }
    slips.push(k + 1 + (text[i + 1] ?? ''));
    words.push(text[i + 1]);
  }
  return slips;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the first word that fits', text: 'Short words are older, so they stand further up in the list. With “h” and “ha” on it the rest “hahaha” begins with both, and only the longest one counts. Otherwise the pieces never grow beyond two letters.', wrong: 'Takes the first word of the list that fits, not the longest', shows: { text: 'hahahahaha' } },
    { title: 'Forgetting the end of the text', text: 'A slip goes out when a letter leads to a new word. If the text is over before that happens, a known word is left in the hand. It still has to be sent, as a number without a letter.', wrong: 'Loses the last piece when no letter follows it', shows: { text: 'oo' } },
    { title: 'Numbering from 0', text: 'If the first word has the number 0, nobody can tell “no word fits” from “the first word fits”. The empty word takes the 0, and the real ones begin at 1.', wrong: 'Numbers the words from 0, so 0 means two things', shows: { text: 'zzzzzz' } },
    { title: 'Writing down too little', text: 'The new word is the old one plus the letter. Whoever lists only the letter gets the same single letters again and again, and no piece ever gets longer than two.', wrong: 'Puts only the new letter on the list, not the word with it', shows: { text: 'zzzzzz' } },
    { title: 'Using the words as keys of the map', text: 'That works too, but each letter then builds and compares a text as long as the piece so far. In a text of equal letters the pieces grow to over 300 letters. A number and one letter are enough, because the number stands for the whole word.' },
  ],
  questions: [
    { q: 'How does the other side read the slips?', a: 'It keeps the same list. For 3h it looks up word 3, adds h, writes the result to the text and also to the end of its list. When a slip names a word, the slip that made this word has arrived before. So nothing is missing.' },
    { q: 'How much does this save?', a: 'It depends on how often things come back. 50,000 equal letters go out on 316 slips, because each piece is one letter longer than the last: 1 + 2 + … + 315 = 49,770, and one more slip takes the rest. Letters without any order save little or nothing, since a slip needs room for the number as well.' },
    { q: 'Is this how zip files work?', a: 'The idea is the same: name what came before instead of writing it again. Zip uses the older brother of this method, which points back into the text by a distance and a length. The method with the growing list became known through the GIF picture format, there without the extra letter.' },
    { q: 'What happens when the list gets too long?', a: 'Programs set a limit, for example 4,096 words. Then they either stop adding words or empty the list and begin again. Both sides follow the same rule, so they stay in step.' },
    { q: 'Is the longest word always the best choice?', a: 'For the single slip yes, for the whole text not always. Sometimes a shorter piece now allows a much longer one next. But looking ahead costs time, and with the simple rule the savings get close to the best possible for long texts.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'shorten-runs-of-letters', 'last-letters-of-the-sorted-turns'],
}
