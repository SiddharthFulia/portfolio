const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
// Words of these lengths, again and again: with width 10 the cheapest way has more lines than needed.
const ORDER = [5, 4, 2, 7, 1, 2, 7, 2]
const sizeOf = (line) => line.join(' ').length
const inQuotes = (line) => `“${line.join(' ')}”`
const places = (n) => (n === 1 ? '1 place' : `${n} places`)
// The card as it is typed, one cell for each place. Free places at the end of a line are red, those of a last line are grey.
const typed = (lines, width, closed = false) => {
  const end = (line, r) => range(sizeOf(line), width).map((c) => [r, c])
  return {
    rows: lines.length ? lines.map((line) => [...line.join(' ').padEnd(width)].map((c) => (c === ' ' ? '' : c))) : [Array(width).fill('')],
    tone: { bad: lines.flatMap((line, r) => (closed && r === lines.length - 1 ? [] : end(line, r))), gone: closed ? end(lines.at(-1), lines.length - 1) : [] },
  }
}
const squares = (lines, width) => lines.slice(0, -1).map((line) => (width - sizeOf(line)) ** 2)

export default {
  rank: 19014,
  title: 'Lines of a paragraph with even edges',
  known: ['word wrap', 'minimum raggedness'],
  also: ['word wrap problem', 'text justification with least cost', 'break text into lines'],
  level: 'medium',
  sections: ['strings', 'dp-grids'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'You type an invitation and want its right edge as even as possible. Where should each line end?',

  task: [
    'You type an invitation on an old typewriter. A line has room for `width` letters, and a space takes as much room as a letter. The `words` have to stay in their order. Inside a line there is one space between two words, and no word is ever cut.',
    'Lines that stop early make the right edge look torn. A line with `f` free places at its end costs f · f, so one wide gap is worse than two narrow ones. The last line may stop anywhere and costs nothing.',
    'Return the lowest cost for the whole text.',
  ],
  call: {
    name: 'leastCost',
    takes: {
      words: { type: 'string[]', label: 'Words in their order', least: 1, upTo: 5000, most: 7 },
      width: { type: 'int', label: 'Places in a line', min: 1, max: 100, most: 9 },
    },
    gives: 'int',
    valid: ({ words, width }) => (words.some((w) => !/^[a-z]+$/.test(w)) ? 'A word is made of small letters from a to z, at least one of them.' : words.some((w) => w.length > width) ? 'Each word has to fit into a line.' : undefined),
  },
  examples: [
    { in: { words: ['come', 'to', 'the', 'lake', 'on', 'sunday'], width: 8 }, out: 21, why: 'The lines are come, to the, lake on and sunday. They leave 4, 2 and 1 places free, which costs 16 + 4 + 1. The last line is free of charge.' },
    { in: { words: ['no', 'dogs', 'no', 'drones'], width: 9 }, out: 4, why: 'The first line is no dogs with 2 free places. With the next no it would need 10 places, one too many.' },
    { in: { words: ['we', 'sing'], width: 9 }, out: 0, why: 'Everything fits into one line. That is also the last line, so its 2 free places cost nothing.' },
  ],
  limits: [
    { is: '1 to 5,000 words', so: 'Between two words there is a space or a new line. Trying both everywhere doubles the work with each word.' },
    { is: 'A line has 1 to 100 places, and each word fits in', so: 'A line holds 50 words at most, so for a line that ends at a given word there are at most 50 places to begin.' },
  ],
  hints: [
    'Type sample 1 and put as many words into each line as fit. Which line gets expensive, and which earlier line could have helped it?',
    'Suppose the line that ends with a certain word begins with “lake”. Does the cost of this line depend on how the words before “lake” were broken?',
    'So work out for the first 1, 2, 3 … words what they cost at least. For each of these, try every word the newest line can begin with.',
  ],
  asks: {
    views: { words: { type: 'set', label: 'words, in this order' }, card: { type: 'grid', look: 'map', label: 'the card, 8 places in a line' } },
    *steps({ words, width }) {
      const draw = (say, lines, closed) => ({ say, words: { cells: words }, card: typed(lines, width, closed) })
      yield draw('Six words in a fixed order. A line of the card has 8 places.', [], false)
      yield draw('“come to” takes 7 places, because the space counts. 1 place stays free, and that costs 1 · 1.', [words.slice(0, 2)], false)
      yield draw('“on” is alone in its line, since “on sunday” needs 9 places. 6 free places cost 36.', [words.slice(0, 2), words.slice(2, 4), words.slice(4, 5)], false)
      yield draw('The last line costs nothing, however short it is. This card costs 1 + 0 + 36 = 37.', [words.slice(0, 2), words.slice(2, 4), words.slice(4, 5), words.slice(5)], true)
      yield draw('These lines cost 16 + 4 + 1 = 21. Nothing is cheaper, so return 21.', [words.slice(0, 1), words.slice(1, 3), words.slice(3, 5), words.slice(5)], true)
    },
  },
  hidden: [
    { name: 'A single word', in: { words: ['tickets'], width: 9 }, breaks: 'Charging every line. This one leaves 2 places free, but it is the last line, and that one costs nothing.', catches: ['Charges the last line as well'] },
    { name: 'Exactly as wide as the line', in: { words: ['not', 'yet', 'a', 'pilot'], width: 9 }, breaks: 'Wanting a space behind the last word of a line. “not yet a” takes all 9 places, and then nothing has to be paid.', catches: ['Wants a space behind the last word too'] },
    { name: 'One place too many', in: { words: ['hot', 'soup', 'ready'], width: 7 }, breaks: 'Adding up the letters only. “hot” and “soup” have 7, but with the space between them they need 8 places.', catches: ['Forgets the spaces'] },
    { name: 'Pay early, save later', in: { words: ['may', 'i', 'go', 'home'], width: 6 }, breaks: 'Filling the first line as far as it goes. “may i” is nearly full, and then “go” is left alone with 4 free places.', catches: ['Fills each line as far as it can'] },
    { name: 'A short last line', in: { words: ['so', 'am', 'i'], width: 5 }, breaks: 'Filling the lines from the last one backwards. “am i” fits, but then “so” stands alone with 3 free places.', catches: ['Fills the lines from the last one backwards'] },
    { name: 'Two narrow gaps or one wide', in: { words: ['to', 'be', 'or', 'not', 'here'], width: 7 }, breaks: 'Adding up the free places themselves. Only their squares make a wide gap dearer than two narrow ones.', catches: ['Adds up the free places without squares'] },
    { name: 'One line more costs less', in: { words: ['please', 'do', 'not', 'worry', 'i', 'am', 'never', 'ill'], width: 9 }, want: () => 23, breaks: 'Looking for the fewest lines first. Four lines cost 25. Five lines with “please”, “do not”, “worry i”, “am never” and “ill” cost only 23.', catches: ['Takes the fewest lines first'] },
    { name: 'One letter in a line', in: { words: ['a', 'b', 'c', 'd'], width: 1 }, breaks: 'Expecting at least two places in a line. Each letter fills its line here, and the cost is 0.' },
    { name: 'Sixteen words, one line more', make: (r) => ({ words: [...ORDER, ...ORDER].map((length) => r.word(length, LETTERS)), width: 10 }), want: () => 49, breaks: 'The same slip with more words. With the fewest lines the cost is 72, and with one line more it is 49.', catches: ['Takes the fewest lines first'] },
    { name: 'Most words, one letter each', size: 5000, make: (r, n) => ({ words: Array(n).fill('a'), width: 100 }), want: ({ words }) => Math.ceil(words.length / 50) - 1, breaks: 'Trying every way to break. 50 letters with their spaces take 99 places, so each line but the last has 1 free, and there are 100 lines.', catches: ['every-line', 'Forgets the spaces'] },
    { name: 'Most words, each in its own line', size: 5000, make: (r, n) => ({ words: Array.from({ length: n }, () => r.word(51, LETTERS)), width: 100 }), want: ({ words }) => (words.length - 1) * 2401, breaks: 'A function that calls itself once for each line. There are 5,000 lines of one word with 49 free places, and Python stops after 1,000 calls.', catches: ['every-line: python', 'Charges the last line as well'] },
    { name: 'Most words, by chance', size: 5000, make: 'random', breaks: 'Filling each line as far as it goes, and trying all ways. The free places differ from line to line, and small savings add up.', catches: ['every-line', 'Fills each line as far as it can', 'Fills the lines from the last one backwards'] },
    { name: 'Most words, where more lines cost less', size: 5000, make: (r, n) => ({ words: Array.from({ length: n }, (_, i) => r.word(ORDER[i % ORDER.length], LETTERS)), width: 10 }), breaks: 'Comparing the number of lines before the cost. Over the whole text the fewest lines cost more than twice as much as the best ones.', catches: ['every-line', 'Takes the fewest lines first'] },
    { name: 'Most words, short and long in turn', size: 5000, make: (r, n) => ({ words: Array.from({ length: n }, (_, i) => r.word(i % 3 ? r.int(1, 4) : r.int(30, 60), LETTERS)), width: 100 }), breaks: 'Giving the long words what is left. A line that is not quite full often makes room for the next long word.', catches: ['every-line', 'Fills each line as far as it can'] },
  ],
  random: (r, n = null) => {
    const width = n ? 100 : r.int(4, 9)
    return { words: Array.from({ length: n ?? r.int(1, 7) }, () => r.word(r.int(1, n ? 12 : r.pick([2, 4, width])), LETTERS)), width }
  },
  worst: (n) => ({ words: Array(n).fill('ab'), width: 11 }),

  approaches: [
    {
      id: 'every-line',
      name: 'Try every end for the first line',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Between two words there is a space or a new line. While many words fit into a line, each further word doubles the number of ways: over a million for 21 short words.',
      idea: [
        'The first line can hold one word, or two, or as many as fit. Take each of these in turn, add what it costs, and let the same function break the words behind it.',
        'If all words that are left fit into one line, they are the last line and cost nothing.',
      ],
      right: 'Each way to break the text has a first line, and that one is tried. What comes behind it is a shorter text with the same rule, so by the same reason all its ways are tried too. The smallest of all costs comes back.',
      use: 'To understand the task, and for a card with up to about 20 words.',
      views: { card: { type: 'grid', look: 'map', label: 'the card of this try' }, tries: { type: 'row', label: 'cost of each try', index: false } },
      *steps({ words, width }) {
        const n = words.length, tries = [], best = { cost: Infinity }
        const all = (from) => {
          if (from === n) return [[]]
          const found = []
          for (let end = from + 1; end <= n && sizeOf(words.slice(from, end)) <= width; end++) for (const rest of all(end)) found.push([words.slice(from, end), ...rest])
          return found
        }
        for (const lines of all(0)) {
          const paid = squares(lines, width), cost = paid.reduce((a, b) => a + b, 0), better = cost < best.cost
          tries.push(cost)
          if (better) Object.assign(best, { cost, lines })
          const sum = paid.length > 1 ? `${paid.join(' + ')} = ${cost}` : paid.length ? `${cost}` : 'nothing'
          const first = tries.length === 1 ? 'Each line gets one word at first. ' : ''
          yield { at: ['line', 'last'], say: `${first}The lines ${lines.map(inQuotes).join(', ')} cost ${sum}.${better && tries.length > 1 ? ' That is the lowest so far.' : ''}`.replace('The lines “', lines.length === 1 ? 'The line “' : 'The lines “'), vars: { lowest: best.cost }, card: typed(lines, width, true), tries: { cells: tries.slice(-8), tone: { now: [Math.min(tries.length, 8) - 1] } } }
        }
        const first = Math.max(0, tries.indexOf(best.cost) - 7)
        yield { at: [], say: `All ${tries.length} ways are tried. The lowest cost is ${best.cost}.`, vars: { lowest: best.cost }, card: typed(best.lines, width, true), tries: { cells: tries.slice(first, first + 8), tone: { good: [tries.indexOf(best.cost) - first] } } }
        return best.cost
      },
      code: {
        python: `
def least_cost(words, width):
    def rest(begin):
        used, best = -1, float("inf")
        for end in range(begin, len(words)):
            used += 1 + len(words[end])
            if used > width:
                return best
            best = min(best, (width - used) ** 2 + rest(end + 1))  #@ line
        return 0                                       #@ last
    return rest(0)
`,
        js: `
function leastCost(words, width) {
  function rest(begin) {
    let used = -1, best = Infinity;
    for (let end = begin; end < words.length; end++) {
      used += 1 + words[end].length;
      if (used > width) return best;
      best = Math.min(best, (width - used) ** 2 + rest(end + 1));  //@ line
    }
    return 0;                                          //@ last
  }
  return rest(0);
}
`,
        java: `
class Solution {
  static int leastCost(String[] words, int width) {
    return rest(words, width, 0);
  }

  static int rest(String[] words, int width, int begin) {
    int used = -1, best = Integer.MAX_VALUE;
    for (int end = begin; end < words.length; end++) {
      used += 1 + words[end].length();
      if (used > width) return best;
      int free = width - used;
      best = Math.min(best, free * free + rest(words, width, end + 1));  //@ line
    }
    return 0;                                          //@ last
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <string>
#include <vector>
using namespace std;

int rest(const vector<string>& words, int width, int begin) {
  int used = -1, best = INT_MAX;
  for (int end = begin; end < (int)words.size(); end++) {
    used += 1 + words[end].size();
    if (used > width) return best;
    int free = width - used;
    best = min(best, free * free + rest(words, width, end + 1));  //@ line
  }
  return 0;                                            //@ last
}

int leastCost(vector<string> words, int width) {
  return rest(words, width, 0);
}
`,
      },
    },
    {
      id: 'open-line',
      name: 'Remember how full the open line is',
      time: 'O(n · w)', space: 'O(w)', growth: false,
      cost: 'For each word all fillings of the open line are looked at, and there are w of them. For 5,000 words and 100 places that is half a million steps.',
      idea: [
        'Follow the typewriter word by word. For the words still to come it does not matter how the lines above were broken. It only matters how many places of the open line are used.',
        'So keep the lowest cost of the finished lines for each possible filling. The next word either goes behind the open line, if it still fits, and costs nothing yet. Or it begins a new line, and then the old one has to be paid.',
        'After the last word the open line is the last line of the card. It is not paid, so the smallest entry is the answer.',
      ],
      right: 'Two cards with the same words and an equally full open line can go on in exactly the same ways, at the same price. So only the cheaper one can become the best, and the other may be forgotten. Each next word has just two places to go, and both are followed.',
      use: 'When the words come in one by one and nobody knows how many there will be. It needs no look back at older words.',
      views: { table: { type: 'grid', label: 'places used in the open line, lines above paid' } },
      *steps({ words, width }) {
        const n = words.length, rows = words.map(() => Array(width).fill(''))
        const draw = (at, say, tone = {}, arrows = []) => ({ at, say, vars: {}, table: { rows: rows.map((row) => [...row]), left: words, top: range(1, width + 1), tone, arrows } })
        let cost = new Map([[words[0].length, 0]])
        rows[0][words[0].length - 1] = 0
        yield draw('begin', `${inQuotes([words[0]])} opens the first line and uses ${places(words[0].length)}. No line is paid yet.`, { now: [[0, words[0].length - 1]] })
        for (let i = 1; i < n; i++) {
          const size = words[i].length, next = new Map(), on = [...cost].filter(([used]) => used + 1 + size <= width)
          const paid = [...cost].map(([used, c]) => [c + (width - used) ** 2, used, c]), [least, by] = paid.reduce((a, b) => (b[0] < a[0] ? b : a))
          for (const [used, c] of on) next.set(used + 1 + size, c)
          next.set(size, least)
          for (const [used, c] of next) rows[i][used - 1] = c
          const sums = paid.sort((a, b) => a[1] - b[1]).map(([, used, c]) => `${c} + ${(width - used) ** 2}`)
          const behind = on.length ? `${inQuotes([words[i]])} fits behind ${on.map(([used]) => used).join(' or ')} places and costs nothing yet.` : `${inQuotes([words[i]])} fits behind none of the open lines.`
          yield draw([...(on.length ? ['behind'] : []), 'below'], `${behind} In a new line: ${sums.length > 1 ? `the least of ${sums.join(', ')} is ${least}` : `${sums[0]} = ${least}`}.`, { now: [...next.keys()].map((used) => [i, used - 1]), gone: range(0, i - 1).flatMap((r) => range(0, width).map((c) => [r, c])) }, [...on.map(([used]) => [[i - 1, used - 1], [i, used + size]]), [[i - 1, by - 1], [i, size - 1]]])
          cost = next
        }
        const answer = Math.min(...cost.values()), at = [...cost].find(([, c]) => c === answer)[0]
        yield draw('end', `No word is left, so the open line is the last one and stays free of charge. The smallest entry of this row is ${answer}.`, { good: [[n - 1, at - 1]] })
        return answer
      },
      code: {
        python: `
def least_cost(words, width):
    none = float("inf")
    cost = [none] * (width + 1)
    cost[len(words[0])] = 0                            #@ begin
    for word in words[1:]:
        size = len(word)
        following = [none] * (width + 1)
        for used in range(1, width + 1):
            if cost[used] == none:
                continue
            if used + 1 + size <= width:
                following[used + 1 + size] = cost[used]  #@ behind
            broken = cost[used] + (width - used) ** 2    #@ below
            following[size] = min(following[size], broken)  #@ below
        cost = following
    return min(cost)                                   #@ end
`,
        js: `
function leastCost(words, width) {
  let cost = new Array(width + 1).fill(Infinity);
  cost[words[0].length] = 0;                           //@ begin
  for (let i = 1; i < words.length; i++) {
    const size = words[i].length;
    const following = new Array(width + 1).fill(Infinity);
    for (let used = 1; used <= width; used++) {
      if (cost[used] === Infinity) continue;
      if (used + 1 + size <= width) {
        following[used + 1 + size] = cost[used];       //@ behind
      }
      const broken = cost[used] + (width - used) ** 2;   //@ below
      following[size] = Math.min(following[size], broken);  //@ below
    }
    cost = following;
  }
  return Math.min(...cost);                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int leastCost(String[] words, int width) {
    int none = Integer.MAX_VALUE;
    int[] cost = new int[width + 1];
    Arrays.fill(cost, none);
    cost[words[0].length()] = 0;                       //@ begin
    for (int i = 1; i < words.length; i++) {
      int size = words[i].length();
      int[] following = new int[width + 1];
      Arrays.fill(following, none);
      for (int used = 1; used <= width; used++) {
        if (cost[used] == none) continue;
        if (used + 1 + size <= width) {
          following[used + 1 + size] = cost[used];     //@ behind
        }
        int broken = cost[used] + (width - used) * (width - used);  //@ below
        following[size] = Math.min(following[size], broken);        //@ below
      }
      cost = following;
    }
    return Arrays.stream(cost).min().getAsInt();       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <string>
#include <vector>
using namespace std;

int leastCost(vector<string> words, int width) {
  const int none = INT_MAX;
  vector<int> cost(width + 1, none);
  cost[words[0].size()] = 0;                           //@ begin
  for (int i = 1; i < (int)words.size(); i++) {
    int size = words[i].size();
    vector<int> following(width + 1, none);
    for (int used = 1; used <= width; used++) {
      if (cost[used] == none) continue;
      if (used + 1 + size <= width) {
        following[used + 1 + size] = cost[used];       //@ behind
      }
      int broken = cost[used] + (width - used) * (width - used);  //@ below
      following[size] = min(following[size], broken);             //@ below
    }
    cost = following;
  }
  return *min_element(cost.begin(), cost.end());       //@ end
}
`,
      },
    },
    {
      id: 'newest-line',
      name: 'Ask where the newest line begins',
      time: 'O(n · w)', space: 'O(n)', growth: false,
      cost: 'For each word its line is read backwards until it is full, and 100 places hold at most 50 words. So 5,000 words take about 250,000 steps.',
      idea: [
        'Take the first few words of the text as if each of their lines had to be paid. The newest line ends with the last of these words. It can begin with the same word, or with the one before it, and so on until the line is full.',
        'For each of these beginnings the price is known: the free places of this line squared, plus the lowest cost of all words in front of it. That second number was worked out earlier. Keep the smallest sum.',
        'Only for the whole text the newest line is the last one, and its free places cost nothing.',
      ],
      right: 'In the cheapest card the newest line begins somewhere, and this beginning is tried. The words in front of it have to be broken as cheaply as possible on their own, because nothing about them changes the price of this line. That is exactly the number in the table. A line that is full can’t get more words, so nothing is missed by stopping there.',
      use: 'Here it is the usual way, and the lines themselves are easy to get from it. The same question, where does the newest piece begin, solves many tasks about cutting a row.',
      views: { best: { type: 'row', label: 'lowest cost of the first 0, 1, 2 … words' }, card: { type: 'grid', look: 'map', label: 'the best card for these words' } },
      *steps({ words, width }) {
        const n = words.length, best = [0], from = [0]
        const card = (end) => (end ? [...card(from[end]), words.slice(from[end], end)] : [])
        const last = (end) => { const { rows, tone } = typed(card(end), width, end === n), r = rows.length - 1; return { rows, tone: { ...tone, now: range(0, sizeOf(words.slice(from[end], end))).map((c) => [r, c]) } } }
        const shown = () => range(0, n + 1).map((i) => best[i] ?? '')
        yield { at: 'begin', say: 'Without any words there are no lines, and nothing has to be paid.', vars: {}, best: { cells: shown(), tone: { now: [0] } }, card: typed([], width) }
        for (let end = 1; end <= n; end++) {
          const tries = []
          let begin = end - 1
          for (; begin >= 0 && sizeOf(words.slice(begin, end)) <= width; begin--) {
            const free = end === n ? 0 : width - sizeOf(words.slice(begin, end)), sum = best[begin] + free ** 2
            tries.push(`${inQuotes(words.slice(begin, end))} for ${best[begin]} + ${free ** 2}`)
            if (!(sum >= best[end])) { best[end] = sum; from[end] = begin }
          }
          const told = `${end === n ? 'The last line is free of charge. It can' : 'The newest line can'} ${tries.length > 1 ? '' : 'only '}be ${tries.join(' or ')}.`
          yield {
            at: ['line', ...(begin >= 0 ? ['full'] : [])], say: `${told} ${tries.length > 1 ? `The least is ${best[end]}.` : `That makes ${best[end]}.`}`, vars: { end },
            best: { cells: shown(), tone: { now: [end], pair: [from[end]] } }, card: last(end),
          }
        }
        yield { at: 'end', say: `All words are typed. The lowest cost is ${best[n]}.`, vars: { end: n }, best: { cells: shown(), tone: { good: [n] } }, card: typed(card(n), width, true) }
        return best[n]
      },
      code: {
        python: `
def least_cost(words, width):
    n = len(words)
    best = [0] + [float("inf")] * n                    #@ begin
    for end in range(1, n + 1):
        used = -1
        for begin in range(end - 1, -1, -1):
            used += 1 + len(words[begin])              #@ line
            if used > width:
                break                                  #@ full
            free = 0 if end == n else width - used     #@ line
            best[end] = min(best[end], best[begin] + free * free)  #@ line
    return best[n]                                     #@ end
`,
        js: `
function leastCost(words, width) {
  const n = words.length;
  const best = [0];                                    //@ begin
  for (let end = 1; end <= n; end++) {
    let used = -1;
    best[end] = Infinity;
    for (let begin = end - 1; begin >= 0; begin--) {
      used += 1 + words[begin].length;                 //@ line
      if (used > width) break;                         //@ full
      const free = end === n ? 0 : width - used;       //@ line
      best[end] = Math.min(best[end], best[begin] + free * free);  //@ line
    }
  }
  return best[n];                                      //@ end
}
`,
        java: `
class Solution {
  static int leastCost(String[] words, int width) {
    int n = words.length;
    int[] best = new int[n + 1];                       //@ begin
    for (int end = 1; end <= n; end++) {
      int used = -1;
      best[end] = Integer.MAX_VALUE;
      for (int begin = end - 1; begin >= 0; begin--) {
        used += 1 + words[begin].length();             //@ line
        if (used > width) break;                       //@ full
        int free = end == n ? 0 : width - used;        //@ line
        best[end] = Math.min(best[end], best[begin] + free * free);  //@ line
      }
    }
    return best[n];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <string>
#include <vector>
using namespace std;

int leastCost(vector<string> words, int width) {
  int n = words.size();
  vector<int> best(n + 1, 0);                          //@ begin
  for (int end = 1; end <= n; end++) {
    int used = -1;
    best[end] = INT_MAX;
    for (int begin = end - 1; begin >= 0; begin--) {
      used += 1 + words[begin].size();                 //@ line
      if (used > width) break;                         //@ full
      int free = end == n ? 0 : width - used;          //@ line
      best[end] = min(best[end], best[begin] + free * free);  //@ line
    }
  }
  return best[n];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills each line as far as it can',
      js: `
function leastCost(words, width) {
  let used = words[0].length, cost = 0;
  for (let i = 1; i < words.length; i++) {
    if (used + 1 + words[i].length <= width) {
      used += 1 + words[i].length;
    } else {
      cost += (width - used) ** 2;
      used = words[i].length;
    }
  }
  return cost;
}
`,
    },
    {
      name: 'Charges the last line as well',
      js: `
function leastCost(words, width) {
  const best = [0];
  for (let end = 1; end <= words.length; end++) {
    let used = -1;
    best[end] = Infinity;
    for (let begin = end - 1; begin >= 0; begin--) {
      used += 1 + words[begin].length;
      if (used > width) break;
      best[end] = Math.min(best[end], best[begin] + (width - used) ** 2);
    }
  }
  return best[words.length];
}
`,
    },
    {
      name: 'Forgets the spaces',
      js: `
function leastCost(words, width) {
  const n = words.length, best = [0];
  for (let end = 1; end <= n; end++) {
    let used = 0;
    best[end] = Infinity;
    for (let begin = end - 1; begin >= 0; begin--) {
      used += words[begin].length;
      if (used > width) break;
      const free = end === n ? 0 : width - used;
      best[end] = Math.min(best[end], best[begin] + free * free);
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Wants a space behind the last word too',
      js: `
function leastCost(words, width) {
  const n = words.length, best = [0];
  for (let end = 1; end <= n; end++) {
    let used = 0;
    best[end] = Infinity;
    for (let begin = end - 1; begin >= 0; begin--) {
      used += words[begin].length + 1;
      if (used > width && begin < end - 1) break;
      const free = end === n ? 0 : width - used + 1;
      best[end] = Math.min(best[end], best[begin] + free * free);
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Adds up the free places without squares',
      js: `
function leastCost(words, width) {
  const n = words.length, best = [0];
  for (let end = 1; end <= n; end++) {
    let used = -1;
    best[end] = Infinity;
    for (let begin = end - 1; begin >= 0; begin--) {
      used += 1 + words[begin].length;
      if (used > width) break;
      const free = end === n ? 0 : width - used;
      best[end] = Math.min(best[end], best[begin] + free);
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Takes the fewest lines first',
      js: `
function leastCost(words, width) {
  const n = words.length, best = [[0, 0]];
  for (let end = 1; end <= n; end++) {
    let used = -1;
    best[end] = [Infinity, Infinity];
    for (let begin = end - 1; begin >= 0; begin--) {
      used += 1 + words[begin].length;
      if (used > width) break;
      const free = end === n ? 0 : width - used;
      const lines = best[begin][0] + 1, cost = best[begin][1] + free * free;
      if (lines < best[end][0] || (lines === best[end][0] && cost < best[end][1])) best[end] = [lines, cost];
    }
  }
  return best[n][1];
}
`,
    },
    {
      name: 'Fills the lines from the last one backwards',
      js: `
function leastCost(words, width) {
  let used = -1, cost = 0, last = true;
  for (let i = words.length - 1; i >= 0; i--) {
    if (used + 1 + words[i].length <= width) {
      used += 1 + words[i].length;
    } else {
      if (!last) cost += (width - used) ** 2;
      last = false;
      used = words[i].length;
    }
  }
  return last ? 0 : cost + (width - used) ** 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling each line as far as it goes', text: 'This gives the fewest lines, but not the most even edge. A full line can push a short word into a line of its own. Leaving one word out earlier costs a little and saves a lot.', wrong: 'Fills each line as far as it can', shows: { words: ['may', 'i', 'go', 'home'], width: 6 } },
    { title: 'Charging the last line', text: 'The table for the first few words charges every line, because more words follow. For the whole text the newest line is the last one and costs 0. This case needs its own branch.', wrong: 'Charges the last line as well', shows: { words: ['tickets'], width: 9 } },
    { title: 'Losing count of the spaces', text: 'A line of three words has two spaces, one less than words. Starting at −1 and adding 1 for each word gets this right. Without the spaces too many words seem to fit.', wrong: 'Forgets the spaces', shows: { words: ['hot', 'soup', 'ready'], width: 7 } },
    { title: 'A space at the end of the line', text: 'Counting one space for each word makes a line look one place longer than it is. Then a line that is filled exactly is thrown away.', wrong: 'Wants a space behind the last word too', shows: { words: ['not', 'yet', 'a', 'pilot'], width: 9 } },
  ],
  questions: [
    { q: 'How do I get the lines themselves?', a: 'Write down for each number of words which beginning of the newest line gave the least. At the end, go back from the whole text: the last line begins there, the line before it ends right in front, and so on.' },
    { q: 'Why are the free places squared?', a: 'So that the gaps get spread out. Two lines with 3 free places cost 18, one full line and one with 6 cost 36, although the sum of the gaps is the same.' },
    { q: 'When is it enough to fill each line?', a: 'When only the number of lines counts. Filling each line never needs more lines than any other way. With squares it can fail, as the first sample shows. Sometimes even one line more costs less, because it takes the place of one wide gap with several narrow ones.' },
    { q: 'Do real programs break lines like this?', a: 'Some do. TeX, used for printing books, looks at a whole paragraph and picks the breaks with the lowest total cost. Most browsers fill line by line, because that is quicker and the text may still change.' },
  ],
  related: ['can-a-text-be-cut-into-words', 'cut-into-the-fewest-palindromes', 'cheapest-tickets-for-travel-days', 'cut-a-row-into-pieces-pay-the-largest-of-each'],
}
