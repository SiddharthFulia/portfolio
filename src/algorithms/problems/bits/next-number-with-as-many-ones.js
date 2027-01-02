const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const ones = (x, width, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))
const guestsOf = (x) => [...x.toString(2)].filter((d) => d === '1').length
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default {
  rank: 636,
  title: 'The next number with as many ones',
  known: ["Gosper's hack"],
  also: ['next number with same number of set bits', 'next higher number with same bits', 'next bit permutation', 'snoob'],
  level: 'medium',
  tags: ['bit tricks', 'bitmask', 'combinations'],
  topics: [],
  about: 'From one number, find the next larger one that has just as many ones in base two.',

  task: [
    'A photographer wants a picture of every way in which her guests can sit on a row of `chairs`. To forget none, she turns each way into a number: a guest on the chair at the right end counts 1, on the next chair 2, then 4, 8 and so on. So in base two, a 1 is a taken chair and a 0 a free one.',
    'She takes the pictures from the smallest number to the largest. The last one had the number `seating`. Return the number of the next picture, with the same number of guests on the same row of chairs, or -1 if there is none left.',
  ],
  call: {
    name: 'nextSeating',
    takes: {
      chairs: { type: 'int', label: 'Chairs', min: 1, max: 30, most: 7 },
      seating: { type: 'int', label: 'Last picture', min: 1, max: 1073741823, most: 127 },
    },
    gives: 'int',
    valid: ({ chairs, seating }) => (seating >= 2 ** chairs ? `Last picture: with this many chairs the largest number is ${2 ** chairs - 1}.` : undefined),
  },
  examples: [
    { in: { chairs: 7, seating: 46 }, out: 51, why: '46 is 0101110, four guests. 47 has five ones, 48 has two, 49 and 50 have three. 51 is 0110011 and has four again.' },
    { in: { chairs: 4, seating: 3 }, out: 5, why: 'After 0011 comes 0101. The guest on chair 2 moves one chair to the left, the other one stays.' },
    { in: { chairs: 5, seating: 8 }, out: 16, why: 'A single guest moves on by one chair: 01000 becomes 10000.' },
    { in: { chairs: 4, seating: 12 }, out: -1, why: 'In 1100 both guests sit at the left end. No picture of two guests has a larger number.' },
  ],
  limits: [
    { is: '1 to 30 chairs', so: 'The next picture can be more than 200 million numbers away. But only 30 places can change.', met: ({ chairs }) => chairs === 30 },
    { is: '`seating` has at least one guest and fits the row', so: 'So there is always a lowest 1 to begin with.' },
  ],
  hints: [
    'Write down all numbers with three ones on five places, from the smallest to the largest. What stays the same from one to the next, and what changes?',
    'The number has to become larger, so somebody must move to the left. The chair to the left has to be free. Which of the guests who can move makes the smallest difference?',
    'Once this guest has moved, the number is larger in any case. Where do the guests to the right of the new place have to sit so that it is as small as possible?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the seven chairs, 1 is taken' } },
    *steps({ seating }) {
      const all = range(seating, 52), draw = (say, shown, tone) => ({ say, bits: { rows: all.map((x, r) => (r < shown ? [...bitsOf(x, 7), guestsOf(x)] : Array(8).fill(''))), top: [...worthOf(7), 'guests'], left: all.map((x, r) => (r < shown ? x : '')), tone } })
      const line = (r) => range(0, 8).map((c) => [r, c])
      yield draw('Four guests sit on the chairs 32, 8, 4 and 2. Together that is 46, the number of the last picture.', 1, { now: ones(46, 7, 0) })
      yield draw('47 is not the next picture. It would need five guests.', 2, { gone: line(0), bad: line(1) })
      yield draw('48, 49 and 50 do not work either. Two or three guests are too few.', 5, { gone: [0, 1].flatMap(line), bad: [2, 3, 4].flatMap(line) })
      yield draw('51 has four guests again. This is the next picture, so return 51.', 6, { gone: range(0, 5).flatMap(line), good: line(5) })
      yield draw('When all guests sit at the left end, no larger number is left. Then return -1.', 6, {})
    },
  },
  hidden: [
    { name: 'One chair', in: { chairs: 1, seating: 1 }, breaks: 'Code that forgets that the row has an end.', catches: ['Forgets that the row has an end'] },
    { name: 'All chairs taken', in: { chairs: 5, seating: 31 }, breaks: 'Code that forgets that the row has an end.', catches: ['Forgets that the row has an end'] },
    { name: 'All guests at the right end', in: { chairs: 6, seating: 7 }, breaks: 'Code that adds the lowest one and stops there.', catches: ['Adds the lowest one and stops there'] },
    { name: 'All guests at the left end', in: { chairs: 6, seating: 56 }, breaks: 'Code that forgets that the row has an end.', catches: ['Forgets that the row has an end'] },
    { name: 'One guest at the left end', in: { chairs: 7, seating: 64 }, breaks: 'Code that forgets that the row has an end.', catches: ['Forgets that the row has an end'] },
    { name: 'The left one has to wait', in: { chairs: 6, seating: 41 }, breaks: 'Code that moves the guest furthest to the left.', catches: ['Moves the guest furthest to the left'] },
    { name: 'A block with free chairs behind it', in: { chairs: 7, seating: 28 }, breaks: 'Code that moves one guest and leaves the others where they are.', catches: ['Moves one guest and leaves the others where they are', 'Adds the lowest one and stops there'] },
    { name: 'A block that reaches the left end', in: { chairs: 6, seating: 52 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The last picture of 30 chairs', in: { chairs: 30, seating: 1073741820 }, breaks: 'Code that forgets that the row has an end.', catches: ['Forgets that the row has an end'] },
    { name: 'The guest reaches chair 30', in: { chairs: 30, seating: 536870912 - 1048576 }, breaks: 'Code that moves one guest and leaves the others where they are, or that adds the lowest one and stops there.', catches: ['Moves one guest and leaves the others where they are', 'Adds the lowest one and stops there'] },
    { name: 'All thirty chairs are taken', in: { chairs: 30, seating: 1073741823 }, breaks: 'Code that goes on to a number that needs one more chair.', catches: ['Forgets that the row has an end'] },
    { name: 'Random, size 30', size: 30, make: 'random', breaks: 'Code that moves the guest furthest to the left.', catches: ['Moves the guest furthest to the left'] },
    { name: 'Hardest, size 30', size: 30, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count up until the number of ones fits” runs out of time here in some languages.', catches: ['count-up: js, python, cpp', 'Adds the lowest one and stops there'] },
  ],
  random(r, n) {
    const chairs = n ?? r.int(1, 7)
    return { chairs, seating: r.int(1, 2 ** chairs - 1) }
  },
  // All chairs but the first are taken: a quarter of all numbers lies between this picture and the next
  worst: (n) => ({ chairs: n, seating: 2 ** (n - 1) - 1 }),

  approaches: [
    {
      id: 'count-up',
      name: 'Count up until the number of ones fits',
      time: 'O(d · b)', space: 'O(1)', growth: false,
      cost: 'd is the distance to the next picture and b the number of chairs. For each number in between you count its ones. With 30 chairs, d can be more than 200 million.',
      idea: [
        'Count the guests in the last picture. Then try the numbers after it, one by one, and count the ones of each.',
        'The first number with as many ones is the next picture. If the row of chairs is not long enough for the number any more, there is none.',
      ],
      right: 'No number is left out, and they are tried from small to large. So the first one that fits is the smallest one that fits.',
      use: 'For short rows, and to check the faster ways.',
      views: { bits: { type: 'grid', label: 'the numbers tried, 1 is a taken chair' } },
      *steps({ chairs, seating }) {
        const guests = guestsOf(seating), ROWS = 7, line = (r) => range(0, chairs + 1).map((c) => [r, c])
        const draw = (at, say, upTo, look) => {
          const list = range(Math.max(seating, upTo - ROWS + 1), upTo + 1)
          return { at, say, vars: { guests }, bits: { rows: range(0, ROWS).map((r) => (r < list.length ? [...bitsOf(list[r], chairs), guestsOf(list[r])] : Array(chairs + 1).fill(''))), top: [...worthOf(chairs), 'guests'], left: range(0, ROWS).map((r) => (r < list.length ? list[r] : '')), tone: { gone: list.slice(0, -1).flatMap((_, r) => line(r)), [look]: line(list.length - 1) } } }
        }
        yield draw('begin', `The last picture is ${seating}, with ${count(guests, 'guest')}. Try the numbers after it, one by one.`, seating, 'now')
        for (let x = seating + 1; x < 2 ** chairs; x++) {
          const n = guestsOf(x)
          if (n === guests) {
            yield draw('found', `${x} has ${count(n, 'guest')}, as wanted. This is the next picture.`, x, 'good')
            return x
          }
          yield draw('try', `${x} has ${count(n, 'guest')}. That is too ${n > guests ? 'many' : 'few'}.`, x, 'bad')
        }
        yield draw('end', `${2 ** chairs - 1} is the largest number for ${count(chairs, 'chair')}. No further picture has ${count(guests, 'guest')}, so the answer is -1.`, 2 ** chairs - 1, 'gone')
        return -1
      },
      code: {
        python: `
def next_seating(chairs, seating):
    guests = bin(seating).count("1")              #@ begin
    number = seating + 1
    while number < 1 << chairs:
        if bin(number).count("1") == guests:
            return number                         #@ found
        number += 1                               #@ try
    return -1                                     #@ end
`,
        js: `
function countOnes(number) {
  let ones = 0;
  while (number > 0) {
    number &= number - 1;
    ones++;
  }
  return ones;
}

function nextSeating(chairs, seating) {
  const guests = countOnes(seating);              //@ begin
  let number = seating + 1;
  while (number < 1 << chairs) {
    if (countOnes(number) === guests) return number;   //@ found
    number++;                                     //@ try
  }
  return -1;                                      //@ end
}
`,
        java: `
class Solution {
  static int nextSeating(int chairs, int seating) {
    int guests = Integer.bitCount(seating);       //@ begin
    int number = seating + 1;
    while (number < 1 << chairs) {
      if (Integer.bitCount(number) == guests) return number;   //@ found
      number++;                                   //@ try
    }
    return -1;                                    //@ end
  }
}
`,
        cpp: `
int countOnes(int number) {
  int ones = 0;
  while (number > 0) {
    number &= number - 1;
    ones++;
  }
  return ones;
}

int nextSeating(int chairs, int seating) {
  int guests = countOnes(seating);                //@ begin
  int number = seating + 1;
  while (number < 1 << chairs) {
    if (countOnes(number) == guests) return number;   //@ found
    number++;                                     //@ try
  }
  return -1;                                      //@ end
}
`,
      },
    },
    {
      id: 'one-moves-the-others-go-back',
      name: 'One guest moves up, the others go to the right end',
      time: 'O(b)', space: 'O(1)', growth: false,
      cost: 'b is the number of chairs. You go along the row once from the right, at most to its left end, and then change the number in two steps.',
      idea: [
        'The number has to grow, so a guest must move to the left, onto a free chair. Take the lowest guest who can. Every chair is worth more than all chairs to the right of it together, so the change should happen as far to the right as possible.',
        'To find this guest, start at the right end. Skip the free chairs. Then you come to a group of guests side by side. Only the one at the left end of the group has a free chair to the left, so this guest moves up.',
        'Now the number is larger, wherever the others of the group sit. To make it as small as possible, they go to the right end of the row.',
      ],
      right: 'Take the highest chair that changes. It must be free now and taken in the next picture, and some guest from the right of it must move there. The free chair just left of the lowest group is the lowest one that has a guest to its right, so no smaller change is possible. To the right of it the number of guests is fixed, and at the right end they are worth least.',
      use: 'As the way to understand it, and for rows too long for one number, such as a list of zeros and ones.',
      views: { bits: { type: 'grid', label: 'the last picture and the next one' } },
      *steps({ chairs, seating }) {
        const row = bitsOf(seating, chairs), blank = Array(chairs).fill(''), worth = worthOf(chairs), col = (place) => chairs - 1 - place
        const draw = (at, say, vars, next, tone, arrows) => ({ at, say, vars, bits: { rows: [row, next], top: worth, left: ['last', 'next'], tone, arrows } })
        let place = 0, group = 0
        const rest = () => range(0, place).map((p) => [0, col(p)])
        while (!row[col(place)]) {
          yield draw('free', `Start at the right. The chair ${worth[col(place)]} is free, so there is nobody who could move.`, { place }, blank, { now: [[0, col(place)]], gone: rest() })
          place++
        }
        const low = place
        while (place < chairs && row[col(place)]) {
          const above = place + 1 < chairs ? row[col(place + 1)] : null, w = worth[col(place)]
          yield draw('group', `A guest sits on the chair ${w}. ${above === null ? 'This is the left end of the row, so there is no chair to move to.' : above ? 'The next chair to the left is taken too, so this guest cannot move there.' : `The next chair to the left is free. So this is the lowest guest who can move.`}`, { place, group: group + 1 }, blank, { now: [[0, col(place)]], pair: range(low, place).map((p) => [0, col(p)]), gone: range(0, low).map((p) => [0, col(p)]) })
          place++
          group++
        }
        if (place === chairs) {
          yield draw('end', `${group === 1 ? 'This guest sits' : `${group === 2 ? 'Both' : `All ${group}`} guests sit`} at the left end. Nobody can move up, so this was the last picture. The answer is -1.`, { place, group }, blank, { bad: ones(seating, chairs, 0) })
          return -1
        }
        const left = range(0, chairs).map((c) => (c <= col(place) ? (c === col(place) ? 1 : row[c]) : '')), more = left.slice(0, col(place)).includes(1)
        const hop = [[0, col(place - 1)], [1, col(place)]]
        yield draw('up', `This guest moves up, from ${worth[col(place - 1)]} to ${worth[col(place)]}. ${more ? 'Further left all stay where they are, for a move there would make the number even larger.' : 'Now the number is larger in any case.'}`, { place, group }, left, { kept: range(0, col(place)).flatMap((c) => [[0, c], [1, c]]), now: [[0, col(place - 1)]], good: [[1, col(place)]] }, [hop])
        const answer = (Math.floor(seating / 2 ** place) + 1) * 2 ** place + 2 ** (group - 1) - 1
        const others = range(0, group - 1).map((k) => [[0, col(low + k)], [1, col(k)]]), stay = low === 0
        yield draw('rest', `${group === 1 ? 'Nobody else was in the group, so the chairs to the right stay free.' : `The ${group === 2 ? 'other one' : `other ${group - 1}`} of the group ${stay ? (group === 2 ? 'sits at the right end already, where a guest is worth least.' : 'sit at the right end already, where they are worth least.') : `${group === 2 ? 'goes' : 'go'} to the right end, where ${group === 2 ? 'a guest is' : 'they are'} worth least.`}`} The next picture is ${answer}.`, { place, group }, bitsOf(answer, chairs), { pair: others.flat(), kept: range(0, col(place)).flatMap((c) => [[0, c], [1, c]]), good: [[1, col(place)]] }, others)
        return answer
      },
      code: {
        python: `
def next_seating(chairs, seating):
    place = 0
    while not seating >> place & 1:
        place += 1                                #@ free
    group = 0
    while seating >> place & 1:
        place += 1                                #@ group
        group += 1                                #@ group
    if place == chairs:
        return -1                                 #@ end
    higher = seating >> place | 1                 #@ up
    others = (1 << group - 1) - 1                 #@ rest
    return higher << place | others               #@ rest
`,
        js: `
function nextSeating(chairs, seating) {
  let place = 0;
  while (((seating >> place) & 1) === 0) {
    place++;                                      //@ free
  }
  let group = 0;
  while (((seating >> place) & 1) === 1) {
    place++;                                      //@ group
    group++;                                      //@ group
  }
  if (place === chairs) return -1;                //@ end
  const higher = (seating >> place) | 1;          //@ up
  const others = (1 << (group - 1)) - 1;          //@ rest
  return (higher << place) | others;              //@ rest
}
`,
        java: `
class Solution {
  static int nextSeating(int chairs, int seating) {
    int place = 0;
    while ((seating >> place & 1) == 0) {
      place++;                                    //@ free
    }
    int group = 0;
    while ((seating >> place & 1) == 1) {
      place++;                                    //@ group
      group++;                                    //@ group
    }
    if (place == chairs) return -1;               //@ end
    int higher = seating >> place | 1;            //@ up
    int others = (1 << (group - 1)) - 1;          //@ rest
    return higher << place | others;              //@ rest
  }
}
`,
        cpp: `
int nextSeating(int chairs, int seating) {
  int place = 0;
  while ((seating >> place & 1) == 0) {
    place++;                                      //@ free
  }
  int group = 0;
  while ((seating >> place & 1) == 1) {
    place++;                                      //@ group
    group++;                                      //@ group
  }
  if (place == chairs) return -1;                 //@ end
  int higher = seating >> place | 1;              //@ up
  int others = (1 << (group - 1)) - 1;            //@ rest
  return (higher << place) | others;              //@ rest
}
`,
      },
    },
    {
      id: 'let-the-carry-do-it',
      name: 'Let the carry do the move',
      time: 'O(1)', space: 'O(1)',
      cost: 'Six short operations, whatever the number looks like. The computer changes all places of a number at once.',
      idea: [
        '`seating & -seating` keeps only the lowest guest. Add this number to `seating`: 1 and 1 make 0 and carry 1 to the next place. So the whole group goes out, one after the other, and the carry stops at the first free chair and takes it. That is just the move that is wanted.',
        'But now the others of the group are missing. `^` shows every chair that has changed: the group and the new chair, so one more than the group. Divide by the lowest guest, and this block moves to the right end. Take two of its ones away with `>> 2`: one for the new chair, and one for the guest who sits there now. What is left are the others.',
      ],
      right: 'It is the same move as before, only without a loop. A carry runs through ones and stops at the first zero, which is the free chair left of the lowest group. A group of g guests gives g + 1 changed places. Without two of them, g - 1 ones are left at the right end, and that is where the others have to be.',
      use: 'When all pictures are needed one after the other, for instance all selections of k things out of n. Then this step runs millions of times.',
      views: { bits: { type: 'grid', label: 'each row is made from those above' } },
      *steps({ chairs, seating }) {
        const low = seating & -seating, up = seating + low, over = up >= 2 ** chairs, width = chairs + (over ? 1 : 0), changed = seating ^ up, pushed = changed / low, others = pushed >> 2, answer = up | others
        const group = guestsOf(changed) - 1, all = [seating, low, up, changed, pushed, others, answer], names = ['last', 'low', 'up', 'change', 'pushed', 'others', 'next']
        const draw = (at, say, shown, tone) => ({ at, say, vars: {}, bits: { rows: all.map((x, r) => (r < shown ? bitsOf(x, width) : Array(width).fill(''))), top: over ? ['none', ...worthOf(chairs)] : worthOf(chairs), left: names, tone } })
        yield draw('low', `The lowest guest sits on the chair ${low}. \`&\` with the negative number keeps just this one.`, 2, { pair: ones(low, width, 0), now: ones(low, width, 1) })
        yield draw('up', `Add it: ${seating} + ${low} is ${up}. ${group === 1 ? 'The 1 moves on by one place.' : `The carry runs through the group of ${group} and`}${group === 1 ? '' : ' puts them all out.'} ${over ? 'It ends where there is no chair.' : `It ends on the free chair ${low * 2 ** group}.`}`, 3, { bad: range(0, group).map((k) => [0, width - 1 - Math.log2(low) - k]), good: [[2, width - 1 - Math.log2(low) - group]] })
        if (over) {
          yield draw('end', `${up} does not fit on ${count(chairs, 'chair')} any more. All guests sat at the left end already, so the answer is -1.`, 3, { bad: [[2, 0]] })
          return -1
        }
        yield draw('change', `Compare the rows “last” and “up”. ${group + 1} places have changed: the ${group === 1 ? 'old chair' : `${group} chairs of the group`} and the new chair.`, 4, { pair: [0, 2, 3].flatMap((r) => ones(changed, width, 3).map(([, c]) => [r, c])) })
        yield draw('rest', `${low === 1 ? 'Dividing by 1 changes nothing: the block is at the right end already.' : `Divide by ${low}, and the block moves to the right end.`}`, 5, { pair: ones(changed, width, 3), now: ones(pushed, width, 4) })
        yield draw('rest', `Take two ones away: the new chair, and the guest who sits there now. ${others ? `The other ${group === 2 ? 'one is' : `${group - 1} are`} left.` : 'Nobody else was in the group, so nothing is left.'}`, 6, { bad: range(0, 2).map((k) => [4, width - 1 - k]), now: ones(others, width, 5) })
        yield draw('done', `Put both together: ${up} | ${others} is ${answer}, the next picture.`, 7, { good: ones(up, width, 2), now: ones(others, width, 5), pair: ones(answer, width, 6) })
        return answer
      },
      code: {
        python: `
def next_seating(chairs, seating):
    low = seating & -seating                      #@ low
    up = seating + low                            #@ up
    if up >> chairs:
        return -1                                 #@ end
    change = seating ^ up                         #@ change
    others = change // low >> 2                   #@ rest
    return up | others                            #@ done
`,
        js: `
function nextSeating(chairs, seating) {
  const low = seating & -seating;                 //@ low
  const up = seating + low;                       //@ up
  if (up >> chairs > 0) return -1;                //@ end
  const change = seating ^ up;                    //@ change
  const others = (change / low) >> 2;             //@ rest
  return up | others;                             //@ done
}
`,
        java: `
class Solution {
  static int nextSeating(int chairs, int seating) {
    int low = seating & -seating;                 //@ low
    int up = seating + low;                       //@ up
    if (up >> chairs > 0) return -1;              //@ end
    int change = seating ^ up;                    //@ change
    int others = change / low >> 2;               //@ rest
    return up | others;                           //@ done
  }
}
`,
        cpp: `
int nextSeating(int chairs, int seating) {
  int low = seating & -seating;                   //@ low
  int up = seating + low;                         //@ up
  if (up >> chairs > 0) return -1;                //@ end
  int change = seating ^ up;                      //@ change
  int others = change / low >> 2;                 //@ rest
  return up | others;                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves one guest and leaves the others where they are',
      js: `
function nextSeating(chairs, seating) {
  let place = 0;
  while (((seating >> place) & 1) === 0 || ((seating >> (place + 1)) & 1) === 1) place++;
  if (place + 1 === chairs) return -1;
  return seating + (1 << place);
}
`,
    },
    {
      name: 'Adds the lowest one and stops there',
      js: `
function nextSeating(chairs, seating) {
  const up = seating + (seating & -seating);
  return up >> chairs > 0 ? -1 : up;
}
`,
    },
    {
      name: 'Moves the guest furthest to the left',
      js: `
function nextSeating(chairs, seating) {
  const row = [...seating.toString(2).padStart(chairs, '0')];
  const free = row.findIndex((x, c) => x === '0' && row[c + 1] === '1');
  if (free < 0) return -1;
  const others = row.slice(free + 2).sort();
  return parseInt([...row.slice(0, free), '1', '0', ...others].join(''), 2);
}
`,
    },
    {
      name: 'Forgets that the row has an end',
      js: `
function nextSeating(chairs, seating) {
  const low = seating & -seating, up = seating + low;
  return up | (((seating ^ up) / low) >> 2);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the others', text: 'After the move the rest of the group must go to the right end. From 0110 you get 1001, which is 9. If the second guest stays, you get 1010, which is 10, and the picture 9 is missing.', wrong: 'Moves one guest and leaves the others where they are', shows: { chairs: 4, seating: 6 } },
    { title: 'Losing guests to the carry', text: '`seating + low` puts the whole group out and only one chair on. From 0011 you get 0100, and one of the two guests is gone. The others have to be put back.', wrong: 'Adds the lowest one and stops there', shows: { chairs: 4, seating: 3 } },
    { title: 'Moving the wrong guest', text: 'With 0101 the left guest could move to 8, but that skips 0110. A guest further left always changes the number more than one further right.', wrong: 'Moves the guest furthest to the left', shows: { chairs: 4, seating: 5 } },
    { title: 'Not noticing the last picture', text: 'Numbers have no end, but the row has one. After 1100 the calculation goes on to 10001, and that would need a fifth chair. Look at the new number before you return it.', wrong: 'Forgets that the row has an end', shows: { chairs: 4, seating: 12 } },
  ],
  questions: [
    { q: 'How do I go through all selections of k things out of n?', a: 'Start with `(1 << k) - 1`, where all k ones are at the right end. Call the step again and again until it returns -1. Each number is one selection, and none comes twice. It needs no recursion and no memory.' },
    { q: 'How do I get the picture before?', a: 'Turn everything round. Skip the taken chairs at the right end, then the free ones, and come to the first guest with a free chair to the right. This one moves down by one, and all guests to the right of the new place close up to it.' },
    { q: 'What changes with 31 or 32 chairs?', a: '`up` can be 2,147,483,648 then, which does not fit into an `int`. Calculate in 64 bits. Python does not have this problem.' },
    { q: 'Is the division not slow?', a: 'It is the slowest of the six operations. Since `low` is a power of two, you can shift instead, by the number of zeros at the right end. Many computers count these zeros in one step.' },
    { q: 'Where else does this kind of step come up?', a: 'When the next larger arrangement of a list is wanted. There too, the change happens as far to the right as possible, and everything behind it is made as small as it can be. Here the list has only zeros and ones.' },
  ],
  related: ['next-larger-arrangement', 'all-selections-of-a-list', 'lowest-one-of-a-number', 'how-many-ones-in-base-two'],
}
