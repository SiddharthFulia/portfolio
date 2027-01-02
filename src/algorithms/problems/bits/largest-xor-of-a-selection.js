const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (xs) => Math.max(3, Math.max(...xs).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const ones = (x, width, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const xorAll = (xs) => xs.reduce((a, b) => a ^ b, 0)
// Numbers that look random and are the same each time
const mixed = (n, below) => { let x = 7; return range(0, n).map(() => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return 1 + ((x >> 7) ^ (x << 5 & 0x3fffffff)) % (below - 1) }) }

export default {
  rank: 635,
  title: 'Largest XOR of a selection',
  known: ['Linear basis', 'Gaussian elimination'],
  also: ['maximum xor subset', 'maximum subset xor', 'xor basis', 'highest xor of any numbers'],
  level: 'hard',
  tags: ['bit tricks', 'greedy', 'maths'],
  topics: [],
  about: 'Choose any numbers of a list, as many as you like, so that their XOR becomes as large as possible.',

  task: [
    'At a school fair stands a board with lamps worth 1, 2, 4, 8 and so on. At first all of them are dark. Below it are buttons, and each button flips a fixed group of lamps: those that are off go on, and those that are on go off. For each button, `buttons` holds the sum of the lamps it flips.',
    'You may press as many buttons as you like. The lamps that are on at the end, added up, are your points. Pressing the same button twice changes nothing, so each one is pressed once or not at all. Return the most points that are possible. In numbers: choose any of them so that their XOR, written `^`, is as large as possible.',
  ],
  call: {
    name: 'mostPoints',
    takes: { buttons: { type: 'int[]', label: 'Lamps of the buttons', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { buttons: [10, 13, 26, 3, 9] }, out: 30, why: 'Press 10, 13, 26 and 3: 10 ^ 13 is 7, 7 ^ 26 is 29, and 29 ^ 3 is 30. All five lamps, 31 points, cannot be reached.' },
    { in: { buttons: [12, 10, 6] }, out: 12, why: 'Two buttons together do the same as the third one: 10 ^ 6 is 12. So no selection makes more than 12.' },
    { in: { buttons: [1, 2, 4] }, out: 7, why: 'Each button has its own lamp. Press all three.' },
  ],
  limits: [
    { is: '1 to 100,000 buttons', so: 'Trying every selection is out of the question: already 40 buttons have more than a trillion of them.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'These are at most 30 lamps. So there are never more than 30 buttons that really bring something new.' },
  ],
  hints: [
    'Take two buttons that both flip the highest lamp. What does pressing both of them do? Could you replace one of the two by a button that does just this?',
    'Suppose only one single button flips the highest lamp, and it is on in the best result. Then this button has to be pressed. How can you turn any list of buttons into one like this?',
    'Keep at most one button for each highest lamp. When a new one comes and its place is taken, flip it by the one that is there. Its highest lamp goes off, so look at the next place.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'which lamps are flipped or on' } },
    *steps({ buttons }) {
      const draw = (say, shown, pressed, tone) => ({ say, bits: { rows: [...buttons.map((x) => bitsOf(x, 5)), shown === null ? Array(5).fill('') : bitsOf(shown, 5)], top: worthOf(5), left: [...buttons.map((_, i) => `button ${i + 1}`), 'board'], tone: { ...tone, now: pressed.flatMap((r) => ones(buttons[r], 5, r)) } } })
      yield draw('There are five buttons. A 1 is a lamp that this button flips. Button 1 flips the lamps 8 and 2, so its number is 10.', null, [0], {})
      yield draw('Press the buttons 1 and 2. Both flip the lamp 8: it goes on and off again. The lamps 4, 2 and 1 stay on, and that is 7.', 7, [0, 1], { good: ones(7, 5, 5) })
      yield draw('Button 3 as well: 7 ^ 26 is 29. Now four lamps are on.', 29, [0, 1, 2], { good: ones(29, 5, 5) })
      yield draw('And button 4. It puts out the lamp 1 and lights the lamp 2, which is worth more. That is 30.', 30, [0, 1, 2, 3], { good: ones(30, 5, 5) })
      yield draw('No selection makes more, so return 30. Pressing all five buttons gives only 23.', 23, [0, 1, 2, 3, 4], { bad: ones(23, 5, 5) })
    },
  },
  hidden: [
    { name: 'A single button', in: { buttons: [9] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The same button twice', in: { buttons: [6, 6] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The lamp 1 gets a keeper too', in: { buttons: [3, 1] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All together put everything out', in: { buttons: [5, 9, 12] }, breaks: 'Code that takes every lamp that some button flips.', catches: ['Takes every lamp that some button flips'] },
    { name: 'The highest lamp comes last', in: { buttons: [3, 5, 6, 17] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All have the same highest lamp', in: { buttons: [24, 20, 18, 17] }, breaks: 'Code that looks only at single buttons and pairs.', catches: ['Presses a button whenever it brings more points', 'Looks only at single buttons and pairs', 'Forgets a newcomer whose place is taken', 'Takes every lamp that some button flips'] },
    { name: 'The last keeper stays out', in: { buttons: [21, 9, 3] }, breaks: 'Code that looks only at single buttons and pairs.', catches: ['Looks only at single buttons and pairs'] },
    { name: 'Two flips before a place is free', in: { buttons: [28, 21, 11, 26] }, breaks: 'Code that presses a button whenever it brings more points.', catches: ['Presses a button whenever it brings more points', 'Forgets a newcomer whose place is taken', 'Takes every lamp that some button flips'] },
    { name: 'The largest numbers', in: { buttons: [1000000000, 999999999, 536870912] }, breaks: 'Code that takes every lamp that some button flips.', catches: ['Takes every lamp that some button flips'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that takes every lamp that some button flips.', catches: ['Takes every lamp that some button flips'], near: ['every-pattern: python, cpp'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Collect every pattern that can be reached” runs out of time here.', catches: ['every-pattern', 'Presses a button whenever it brings more points', 'Forgets a newcomer whose place is taken', 'Takes every lamp that some button flips'] },
  ],
  random(r, n) {
    if (!n) return { buttons: range(0, r.int(1, 5)).map(() => r.int(1, 31)) }
    // All buttons are made of the same eight, so that only 256 patterns exist
    const base = range(0, 8).map(() => r.int(1, 536870911))
    return { buttons: range(0, n).map(() => xorAll(base.filter(() => r.chance(0.5))) || base[0]) }
  },
  // Up to a million patterns early on, and the last buttons bring new lamps
  worst(n) {
    if (n < 30) return { buttons: mixed(n, 1000000000) }
    const many = n < 10000 ? 10 : 20, base = mixed(many, 536870912), picks = mixed(n - 9, 2 ** many)
    return { buttons: [...picks.map((p) => xorAll(base.filter((_, k) => (p >> k) & 1)) || base[0]), ...mixed(9, 268435456).map((x) => 536870912 + x)] }
  },

  approaches: [
    {
      id: 'every-pattern',
      name: 'Collect every pattern that can be reached',
      time: 'O(n · p)', space: 'O(p)', growth: false,
      cost: 'p is the number of different patterns on the board. Each new button can double it: 20 buttons can make a million patterns, and 30 buttons a billion.',
      idea: [
        'Begin with the dark board, the pattern 0. Then take the buttons one by one. Every pattern found so far can stay as it is, or the new button is pressed as well.',
        'A set keeps each pattern once. When all buttons are done, take the largest one.',
      ],
      right: 'It does not matter in which order buttons are pressed, only which ones. After each button the set holds the results of all selections of the buttons so far: those without the new one, and those with it.',
      use: 'For up to about 20 buttons, or when there are only few lamps.',
      views: { bits: { type: 'grid', label: 'one pattern, and what the button makes of it' }, found: { type: 'set', label: 'all patterns so far' } },
      *steps({ buttons }) {
        const width = widthOf(buttons), found = new Set([0]), blank = Array(width).fill('')
        const draw = (at, say, rows, tone, look) => ({ at, say, vars: {}, bits: { rows: range(0, 3).map((r) => (rows[r] === undefined ? blank : bitsOf(rows[r], width))), top: worthOf(width), left: ['before', 'button', 'after'], tone }, found: { cells: found, tone: { good: look } } })
        yield draw('begin', 'At first the board is dark. The only pattern so far is 0.', [], {}, [0])
        for (const [i, button] of buttons.entries()) {
          const old = [...found], from = old.at(-1), made = old.map((x) => x ^ button).filter((x) => !found.has(x))
          made.forEach((x) => found.add(x))
          yield draw('press', `Button ${i + 1} flips ${button}. ${from ? `For example, it turns ${from} into ${from ^ button}. ` : ''}${made.length ? `Now there are ${found.size} patterns.` : 'But each pattern it makes is there already: this button does nothing that the others cannot do.'}`, [from, button, from ^ button], { pair: ones(from, width, 0), now: ones(button, width, 1), good: ones(from ^ button, width, 2) }, made)
        }
        const best = Math.max(...found)
        yield draw('done', `All selections are in the set. The largest pattern is ${best}.`, [], {}, [best])
        return best
      },
      code: {
        python: `
def most_points(buttons):
    found = {0}                                   #@ begin
    for button in buttons:
        found |= {lamps ^ button for lamps in found}   #@ press
    return max(found)                             #@ done
`,
        js: `
function mostPoints(buttons) {
  const found = new Set([0]);                     //@ begin
  for (const button of buttons) {
    for (const lamps of [...found]) found.add(lamps ^ button);   //@ press
  }
  let best = 0;
  for (const lamps of found) best = Math.max(best, lamps);   //@ done
  return best;
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostPoints(int[] buttons) {
    Set<Integer> found = new HashSet<>();
    found.add(0);                                 //@ begin
    for (int button : buttons) {
      for (int lamps : new ArrayList<>(found)) found.add(lamps ^ button);   //@ press
    }
    return Collections.max(found);                //@ done
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

int mostPoints(const vector<int>& buttons) {
  set<int> found = {0};                           //@ begin
  for (int button : buttons) {
    const vector<int> before(found.begin(), found.end());
    for (int lamps : before) found.insert(lamps ^ button);   //@ press
  }
  return *found.rbegin();                         //@ done
}
`,
      },
    },
    {
      id: 'column-by-column',
      name: 'Clean up column by column',
      time: 'O(n · b)', space: 'O(n)', growth: false,
      cost: 'b is the number of lamps, 30 here. For each lamp you go through all buttons twice: once to find a keeper, and once to flip the others.',
      idea: [
        'The trouble is that several buttons flip the same lamp. So change the buttons until the highest lamp belongs to only one of them. Pick one that flips it, call it the keeper, and flip all others that have this lamp by the keeper too. Then do the same with the next lamp, using only buttons that are not keepers yet.',
        'In the end each keeper has a lamp that nobody else flips. Press all keepers, and all these lamps are on.',
      ],
      right: [
        'Nothing is lost by the change. Instead of the buttons a and b you now have a and a ^ b. Press these two together and you get b back, because a ^ a is 0. So exactly the same patterns can be reached as before.',
        'And why all keepers? Leave some out, and look at the one furthest to the left among them. Its own lamp stays dark, for no other keeper can light it. This lamp is worth more than all lamps to the right of it together, and to the left of it nothing has changed. So the points are fewer.',
      ],
      use: 'When all numbers are there at once. The same clean-up solves systems of equations, and there it is called Gaussian elimination.',
      views: { bits: { type: 'grid', label: 'one row for each button, as it is now' } },
      *steps({ buttons }) {
        const width = widthOf(buttons), worth = worthOf(width), n = buttons.length, rows = [...buttons], used = Array(n).fill(false)
        const draw = (at, say, tone, best = null) => ({ at, say, vars: {}, bits: { rows: [...rows.map((x) => bitsOf(x, width)), best === null ? Array(width).fill('') : bitsOf(best, width)], top: worth, left: [...rows, 'points'], tone } })
        const kept = (but) => range(0, n).filter((r) => used[r] && r !== but).flatMap((r) => ones(rows[r], width, r))
        yield draw('begin', `Each row is a button, and a 1 is a lamp it flips. Go through the lamps from the left, and give each one a keeper.`, {})
        for (const [c, lamp] of worth.entries()) {
          const keeper = range(0, n).find((r) => !used[r] && rows[r] & lamp)
          if (keeper === undefined) {
            yield draw('none', `The lamp ${lamp}: ${rows.some((x) => x & lamp) ? 'only rows that are keepers already flip it. So it gets no keeper of its own.' : 'no row flips it, so it gets no keeper.'}`, { kept: kept(-1), bad: range(0, n).filter((r) => !used[r]).map((r) => [r, c]) })
            continue
          }
          used[keeper] = true
          const others = range(0, n).filter((r) => r !== keeper && rows[r] & lamp)
          yield draw('pick', `The lamp ${lamp}: the row ${rows[keeper]} flips it and becomes its keeper. ${others.length ? `${others.length === 1 ? 'One other row flips' : `${others.length} other rows flip`} it too, and that has to change.` : 'No other row has this lamp, so there is nothing to clean up.'}`, { kept: kept(keeper), now: ones(rows[keeper], width, keeper), bad: others.map((r) => [r, c]) })
          if (!others.length) continue
          const was = others.map((r) => rows[r])
          others.forEach((r) => { rows[r] ^= rows[keeper] })
          yield draw('flip', `Flip ${others.length === 1 ? 'it' : 'them'} by the keeper: ${listed(was.map((x, k) => `${x} becomes ${rows[others[k]]}`))}. Now the lamp ${lamp} belongs to one row only.`, { kept: kept(keeper).filter(([r]) => !others.includes(r)), now: ones(rows[keeper], width, keeper), pair: others.flatMap((r) => ones(rows[r], width, r)), good: others.map((r) => [r, c]) })
        }
        const best = xorAll(rows), keepers = range(0, n).filter((r) => used[r])
        yield draw('best', `Press ${keepers.length === 1 ? 'the keeper' : `all ${keepers.length} keepers`}. ${keepers.length < n ? 'The other rows have become 0. ' : ''}That makes ${best} points, and without one of the keepers it would be less.`, { kept: kept(-1), good: ones(best, width, n) }, best)
        return best
      },
      code: {
        python: `
def most_points(buttons):
    rows = list(buttons)                          #@ begin
    used = [False] * len(rows)
    for place in range(29, -1, -1):
        lamp, keeper = 1 << place, -1
        for i, row in enumerate(rows):
            if row & lamp and not used[i]:
                keeper = i
                break
        if keeper < 0:
            continue                              #@ none
        used[keeper] = True                       #@ pick
        for i in range(len(rows)):
            if i != keeper and rows[i] & lamp:
                rows[i] ^= rows[keeper]           #@ flip
    best = 0
    for row in rows:
        best ^= row                               #@ best
    return best
`,
        js: `
function mostPoints(buttons) {
  const rows = [...buttons];                      //@ begin
  const used = rows.map(() => false);
  for (let place = 29; place >= 0; place--) {
    const lamp = 1 << place;
    let keeper = 0;
    while (keeper < rows.length && (used[keeper] || (rows[keeper] & lamp) === 0)) keeper++;
    if (keeper === rows.length) continue;         //@ none
    used[keeper] = true;                          //@ pick
    for (let i = 0; i < rows.length; i++) {
      if (i !== keeper && (rows[i] & lamp) !== 0) {
        rows[i] ^= rows[keeper];                  //@ flip
      }
    }
  }
  let best = 0;
  for (const row of rows) best ^= row;            //@ best
  return best;
}
`,
        java: `
class Solution {
  static int mostPoints(int[] buttons) {
    int[] rows = buttons.clone();                 //@ begin
    boolean[] used = new boolean[rows.length];
    for (int place = 29; place >= 0; place--) {
      int lamp = 1 << place, keeper = 0;
      while (keeper < rows.length && (used[keeper] || (rows[keeper] & lamp) == 0)) keeper++;
      if (keeper == rows.length) continue;        //@ none
      used[keeper] = true;                        //@ pick
      for (int i = 0; i < rows.length; i++) {
        if (i != keeper && (rows[i] & lamp) != 0) {
          rows[i] ^= rows[keeper];                //@ flip
        }
      }
    }
    int best = 0;
    for (int row : rows) best ^= row;             //@ best
    return best;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostPoints(const vector<int>& buttons) {
  vector<int> rows = buttons;                     //@ begin
  const int n = rows.size();
  vector<bool> used(n, false);
  for (int place = 29; place >= 0; place--) {
    int lamp = 1 << place, keeper = 0;
    while (keeper < n && (used[keeper] || (rows[keeper] & lamp) == 0)) keeper++;
    if (keeper == n) continue;                    //@ none
    used[keeper] = true;                          //@ pick
    for (int i = 0; i < n; i++) {
      if (i != keeper && (rows[i] & lamp) != 0) {
        rows[i] ^= rows[keeper];                  //@ flip
      }
    }
  }
  int best = 0;
  for (int row : rows) best ^= row;               //@ best
  return best;
}
`,
      },
    },
    {
      id: 'a-keeper-for-each-place',
      name: 'Let each newcomer look for a free place',
      time: 'O(n · b)', space: 'O(b)', growth: false,
      cost: 'b is the number of lamps, 30 here. With each flip the highest lamp of a newcomer goes off, so there are at most 30 flips for one button. Only the keepers are stored, never more than 30 numbers.',
      idea: [
        'Prepare one place for each lamp. The button kept there is one whose highest lamp is just this one. A newcomer looks at its highest lamp. If the place is free, it stays there as the keeper.',
        'If the place is taken, flip the newcomer by the keeper. Both have the same highest lamp, so it goes off, and the rest looks at its new highest lamp. If nothing is left at all, the button can be replaced by others, and you can forget it.',
        'In the end go through the places from the highest one. Press a keeper if the points become more, and that is when its lamp is still dark.',
      ],
      right: [
        'Nothing is lost by a flip. Whoever has the keeper and the rest can press both and gets the newcomer back, because the keeper cancels itself out. So the keepers reach every pattern that all buttons together can reach.',
        'And from the highest place down there is no doubt. Only one keeper is left that can still change this lamp: all that come later have only lamps further right. To have it on is worth more than everything to the right of it together.',
      ],
      use: 'As the usual answer, also when the numbers come one at a time or do not fit into memory. The keepers tell more: whether a pattern can be reached, and how many there are.',
      views: { buttons: { type: 'row', label: 'the buttons' }, bits: { type: 'grid', label: 'a place for each highest lamp' } },
      *steps({ buttons }) {
        const width = widthOf(buttons), worth = worthOf(width), keepers = Array(width).fill(0), blank = Array(width).fill('')
        const draw = (at, say, i, last, name, vars, tone) => ({ at, say, vars, buttons: { cells: buttons, at: i < buttons.length ? { new: i } : {}, tone: { kept: range(0, i), now: i < buttons.length ? [i] : [] } }, bits: { rows: [...keepers.map((x) => (x ? bitsOf(x, width) : blank)), last === null ? blank : bitsOf(last, width)], top: worth, left: [...worth.map((w) => `for ${w}`), name], tone } })
        const kept = (but) => keepers.flatMap((x, r) => (x && r !== but ? ones(x, width, r) : [])), high = (x) => width - x.toString(2).length
        yield draw('begin', `One place is ready for each lamp. The code has 30, and the ${width} needed here ${width === 1 ? 'is' : 'are'} drawn. A button may stay at the place of its highest lamp.`, 0, null, 'new', {}, {})
        for (const [i, button] of buttons.entries()) {
          let rest = button, flips = 0
          yield draw('take', `Button ${i + 1} comes with ${button}. Its highest lamp is ${worth[high(rest)]}, and this place is ${keepers[high(rest)] ? `taken by ${keepers[high(rest)]}` : 'free'}.`, i, rest, 'new', { rest }, { kept: kept(-1), now: ones(rest, width, width) })
          while (rest > 0) {
            const r = high(rest), keeper = keepers[r]
            if (!keeper) {
              keepers[r] = rest
              yield draw('keep', `${flips ? `The highest lamp is ${worth[r]} now, and this place is free. ` : ''}So ${rest} stays here and becomes the keeper for ${worth[r]}.`, i, null, 'new', { rest }, { kept: kept(r), good: ones(rest, width, r) })
              break
            }
            const was = rest
            rest ^= keeper
            flips++
            yield draw('flip', `Flip ${was} by the keeper ${keeper}. The lamp ${worth[r]} goes off, and ${rest} is left. ${rest ? `Nothing is lost: ${keeper} ^ ${rest} is ${was} again.` : `So the keepers can do all that button ${i + 1} does. Forget it.`}`, i, rest, 'new', { rest }, { kept: kept(r), pair: ones(keeper, width, r), now: ones(rest, width, width), bad: [[width, r]] })
          }
        }
        let best = 0
        for (const [r, keeper] of keepers.entries()) {
          if (!keeper) continue
          const next = best ^ keeper, more = next > best
          yield draw(more ? ['ask', 'press'] : 'ask', more ? `The keeper for ${worth[r]} turns ${best} into ${next}. The lamp ${worth[r]} goes on, so press it.` : `The keeper for ${worth[r]} would turn ${best} into ${next}. The lamp ${worth[r]} is on already and would go off, so leave it.`, buttons.length, more ? next : best, 'points', { best: more ? next : best }, { kept: kept(r), [more ? 'pair' : 'bad']: ones(keeper, width, r), good: ones(more ? next : best, width, width) })
          if (more) best = next
        }
        yield draw('done', `All places are done. The most that can be reached is ${best} points.`, buttons.length, best, 'points', { best }, { kept: kept(-1), good: ones(best, width, width) })
        return best
      },
      code: {
        python: `
def most_points(buttons):
    keepers = [0] * 30                            #@ begin
    for button in buttons:
        rest = button                             #@ take
        while rest > 0:
            place = rest.bit_length() - 1
            if keepers[place] == 0:
                keepers[place] = rest             #@ keep
                break
            rest ^= keepers[place]                #@ flip
    best = 0
    for keeper in reversed(keepers):
        if best ^ keeper > best:                  #@ ask
            best ^= keeper                        #@ press
    return best                                   #@ done
`,
        js: `
function mostPoints(buttons) {
  const keepers = Array(30).fill(0);              //@ begin
  for (const button of buttons) {
    let rest = button;                            //@ take
    while (rest > 0) {
      const place = 31 - Math.clz32(rest);
      if (keepers[place] === 0) {
        keepers[place] = rest;                    //@ keep
        break;
      }
      rest ^= keepers[place];                     //@ flip
    }
  }
  let best = 0;
  for (let place = 29; place >= 0; place--) {
    if ((best ^ keepers[place]) > best) {         //@ ask
      best ^= keepers[place];                     //@ press
    }
  }
  return best;                                    //@ done
}
`,
        java: `
class Solution {
  static int mostPoints(int[] buttons) {
    int[] keepers = new int[30];                  //@ begin
    for (int button : buttons) {
      int rest = button;                          //@ take
      while (rest > 0) {
        int place = 31 - Integer.numberOfLeadingZeros(rest);
        if (keepers[place] == 0) {
          keepers[place] = rest;                  //@ keep
          break;
        }
        rest ^= keepers[place];                   //@ flip
      }
    }
    int best = 0;
    for (int place = 29; place >= 0; place--) {
      if ((best ^ keepers[place]) > best) {       //@ ask
        best ^= keepers[place];                   //@ press
      }
    }
    return best;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostPoints(const vector<int>& buttons) {
  vector<int> keepers(30, 0);                     //@ begin
  for (int button : buttons) {
    int rest = button;                            //@ take
    while (rest > 0) {
      int place = 31 - __builtin_clz(rest);
      if (keepers[place] == 0) {
        keepers[place] = rest;                    //@ keep
        break;
      }
      rest ^= keepers[place];                     //@ flip
    }
  }
  int best = 0;
  for (int place = 29; place >= 0; place--) {
    if ((best ^ keepers[place]) > best) {         //@ ask
      best ^= keepers[place];                     //@ press
    }
  }
  return best;                                    //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Presses a button whenever it brings more points',
      js: `
function mostPoints(buttons) {
  let best = 0;
  for (const button of buttons) best = Math.max(best, best ^ button);
  return best;
}
`,
    },
    {
      name: 'Looks only at single buttons and pairs',
      js: `
function mostPoints(buttons) {
  let best = 0;
  for (let i = 0; i < buttons.length; i++) {
    best = Math.max(best, buttons[i]);
    for (let j = 0; j < i; j++) best = Math.max(best, buttons[i] ^ buttons[j]);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets a newcomer whose place is taken',
      js: `
function mostPoints(buttons) {
  const keepers = Array(30).fill(0);
  for (const button of buttons) {
    const place = 31 - Math.clz32(button);
    if (keepers[place] === 0) keepers[place] = button;
  }
  return keepers.reduceRight((best, keeper) => Math.max(best, best ^ keeper), 0);
}
`,
    },
    {
      name: 'Takes every lamp that some button flips',
      js: `
function mostPoints(buttons) {
  return buttons.reduce((all, button) => all | button, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding in the order of the list', text: 'Take 3, 5 and 2. Pressing 3 is good, and 5 makes 6 of it. Then 2 would make 4, so it is left out, and the result is 6. But 5 and 2 without the 3 make 7. A button that was good at first can be in the way later.', wrong: 'Presses a button whenever it brings more points', shows: { buttons: [3, 5, 2] } },
    { title: 'Stopping at two buttons', text: 'The largest XOR of two numbers is another question. Here you may take as many as you like, and 1, 2 and 4 make 7 only together.', wrong: 'Looks only at single buttons and pairs', shows: { buttons: [1, 2, 4] } },
    { title: 'Throwing away what has no place', text: 'A button whose place is taken is not useless. 4 and 7 both have the highest lamp 4, but flipped by 4 the 7 becomes 3, and that is a new keeper for the lamp 2.', wrong: 'Forgets a newcomer whose place is taken', shows: { buttons: [4, 7] } },
    { title: 'Believing that every lamp can be lit', text: 'A lamp may only come together with others. With 5 and 6 the lamp 4 goes off again when you press both, so 7 is out of reach.', wrong: 'Takes every lamp that some button flips', shows: { buttons: [5, 6] } },
  ],
  questions: [
    { q: 'How many different patterns can be reached?', a: 'With k keepers exactly 2ᵏ, the dark board included. Each selection of keepers gives another pattern, because the highest lamp in which two selections differ can be told from the result.' },
    { q: 'How do I find out whether a certain pattern can be reached?', a: 'Send it through the places like a newcomer. If 0 is left in the end, it can be reached, and the keepers that were used make it. If it finds a free place, it cannot.' },
    { q: 'Which buttons do I have to press?', a: 'A keeper is often a mix of several buttons. Store with each one which buttons are in it, and flip this list along with every flip. With at most 30 useful buttons, a second number of 30 bits is enough for that.' },
    { q: 'What is the difference to the largest XOR of two numbers?', a: 'There exactly two are allowed, and you look for the best partner of each number, for example in a tree of digits. Here any number of them is allowed. That sounds harder, but it makes it possible to replace numbers by mixes of them.' },
    { q: 'Why not sort the buttons first?', a: 'It does not help. Which place a newcomer gets depends on what is left after the flips, not on its size. The keepers may look different in another order, but they reach the same patterns, so the answer is the same.' },
  ],
  related: ['largest-xor-of-two-numbers', 'count-stretches-with-given-xor', 'sums-of-all-selections', 'number-without-a-partner'],
}
