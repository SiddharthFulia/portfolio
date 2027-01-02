const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The slips that tell one way, in its own order
const slipsOf = (people) => people.slice(1).map((name, i) => [people[i], name])
// Different names of ten letters that all begin alike, so that comparing two of them takes its time
const nameOf = (i) => `parcel${[17576, 676, 26, 1].map((k) => String.fromCharCode(97 + (Math.floor(i / k) % 26))).join('')}`
// The slips as a table, `tone` names cells as [row, slip]: row 0 gave, row 1 got
const table = (slips, tone = {}) => ({ rows: [slips.map(([gave]) => gave), slips.map(([, got]) => got)], left: ['gave', 'got'], tone })

export default {
  rank: 2003,
  title: 'Who has the parcel in the end',
  also: ['last stop of a route', 'end of a chain of pairs', 'destination of a trip from its legs', 'point without an arrow going out'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { hashing: 'duplicates-and-sets', 'graph-search': 'neighbours' },
  tags: ['hash set', 'hash map', 'graph'],
  topics: ['hash-tables'],
  about: 'A parcel goes from neighbour to neighbour, and each time somebody writes a slip. Find out from the mixed slips who has it now.',

  task: [
    'A parcel came for somebody who is away, so the neighbours pass it around. Each time it changes hands, a slip is written with two names: who gave it and who got it. Nobody has had the parcel twice.',
    'All `slips` lie mixed up in a box. Each one is a pair `[gave, got]`, and together they tell the whole way of the parcel, without a gap.',
    'Return the name of the person who has it now. That is the only one who got it and did not give it away.',
  ],
  call: {
    name: 'parcelHolder',
    takes: { slips: { type: 'string[][]', label: 'Slips: who gave it, who got it', least: 1, upTo: 100000, most: 6, chars: 'abcdefghijklmnopqrstuvwxyz' } },
    gives: 'string',
    valid: ({ slips }) => {
      if (slips.some((slip) => slip.length !== 2)) return 'Each slip needs two names: who gave it and who got it.'
      if (slips.some((slip) => slip.some((name) => !/^[a-z]{1,10}$/.test(name)))) return 'Names have 1 to 10 small letters.'
      const to = new Map(slips), got = new Set(slips.map((slip) => slip[1]))
      if (to.size < slips.length || got.size < slips.length) return 'Nobody gives the parcel away twice, and nobody gets it twice.'
      const starts = slips.filter(([gave]) => !got.has(gave))
      if (starts.length !== 1) return 'The slips have to tell one single way, without a gap and without a circle.'
      let now = starts[0][0], steps = 0
      while (to.has(now)) { now = to.get(now); steps++ }
      return steps === slips.length ? undefined : 'The slips have to tell one single way, without a gap and without a circle.'
    },
  },
  examples: [
    { in: { slips: [['emil', 'ida'], ['tom', 'pia'], ['nora', 'emil'], ['pia', 'ben'], ['ida', 'tom']] }, out: 'ben', why: 'The parcel went from nora to emil, ida, tom, pia and ben. There is no slip on which ben gives it away.' },
    { in: { slips: [['olga', 'max']] }, out: 'max', why: 'The parcel changed hands once, and max still has it.' },
    { in: { slips: [['kim', 'lou'], ['amy', 'kim']] }, out: 'lou', why: 'The second slip comes first in time: amy gave it to kim, and kim gave it to lou.' },
  ],
  limits: [
    { is: '1 to 100,000 slips', so: 'Searching all slips again for each name can take 5 billion comparisons.' },
    { is: 'Names have 1 to 10 small letters', met: ({ slips }) => slips.some((slip) => slip.some((name) => name.length === 10)), so: 'Every person has a name of their own. So two equal names are always the same person.' },
  ],
  hints: [
    'Somebody has the parcel now. On how many slips does the name of this person stand, and in which of the two places?',
    'For each person who got it you want to know: did they give it away as well? What can you prepare so that this takes one look?',
  ],
  asks: {
    views: { slips: { type: 'grid', label: 'slips' } },
    *steps({ slips }) {
      const draw = (say, tone = {}) => ({ say, slips: table(slips, tone) })
      yield draw('Five slips from the box. On the first one emil gives the parcel to ida.', { now: [[0, 0], [1, 0]] })
      yield draw('They are not in order. The parcel began with nora, and her slip lies in the middle.', { pair: [[0, 2], [1, 2]] })
      yield draw('The last slip in the box tells nothing. tom got the parcel there, but he gave it to pia.', { bad: [[1, 4], [0, 1]] })
      yield draw('ben got it from pia, and no slip says that he gave it away. So he has it now.', { good: [[1, 3]] })
    },
  },
  hidden: [
    { name: 'The last slip comes first', in: { slips: [['rosa', 'finn'], ['lena', 'rosa']] }, breaks: 'Taking the last slip in the box. It says that rosa got the parcel, but she gave it to finn.', catches: ['Takes the last slip'] },
    { name: 'One slip is answered further up', in: { slips: [['mia', 'leo'], ['jan', 'mia'], ['leo', 'tim']] }, breaks: 'Looking only further down for the slip on which mia gives it away. That slip lies above hers.', catches: ['Only looks at the slips below'] },
    { name: 'Written down in order', in: { slips: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']] }, breaks: 'Looking for a name that stands on one slip only. That is true for a as well, where the parcel began.', catches: ['Takes a name that stands there once'] },
    { name: 'Written down backwards', in: { slips: [['tim', 'eva'], ['leo', 'tim'], ['mia', 'leo'], ['jan', 'mia']] }, breaks: 'Believing that the newest slip lies at the end. Here the box is in the opposite order.', catches: ['Takes the last slip'] },
    { name: 'The next slip lies further up', in: { slips: [['uwe', 'kai'], ['ina', 'pit'], ['kai', 'ina']] }, breaks: 'Following the parcel in one walk through the slips. After ina her own slip has already gone by.', catches: ['Follows the parcel in one walk only', 'Takes the last slip'] },
    { name: 'One name inside another', in: { slips: [['joanna', 'ann']] }, breaks: 'Searching for ann in one long text of names. The letters stand in joanna, but that is somebody else.', catches: ['Searches in one long text'] },
    { name: 'A short name at the end', in: { slips: [['leonie', 'max'], ['ed', 'leonie'], ['max', 'leo']] }, breaks: 'Searching for letters instead of names. leo is a part of leonie, so nobody seems to have the parcel.', catches: ['Searches in one long text', 'Takes a name that stands there once'] },
    { name: 'The longest name', in: { slips: [['bo', 'maximilian'], ['maximilian', 'max']] }, breaks: 'Searching for letters. The name max is the beginning of maximilian, who did give the parcel away.', catches: ['Searches in one long text'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching all slips again for each person who got the parcel.', catches: ['compare-each', 'Takes the last slip', 'Follows the parcel in one walk only'] },
    { name: 'Largest size, in order', size: 100000, make: 'worst', want: ({ slips }) => slips.at(-1)[1], breaks: 'Comparing name by name. Only the very last slip has the answer, and before that there are 5 billion comparisons.', catches: ['compare-each'] },
    { name: 'Largest size, backwards', size: 100000, make: (r, n) => ({ slips: slipsOf(range(0, n + 1).map(nameOf)).reverse() }), want: ({ slips }) => slips[0][1], breaks: 'Reading the box from top to bottom as if time ran that way. The answer stands on the very first slip.', catches: ['Takes the last slip'] },
  ],
  random: (r, n = 0) => {
    if (!n) return { slips: r.shuffle(slipsOf(r.shuffle(['ann', 'anna', 'joanna', 'jo', 'leo', 'leonie', 'max', 'ed', 'fred']).slice(0, r.int(2, 7)))) }
    const way = slipsOf(r.shuffle(range(0, n + 1)).map(nameOf)), last = way.pop()
    const slips = r.shuffle(way)
    slips.splice(r.int((slips.length * 9) / 10 | 0, slips.length), 0, last)
    return { slips }
  },
  worst: (n) => ({ slips: slipsOf(range(0, n + 1).map(nameOf)) }),

  approaches: [
    {
      id: 'compare-each',
      name: 'Search a slip for each person',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each person who got the parcel you read the names of those who gave it, until the same name turns up. With 100 slips that can be about 5,000 comparisons, with 100,000 slips 5 billion.',
      idea: [
        'Take the people who got the parcel, one after the other. For each one go through the whole box and look for a slip on which this person gives it away.',
        'If there is no such slip, the parcel is still there.',
      ],
      right: 'Each person who got the parcel is checked against every slip. All but one have handed it on, since the way has no gap, and for them the slip is found. The one without a slip is the holder.',
      use: 'For a handful of slips, or when there is no room to note anything.',
      views: { slips: { type: 'grid', label: 'slips' } },
      *steps({ slips }) {
        for (const [i, [, name]] of slips.entries()) {
          const at = slips.findIndex(([gave]) => gave === name), gaveIt = at >= 0
          yield {
            at: gaveIt ? ['ask', 'found'] : ['ask', 'end'], vars: { name, gaveIt },
            say: gaveIt ? `${name} got it. Did ${name} give it away? Yes, on slip ${at + 1}, to ${slips[at][1]}.` : `${name} got it, and not one of the ${slips.length === 1 ? 'slips, there is just this one,' : `${slips.length} slips`} says that ${name} gave it away. The answer is ${name}.`,
            slips: table(slips, { [gaveIt ? 'now' : 'good']: [[1, i]], ...(gaveIt && { bad: [[0, at]] }), gone: range(0, gaveIt ? at : slips.length).map((k) => [0, k]) }),
          }
          if (!gaveIt) return name
        }
        return ''
      },
      code: {
        python: `
def parcel_holder(slips):
    for _, name in slips:
        gave_it = False                            #@ ask
        for gave, _ in slips:                      #@ ask
            if gave == name:                       #@ ask
                gave_it = True                     #@ found
                break                              #@ found
        if not gave_it:
            return name                            #@ end
    return ""
`,
        js: `
function parcelHolder(slips) {
  for (const [, name] of slips) {
    let gaveIt = false;                            //@ ask
    for (const [gave] of slips) {                  //@ ask
      if (gave === name) {                         //@ ask
        gaveIt = true;                             //@ found
        break;                                     //@ found
      }
    }
    if (!gaveIt) return name;                      //@ end
  }
  return "";
}
`,
        java: `
class Solution {
  static String parcelHolder(String[][] slips) {
    for (String[] slip : slips) {
      String name = slip[1];                       //@ ask
      boolean gaveIt = false;                      //@ ask
      for (String[] other : slips) {               //@ ask
        if (other[0].equals(name)) {               //@ ask
          gaveIt = true;                           //@ found
          break;                                   //@ found
        }
      }
      if (!gaveIt) return name;                    //@ end
    }
    return "";
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string parcelHolder(const vector<vector<string>>& slips) {
  for (const auto& slip : slips) {
    const string& name = slip[1];                  //@ ask
    bool gaveIt = false;                           //@ ask
    for (const auto& other : slips) {              //@ ask
      if (other[0] == name) {                      //@ ask
        gaveIt = true;                             //@ found
        break;                                     //@ found
      }
    }
    if (!gaveIt) return name;                      //@ end
  }
  return "";
}
`,
      },
    },
    {
      id: 'follow',
      name: 'Follow the parcel with a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'Writing the map takes one step for each slip. Then the walk takes at most one look for each person, so 100,000 slips are about 200,000 steps.',
      idea: [
        'Write into a map to whom each person gave the parcel. Then one look tells you where it went next.',
        'Begin with any slip, for instance the first in the box, and go on from name to name. When somebody is not in the map, the parcel has not moved on from there.',
      ],
      right: 'All slips belong to one way, so from every place on it the way leads to the same end. It does not matter in the middle of which trip you step in. Nobody has the parcel twice, so the walk never goes round in a circle.',
      use: 'When you want to know the way as well. If you begin with the person who never got the parcel, you pass everybody in order.',
      views: { slips: { type: 'grid', label: 'slips' }, gaveTo: { type: 'map', label: 'who gave it → to whom' }, way: { type: 'row', label: 'the walk', index: false } },
      *steps({ slips }) {
        const gaveTo = new Map(slips), pairs = [...gaveTo], way = [slips[0][1]]
        let now = slips[0][1]
        yield { at: 'note', say: `Write all slips into a map. Now one look tells to whom ${slips[0][0]} gave the parcel.`, vars: {}, slips: table(slips), gaveTo: { pairs }, way: { cells: [] } }
        yield { at: 'begin', say: `Step in anywhere, here with the first slip: ${now} got the parcel.`, vars: { now }, slips: table(slips, { now: [[1, 0]] }), gaveTo: { pairs }, way: { cells: [...way], tone: { now: [0] } } }
        while (gaveTo.has(now)) {
          const before = now
          now = gaveTo.get(now)
          way.push(now)
          yield { at: 'follow', say: `${before} is in the map and gave it to ${now}.`, vars: { now }, slips: table(slips, { now: [[1, slips.findIndex(([gave]) => gave === before)]], pair: [[0, slips.findIndex(([gave]) => gave === before)]] }), gaveTo: { pairs, tone: { now: [before] } }, way: { cells: [...way], tone: { kept: range(0, way.length - 1), now: [way.length - 1] } } }
        }
        yield { at: 'end', say: `${now} is not in the map. The walk ends here, and ${now} has the parcel.`, vars: { now }, slips: table(slips, { good: [[1, slips.findIndex(([, got]) => got === now)]] }), gaveTo: { pairs }, way: { cells: [...way], tone: { good: [way.length - 1] } } }
        return now
      },
      code: {
        python: `
def parcel_holder(slips):
    gave_to = {gave: got for gave, got in slips}   #@ note
    now = slips[0][1]                              #@ begin
    while now in gave_to:
        now = gave_to[now]                         #@ follow
    return now                                     #@ end
`,
        js: `
function parcelHolder(slips) {
  const gaveTo = new Map(slips);                   //@ note
  let now = slips[0][1];                           //@ begin
  while (gaveTo.has(now)) {
    now = gaveTo.get(now);                         //@ follow
  }
  return now;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String parcelHolder(String[][] slips) {
    Map<String, String> gaveTo = new HashMap<>();  //@ note
    for (String[] slip : slips) gaveTo.put(slip[0], slip[1]);      //@ note
    String now = slips[0][1];                      //@ begin
    while (gaveTo.containsKey(now)) {
      now = gaveTo.get(now);                       //@ follow
    }
    return now;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string parcelHolder(const vector<vector<string>>& slips) {
  unordered_map<string, string> gaveTo;            //@ note
  for (const auto& slip : slips) gaveTo[slip[0]] = slip[1];        //@ note
  string now = slips[0][1];                        //@ begin
  while (gaveTo.count(now)) {
    now = gaveTo[now];                             //@ follow
  }
  return now;                                      //@ end
}
`,
      },
    },
    {
      id: 'set-of-givers',
      name: 'A set of all who gave it away',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over the slips fills the set, a second one asks it once for each person who got the parcel. Together that is at most 200,000 steps for 100,000 slips.',
      idea: [
        'The order of the slips does not matter at all. Only one thing does: who gave the parcel away at some time, and who never did.',
        'Put everybody who gave the parcel away into a set. Then go through the names of those who got it. The one who is not in the set still has it.',
      ],
      right: 'Everybody on the way but the last person gave the parcel away, so their names are in the set. The last one got it from somebody, so this name stands on some slip as the one who got it, and is asked for.',
      use: 'The best way here. Two walks, one set, and not a word about the order.',
      views: { slips: { type: 'grid', label: 'slips' }, givers: { type: 'set', label: 'gave it away' } },
      *steps({ slips }) {
        const givers = slips.map(([gave]) => gave)
        yield { at: 'begin', say: 'It only matters who gave the parcel away at some time. Begin with an empty set for them.', vars: {}, slips: table(slips), givers: { cells: [] } }
        yield { at: 'collect', say: `Put ${slips.length === 1 ? 'the one giver' : `all ${slips.length} givers`} into the set. ${slips.length === 1 ? 'This person does not have the parcel any more' : 'None of them has the parcel any more'}.`, vars: {}, slips: table(slips, { kept: range(0, slips.length).map((i) => [0, i]) }), givers: { cells: givers, tone: { now: givers } } }
        for (const [i, [, got]] of slips.entries()) {
          const gone = givers.includes(got)
          yield {
            at: gone ? 'look' : ['look', 'end'], vars: { got },
            say: gone ? i ? `${got} is in the set ${i > 1 ? 'too' : 'as well'}. The parcel is not there either.` : `${got} got the parcel, but is in the set. So it went on from there.` : `${got} got the parcel and is not in the set. That is the person who has it now.`,
            slips: table(slips, { [gone ? 'bad' : 'good']: [[1, i]], gone: range(0, i).map((k) => [1, k]) }), givers: { cells: givers, tone: gone ? { bad: [got] } : {} },
          }
          if (!gone) return got
        }
        return ''
      },
      code: {
        python: `
def parcel_holder(slips):
    givers = set()                                 #@ begin
    for gave, _ in slips:
        givers.add(gave)                           #@ collect
    for _, got in slips:
        if got not in givers:                      #@ look
            return got                             #@ end
    return ""
`,
        js: `
function parcelHolder(slips) {
  const givers = new Set();                        //@ begin
  for (const [gave] of slips) givers.add(gave);    //@ collect
  for (const [, got] of slips) {
    if (!givers.has(got)) {                        //@ look
      return got;                                  //@ end
    }
  }
  return "";
}
`,
        java: `
import java.util.*;

class Solution {
  static String parcelHolder(String[][] slips) {
    Set<String> givers = new HashSet<>();          //@ begin
    for (String[] slip : slips) givers.add(slip[0]);       //@ collect
    for (String[] slip : slips) {
      String got = slip[1];                        //@ look
      if (!givers.contains(got)) {                 //@ look
        return got;                                //@ end
      }
    }
    return "";
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

string parcelHolder(const vector<vector<string>>& slips) {
  unordered_set<string> givers;                    //@ begin
  for (const auto& slip : slips) givers.insert(slip[0]);   //@ collect
  for (const auto& slip : slips) {
    const string& got = slip[1];                   //@ look
    if (!givers.count(got)) {                      //@ look
      return got;                                  //@ end
    }
  }
  return "";
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the last slip',
      js: `
function parcelHolder(slips) {
  return slips[slips.length - 1][1];
}
`,
    },
    {
      name: 'Follows the parcel in one walk only',
      js: `
function parcelHolder(slips) {
  let now = slips[0][1];
  for (const [gave, got] of slips) {
    if (gave === now) now = got;
  }
  return now;
}
`,
    },
    {
      name: 'Takes a name that stands there once',
      js: `
function parcelHolder(slips) {
  const count = new Map();
  for (const name of slips.flat()) count.set(name, (count.get(name) ?? 0) + 1);
  return slips.flat().find((name) => count.get(name) === 1);
}
`,
    },
    {
      name: 'Only looks at the slips below',
      js: `
function parcelHolder(slips) {
  for (let i = 0; i < slips.length; i++) {
    let gaveIt = false;
    for (let k = i + 1; k < slips.length && !gaveIt; k++) gaveIt = slips[k][0] === slips[i][1];
    if (!gaveIt) return slips[i][1];
  }
  return "";
}
`,
    },
    {
      name: 'Searches in one long text',
      js: `
function parcelHolder(slips) {
  const givers = slips.map(([gave]) => gave).join(" ");
  for (const [, got] of slips) if (!givers.includes(got)) return got;
  return "";
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the order of the slips', text: 'The last slip in the box is not the last one in time. Whoever drew it out first may have put it back anywhere. Only the names tell what came after what.', wrong: 'Takes the last slip', shows: { slips: [['vera', 'otto'], ['hugo', 'vera']] } },
    { title: 'One walk through the box', text: 'Going down the list and following the parcel finds a slip only if it lies further down. The next one may have gone by already. Either search from the top again, or use a map.', wrong: 'Follows the parcel in one walk only', shows: { slips: [['ute', 'jon'], ['kit', 'sam'], ['jon', 'kit']] } },
    { title: 'A name that occurs once', text: 'Two names stand on one slip only: the last person, and the first one too. It has to be the one that never gave the parcel away.', wrong: 'Takes a name that stands there once', shows: { slips: [['hugo', 'vera'], ['vera', 'otto']] } },
    { title: 'Searching for letters', text: 'In one long text of names, ada is also found in adam. A set compares whole names.', wrong: 'Searches in one long text', shows: { slips: [['adam', 'ada']] } },
  ],
  questions: [
    { q: 'How do I find the person who had the parcel first?', a: 'The same way with the two names swapped. Put everybody who got it into the set, and look for the giver who is not in there.' },
    { q: 'What if some slips are missing?', a: 'Then the way falls into pieces, and each piece has an end of its own. Several people got the parcel without a slip that they gave it away, and nobody can tell from the slips who really has it.' },
    { q: 'What if somebody had the parcel twice?', a: 'Then the set is not enough, because this person is in it and may still be the holder. Count instead: the holder got the parcel once more than they gave it away.' },
    { q: 'What does this have to do with graphs?', a: 'Each person is a point and each slip an arrow. You are looking for the point without an arrow going out. On a single way there is exactly one.' },
  ],
  related: ['huts-on-a-trail-from-notes-about-both-neighbours', 'everybody-knows-but-knows-nobody', 'values-in-both-lists', 'does-a-value-occur-twice'],
}
