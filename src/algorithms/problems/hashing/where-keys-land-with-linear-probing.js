const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const list = (names) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const taken = (hung, but = []) => hung.flatMap((x, h) => (x === '' || but.includes(h) ? [] : [h]))
// How many taken hooks hang side by side around this one, over the end of the ring as well
const groupAt = (hung, h) => {
  const m = hung.length
  let size = 1
  for (let i = 1; size < m && hung[(h + i) % m] !== ''; i++) size++
  for (let i = 1; size < m && hung[(h - i + m) % m] !== ''; i++) size++
  return size
}

export default {
  rank: 688,
  title: 'Where keys land with linear probing',
  known: ['open addressing'],
  also: ['linear probing', 'hash table with open addressing', 'collision handling in a hash table'],
  level: 'medium',
  tags: ['remainders', 'simulation', 'union-find'],
  topics: ['hash-tables', 'dsu'],
  about: 'Each key has a place of its own, but if it is taken, the key moves on to the next free one. Say where all of them land.',

  task: [
    'A theatre has a ring of hooks for coats, numbered from 0. After the last hook comes hook 0 again. `hooks` says how many there are. The guests arrive one after the other, and `tickets` lists the numbers on their tickets. No number comes twice.',
    'The coat of a guest belongs to the hook that is left when the ticket number is divided by `hooks`: the remainder. If a coat hangs there already, it goes to the next hook, then to the one after that, until a hook is free. Return the hook of each coat, in the order in which the guests arrive.',
    'Many hash tables store their keys in just this way. It is called linear probing.',
  ],
  call: {
    name: 'hangCoats',
    takes: {
      tickets: { type: 'int[]', label: 'Ticket numbers', min: 0, max: 1000000000, least: 1, upTo: 30000, most: 9 },
      hooks: { type: 'int', label: 'Number of hooks', min: 1, max: 30000, most: 10 },
    },
    gives: 'int[]',
    valid({ tickets, hooks }) {
      if (tickets.length > hooks) return 'There are more guests than hooks, so somebody would never find a free one.'
      if (new Set(tickets).size < tickets.length) return 'No ticket number may come twice.'
    },
  },
  examples: [
    { in: { tickets: [24, 57, 14, 35, 94, 68, 17], hooks: 10 }, out: [4, 7, 5, 6, 8, 9, 0], why: 'With ten hooks the last digit is the remainder. 14 finds hook 4 taken and gets 5. 35 therefore gets 6, and 94 has to go on from 4 to 8. 17 begins at 7 and goes past the end to hook 0.' },
    { in: { tickets: [12, 6, 3], hooks: 5 }, out: [2, 1, 3], why: 'The remainders 2, 1 and 3 are all different. Every coat gets its own hook.' },
    { in: { tickets: [7, 15, 11, 3], hooks: 4 }, out: [3, 0, 1, 2], why: 'All four leave the remainder 3. So they fill the ring from hook 3 on, and each guest walks one hook further.' },
  ],
  limits: [
    { is: '1 to 30,000 hooks, and never more guests than hooks', so: 'There is always a free hook. But the walk to it can go past almost 30,000 coats, and the next guest walks past them again.' },
    { is: 'Ticket numbers between 0 and 1,000,000,000', so: 'One hook for each possible number is out of the question. The remainder brings all numbers down to the few hooks there are.' },
  ],
  hints: [
    'Do it as in the task first. Which number do you need to walk round a ring with `hooks` places without falling off its end?',
    'Look at the coats that hang side by side without a gap. Does it matter where in such a group a new guest begins?',
    'All of them end at the same free hook. Could a taken hook hold a note that says where to go on, so that nobody has to pass all coats again?',
  ],
  asks: {
    views: { tickets: { type: 'row', label: 'tickets, in the order of arrival', index: false }, hung: { type: 'row', label: 'hooks, a ring: after 9 comes 0' } },
    *steps({ tickets, hooks }) {
      const draw = (say, at, tone = {}, now = [], cells) => {
        const hung = cells ?? Array(hooks).fill('')
        return { say, tickets: { cells: tickets, tone: { now } }, hung: { cells: hung, at: at === undefined ? {} : { h: at }, tone: { kept: taken(hung, Object.values(tone).flat()), ...tone } } }
      }
      const rows = [[], [4], [4, 7, 5], [4, 7, 5, 6], [4, 7, 5, 6, 8, 9, 0]].map((places) => { const hung = Array(hooks).fill(''); places.forEach((h, i) => { hung[h] = tickets[i] }); return hung })
      yield draw('Seven guests with their tickets, and ten hooks that are still free.')
      yield draw('24 divided by 10 leaves 4, so this coat belongs to hook 4. It is free.', 4, { good: [4] }, [0], rows[1])
      yield draw('57 goes to hook 7. 14 leaves 4 too, but a coat hangs there already. So 14 takes the next hook, 5.', 5, { bad: [4], good: [5] }, [2], rows[2])
      yield draw('35 belongs to hook 5, and now 14 hangs there. One coat away from its place pushes away the next one.', 6, { bad: [5], good: [6] }, [3], rows[3])
      yield draw('All seven hang. 17 began at 7 and went past hook 9 to 0. The answer is 4, 7, 5, 6, 8, 9, 0.', undefined, {}, [], rows[4])
      yield draw('Why always the next hook? Because the same walk finds a coat again. For 94 begin at 4 and go on until it hangs there.', 8, { pair: [4, 5, 6, 7], good: [8] }, [4], rows[4])
      yield draw('Suppose 14 is fetched and hook 5 looks free. The search for 94 would stop there: a free hook means that it never came.', 5, { pair: [4], bad: [5], now: [8] }, [4], rows[4].map((x, h) => (h === 5 ? '' : x)))
      yield draw('So a hook that has been left needs a sign: something hung here, go on. Here nobody leaves, and only the landing is asked for.', undefined, { gone: [5] }, [], rows[4].map((x, h) => (h === 5 ? '·' : x)))
    },
  },
  cases: [
    { name: 'One hook, one guest', in: { tickets: [9], hooks: 1 } },
    { name: 'Ticket 0', in: { tickets: [0, 6, 12], hooks: 6 } },
    { name: 'The first one hangs on the last hook', in: { tickets: [4, 9, 0], hooks: 5 } },
    { name: 'The ring gets full', in: { tickets: [5, 2, 8, 11, 0, 3], hooks: 6 } },
    { name: 'Two groups grow together', in: { tickets: [21, 23, 31, 22, 41], hooks: 10 } },
    { name: 'All belong to the same hook', in: { tickets: [2, 9, 16, 23, 30], hooks: 7 } },
    { name: 'The next hook is taken as well', in: { tickets: [18, 17, 27], hooks: 10 } },
    { name: 'A free hook in front does not help', in: { tickets: [6, 13, 14], hooks: 7 } },
    { name: 'The largest number', in: { tickets: [1000000000, 999999999, 0], hooks: 3 } },
  ],
  large: [1000, 30000],
  random(r, n) {
    if (!n) { const hooks = r.int(1, 9), tickets = r.shuffle(Array.from({ length: 40 }, (_, i) => i)).slice(0, r.int(1, hooks)); return { tickets, hooks } }
    const seen = new Set()
    while (seen.size < Math.floor(n * 0.97)) seen.add(r.int(0, 1000000000))
    return { tickets: [...seen], hooks: n }
  },
  worst: (n) => ({ tickets: Array.from({ length: n }, (_, i) => i * n), hooks: n }),

  approaches: [
    {
      id: 'walk-to-a-free-hook',
      name: 'Walk on until a hook is free',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of hooks. In the worst case all coats hang side by side, and each new guest walks past all of them.',
      idea: [
        'Do what the task says. The remainder `ticket % hooks` gives the hook where a coat belongs. While a coat hangs there, go one hook further. The remainder also helps at the end of the ring: `(h + 1) % hooks` turns the last hook into hook 0.',
        'Watch the groups of coats without a gap. A guest who begins anywhere in a group ends right behind it, and the group gets longer. So a long group catches more guests than a short one, and grows even faster.',
      ],
      right: 'There are never more guests than hooks, so the walk meets a free hook after one round at the latest. It stops at the first free one, just as the task demands. And coats stay where they are, so a landing never changes later.',
      use: 'This is how it is really done in hash tables. They keep about a third of the places free, and then a walk is only a few steps long on average.',
      views: { tickets: { type: 'row', label: 'tickets, in the order of arrival', index: false }, hung: { type: 'row', label: 'hung: the ticket on each hook' } },
      *steps({ tickets, hooks }) {
        const hung = Array(hooks).fill(''), out = []
        const draw = (at, say, i, h, tone = {}) => ({ at, say, vars: { hooks }, tickets: { cells: tickets, tone: { now: i === undefined ? [] : [i], gone: tickets.flatMap((_, x) => (x < (i ?? 0) ? [x] : [])) } }, hung: { cells: hung, at: h === undefined ? {} : { h }, tone: { kept: taken(hung, Object.values(tone).flat()), ...tone } } })
        yield draw('begin', `All ${hooks} hooks are free.`)
        for (const [i, ticket] of tickets.entries()) {
          let h = ticket % hooks
          const home = h, passed = []
          while (hung[h] !== '') { passed.push(h); h = (h + 1) % hooks }
          if (passed.length) {
            yield draw(['home', 'taken'], `${ticket} leaves the remainder ${home}. But hook ${home} is taken by ${hung[home]}, so go one further.`, i, home, { bad: [home] })
            if (passed.length > 1) yield draw('taken', `${passed.length > 2 ? 'Hooks' : 'Hook'} ${list(passed.slice(1))} ${passed.length > 2 ? 'are' : 'is'} taken as well.${passed.includes(hooks - 1) ? ' After the last hook comes hook 0.' : ''}`, i, passed.at(-1), { bad: passed })
          }
          hung[h] = ticket
          out.push(h)
          const size = groupAt(hung, h), free = hung.filter((x) => x === '').length
          yield draw(passed.length ? 'put' : ['home', 'put'], `${passed.length ? `Hook ${h} is free. ${ticket} hangs there` : `${ticket} leaves the remainder ${h}. This hook is free, and ${ticket} hangs there`}${size > 1 && free ? `, in a group of ${size} now. ${size} of ${hooks} remainders lead into it.` : '.'}`, i, h, { good: [h], ...(passed.length ? { pair: passed } : {}) })
        }
        yield draw('end', `All coats hang. ${count(tickets.length, 'guest')} landed at ${list(out)}.`)
        return out
      },
      code: {
        python: `
def hang_coats(tickets, hooks):
    hung = [None] * hooks                #@ begin
    landed = []
    for ticket in tickets:
        h = ticket % hooks               #@ home
        while hung[h] is not None:       #@ taken
            h = (h + 1) % hooks          #@ taken
        hung[h] = ticket                 #@ put
        landed.append(h)                 #@ put
    return landed                        #@ end
`,
        js: `
function hangCoats(tickets, hooks) {
  const hung = Array(hooks).fill(null);  //@ begin
  const landed = [];
  for (const ticket of tickets) {
    let h = ticket % hooks;              //@ home
    while (hung[h] !== null) {           //@ taken
      h = (h + 1) % hooks;               //@ taken
    }
    hung[h] = ticket;                    //@ put
    landed.push(h);                      //@ put
  }
  return landed;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] hangCoats(int[] tickets, int hooks) {
    int[] hung = new int[hooks];
    Arrays.fill(hung, -1);               //@ begin
    int[] landed = new int[tickets.length];
    for (int i = 0; i < tickets.length; i++) {
      int h = tickets[i] % hooks;        //@ home
      while (hung[h] >= 0) {             //@ taken
        h = (h + 1) % hooks;             //@ taken
      }
      hung[h] = tickets[i];              //@ put
      landed[i] = h;                     //@ put
    }
    return landed;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> hangCoats(const vector<int>& tickets, int hooks) {
  vector<int> hung(hooks, -1);           //@ begin
  vector<int> landed;
  for (int ticket : tickets) {
    int h = ticket % hooks;              //@ home
    while (hung[h] >= 0) {               //@ taken
      h = (h + 1) % hooks;               //@ taken
    }
    hung[h] = ticket;                    //@ put
    landed.push_back(h);                 //@ put
  }
  return landed;                         //@ end
}
`,
      },
    },
    {
      id: 'notes-at-the-hooks',
      name: 'Leave a note where to go on',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A single guest may still follow a longer chain of notes, but it gets shorter on the way. Over all n guests that makes at most about log n notes for each, and mostly only one or two.',
      idea: [
        'Every walk that begins in the same group ends at the same free hook. So it is a waste to go past all coats again. Let each taken hook hold a note: go on there.',
        'At the start each hook points to itself, and that means it is free. When a coat is hung at h, its note becomes the next hook. A guest follows the notes until one points to itself.',
        'To keep the ways short, each guest changes the notes on the way: instead of the next stop, a note then names the stop after that. So a long way gets about half as long with every guest who walks it.',
      ],
      right: 'A note never jumps over a free hook: it names the next hook or a hook that was reached through taken ones only. So following the notes ends at the first free hook, the same one as the plain walk. Shortening a note leaves out a taken hook and nothing else.',
      use: 'When hardly any place stays free and nobody leaves. It is the trick for joining groups (union-find), here with groups in a ring. A hash table with free places does not need it.',
      views: { tickets: { type: 'row', label: 'tickets, in the order of arrival', index: false }, hung: { type: 'row', label: 'the coats on the hooks' }, next: { type: 'row', label: 'next: where to go on, itself when free' } },
      *steps({ tickets, hooks }) {
        const hung = Array(hooks).fill(''), next = hung.map((_, h) => h), out = []
        const draw = (at, say, i, h, tone = {}, notes = {}) => ({ at, say, vars: { hooks }, tickets: { cells: tickets, tone: { now: i === undefined ? [] : [i], gone: tickets.flatMap((_, x) => (x < (i ?? 0) ? [x] : [])) } }, hung: { cells: hung, at: h === undefined ? {} : { h }, tone: { kept: taken(hung, Object.values(tone).flat()), ...tone } }, next: { cells: next, tone: { gone: next.flatMap((to, x) => (to === x && !Object.values(notes).flat().includes(x) ? [x] : [])), ...notes } } })
        yield draw('begin', 'Each hook points to itself. That means it is free.')
        for (const [i, ticket] of tickets.entries()) {
          let h = ticket % hooks
          const free = next[h] === h
          yield draw('home', `${ticket} leaves the remainder ${h}. ${free ? `Hook ${h} points to itself, so it is free.` : `The note there says ${next[h]}.`}`, i, h, { [free ? 'good' : 'bad']: [h] }, { [free ? 'good' : 'now']: [h] })
          while (next[h] !== h) {
            const from = h, stop = next[h], after = next[stop]
            next[h] = after
            h = after
            yield draw(['jump', 'go'], stop === after ? `Hook ${stop} points to itself, so it is free. Go there.` : `At ${stop} the note says ${after}. So change the note at ${from} from ${stop} to ${after}, and go there.`, i, h, { [next[h] === h ? 'good' : 'bad']: [h] }, { now: [from], pair: stop === after ? [] : [stop] })
          }
          hung[h] = ticket
          next[h] = (h + 1) % hooks
          out.push(h)
          yield draw('put', `Hang ${ticket} at ${h}. Whoever comes here now has to go on to ${next[h]}.`, i, h, { good: [h] }, { good: [h] })
        }
        yield draw('end', `All coats hang. ${count(tickets.length, 'guest')} landed at ${list(out)}.`)
        return out
      },
      code: {
        python: `
def hang_coats(tickets, hooks):
    next_hook = list(range(hooks))       #@ begin
    landed = []
    for ticket in tickets:
        h = ticket % hooks               #@ home
        while next_hook[h] != h:
            next_hook[h] = next_hook[next_hook[h]]   #@ jump
            h = next_hook[h]             #@ go
        landed.append(h)                 #@ put
        next_hook[h] = (h + 1) % hooks   #@ put
    return landed                        #@ end
`,
        js: `
function hangCoats(tickets, hooks) {
  const next = Array.from({ length: hooks }, (_, h) => h);   //@ begin
  const landed = [];
  for (const ticket of tickets) {
    let h = ticket % hooks;              //@ home
    while (next[h] !== h) {
      next[h] = next[next[h]];           //@ jump
      h = next[h];                       //@ go
    }
    landed.push(h);                      //@ put
    next[h] = (h + 1) % hooks;           //@ put
  }
  return landed;                         //@ end
}
`,
        java: `
class Solution {
  static int[] hangCoats(int[] tickets, int hooks) {
    int[] next = new int[hooks];
    for (int h = 0; h < hooks; h++) {
      next[h] = h;                       //@ begin
    }
    int[] landed = new int[tickets.length];
    for (int i = 0; i < tickets.length; i++) {
      int h = tickets[i] % hooks;        //@ home
      while (next[h] != h) {
        next[h] = next[next[h]];         //@ jump
        h = next[h];                     //@ go
      }
      landed[i] = h;                     //@ put
      next[h] = (h + 1) % hooks;         //@ put
    }
    return landed;                       //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> hangCoats(const vector<int>& tickets, int hooks) {
  vector<int> next_hook(hooks);
  iota(next_hook.begin(), next_hook.end(), 0);   //@ begin
  vector<int> landed;
  for (int ticket : tickets) {
    int h = ticket % hooks;              //@ home
    while (next_hook[h] != h) {
      next_hook[h] = next_hook[next_hook[h]];   //@ jump
      h = next_hook[h];                  //@ go
    }
    landed.push_back(h);                 //@ put
    next_hook[h] = (h + 1) % hooks;      //@ put
  }
  return landed;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives the own hook to all who fit first, then places the others',
      js: `
function hangCoats(tickets, hooks) {
  const hung = Array(hooks).fill(false), landed = [];
  tickets.forEach((ticket, i) => {
    const h = ticket % hooks;
    if (!hung[h]) { hung[h] = true; landed[i] = h; }
  });
  tickets.forEach((ticket, i) => {
    if (landed[i] !== undefined) return;
    let h = ticket % hooks;
    while (hung[h]) h = (h + 1) % hooks;
    hung[h] = true;
    landed[i] = h;
  });
  return landed;
}
`,
    },
    {
      name: 'Goes on behind the last hook instead of back to 0',
      js: `
function hangCoats(tickets, hooks) {
  const hung = [];
  return tickets.map((ticket) => {
    let h = ticket % hooks;
    while (hung[h]) h++;
    hung[h] = true;
    return h;
  });
}
`,
    },
    {
      name: 'Takes the first free hook of the whole ring after a collision',
      js: `
function hangCoats(tickets, hooks) {
  const hung = Array(hooks).fill(false);
  return tickets.map((ticket) => {
    let h = ticket % hooks;
    if (hung[h]) h = hung.indexOf(false);
    hung[h] = true;
    return h;
  });
}
`,
    },
    {
      name: 'Divides by the number of guests',
      js: `
function hangCoats(tickets, hooks) {
  const hung = Array(hooks).fill(false);
  return tickets.map((ticket) => {
    let h = ticket % tickets.length;
    while (hung[h]) h = (h + 1) % hooks;
    hung[h] = true;
    return h;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the own hook free for its owner', text: 'Nobody knows who will come later. Whoever is there first takes the hook, also if it is not the one that belongs to the ticket. So the order of arrival decides.', wrong: 'Gives the own hook to all who fit first, then places the others', shows: { tickets: [4, 14, 5], hooks: 10 } },
    { title: 'Falling off the end', text: 'After the last hook comes hook 0. Without the remainder at each step, `h` leaves the list, and coats hang where no hook is.', wrong: 'Goes on behind the last hook instead of back to 0', shows: { tickets: [3, 7], hooks: 4 } },
    { title: 'Jumping to any free hook', text: 'A free hook at the front would do for hanging. But then nobody finds the coat again: the search begins at the own hook and stops at the first free one behind it.', wrong: 'Takes the first free hook of the whole ring after a collision', shows: { tickets: [5, 15], hooks: 10 } },
    { title: 'Dividing by the wrong number', text: 'The remainder must belong to the number of hooks, not of guests. Otherwise a part of the hooks is never the first choice, and the search later begins at another hook.', wrong: 'Divides by the number of guests', shows: { tickets: [5, 9], hooks: 6 } },
    { title: 'Making a hook free when a coat is fetched', text: 'A real table also has to remove keys. If the place becomes empty as if nothing had been there, every search that has to pass it stops too early. It gets a sign instead: here you may hang something, but keep searching.' },
  ],
  questions: [
    { q: 'Does the order of the guests matter?', a: 'For who hangs where, yes. But the hooks that are taken in the end are always the same, whatever the order. A group catches everyone who begins inside of it, no matter who comes first.' },
    { q: 'Why do groups grow so fast?', a: 'A new coat joins a group if its remainder is one of the hooks in it, or the free hook just before or behind. For a single coat that makes 3 remainders, for a group of 9 it is 11. And if only one free hook lies between two groups, they soon become one.' },
    { q: 'How full may such a table get?', a: 'If half of the places are taken, finding a free one takes about 2.5 looks on average. At 90 percent it is about 50. So tables double their size in time and place all keys anew.' },
    { q: 'What happens to the signs of removed keys?', a: 'A new key may take such a place. But many signs make all searches longer. So a table counts them too and builds itself anew when there are too many. Another way is to move the later keys of the group forward.' },
    { q: 'What is the other way to deal with taken places?', a: 'Let each place hold a short list of keys. Then nobody has to move aside, and removing is easy, but the keys lie scattered in memory. Linear probing reads places side by side, and that is what a processor does fastest.' },
  ],
  related: ['hash-map-from-scratch', 'count-equal-pairs', 'count-connected-groups', 'best-paid-tasks-with-deadlines'],
}
