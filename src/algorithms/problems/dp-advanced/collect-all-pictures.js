const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const four = (x) => String(Math.round(x * 10000) / 10000)
const letters = (n) => range(0, n).map((i) => String.fromCharCode(65 + i))
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
// 1 + 1/2 + … + 1/m by Euler's series, without adding anything up: a second opinion for the largest tests
const series = (m) => Math.log(m) + 0.5772156649015329 + 1 / (2 * m) - 1 / (12 * m ** 2) + 1 / (120 * m ** 4) - 1 / (252 * m ** 6)
// The album: the first `there` pictures are in it
const album = (kinds, there, tone = {}) => ({ cells: letters(kinds).map((x, i) => (i < there ? x : '')), tone })
const ALBUM = { type: 'row', label: 'album', index: false }

export default {
  rank: 21019,
  title: 'Collect all pictures',
  known: ['coupon collector'],
  also: ['expected waiting time', 'harmonic numbers', 'average number of draws until all are seen'],
  level: 'medium',
  sections: ['number-theory'],
  parts: { 'dp-advanced': 'chance', 'number-theory': 'combinatorics' },
  tags: ['probability', 'maths', 'dynamic programming'],
  topics: [],
  about: 'Every packet of muesli holds one of many pictures, and nobody knows which. How many packets does it take on average to have them all?',

  task: [
    'In each packet of muesli there is a picture of an animal. There are `kinds` different pictures. A packet holds any of them with the same chance, whatever the packets before held. `have` different pictures are in the album already.',
    'Return how many more packets you have to buy on average until the album holds all of them. The answer is usually not a whole number. A deviation of a millionth of it is accepted.',
  ],
  call: {
    name: 'averagePackets',
    takes: {
      kinds: { type: 'int', label: 'Different pictures', min: 1, max: 1000000, most: 6 },
      have: { type: 'int', label: 'Already in the album', min: 0, max: 1000000, most: 6 },
    },
    gives: 'double',
    valid: ({ kinds, have }) => (have <= kinds ? undefined : `There are only ${kinds} different pictures, so ${have} cannot be in the album.`),
  },
  examples: [
    { in: { kinds: 4, have: 1 }, out: 22 / 3, why: 'On average 1.3333 packets bring the first new picture, 2 more the next one, and 4 more the last one.' },
    { in: { kinds: 3, have: 0 }, out: 5.5, why: 'The first packet always helps. Then it takes 1.5 packets on average, and 3 for the last picture.' },
    { in: { kinds: 5, have: 5 }, out: 0, why: 'Nothing is missing, so no packet is needed.' },
  ],
  limits: [
    { is: '1 to 1,000,000 different pictures', so: 'One division for each missing picture is fast. Following the chances from packet to packet is not: that would be 40 million rounds over up to a million numbers.' },
    { is: '0 to 1,000,000 pictures in the album, never more than there are', so: 'If all are there, the answer is 0.' },
  ],
  hints: [
    'How long does it take until something happens that works out once in 4 tries on average?',
    'Cut the time into parts: until the next new picture, until the one after that, and so on. What is the chance in each part that a packet helps?',
    'While `m` pictures are missing, `m` of `kinds` packets help. That is all you need to know for this part. And averages of parts may be added up.',
  ],
  asks: {
    views: { album: ALBUM, packets: { type: 'row', label: 'pictures in the packets, one after the other', index: false } },
    *steps({ kinds, have }) {
      const bought = ['C', 'A', 'C', 'B', 'C', 'A', 'D']
      const state = (n, tone = {}) => { const got = new Set(['A', ...bought.slice(0, n)]); return { album: { cells: letters(kinds).map((x) => (got.has(x) ? x : '')), tone: tone.album ?? {} }, packets: { cells: range(0, 7).map((i) => (i < n ? bought[i] : '')), tone: tone.packets ?? {} } } }
      yield { say: `There are ${kinds} pictures, here called A to D. ${have} is in the album already: A.`, ...state(0, { album: { kept: [0] } }) }
      yield { say: 'The first packet holds C. That is a new one.', ...state(1, { album: { now: [2] }, packets: { now: [0] } }) }
      yield { say: 'The next two hold A and C. Both are there already, so these packets did not help.', ...state(3, { packets: { bad: [1, 2] } }) }
      yield { say: 'Then comes B, then C and A again, and at last D. This took 7 packets.', ...state(7, { album: { good: [0, 1, 2, 3] }, packets: { now: [3, 6], bad: [4, 5] } }) }
      yield { say: 'With luck 3 packets are enough, without it 20 may be too few. On average it is 7.3333. Return this number.', ...state(7, { album: { good: [0, 1, 2, 3] } }) }
    },
  },
  hidden: [
    { name: 'Only one picture exists', in: { kinds: 1, have: 0 }, breaks: 'The smallest collection. The first packet completes it.', catches: ['Uses the formula for large numbers'] },
    { name: 'The last picture of a thousand', in: { kinds: 1000, have: 999 }, breaks: 'Expecting one packet for one picture. Only one of 1,000 packets helps.', catches: ['Takes the sum from the wrong end', 'Buys one packet per missing picture', 'Adds up the chances'] },
    { name: 'Fifty from the beginning', in: { kinds: 50, have: 0 }, breaks: 'Waiting 50 packets for each picture. The first ones come nearly by themselves: it takes 225 packets and not 2,500.', catches: ['Waits for each picture on its own', 'Rounds each part up'] },
    { name: 'Nine tenths are there', in: { kinds: 200, have: 180 }, breaks: 'Expecting that only little is left to do. The last 20 pictures take 720 packets, all 180 before them take 456.', catches: ['Takes the sum from the wrong end', 'Forgets what is in the album'] },
    { name: 'A complete album', in: { kinds: 1000000, have: 1000000 }, breaks: 'A sum without parts, or the logarithm of 0. The answer is 0.', catches: ['Forgets what is in the album'] },
    { name: 'Most pictures, empty album', size: 1000000, make: (r, n) => ({ kinds: n, have: 0 }), want: ({ kinds }) => kinds * series(kinds), breaks: 'Following the chances from packet to packet. 14.4 million packets are needed on average, and each one changes a million chances.', catches: ['packet-by-packet', 'Waits for each picture on its own', 'Buys one packet per missing picture'] },
    { name: 'Most pictures, half of them there', size: 1000000, make: (r, n) => ({ kinds: n, have: n >> 1 }), want: ({ kinds, have }) => kinds * series(kinds - have), breaks: 'Taking half of the average. The second half takes 13.7 of the 14.4 million packets.', catches: ['packet-by-packet', 'Takes the sum from the wrong end', 'Forgets what is in the album'] },
  ],
  random: (r, n) => { const kinds = n || r.int(1, 6); return { kinds, have: r.int(0, kinds) } },
  worst: (n) => ({ kinds: n, have: 0 }),

  approaches: [
    {
      id: 'packet-by-packet',
      name: 'Follow the chances from packet to packet',
      time: 'O(m · p)', space: 'O(m)',
      growth: false,
      cost: 'm is the number of missing pictures and p the number of packets until nearly nobody is collecting. With 50 pictures p is about 1,600, with a million about 40 million.',
      idea: [
        'Think of very many collectors who all begin with the same album. After each packet, write down which share of them misses 3 pictures, 2, 1 or none.',
        'Who misses `m` pictures gets a new one with the chance `m / kinds` and moves on by one place. All others stay where they are.',
        'Only those who miss something buy another packet. So before each round add the share of all who are still collecting. Stop when this share is next to nothing.',
      ],
      right: 'The average is the number of all packets, divided by the number of collectors. Counted round by round, each round adds exactly the share that still buys. What is cut off at the end is so small that it does not show in the first six decimals.',
      use: 'When you want to know more than the average, for example the chance to be done after 10 packets. And to check a formula with small numbers.',
      views: { shares: { type: 'grid', label: 'share of collectors for each number missing' } },
      *steps({ kinds, have }) {
        const missing = kinds - have, chance = Array(missing + 2).fill(0)
        chance[missing] = 1
        let average = 0, open = missing ? 1 : 0, packet = 0
        const places = range(0, missing + 1).reverse()
        const shares = (tone = {}) => ({ top: places.map((m) => (m ? String(m) : 'done')), rows: [places.map((m) => four(m ? chance[m] : 1 - open))], tone })
        const busy = places.flatMap((m, i) => (m ? [[0, i]] : []))
        yield { at: 'start', say: missing ? `In the beginning all collectors miss ${many(missing, 'picture')}.` : 'Nothing is missing, so nobody has to buy a packet.', vars: { average }, shares: shares({ now: [[0, 0]] }) }
        while (open > 1e-12) {
          average += open
          const before = open
          open = 0
          for (let m = 1; m <= missing; m++) {
            chance[m] = chance[m] * (1 - m / kinds) + (chance[m + 1] * (m + 1)) / kinds
            open += chance[m]
          }
          packet++
          if (packet <= 5) yield { at: ['buy', 'move'], say: `Packet ${packet} is bought by ${before === 1 ? 'all' : `${four(before)} of them`}. Together that is ${four(average)} so far. Now ${four(1 - open) === '0' ? 'nobody is' : `${four(1 - open)} are`} done.`, vars: { average }, shares: shares({ now: busy }) }
          else if (packet === 20) yield { at: ['buy', 'move'], say: `It goes on like that. After 20 packets ${four(1 - open)} are done, and the sum is ${four(average)}.`, vars: { average }, shares: shares({ now: busy }) }
        }
        yield { at: 'end', say: missing ? `After ${many(packet, 'packet')} nearly nobody is left, and the sum does not change any more. Return about ${four(average)}.` : 'Return 0.', vars: { average }, shares: shares({ good: [[0, missing]] }) }
        return average
      },
      code: {
        python: `
def average_packets(kinds, have):
    missing = kinds - have
    chance = [0.0] * (missing + 2)
    chance[missing] = 1.0                      #@ start
    average, still = 0.0, 1.0 if missing else 0.0
    while still > 1e-12:
        average += still                       #@ buy
        still = 0.0
        for m in range(1, missing + 1):
            chance[m] = chance[m] * (1 - m / kinds) + chance[m + 1] * (m + 1) / kinds   #@ move
            still += chance[m]
    return average                             #@ end
`,
        js: `
function averagePackets(kinds, have) {
  const missing = kinds - have;
  const chance = Array(missing + 2).fill(0);
  chance[missing] = 1;                         //@ start
  let average = 0, still = missing > 0 ? 1 : 0;
  while (still > 1e-12) {
    average += still;                          //@ buy
    still = 0;
    for (let m = 1; m <= missing; m++) {
      chance[m] = chance[m] * (1 - m / kinds) + (chance[m + 1] * (m + 1)) / kinds;   //@ move
      still += chance[m];
    }
  }
  return average;                              //@ end
}
`,
        java: `
class Solution {
  static double averagePackets(int kinds, int have) {
    int missing = kinds - have;
    double[] chance = new double[missing + 2];
    chance[missing] = 1;                       //@ start
    double average = 0, still = missing > 0 ? 1 : 0;
    while (still > 1e-12) {
      average += still;                        //@ buy
      still = 0;
      for (int m = 1; m <= missing; m++) {
        chance[m] = chance[m] * (1 - (double) m / kinds) + chance[m + 1] * (m + 1) / kinds;   //@ move
        still += chance[m];
      }
    }
    return average;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

double averagePackets(int kinds, int have) {
  int missing = kinds - have;
  vector<double> chance(missing + 2, 0);
  chance[missing] = 1;                         //@ start
  double average = 0, still = missing > 0 ? 1 : 0;
  while (still > 1e-12) {
    average += still;                          //@ buy
    still = 0;
    for (int m = 1; m <= missing; m++) {
      chance[m] = chance[m] * (1 - (double) m / kinds) + chance[m + 1] * (m + 1) / kinds;   //@ move
      still += chance[m];
    }
  }
  return average;                              //@ end
}
`,
      },
    },
    {
      id: 'one-part-per-picture',
      name: 'Add up the waiting time for each new picture',
      time: 'O(n)', space: 'O(1)',
      cost: 'One division and one addition for each missing picture. Nothing but the sum is kept.',
      idea: [
        'Cut the time into parts. A part ends when a packet brings a new picture.',
        'While `m` pictures are missing, a packet helps with the chance `m / kinds`. If something works out 3 times in 4 tries, it takes 4/3 tries on average. So this part takes `kinds / m` packets.',
        'Add up the parts from all that are missing down to the last one.',
      ],
      right: 'Call the average of one part w. One packet is bought in any case, and with the chance 1 − m / kinds you stand where you stood before. So w = 1 + (1 − m / kinds) · w, and that gives w = kinds / m. The average of a sum is always the sum of the averages, so the parts may be added.',
      use: 'For every average of a longer course of events that can be cut into parts. Such a sum is much shorter than a list of all things that may happen.',
      views: { album: ALBUM, parts: { type: 'grid', label: 'packets on average while so many are missing' } },
      *steps({ kinds, have }) {
        const missing = kinds - have, top = range(1, missing + 1).reverse().map(String), done = []
        const parts = (tone = {}) => ({ top: top.length ? top : ['0'], rows: [top.length ? top.map((_, i) => (done[i] === undefined ? '' : four(done[i]))) : ['0']], tone })
        let total = 0
        yield { at: 'start', say: missing ? `${have} of ${kinds} pictures ${have === 1 ? 'is' : 'are'} there, ${missing} ${missing === 1 ? 'is' : 'are'} missing.` : 'All pictures are in the album already.', vars: { total }, album: album(kinds, have, { kept: range(0, have) }), parts: parts() }
        for (let m = missing; m > 0; m--) {
          done.push(kinds / m)
          total += kinds / m
          const i = missing - m, there = kinds - m
          yield { at: 'part', say: `${m} missing: ${m === kinds ? 'every packet helps' : `${m} of ${kinds} packets help${m === 1 ? 's' : ''}`}. That takes ${kinds} / ${m} = ${four(kinds / m)} on average, together ${four(total)}.`, vars: { total }, album: album(kinds, there, { kept: range(0, there), now: range(there, kinds) }), parts: parts({ now: [[0, i]] }) }
        }
        yield { at: 'end', say: missing ? `The album is full. Return about ${four(total)}.` : 'No packet is needed. Return 0.', vars: { total }, album: album(kinds, kinds, { good: range(0, kinds) }), parts: parts({ good: top.map((_, i) => [0, i]) }) }
        return total
      },
      code: {
        python: `
def average_packets(kinds, have):
    total = 0.0                                #@ start
    for missing in range(kinds - have, 0, -1):
        total += kinds / missing               #@ part
    return total                               #@ end
`,
        js: `
function averagePackets(kinds, have) {
  let total = 0;                               //@ start
  for (let missing = kinds - have; missing > 0; missing--) {
    total += kinds / missing;                  //@ part
  }
  return total;                                //@ end
}
`,
        java: `
class Solution {
  static double averagePackets(int kinds, int have) {
    double total = 0;                          //@ start
    for (int missing = kinds - have; missing > 0; missing--) {
      total += (double) kinds / missing;       //@ part
    }
    return total;                              //@ end
  }
}
`,
        cpp: `
double averagePackets(int kinds, int have) {
  double total = 0;                            //@ start
  for (int missing = kinds - have; missing > 0; missing--) {
    total += (double) kinds / missing;         //@ part
  }
  return total;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the sum from the wrong end',
      js: `
function averagePackets(kinds, have) {
  let total = 0;
  for (let k = have + 1; k <= kinds; k++) total += kinds / k;
  return total;
}
`,
    },
    {
      name: 'Waits for each picture on its own',
      js: `
function averagePackets(kinds, have) {
  return kinds * (kinds - have);
}
`,
    },
    {
      name: 'Buys one packet per missing picture',
      js: `
function averagePackets(kinds, have) {
  return kinds - have;
}
`,
    },
    {
      name: 'Adds up the chances',
      js: `
function averagePackets(kinds, have) {
  let total = 0;
  for (let m = 1; m <= kinds - have; m++) total += m / kinds;
  return total;
}
`,
    },
    {
      name: 'Forgets what is in the album',
      js: `
function averagePackets(kinds, have) {
  let total = 0;
  for (let m = 1; m <= kinds; m++) total += kinds / m;
  return total;
}
`,
    },
    {
      name: 'Rounds each part up',
      js: `
function averagePackets(kinds, have) {
  let total = 0;
  for (let m = 1; m <= kinds - have; m++) total += Math.ceil(kinds / m);
  return total;
}
`,
    },
    {
      name: 'Uses the formula for large numbers',
      js: `
function averagePackets(kinds, have) {
  return have === kinds ? 0 : kinds * (Math.log(kinds - have) + 0.5772156649);
}
`,
    },
  ],
  mistakes: [
    { title: 'Chance and waiting time mixed up', text: 'A packet that helps with a chance of 1/4 is not a quarter of a packet, it is 4 packets. Turn the chance upside down before you add.', wrong: 'Adds up the chances', shows: { kinds: 4, have: 3 } },
    { title: 'Dividing by what is there', text: 'The chance depends on how many pictures are missing, not on how many you have. With an empty album both sums are the same, so the mistake stays hidden.', wrong: 'Takes the sum from the wrong end', shows: { kinds: 3, have: 2 } },
    { title: 'Waiting for one picture after the other', text: 'A certain picture takes `kinds` packets on average. But while you wait for it, others come along. So the times for single pictures overlap and may not be added.', wrong: 'Waits for each picture on its own', shows: { kinds: 3, have: 0 } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ `kinds / missing` with two ints gives a whole number: 4 / 3 is 1. Turn one of them into a decimal first.' },
  ],
  questions: [
    { q: 'Is there a formula without a loop?', a: 'Nearly. 1 + 1/2 + 1/3 + … + 1/m is about ln m + 0.5772 + 1/(2m). For large m this is very exact, for small m add the parts up.' },
    { q: 'How many packets do I need to be nearly sure?', a: 'More than the average, because unlucky collections are long. After n · (ln n + 3) packets for n pictures, about 95 of 100 collectors are done. With 50 pictures that makes about 346 packets, compared with 225 on average.' },
    { q: 'What if some pictures are rarer than others?', a: 'Then it matters which ones are missing, not only how many. With few pictures, keep one average for each set of missing ones. The rarest picture alone already gives a lower limit: 1 divided by its chance.' },
    { q: 'Why may the averages be added, although the parts are so different?', a: 'Every collector has a time for each part, and the whole time is their sum. Adding first and dividing by the number of collectors later, or the other way round, gives the same.' },
  ],
  related: ['chance-that-all-are-different', 'steps-of-a-walk-without-a-plan', 'chance-to-stop-within-a-range', 'chances-of-the-sum-of-two-dice'],
}
