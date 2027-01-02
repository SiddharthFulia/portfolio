const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const lettersIn = (words) => words.reduce((sum, w) => sum + w.length, 0)
// The tree of all beginnings: point 0 is the empty board
const treeOf = (words) => {
  const parent = [-1], text = [''], at = new Map([['', 0]])
  for (const w of words) for (let i = 1; i <= w.length; i++) { const t = w.slice(0, i); if (!at.has(t)) { at.set(t, parent.length); parent.push(at.get(w.slice(0, i - 1))); text.push(t) } }
  const kids = parent.map(() => [])
  parent.forEach((p, v) => v && kids[p].push(v))
  return { parent, text, at, kids }
}
const marksOf = ({ parent, kids }, begins) => { const wins = kids.map((k) => !k.length && begins); for (let v = parent.length - 1; v > 0; v--) if (!wins[v]) wins[parent[v]] = true; return wins }
const TREE = { type: 'tree', label: 'all beginnings of words, the empty board on top' }
const draw = (t, tone = {}, notes) => ({ cells: t.text.map((x) => x.at(-1) ?? ''), kids: t.kids, tone, ...(notes ? { notes: Object.fromEntries(notes.map((x, v) => [v, x]).filter(([, x]) => x !== undefined)) } : {}) })
const pathTo = (t, v) => { const out = []; for (let u = v; u > 0; u = t.parent[u]) out.push(u); return out }
const quoted = (x) => (x ? `“${x}”` : 'The empty board')
const roundsSaid = (n) => (n === 1 ? '1 round' : `${n} rounds`)
const said = (out) => (out ? `Return “${out}”.` : 'No first letter is good, so return an empty text.')

export default {
  rank: 23023,
  title: 'Last letter on a tree of words',
  also: ['word game on a trie', 'loser starts the next round', 'win or lose on purpose', 'k rounds of a game on prefixes'],
  level: 'hard',
  sections: ['search-trees', 'strings'],
  parts: { games: 'positions' },
  tags: ['trie', 'game theory', 'tree'],
  topics: ['tries', 'trees'],
  about: 'Two waiters write a word letter by letter, and whoever loses a round begins the next. Only the last round counts. Find the good first letters.',

  task: [
    'Two waiters write on the board in front of a café, one letter each in turn. What stands there must always be the beginning of a word in `words`, or a whole one. Whoever cannot add a letter loses the round. Then the board is wiped, and the **loser begins** the next round.',
    'They play `rounds` rounds, and only the last one counts: whoever loses it has to put away the chairs. Both play as well as possible, and for that it may be good to lose a round on purpose.',
    'You begin the first round. Return all letters with which you can begin it so that you win the last round for certain, as one text in the order of the alphabet. If there is no such letter, return an empty text.',
    'A round goes on after a whole word if a longer word of the list begins with it. A word may be empty, and the same word may be there twice.',
  ],
  call: {
    name: 'firstLetters',
    takes: {
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 100000, most: 6 },
      rounds: { type: 'int', label: 'Rounds', min: 1, max: 1000000000, most: 1000000000 },
    },
    gives: 'string',
    valid: ({ words }) => (words.some((w) => !/^[a-z]*$/.test(w)) ? 'Words: only small letters from a to z.' : lettersIn(words) > 100000 ? 'Words: at most 100,000 letters in all of them together.' : undefined),
  },
  examples: [
    { in: { words: ['milk', 'mint', 'me', 'ham'], rounds: 2 }, out: 'm', why: 'After m the other one writes i or e, and then you can choose to lose the first round. So you begin the second one, and there h wins: a and m follow, and the other one is stuck.' },
    { in: { words: ['tea', 'ale', 'all', 'ice'], rounds: 2 }, out: '', why: 'All words have three letters. Whoever begins a round also writes its last letter and wins it. So the other one begins the second round and wins that.' },
    { in: { words: ['go', 'got', 'at', ''], rounds: 1 }, out: 'g', why: 'After g the other one writes o, and you end with t. That “go” is a whole word does not end the round. After a the other one writes t, and you are stuck.' },
  ],
  limits: [
    { is: '1 to 100,000 words', so: 'Each word can be read once. To look through the whole list again for each letter would take far too long.' },
    { is: 'Up to 100,000 letters in all words together', met: ({ words }) => lettersIn(words) === 100000, so: 'That can be one single word. All its beginnings written out one by one would fill 5 billion letters.' },
    { is: '1 to 1,000,000,000 rounds', so: 'Playing round after round is too slow, even if a round took a single step. Something has to repeat itself.' },
  ],
  hints: [
    'Take one round alone. Put all beginnings of words into a tree in which each line adds a letter. From which points does the one to write win? Begin with the points from which no letter leads on.',
    'With two rounds, losing the first one can be good. So ask two questions for the same tree: can the one to write force a win, and can they force a loss?',
    'Write down for 1, 2, 3, 4 rounds whether the one who begins wins the last one. It depends only on whether the one who begins the next round would win it. How long can it take until this repeats?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ words }) {
      const t = treeOf(words), v = (x) => t.at.get(x), show = (say, tone) => ({ say, tree: draw(t, tone) })
      yield show('Four words: milk, mint, me and ham. Each way down from the top is the beginning of a word. Two rounds are played.')
      yield show('The first round. You write m, and the other one may go on with i or e.', { now: [v('m')], pair: [v('mi'), v('me')] })
      yield show('The letter a is not allowed after m, because no word begins with “ma”.', { bad: [v('m')] })
      yield show('The other one writes e. You are stuck and lose this round. So you begin the next one.', { now: [v('m')], bad: [v('me')] })
      yield show('The second round is the last one. You write h, a and m have to follow, and the other one is stuck.', { good: [v('h'), v('ha'), v('ham')] })
      yield show('If the other one writes i, you can lose the first round too. With h you would win it and lose the second one. Return “m”.', { good: [v('m')], bad: [v('h')] })
    },
  },
  hidden: [
    { name: 'Only the empty word', in: { words: [''], rounds: 3 }, breaks: 'Looking for a first letter that is not there. You are stuck in every round, lose it and begin the next one.' },
    { name: 'One letter, an even number of rounds', in: { words: ['a', 'a'], rounds: 4 }, breaks: 'Forgetting that the loser begins. Whoever begins wins each round here, so you begin the rounds 1 and 3 only.', catches: ['Plays each round to win it'] },
    { name: 'Losing when it pays', in: { words: ['a', 'bc'], rounds: 5 }, breaks: 'Counting rounds without looking at the tree. Who can win or lose at will begins every round and wins the last one.', catches: ['Takes losing for the opposite of winning'] },
    { name: 'The first round must be lost', in: { words: ['i', 'up', 'us'], rounds: 3 }, breaks: 'Winning the first round with i. Then the other one loses the second one on purpose, begins the last one and wins it.' },
    { name: 'A word inside a longer one', in: { words: ['wet', 'we', 'a'], rounds: 1 }, breaks: 'Ending the round at a whole word. After “we” the letter t can still be added.', catches: ['Ends a round at a whole word'] },
    { name: 'Nobody who begins can win', in: { words: ['ab', 'cd', 'ce'], rounds: 7 }, breaks: 'Thinking that more rounds must help. You begin, lose, begin again and lose again, whatever you write.', catches: ['Always wants to lose the first round'] },
    { name: 'One long word, three rounds', size: 100000, make: (r, n) => ({ words: [r.word(n, 'abcdefghijklmnopqrstuvwxyz')], rounds: 3 }), breaks: 'Keeping each beginning as a text of its own, and functions that call themselves for the next letter, 300,000 calls deep.', catches: ['play-every-round'] },
    { name: 'Many words, most rounds', size: 100000, make: 'random', breaks: 'Going through the tree once for each round. A billion rounds with up to 100,000 points are far too many steps.', catches: ['play-every-round', 'once-for-each-round'] },
    { name: 'Most words, one letter each', size: 100000, make: (r, n) => ({ words: upTo(n).map(() => r.word(1, 'acegikmoqsuwy')), rounds: 999999999 }), breaks: 'Keeping a mark for each pair of beginning and round. The tree is tiny here, but the rounds alone fill the memory.', catches: ['play-every-round', 'once-for-each-round', 'Lets the winner begin the next round'] },
    { name: 'Words that share a long beginning', size: 100000, make: (r, n) => ({ words: upTo(Math.max(1, Math.floor(n / 200))).map(() => 'z'.repeat(Math.max(0, Math.min(n, 200) - 2)) + r.word(2, 'abcdefghijklm')), rounds: 2 }), breaks: 'Treating each word as a way of its own. The first 198 letters are the same in all 500 words.' },
    { name: 'Most rounds, both are possible', size: 100000, make: (r, n) => ({ words: ['a', 'bc', ...upTo(Math.max(0, Math.floor((n - 3) / 5))).map(() => 'x' + r.word(4, 'aeiou'))], rounds: 999999999 }), breaks: 'Going by whether the number of rounds is odd. Here the one who begins can win or lose a round at will.', catches: ['play-every-round', 'once-for-each-round', 'Takes losing for the opposite of winning'] },
  ],
  random: (r, n) => {
    if (n) return { words: upTo(Math.max(1, Math.floor(n / 5))).map(() => r.word(Math.min(n, 5), 'abcdefghijkl')), rounds: 1000000000 }
    const letters = r.pick(['ab', 'abc']), few = r.int(1, 4)
    return { words: upTo(few).map(() => r.word(r.int(r.chance(0.1) ? 0 : 1, 4), letters)), rounds: r.int(1, 5) }
  },
  worst: (n) => ({ words: upTo(Math.max(1, n >> 2)).map((i) => upTo(Math.min(4, n)).map((j) => 'abcdefghijklmnopqrst'[Math.floor(i / 20 ** j) % 20]).join('')), rounds: 1000000000 }),

  approaches: [
    {
      id: 'play-every-round',
      name: 'Play all rounds through',
      time: 'O(r · S · w)', space: 'O(r · S · w)', growth: false,
      cost: 'r is the number of rounds, S the number of letters in all words, w the length of the longest one. For each round and each beginning a mark is kept, and making a text of w letters takes w steps.',
      idea: [
        'A position is what stands on the board and how many rounds are left, this one counted. Ask: does the one who has to write now win the last round?',
        'If a letter can be added, try each one. It is good if the other one does not win the last round after it. If nothing can be added, the one to write has lost this round. In the last round that is the end. Otherwise the same player begins the next round with an empty board.',
        'Put all beginnings of words into a set, so that one look tells whether a letter is allowed. Keep each answer, so that no position is played twice.',
      ],
      right: 'The function follows the rules word by word, and each call has more letters on the board or fewer rounds left, so it comes to an end. It tries all letters for both players, and hence its answer is what both reach with their best play.',
      use: 'For a few short words and few rounds, and to see from its answers what repeats.',
      views: { tree: TREE },
      *steps({ words, rounds }) {
        const t = treeOf(words), known = new Map(), notes = []
        function* wins(v, left) {
          const key = `${v} ${left}`
          if (known.has(key)) return known.get(key)
          let won = false
          if (t.kids[v].length) for (const u of t.kids[v]) { if (!(yield* wins(u, left))) { won = true; break } }
          else won = left > 1 && (yield* wins(0, left - 1))
          known.set(key, won)
          const name = quoted(t.text[v])
          yield { at: t.kids[v].length ? 'choose' : 'stuck', say: t.kids[v].length ? `${name}, ${roundsSaid(left)} left: ${won ? 'some letter is good, so the one to write wins the last round.' : `after ${t.kids[v].length === 1 ? 'the only letter' : 'each letter'} the other one wins the last round.`}` : `${name}, ${roundsSaid(left)} left: no letter can be added. ${left === 1 ? 'This was the last round, so it is lost.' : `The one to write begins the next round and ${won ? 'wins' : 'loses'} the last one.`}`, vars: { left }, tree: draw(t, { now: [v], [won ? 'good' : 'bad']: pathTo(t, v).slice(1) }, notes) }
          return won
        }
        yield { at: 'begin', say: `There ${t.parent.length === 2 ? 'is 1 beginning' : `are ${t.parent.length - 1 || 'no'} beginnings`} of words, apart from the empty board. Try each first letter.`, vars: {}, tree: draw(t) }
        let out = ''
        for (const u of [...t.kids[0]].sort((a, b) => (t.text[a] < t.text[b] ? -1 : 1))) {
          const other = yield* wins(u, rounds)
          if (!other) out += t.text[u]
          yield { at: 'end', say: `Begin with ${t.text[u]}: then the other one ${other ? 'wins' : 'cannot win'} the last round${other ? '' : ', so this letter is good'}.`, vars: {}, tree: draw(t, { [other ? 'bad' : 'good']: [u] }) }
        }
        yield { at: 'end', say: said(out), vars: {}, tree: draw(t, { good: t.kids[0].filter((u) => out.includes(t.text[u])) }) }
        return out
      },
      code: {
        python: `
def first_letters(words, rounds):
    letters = "abcdefghijklmnopqrstuvwxyz"
    starts = {w[:i] for w in words for i in range(len(w) + 1)}   #@ begin
    known = {}

    def wins(written, left):
        key = (written, left)
        if key not in known:
            after = [written + c for c in letters if written + c in starts]
            if after:
                known[key] = not all(wins(text, left) for text in after)   #@ choose
            else:
                known[key] = left > 1 and wins("", left - 1)   #@ stuck
        return known[key]

    return "".join(c for c in letters if c in starts and not wins(c, rounds))   #@ end
`,
        js: `
function firstLetters(words, rounds) {
  const letters = [...'abcdefghijklmnopqrstuvwxyz'];
  const starts = new Set(['']), known = new Map();   //@ begin
  for (const w of words) {
    for (let i = 1; i <= w.length; i++) starts.add(w.slice(0, i));   //@ begin
  }
  function wins(written, left) {
    const key = left + written;
    if (known.has(key)) return known.get(key);
    const after = letters.map((c) => written + c).filter((text) => starts.has(text));
    const won = after.length
      ? after.some((text) => !wins(text, left))      //@ choose
      : left > 1 && wins('', left - 1);              //@ stuck
    known.set(key, won);
    return won;
  }
  return letters.filter((c) => starts.has(c) && !wins(c, rounds)).join('');   //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

class Solution {
  static final Set<String> starts = new HashSet<>();
  static final Map<String, Boolean> known = new HashMap<>();

  static boolean wins(String written, int left) {
    String key = left + written;
    Boolean mark = known.get(key);
    if (mark != null) return mark;
    boolean won = false, stuck = true;
    for (char c = 'a'; c <= 'z' && !won; c++) {
      if (!starts.contains(written + c)) continue;
      stuck = false;
      won = !wins(written + c, left);                //@ choose
    }
    if (stuck) won = left > 1 && wins("", left - 1); //@ stuck
    known.put(key, won);
    return won;
  }

  static String firstLetters(String[] words, int rounds) {
    starts.clear();
    known.clear();
    for (String w : words) {
      for (int i = 1; i <= w.length(); i++) starts.add(w.substring(0, i));   //@ begin
    }
    String good = "";
    for (char c = 'a'; c <= 'z'; c++) {
      if (starts.contains("" + c) && !wins("" + c, rounds)) good += c;   //@ end
    }
    return good;                                     //@ end
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace std;

struct Board {
  set<string> starts;
  map<pair<string, int>, bool> known;

  bool wins(const string& written, int left) {
    auto mark = known.find({written, left});
    if (mark != known.end()) return mark->second;
    bool won = false, stuck = true;
    for (char c = 'a'; c <= 'z' && !won; c++) {
      if (!starts.count(written + c)) continue;
      stuck = false;
      won = !wins(written + c, left);                //@ choose
    }
    if (stuck) won = left > 1 && wins("", left - 1); //@ stuck
    known[{written, left}] = won;
    return won;
  }
};

string firstLetters(const vector<string>& words, int rounds) {
  Board board;
  for (const string& w : words) {
    for (size_t i = 1; i <= w.size(); i++) board.starts.insert(w.substr(0, i));   //@ begin
  }
  string good;
  for (char c = 'a'; c <= 'z'; c++) {
    string text(1, c);
    if (board.starts.count(text) && !board.wins(text, rounds)) good += c;   //@ end
  }
  return good;                                       //@ end
}
`,
      },
    },
    {
      id: 'once-for-each-round',
      name: 'Mark the tree once for each round',
      time: 'O(r · S)', space: 'O(S)', growth: false,
      cost: 'The tree has at most S + 1 points, and for each of the r rounds all of them are marked once. With 100,000 letters and a few hundred rounds that works, with a billion rounds it does not.',
      idea: [
        'Make the beginnings of all words into a tree and give its points numbers. Then a beginning is one number instead of a long text, and each new point has a larger number than the one above it.',
        'Go backwards, from the last round to the first. Only one thing has to be known about the later rounds: `begins`, whether the one who begins the **next** round wins the last one. After the last round there is no next one, so it starts as false.',
        'In a round, a point without a letter to add gets the mark `begins`, because the one who is stuck there begins the next round. Any other point is won if a point below it is not. The mark at the top is the new `begins`. The marks of the first round tell which letters are good.',
      ],
      right: 'What happens after a round depends only on who loses it, so one bit says all about the later rounds. Within a round the points below have larger numbers and are marked first. So each mark is the same as in the full search, from the last round back to the first.',
      use: 'If the words change from round to round. Then nothing repeats, and each round needs its own walk.',
      views: { tree: TREE },
      *steps({ words, rounds }) {
        const t = treeOf(words)
        let begins = false, wins = []
        yield { at: 'build', say: `The tree has ${t.parent.length === 1 ? 'only the empty board' : `${t.parent.length} points, the empty board included`}. Go backwards from the last round.`, vars: { begins }, tree: draw(t) }
        for (let left = 1; left <= rounds; left++) {
          const ends = upTo(t.parent.length).filter((v) => !t.kids[v].length)
          yield { at: 'stuck', say: left === 1 ? `In the last round whoever is stuck has lost. So the ${ends.length === 1 ? 'end is' : `${ends.length} ends are`} lost (L).` : `${roundsSaid(left)} left: whoever is stuck begins the next round and ${begins ? 'wins' : 'does not win'} the last one. So ${ends.length === 1 ? 'the end is' : 'all ends are'} ${begins ? 'won (W)' : 'lost (L)'}.`, vars: { left, begins }, tree: draw(t, { [begins ? 'good' : 'bad']: ends }, t.kids.map((k) => (k.length ? undefined : begins ? 'W' : 'L'))) }
          wins = marksOf(t, begins)
          begins = wins[0]
          yield { at: ['mark', 'top'], say: `Mark the other points from the last one up. A point is won if one below it is lost. The top is ${begins ? 'won' : 'lost'}.`, vars: { left, begins }, tree: draw(t, { good: upTo(wins.length).filter((v) => wins[v]), bad: upTo(wins.length).filter((v) => !wins[v]) }, wins.map((w) => (w ? 'W' : 'L'))) }
        }
        const good = t.kids[0].filter((u) => !wins[u]), out = good.map((u) => t.text[u]).sort().join('')
        yield { at: 'end', say: `These are the marks of the first round. Good are the letters with an L below the top. ${said(out)}`, vars: { begins }, tree: draw(t, { good }, wins.map((w) => (w ? 'W' : 'L'))) }
        return out
      },
      code: {
        python: `
def first_letters(words, rounds):
    parent, step = [-1], {}
    for word in words:
        v = 0
        for c in word:
            if (v, c) not in step:
                step[v, c] = len(parent)
                parent.append(v)                     #@ build
            v = step[v, c]
    inner = set(parent)

    begins, wins = False, []                         #@ build
    for left in range(1, rounds + 1):
        wins = [begins and v not in inner for v in range(len(parent))]   #@ stuck
        for v in range(len(parent) - 1, 0, -1):
            if not wins[v]:
                wins[parent[v]] = True               #@ mark
        begins = wins[0]                             #@ top
    return "".join(sorted(c for (v, c), u in step.items() if v == 0 and not wins[u]))   #@ end
`,
        js: `
function firstLetters(words, rounds) {
  const parent = [-1], step = [{}];
  for (const word of words) {
    let v = 0;
    for (const c of word) {
      if (!step[v][c]) {
        step[v][c] = parent.length;
        parent.push(v);                              //@ build
        step.push({});
      }
      v = step[v][c];
    }
  }
  const inner = new Uint8Array(parent.length), wins = new Uint8Array(parent.length);
  for (const p of parent) if (p >= 0) inner[p] = 1;

  let begins = 0;                                    //@ build
  for (let left = 1; left <= rounds; left++) {
    for (let v = 0; v < parent.length; v++) wins[v] = inner[v] ? 0 : begins;   //@ stuck
    for (let v = parent.length - 1; v > 0; v--) {
      if (!wins[v]) wins[parent[v]] = 1;             //@ mark
    }
    begins = wins[0];                                //@ top
  }
  return Object.keys(step[0]).filter((c) => !wins[step[0][c]]).sort().join('');   //@ end
}
`,
        java: `
class Solution {
  static String firstLetters(String[] words, int rounds) {
    int most = 1, n = 1;
    for (String word : words) most += word.length();
    int[] parent = new int[most];
    int[][] step = new int[26][most];
    for (String word : words) {
      int v = 0;
      for (int i = 0; i < word.length(); i++) {
        int c = word.charAt(i) - 'a';
        if (step[c][v] == 0) {
          parent[n] = v;                             //@ build
          step[c][v] = n++;
        }
        v = step[c][v];
      }
    }
    boolean[] inner = new boolean[n], wins = new boolean[n];
    for (int v = 1; v < n; v++) inner[parent[v]] = true;

    boolean begins = false;                          //@ build
    for (int left = 1; left <= rounds; left++) {
      for (int v = 0; v < n; v++) wins[v] = begins && !inner[v];   //@ stuck
      for (int v = n - 1; v > 0; v--) {
        if (!wins[v]) wins[parent[v]] = true;        //@ mark
      }
      begins = wins[0];                              //@ top
    }
    StringBuilder good = new StringBuilder();
    for (int c = 0; c < 26; c++) {
      if (step[c][0] > 0 && !wins[step[c][0]]) good.append((char) ('a' + c));   //@ end
    }
    return good.toString();                          //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

string firstLetters(const vector<string>& words, int rounds) {
  vector<int> parent{-1};
  vector<array<int, 26>> step(1, array<int, 26>{});
  for (const string& word : words) {
    int v = 0;
    for (char c : word) {
      if (!step[v][c - 'a']) {
        step[v][c - 'a'] = parent.size();
        parent.push_back(v);                         //@ build
        step.push_back({});
      }
      v = step[v][c - 'a'];
    }
  }
  const int n = parent.size();
  vector<char> inner(n, 0), wins(n, 0);
  for (int v = 1; v < n; v++) inner[parent[v]] = 1;

  bool begins = false;                               //@ build
  for (int left = 1; left <= rounds; left++) {
    for (int v = 0; v < n; v++) wins[v] = begins && !inner[v];   //@ stuck
    for (int v = n - 1; v > 0; v--) {
      if (!wins[v]) wins[parent[v]] = 1;             //@ mark
    }
    begins = wins[0];                                //@ top
  }
  string good;
  for (int c = 0; c < 26; c++) {
    if (step[0][c] && !wins[step[0][c]]) good += char('a' + c);   //@ end
  }
  return good;                                       //@ end
}
`,
      },
    },
    {
      id: 'two-marks-are-enough',
      name: 'Two marks for each point are enough',
      time: 'O(S)', space: 'O(S)', growth: false,
      cost: 'The tree of S letters is built once and marked twice. The number of rounds is only looked at once and costs nothing.',
      idea: [
        'One round turns the bit `begins` into a new bit. So only two walks are possible at all: one with lost ends and one with won ends. Do both, and call the marks `to_win` and `to_lose`. In the first the one who is stuck loses, in the second that is just what they want.',
        'Look at the two marks at the top. If the one who begins cannot win a round, `begins` stays false for ever. If they can win a round and can also lose one on purpose, `begins` is true after the last round and stays so: lose each round and begin again, then win the last one.',
        'If they can only win, the bit changes with each round, so the number of rounds decides. This gives `begins` for the second round, and with it the walk whose marks belong to the first one.',
      ],
      right: 'The bit for the last round is the mark at the top of the first walk. If it is false, the same walk follows again and again. If it is true, the second walk follows, and its top says whether the bit stays true or goes back to false, where all begins anew. So these three cases are all there are, and no round has to be played one by one.',
      use: 'Whenever one game is played many times and only who begins is handed on from one to the next.',
      views: { tree: TREE },
      *steps({ words, rounds }) {
        const t = treeOf(words), toWin = marksOf(t, false), toLose = marksOf(t, true), all = upTo(t.parent.length), name = (wins) => wins.map((w) => (w ? 'W' : 'L'))
        const tone = (wins) => ({ good: all.filter((v) => wins[v]), bad: all.filter((v) => !wins[v]) })
        yield { at: 'build', say: `The tree has ${t.parent.length === 1 ? 'only the empty board' : `${t.parent.length} points, the empty board included`}. It is marked twice.`, vars: {}, tree: draw(t) }
        yield { at: 'win', say: `First walk: whoever is stuck loses. The top is ${toWin[0] ? 'W: the one who begins can win a round' : 'L: the one who begins cannot win a round'}.`, vars: {}, tree: draw(t, tone(toWin), name(toWin)) }
        yield { at: 'lose', say: `Second walk: whoever is stuck gets what they want. The top is ${toLose[0] ? 'W: the one who begins can also lose on purpose' : 'L: the one who begins cannot force a loss'}.`, vars: {}, tree: draw(t, tone(toLose), name(toLose)) }
        const begins = rounds > 1 && toWin[0] && (toLose[0] || rounds % 2 === 0), wins = begins ? toLose : toWin
        yield { at: 'case', say: rounds === 1 ? 'There is only one round, so the first walk counts.' : !toWin[0] ? 'Whoever begins a round loses it, if the other one wants that. So in the first round you try to win, and the first walk counts.' : toLose[0] ? 'Whoever begins the second round wins the last one. So you want to lose the first round, and the second walk counts.' : `Only winning is possible, so the rounds go back and forth. ${rounds} is ${rounds % 2 ? 'odd' : 'even'}: whoever begins the second round ${begins ? 'wins' : 'loses'} the last one.`, vars: { begins }, tree: draw(t, tone(wins), name(wins)) }
        const good = t.kids[0].filter((u) => !wins[u]), out = good.map((u) => t.text[u]).sort().join('')
        yield { at: 'end', say: `Good are the letters with an L below the top. ${said(out)}`, vars: { begins }, tree: draw(t, { good }, name(wins)) }
        return out
      },
      code: {
        python: `
def first_letters(words, rounds):
    parent, step = [-1], {}
    for word in words:
        v = 0
        for c in word:
            if (v, c) not in step:
                step[v, c] = len(parent)
                parent.append(v)                     #@ build
            v = step[v, c]
    inner = set(parent)

    def marks(begins):
        wins = [begins and v not in inner for v in range(len(parent))]
        for v in range(len(parent) - 1, 0, -1):
            if not wins[v]:
                wins[parent[v]] = True
        return wins

    to_win = marks(False)                            #@ win
    to_lose = marks(True)                            #@ lose
    begins = rounds > 1 and to_win[0] and (to_lose[0] or rounds % 2 == 0)   #@ case
    wins = to_lose if begins else to_win             #@ case
    return "".join(sorted(c for (v, c), u in step.items() if v == 0 and not wins[u]))   #@ end
`,
        js: `
function firstLetters(words, rounds) {
  const parent = [-1], step = [{}];
  for (const word of words) {
    let v = 0;
    for (const c of word) {
      if (!step[v][c]) {
        step[v][c] = parent.length;
        parent.push(v);                              //@ build
        step.push({});
      }
      v = step[v][c];
    }
  }
  function marks(begins) {
    const wins = step.map((below) => begins && Object.keys(below).length === 0);
    for (let v = parent.length - 1; v > 0; v--) {
      if (!wins[v]) wins[parent[v]] = true;
    }
    return wins;
  }
  const toWin = marks(false);                        //@ win
  const toLose = marks(true);                        //@ lose
  const begins = rounds > 1 && toWin[0] && (toLose[0] || rounds % 2 === 0);   //@ case
  const wins = begins ? toLose : toWin;              //@ case
  return Object.keys(step[0]).filter((c) => !wins[step[0][c]]).sort().join('');   //@ end
}
`,
        java: `
class Solution {
  static boolean[] marks(int[] parent, int n, boolean begins) {
    boolean[] inner = new boolean[n], wins = new boolean[n];
    for (int v = 1; v < n; v++) inner[parent[v]] = true;
    for (int v = n - 1; v >= 0; v--) {
      if (!inner[v]) wins[v] = begins;
      if (v > 0 && !wins[v]) wins[parent[v]] = true;
    }
    return wins;
  }

  static String firstLetters(String[] words, int rounds) {
    int most = 1, n = 1;
    for (String word : words) most += word.length();
    int[] parent = new int[most];
    int[][] step = new int[26][most];
    for (String word : words) {
      int v = 0;
      for (int i = 0; i < word.length(); i++) {
        int c = word.charAt(i) - 'a';
        if (step[c][v] == 0) {
          parent[n] = v;                             //@ build
          step[c][v] = n++;
        }
        v = step[c][v];
      }
    }
    boolean[] toWin = marks(parent, n, false);       //@ win
    boolean[] toLose = marks(parent, n, true);       //@ lose
    boolean begins = rounds > 1 && toWin[0] && (toLose[0] || rounds % 2 == 0);   //@ case
    boolean[] wins = begins ? toLose : toWin;        //@ case
    StringBuilder good = new StringBuilder();
    for (int c = 0; c < 26; c++) {
      if (step[c][0] > 0 && !wins[step[c][0]]) good.append((char) ('a' + c));   //@ end
    }
    return good.toString();                          //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<char> marks(const vector<int>& parent, bool begins) {
  const int n = parent.size();
  vector<char> inner(n, 0), wins(n, 0);
  for (int v = 1; v < n; v++) inner[parent[v]] = 1;
  for (int v = n - 1; v >= 0; v--) {
    if (!inner[v]) wins[v] = begins;
    if (v > 0 && !wins[v]) wins[parent[v]] = 1;
  }
  return wins;
}

string firstLetters(const vector<string>& words, int rounds) {
  vector<int> parent{-1};
  vector<array<int, 26>> step(1, array<int, 26>{});
  for (const string& word : words) {
    int v = 0;
    for (char c : word) {
      if (!step[v][c - 'a']) {
        step[v][c - 'a'] = parent.size();
        parent.push_back(v);                         //@ build
        step.push_back({});
      }
      v = step[v][c - 'a'];
    }
  }
  const vector<char> toWin = marks(parent, false);   //@ win
  const vector<char> toLose = marks(parent, true);   //@ lose
  const bool begins = rounds > 1 && toWin[0] && (toLose[0] || rounds % 2 == 0);   //@ case
  const vector<char>& wins = begins ? toLose : toWin;   //@ case
  string good;
  for (int c = 0; c < 26; c++) {
    if (step[0][c] && !wins[step[0][c]]) good += char('a' + c);   //@ end
  }
  return good;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Plays each round to win it', '!below[v]', 'toWin'],
    ['Takes losing for the opposite of winning', '!below[v]', 'toWin[0] && rounds % 2 === 0 ? toLose : toWin'],
    ['Lets the winner begin the next round', '!below[v]', 'rounds > 1 && (toLose[0] && (!toWin[0] || rounds % 2 === 0)) ? toWin : rounds > 1 ? toLose : toWin'],
    ['Ends a round at a whole word', 'whole[v]', 'rounds > 1 && toWin[0] && (toLose[0] || rounds % 2 === 0) ? toLose : toWin'],
    ['Always wants to lose the first round', '!below[v]', 'rounds > 1 ? toLose : toWin'],
  ].map(([name, ends, pick]) => ({
    name,
    js: `
function firstLetters(words, rounds) {
  const parent = [-1], step = [{}], below = [0], whole = [false];
  for (const word of words) {
    let v = 0;
    for (const c of word) {
      if (!step[v][c]) { step[v][c] = parent.length; below[v]++; below.push(0); whole.push(false); parent.push(v); step.push({}); }
      v = step[v][c];
    }
    whole[v] = v > 0;
  }
  const marks = (begins) => {
    const wins = parent.map(() => false);
    for (let v = parent.length - 1; v >= 0; v--) {
      if (!below[v] || (${ends})) wins[v] = begins;
      if (v && !wins[v]) wins[parent[v]] = true;
    }
    return wins;
  };
  const toWin = marks(false), toLose = marks(true), wins = ${pick};
  return Object.keys(step[0]).filter((c) => !wins[step[0][c]]).sort().join('');
}
`,
  })),
  mistakes: [
    { title: 'Trying to win every round', text: 'Only the last round counts. Whoever wins a round lets the other one begin the next. If beginning is good, it may be better to lose until the last round comes.', wrong: 'Plays each round to win it', shows: { words: ['a', 'bc', 'bde'], rounds: 2 } },
    { title: 'Taking “can lose” for the opposite of “can win”', text: 'These are two questions. With some words the one who begins can do both, with others neither. So the tree has to be marked twice, and the second marks cannot be read off the first ones.', wrong: 'Takes losing for the opposite of winning', shows: { words: ['a', 'bc'], rounds: 3 } },
    { title: 'Ending the round when a word is complete', text: 'The rule speaks of who cannot add a letter. After “to” one may go on to “tone” if it is in the list. Only a point with nothing below it ends the round.', wrong: 'Ends a round at a whole word', shows: { words: ['to', 'ton'], rounds: 1 } },
    { title: 'Wanting to lose the first round in any case', text: 'Beginning the second round is good only if the one who begins can win the last one from there. That depends on the tree, and sometimes on the number of rounds as well.', wrong: 'Always wants to lose the first round', shows: { words: ['a'], rounds: 3 } },
  ],
  questions: [
    { q: 'Why does the walk begin with the last point and not with a function that calls itself?', a: 'A word may have 100,000 letters, and then the calls would be just as deep. New points always get larger numbers than the ones above them, so a loop from the last number to the first meets everything below a point before the point itself.' },
    { q: 'What if the winner begins the next round?', a: 'Then whoever is stuck gets the opposite: they win the last round if the one who begins the next round does not. Put `not begins` at the ends instead of `begins`. There are again only two possible walks, so the rest of the idea stays.' },
    { q: 'Could the list be sorted instead of building a tree?', a: 'Yes. In a sorted list all words with the same beginning stand side by side, so a point of the tree is a part of the list. That saves the memory for the lines, but sorting reads many letters more than once.' },
    { q: 'Can the one who begins be able to neither win nor lose?', a: 'Yes, with the words “ab” and “acd”: after a the other one chooses whether b or c follows, and so who will be stuck. Then the other one decides each round, and you lose the last one.' },
  ],
  related: ['token-on-a-network-of-arrows', 'won-or-lost-for-any-allowed-moves', 'game-that-may-go-on-forever', 'value-of-a-game-tree'],
}
