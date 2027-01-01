const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const and = (letters) => [...letters].join(', ').replace(/, (?=[^,]*$)/, ' and ')
const nth = (i) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][i]
const put = (text, i, letter) => text.slice(0, i) + letter + text.slice(i + 1)
// The places where two texts of the same length differ
const apart = (a, b) => range(0, a.length).filter((i) => a[i] !== b[i])
const other = (r, letter, letters) => r.pick([...letters].filter((x) => x !== letter))

export default {
  rank: 491,
  title: 'Is this one wrong letter away from a name',
  known: ['trie', 'fuzzy search'],
  also: ['word store that allows one change', 'word with exactly one letter changed', 'spell check with one substitution'],
  level: 'medium',
  tags: ['trie', 'depth-first search', 'hash set', 'recursion', 'string matching'],
  topics: ['tries', 'hash-tables', 'graph-traversal'],
  about: 'A printer got one letter wrong on some name badges. Find out which badges can come from a name of the list in this way.',

  task: [
    'For a party name badges were printed, and the printer has a fault: now and then it puts one wrong letter in place of the right one. It never leaves a letter out and never adds one.',
    'You get the list of `names`, all different, and the text of some `badges`. For each badge say whether there is a name that differs from it in exactly one letter. A name that stands on the badge without a fault does not count for it, but another name may.',
    'Return a list of true and false in the order of the badges.',
  ],
  call: {
    name: 'oneLetterOff',
    takes: {
      names: { type: 'string[]', label: 'Names', least: 1, upTo: 5000, most: 5 },
      badges: { type: 'string[]', label: 'Badges', least: 1, upTo: 2000, most: 5 },
    },
    gives: 'bool[]',
    valid({ names, badges }) {
      const odd = [...names, ...badges].find((x) => !/^[a-z]{1,10}$/.test(x))
      if (odd !== undefined) return `“${odd}” is not allowed. Take 1 to 10 small letters from a to z.`
      if (new Set(names).size < names.length) return 'Every name may stand in the list only once.'
    },
  },
  examples: [
    { in: { names: ['mila', 'mina', 'nina', 'nino', 'tom'], badges: ['mimo', 'tom', 'tina'] }, out: [false, false, true], why: 'mimo has two wrong letters or more, whatever name you lay beside it. tom is a name itself, and no other one is close. tina becomes nina or mina by one letter.' },
    { in: { names: ['rose'], badges: ['rose', 'nose', 'ros', 'roses', 'nosy'] }, out: [false, true, false, false, false], why: 'Only nose has exactly one wrong letter. ros and roses have another length, and nosy has two wrong letters.' },
    { in: { names: ['ada', 'ida'], badges: ['ada', 'ida', 'eda'] }, out: [true, true, true], why: 'ada is one letter away from ida, and the other way round. eda is close to both.' },
  ],
  limits: [
    { is: '1 to 5,000 names and 1 to 2,000 badges', so: 'Laying every badge beside every name makes 10 million comparisons.' },
    { is: '1 to 10 letters from a to z', so: 'One place of a badge can be changed in 25 ways, all ten places together in 250. That is far less than 5,000 names.', met: ({ names, badges }) => names.some((x) => x.length === 10) && badges.some((x) => x.length === 10) },
  ],
  hints: [
    'You know the badge, and the list may be long. How many texts are there at all that differ from the badge in exactly one letter?',
    'Many of these texts begin in a way in which no name begins. How can you see that before you have written the whole text?',
    'Go through the badge letter by letter in a tree of all names. Besides the place in the tree you need one more piece of knowledge about the way so far. Which?',
  ],
  asks: {
    views: { names: { type: 'set', label: 'names' }, badge: { type: 'row', label: 'badge', index: false }, name: { type: 'row', label: 'name beside it', index: false } },
    *steps({ names, badges }) {
      const draw = (say, badge, name, tone = {}, vars = {}) => {
        const off = badge.length === name.length ? apart(badge, name) : [], same = range(0, badge.length).filter((i) => name && !off.includes(i))
        return { say, vars, names: { cells: names, tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((i) => names[i])])) }, badge: { cells: badge, tone: { good: same, bad: off } }, name: { cells: name, tone: { good: same, bad: off } } }
      }
      const [first, second, third] = badges
      yield draw('Five names are on the list. The printer sometimes puts one wrong letter on a badge.', '', '')
      yield draw(`${third}: with an n in front it would be nina. One letter is wrong, so this badge can come from nina: true.`, third, 'nina', { good: [2] }, { answer: true })
      yield draw(`${first}: against mina there are two wrong letters. The printer makes only one fault on a badge.`, first, 'mina', { bad: [1] })
      yield draw(`${first}: nino does not help either, and the others are no closer. The answer is false.`, first, 'nino', { bad: [0, 1, 2, 3, 4] }, { answer: false })
      yield draw(`${second} is on the list, but then no letter is wrong. No other name is one letter away from it: false.`, second, 'tom', { now: [4] }, { answer: false })
    },
  },
  cases: [
    { name: 'A single letter', in: { names: ['a'], badges: ['a', 'b'] } },
    { name: 'A name that is close to another', in: { names: ['lena', 'lina', 'karl'], badges: ['lena', 'karl', 'lina'] } },
    { name: 'Beginning of a longer name', in: { names: ['rosemary', 'ann'], badges: ['nose', 'rosa', 'an', 'anna'] } },
    { name: 'Wrong letter in front and at the end', in: { names: ['paul', 'emma'], badges: ['saul', 'pauk', 'imma', 'emmy'] } },
    { name: 'Two letters swapped', in: { names: ['tom', 'leo'], badges: ['tmo', 'elo', 'lee'] } },
    { name: 'The right letter leads to a dead end', in: { names: ['bena', 'cara'], badges: ['bara', 'cena'] } },
    { name: 'Two faults in different names', in: { names: ['abcd', 'xycd'], badges: ['aycx', 'aycd', 'xbcd'] } },
    { name: 'Ten letters, wrong in the middle', in: { names: ['maximilian', 'bartholome'], badges: ['maxikilian', 'bartxxlome'] } },
    { name: 'The same badge twice', in: { names: ['ute', 'uwe'], badges: ['ule', 'ule', 'ulf'] } },
    { name: 'A single badge that is too short', in: { names: ['ada'], badges: ['ad'] } },
  ],
  large: [500, 5000],
  random(r, n) {
    const small = n === undefined, letters = small ? 'abc' : 'aeinrst'
    const names = [...new Set(r.list(n ?? r.int(2, 5), () => r.word(small ? r.int(1, 4) : r.int(4, 10), letters)))]
    const badges = r.list(small ? r.int(2, 5) : Math.min(n, 2000), () => {
      let x = r.pick(names)
      for (let faults = r.int(0, 2); faults > 0; faults--) { const i = r.int(0, x.length - 1); x = put(x, i, other(r, x[i], letters)) }
      return x
    })
    return { names, badges }
  },
  // The names differ in front and end alike. A badge fails only at its end, for every letter that is tried in front.
  worst(n) {
    const name = (i, end) => LETTERS[i % 26] + LETTERS[Math.floor(i / 26) % 26] + LETTERS[Math.floor(i / 676) % 26] + 'berth' + end
    return { names: range(0, n).map((i) => name(i, 'ol')), badges: range(0, Math.min(n, 2000)).map((i) => name(i, i % 2 ? 'xy' : 'oy')) }
  },

  approaches: [
    {
      id: 'beside-every-name',
      name: 'Lay each badge beside every name',
      time: 'O(q · n · k)', space: 'O(1)',
      growth: false,
      cost: 'q badges, n names and at most k letters in one of them. A comparison may stop at the second wrong letter, but with a badge that fits nowhere each name is taken up once.',
      idea: [
        'Take a badge and go through the names. Skip those with another length.',
        'Otherwise go through both letter by letter and count the places where they differ. If it is exactly one, the answer for this badge is true.',
      ],
      right: 'This is the task itself, done by hand: no name is left out, and the number of different places is counted in full.',
      use: 'For a few badges, or if more than one fault should be allowed: then only the number that is compared with changes.',
      views: { names: { type: 'set', label: 'names' }, badge: { type: 'row', label: 'badge', index: false }, name: { type: 'row', label: 'name beside it', index: false } },
      *steps({ names, badges }) {
        const out = []
        for (const badge of badges) {
          let hit = false
          for (const [n, name] of names.entries()) {
            const gone = names.slice(0, n), first = n ? '' : `Badge ${badge}. `
            if (name.length !== badge.length) {
              yield { at: 'length', say: `${first}${name} has ${name.length} letters, not ${badge.length}. Skip it.`, names: { cells: names, tone: { gone, bad: [name] } }, badge: { cells: badge }, name: { cells: name } }
              continue
            }
            const all = apart(badge, name), off = all.slice(0, 2), good = range(0, all.length > 1 ? off[1] : name.length).filter((i) => !off.includes(i))
            hit = off.length === 1
            yield { at: ['count', ...(off.length ? ['differ'] : []), ...(hit ? ['fits'] : [])], say: `${first}${name}: ${off.length === 0 ? 'no letter is different. The name itself does not count.' : hit ? `only the ${nth(off[0])} letter is different. The answer is true.` : `the ${nth(off[0])} letter is different, and so is the ${nth(off[1])}. That is one too many.`}`, vars: { wrong: off.length }, names: { cells: names, tone: { gone, [hit ? 'good' : 'bad']: [name] } }, badge: { cells: badge, tone: { good, bad: off } }, name: { cells: name, tone: { good, bad: off } } }
            if (hit) break
          }
          if (!hit) yield { at: 'none', say: `No name is left for ${badge}. The answer is false.`, names: { cells: names, tone: { gone: names } }, badge: { cells: badge }, name: { cells: '' } }
          out.push(hit)
        }
        return out
      },
      code: {
        python: `
def one_letter_off(names, badges):
    def has_fit(badge):
        for name in names:
            if len(name) != len(badge):
                continue                         #@ length
            wrong = 0
            for a, b in zip(name, badge):
                if a != b:                       #@ count
                    wrong += 1                   #@ differ
                    if wrong > 1:
                        break
            if wrong == 1:
                return True                      #@ fits
        return False                             #@ none

    return [has_fit(badge) for badge in badges]
`,
        js: `
function oneLetterOff(names, badges) {
  return badges.map((badge) => hasFit(names, badge));
}

function hasFit(names, badge) {
  for (const name of names) {
    if (name.length !== badge.length) continue;  //@ length
    let wrong = 0;
    for (let i = 0; i < name.length && wrong < 2; i++) {
      if (name[i] !== badge[i]) wrong++;         //@ count differ
    }
    if (wrong === 1) return true;                //@ fits
  }
  return false;                                  //@ none
}
`,
        java: `
class Solution {
  static boolean[] oneLetterOff(String[] names, String[] badges) {
    boolean[] answer = new boolean[badges.length];
    for (int b = 0; b < badges.length; b++) answer[b] = hasFit(names, badges[b]);
    return answer;
  }

  static boolean hasFit(String[] names, String badge) {
    for (String name : names) {
      if (name.length() != badge.length()) continue;   //@ length
      int wrong = 0;
      for (int i = 0; i < name.length() && wrong < 2; i++) {
        if (name.charAt(i) != badge.charAt(i)) wrong++;   //@ count differ
      }
      if (wrong == 1) return true;               //@ fits
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool hasFit(const vector<string>& names, const string& badge) {
  for (const string& name : names) {
    if (name.size() != badge.size()) continue;   //@ length
    int wrong = 0;
    for (size_t i = 0; i < name.size() && wrong < 2; i++) {
      if (name[i] != badge[i]) wrong++;          //@ count differ
    }
    if (wrong == 1) return true;                 //@ fits
  }
  return false;                                  //@ none
}

vector<bool> oneLetterOff(const vector<string>& names, const vector<string>& badges) {
  vector<bool> answer;
  for (const string& badge : badges) answer.push_back(hasFit(names, badge));
  return answer;
}
`,
      },
    },
    {
      id: 'try-every-change',
      name: 'Try every other letter at every place',
      time: 'O(n · k + q · k²)', space: 'O(n · k)',
      growth: false,
      cost: 'A badge with k letters gives 25 · k changed texts, and writing and looking up one of them takes k steps. The number of names plays no part any more once they are stored.',
      idea: [
        'Put all names into a hash set, where a text is found at once.',
        'For each badge repair every place in turn: put in each of the 25 other letters and look up whether the result is a name.',
        'Leave out the letter that stands there already. Otherwise the badge itself would be looked up.',
      ],
      right: 'A text that differs from the badge in exactly one letter comes from choosing the place and another letter. All these choices are tried, and each one makes exactly one difference. So a name is found exactly if there is one.',
      use: 'When there are many names and the texts are short. With a large alphabet or long texts it gets slow, because the changes grow with both.',
      views: { badge: { type: 'row', label: 'badge, the open place as ?', index: false }, names: { type: 'set', label: 'set of names' } },
      *steps({ names, badges }) {
        const known = new Set(names), out = []
        yield { at: 'store', say: `Put the ${names.length} names into a set. Then one look tells whether a text is a name.`, badge: { cells: '' }, names: { cells: names } }
        for (const badge of badges) {
          let hit = null
          for (let i = 0; i < badge.length && !hit; i++) {
            const texts = [...LETTERS].filter((c) => c !== badge[i]).map((c) => put(badge, i, c))
            hit = texts.find((x) => known.has(x)) ?? null
            const tone = { good: range(0, badge.length).filter((k) => k !== i), now: [i] }
            yield { at: hit ? ['change', 'fits'] : 'change', say: `${i ? '' : `Badge ${badge}. `}Other letters at the ${nth(i)} place: ${hit ? `with ${hit[i]} it is ${hit}, and that is a name. The answer is true.` : `${texts[0]}, ${texts[1]} and so on to ${texts.at(-1)}. None is a name.`}`, vars: { place: i }, badge: { cells: hit ? hit : put(badge, i, '?'), tone }, names: { cells: names, tone: hit ? { good: [hit] } : {} } }
          }
          if (!hit) yield { at: 'none', say: `All ${25 * badge.length} changes of ${badge} were looked up. The answer is false.`, badge: { cells: badge, tone: { bad: range(0, badge.length) } }, names: { cells: names } }
          out.push(!!hit)
        }
        return out
      },
      code: {
        python: `
def one_letter_off(names, badges):
    known = set(names)                           #@ store

    def has_fit(badge):
        for i in range(len(badge)):
            front, back = badge[:i], badge[i + 1:]
            for letter in "abcdefghijklmnopqrstuvwxyz":
                if letter != badge[i] and front + letter + back in known:   #@ change
                    return True                  #@ fits
        return False                             #@ none

    return [has_fit(badge) for badge in badges]
`,
        js: `
function oneLetterOff(names, badges) {
  const known = new Set(names);                  //@ store
  return badges.map((badge) => hasFit(known, badge));
}

function hasFit(known, badge) {
  for (let i = 0; i < badge.length; i++) {
    const front = badge.slice(0, i), back = badge.slice(i + 1);
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      if (letter !== badge[i] && known.has(front + letter + back)) {   //@ change
        return true;                             //@ fits
      }
    }
  }
  return false;                                  //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] oneLetterOff(String[] names, String[] badges) {
    Set<String> known = new HashSet<>(Arrays.asList(names));   //@ store
    boolean[] answer = new boolean[badges.length];
    for (int b = 0; b < badges.length; b++) answer[b] = hasFit(known, badges[b]);
    return answer;
  }

  static boolean hasFit(Set<String> known, String badge) {
    char[] text = badge.toCharArray();
    for (int i = 0; i < text.length; i++) {
      for (char letter = 'a'; letter <= 'z'; letter++) {
        if (letter == badge.charAt(i)) continue;
        text[i] = letter;                        //@ change
        if (known.contains(new String(text))) return true;   //@ fits
      }
      text[i] = badge.charAt(i);
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

bool hasFit(const unordered_set<string>& known, const string& badge) {
  string text = badge;
  for (size_t i = 0; i < text.size(); i++) {
    for (char letter = 'a'; letter <= 'z'; letter++) {
      if (letter == badge[i]) continue;
      text[i] = letter;                          //@ change
      if (known.count(text)) return true;        //@ fits
    }
    text[i] = badge[i];
  }
  return false;                                  //@ none
}

vector<bool> oneLetterOff(vector<string> names, vector<string> badges) {
  unordered_set<string> known(names.begin(), names.end());   //@ store
  vector<bool> answer;
  for (const string& badge : badges) answer.push_back(hasFit(known, badge));
  return answer;
}
`,
      },
    },
    {
      id: 'one-slip-in-the-tree',
      name: 'Walk down a tree of letters with one slip',
      time: 'O(n · k + q · v)', space: 'O(n · k)',
      growth: false,
      cost: 'v is the number of nodes that one badge visits. After the slip only the right letters may follow, so there are at most 26 · k² of them. Only letters that occur in a name are tried: with 5,000 names about 100 nodes if nothing fits, fewer if a name is found.',
      idea: [
        'Store the names in a tree of letters, a trie: names with the same beginning share their way, and a mark shows where a name ends.',
        'Go down with the letters of the badge. Once on the way you may slip and take another letter than the badge has. Remember in `slipped` whether that has happened.',
        'First try the right letter. If that leads nowhere and the slip is still free, try all other children. After a slip only the right letter is left.',
        'At the end of the badge two things have to be true: the slip was used, and a name ends at this node.',
      ],
      right: 'Each name is one way in the tree. Compared with the badge, a way has no wrong letter, one, or more. Ways with a second wrong letter are given up at once, all others are followed to the end. So a name with exactly one wrong letter is reached, and nothing else can answer true.',
      use: 'For large lists of names and for longer texts. With a number in place of `slipped` it also allows two or three faults, where trying all changes would take far too long.',
      views: { tree: { type: 'tree', label: 'names as a tree of letters' }, badge: { type: 'row', label: 'badge', index: false } },
      *steps({ names, badges }) {
        const cells = [''], kids = [[]], ends = new Set(), out = []
        const find = (node, letter) => kids[node].find((j) => cells[j] === letter)
        const draw = (at, say, tone, badge = '', letters = {}, vars = {}) => ({
          at, say, vars,
          tree: { cells, kids: kids.map((k) => [...k, null, null]), notes: Object.fromEntries([...ends].map((e) => [e, 'end'])), tone },
          badge: { cells: badge, tone: letters },
        })
        for (const name of names) {
          let node = 0, old = ''
          const fresh = []
          for (const letter of name) {
            let next = find(node, letter)
            if (next === undefined) { next = cells.length; cells.push(letter); kids.push([]); kids[node].push(next); fresh.push(next) } else old += letter
            node = next
          }
          ends.add(node)
          yield draw(['add', 'mark'], `Store ${name}. ${old ? `The way over ${and(old)} is there already${fresh.length ? `, only ${and(fresh.map((j) => cells[j]))} ${fresh.length === 1 ? 'is' : 'are'} new` : ''}.` : `It gets ${fresh.length} new nodes.`} The last one is marked as an end.`, { now: fresh.length ? fresh : [node] })
        }
        for (const badge of badges) {
          const way = [0], gone = [], lose = (i) => { gone.push(i); kids[i].forEach(lose) }
          while (way.length <= badge.length) { const next = find(way.at(-1), badge[way.length - 1]); if (next === undefined) break; way.push(next) }
          const deep = way.length - 1, whole = deep === badge.length
          const why = whole ? (ends.has(way.at(-1)) ? `${badge} is a name itself, but no slip was made, so it does not count.` : 'The badge is over, but no slip was made.') : `${deep ? `Below ${cells[way.at(-1)]}` : 'Below the root'} there is no ${badge[deep]}.`
          yield draw([...(deep ? ['same'] : []), ...(whole ? ['end'] : [])].length ? [...(deep ? ['same'] : []), ...(whole ? ['end'] : [])] : 'slip', `Badge ${badge}. ${deep ? `Go down while the letters agree: ${and(badge.slice(0, deep))}. ` : ''}${why}`, { good: way.slice(1) }, badge, { good: range(0, deep), ...(whole ? {} : { bad: [deep] }) }, { slipped: false })
          let found = null
          for (let i = Math.min(deep, badge.length - 1); i >= 0 && !found; i--) {
            if (way[i + 1] !== undefined) lose(way[i + 1])
            for (const child of kids[way[i]]) {
              if (cells[child] === badge[i]) continue
              const path = [child]
              while (i + path.length < badge.length) { const next = find(path.at(-1), badge[i + path.length]); if (next === undefined) break; path.push(next) }
              const at = i + path.length, over = at === badge.length, fits = over && ends.has(path.at(-1)), after = path.slice(1).map((j) => cells[j])
              const then = after.length ? `Then ${and(after)} ${after.length === 1 ? 'agrees' : 'agree'}. ` : ''
              if (fits) found = [...way.slice(1, i + 1), ...path].map((j) => cells[j]).join('')
              yield draw(['slip', ...(after.length ? ['same'] : []), over ? 'end' : 'stuck'], `Slip at the ${nth(i)} place: ${cells[child]} instead of ${badge[i]}. ${then}${fits ? `A name ends here: ${found}. The answer is true.` : over ? 'The badge is over, but no name ends here.' : `Below ${cells[path.at(-1)]} there is no ${badge[at]}, and the slip is used up.`}`, { gone: [...gone], good: [...way.slice(1, i + 1), ...path.slice(1)], now: [child] }, badge, { good: [...range(0, i), ...range(i + 1, at)], now: [i], ...(over ? {} : { bad: [at] }) }, { slipped: true })
              if (fits) break
              lose(child)
            }
          }
          if (!found) yield draw('none', `Every way with one slip was tried for ${badge}. The answer is false.`, { gone: range(1, cells.length) }, badge, { bad: range(0, badge.length) }, { slipped: false })
          out.push(!!found)
        }
        return out
      },
      code: {
        python: `
END = "end"

def one_letter_off(names, badges):
    root = {}
    for name in names:
        node = root
        for letter in name:
            node = node.setdefault(letter, {})   #@ add
        node[END] = True                         #@ mark
    return [fits(root, badge, 0, False) for badge in badges]


def fits(node, badge, i, slipped):
    if i == len(badge):
        return slipped and END in node           #@ end
    same = node.get(badge[i])
    if same and fits(same, badge, i + 1, slipped):   #@ same
        return True
    if slipped:
        return False                             #@ stuck
    for letter, child in node.items():
        if letter != badge[i] and letter != END and fits(child, badge, i + 1, True):   #@ slip
            return True
    return False                                 #@ none
`,
        js: `
function oneLetterOff(names, badges) {
  const root = { kids: new Map(), end: false };
  for (const name of names) {
    let node = root;
    for (const letter of name) {
      if (!node.kids.has(letter)) node.kids.set(letter, { kids: new Map(), end: false });   //@ add
      node = node.kids.get(letter);
    }
    node.end = true;                             //@ mark
  }
  return badges.map((badge) => fits(root, badge, 0, false));
}

function fits(node, badge, i, slipped) {
  if (i === badge.length) return slipped && node.end;   //@ end
  const same = node.kids.get(badge[i]);
  if (same && fits(same, badge, i + 1, slipped)) return true;   //@ same
  if (slipped) return false;                     //@ stuck
  for (const [letter, child] of node.kids) {
    if (letter !== badge[i] && fits(child, badge, i + 1, true)) return true;   //@ slip
  }
  return false;                                  //@ none
}
`,
        java: `
class Solution {
  static class Node {
    Node[] kids = new Node[26];
    boolean end;
  }

  static boolean[] oneLetterOff(String[] names, String[] badges) {
    Node root = new Node();
    for (String name : names) {
      Node node = root;
      for (char letter : name.toCharArray()) {
        if (node.kids[letter - 'a'] == null) node.kids[letter - 'a'] = new Node();   //@ add
        node = node.kids[letter - 'a'];
      }
      node.end = true;                           //@ mark
    }
    boolean[] answer = new boolean[badges.length];
    for (int b = 0; b < badges.length; b++) answer[b] = fits(root, badges[b], 0, false);
    return answer;
  }

  static boolean fits(Node node, String badge, int i, boolean slipped) {
    if (i == badge.length()) return slipped && node.end;   //@ end
    int right = badge.charAt(i) - 'a';
    Node same = node.kids[right];
    if (same != null && fits(same, badge, i + 1, slipped)) return true;   //@ same
    if (slipped) return false;                   //@ stuck
    for (int c = 0; c < 26; c++) {
      Node child = node.kids[c];
      if (c != right && child != null && fits(child, badge, i + 1, true)) return true;   //@ slip
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Node {
  Node* kids[26] = {};
  bool end = false;
};

bool fits(Node* node, const string& badge, size_t i, bool slipped) {
  if (i == badge.size()) return slipped && node->end;   //@ end
  int right = badge[i] - 'a';
  Node* same = node->kids[right];
  if (same && fits(same, badge, i + 1, slipped)) return true;   //@ same
  if (slipped) return false;                     //@ stuck
  for (int c = 0; c < 26; c++) {
    Node* child = node->kids[c];
    if (c != right && child && fits(child, badge, i + 1, true)) return true;   //@ slip
  }
  return false;                                  //@ none
}

vector<bool> oneLetterOff(vector<string> names, vector<string> badges) {
  Node* root = new Node();
  for (const string& name : names) {
    Node* node = root;
    for (char letter : name) {
      if (!node->kids[letter - 'a']) node->kids[letter - 'a'] = new Node();   //@ add
      node = node->kids[letter - 'a'];
    }
    node->end = true;                            //@ mark
  }
  vector<bool> answer;
  for (const string& badge : badges) answer.push_back(fits(root, badge, 0, false));
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts a badge without any fault as well',
      js: `
function oneLetterOff(names, badges) {
  return badges.map((badge) => names.some((name) => {
    if (name.length !== badge.length) return false;
    let wrong = 0;
    for (let i = 0; i < name.length; i++) if (name[i] !== badge[i]) wrong++;
    return wrong <= 1;
  }));
}
`,
    },
    {
      name: 'Takes a missing or an extra letter for the one fault',
      js: `
function oneLetterOff(names, badges) {
  return badges.map((badge) => names.some((name) => {
    let wrong = Math.abs(name.length - badge.length);
    for (let i = 0; i < Math.min(name.length, badge.length); i++) if (name[i] !== badge[i]) wrong++;
    return wrong === 1;
  }));
}
`,
    },
    {
      name: 'Slips only where the right letter is missing in the tree',
      js: `
function oneLetterOff(names, badges) {
  const root = { kids: new Map(), end: false };
  for (const name of names) {
    let node = root;
    for (const letter of name) {
      if (!node.kids.has(letter)) node.kids.set(letter, { kids: new Map(), end: false });
      node = node.kids.get(letter);
    }
    node.end = true;
  }
  const fits = (node, badge, i, slipped) => {
    if (i === badge.length) return slipped && node.end;
    const same = node.kids.get(badge[i]);
    if (same) return fits(same, badge, i + 1, slipped);
    return !slipped && [...node.kids.values()].some((child) => fits(child, badge, i + 1, true));
  };
  return badges.map((badge) => fits(root, badge, 0, false));
}
`,
    },
    {
      name: 'Does not look whether a name ends at the last node',
      js: `
function oneLetterOff(names, badges) {
  return badges.map((badge) => names.some((name) => {
    if (name.length < badge.length) return false;
    let wrong = 0;
    for (let i = 0; i < badge.length; i++) if (name[i] !== badge[i]) wrong++;
    return wrong === 1;
  }));
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the name itself count', text: 'The task asks for exactly one wrong letter, not for at most one. A badge that is right needs a second name close to it to get a true.', wrong: 'Counts a badge without any fault as well', shows: { names: ['tim'], badges: ['tim'] } },
    { title: 'Mixing up a wrong and a missing letter', text: 'The printer replaces a letter, it does not drop one. So only names of the same length come into question, and the lengths have to be compared first.', wrong: 'Takes a missing or an extra letter for the one fault', shows: { names: ['jan'], badges: ['jana'] } },
    { title: 'Trusting the right letter', text: 'If the badge agrees with some name for a while, the fault can still lie earlier. When the way with the right letter fails, come back and try the other children too.', wrong: 'Slips only where the right letter is missing in the tree', shows: { names: ['bena', 'cara'], badges: ['bara'] } },
    { title: 'Forgetting the mark at the end', text: 'The way of a short badge can end in the middle of a long name. Only a node with a mark is the end of a name.', wrong: 'Does not look whether a name ends at the last node', shows: { names: ['rosemary'], badges: ['nose'] } },
  ],
  questions: [
    { q: 'Can a node of the tree be visited twice for one badge?', a: 'No. Exactly one way leads from the root to a node, and this way fixes how many letters were wrong. So for each badge no more nodes are visited than the tree has, however long the badge is.' },
    { q: 'Is there a way without the 25 letters?', a: 'Yes. Store every name k times, each time with a gap at another place, and look up the badge with the same gaps. Then you also have to note which names stand behind a gap text, because a badge that is a name finds itself there.' },
    { q: 'What if two faults are allowed?', a: 'In the tree the yes or no becomes a number of slips that are left. Trying every change grows much faster: with ten letters there are 250 texts with one change, but more than 28,000 with two.' },
    { q: 'How do programs handle missing and extra letters?', a: 'They count the fewest steps that turn one word into the other, where a step replaces, removes or adds a letter. That is the distance between two words, a table filled by dynamic programming.' },
    { q: 'Why try the right letter first?', a: 'For the answer the order does not matter. But most of a badge is right, so this way usually leads deep into the tree, and only a few other children hang there. Near the root there would be many.' },
  ],
  related: ['search-words-with-unknown-letters', 'word-ladder', 'word-store-as-a-tree-of-letters', 'suggest-words-while-typing'],
}
