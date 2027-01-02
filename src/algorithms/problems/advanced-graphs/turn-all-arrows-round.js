const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const once = (xs) => [...new Set(xs)]
// Sample 1: six articles and their references
const SPOTS = { '3,1;3;;5,3;1,3,1;0': [[3, 0], [1.5, 0], [4.3, 0.7], [1.5, 1.4], [0, 0], [3, 1.4]] }
const pictureOf = (seeAlso) => {
  const pos = SPOTS[seeAlso.join(';')], edges = seeAlso.flatMap((names, i) => names.map((j) => [i, j]))
  return (tone = {}, paths = {}) => ({ nodes: upTo(seeAlso.length), edges, ...(pos?.length === seeAlso.length ? { pos } : {}), tone, paths })
}
const BOOK = { type: 'graph', directed: true, label: 'an arrow: this article names that one' }
const text = (names) => (names.length ? names.join(', ') : 'none')

export default {
  rank: 17006,
  title: 'Who names this article',
  known: ['transposing a directed graph'],
  also: ['reverse graph', 'reverse all edges', 'incoming links', 'backlinks'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'strong-components', 'graph-search': 'neighbours' },
  tags: ['graph', 'design'],
  topics: ['graphs', 'arrays'],
  about: 'Under each article of an encyclopedia stands “see also” and a list. Turn all lists round: which articles name this one?',

  task: [
    'Under each article of an encyclopedia stands “see also” with the numbers of other articles. The articles are numbered from 0, and `seeAlso[i]` is the list under article `i`. It can be empty. The lists were written by hand, so an article may be named twice in the same list, or may even name itself.',
    'For the new edition each article also gets the list “named by”. Return these lists, one for **each** article and in the order of the articles: entry `j` holds the numbers of all articles that name article `j`, in rising order. An article that names `j` twice is written down once.',
  ],
  call: {
    name: 'namedBy',
    takes: { seeAlso: { type: 'int[][]', label: '“See also” under each article', min: 0, max: 99999, least: 1, upTo: 100000, most: 12 } },
    gives: 'int[][]',
    valid({ seeAlso }) {
      const n = seeAlso.length, far = seeAlso.flat().find((j) => j >= n)
      if (far !== undefined) return `There is no article ${far}. With ${n} ${n === 1 ? 'list' : 'lists'} the last article is ${n - 1}.`
      if (seeAlso.reduce((sum, names) => sum + names.length, 0) > 200000) return 'All lists together may name 200,000 articles at most.'
    },
  },
  examples: [
    { in: { seeAlso: [[3, 1], [3], [], [5, 3], [1, 3, 1], [0]] }, out: [[5], [0, 4], [], [0, 1, 3, 4], [], [3]], why: 'Article 1 is named by 0 and by 4. That 4 names it twice makes no difference. Article 3 also names itself. Nobody names 2 and 4, so their lists are empty.' },
    { in: { seeAlso: [[], [], []] }, out: [[], [], []], why: 'Nothing is named anywhere. Each of the three articles still gets its list.' },
    { in: { seeAlso: [[1, 2], [2], [1]] }, out: [[], [0, 2], [0, 1]], why: '1 and 2 name each other, so each of them stands in the list of the other one, before and after.' },
  ],
  limits: [
    { is: '1 to 100,000 articles', so: 'Looking into every list for each article means looking into 10 billion lists.' },
    { is: 'up to 200,000 entries in all lists together', met: ({ seeAlso }) => seeAlso.reduce((sum, names) => sum + names.length, 0) === 200000, so: 'Each entry leads to one place in the answer. So one look at each of them is enough.' },
  ],
  hints: [
    'Look at one entry: article 4 names article 1. What does it change in the answer, and at which place?',
    'Prepare an empty list for each article first. Then you can write into any of them at any time.',
    'In which order do you have to go through the articles so that each list comes out in rising order by itself? And how do you notice that the same one is about to be written down twice?',
  ],
  asks: {
    views: { book: BOOK, named: { type: 'map', label: 'named by' } },
    *steps({ seeAlso }) {
      const draw = pictureOf(seeAlso), n = seeAlso.length, all = upTo(n).map((j) => upTo(n).filter((i) => seeAlso[i].includes(j)))
      const table = (shown, now) => ({ pairs: upTo(n).map((j) => [j, shown.includes(j) ? text(all[j]) : '?']), tone: now === undefined ? {} : { now: [now] } })
      yield { say: 'Six articles. An arrow leads from an article to one that it names.', book: draw(), named: table([]) }
      yield { say: 'Article 1 is named by 0, and twice by 4. Its list is 0, 4.', book: draw({ now: [1], pair: [0, 4] }, { now: [[0, 1], [4, 1]] }), named: table([1], 1) }
      yield { say: 'Article 3 is named by 0, 1 and 4, and by itself.', book: draw({ now: [3], pair: [0, 1, 4] }, { now: [[0, 3], [1, 3], [4, 3], [3, 3]] }), named: table([1, 3], 3) }
      yield { say: 'No arrow leads to 2 or to 4. They get a list too, and it is empty.', book: draw({ bad: [2, 4] }), named: table(upTo(n)) }
    },
  },
  hidden: [
    { name: 'One article with no entry', in: { seeAlso: [[]] }, breaks: 'Code that takes at least one entry for granted. The answer is one empty list.', catches: ['Leaves out articles that nobody names'] },
    { name: 'One article that names itself', in: { seeAlso: [[0, 0]] }, breaks: 'Leaving out an article that names itself. The answer is one list with a single 0.', catches: ['Leaves out those that name themselves', 'Writes an article down twice'] },
    { name: 'Three that name one', in: { seeAlso: [[], [0], [0], [0]] }, breaks: 'Leaving out lists that stay empty, or writing the entries from the back. Article 0 is named by 1, 2, 3.', catches: ['Leaves out articles that nobody names', 'Goes from the last article to the first', 'Enters each arrow in both directions'] },
    { name: 'More than ten articles', in: { seeAlso: [[], [0], [0, 4], [], [], [], [4], [], [], [0], [0], [4, 0]] }, breaks: 'Sorting the numbers as if they were texts. Then 10 and 11 come before 2 and 9.', catches: ['Sorts the numbers as text'] },
    { name: 'Twice, but not one after the other', in: { seeAlso: [[], [2, 0, 2], [0, 1, 0]] }, breaks: 'Comparing only neighbours in the old list. Article 1 names 2, then 0, and then 2 again.', catches: ['Writes an article down twice', 'Skips only doubles that stand side by side'] },
    { name: 'The same entries in other lists', in: { seeAlso: [[1, 3, 1], [1, 0, 1], [3, 0, 3], []] }, breaks: 'Comparing only neighbours in the old list, or leaving out article 1, which names itself.', catches: ['Skips only doubles that stand side by side', 'Leaves out those that name themselves'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ seeAlso: spread(r, n, 2 * n) }), breaks: 'Going through all lists for each article. There are 100,000 of both.', catches: ['search-all-lists', 'Goes from the last article to the first', 'Sorts the numbers as text'] },
    { name: 'Largest size, all name the same one', size: 100000, make: (r, n) => ({ seeAlso: upTo(n).map((i) => [n >> 1, ...(i % 3 ? [] : [i === n - 1 ? 0 : i + 1]), ...(i % 2 ? [n >> 1] : [])]) }), want: ({ seeAlso }) => { const n = seeAlso.length; return upTo(n).map((j) => (j === n >> 1 ? upTo(n) : [j ? j - 1 : n - 1].filter((i) => i % 3 === 0))) }, breaks: 'Searching the whole list “named by” before each entry. One of them gets 100,000 entries.', catches: ['search-all-lists', 'Writes an article down twice', 'Skips only doubles that stand side by side'] },
    { name: 'Largest size, one large circle', size: 100000, make: (r, n) => ({ seeAlso: upTo(n).map((i) => [(i + 1) % n]) }), want: ({ seeAlso: { length: n } }) => upTo(n).map((j) => [(j + n - 1) % n]), breaks: 'Going through all lists for each article. Every article is named by the one before it, and the first one by the last.', catches: ['search-all-lists'] },
  ],
  random(r, n) {
    return { seeAlso: n ? spread(r, n, 2 * n) : spread(r, r.int(1, 7), r.int(0, 9)) }
  },
  worst: (n) => ({ seeAlso: upTo(n).map((i) => [(i + 1) % n, (i + 2) % n]) }),

  approaches: [
    {
      id: 'search-all-lists',
      name: 'Search all lists for each article',
      time: 'O(n · (n + m))', space: 'O(1)',
      cost: 'For each of the n articles you open all n lists and read their m entries. With 100,000 articles that is 10 billion lists, each with about two entries.',
      idea: [
        'Take article 0 and go through all lists “see also” from the first to the last. Whenever 0 stands in a list, write down whose list it is.',
        'Then do the same for article 1, and so on for all of them.',
      ],
      right: 'For each article every list is opened, so nobody who names it is missed. The lists are opened in rising order, so the answer rises too. And each list is asked only whether it holds the number, not how often, so nobody is written down twice.',
      use: 'When you need the answer for one article only. Then one walk through all lists is enough, and nothing has to be stored.',
      views: { book: BOOK, named: { type: 'map', label: 'named by' } },
      *steps({ seeAlso }) {
        const draw = pictureOf(seeAlso), n = seeAlso.length, result = []
        const table = (now) => ({ pairs: result.map((names, j) => [j, text(names)]), tone: { now } })
        for (let j = 0; j < n; j++) {
          result.push(upTo(n).filter((i) => seeAlso[i].includes(j)))
          const by = result[j]
          yield { at: by.length ? ['begin', 'found'] : 'begin', say: `Article ${j}: open all ${n} ${n === 1 ? 'list' : 'lists'}. ${by.length ? `It stands in the ${by.length > 1 ? 'lists' : 'list'} of ${list(by)}.` : 'It stands in none of them.'}`, vars: { j }, book: draw({ now: [j], pair: by.filter((i) => i !== j) }, { now: by.map((i) => [i, j]) }), named: table([j]) }
        }
        yield { at: 'end', say: `${n === 1 ? 'The only list is' : `All ${n} lists are`} ready.`, vars: {}, book: draw({ good: upTo(n) }), named: table([]) }
        return result
      },
      code: {
        python: `
def named_by(see_also):
    result = []
    for j in range(len(see_also)):
        names = []                                #@ begin
        for i, entries in enumerate(see_also):
            if j in entries:
                names.append(i)                   #@ found
        result.append(names)
    return result                                 #@ end
`,
        js: `
function namedBy(seeAlso) {
  const result = [];
  for (let j = 0; j < seeAlso.length; j++) {
    const names = [];                             //@ begin
    for (let i = 0; i < seeAlso.length; i++) {
      if (seeAlso[i].includes(j)) names.push(i);  //@ found
    }
    result.push(names);
  }
  return result;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] namedBy(int[][] seeAlso) {
    int n = seeAlso.length;
    int[][] result = new int[n][];
    for (int j = 0; j < n; j++) {
      List<Integer> names = new ArrayList<>();    //@ begin
      for (int i = 0; i < n; i++) {
        for (int entry : seeAlso[i]) {
          if (entry != j) continue;
          names.add(i);                           //@ found
          break;
        }
      }
      result[j] = names.stream().mapToInt(x -> x).toArray();
    }
    return result;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> namedBy(const vector<vector<int>>& seeAlso) {
  int n = seeAlso.size();
  vector<vector<int>> result;
  for (int j = 0; j < n; j++) {
    vector<int> names;                            //@ begin
    for (int i = 0; i < n; i++) {
      const auto& entries = seeAlso[i];
      if (find(entries.begin(), entries.end(), j) != entries.end()) {
        names.push_back(i);                       //@ found
      }
    }
    result.push_back(names);
  }
  return result;                                  //@ end
}
`,
      },
    },
    {
      id: 'write-into-the-goal',
      name: 'Read once, and write at the other end',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the m entries is read once and written once, and there are n lists to prepare. For the largest input that is 300,000 small steps.',
      idea: [
        'Prepare an empty list for each article. Then read the old lists from article 0 to the last one. If article `i` names `j`, write `i` into the list of `j`.',
        'To avoid doubles, look at the **last** entry of this list first. If it is `i` already, article `i` has named `j` before, and there is nothing to write.',
      ],
      right: [
        'Each entry “i names j” belongs to exactly one place in the answer, the list of `j`, and it is written there. Nothing else is written.',
        'The articles are read in rising order, so each list grows in rising order without any sorting. That also explains why the last entry is enough: all entries of article `i` are read one after the other, so an `i` in the list can only be the last one.',
      ],
      use: 'Whenever you have arrows and need to know where they come from, for example to walk against them or to count them.',
      views: { book: BOOK, named: { type: 'map', label: 'named by' } },
      *steps({ seeAlso }) {
        const draw = pictureOf(seeAlso), n = seeAlso.length, result = seeAlso.map(() => [])
        const table = (now) => ({ pairs: result.map((names, j) => [j, text(names)]), tone: { now } })
        yield { at: 'empty', say: `There ${n === 1 ? 'is 1 article' : `are ${n} articles`}, so prepare ${n === 1 ? 'an empty list' : `${n} empty lists`}.`, vars: {}, book: draw(), named: table([]) }
        for (let i = 0; i < n; i++) {
          const goals = once(seeAlso[i]), more = seeAlso[i].filter((j, k) => seeAlso[i].indexOf(j) < k)
          for (const j of goals) result[j].push(i)
          const say = goals.length ? `Article ${i} names ${list(goals)}. Write ${i} into ${goals.length > 1 ? 'these lists' : goals[0] === i ? 'its own list' : 'this list'}.${more.length ? ` For the second ${more[0]} nothing is written, as ${i} is the last entry there.` : ''}` : `Article ${i} names no other, so nothing is written.`
          yield { at: goals.length ? ['read', 'write'] : 'read', say, vars: { i }, book: draw({ now: [i], pair: goals.filter((j) => j !== i) }, { now: goals.map((j) => [i, j]) }), named: table(goals) }
        }
        yield { at: 'end', say: 'All entries are read. Every list is in rising order without any sorting.', vars: {}, book: draw({ good: upTo(n) }), named: table([]) }
        return result
      },
      code: {
        python: `
def named_by(see_also):
    result = [[] for _ in see_also]               #@ empty
    for i, entries in enumerate(see_also):        #@ read
        for j in entries:
            if not result[j] or result[j][-1] != i:
                result[j].append(i)               #@ write
    return result                                 #@ end
`,
        js: `
function namedBy(seeAlso) {
  const result = seeAlso.map(() => []);           //@ empty
  for (let i = 0; i < seeAlso.length; i++) {      //@ read
    for (const j of seeAlso[i]) {
      if (result[j].at(-1) !== i) result[j].push(i);   //@ write
    }
  }
  return result;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] namedBy(int[][] seeAlso) {
    int n = seeAlso.length;
    List<List<Integer>> result = new ArrayList<>();
    for (int j = 0; j < n; j++) result.add(new ArrayList<>());   //@ empty
    for (int i = 0; i < n; i++) {                 //@ read
      for (int j : seeAlso[i]) {
        List<Integer> names = result.get(j);
        if (names.isEmpty() || names.get(names.size() - 1) != i) names.add(i);   //@ write
      }
    }
    int[][] lists = new int[n][];
    for (int j = 0; j < n; j++) {
      lists[j] = result.get(j).stream().mapToInt(x -> x).toArray();
    }
    return lists;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> namedBy(const vector<vector<int>>& seeAlso) {
  int n = seeAlso.size();
  vector<vector<int>> result(n);                  //@ empty
  for (int i = 0; i < n; i++) {                   //@ read
    for (int j : seeAlso[i]) {
      if (result[j].empty() || result[j].back() != i) result[j].push_back(i);   //@ write
    }
  }
  return result;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Writes an article down twice', js: turnWith({ test: 'true' }) },
    { name: 'Leaves out articles that nobody names', js: turnWith({ end: 'result.filter((names) => names.length)' }) },
    { name: 'Leaves out those that name themselves', js: turnWith({ test: 'i !== j && result[j].at(-1) !== i' }) },
    { name: 'Goes from the last article to the first', js: turnWith({ loop: 'let i = seeAlso.length - 1; i >= 0; i--' }) },
    { name: 'Sorts the numbers as text', js: turnWith({ end: 'result.map((names) => names.sort())' }) },
    { name: 'Enters each arrow in both directions', js: turnWith({ more: 'result[i].push(j);', test: 'true', end: 'result.map((names) => [...new Set(names)].sort((a, b) => a - b))' }) },
    { name: 'Skips only doubles that stand side by side', js: turnWith({ test: 'seeAlso[i][k] !== seeAlso[i][k - 1]' }) },
  ],
  mistakes: [
    { title: 'No list for an article that nobody names', text: 'If a list is made only when the first entry comes, articles without one are missing, and all later lists move up by one place. Prepare a list for **each** article at the beginning.', wrong: 'Leaves out articles that nobody names', shows: { seeAlso: [[1], []] } },
    { title: 'Two entries for two arrows', text: 'If article 1 names article 0 twice, there are two arrows between them. But the question is who names it, and that is one article. Look at the last entry before you write.', wrong: 'Writes an article down twice', shows: { seeAlso: [[], [0, 0]] } },
    { title: 'Sorting numbers as text', text: 'In JavaScript `sort()` without a comparison turns numbers into texts, and then 10 comes before 9. Here no sorting is needed at all, if you read the articles in rising order.', wrong: 'Sorts the numbers as text', shows: { seeAlso: [[], [], [], [], [], [], [], [], [], [0], [0]] } },
  ],
  questions: [
    { q: 'What do you get if you turn the answer round once more?', a: 'The lists “see also” again, but tidied up: each list is in rising order and without doubles. That is a well-known trick to sort all lists of neighbours at once in O(n + m), without a single comparison of two entries.' },
    { q: 'How do you find the article that is named most often?', a: 'You only need the lengths of the new lists, so a counter for each article is enough. Take care of doubles here as well, for example by keeping for each article who was counted last.' },
    { q: 'What are turned arrows good for?', a: 'You can walk against them. To find out who can reach a place, turn all arrows round and walk from this place. With one walk along the arrows and one against them you see whether everybody can reach everybody.' },
    { q: 'Could it be done without lists that grow?', a: 'Yes. Count first how often each article is named. Then each list gets its own stretch in one long row, and a second walk fills the stretches. It takes less memory, and large networks are often stored like that.' },
  ],
  related: ['neighbour-lists-from-links', 'strongly-connected-groups', 'do-the-maps-lead-to-every-island'],
}

/** So many entries, spread over the lists by chance. In each list an article comes up twice at most, and that happens rarely. */
function spread(r, n, entries) {
  const seeAlso = upTo(n).map(() => [])
  for (let k = 0; k < entries; k++) { const i = r.int(0, n - 1), j = r.int(0, n - 1); if (seeAlso[i].filter((x) => x === j).length < (n > 3 ? 2 : 1)) seeAlso[i].push(j) }
  return seeAlso
}
// The quick way with one thing changed, for the answers that are wrong
function turnWith({ loop = 'let i = 0; i < seeAlso.length; i++', test = 'result[j].at(-1) !== i', more = '', end = 'result' }) {
  return `
function namedBy(seeAlso) {
  const result = seeAlso.map(() => []);
  for (${loop}) {
    for (let k = 0; k < seeAlso[i].length; k++) {
      const j = seeAlso[i][k];
      ${more}
      if (${test}) result[j].push(i);
    }
  }
  return ${end};
}
`
}
