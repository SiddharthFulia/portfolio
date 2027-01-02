const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const songsOf = (xs) => (xs.length ? `${xs.length === 1 ? 'song' : 'songs'} ${spoken(xs)}` : 'no song at all')
const maskOf = (list) => list.reduce((mask, song) => mask + 2 ** song, 0)
const heardBy = (knows, group) => [...new Set(group.flatMap((singer) => knows[singer]))].sort((a, b) => a - b)
const answerOf = ({ songs, knows, groups }) => groups.flatMap((group, g) => (heardBy(knows, group).length === songs ? [g] : []))
const BOOK = { type: 'grid', label: 'songs (across) that each singer knows' }
const book = ({ songs, knows }, tone = {}) => ({ rows: knows.map((list) => range(0, songs).map((song) => (list.includes(song) ? 1 : ''))), left: knows.map((_, i) => `singer ${i}`), top: range(0, songs), tone })
const cells = (singer, list) => list.map((song) => [singer, song])
const HEARD = { type: 'row', label: 'songs the group can sing' }
const some = (r, n, k) => { const list = range(0, n); for (let i = 0; i < k; i++) { const j = r.int(i, n - 1); [list[i], list[j]] = [list[j], list[i]] } return list.slice(0, k) }

export default {
  rank: 21008,
  title: 'Does the team know everything',
  known: ['union of sets'],
  also: ['team that covers all skills', 'bitmask of skills', 'check if sets cover everything'],
  level: 'easy',
  sections: ['bits', 'hashing'],
  parts: { 'dp-advanced': 'bitmask-dp', bits: 'and-or', hashing: 'inside-other-methods' },
  tags: ['bitmask', 'bit tricks', 'hash set'],
  topics: [],
  about: 'Which groups of a choir can sing the whole programme on their own, so that each song is known by at least one of them?',

  task: [
    'A choir has a programme of `songs` songs, with the numbers 0, 1, 2 and so on. Singer `i` knows the songs in the list `knows[i]`. Nobody has to know all of them.',
    'For a tour the choir could be split up in different ways. Each list in `groups` holds the numbers of some singers, and an empty list is a group for which nobody had time. Return the numbers of all groups that can sing the whole programme, from small to large. For that, each song has to be known by at least one singer of the group.',
  ],
  call: {
    name: 'completeGroups',
    takes: {
      songs: { type: 'int', label: 'Songs', min: 1, max: 30, most: 6 },
      knows: { type: 'int[][]', label: 'Songs each singer knows', min: 0, max: 29, least: 1, upTo: 500, most: 5 },
      groups: { type: 'int[][]', label: 'Singers in each group', min: 0, max: 499, least: 1, upTo: 2000, most: 5 },
    },
    gives: 'int[]',
    valid({ songs, knows, groups }) {
      if (knows.some((list) => list.some((song) => song >= songs))) return `Songs each singer knows: the songs go from 0 to ${songs - 1}.`
      if (groups.some((group) => group.some((singer) => singer >= knows.length))) return `Singers in each group: the singers go from 0 to ${knows.length - 1}.`
      if ([...knows, ...groups].some((list) => new Set(list).size < list.length)) return 'Nothing comes twice in one list.'
      if (groups.some((group) => group.length > 100)) return 'Singers in each group: at most 100 in one group.'
      return undefined
    },
  },
  examples: [
    { in: { songs: 4, knows: [[0, 2], [1, 3], [2, 3], [0, 1, 2]], groups: [[0, 2], [1, 0], [3], [2, 3]] }, out: [1, 3], why: 'In group 0 nobody knows song 1, and singer 3 alone does not know song 3. Groups 1 and 3 have all four songs. That both singers of group 3 know song 2 does no harm.' },
    { in: { songs: 2, knows: [[], [0, 1]], groups: [[0], [], [1, 0]] }, out: [2], why: 'Singer 0 knows nothing, and group 1 is empty. Singer 1 knows everything, so group 2 can sing it all.' },
    { in: { songs: 3, knows: [[0], [1]], groups: [[0, 1]] }, out: [], why: 'Nobody knows song 2, so no group can be complete.' },
  ],
  limits: [
    { is: '1 to 30 songs', so: 'A tick for each song fits into one whole number with 32 bits.' },
    { is: 'Up to 500 singers and 2,000 groups with up to 100 singers each', so: 'The groups name 200,000 singers in all. If each one brings a list of 30 songs, that makes 6 million ticks.', met: ({ knows, groups }) => knows.length === 500 && groups.length === 2000 && groups.some((g) => g.length === 100) },
  ],
  hints: [
    'Take one group and a sheet with all songs on it. What do you do for each singer, and how do you see in the end that nothing is missing?',
    'Two singers may know the same song. Does your sheet notice, or do you count it twice?',
    'The same singer turns up in many groups, each time with the same list. Can you turn this list into a single number beforehand, one bit for each song? How do you put two such numbers together?',
  ],
  asks: {
    views: { book: BOOK, heard: HEARD },
    *steps(input) {
      const { songs, knows, groups } = input
      const show = (say, g, look) => { const heard = heardBy(knows, groups[g]), missing = range(0, songs).filter((x) => !heard.includes(x)); return { say, book: book(input, { [look]: groups[g].flatMap((singer) => cells(singer, knows[singer])) }), heard: { cells: range(0, songs).map((x) => (heard.includes(x) ? 1 : 0)), tone: missing.length ? { bad: missing } : { good: range(0, songs) } } } }
      yield { say: `There are ${songs} songs. Each row is a singer, and a 1 stands at every song this one knows.`, book: book(input), heard: { cells: range(0, songs).map(() => '') } }
      yield show('Group 0 is made of singers 0 and 2. They know the songs 0, 2 and 3, but nobody knows song 1.', 0, 'pair')
      yield show('Group 1 has singers 1 and 0. Together they know every song, so this group counts.', 1, 'good')
      yield show('Singer 3 alone knows three songs. Song 3 is missing.', 2, 'pair')
      yield show(`Group 3 is complete again. Both know song 2, and that is fine. Return ${spoken(answerOf(input))}.`, 3, 'good')
    },
  },
  hidden: [
    { name: 'One song and one singer', in: { songs: 1, knows: [[0]], groups: [[], [0], []] }, breaks: 'Numbers that begin at 1. Song 0 and singer 0 exist.' },
    { name: 'They all know the same', in: { songs: 3, knows: [[0, 1], [1, 0], [0, 1]], groups: [[0, 1, 2], [2, 0]] }, breaks: 'Adding up how many songs each one knows. Six are more than three, but it is always the same two songs.', catches: ['Adds up how many songs they know'] },
    { name: 'Both know it', in: { songs: 2, knows: [[0], [0, 1], [1]], groups: [[0, 1], [1, 2], [0, 2], [0, 1, 2]] }, breaks: 'Adding the numbers of the singers instead of joining their bits. 1 + 3 is 4, and there the ticks are gone.', catches: ['Adds the numbers of the singers'] },
    { name: 'Only together', in: { songs: 5, knows: [[4], [3, 0], [2, 1]], groups: [[0, 1], [2, 1, 0], [2]] }, breaks: 'Looking for one singer who knows it all. Nobody does, but the three together do.', catches: ['Looks for one who knows it all'] },
    { name: 'A full group, then a small one', in: { songs: 3, knows: [[0, 1, 2], [1]], groups: [[0], [1], [], [1, 0]] }, breaks: 'Going on with the ticks of the group before. Each group begins with an empty sheet.', catches: ['Keeps the ticks of the group before'] },
    { name: 'The last of thirty songs', size: 30, make: (r, n) => { const songs = Math.min(30, n); return { songs, knows: range(0, songs).map((i) => [i]), groups: [range(0, songs - 1), range(0, songs), range(1, songs)] } }, breaks: 'A sheet that is too short, or a programme of 30 songs for which bit 29 is forgotten.', catches: ['Looks for one who knows it all', 'Keeps the ticks of the group before'] },
    { name: 'Most groups, each singer knows one song', size: 2000, make: (r, n) => { const singers = Math.min(500, n); return { songs: 30, knows: range(0, singers).map(() => [r.int(0, 29)]), groups: range(0, n).map(() => some(r, singers, Math.min(100, singers))) } }, breaks: 'Counting the songs. About a third of the groups have all thirty, the others miss one or two.', catches: ['Adds up how many songs they know', 'Adds the numbers of the singers'] },
    { name: 'Most groups, each one knows nearly all', size: 2000, make: 'worst', breaks: 'Going through the list of each singer anew in every group. That is still in time here, but one number for each singer saves nearly all of it.', catches: ['Adds the numbers of the singers', 'Keeps the ticks of the group before'] },
  ],
  random: (r) => { const songs = r.int(1, 4), singers = r.int(1, 4); return { songs, knows: range(0, singers).map(() => some(r, songs, r.int(0, Math.min(3, songs)))), groups: range(0, r.int(1, 4)).map(() => some(r, singers, r.int(0, singers))) } },
  // Song 17 is known by every hundredth singer only, all others by nearly everybody
  worst: (n) => { const singers = Math.min(500, n); return { songs: 30, knows: range(0, singers).map((i) => range(0, 30).filter((song) => (song === 17 ? i % 100 === 50 % singers : (i + song) % 11))), groups: range(0, n).map((g) => range(0, Math.min(100, singers)).map((k) => (g * 37 + k * (g % 3 + 1)) % singers)).map((g) => [...new Set(g)]) } },

  approaches: [
    {
      id: 'tick-off-song-by-song',
      name: 'Tick off song by song',
      time: 'O(g · k · s)', space: 'O(s)',
      growth: false,
      cost: 'g is the number of groups, k the singers in a group and s the songs. Each singer of each group brings a whole list, in the worst case 6 million ticks in all.',
      idea: [
        'Take a fresh sheet with a place for each song for every group. Go through the singers of the group and through the list of each one, and tick every song that comes up.',
        'A song that is ticked already stays ticked, so it does no harm if several singers know it. In the end look whether any place is still empty.',
      ],
      right: 'A place gets its tick exactly when some singer of the group knows this song. So a full sheet means that every song is known by at least one of them, and an empty place names a song nobody knows.',
      use: 'When there are hundreds of songs, or when you want to say which songs are missing.',
      views: { book: BOOK, heard: HEARD, answer: { type: 'row', label: 'complete groups', index: false } },
      *steps(input) {
        const { songs, knows, groups } = input, answer = []
        for (const [g, group] of groups.entries()) {
          const ticked = Array(songs).fill(false), sheet = (tone = {}) => ({ cells: ticked.map((t) => (t ? 1 : 0)), tone })
          yield { at: 'begin', say: `Group ${g} ${group.length ? `has ${group.length === 1 ? 'singer' : 'singers'} ${spoken(group)}` : 'is empty'}. A fresh sheet, nothing is ticked.`, vars: {}, book: book(input, { pair: group.flatMap((singer) => cells(singer, range(0, songs))) }), heard: sheet(), answer: { cells: answer } }
          for (const singer of group) {
            const list = knows[singer], fresh = list.filter((song) => !ticked[song]), again = list.filter((song) => ticked[song])
            for (const song of list) ticked[song] = true
            yield { at: list.length ? 'tick' : [], say: `Singer ${singer} knows ${songsOf(list)}. ${!list.length ? 'Nothing to tick.' : again.length ? `${fresh.length ? `New ${fresh.length === 1 ? 'is' : 'are'} ${spoken(fresh)}, and` : 'Nothing new,'} ${spoken(again)} ${again.length === 1 ? 'was' : 'were'} ticked before.` : `Tick ${list.length === 1 ? 'it' : 'them'}.`}`, vars: {}, book: book(input, { now: cells(singer, list) }), heard: sheet({ now: fresh, kept: again }), answer: { cells: answer } }
          }
          const missing = range(0, songs).filter((song) => !ticked[song])
          if (!missing.length) answer.push(g)
          yield { at: missing.length ? [] : 'full', say: missing.length ? `${spoken(missing)} ${missing.length === 1 ? 'is' : 'are'} still empty, so group ${g} cannot sing everything.` : `No place is empty. Group ${g} knows the whole programme.`, vars: {}, heard: sheet(missing.length ? { bad: missing } : { good: range(0, songs) }), answer: { cells: answer, tone: missing.length ? {} : { good: [answer.length - 1] } } }
        }
        yield { at: 'end', say: answer.length ? `Return ${spoken(answer)}.` : 'No group is complete. Return an empty list.', vars: {}, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def complete_groups(songs, knows, groups):
    answer = []
    for g, group in enumerate(groups):
        ticked = [False] * songs                   #@ begin
        for singer in group:
            for song in knows[singer]:
                ticked[song] = True                #@ tick
        if all(ticked):
            answer.append(g)                       #@ full
    return answer                                  #@ end
`,
        js: `
function completeGroups(songs, knows, groups) {
  const answer = [];
  for (let g = 0; g < groups.length; g++) {
    const ticked = new Array(songs).fill(false);   //@ begin
    for (const singer of groups[g]) {
      for (const song of knows[singer]) ticked[song] = true;   //@ tick
    }
    if (ticked.every((t) => t)) answer.push(g);    //@ full
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] completeGroups(int songs, int[][] knows, int[][] groups) {
    List<Integer> answer = new ArrayList<>();
    for (int g = 0; g < groups.length; g++) {
      boolean[] ticked = new boolean[songs];       //@ begin
      for (int singer : groups[g]) {
        for (int song : knows[singer]) ticked[song] = true;   //@ tick
      }
      boolean full = true;
      for (boolean t : ticked) full &= t;
      if (full) answer.add(g);                     //@ full
    }
    return answer.stream().mapToInt(g -> g).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> completeGroups(int songs, vector<vector<int>>& knows,
                           vector<vector<int>>& groups) {
  vector<int> answer;
  for (size_t g = 0; g < groups.size(); g++) {
    vector<char> ticked(songs, 0);                 //@ begin
    for (int singer : groups[g]) {
      for (int song : knows[singer]) ticked[song] = 1;   //@ tick
    }
    bool full = true;
    for (char t : ticked) full &= t;
    if (full) answer.push_back(g);                 //@ full
  }
  return answer;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-number-for-each-singer',
      name: 'One number for each singer',
      time: 'O(t)', space: 'O(n)',
      growth: false,
      cost: 't is the length of all lists together, and n the number of singers. Each list of songs is read once, and after that a singer costs a group one single step, whether this singer knows 2 songs or 29.',
      idea: [
        'Write what a singer knows as one number: bit 0 is 1 if song 0 is known, bit 1 stands for song 1, and so on. Songs 0 and 2 make 1 + 4 = 5. Do this once for each singer, before looking at any group.',
        'Two singers know together what at least one of them knows. That is exactly what OR does with two numbers: a bit is 1 in the result if it is 1 in one of them or in both.',
        'So join the numbers of a group with OR, beginning at 0. If all lowest bits are 1, the result is 2 to the power of songs, minus 1, and the group is complete.',
      ],
      right: 'OR works on every bit for itself. So bit x of the result is 1 exactly when some singer of the group has it, which means that somebody knows song x. A song that two singers know stays a 1 and never spills over into the next bit, and that is the difference to adding the numbers.',
      use: 'Whenever sets of up to about 60 things are joined or compared very often. It is the first step to dynamic programming over sets, where such a number is the index of a table.',
      views: { book: { ...BOOK, label: 'songs across, last the number made of them' }, heard: HEARD, answer: { type: 'row', label: 'complete groups', index: false } },
      *steps(input) {
        const { songs, knows, groups } = input, answer = [], masks = [], full = 2 ** songs - 1
        const table = (tone = {}) => { const view = book(input, tone); return { ...view, rows: view.rows.map((row, i) => [...row, masks[i] ?? '']), top: [...view.top, 'as one'] } }
        const bits = (mask, tone = {}) => ({ cells: range(0, songs).map((song) => (mask >> song) & 1), tone })
        for (const [i, list] of knows.entries()) {
          masks.push(maskOf(list))
          yield { at: 'mask', say: `Singer ${i} knows ${songsOf(list)}: ${list.length > 1 ? `${list.map((song) => 2 ** song).join(' + ')} = ` : ''}${masks[i]}.`, vars: {}, book: table({ now: [...cells(i, list), [i, songs]] }), heard: bits(0), answer: { cells: [] } }
        }
        yield { at: 'full', say: `All ${songs === 1 ? '' : `${songs} `}songs together are 2${'⁰¹²³⁴⁵⁶'[songs]} − 1 = ${full}. That is the number to reach.`, vars: { full }, book: table(), heard: bits(full, { good: range(0, songs) }) }
        for (const [g, group] of groups.entries()) {
          let heard = 0
          if (!group.length) yield { at: [], say: `Group ${g} is empty, so the number stays 0.`, vars: {}, book: table(), heard: bits(0), answer: { cells: answer } }
          for (const singer of group) {
            const before = heard, both = knows[singer].filter((song) => (before >> song) & 1)
            heard |= masks[singer]
            yield { at: 'join', say: `Group ${g}, singer ${singer}: ${before} OR ${masks[singer]} = ${heard}.${both.length ? ` ${both.length === 1 ? 'Bit' : 'Bits'} ${spoken(both)} ${both.length === 1 ? 'was' : 'were'} 1 before and ${both.length === 1 ? 'stays' : 'stay'} 1.` : ''}`, vars: { heard }, book: table({ now: [...cells(singer, knows[singer]), [singer, songs]] }), heard: bits(heard, { now: knows[singer] }), answer: { cells: answer } }
          }
          const missing = range(0, songs).filter((song) => !((heard >> song) & 1))
          if (!missing.length) answer.push(g)
          yield { at: missing.length ? [] : 'good', say: missing.length ? `${heard} is not ${full}. Group ${g} does not know ${songsOf(missing)}.` : `${heard} is the number to reach. Group ${g} knows everything.`, vars: { heard }, book: table(), heard: bits(heard, missing.length ? { bad: missing } : { good: range(0, songs) }), answer: { cells: answer, tone: missing.length ? {} : { good: [answer.length - 1] } } }
        }
        yield { at: 'end', say: answer.length ? `Return ${spoken(answer)}.` : 'No group is complete. Return an empty list.', vars: {}, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def complete_groups(songs, knows, groups):
    masks = []
    for known in knows:
        masks.append(sum(1 << song for song in known))   #@ mask
    full = (1 << songs) - 1                        #@ full
    answer = []
    for g, group in enumerate(groups):
        heard = 0
        for singer in group:
            heard |= masks[singer]                 #@ join
        if heard == full:
            answer.append(g)                       #@ good
    return answer                                  #@ end
`,
        js: `
function completeGroups(songs, knows, groups) {
  const masks = knows.map((known) => {
    let mask = 0;
    for (const song of known) mask |= 1 << song;
    return mask;                                   //@ mask
  });
  const full = 2 ** songs - 1, answer = [];        //@ full
  for (let g = 0; g < groups.length; g++) {
    let heard = 0;
    for (const singer of groups[g]) heard |= masks[singer];   //@ join
    if (heard === full) answer.push(g);            //@ good
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] completeGroups(int songs, int[][] knows, int[][] groups) {
    int[] masks = new int[knows.length];
    for (int i = 0; i < knows.length; i++) {
      for (int song : knows[i]) masks[i] |= 1 << song;   //@ mask
    }
    int full = (1 << songs) - 1;                   //@ full
    List<Integer> answer = new ArrayList<>();
    for (int g = 0; g < groups.length; g++) {
      int heard = 0;
      for (int singer : groups[g]) heard |= masks[singer];   //@ join
      if (heard == full) answer.add(g);            //@ good
    }
    return answer.stream().mapToInt(g -> g).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> completeGroups(int songs, vector<vector<int>>& knows,
                           vector<vector<int>>& groups) {
  vector<int> masks(knows.size(), 0);
  for (size_t i = 0; i < knows.size(); i++) {
    for (int song : knows[i]) masks[i] |= 1 << song;   //@ mask
  }
  int full = (1 << songs) - 1;                     //@ full
  vector<int> answer;
  for (size_t g = 0; g < groups.size(); g++) {
    int heard = 0;
    for (int singer : groups[g]) heard |= masks[singer];   //@ join
    if (heard == full) answer.push_back(g);        //@ good
  }
  return answer;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds up how many songs they know',
      js: `
function completeGroups(songs, knows, groups) {
  const answer = [];
  for (let g = 0; g < groups.length; g++) {
    let count = 0;
    for (const singer of groups[g]) count += knows[singer].length;
    if (count >= songs) answer.push(g);
  }
  return answer;
}
`,
    },
    {
      name: 'Adds the numbers of the singers',
      js: `
function completeGroups(songs, knows, groups) {
  const full = 2 ** songs - 1, answer = [];
  const masks = knows.map((known) => known.reduce((mask, song) => mask | (1 << song), 0));
  for (let g = 0; g < groups.length; g++) {
    let heard = 0;
    for (const singer of groups[g]) heard += masks[singer];
    if (heard === full) answer.push(g);
  }
  return answer;
}
`,
    },
    {
      name: 'Looks for one who knows it all',
      js: `
function completeGroups(songs, knows, groups) {
  const answer = [];
  for (let g = 0; g < groups.length; g++) {
    if (groups[g].some((singer) => knows[singer].length === songs)) answer.push(g);
  }
  return answer;
}
`,
    },
    {
      name: 'Keeps the ticks of the group before',
      js: `
function completeGroups(songs, knows, groups) {
  const ticked = new Set(), answer = [];
  for (let g = 0; g < groups.length; g++) {
    for (const singer of groups[g]) for (const song of knows[singer]) ticked.add(song);
    if (ticked.size === songs) answer.push(g);
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting songs instead of ticking them', text: 'Two singers who know three songs each do not know six together if the songs are the same. What counts is which songs there are, not how often they come up.', wrong: 'Adds up how many songs they know', shows: { songs: 3, knows: [[0, 1], [1]], groups: [[0, 1]] } },
    { title: 'Adding numbers made of bits', text: 'Plus works as long as no song comes twice. But 1 + 1 is 2, and so the tick moves on to the next song. Use OR: 1 OR 1 stays 1.', wrong: 'Adds the numbers of the singers', shows: { songs: 2, knows: [[0], [0, 1]], groups: [[0, 1]] } },
    { title: 'Not taking a fresh sheet', text: 'If the sheet is made before the loop over the groups, later groups are given the songs of earlier ones. Begin with an empty sheet, or with 0, for each group.', wrong: 'Keeps the ticks of the group before', shows: { songs: 2, knows: [[0], [1]], groups: [[0], [1]] } },
  ],
  questions: [
    { q: 'How do I read from the number which songs are missing?', a: 'The songs that are missing are the bits that are 1 in `full` and 0 in `heard`, so `full ^ heard` or `full & ~heard`. Go through its bits, or count them to know how many there are.' },
    { q: 'How do I find the smallest group that knows everything?', a: 'Go through the singers and keep a table: for each set of songs, the fewest singers who know it together. There are 2 to the power of songs sets, so this works up to about 20 songs. That is the next question in this direction.' },
    { q: 'What if there are more than 30 songs?', a: 'Up to 64 a number with 64 bits does it. Python has no limit at all. In JavaScript the bit operations end at 32 bits, so take BigInt or two numbers, one for each half of the programme.' },
    { q: 'And which songs do all singers of a group know?', a: 'Then use AND in place of OR, and begin with `full` and not with 0: a bit stays 1 only if it is 1 for everybody. If you begin with 0, the result is always 0.' },
  ],
  related: ['smallest-team-with-all-skills', 'two-words-without-common-letters', 'length-of-a-round-trip'],
}
