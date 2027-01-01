const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (word) => [...word].sort().join('')
const together = (words) => (words.length < 2 ? words.join() : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const pairs = (groups) => [...groups].map(([key, words]) => [key, words.join(', ')])
// Words of four different letters, no two of them with the same four.
const fours = (n) => {
  const out = [], abc = 'zyxwvutsrqponmlkjihgfedcba'
  for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) for (let c = b + 1; c < 26; c++) for (let d = c + 1; d < 26 && out.length < n; d++) out.push(abc[a] + abc[b] + abc[c] + abc[d])
  return out
}

export default {
  rank: 39,
  title: 'Group words with the same letters',
  also: ['group anagrams', 'anagram classes', 'canonical form'],
  level: 'medium',
  sections: ['strings'],
  tags: ['hash map', 'sorting', 'counting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Put all words that are made of the same letters into one group, without comparing them with each other.',

  task: [
    'You get a list of `words`. Two words belong together when each can be laid with the letters of the other: the same letters, each equally often, in any order.',
    'Return a list of groups that holds every word of the input. A word without a partner forms a group of its own, and a word that is given twice stands in its group twice. The order of the groups and of the words in them does not matter.',
  ],
  call: {
    name: 'groupWords',
    takes: { words: { type: 'string[]', label: 'Words', least: 1, upTo: 10000, most: 8 } },
    gives: 'string[][]',
    valid: ({ words }) => (words.some((w) => !/^[a-z]{1,100}$/.test(w)) ? 'Words: 1 to 100 small letters from a to z in each.' : undefined),
  },
  examples: [
    { in: { words: ['gum', 'too', 'low', 'mug', 'tot', 'owl'] }, out: [['gum', 'mug'], ['too'], ['tot'], ['low', 'owl']], why: '“too” and “tot” both use t and o, but one has two o and the other two t. So each of them stays alone.' },
    { in: { words: ['arc', 'car', 'arc'] }, out: [['arc', 'car', 'arc']], why: 'All three are made of a, c and r. The word that was given twice is listed twice.' },
    { in: { words: ['ink'] }, out: [['ink']], why: 'A single word is a group as well.' },
  ],
  limits: [
    { is: '1 to 10,000 words', so: 'If no two belong together, comparing all of them takes 50 million comparisons of two words.' },
    { is: '1 to 100 letters in each word', so: 'Whatever you do with a word costs up to 100 steps, so do it once per word and not once per pair.', met: ({ words }) => words.some((w) => w.length === 100) && words.some((w) => w.length === 1) },
    { is: 'Only the small letters a to z', so: '26 counters describe the letters of any word.' },
  ],
  hints: [
    'For each new word you look for the group it belongs to. How could you find that group without looking into every one?',
    'Give each word a label that depends on its letters but not on their order. What would two words of the same group then have in common?',
    'Use the label as the key of a map and the list of words as the value. Two good labels: the letters in alphabetical order, or how often each letter occurs.',
  ],
  asks: {
    views: { words: { type: 'row', label: 'words' }, groups: { type: 'grid', label: 'groups' } },
    *steps({ words }) {
      yield { say: `You get a list of ${words.length} words.`, words: { cells: words } }
      yield { say: 'gum and mug use the same letters g, m and u. They belong in one group.', words: { cells: words, tone: { good: [0, 3] } }, groups: { rows: [['gum', 'mug']], tone: { good: [[0, 0], [0, 1]] } } }
      yield { say: 'too and tot use the same two letters, but too has two o and tot has two t. They do not belong together.', words: { cells: words, tone: { bad: [1, 4] } }, groups: { rows: [['gum', 'mug'], ['too'], ['tot']], tone: { bad: [[1, 0], [2, 0]] } } }
      yield { say: 'low and owl form the next group.', words: { cells: words, tone: { good: [2, 5] } }, groups: { rows: [['gum', 'mug'], ['too'], ['tot'], ['low', 'owl']], tone: { good: [[3, 0], [3, 1]] } } }
      yield { say: 'Asked for are all groups, also those with one word. In which order they are listed does not matter.', words: { cells: words }, groups: { rows: [['gum', 'mug'], ['too'], ['tot'], ['low', 'owl']], tone: {} } }
    },
  },
  cases: [
    { name: 'Same letters, other numbers', in: { words: ['aab', 'abb', 'aba', 'bba'] } },
    { name: 'No two belong together', in: { words: ['cup', 'pen', 'jam'] } },
    { name: 'All in one group', in: { words: ['nab', 'ban', 'abn', 'bna'] } },
    { name: 'One letter, different lengths', in: { words: ['a', 'aaa', 'aa', 'a'] } },
    { name: 'One a and eleven b, and the reverse', in: { words: ['abbbbbbbbbbb', 'aaaaaaaaaaab'] } },
    { name: 'Eleven c and one d, and the reverse', in: { words: ['cccccccccccd', 'dc', 'dddddddddddc'] } },
    { name: 'A word of 100 letters', in: { words: ['b', 'ab', 'ba', 'c', 'cc', 'e', 'f', 'abc', 'ab'.repeat(50), 'ba'.repeat(50)] } },
  ],
  large: [1000, 10000],
  same: 'any order inside too',
  random(r, n = r.int(1, 8)) {
    const words = [], many = n > 20, abc = many ? 'abcdefghijklmnopqrstuvwxyz' : 'abot'
    while (words.length < n) {
      if (many && r.chance(0.01)) words.push(r.pick(['abbbbbbbbbbb', 'aaaaaaaaaaab', r.word(100, abc)]))
      else words.push(words.length && r.chance(0.5) ? r.shuffle([...r.pick(words)]).join('') : r.word(many ? r.int(3, 9) : r.int(1, 4), abc))
    }
    return { words }
  },
  worst: (n) => ({ words: fours(n) }),

  approaches: [
    {
      id: 'every-group',
      name: 'Compare with every group',
      time: 'O(n² · k)', space: 'O(n)',
      growth: false,
      cost: 'k is the length of a word. If no two words belong together, the last one is compared with n − 1 groups, and each comparison counts the letters of two words.',
      idea: [
        'Take the words one after the other. Compare the letters of the new word with the first word of each group so far.',
        'If they match, the word joins that group. If it matches none, it opens a new one.',
      ],
      right: 'All words of a group have the same letters, so the first one speaks for the whole group. Two groups never have the same letters, because the second one would only have been opened if its word had matched no group before it. So each word finds its one right group or shows that there is none yet.',
      use: 'When there are only a few groups, or when you can tell whether two things match but cannot give them a label.',
      views: { words: { type: 'row', label: 'words' }, groups: { type: 'map', label: 'groups: number → words' } },
      *steps({ words }) {
        const groups = [], drawn = () => groups.map((g, i) => [`${i}`, g.join(', ')])
        yield { at: 'begin', say: 'There are no groups yet.', words: { cells: words }, groups: { pairs: drawn() } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], look = (tone) => ({ cells: words, at: { word: i }, tone: { gone: range(0, i), ...tone } })
          let g = 0
          while (g < groups.length && inOrder(groups[g][0]) !== inOrder(word)) {
            const first = groups[g][0]
            yield { at: 'compare', say: `Does ${word} have the letters of ${first}? No${new Set(first + word).size === new Set(first).size && new Set(first).size === new Set(word).size ? ', the same ones, but not equally often' : ''}.`, vars: { word, g }, words: look({ now: [i] }), groups: { pairs: drawn(), tone: { bad: [`${g}`] } } }
            g++
          }
          if (g < groups.length) {
            yield { at: 'compare', say: `Does ${word} have the letters of ${groups[g][0]}? Yes, all of them equally often.`, vars: { word, g }, words: look({ good: [i] }), groups: { pairs: drawn(), tone: { good: [`${g}`] } } }
            groups[g].push(word)
            yield { at: 'join', say: `So ${word} joins group ${g}.`, vars: { word, g }, words: look({ kept: [i] }), groups: { pairs: drawn(), tone: { good: [`${g}`] } } }
          } else {
            groups.push([word])
            yield { at: 'open', say: g ? g === 1 ? `There is no other group, so ${word} opens group 1.` : `${word} fits into none of the ${g} groups. It opens group ${g}.` : `${word} is the first word and opens group 0.`, vars: { word }, words: look({ kept: [i] }), groups: { pairs: drawn(), tone: { now: [`${g}`] } } }
          }
        }
        yield { at: 'end', say: `Every word has its place. There ${groups.length === 1 ? 'is one group' : `are ${groups.length} groups`}.`, words: { cells: words, tone: { kept: range(0, words.length) } }, groups: { pairs: drawn() } }
        return groups
      },
      code: {
        python: `
def same_letters(a, b):
    if len(a) != len(b):
        return False
    count = [0] * 26
    for x, y in zip(a, b):
        count[ord(x) - 97] += 1
        count[ord(y) - 97] -= 1
    return not any(count)

def group_words(words):
    groups = []                              #@ begin
    for word in words:
        for group in groups:                 #@ compare
            if same_letters(group[0], word): #@ compare
                group.append(word)           #@ join
                break
        else:
            groups.append([word])            #@ open
    return groups                            #@ end
`,
        js: `
function sameLetters(a, b) {
  if (a.length !== b.length) return false;
  const count = new Array(26).fill(0);
  for (let i = 0; i < a.length; i++) {
    count[a.charCodeAt(i) - 97]++;
    count[b.charCodeAt(i) - 97]--;
  }
  return count.every((n) => n === 0);
}

function groupWords(words) {
  const groups = [];                                             //@ begin
  for (const word of words) {
    const group = groups.find((g) => sameLetters(g[0], word));   //@ compare
    if (group) group.push(word);                                 //@ join
    else groups.push([word]);                                    //@ open
  }
  return groups;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameLetters(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < a.length(); i++) {
      count[a.charAt(i) - 'a']++;
      count[b.charAt(i) - 'a']--;
    }
    for (int n : count) if (n != 0) return false;
    return true;
  }

  static List<List<String>> groupWords(String[] words) {
    List<List<String>> groups = new ArrayList<>();     //@ begin
    for (String word : words) {
      List<String> home = null;
      for (List<String> group : groups) {              //@ compare
        if (sameLetters(group.get(0), word)) {         //@ compare
          home = group;
          break;
        }
      }
      if (home != null) home.add(word);                //@ join
      else groups.add(new ArrayList<>(List.of(word))); //@ open
    }
    return groups;                                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool sameLetters(const string& a, const string& b) {
  if (a.size() != b.size()) return false;
  int count[26] = {};
  for (size_t i = 0; i < a.size(); i++) {
    count[a[i] - 'a']++;
    count[b[i] - 'a']--;
  }
  for (int n : count) if (n != 0) return false;
  return true;
}

vector<vector<string>> groupWords(const vector<string>& words) {
  vector<vector<string>> groups;                   //@ begin
  for (const string& word : words) {
    size_t g = 0;
    while (g < groups.size() && !sameLetters(groups[g][0], word)) {   //@ compare
      g++;                                         //@ compare
    }
    if (g < groups.size()) groups[g].push_back(word);   //@ join
    else groups.push_back({word});                 //@ open
  }
  return groups;                                   //@ end
}
`,
      },
    },
    {
      id: 'sorted-key',
      name: 'Use the sorted letters as a label',
      time: 'O(n · k log k)', space: 'O(n · k)',
      growth: false,
      cost: 'Each word is sorted once, which takes k log k steps for k letters, and looked up once. The map keeps a label of k letters for each group.',
      idea: [
        'Two words of the same group differ only in the order of their letters. So sort the letters of each word: mug and gum both turn into gmu. That is the label.',
        'A map from label to list does the rest. Look up the label, and you are in the right group at once, however many groups there are.',
      ],
      right: 'Sorting keeps all letters and only takes away their order. So two words get the same label exactly when they have the same letters equally often, which is the rule of the task. The map then keeps words with equal labels together and all others apart.',
      use: 'The usual answer. For words of everyday length it is as fast as counting, and it works for any alphabet, as long as each letter is one character of the string (in C++, é is two).',
      views: { words: { type: 'row', label: 'words' }, groups: { type: 'map', label: 'groups: label → words' } },
      *steps({ words }) {
        const groups = new Map()
        yield { at: 'begin', say: 'The map from label to words is empty.', words: { cells: words }, groups: { pairs: pairs(groups) } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], label = inOrder(word), there = groups.get(label)
          const look = (tone) => ({ cells: words, at: { word: i }, tone: { gone: range(0, i), ...tone } })
          yield { at: 'label', say: `${word === label ? `The letters of ${word} are in alphabetical order already, so the label is ${label}` : `${word} in alphabetical order is ${label}`}. ${there ? `That label is in the map, with ${together(there)}.` : 'No word had that label before.'}`, vars: { word, label }, words: look({ now: [i] }), groups: { pairs: pairs(groups), tone: { pair: there ? [label] : [] } } }
          groups.set(label, [...(there ?? []), word])
          yield { at: 'put', say: there ? `Put ${word} next to ${there.length === 1 ? 'it' : 'them'}.` : `Open a group for ${label} and put ${word} in.`, vars: { word, label }, words: look({ kept: [i] }), groups: { pairs: pairs(groups), tone: { [there ? 'good' : 'now']: [label] } } }
        }
        yield { at: 'end', say: `The labels have done their work. The answer is the ${groups.size === 1 ? 'one list' : `${groups.size} lists`} of words in the map.`, words: { cells: words, tone: { kept: range(0, words.length) } }, groups: { pairs: pairs(groups) } }
        return [...groups.values()]
      },
      code: {
        python: `
def group_words(words):
    groups = {}                                   #@ begin
    for word in words:
        label = "".join(sorted(word))             #@ label
        groups.setdefault(label, []).append(word) #@ put
    return list(groups.values())                  #@ end
`,
        js: `
function groupWords(words) {
  const groups = new Map();                       //@ begin
  for (const word of words) {
    const label = [...word].sort().join('');      //@ label
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(word);                 //@ put
  }
  return [...groups.values()];                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> groupWords(String[] words) {
    Map<String, List<String>> groups = new HashMap<>();     //@ begin
    for (String word : words) {
      char[] letters = word.toCharArray();
      Arrays.sort(letters);                                 //@ label
      String label = new String(letters);                   //@ label
      groups.computeIfAbsent(label, k -> new ArrayList<>()).add(word);   //@ put
    }
    return new ArrayList<>(groups.values());                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<string>> groupWords(const vector<string>& words) {
  unordered_map<string, vector<string>> groups;    //@ begin
  for (const string& word : words) {
    string label = word;                           //@ label
    sort(label.begin(), label.end());              //@ label
    groups[label].push_back(word);                 //@ put
  }
  vector<vector<string>> result;
  for (auto& [label, group] : groups) {
    result.push_back(group);                       //@ end
  }
  return result;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-key',
      name: 'Use the letter counts as a label',
      time: 'O(n · k)', space: 'O(n · k)',
      growth: false,
      cost: 'Counting takes k steps per word, writing down the 26 counters a fixed number more. For words of three letters those 26 are the larger part, for words of 100 letters they hardly matter.',
      idea: [
        'The order in the label is not needed at all. How often each letter occurs says the same thing, and counting is less work than sorting.',
        'So the label is the list of the 26 counters. Where a language cannot use a list as a key, write the numbers one after the other with a comma between them.',
      ],
      right: 'The 26 numbers are equal for two words exactly when each letter occurs equally often in both. The commas matter: without them 1 and 11 would look like 11 and 1, and two different words could get the same label.',
      use: 'For long words. For very short ones the sorted label is usually quicker, because it has only as many letters as the word.',
      views: { words: { type: 'row', label: 'words' }, count: { type: 'map', label: 'counters of this word, all others are 0' }, groups: { type: 'map', label: 'groups: label → words' } },
      *steps({ words }) {
        const groups = new Map()
        yield { at: 'begin', say: 'No groups yet. A label will show only the counters that are not 0.', words: { cells: words }, count: { pairs: [] }, groups: { pairs: pairs(groups) } }
        for (let i = 0; i < words.length; i++) {
          const word = words[i], count = new Map()
          for (const x of word) count.set(x, (count.get(x) ?? 0) + 1)
          const label = [...count].sort().map(([x, n]) => x + n).join(' '), there = groups.get(label)
          const look = (tone) => ({ cells: words, at: { word: i }, tone: { gone: range(0, i), ...tone } })
          yield { at: 'count', say: `Count the letters of ${word}: ${together([...count].map(([x, n]) => `${x} ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}`))}.`, vars: { word }, words: look({ now: [i] }), count: { pairs: count, tone: { now: [...count.keys()] } }, groups: { pairs: pairs(groups) } }
          groups.set(label, [...(there ?? []), word])
          yield { at: 'put', say: there ? `${together(there)} had the same counters, so ${word} goes there.` : `These counters are new, so ${word} opens a group.`, vars: { word }, words: look({ kept: [i] }), count: { pairs: count }, groups: { pairs: pairs(groups), tone: { [there ? 'good' : 'now']: [label] } } }
        }
        yield { at: 'end', say: `Each word was read once. The map holds ${groups.size === 1 ? 'one group' : `${groups.size} groups`}.`, words: { cells: words, tone: { kept: range(0, words.length) } }, count: { pairs: [] }, groups: { pairs: pairs(groups) } }
        return [...groups.values()]
      },
      code: {
        python: `
def group_words(words):
    groups = {}                                    #@ begin
    for word in words:
        count = [0] * 26                           #@ count
        for letter in word:
            count[ord(letter) - 97] += 1           #@ count
        groups.setdefault(tuple(count), []).append(word)   #@ put
    return list(groups.values())                   #@ end
`,
        js: `
function groupWords(words) {
  const groups = new Map();                        //@ begin
  for (const word of words) {
    const count = new Array(26).fill(0);           //@ count
    for (let i = 0; i < word.length; i++) {
      count[word.charCodeAt(i) - 97]++;            //@ count
    }
    const label = count.join(',');                 //@ put
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(word);                  //@ put
  }
  return [...groups.values()];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> groupWords(String[] words) {
    Map<String, List<String>> groups = new HashMap<>();     //@ begin
    for (String word : words) {
      int[] count = new int[26];                            //@ count
      for (char letter : word.toCharArray()) {
        count[letter - 'a']++;                              //@ count
      }
      String label = Arrays.toString(count);                //@ put
      groups.computeIfAbsent(label, k -> new ArrayList<>()).add(word);   //@ put
    }
    return new ArrayList<>(groups.values());                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<string>> groupWords(const vector<string>& words) {
  unordered_map<string, vector<string>> groups;    //@ begin
  for (const string& word : words) {
    int count[26] = {};                            //@ count
    for (char letter : word) {
      count[letter - 'a']++;                       //@ count
    }
    string label;
    for (int n : count) label += to_string(n) + ',';   //@ put
    groups[label].push_back(word);                 //@ put
  }
  vector<vector<string>> result;
  for (auto& [label, group] : groups) {
    result.push_back(group);                       //@ end
  }
  return result;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Uses the different letters as the label',
      js: `
function groupWords(words) {
  const groups = {};
  for (const word of words) {
    const label = [...new Set(word)].sort().join('');
    (groups[label] ||= []).push(word);
  }
  return Object.values(groups);
}
`,
    },
    {
      name: 'Leaves out words without a partner',
      js: `
function groupWords(words) {
  const groups = {};
  for (const word of words) (groups[[...word].sort().join('')] ||= []).push(word);
  return Object.values(groups).filter((group) => group.length > 1);
}
`,
    },
    {
      name: 'Looks only at the group before',
      js: `
function groupWords(words) {
  const label = (word) => [...word].sort().join('');
  const groups = [];
  for (const word of words) {
    const last = groups[groups.length - 1];
    if (last && label(last[0]) === label(word)) last.push(word);
    else groups.push([word]);
  }
  return groups;
}
`,
    },
    {
      name: 'Writes the counters without a sign between them',
      js: `
function groupWords(words) {
  const groups = {};
  for (const word of words) {
    const count = new Array(26).fill(0);
    for (const letter of word) count[letter.charCodeAt(0) - 97]++;
    (groups[count.join('')] ||= []).push(word);
  }
  return Object.values(groups);
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the number of letters', text: 'A label of the different letters alone puts “too” and “tot” together, because both become ot. The label has to say how often each letter occurs.', wrong: 'Uses the different letters as the label', shows: { words: ['too', 'tot'] } },
    { title: 'Counters without a separator', text: 'One a and eleven b give 1 and 11, eleven a and one b give 11 and 1. Written without a sign between them both read 111, and two words that differ land in one group. Such a mistake stays hidden for a long time.', wrong: 'Writes the counters without a sign between them', shows: { words: ['abbbbbbbbbbb', 'aaaaaaaaaaab'] } },
    { title: 'Dropping the groups of one', text: 'Every word of the input has to come out again. Whoever returns only groups with two words or more loses those without a partner.', wrong: 'Leaves out words without a partner', shows: { words: ['fig', 'net', 'ten'] } },
    { title: 'Expecting partners side by side', text: 'Words that belong together can stand anywhere in the list. Comparing with the last group works only if the words were sorted by their label before.', wrong: 'Looks only at the group before', shows: { words: ['saw', 'hut', 'was'] } },
  ],
  questions: [
    { q: 'What is a canonical key?', a: 'A label that is the same for all things that count as equal, and different for all others. Here it is the sorted word. The same trick groups fractions by their shortened form or points by their distance from the centre.' },
    { q: 'Which label is faster in practice?', a: 'For words up to about ten letters the sorted one, since the list of 26 counters is longer than the word itself. For long words counting wins, because it does not grow with k log k.' },
    { q: 'Can I multiply a prime number for each letter?', a: 'In theory yes: the product of primes tells exactly which letters are in. But it gets too large for 32 or 64 bits after a few letters, and then different words can end up with the same number.' },
    { q: 'How do I get the groups in a fixed order?', a: 'A map in JavaScript and Python keeps the order in which the labels came in, a `HashMap` or `unordered_map` does not. Use a `LinkedHashMap` in Java, or keep a list of the groups beside the map.' },
    { q: 'What if I only want the largest group?', a: 'Build the same map, but store a counter instead of a list if the words are not needed. Keep the label with the highest counter while you go.' },
  ],
  related: ['same-letters-in-another-order', 'does-a-value-occur-twice', 'pair-with-given-sum'],
}
