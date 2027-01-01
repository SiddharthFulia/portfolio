const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chains = (n) => (n === 1 ? '1 chain' : `${n} chains`)
const beadsSaid = (n) => (n === 1 ? '1 bead' : `${n} beads`)
const letter = (colour) => 'ABCDEF'[colour - 1]

export default {
  rank: 19003,
  title: 'Chains without three alike in a row',
  also: ['paint fence', 'colour posts with at most two adjacent alike', 'strings without three equal letters in a row'],
  level: 'easy',
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: [],
  about: 'Thread beads in a few colours, but never three in a row with the same one. How many different chains can you make?',

  task: [
    'You thread `beads` beads on a string, one after the other. There are `colours` colours to choose from, and enough beads of each.',
    'Two neighbouring beads may have the same colour, but never three in a row. A chain doesn’t have to show every colour.',
    'Return how many different chains there are. The string has a knot at its left end, so a chain is read from left to right: AAB and BAA are two chains.',
  ],
  call: {
    name: 'countChains',
    takes: {
      beads: { type: 'int', label: 'Beads on the string', min: 1, max: 20, most: 6 },
      colours: { type: 'int', label: 'Colours', min: 1, max: 6, most: 3 },
    },
    gives: 'long',
  },
  examples: [
    { in: { beads: 4, colours: 2 }, out: 10, why: 'Two colours A and B give 2 · 2 · 2 · 2 = 16 rows. Six of them have three alike in a row: AAAA, AAAB, BAAA and the same three with A and B exchanged.' },
    { in: { beads: 2, colours: 3 }, out: 9, why: 'Two beads can’t break the rule, so all 3 · 3 chains are fine. In three of them both beads have the same colour.' },
    { in: { beads: 1, colours: 3 }, out: 3, why: 'A single bead can have any of the three colours.' },
    { in: { beads: 3, colours: 1 }, out: 0, why: 'With one colour all three beads would be alike, and that is not allowed.' },
  ],
  limits: [
    { is: '1 to 20 beads and 1 to 6 colours', so: 'Making every chain of 20 beads in six colours takes more than 2 million billion tries.' },
    { is: 'The answer has up to 16 digits', so: 'That is too large for 32 bits. Java and C++ need a `long`.', met: ({ beads, colours }) => beads === 20 && colours === 6 },
  ],
  hints: [
    'Suppose all beads but the last are on the string. What do you have to know about them to see which colours the last one may have?',
    'Only whether the two beads before it have the same colour. So count two kinds of chains: those that end with two beads alike, and those that end with two different ones.',
    'How does a chain of each kind grow by one bead? One kind leaves you every colour but one. The other leaves you all colours, and one of them leads to the first kind.',
  ],
  asks: {
    views: { chain: { type: 'row', label: 'colour of each bead', index: false } },
    *steps({ beads, colours }) {
      const draw = (say, cells, tone = {}) => ({ say, chain: { cells, tone } })
      yield draw(`A string for ${beads} beads, and ${colours} colours, A and B.`, ['', '', '', ''])
      yield draw('Two neighbours may be alike. This chain counts.', ['A', 'A', 'B', 'B'], { good: [0, 1, 2, 3] })
      yield draw('Three alike in a row are too many. This one does not count.', ['B', 'A', 'A', 'A'], { bad: [1, 2, 3] })
      yield draw('Three beads in A are allowed if another colour comes in between.', ['A', 'A', 'B', 'A'], { good: [0, 1, 2, 3] })
      yield draw('Of the 16 rows of A and B, six have three alike in a row. The other 10 are allowed, so return 10.', ['A', 'B', 'B', 'A'], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'One bead', in: { beads: 1, colours: 6 }, breaks: 'Code that begins with two beads. It answers 36 here, but a single bead has only 6 colours to choose from.', catches: ['Begins with two beads'] },
    { name: 'Two beads', in: { beads: 2, colours: 2 }, breaks: 'Forbidding two neighbours in the same colour. AA and BB are allowed.', catches: ['Never lets two neighbours be alike'] },
    { name: 'Two beads, one colour', in: { beads: 2, colours: 1 }, breaks: 'The same mistake with one colour. AA is a chain, the only one there is.', catches: ['Never lets two neighbours be alike'] },
    { name: 'The first length with a rule', in: { beads: 3, colours: 3 }, breaks: 'Letting a pair grow by its own colour. AAA, BBB and CCC have to go, so 24 of the 27 rows are left.', catches: ['Lets a pair grow by its own colour', 'Counts all colours as different'] },
    { name: 'A long chain, one colour', in: { beads: 20, colours: 1 }, breaks: 'Code that counts the chain with all beads alike. From three beads on there is no chain in one colour.', catches: ['Lets a pair grow by its own colour'] },
    { name: 'Eight beads, three colours', in: { beads: 8, colours: 3 }, breaks: 'Small slips that grow with each bead. Without any rule there are 6,561 chains, without pairs 384. The truth lies in between.', catches: ['Lets a pair grow by its own colour', 'Never lets two neighbours be alike', 'Counts all colours as different'] },
    { name: 'Thirteen beads, six colours', make: () => ({ beads: 13, colours: 6 }), want: () => 9931593750, breaks: 'Counting in 32 bits. With 12 beads the answer still fits, with 13 it is almost 10 billion.', catches: ['every-chain', 'Counts in 32 bits'] },
    { name: 'The largest chain', make: () => ({ beads: 20, colours: 6 }), want: () => 2340135070312500, breaks: 'Making the chains one by one. There are more than 2 million billion allowed ones.', catches: ['every-chain', 'Counts in 32 bits'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ beads: Math.min(n, 20), colours: r.int(1, 3) }),
  worst: (n) => ({ beads: n, colours: 3 }),

  approaches: [
    {
      id: 'every-chain',
      name: 'Make every chain',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'n is the number of beads and k the number of colours. Each bead has up to k choices, so there are up to kⁿ rows. For 20 beads and two colours that is a million, for six colours 3,656 million million.',
      idea: [
        'Thread the beads from left to right. Try every colour for each of them, and leave a colour out if the two beads before both have it.',
        'Each time the last bead is on the string, one more chain is found.',
      ],
      right: 'Every row of colours that keeps the rule is built exactly once, bead by bead. A colour is left out only when it would be the third in a row, and no such row may be counted, whatever follows.',
      use: 'For short chains, and to check the other two.',
      views: { chain: { type: 'row', label: 'colour of each bead', index: false } },
      *steps({ beads, colours }) {
        const chain = []
        let count = 0, refused = 0
        const shown = { done: 0, refused: 0 }
        const draw = (at, say, tone = {}, cells = chain) => ({ at, say, vars: { count }, chain: { cells: range(0, beads).map((i) => (cells[i] ? letter(cells[i]) : '')), tone } })
        yield draw([], `Begin with the first bead and try ${colours === 1 ? 'the one colour' : `each of the ${colours} colours`}.`)
        function* fill(bead) {
          if (bead === beads) {
            count++
            if (shown.done++ < 5) yield draw('done', `${chain.map(letter).join('')} is complete and keeps the rule. That is chain number ${count}.`, { good: range(0, beads) })
            return
          }
          for (let colour = 1; colour <= colours; colour++) {
            if (bead > 1 && chain[bead - 1] === colour && chain[bead - 2] === colour) {
              refused++
              if (shown.refused++ < 2) yield draw('rule', `Bead number ${bead + 1} cannot be ${letter(colour)}: the two before it have this colour already. ${colour < colours ? 'Try the next colour.' : 'Go back.'}`, { bad: [bead - 2, bead - 1], now: [bead] })
              continue
            }
            chain.push(colour)
            yield* fill(bead + 1)
            chain.pop()
          }
        }
        yield* fill(0)
        yield draw('end', `${count > 5 ? 'The others follow in the same way. ' : ''}${chains(count)} in all. A colour was refused ${refused === 1 ? 'once' : `${refused} times`}, because it would have been the third in a row.`)
        return count
      },
      code: {
        python: `
def count_chains(beads, colours):
    def fill(bead, last, before):
        if bead == beads:
            return 1                                   #@ done
        ways = 0
        for colour in range(1, colours + 1):
            if colour == last == before:
                continue                               #@ rule
            ways += fill(bead + 1, colour, last)
        return ways

    return fill(0, 0, -1)                             #@ end
`,
        js: `
function countChains(beads, colours) {
  function fill(bead, last, before) {
    if (bead === beads) return 1;                    //@ done
    let ways = 0;
    for (let colour = 1; colour <= colours; colour++) {
      if (colour === last && last === before) continue;  //@ rule
      ways += fill(bead + 1, colour, last);
    }
    return ways;
  }
  return fill(0, 0, -1);                              //@ end
}
`,
        java: `
class Solution {
  static long countChains(int beads, int colours) {
    return fill(beads, colours, 0, 0, -1);           //@ end
  }

  static long fill(int beads, int colours, int bead, int last, int before) {
    if (bead == beads) return 1;                     //@ done
    long ways = 0;
    for (int colour = 1; colour <= colours; colour++) {
      if (colour == last && last == before) continue;  //@ rule
      ways += fill(beads, colours, bead + 1, colour, last);
    }
    return ways;
  }
}
`,
        cpp: `
long long fill(int beads, int colours, int bead, int last, int before) {
  if (bead == beads) return 1;                       //@ done
  long long ways = 0;
  for (int colour = 1; colour <= colours; colour++) {
    if (colour == last && last == before) continue;    //@ rule
    ways += fill(beads, colours, bead + 1, colour, last);
  }
  return ways;
}

long long countChains(int beads, int colours) {
  return fill(beads, colours, 0, 0, -1);             //@ end
}
`,
      },
    },
    {
      id: 'alike-or-different',
      name: 'Two counts: the last two alike or different',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each bead. For 20 beads that is 19 rounds.',
      idea: [
        'To thread the next bead you don’t have to know the whole chain, only whether its last two beads are alike. So sort all chains into two groups, `alike` and `different`, and count each group.',
        'A bead in the same colour as the last one may follow the chains of the group `different` only. They become the new group `alike`.',
        'A bead in another colour may follow every chain, in k − 1 ways. All of these become the new group `different`.',
      ],
      right: 'Each longer chain comes from exactly one shorter one, the same chain without its last bead. So none is counted twice and none is missed. Within a group every chain can grow in the same number of ways, and that is why a count is enough and nobody has to list the chains.',
      use: 'The one to begin with. It carries over to rules such as “at most four alike in a row”: then there are four groups.',
      views: { counts: { type: 'grid', label: 'chains of each length, by their last two beads' } },
      *steps({ beads, colours }) {
        const alike = [0], different = [colours], k = colours - 1
        const draw = (at, say, vars, upTo, tone, arrows = []) => ({ at, say, vars, counts: { rows: [alike, different].map((row) => range(0, beads).map((i) => (i < upTo ? row[i] : ''))), top: range(1, beads + 1), left: ['alike', 'different'], tone, arrows } })
        yield draw('begin', `One bead: ${chains(colours)}. There is no bead before it, so it counts as different.`, { alike: 0, different: colours }, 1, { now: [[1, 0]] })
        for (let i = 1; i < beads; i++) {
          alike.push(different[i - 1])
          different.push((alike[i - 1] + different[i - 1]) * k)
          const vars = { alike: alike[i], different: different[i] }
          yield draw('other', `Bead number ${i + 1} in another colour: every chain can grow, in ${k} ${k === 1 ? 'way' : 'ways'} each. (${alike[i - 1]} + ${different[i - 1]}) · ${k} = ${different[i]}.`, { alike: alike[i - 1], different: different[i - 1], longer: different[i] }, i, { pair: [[0, i - 1], [1, i - 1]] })
          yield draw('same', `In the same colour: only where the last two differ. So ${alike[i]} ${alike[i] === 1 ? 'chain ends' : 'chains end'} with two alike, and ${different[i]} with two different.`, vars, i + 1, { pair: [[1, i - 1]], now: [[0, i], [1, i]] }, [[[1, i - 1], [0, i]], [[0, i - 1], [1, i]], [[1, i - 1], [1, i]]])
        }
        const total = alike.at(-1) + different.at(-1)
        yield draw('end', `${beadsSaid(beads)}: ${alike.at(-1)} + ${different.at(-1)} = ${chains(total)}.`, { alike: alike.at(-1), different: different.at(-1) }, beads, { good: [[0, beads - 1], [1, beads - 1]] })
        return total
      },
      code: {
        python: `
def count_chains(beads, colours):
    alike, different = 0, colours                      #@ begin
    for _ in range(1, beads):
        longer = (alike + different) * (colours - 1)   #@ other
        alike = different                              #@ same
        different = longer                             #@ same
    return alike + different                           #@ end
`,
        js: `
function countChains(beads, colours) {
  let alike = 0, different = colours;                  //@ begin
  for (let i = 1; i < beads; i++) {
    const longer = (alike + different) * (colours - 1);  //@ other
    alike = different;                                 //@ same
    different = longer;                                //@ same
  }
  return alike + different;                            //@ end
}
`,
        java: `
class Solution {
  static long countChains(int beads, int colours) {
    long alike = 0, different = colours;               //@ begin
    for (int i = 1; i < beads; i++) {
      long longer = (alike + different) * (colours - 1);  //@ other
      alike = different;                               //@ same
      different = longer;                              //@ same
    }
    return alike + different;                          //@ end
  }
}
`,
        cpp: `
long long countChains(int beads, int colours) {
  long long alike = 0, different = colours;            //@ begin
  for (int i = 1; i < beads; i++) {
    long long longer = (alike + different) * (colours - 1);  //@ other
    alike = different;                                 //@ same
    different = longer;                                //@ same
  }
  return alike + different;                            //@ end
}
`,
      },
    },
    {
      id: 'last-block',
      name: 'Cut off the last block',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each bead from the third on, and two numbers to remember.',
      idea: [
        'Look at a finished chain as blocks: neighbours in the same colour belong together. The rule says that every block has one bead or two.',
        'Cut off the last block. What stays is a shorter chain that keeps the rule, one or two beads shorter. The block itself can have any colour but the one in front of it, so k − 1 colours.',
        'So the chains for n beads are (k − 1) times as many as those for n − 1 and n − 2 beads together.',
      ],
      right: 'The last block of a chain is either one bead or two, never both, so the two cases don’t overlap, and there is no third case. And any chain that keeps the rule can be given such a block back, in k − 1 colours. With one or two beads nothing can go wrong yet, so those counts are k and k · k, and the cutting begins at three.',
      use: 'When you want a formula in one line. It also shows why the numbers grow like those of Fibonacci: with two colours they are exactly those, doubled.',
      views: { blocks: { type: 'grid', label: 'the last block has one bead or two' }, counts: { type: 'grid', label: 'chains for each number of beads' } },
      *steps({ beads, colours }) {
        const k = colours - 1, all = [colours, colours * colours]
        const chain = (n) => ({ rows: [range(0, beads).map((i) => (i >= n ? '' : i === n - 1 ? 'X' : '·')), range(0, beads).map((i) => (i >= n || n < 2 ? '' : i >= n - 2 ? 'X' : '·'))], left: ['one', 'two'], tone: { good: [[0, n - 1], ...(n > 1 ? [[1, n - 2], [1, n - 1]] : [])], gone: [0, 1].flatMap((r) => range(n, beads).map((i) => [r, i])) } })
        const counts = (upTo, tone, arrows = []) => ({ rows: [range(0, beads).map((i) => (i < upTo ? all[i] : ''))], top: range(1, beads + 1), left: ['chains'], tone, arrows })
        if (beads === 1) {
          yield { at: ['begin', 'one'], say: `A single bead can have each colour: ${chains(colours)}.`, vars: {}, blocks: chain(1), counts: counts(1, { good: [[0, 0]] }) }
          return colours
        }
        yield { at: 'begin', say: `One bead: ${chains(colours)}. Two beads: ${colours} · ${colours} = ${colours * colours}, because two alike are allowed.`, vars: { before: colours, now: colours * colours }, blocks: chain(2), counts: counts(2, { now: [[0, 0], [0, 1]] }) }
        for (let i = 3; i <= beads; i++) {
          const [b, a] = [all[i - 2], all[i - 3]]
          yield { at: [], say: `${i} beads: the last block has one bead, with ${b} chains in front of it, or two beads, with ${a} in front.`, vars: { before: a, now: b }, blocks: chain(i), counts: counts(i - 1, { pair: [[0, i - 3], [0, i - 2]] }) }
          all.push(k * (a + b))
          yield { at: ['add', 'move'], say: `The block may have ${k === 0 ? 'no other colour' : k === 1 ? 'one colour, not the one in front of it' : `${k} colours, not the one in front of it`}: ${k} · (${a} + ${b}) = ${all[i - 1]}.`, vars: { before: b, now: all[i - 1] }, blocks: chain(i), counts: counts(i, { pair: [[0, i - 3], [0, i - 2]], now: [[0, i - 1]] }) }
        }
        yield { at: 'end', say: `${beadsSaid(beads)}: ${chains(all[beads - 1])}.`, vars: { now: all[beads - 1] }, counts: counts(beads, { good: [[0, beads - 1]] }) }
        return all[beads - 1]
      },
      code: {
        python: `
def count_chains(beads, colours):
    before, now = colours, colours * colours           #@ begin
    if beads == 1:
        return before                                  #@ one
    for _ in range(3, beads + 1):
        before, now = now, (colours - 1) * (before + now)  #@ add move
    return now                                         #@ end
`,
        js: `
function countChains(beads, colours) {
  let before = colours, now = colours * colours;       //@ begin
  if (beads === 1) return before;                     //@ one
  for (let i = 3; i <= beads; i++) {
    const next = (colours - 1) * (before + now);       //@ add
    before = now;                                      //@ move
    now = next;                                        //@ move
  }
  return now;                                          //@ end
}
`,
        java: `
class Solution {
  static long countChains(int beads, int colours) {
    long before = colours, now = colours * colours;    //@ begin
    if (beads == 1) return before;                    //@ one
    for (int i = 3; i <= beads; i++) {
      long next = (colours - 1) * (before + now);      //@ add
      before = now;                                    //@ move
      now = next;                                      //@ move
    }
    return now;                                        //@ end
  }
}
`,
        cpp: `
long long countChains(int beads, int colours) {
  long long before = colours, now = colours * colours;  //@ begin
  if (beads == 1) return before;                      //@ one
  for (int i = 3; i <= beads; i++) {
    long long next = (colours - 1) * (before + now);   //@ add
    before = now;                                      //@ move
    now = next;                                        //@ move
  }
  return now;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never lets two neighbours be alike',
      js: `
function countChains(beads, colours) {
  let ways = colours;
  for (let i = 1; i < beads; i++) ways *= colours - 1;
  return ways;
}
`,
    },
    {
      name: 'Lets a pair grow by its own colour',
      js: `
function countChains(beads, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < beads; i++) {
    const all = alike + different;
    alike = all;
    different = all * (colours - 1);
  }
  return alike + different;
}
`,
    },
    {
      name: 'Counts all colours as different',
      js: `
function countChains(beads, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < beads; i++) {
    const longer = (alike + different) * colours;
    alike = different;
    different = longer;
  }
  return alike + different;
}
`,
    },
    {
      name: 'Begins with two beads',
      js: `
function countChains(beads, colours) {
  let before = colours, now = colours * colours;
  for (let i = 3; i <= beads; i++) [before, now] = [now, (colours - 1) * (before + now)];
  return now;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'Up to 12 beads every answer fits into 32 bits, so only longer chains with many colours show it.',
      js: `
function countChains(beads, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < beads; i++) [alike, different] = [different, ((alike + different) * (colours - 1)) | 0];
  return (alike + different) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forbidding every pair', text: 'The rule is about three in a row. Two neighbours in one colour are fine, so “each bead differs from the one before” counts far too few.', wrong: 'Never lets two neighbours be alike', shows: { beads: 4, colours: 2 } },
    { title: 'Letting a pair grow by its own colour', text: 'Only a chain whose last two beads differ may get one more in the same colour. If all chains may, the rule is gone and every row of colours is counted.', wrong: 'Lets a pair grow by its own colour', shows: { beads: 3, colours: 1 } },
    { title: 'Taking k colours for “another colour”', text: 'Another colour than on the last bead leaves k − 1 choices. With k, the same colour is counted once more, although it has its own group already.', wrong: 'Counts all colours as different', shows: { beads: 2, colours: 2 } },
    { title: 'Forgetting the single bead', text: 'A formula that begins with the counts for one and two beads has to return the first one when there is just one bead. Without this case the answer is k · k.', wrong: 'Begins with two beads', shows: { beads: 1, colours: 3 } },
  ],
  questions: [
    { q: 'Why does a single bead count as “different”?', a: 'Because the next bead may have the same colour. What the group really says is whether the last colour may follow once more, and after a single bead it may.' },
    { q: 'What changes if three in a row are allowed, but not four?', a: 'Then a block has one, two or three beads, and the chains for n are (k − 1) times the three counts before it. With groups you need three of them: the last block has length one, two or three.' },
    { q: 'What if the chain is closed to a ring?', a: 'Then the last block can join the first one, so the simple cut does not work any more. Fix the length and colour of the first block, count the rest as here, and leave out the chains whose ends would join to three or more. If turned rings count as the same one, it gets harder still.' },
    { q: 'How do the numbers grow?', a: 'With two colours each length has 1.62 times as many chains as the one before, like the Fibonacci numbers. With six colours it is about 5.85 times, a little less than the 6 you would have without the rule.' },
  ],
  related: ['ways-to-climb-the-stairs', 'paint-a-row-of-houses', 'ways-to-read-digits-as-letters'],
}
