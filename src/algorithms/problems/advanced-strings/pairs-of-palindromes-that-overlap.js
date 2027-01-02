const PRIME = 1000000007
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const t = (x) => `${x}`.replace('-', '−')

// Every place where a piece is a palindrome, as [first, last], the middles from left to right.
function palindromesOf(text) {
  const all = []
  for (let middle = 0; middle < 2 * text.length - 1; middle++) for (let l = middle >> 1, r = l + (middle % 2); l >= 0 && r < text.length && text[l] === text[r]; l--, r++) all.push([l, r])
  return all
}
// A bar reaches over all of its lanterns, so a single one has some width too.
const barsOf = (text, all) => all.map(([a, b]) => [a - 0.4, b + 0.4, text.slice(a, b + 1)])
// The answer when it is known how many garlands begin and how many end at each lantern.
function answerFrom(n, begins, ends) {
  let all = 0n, done = 0n, apart = 0n
  for (let i = 0; i < n; i++) { all += BigInt(begins(i)); apart += BigInt(begins(i)) * done; done += BigInt(ends(i)) }
  return Number((all * (all - 1n) / 2n - apart) % BigInt(PRIME))
}
const pairsOf = (n) => (n * (n - 1)) / 2

export default {
  rank: 6016,
  title: 'Pairs of palindromes that overlap',
  known: ["Manacher's algorithm"],
  also: ['count intersecting palindromic substrings', 'overlapping palindrome pairs modulo', 'pairs of palindromic substrings with a common position'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { 'advanced-strings': 'z-array-and-manacher', arrays: 'all-stretches' },
  tags: ['string matching', 'two pointers', 'difference array', 'prefix sums', 'counting'],
  topics: [],
  about: 'A garland hangs over every stretch of lanterns that looks the same from both sides. How many pairs of garlands get tangled?',

  task: [
    'Along a quay hangs a long row of lanterns. Their colours are written as a `text`, one small letter for each. Over every stretch of neighbouring lanterns that looks the same from both sides somebody hangs a garland, from its first to its last lantern. A single lantern is such a stretch as well. If the same colours stand at two places, each place gets a garland of its own.',
    'Two garlands get tangled when they hang over at least one common lantern. Return the number of pairs of garlands that get tangled, as the remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'tangledPairs',
    takes: { text: { type: 'string', label: 'Colours of the lanterns', least: 1, upTo: 200000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'annas' }, out: 7, why: 'Seven garlands: five over one lantern each, one over “nn” and one over “anna”. “anna” is tangled with “nn” and four single ones, “nn” with its two single ones.' },
    { in: { text: 'ooo' }, out: 10, why: 'Six garlands make 15 pairs. Five of them have nothing in common: three pairs of single lanterns, and “oo” with the lantern beside it, on either side.' },
    { in: { text: 'sun' }, out: 0, why: 'Only three single lanterns, and each has its own garland. Hanging side by side is no tangle.' },
  ],
  limits: [
    { is: '1 to 200,000 lanterns', so: 'Lanterns of one colour get up to 20 billion garlands. They cannot even be listed, and their pairs have 21 digits.' },
  ],
  hints: [
    'Tangled pairs can share their lanterns in many ways. Pairs that are not tangled look much the same: one garland ends, and later the other begins. Which of the two is easier to count?',
    'For that it is enough to know how many garlands begin at each lantern and how many end there. Who knows these two lists needs one walk.',
    'All garlands around one middle begin at neighbouring lanterns, one at each. So the longest of them says everything: +1 over a whole stretch. How do you add 1 to a stretch without touching every place of it?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'lanterns' }, garlands: { type: 'intervals', label: 'garlands, from the first to the last lantern' } },
    *steps({ text }) {
      const all = palindromesOf(text), bars = barsOf(text, all)
      const where = (a, b) => all.findIndex(([x, y]) => x === a && y === b)
      const draw = (say, tone = {}, cells = {}, some = bars) => ({ say, text: { cells: text, tone: cells }, garlands: { bars: some, tone } })
      yield draw('Five lanterns in the colours a, n, n, a, s.', {}, {}, [])
      yield draw('Seven stretches look the same from both sides: each single lantern, “nn” and “anna”.')
      yield draw('“anna” and “nn” hang over common lanterns. They are tangled.', { now: [where(0, 3), where(1, 2)] }, { now: [1, 2] })
      yield draw('“anna” and the last s hang side by side and have no lantern in common. They do not count.', { bad: [where(0, 3), where(4, 4)] }, { bad: [4], pair: [0, 1, 2, 3] })
      yield draw('Seven of all 21 pairs are tangled. Asked for is this number.')
    },
  },
  hidden: [
    { name: 'One lantern', in: { text: 'k' }, breaks: 'Pairing a garland with itself. One garland makes no pair.' },
    { name: 'Two colours side by side', in: { text: 'ab' }, breaks: 'Taking garlands for tangled that only hang next to each other. They need a common lantern.', catches: ['Counts garlands that hang side by side'] },
    { name: 'Two lanterns of one colour', in: { text: 'eggs' }, breaks: 'Looking only for stretches with a lantern in the middle. “gg” has its middle in a gap.', catches: ['Forgets stretches of even length'] },
    { name: 'Three lanterns in two colours', in: { text: 'pop' }, breaks: 'Taking every pair in both orders. “pop” is tangled with each single lantern, and that makes three pairs, not six.', catches: ['Counts every pair twice'] },
    { name: 'Long stretches inside each other', in: { text: 'level' }, breaks: 'Hanging only the longest garland around each middle. “eve” and “level” have the same middle and are both there.', catches: ['Hangs only the longest garland around each middle'] },
    { name: 'The same colours at two places', in: { text: 'noxno' }, breaks: 'Counting equal stretches once. Here “n” and “o” hang at two places each, far from each other, and nothing is tangled.', catches: ['Counts garlands that hang side by side'] },
    { name: 'Two bumps with one gap', in: { text: 'aabb' }, breaks: 'A place too far on one side. The garland over “aa” ends right before the one over “bb” begins.', catches: ['Counts garlands that hang side by side', 'Forgets stretches of even length'] },
    { name: 'Another colour in the middle', size: 3000, make: (r, n) => ({ text: `${'a'.repeat(n >> 1)}b${'a'.repeat(n - 1 - (n >> 1))}` }), breaks: 'Comparing every garland with every other. Only 3,000 lanterns have more than two million garlands here.', catches: ['every-pair', 'Hangs only the longest garland around each middle'] },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ text: 'a'.repeat(n) }), want: ({ text }) => answerFrom(text.length, (i) => text.length - i, (i) => i + 1), breaks: 'Hanging 20 billion garlands one by one, and multiplying their number by itself in 64 bits.', catches: ['every-pair', 'every-garland', 'Multiplies before it takes the remainder'] },
    { name: 'Largest size, two colours in turns', size: 200000, make: (r, n) => ({ text: 'ab'.repeat(n).slice(0, n) }), want: ({ text }) => answerFrom(text.length, (i) => Math.ceil((text.length - i) / 2), (i) => Math.ceil((i + 1) / 2)), breaks: 'Going outwards from each middle again. All 10 billion stretches of odd length look the same from both sides.', catches: ['every-pair', 'every-garland', 'Multiplies before it takes the remainder'] },
    { name: 'Largest size, one odd lantern', size: 200000, make: (r, n) => ({ text: `${'z'.repeat(n - 1)}y` }), want: ({ text }) => { const n = text.length - 1; return answerFrom(n + 1, (i) => (i < n ? n - i : 1), (i) => (i < n ? i + 1 : 1)) }, breaks: 'Stopping one place too early at the right edge, and numbers beyond 64 bits again.', catches: ['every-pair', 'every-garland', 'Multiplies before it takes the remainder'] },
    { name: 'Largest size, colours by chance', size: 200000, make: 'random', breaks: 'Comparing all pairs. Most garlands hang over three lanterns at most, and still there are about 80 billion pairs.', catches: ['every-pair'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ text: r.word(n, n > 6 ? 'abc' : r.pick(['ab', 'ab', 'abc'])) }),
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'List all garlands and compare every two',
      time: 'O(n⁴)', space: 'O(n²)',
      cost: 'Lanterns of one colour have n · (n + 1) / 2 garlands. With only 200 lanterns that is 20,100 garlands and already 202 million pairs.',
      idea: [
        'Every stretch that looks the same from both sides has a middle: a lantern, or the gap between two. Go outwards from each middle as long as the two outer colours agree. Each step gives one garland.',
        'Write down the first and the last lantern of each. Then take every two of them. They share a lantern if neither ends before the other begins.',
      ],
      right: 'A stretch without its two outer lanterns still looks the same from both sides, so going outwards from a middle meets every garland around it, and the first difference ends all longer ones. Every stretch has one middle only, so each garland is listed once, and then every pair is looked at once.',
      use: 'For a few dozen lanterns, and to check the quicker ways.',
      views: { text: { type: 'row', label: 'lanterns' }, garlands: { type: 'intervals', label: 'garlands, from the first to the last lantern' } },
      *steps({ text }) {
        const all = palindromesOf(text), bars = barsOf(text, all)
        let pairs = 0
        yield { at: 'list', say: `Going outwards from every lantern and every gap finds ${many(all.length, 'garland')}.`, vars: { pairs }, text: { cells: text }, garlands: { bars } }
        for (let i = 0; i < all.length; i++) {
          const [a, b] = all[i], later = range(i + 1, all.length), both = later.filter((j) => all[j][0] <= b && all[j][1] >= a)
          if (!later.length) break
          pairs += both.length
          yield { at: ['take', ...(both.length ? ['count'] : [])], say: `${a === b ? `The garland over the single ${text[a]}` : `The one over ${quote(bars[i][2])}`} ${both.length ? `shares a lantern with ${both.length} of the later ones, ${list(both.map((j) => quote(bars[j][2])))}. That makes ${many(pairs, 'pair')}` : 'has nothing in common with any later one'}.`, vars: { pairs }, text: { cells: text, tone: { now: range(a, b + 1) } }, garlands: { bars, tone: { now: [i], good: both, gone: range(0, i) } } }
        }
        yield { at: 'end', say: `All pairs are compared. ${pairs === 1 ? 'One of them is' : `${pairs || 'None'} of them are`} tangled.`.replace('None of them are', 'None of them is'), vars: { pairs }, text: { cells: text, tone: {} }, garlands: { bars, tone: {} } }
        return pairs % PRIME
      },
      code: {
        python: `
def tangled_pairs(text):
    garlands = []                                            #@ list
    for middle in range(2 * len(text) - 1):                  #@ list
        first = middle // 2                                  #@ list
        last = first + middle % 2                            #@ list
        while first >= 0 and last < len(text) and text[first] == text[last]:
            garlands.append((first, last))                   #@ list
            first -= 1                                       #@ list
            last += 1                                        #@ list
    pairs = 0                                                #@ list
    for i in range(len(garlands)):
        first, last = garlands[i]                            #@ take
        for j in range(i + 1, len(garlands)):
            if garlands[j][0] <= last and garlands[j][1] >= first:
                pairs += 1                                   #@ count
    return pairs % 1000000007                                #@ end
`,
        js: `
function tangledPairs(text) {
  const garlands = [];                                       //@ list
  for (let middle = 0; middle < 2 * text.length - 1; middle++) {  //@ list
    let first = middle >> 1, last = first + (middle % 2);    //@ list
    while (first >= 0 && last < text.length && text[first] === text[last]) {
      garlands.push([first, last]);                          //@ list
      first--;                                               //@ list
      last++;                                                //@ list
    }
  }
  let pairs = 0;                                             //@ list
  for (let i = 0; i < garlands.length; i++) {
    const [first, last] = garlands[i];                       //@ take
    for (let j = i + 1; j < garlands.length; j++) {
      if (garlands[j][0] <= last && garlands[j][1] >= first) {
        pairs++;                                             //@ count
      }
    }
  }
  return pairs % 1000000007;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int tangledPairs(String text) {
    int n = text.length();
    List<int[]> garlands = new ArrayList<>();                //@ list
    for (int middle = 0; middle < 2 * n - 1; middle++) {     //@ list
      int first = middle / 2, last = first + middle % 2;     //@ list
      while (first >= 0 && last < n && text.charAt(first) == text.charAt(last)) {
        garlands.add(new int[] {first--, last++});           //@ list
      }
    }
    long pairs = 0;                                          //@ list
    for (int i = 0; i < garlands.size(); i++) {
      int first = garlands.get(i)[0], last = garlands.get(i)[1];  //@ take
      for (int j = i + 1; j < garlands.size(); j++) {
        int[] other = garlands.get(j);
        if (other[0] <= last && other[1] >= first) pairs++;  //@ count
      }
    }
    return (int) (pairs % 1000000007);                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

int tangledPairs(const string& text) {
  const int n = text.size();
  vector<pair<int, int>> garlands;                           //@ list
  for (int middle = 0; middle < 2 * n - 1; middle++) {       //@ list
    int first = middle / 2, last = first + middle % 2;       //@ list
    while (first >= 0 && last < n && text[first] == text[last]) {
      garlands.push_back({first--, last++});                 //@ list
    }
  }
  long long pairs = 0;                                       //@ list
  for (size_t i = 0; i < garlands.size(); i++) {
    auto [first, last] = garlands[i];                        //@ take
    for (size_t j = i + 1; j < garlands.size(); j++) {
      if (garlands[j].first <= last && garlands[j].second >= first) {
        pairs++;                                             //@ count
      }
    }
  }
  return pairs % 1000000007;                                 //@ end
}
`,
      },
    },
    {
      id: 'every-garland',
      name: 'Count the pairs that are not tangled',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Going outwards meets every garland once, and there can be n · (n + 1) / 2 of them. The walk over the two lists afterwards takes n steps only.',
      idea: [
        'Turn the question round. Two garlands are not tangled exactly if one of them ends before the other begins. That is a single simple picture, while tangled ones may lie in many ways.',
        'So count for every lantern how many garlands begin there and how many end there. Then walk along the row and carry with you how many have ended already. Each garland that begins now is free of all of these.',
        'All pairs together are m · (m − 1) / 2 for m garlands. Take away the pairs that are free of each other.',
      ],
      right: 'If two garlands have no lantern in common, one of them lies completely in front of the other. That pair is counted once, at the lantern where the later one begins, because the earlier one has ended by then. Tangled garlands are never counted there: when the later one begins, the other has not ended yet. So the difference is exactly the number of tangled pairs.',
      use: 'When long symmetric stretches are rare, as in usual texts. Then almost nothing is left to do for each middle.',
      views: { text: { type: 'row', label: 'lanterns' }, begins: { type: 'row', label: 'garlands that begin here', index: false }, ends: { type: 'row', label: 'garlands that end here', index: false } },
      *steps({ text }) {
        const n = text.length, begins = Array(n).fill(0), ends = Array(n).fill(0)
        let total = 0, apart = 0, done = 0
        yield { at: 'begin', say: 'Two lists count for every lantern the garlands that begin and that end there.', vars: {}, text: { cells: text }, begins: { cells: [...begins] }, ends: { cells: [...ends] } }
        for (let i = 0; i < n; i++) {
          const found = []
          for (const gap of [0, 1]) for (let l = i, r = i + gap; l >= 0 && r < n && text[l] === text[r]; l--, r++) { begins[l]++; ends[r]++; total++; found.push([l, r]) }
          yield { at: 'grow', say: `Middle ${text[i]}${i + 1 < n ? ' and the gap behind it' : ', the last one'}: ${list(found.map(([l, r]) => quote(text.slice(l, r + 1))))}.`, vars: { total }, text: { cells: text, tone: { now: [i] } }, begins: { cells: [...begins], tone: { now: [...new Set(found.map(([l]) => l))] } }, ends: { cells: [...ends], tone: { now: [...new Set(found.map(([, r]) => r))] } } }
        }
        for (let i = 0; i < n; i++) {
          const old = done
          apart += begins[i] * done
          done += ends[i]
          yield { at: 'walk', say: `${begins[i] === 1 ? 'One begins' : `${begins[i]} begin`} at ${text[i]}, and ${old ? `${old} ${old === 1 ? 'has' : 'have'} ended before` : 'none has ended before'}: ${begins[i]} · ${old} = ${begins[i] * old} pairs apart.`, vars: { total, apart, done }, text: { cells: text, tone: { now: [i], gone: range(0, i) } }, begins: { cells: [...begins], tone: { now: [i] } }, ends: { cells: [...ends], tone: { kept: range(0, i) } } }
        }
        const pairs = pairsOf(total)
        yield { at: 'end', say: `${many(total, 'garland')} make ${many(pairs, 'pair')}. Without the ${apart} that are apart, ${pairs - apart} are tangled.`, vars: { total, apart }, text: { cells: text, tone: {} }, begins: { cells: [...begins], tone: {} }, ends: { cells: [...ends], tone: {} } }
        return (pairs - apart) % PRIME
      },
      code: {
        python: `
def tangled_pairs(text):
    n = len(text)                                            #@ begin
    begins, ends, total = [0] * n, [0] * n, 0                #@ begin
    for middle in range(2 * n - 1):
        first = middle // 2
        last = first + middle % 2
        while first >= 0 and last < n and text[first] == text[last]:
            begins[first] += 1                               #@ grow
            ends[last] += 1                                  #@ grow
            total += 1                                       #@ grow
            first -= 1
            last += 1
    apart = done = 0
    for i in range(n):
        apart += begins[i] * done                            #@ walk
        done += ends[i]                                      #@ walk
    return (total * (total - 1) // 2 - apart) % 1000000007   #@ end
`,
        js: `
function tangledPairs(text) {
  const n = text.length, prime = 1000000007;                 //@ begin
  const begins = new Array(n).fill(0), ends = new Array(n).fill(0);  //@ begin
  let total = 0, apart = 0, done = 0;                        //@ begin
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    let first = middle >> 1, last = first + (middle % 2);
    while (first >= 0 && last < n && text[first] === text[last]) {
      begins[first--]++;                                     //@ grow
      ends[last++]++;                                        //@ grow
      total++;                                               //@ grow
    }
  }
  for (let i = 0; i < n; i++) {
    apart = (apart + begins[i] * done) % prime;              //@ walk
    done += ends[i];                                         //@ walk
  }
  const pairs = (BigInt(total) * BigInt(total - 1)) / 2n;    //@ end
  return (Number(pairs % BigInt(prime)) - apart + prime) % prime;  //@ end
}
`,
        java: `
class Solution {
  static int tangledPairs(String text) {
    int n = text.length();                                   //@ begin
    final long prime = 1000000007;                           //@ begin
    int[] begins = new int[n], ends = new int[n];            //@ begin
    long total = 0, apart = 0, done = 0;                     //@ begin
    for (int middle = 0; middle < 2 * n - 1; middle++) {
      int first = middle / 2, last = first + middle % 2;
      while (first >= 0 && last < n && text.charAt(first) == text.charAt(last)) {
        begins[first--]++;                                   //@ grow
        ends[last++]++;                                      //@ grow
        total++;                                             //@ grow
      }
    }
    for (int i = 0; i < n; i++) {
      apart = (apart + begins[i] * done) % prime;            //@ walk
      done += ends[i];                                       //@ walk
    }
    long a = total % 2 == 0 ? total / 2 : total;             //@ end
    long b = total % 2 == 0 ? total - 1 : (total - 1) / 2;   //@ end
    return (int) ((a % prime * (b % prime) + prime - apart) % prime);  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int tangledPairs(const string& text) {
  const int n = text.size();                                 //@ begin
  const long long prime = 1000000007;                        //@ begin
  vector<int> begins(n), ends(n);                            //@ begin
  long long total = 0, apart = 0, done = 0;                  //@ begin
  for (int middle = 0; middle < 2 * n - 1; middle++) {
    int first = middle / 2, last = first + middle % 2;
    while (first >= 0 && last < n && text[first] == text[last]) {
      begins[first--]++;                                     //@ grow
      ends[last++]++;                                        //@ grow
      total++;                                               //@ grow
    }
  }
  for (int i = 0; i < n; i++) {
    apart = (apart + begins[i] * done) % prime;              //@ walk
    done += ends[i];                                         //@ walk
  }
  long long a = total % 2 == 0 ? total / 2 : total;          //@ end
  long long b = total % 2 == 0 ? total - 1 : (total - 1) / 2;  //@ end
  return (a % prime * (b % prime) + prime - apart) % prime;  //@ end
}
`,
      },
    },
    {
      id: 'whole-stretches-at-once',
      name: 'Two marks for all garlands of one middle',
      time: 'O(n)', space: 'O(n)',
      cost: 'The search for the longest stretches takes at most about 2 · n comparisons for the lanterns and as many for the gaps. Each middle sets four marks, and one last walk reads them.',
      idea: [
        'The garlands around one middle are nested. If the longest one reaches over r lanterns to the left, they begin at r neighbouring lanterns, one at each, and end at r neighbouring ones on the other side.',
        'So nobody has to hang them one by one. Write +1 where such a stretch of beginnings starts and −1 behind its end. Adding up the marks from left to right later gives the number of beginnings at every lantern.',
        'How far each middle reaches is found without going outwards from scratch. Inside the symmetric stretch that reaches farthest to the right, each middle has a mirror partner on the left, and its reach is known already. Only what goes beyond the right edge has to be compared, and that moves the edge on.',
      ],
      right: 'A symmetric stretch shows the same on both sides, so around a middle and around its mirror partner the colours agree as far as the edge. Up to there the reach can be copied. Beyond it every comparison that succeeds moves the edge one lantern to the right, and it never moves back, so there are at most n of those in each round. The marks put +1 on exactly the places where the nested garlands begin and end, and so the last walk sees the same two lists as if each garland had been hung alone.',
      use: 'For long rows, and whenever one colour may fill large parts of them. Marks for whole stretches help wherever many neighbouring places get the same.',
      views: { text: { type: 'row', label: 'lanterns' }, begins: { type: 'row', label: 'marks for beginnings', index: false }, ends: { type: 'row', label: 'marks for ends', index: false } },
      *steps({ text }) {
        const n = text.length, begins = Array(n + 1).fill(0), ends = Array(n + 1).fill(0)
        const marks = (cells, tone = {}) => ({ cells: cells.map(t), tone })
        let total = 0
        yield { at: 'begin', say: 'Both lists of marks have one place more, for a −1 behind the last lantern.', vars: { total }, text: { cells: text }, begins: marks(begins), ends: marks(ends) }
        for (const gap of [0, 1]) {
          const reach = Array(n).fill(0), lone = []
          let left = 0, right = -1
          for (let i = 0; i < n; i++) {
            const inside = i <= right, mirror = left + right - i + gap, start = inside ? Math.min(reach[mirror], right - i + 1) : 1 - gap
            let r = start
            while (i + r < n && i - r - gap >= 0 && text[i + r] === text[i - r - gap]) r++
            reach[i] = r
            if (i + r - 1 > right) { left = i - r + 1 - gap; right = i + r - 1 }
            total += r
            begins[i - r + 1 - gap]++; begins[i - gap + 1]--
            ends[i]++; ends[i + r]--
            if (r <= 1 - gap) { lone.push(i); continue }
            const a = i - r + 1 - gap, known = inside && start > 1 - gap
            yield { at: ['reach', 'mark'], say: `${gap ? `Gap before lantern ${i}` : `Lantern ${i}`} (counted from 0): ${known ? `${start} known from its mirror, ` : ''}${quote(text.slice(a, i + r))} is the longest. ${r === 1 ? `One garland begins at ${a} and ends at ${i}` : `${r} begin at ${a} to ${i - gap} and end at ${i} to ${i + r - 1}`}.`, vars: { total }, text: { cells: text, span: { longest: [a, i + r - 1] }, tone: {} }, begins: marks(begins, { good: [a], bad: [i - gap + 1] }), ends: marks(ends, { good: [i], bad: [i + r] }) }
          }
          if (lone.length) yield { at: ['reach', 'mark'], say: gap ? `${lone.length < n ? 'All other' : 'All'} gaps have different colours on their two sides or lie at the edge. Their marks cancel out.` : `Around ${lone.length < n ? 'the other lanterns' : 'every lantern'} there is only the single one. Each begins and ends at its own place, and neighbouring marks cancel out.`, vars: { total }, text: { cells: text, span: {}, tone: gap ? {} : { pair: lone } }, begins: marks(begins), ends: marks(ends) }
        }
        let apart = 0, done = 0, here = 0, last = 0
        const shownB = [], shownE = []
        for (let i = 0; i < n; i++) {
          const old = done
          here += begins[i]; last += ends[i]
          apart += here * done
          done += last
          shownB.push(here); shownE.push(last)
          yield { at: 'walk', say: `Adding up the marks: ${here} begin${here === 1 ? 's' : ''} at ${text[i]} and ${last} end${last === 1 ? 's' : ''} there. ${old ? `${here} · ${old} = ${here * old} pairs are apart` : 'Nothing has ended before'}.`, vars: { total, apart, done }, text: { cells: text, span: {}, tone: { now: [i], gone: range(0, i) } }, begins: { cells: [...shownB, ...begins.slice(i + 1).map(t)], tone: { now: [i], kept: range(0, i) } }, ends: { cells: [...shownE, ...ends.slice(i + 1).map(t)], tone: { now: [i], kept: range(0, i) } } }
        }
        const pairs = pairsOf(total)
        yield { at: 'end', say: `${many(total, 'garland')}, ${many(pairs, 'pair')}, ${apart} of them apart. ${pairs - apart} are tangled.`, vars: { total, apart }, text: { cells: text, tone: {} } }
        return (pairs - apart) % PRIME
      },
      code: {
        python: `
def tangled_pairs(text):
    n, total = len(text), 0                                  #@ begin
    begins, ends = [0] * (n + 1), [0] * (n + 1)              #@ begin
    for gap in (0, 1):
        reach, left, right = [0] * n, 0, -1
        for i in range(n):
            r = 1 - gap                                      #@ reach
            if i <= right:                                   #@ reach
                r = min(reach[left + right - i + gap], right - i + 1)
            while i + r < n and i - r - gap >= 0 and text[i + r] == text[i - r - gap]:
                r += 1
            reach[i] = r                                     #@ reach
            if i + r - 1 > right:
                left, right = i - r + 1 - gap, i + r - 1
            total += r                                       #@ mark
            begins[i - r + 1 - gap] += 1                     #@ mark
            begins[i + 1 - gap] -= 1                         #@ mark
            ends[i] += 1                                     #@ mark
            ends[i + r] -= 1                                 #@ mark
    apart = done = here = last = 0
    for i in range(n):
        here += begins[i]                                    #@ walk
        last += ends[i]                                      #@ walk
        apart += here * done                                 #@ walk
        done += last                                         #@ walk
    return (total * (total - 1) // 2 - apart) % 1000000007   #@ end
`,
        js: `
function tangledPairs(text) {
  const n = text.length, prime = 1000000007;                 //@ begin
  const begins = new Array(n + 1).fill(0), ends = new Array(n + 1).fill(0);  //@ begin
  let total = 0;                                             //@ begin
  for (let gap = 0; gap < 2; gap++) {
    const reach = new Array(n).fill(0);
    let left = 0, right = -1;
    for (let i = 0; i < n; i++) {
      let r = 1 - gap;                                       //@ reach
      if (i <= right) r = Math.min(reach[left + right - i + gap], right - i + 1);  //@ reach
      while (i + r < n && i - r - gap >= 0 && text[i + r] === text[i - r - gap]) r++;
      reach[i] = r;                                          //@ reach
      if (i + r - 1 > right) {
        left = i - r + 1 - gap;
        right = i + r - 1;
      }
      total += r;                                            //@ mark
      begins[i - r + 1 - gap]++;                             //@ mark
      begins[i + 1 - gap]--;                                 //@ mark
      ends[i]++;                                             //@ mark
      ends[i + r]--;                                         //@ mark
    }
  }
  let apart = 0, done = 0, here = 0, last = 0;
  for (let i = 0; i < n; i++) {
    here += begins[i];                                       //@ walk
    last += ends[i];                                         //@ walk
    apart = (apart + here * done) % prime;                   //@ walk
    done += last;                                            //@ walk
  }
  const pairs = (BigInt(total) * BigInt(total - 1)) / 2n;    //@ end
  return (Number(pairs % BigInt(prime)) - apart + prime) % prime;  //@ end
}
`,
        java: `
class Solution {
  static int tangledPairs(String text) {
    int n = text.length();                                   //@ begin
    final long prime = 1000000007;                           //@ begin
    int[] begins = new int[n + 1], ends = new int[n + 1];    //@ begin
    long total = 0;                                          //@ begin
    for (int gap = 0; gap < 2; gap++) {
      int[] reach = new int[n];
      int left = 0, right = -1;
      for (int i = 0; i < n; i++) {
        int r = 1 - gap;                                     //@ reach
        if (i <= right) r = Math.min(reach[left + right - i + gap], right - i + 1);  //@ reach
        while (i + r < n && i - r - gap >= 0) {
          if (text.charAt(i + r) != text.charAt(i - r - gap)) break;
          r++;
        }
        reach[i] = r;                                        //@ reach
        if (i + r - 1 > right) {
          left = i - r + 1 - gap;
          right = i + r - 1;
        }
        total += r;                                          //@ mark
        begins[i - r + 1 - gap]++;                           //@ mark
        begins[i + 1 - gap]--;                               //@ mark
        ends[i]++;                                           //@ mark
        ends[i + r]--;                                       //@ mark
      }
    }
    long apart = 0, done = 0, here = 0, last = 0;
    for (int i = 0; i < n; i++) {
      here += begins[i];                                     //@ walk
      last += ends[i];                                       //@ walk
      apart = (apart + here * done) % prime;                 //@ walk
      done += last;                                          //@ walk
    }
    long a = total % 2 == 0 ? total / 2 : total;             //@ end
    long b = total % 2 == 0 ? total - 1 : (total - 1) / 2;   //@ end
    return (int) ((a % prime * (b % prime) + prime - apart) % prime);  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int tangledPairs(const string& text) {
  const int n = text.size();                                 //@ begin
  const long long prime = 1000000007;                        //@ begin
  vector<int> begins(n + 1), ends(n + 1);                    //@ begin
  long long total = 0;                                       //@ begin
  for (int gap = 0; gap < 2; gap++) {
    vector<int> reach(n);
    int left = 0, right = -1;
    for (int i = 0; i < n; i++) {
      int r = 1 - gap;                                       //@ reach
      if (i <= right) r = min(reach[left + right - i + gap], right - i + 1);  //@ reach
      while (i + r < n && i - r - gap >= 0 && text[i + r] == text[i - r - gap]) r++;
      reach[i] = r;                                          //@ reach
      if (i + r - 1 > right) {
        left = i - r + 1 - gap;
        right = i + r - 1;
      }
      total += r;                                            //@ mark
      begins[i - r + 1 - gap]++;                             //@ mark
      begins[i + 1 - gap]--;                                 //@ mark
      ends[i]++;                                             //@ mark
      ends[i + r]--;                                         //@ mark
    }
  }
  long long apart = 0, done = 0, here = 0, last = 0;
  for (int i = 0; i < n; i++) {
    here += begins[i];                                       //@ walk
    last += ends[i];                                         //@ walk
    apart = (apart + here * done) % prime;                   //@ walk
    done += last;                                            //@ walk
  }
  long long a = total % 2 == 0 ? total / 2 : total;          //@ end
  long long b = total % 2 == 0 ? total - 1 : (total - 1) / 2;  //@ end
  return (a % prime * (b % prime) + prime - apart) % prime;  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Hangs only the longest garland around each middle',
      js: `
function tangledPairs(text) {
  const n = text.length, begins = new Array(n).fill(0), ends = new Array(n).fill(0);
  let total = 0, apart = 0, done = 0;
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    let l = middle >> 1, r = l + (middle % 2);
    while (l >= 0 && r < n && text[l] === text[r]) { l--; r++; }
    if (r - l > 1) { begins[l + 1]++; ends[r - 1]++; total++; }
  }
  for (let i = 0; i < n; i++) { apart += begins[i] * done; done += ends[i]; }
  return ((total * (total - 1)) / 2 - apart) % 1000000007;
}
`,
    },
    {
      name: 'Forgets stretches of even length',
      js: `
function tangledPairs(text) {
  const n = text.length, begins = new Array(n).fill(0), ends = new Array(n).fill(0);
  let total = 0, apart = 0, done = 0;
  for (let i = 0; i < n; i++) {
    for (let r = 0; i - r >= 0 && i + r < n && text[i - r] === text[i + r]; r++) { begins[i - r]++; ends[i + r]++; total++; }
  }
  for (let i = 0; i < n; i++) { apart += begins[i] * done; done += ends[i]; }
  return ((total * (total - 1)) / 2 - apart) % 1000000007;
}
`,
    },
    {
      name: 'Counts garlands that hang side by side',
      js: `
function tangledPairs(text) {
  const n = text.length, begins = new Array(n).fill(0), ends = new Array(n + 1).fill(0);
  let total = 0, apart = 0, done = 0;
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    for (let l = middle >> 1, r = l + (middle % 2); l >= 0 && r < n && text[l] === text[r]; l--, r++) { begins[l]++; ends[r + 1]++; total++; }
  }
  for (let i = 0; i < n; i++) { apart += begins[i] * done; done += ends[i]; }
  return ((total * (total - 1)) / 2 - apart) % 1000000007;
}
`,
    },
    {
      name: 'Counts every pair twice',
      js: `
function tangledPairs(text) {
  const n = text.length, begins = new Array(n).fill(0), ends = new Array(n).fill(0);
  let total = 0, apart = 0, done = 0;
  for (let middle = 0; middle < 2 * n - 1; middle++) {
    for (let l = middle >> 1, r = l + (middle % 2); l >= 0 && r < n && text[l] === text[r]; l--, r++) { begins[l]++; ends[r]++; total++; }
  }
  for (let i = 0; i < n; i++) { apart += begins[i] * done; done += ends[i]; }
  return (total * (total - 1) - 2 * apart) % 1000000007;
}
`,
    },
    {
      name: 'Multiplies before it takes the remainder',
      js: `
function tangledPairs(text) {
  const n = text.length, prime = 1000000007, begins = new Array(n + 1).fill(0), ends = new Array(n + 1).fill(0);
  let total = 0, apart = 0, done = 0, here = 0, last = 0;
  for (let gap = 0; gap < 2; gap++) {
    const reach = new Array(n).fill(0);
    for (let i = 0, left = 0, right = -1; i < n; i++) {
      let r = i <= right ? Math.min(reach[left + right - i + gap], right - i + 1) : 1 - gap;
      while (i + r < n && i - r - gap >= 0 && text[i + r] === text[i - r - gap]) r++;
      reach[i] = r;
      if (i + r - 1 > right) { left = i - r + 1 - gap; right = i + r - 1; }
      total += r;
      begins[i - r + 1 - gap]++; begins[i + 1 - gap]--;
      ends[i]++; ends[i + r]--;
    }
  }
  for (let i = 0; i < n; i++) {
    here += begins[i]; last += ends[i];
    apart = (apart + here * done) % prime;
    done += last;
  }
  return (((total * (total - 1)) / 2) % prime - apart + prime) % prime;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only the longest garland of each middle', text: 'Inside “level” hangs “eve”, and inside that the v. All three have the same middle, and each is a garland of its own. They are also tangled with each other.', wrong: 'Hangs only the longest garland around each middle', shows: { text: 'level' } },
    { title: 'Middles between two lanterns', text: 'A stretch with an even number of lanterns has no lantern in its middle, but a gap. Whoever goes outwards only from lanterns never finds “nn” or “anna”.', wrong: 'Forgets stretches of even length', shows: { text: 'egg' } },
    { title: 'Neighbours are not tangled', text: 'On the walk, first take the garlands that begin at a lantern, and only then count those that end there as done. In the other order, or with a shift by one, garlands that only hang side by side change their side.', wrong: 'Counts garlands that hang side by side', shows: { text: 'ab' } },
    { title: 'The number of all pairs', text: 'With 20 billion garlands the product m · (m − 1) has 21 digits. That is too much for 64 bits and for the numbers of JavaScript. Halve the even one of the two factors first, take the remainder of each, and multiply then.' },
  ],
  questions: [
    { q: 'Why may I take away the pairs that are apart after the remainder?', a: 'Remainders can be added, subtracted and multiplied as the full numbers can. The difference may fall below 0, then add 1,000,000,007 once. Dividing is different, so the halving has to happen before the remainder is taken.' },
    { q: 'How do I count the symmetric stretches themselves?', a: 'Add up how far every middle reaches, for lanterns and for gaps. The sum is the number of all stretches that look the same from both sides, and the search for the reaches gives it in O(n).' },
    { q: 'Why not count the tangled pairs directly?', a: 'Two tangled garlands can lie inside each other, cross, or share just one end, and the places where that happens overlap. For those that are apart one thing is enough: the first has ended when the second begins. So each of these pairs belongs to exactly one place.' },
    { q: 'What is a difference array?', a: 'A list in which a stretch is raised by writing +1 at its beginning and −1 behind its end. Adding up from the left turns the marks into the real values. It is the right tool when many stretches are raised first and the values are read once at the end.' },
  ],
  related: ['palindromes-around-every-middle', 'two-palindromes-with-the-largest-product', 'how-many-different-palindromes'],
}
