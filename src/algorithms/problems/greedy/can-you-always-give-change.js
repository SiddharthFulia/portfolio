const TILL = { tens: { type: 'row', label: 'tens in the box', index: false }, twenties: { type: 'row', label: 'twenties in the box', index: false } }
const notesOf = (n, value) => Array(n).fill(value)
const some = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('y') ? '' : 's'}`
const twenties = (n) => `${n} ${n === 1 ? 'twenty' : 'twenties'}`
const range = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 540,
  title: 'Can you always give change',
  also: ['lemonade change', 'giving change from an empty till'],
  level: 'easy',
  tags: ['greedy', 'simulation'],
  topics: ['greedy-knapsack'],
  about: 'Every ride costs 10 and people pay with 10, 20 or 50. Without any money at the start, can you serve them all in order?',

  task: [
    'A ferry crosses a river, and each crossing costs 10. In the morning the cash box is empty. One passenger after another pays with a single note: 10, 20 or 50. The list `notes` holds these notes in the order of the queue.',
    'Whoever pays with more than 10 gets the rest back at once, out of the notes that lie in the box by then. Nobody can be served later. Return `true` if you can give the right change to all of them, and `false` if you get stuck at some point.',
  ],
  call: {
    name: 'canServeAll',
    takes: { notes: { type: 'int[]', label: 'Notes in order', min: 10, max: 50, least: 0, upTo: 50000, most: 12 } },
    gives: 'bool',
    valid({ notes }) {
      const odd = notes.find((x) => ![10, 20, 50].includes(x))
      if (odd !== undefined) return `There is no note of ${odd} here. People pay with 10, 20 or 50.`
    },
  },
  examples: [
    { in: { notes: [10, 10, 10, 20, 20, 10, 50, 20] }, out: true, why: 'The passenger with the 50 gets two twenties. Then there is still a ten for the last one, who pays with 20.' },
    { in: { notes: [10, 20, 20] }, out: false, why: 'The second passenger gets the only ten. For the third there is just a twenty in the box, and that is too much.' },
    { in: { notes: [10, 10, 10, 10, 50] }, out: true, why: 'Four tens are 40 as well.' },
  ],
  limits: [
    { is: '0 to 50,000 passengers', so: 'With each 50 there can be three ways to give change. Following all of them one by one soon means more ways than anyone can count.' },
    { is: 'Three kinds of notes', so: 'A 50 never helps with the change, because nobody gets more than 40 back.' },
  ],
  hints: [
    'For a 20 there is no choice. In which ways can you give back 40? And which notes are left over each time?',
    'Compare a twenty and two tens. Both are worth the same. With which of them can you do more later on?',
    'So give away twenties as long as they fit, and tens only when you have to. Two counts are all you need to remember.',
  ],
  asks: {
    views: { notes: { type: 'row', label: 'notes in the order of the queue' }, ...TILL },
    *steps({ notes }) {
      const draw = (say, i, t, w, tone = {}, a = {}, b = {}) => ({ say, notes: { cells: notes, tone, at: { next: i } }, tens: { cells: notesOf(t, 10), tone: a }, twenties: { cells: notesOf(w, 20), tone: b } })
      yield draw('Eight people want to cross the river. Each pays with one note, and a crossing costs 10. The box is empty.', 0, 0, 0, { now: [0] })
      yield draw('The first three pay with a ten. They get nothing back, and their notes go into the box.', 2, 3, 0, { good: [0, 1, 2] }, { good: [0, 1, 2] })
      yield draw('The fourth pays with 20 and gets a ten back. Now there are two tens and one twenty in the box.', 3, 2, 1, { good: [3] }, {}, { good: [0] })
      yield draw('Without a ten in the box, a twenty as change would be 10 too much. Then you would be stuck, and the answer would be `false`.', 4, 0, 1, { now: [4] }, {}, { bad: [0] })
      yield draw('Whoever pays with 50 gets 40 back. That can be two twenties, one twenty and two tens, or four tens.', 6, 2, 2, { now: [6] }, { pair: [0, 1] }, { pair: [0, 1] })
      yield draw('Asked for is only whether it can work out for all eight, if you choose the change well. Here it does, so the answer is `true`.', 7, 1, 1, { good: range(8) })
    },
  },
  cases: [
    { name: 'Nobody comes', in: { notes: [] } },
    { name: 'The first one pays with 20', in: { notes: [20, 10] } },
    { name: 'The first one pays with 50', in: { notes: [50] } },
    { name: 'Only tens', in: { notes: [10, 10, 10] } },
    { name: 'Just enough every time', in: { notes: [10, 20, 10, 20, 50] } },
    { name: 'Enough money, but not in the right notes', in: { notes: [10, 10, 20, 20, 10, 50, 20, 20] } },
    { name: 'One twenty and two tens', in: { notes: [10, 10, 10, 20, 50] } },
    { name: 'Two people with 50', in: { notes: [10, 10, 10, 10, 20, 20, 10, 50, 50] } },
    { name: 'Three twenties, but no ten', in: { notes: [10, 10, 10, 20, 20, 20, 50, 20] } },
    { name: 'The tens are needed later', in: { notes: [10, 10, 10, 10, 20, 20, 50, 20, 20] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(3, 12)) {
    const notes = []
    let tens = 0, high = 0
    const daring = n <= 12 && r.chance(0.5)
    while (notes.length < n) {
      const x = r.pick(n > 12 ? [10, 10, 10, 10, 20, 20, 50] : [10, 10, 10, 20, 20, 50])
      if (x === 10) tens++
      else if (x === 20) { if (tens < 1 && !daring) continue; tens--; high++ }
      else { if (high >= 2) high -= 2; else if (high === 1 && tens >= 2) { high--; tens -= 2 } else if (tens >= 4) tens -= 4; else if (!daring || notes.length < 3) continue }
      notes.push(x)
    }
    return { notes }
  },
  worst: (n) => ({ notes: Array.from({ length: n }, (_, i) => (i < 0.6 * n ? 10 : i < 0.8 * n ? 20 : i < 0.8 * n + 0.18 * n ? 50 : 10)) }),

  approaches: [
    {
      id: 'every-possible-box',
      name: 'Follow every box that is possible',
      time: 'O(n²)', space: 'O(n)',
      cost: 'After i passengers there can be up to about i / 4 different boxes, and for each new passenger all of them are gone through.',
      idea: [
        'After a 50 it is not clear what is left in the box, it depends on the change. So keep a list of **all** boxes that are possible at this point, and work out for each new passenger what can become of them.',
        'It is enough to note how many tens there are. The sum is what the tens and twenties are worth together. It is known from the notes paid so far, so the number of twenties follows from it. Fifties are left out, because they never leave the box. Boxes that come out the same are kept only once.',
        'If no box is left with which the change can be given, you are stuck.',
      ],
      right: 'Each passenger is tried with each possible box and with each way to give the change. So the list always holds exactly the boxes that some sequence of decisions leads to. If it runs empty, no decision earlier on could have helped. If not, one has gone well for everybody.',
      use: 'When the notes are odd ones, such as 10, 30, 40 and 70, and no simple rule can be proved. Then count every kind of note in each box, not only the tens.',
      views: { notes: { type: 'row', label: 'notes in the order of the queue' }, boxes: { type: 'map', label: 'possible boxes: tens, twenties' } },
      *steps({ notes }) {
        let boxes = [0], sum = 0
        const draw = (at, say, i, tone = {}, keys = {}) => ({ at, say, vars: { sum }, notes: { cells: notes, tone: { kept: range(Math.min(i, notes.length)), ...tone }, at: { next: i < notes.length ? i : null } }, boxes: { pairs: boxes.map((t) => [t, (sum - 10 * t) / 20]), tone: keys } })
        yield draw('start', 'Looked for is any way to get through the whole queue. At the start only one box is possible: no tens, no twenties.', 0)
        for (const [i, note] of notes.entries()) {
          const ways = new Map(), before = boxes.length
          for (const t of boxes) {
            const w = (sum - 10 * t) / 20
            if (note === 10) ways.set(t + 1, ways.get(t + 1) ?? t)
            else if (note === 20) { if (t > 0) ways.set(t - 1, ways.get(t - 1) ?? t) }
            else for (let use = 2; use >= 0; use--) if (w >= use && t >= 4 - 2 * use) ways.set(t - 4 + 2 * use, ways.get(t - 4 + 2 * use) ?? t)
          }
          if (!ways.size) {
            yield draw('stuck', `Passenger ${i + 1} pays with ${note} and needs ${note - 10} back. ${before > 1 ? 'None of the possible boxes has' : 'The box does not have'} the right notes. No decision could have helped, the answer is \`false\`.`, i, { bad: [i] }, { bad: [...boxes] })
            return false
          }
          boxes = [...ways.keys()].sort((a, b) => b - a); sum += note === 50 ? -40 : 10
          const n = boxes.length
          yield draw(['try', { 10: 'ten', 20: 'twenty', 50: 'fifty' }[note]], note === 10 ? `Passenger ${i + 1} pays with 10. Nothing to give back, each possible box gets a ten more.` : note === 20 ? `Passenger ${i + 1} pays with 20 and gets a ten back. ${n < before ? 'Boxes without a ten drop out. ' : ''}Each box has a ten less and a twenty more now.` : `Passenger ${i + 1} pays with 50 and gets 40 back. ${n > 1 ? `Depending on the notes you give, ${n} different boxes are possible now. Keep them all.` : 'There is only one box that can come out of it.'}`, i, { now: [i] }, note === 50 && n > 1 ? { pair: [...boxes] } : { now: [...boxes] })
        }
        yield draw('end', `Everybody is served, and ${boxes.length > 1 ? `${boxes.length} boxes are` : 'one box is'} still possible. So it can be done, the answer is \`true\`.`, notes.length, { good: range(notes.length) }, { good: [...boxes] })
        return true
      },
      code: {
        python: `
def can_serve_all(notes):
    boxes = {0}                                              #@ start
    total = 0                                                #@ start
    for note in notes:
        after = set()
        for tens in boxes:                                   #@ try
            twenties = (total - 10 * tens) // 20
            if note == 10:
                after.add(tens + 1)                          #@ ten
            elif note == 20:
                if tens > 0:
                    after.add(tens - 1)                      #@ twenty
            else:
                for use in range(3):
                    if twenties >= use and tens >= 4 - 2 * use:
                        after.add(tens - 4 + 2 * use)        #@ fifty
        if not after:                                        #@ stuck
            return False                                     #@ stuck
        boxes = after
        total += -40 if note == 50 else 10
    return True                                              #@ end
`,
        js: `
function canServeAll(notes) {
  let boxes = new Set([0]), total = 0;                       //@ start
  for (const note of notes) {
    const after = new Set();
    for (const tens of boxes) {                              //@ try
      const twenties = (total - 10 * tens) / 20;
      if (note === 10) {
        after.add(tens + 1);                                 //@ ten
      } else if (note === 20) {
        if (tens > 0) after.add(tens - 1);                   //@ twenty
      } else {
        for (let use = 0; use <= 2; use++) {
          if (twenties >= use && tens >= 4 - 2 * use) after.add(tens - 4 + 2 * use);   //@ fifty
        }
      }
    }
    if (after.size === 0) return false;                      //@ stuck
    boxes = after;
    total += note === 50 ? -40 : 10;
  }
  return true;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canServeAll(int[] notes) {
    Set<Integer> boxes = new HashSet<>(List.of(0));          //@ start
    int total = 0;                                           //@ start
    for (int note : notes) {
      Set<Integer> after = new HashSet<>();
      for (int tens : boxes) {                               //@ try
        int twenties = (total - 10 * tens) / 20;
        if (note == 10) {
          after.add(tens + 1);                               //@ ten
        } else if (note == 20) {
          if (tens > 0) after.add(tens - 1);                 //@ twenty
        } else {
          for (int use = 0; use <= 2; use++) {
            if (twenties >= use && tens >= 4 - 2 * use) after.add(tens - 4 + 2 * use);   //@ fifty
          }
        }
      }
      if (after.isEmpty()) return false;                     //@ stuck
      boxes = after;
      total += note == 50 ? -40 : 10;
    }
    return true;                                             //@ end
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

bool canServeAll(const vector<int>& notes) {
  set<int> boxes = {0};                                      //@ start
  int total = 0;                                             //@ start
  for (int note : notes) {
    set<int> after;
    for (int tens : boxes) {                                 //@ try
      int twenties = (total - 10 * tens) / 20;
      if (note == 10) {
        after.insert(tens + 1);                              //@ ten
      } else if (note == 20) {
        if (tens > 0) after.insert(tens - 1);                //@ twenty
      } else {
        for (int use = 0; use <= 2; use++) {
          if (twenties >= use && tens >= 4 - 2 * use) after.insert(tens - 4 + 2 * use);  //@ fifty
        }
      }
    }
    if (after.empty()) return false;                         //@ stuck
    boxes = after;
    total += note == 50 ? -40 : 10;
  }
  return true;                                               //@ end
}
`,
      },
    },
    {
      id: 'keep-the-tens',
      name: 'Keep the tens as long as possible',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two counts are kept, and each passenger changes them with a few steps. No list of the notes in the box is needed.',
      idea: [
        'Not all notes in the box are equally useful. A ten helps with every later passenger who needs change. A twenty helps only when somebody pays with 50.',
        'So give twenties first. For 40 back that means: two twenties if you have them, otherwise a twenty and two tens, otherwise four tens. For a passenger with a 20 there is no choice, that one gets a ten.',
      ],
      right: [
        'Wherever a twenty can be given, two tens would do just as well. The other way round it does not work: a ten that is needed cannot be replaced by a twenty.',
        'So compare two boxes with the same amount of money. The one with more tens can do everything that the other one can. Giving twenties first always leaves the box with the most tens. If this one gets stuck, every other one is stuck by then too.',
      ],
      use: 'The usual way. It works whenever each note is worth a whole number of the next smaller ones, as with 10 and 20.',
      views: { notes: { type: 'row', label: 'notes in the order of the queue' }, ...TILL },
      *steps({ notes }) {
        let tens = 0, high = 0
        const draw = (at, say, i, tone = {}, a = {}, b = {}) => ({ at, say, vars: { tens, twenties: high }, notes: { cells: notes, tone: { kept: range(Math.min(i, notes.length)), ...tone }, at: { next: i < notes.length ? i : null } }, tens: { cells: notesOf(tens, 10), tone: a }, twenties: { cells: notesOf(high, 20), tone: b } })
        yield draw('start', 'Looked for is a way to get through the whole queue. The box is empty. Two counts are kept: tens and twenties.', 0)
        for (const [i, note] of notes.entries()) {
          if (note === 10) {
            tens++
            yield draw('ten', `Passenger ${i + 1} pays with 10. Nothing to give back. The ten goes into the box, that makes ${some(tens, 'ten')}.`, i, { now: [i] }, { good: [tens - 1] })
          } else if (note === 20) {
            if (!tens) { yield draw(['twenty', 'check'], `Passenger ${i + 1} pays with 20 and needs a ten back, but there is none. The box has as many tens as it could possibly have, so the answer is \`false\`.`, i, { bad: [i] }, {}, { bad: range(high) }); return false }
            tens--; high++
            yield draw('twenty', `Passenger ${i + 1} pays with 20 and gets a ten back. Left in the box: ${some(tens, 'ten')} and ${twenties(high)}.`, i, { now: [i] }, {}, { good: [high - 1] })
          } else {
            const use = Math.min(2, high), need = 4 - 2 * use
            if (tens < need) { yield draw(['fifty', 'check'], `Passenger ${i + 1} pays with 50 and needs 40 back. With ${some(tens, 'ten')} and ${twenties(high)} that cannot be done, so the answer is \`false\`.`, i, { bad: [i] }, { bad: range(tens) }, { bad: range(high) }); return false }
            yield draw('fifty', `Passenger ${i + 1} pays with 50 and gets 40 back. Tens can help anybody later, twenties only another one with 50. So give ${use ? twenties(use) : ''}${use && need ? ' and ' : ''}${need ? some(need, 'ten') : ''}.`, i, { now: [i] }, { now: range(tens).slice(tens - need) }, { now: range(high).slice(high - use) })
            high -= use; tens -= need
            yield draw('fifty', `Left in the box: ${some(tens, 'ten')} and ${twenties(high)}. No other change would have left more tens.`, i, { now: [i] })
          }
        }
        yield draw('end', `Everybody got the right change. The answer is \`true\`.`, notes.length, { good: range(notes.length) })
        return true
      },
      code: {
        python: `
def can_serve_all(notes):
    tens = twenties = 0                                      #@ start
    for note in notes:
        if note == 10:
            tens += 1                                        #@ ten
        elif note == 20:
            tens -= 1                                        #@ twenty
            twenties += 1                                    #@ twenty
        else:
            use = min(2, twenties)                           #@ fifty
            twenties -= use                                  #@ fifty
            tens -= 4 - 2 * use                              #@ fifty
        if tens < 0:                                         #@ check
            return False                                     #@ check
    return True                                              #@ end
`,
        js: `
function canServeAll(notes) {
  let tens = 0, twenties = 0;                                //@ start
  for (const note of notes) {
    if (note === 10) {
      tens++;                                                //@ ten
    } else if (note === 20) {
      tens--;                                                //@ twenty
      twenties++;                                            //@ twenty
    } else {
      const use = Math.min(2, twenties);                     //@ fifty
      twenties -= use;                                       //@ fifty
      tens -= 4 - 2 * use;                                   //@ fifty
    }
    if (tens < 0) return false;                              //@ check
  }
  return true;                                               //@ end
}
`,
        java: `
class Solution {
  static boolean canServeAll(int[] notes) {
    int tens = 0, twenties = 0;                              //@ start
    for (int note : notes) {
      if (note == 10) {
        tens++;                                              //@ ten
      } else if (note == 20) {
        tens--;                                              //@ twenty
        twenties++;                                          //@ twenty
      } else {
        int use = Math.min(2, twenties);                     //@ fifty
        twenties -= use;                                     //@ fifty
        tens -= 4 - 2 * use;                                 //@ fifty
      }
      if (tens < 0) return false;                            //@ check
    }
    return true;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canServeAll(const vector<int>& notes) {
  int tens = 0, twenties = 0;                                //@ start
  for (int note : notes) {
    if (note == 10) {
      tens++;                                                //@ ten
    } else if (note == 20) {
      tens--;                                                //@ twenty
      twenties++;                                            //@ twenty
    } else {
      int use = min(2, twenties);                            //@ fifty
      twenties -= use;                                       //@ fifty
      tens -= 4 - 2 * use;                                   //@ fifty
    }
    if (tens < 0) return false;                              //@ check
  }
  return true;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives small notes first',
      js: `
function canServeAll(notes) {
  let tens = 0, twenties = 0;
  for (const note of notes) {
    if (note === 10) tens++;
    else if (note === 20) {
      if (!tens) return false;
      tens--;
      twenties++;
    } else if (tens >= 4) tens -= 4;
    else if (tens >= 2 && twenties >= 1) { tens -= 2; twenties--; }
    else if (twenties >= 2) twenties -= 2;
    else return false;
  }
  return true;
}
`,
    },
    {
      name: 'Looks only at how much money is in the box',
      js: `
function canServeAll(notes) {
  let money = 0;
  for (const note of notes) {
    if (money < note - 10) return false;
    money += 10;
  }
  return true;
}
`,
    },
    {
      name: 'Knows only two twenties as change for a 50',
      js: `
function canServeAll(notes) {
  let tens = 0, twenties = 0;
  for (const note of notes) {
    if (note === 10) tens++;
    else if (note === 20) { tens--; twenties++; }
    else twenties -= 2;
    if (tens < 0 || twenties < 0) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Does not put the twenties it gets into the box',
      js: `
function canServeAll(notes) {
  let tens = 0;
  for (const note of notes) {
    if (note === 10) tens++;
    else tens -= note === 20 ? 1 : 4;
    if (tens < 0) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving away the small notes first', text: 'Getting rid of small change feels tidy, but the tens are the notes you need most. After a 50 paid out in tens the very next passenger with a 20 can leave you stuck, with twenties in the box.', wrong: 'Gives small notes first', shows: { notes: [10, 10, 10, 20, 20, 10, 50, 20] } },
    { title: 'Counting only the money', text: 'There may be 20 in the box and still no change for a passenger who needs 10 back, because it is a single note. So count the notes, each kind for itself.', wrong: 'Looks only at how much money is in the box', shows: { notes: [10, 20, 20] } },
    { title: 'Forgetting a way to make 40', text: 'If two twenties are not there, one twenty and two tens will do, or four tens. In the code `use` is 2, 1 or 0, and the rest is made up with tens.', wrong: 'Knows only two twenties as change for a 50', shows: { notes: [10, 10, 10, 10, 50] } },
  ],
  questions: [
    { q: 'Why can giving twenties first never be regretted?', a: 'Because the box afterwards has more tens than after any other change, and the same amount of money. Two tens can stand in for a twenty at any time. So whatever works later with another box works with this one as well.' },
    { q: 'What if I had to keep the 50 in mind too?', a: 'There is no need to. Nobody gets more than 40 back, so a 50 never leaves the box again. It would matter if somebody paid with a 100.' },
    { q: 'Does the rule work with any kinds of notes?', a: 'No. With notes of 10, 30 and 40 two people could need 30 and 60, and giving the largest note first can spoil a better way. As long as each note is worth a whole number of the next smaller ones, the rule is safe.' },
    { q: 'What if the passengers may be served in any order?', a: 'Then let all with a 10 pay first, after them those with a 20, and the ones with a 50 last. If it does not work out like that, no other order helps.' },
    { q: 'Is this the same as paying with as few notes as possible?', a: 'No. There the notes never run out and only their number counts. Here the notes in the box are few, and it is about what is left for those who come later.' },
  ],
  related: ['change-with-friendly-coins', 'pay-with-the-fewest-coins', 'match-sizes-to-wishes', 'start-for-a-full-circle'],
}
