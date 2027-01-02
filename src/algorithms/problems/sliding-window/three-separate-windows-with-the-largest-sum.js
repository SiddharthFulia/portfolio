const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const windowSums = (light, k) => range(0, light.length - k + 1).map((i) => sumOf(light.slice(i, i + k)))
const covers = (starts, k) => starts.flatMap((s) => range(s, s + k))
const minutesOf = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
const choicesOf = (n) => `${n} ${n === 1 ? 'choice' : 'choices'}`
// The three pictures as spans of the row
const pictures = (starts, k) => Object.fromEntries(starts.map((s, i) => [['first', 'second', 'third'][i], [s, s + k - 1]]))

export default {
  rank: 4028,
  title: 'Three separate windows with the largest sum',
  also: ['maximum sum of 3 non-overlapping subarrays', 'three non-overlapping subarrays of size k', 'best three blocks of length k', 'lexicographically smallest starts'],
  level: 'hard',
  sections: ['dp-sequences', 'arrays'],
  parts: { 'sliding-window': 'window-with-a-table', 'dp-sequences': 'house-robber', arrays: 'best-subarray' },
  tags: ['sliding window', 'dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'Place three stretches of k neighbours without overlap so that they hold as much as possible, the earliest of the best.',

  task: [
    'Clouds drift over an observatory. The forecast `light` says for each minute of the night how much light of a faint star gets through to the telescope.',
    'The camera takes exactly three pictures, and each one collects the light of `k` minutes in a row. Two pictures never run at the same time, but one may begin in the minute right after another has ended.',
    'Return the minutes in which the three pictures begin, in rising order and counted from 0, so that they collect as much light as possible together. If several choices are equally good, take the one whose first picture begins earliest. If that leaves several, take the earliest second picture, then the earliest third one. The night is long enough for three pictures.',
  ],
  call: {
    name: 'threePictures',
    takes: {
      light: { type: 'int[]', label: 'Light in each minute', min: 0, max: 1000000000, least: 3, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Minutes for one picture k', min: 1, max: 66666, most: 3 },
    },
    gives: 'int[]',
    valid: ({ light, k }) => (3 * k > light.length ? `Minutes for one picture k: three pictures have to fit into ${minutesOf(light.length)}, so k can be ${Math.floor(light.length / 3)} at most.` : undefined),
  },
  examples: [
    { in: { light: [2, 5, 6, 5, 1, 0, 3, 4, 1], k: 2 }, out: [0, 2, 6], why: 'The pictures collect 2 + 5, 6 + 5 and 3 + 4, together 25. Whoever begins with 5 + 6 cuts through two good pictures and ends with 24.' },
    { in: { light: [4, 1, 4, 4, 0, 4], k: 1 }, out: [0, 2, 3], why: 'Four minutes have a 4, and any three of them make 12. The earliest three are taken.' },
    { in: { light: [2, 0, 7, 1, 1, 5, 0, 0, 4], k: 3 }, out: [0, 3, 6], why: 'Nine minutes are just enough for three pictures of three. They follow each other without a break.' },
  ],
  limits: [
    { is: '3 to 200,000 minutes', so: 'With k = 1 there are more than 1,000,000,000,000,000 ways to place three pictures. Not even all pairs can be tried.' },
    { is: 'k from 1 to a third of the minutes', so: 'So at least one choice always exists.', met: ({ light, k }) => k === Math.floor(light.length / 3) && light.length === 200000 },
    { is: 'Light from 0 to 1,000,000,000', so: 'The three together can reach 200 trillion. Sums need 64 bits in Java and C++.' },
  ],
  hints: [
    'Begin with something smaller. Would you find the best choice of two pictures, if somebody told you where the second one begins?',
    'Of three pictures the one in the middle is special: once it is fixed, the two others have nothing to do with each other any more.',
    'So for every place you need the best picture that has ended by then, and the best one that begins from there on. Each is one walk over the night. What has to happen in each walk when two pictures are equal?',
  ],
  asks: {
    views: { light: { type: 'row', label: 'light in each minute' } },
    *steps({ light }) {
      const draw = (say, tone = {}, starts = []) => ({ say, light: { cells: light, tone, span: pictures(starts, 2) } })
      yield draw('Nine minutes of a night. Each of the three pictures needs two minutes in a row.')
      yield draw('5 + 6 and 6 + 5 share a minute. The camera cannot take both.', { bad: [1, 2, 3] })
      yield draw('5 + 6 is as much as one picture can get. Around it 5 + 1 and 3 + 4 are left: 24 in all.', { pair: covers([1, 3, 6], 2) }, [1, 3, 6])
      yield draw('2 + 5, 6 + 5 and 3 + 4 make 25. The second one begins right after the first, which is fine.', { good: covers([0, 2, 6], 2) }, [0, 2, 6])
      yield draw('Nothing gives more. They begin in the minutes 0, 2 and 6, counted from 0. That is the answer.', { good: covers([0, 2, 6], 2) }, [0, 2, 6])
    },
  },
  hidden: [
    { name: 'Three minutes, three pictures', in: { light: [5, 0, 2], k: 1 }, breaks: 'Leaving a free minute between two pictures. Here they have to follow each other at once.', catches: ['Wants a break between two pictures'] },
    { name: 'The best one in the middle', in: { light: [3, 5, 5, 3, 0, 0, 0], k: 2 }, breaks: 'Taking 5 + 5 because it is the best single picture. Only 3 + 0 is left beside it, while 3 + 5 and 5 + 3 make 16.', catches: ['Takes the best picture first'] },
    { name: 'Just room for three', in: { light: [2, 5, 1, 4, 2, 4], k: 2 }, breaks: 'Taking 2 + 5 and 4 + 2, the two best. After that no two minutes in a row are free for the third picture.', catches: ['Takes the best picture first', 'Wants a break between two pictures'] },
    { name: 'Dark all night', in: { light: [0, 0, 0, 0, 0, 0, 0, 0], k: 2 }, breaks: 'Mixing up the rule for equal sums. All choices are worth 0, and the earliest is 0, 2, 4.', catches: ['Takes the later one on the right', 'Keeps the last of equal choices'] },
    { name: 'Two equal ones at the end', in: { light: [6, 9, 0, 3, 0, 3], k: 1 }, breaks: 'Walking from the right and keeping the first one found. That is the later one of two equal pictures.', catches: ['Takes the later one on the right'] },
    { name: 'Two equal ones at the start', in: { light: [3, 0, 3, 9, 0, 6], k: 1 }, breaks: 'Letting an equal picture replace the earlier one in front of the middle.', catches: ['Takes the later one on the left'] },
    { name: 'The first picture comes twice', in: { light: [4, 1, 4, 6, 2, 0, 5, 1], k: 1 }, breaks: 'Moving on to the second 4 although it is no better. The total is the same, but the first picture would begin later.', catches: ['Takes the later one on the left'] },
    { name: 'Everything at the end', in: { light: [1, 0, 0, 0, 7, 8, 9], k: 1 }, breaks: 'Giving each third of the night one picture. The three best ones all lie in the last part.', catches: ['One picture in each third'] },
    { name: 'One bright minute', in: { light: [1, 1, 1, 9, 1, 1, 2, 1], k: 2 }, breaks: 'Taking the two pictures that both hold the 9. They run at the same time.', catches: ['Takes the three best, even if they overlap'] },
    { name: 'More than 32 bits', in: { light: [0, 1000000000, 1000000000, 1000000000, 1, 0, 0, 0, 1], k: 2 }, breaks: 'Adding in 32 bits. Two pictures alone collect 3,000,000,000, which turns into a number below 0.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, pictures of three', size: 200000, make: (r, n) => ({ light: r.ints(n, 0, 2), k: Math.min(3, Math.floor(n / 3)) }), breaks: 'Small slips with equal sums. Thousands of pictures collect 6, and only the earliest three of them are right.', catches: ['each-choice', 'Keeps the last of equal choices', 'Takes the later one on the right'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every pair of pictures and looking for the third one each time.', catches: ['each-choice', 'Adds up in 32 bits'] },
    { name: 'Largest size, the same all night', size: 200000, make: (r, n) => ({ light: Array(n).fill(1000000000), k: Math.max(1, n >> 4) }), want: ({ k }) => [0, k, 2 * k], breaks: 'Equal sums at every single place. The earliest choice is the right one, and its sum is far beyond 32 bits.', catches: ['each-choice', 'Keeps the last of equal choices'] },
    { name: 'Largest size, brighter and brighter', size: 200000, make: (r, n) => ({ light: range(0, n).map((i) => i * 5000), k: n >> 3 }), want: ({ light: { length: n }, k }) => [n - 3 * k, n - 2 * k, n - k], breaks: 'Searching for the best place again whenever it changes. Here it changes with every minute.', catches: ['each-choice', 'One picture in each third'] },
    { name: 'Largest size, hardly any room', size: 200000, make: (r, n) => ({ light: r.ints(n, 0, 1000000000), k: Math.floor(n / 3) }), breaks: 'Starting the middle picture where no room is left on one side. Only two minutes stay free here.', catches: ['One picture in each third'] },
  ],
  random: (r, n = r.int(3, 10)) => {
    const size = Math.max(3, n)
    return size > 12 ? { light: r.ints(size, 0, 1000000000), k: size >> 3 } : { light: r.ints(size, 0, r.pick([2, 5, 9])), k: r.int(1, Math.floor(size / 3)) }
  },
  worst: (n) => ({ light: Array.from({ length: Math.max(3, n) }, (_, i) => (i * 7919) % 1000003), k: Math.max(1, n >> 5) }),

  approaches: [
    {
      id: 'each-choice',
      name: 'Try every choice of three',
      time: 'O(n³)', space: 'O(n)',
      cost: 'The sums of all windows take n steps with a moving sum. After that three loops run inside each other. 1,000 minutes with k = 1 already make 166 million choices.',
      idea: [
        'Work out once how much light a picture collects, for every minute in which it could begin. Then choose a first picture, a second one at least `k` minutes later and a third one at least `k` minutes after that.',
        'Keep the best total. Only a larger one may replace it, and that settles the rule for equal choices at the same time.',
      ],
      right: 'Every allowed choice comes up once. The loops go through them in the order of the first beginning, then the second, then the third. So among equally good choices the one the task wants comes first, and no later one can push it out.',
      use: 'For a few hundred minutes, and to check the quick ways, above all their rule for equal sums.',
      views: { light: { type: 'row', label: 'light in each minute' }, sums: { type: 'row', label: 'light of a picture that begins there' } },
      *steps({ light, k }) {
        const n = light.length, sums = windowSums(light, k), last = n - k
        let best = -1, answer = null, tried = 0
        yield { at: 'sums', say: `A picture takes ${minutesOf(k)}. For each beginning, note what it collects.`, vars: { k }, light: { cells: light }, sums: { cells: sums } }
        for (let first = 0; first <= last - 2 * k; first++) {
          for (let second = first + k; second <= last - k; second++) {
            let third = -1, better = false
            for (let t = second + k; t <= last; t++) {
              tried++
              if (third < 0 || sums[t] > sums[third]) third = t
              if (sums[first] + sums[second] + sums[t] > best) { best = sums[first] + sums[second] + sums[t]; answer = [first, second, t]; better = true }
            }
            const total = sums[first] + sums[second] + sums[third]
            yield { at: ['try', ...(better ? ['better'] : [])], say: `Begin at ${first} and ${second}. The best third one is at ${third}: ${sums[first]} + ${sums[second]} + ${sums[third]} = ${total}${better ? ', the best so far.' : total === best ? ', only as good as before.' : '.'}`, vars: { k, best }, light: { cells: light, span: pictures([first, second, third], k), tone: { [better ? 'good' : 'pair']: covers([first, second, third], k) } }, sums: { cells: sums, tone: { [better ? 'good' : 'pair']: [first, second, third] } } }
          }
        }
        yield { at: 'end', say: `${choicesOf(tried)} tried. The pictures begin at ${answer.join(', ')}.`, vars: { k, best }, light: { cells: light, span: pictures(answer, k), tone: { good: covers(answer, k) } }, sums: { cells: sums, tone: { good: answer } } }
        return answer
      },
      code: {
        python: `
def three_pictures(light, k):
    last = len(light) - k                        #@ sums
    sums = [sum(light[:k])]                      #@ sums
    for i in range(last):                        #@ sums
        sums.append(sums[i] + light[i + k] - light[i])  #@ sums
    best, answer = -1, []                        #@ sums
    for first in range(last - 2 * k + 1):
        for second in range(first + k, last - k + 1):
            for third in range(second + k, last + 1):        #@ try
                total = sums[first] + sums[second] + sums[third]  #@ try
                if total > best:                 #@ try
                    best = total                 #@ better
                    answer = [first, second, third]  #@ better
    return answer                                #@ end
`,
        js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];         //@ sums
  for (let i = 0; i < k; i++) sums[0] += light[i];   //@ sums
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);  //@ sums
  let best = -1, answer = [];                        //@ sums
  for (let first = 0; first <= last - 2 * k; first++) {
    for (let second = first + k; second <= last - k; second++) {
      for (let third = second + k; third <= last; third++) {  //@ try
        const total = sums[first] + sums[second] + sums[third];  //@ try
        if (total > best) {                          //@ try
          best = total;                              //@ better
          answer = [first, second, third];           //@ better
        }
      }
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] threePictures(int[] light, int k) {
    int last = light.length - k;                     //@ sums
    long[] sums = new long[last + 1];                //@ sums
    for (int i = 0; i < k; i++) sums[0] += light[i]; //@ sums
    for (int i = 0; i < last; i++) sums[i + 1] = sums[i] + light[i + k] - light[i];  //@ sums
    long best = -1;                                  //@ sums
    int[] answer = new int[3];                       //@ sums
    for (int first = 0; first <= last - 2 * k; first++) {
      for (int second = first + k; second <= last - k; second++) {
        for (int third = second + k; third <= last; third++) {  //@ try
          long total = sums[first] + sums[second] + sums[third];  //@ try
          if (total > best) {                        //@ try
            best = total;                            //@ better
            answer = new int[] {first, second, third};  //@ better
          }
        }
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> threePictures(const vector<int>& light, int k) {
  int last = (int)light.size() - k;                  //@ sums
  vector<long long> sums(last + 1, 0);               //@ sums
  for (int i = 0; i < k; i++) sums[0] += light[i];   //@ sums
  for (int i = 0; i < last; i++) sums[i + 1] = sums[i] + light[i + k] - light[i];  //@ sums
  long long best = -1;                               //@ sums
  vector<int> answer;                                //@ sums
  for (int first = 0; first <= last - 2 * k; first++) {
    for (int second = first + k; second <= last - k; second++) {
      for (int third = second + k; third <= last; third++) {  //@ try
        long long total = sums[first] + sums[second] + sums[third];  //@ try
        if (total > best) {                          //@ try
          best = total;                              //@ better
          answer = {first, second, third};           //@ better
        }
      }
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'fix-the-middle',
      name: 'Fix the middle picture',
      time: 'O(n)', space: 'O(n)',
      cost: 'Four walks of at most n steps each: the sums, the best on the left, the best on the right, and one over all middle pictures. Three lists of n numbers are kept.',
      idea: [
        'Say the middle picture begins at `mid`. Then the first one has to begin at `mid − k` or earlier, the third one at `mid + k` or later. The two do not disturb each other, so each of them is free to be the best on its side.',
        'Prepare that. Walk from the left and note for every place the best beginning so far. Walk from the right and do the same. Then every middle picture needs two looks into these lists.',
        'For equal sums the two walks need different rules. From the left an equal one comes **later**, so the old one stays. From the right an equal one is **earlier**, so it takes over.',
      ],
      right: [
        'In the best choice some picture is the middle one. The best picture on each side of it is at least as good as the one in that choice, so the total found for this middle reaches the best.',
        'With equal totals the earlier middle stays. A later middle has more room on its left. It gets the same first picture there or one that collects more, and one that collects more begins later than the old first one. So the kept choice comes first in the order of the task.',
      ],
      use: 'When two sides of a fixed thing do not depend on each other. Also the way to go if you need the best total for every middle picture.',
      views: { light: { type: 'row', label: 'light in each minute' }, table: { type: 'grid', look: 'table', label: 'for a beginning at 0, 1, 2 …' } },
      *steps({ light, k }) {
        const n = light.length, sums = windowSums(light, k), last = n - k, left = [0], right = Array(last + 1).fill(last)
        for (let i = 1; i <= last; i++) left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1]
        for (let i = last - 1; i >= 0; i--) right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1]
        const table = (rows, tone = {}) => ({ rows: [sums, rows > 1 ? left : sums.map(() => ''), rows > 2 ? right : sums.map(() => '')], top: range(0, last + 1), left: ['light', 'left', 'right'], tone })
        let best = -1, answer = null
        yield { at: 'sums', say: `The first line of the table: what a picture of ${minutesOf(k)} collects, for each beginning.`, vars: { k }, light: { cells: light }, table: table(1) }
        const tied = range(1, last + 1).find((i) => sums[i] === sums[left[i - 1]])
        yield { at: 'left', say: `From the left: where does the best picture so far begin?${tied === undefined ? '' : ` The one at ${tied} also has ${sums[tied]}, but the earlier one stays.`}`, vars: { k }, light: { cells: light }, table: table(2, { now: left.map((_, c) => [1, c]) }) }
        const later = range(0, last).reverse().find((i) => sums[i] === sums[right[i + 1]])
        yield { at: 'right', say: `From the right: the best one from here on.${later === undefined ? '' : ` The one at ${later} is as good as the one at ${right[later + 1]} and earlier, so it takes over.`}`, vars: { k }, light: { cells: light }, table: table(3, { now: right.map((_, c) => [2, c]) }) }
        for (let mid = k; mid <= last - k; mid++) {
          const a = left[mid - k], c = right[mid + k], total = sums[a] + sums[mid] + sums[c], better = total > best
          if (better) { best = total; answer = [a, mid, c] }
          yield { at: ['mid', ...(better ? ['better'] : [])], say: `Middle at ${mid}: on the left ${a} is best, on the right ${c}. ${sums[a]} + ${sums[mid]} + ${sums[c]} = ${total}${better ? '.' : total === best ? ', no more than before.' : ', too little.'}`, vars: { k, mid, best }, light: { cells: light, span: pictures([a, mid, c], k), tone: { [better ? 'good' : 'pair']: covers([a, mid, c], k) } }, table: table(3, { now: [[0, mid]], pair: [[1, mid - k], [2, mid + k]] }) }
        }
        yield { at: 'end', say: `Every middle had its turn. ${best} is the most, with beginnings at ${answer.join(', ')}.`, vars: { k, best }, light: { cells: light, span: pictures(answer, k), tone: { good: covers(answer, k) } }, table: table(3) }
        return answer
      },
      code: {
        python: `
def three_pictures(light, k):
    last = len(light) - k                        #@ sums
    sums = [sum(light[:k])]                      #@ sums
    for i in range(last):                        #@ sums
        sums.append(sums[i] + light[i + k] - light[i])  #@ sums
    left, right = [0] * (last + 1), [last] * (last + 1)
    for i in range(1, last + 1):                 #@ left
        left[i] = i if sums[i] > sums[left[i - 1]] else left[i - 1]  #@ left
    for i in range(last - 1, -1, -1):            #@ right
        right[i] = i if sums[i] >= sums[right[i + 1]] else right[i + 1]  #@ right
    best, answer = -1, []
    for mid in range(k, last - k + 1):
        first, third = left[mid - k], right[mid + k]  #@ mid
        total = sums[first] + sums[mid] + sums[third]  #@ mid
        if total > best:                         #@ mid
            best = total                         #@ better
            answer = [first, mid, third]         #@ better
    return answer                                #@ end
`,
        js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];         //@ sums
  for (let i = 0; i < k; i++) sums[0] += light[i];   //@ sums
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);  //@ sums
  const left = new Array(last + 1).fill(0), right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) {                  //@ left
    left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];  //@ left
  }
  for (let i = last - 1; i >= 0; i--) {              //@ right
    right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];  //@ right
  }
  let best = -1, answer = [];
  for (let mid = k; mid <= last - k; mid++) {
    const first = left[mid - k], third = right[mid + k];  //@ mid
    const total = sums[first] + sums[mid] + sums[third];  //@ mid
    if (total > best) {                              //@ mid
      best = total;                                  //@ better
      answer = [first, mid, third];                  //@ better
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] threePictures(int[] light, int k) {
    int last = light.length - k;                     //@ sums
    long[] sums = new long[last + 1];                //@ sums
    for (int i = 0; i < k; i++) sums[0] += light[i]; //@ sums
    for (int i = 0; i < last; i++) sums[i + 1] = sums[i] + light[i + k] - light[i];  //@ sums
    int[] left = new int[last + 1], right = new int[last + 1];
    for (int i = 1; i <= last; i++) {                //@ left
      left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];  //@ left
    }
    right[last] = last;                              //@ right
    for (int i = last - 1; i >= 0; i--) {            //@ right
      right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];  //@ right
    }
    long best = -1;
    int[] answer = new int[3];
    for (int mid = k; mid <= last - k; mid++) {
      int first = left[mid - k], third = right[mid + k];  //@ mid
      long total = sums[first] + sums[mid] + sums[third];  //@ mid
      if (total > best) {                            //@ mid
        best = total;                                //@ better
        answer = new int[] {first, mid, third};      //@ better
      }
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> threePictures(const vector<int>& light, int k) {
  int last = (int)light.size() - k;                  //@ sums
  vector<long long> sums(last + 1, 0);               //@ sums
  for (int i = 0; i < k; i++) sums[0] += light[i];   //@ sums
  for (int i = 0; i < last; i++) sums[i + 1] = sums[i] + light[i + k] - light[i];  //@ sums
  vector<int> left(last + 1, 0), right(last + 1, last);
  for (int i = 1; i <= last; i++) {                  //@ left
    left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];  //@ left
  }
  for (int i = last - 1; i >= 0; i--) {              //@ right
    right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];  //@ right
  }
  long long best = -1;
  vector<int> answer;
  for (int mid = k; mid <= last - k; mid++) {
    int first = left[mid - k], third = right[mid + k];  //@ mid
    long long total = sums[first] + sums[mid] + sums[third];  //@ mid
    if (total > best) {                              //@ mid
      best = total;                                  //@ better
      answer = {first, mid, third};                  //@ better
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'three-in-a-row',
      name: 'Three windows that move together',
      time: 'O(n)', space: 'O(1)',
      cost: 'The three windows take at most n steps together, and each step changes three sums and compares three times. Six beginnings and three sums are all that is kept.',
      idea: [
        'Put three windows side by side at the start of the night and move them on together, minute by minute. While they move, keep three records: the best single picture, the best pair and the best three.',
        'The first window can improve the single. The best single and the second window make a new pair. The best pair and the third window make a new three. Try them in this order, each time with the record that was just brought up to date.',
      ],
      right: [
        'When the second window begins at some minute, the first one stands right in front of it. So the best single picture up to now is the best of all that have ended before the second begins. The same holds for the pairs and the third window.',
        'A record changes only for a larger sum. A new pair with the same sum has the same first picture as the old one and a later second one, or its first picture collects more and began only after the old one. Both come later in the order of the task, so the old pair rightly stays. For the threes it is the same.',
      ],
      use: 'The shortest way, and it reaches further: m pictures need m windows and m records.',
      views: { light: { type: 'row', label: 'light in each minute' }, records: { type: 'grid', look: 'table', label: 'best so far: beginnings and light' } },
      *steps({ light, k }) {
        const n = light.length, sums = windowSums(light, k)
        let one = null, two = null, three = null, single = -1, pair = -1, all = -1
        const records = (tone = {}) => ({ rows: [[one ?? '', '', '', one === null ? '' : single], [...(two ?? ['', '']), '', two ? pair : ''], [...(three ?? ['', '', '']), three ? all : '']], top: ['1st', '2nd', '3rd', 'light'], left: ['one', 'two', 'three'], tone })
        for (let start = 0; start + 3 * k <= n; start++) {
          const a = sums[start], b = sums[start + k], c = sums[start + 2 * k], won = []
          if (a > single) { single = a; one = start; won.push(0) }
          if (single + b > pair) { pair = single + b; two = [one, start + k]; won.push(1) }
          if (pair + c > all) { all = pair + c; three = [...two, start + 2 * k]; won.push(2) }
          const lines = [[0], [0, 1], [0, 1, 2]], tone = { good: won.flatMap((r) => [...lines[r].map((col) => [r, col]), [r, 3]]) }
          const said = [won.includes(0) ? (start ? `${a} is the best single` : '') : '', won.includes(1) && start ? `${single} + ${b} makes a better pair` : '', won.includes(2) && start ? `${pair} + ${c} the best three` : ''].filter(Boolean)
          yield { at: start ? ['move', ...(won.includes(0) ? ['one'] : []), ...(won.includes(1) ? ['two'] : []), ...(won.includes(2) ? ['three'] : [])] : 'begin', say: start ? `The windows hold ${a}, ${b} and ${c}. ${said.length ? `${said.join(', ')}.` : 'No record falls.'}` : `Side by side the windows hold ${a}, ${b} and ${c}. Those are the first records: ${a}, ${a + b} and ${a + b + c}.`, vars: { k, start }, light: { cells: light, span: pictures([start, start + k, start + 2 * k], k), tone: { now: covers([start, start + k, start + 2 * k], k) } }, records: records(tone) }
        }
        yield { at: 'end', say: `The third window has reached the end. The best three begin at ${three.join(', ')}.`, vars: { k }, light: { cells: light, span: pictures(three, k), tone: { good: covers(three, k) } }, records: records({ good: [[2, 0], [2, 1], [2, 2], [2, 3]] }) }
        return three
      },
      code: {
        python: `
def three_pictures(light, k):
    a, b, c = sum(light[:k]), sum(light[k:2 * k]), sum(light[2 * k:3 * k])  #@ begin
    one, two, three = 0, [0, k], [0, k, 2 * k]   #@ begin
    single, pair, best = a, a + b, a + b + c     #@ begin
    for start in range(1, len(light) - 3 * k + 1):
        a += light[start + k - 1] - light[start - 1]              #@ move
        b += light[start + 2 * k - 1] - light[start + k - 1]      #@ move
        c += light[start + 3 * k - 1] - light[start + 2 * k - 1]  #@ move
        if a > single:
            single, one = a, start               #@ one
        if single + b > pair:
            pair, two = single + b, [one, start + k]        #@ two
        if pair + c > best:
            best, three = pair + c, two + [start + 2 * k]   #@ three
    return three                                 #@ end
`,
        js: `
function threePictures(light, k) {
  let a = 0, b = 0, c = 0;                           //@ begin
  for (let i = 0; i < k; i++) {                      //@ begin
    a += light[i];                                   //@ begin
    b += light[i + k];                               //@ begin
    c += light[i + 2 * k];                           //@ begin
  }
  let one = 0, two = [0, k], three = [0, k, 2 * k];  //@ begin
  let single = a, pair = a + b, best = a + b + c;    //@ begin
  for (let start = 1; start + 3 * k <= light.length; start++) {
    a += light[start + k - 1] - light[start - 1];              //@ move
    b += light[start + 2 * k - 1] - light[start + k - 1];      //@ move
    c += light[start + 3 * k - 1] - light[start + 2 * k - 1];  //@ move
    if (a > single) {
      single = a;                                    //@ one
      one = start;                                   //@ one
    }
    if (single + b > pair) {
      pair = single + b;                             //@ two
      two = [one, start + k];                        //@ two
    }
    if (pair + c > best) {
      best = pair + c;                               //@ three
      three = [two[0], two[1], start + 2 * k];       //@ three
    }
  }
  return three;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] threePictures(int[] light, int k) {
    long a = 0, b = 0, c = 0;                        //@ begin
    for (int i = 0; i < k; i++) {                    //@ begin
      a += light[i];                                 //@ begin
      b += light[i + k];                             //@ begin
      c += light[i + 2 * k];                         //@ begin
    }
    int one = 0;                                     //@ begin
    int[] two = {0, k}, three = {0, k, 2 * k};       //@ begin
    long single = a, pair = a + b, best = a + b + c; //@ begin
    for (int start = 1; start + 3 * k <= light.length; start++) {
      a += light[start + k - 1] - light[start - 1];              //@ move
      b += light[start + 2 * k - 1] - light[start + k - 1];      //@ move
      c += light[start + 3 * k - 1] - light[start + 2 * k - 1];  //@ move
      if (a > single) {
        single = a;                                  //@ one
        one = start;                                 //@ one
      }
      if (single + b > pair) {
        pair = single + b;                           //@ two
        two = new int[] {one, start + k};            //@ two
      }
      if (pair + c > best) {
        best = pair + c;                             //@ three
        three = new int[] {two[0], two[1], start + 2 * k};  //@ three
      }
    }
    return three;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> threePictures(const vector<int>& light, int k) {
  long long a = 0, b = 0, c = 0;                     //@ begin
  for (int i = 0; i < k; i++) {                      //@ begin
    a += light[i];                                   //@ begin
    b += light[i + k];                               //@ begin
    c += light[i + 2 * k];                           //@ begin
  }
  int one = 0, n = light.size();                     //@ begin
  vector<int> two = {0, k}, three = {0, k, 2 * k};   //@ begin
  long long single = a, pair = a + b, best = a + b + c;  //@ begin
  for (int start = 1; start + 3 * k <= n; start++) {
    a += light[start + k - 1] - light[start - 1];              //@ move
    b += light[start + 2 * k - 1] - light[start + k - 1];      //@ move
    c += light[start + 3 * k - 1] - light[start + 2 * k - 1];  //@ move
    if (a > single) {
      single = a;                                    //@ one
      one = start;                                   //@ one
    }
    if (single + b > pair) {
      pair = single + b;                             //@ two
      two = {one, start + k};                        //@ two
    }
    if (pair + c > best) {
      best = pair + c;                               //@ three
      three = {two[0], two[1], start + 2 * k};       //@ three
    }
  }
  return three;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the best picture first',
      js: `
function threePictures(light, k) {
  const n = light.length, starts = [];
  for (let round = 0; round < 3; round++) {
    let best = -1, place = -1, sum = 0;
    for (let i = 0; i < n; i++) {
      sum += light[i];
      if (i >= k) sum -= light[i - k];
      const s = i - k + 1;
      if (s < 0 || starts.some((t) => Math.abs(s - t) < k)) continue;
      if (sum > best) {
        best = sum;
        place = s;
      }
    }
    if (place >= 0) starts.push(place);
  }
  return starts.sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Takes the three best, even if they overlap',
      js: `
function threePictures(light, k) {
  const sums = [];
  for (let s = 0; s + k <= light.length; s++) {
    let sum = 0;
    for (let i = s; i < s + k; i++) sum += light[i];
    sums.push([sum, s]);
  }
  sums.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return sums.slice(0, 3).map((entry) => entry[1]).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Takes the later one on the left',
      js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];
  for (let i = 0; i < k; i++) sums[0] += light[i];
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);
  const left = [0], right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) left[i] = sums[i] >= sums[left[i - 1]] ? i : left[i - 1];
  for (let i = last - 1; i >= 0; i--) right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];
  let best = -1, answer = [];
  for (let mid = k; mid <= last - k; mid++) {
    const total = sums[left[mid - k]] + sums[mid] + sums[right[mid + k]];
    if (total > best) {
      best = total;
      answer = [left[mid - k], mid, right[mid + k]];
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Takes the later one on the right',
      js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];
  for (let i = 0; i < k; i++) sums[0] += light[i];
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);
  const left = [0], right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];
  for (let i = last - 1; i >= 0; i--) right[i] = sums[i] > sums[right[i + 1]] ? i : right[i + 1];
  let best = -1, answer = [];
  for (let mid = k; mid <= last - k; mid++) {
    const total = sums[left[mid - k]] + sums[mid] + sums[right[mid + k]];
    if (total > best) {
      best = total;
      answer = [left[mid - k], mid, right[mid + k]];
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Keeps the last of equal choices',
      js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];
  for (let i = 0; i < k; i++) sums[0] += light[i];
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);
  const left = [0], right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];
  for (let i = last - 1; i >= 0; i--) right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];
  let best = -1, answer = [];
  for (let mid = k; mid <= last - k; mid++) {
    const total = sums[left[mid - k]] + sums[mid] + sums[right[mid + k]];
    if (total >= best) {
      best = total;
      answer = [left[mid - k], mid, right[mid + k]];
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Wants a break between two pictures',
      js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];
  for (let i = 0; i < k; i++) sums[0] += light[i];
  for (let i = 0; i < last; i++) sums.push(sums[i] + light[i + k] - light[i]);
  const left = [0], right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];
  for (let i = last - 1; i >= 0; i--) right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];
  let best = -1, answer = [];
  for (let mid = k + 1; mid < last - k; mid++) {
    const first = left[mid - k - 1], third = right[mid + k + 1];
    if (sums[first] + sums[mid] + sums[third] > best) {
      best = sums[first] + sums[mid] + sums[third];
      answer = [first, mid, third];
    }
  }
  return answer;
}
`,
    },
    {
      name: 'One picture in each third',
      js: `
function threePictures(light, k) {
  const third = Math.floor(light.length / 3), answer = [];
  for (let part = 0; part < 3; part++) {
    const from = part * third, to = part === 2 ? light.length : from + third;
    let best = -1, place = from, sum = 0;
    for (let i = from; i < to; i++) {
      sum += light[i];
      if (i >= from + k) sum -= light[i - k];
      if (i >= from + k - 1 && sum > best) {
        best = sum;
        place = i - k + 1;
      }
    }
    answer.push(place);
  }
  return answer;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function threePictures(light, k) {
  const last = light.length - k, sums = [0];
  for (let i = 0; i < k; i++) sums[0] = (sums[0] + light[i]) | 0;
  for (let i = 0; i < last; i++) sums.push((sums[i] + light[i + k] - light[i]) | 0);
  const left = [0], right = new Array(last + 1).fill(last);
  for (let i = 1; i <= last; i++) left[i] = sums[i] > sums[left[i - 1]] ? i : left[i - 1];
  for (let i = last - 1; i >= 0; i--) right[i] = sums[i] >= sums[right[i + 1]] ? i : right[i + 1];
  let best = -1, answer = [0, k, 2 * k];
  for (let mid = k; mid <= last - k; mid++) {
    const total = (sums[left[mid - k]] + sums[mid] + sums[right[mid + k]]) | 0;
    if (total > best) {
      best = total;
      answer = [left[mid - k], mid, right[mid + k]];
    }
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the best single picture', text: 'The best picture can lie right between two good ones and spoil both. In 3, 5, 5, 3, 0, 0, 0 with k = 2 the pictures 3 + 5 and 5 + 3 collect 16. Whoever takes 5 + 5 first finds only 3 more, and that makes 13.', wrong: 'Takes the best picture first', shows: { light: [3, 5, 5, 3, 0, 0, 0], k: 2 } },
    { title: 'The same rule for equal sums in both walks', text: 'The walk from the right meets the later picture first. If only a larger sum may replace it, the later one stays, and that is not the one the task wants.', wrong: 'Takes the later one on the right', shows: { light: [6, 9, 0, 3, 0, 3], k: 1 } },
    { title: 'A picture for each part of the night', text: 'Cutting the night into three equal parts keeps the pictures apart, but nobody asked for that. All three may lie close together.', wrong: 'One picture in each third', shows: { light: [1, 0, 0, 0, 7, 8, 9], k: 1 } },
    { title: 'Bringing the records up to date in the wrong order', text: 'With three windows that move together, the single has to be compared first, then the pair, then the three. In another order a new pair would be made with an old single, and the best pair could be missed.' },
  ],
  questions: [
    { q: 'How do I change it for m pictures in place of three?', a: 'Keep m records, for 1 to m pictures, and move m windows side by side. Each record is made of the one before it and the next window. That costs m steps per minute, and copying the beginnings costs a little more.' },
    { q: 'Why not take the best window and then the best of what is left?', a: 'Because a choice shuts out its neighbours on both sides. A window that is a little worse can leave room for two good ones, as in the first sample.' },
    { q: 'Is the sum at each place needed, or are prefix sums enough?', a: 'Either works. With prefix sums a window is one subtraction, and a moving sum saves the list. The last way needs only the three sums of the current windows.' },
    { q: 'What if the pictures may have any length?', a: 'Then it is another task: choose three separate stretches with the largest sum, where negative values make the question interesting. A table with the number of stretches and “inside or outside” solves it.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'best-k-cards-from-both-ends', 'how-many-windows-reach-the-average', 'largest-sum-without-neighbours'],
}
