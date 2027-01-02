const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 429,
  title: 'Pages back and forward',
  known: ['back and forward buttons'],
  also: ['design browser history', 'navigation history', 'browser back button'],
  level: 'easy',
  sections: ['linked-lists', 'stacks-and-queues'],
  tags: ['design', 'stack', 'simulation'],
  topics: ['stacks', 'arrays'],
  about: 'Follow references through a thick lexicon, go some pages back, some forward again, and always know where you are.',

  task: [
    'You read in a thick lexicon, and its articles refer to each other. Build a class `Reader` that remembers your trail. It begins with the page `start`. `visit(page)` opens a new page.',
    '`back(steps)` goes that many pages back in the trail and returns the page you arrive at. `forward(steps)` does the same in the other direction. If the trail is shorter than that, go as far as it reaches.',
    'If you go back and then visit a new page, the old way forward is forgotten. The trail ends with the new page.',
  ],
  call: {
    kind: 'class',
    name: 'Reader',
    takes: {
      start: { type: 'int', label: 'First page', min: 1, max: 100000, most: 999 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 100000, least: 1, upTo: 50000, most: 12 },
    },
    does: { visit: { takes: { page: 'int' } }, back: { takes: { steps: 'int' }, gives: 'int' }, forward: { takes: { steps: 'int' }, gives: 'int' } },
  },
  examples: [
    { in: { start: 10, calls: [['visit', 25], ['visit', 7], ['visit', 31], ['back', 2], ['forward', 1], ['visit', 40], ['forward', 3], ['back', 1], ['back', 9]] }, out: [null, null, null, 25, 7, null, 40, 7, 10], why: 'Two back from 31 is 25, one forward is 7. The visit to 40 wipes out the 31, so there is nothing ahead any more. Nine steps back end at the first page.' },
    { in: { start: 4, calls: [['visit', 8], ['visit', 8], ['back', 1], ['back', 1], ['forward', 5]] }, out: [null, null, 8, 4, 8], why: 'The same page twice in a row counts twice in the trail.' },
    { in: { start: 12, calls: [['back', 3], ['forward', 1], ['visit', 60], ['back', 1]] }, out: [12, 12, null, 12], why: 'With a single page in the trail you stay where you are.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'After 25,000 visits a single jump back can pass 25,000 pages. Taking every step one by one adds up to hundreds of millions.' },
    { is: 'Pages from 1 to 100,000, and 1 to 100,000 steps', so: 'There can be far more steps than pages in the trail. Then you stop at its end.', met: ({ calls }) => calls.some(([verb, x]) => verb !== 'visit' && x === 100000) },
  ],
  hints: [
    'What do you have to remember to go back? And what, to go forward again after that?',
    'Where does the page you are leaving go when you take a step back? And what happens to the pages ahead when you visit a new one?',
    'Instead of moving pages you can leave the trail where it is and move yourself. Which two numbers do you need then?',
  ],
  asks: {
    views: { trail: { type: 'row', label: 'trail', index: false } },
    *steps() {
      const draw = (say, trail, you, tone = {}, vars = {}) => ({ say, vars, trail: { cells: trail, at: { you }, tone } })
      yield draw('You begin at page 10 and follow references to 25, 7 and 31.', [10, 25, 7, 31], 3)
      yield draw('back 2: two steps back in the trail lead to page 25. The pages ahead are not lost.', [10, 25, 7, 31], 1, { good: [1], kept: [2, 3] }, { answer: 25 })
      yield draw('forward 1: one step ahead is page 7.', [10, 25, 7, 31], 2, { good: [2] }, { answer: 7 })
      yield draw('visit 40: a new page after the 7. The old way forward, page 31, is wiped out.', [10, 25, 7, 31], 2, { bad: [3] })
      yield draw('forward 3: there is nothing ahead. You stay at page 40.', [10, 25, 7, 40], 3, { good: [3] }, { answer: 40 })
      yield draw('After one step back to the 7, back 9 asks for more steps than there are. You stop at the first page.', [10, 25, 7, 40], 0, { good: [0] }, { answer: 10 })
    },
  },
  hidden: [
    { name: 'Only visits, then back', in: { start: 1, calls: [['visit', 2], ['visit', 3], ['visit', 4], ['back', 3]] }, breaks: 'Code that goes a single page, whatever the number says.', catches: ['Goes a single page, whatever the number says'] },
    { name: 'All the way back and all the way forward', in: { start: 1, calls: [['visit', 2], ['visit', 3], ['back', 100000], ['forward', 100000]] }, breaks: 'Code that does not move at all when there are too many steps.', catches: ['Does not move at all when there are too many steps', 'Goes a single page, whatever the number says'] },
    { name: 'Exactly as many steps as there are', in: { start: 5, calls: [['visit', 6], ['visit', 7], ['back', 2], ['forward', 2], ['back', 2]] }, breaks: 'Code that goes a single page, whatever the number says.', catches: ['Goes a single page, whatever the number says'] },
    { name: 'A new page after going back twice', in: { start: 1, calls: [['visit', 2], ['visit', 3], ['visit', 4], ['back', 1], ['back', 1], ['visit', 9], ['back', 1], ['forward', 2]] }, breaks: 'Code that puts a new page at the end of the whole trail.', catches: ['Keeps the old way forward after a new visit', 'Puts a new page at the end of the whole trail', 'Does not move at all when there are too many steps'] },
    { name: 'New trail shorter than the old one', in: { start: 1, calls: [['visit', 2], ['visit', 3], ['visit', 4], ['visit', 5], ['back', 4], ['visit', 6], ['visit', 7], ['forward', 9], ['back', 1], ['forward', 9]] }, breaks: 'Code that keeps the old way forward after a new visit.', catches: ['Keeps the old way forward after a new visit', 'Does not move at all when there are too many steps', 'Goes a single page, whatever the number says'] },
    { name: 'Visiting the page you came from', in: { start: 3, calls: [['visit', 8], ['visit', 3], ['back', 1], ['visit', 3], ['forward', 1], ['back', 2]] }, breaks: 'Code that puts a new page at the end of the whole trail, or that keeps the old way forward after a new visit.', catches: ['Keeps the old way forward after a new visit', 'Puts a new page at the end of the whole trail', 'Goes a single page, whatever the number says'] },
    { name: 'Forward without having gone back', in: { start: 100000, calls: [['forward', 1], ['visit', 1], ['forward', 1], ['back', 1]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Back at the very beginning', in: { start: 1, calls: [['back', 1]] }, breaks: 'Code that goes back to a page before the first one.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that does not move at all when there are too many steps, or that puts a new page at the end of the whole trail.', catches: ['Keeps the old way forward after a new visit', 'Puts a new page at the end of the whole trail', 'Does not move at all when there are too many steps', 'Goes a single page, whatever the number says'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Two stacks, one behind you, one ahead” runs out of time here in Python.', catches: ['two-stacks: python', 'Does not move at all when there are too many steps', 'Goes a single page, whatever the number says'], near: ['two-stacks: js, java, cpp'] },
  ],
  random(r, n = r.int(3, 12)) {
    const top = n > 12 ? 1000 : 30, far = n > 12 ? 40 : 3
    return { start: r.int(1, top), calls: r.list(n, () => { const verb = r.pick(['visit', 'visit', 'back', 'forward']); return [verb, r.int(1, verb === 'visit' ? top : far)] }) }
  },
  worst: (n) => ({ start: 1, calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['visit', i + 2] : [i % 2 ? 'back' : 'forward', 100000])) }),

  approaches: [
    {
      id: 'two-stacks',
      name: 'Two stacks, one behind you, one ahead',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. A visit is quick, but each step back or forward carries a page from one stack to the other. A long jump over the whole trail moves up to n pages.',
      idea: [
        'Put all pages behind you on one stack and all pages ahead on another. The nearest one lies on top of each.',
        'A step back lays the current page on the stack ahead and takes the top of the stack behind. A step forward does it the other way round. Stop early when a stack is empty.',
        'A visit lays the current page behind you and clears the stack ahead.',
      ],
      right: 'The pages behind, the current one and the pages ahead, read in this order, are always the whole trail. A step only moves the border by one page and changes nothing about the order. And a new visit makes the way ahead invalid, which is why this stack is emptied.',
      use: 'When people press the button once at a time, as in most programs. Then each call is a single step, and the two stacks are easy to follow.',
      views: { behind: { type: 'stack', label: 'behind you' }, now: { type: 'row', label: 'you are here', index: false }, ahead: { type: 'stack', label: 'ahead of you' } },
      *steps({ start, calls }) {
        const behind = [], ahead = [], out = []
        let now = start
        const top = (s) => (s.length ? [s.length - 1] : [])
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, behind: { cells: behind, tone: tone === 'forward' ? { good: top(behind) } : {} }, now: { cells: [now], tone: { now: [0] } }, ahead: { cells: ahead, tone: tone === 'back' ? { good: top(ahead) } : {} } })
        yield draw('begin', `You are at page ${start}. A stack is a pile: the last page laid on is taken first. One pile is for the way back, one for the way forward.`)
        for (const [verb, x] of calls) {
          if (verb === 'visit') {
            const lost = ahead.length
            behind.push(now)
            now = x
            ahead.length = 0
            out.push(null)
            yield draw('visit', `visit ${x}: page ${behind.at(-1)} goes onto the stack behind you. ${lost ? `The stack ahead is cleared, ${lost === 1 ? 'one page is' : `${lost} pages are`} forgotten.` : 'Nothing was ahead.'}`, 'forward')
            continue
          }
          const [from, to] = verb === 'back' ? [behind, ahead] : [ahead, behind]
          if (!from.length) yield draw([verb, `answer-${verb}`], `${verb} ${x}: the stack ${verb === 'back' ? 'behind' : 'ahead of'} you is empty. You stay at ${now}.`, '', { left: x, answer: now })
          let left = x
          for (; left && from.length; left--) {
            to.push(now)
            now = from.pop()
            const done = left === 1 || !from.length
            yield draw([verb, `step-${verb}`, ...(done ? [`answer-${verb}`] : [])], `${left === x ? `${verb} ${x}: lay` : 'Next step: lay'} ${to.at(-1)} on the other stack and take ${now}.${done ? left > 1 ? ` The stack is empty, so stop. The answer is ${now}.` : ` The answer is ${now}.` : ''}`, verb, { left: left - 1, ...(done ? { answer: now } : {}) })
          }
          out.push(now)
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Reader:
    def __init__(self, start):
        self.now = start                         #@ begin
        self.behind = []                         #@ begin
        self.ahead = []                          #@ begin

    def visit(self, page):
        self.behind.append(self.now)             #@ visit
        self.now = page                          #@ visit
        self.ahead.clear()                       #@ visit

    def back(self, steps):
        while steps > 0 and self.behind:         #@ back
            self.ahead.append(self.now)          #@ step-back
            self.now = self.behind.pop()         #@ step-back
            steps -= 1                           #@ step-back
        return self.now                          #@ answer-back

    def forward(self, steps):
        while steps > 0 and self.ahead:          #@ forward
            self.behind.append(self.now)         #@ step-forward
            self.now = self.ahead.pop()          #@ step-forward
            steps -= 1                           #@ step-forward
        return self.now                          #@ answer-forward
`,
        js: `
class Reader {
  constructor(start) {
    this.now = start;                            //@ begin
    this.behind = [];                            //@ begin
    this.ahead = [];                             //@ begin
  }
  visit(page) {
    this.behind.push(this.now);                  //@ visit
    this.now = page;                             //@ visit
    this.ahead = [];                             //@ visit
  }
  back(steps) {
    for (; steps > 0 && this.behind.length; steps--) {   //@ back
      this.ahead.push(this.now);                 //@ step-back
      this.now = this.behind.pop();              //@ step-back
    }
    return this.now;                             //@ answer-back
  }
  forward(steps) {
    for (; steps > 0 && this.ahead.length; steps--) {   //@ forward
      this.behind.push(this.now);                //@ step-forward
      this.now = this.ahead.pop();               //@ step-forward
    }
    return this.now;                             //@ answer-forward
  }
}
`,
        java: `
import java.util.*;

class Reader {
  private int now;                               //@ begin
  private final Deque<Integer> behind = new ArrayDeque<>();   //@ begin
  private final Deque<Integer> ahead = new ArrayDeque<>();    //@ begin

  Reader(int start) {
    now = start;                                 //@ begin
  }

  void visit(int page) {
    behind.push(now);                            //@ visit
    now = page;                                  //@ visit
    ahead.clear();                               //@ visit
  }

  int back(int steps) {
    for (; steps > 0 && !behind.isEmpty(); steps--) {   //@ back
      ahead.push(now);                           //@ step-back
      now = behind.pop();                        //@ step-back
    }
    return now;                                  //@ answer-back
  }

  int forward(int steps) {
    for (; steps > 0 && !ahead.isEmpty(); steps--) {   //@ forward
      behind.push(now);                          //@ step-forward
      now = ahead.pop();                         //@ step-forward
    }
    return now;                                  //@ answer-forward
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Reader {
  int now;                                       //@ begin
  vector<int> behind, ahead;                     //@ begin

 public:
  Reader(int start) : now(start) {}              //@ begin

  void visit(int page) {
    behind.push_back(now);                       //@ visit
    now = page;                                  //@ visit
    ahead.clear();                               //@ visit
  }

  int back(int steps) {
    for (; steps > 0 && !behind.empty(); steps--) {   //@ back
      ahead.push_back(now);                      //@ step-back
      now = behind.back();                       //@ step-back
      behind.pop_back();                         //@ step-back
    }
    return now;                                  //@ answer-back
  }

  int forward(int steps) {
    for (; steps > 0 && !ahead.empty(); steps--) {   //@ forward
      behind.push_back(now);                     //@ step-forward
      now = ahead.back();                        //@ step-forward
      ahead.pop_back();                          //@ step-forward
    }
    return now;                                  //@ answer-forward
  }
};
`,
      },
    },
    {
      id: 'one-list-with-a-place',
      name: 'One list, your place in it, and its end',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. A jump is one addition and one comparison, no matter how many steps it has. A visit writes one entry and never deletes anything.',
      idea: [
        'Leave the pages where they are and move yourself. The trail is a list, `place` says where you stand in it, and `last` says where it ends.',
        'Going back takes the steps off `place`, but not below 0. Going forward adds them, but not beyond `last`.',
        'A visit writes the new page into the next place and makes this the end of the trail. What still stands behind it is out of date. It need not be deleted, because `last` keeps you from getting there, and later visits write over it.',
      ],
      right: 'The valid trail is always the part from 0 to `last`, in the order of the visits. A jump only changes where you stand in it. A visit cuts it off right behind you and adds one page, which is just what writing one entry and setting `last` does. Entries behind `last` are never read before they are written anew.',
      use: 'Whenever somebody may jump over many pages at once. The idea to move an end mark and not to delete also makes a stack quick to cut off.',
      views: { trail: { type: 'row', label: 'trail, pale entries are out of date' } },
      *steps({ start, calls }) {
        const trail = [start], out = []
        let place = 0, last = 0
        const draw = (at, say, vars = {}, tone = 'now') => ({ at, say, vars: { place, last, ...vars }, trail: { cells: trail, at: { place, last }, tone: { gone: range(last + 1, trail.length), [tone]: [place] } } })
        yield draw('begin', `The pages will stay where they are, only you move. place says where you stand, last where the trail ends. Both are 0 at page ${start}.`)
        for (const [verb, x] of calls) {
          const from = place
          if (verb === 'visit') {
            const old = trail[place + 1], ahead = last - place
            place++
            trail[place] = x
            last = place
            out.push(null)
            yield draw(['visit', old === undefined ? 'longer' : 'over'], old === undefined ? `visit ${x}: write it into place ${place}. This is the end now.` : `visit ${x}: write it over the ${old} at place ${place}. ${ahead ? `The trail ends here now, so the old way forward is gone.` : `The ${old} was out of date anyway.`}`, {}, 'good')
          } else if (verb === 'back') {
            place = Math.max(0, place - x)
            out.push(trail[place])
            yield draw('back', `back ${x}: ${from - x < 0 ? `${from} − ${x} is below 0, so stop at place 0` : `from place ${from} to ${from} − ${x} = ${place}`}. There stands ${trail[place]}.`, { answer: trail[place] }, 'good')
          } else {
            place = Math.min(last, place + x)
            out.push(trail[place])
            yield draw('forward', `forward ${x}: ${from + x > last ? `${from} + ${x} is beyond the end, so stop at place ${last}` : `from place ${from} to ${from} + ${x} = ${place}`}. There stands ${trail[place]}.`, { answer: trail[place] }, 'good')
          }
        }
        yield draw([], `All ${calls.length} calls are answered, and no page was ever moved.`)
        return out
      },
      code: {
        python: `
class Reader:
    def __init__(self, start):
        self.trail = [start]                     #@ begin
        self.place = 0                           #@ begin
        self.last = 0                            #@ begin

    def visit(self, page):
        self.place += 1                          #@ visit
        if self.place == len(self.trail):        #@ visit
            self.trail.append(page)              #@ longer
        else:
            self.trail[self.place] = page        #@ over
        self.last = self.place                   #@ visit

    def back(self, steps):
        self.place = max(0, self.place - steps)  #@ back
        return self.trail[self.place]            #@ back

    def forward(self, steps):
        self.place = min(self.last, self.place + steps)   #@ forward
        return self.trail[self.place]            #@ forward
`,
        js: `
class Reader {
  constructor(start) {
    this.trail = [start];                        //@ begin
    this.place = 0;                              //@ begin
    this.last = 0;                               //@ begin
  }
  visit(page) {
    this.place++;                                //@ visit
    this.trail[this.place] = page;               //@ longer over
    this.last = this.place;                      //@ visit
  }
  back(steps) {
    this.place = Math.max(0, this.place - steps);   //@ back
    return this.trail[this.place];               //@ back
  }
  forward(steps) {
    this.place = Math.min(this.last, this.place + steps);   //@ forward
    return this.trail[this.place];               //@ forward
  }
}
`,
        java: `
import java.util.*;

class Reader {
  private final List<Integer> trail = new ArrayList<>();   //@ begin
  private int place = 0, last = 0;               //@ begin

  Reader(int start) {
    trail.add(start);                            //@ begin
  }

  void visit(int page) {
    place++;                                     //@ visit
    if (place == trail.size()) trail.add(page);  //@ longer
    else trail.set(place, page);                 //@ over
    last = place;                                //@ visit
  }

  int back(int steps) {
    place = Math.max(0, place - steps);          //@ back
    return trail.get(place);                     //@ back
  }

  int forward(int steps) {
    place = Math.min(last, place + steps);       //@ forward
    return trail.get(place);                     //@ forward
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Reader {
  vector<int> trail;                             //@ begin
  int place = 0, last = 0;                       //@ begin

 public:
  Reader(int start) : trail{start} {}            //@ begin

  void visit(int page) {
    place++;                                     //@ visit
    if (place == (int)trail.size()) trail.push_back(page);   //@ longer
    else trail[place] = page;                    //@ over
    last = place;                                //@ visit
  }

  int back(int steps) {
    place = max(0, place - steps);               //@ back
    return trail[place];                         //@ back
  }

  int forward(int steps) {
    place = min(last, place + steps);            //@ forward
    return trail[place];                         //@ forward
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the old way forward after a new visit',
      js: `
class Reader {
  constructor(start) { this.now = start; this.behind = []; this.ahead = []; }
  visit(page) { this.behind.push(this.now); this.now = page; }
  back(steps) {
    for (; steps && this.behind.length; steps--) { this.ahead.push(this.now); this.now = this.behind.pop(); }
    return this.now;
  }
  forward(steps) {
    for (; steps && this.ahead.length; steps--) { this.behind.push(this.now); this.now = this.ahead.pop(); }
    return this.now;
  }
}
`,
    },
    {
      name: 'Puts a new page at the end of the whole trail',
      js: `
class Reader {
  constructor(start) { this.trail = [start]; this.place = 0; }
  visit(page) { this.trail.push(page); this.place = this.trail.length - 1; }
  back(steps) { this.place = Math.max(0, this.place - steps); return this.trail[this.place]; }
  forward(steps) { this.place = Math.min(this.trail.length - 1, this.place + steps); return this.trail[this.place]; }
}
`,
    },
    {
      name: 'Does not move at all when there are too many steps',
      js: `
class Reader {
  constructor(start) { this.trail = [start]; this.place = 0; }
  visit(page) { this.trail.length = ++this.place; this.trail.push(page); }
  back(steps) { if (steps <= this.place) this.place -= steps; return this.trail[this.place]; }
  forward(steps) { if (this.place + steps < this.trail.length) this.place += steps; return this.trail[this.place]; }
}
`,
    },
    {
      name: 'Goes a single page, whatever the number says',
      js: `
class Reader {
  constructor(start) { this.trail = [start]; this.place = 0; }
  visit(page) { this.trail.length = ++this.place; this.trail.push(page); }
  back(steps) { if (this.place > 0) this.place--; return this.trail[this.place]; }
  forward(steps) { if (this.place < this.trail.length - 1) this.place++; return this.trail[this.place]; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Not clearing the way ahead', text: 'After a new visit there is no forward any more. If the old pages stay on their stack, forward suddenly leads to an article that has nothing to do with the new one.', wrong: 'Keeps the old way forward after a new visit', shows: { start: 1, calls: [['visit', 2], ['back', 1], ['visit', 3], ['forward', 1]] } },
    { title: 'Appending instead of cutting off', text: 'The new page belongs right behind the page you stand on, not behind the end of the old trail. Otherwise a step back leads to a page you had left out.', wrong: 'Puts a new page at the end of the whole trail', shows: { start: 1, calls: [['visit', 2], ['back', 1], ['visit', 3], ['back', 1]] } },
    { title: 'Refusing a jump that is too long', text: 'More steps than pages are allowed. Then you go as far as the trail reaches and do not stay where you are. A `max` with 0 and a `min` with the end do it.', wrong: 'Does not move at all when there are too many steps', shows: { start: 1, calls: [['visit', 2], ['visit', 3], ['back', 5]] } },
    { title: 'Taking the length of the list for the end of the trail', text: 'If entries are written over and not deleted, the list can be longer than the trail. Compare with `last`, not with the length, or forward reaches pages that are out of date.' },
  ],
  questions: [
    { q: 'Which way do browsers use?', a: 'A list with a place in it, much like the second way. The long press on the back button that shows the last pages is a look at this list, and choosing one of them is a jump over several steps.' },
    { q: 'Is it a problem that old entries stay in the list?', a: 'Not for the answers. They take up space until they are written over. If pages are large, delete them at the visit. Each entry is written once and deleted once, so this does not make the whole slower.' },
    { q: 'What is the same in undo and redo?', a: 'The rule about new things: after you have taken something back, a new change makes the old way forward invalid. In both cases two stacks or a list with a place do the job.' },
    { q: 'How can the trail be limited to the last 50 pages?', a: 'Use a list of 50 places as a ring: `place` counts on, and the page is stored at `place % 50`. If the trail has more than 50 pages after a visit, the oldest one was written over, and the place of the first valid page moves on by one. Going back then stops there and not at place 0.' },
  ],
}
