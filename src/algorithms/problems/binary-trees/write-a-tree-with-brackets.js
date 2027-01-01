const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// Number of levels.
function levels(cells) {
  const deep = [1]
  kidsOf(cells).forEach((k, i) => k.forEach((x) => { if (x !== null) deep[x] = deep[i] + 1 }))
  return deep.at(-1)
}
// A track with half of the stations in one line, at most `most`, and the others in full levels at its end.
function long(n, side, most = 480) {
  const line = n < 4 ? n : Math.min(most, n >> 1), out = [1]
  for (let i = 1; i < line; i++) out.push(...(side(i) ? [null, i % 9] : [i % 9, null]))
  for (let i = line; i < n; i++) out.push(i % 9)
  while (out.at(-1) === null) out.pop()
  return out
}

export default {
  rank: 12003,
  title: 'Write a tree with brackets',
  known: ['preorder traversal'],
  also: ['construct string from binary tree', 'binary tree to parentheses', 'bracket notation of a tree', 'tree2str'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'binary-trees': 'flatten-and-rebuild' },
  tags: ['tree', 'recursion', 'depth-first search'],
  topics: ['trees'],
  about: 'Send the plan of a model railway as a text message. What lies behind a station stands in brackets behind it.',

  task: [
    'A model railway begins at one station. From every station at most two tracks go on to further stations, one to the left and one to the right. So the plan is a binary tree with a number for each station, and the `root` is the first one.',
    'You want to send the plan as a text. Write the number of a station. Behind it, in round brackets, comes everything on its left track, and then, in brackets of its own, everything on its right track. Each of these parts is written in the same way.',
    'Leave out what is not needed: a station where no track goes on gets no brackets, and one with only a left track gets a single pair. But if there is **only a right track**, an empty pair `()` stands before it. Otherwise the reader would take it for the left one. Return the text, without spaces.',
  ],
  call: {
    name: 'planAsText',
    takes: { root: { type: 'tree', label: 'Stations, level by level', min: 0, max: 9999, least: 1, upTo: 50000, most: 9 } },
    gives: 'string',
    valid: ({ root }) => (levels(root) > 500 ? 'At most 500 stations lie behind each other.' : undefined),
  },
  examples: [
    { in: { root: [6, 14, 3, null, 8, 5] }, out: '6(14()(8))(3(5))', why: 'From 14 only a right track goes on, so `()` stands before `(8)`. From 3 only a left one does, and nothing has to be added.' },
    { in: { root: [25, 0, 7] }, out: '25(0)(7)', why: 'Two tracks, two pairs of brackets. At 0 and 7 the tracks end.' },
    { in: { root: [9, null, 2, null, 40] }, out: '9()(2()(40))', why: 'The track always turns right. Each time the empty pair says that nothing goes left.' },
  ],
  limits: [
    { is: '1 to 50,000 stations', so: 'The text can have several hundred thousand letters. In some languages it is slow to hang every single piece onto one long text.' },
    { is: 'At most 500 stations behind each other', so: 'A function may call itself for each part. This is called a recursion, and 500 calls inside each other are no problem.', met: ({ root }) => levels(root) === 500 },
    { is: 'Numbers from 0 to 9,999', so: 'A station can have the number 0. It is a station and not a gap.', met: ({ root }) => root.includes(0) && root.includes(9999) },
  ],
  hints: [
    'Which text belongs to a station where no track goes on? And which one to a station with two such stations behind it?',
    'Say you already have the texts of both sides. What do you put around them, and when does nothing stand there at all?',
    'There are four cases: no track, only left, only right, both. In which of them does an empty pair belong into the text?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'plan' }, text: { type: 'row', label: 'text', index: false } },
    *steps({ root }) {
      const all = ['6', '(14', '()', '(8', '))', '(3', '(5', '))']
      const draw = (say, tone, n, mark = {}) => ({ say, tree: { cells: root, tone }, text: { cells: all.slice(0, n), tone: mark } })
      yield draw('The first station is 6. Its number begins the text.', { now: [0] }, 1, { now: [0] })
      yield draw('Everything on its left track goes into one pair of brackets: 14 and what lies behind it.', { kept: [0], pair: [1, 4] }, 5, { pair: range(1, 5) })
      yield draw('From 14 only a right track goes on. The empty pair shows that the left one is missing.', { now: [1], pair: [4] }, 5, { now: [2], pair: [3] })
      yield draw('Then the right track of 6, in a pair of its own.', { kept: [0, 1, 4], pair: [2, 5] }, 8, { pair: range(5, 8) })
      yield draw('From 3 only a left track goes on. One pair says it all, and 5 and 8 need no brackets behind them.', { now: [2], good: [4, 5] }, 8, { now: [5], good: [3, 6] })
    },
  },
  hidden: [
    { name: 'A single station', in: { root: [7] }, breaks: 'Writing empty brackets where no track goes on. The whole text is one number.' },
    { name: 'One track to the left', in: { root: [4, 31] }, breaks: 'Writing a second, empty pair for the right side. It tells the reader nothing new.', catches: ['Always writes two pairs or none'] },
    { name: 'One track to the right', in: { root: [4, null, 31] }, breaks: 'Leaving out the empty pair. Then the text is the same as for a track to the left.', catches: ['Leaves out the empty pair'] },
    { name: 'Left, right, left', in: { root: [3, 5, null, null, 2, 8] }, breaks: 'Deciding once for the whole plan. Only 5 has a right track without a left one, so only there an empty pair stands.', catches: ['Leaves out the empty pair', 'Always writes two pairs or none'] },
    { name: 'Two stations next to each other', in: { root: [10, 20, 30, 1, 2, 3, 4] }, breaks: 'Putting both tracks into one pair of brackets. Then nobody can tell where the left one ends.', catches: ['Puts both tracks into one pair'] },
    { name: 'The largest number and 0', in: { root: [0, null, 9999, 0] }, breaks: 'Asking whether the number is 0 when you mean a missing station.', catches: ['Takes station 0 for a gap'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Small mistakes with the brackets. All four cases occur here thousands of times.', catches: ['Leaves out the empty pair', 'Always writes two pairs or none', 'Puts both tracks into one pair'] },
    { name: 'Largest size, always two tracks', size: 50000, make: (r, n) => ({ root: r.ints(n, 1000, 9999) }), breaks: 'Hanging every piece onto one long text, where that copies the whole text each time. It has almost 300,000 letters here.', catches: ['Puts both tracks into one pair'] },
    { name: 'Largest size, as deep as allowed', size: 50000, make: (r, n) => ({ root: n < 1100 ? long(n, () => r.chance(0.5)) : long(n, () => r.chance(0.5), 485) }), breaks: 'Walking down from the top again for each station. Here 485 stations lie in one line, and all others behind the last one.', catches: ['Leaves out the empty pair'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ root: r.tree(n, 0, n > 8 ? 9999 : 20) }),
  worst: (n) => ({ root: long(n, () => false) }),

  approaches: [
    {
      id: 'put-together',
      name: 'Put the text together from its parts',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'h is the number of levels. The text of a station is copied into the text of the one before it, and there again. So a number far down can be copied up to 499 times.',
      idea: [
        'The text of a station consists of its number and the texts of both sides. Those are made by the same rule, only for a smaller plan. So let the function call itself for each side, and it returns the finished text.',
        'Then put brackets around it. A station without tracks returns only its number. If anything goes on, the left pair always stands there, and it stays empty if nothing goes left. The right pair stands there only if a track goes right.',
      ],
      right: 'The smallest plans, single stations, are right at once. Every larger text is the number and two finished texts in the order that was asked for, so it is right as well. The left pair is missing only if both tracks are missing or if the right one is not there to be confused. These are just the cases in which the task leaves something out.',
      use: 'When each part of a tree returns a result that the node above needs as a whole. It is short and good for trees that are not very deep.',
      views: { tree: { type: 'tree', label: 'plan' }, done: { type: 'grid', label: 'finished texts' } },
      *steps({ root }) {
        const kids = kidsOf(root), text = new Map(), ready = []
        const draw = (at, say, tone) => ({ at, say, vars: {}, tree: { cells: root, tone: { kept: [...ready], ...tone } }, done: { rows: [] } })
        yield draw('number', `${root[0]} needs the texts of its tracks first. They are made in the same way, beginning at the ends.`, { now: [0] })
        const order = [], open = [0]
        while (open.length) { const i = open.pop(); order.push(i); open.push(...kids[i].filter((x) => x !== null)) }
        const names = []
        // Left side first, then right, then the station itself.
        const walk = (i) => { if (i === null) return; walk(kids[i][0]); walk(kids[i][1]); names.push(i) }
        walk(0)
        for (const i of names) {
          const [l, r] = kids[i], key = `${root[i]}`
          const a = l === null ? '' : text.get(l)?.[1] ?? '', b = r === null ? '' : text.get(r)?.[1] ?? ''
          const out = l === null && r === null ? key : `${key}(${a})${r === null ? '' : `(${b})`}`
          text.set(i, [root[i], out])
          const say = l === null && r === null ? `No track goes on from ${key}, so its text is just ${out}.`
            : r === null ? `From ${key} a track goes only to the left. One pair around ${a} is enough.`
              : l === null ? `From ${key} a track goes only to the right. Write () first, then ${b} in brackets.`
                : `From ${key} both tracks go on. ${i === 0 ? 'Each finished text gets its brackets, and the plan is complete.' : 'Each finished text gets its brackets.'}`
          const shown = [...text.values()]
          yield { at: l === null && r === null ? 'alone' : ['left', ...(r === null ? [] : ['right']), 'done'], say, vars: {}, tree: { cells: root, tone: { now: [i], pair: [l, r].filter((x) => x !== null), kept: ready.filter((x) => x !== l && x !== r) } }, done: { rows: shown.map(([, t]) => [t]), left: shown.map(([v]) => `${v}`), tone: { now: [[shown.length - 1, 0]] } } }
          ready.push(i)
        }
        return text.get(0)[1]
      },
      code: {
        python: `
def plan_as_text(root):
    text = str(root.value)                                   #@ number
    if not root.left and not root.right:
        return text                                          #@ alone
    inside = plan_as_text(root.left) if root.left else ""    #@ left
    text += "(" + inside + ")"                               #@ left
    if root.right:
        text += "(" + plan_as_text(root.right) + ")"         #@ right
    return text                                              #@ done
`,
        js: `
function planAsText(root) {
  let text = String(root.value);                             //@ number
  if (!root.left && !root.right) return text;                //@ alone
  const inside = root.left ? planAsText(root.left) : "";     //@ left
  text += "(" + inside + ")";                                //@ left
  if (root.right) {
    text += "(" + planAsText(root.right) + ")";              //@ right
  }
  return text;                                               //@ done
}
`,
        java: `
class Solution {
  static String planAsText(TreeNode root) {
    String text = String.valueOf(root.value);                //@ number
    if (root.left == null && root.right == null) return text; //@ alone
    String inside = root.left != null ? planAsText(root.left) : ""; //@ left
    text += "(" + inside + ")";                              //@ left
    if (root.right != null) {
      text += "(" + planAsText(root.right) + ")";            //@ right
    }
    return text;                                             //@ done
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string planAsText(TreeNode* root) {
  string text = to_string(root->value);                      //@ number
  if (!root->left && !root->right) return text;              //@ alone
  string inside = root->left ? planAsText(root->left) : "";  //@ left
  text += "(" + inside + ")";                                //@ left
  if (root->right) {
    text += "(" + planAsText(root->right) + ")";             //@ right
  }
  return text;                                               //@ done
}
`,
      },
    },
    {
      id: 'write-while-walking',
      name: 'Write the pieces while you walk',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each station adds its number and at most four brackets, and nothing that is written is ever copied before the end. Joining the pieces takes one pass more.',
      idea: [
        'Think of a pen that runs along with you. You come to a station and write its number. Before you take a track you write `(`, and when you are back from it, `)`. So the text grows only at its end.',
        'If nothing goes left but something goes right, write `()` in passing. All pieces go into one list, and only at the end they become one text.',
      ],
      right: 'You take the left track completely before the right one, so between the brackets stands everything of this part and nothing else. Each bracket that is opened is closed on the way back. So every part gets the same letters as if its text had been made alone and put in, but each letter is written once.',
      use: 'For any long text that is made from a tree: program code, tables of contents, files that save a tree. In Java a `StringBuilder` does the same job as the list.',
      views: { tree: { type: 'tree', label: 'plan' }, pieces: { type: 'row', label: 'written so far', index: false } },
      *steps({ root }) {
        // Brackets that close one after the other share a cell, so that the row stays short.
        const kids = kidsOf(root), pieces = [], seen = [], cellsOf = () => pieces.join('').match(/\(\)|\)+|\(?\d+/g) ?? []
        const draw = (at, say, tone, from) => ({ at, say, vars: {}, tree: { cells: root, tone: { kept: [...seen], ...tone } }, pieces: { cells: cellsOf(), tone: { now: range(from, cellsOf().length) } } })
        // `sign` is the bracket before this station, if there is one.
        function* write(i, sign, at) {
          const [l, r] = kids[i], from = cellsOf().length
          pieces.push(`${sign}${root[i]}`)
          const gap = l === null && r !== null
          if (gap) pieces.push('()')
          yield draw([...at, 'number', ...(gap ? ['gap'] : [])], `${sign ? `Write ( and then ${root[i]}.` : `Begin with the number ${root[i]}.`}${l === null && r === null ? ' No track goes on from here.' : gap ? ' No track goes left, but one goes right: add ().' : ''}`, { now: [i] }, from)
          seen.push(i)
          for (const [k, x] of [l, r].entries()) {
            if (x === null) continue
            yield* write(x, '(', [k ? 'right' : 'left'])
            pieces.push(')')
            yield draw(k ? 'back' : 'close', `Everything on the ${k ? 'right' : 'left'} track of ${root[i]} is written. Close with ).`, { now: [i], pair: [x] }, cellsOf().length - 1)
          }
        }
        yield* write(0, '', [])
        yield { at: 'end', say: `Join the ${pieces.length === 1 ? 'one piece' : 'pieces'}, and the plan fits into one message.`, vars: {}, tree: { cells: root, tone: { good: range(0, root.length).filter((i) => root[i] !== null) } }, pieces: { cells: cellsOf(), tone: { good: range(0, cellsOf().length) } } }
        return pieces.join('')
      },
      code: {
        python: `
def plan_as_text(root):
    pieces = []

    def write(station):
        pieces.append(str(station.value))    #@ number
        if station.left:
            pieces.append("(")               #@ left
            write(station.left)
            pieces.append(")")               #@ close
        elif station.right:
            pieces.append("()")              #@ gap
        if station.right:
            pieces.append("(")               #@ right
            write(station.right)
            pieces.append(")")               #@ back

    write(root)
    return "".join(pieces)                   #@ end
`,
        js: `
function planAsText(root) {
  const pieces = [];
  function write(station) {
    pieces.push(station.value);              //@ number
    if (station.left) {
      pieces.push("(");                      //@ left
      write(station.left);
      pieces.push(")");                      //@ close
    } else if (station.right) {
      pieces.push("()");                     //@ gap
    }
    if (station.right) {
      pieces.push("(");                      //@ right
      write(station.right);
      pieces.push(")");                      //@ back
    }
  }
  write(root);
  return pieces.join("");                    //@ end
}
`,
        java: `
class Solution {
  static void write(TreeNode station, StringBuilder pieces) {
    pieces.append(station.value);            //@ number
    if (station.left != null) {
      pieces.append("(");                    //@ left
      write(station.left, pieces);
      pieces.append(")");                    //@ close
    } else if (station.right != null) {
      pieces.append("()");                   //@ gap
    }
    if (station.right != null) {
      pieces.append("(");                    //@ right
      write(station.right, pieces);
      pieces.append(")");                    //@ back
    }
  }

  static String planAsText(TreeNode root) {
    StringBuilder pieces = new StringBuilder();
    write(root, pieces);
    return pieces.toString();                //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

void write(TreeNode* station, string& pieces) {
  pieces += to_string(station->value);       //@ number
  if (station->left) {
    pieces += "(";                           //@ left
    write(station->left, pieces);
    pieces += ")";                           //@ close
  } else if (station->right) {
    pieces += "()";                          //@ gap
  }
  if (station->right) {
    pieces += "(";                           //@ right
    write(station->right, pieces);
    pieces += ")";                           //@ back
  }
}

string planAsText(TreeNode* root) {
  string pieces;
  write(root, pieces);
  return pieces;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the empty pair',
      js: `
function planAsText(root) {
  let text = String(root.value);
  if (root.left) text += "(" + planAsText(root.left) + ")";
  if (root.right) text += "(" + planAsText(root.right) + ")";
  return text;
}
`,
    },
    {
      name: 'Always writes two pairs or none',
      js: `
function planAsText(root) {
  if (!root) return "";
  if (!root.left && !root.right) return String(root.value);
  return root.value + "(" + planAsText(root.left) + ")(" + planAsText(root.right) + ")";
}
`,
    },
    {
      name: 'Puts both tracks into one pair',
      js: `
function planAsText(root) {
  if (!root.left && !root.right) return String(root.value);
  const left = root.left ? planAsText(root.left) : "()", right = root.right ? planAsText(root.right) : "";
  return root.value + "(" + left + right + ")";
}
`,
    },
    {
      name: 'Takes station 0 for a gap',
      js: `
function planAsText(root) {
  const there = (x) => Boolean(x && (x.value || x.left || x.right));
  let text = String(root.value);
  if (!there(root.left) && !there(root.right)) return text;
  text += "(" + (there(root.left) ? planAsText(root.left) : "") + ")";
  if (there(root.right)) text += "(" + planAsText(root.right) + ")";
  return text;
}
`,
    },
  ],
  mistakes: [
    { title: 'A right track without its empty pair', text: 'If 31 lies on the right of 4 and you write `4(31)`, the reader puts it on the left. Two different plans would get the same text, and nobody could build the railway from it.', wrong: 'Leaves out the empty pair', shows: { root: [4, null, 31] } },
    { title: 'Brackets at the end of a track', text: 'Somebody who writes `()` for each gap gets a text that can be read, but it is longer than asked for. A plan with n stations has n + 1 gaps, and only the left ones with a right track beside them are needed.' },
    { title: 'An empty pair on the right', text: 'After a single pair the next sign is `)` or the end of the text. So the reader sees that no right track follows, and the second pair is left out.', wrong: 'Always writes two pairs or none', shows: { root: [11, 6, 2, 30] } },
  ],
  questions: [
    { q: 'Can the plan be built again from the text?', a: 'Yes, exactly one plan fits. Read a number, then up to two pairs of brackets. The first pair is always the left track, and if it is empty, the left track is missing. Inside the brackets the same rule begins again.' },
    { q: 'How long can the text get?', a: 'Each station adds at most four digits, one pair around itself and one empty pair. That is 8 signs, and for 50,000 stations fewer than 400,000.' },
    { q: 'In which order do the numbers stand in the text?', a: 'Each station before everything behind it, and the left side before the right one. This order is called preorder. The brackets add what the order alone does not tell: where a part ends.' },
    { q: 'What if the track were thousands of stations long?', a: 'Then a function that calls itself gets too deep. Keep a pile of your own, on which stations and brackets wait for their turn: first the closing bracket, then the station, then the opening one on top.' },
  ],
  related: ['write-a-tree-as-text-and-back', 'tree-from-a-text-with-depths', 'preorder-walk-of-a-tree'],
}
