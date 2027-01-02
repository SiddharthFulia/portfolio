const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const runs = (n) => `${n} ${n === 1 ? 'run' : 'runs'}`
const blanks = (answer, n) => range(0, n).map((i) => answer[i] ?? '')
// How long the longest ending of the first i + 1 sounds is that was heard before.
function knownEnding(sounds, i) {
  let long = 0
  while (long <= i && sounds.slice(0, i).includes(sounds.slice(i - long, i + 1))) long++
  return long
}
// The dots that stand for all that was heard lie on an arc, so that no arrow runs through a third one. A twin lies below the one that split.
function spots(n, twin) {
  const pos = []
  let chain = 0, low = 0
  for (const from of twin) {
    const t = (Math.PI * chain) / Math.max(1, n)
    if (from) { pos.push([pos[from][0] * 0.6 - 0.4, 0.13 - 0.24 * low]); low++ } else { pos.push([-1.5 * Math.cos(t), -1.44 * Math.sin(t) * (1 + 0.09 * (chain % 2))]); chain++ }
  }
  return pos
}

export default {
  rank: 6018,
  title: 'Different pieces while a text grows',
  known: ['suffix automaton'],
  also: ['number of distinct substrings of every prefix', 'distinct substrings online', 'directed acyclic word graph'],
  level: 'very hard',
  sections: ['graph-search', 'strings'],
  parts: { 'advanced-strings': 'lcp-array', 'graph-search': 'states-as-points', strings: 'pattern-search' },
  tags: ['string matching', 'graph', 'counting'],
  topics: ['graphs'],
  about: 'A parrot can repeat every run of sounds it has heard. Say after each new sound how many different runs that are.',

  task: [
    'A parrot listens to a long row of `sounds`, written as a text with one small letter for each. It can repeat every run of neighbouring sounds that it has heard. After “abb” these are a, b, ab, bb and abb.',
    'Return a list with one number for each sound: how many different runs the parrot can repeat as soon as it has heard this sound. A run that was heard at several places counts once, and the places may overlap.',
  ],
  call: {
    name: 'repertoire',
    takes: { sounds: { type: 'string', label: 'Sounds', least: 1, upTo: 150000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'long[]',
  },
  examples: [
    { in: { sounds: 'hallo' }, out: [1, 3, 6, 9, 14], why: 'The second l brings “hall”, “all” and “ll”. The l alone was known. The o at the end is new, and so are all five runs that end in it.' },
    { in: { sounds: 'papapa' }, out: [1, 3, 5, 7, 9, 11], why: 'From the third sound on each one brings two new runs: all that was heard, and the same without its first sound.' },
    { in: { sounds: 'ooo' }, out: [1, 2, 3], why: 'After three sounds the parrot knows “o”, “oo” and “ooo”. Each new o makes only the longest run longer.' },
  ],
  limits: [
    { is: '1 to 150,000 sounds', so: 'The number of runs can reach 11 billion. They cannot be kept one by one, and their number needs 64 bits.' },
  ],
  hints: [
    'A new sound can only bring runs that end in it. If one of these was heard before, what about the shorter ones with the same end?',
    'So the new runs are all endings that are longer than the longest known one. Now this one length has to be found quickly after every sound.',
    'Draw a map: dots, and an arrow for each sound that can follow. Two runs may share a dot if they have ended at exactly the same places so far. Which runs stand behind one dot, and what happens to it when they no longer end at the same places?',
  ],
  asks: {
    views: { sounds: { type: 'row', label: 'sounds' }, known: { type: 'items', label: 'runs the parrot can repeat' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps({ sounds }) {
      const answer = [1, 3, 6, 9, 14], of = (i) => range(0, i + 1).map((a) => sounds.slice(a, i + 1)), known = (i) => [...new Set(range(0, i + 1).flatMap(of))]
      const draw = (say, i, tone) => ({ say, sounds: { cells: sounds, tone: i < 0 ? {} : { now: [i], kept: range(0, i) } }, known: { cells: known(i), tone: tone ?? { good: range(known(i - 1).length, known(i).length) } }, answer: { cells: blanks(answer.slice(0, i + 1), 5), tone: i < 0 ? {} : { now: [i] } } })
      yield draw('Five sounds come one after the other. At first the parrot knows nothing.', -1, {})
      yield draw('After h and a it can say “h”, “ha” and “a”. That is the 3 in second place.', 1, {})
      yield draw('The first l brings three more: “hal”, “al” and “l”.', 2)
      yield draw('The second l brings “hall”, “all” and “ll”. “l” ends here too, but the parrot knew it already.', 3)
      yield draw('With the o come five more. Asked for is the whole list of five numbers.', 4)
    },
  },
  hidden: [
    { name: 'One sound', in: { sounds: 'q' }, breaks: 'Code that compares with an earlier sound without asking whether there is one.' },
    { name: 'A known sound in a new run', in: { sounds: 'mimo' }, breaks: 'Counting places instead of runs. The m and the i come twice, and after the third sound “m” counts once.', catches: ['Counts a run at every place again'] },
    { name: 'A pair comes again', in: { sounds: 'kokosk' }, breaks: 'Taking away only the last sound when it is known. With the second o the whole “ko” was known, not just the o.', catches: ['Asks only whether the last sound is known'] },
    { name: 'A run from the middle', in: { sounds: 'tralar' }, breaks: 'Comparing the end only with the beginning of the row. “ra” and “la” never stand in front.', catches: ['Compares only with the beginning of the row'] },
    { name: 'Two dots split', in: { sounds: 'abcbc' }, breaks: 'Turning a link to a dot that also stands for longer runs. “abc” and “bc” no longer end at the same places here.', catches: ['Never splits a dot'] },
    { name: 'The same sound all the time', in: { sounds: 'zzzzzz' }, breaks: 'Letting a run count as known only when its two places have no sound in common.', catches: ['Does not let the two places overlap'] },
    { name: 'Overlap of a longer run', in: { sounds: 'mamamam' }, breaks: 'The same with more sounds: “mamam” was heard from the first sound on and comes again from the third.', catches: ['Does not let the two places overlap'] },
    { name: '300 sounds of two kinds', size: 300, make: (r, n) => { const piece = r.word(Math.max(2, n >> 4), 'ab'); return { sounds: Array.from({ length: n }, (_, i) => (r.chance(0.05) ? 'b' : piece[i % piece.length])).join('') } }, breaks: 'Giving a twin the wrong arrows. Runs come again and again here, and dots split all the time.', catches: ['Never splits a dot', 'Compares only with the beginning of the row'] },
    { name: 'Largest size, one sound all through', size: 150000, make: (r, n) => ({ sounds: 'a'.repeat(n) }), want: ({ sounds }) => range(1, sounds.length + 1), breaks: 'Looking for the longest known ending from scratch. It is as long as the row without its last sound.', catches: ['all-runs-in-a-set', 'longest-known-ending'] },
    { name: 'Largest size, two sounds in turns', size: 150000, make: (r, n) => ({ sounds: 'ab'.repeat(n).slice(0, n) }), want: ({ sounds }) => range(0, sounds.length).map((i) => 2 * i + 1), breaks: 'Comparing every new sound with all earlier ones. That makes 11 billion comparisons for 299,999 runs.', catches: ['all-runs-in-a-set', 'longest-known-ending'] },
    { name: 'Largest size, half and half', size: 150000, make: (r, n) => ({ sounds: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)) }), want: ({ sounds }) => { const m = sounds.indexOf('b'); return range(0, sounds.length).map((i) => (i < m ? i + 1 : m + (i - m + 1) * (m + 1))) }, breaks: 'Keeping the total in 32 bits. Every b brings 75,001 new runs, 5.6 billion in the end, and each b but the first splits a dot.', catches: ['all-runs-in-a-set', 'longest-known-ending', 'Keeps the total in 32 bits'] },
    { name: 'Largest size, everything twice', size: 150000, make: (r, n) => { const half = r.word(n >> 1, 'abcd'); return { sounds: half + half + 'e'.repeat(n & 1) } }, breaks: 'Keeping the total in 32 bits, and letting the longest known ending start again at 0 in the second half.', catches: ['all-runs-in-a-set', 'longest-known-ending', 'Keeps the total in 32 bits'] },
    { name: 'Largest size, sounds by chance', size: 150000, make: 'random', breaks: 'Keeping the runs themselves. Nearly all of the 11 billion are different.', catches: ['all-runs-in-a-set', 'longest-known-ending', 'Keeps the total in 32 bits'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ sounds: r.word(n, n > 6 ? undefined : r.pick(['ab', 'ab', 'abc', 'abc'])) }),
  worst: (n) => ({ sounds: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)) }),

  approaches: [
    {
      id: 'all-runs-in-a-set',
      name: 'Keep all runs in a set',
      time: 'O(n³)', space: 'O(n³)',
      cost: 'After sound i there are i runs that end in it, with 1 to i sounds. Reading them costs about i² / 2 steps, and all of them are kept. After 2,000 sounds that can be two million runs with a billion sounds in all.',
      idea: [
        'Every run that was not there before has to end in the new sound. So after each sound cut out all runs that end in it and put them into a set.',
        'A set keeps equal runs only once. Its size is the answer for this sound.',
      ],
      right: 'A run that does not end in the newest sound was heard completely before, so it is in the set since then. All runs that end in the newest sound are put in now. So after each sound the set holds exactly what the parrot can repeat.',
      use: 'For rows of a few hundred sounds, and to check the quicker ways.',
      views: { sounds: { type: 'row', label: 'sounds' }, ends: { type: 'items', label: 'runs that end in this sound' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ sounds }) {
        const n = sounds.length, known = new Set(), answer = []
        yield { at: 'begin', say: 'The set of runs is empty.', vars: {}, sounds: { cells: sounds }, ends: { cells: [] }, answer: { cells: blanks(answer, n) } }
        for (let i = 0; i < n; i++) {
          const all = range(0, i + 1).map((a) => sounds.slice(a, i + 1)), fresh = range(0, all.length).filter((k) => !known.has(all[k])), old = all.filter((x) => known.has(x))
          all.forEach((x) => known.add(x))
          answer.push(known.size)
          yield { at: ['put', 'write'], say: `${runs(i + 1)} end${i ? '' : 's'} in this ${sounds[i]}. ${old.length ? `${list(old.map(quote))} ${old.length === 1 ? 'was' : 'were'} in the set already, so it grows by ${fresh.length}` : `${i ? 'None of them was in the set, so it grows by all' : 'It goes into the set'}${i ? ` ${fresh.length}` : ''}`}.`, vars: {}, sounds: { cells: sounds, tone: { now: [i], kept: range(0, i) } }, ends: { cells: all, tone: { good: fresh, gone: range(0, all.length).filter((k) => !fresh.includes(k)) } }, answer: { cells: blanks(answer, n), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `The row is over. The parrot knows ${known.size} different ${known.size === 1 ? 'run' : 'runs'}.`, vars: {}, sounds: { cells: sounds, tone: {} }, ends: { cells: [] }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def repertoire(sounds):
    known, answer = set(), []                             #@ begin
    for last in range(len(sounds)):
        for first in range(last + 1):                     #@ put
            known.add(sounds[first:last + 1])             #@ put
        answer.append(len(known))                         #@ write
    return answer                                         #@ end
`,
        js: `
function repertoire(sounds) {
  const known = new Set(), answer = [];                   //@ begin
  for (let last = 0; last < sounds.length; last++) {
    for (let first = 0; first <= last; first++) {         //@ put
      known.add(sounds.slice(first, last + 1));           //@ put
    }
    answer.push(known.size);                              //@ write
  }
  return answer;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] repertoire(String sounds) {
    Set<String> known = new HashSet<>();                  //@ begin
    long[] answer = new long[sounds.length()];            //@ begin
    for (int last = 0; last < answer.length; last++) {
      for (int first = 0; first <= last; first++) {       //@ put
        known.add(sounds.substring(first, last + 1));     //@ put
      }
      answer[last] = known.size();                        //@ write
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

vector<long long> repertoire(const string& sounds) {
  unordered_set<string> known;                            //@ begin
  vector<long long> answer;                               //@ begin
  for (int last = 0; last < (int)sounds.size(); last++) {
    for (int first = 0; first <= last; first++) {         //@ put
      known.insert(sounds.substr(first, last + 1 - first));  //@ put
    }
    answer.push_back(known.size());                       //@ write
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'longest-known-ending',
      name: 'Find the longest ending that is known',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each new sound is compared with every earlier one. That makes n · (n − 1) / 2 comparisons, 11 billion for 150,000 sounds.',
      idea: [
        'If a run is known, every shorter run with the same end is known too, because it was heard as the end of the longer one. So the endings of the row fall into two groups: the short ones up to some length are known, all longer ones are new.',
        'After i sounds with a longest known ending of k sounds, i − k runs are new. Nothing has to be kept but this number.',
        'To find k, keep for every earlier place how many sounds agree when you read backwards from there and from the newest sound. If the sounds at both places are equal, that is one more than it was for the two places before. If not, it is 0.',
      ],
      right: 'The longest known ending is the longest run that ends at the newest sound and also at some earlier place. Reading backwards from both places tells how long such a run can be for one earlier place, and the largest of these numbers is the longest for all. All longer endings end nowhere else, so they are new, and the shorter ones are parts of a known one.',
      use: 'For some thousand sounds. It needs three lines and no structure at all.',
      views: { sounds: { type: 'row', label: 'sounds' }, same: { type: 'row', label: 'sounds that agree backwards from here', index: false }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ sounds }) {
        const n = sounds.length, same = Array(n + 1).fill(0), answer = []
        let total = 0
        yield { at: 'begin', say: 'Wanted after each sound is the longest ending that was heard before. Every longer ending is new.', vars: { total }, sounds: { cells: sounds }, same: { cells: Array(n).fill('') }, answer: { cells: blanks(answer, n) } }
        for (let i = 0; i < n; i++) {
          let longest = 0
          for (let j = i; j > 0; j--) { same[j] = sounds[j - 1] === sounds[i] ? same[j - 1] + 1 : 0; longest = Math.max(longest, same[j]) }
          total += i + 1 - longest
          answer.push(total)
          const where = range(1, i + 1).find((j) => same[j] === longest && longest)
          const say = !i ? `${sounds[0]} is the first sound, and the run ${quote(sounds[0])} is new.`
            : longest ? `From place ${where - 1} (counted from 0) ${longest === 1 ? 'one sound agrees' : `${longest} sounds agree`} with the end: ${quote(sounds.slice(i + 1 - longest, i + 1))} is known. ${i + 1} − ${longest} = ${runs(i + 1 - longest)} ${i + 1 - longest === 1 ? 'is' : 'are'} new.`
            : `${sounds[i]} was never heard before, so all ${i + 1} runs that end in it are new.`
          yield { at: ['compare', 'count'], say, vars: { total, longest }, sounds: { cells: sounds, tone: { now: [i], ...(longest ? { pair: range(where - longest, where) } : {}) } }, same: { cells: range(0, n).map((j) => (j < i ? same[j + 1] : '')), tone: longest ? { pair: [where - 1] } : {} }, answer: { cells: blanks(answer, n), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `That was the last sound. In all there are ${runs(total)}.`, vars: { total }, sounds: { cells: sounds, tone: {} }, same: { cells: Array(n).fill(''), tone: {} }, answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def repertoire(sounds):
    same, total, answer = [0] * (len(sounds) + 1), 0, []  #@ begin
    for i, sound in enumerate(sounds):
        longest = 0                                       #@ compare
        for j in range(i, 0, -1):                         #@ compare
            if sounds[j - 1] == sound:
                same[j] = same[j - 1] + 1
                if same[j] > longest:
                    longest = same[j]
            else:
                same[j] = 0
        total += i + 1 - longest                          #@ count
        answer.append(total)                              #@ count
    return answer                                         #@ end
`,
        js: `
function repertoire(sounds) {
  const n = sounds.length, same = new Int32Array(n + 1), answer = [];  //@ begin
  let total = 0;                                          //@ begin
  for (let i = 0; i < n; i++) {
    const sound = sounds.charCodeAt(i);
    let longest = 0;                                      //@ compare
    for (let j = i; j > 0; j--) {                         //@ compare
      if (sounds.charCodeAt(j - 1) === sound) {
        same[j] = same[j - 1] + 1;
        if (same[j] > longest) longest = same[j];
      } else {
        same[j] = 0;
      }
    }
    total += i + 1 - longest;                             //@ count
    answer.push(total);                                   //@ count
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static long[] repertoire(String sounds) {
    int n = sounds.length();                              //@ begin
    int[] same = new int[n + 1];                          //@ begin
    long[] answer = new long[n];                          //@ begin
    long total = 0;                                       //@ begin
    for (int i = 0; i < n; i++) {
      int longest = 0;                                    //@ compare
      for (int j = i; j > 0; j--) {                       //@ compare
        if (sounds.charAt(j - 1) == sounds.charAt(i)) {
          same[j] = same[j - 1] + 1;
          if (same[j] > longest) longest = same[j];
        } else {
          same[j] = 0;
        }
      }
      total += i + 1 - longest;                           //@ count
      answer[i] = total;                                  //@ count
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<long long> repertoire(const string& sounds) {
  const int n = sounds.size();                            //@ begin
  vector<int> same(n + 1);                                //@ begin
  vector<long long> answer;                               //@ begin
  long long total = 0;                                    //@ begin
  for (int i = 0; i < n; i++) {
    int longest = 0;                                      //@ compare
    for (int j = i; j > 0; j--) {                         //@ compare
      if (sounds[j - 1] == sounds[i]) {
        same[j] = same[j - 1] + 1;
        if (same[j] > longest) longest = same[j];
      } else {
        same[j] = 0;
      }
    }
    total += i + 1 - longest;                             //@ count
    answer.push_back(total);                              //@ count
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'map-with-dots-that-split',
      name: 'A map of dots that split into twins',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each sound brings one dot and at most one twin, so there are fewer than 2 · n dots, and fewer than 3 · n arrows. With a table of 26 arrows for each dot, a twin copies 26 numbers. Each arrow is set or turned only a fixed number of times over the whole row.',
      idea: [
        'Draw a map: a start, and from each dot an arrow for every sound that can follow. Each known run is a way from the start. Runs share a dot if they end at the same places of the row, for then the same can follow them.',
        'The runs of one dot are the endings of its longest run, down to some shortest length. The next shorter ending also ends at other places and has another dot. That one is the link.',
        'A new sound makes a new dot for the whole row. Follow the links from the old last dot and set arrows to the new one, until a dot has an arrow for this sound already. There begins what was known.',
        'If that arrow leads to a dot that also stands for longer runs, those do not end here. So it splits: a twin takes the short runs with the same arrows, and the new dot is linked to the twin. What the new dot stands for is exactly what is new.',
      ],
      right: 'The new dot stands for all endings that occur nowhere earlier, because all its runs end only at the newest place. Its link stands for the longest ending that was known, so the lengths in between are the new runs, and their number is a single difference. Splitting is needed exactly when a dot holds runs that now end at different places: the short ones got a new end, the long ones did not. After that, each dot again stands for runs with equal ends, and the next sound finds a right map.',
      use: 'When the answer is wanted while the text still grows. The same map tells whether a word occurs, how often each piece occurs, and what two texts have in common.',
      views: { sounds: { type: 'row', label: 'sounds' }, dots: { type: 'graph', directed: true, label: 'dots with the lengths they stand for' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ sounds }) {
        const n = sounds.length, answer = [], where = ['start']
        // First the whole walk without a picture, to know where the dots will stand.
        const build = (see) => {
          const arrows = [new Map()], link = [-1], longest = [0], twin = [0]
          let last = 0
          for (let i = 0; i < n; i++) {
            const sound = sounds[i], now = arrows.length, set = []
            arrows.push(new Map()); link.push(0); longest.push(longest[last] + 1); twin.push(0)
            let dot = last
            for (; dot >= 0 && !arrows[dot].has(sound); dot = link[dot]) { arrows[dot].set(sound, now); set.push(dot) }
            const state = { arrows, link, longest, twin, now, set, dot, i }
            if (dot >= 0) {
              const known = arrows[dot].get(sound)
              if (longest[known] === longest[dot] + 1) { link[now] = known; see?.('known', { ...state, known }) } else {
                see?.('before', { ...state, known })
                const copy = arrows.length
                arrows.push(new Map(arrows[known])); link.push(link[known]); longest.push(longest[dot] + 1); twin.push(known)
                link[known] = link[now] = copy
                for (; dot >= 0 && arrows[dot].get(sound) === known; dot = link[dot]) arrows[dot].set(sound, copy)
                see?.('twin', { ...state, known, copy })
              }
            } else see?.('new', state)
            last = now
          }
          return { twin }
        }
        const pos = spots(n, build().twin)
        const draw = ({ arrows, link, longest, now }, tone = {}, paths = {}, open = -1) => ({
          nodes: arrows.map((_, v) => (v ? v : '•')), edges: arrows.flatMap((m, v) => [...m].map(([c, to]) => [v, to, c])), pos: pos.slice(0, arrows.length), tone, paths,
          notes: Object.fromEntries(arrows.map((_, v) => v).filter((v) => v && v !== open).map((v) => { const from = longest[link[v]] + 1; return [v, from === longest[v] ? `${from}` : `${from} to ${longest[v]}`] })),
        })
        const row = (i) => ({ cells: sounds, tone: { now: [i], kept: range(0, i) } })
        const copy = (s) => ({ ...s, arrows: s.arrows.map((m) => new Map(m)), link: [...s.link], longest: [...s.longest] })
        const shots = []
        build((kind, s) => shots.push([kind, copy(s)]))
        const names = (v, s) => range(s.longest[s.link[v]] + 1, s.longest[v] + 1).reverse().map((k) => quote(sounds.slice(s.i + 1 - k, s.i + 1)))
        const dotName = (v) => (v ? `dot ${v}` : 'the start')
        let total = 0
        where.length = 0
        yield { at: 'begin', say: 'Nothing was heard, so there is only the start.', vars: { total }, sounds: { cells: sounds }, dots: { nodes: ['•'], edges: [], pos: [pos[0]], notes: {} }, answer: { cells: blanks(answer, n) } }
        for (const [kind, s] of shots) {
          const { i, now, set, dot, known } = s, sound = sounds[i], fresh = set.map((v) => [v, now])
          if (kind === 'before') {
            yield { at: ['dot', 'arrow'], say: `${sound} leads from ${list(set.map(dotName))} to the new dot ${now}. But ${dotName(dot)} has an arrow ${sound} already, to dot ${known}, which stands for longer runs as well.`, vars: { total, now }, sounds: row(i), dots: draw(s, { now: [now], bad: [known] }, { now: fresh, bad: [[dot, known]] }, now) }
            continue
          }
          const added = s.longest[now] - s.longest[s.link[now]]
          if (kind === 'twin') {
            const split = [...s.arrows].flatMap((m, v) => (m.get(sound) === s.copy ? [[v, s.copy]] : []))
            yield { at: 'twin', say: `Only ${quote(sounds.slice(i + 1 - s.longest[s.copy], i + 1))} ends here as well. So dot ${known} splits: its twin ${s.copy} takes what is that short, with the same arrows.`, vars: { total, now }, dots: draw(s, { now: [now], pair: [known, s.copy] }, { pair: split }, now) }
          }
          total += added
          answer.push(total)
          const old = kind === 'new' ? '' : kind === 'known' ? ` ${quote(sounds.slice(i + 1 - s.longest[known], i + 1))} of dot ${known} was known.` : ''
          yield { at: [...(kind === 'twin' ? [] : ['dot', 'arrow', ...(kind === 'known' ? ['known'] : [])]), 'count'], say: kind === 'twin' ? `Dot ${now} keeps the longer ones: ${list(names(now, s))}. ${added} new, ${total} in all.` : `${sound} leads from ${list(set.map(dotName))} to the new dot ${now}.${old} New: ${added > 3 ? `${added} runs up to ${quote(sounds.slice(0, i + 1))}` : list(names(now, s))}, ${total} in all.`, vars: { total, now }, sounds: row(i), dots: draw(s, { good: [now], ...(kind === 'known' ? { pair: [known] } : {}) }, kind === 'twin' ? {} : { good: fresh }), answer: { cells: blanks(answer, n), tone: { now: [i] } } }
        }
        yield { at: 'end', say: `Each dot has brought its range of lengths once. Together that makes ${runs(total)}.`, vars: { total }, sounds: { cells: sounds, tone: {} }, dots: draw(shots.at(-1)[1]), answer: { cells: answer, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def repertoire(sounds):
    arrows, link, longest = [{}], [-1], [0]               #@ begin
    last, total, answer = 0, 0, []                        #@ begin
    for sound in sounds:
        now, dot = len(arrows), last                      #@ dot
        arrows.append({})                                 #@ dot
        link.append(0)                                    #@ dot
        longest.append(longest[last] + 1)                 #@ dot
        while dot >= 0 and sound not in arrows[dot]:      #@ arrow
            arrows[dot][sound] = now                      #@ arrow
            dot = link[dot]                               #@ arrow
        if dot >= 0:
            known = arrows[dot][sound]
            if longest[known] == longest[dot] + 1:
                link[now] = known                         #@ known
            else:
                twin = len(arrows)                        #@ twin
                arrows.append(dict(arrows[known]))        #@ twin
                link.append(link[known])                  #@ twin
                longest.append(longest[dot] + 1)          #@ twin
                link[known] = link[now] = twin            #@ twin
                while dot >= 0 and arrows[dot].get(sound) == known:
                    arrows[dot][sound] = twin             #@ twin
                    dot = link[dot]                       #@ twin
        total += longest[now] - longest[link[now]]        #@ count
        answer.append(total)                              #@ count
        last = now
    return answer                                         #@ end
`,
        js: `
function repertoire(sounds) {
  const most = 2 * sounds.length + 2;
  const arrows = new Int32Array(26 * most);               //@ begin
  const link = new Int32Array(most), longest = new Int32Array(most);  //@ begin
  let dots = 1, last = 0, total = 0;                      //@ begin
  const answer = [];                                      //@ begin
  link[0] = -1;                                           //@ begin
  for (let i = 0; i < sounds.length; i++) {
    const sound = sounds.charCodeAt(i) - 97, now = dots++;  //@ dot
    longest[now] = longest[last] + 1;                     //@ dot
    let dot = last;                                       //@ dot
    while (dot >= 0 && !arrows[26 * dot + sound]) {       //@ arrow
      arrows[26 * dot + sound] = now;                     //@ arrow
      dot = link[dot];                                    //@ arrow
    }
    if (dot >= 0) {
      const known = arrows[26 * dot + sound];
      if (longest[known] === longest[dot] + 1) {
        link[now] = known;                                //@ known
      } else {
        const twin = dots++;                              //@ twin
        arrows.copyWithin(26 * twin, 26 * known, 26 * known + 26);  //@ twin
        link[twin] = link[known];                         //@ twin
        longest[twin] = longest[dot] + 1;                 //@ twin
        link[known] = link[now] = twin;                   //@ twin
        while (dot >= 0 && arrows[26 * dot + sound] === known) {
          arrows[26 * dot + sound] = twin;                //@ twin
          dot = link[dot];                                //@ twin
        }
      }
    }
    total += longest[now] - longest[link[now]];           //@ count
    answer.push(total);                                   //@ count
    last = now;
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static long[] repertoire(String sounds) {
    int n = sounds.length(), most = 2 * n + 2, dots = 1, last = 0;  //@ begin
    int[] arrows = new int[26 * most];                    //@ begin
    int[] link = new int[most], longest = new int[most];  //@ begin
    long[] answer = new long[n];                          //@ begin
    long total = 0;                                       //@ begin
    link[0] = -1;                                         //@ begin
    for (int i = 0; i < n; i++) {
      int sound = sounds.charAt(i) - 'a', now = dots++, dot = last;  //@ dot
      longest[now] = longest[last] + 1;                   //@ dot
      while (dot >= 0 && arrows[26 * dot + sound] == 0) {  //@ arrow
        arrows[26 * dot + sound] = now;                   //@ arrow
        dot = link[dot];                                  //@ arrow
      }
      if (dot >= 0) {
        int known = arrows[26 * dot + sound];
        if (longest[known] == longest[dot] + 1) {
          link[now] = known;                              //@ known
        } else {
          int twin = dots++;                              //@ twin
          System.arraycopy(arrows, 26 * known, arrows, 26 * twin, 26);  //@ twin
          link[twin] = link[known];                       //@ twin
          longest[twin] = longest[dot] + 1;               //@ twin
          link[known] = link[now] = twin;                 //@ twin
          while (dot >= 0 && arrows[26 * dot + sound] == known) {
            arrows[26 * dot + sound] = twin;              //@ twin
            dot = link[dot];                              //@ twin
          }
        }
      }
      total += longest[now] - longest[link[now]];         //@ count
      answer[i] = total;                                  //@ count
      last = now;
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<long long> repertoire(const string& sounds) {
  vector<array<int, 26>> arrows(1, array<int, 26>{});     //@ begin
  vector<int> link(1, -1), longest(1, 0);                 //@ begin
  vector<long long> answer;                               //@ begin
  long long total = 0;                                    //@ begin
  int last = 0;                                           //@ begin
  arrows.reserve(2 * sounds.size() + 2);                  //@ begin
  for (char letter : sounds) {
    int sound = letter - 'a', now = arrows.size(), dot = last;  //@ dot
    arrows.push_back(array<int, 26>{});                   //@ dot
    link.push_back(0);                                    //@ dot
    longest.push_back(longest[last] + 1);                 //@ dot
    while (dot >= 0 && !arrows[dot][sound]) {             //@ arrow
      arrows[dot][sound] = now;                           //@ arrow
      dot = link[dot];                                    //@ arrow
    }
    if (dot >= 0) {
      int known = arrows[dot][sound];
      if (longest[known] == longest[dot] + 1) {
        link[now] = known;                                //@ known
      } else {
        int twin = arrows.size();                         //@ twin
        arrows.push_back(arrows[known]);                  //@ twin
        link.push_back(link[known]);                      //@ twin
        longest.push_back(longest[dot] + 1);              //@ twin
        link[known] = link[now] = twin;                   //@ twin
        while (dot >= 0 && arrows[dot][sound] == known) {
          arrows[dot][sound] = twin;                      //@ twin
          dot = link[dot];                                //@ twin
        }
      }
    }
    total += longest[now] - longest[link[now]];           //@ count
    answer.push_back(total);                              //@ count
    last = now;
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts a run at every place again',
      js: `
function repertoire(sounds) {
  let total = 0;
  return Array.from(sounds, (_, i) => (total += i + 1));
}
`,
    },
    {
      name: 'Asks only whether the last sound is known',
      js: `
function repertoire(sounds) {
  const heard = new Set();
  let total = 0;
  return Array.from(sounds, (sound, i) => {
    total += heard.has(sound) ? i : i + 1;
    heard.add(sound);
    return total;
  });
}
`,
    },
    {
      name: 'Compares only with the beginning of the row',
      js: `
function repertoire(sounds) {
  const border = [0], answer = [1];
  for (let i = 1, k = 0; i < sounds.length; i++) {
    while (k && sounds[i] !== sounds[k]) k = border[k - 1];
    if (sounds[i] === sounds[k]) k++;
    border.push(k);
    answer.push(answer[i - 1] + i + 1 - k);
  }
  return answer;
}
`,
    },
    {
      name: 'Never splits a dot',
      js: `
function repertoire(sounds) {
  const arrows = [new Map()], link = [-1], longest = [0], answer = [];
  let last = 0, total = 0;
  for (const sound of sounds) {
    const now = arrows.length;
    arrows.push(new Map());
    link.push(0);
    longest.push(longest[last] + 1);
    let dot = last;
    for (; dot >= 0 && !arrows[dot].has(sound); dot = link[dot]) arrows[dot].set(sound, now);
    if (dot >= 0) link[now] = arrows[dot].get(sound);
    total += longest[now] - longest[link[now]];
    answer.push(total);
    last = now;
  }
  return answer;
}
`,
    },
    {
      name: 'Does not let the two places overlap',
      js: `
function repertoire(sounds) {
  const answer = [];
  let total = 0;
  for (let i = 0; i < sounds.length; i++) {
    let known = 0;
    while (2 * (known + 1) <= i + 1 && sounds.slice(0, i - known).includes(sounds.slice(i - known, i + 1))) known++;
    total += i + 1 - known;
    answer.push(total);
  }
  return answer;
}
`,
    },
    {
      name: 'Keeps the total in 32 bits',
      js: `
function repertoire(sounds) {
  const arrows = [new Map()], link = [-1], longest = [0], answer = [];
  let last = 0, total = 0;
  for (const sound of sounds) {
    const now = arrows.length;
    arrows.push(new Map());
    link.push(0);
    longest.push(longest[last] + 1);
    let dot = last;
    for (; dot >= 0 && !arrows[dot].has(sound); dot = link[dot]) arrows[dot].set(sound, now);
    if (dot >= 0) {
      const known = arrows[dot].get(sound);
      if (longest[known] === longest[dot] + 1) link[now] = known;
      else {
        const twin = arrows.length;
        arrows.push(new Map(arrows[known]));
        link.push(link[known]);
        longest.push(longest[dot] + 1);
        link[known] = link[now] = twin;
        for (; dot >= 0 && arrows[dot].get(sound) === known; dot = link[dot]) arrows[dot].set(sound, twin);
      }
    }
    total = (total + longest[now] - longest[link[now]]) | 0;
    answer.push(total);
    last = now;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking away only the last sound', text: 'If the newest sound was heard before, the run of this one sound is known. But longer endings can be known as well, and each of them counts as little as the sound itself.', wrong: 'Asks only whether the last sound is known', shows: { sounds: 'kokosk' } },
    { title: 'The borders of the beginning', text: 'The table of the search by Knuth, Morris and Pratt finds the longest ending that is also a beginning. Here the ending may have been heard anywhere, also in the middle.', wrong: 'Compares only with the beginning of the row', shows: { sounds: 'tralar' } },
    { title: 'A dot that should have split', text: 'If the arrow leads to a dot that also stands for longer runs, those do not end at the newest sound. Linking the new dot to it says that more was known than there really was, and too little is counted.', wrong: 'Never splits a dot', shows: { sounds: 'abcbc' } },
    { title: 'Turning only one arrow to the twin', text: 'After the split several arrows may still lead to the old dot, from ever shorter endings along the links. All of them that led there with this sound have to be turned to the twin, until one leads elsewhere.' },
  ],
  questions: [
    { q: 'Why are there fewer than 2 · n dots?', a: 'Every sound brings one dot for the whole row, and it can make at most one dot split. The first two sounds never split anything. So n sounds end with at most 2 · n − 1 dots, and “abbbb” is a row that comes to this number.' },
    { q: 'Is this the same as a suffix tree?', a: 'The links do form a tree, and it is the suffix tree of the row read backwards. The arrows tell how to read on to the right, the links how to drop sounds on the left.' },
    { q: 'How do I count different pieces only once, at the end?', a: 'The last number of the list is that count. If nothing is asked on the way, sorted endings with their shared beginnings do it too: add up all lengths and take away what neighbours share.' },
    { q: 'How do I see how often a piece occurs?', a: 'Give every dot that was made for a whole row the count 1 and every twin 0. Then go through the dots from the longest to the shortest and add each count to the one of its link. A piece occurs as often as the count of its dot says.' },
  ],
  related: ['how-many-different-pieces', 'points-that-behave-the-same', 'how-many-different-palindromes', 'find-many-words-in-one-walk'],
}
