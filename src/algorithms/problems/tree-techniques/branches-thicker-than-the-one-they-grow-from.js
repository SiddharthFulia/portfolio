const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// Who grows from whom, as places in the list. -1 is the trunk, null a tag that nobody has.
function grow(branches) {
  const place = new Map(branches.map(([tag], i) => [tag, i])), on = branches.map(([, from]) => (from === 0 ? -1 : place.get(from) ?? null)), kids = branches.map(() => [])
  on.forEach((p, i) => { if (p !== null && p >= 0) kids[p].push(i) })
  const trunk = on.indexOf(-1), order = trunk < 0 ? [] : [trunk]
  for (const i of order) for (const k of kids[i]) order.push(k)
  return { on, kids, trunk, order }
}
// The oak as it is drawn: the tag in each circle, the thickness below it
const oak = (branches) => { const { on, kids, trunk } = grow(branches), cells = branches.map((b) => b[0]), notes = branches.map((b) => b[2]); return { on, trunk, tree: (tone = {}) => ({ cells, kids, root: trunk, tone, notes }) } }
// An oak with n branches: on(i) says from which earlier one the i-th grows, mm(i) how thick it is. tagOf(i) are their tags.
const planted = (n, on, mm, tagOf) => range(0, n).map((i) => [tagOf(i), i ? tagOf(on(i)) : 0, mm(i)])

export default {
  rank: 14001,
  title: 'Branches thicker than the one they grow from',
  also: ['employees earning more than their managers', 'nodes greater than their parent', 'compare each node with its parent'],
  level: 'easy',
  sections: ['hashing'],
  parts: { 'tree-techniques': 'parent-lists-and-codes' },
  tags: ['tree', 'hash map'],
  topics: ['trees', 'hash-tables'],
  about: 'A forester has measured all branches of an oak. Find those that are thicker than the branch they grow from.',

  task: [
    'A forester has hung a tag with a number on every branch of an old oak and measured how thick each one is. In `branches` stands one entry for each, `[tag, parent, mm]`: its own tag, the tag of the branch it grows from, and its thickness in millimetres. The trunk has a tag too, and its `parent` is 0.',
    'A branch should be thinner than the one it grows from. Where it is thicker, something is wrong with the list, and the forester has to climb up again.',
    'Return the tags of all branches that are thicker than the one they grow from, in the order in which they stand in the list. Equally thick is fine. The trunk grows from nothing and is never returned.',
  ],
  call: {
    name: 'measureAgain',
    takes: { branches: { type: 'int[][]', label: 'Branches: tag, parent, mm', min: 0, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int[]',
    valid({ branches }) {
      if (branches.some((b) => b.length !== 3)) return 'Each branch needs three numbers: its tag, the tag it grows from, and its thickness.'
      if (branches.some(([tag, , mm]) => tag < 1 || mm < 1 || mm > 5000)) return 'Tags begin with 1, and the thickness is between 1 and 5,000 mm.'
      if (new Set(branches.map((b) => b[0])).size < branches.length) return 'Two branches have the same tag.'
      if (branches.filter((b) => b[1] === 0).length !== 1) return 'Exactly one entry is the trunk. Write 0 as the tag it grows from.'
      const { on, order } = grow(branches)
      if (on.includes(null)) return 'A branch grows from a tag that is not in the list.'
      if (order.length < branches.length) return 'Some branches grow from each other in a circle. All have to lead back to the trunk.'
      return undefined
    },
  },
  examples: [
    { in: { branches: [[31, 14, 60], [43, 27, 55], [14, 0, 95], [52, 31, 70], [27, 14, 40], [66, 27, 40], [75, 52, 20], [18, 31, 35]] }, out: [43, 52], why: 'Branch 43 has 55 mm and grows from 27 with 40 mm. Branch 52 has 70 mm and grows from 31 with 60 mm. Branch 66 is as thick as 27, and that is fine.' },
    { in: { branches: [[8, 5, 30], [5, 0, 80], [2, 8, 30]] }, out: [], why: '8 is thinner than the trunk, and 2 is exactly as thick as 8.' },
    { in: { branches: [[3, 0, 12], [9, 3, 20], [4, 9, 25], [6, 4, 21]] }, out: [9, 4], why: 'The branches get thicker on the way out from 12 to 20 to 25. 6 is thicker than the trunk, but it grows from 4, and that one is thicker still.' },
  ],
  limits: [
    { is: '1 to 100,000 branches', so: 'Looking through the whole list for each branch makes up to 10 billion comparisons.' },
    { is: 'Tags from 1 to 1,000,000', so: 'The tags are in no order, and many numbers are missing. A tag does not tell you where its entry stands.' },
    { is: 'Thickness from 1 to 5,000 mm', met: ({ branches }) => branches.some((b) => b[2] === 5000) && branches.some((b) => b[2] === 1) },
  ],
  hints: [
    'For one branch you need two numbers: its own thickness and the one of the branch it grows from. The first stands right there. How do you get the second?',
    'The entry you need can stand anywhere, also further down in the list. What could you write down in a first round, so that no search is needed in the second?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the tags, and below each its mm' } },
    *steps({ branches }) {
      const { tree } = oak(branches), at = (...tags) => tags.map((t) => branches.findIndex((b) => b[0] === t)), draw = (say, tone) => ({ say, tree: tree(tone) })
      yield draw('Eight branches with their tags. Tag 14 is the trunk, 95 mm thick.', { now: at(14) })
      yield draw('31 grows from the trunk and has 60 mm. 60 is less than 95, as it should be.', { now: at(31), pair: at(14) })
      yield draw('52 grows from 31. With 70 mm it is thicker than 31 with 60. Somebody has to measure again.', { bad: at(52), pair: at(31) })
      yield draw('66 and 27 both have 40 mm. Equally thick is fine.', { now: at(66), pair: at(27) })
      yield draw('43 has 55 mm, but 27 only 40. That the trunk is thicker than both does not help.', { bad: at(43), pair: at(27) })
      yield draw('So the answer is 43 and 52, in the order of the list. There 43 stands before 52.', { bad: at(43, 52) })
    },
  },
  hidden: [
    { name: 'Only the trunk', in: { branches: [[7, 0, 300]] }, breaks: 'Taking 0 mm for the branch that the trunk grows from. Then the trunk is thicker and gets into the answer.' },
    { name: 'Two branches, equally thick', in: { branches: [[1, 0, 5000], [2, 1, 5000]] }, breaks: 'Writing `>=` instead of `>`. Both have 5,000 mm, and nobody has to climb up again.', catches: ['Takes equally thick ones too'] },
    { name: 'The trunk stands last', in: { branches: [[3, 2, 9], [2, 1, 8], [1, 0, 7]] }, breaks: 'Comparing while the map is still being filled. Each branch stands before the one it grows from, and all the answers are missed.', catches: ['Knows only the branches read so far'] },
    { name: 'Thicker than the trunk, but in order', in: { branches: [[1, 0, 1], [2, 1, 50], [3, 2, 40]] }, breaks: 'Comparing with the trunk. 3 is thicker than it, but thinner than 2, from which it grows.', catches: ['Compares every branch with the trunk'] },
    { name: 'Tags with large gaps', in: { branches: [[1000000, 0, 20], [999999, 1000000, 30], [5, 999999, 10]] }, breaks: 'Taking the tag for a place in the list. There are three entries, and the tags go up to a million.', catches: ['Takes the tag for the place in the list'] },
    { name: 'The same tags as places', in: { branches: [[2, 0, 10], [1, 2, 20], [3, 1, 15]] }, breaks: 'Again the tag as a place. All tags from 1 to 3 are there, only not in this order, so it goes wrong without an error.', catches: ['Takes the tag for the place in the list'] },
    { name: 'One branch carries three', in: { branches: [[4, 0, 30], [8, 4, 31], [6, 4, 29], [7, 4, 32]] }, breaks: 'Returning the tag of the branch below. It would be 4, the trunk, and twice at that. Wanted are 8 and 7.', catches: ['Returns the branch they grow from'] },
    { name: 'Later in the list, smaller tag', in: { branches: [[50, 0, 3], [40, 50, 4], [20, 50, 2], [30, 50, 5]] }, breaks: 'Sorting the answer by tag. 40 stands before 30 in the list, so it comes first.', catches: ['Sorts the answer by tag'] },
    { name: 'A thousand by chance', size: 1000, make: 'random', breaks: 'Comparing with the trunk, or `>=` in place of `>`. Among 1,000 branches there is an example for nearly every mistake.', catches: ['Compares every branch with the trunk', 'Knows only the branches read so far'] },
    { name: 'Largest size, all on the trunk', size: 100000, make: (r, n) => ({ branches: planted(n, () => 0, (i) => (i ? 1 + (i % 5000) : 2500), (i) => n - i).reverse() }), breaks: 'Searching the list for each branch. All grow from the trunk, and its entry is the last one.', catches: ['search-the-list', 'Knows only the branches read so far'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ branches: planted(n, (i) => i - 1, (i) => 5000 - (i % 2500), (i) => i + 1).reverse() }), want: ({ branches: { length: n } }) => range(1, Math.ceil(n / 2500)).map((k) => k * 2500 + 1).reverse(), breaks: 'Going along the row of 100,000 branches by recursion. There is no need to go anywhere, one look is enough.', catches: ['search-the-list', 'Knows only the branches read so far'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching again for each branch, now with tags that are spread over a million numbers.', catches: ['search-the-list', 'Takes equally thick ones too', 'Compares every branch with the trunk'] },
  ],
  random(r, n = r.int(1, 8)) {
    const small = n <= 8, near = r.chance(0.5), most = small ? 9 : 5000, tags = small ? r.shuffle(range(1, 30)) : r.shuffle(range(0, n)).map((i) => i * 10 + r.int(1, 10))
    return { branches: r.shuffle(planted(n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), () => r.int(1, most), (i) => tags[i])) }
  },
  worst: (n) => ({ branches: planted(n, () => 0, (i) => 1 + (i % 9), (i) => i + 1).reverse() }),

  approaches: [
    {
      id: 'search-the-list',
      name: 'Search the list for each branch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n branches the list is read until the right entry comes, on average half of it. With 100,000 branches that is 5 billion entries.',
      idea: [
        'Take the branches one after the other. The entry of a branch names the tag it grows from. Go through the list until you find the entry with this tag, and compare the two thicknesses.',
        'The trunk has 0 there and is left out.',
      ],
      right: 'Each tag stands in the list exactly once, so the search ends at the one entry that is meant. Every branch is compared with the one it grows from and with no other. The branches are taken in the order of the list, so the answer has that order too.',
      use: 'For a list you check once and that has no more than a few thousand entries. It needs no memory beside the answer.',
      views: { tree: { type: 'tree', label: 'the tags, and below each its mm' }, list: { type: 'row', label: 'the tags in the order of the list', index: false } },
      *steps({ branches }) {
        const { on, tree } = oak(branches), list = (tone = {}) => ({ cells: branches.map((b) => b[0]), tone }), again = []
        yield { at: 'begin', say: 'Take one branch after the other and look up how thick the one is from which it grows.', vars: {}, tree: tree(), list: list() }
        for (const [i, [tag, from, mm]] of branches.entries()) {
          if (from === 0) { yield { at: [], say: `${tag} is the trunk. It grows from nothing, so there is nothing to compare.`, vars: {}, tree: tree({ gone: [i] }), list: list({ gone: [i] }) }; continue }
          const p = on[i], other = branches[p][2], thick = mm > other
          if (thick) again.push(tag)
          yield { at: ['search', ...(thick ? ['thick'] : [])], say: `${tag} grows from ${from}. Read from the front until ${from} comes: ${p ? `${p + 1} entries` : 'the first entry'}. ${mm} mm is ${thick ? `more than ${other} mm, so measure ${tag} again.` : `${mm === other ? 'just as much as' : 'less than'} ${other} mm.`}`, vars: { tag, mm, other }, tree: tree({ [thick ? 'bad' : 'now']: [i], pair: [p] }), list: list({ kept: range(0, p), [thick ? 'bad' : 'now']: [i], pair: [p] }) }
        }
        yield { at: 'end', say: again.length ? `To be measured again: ${said(again)}.` : 'No branch is thicker than the one it grows from.', vars: {}, tree: tree({ bad: branches.flatMap((b, i) => (again.includes(b[0]) ? [i] : [])) }), list: list() }
        return again
      },
      code: {
        python: `
def measure_again(branches):
    again = []                                     #@ begin
    for tag, parent, mm in branches:
        if parent == 0:
            continue
        for other, _, other_mm in branches:
            if other == parent:                    #@ search
                if mm > other_mm:
                    again.append(tag)              #@ thick
                break
    return again                                   #@ end
`,
        js: `
function measureAgain(branches) {
  const again = [];                                //@ begin
  for (const [tag, parent, mm] of branches) {
    if (parent === 0) continue;
    for (let i = 0; i < branches.length; i++) {
      if (branches[i][0] !== parent) continue;     //@ search
      if (mm > branches[i][2]) again.push(tag);    //@ thick
      break;
    }
  }
  return again;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] measureAgain(int[][] branches) {
    List<Integer> again = new ArrayList<>();       //@ begin
    for (int[] branch : branches) {
      if (branch[1] == 0) continue;
      for (int[] other : branches) {
        if (other[0] != branch[1]) continue;       //@ search
        if (branch[2] > other[2]) again.add(branch[0]);      //@ thick
        break;
      }
    }
    return again.stream().mapToInt(i -> i).toArray();        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> measureAgain(const vector<vector<int>>& branches) {
  vector<int> again;                               //@ begin
  for (const vector<int>& branch : branches) {
    if (branch[1] == 0) continue;
    for (const vector<int>& other : branches) {
      if (other[0] != branch[1]) continue;         //@ search
      if (branch[2] > other[2]) again.push_back(branch[0]);  //@ thick
      break;
    }
  }
  return again;                                    //@ end
}
`,
      },
    },
    {
      id: 'thickness-by-tag',
      name: 'Write down the thickness by tag',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two rounds through the list. Entering a tag into the map and looking it up take about the same time, however long the list is.',
      idea: [
        'The search is always for the same thing: how thick is the branch with this tag? So answer that for all tags in advance. In a first round, write into a map for each tag how thick its branch is.',
        'In a second round each branch needs only one look: the tag it grows from leads straight to the thickness to compare with. That one list of links upwards is a whole tree, but to compare neighbours in it nobody has to climb around.',
      ],
      right: 'After the first round the map holds the right thickness for each tag, also for those that stand further down in the list. That is why there are two rounds and not one. In the second round each branch meets exactly the number the search would have found. 0 stands for no tag, so the trunk is left out.',
      use: 'Whenever entries point at each other by a name or a number: first make a map of all names, then follow the pointers.',
      views: { tree: { type: 'tree', label: 'the tags, and below each its mm' }, thick: { type: 'map', label: 'thick: tag, and its mm' } },
      *steps({ branches }) {
        const { on, tree } = oak(branches), pairs = branches.map(([tag, , mm]) => [tag, mm]), map = (tone = {}) => ({ pairs, tone }), again = []
        yield { at: 'fill', say: `First round: write the thickness of each branch into the map, under its tag. ${branches.length === 1 ? 'There is one entry' : `That makes ${branches.length} entries`}.`, vars: {}, tree: tree(), thick: map() }
        for (const [i, [tag, from, mm]] of branches.entries()) {
          if (from === 0) { yield { at: [], say: `${tag} is the trunk. There is nothing to compare it with.`, vars: {}, tree: tree({ gone: [i] }), thick: map({ gone: [tag] }) }; continue }
          const p = on[i], other = branches[p][2], thick = mm > other
          if (thick) again.push(tag)
          yield { at: ['look', ...(thick ? ['thick'] : [])], say: `${tag} grows from ${from}. The map says ${other} mm for ${from}. ${thick ? `${mm} is more, so ${tag} has to be measured again.` : mm === other ? `${mm} is the same, and that is fine.` : `${mm} is less, as it should be.`}`, vars: { tag, mm }, tree: tree({ [thick ? 'bad' : 'now']: [i], pair: [p] }), thick: map({ pair: [from] }) }
        }
        yield { at: 'end', say: again.length ? `One look for each branch was enough. The answer is ${said(again)}.` : 'One look for each branch was enough, and all of them are in order.', vars: {}, tree: tree({ bad: branches.flatMap((b, i) => (again.includes(b[0]) ? [i] : [])) }), thick: map() }
        return again
      },
      code: {
        python: `
def measure_again(branches):
    thick = {tag: mm for tag, _, mm in branches}   #@ fill
    again = []
    for tag, parent, mm in branches:
        if parent == 0:
            continue
        if mm > thick[parent]:                     #@ look
            again.append(tag)                      #@ thick
    return again                                   #@ end
`,
        js: `
function measureAgain(branches) {
  const thick = new Map();
  for (const [tag, , mm] of branches) thick.set(tag, mm);    //@ fill
  const again = [];
  for (const [tag, parent, mm] of branches) {
    if (parent === 0) continue;
    if (mm > thick.get(parent)) {                  //@ look
      again.push(tag);                             //@ thick
    }
  }
  return again;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] measureAgain(int[][] branches) {
    Map<Integer, Integer> thick = new HashMap<>();
    for (int[] branch : branches) thick.put(branch[0], branch[2]);     //@ fill
    List<Integer> again = new ArrayList<>();
    for (int[] branch : branches) {
      if (branch[1] == 0) continue;
      if (branch[2] > thick.get(branch[1])) {      //@ look
        again.add(branch[0]);                      //@ thick
      }
    }
    return again.stream().mapToInt(i -> i).toArray();        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> measureAgain(const vector<vector<int>>& branches) {
  unordered_map<int, int> thick;
  for (const vector<int>& branch : branches) thick[branch[0]] = branch[2];   //@ fill
  vector<int> again;
  for (const vector<int>& branch : branches) {
    if (branch[1] == 0) continue;
    if (branch[2] > thick[branch[1]]) {            //@ look
      again.push_back(branch[0]);                  //@ thick
    }
  }
  return again;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Knows only the branches read so far',
      js: `
function measureAgain(branches) {
  const thick = new Map(), again = [];
  for (const [tag, from, mm] of branches) {
    thick.set(tag, mm);
    if (thick.has(from) && mm > thick.get(from)) again.push(tag);
  }
  return again;
}
`,
    },
    {
      name: 'Compares every branch with the trunk',
      js: `
function measureAgain(branches) {
  const trunk = branches.find((b) => b[1] === 0)[2];
  return branches.filter((b) => b[2] > trunk).map((b) => b[0]);
}
`,
    },
    {
      name: 'Takes equally thick ones too',
      js: `
function measureAgain(branches) {
  const thick = new Map(branches.map((b) => [b[0], b[2]]));
  return branches.filter((b) => b[1] && b[2] >= thick.get(b[1])).map((b) => b[0]);
}
`,
    },
    {
      name: 'Takes the tag for the place in the list',
      js: `
function measureAgain(branches) {
  const again = [];
  for (const [tag, from, mm] of branches) {
    const other = branches[from - 1];
    if (from && mm > other[2]) again.push(tag);
  }
  return again;
}
`,
    },
    {
      name: 'Sorts the answer by tag',
      js: `
function measureAgain(branches) {
  const thick = new Map(branches.map((b) => [b[0], b[2]]));
  return branches.filter((b) => b[1] && b[2] > thick.get(b[1])).map((b) => b[0]).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Returns the branch they grow from',
      js: `
function measureAgain(branches) {
  const thick = new Map(branches.map((b) => [b[0], b[2]]));
  return branches.filter((b) => b[1] && b[2] > thick.get(b[1])).map((b) => b[1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling the map and comparing in one round', text: 'A branch may stand in the list before the one it grows from. Then the map knows nothing about that one yet, and a wrong entry slips through. Fill the map first, then compare.', wrong: 'Knows only the branches read so far', shows: { branches: [[3, 2, 9], [2, 1, 8], [1, 0, 7]] } },
    { title: 'Taking a tag for a place', text: 'If the tags were 1, 2, 3 and so on in the order of the list, `branches[from - 1]` would do. Here they are any numbers. Translate a tag into its entry with a map.', wrong: 'Takes the tag for the place in the list', shows: { branches: [[2, 0, 10], [1, 2, 20], [3, 1, 15]] } },
    { title: 'A missing branch counts as 0 mm', text: 'Somebody who reads 0 for an unknown tag makes the trunk thicker than nothing. Leave it out on purpose, by its 0 in the second place.' },
    { title: 'Sorting the answer', text: 'The forester goes through the list from top to bottom, so the tags are wanted in this order. If you go through the list yourself, they come out like that, and there is nothing to sort.', wrong: 'Sorts the answer by tag', shows: { branches: [[50, 0, 3], [40, 50, 4], [20, 50, 2], [30, 50, 5]] } },
  ],
  questions: [
    { q: 'How do I find branches that are thicker than any branch between them and the trunk?', a: 'Then one look upwards is not enough. Go from the trunk outwards and pass on the smallest thickness on the way so far. Each branch compares itself with that number. This too is one round, but the order matters: a branch may only come after the one it grows from.' },
    { q: 'What if the tags were the numbers from 0 to n − 1?', a: 'Then a plain list takes the place of the map, and if the entries stand in the order of their tags, you need nothing at all: `branches[from]` is the right entry already.' },
    { q: 'Can I sort instead of using a map?', a: 'Yes. Sort a copy of the entries by tag and search each tag by halving. That costs O(n log n) and is a little slower, but it needs no map. Keep the order of the list for the answer.' },
  ],
  related: ['do-these-parents-form-a-tree', 'size-of-every-subtree', 'pair-with-given-sum'],
}
