const cut = (path) => path.split('/').filter(Boolean)
const listed = (all) => (all.length < 3 ? all.join(' and ') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const files = (n) => (n === 1 ? 'one file' : `${n} files`)
const quoted = (text) => `“${text}”`
const WAY = '(/[a-z]{1,6})', FILE = new RegExp(`^${WAY}{0,4}/[a-z]{1,6}\\.txt$`), FOLDER = new RegExp(`^${WAY}{1,4}$`)
// What stands in the circles. The longest one decides how large they are, at most 7 letters fit. A wide / at the top gives the others some room.
const circles = ([, ...names]) => ['\u00a0\u00a0\u00a0/\u00a0\u00a0\u00a0', ...names.map((x) => (x.length > 7 ? `${x.slice(0, 6)}…` : x))]
const TREE = { type: 'tree', label: 'folders and files, below each file its text' }

export default {
  rank: 647,
  title: 'Folders and files',
  known: ['tree of maps', 'path walk'],
  also: ['design in-memory file system', 'design file system'],
  level: 'medium',
  tags: ['design', 'tree', 'hash map'],
  topics: ['trees', 'hash-tables', 'tries'],
  about: 'Write and read files in folders, list what a folder holds, and give a folder with all its contents another name.',

  task: [
    'Build a class `Folders` that keeps files with their texts. Folder names have only letters, file names end in `.txt`. A path begins with `/`, the top folder, and names all folders on the way, as in `/trips/alps/up.txt`. `write(path, text)` gives a file its text, new or in place of the old one, and makes all folders on the way that are missing.',
    '`read(path)` returns the text, or an empty text if there is no such file. `names(path)` returns the names of all folders and files that lie directly in a folder, in alphabetical order, or an empty list if the folder does not exist.',
    '`rename(path, name)` gives a folder a new name in the same place, and everything in it stays. If the folder does not exist, or if a folder with the new name is already there, nothing happens.',
  ],
  call: {
    kind: 'class',
    name: 'Folders',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 10000, most: 10 } },
    does: { write: { takes: { path: 'string', text: 'string' } }, read: { takes: { path: 'string' }, gives: 'string' }, names: { takes: { path: 'string' }, gives: 'string[]' }, rename: { takes: { path: 'string', name: 'string' } } },
    valid({ calls }) {
      for (const [verb, path, word] of calls) {
        if ((verb === 'write' || verb === 'read') && !FILE.test(path)) return `${verb} needs the path of a file, such as /trips/map.txt, with names of 1 to 6 small letters and at most 4 folders.`
        if (verb === 'write' && !/^[a-z]{1,8}$/.test(word)) return 'A text has 1 to 8 small letters.'
        if (verb === 'names' && path !== '/' && !FOLDER.test(path)) return 'names needs / or the path of a folder, such as /trips/alps, with names of 1 to 6 small letters.'
        if (verb === 'rename' && (!FOLDER.test(path) || !/^[a-z]{1,6}$/.test(word))) return 'rename needs the path of a folder, such as /trips, and a new name of 1 to 6 small letters.'
      }
    },
  },
  examples: [
    { in: { calls: [['write', '/trips/alps/up.txt', 'north'], ['write', '/trips/go.txt', 'june'], ['write', '/do.txt', 'pay'], ['names', '/'], ['names', '/trips'], ['rename', '/trips', 'hikes'], ['read', '/hikes/alps/up.txt'], ['read', '/trips/go.txt'], ['write', '/trips/up.txt', 'south'], ['names', '/']] }, out: [null, null, null, ['do.txt', 'trips'], ['alps', 'go.txt'], null, 'north', '', null, ['do.txt', 'hikes', 'trips']], why: 'After the renaming both files are found under hikes, and there is nothing under trips any more. The last write makes a new folder trips.' },
    { in: { calls: [['write', '/a/x.txt', 'one'], ['write', '/b/x.txt', 'two'], ['rename', '/a', 'b'], ['read', '/a/x.txt'], ['read', '/b/x.txt'], ['write', '/a/x.txt', 'six'], ['read', '/a/x.txt']] }, out: [null, null, null, 'one', 'two', null, 'six'], why: 'A folder b is there already, so nothing is renamed. The second write to /a/x.txt puts a new text in place of the old one.' },
    { in: { calls: [['names', '/'], ['read', '/sea/x.txt'], ['write', '/sea/ice/x.txt', 'cold'], ['names', '/sea'], ['names', '/ice']] }, out: [[], '', null, ['ice'], []], why: 'Folder ice lies in sea and not at the top, so /ice does not exist.' },
  ],
  limits: [
    { is: 'Up to 10,000 calls', so: 'There can be thousands of files. A call for one folder should not go through all of them.' },
    { is: 'At most 4 folders on the way to a file', so: 'If you can follow a path folder by folder, you are there after five steps at most.', met: ({ calls }) => calls.some(([, path]) => cut(path).length === 5) },
    { is: 'Names have 1 to 6 letters', so: 'Two names can begin alike, such as trip and trips. They are still two different folders.', met: ({ calls }) => calls.some(([, path]) => cut(path).some((x) => x.replace('.txt', '').length === 6)) },
  ],
  hints: [
    'You could note the text for each full path. Which calls are quick then, and what do you have to do when a folder with a thousand files gets a new name?',
    'The word trips stands in the path of every file below this folder. Could it be written down only once?',
    'What does a folder have to know about itself? Its own path, or only what lies in it, and under which names?',
  ],
  asks: {
    views: { tree: TREE },
    *steps() {
      const cells = circles(['/', 'trips', 'alps', 'up.txt', 'go.txt', 'do.txt']), kids = [[5, 1], [2, 4], [3], [], [], []], notes = { 3: 'north', 4: 'june', 5: 'pay' }
      const draw = (say, tone = {}, vars = {}, over = {}) => ({ say, vars, tree: { cells, kids, notes, tone, ...over } })
      yield draw('Three files were written. The folders on the way to them were made along with them.')
      yield draw('names / returns what lies directly in the top folder, in alphabetical order: do.txt and trips.', { now: [0], good: [5, 1] }, { answer: ['do.txt', 'trips'] })
      yield draw('names /trips returns alps and go.txt. The file up.txt lies one folder deeper and is not named.', { now: [1], good: [2, 4] }, { answer: ['alps', 'go.txt'] })
      const later = { cells: cells.with(1, 'hikes') }
      yield draw('rename /trips hikes gives the folder another name. What is in it stays there.', { good: [1] }, {}, later)
      yield draw('So up.txt is found on the way /hikes/alps/up.txt now.', { pair: [0, 1, 2], good: [3] }, { answer: 'north' }, later)
      yield draw('The way /trips/go.txt does not exist any more. read returns an empty text.', { bad: [0] }, { answer: '“”' }, later)
    },
  },
  hidden: [
    { name: 'Nothing there', in: { calls: [['names', '/'], ['names', '/a'], ['read', '/x.txt'], ['rename', '/a', 'b'], ['names', '/']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Names that begin alike', in: { calls: [['write', '/sea/x.txt', 'one'], ['write', '/seal/y.txt', 'two'], ['names', '/sea'], ['rename', '/sea', 'lake'], ['names', '/'], ['read', '/seal/y.txt']] }, breaks: 'Code that compares paths without the slash behind them.', catches: ['Keeps the old name when a folder is renamed', 'Compares paths without the slash behind them', 'Names everything below, not only what lies in the folder'] },
    { name: 'The same name twice', in: { calls: [['write', '/a/a/a.txt', 'deep'], ['write', '/a/a.txt', 'flat'], ['rename', '/a/a', 'b'], ['names', '/a'], ['read', '/a/b/a.txt'], ['read', '/a/a.txt']] }, breaks: 'Code that keeps the old name when a folder is renamed.', catches: ['Keeps the old name when a folder is renamed', 'Compares paths without the slash behind them'] },
    { name: 'The old name is free again', in: { calls: [['write', '/a/x.txt', 'one'], ['rename', '/a', 'b'], ['write', '/a/x.txt', 'two'], ['read', '/b/x.txt'], ['read', '/a/x.txt'], ['rename', '/b', 'a'], ['names', '/']] }, breaks: 'Code that pushes away a folder that has the new name already.', catches: ['Keeps the old name when a folder is renamed', 'Names everything below, not only what lies in the folder', 'Pushes away a folder that has the new name already'] },
    { name: 'Its own name', in: { calls: [['write', '/a/x.txt', 'one'], ['rename', '/a', 'a'], ['read', '/a/x.txt'], ['names', '/a']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Four folders deep', in: { calls: [['write', '/a/b/c/winter/x.txt', 'snow'], ['rename', '/a/b', 'd'], ['names', '/a/d/c'], ['read', '/a/d/c/winter/x.txt'], ['names', '/a']] }, breaks: 'Code that names everything below, not only what lies in the folder.', catches: ['Keeps the old name when a folder is renamed', 'Names everything below, not only what lies in the folder'] },
    { name: 'In alphabetical order', in: { calls: [['write', '/c.txt', 'one'], ['write', '/b/x.txt', 'two'], ['write', '/a.txt', 'six'], ['write', '/a/x.txt', 'ten'], ['names', '/']] }, breaks: 'Code that names everything below, not only what lies in the folder.', catches: ['Names everything below, not only what lies in the folder'] },
    { name: 'Nothing is there yet', in: { calls: [['names', '/']] }, breaks: 'Code that only knows the first folder once something has been written.' },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that pushes away a folder that has the new name already, or that compares paths without the slash behind them.', catches: ['Keeps the old name when a folder is renamed', 'Compares paths without the slash behind them', 'Names everything below, not only what lies in the folder', 'Pushes away a folder that has the new name already'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “One map from the full path to the text” runs out of time here in some languages.', catches: ['one-map-of-full-paths: js, cpp', 'Keeps the old name when a folder is renamed'], near: ['one-map-of-full-paths: python, java'] },
  ],
  random(r, n = r.int(4, 7)) {
    const big = n > 10, folders = big ? r.list(24, () => r.word(r.int(1, 6), 'abcdefghij')) : ['a', 'b'], ends = big ? r.list(60, () => r.word(r.int(1, 6), 'abcdefghij')) : ['x', 'y']
    const way = (least) => { let s = ''; for (let k = r.int(least, big ? 4 : 2); k > 0; k--) s += `/${r.pick(folders)}`; return s }
    return { calls: r.list(n, (i) => {
      const verb = i ? r.pick(['write', 'write', 'write', 'read', 'read', 'names', 'names', 'rename']) : 'write'
      if (verb === 'names') return [verb, way(big ? 1 : 0) || '/']
      if (verb === 'rename') return [verb, way(1), r.pick(folders)]
      const path = `${way(0)}/${r.pick(ends)}.txt`
      return verb === 'read' ? [verb, path] : [verb, path, r.word(3, 'abcdefghij')]
    }) }
  },
  worst(n) {
    const word = (i) => [...String(i)].map((d) => 'abcdefghij'[d]).join(''), half = n >> 1, name = (i) => (i % 2 ? 'old' : 'new')
    return { calls: Array.from({ length: n }, (_, i) => (i < half ? ['write', `/old/${word(i % 40)}/${word(i)}.txt`, 'text'] : i % 3 === 0 ? ['rename', `/${name(1 + Math.floor((i - half + 2) / 3))}`, name(Math.floor((i - half + 2) / 3))] : i % 3 === 1 ? ['names', `/new/${word(i % 40)}`] : ['read', `/old/${word((i * 7) % 40)}/${word((i * 7) % half)}.txt`])) }
  },

  approaches: [
    {
      id: 'one-map-of-full-paths',
      name: 'One map from the full path to the text',
      time: 'O(n² · k)', space: 'O(n · k)', growth: false,
      cost: 'For n calls, with paths of up to k letters. `write` and `read` take one look in the map. The slow calls are `names` and `rename`: folders are not written down anywhere, so they go through the paths of all files.',
      idea: [
        'Keep a map in which the full path of a file leads to its text. For `write` and `read` nothing more is needed. A folder exists if some path begins with it.',
        'For `names` look at all paths that begin with the folder and a slash. The next part of the path is the name. Several files can give the same name, so collect the names in a set, and sort them at the end.',
        'For `rename` first see whether a path begins with the new name. If not, replace the beginning of every path that lies in the folder.',
      ],
      right: 'Folders are only made by writing files, so every folder has at least one path that begins with it. No name of a folder or file below it is missed. The slash behind the name makes sure that only this folder is meant, and not another one that begins alike.',
      use: 'When files are only written and read by their full path, and hardly ever listed or renamed. Many stores for large amounts of files work like this.',
      views: { files: { type: 'map', label: 'full path and text' } },
      *steps({ calls }) {
        const store = new Map(), out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, files: { pairs: [...store], tone } })
        const count = () => (store.size === 1 ? 'the only path' : store.size === 2 ? 'both paths' : `all ${store.size} paths`)
        yield draw('begin', 'The map is empty. It will know files only, no folders.')
        for (const [verb, path, word] of calls) {
          if (verb === 'write') {
            const old = store.has(path)
            store.set(path, word)
            out.push(null)
            yield draw('write', `write ${path}: ${old ? 'the path is there, change its text' : 'a new path goes into the map'}.`, { now: [path] })
          } else if (verb === 'read') {
            out.push(store.get(path) ?? '')
            yield draw('read', `read ${path}: ${store.has(path) ? `the text is ${quoted(store.get(path))}.` : 'this path is not in the map, so the answer is an empty text.'}`, store.has(path) ? { good: [path] } : {}, { answer: quoted(out.at(-1)) })
          } else if (verb === 'names') {
            const start = path === '/' ? '/' : `${path}/`, met = [...store.keys()].filter((f) => f.startsWith(start)), names = [...new Set(met.map((f) => f.slice(start.length).split('/')[0]))].sort()
            out.push(names)
            yield draw('names', `names ${path}: ${store.size ? `look at ${count()}. ${met.length ? `${met.length === store.size && met.length > 1 ? 'All' : met.length} ${met.length === 1 ? 'begins' : 'begin'} with ${start}, and ${names.length === 1 ? 'the next part is' : 'the next parts are'} ${names.length < 4 ? listed(names) : `${names.length} different names`}.` : `None begins with ${start}, so the list is empty.`}` : 'there is no path at all, so the list is empty.'}`, { good: met }, { names: names.length })
          } else {
            const start = `${path}/`, fresh = `${path.slice(0, path.lastIndexOf('/') + 1)}${word}/`, taken = [...store.keys()].some((f) => f.startsWith(fresh)), met = [...store.keys()].filter((f) => f.startsWith(start))
            out.push(null)
            if (taken || !met.length) { yield draw('taken', `rename ${path}: look at ${store.size ? count() : 'the empty map'}. ${taken ? `One begins with ${fresh}, so the name is taken and nothing happens.` : `None begins with ${start}, so there is nothing to rename.`}`); continue }
            yield draw('taken', `rename ${path}: look at ${count()}. None begins with ${fresh}, and ${met.length} ${met.length === 1 ? 'lies' : 'lie'} in the folder.`, { pair: met })
            const pairs = [...store].map(([f, t]) => [met.includes(f) ? fresh + f.slice(start.length) : f, t])
            store.clear()
            for (const [f, t] of pairs) store.set(f, t)
            yield draw('change', `Write ${met.length === 1 ? 'this path' : `these ${met.length} paths`} anew, with ${fresh} at the beginning. A folder with a thousand files needs a thousand of these.`, { now: met.map((f) => fresh + f.slice(start.length)) })
          }
        }
        return out
      },
      code: {
        python: `
class Folders:
    def __init__(self):
        self.files = {}                             #@ begin

    def write(self, path, text):
        self.files[path] = text                     #@ write

    def read(self, path):
        return self.files.get(path, "")             #@ read

    def names(self, path):
        start = "/" if path == "/" else path + "/"
        found = set()
        for file in self.files:                     #@ names
            if file.startswith(start):              #@ names
                found.add(file[len(start):].split("/")[0])
        return sorted(found)

    def rename(self, path, name):
        start, new = path + "/", path[:path.rindex("/") + 1] + name + "/"
        if any(file.startswith(new) for file in self.files):   #@ taken
            return
        for file in list(self.files):
            if file.startswith(start):
                self.files[new + file[len(start):]] = self.files.pop(file)   #@ change
`,
        js: `
class Folders {
  constructor() {
    this.files = new Map();                         //@ begin
  }
  write(path, text) {
    this.files.set(path, text);                     //@ write
  }
  read(path) {
    return this.files.get(path) ?? '';              //@ read
  }
  names(path) {
    const start = path === '/' ? '/' : path + '/', found = new Set();
    for (const file of this.files.keys()) {         //@ names
      if (file.startsWith(start)) {                 //@ names
        found.add(file.slice(start.length).split('/')[0]);
      }
    }
    return [...found].sort();
  }
  rename(path, name) {
    const start = path + '/', next = path.slice(0, path.lastIndexOf('/') + 1) + name + '/';
    const all = [...this.files.keys()];
    if (all.some((file) => file.startsWith(next))) return;   //@ taken
    for (const file of all) {
      if (!file.startsWith(start)) continue;
      const text = this.files.get(file);
      this.files.delete(file);                      //@ change
      this.files.set(next + file.slice(start.length), text);   //@ change
    }
  }
}
`,
        java: `
import java.util.*;

class Folders {
  private final Map<String, String> files = new HashMap<>();   //@ begin

  void write(String path, String text) {
    files.put(path, text);                          //@ write
  }

  String read(String path) {
    return files.getOrDefault(path, "");            //@ read
  }

  String[] names(String path) {
    String start = path.equals("/") ? "/" : path + "/";
    Set<String> found = new TreeSet<>();
    for (String file : files.keySet()) {            //@ names
      if (file.startsWith(start)) {                 //@ names
        found.add(file.substring(start.length()).split("/")[0]);
      }
    }
    return found.toArray(new String[0]);
  }

  void rename(String path, String name) {
    String start = path + "/";
    String next = path.substring(0, path.lastIndexOf('/') + 1) + name + "/";
    List<String> all = new ArrayList<>(files.keySet());
    for (String file : all) if (file.startsWith(next)) return;   //@ taken
    for (String file : all) {
      if (!file.startsWith(start)) continue;
      files.put(next + file.substring(start.length()), files.remove(file));   //@ change
    }
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace std;

class Folders {
  map<string, string> files;                        //@ begin

  static bool begins(const string& file, const string& start) {
    return file.compare(0, start.size(), start) == 0;
  }

 public:
  void write(const string& path, const string& text) {
    files[path] = text;                             //@ write
  }

  string read(const string& path) {
    return files.count(path) ? files[path] : "";    //@ read
  }

  vector<string> names(const string& path) {
    string start = path == "/" ? "/" : path + "/";
    set<string> found;
    for (auto& [file, text] : files) {              //@ names
      if (begins(file, start)) {                    //@ names
        string rest = file.substr(start.size());
        found.insert(rest.substr(0, rest.find('/')));
      }
    }
    return vector<string>(found.begin(), found.end());
  }

  void rename(const string& path, const string& name) {
    string start = path + "/", next = path.substr(0, path.rfind('/') + 1) + name + "/";
    vector<string> met;
    for (auto& [file, text] : files) {
      if (begins(file, next)) return;               //@ taken
      if (begins(file, start)) met.push_back(file);
    }
    for (auto& file : met) {
      files[next + file.substr(start.size())] = files[file];   //@ change
      files.erase(file);                            //@ change
    }
  }
};
`,
      },
    },
    {
      id: 'a-map-in-every-folder',
      name: 'Every folder is a map of what lies in it',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'For n calls, where k is the number of letters that a call brings or gets back. Each call follows its path, five steps at most, however many files there are. `rename` changes one entry. `names` sorts the names of one folder and looks at no other.',
      idea: [
        'Give each folder a map of its own. It leads from a name to what lies there under this name: the text of a file, or the map of another folder. So the folders form a tree.',
        'A path is then the description of a way. Cut it at the slashes, begin at the top folder and look up one name after the other. If a folder is missing, `write` makes it, and the other calls stop there.',
        'Nobody writes down the full path, not even the file. A name stands in one place only, in the map of the folder around it. So `rename` takes the entry out there and puts the same folder in again under the new name.',
      ],
      right: 'Following a path leads to the one place where its last name has its entry. All files below a folder are reached through its entry. If the entry has another name, all their paths have changed with it, and nothing below was touched.',
      use: 'When folders are listed, renamed or moved as a whole. The file systems of computers are built like this, and so are menus and tables of contents.',
      views: { tree: TREE },
      *steps({ calls }) {
        const cells = ['/'], kids = [[]], notes = {}, out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: { cells: circles(cells), kids, notes, tone } })
        const child = (at, name) => kids[at].find((j) => cells[j] === name), add = (at, name) => { cells.push(name); kids.push([]); kids[at].push(cells.length - 1); return cells.length - 1 }
        const below = (at) => (at in notes ? 1 : kids[at].reduce((s, j) => s + below(j), 0))
        const follow = (way) => { const seen = [0]; for (const name of way) { const j = child(seen.at(-1), name); if (j === undefined) return { seen, missing: name }; seen.push(j) } return { seen } }
        yield draw('begin', 'There is only the top folder, and its map is empty.', { now: [0] })
        for (const [verb, path, word] of calls) {
          const way = cut(path), last = way.at(-1), front = way.slice(0, -1)
          if (verb === 'write') {
            const { seen } = follow(front), made = front.slice(seen.length - 1), old = made.length ? undefined : child(seen.at(-1), last)
            const fresh = []
            let at = seen.at(-1)
            for (const name of made) { at = add(at, name); fresh.push(at) }
            const file = old ?? add(at, last)
            notes[file] = word
            out.push(null)
            yield draw([...(front.length ? ['walk'] : []), ...(made.length ? ['make'] : []), 'write'], `write ${path}: ${made.length ? `${listed(made)} ${made.length === 1 ? 'is' : 'are'} not there yet, so make ${made.length === 1 ? 'it' : 'them'}. Then ` : ''}${old === undefined ? `${last} gets an entry with its text in ${front.at(-1) ?? 'the top folder'}` : `${last} is there, change its text`}.`, { pair: seen, good: fresh, now: [file] })
          } else if (verb === 'read') {
            const { seen, missing } = follow(way)
            out.push(missing ? '' : notes[seen.at(-1)])
            yield draw([...(front.length ? ['walk'] : []), 'read'], `read ${path}: ${missing ? `${seen.length === 1 ? 'the top folder' : cells[seen.at(-1)]} has no entry ${missing}, so the answer is an empty text.` : `${way.length === 1 ? 'one step' : `${way.length} steps`} down from the top, and the text is ${quoted(out.at(-1))}.`}`, missing ? { pair: seen.slice(0, -1), bad: [seen.at(-1)] } : { pair: seen.slice(0, -1), good: [seen.at(-1)] }, { answer: quoted(out.at(-1)) })
          } else if (verb === 'names') {
            const { seen, missing } = follow(way), at = seen.at(-1), names = missing ? [] : kids[at].map((j) => cells[j]).sort()
            out.push(names)
            yield draw([...(way.length ? ['walk'] : []), 'names'], `names ${path}: ${missing ? `${seen.length === 1 ? 'the top folder' : cells[at]} has no entry ${missing}, so the list is empty.` : !names.length ? 'the top folder is empty, and so is the list.' : `its map has ${names.length === 1 ? 'one entry' : `${names.length} entries`}. Sorted: ${names.length < 6 ? listed(names) : `${names.slice(0, 4).join(', ')} and so on`}.`}`, missing ? { pair: seen.slice(0, -1), bad: [at] } : { pair: seen, good: kids[at] }, { names: names.length })
          } else {
            const { seen, missing } = follow(way), home = missing ? seen.at(-1) : seen.at(-2), taken = !missing && child(home, word) !== undefined
            out.push(null)
            if (missing || taken) { yield draw([...(front.length ? ['walk'] : []), 'look'], `rename ${path}: ${missing ? `there is no ${missing}, so nothing happens.` : `an entry ${word} is there already, so nothing happens.`}`, { pair: seen.slice(0, -1), bad: [missing ? home : child(home, word)] }); continue }
            const at = seen.at(-1), old = cells[at], n = below(at)
            cells[at] = word
            yield draw([...(front.length ? ['walk'] : []), 'look', 'swap'], `rename ${path}: in the map of ${home ? cells[home] : 'the top folder'} the entry ${old} becomes ${word}. That is all, the ${n === 1 ? 'file' : files(n)} below ${n === 1 ? 'is' : 'are'} not touched.`, { pair: seen.slice(0, -1), good: [at] })
          }
        }
        return out
      },
      code: {
        python: `
def cut(path):
    return [name for name in path.split("/") if name]

class Folders:
    def __init__(self):
        self.top = {}                               #@ begin

    def find(self, way, make=False):
        folder = self.top
        for name in way:                            #@ walk
            if name not in folder:
                if not make:
                    return {}
                folder[name] = {}                   #@ make
            folder = folder[name]
        return folder

    def write(self, path, text):
        *way, name = cut(path)
        self.find(way, True)[name] = text           #@ write

    def read(self, path):
        *way, name = cut(path)
        return self.find(way).get(name, "")         #@ read

    def names(self, path):
        return sorted(self.find(cut(path)))         #@ names

    def rename(self, path, name):
        *way, old = cut(path)
        folder = self.find(way)
        if old in folder and name not in folder:    #@ look
            folder[name] = folder.pop(old)          #@ swap
`,
        js: `
const cut = (path) => path.split('/').filter((name) => name);

class Folders {
  constructor() {
    this.top = new Map();                           //@ begin
  }
  find(way, make) {
    let folder = this.top;
    for (const name of way) {                       //@ walk
      if (!folder.has(name)) {
        if (!make) return new Map();
        folder.set(name, new Map());                //@ make
      }
      folder = folder.get(name);
    }
    return folder;
  }
  write(path, text) {
    const way = cut(path), name = way.pop();
    this.find(way, true).set(name, text);           //@ write
  }
  read(path) {
    const way = cut(path), name = way.pop();
    return this.find(way).get(name) ?? '';          //@ read
  }
  names(path) {
    return [...this.find(cut(path)).keys()].sort();   //@ names
  }
  rename(path, name) {
    const way = cut(path), old = way.pop(), folder = this.find(way);
    if (!folder.has(old) || folder.has(name)) return;   //@ look
    folder.set(name, folder.get(old));              //@ swap
    folder.delete(old);                             //@ swap
  }
}
`,
        java: `
import java.util.*;

class Folders {
  private static class Folder {
    final Map<String, Folder> folders = new HashMap<>();
    final Map<String, String> files = new HashMap<>();
  }

  private final Folder top = new Folder();          //@ begin

  // The folder in which the last name of the path lies
  private Folder find(String[] way, int steps, boolean make) {
    Folder folder = top;
    for (int i = 1; i <= steps; i++) {              //@ walk
      if (!folder.folders.containsKey(way[i])) {
        if (!make) return new Folder();
        folder.folders.put(way[i], new Folder());   //@ make
      }
      folder = folder.folders.get(way[i]);
    }
    return folder;
  }

  void write(String path, String text) {
    String[] way = path.split("/");
    find(way, way.length - 2, true).files.put(way[way.length - 1], text);   //@ write
  }

  String read(String path) {
    String[] way = path.split("/");
    return find(way, way.length - 2, false).files.getOrDefault(way[way.length - 1], "");   //@ read
  }

  String[] names(String path) {
    String[] way = path.split("/");
    Folder folder = find(way, way.length - 1, false);
    Set<String> all = new TreeSet<>(folder.folders.keySet());   //@ names
    all.addAll(folder.files.keySet());              //@ names
    return all.toArray(new String[0]);
  }

  void rename(String path, String name) {
    String[] way = path.split("/");
    String old = way[way.length - 1];
    Map<String, Folder> folders = find(way, way.length - 2, false).folders;
    if (!folders.containsKey(old) || folders.containsKey(name)) return;   //@ look
    folders.put(name, folders.remove(old));         //@ swap
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

class Folders {
  struct Folder {
    map<string, Folder> folders;
    map<string, string> files;
  };
  Folder top, none;                                 //@ begin

  static vector<string> cut(const string& path) {
    vector<string> way;
    stringstream rest(path);
    for (string name; getline(rest, name, '/');) if (!name.empty()) way.push_back(name);
    return way;
  }

  Folder& find(const vector<string>& way, int steps, bool make) {
    Folder* folder = &top;
    for (int i = 0; i < steps; i++) {               //@ walk
      if (!folder->folders.count(way[i])) {
        if (!make) return none;
        folder->folders[way[i]] = {};               //@ make
      }
      folder = &folder->folders[way[i]];
    }
    return *folder;
  }

 public:
  void write(const string& path, const string& text) {
    auto way = cut(path);
    find(way, way.size() - 1, true).files[way.back()] = text;   //@ write
  }

  string read(const string& path) {
    auto way = cut(path);
    auto& files = find(way, way.size() - 1, false).files;
    return files.count(way.back()) ? files[way.back()] : "";   //@ read
  }

  vector<string> names(const string& path) {
    auto way = cut(path);
    auto& folder = find(way, way.size(), false);
    vector<string> all;
    for (auto& [name, inner] : folder.folders) all.push_back(name);   //@ names
    for (auto& [name, text] : folder.files) all.push_back(name);      //@ names
    sort(all.begin(), all.end());                   //@ names
    return all;
  }

  void rename(const string& path, const string& name) {
    auto way = cut(path);
    auto& folders = find(way, way.size() - 1, false).folders;
    if (!folders.count(way.back()) || folders.count(name)) return;   //@ look
    folders[name] = move(folders[way.back()]);      //@ swap
    folders.erase(way.back());                      //@ swap
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the old name when a folder is renamed',
      js: `
const cut = (path) => path.split('/').filter((x) => x);
class Folders {
  constructor() { this.top = new Map(); }
  find(way, make) {
    let folder = this.top;
    for (const name of way) {
      if (!folder.has(name)) { if (!make) return new Map(); folder.set(name, new Map()); }
      folder = folder.get(name);
    }
    return folder;
  }
  write(path, text) { const way = cut(path), name = way.pop(); this.find(way, true).set(name, text); }
  read(path) { const way = cut(path), name = way.pop(); return this.find(way).get(name) ?? ''; }
  names(path) { return [...this.find(cut(path)).keys()].sort(); }
  rename(path, name) {
    const way = cut(path), old = way.pop(), folder = this.find(way);
    if (folder.has(old) && !folder.has(name)) folder.set(name, folder.get(old));
  }
}
`,
    },
    {
      name: 'Compares paths without the slash behind them',
      js: `
class Folders {
  constructor() { this.files = new Map(); }
  write(path, text) { this.files.set(path, text); }
  read(path) { return this.files.get(path) ?? ''; }
  names(path) {
    const start = path === '/' ? '' : path, found = new Set();
    for (const file of this.files.keys()) if (file.startsWith(start)) found.add(file.slice(file.indexOf('/', start.length) + 1).split('/')[0]);
    return [...found].sort();
  }
  rename(path, name) {
    const next = path.slice(0, path.lastIndexOf('/') + 1) + name, all = [...this.files.keys()];
    if (all.some((file) => file.startsWith(next + '/'))) return;
    for (const file of all) if (file.startsWith(path)) { const text = this.files.get(file); this.files.delete(file); this.files.set(next + file.slice(path.length), text); }
  }
}
`,
    },
    {
      name: 'Names everything below, not only what lies in the folder',
      js: `
class Folders {
  constructor() { this.files = new Map(); }
  write(path, text) { this.files.set(path, text); }
  read(path) { return this.files.get(path) ?? ''; }
  names(path) {
    const start = path === '/' ? '/' : path + '/', found = new Set();
    for (const file of this.files.keys()) if (file.startsWith(start)) for (const x of file.slice(start.length).split('/')) found.add(x);
    return [...found].sort();
  }
  rename(path, name) {
    const start = path + '/', next = path.slice(0, path.lastIndexOf('/') + 1) + name + '/', all = [...this.files.keys()];
    if (all.some((file) => file.startsWith(next))) return;
    for (const file of all) if (file.startsWith(start)) { const text = this.files.get(file); this.files.delete(file); this.files.set(next + file.slice(start.length), text); }
  }
}
`,
    },
    {
      name: 'Pushes away a folder that has the new name already',
      js: `
const cut = (path) => path.split('/').filter((x) => x);
class Folders {
  constructor() { this.top = new Map(); }
  find(way, make) {
    let folder = this.top;
    for (const name of way) {
      if (!folder.has(name)) { if (!make) return new Map(); folder.set(name, new Map()); }
      folder = folder.get(name);
    }
    return folder;
  }
  write(path, text) { const way = cut(path), name = way.pop(); this.find(way, true).set(name, text); }
  read(path) { const way = cut(path), name = way.pop(); return this.find(way).get(name) ?? ''; }
  names(path) { return [...this.find(cut(path)).keys()].sort(); }
  rename(path, name) {
    const way = cut(path), old = way.pop(), folder = this.find(way), inside = folder.get(old);
    if (!inside) return;
    folder.delete(old);
    folder.set(name, inside);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the old name behind', text: 'If the folder gets a second entry and the old one stays, both paths lead to the same folder. A file that is written under one name then turns up under the other.', wrong: 'Keeps the old name when a folder is renamed', shows: { calls: [['write', '/a/x.txt', 'one'], ['rename', '/a', 'b'], ['names', '/']] } },
    { title: 'Two names that begin alike', text: 'The path /seal/x.txt begins with /sea, but it does not lie in this folder. Compare with the slash behind the name, or part by part.', wrong: 'Compares paths without the slash behind them', shows: { calls: [['write', '/seal/x.txt', 'one'], ['names', '/sea']] } },
    { title: 'Going too deep', text: '`names` returns what lies directly in the folder. What is in the folders below belongs to them.', wrong: 'Names everything below, not only what lies in the folder', shows: { calls: [['write', '/a/x.txt', 'one'], ['names', '/']] } },
    { title: 'Writing over another folder', text: 'If a folder with the new name is there, a plain change of the entry pushes it out, with all its files. Look first whether the name is free.', wrong: 'Pushes away a folder that has the new name already', shows: { calls: [['write', '/a/x.txt', 'one'], ['write', '/b/x.txt', 'two'], ['rename', '/a', 'b'], ['read', '/b/x.txt']] } },
    { title: 'Making folders while reading', text: '`read` and `names` must not change anything. If they use the way down that makes missing folders, an empty folder is left behind for every path that was only asked for.' },
  ],
  questions: [
    { q: 'Why does `rename` not have to touch the files?', a: 'Because no file knows its path. The path comes about on the way down, from the entries that you pass. The name of the folder is written in one of them, and the next one who comes by reads the new name.' },
    { q: 'Could I keep the map of full paths and add a list of names for each folder?', a: 'Then `names` is quick. But `rename` still has to change the path of every file and every folder below. The trouble is not the search but that the same name is written down many times.' },
    { q: 'How would I move a folder somewhere else?', a: 'Take its entry out of one map and put it into another, again without touching what is in it. Only one thing is not allowed: a folder must not be moved into itself or into a folder below it.' },
    { q: 'Is a look in the map of full paths not quicker than five steps?', a: 'Hardly. To find a path in a map, all its letters have to be read, and the walk down reads the same letters. It only looks into a map a few times more.' },
    { q: 'What has this to do with a tree of letters?', a: 'It is the same thought. There each step down is one letter of a word, here it is one name of a path. Everything that begins alike shares the first part of the way.' },
  ],
  related: ['shorten-a-folder-path', 'hash-map-from-scratch', 'word-store-as-a-tree-of-letters', 'walk-through-lists-in-lists'],
}
