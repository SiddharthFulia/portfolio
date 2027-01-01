const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const times = (k) => (k === 2 ? 'twice' : `${k} times`)
const birdsOf = (note) => note.split(' ').filter(Boolean)
const where = (birds, bird) => range(0, birds.length).filter((i) => birds[i] === bird)
// Which part of the long row comes from which note
const notes = (mine, yours) => { const a = birdsOf(mine).length, b = birdsOf(yours).length; return { ...(a && { mine: [0, a - 1] }), ...(b && { yours: [a, a + b - 1] }) } }
// A note of exactly n letters, out of birds that `next` names
const noteOf = (n, next) => { const birds = []; for (let long = 0; long < n + 1;) { const bird = next(); birds.push(bird); long += bird.length + 1 } return birds.join(' ').slice(0, n).replace(/ $/, 'x') }
const nameOf = (i) => [17576, 676, 26, 1].map((k) => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / k) % 26]).join('')

export default {
  rank: 2002,
  title: 'Words that two sentences do not share',
  also: ['words that occur once in two sentences', 'symmetric difference of words', 'words in only one of two texts'],
  level: 'easy',
  sections: ['strings'],
  parts: { hashing: 'duplicates-and-sets', strings: 'compare-words' },
  tags: ['hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Two birdwatchers each write a line with the birds they saw. Find the birds that stand once in one note and not in the other.',

  task: [
    'Two birdwatchers sit at the two ends of a lake. Each writes down every bird they see, one word per bird, with a single space between two words. These are the texts `mine` and `yours`. Whoever sees the same bird again writes it again, and whoever sees nothing hands in an empty text.',
    'A bird is a **rare guest** if its name stands exactly once in one of the notes and not at all in the other.',
    'Return the names of all rare guests, in any order. If there is none, return an empty list.',
  ],
  call: {
    name: 'rareGuests',
    takes: {
      mine: { type: 'string', label: 'My note', least: 0, upTo: 200000, most: 24, letters: 'a-z ', lettersSay: 'only small letters from a to z and spaces' },
      yours: { type: 'string', label: 'Your note', least: 0, upTo: 200000, most: 24, letters: 'a-z ', lettersSay: 'only small letters from a to z and spaces' },
    },
    gives: 'string[]',
    valid: ({ mine, yours }) => ([mine, yours].some((note) => /^ | $| {2}/.test(note)) ? 'Put one space between two birds, and none at the ends.' : undefined),
  },
  examples: [
    { in: { mine: 'wren owl jay owl', yours: 'tit wren' }, out: ['jay', 'tit'], why: 'The jay stands once in the first note and not in the second, the tit the other way round. The wren is in both. The owl is only in the first note, but twice.' },
    { in: { mine: '', yours: 'kite hen kite' }, out: ['hen'], why: 'The first note is empty. Of the birds in the second one only the hen stands there once.' },
    { in: { mine: 'crow rook', yours: 'rook crow crow' }, out: [], why: 'Both birds are in both notes. How often does not matter then.' },
  ],
  same: 'any order',
  limits: [
    { is: '0 to 200,000 letters in each note', so: 'With names of four letters that is up to 80,000 birds in both. Comparing each with each takes 6.4 billion comparisons.' },
    { is: 'Small letters from a to z, single spaces', met: ({ mine }) => / /.test(mine), so: 'A note can be cut at its spaces. Only the empty one needs a second thought.' },
  ],
  hints: [
    'Two things have to be checked for each bird: how often it stands in its own note, and whether it stands in the other one. Can one number answer both?',
    'Write the two notes one behind the other. How often does a rare guest stand in this long row, and how often does any other bird?',
  ],
  asks: {
    views: { mine: { type: 'row', label: 'mine', index: false }, yours: { type: 'row', label: 'yours', index: false } },
    *steps({ mine, yours }) {
      const a = birdsOf(mine), b = birdsOf(yours), draw = (say, one = {}, two = {}) => ({ say, mine: { cells: a, tone: one }, yours: { cells: b, tone: two } })
      yield draw('Two notes come in. Each word is a bird that somebody saw.')
      yield draw('The wren stands in both notes. It is no rare guest.', { bad: [0] }, { bad: [1] })
      yield draw('The owl is not in the second note, but it stands twice in the first. That does not count either.', { bad: [1, 3] })
      yield draw('The jay stands once here and not in the other note. It is a rare guest.', { good: [2] })
      yield draw('The same goes for the tit in the second note. So the answer is jay and tit.', { good: [2] }, { good: [0] })
    },
  },
  hidden: [
    { name: 'Nobody saw anything', in: { mine: '', yours: '' }, breaks: 'Reading a first word without asking whether there is one. Both notes are empty, and the answer is an empty list.' },
    { name: 'One empty note', in: { mine: 'robin', yours: '' }, breaks: 'Cutting an empty text at its spaces. In some languages that gives one word without letters, and it would become a rare guest.', catches: ['Takes an empty note for a bird'] },
    { name: 'Twice in one note', in: { mine: 'rook swan rook', yours: 'ibis swan' }, breaks: 'Asking only whether the other note has the bird. The rook is missing there, but it stands twice here.', catches: ['Only asks whether the other note has it'] },
    { name: 'Something new in the second note', in: { mine: 'crow', yours: 'stork crow' }, breaks: 'Looking only at the birds of the first note. The stork stands in the second.', catches: ['Only goes through the first note'] },
    { name: 'One name inside another', in: { mine: 'owlet', yours: 'owl' }, breaks: 'Searching for letters instead of words. The letters owl also stand in owlet, but these are two birds.', catches: ['Searches for letters instead of words'] },
    { name: 'One name at the end of another', in: { mine: 'goldfinch wren', yours: 'finch wren' }, breaks: 'Looking for a name with a search in the whole text. finch is found in goldfinch, and a rare guest is lost.', catches: ['Searches for letters instead of words'] },
    { name: 'Three times', in: { mine: 'gull gull', yours: 'gull hen' }, breaks: 'Taking a bird out of a set when it comes back. At the third time it goes in again.', catches: ['Takes a bird out when it comes again'] },
    { name: 'Last word and first word', in: { mine: 'emu kite', yours: 'kite' }, breaks: 'Joining the notes without a space. Then a bird called kitekite appears.', catches: ['Joins the notes without a space'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing each bird with all others. There are tens of thousands of them.', catches: ['compare-each'] },
    { name: 'Largest size, the same birds backwards', size: 200000, make: (r, n) => { const birds = range(0, Math.ceil((n + 1) / 5)).map(nameOf), cut = (list) => noteOf(n, () => list.pop()); return { mine: cut([...birds].reverse()), yours: cut([...birds]) } }, breaks: 'Searching the whole second note for each bird of the first. The first one has its partner at the very end.', catches: ['compare-each'] },
    { name: 'Largest size, one bird', size: 200000, make: (r, n) => ({ mine: noteOf(n, () => 'auk'), yours: noteOf(n, () => 'auk') }), want: () => [], breaks: 'Going through all birds again for each word, also when there is only one kind.', catches: ['compare-each'] },
  ],
  random: (r, n = 0) => {
    if (n) { const kinds = Math.max(3, n >> 4); return { mine: noteOf(n, () => nameOf(r.int(0, kinds) * 7)), yours: noteOf(n, () => nameOf(r.int(0, kinds) * 7)) } }
    const some = r.pick([['owl', 'owlet', 'tit'], ['jay', 'owl', 'tit', 'hen'], ['a', 'aa', 'b', 'emu', 'auk', 'kite']]), note = () => r.list(r.int(0, 4), () => r.pick(some)).join(' ')
    return { mine: note(), yours: note() }
  },
  worst: (n) => { let i = 0; return { mine: noteOf(n, () => nameOf(i++)), yours: noteOf(n, () => nameOf(i++)) } },

  approaches: [
    {
      id: 'compare-each',
      name: 'Compare each bird with all others',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Every bird is held against every other one. For 100 birds that is 10,000 comparisons, for 80,000 it is 6.4 billion.',
      idea: [
        'Put the birds of both notes into one list. For each bird go through the list and count how many times its name stands there.',
        'If the only one is the bird itself, it is a rare guest.',
      ],
      right: 'A rare guest stands once in its own note and not in the other, so its name is there once in both together. Any other bird stands at least twice: twice in one note, or at least once in each.',
      use: 'For two short lines. It needs nothing but a list.',
      views: { birds: { type: 'row', label: 'both notes, one behind the other', index: false }, rare: { type: 'set', label: 'rare guests' } },
      *steps({ mine, yours }) {
        const birds = [...birdsOf(mine), ...birdsOf(yours)], rare = [], span = notes(mine, yours)
        yield { at: 'begin', say: 'Write both notes one behind the other into one list.', vars: {}, birds: { cells: birds, span }, rare: { cells: [] } }
        for (const [i, bird] of birds.entries()) {
          const all = where(birds, bird), alone = all.length === 1
          if (alone) rare.push(bird)
          yield { at: ['look', ...(alone ? ['take'] : [])], say: alone ? `Nobody else in the list is called ${bird}. It is a rare guest.` : `${bird} stands in the list ${times(all.length)}, so it is no rare guest.`, vars: { bird, same: all.length }, birds: { cells: birds, span, tone: { now: [i], [alone ? 'good' : 'bad']: all.filter((k) => alone || k !== i) } }, rare: { cells: [...rare], tone: alone ? { good: [bird] } : {} } }
        }
        yield { at: 'end', say: rare.length ? `The answer is ${join(rare)}.` : 'There is no rare guest.', vars: {}, birds: { cells: birds, span }, rare: { cells: [...rare] } }
        return rare
      },
      code: {
        python: `
def rare_guests(mine, yours):
    birds = mine.split() + yours.split()           #@ begin
    rare = []                                      #@ begin
    for bird in birds:
        same = 0                                   #@ look
        for other in birds:                        #@ look
            if other == bird:                      #@ look
                same += 1                          #@ look
        if same == 1:
            rare.append(bird)                      #@ take
    return rare                                    #@ end
`,
        js: `
function rareGuests(mine, yours) {
  const birds = (mine + " " + yours).split(" ").filter((word) => word !== "");     //@ begin
  const rare = [];                                 //@ begin
  for (const bird of birds) {
    let same = 0;                                  //@ look
    for (const other of birds) {                   //@ look
      if (other === bird) same++;                  //@ look
    }
    if (same === 1) rare.push(bird);               //@ take
  }
  return rare;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> rareGuests(String mine, String yours) {
    List<String> birds = new ArrayList<>(), rare = new ArrayList<>();      //@ begin
    for (String word : (mine + " " + yours).split(" ")) {
      if (!word.isEmpty()) birds.add(word);        //@ begin
    }
    for (String bird : birds) {
      int same = 0;                                //@ look
      for (String other : birds) {                 //@ look
        if (other.equals(bird)) same++;            //@ look
      }
      if (same == 1) rare.add(bird);               //@ take
    }
    return rare;                                   //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<string> rareGuests(const string& mine, const string& yours) {
  stringstream words(mine + " " + yours);          //@ begin
  vector<string> birds, rare;                      //@ begin
  for (string word; words >> word;) birds.push_back(word);         //@ begin
  for (const string& bird : birds) {
    int same = 0;                                  //@ look
    for (const string& other : birds) {            //@ look
      if (other == bird) same++;                   //@ look
    }
    if (same == 1) rare.push_back(bird);           //@ take
  }
  return rare;                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-all',
      name: 'Sort all birds and look at the neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 80,000 names takes about 1.3 million comparisons. After that one walk with two looks for each bird is enough.',
      idea: [
        'Sort the birds of both notes as in a dictionary. Equal names come to stand side by side, no matter from which note they are.',
        'So a bird is alone exactly when neither its left nor its right neighbour has the same name.',
      ],
      right: 'In a sorted list nothing can stand between two equal names but the same name again. If a bird has a double anywhere, it has one right beside it. That makes two looks as good as a look at all others.',
      use: 'When the answer has to be in alphabetical order anyway, or when there is no map at hand.',
      views: { birds: { type: 'row', label: 'all birds, sorted', index: false }, rare: { type: 'set', label: 'rare guests' } },
      *steps({ mine, yours }) {
        const birds = [...birdsOf(mine), ...birdsOf(yours)].sort(), rare = []
        yield { at: 'sort', say: birds.length ? 'Sort all birds of both notes. Equal names now stand side by side.' : 'There is nothing to sort, both notes are empty.', vars: {}, birds: { cells: birds }, rare: { cells: [] } }
        for (const [i, bird] of birds.entries()) {
          const before = i > 0 && birds[i - 1] === bird, behind = i + 1 < birds.length && birds[i + 1] === bird, alone = !before && !behind
          if (alone) rare.push(bird)
          yield { at: ['look', ...(alone ? ['take'] : [])], say: alone ? `${bird} has no neighbour of the same name. It is a rare guest.` : `${bird} has a double ${before && behind ? 'on both sides' : before ? 'on its left' : 'on its right'}.`, vars: { bird }, birds: { cells: birds, tone: alone ? { good: [i] } : { now: [i], bad: [...(before ? [i - 1] : []), ...(behind ? [i + 1] : [])] } }, rare: { cells: [...rare], tone: alone ? { good: [bird] } : {} } }
        }
        yield { at: 'end', say: rare.length ? `${rare.length === 1 ? 'One bird was' : `${rare.length} birds were`} alone: ${join(rare)}.` : 'No bird was alone.', vars: {}, birds: { cells: birds }, rare: { cells: [...rare] } }
        return rare
      },
      code: {
        python: `
def rare_guests(mine, yours):
    birds = sorted(mine.split() + yours.split())   #@ sort
    rare = []                                      #@ sort
    for i, bird in enumerate(birds):
        before = i > 0 and birds[i - 1] == bird    #@ look
        behind = i + 1 < len(birds) and birds[i + 1] == bird       #@ look
        if not before and not behind:
            rare.append(bird)                      #@ take
    return rare                                    #@ end
`,
        js: `
function rareGuests(mine, yours) {
  const birds = (mine + " " + yours).split(" ").filter((word) => word !== "");     //@ sort
  birds.sort();                                    //@ sort
  const rare = [];                                 //@ sort
  for (let i = 0; i < birds.length; i++) {
    const before = i > 0 && birds[i - 1] === birds[i];     //@ look
    const behind = i + 1 < birds.length && birds[i + 1] === birds[i];      //@ look
    if (!before && !behind) rare.push(birds[i]);   //@ take
  }
  return rare;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> rareGuests(String mine, String yours) {
    List<String> birds = new ArrayList<>(), rare = new ArrayList<>();      //@ sort
    for (String word : (mine + " " + yours).split(" ")) {
      if (!word.isEmpty()) birds.add(word);        //@ sort
    }
    Collections.sort(birds);                       //@ sort
    for (int i = 0; i < birds.size(); i++) {
      String bird = birds.get(i);                  //@ look
      boolean before = i > 0 && birds.get(i - 1).equals(bird);     //@ look
      boolean behind = i + 1 < birds.size() && birds.get(i + 1).equals(bird);  //@ look
      if (!before && !behind) rare.add(bird);      //@ take
    }
    return rare;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

vector<string> rareGuests(const string& mine, const string& yours) {
  stringstream words(mine + " " + yours);          //@ sort
  vector<string> birds, rare;                      //@ sort
  for (string word; words >> word;) birds.push_back(word);         //@ sort
  sort(birds.begin(), birds.end());                //@ sort
  for (size_t i = 0; i < birds.size(); i++) {
    bool before = i > 0 && birds[i - 1] == birds[i];       //@ look
    bool behind = i + 1 < birds.size() && birds[i + 1] == birds[i];        //@ look
    if (!before && !behind) rare.push_back(birds[i]);      //@ take
  }
  return rare;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-counter',
      name: 'Count both notes in one map',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter is read a few times: to cut the note, to find the place in the map, to compare the name. Nothing is done twice, so 400,000 letters are a few million small steps.',
      idea: [
        'The rule has two parts, once here and not there. Count the birds of both notes in the same map, and the two parts become one: the count is 1.',
        'So go through the one note and then through the other, and add 1 for each bird. At the end take all names with a 1.',
      ],
      right: 'A count of 1 can only come from a bird that stands once in one note and not in the other. Everything that breaks the rule has a count of 2 or more, for it stands twice in one note or in both.',
      use: 'The best way here. Whenever a rule speaks about two lists, see first whether it is a rule about both together.',
      views: { birds: { type: 'row', label: 'both notes, one behind the other', index: false }, count: { type: 'map', label: 'bird → how often in both notes' } },
      *steps({ mine, yours }) {
        const birds = [...birdsOf(mine), ...birdsOf(yours)], count = new Map(), span = notes(mine, yours), own = birdsOf(mine).length
        yield { at: 'begin', say: 'One empty map serves both notes. Which note a bird comes from will not be written down.', vars: {}, birds: { cells: birds, span }, count: { pairs: [] } }
        for (const [i, bird] of birds.entries()) {
          const many = (count.get(bird) ?? 0) + 1, earlier = birds.indexOf(bird)
          count.set(bird, many)
          yield { at: 'count', say: many === 1 ? `${bird} is new and gets a 1.` : `${bird} again, ${earlier < own && i >= own ? 'this time in the other note' : 'in the same note'}. Its count goes up to ${many}, it is out.`, vars: {}, birds: { cells: birds, span, tone: { now: [i], gone: range(0, i) } }, count: { pairs: [...count], tone: { [many === 1 ? 'now' : 'bad']: [bird] } } }
        }
        const rare = [...count.keys()].filter((bird) => count.get(bird) === 1)
        yield { at: 'take', say: rare.length ? `Every name with a 1 is a rare guest: ${join(rare)}.` : 'No name has a 1, so there is no rare guest.', vars: {}, birds: { cells: birds, span, tone: { good: rare.map((bird) => birds.indexOf(bird)) } }, count: { pairs: [...count], tone: { good: rare, gone: [...count.keys()].filter((bird) => count.get(bird) > 1) } } }
        return rare
      },
      code: {
        python: `
def rare_guests(mine, yours):
    count = {}                                     #@ begin
    for bird in mine.split() + yours.split():
        count[bird] = count.get(bird, 0) + 1       #@ count
    return [bird for bird, many in count.items() if many == 1]     #@ take
`,
        js: `
function rareGuests(mine, yours) {
  const count = new Map();                         //@ begin
  for (const bird of (mine + " " + yours).split(" ")) {
    if (bird !== "") count.set(bird, (count.get(bird) ?? 0) + 1);  //@ count
  }
  return [...count.keys()].filter((bird) => count.get(bird) === 1);        //@ take
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> rareGuests(String mine, String yours) {
    Map<String, Integer> count = new HashMap<>();  //@ begin
    for (String bird : (mine + " " + yours).split(" ")) {
      if (!bird.isEmpty()) count.merge(bird, 1, Integer::sum);     //@ count
    }
    List<String> rare = new ArrayList<>();         //@ take
    for (String bird : count.keySet()) {
      if (count.get(bird) == 1) rare.add(bird);    //@ take
    }
    return rare;                                   //@ take
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> rareGuests(const string& mine, const string& yours) {
  stringstream words(mine + " " + yours);          //@ begin
  unordered_map<string, int> count;                //@ begin
  for (string bird; words >> bird;) count[bird]++; //@ count
  vector<string> rare;                             //@ take
  for (const auto& entry : count) {
    if (entry.second == 1) rare.push_back(entry.first);    //@ take
  }
  return rare;                                     //@ take
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only asks whether the other note has it',
      js: `
function rareGuests(mine, yours) {
  const a = new Set(mine.split(" ").filter(Boolean)), b = new Set(yours.split(" ").filter(Boolean));
  return [...a].filter((bird) => !b.has(bird)).concat([...b].filter((bird) => !a.has(bird)));
}
`,
    },
    {
      name: 'Only goes through the first note',
      js: `
function rareGuests(mine, yours) {
  const a = mine.split(" ").filter(Boolean), b = new Set(yours.split(" "));
  return a.filter((bird) => a.indexOf(bird) === a.lastIndexOf(bird) && !b.has(bird));
}
`,
    },
    {
      name: 'Takes an empty note for a bird',
      js: `
function rareGuests(mine, yours) {
  const count = new Map();
  for (const bird of (mine + " " + yours).split(" ")) count.set(bird, (count.get(bird) ?? 0) + 1);
  return [...count.keys()].filter((bird) => count.get(bird) === 1);
}
`,
    },
    {
      name: 'Joins the notes without a space',
      js: `
function rareGuests(mine, yours) {
  const count = new Map();
  for (const bird of (mine + yours).split(" ")) if (bird) count.set(bird, (count.get(bird) ?? 0) + 1);
  return [...count.keys()].filter((bird) => count.get(bird) === 1);
}
`,
    },
    {
      name: 'Searches for letters instead of words',
      js: `
function rareGuests(mine, yours) {
  const text = mine + " " + yours;
  return text.split(" ").filter((bird) => bird && text.indexOf(bird) === text.lastIndexOf(bird));
}
`,
    },
    {
      name: 'Takes a bird out when it comes again',
      js: `
function rareGuests(mine, yours) {
  const rare = new Set();
  for (const bird of (mine + " " + yours).split(" ")) {
    if (!bird) continue;
    if (rare.has(bird)) rare.delete(bird);
    else rare.add(bird);
  }
  return [...rare];
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only about the other note', text: 'Two sets, and everything that is in just one of them: that is quickly written, but a set forgets how often a bird came. A bird that stands twice in one note would be named too.', wrong: 'Only asks whether the other note has it', shows: { mine: 'hawk dove hawk', yours: 'dove' } },
    { title: 'Taking a bird out again', text: 'A set that drops a bird at the second sight works for two sights. At the third it goes in again, and five or seven do the same. A counter knows the difference between once and three times.', wrong: 'Takes a bird out when it comes again', shows: { mine: 'gull gull gull', yours: '' } },
    { title: 'The word without letters', text: 'Cut at the spaces, an empty note gives one empty word in JavaScript and Java. It comes once, so it looks like a rare guest. Skip empty words, or use a way to split that does.', wrong: 'Takes an empty note for a bird', shows: { mine: '', yours: 'dove' } },
    { title: 'Searching for the name in the text', text: 'The letters tit also stand in titmouse. Cut the notes into words first, and compare whole words.', wrong: 'Searches for letters instead of words', shows: { mine: 'tit', yours: 'titlark' } },
  ],
  questions: [
    { q: 'Do I need two maps, one for each note?', a: 'No. With two maps you ask for a 1 here and a 0 there. Both together are the same as a total of 1, because counts are never below zero.' },
    { q: 'What if I need to know who saw the rare guest?', a: 'Then keep the number of the note beside the count, for instance the one in which the bird came last. For a bird with a total of 1 that is the only one.' },
    { q: 'How would it work for ten notes?', a: 'In the same way. Count all of them in one map. A total of 1 still means once in one note and never in any other.' },
    { q: 'Why is a set not enough?', a: 'A set only knows whether a name was there. Here once and twice are two different things, so something has to count, at least up to two.' },
  ],
  related: ['values-in-both-lists', 'first-letter-that-occurs-once', 'does-every-count-occur-only-once', 'count-the-words-of-a-text', 'same-letters-in-another-order'],
}
