const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const notes = (n) => (n === 1 ? '1 note' : `${n} notes`)
const groups = (n) => (n === 1 ? '1 group' : `${n} groups`)
const stretch = (a, b) => (a === b ? `note ${a}` : `notes ${a} to ${b}`)
// How many notes from place q on agree with the beginning of the tune
const agree = (tune, q) => { let k = 0; while (q + k < tune.length && tune[q + k] === tune[k]) k++; return k }

export default {
  rank: 5018,
  title: 'Beginnings of the form A B A B and A again',
  also: ['refrain and verse decomposition of prefixes', 'prefixes of the form (AB)^k A', 'period of a prefix and divisibility'],
  level: 'very hard',
  sections: ['advanced-strings'],
  parts: { strings: 'borders-and-periods', 'advanced-strings': 'z-array-and-manacher' },
  tags: ['string matching', 'maths', 'prefix sums'],
  topics: ['kmp'],
  about: 'A song is refrain, verse, refrain, verse and the refrain once more. The number of verses is known. Count the notes after which it could be over.',

  task: [
    'A song begins with the refrain A, and after each verse B the refrain comes again: A B A B A, and so on. All verses have the same tune, and the refrain is always the same too. A or B may also be empty, which means that it has no notes at all.',
    'You hear a `tune`, one letter for each note, and you know the number of `verses`. After which notes could the song be over? Then everything up to there is `verses` times A and B, followed by A once more. For each end you may choose A and B anew. Return the number of possible ends.',
  ],
  call: {
    name: 'possibleEnds',
    takes: {
      tune: { type: 'string', label: 'Tune', least: 1, upTo: 500000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      verses: { type: 'int', label: 'Verses', min: 1, max: 1000000, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { tune: 'ccdccdccdc', verses: 2 }, out: 5, why: 'The song could be over after 2, 6, 7, 8 or 9 notes. After 7 the refrain is “c” and the verse “cd”. After 9 the refrain is “ccd” and the verses are empty. All ten notes cannot be split like that.' },
    { in: { tune: 'eeeeeeee', verses: 3 }, out: 5, why: 'Possible ends are 3, 4, 6, 7 and 8. With 5 notes, one for each refrain and verse together would leave 2 for the last refrain, and two for each would need 6.' },
    { in: { tune: 'cge', verses: 1 }, out: 3, why: 'With a single verse the refrain can stay empty, and then any tune is the verse.' },
  ],
  limits: [
    { is: 'tune: 1 to 500,000 notes', so: 'Trying each length for refrain and verse and comparing note by note can take over 90 billion steps.' },
    { is: 'verses: 1 to 1,000,000', so: 'There can be more verses than notes. Verses times a length can be far more than 32 bits hold.' },
  ],
  hints: [
    'Refrain and verse together form a group of q notes. What does it mean for the tune that the same group comes again and again? And how long can the last refrain be at most?',
    'If the groups have q notes, then all possible ends for this q lie next to each other. The first one is after all groups, with an empty refrain. Where is the last one?',
    'Look at the shortest pattern that repeats itself up to an end. With two or more verses a group is made of whole copies of it. How would you share the copies out, so that what is left over fits into one more group?',
  ],
  asks: {
    views: { tune: { type: 'row', label: 'tune', index: false }, song: { type: 'grid', look: 'table', label: 'A and B, one group per line, then the last A' }, ends: { type: 'row', label: 'possible ends', index: false } },
    *steps({ tune, verses }) {
      const good = [2, 6, 7, 8, 9], n = tune.length
      const draw = (say, i, q, a, known) => {
        const rows = q ? [...range(0, verses).map((g) => [...tune.slice(g * q, g * q + q)]), [...tune.slice(verses * q, i)]].filter((r) => r.length) : [[...tune.slice(0, i)]]
        const where = rows.flatMap((r, y) => r.map((_, x) => [y, x]))
        return { say, tune: { cells: tune, tone: { ...(q ? { good: range(0, i).filter((j) => j % q < a), pair: range(0, i).filter((j) => j % q >= a) } : {}), gone: range(i, n) } }, song: { rows, tone: q ? { good: where.filter(([, x]) => x < a), pair: where.filter(([, x]) => x >= a) } : {} }, ends: { cells: range(1, n + 1), tone: { good: good.filter((x) => x <= known).map((x) => x - 1), gone: range(0, known).filter((j) => !good.includes(j + 1)) } } }
      }
      yield draw('Ten notes of a song with two verses: A B A B A. When could it be over?', n, 0, 0, 0)
      yield draw('After two notes: the refrain A is empty, and each verse B is “c”.', 2, 1, 0, 2)
      yield draw('After three, four or five notes there is no way to split the tune.', 5, 0, 0, 5)
      yield draw('After six: two verses “ccd”, and the refrain is empty again.', 6, 3, 0, 6)
      yield draw('After seven: refrain “c”, verse “cd”, both once more, and the refrain “c” at the end.', 7, 3, 1, 7)
      yield draw('After eight: refrain “cc” and verse “d”.', 8, 3, 2, 8)
      yield draw('After nine: three times the refrain “ccd”, and between them empty verses.', 9, 3, 3, 9)
      yield draw('After ten it does not work. There are 5 possible ends.', n, 0, 0, n)
    },
  },
  hidden: [
    { name: 'One note, one verse', in: { tune: 'a', verses: 1 }, breaks: 'Asking for a refrain with at least one note. It may be empty, and the note is the verse.', catches: ['Wants a refrain with notes'] },
    { name: 'More verses than notes', in: { tune: 'ga', verses: 3 }, breaks: 'Sharing out fewer notes than there are verses. Refrain and verse together need at least one note each time.' },
    { name: 'The verse can be empty', in: { tune: 'gagaga', verses: 2 }, breaks: 'Asking for a last refrain that is shorter than refrain and verse together. After six notes it is “ga” three times.', catches: ['Wants a verse with notes'] },
    { name: 'All notes are equal', in: { tune: 'eeeeeeeeee', verses: 2 }, breaks: 'Taking the shortest pattern as refrain and verse together. Ten notes need groups of four or five.', catches: ['Takes the shortest pattern as the group'] },
    { name: 'The last refrain would be too long', in: { tune: 'gagagagag', verses: 3 }, breaks: 'Checking only that the groups repeat. After nine notes 3 are left for the last refrain, but a group has only 2.', catches: ['Does not check the last refrain', 'Forgets the notes behind the last pattern'] },
    { name: 'The pattern does not divide the length', in: { tune: 'ccdccdc', verses: 2 }, breaks: 'Looking only at ends where whole groups end. After seven notes one is left, and it is the refrain.', catches: ['Wants whole groups only'] },
    { name: 'A wrong note in the middle', in: { tune: 'gagagagea', verses: 2 }, breaks: 'Going on with the old pattern behind a note that breaks it. From the e on nothing repeats twice any more.', catches: ['Forgets the notes behind the last pattern'] },
    { name: 'Largest size, all notes equal', size: 500000, make: (r, n) => ({ tune: 'd'.repeat(n), verses: 2 }), breaks: 'Comparing note by note for each length. Every length repeats itself to the end of the tune.', catches: ['every-group', 'Takes the shortest pattern as the group'] },
    { name: 'Largest size, a pattern of 4,295 notes', size: 500000, make: (r, n) => ({ tune: r.word(Math.min(4295, n), 'cdefgab').repeat(Math.ceil(n / 4295)).slice(0, n), verses: 1000000 }), want: () => 0, breaks: 'Multiplying verses and pattern in 32 bits. The product is over 4 billion, and what is left of it looks like a small length.', catches: ['Multiplies in 32 bits'] },
    { name: 'Largest size, a pattern of 5,000 notes', size: 500000, make: (r, n) => ({ tune: r.word(Math.min(5000, n), 'cdefgab').repeat(Math.ceil(n / 5000)).slice(0, n), verses: 858994 }), want: () => 0, breaks: 'Multiplying first and dividing afterwards. There are more verses than notes, so the song is never over.', catches: ['Multiplies in 32 bits'] },
    { name: 'Largest size, a million verses', size: 500000, make: (r, n) => ({ tune: r.word(n, 'cdefgab'), verses: 1000000 }), want: () => 0, breaks: 'Multiplying a long pattern by a million. By chance a few of the products look like small numbers.', catches: ['Multiplies in 32 bits'] },
    { name: 'Largest size, one verse', size: 500000, make: (r, n) => ({ tune: r.word(n, 'ga'), verses: 1 }), want: ({ tune }) => tune.length, breaks: 'Asking for a refrain with notes. With one verse every end is possible, because the refrain can be empty.', catches: ['Wants a refrain with notes'] },
    { name: 'Largest size, patterns inside patterns', size: 500000, make: (r, n) => { let a = 'g', b = 'ga'; while (b.length < n) [a, b] = [b, b + a]; return { tune: b.slice(0, n), verses: 2 } }, breaks: 'Asking for whole groups. The tune repeats itself at ever larger lengths, and most ends lie inside a group.', catches: ['Wants whole groups only'] },
  ],
  // Mostly a pattern that is repeated, sometimes with one wrong note
  random(r, n = r.int(1, 10)) {
    if (n > 10) return { tune: r.word(n, 'cdefgab'), verses: r.int(1, 4) }
    const scale = r.pick(['ga', 'ga', 'cde']), row = [...r.word(r.int(1, 4), scale).repeat(n).slice(0, n)]
    if (r.chance(0.35)) row[r.int(0, n - 1)] = r.pick([...scale])
    return { tune: row.join(''), verses: r.pick([1, 2, 2, 2, 3, 3, 4]) }
  },
  worst: (n) => ({ tune: 'd'.repeat(n), verses: 2 }),

  approaches: [
    {
      id: 'every-group',
      name: 'Walk on with each length of a group',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are up to n lengths for a group of refrain and verse, and with each one you may walk to the end of the tune. Tunes that hardly repeat themselves are quick.',
      idea: [
        'Call refrain and verse together a group. Fix its length, and compare each note with the one that lies a group in front of it. Walk on as long as they are equal. Up to there the tune consists of this group, again and again.',
        'The song needs all groups, one for each verse, and then a last refrain. It can be empty, or as long as a whole group when the verse is empty. So the ends for this length lie side by side: from the last group on, one group further at most, and not further than you have walked. Mark them.',
      ],
      right: 'Each way to split a beginning has one length of a group, and this length is tried. The end is marked exactly when the groups repeat up to there and the last refrain is not longer than a group. An end that is marked several times still counts once.',
      use: 'For tunes of a few thousand notes, and to check the faster ways.',
      views: { tune: { type: 'row', label: 'tune', index: false }, copy: { type: 'row', label: 'the same tune, moved by one group', index: false }, ends: { type: 'row', label: 'possible ends', index: false } },
      *steps({ tune, verses }) {
        const n = tune.length, marked = new Set(), most = Math.floor(n / verses)
        const draw = (q, end, fresh = []) => ({ tune: { cells: tune, tone: q ? { good: range(q, end), ...(end < n ? { bad: [end] } : {}) } : {} }, copy: { cells: q ? tune.slice(0, n - q) : '', shift: q, tone: q ? { good: range(0, end - q), ...(end < n ? { bad: [end - q] } : {}) } : {} }, ends: { cells: range(1, n + 1), tone: { now: fresh.map((i) => i - 1), good: [...marked].filter((i) => !fresh.includes(i)).map((i) => i - 1) } } })
        yield { at: 'begin', say: `${groups(verses)} must fit into the ${notes(n)}. ${most ? `So a group has at most ${notes(most)}.` : 'But each group needs at least one note.'}`, vars: {}, ...draw(0, 0) }
        for (let group = 1; group <= most; group++) {
          const end = group + agree(tune, group), from = group * verses, to = Math.min(end, group * (verses + 1)), fresh = range(from, to + 1)
          fresh.forEach((i) => marked.add(i))
          yield { at: ['length', 'walk', 'stretch', ...(fresh.length ? ['mark'] : [])], say: `Groups of ${notes(group)}: the tune repeats itself ${end === n ? 'to its end' : `up to note ${end}`}. ${fresh.length ? `${groups(verses)} ${verses === 1 ? 'ends' : 'end'} at ${from}, one more at ${from + group}. Mark ${stretch(from, to)}.` : `But ${groups(verses)} need ${notes(from)}.`}`, vars: { group }, ...draw(group, end, fresh) }
        }
        yield { at: 'end', say: marked.size ? `All lengths are done. ${marked.size === 1 ? 'One end is' : `${marked.size} ends are`} marked.` : 'No end is marked. Return 0.', vars: {}, ...draw(0, 0) }
        return marked.size
      },
      code: {
        python: `
def possible_ends(tune, verses):
    n = len(tune)                                        #@ begin
    possible = [False] * (n + 1)                         #@ begin
    for group in range(1, n // verses + 1):              #@ length
        end = group                                      #@ walk
        while end < n and tune[end] == tune[end - group]:      #@ walk
            end += 1                                     #@ walk
        last = min(end, group * (verses + 1))            #@ stretch
        for i in range(group * verses, last + 1):        #@ stretch
            possible[i] = True                           #@ mark
    return sum(possible)                                 #@ end
`,
        js: `
function possibleEnds(tune, verses) {
  const n = tune.length;                                 //@ begin
  const possible = new Array(n + 1).fill(false);         //@ begin
  for (let group = 1; group * verses <= n; group++) {    //@ length
    let end = group;                                     //@ walk
    while (end < n && tune[end] === tune[end - group]) end++;  //@ walk
    const last = Math.min(end, group * (verses + 1));    //@ stretch
    for (let i = group * verses; i <= last; i++) {       //@ stretch
      possible[i] = true;                                //@ mark
    }
  }
  let count = 0;                                         //@ end
  for (const yes of possible) if (yes) count++;          //@ end
  return count;                                          //@ end
}
`,
        java: `
class Solution {
  static int possibleEnds(String tune, int verses) {
    int n = tune.length();                               //@ begin
    boolean[] possible = new boolean[n + 1];             //@ begin
    for (int group = 1; group <= n / verses; group++) {  //@ length
      int end = group;                                   //@ walk
      while (end < n && tune.charAt(end) == tune.charAt(end - group)) end++;   //@ walk
      int last = Math.min(end, group * (verses + 1));    //@ stretch
      for (int i = group * verses; i <= last; i++) {     //@ stretch
        possible[i] = true;                              //@ mark
      }
    }
    int count = 0;                                       //@ end
    for (boolean yes : possible) if (yes) count++;       //@ end
    return count;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int possibleEnds(const string& tune, int verses) {
  int n = tune.size();                                   //@ begin
  vector<char> possible(n + 1, 0);                       //@ begin
  for (int group = 1; group <= n / verses; group++) {    //@ length
    int end = group;                                     //@ walk
    while (end < n && tune[end] == tune[end - group]) end++;   //@ walk
    int last = min(end, group * (verses + 1));           //@ stretch
    for (int i = group * verses; i <= last; i++) {       //@ stretch
      possible[i] = 1;                                   //@ mark
    }
  }
  return count(possible.begin(), possible.end(), 1);     //@ end
}
`,
      },
    },
    {
      id: 'mark-whole-stretches',
      name: 'Measure once and mark whole stretches',
      time: 'O(n)', space: 'O(n)',
      cost: 'Measuring where the tune agrees with its own beginning takes one walk. Then each length costs two notes in a table, and one more walk adds them up.',
      idea: [
        'The long walks compare the same notes again and again. Measure in one go for each place: how many notes from here on agree with the beginning of the tune? Whoever knows that for the second group knows how far this group repeats itself.',
        'The possible ends for one length lie side by side. So do not mark each of them. Write +1 at the first one and −1 behind the last one. When you add up from left to right at the end, each place shows how many stretches cover it.',
      ],
      right: 'The measured number says exactly how far the walk of the slow way would have gone. In the sum from the left a stretch counts from its first end to its last and nowhere else. So a place has more than 0 exactly when at least one length allows it.',
      use: 'When you do not want to think about shortest patterns, and when other rules decide which lengths count.',
      views: { tune: { type: 'row', label: 'tune', index: false }, same: { type: 'row', label: 'notes from here on that agree with the beginning', index: false }, change: { type: 'row', label: 'where stretches begin and are over', index: false }, ends: { type: 'row', label: 'possible ends', index: false } },
      *steps({ tune, verses }) {
        const n = tune.length, same = range(0, n + 1).map((q) => (q ? agree(tune, q) : 0)), change = Array(n + 1).fill(0), most = Math.floor(n / verses)
        const draw = (q, low = {}, done = null, row = change) => ({ tune: { cells: tune, tone: q ? { pair: range(0, same[q]).filter((j) => j < q), good: range(q, q + same[q]) } : {} }, same: { cells: ['', ...same.slice(1, n)], tone: q && q < n ? { now: [q] } : {} }, change: { cells: row.slice(0, n), tone: low }, ends: { cells: range(1, n + 1), tone: done ? { good: done } : {} } })
        yield { at: 'measure', say: 'Measure at each note but the first: how many notes from here on are the same as at the beginning of the tune?', vars: {}, ...draw(0) }
        yield { at: 'begin', say: `The table for the stretches is still empty. Behind the last note it has one more place, which is not drawn. ${most ? `A group has at most ${notes(most)}.` : 'No group fits, as each one needs a note.'}`, vars: {}, ...draw(0) }
        for (let group = 1; group <= most; group++) {
          const end = Math.min(group + same[group], group * (verses + 1)), from = group * verses, ok = end >= from
          if (ok) { change[from - 1]++; change[end]-- }
          yield { at: ['length', ...(ok ? ['mark'] : [])], say: `Groups of ${notes(group)}: behind the first one ${same[group] === 1 ? '1 note agrees' : `${same[group]} notes agree`}. ${ok ? `${from === end ? 'The only end is' : 'The ends are'} ${stretch(from, end)}: +1 at ${from}, and −1 right behind ${end}.` : `That reaches note ${group + same[group]}, but ${groups(verses)} need ${from}.`}`, vars: { group }, ...draw(group, ok ? { good: [from - 1], bad: range(end, Math.min(n, end + 1)) } : {}) }
        }
        let running = 0
        const sums = change.map((x) => (running += x)), done = range(0, n).filter((j) => sums[j] > 0)
        yield { at: ['add', ...(done.length ? ['count'] : [])], say: done.length ? 'Add up from the left. Now each place shows how many stretches cover it, and all above 0 are possible ends.' : 'Add up from the left. Every place shows 0, so no stretch covers any end.', vars: {}, ...draw(0, done.length ? { good: done } : {}, done, sums) }
        yield { at: 'end', say: `There ${done.length === 1 ? 'is 1 possible end' : `are ${done.length} possible ends`}.`, vars: { count: done.length }, ...draw(0, {}, done, sums) }
        return done.length
      },
      code: {
        python: `
def agree_with_beginning(tune):
    n = len(tune)
    same = [0] * (n + 1)
    left = right = 0
    for i in range(1, n):
        if i < right:
            same[i] = min(right - i, same[i - left])
        while i + same[i] < n and tune[i + same[i]] == tune[same[i]]:
            same[i] += 1
        if i + same[i] > right:
            left, right = i, i + same[i]
    return same

def possible_ends(tune, verses):
    n = len(tune)
    same = agree_with_beginning(tune)                    #@ measure
    change = [0] * (n + 2)                               #@ begin
    for group in range(1, n // verses + 1):              #@ length
        first = group * verses                           #@ length
        last = min(group + same[group], first + group)   #@ length
        if first <= last:                                #@ length
            change[first] += 1                           #@ mark
            change[last + 1] -= 1                        #@ mark
    count = covered = 0                                  #@ add
    for i in range(1, n + 1):                            #@ add
        covered += change[i]                             #@ add
        if covered > 0:                                  #@ add
            count += 1                                   #@ count
    return count                                         #@ end
`,
        js: `
function agreeWithBeginning(tune) {
  const n = tune.length, same = new Array(n + 1).fill(0);
  let left = 0, right = 0;
  for (let i = 1; i < n; i++) {
    if (i < right) same[i] = Math.min(right - i, same[i - left]);
    while (i + same[i] < n && tune[i + same[i]] === tune[same[i]]) same[i]++;
    if (i + same[i] > right) {
      left = i;
      right = i + same[i];
    }
  }
  return same;
}

function possibleEnds(tune, verses) {
  const n = tune.length;
  const same = agreeWithBeginning(tune);                 //@ measure
  const change = new Array(n + 2).fill(0);               //@ begin
  for (let group = 1; group * verses <= n; group++) {    //@ length
    const first = group * verses;                        //@ length
    const last = Math.min(group + same[group], first + group); //@ length
    if (first <= last) {                                 //@ length
      change[first]++;                                   //@ mark
      change[last + 1]--;                                //@ mark
    }
  }
  let count = 0, covered = 0;                            //@ add
  for (let i = 1; i <= n; i++) {                         //@ add
    covered += change[i];                                //@ add
    if (covered > 0) count++;                            //@ add count
  }
  return count;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] agreeWithBeginning(String tune) {
    int n = tune.length(), left = 0, right = 0;
    int[] same = new int[n + 1];
    for (int i = 1; i < n; i++) {
      if (i < right) same[i] = Math.min(right - i, same[i - left]);
      while (i + same[i] < n && tune.charAt(i + same[i]) == tune.charAt(same[i])) same[i]++;
      if (i + same[i] > right) {
        left = i;
        right = i + same[i];
      }
    }
    return same;
  }

  static int possibleEnds(String tune, int verses) {
    int n = tune.length();
    int[] same = agreeWithBeginning(tune);               //@ measure
    int[] change = new int[n + 2];                       //@ begin
    for (int group = 1; group <= n / verses; group++) {  //@ length
      int first = group * verses;                        //@ length
      int last = Math.min(group + same[group], first + group); //@ length
      if (first <= last) {                               //@ length
        change[first]++;                                 //@ mark
        change[last + 1]--;                              //@ mark
      }
    }
    int count = 0, covered = 0;                          //@ add
    for (int i = 1; i <= n; i++) {                       //@ add
      covered += change[i];                              //@ add
      if (covered > 0) count++;                          //@ add count
    }
    return count;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> agreeWithBeginning(const string& tune) {
  int n = tune.size(), left = 0, right = 0;
  vector<int> same(n + 1, 0);
  for (int i = 1; i < n; i++) {
    if (i < right) same[i] = min(right - i, same[i - left]);
    while (i + same[i] < n && tune[i + same[i]] == tune[same[i]]) same[i]++;
    if (i + same[i] > right) {
      left = i;
      right = i + same[i];
    }
  }
  return same;
}

int possibleEnds(const string& tune, int verses) {
  int n = tune.size();
  vector<int> same = agreeWithBeginning(tune);           //@ measure
  vector<int> change(n + 2, 0);                          //@ begin
  for (int group = 1; group <= n / verses; group++) {    //@ length
    int first = group * verses;                          //@ length
    int last = min(group + same[group], first + group);  //@ length
    if (first <= last) {                                 //@ length
      change[first]++;                                   //@ mark
      change[last + 1]--;                                //@ mark
    }
  }
  int count = 0, covered = 0;                            //@ add
  for (int i = 1; i <= n; i++) {                         //@ add
    covered += change[i];                                //@ add
    if (covered > 0) count++;                            //@ add count
  }
  return count;                                          //@ end
}
`,
      },
    },
    {
      id: 'share-out-the-pattern',
      name: 'Share out the shortest pattern',
      time: 'O(n)', space: 'O(n)',
      cost: 'The table of borders gives the shortest pattern of each beginning in one walk. After that each end takes two divisions and one comparison.',
      idea: [
        'Find the shortest pattern that repeats itself up to this end. Its length is the number of notes minus the longest border, the part with which the beginning starts and also ends. Count how often the pattern fits in full.',
        'Deal these copies out to the groups of refrain and verse, as many as possible and the same number to each. If there is not even one for each group, the song cannot be over here.',
        'What is left, whole copies and the cut one, is the last refrain. It starts like every group, so it always sounds right. Only its length counts: it must not be longer than a group.',
      ],
      right: 'The groups repeat themselves, so their length is a period of the beginning. With two verses or more a group is at most half as long as it, and then a group consists of whole copies of the shortest pattern. Larger groups leave less for the last refrain and give it more room, so the largest share is the only one to check. With one verse every end passes the check, and every end is possible.',
      use: 'When the answer is wanted right after each note, without waiting for the end of the tune.',
      views: { tune: { type: 'row', label: 'tune', index: false }, song: { type: 'grid', look: 'table', label: 'one group per line, then what is left' }, ends: { type: 'row', label: 'possible ends', index: false } },
      *steps({ tune, verses }) {
        const n = tune.length, border = Array(n + 1).fill(0), good = []
        let b = 0
        const draw = (i, rows, toneOf, known) => {
          const tone = {}, line = {}
          let at = 0
          rows.forEach((r, y) => [...r].forEach((_, x) => { const t = toneOf(y, x); (tone[t] ??= []).push([y, x]); (line[t] ??= []).push(at++) }))
          return { tune: { cells: tune, tone: { ...line, gone: range(i, n) } }, song: { rows: rows.length ? rows.map((r) => [...r]) : [['']], tone }, ends: { cells: range(1, n + 1), tone: { good: good.map((x) => x - 1), gone: range(0, known).filter((j) => !good.includes(j + 1)) } } }
        }
        yield { at: 'begin', say: `Go through the tune note by note. Up to each one find the shortest pattern, and share it out to ${groups(verses)}.`, vars: { count: 0 }, ...draw(0, [], null, 0) }
        for (let i = 1; i <= n; i++) {
          const at = ['next']
          while (b && tune[i - 1] !== tune[b]) { b = border[b]; if (!at.includes('back')) at.push('back') }
          if (i > 1 && tune[i - 1] === tune[b]) { b++; at.push('grow') }
          border[i] = b
          const period = i - b, full = Math.floor(i / period), share = Math.floor(full / verses), group = share * period, rest = i - verses * group, fits = share > 0 && rest <= group
          if (fits) good.push(i)
          const word = tune.slice(0, period), size = share ? group : period, rows = range(0, Math.ceil(i / size)).map((y) => tune.slice(y * size, Math.min(i, y * size + size)))
          if (share && rows.length > verses + 1) rows.splice(verses, rows.length, tune.slice(verses * group, i))
          const begins = `${notes(i)}: the shortest pattern is “${word}”, ${full === 1 ? 'once' : full === 2 ? 'twice' : `${full} times`}.`
          yield {
            at: [...at, 'share', ...(fits ? ['count'] : [])],
            say: share ? `${begins} Each group gets ${share === 1 ? 'one' : share}. ${rest ? `${notes(rest)} left for the last refrain, and a group has ${group}: ${fits ? 'it fits' : 'too long'}.` : 'Nothing is left, so the refrain is empty: it fits.'}` : `${begins} That is not enough for ${groups(verses)}.`,
            vars: { i, period, share, count: good.length },
            ...draw(i, rows, (y, x) => (!share ? 'kept' : y < verses ? (x < rest ? 'good' : 'pair') : x < group ? 'good' : 'bad'), i),
          }
        }
        yield { at: 'end', say: `The tune is over. ${good.length === 1 ? '1 end was' : `${good.length} ends were`} possible.`, vars: { count: good.length }, ...draw(n, [tune], () => 'kept', n) }
        return good.length
      },
      code: {
        python: `
def possible_ends(tune, verses):
    n = len(tune)                                        #@ begin
    border = [0] * (n + 1)                               #@ begin
    count = b = 0                                        #@ begin
    for i in range(1, n + 1):                            #@ next
        while b > 0 and tune[i - 1] != tune[b]:          #@ next
            b = border[b]                                #@ back
        if i > 1 and tune[i - 1] == tune[b]:             #@ next
            b += 1                                       #@ grow
        border[i] = b                                    #@ next
        period = i - b                                   #@ share
        share = i // period // verses                    #@ share
        group = share * period                           #@ share
        if share > 0 and i - verses * group <= group:    #@ share
            count += 1                                   #@ count
    return count                                         #@ end
`,
        js: `
function possibleEnds(tune, verses) {
  const n = tune.length;                                 //@ begin
  const border = new Array(n + 1).fill(0);               //@ begin
  let count = 0, b = 0;                                  //@ begin
  for (let i = 1; i <= n; i++) {                         //@ next
    while (b > 0 && tune[i - 1] !== tune[b]) {           //@ next
      b = border[b];                                     //@ back
    }
    if (i > 1 && tune[i - 1] === tune[b]) b++;           //@ next grow
    border[i] = b;                                       //@ next
    const period = i - b;                                //@ share
    const share = Math.floor(Math.floor(i / period) / verses); //@ share
    const group = share * period;                        //@ share
    if (share > 0 && i - verses * group <= group) {      //@ share
      count++;                                           //@ count
    }
  }
  return count;                                          //@ end
}
`,
        java: `
class Solution {
  static int possibleEnds(String tune, int verses) {
    int n = tune.length();                               //@ begin
    int[] border = new int[n + 1];                       //@ begin
    int count = 0, b = 0;                                //@ begin
    for (int i = 1; i <= n; i++) {                       //@ next
      while (b > 0 && tune.charAt(i - 1) != tune.charAt(b)) {  //@ next
        b = border[b];                                   //@ back
      }
      if (i > 1 && tune.charAt(i - 1) == tune.charAt(b)) b++;  //@ next grow
      border[i] = b;                                     //@ next
      int period = i - b;                                //@ share
      int share = i / period / verses;                   //@ share
      int group = share * period;                        //@ share
      if (share > 0 && i - verses * group <= group) {    //@ share
        count++;                                         //@ count
      }
    }
    return count;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int possibleEnds(const string& tune, int verses) {
  int n = tune.size();                                   //@ begin
  vector<int> border(n + 1, 0);                          //@ begin
  int count = 0, b = 0;                                  //@ begin
  for (int i = 1; i <= n; i++) {                         //@ next
    while (b > 0 && tune[i - 1] != tune[b]) {            //@ next
      b = border[b];                                     //@ back
    }
    if (i > 1 && tune[i - 1] == tune[b]) b++;            //@ next grow
    border[i] = b;                                       //@ next
    int period = i - b;                                  //@ share
    int share = i / period / verses;                     //@ share
    int group = share * period;                          //@ share
    if (share > 0 && i - verses * group <= group) {      //@ share
      count++;                                           //@ count
    }
  }
  return count;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not check the last refrain',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    if (Math.floor(i / (i - b)) >= verses) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes the shortest pattern as the group',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    const group = i - b;
    if (group * verses <= i && i <= group * (verses + 1)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the notes behind the last pattern',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    const full = Math.floor(i / (i - b)), share = Math.floor(full / verses);
    if (share > 0 && full % verses <= share) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Wants a refrain with notes',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    const period = i - b, group = Math.floor(Math.floor(i / period) / verses) * period, rest = i - verses * group;
    if (rest > 0 && rest <= group) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Wants a verse with notes',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    const period = i - b, group = Math.floor(Math.floor(i / period) / verses) * period, rest = i - verses * group;
    if (rest < group) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Wants whole groups only',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    if (i % ((i - b) * verses) === 0) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function possibleEnds(tune, verses) {
  const border = [0];
  let count = 0, b = 0;
  for (let i = 1; i <= tune.length; i++) {
    while (b > 0 && tune[i - 1] !== tune[b]) b = border[b];
    if (i > 1 && tune[i - 1] === tune[b]) b++;
    border.push(b);
    const period = i - b, all = (verses * period) | 0, share = all > 0 ? Math.floor(i / all) : 0;
    if (share > 0 && i - share * all <= share * period) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'The last refrain can be too long', text: 'It is not enough that the groups repeat often enough. What comes behind them is the refrain, and that is a part of a group. If more notes are left than a group has, this end is not possible.', wrong: 'Does not check the last refrain', shows: { tune: 'gagagag', verses: 2 } },
    { title: 'A group can hold several patterns', text: 'The shortest pattern of eight equal notes is one note, but with three verses a group takes two of them. Share out as many copies as there are, not one for each group.', wrong: 'Takes the shortest pattern as the group', shows: { tune: 'eeeeee', verses: 3 } },
    { title: 'Counting only whole patterns', text: 'The notes behind the last whole pattern belong to the last refrain too. If exactly a full group of patterns is left and then one more note comes, it is too much.', wrong: 'Forgets the notes behind the last pattern', shows: { tune: 'gagagag', verses: 2 } },
    { title: 'An empty verse', text: 'If the verse is empty, the last refrain is as long as a whole group. So “not longer than a group” is right, and “shorter than a group” loses these ends.', wrong: 'Wants a verse with notes', shows: { tune: 'gagaga', verses: 2 } },
    { title: 'A product that is too large', text: 'A million verses times half a million notes does not fit into 32 bits. Divide twice: first the notes by the pattern, then the result by the verses. That gives the same number, and nothing grows.' },
  ],
  questions: [
    { q: 'Why does a group consist of whole copies of the shortest pattern?', a: 'Say a tune repeats itself after p notes and after q notes, p is smaller, and it has at least p + q notes. From any note you can go q forward and p back, or p back first, and stay inside. So it also repeats itself after q − p notes. Go on like that, and you arrive at the greatest common divisor. It cannot be smaller than the shortest p, so p divides q.' },
    { q: 'And why does that need two verses?', a: 'With two groups inside the beginning there is room for p and q together. A single group may be as long as the whole beginning, and then it need not be made of copies. But with one verse every end is possible anyway.' },
    { q: 'How do I find the refrain and the verse themselves?', a: 'The last refrain is what is left behind all groups. So its length is the number of notes minus verses times the group. The verse is the rest of the first group.' },
    { q: 'Does dividing twice give the same as dividing once by the product?', a: 'Yes, for whole numbers that are rounded down. Eleven notes with a pattern of 2 and two groups: 11 / 2 is 5, and 5 / 2 is 2. Once by 4 is 2 as well.' },
  ],
  related: ['smallest-period-of-every-beginning', 'longest-repeat-that-covers-each-beginning', 'is-the-text-one-piece-repeated', 'longest-border-of-every-beginning', 'how-far-does-each-ending-match-the-beginning'],
}
