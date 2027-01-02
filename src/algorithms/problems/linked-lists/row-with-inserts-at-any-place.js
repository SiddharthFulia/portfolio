const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

/** One fast right answer as a text. Each wrong answer is this text with one place changed. */
const FAST = `
function scenesAt(steps) {
  const limit = steps.length > 100 ? 8 * Math.floor(Math.sqrt(steps.length)) : 4;
  const blocks = [[]], answers = [];
  for (let [kind, place, scene] of steps) {
    let b = 0;
    if (kind === 1) {
      while (place > blocks[b].length) place -= blocks[b++].length;
      blocks[b].splice(place, 0, scene);
      if (blocks[b].length > limit) blocks.splice(b + 1, 0, blocks[b].splice(limit >> 1));
    } else {
      while (place >= blocks[b].length) place -= blocks[b++].length;
      if (kind === 2) blocks[b].splice(place, 1);
      else answers.push(blocks[b][place]);
    }
  }
  return answers;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)

const ANSWERS = { type: 'row', label: 'answers', index: false }
const BLOCKS = { type: 'grid', label: 'the arrays, each with its length' }
/** The short arrays one below the other. `lit` maps a tone to cells [block, place]. */
const drawn = (blocks, lit = {}) => {
  const wide = Math.max(5, ...blocks.map((b) => b.length))
  return { rows: blocks.map((b) => range(0, wide).map((i) => b[i] ?? '')), left: blocks.map((b) => String(b.length)), top: range(0, wide).map(String), tone: lit }
}
const whole = (b, blocks) => range(0, blocks[b].length).map((i) => [b, i])

export default {
  rank: 9033,
  title: 'Row with inserts at any place',
  known: ['Square root decomposition', 'Unrolled linked list'],
  also: ['rope', 'dynamic array with insert and erase at index', 'sqrt blocks with splitting'],
  level: 'very hard',
  sections: ['offline-methods', 'design'],
  parts: { 'linked-lists': 'lists-inside-structures', 'offline-methods': 'square-root', design: 'ordered-sets' },
  tags: ['square root blocks', 'linked list', 'design'],
  topics: ['linked-lists', 'arrays'],
  about: 'Values come into a row at any place and leave it again, and in between somebody asks for the value at a place. Both have to be quick.',

  task: [
    'In the cutting room a film is a row of scenes, and every scene has a number. The film is empty at first. You get the work as a list `steps`, each with three numbers `[kind, place, scene]`. Places are counted from 0.',
    '`[1, place, scene]`: the scene is put in so that it then stands at `place`. All scenes from there on move back by one. `place` can also be the end of the film. `[2, place, 0]`: the scene at `place` is taken out, and the gap closes. `[3, place, 0]`: which scene stands at `place` now?',
    'Return the answers in order. The same scene number can be in the film more than once.',
  ],
  call: {
    name: 'scenesAt',
    takes: { steps: { type: 'int[][]', label: 'Steps (kind, place, scene)', min: 0, max: 1000000000, least: 1, upTo: 250000, most: 12 } },
    gives: 'int[]',
    valid({ steps }) {
      let long = 0
      for (const step of steps) {
        if (step.length !== 3) return 'Every step has three numbers: kind, place and scene.'
        const [kind, place, scene] = step
        if (kind < 1 || kind > 3) return 'There are only the kinds 1, 2 and 3.'
        if (kind === 1 ? place > long : place >= long) return `The film has only ${some(long, 'scene')} at that moment.`
        if (kind !== 1 && scene !== 0) return 'In steps of kind 2 and 3 the third number is 0.'
        if (kind !== 3) long += kind === 1 ? 1 : -1
      }
    },
  },
  examples: [
    { in: { steps: [[1, 0, 7], [1, 0, 4], [1, 2, 9], [1, 1, 5], [3, 2, 0], [1, 3, 8], [2, 3, 0], [3, 3, 0], [1, 4, 6], [2, 0, 0], [3, 1, 0]] }, out: [7, 9, 7], why: 'After four steps the film is 4, 5, 7, 9, and the 7 stands at place 2. The 8 comes in before the 9 and is taken out again. In the end the film is 5, 7, 9, 6.' },
    { in: { steps: [[1, 0, 6], [2, 0, 0], [1, 0, 2], [1, 1, 2], [3, 0, 0]] }, out: [2], why: 'The film is empty once in between. Then scene 2 is put in twice.' },
  ],
  limits: [
    { is: '1 to 250,000 steps', so: 'In one array an insert at the front moves everything behind it. With 250,000 inserts that is 31 billion moves in total, too many even for quick memory.' },
    { is: 'The places depend on all steps before', so: 'You cannot give the scenes fixed places at the beginning and only count what is there.' },
  ],
  hints: [
    'In an array you find a place at once, but an insert moves everything behind it. In a linked list an insert is quick. What is slow there?',
    'Put the two together: a chain whose nodes are short arrays. How do you find a place if every array tells how many scenes it holds?',
    'What happens if all inserts go into the same short array? What has to be done as soon as it gets too long, and how many arrays can come to be in this way?',
  ],
  asks: {
    views: { film: { type: 'row', label: 'the film, places counted from 0' }, answers: ANSWERS },
    *steps() {
      const draw = (say, film, answers, tone = {}) => ({ say, film: { cells: film.map(([, x]) => x), ids: film.map(([id]) => id), tone }, answers: { cells: answers } })
      const [a, b, c, d, e, f] = [['a', 7], ['b', 4], ['c', 9], ['d', 5], ['e', 8], ['f', 6]]
      yield draw('Scene 7 is the first. Then 4 comes in at place 0, before it, and 9 at place 2, the end.', [b, a, c], [], { now: [0, 2] })
      yield draw('Scene 5 is put in at place 1, so 7 and 9 move back.', [b, d, a, c], [], { now: [1], pair: [2, 3] })
      yield draw('Which scene stands at place 2? It is the 7.', [b, d, a, c], [7], { good: [2] })
      yield draw('Scene 8 comes in at place 3, and only the 9 has to move.', [b, d, a, e, c], [7], { now: [3], pair: [4] })
      yield draw('The scene at place 3 is taken out again, and the gap closes. Now place 3 has the 9.', [b, d, a, c], [7, 9], { good: [3] })
      yield draw('Scene 6 comes to the end, at place 4.', [b, d, a, c, f], [7, 9], { now: [4] })
      yield draw('Place 0 is taken out. All move up by one, and at place 1 stands the 7.', [d, a, c, f], [7, 9, 7], { good: [1] })
    },
  },
  hidden: [
    { name: 'A single scene', in: { steps: [[1, 0, 7]] }, breaks: 'Expecting at least one question. The answer is an empty list.' },
    { name: 'Empty and full again', in: { steps: [[1, 0, 6], [1, 1, 8], [2, 0, 0], [2, 0, 0], [1, 0, 3], [1, 0, 9], [3, 1, 0], [3, 0, 0]] }, breaks: 'Losing the way in when the film has become empty.', catches: ['Puts the scene behind the place'] },
    { name: 'Always at the front', in: { steps: [...range(1, 8).map((x) => [1, 0, x]), [3, 0, 0], [3, 3, 0], [3, 5, 0], [3, 6, 0]] }, breaks: 'Mixing up the two halves of an array that was split. The film is 7, 6, 5 and so on down to 1.', catches: ['Puts the new half in front', 'Loses a scene when it splits'] },
    { name: 'Always at the end', in: { steps: [...range(0, 7).map((i) => [1, i, 10 + i]), [3, 6, 0], [3, 2, 0], [3, 4, 0], [3, 0, 0]] }, breaks: 'Looking for a place behind the last scene. It is allowed for an insert, and the film is not empty.', catches: ['Loses a scene when it splits'] },
    { name: 'The same number again and again', in: { steps: [[1, 0, 5], [1, 1, 2], [1, 2, 5], [1, 3, 8], [1, 4, 5], [2, 2, 0], [3, 0, 0], [3, 1, 0], [3, 2, 0], [3, 3, 0]] }, breaks: 'Looking for the number and not for the place. There are three scenes 5, and the middle one has to go.', catches: ['Takes out the first scene with this number'] },
    { name: 'The first ones all go', in: { steps: [...range(0, 6).map((i) => [1, i, i + 1]), [2, 0, 0], [2, 0, 0], [3, 0, 0], [1, 0, 9], [3, 0, 0], [3, 1, 0]] }, breaks: 'Reading from an array that has become empty. After two steps nothing is left in the first one if arrays hold two or three scenes.', catches: ['Stops one too early when it asks'] },
    { name: 'Scene 0 and the largest number', in: { steps: [[1, 0, 1000000000], [1, 0, 0], [3, 1, 0], [3, 0, 0], [2, 0, 0], [3, 0, 0]] }, breaks: 'Taking 0 for an empty place, or answering only when all steps are done.', catches: ['Looks up all answers at the end'] },
    { name: 'Forty thousand steps of all kinds', size: 40000, make: (r, n) => cutting(r, n, 0.55, 0.2, 1, 9), breaks: 'Small slips that need many splits. The film grows to 14,000 scenes.', catches: ['Loses a scene when it splits', 'Puts the new half in front', 'Stops one too early when it asks', 'Takes out the first scene with this number'] },
    { name: 'Largest size, always at the front', size: 250000, make: 'worst', breaks: 'One array, or arrays that are never split. Each of 245,000 inserts moves the whole film.', catches: ['one-array: js, python, cpp'], near: ['one-array: java'] },
    { name: 'Largest size, all near the front', size: 250000, make: (r, n) => cutting(r, n, 0.96, 0.01, 0.05), breaks: 'Splitting only once, or into fixed arrays. All inserts go to the first twentieth of the film.', catches: ['one-array: js, python, cpp', 'Loses a scene when it splits', 'Puts the new half in front'], near: ['one-array: java'] },
    { name: 'Largest size, as many in as out', size: 250000, make: (r, n) => cutting(r, n, 0.35, 0.33, 1, 60), breaks: 'Arrays that run empty. Scenes come and go all over the film, and it stays short.', catches: ['Stops one too early when it asks', 'Takes out the first scene with this number'] },
  ],
  random(r, n = r.int(5, 12)) {
    return cutting(r, n, r.pick([0.45, 0.65]), 0.2, 1, r.pick([3, 9]))
  },
  worst: (n) => ({ steps: range(0, n).map((i) => (i < Math.ceil(n * 0.98) ? [1, 0, i] : [3, Math.ceil(n * 0.98) - 1 - (i % 3), 0])) }),

  approaches: [
    {
      id: 'one-array',
      name: 'One array',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n steps. A question costs one step, but an insert or a removal moves everything behind the place, up to n scenes.',
      idea: 'Keep the film in one array, as it is written down. Every language has a command that puts a value in at a place and one that takes it out. An answer is a single look.',
      right: 'The array is the film after every step, so there is nothing to prove. The price is hidden in the two commands: they look like one step, but they move all later values by one place.',
      use: 'For some ten thousand steps it is the best choice, because moving values that lie next to each other is very quick. For far more it gets too slow all at once.',
      views: { film: { type: 'row', label: 'the film in one array' }, answers: ANSWERS },
      *steps({ steps }) {
        const film = [], answers = []
        let id = 0
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, film: { cells: film.map((s) => s.x), ids: film.map((s) => s.id), tone }, answers: { cells: [...answers] } })
        yield draw('begin', 'The film is an empty array.', {})
        for (const [kind, place, x] of steps) {
          if (kind === 1) {
            const moves = film.length - place
            film.splice(place, 0, { x, id: id++ })
            yield draw('put', `Put scene ${x} in at place ${place}. ${moves ? `${some(moves, 'scene')} behind it ${moves === 1 ? 'moves' : 'move'} back.` : 'It is the end, so nothing has to move.'}`, { place }, { now: [place], pair: range(place + 1, film.length) })
          } else if (kind === 2) {
            const [gone] = film.splice(place, 1), moves = film.length - place
            yield draw('take', `Take scene ${gone.x} out at place ${place}. ${moves ? `${some(moves, 'scene')} behind it ${moves === 1 ? 'moves' : 'move'} up.` : 'It was the last one.'}`, { place }, { pair: range(place, film.length) })
          } else {
            answers.push(film[place].x)
            yield draw('ask', `Place ${place} has scene ${film[place].x}. That is one look.`, { place }, { good: [place] })
          }
        }
        yield draw('done', `All steps are done, with ${some(answers.length, 'answer')}.`, {})
        return answers
      },
      code: {
        python: `
def scenes_at(steps):
    film = []                            #@ begin
    answers = []                         #@ begin
    for kind, place, scene in steps:
        if kind == 1:
            film.insert(place, scene)    #@ put
        elif kind == 2:
            film.pop(place)              #@ take
        else:
            answers.append(film[place])  #@ ask
    return answers                       #@ done
`,
        js: `
function scenesAt(steps) {
  const film = [];                       //@ begin
  const answers = [];                    //@ begin
  for (const [kind, place, scene] of steps) {
    if (kind === 1) {
      film.splice(place, 0, scene);      //@ put
    } else if (kind === 2) {
      film.splice(place, 1);             //@ take
    } else {
      answers.push(film[place]);         //@ ask
    }
  }
  return answers;                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] scenesAt(int[][] steps) {
    List<Integer> film = new ArrayList<>();      //@ begin
    List<Integer> answers = new ArrayList<>();   //@ begin
    for (int[] step : steps) {
      int kind = step[0], place = step[1], scene = step[2];
      if (kind == 1) {
        film.add(place, scene);                  //@ put
      } else if (kind == 2) {
        film.remove(place);                      //@ take
      } else {
        answers.add(film.get(place));            //@ ask
      }
    }
    return answers.stream().mapToInt(x -> x).toArray();   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> scenesAt(vector<vector<int>>& steps) {
  vector<int> film, answers;             //@ begin
  for (auto& step : steps) {
    int kind = step[0], place = step[1], scene = step[2];
    if (kind == 1) {
      film.insert(film.begin() + place, scene);   //@ put
    } else if (kind == 2) {
      film.erase(film.begin() + place);           //@ take
    } else {
      answers.push_back(film[place]);             //@ ask
    }
  }
  return answers;                        //@ done
}
`,
      },
    },
    {
      id: 'chain-of-short-arrays',
      name: 'A chain of short arrays that split',
      time: 'O(n√n)', space: 'O(n)',
      cost: 'For n steps. An array holds at most 8√n scenes, and for n = 250,000 at most about 125 arrays come to be. So a step makes a few hops and one short move.',
      idea: [
        'Cut the film into a chain of short arrays. To find a place, hop along the chain: as long as the place lies behind the present array, take its number of scenes off and go on. Then put in or take out only there.',
        'If an array becomes too long, **split** it: the back half becomes a new array, directly behind the old one. In a chain this takes one changed arrow.',
        'For an insert, a place directly behind the last scene of an array still belongs to it. For a question it does not. That is the only difference between the two searches.',
      ],
      right: 'The arrays from first to last are always the film: an insert or a removal changes one of them at the right place, and a split changes no order. An array can only be split after it has got at least 4√n new scenes, half of the largest size. So there are at most √n / 4 splits, and the chain stays short even if all inserts go to the same place.',
      use: 'Whenever a long row is changed in the middle and read by place: text editors, long lists on a screen, lines of a file. One size and one split are all there is to keep in order.',
      views: { blocks: BLOCKS, answers: ANSWERS },
      *steps({ steps }) {
        const limit = steps.length > 100 ? 8 * Math.floor(Math.sqrt(steps.length)) : 4, blocks = [[]], answers = []
        const draw = (at, say, vars, lit = {}) => ({ at, say, vars, blocks: drawn(blocks, lit), answers: { cells: [...answers] } })
        yield draw('begin', `One empty array. For so few steps an array may hold ${limit} scenes.`, { limit })
        for (const [kind, asked, x] of steps) {
          let b = 0, place = asked
          while (kind === 1 ? place > blocks[b].length : place >= blocks[b].length) place -= blocks[b++].length
          const hops = b ? `Place ${asked}: hop over ${b === 1 ? 'one array' : `${b} arrays`} with ${some(asked - place, 'scene')}, so place ${place} in the next one.` : `Place ${asked} is in the first array.`
          if (kind === 1) {
            blocks[b].splice(place, 0, x)
            yield draw([...(b ? ['hop'] : []), 'put'], `${hops} Put ${x} in there.`, { limit, place }, { now: [[b, place]], pair: range(place + 1, blocks[b].length).map((i) => [b, i]) })
            if (blocks[b].length > limit) {
              const back = blocks[b].splice(blocks[b].length >> 1)
              blocks.splice(b + 1, 0, back)
              yield draw('split', `That makes ${blocks[b].length + back.length} scenes, more than ${limit}. Split the array: ${blocks[b].join(', ')} stay, and ${back.join(', ')} become a new one behind it.`, { limit, place }, { kept: whole(b, blocks), now: whole(b + 1, blocks) })
            }
          } else if (kind === 2) {
            const [gone] = blocks[b].splice(place, 1)
            yield draw([...(b ? ['skip'] : []), 'take'], `${hops} Take ${gone} out. ${blocks[b].length ? `Only this array closes up.` : 'The array is empty now and may stay so.'}`, { limit, place }, { pair: range(place, blocks[b].length).map((i) => [b, i]) })
          } else {
            answers.push(blocks[b][place])
            yield draw([...(b ? ['skip'] : []), 'ask'], `${hops} There stands ${blocks[b][place]}.`, { limit, place }, { good: [[b, place]] })
          }
        }
        yield draw('done', `All steps are done, with ${some(answers.length, 'answer')}.`, { limit })
        return answers
      },
      code: {
        python: `
from math import isqrt

class Block:
    def __init__(self, scenes, next):
        self.scenes = scenes
        self.next = next

def scenes_at(steps):
    n = len(steps)
    limit = 8 * isqrt(n) if n > 100 else 4          #@ begin
    first = Block([], None)                         #@ begin
    answers = []                                    #@ begin
    for kind, place, scene in steps:
        block = first
        if kind == 1:
            while place > len(block.scenes):
                place -= len(block.scenes)          #@ hop
                block = block.next                  #@ hop
            block.scenes.insert(place, scene)       #@ put
            if len(block.scenes) > limit:
                half = len(block.scenes) // 2       #@ split
                block.next = Block(block.scenes[half:], block.next)   #@ split
                del block.scenes[half:]             #@ split
        else:
            while place >= len(block.scenes):
                place -= len(block.scenes)          #@ skip
                block = block.next                  #@ skip
            if kind == 2:
                block.scenes.pop(place)             #@ take
            else:
                answers.append(block.scenes[place]) #@ ask
    return answers                                  #@ done
`,
        js: `
class Block {
  constructor(scenes, next) {
    this.scenes = scenes;
    this.next = next;
  }
}

function scenesAt(steps) {
  const n = steps.length;
  const limit = n > 100 ? 8 * Math.floor(Math.sqrt(n)) : 4;   //@ begin
  const first = new Block([], null);                //@ begin
  const answers = [];                               //@ begin
  for (let [kind, place, scene] of steps) {
    let block = first;
    if (kind === 1) {
      while (place > block.scenes.length) {
        place -= block.scenes.length;               //@ hop
        block = block.next;                         //@ hop
      }
      block.scenes.splice(place, 0, scene);         //@ put
      if (block.scenes.length > limit) {
        const half = block.scenes.length >> 1;      //@ split
        block.next = new Block(block.scenes.splice(half), block.next);   //@ split
      }
    } else {
      while (place >= block.scenes.length) {
        place -= block.scenes.length;               //@ skip
        block = block.next;                         //@ skip
      }
      if (kind === 2) block.scenes.splice(place, 1);   //@ take
      else answers.push(block.scenes[place]);       //@ ask
    }
  }
  return answers;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  private static class Block {
    int[] scenes;
    int count;
    Block next;
  }

  static int[] scenesAt(int[][] steps) {
    int n = steps.length, found = 0;
    int limit = n > 100 ? 8 * (int) Math.sqrt(n) : 4;   //@ begin
    Block first = new Block();                      //@ begin
    first.scenes = new int[limit + 1];              //@ begin
    int[] answers = new int[n];                     //@ begin
    for (int[] step : steps) {
      int kind = step[0], place = step[1];
      Block block = first;
      if (kind == 1) {
        while (place > block.count) {
          place -= block.count;                     //@ hop
          block = block.next;                       //@ hop
        }
        int[] scenes = block.scenes;                //@ put
        System.arraycopy(scenes, place, scenes, place + 1, block.count++ - place);   //@ put
        scenes[place] = step[2];                    //@ put
        if (block.count > limit) split(block);      //@ split
      } else {
        while (place >= block.count) {
          place -= block.count;                     //@ skip
          block = block.next;                       //@ skip
        }
        if (kind == 2) {
          int[] scenes = block.scenes;              //@ take
          System.arraycopy(scenes, place + 1, scenes, place, --block.count - place);   //@ take
        } else {
          answers[found++] = block.scenes[place];   //@ ask
        }
      }
    }
    return Arrays.copyOf(answers, found);           //@ done
  }

  private static void split(Block block) {
    Block back = new Block();                       //@ split
    int half = block.count / 2;                     //@ split
    back.scenes = new int[block.scenes.length];     //@ split
    back.count = block.count - half;                //@ split
    System.arraycopy(block.scenes, half, back.scenes, 0, back.count);   //@ split
    block.count = half;                             //@ split
    back.next = block.next;                         //@ split
    block.next = back;                              //@ split
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

struct Block {
  vector<int> scenes;
  Block* next;
};

vector<int> scenesAt(vector<vector<int>>& steps) {
  int n = steps.size();
  size_t limit = n > 100 ? 8 * (int)sqrt(n) : 4;    //@ begin
  Block* first = new Block{{}, nullptr};            //@ begin
  vector<int> answers;                              //@ begin
  for (auto& step : steps) {
    int kind = step[0], place = step[1];
    Block* block = first;
    if (kind == 1) {
      while (place > (int)block->scenes.size()) {
        place -= block->scenes.size();              //@ hop
        block = block->next;                        //@ hop
      }
      vector<int>& scenes = block->scenes;
      scenes.insert(scenes.begin() + place, step[2]);   //@ put
      if (scenes.size() > limit) {
        auto half = scenes.begin() + scenes.size() / 2;   //@ split
        block->next = new Block{vector<int>(half, scenes.end()), block->next};   //@ split
        scenes.erase(half, scenes.end());           //@ split
      }
    } else {
      while (place >= (int)block->scenes.size()) {
        place -= block->scenes.size();              //@ skip
        block = block->next;                        //@ skip
      }
      if (kind == 2) block->scenes.erase(block->scenes.begin() + place);   //@ take
      else answers.push_back(block->scenes[place]); //@ ask
    }
  }
  return answers;                                   //@ done
}
`,
      },
    },
    {
      id: 'cut-anew',
      name: 'Glue and cut anew now and then',
      time: 'O(n√n)', space: 'O(n)',
      cost: 'For n steps. The whole film is cut anew at most about √n / 4 times, and each time takes n moves. In between a step costs the same as with the chain.',
      idea: [
        'Keep the short arrays in an ordinary list and do not split any. If one becomes too long, glue all of them together and cut the whole film anew into pieces of half the largest size.',
        'That sounds wasteful, but it happens rarely: after a cut an array needs 4√n new scenes before it is too long again. And arrays that have become empty go away by themselves.',
      ],
      right: 'Gluing and cutting changes no order, so the pieces are still the film. Between two cuts there are at least 4√n inserts, half of the largest size. With n steps that makes at most √n / 4 cuts of at most n moves each, no more than the ordinary steps cost.',
      use: 'The version that is quickest to write without a mistake, because no single array has to be looked after. The one step that cuts takes longer than the others, which can be felt on a screen.',
      views: { blocks: BLOCKS, answers: ANSWERS },
      *steps({ steps }) {
        const limit = steps.length > 100 ? 8 * Math.floor(Math.sqrt(steps.length)) : 4, answers = []
        let blocks = [[]]
        const draw = (at, say, vars, lit = {}) => ({ at, say, vars, blocks: drawn(blocks, lit), answers: { cells: [...answers] } })
        yield draw('begin', `One empty array. More than ${limit} scenes in one array will be too many.`, { limit })
        for (const [kind, asked, x] of steps) {
          let b = 0, place = asked
          while (kind === 1 ? place > blocks[b].length : place >= blocks[b].length) place -= blocks[b++].length
          const where = b ? `Place ${asked} is place ${place} of array ${b + 1}.` : `Place ${asked} is in the first array.`
          if (kind === 1) {
            blocks[b].splice(place, 0, x)
            yield draw([...(b ? ['hop'] : []), 'put'], `${where} Put ${x} in there.`, { limit, place }, { now: [[b, place]], pair: range(place + 1, blocks[b].length).map((i) => [b, i]) })
            if (blocks[b].length > limit) {
              const film = blocks.flat()
              blocks = []
              for (let i = 0; i < film.length; i += limit >> 1) blocks.push(film.slice(i, i + (limit >> 1)))
              yield draw(['glue', 'cut'], `An array with ${limit + 1} scenes is too long. Glue everything together and cut all ${film.length} scenes anew into pieces of ${limit >> 1}.`, { limit, place }, { now: blocks.flatMap((_, k) => whole(k, blocks)) })
            }
          } else if (kind === 2) {
            const [gone] = blocks[b].splice(place, 1)
            yield draw([...(b ? ['skip'] : []), 'take'], `${where} Take ${gone} out.`, { limit, place }, { pair: range(place, blocks[b].length).map((i) => [b, i]) })
          } else {
            answers.push(blocks[b][place])
            yield draw([...(b ? ['skip'] : []), 'ask'], `${where} There stands ${blocks[b][place]}.`, { limit, place }, { good: [[b, place]] })
          }
        }
        yield draw('done', `All steps are done, with ${some(answers.length, 'answer')}.`, { limit })
        return answers
      },
      code: {
        python: `
from itertools import chain
from math import isqrt

def scenes_at(steps):
    n = len(steps)
    limit = 8 * isqrt(n) if n > 100 else 4          #@ begin
    blocks = [[]]                                   #@ begin
    answers = []                                    #@ begin
    for kind, place, scene in steps:
        b = 0
        if kind == 1:
            while place > len(blocks[b]):
                place -= len(blocks[b])             #@ hop
                b += 1                              #@ hop
            blocks[b].insert(place, scene)          #@ put
            if len(blocks[b]) > limit:
                film = list(chain.from_iterable(blocks))   #@ glue
                half = limit // 2                   #@ cut
                blocks = [film[i:i + half] for i in range(0, len(film), half)]   #@ cut
        else:
            while place >= len(blocks[b]):
                place -= len(blocks[b])             #@ skip
                b += 1                              #@ skip
            if kind == 2:
                blocks[b].pop(place)                #@ take
            else:
                answers.append(blocks[b][place])    #@ ask
    return answers                                  #@ done
`,
        js: `
function scenesAt(steps) {
  const n = steps.length;
  const limit = n > 100 ? 8 * Math.floor(Math.sqrt(n)) : 4;   //@ begin
  let blocks = [[]];                                //@ begin
  const answers = [];                               //@ begin
  for (let [kind, place, scene] of steps) {
    let b = 0;
    if (kind === 1) {
      while (place > blocks[b].length) {
        place -= blocks[b++].length;                //@ hop
      }
      blocks[b].splice(place, 0, scene);            //@ put
      if (blocks[b].length > limit) {
        const film = blocks.flat(), half = limit >> 1;   //@ glue
        blocks = [];                                //@ cut
        for (let i = 0; i < film.length; i += half) blocks.push(film.slice(i, i + half));   //@ cut
      }
    } else {
      while (place >= blocks[b].length) {
        place -= blocks[b++].length;                //@ skip
      }
      if (kind === 2) blocks[b].splice(place, 1);   //@ take
      else answers.push(blocks[b][place]);          //@ ask
    }
  }
  return answers;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] scenesAt(int[][] steps) {
    int n = steps.length, found = 0;
    int limit = n > 100 ? 8 * (int) Math.sqrt(n) : 4;   //@ begin
    List<List<Integer>> blocks = new ArrayList<>(); //@ begin
    blocks.add(new ArrayList<>());                  //@ begin
    int[] answers = new int[n];                     //@ begin
    for (int[] step : steps) {
      int kind = step[0], place = step[1], b = 0;
      if (kind == 1) {
        while (place > blocks.get(b).size()) {
          place -= blocks.get(b++).size();          //@ hop
        }
        blocks.get(b).add(place, step[2]);          //@ put
        if (blocks.get(b).size() > limit) {
          List<Integer> film = new ArrayList<>();   //@ glue
          for (List<Integer> block : blocks) film.addAll(block);   //@ glue
          blocks.clear();                           //@ cut
          for (int i = 0; i < film.size(); i += limit / 2) {   //@ cut
            int end = Math.min(film.size(), i + limit / 2);    //@ cut
            blocks.add(new ArrayList<>(film.subList(i, end))); //@ cut
          }
        }
      } else {
        while (place >= blocks.get(b).size()) {
          place -= blocks.get(b++).size();          //@ skip
        }
        if (kind == 2) blocks.get(b).remove(place); //@ take
        else answers[found++] = blocks.get(b).get(place);   //@ ask
      }
    }
    return Arrays.copyOf(answers, found);           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<int> scenesAt(vector<vector<int>>& steps) {
  int n = steps.size();
  int limit = n > 100 ? 8 * (int)sqrt(n) : 4;       //@ begin
  vector<vector<int>> blocks(1);                    //@ begin
  vector<int> answers;                              //@ begin
  for (auto& step : steps) {
    int kind = step[0], place = step[1], b = 0;
    if (kind == 1) {
      while (place > (int)blocks[b].size()) {
        place -= blocks[b++].size();                //@ hop
      }
      blocks[b].insert(blocks[b].begin() + place, step[2]);   //@ put
      if ((int)blocks[b].size() > limit) {
        vector<int> film;                           //@ glue
        for (auto& block : blocks) film.insert(film.end(), block.begin(), block.end());   //@ glue
        blocks.clear();                             //@ cut
        int all = film.size(), half = limit / 2;    //@ cut
        for (int i = 0; i < all; i += half) {       //@ cut
          blocks.emplace_back(film.begin() + i, film.begin() + min(all, i + half));   //@ cut
        }
      }
    } else {
      while (place >= (int)blocks[b].size()) {
        place -= blocks[b++].size();                //@ skip
      }
      if (kind == 2) blocks[b].erase(blocks[b].begin() + place);   //@ take
      else answers.push_back(blocks[b][place]);     //@ ask
    }
  }
  return answers;                                   //@ done
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Puts the scene behind the place', js: but(['splice(place, 0, scene)', 'splice(place + 1, 0, scene)']) },
    { name: 'Loses a scene when it splits', js: but(['blocks[b].splice(limit >> 1)', 'blocks[b].splice(limit >> 1).slice(1)'], ['while (place > blocks[b].length)', 'while (place > blocks[b].length && b + 1 < blocks.length)'], ['while (place >= blocks[b].length)', 'while (place >= blocks[b].length && b + 1 < blocks.length)'], ['answers.push(blocks[b][place])', 'answers.push(blocks[b][place] ?? -1)']) },
    { name: 'Puts the new half in front', js: but(['blocks.splice(b + 1, 0, blocks[b].splice(limit >> 1))', 'blocks.splice(b, 0, blocks[b].splice(limit >> 1))']) },
    { name: 'Stops one too early when it asks', js: but(['while (place >= blocks[b].length)', 'while (place > blocks[b].length)'], ['answers.push(blocks[b][place])', 'answers.push(blocks[b][place] ?? -1)']) },
    { name: 'Takes out the first scene with this number', js: but(['if (kind === 2) blocks[b].splice(place, 1);', 'if (kind === 2) { const gone = blocks[b][place], at = blocks.findIndex((x) => x.includes(gone)); blocks[at].splice(blocks[at].indexOf(gone), 1); }']) },
    { name: 'Looks up all answers at the end', js: but(['else answers.push(blocks[b][place]);', 'else answers.push(-1);'], ['  return answers;', '  const film = blocks.flat();\n  return steps.filter((s) => s[0] === 3).map((s) => film[s[1]] ?? -1);']) },
  ],
  mistakes: [
    { title: 'Cutting into arrays once and never again', text: 'If all inserts go to the same place, one array takes them all. It becomes as long as the film, and nothing is won. An array that gets too long has to be split.' },
    { title: 'The same search for inserts and questions', text: 'If an array holds 2 scenes, an insert at place 2 may go to its end. But a question for place 2 means the first scene of the next array. So it is `>` for the one and `>=` for the other.', wrong: 'Stops one too early when it asks', shows: { steps: [[1, 0, 1], [1, 1, 2], [1, 2, 3], [1, 3, 4], [1, 4, 5], [3, 2, 0]] } },
    { title: 'Hanging the new half on the wrong side', text: 'The back half has to come behind the front half in the chain. Otherwise two stretches of the film change places.', wrong: 'Puts the new half in front', shows: { steps: [[1, 0, 1], [1, 1, 2], [1, 2, 3], [1, 3, 4], [1, 4, 5], [3, 0, 0]] } },
    { title: 'Taking out by number', text: 'A step names a place, not a scene. If the same number is in the film several times, a search for the number finds the first one and takes out the wrong scene.', wrong: 'Takes out the first scene with this number', shows: { steps: [[1, 0, 5], [1, 1, 2], [1, 2, 5], [2, 2, 0], [3, 0, 0]] } },
    { title: 'Answering at the end', text: 'A question means the film of that moment. Later steps move the scenes on, and the same place has another one.', wrong: 'Looks up all answers at the end', shows: { steps: [[1, 0, 1], [3, 0, 0], [1, 0, 2]] } },
  ],
  questions: [
    { q: 'Why arrays of 8√n scenes and not of √n?', a: 'On paper √n hops and √n moves balance. In a real machine a hop follows an arrow to another place in memory, while an array moves many neighbours in one go. So fewer hops and longer moves are quicker. The factor 8 is not exact, 4 or 16 work as well.' },
    { q: 'Do arrays that have become short have to be joined?', a: 'Here not. Only a split makes a new array, and for that 4√n inserts are needed. So there are never more than about 110, however few scenes are left in them. A program that runs for years should join neighbours that are both less than half full.' },
    { q: 'Can I walk backwards from the end too?', a: 'Yes, if each array also knows the one before it. Places in the back half are then found from behind, which halves the hops. The bound stays the same.' },
    { q: 'Is there a way with about log n steps?', a: 'A balanced tree in which every node knows how many scenes hang below it. A place is found from the root down, and inserts turn the tree so that it stays low. For many millions of scenes it is worth the much longer code.' },
    { q: 'Would a tree of counts over fixed places do?', a: 'Only if the order of all scenes is known from the beginning. That is so when things are only taken out. Here a new scene can come between any two others, so there is no fixed numbering.' },
  ],
  related: ['list-with-numbered-states', 'the-k-th-number-still-in-the-row', 'stack-that-remembers-all-its-versions'],
}

/** n steps by chance. `grow`: share of inserts, `cut`: share of removals, `front`: which part of the film the inserts go to. */
function cutting(r, n, grow, cut, front, highest = 1000000000) {
  let long = 0
  return { steps: range(0, n).map(() => {
    const dice = r.int(1, 1000) / 1000
    if (!long || dice <= grow) return [1, r.int(0, front === 1 ? long++ : Math.ceil(long++ * front)), r.int(1, highest)]
    if (dice <= grow + cut) return [2, r.int(0, --long), 0]
    return [3, r.int(0, long - 1), 0]
  }) }
}
