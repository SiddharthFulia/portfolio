const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lettersOf = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`
const tally = (word) => { const count = {}; for (const c of word) count[c] = (count[c] ?? 0) + 1; return count }
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 204,
  title: 'Where a shuffled word hides',
  also: ['anagram search', 'find all anagrams in a string', 'permutation in string', 'find a permutation of a pattern'],
  level: 'medium',
  sections: ['hashing'],
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find every place in a text where a given word begins, with its letters in any order.',

  task: [
    'Wooden letters lie on a conveyor belt, and `belt` names them from left to right. An arm lifts as many neighbouring letters at once as `word` has. Afterwards you may lay them in any order.',
    'Return all places where the arm can grab so that `word` can be laid with nothing missing and nothing left over. A place is the number of the first letter it lifts, counted from 0, and the places go from left to right. If there is none, return an empty list.',
  ],
  call: {
    name: 'hidingPlaces',
    takes: {
      belt: { type: 'string', label: 'Belt', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 100000, most: 10 },
      word: { type: 'string', label: 'Word', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 50000, most: 10 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { belt: 'nosoonsnoo', word: 'soon' }, out: [0, 2, 3, 6], why: '“noso”, “soon”, “oons” and “snoo” each have one s, one n and two o. “onsn” at place 4 has the same three kinds of letters, but only one o.' },
    { in: { belt: 'eeee', word: 'ee' }, out: [0, 1, 2], why: 'The arm may grab at every place that has another e behind it. The three grabs overlap, and each of them counts.' },
    { in: { belt: 'acbbca', word: 'bb' }, out: [2], why: 'Two b lie side by side only once. The letters a and c stand on either side of b in the alphabet, but together they do not make two of them.' },
    { in: { belt: 'am', word: 'mama' }, out: [], why: 'The belt has fewer letters than the word, so nothing fits.' },
  ],
  limits: [
    { is: '1 to 100,000 letters on the belt', so: 'There are nearly as many places to try as there are letters.' },
    { is: '1 to 50,000 letters in the word', so: 'Reading 50,000 letters again at each of 50,000 places makes 2.5 billion steps.' },
    { is: 'Small letters from a to z, 26 different ones', so: 'The letters of a word fit into 26 counts, whatever its length.', met: ({ belt }) => new Set(belt).size === 26 },
  ],
  hints: [
    'The order inside the word does not matter. What is left of a word when you forget the order?',
    'How many letters change when the arm moves by one place? What does that mean for the counts?',
    'You can also let a window grow only as long as it holds no letter too often. What do you know when it is as long as the word?',
  ],
  asks: {
    views: { belt: { type: 'row', label: 'belt' }, word: { type: 'row', label: 'word', index: false } },
    *steps({ belt, word }) {
      const draw = (say, tone = {}, grab, below = {}) => ({ say, belt: { cells: belt, tone, span: grab ? { grab } : {} }, word: { cells: word, tone: below } })
      yield draw('Ten letters lie on the belt, and the arm lifts four neighbours at a time. We look for the places where these are the letters of “soon”.')
      yield draw('At place 2 it lifts “soon” as it stands. That fits.', { good: [2, 3, 4, 5] }, [2, 5], { good: [0, 1, 2, 3] })
      yield draw('At place 0 it lifts n, o, s, o. In another order that is “soon” as well, so place 0 counts too.', { good: [0, 1, 2, 3] }, [0, 3], { good: [0, 1, 2, 3] })
      yield draw('At place 4 it lifts o, n, s, n. There is an n too many and an o is missing, so this does not count.', { pair: [4, 5, 6], bad: [7] }, [4, 7], { pair: [0, 1, 3], bad: [2] })
      yield draw('Grabs may share letters. The places 2 and 3 both fit, and they share three letters.', { good: [3, 4, 5, 6], pair: [2] }, [3, 6], { good: [0, 1, 2, 3] })
      yield draw('Asked for are all places where a grab can begin: 0, 2, 3 and 6.', { good: [0, 2, 3, 6] })
    },
  },
  cases: [
    { name: 'The whole belt is the word', in: { belt: 'stone', word: 'notes' } },
    { name: 'A word of one letter', in: { belt: 'banana', word: 'a' } },
    { name: 'The right kinds, the wrong number', in: { belt: 'abbabb', word: 'aab' } },
    { name: 'Neighbours in the alphabet', in: { belt: 'bdcccb', word: 'ccc' } },
    { name: 'Every place overlaps the next', in: { belt: 'abababa', word: 'ab' } },
    { name: 'Only at the very end', in: { belt: 'bbbbcab', word: 'abc' } },
    { name: 'A foreign letter in the middle', in: { belt: 'abcxcba', word: 'cab' } },
    { name: 'One letter short', in: { belt: 'tea', word: 'team' } },
    { name: 'All 26 letters', in: { belt: 'zyxwvutsrqponmlkjihgfedcbazy', word: 'abcdefghijklmnopqrstuvwxyz' } },
    { name: 'The text is shorter than the word', in: { belt: 'a', word: 'ab' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => {
    const letters = r.pick(['ab', 'abc', 'abc', 'abcd']), belt = r.word(n, n > 10 ? 'ab' : letters), m = n > 10 ? n >> 3 : r.int(1, Math.min(4, n)), at = r.int(0, n - m)
    return { belt, word: n <= 10 && r.chance(0.3) ? r.word(m, letters) : r.shuffle([...belt.slice(at, at + m)]).join('') }
  },
  worst: (n) => ({ belt: 'e'.repeat(n), word: 'e'.repeat(Math.max(1, n >> 1)) }),

  approaches: [
    {
      id: 'count-each-grab',
      name: 'Check the letters of every grab',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'n is the length of the belt, m that of the word. At each of the n − m + 1 places up to m letters are looked at. Beside the answer, only 26 counts are kept.',
      idea: [
        'Write down how often the word needs each letter. At every place, take a fresh copy of this list and go through the letters the arm would lift. Strike each one off the list.',
        'If a letter is not on the list, or no longer, this place is out. If all m letters could be struck off, it goes into the answer.',
      ],
      right: 'The grab and the list have the same number of letters. If every lifted letter finds its entry, then no entry is left over, and the word can be laid. If one does not find an entry, it is too many, and the word cannot be laid without a rest.',
      use: 'For short words. The check mostly ends after a few letters, so it is often quicker than the worst case says.',
      views: { belt: { type: 'row', label: 'belt' }, list: { type: 'map', label: 'letters still on the list' }, places: { type: 'set', label: 'places found' } },
      *steps({ belt, word }) {
        const n = belt.length, m = word.length, places = [], need = tally(word)
        yield { at: 'need', say: `The word needs ${listed(Object.entries(need).map(([c, k]) => `${k} ${c}`))}.${m > n ? ' The belt is shorter than the word, so there is no place to try.' : ''}`, vars: { m }, belt: { cells: belt }, list: { pairs: Object.entries(need) }, places: { cells: places } }
        for (let start = 0; start + m <= n; start++) {
          const list = { ...need }
          let i = start
          while (i < start + m && list[belt[i]]) { list[belt[i]]--; i++ }
          const fits = i === start + m, c = belt[i]
          if (fits) places.push(start)
          yield {
            at: ['strike', ...(i > start ? ['off'] : []), ...(fits ? ['hit'] : [])],
            say: fits ? `“${belt.slice(start, i)}” strikes everything off the list. Place ${start} goes into the answer.` : `From place ${start}: ${i > start ? `${[...belt.slice(start, i)].join(', ')} can be struck off, but the ${c} at place ${i}` : `the ${c}`} is ${need[c] ? 'no longer' : 'not'} on the list. Out.`,
            vars: { start, m }, belt: { cells: belt, at: { start }, span: { grab: [start, start + m - 1] }, tone: { [fits ? 'good' : 'pair']: range(start, i), bad: fits ? [] : [i] } }, list: { pairs: Object.entries(list) }, places: { cells: places, tone: { good: fits ? [start] : [] } },
          }
        }
        yield { at: 'end', say: places.length ? `Every place has been tried. The arm can grab at ${listed(places)}.` : 'No place fits, so the list stays empty.', vars: { m }, belt: { cells: belt, tone: { good: places } }, list: { pairs: Object.entries(need) }, places: { cells: places } }
        return places
      },
      code: {
        python: `
def hiding_places(belt, word):
    m = len(word)
    need = {}                                      #@ need
    for letter in word:                            #@ need
        need[letter] = need.get(letter, 0) + 1     #@ need
    places = []
    for start in range(len(belt) - m + 1):
        rest = dict(need)
        i = start
        while i < start + m and rest.get(belt[i], 0) > 0:   #@ strike
            rest[belt[i]] -= 1                     #@ off
            i += 1                                 #@ off
        if i == start + m:                         #@ hit
            places.append(start)                   #@ hit
    return places                                  #@ end
`,
        js: `
function hidingPlaces(belt, word) {
  const m = word.length, code = (text, i) => text.charCodeAt(i) - 97;
  const need = Array(26).fill(0);                  //@ need
  for (let i = 0; i < m; i++) need[code(word, i)]++;   //@ need
  const places = [];
  for (let start = 0; start + m <= belt.length; start++) {
    const rest = [...need];
    let i = start;
    while (i < start + m && rest[code(belt, i)] > 0) {   //@ strike
      rest[code(belt, i)]--;                       //@ off
      i++;                                         //@ off
    }
    if (i === start + m) places.push(start);       //@ hit
  }
  return places;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> hidingPlaces(String belt, String word) {
    int m = word.length();
    int[] need = new int[26];                      //@ need
    for (int i = 0; i < word.length(); i++) need[word.charAt(i) - 'a']++;   //@ need
    List<Integer> places = new ArrayList<>();
    for (int start = 0; start + m <= belt.length(); start++) {
      int[] rest = need.clone();
      int i = start;
      while (i < start + m && rest[belt.charAt(i) - 'a'] > 0) {   //@ strike
        rest[belt.charAt(i) - 'a']--;              //@ off
        i++;                                       //@ off
      }
      if (i == start + m) places.add(start);       //@ hit
    }
    return places;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> hidingPlaces(const string& belt, const string& word) {
  int n = belt.size(), m = word.size();
  vector<int> need(26), places;                    //@ need
  for (char c : word) need[c - 'a']++;             //@ need
  for (int start = 0; start + m <= n; start++) {
    vector<int> rest = need;
    int i = start;
    while (i < start + m && rest[belt[i] - 'a'] > 0) {   //@ strike
      rest[belt[i] - 'a']--;                       //@ off
      i++;                                         //@ off
    }
    if (i == start + m) places.push_back(start);   //@ hit
  }
  return places;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-the-differences',
      name: 'Slide the arm and keep the differences',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each step of the arm changes two counts, and `wrong` is brought up to date in the same moment. The length of the word plays no part any more.',
      idea: [
        'When the arm moves by one place, one letter comes in on the right and one goes out on the left. All others stay. So change two counts instead of counting anew.',
        'For each letter keep the difference: how many are in the grab, less how many the word needs. Below 0 some are missing, above 0 there are too many, and 0 is right.',
        'To avoid looking through all differences each time, keep in `wrong` how many of them are not 0. When it is 0, the grab fits.',
      ],
      right: 'The differences are right for the first grab, and each step corrects exactly the two letters that changed. So they are right for every grab. All of them are 0 just when the grab has each letter as often as the word. A grab that is not full yet has too few letters, so at least one difference is below 0.',
      use: 'The way for windows of a fixed length. It works in the same manner for numbers, or for “at most two letters may be wrong”.',
      views: { belt: { type: 'row', label: 'belt' }, diff: { type: 'map', label: 'in the grab less needed' }, places: { type: 'set', label: 'places found' } },
      *steps({ belt, word }) {
        const n = belt.length, m = word.length, places = [], diff = {}
        for (const c of word) diff[c] = (diff[c] ?? 0) - 1
        let wrong = Object.keys(diff).length
        const off = () => Object.keys(diff).filter((c) => diff[c]), change = (c, by) => { if (!diff[c]) wrong++; diff[c] = (diff[c] ?? 0) + by; if (!diff[c]) wrong-- }
        const all = () => ({ pairs: Object.entries(diff), tone: { bad: off(), good: Object.keys(diff).filter((c) => !diff[c]) } })
        yield { at: 'begin', say: `The grab is empty, so all ${lettersOf(m)} of the word are missing. ${wrong} ${wrong === 1 ? 'difference is' : 'differences are'} not 0.`, vars: { wrong }, belt: { cells: belt }, diff: all(), places: { cells: places } }
        for (let right = 0; right < n; right++) {
          const c = belt[right], start = right - m + 1, out = belt[start - 1]
          change(c, 1)
          if (start > 0) change(out, -1)
          const fits = wrong === 0, full = start >= 0
          if (fits) places.push(start)
          const moved = start > 0 ? (out === c ? `The ${c} comes in and another ${c} goes out, so no count changes.` : `The ${c} comes in, the ${out} at place ${start - 1} goes out.`) : `The ${c} comes in.`
          yield {
            at: ['enter', ...(start > 0 ? ['leave'] : []), ...(fits ? ['hit'] : [])],
            say: `${moved} ${fits ? `All differences are 0, so place ${start} fits.` : full ? `Not 0: ${off().map((x) => `${x} (${diff[x] > 0 ? '+' : '−'}${Math.abs(diff[x])})`).join(', ')}.` : `The grab has ${lettersOf(right + 1)}, it is not full yet.`}`,
            vars: { right, wrong }, belt: { cells: belt, at: { right }, span: { grab: [Math.max(0, start), right] }, tone: { gone: range(0, start - 1), bad: start > 0 ? [start - 1] : [], [fits ? 'good' : 'pair']: range(Math.max(0, start), right + 1) } }, diff: all(), places: { cells: places, tone: { good: fits ? [start] : [] } },
          }
        }
        yield { at: 'end', say: places.length ? `The arm stands at the end of the belt. It could grab at ${listed(places)}.` : 'The belt ends, and the differences were never all 0.', vars: { wrong }, belt: { cells: belt, tone: { good: places } }, diff: all(), places: { cells: places } }
        return places
      },
      code: {
        python: `
def hiding_places(belt, word):
    diff = {}
    for letter in word:                            #@ begin
        diff[letter] = diff.get(letter, 0) - 1     #@ begin
    wrong = len(diff)                              #@ begin

    def change(letter, by):
        nonlocal wrong
        before = diff.get(letter, 0)
        diff[letter] = before + by
        wrong += (before + by != 0) - (before != 0)

    places = []
    for right, letter in enumerate(belt):
        change(letter, 1)                          #@ enter
        if right >= len(word):
            change(belt[right - len(word)], -1)    #@ leave
        if wrong == 0:                             #@ hit
            places.append(right - len(word) + 1)   #@ hit
    return places                                  #@ end
`,
        js: `
function hidingPlaces(belt, word) {
  const diff = {}, places = [], m = word.length;
  let wrong = 0;
  const change = (letter, by) => {
    const before = diff[letter] ?? 0, after = before + by;
    diff[letter] = after;
    if (before === 0) wrong++;
    if (after === 0) wrong--;
  };
  for (const letter of word) change(letter, -1);   //@ begin
  for (let right = 0; right < belt.length; right++) {
    change(belt[right], 1);                        //@ enter
    if (right >= m) change(belt[right - m], -1);   //@ leave
    if (wrong === 0) places.push(right - m + 1);   //@ hit
  }
  return places;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] diff;
  static int wrong;

  static void change(char letter, int by) {
    int before = diff[letter - 'a'], after = before + by;
    diff[letter - 'a'] = after;
    if (before == 0) wrong++;
    if (after == 0) wrong--;
  }

  static List<Integer> hidingPlaces(String belt, String word) {
    diff = new int[26];
    wrong = 0;
    int m = word.length();
    for (int i = 0; i < word.length(); i++) change(word.charAt(i), -1);   //@ begin
    List<Integer> places = new ArrayList<>();
    for (int right = 0; right < belt.length(); right++) {
      change(belt.charAt(right), 1);               //@ enter
      if (right >= m) change(belt.charAt(right - m), -1);   //@ leave
      if (wrong == 0) places.add(right - m + 1);   //@ hit
    }
    return places;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> hidingPlaces(const string& belt, const string& word) {
  int n = belt.size(), m = word.size(), wrong = 0;
  vector<int> diff(26), places;
  auto change = [&](char letter, int by) {
    int before = diff[letter - 'a'], after = before + by;
    diff[letter - 'a'] = after;
    if (before == 0) wrong++;
    if (after == 0) wrong--;
  };
  for (char c : word) change(c, -1);               //@ begin
  for (int right = 0; right < n; right++) {
    change(belt[right], 1);                        //@ enter
    if (right >= m) change(belt[right - m], -1);   //@ leave
    if (wrong == 0) places.push_back(right - m + 1);   //@ hit
  }
  return places;                                   //@ end
}
`,
      },
    },
    {
      id: 'only-what-is-needed',
      name: 'Let in only letters that are still needed',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every letter comes into the window once and goes out at most once. So the inner loop makes at most n rounds in all.',
      idea: [
        'Think of the word as a supply: a letter that comes into the window is taken from it, a letter that goes out is put back.',
        'If the supply of the new letter falls below 0, the window holds it too often. Then letters go out on the left until it is back at 0. A letter that is not in the word drives everything out, itself included.',
        'So the window never holds a letter too often. When it is as long as the word, it has to be the word, shuffled.',
      ],
      right: 'A window of m letters in which none is too many cannot lack one either, because the word has m letters too. So every place found is right. None is missed: when `right` reaches the end of a grab that fits, nothing between its start and `right` is too many. So `left` never had a reason to go past that start, and it cannot stand before it, or the window would have more letters than the supply.',
      use: 'The shortest code of the three. You need no fixed window here, and the same loop finds the longest piece that can be laid with a given set of letters.',
      views: { belt: { type: 'row', label: 'belt' }, supply: { type: 'map', label: 'supply' }, places: { type: 'set', label: 'places found' } },
      *steps({ belt, word }) {
        const n = belt.length, m = word.length, places = [], supply = tally(word)
        let left = 0
        const draw = (at, say, right, tone, chips = {}, found = []) => ({ at, say, vars: { left, right, m }, belt: { cells: belt, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, supply: { pairs: Object.entries(supply), tone: chips }, places: { cells: places, tone: { good: found } } })
        yield { at: 'begin', say: `The supply holds the letters of the word: ${listed(Object.entries(supply).map(([c, k]) => `${k} ${c}`))}.`, vars: { left, m }, belt: { cells: belt }, supply: { pairs: Object.entries(supply) }, places: { cells: places } }
        for (let right = 0; right < n; right++) {
          const c = belt[right], known = c in supply
          supply[c] = (supply[c] ?? 0) - 1
          if (supply[c] < 0) {
            yield draw('take', known ? `The ${c} at place ${right} is one too many, its supply is −1. Something on the left has to go.` : `The ${c} at place ${right} is not in the word at all. No window may hold it.`, right, { bad: [right], pair: range(left, right) }, { bad: [c] })
            const from = left
            while (supply[c] < 0) { supply[belt[left]]++; left++ }
            const out = [...belt.slice(from, left)]
            yield { at: 'drop', say: `Put back ${out.length < 6 ? listed(out) : lettersOf(out.length)}. ${known ? `Now the ${c} is covered, and ${left > right ? 'the window is empty' : `the window begins at place ${left}`}.` : 'The window is empty and begins again behind it.'}`, vars: { left, right, m }, belt: { cells: belt, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, from), bad: range(from, left), pair: range(left, right + 1) } }, supply: { pairs: Object.entries(supply), tone: { pair: [...new Set(out)] } }, places: { cells: places } }
            if (right - left + 1 !== m) continue
            places.push(left)
            yield draw('hit', `It is ${m} long, as long as the word, and holds nothing too often. Place ${left} fits.`, right, { good: range(left, right + 1) }, {}, [left])
            continue
          }
          const long = right - left + 1, fits = long === m
          if (fits) places.push(left)
          yield draw(fits ? ['take', 'hit'] : 'take', `Take ${c} from the supply. The window has ${lettersOf(long)}${fits ? `, as many as the word, and none is too many. Place ${left} fits.` : `, the word has ${m}.`}`, right, { [fits ? 'good' : 'pair']: range(left, right + 1) }, { now: [c] }, fits ? [left] : [])
        }
        yield { at: 'end', say: places.length ? `The belt is through. The places are ${listed(places)}.` : 'The belt is through. The window was never as long as the word.', vars: { left, m }, belt: { cells: belt, tone: { good: places } }, supply: { pairs: Object.entries(supply) }, places: { cells: places } }
        return places
      },
      code: {
        python: `
def hiding_places(belt, word):
    supply = {}                                    #@ begin
    for letter in word:                            #@ begin
        supply[letter] = supply.get(letter, 0) + 1 #@ begin
    left = 0
    places = []
    for right, letter in enumerate(belt):
        supply[letter] = supply.get(letter, 0) - 1 #@ take
        while supply[letter] < 0:                  #@ drop
            supply[belt[left]] += 1                #@ drop
            left += 1                              #@ drop
        if right - left + 1 == len(word):          #@ hit
            places.append(left)                    #@ hit
    return places                                  #@ end
`,
        js: `
function hidingPlaces(belt, word) {
  const supply = {}, places = [];
  for (const c of word) supply[c] = (supply[c] ?? 0) + 1;   //@ begin
  let left = 0;
  for (let right = 0; right < belt.length; right++) {
    const letter = belt[right];
    supply[letter] = (supply[letter] ?? 0) - 1;    //@ take
    while (supply[letter] < 0) {                   //@ drop
      supply[belt[left]]++;                        //@ drop
      left++;                                      //@ drop
    }
    if (right - left + 1 === word.length) places.push(left);   //@ hit
  }
  return places;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> hidingPlaces(String belt, String word) {
    int[] supply = new int[26];
    for (int i = 0; i < word.length(); i++) supply[word.charAt(i) - 'a']++;   //@ begin
    List<Integer> places = new ArrayList<>();
    int left = 0;
    for (int right = 0; right < belt.length(); right++) {
      int letter = belt.charAt(right) - 'a';
      supply[letter]--;                            //@ take
      while (supply[letter] < 0) {                 //@ drop
        supply[belt.charAt(left) - 'a']++;         //@ drop
        left++;                                    //@ drop
      }
      if (right - left + 1 == word.length()) places.add(left);   //@ hit
    }
    return places;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> hidingPlaces(const string& belt, const string& word) {
  int n = belt.size(), m = word.size(), left = 0;
  vector<int> supply(26), places;
  for (char c : word) supply[c - 'a']++;           //@ begin
  for (int right = 0; right < n; right++) {
    int letter = belt[right] - 'a';
    supply[letter]--;                              //@ take
    while (supply[letter] < 0) {                   //@ drop
      supply[belt[left] - 'a']++;                  //@ drop
      left++;                                      //@ drop
    }
    if (right - left + 1 == m) places.push_back(left);   //@ hit
  }
  return places;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares which letters there are, not how often',
      js: `
function hidingPlaces(belt, word) {
  const kinds = (text) => [...new Set(text)].sort().join('');
  const places = [], m = word.length;
  for (let i = 0; i + m <= belt.length; i++) if (kinds(belt.slice(i, i + m)) === kinds(word)) places.push(i);
  return places;
}
`,
    },
    {
      name: 'Goes on behind a grab that fits, so overlapping ones are missed',
      js: `
function hidingPlaces(belt, word) {
  const key = (text) => [...text].sort().join('');
  const places = [], m = word.length;
  for (let i = 0; i + m <= belt.length; i++) if (key(belt.slice(i, i + m)) === key(word)) { places.push(i); i += m - 1; }
  return places;
}
`,
    },
    {
      name: 'Gives each letter a number and compares only the sums',
      js: `
function hidingPlaces(belt, word) {
  const sum = (text) => [...text].reduce((s, c) => s + c.charCodeAt(0), 0);
  const places = [], m = word.length;
  for (let i = 0; i + m <= belt.length; i++) if (sum(belt.slice(i, i + m)) === sum(word)) places.push(i);
  return places;
}
`,
    },
    {
      name: 'Stops one place before the last grab',
      js: `
function hidingPlaces(belt, word) {
  const key = (text) => [...text].sort().join('');
  const places = [], m = word.length;
  for (let i = 0; i < belt.length - m; i++) if (key(belt.slice(i, i + m)) === key(word)) places.push(i);
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting how often a letter is needed', text: 'A set of letters cannot tell “abb” from “aab”. The number of each letter has to agree, not only the kinds.', wrong: 'Compares which letters there are, not how often', shows: { belt: 'abb', word: 'aab' } },
    { title: 'Jumping past a grab that fits', text: 'The next one may begin a single place further, because all of them are asked for and not only those that stand apart. Move on by one place each time, whether it fits or not.', wrong: 'Goes on behind a grab that fits, so overlapping ones are missed', shows: { belt: 'abab', word: 'ab' } },
    { title: 'Squeezing the letters into one sum', text: 'With a = 1, b = 2, c = 3, both “ac” and “bb” come to 4. Equal sums are a hint, not a proof. The counts have to be compared in the end.', wrong: 'Gives each letter a number and compares only the sums', shows: { belt: 'acbb', word: 'bb' } },
    { title: 'Leaving out the last grab', text: 'The last place is `n − m`, and it belongs to the loop. When the belt is exactly as long as the word, it is even the only one.', wrong: 'Stops one place before the last grab', shows: { belt: 'pot', word: 'top' } },
    { title: 'Sorting every grab', text: 'Two shuffled words are equal once their letters are sorted, that is true. But sorting m letters anew at every place takes even longer than counting them.' },
  ],
  questions: [
    { q: 'How do I only find out whether the word occurs at all?', a: 'Stop at the first place that fits and return true. The loops stay the same, and at the end of the belt the answer is false.' },
    { q: 'Why is one number enough to see that all counts are right?', a: 'A count can only become right or wrong at the moment when it changes, and each step changes two of them. So it is enough to correct the number of wrong counts at these two moments. Nobody has to look at the others.' },
    { q: 'Can a rolling hash do this too?', a: 'Yes, with one that does not depend on the order. Give each letter a large random number and add them up. Equal sums are then very probably a match, but only the counts make it certain.' },
    { q: 'What if a word may have one wrong letter?', a: 'Take the way with the differences. One wrong letter means that one difference is +1 and another one is −1. So keep the sum of all positive differences. As soon as the grab is full, accept it whenever this sum is at most 1.' },
    { q: 'Does it work with any characters, not only a to z?', a: 'With a map for the counts, yes. In Python the code already uses one. In the other languages put a map wherever there are 26 numbers.' },
  ],
  related: ['smallest-window-with-all-letters', 'same-letters-in-another-order', 'group-words-with-the-same-letters'],
}
