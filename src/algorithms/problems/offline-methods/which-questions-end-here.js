const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sheet = (drawers) => drawers.map((list, room) => [room, list === null ? ' ' : list.length ? list.join(', ') : '–'])
const bars = (questions) => ({ bars: questions.map(([first, last], q) => [first, last, String(q)]), row: questions.map((_, q) => q) })

export default {
  rank: 29002,
  title: 'Which questions end here',
  known: ['offline queries', 'bucketing'],
  also: ['group queries by right endpoint', 'bucket queries by end', 'queries grouped by last index'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'offline-methods': 'small-steps-first' },
  tags: ['offline queries', 'counting'],
  topics: ['arrays'],
  about: 'Visitors ask a museum guide about stretches of rooms. List for each room the questions she can answer before she leaves it.',

  task: [
    'A guide leads a group through the rooms of a museum, from room 0 to room `rooms − 1`. The visitors have handed in their questions beforehand. Question `i` is about all rooms from `first` to `last`, both included, and is given as `questions[i] = [first, last]`.',
    'The guide can answer a question as soon as the group has seen its last room, and she does it there. Return a list with one entry for each room: the numbers of the questions she answers in it, in the order in which they were handed in. The questions are numbered from 0. A room without questions gets an empty list.',
  ],
  call: {
    name: 'answeredIn',
    takes: {
      rooms: { type: 'int', label: 'Number of rooms', min: 1, max: 200000, most: 7 },
      questions: { type: 'int[][]', label: 'Questions: [first, last]', min: 0, max: 199999, least: 0, upTo: 200000, most: 6 },
    },
    gives: 'int[][]',
    valid({ rooms, questions }) {
      for (const q of questions) {
        if (q.length !== 2) return 'Questions: each one needs two rooms, the first and the last.'
        if (q[0] > q[1]) return `Questions: ${q[0]} to ${q[1]} ends before it begins.`
        if (q[1] >= rooms) return `Questions: there is no room ${q[1]}. The last one is ${rooms - 1}.`
      }
    },
  },
  examples: [
    { in: { rooms: 6, questions: [[1, 4], [0, 2], [3, 4], [2, 2], [0, 0]] }, out: [[4], [], [1, 3], [], [0, 2], []], why: 'Questions 1 and 3 both end with room 2, so she answers them there. That question 3 is about this one room only makes no difference. In rooms 1, 3 and 5 there is nothing to answer.' },
    { in: { rooms: 3, questions: [[0, 2], [2, 2], [1, 2]] }, out: [[], [], [0, 1, 2]], why: 'All three questions have to wait for the last room. There they keep the order in which they were handed in.' },
  ],
  limits: [
    { is: '1 to 200,000 rooms', so: 'The answer has one entry for each of them, also where nothing is asked.' },
    { is: '0 to 200,000 questions', so: 'Reading all questions again in every room takes up to 40 billion looks.' },
  ],
  hints: [
    'A question names two rooms. Which of the two decides where it is answered?',
    'You could stand in each room and search the whole list for questions that end there. Turn that round: take a question and ask where it belongs.',
    'Give each room an empty drawer before you begin. Then one walk through the questions is enough. What do you put into a drawer, and why is the order right without any sorting?',
  ],
  asks: {
    views: { questions: { type: 'intervals', label: 'questions 0 to 4, over the rooms' }, answered: { type: 'map', label: 'room → questions answered there' } },
    *steps({ rooms, questions }) {
      const blank = Array(rooms).fill(null), draw = (say, at = null, tone = {}, drawers = blank, low = {}) => ({ say, questions: { ...bars(questions), tone, at: { room: at } }, answered: { pairs: sheet(drawers), tone: low } })
      yield draw('Five questions, each about some rooms in a row. The museum has the rooms 0 to 5.')
      yield draw('In room 0 question 4 can be answered, it is about this room alone.', 0, { good: [4] }, [[4], null, null, null, null, null], { good: [0] })
      yield draw('Question 1 begins in room 0 too, but it goes on to room 2. So it has to wait.', 0, { bad: [1] }, [[4], null, null, null, null, null])
      yield draw('In room 1 nothing ends. Its entry is an empty list, drawn as a dash.', 1, {}, [[4], [], null, null, null, null], { now: [1] })
      yield draw('In room 2 two questions end. Question 1 was handed in before question 3.', 2, { good: [1, 3] }, [[4], [], [1, 3], null, null, null], { good: [2] })
    },
  },
  hidden: [
    { name: 'No questions at all', in: { rooms: 3, questions: [] }, breaks: 'Returning an empty list. Three rooms need three entries, also when each of them is empty.', catches: ['Leaves out rooms without questions'] },
    { name: 'One room, two questions', in: { rooms: 1, questions: [[0, 0], [0, 0]] }, breaks: 'Keeping one question for each room. The second one pushes the first out of its place.', catches: ['Keeps only one question for each room'] },
    { name: 'All begin in the first room', in: { rooms: 4, questions: [[0, 3], [0, 1], [0, 2]] }, breaks: 'Filing by the first room. Then all three would be answered at the entrance, before anybody has seen a thing.', catches: ['Files each question under its first room'] },
    { name: 'Handed in backwards', in: { rooms: 4, questions: [[3, 3], [1, 2], [0, 0]] }, breaks: 'Sorting the questions by their last room and numbering them afterwards. Question 0 is the one of room 3, not that of room 0.', catches: ['Numbers the questions after sorting them'] },
    { name: 'Four in the same room', in: { rooms: 3, questions: [[1, 1], [0, 1], [1, 1], [0, 1]] }, breaks: 'Laying each question on top of the earlier ones. They come out with the newest first then.', catches: ['Lays the newest question on top'] },
    { name: 'Two rooms, two questions', in: { rooms: 2, questions: [[0, 0], [0, 1]] }, breaks: 'Making one empty list and giving the same one to every room. What goes into one drawer shows up in all.', catches: ['Gives all rooms the same drawer'] },
    { name: 'Gaps at both ends', in: { rooms: 7, questions: [[0, 3], [2, 5], [3, 3]] }, breaks: 'Listing only the rooms where something is asked. Rooms 0 and 6 and all between them need their own entry.', catches: ['Leaves out rooms without questions'] },
    { name: 'Largest size, one question in each room', size: 200000, make: 'worst', want: ({ rooms }) => range(0, rooms).map((room) => [rooms - 1 - room]), breaks: 'Searching all questions anew in each room. That makes 40 billion looks.', catches: ['search-in-every-room', 'Numbers the questions after sorting them'] },
    { name: 'Largest size, all in the last room', size: 200000, make: (r, n) => ({ rooms: n, questions: range(0, n).map((i) => [(i * 7) % n, n - 1]) }), want: ({ rooms, questions }) => range(0, rooms).map((room) => (room === rooms - 1 ? range(0, questions.length) : [])), breaks: 'Putting each question in front of the others by moving them all. One drawer holds 200,000 here.', catches: ['search-in-every-room', 'Lays the newest question on top'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every way that looks at all questions more than a few times. About a third of the rooms stay empty.', catches: ['search-in-every-room', 'Leaves out rooms without questions'] },
  ],
  random(r, n = r.int(1, 6)) {
    const rooms = n > 8 ? n : r.int(1, 7), count = n > 8 ? n : r.int(0, 6)
    return { rooms, questions: r.list(count, () => { const last = r.int(0, rooms - 1); return [r.chance(0.3) ? last : r.int(0, last), last] }) }
  },
  worst: (n) => ({ rooms: n, questions: range(0, n).map((i) => [Math.max(0, n - 1 - i - (i % 5)), n - 1 - i]) }),

  approaches: [
    {
      id: 'search-in-every-room',
      name: 'Search all questions in every room',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each of the n rooms looks at all q questions. With 200,000 of both that is 40 billion looks. Besides the answer nothing is kept.',
      idea: [
        'Follow the guide. In each room go through the whole list of questions and write down those whose last room is this one.',
        'The list is read from the front every time, so the numbers come out in the order in which the questions were handed in.',
      ],
      right: 'A question has exactly one last room. It is found when the guide stands there, because all questions are looked at, and nowhere else. A room that no question ends in adds an empty list, as it should.',
      use: 'For one or two rooms, or for a small list.',
      views: { questions: { type: 'intervals', label: 'questions over the rooms' }, answered: { type: 'map', label: 'room → questions answered there' } },
      *steps({ rooms, questions }) {
        const answered = []
        const draw = () => sheet(range(0, rooms).map((room) => answered[room] ?? null))
        yield { at: 'begin', say: questions.length ? 'The guide starts in room 0. No room has an entry yet.' : 'There are no questions, but every room still needs an entry.', vars: {}, questions: { ...bars(questions), at: { room: null } }, answered: { pairs: draw() } }
        for (let room = 0; room < rooms; room++) {
          const here = range(0, questions.length).filter((q) => questions[q][1] === room)
          answered.push(here)
          yield { at: ['search', ...(here.length ? ['take'] : []), 'add'], say: `Room ${room}: ${here.length ? `going through all questions, ${here.length === 1 ? 'number' : 'numbers'} ${words(here)} ${here.length === 1 ? 'ends' : 'end'} here.` : 'no question ends here, so the entry is empty.'}`, vars: { room }, questions: { ...bars(questions), tone: { good: here, gone: range(0, questions.length).filter((q) => questions[q][1] < room) }, at: { room } }, answered: { pairs: draw(), tone: { [here.length ? 'good' : 'now']: [room] } } }
        }
        yield { at: 'end', say: 'The group has left the last room, and every room has its entry.', vars: {}, questions: { ...bars(questions), at: { room: null } }, answered: { pairs: draw() } }
        return answered
      },
      code: {
        python: `
def answered_in(rooms, questions):
    answered = []                                     #@ begin
    for room in range(rooms):
        here = []
        for number, question in enumerate(questions):    #@ search
            if question[1] == room:                      #@ search
                here.append(number)                      #@ take
        answered.append(here)                            #@ add
    return answered                                      #@ end
`,
        js: `
function answeredIn(rooms, questions) {
  const answered = [];                               //@ begin
  for (let room = 0; room < rooms; room++) {
    const here = [];
    for (let i = 0; i < questions.length; i++) {     //@ search
      if (questions[i][1] === room) here.push(i);    //@ search take
    }
    answered.push(here);                             //@ add
  }
  return answered;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> answeredIn(int rooms, int[][] questions) {
    List<List<Integer>> answered = new ArrayList<>();    //@ begin
    for (int room = 0; room < rooms; room++) {
      List<Integer> here = new ArrayList<>();
      for (int i = 0; i < questions.length; i++) {       //@ search
        if (questions[i][1] == room) here.add(i);        //@ search take
      }
      answered.add(here);                                //@ add
    }
    return answered;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> answeredIn(int rooms, const vector<vector<int>>& questions) {
  vector<vector<int>> answered;                          //@ begin
  for (int room = 0; room < rooms; room++) {
    vector<int> here;
    for (int i = 0; i < (int)questions.size(); i++) {    //@ search
      if (questions[i][1] == room) here.push_back(i);    //@ search take
    }
    answered.push_back(here);                            //@ add
  }
  return answered;                                       //@ end
}
`,
      },
    },
    {
      id: 'a-drawer-for-each-room',
      name: 'A drawer for each room',
      time: 'O(n + q)', space: 'O(n + q)', growth: false,
      cost: 'n empty drawers, then one step for each of the q questions. With 200,000 of both that is 400,000 small steps.',
      idea: [
        'A question knows where it ends, so nobody has to search for it. Set up an empty drawer for each room, and lay the number of each question into the drawer of its last room.',
        'Go through the questions in the order in which they were handed in and always add at the back. Then each drawer is in order without any sorting.',
      ],
      right: 'Every question is touched once and goes into one drawer, the one of its last room. So no drawer holds a wrong question and none is missing. Smaller numbers are laid down first, and the later ones come behind them, which is the order that was asked for.',
      use: 'As the first step of many offline methods. Afterwards a single walk through the list can answer each question at the moment when everything it needs has been seen.',
      views: { questions: { type: 'intervals', label: 'questions over the rooms' }, drawers: { type: 'map', label: 'drawers: room → questions' } },
      *steps({ rooms, questions }) {
        const drawers = range(0, rooms).map(() => [])
        yield { at: 'empty', say: `Set up ${rooms === 1 ? 'one empty drawer' : `${rooms} empty drawers`}, one for each room.`, vars: {}, questions: { ...bars(questions), at: { last: null } }, drawers: { pairs: sheet(drawers) } }
        for (let number = 0; number < questions.length; number++) {
          const [first, last] = questions[number], held = drawers[last].length
          drawers[last].push(number)
          yield { at: 'file', say: `Question ${number} is about ${first === last ? `room ${first} alone` : `rooms ${first} to ${last}`}. ${held ? `In drawer ${last} it goes behind the ${held === 1 ? 'one that is' : `${held} that are`} there already.` : `Its number goes into drawer ${last}.`}`, vars: { number, last }, questions: { ...bars(questions), tone: { now: [number], gone: range(0, number) }, at: { last } }, drawers: { pairs: sheet(drawers), tone: { good: [last] } } }
        }
        yield { at: 'end', say: 'Every question lies in its drawer. Drawers that stayed empty belong to the answer too.', vars: {}, questions: { ...bars(questions), at: { last: null } }, drawers: { pairs: sheet(drawers) } }
        return drawers
      },
      code: {
        python: `
def answered_in(rooms, questions):
    drawers = [[] for _ in range(rooms)]                  #@ empty
    for number, (first, last) in enumerate(questions):    #@ file
        drawers[last].append(number)                      #@ file
    return drawers                                        #@ end
`,
        js: `
function answeredIn(rooms, questions) {
  const drawers = Array.from({ length: rooms }, () => []);      //@ empty
  questions.forEach(([first, last], number) => {
    drawers[last].push(number);                                 //@ file
  });
  return drawers;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> answeredIn(int rooms, int[][] questions) {
    List<List<Integer>> drawers = new ArrayList<>();                          //@ empty
    for (int room = 0; room < rooms; room++) drawers.add(new ArrayList<>());  //@ empty
    for (int number = 0; number < questions.length; number++) {
      int last = questions[number][1];                                        //@ file
      drawers.get(last).add(number);                                          //@ file
    }
    return drawers;                                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> answeredIn(int rooms, const vector<vector<int>>& questions) {
  vector<vector<int>> drawers(rooms);                            //@ empty
  for (int number = 0; number < (int)questions.size(); number++) {
    int last = questions[number][1];                             //@ file
    drawers[last].push_back(number);                             //@ file
  }
  return drawers;                                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Files each question under its first room',
      js: `
function answeredIn(rooms, questions) {
  const drawers = Array.from({ length: rooms }, () => []);
  questions.forEach(([first], number) => drawers[first].push(number));
  return drawers;
}
`,
    },
    {
      name: 'Leaves out rooms without questions',
      js: `
function answeredIn(rooms, questions) {
  const drawers = new Map();
  questions.forEach(([, last], number) => {
    if (!drawers.has(last)) drawers.set(last, []);
    drawers.get(last).push(number);
  });
  return [...drawers.keys()].sort((a, b) => a - b).map((room) => drawers.get(room));
}
`,
    },
    {
      name: 'Gives all rooms the same drawer',
      js: `
function answeredIn(rooms, questions) {
  const drawers = Array(rooms).fill([]);
  questions.forEach(([, last], number) => drawers[last].push(number));
  return drawers;
}
`,
    },
    {
      name: 'Numbers the questions after sorting them',
      js: `
function answeredIn(rooms, questions) {
  const sorted = [...questions].sort((a, b) => a[1] - b[1]);
  const drawers = Array.from({ length: rooms }, () => []);
  sorted.forEach(([, last], number) => drawers[last].push(number));
  return drawers;
}
`,
    },
    {
      name: 'Lays the newest question on top',
      js: `
function answeredIn(rooms, questions) {
  const drawers = Array.from({ length: rooms }, () => []);
  questions.forEach(([, last], number) => drawers[last].push(number));
  return drawers.map((drawer) => drawer.reverse());
}
`,
    },
    {
      name: 'Keeps only one question for each room',
      js: `
function answeredIn(rooms, questions) {
  const drawers = Array.from({ length: rooms }, () => []);
  questions.forEach(([, last], number) => { drawers[last] = [number]; });
  return drawers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Filing by the first room', text: 'At the first room of a question only its beginning is known. Everything it asks about has been seen at the last one, so that is where it can be answered.', wrong: 'Files each question under its first room', shows: { rooms: 2, questions: [[0, 1]] } },
    { title: 'One list for all rooms', text: '`Array(rooms).fill([])` in JavaScript and `[[]] * rooms` in Python make a single list and hand it out many times. Every question then seems to end in every room. Make a new list for each room.', wrong: 'Gives all rooms the same drawer', shows: { rooms: 2, questions: [[0, 0], [0, 1]] } },
    { title: 'Sorting first, counting later', text: 'Sorting the questions is not needed. If you do it anyway, take the numbers along: after sorting, the place in the list is no longer the number under which the question was handed in.', wrong: 'Numbers the questions after sorting them', shows: { rooms: 2, questions: [[1, 1], [0, 0]] } },
    { title: 'Forgetting the quiet rooms', text: 'With a map from room to questions, a room that nobody asks about has no entry at all. Then the third list no longer belongs to the third room.', wrong: 'Leaves out rooms without questions', shows: { rooms: 3, questions: [[0, 2]] } },
  ],
  questions: [
    { q: 'What do I do with these drawers afterwards?', a: 'Walk through the list once, from left to right, and keep up to date whatever the questions need, for example the last place of each value. At each place open its drawer and answer what lies in it. That is how the number of different values in many ranges is found.' },
    { q: 'Why the last place and not the first?', a: 'A walk from left to right knows everything up to the place where it stands. A question is ready when its right end has been reached. Whoever walks from the back files the questions by their first place instead.' },
    { q: 'Is sorting the questions by their end just as good?', a: 'It works too, with O(q log q) and the numbers taken along. Drawers are quicker, because the ends are small whole numbers and can name a place directly.' },
    { q: 'Can I do it without a list for each room?', a: 'Yes. Count how many questions end in each room, turn the counts into starting places by adding them up, and write all numbers into one long list. That needs two walks and is kinder to the memory.' },
  ],
  related: ['sort-the-questions-and-find-the-way-back', 'different-values-in-a-range', 'different-values-from-here-to-the-end', 'points-inside-many-rectangles'],
}
