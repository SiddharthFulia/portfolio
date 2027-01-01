const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (path) => path.match(/\/[^/]*/g) ?? []

export default {
  rank: 126,
  title: 'Shorten a folder path',
  known: ['path normalization', 'canonical path'],
  also: ['simplify path', 'simplify unix path'],
  level: 'medium',
  sections: ['strings'],
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'Bring a path such as /art/box/../map/./ink into its shortest form, without dots and extra slashes.',

  task: [
    'A `path` leads from the top folder `/` through other folders, with a slash before each name. A single dot means “this folder”, so it changes nothing. Two dots mean “one folder up”. In the top folder, one up stays where you are. Several slashes count as one.',
    'Return the shortest path to the same place: it begins with one slash, has one slash between two names and none at the end, and contains no `.` and no `..` as a name. The top folder itself is `/`. Anything else is an ordinary name, also with dots in it, such as `a.b` or `...`.',
  ],
  call: {
    name: 'shortPath',
    takes: { path: { type: 'string', label: 'Path', least: 1, upTo: 10000, most: 24, letters: 'A-Za-z0-9._/', lettersSay: 'only letters, digits, dots, slashes and the underscore' } },
    gives: 'string',
    valid: ({ path }) => (path[0] === '/' ? undefined : 'Path: it has to begin with a slash.'),
  },
  examples: [
    { in: { path: '/art/box/..//map/./ink' }, out: '/art/map/ink', why: 'The two dots lead from box back to art. The extra slash and the single dot change nothing.' },
    { in: { path: '/../sun/' }, out: '/sun', why: 'There is nothing above the top folder, so the two dots have no effect. The slash at the end goes.' },
    { in: { path: '/x/.../y' }, out: '/x/.../y', why: 'Three dots are an ordinary name.' },
    { in: { path: '/a/b/../..' }, out: '/', why: 'Two folders down and two up again lead back to the top folder.' },
  ],
  limits: [
    { is: '1 to 10,000 signs', so: 'Building the whole path anew for each piece that is cut out can take millions of steps.' },
    { is: 'The path always begins with a slash', so: 'You always know where you start, at the top folder.', met: ({ path }) => path[0] === '/' },
  ],
  hints: [
    'Take the path apart at its slashes. Which kinds of pieces are there, and what does each of them do?',
    'Walk through the folders as the path tells you. What do you need to know to go one folder up?',
    'Two dots always undo the last step that is still valid. Keep the folders you are in so that the last one can be removed.',
  ],
  asks: {
    views: { path: { type: 'row', label: 'path, piece by piece' }, place: { type: 'stack', label: 'where it leads' } },
    *steps({ path }) {
      const cells = pieces(path)
      const draw = (say, tone = {}, place = []) => ({ say, path: { cells, tone }, place: { cells: place } })
      yield draw('A path from the top folder. Each piece begins with a slash.')
      yield draw('It leads into art and from there into box.', { good: [0, 1] }, ['art', 'box'])
      yield draw('Two dots lead one folder up, out of box again.', { now: [2], bad: [1] }, ['art'])
      yield draw('A slash with nothing behind it and a single dot change nothing. They do not count as folders.', { bad: [3, 5] }, ['art'])
      yield draw('Then it goes into map and into ink.', { good: [0, 4, 6] }, ['art', 'map', 'ink'])
      yield draw('Asked for is the direct way to the same place: /art/map/ink.', { good: [0, 4, 6] }, ['art', 'map', 'ink'])
    },
  },
  cases: [
    { name: 'The top folder', in: { path: '/' } },
    { name: 'Only slashes', in: { path: '////' } },
    { name: 'Already short', in: { path: '/a/b/c' } },
    { name: 'Up more often than down', in: { path: '/a/../../../b' } },
    { name: 'Down again after going up', in: { path: '/a/b/../c/../../d' } },
    { name: 'Names with dots in them', in: { path: '/.a/b../c.d/..e' } },
    { name: 'A single dot at the end', in: { path: '/a/b/.' } },
    { name: 'Two dots right at the beginning', in: { path: '/..' } },
    { name: 'The same name again', in: { path: '/a/a/../a/a/..' } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 24)) {
    let path = ''
    for (;;) {
      const name = `/${r.pick(['a', 'b', 'cd', 'x1', '..', '..', '.', '', '...', '.c'])}`
      if (path.length + name.length > n) return { path: path + '/'.repeat(n - path.length) }
      path += name
    }
  },
  worst: (n) => ({ path: ('/.'.repeat(n >> 2) + '/a/..'.repeat(n)).slice(0, n) }),

  approaches: [
    {
      id: 'cut-pieces-out',
      name: 'Cut out one piece after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each cut takes away at least one sign, so there can be about n cuts. For each one the path is searched and built anew.',
      idea: [
        'Work on the text itself. Put a slash at the end first, so that every name stands between two slashes.',
        'Then cut: two slashes in a row become one, and `/./` becomes a slash too. After that only names and double dots are left. Look for the first `/../` and cut it out together with the name before it. If nothing stands before it, cut out only the dots.',
      ],
      right: 'Each cut leaves a path that leads to the same place. The first double dot has an ordinary name before it, because everything that is not a name and not a double dot is gone by then. So the name and the dots undo each other. When nothing can be cut any more, only names with single slashes are left.',
      use: 'For a quick change by hand or with search and replace. In a program the next ways are shorter and faster.',
      views: { path: { type: 'row', label: 'what is left of the path', index: false } },
      *steps({ path }) {
        let text = `${path}/`
        const draw = (at, say, bad = []) => ({ at, say, vars: { signs: text.length }, path: { cells: pieces(text), tone: { bad } } })
        const spot = (i) => (text.slice(0, i).match(/\//g) ?? []).length // the piece that begins at i
        yield draw('begin', 'Put a slash at the end, so that each name stands between two slashes.')
        while (text.includes('//')) {
          const i = text.indexOf('//')
          yield draw('slashes', 'Here one slash follows another with nothing between them. One of them is enough.', [spot(i)])
          text = text.replace('//', '/')
        }
        while (text.includes('/./')) {
          const i = text.indexOf('/./')
          yield draw('dot', 'A single dot means “this folder”. Cut it out.', [spot(i)])
          text = text.replace('/./', '/')
        }
        for (let up = text.indexOf('/../'); up >= 0; up = text.indexOf('/../')) {
          const start = up ? text.lastIndexOf('/', up - 1) : 0, k = spot(up)
          yield draw('up', up ? `The first double dot undoes the step into ${text.slice(start + 1, up)}. Cut out both.` : 'Nothing stands before this double dot. Above the top folder there is nothing, so cut out only the dots.', up ? [k - 1, k] : [k])
          text = text.slice(0, start) + text.slice(up + 3)
        }
        const answer = text === '/' ? text : text.slice(0, -1)
        yield { at: 'end', say: text === '/' ? 'Only one slash is left. That is the top folder.' : `Nothing more to cut. Take the slash at the end away again: ${answer}.`, vars: { signs: answer.length }, path: { cells: pieces(answer), tone: { good: pieces(answer).map((_, i) => i) } } }
        return answer
      },
      code: {
        python: `
def short_path(path):
    text = path + "/"                            #@ begin
    while "//" in text:                          #@ slashes
        text = text.replace("//", "/", 1)        #@ slashes
    while "/./" in text:                         #@ dot
        text = text.replace("/./", "/", 1)       #@ dot
    up = text.find("/../")                       #@ up
    while up >= 0:                               #@ up
        start = text.rfind("/", 0, up) if up > 0 else 0   #@ up
        text = text[:start] + text[up + 3:]      #@ up
        up = text.find("/../")                   #@ up
    return text if text == "/" else text[:-1]    #@ end
`,
        js: `
function shortPath(path) {
  let text = path + "/";                         //@ begin
  while (text.includes("//")) {                  //@ slashes
    text = text.replace("//", "/");              //@ slashes
  }
  while (text.includes("/./")) {                 //@ dot
    text = text.replace("/./", "/");             //@ dot
  }
  let up = text.indexOf("/../");                 //@ up
  while (up >= 0) {                              //@ up
    const start = up > 0 ? text.lastIndexOf("/", up - 1) : 0;   //@ up
    text = text.slice(0, start) + text.slice(up + 3);   //@ up
    up = text.indexOf("/../");                   //@ up
  }
  return text === "/" ? text : text.slice(0, -1);   //@ end
}
`,
        java: `
class Solution {
  static String shortPath(String path) {
    String text = path + "/";                    //@ begin
    while (text.contains("//")) {                //@ slashes
      text = text.replaceFirst("//", "/");       //@ slashes
    }
    while (text.contains("/./")) {               //@ dot
      text = text.replaceFirst("/[.]/", "/");    //@ dot
    }
    int up = text.indexOf("/../");               //@ up
    while (up >= 0) {                            //@ up
      int start = up > 0 ? text.lastIndexOf('/', up - 1) : 0;   //@ up
      text = text.substring(0, start) + text.substring(up + 3);   //@ up
      up = text.indexOf("/../");                 //@ up
    }
    return text.equals("/") ? text : text.substring(0, text.length() - 1);   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortPath(const string& path) {
  string text = path + "/";                      //@ begin
  while (text.find("//") != string::npos) {      //@ slashes
    text.erase(text.find("//"), 1);              //@ slashes
  }
  while (text.find("/./") != string::npos) {     //@ dot
    text.erase(text.find("/./"), 2);             //@ dot
  }
  size_t up = text.find("/../");                 //@ up
  while (up != string::npos) {                   //@ up
    size_t start = up > 0 ? text.rfind('/', up - 1) : 0;   //@ up
    text.erase(start, up + 3 - start);           //@ up
    up = text.find("/../");                      //@ up
  }
  if (text.size() > 1) text.pop_back();          //@ end
  return text;                                   //@ end
}
`,
      },
    },
    {
      id: 'read-from-the-back',
      name: 'Read from the back and count the steps up',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each piece is looked at once. Besides the answer only a counter is needed.',
      idea: [
        'Take the path apart at the slashes and read the pieces from the last to the first.',
        'A double dot will undo the next ordinary name that comes, so count it. When a name comes and the counter is not 0, this name is undone: skip it and count one down. Otherwise the name stays.',
      ],
      right: 'A double dot undoes the nearest name before it that has not been undone yet. Read from the back, that is the next name for which no other double dot is still open. So it is enough to know how many are open, not which. Whatever is left of the counter at the beginning of the path would lead above the top folder and has no effect.',
      use: 'If you do not want to keep a stack, or if the text can only be read backwards. The names come out in reverse order.',
      views: { pieces: { type: 'row', label: 'pieces' }, kept: { type: 'row', label: 'names that stay', index: false } },
      *steps({ path }) {
        const names = path.split('/'), kept = [], undone = []
        let up = 0
        const draw = (at, say, i, tone = {}, good = []) => ({ at, say, vars: { up }, pieces: { cells: names, at: { i }, tone: { gone: range((i ?? -1) + 1, i === null ? 0 : names.length).filter((k) => !undone.includes(k)), bad: undone, ...tone } }, kept: { cells: [...kept].reverse(), tone: { good } } })
        yield draw('begin', 'Begin at the last piece. No step up is open yet.', null)
        for (let i = names.length - 1; i >= 0; i--) {
          const name = names[i]
          if (name === '' || name === '.') {
            yield draw('nothing', name ? 'A single dot changes nothing.' : i ? `${i === names.length - 1 ? 'Behind the last slash' : 'Between these two slashes'} stands nothing.` : 'Before the first slash stands nothing.', i, { now: [i] })
          } else if (name === '..') {
            up++
            yield draw('up', `Two dots. ${up === 1 ? 'The next name that comes will be undone' : `The next ${up} names that come will be undone`}.`, i, { now: [i] })
          } else if (up > 0) {
            up--
            undone.push(i)
            yield draw('skip', `${name} is undone by a step up that came later in the path. Skip it, ${up ? `${up} still open` : 'none is open any more'}.`, i)
          } else {
            kept.push(name)
            yield draw('keep', `${name} stays, no step up is open. It goes before the names found so far.`, i, { good: [i] }, [0])
          }
        }
        const answer = `/${[...kept].reverse().join('/')}`
        yield draw('end', `${up ? `${up === 1 ? 'One step' : `${up} steps`} up would lead above the top folder and ${up === 1 ? 'has' : 'have'} no effect. ` : ''}Put a slash before each name: ${answer}.`, null, {}, kept.map((_, i) => i))
        return answer
      },
      code: {
        python: `
def short_path(path):
    kept = []                                    #@ begin
    up = 0                                       #@ begin
    for name in reversed(path.split("/")):
        if name == "" or name == ".":            #@ nothing
            continue                             #@ nothing
        if name == "..":
            up += 1                              #@ up
        elif up > 0:
            up -= 1                              #@ skip
        else:
            kept.append(name)                    #@ keep
    return "/" + "/".join(reversed(kept))        #@ end
`,
        js: `
function shortPath(path) {
  const kept = [];                               //@ begin
  let up = 0;                                    //@ begin
  for (const name of path.split("/").reverse()) {
    if (name === "" || name === ".") continue;   //@ nothing
    if (name === "..") {
      up++;                                      //@ up
    } else if (up > 0) {
      up--;                                      //@ skip
    } else {
      kept.push(name);                           //@ keep
    }
  }
  return "/" + kept.reverse().join("/");         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String shortPath(String path) {
    String[] names = path.split("/");
    LinkedList<String> kept = new LinkedList<>();   //@ begin
    int up = 0;                                  //@ begin
    for (int i = names.length - 1; i >= 0; i--) {
      if (names[i].isEmpty() || names[i].equals(".")) continue;   //@ nothing
      if (names[i].equals("..")) {
        up++;                                    //@ up
      } else if (up > 0) {
        up--;                                    //@ skip
      } else {
        kept.addFirst(names[i]);                 //@ keep
      }
    }
    return "/" + String.join("/", kept);         //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

string shortPath(const string& path) {
  vector<string> names, kept;                    //@ begin
  stringstream all(path);
  for (string name; getline(all, name, '/');) names.push_back(name);
  int up = 0;                                    //@ begin
  for (int i = (int)names.size() - 1; i >= 0; i--) {
    if (names[i] == "" || names[i] == ".") continue;   //@ nothing
    if (names[i] == "..") {
      up++;                                      //@ up
    } else if (up > 0) {
      up--;                                      //@ skip
    } else {
      kept.push_back(names[i]);                  //@ keep
    }
  }
  if (kept.empty()) return "/";                  //@ end
  string answer;                                 //@ end
  for (int i = (int)kept.size() - 1; i >= 0; i--) answer += "/" + kept[i];   //@ end
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'stack-of-folders',
      name: 'Walk along and keep the folders on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each piece is looked at once, and each name is put on the stack once and taken off at most once.',
      idea: [
        'Take the path apart at the slashes and walk along it. The stack holds the folders from the top folder down to where you are.',
        'A name leads one folder down, so put it on the stack. Two dots lead one folder up, so take the last name off, if there is one. An empty piece and a single dot change nothing.',
        'At the end the names on the stack, from bottom to top, are the answer.',
      ],
      right: 'After each piece the stack describes exactly the folder in which the walk stands. Going up leaves the folder that was entered last and not left yet, and this is the one on top. Dots never get on the stack, so the names on it form the direct way.',
      use: 'The usual way. It also tells at any moment where you are, for example when you type one folder after the other.',
      views: { pieces: { type: 'row', label: 'pieces' }, folders: { type: 'stack', label: 'folders you are in' } },
      *steps({ path }) {
        const names = path.split('/'), folders = []
        const draw = (at, say, i, tone = {}, top) => ({ at, say, pieces: { cells: names, at: { i }, tone: { gone: range(0, i ?? 0), ...tone } }, folders: { cells: folders, tone: top && folders.length ? { [top]: [folders.length - 1] } : {} } })
        yield draw('begin', 'Take the path apart at the slashes. The walk begins in the top folder, with an empty stack.', null)
        for (const [i, name] of names.entries()) {
          if (name === '' || name === '.') {
            yield draw('nothing', name ? 'A single dot means “this folder”. Stay here.' : i ? `Nothing stands ${i === names.length - 1 ? 'behind the last slash' : 'between these two slashes'}. Stay here.` : 'Nothing stands before the first slash. Stay in the top folder.', i, { now: [i] })
          } else if (name === '..') {
            yield draw(folders.length ? ['up', 'leave'] : 'up', folders.length ? `Two dots lead one folder up. ${folders.at(-1)} was entered last, so it leaves the stack.` : 'Two dots, but this is the top folder. There is nothing above it, so stay here.', i, { now: [i] }, 'bad')
            folders.pop()
          } else {
            folders.push(name)
            yield draw('down', `${name} is a name. Go into this folder and put it on the stack.`, i, { now: [i] }, 'good')
          }
        }
        const answer = `/${folders.join('/')}`
        yield { ...draw('end', folders.length ? `The walk ends here. From bottom to top the stack gives ${answer}.` : 'The walk ends in the top folder, so the answer is a single slash.', null), folders: { cells: folders, tone: { good: folders.map((_, i) => i) } } }
        return answer
      },
      code: {
        python: `
def short_path(path):
    folders = []                                 #@ begin
    for name in path.split("/"):
        if name == "" or name == ".":            #@ nothing
            continue                             #@ nothing
        if name == "..":
            if folders:                          #@ up
                folders.pop()                    #@ leave
        else:
            folders.append(name)                 #@ down
    return "/" + "/".join(folders)               #@ end
`,
        js: `
function shortPath(path) {
  const folders = [];                            //@ begin
  for (const name of path.split("/")) {
    if (name === "" || name === ".") continue;   //@ nothing
    if (name === "..") {
      folders.pop();                             //@ up leave
    } else {
      folders.push(name);                        //@ down
    }
  }
  return "/" + folders.join("/");                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String shortPath(String path) {
    Deque<String> folders = new ArrayDeque<>();  //@ begin
    for (String name : path.split("/")) {
      if (name.isEmpty() || name.equals(".")) continue;   //@ nothing
      if (name.equals("..")) {
        folders.pollLast();                      //@ up leave
      } else {
        folders.addLast(name);                   //@ down
      }
    }
    return "/" + String.join("/", folders);      //@ end
  }
}
`,
        cpp: `
#include <sstream>
#include <string>
#include <vector>
using namespace std;

string shortPath(const string& path) {
  vector<string> folders;                        //@ begin
  stringstream pieces(path);
  for (string name; getline(pieces, name, '/');) {
    if (name == "" || name == ".") continue;     //@ nothing
    if (name == "..") {
      if (!folders.empty()) folders.pop_back();  //@ up leave
    } else {
      folders.push_back(name);                   //@ down
    }
  }
  if (folders.empty()) return "/";               //@ end
  string answer;                                 //@ end
  for (const string& name : folders) answer += "/" + name;   //@ end
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Drops the two dots but not the folder before them',
      js: `
function shortPath(path) {
  return "/" + path.split("/").filter((x) => x && x !== "." && x !== "..").join("/");
}
`,
    },
    {
      name: 'Keeps two dots that lead above the top folder',
      js: `
function shortPath(path) {
  const folders = [];
  for (const name of path.split("/")) {
    if (!name || name === ".") continue;
    if (name === ".." && folders.length && folders.at(-1) !== "..") folders.pop();
    else folders.push(name);
  }
  return "/" + folders.join("/");
}
`,
    },
    {
      name: 'Takes a name of three dots for something special',
      js: `
function shortPath(path) {
  const folders = [];
  for (const name of path.split("/")) {
    if (name.startsWith("..")) folders.pop();
    else if (name && name !== ".") folders.push(name);
  }
  return "/" + folders.join("/");
}
`,
    },
    {
      name: 'Returns an empty text for the top folder',
      js: `
function shortPath(path) {
  const folders = [];
  for (const name of path.split("/")) {
    if (name === "..") folders.pop();
    else if (name && name !== ".") folders.push(name);
  }
  return folders.map((name) => "/" + name).join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Removing only the dots', text: 'Two dots are an instruction, not decoration. They take away the folder that was entered last, so this name has to go with them.', wrong: 'Drops the two dots but not the folder before them', shows: { path: '/a/b/../c' } },
    { title: 'Going up from the top folder', text: 'Here `..` has no effect. In many languages removing something from an empty list is an error, so ask first whether a folder is left.', wrong: 'Keeps two dots that lead above the top folder', shows: { path: '/../a' } },
    { title: 'Looking only at the first letters of a name', text: '`...`, `..e` and `.a` are ordinary names. Compare the whole piece with `.` and `..`.', wrong: 'Takes a name of three dots for something special', shows: { path: '/a/...' } },
    { title: 'Forgetting that the top folder has a name too', text: 'If a slash is written before each name and no name is left, the text is empty. The answer for the top folder is `/`.', wrong: 'Returns an empty text for the top folder', shows: { path: '/a/..' } },
  ],
  questions: [
    { q: 'Why not cut out each name that is followed by two dots, all at once?', a: 'Because `/a/b/../..` has two double dots in a row. The second one belongs to a, which stands next to it only after b and the first one are gone. A single search and replace misses it.' },
    { q: 'What changes for a path that does not begin with a slash?', a: 'It starts in a folder you do not know. Double dots at the beginning must stay: `../a` is already short. Put them on the stack if it is empty or if another double dot lies on top. The answer gets no slash in front, and an empty stack gives `.`.' },
    { q: 'Does the shortened path always lead to the same file?', a: 'In this task yes. On a real disk a folder can be a link to another place, and then `link/..` is not the folder in which the link lies. Programs that have to be exact ask the file system.' },
    { q: 'Where is this needed?', a: 'Wherever paths come from outside. A web server has to shorten an address before it checks whether it lies in the public folder. Otherwise `/public/../secret` would pass the check.' },
  ],
  related: ['are-the-brackets-closed-properly', 'decode-nested-repeats'],
}
