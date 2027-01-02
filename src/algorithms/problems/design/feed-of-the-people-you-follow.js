const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? String(xs[0] ?? 'nobody') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const number = (i) => ((i * 3701) % 10007) + 1

export default {
  rank: 433,
  title: 'Feed of the people you follow',
  known: ['news feed', 'merge of k lists'],
  also: ['design a social feed', 'timeline of followed users', 'latest posts'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['design', 'heap', 'hash map', 'hash set'],
  topics: ['heaps', 'hash-tables'],
  about: 'In a club everybody writes notes and follows some others. Show each member the newest notes of the people that matter to them.',

  task: [
    'The members of a club write notes, and each note has its own number. Build a class `Feed` for them. It is made with the number `show`, which says how many notes a member gets to see at most.',
    '`post(person, note)` publishes a note. `follow(a, b)` means that a wants to read what b writes, and `unfollow(a, b)` ends that. `newest(person)` returns the last `show` notes written by this person or by anybody this person follows at the moment, the newest first.',
    'Following counts for older notes as well. If b is followed already, `follow` changes nothing. If b is not followed, `unfollow` changes nothing. Note numbers say nothing about the time.',
  ],
  call: {
    kind: 'class',
    name: 'Feed',
    takes: {
      show: { type: 'int', label: 'Notes shown', min: 1, max: 10, most: 5 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 100000, least: 1, upTo: 10000, most: 14 },
    },
    does: {
      post: { takes: { person: 'int', note: 'int' } },
      follow: { takes: { a: 'int', b: 'int' } },
      unfollow: { takes: { a: 'int', b: 'int' } },
      newest: { takes: { person: 'int' }, gives: 'int[]' },
    },
    valid({ calls }) {
      const notes = new Set()
      for (const [verb, a, b] of calls) {
        if (a > 100 || (verb !== 'post' && b > 100)) return 'The members have the numbers 1 to 100.'
        if (verb !== 'newest' && verb !== 'post' && a === b) return `${a} cannot ${verb} ${a}. Your own notes are always shown.`
        if (verb === 'post' && notes.has(b)) return `The note number ${b} is used twice.`
        if (verb === 'post') notes.add(b)
      }
    },
  },
  examples: [
    { in: { show: 3, calls: [['post', 1, 40], ['post', 2, 75], ['follow', 1, 2], ['post', 3, 18], ['post', 2, 33], ['newest', 1], ['follow', 1, 3], ['post', 1, 62], ['newest', 1], ['unfollow', 1, 2], ['newest', 1], ['newest', 2]] }, out: [null, null, null, null, null, [33, 75, 40], null, null, [62, 33, 18], null, [62, 18, 40], [33, 75]], why: 'Member 1 first sees 2 and themselves. The 75 was written before the follow and still counts. After the unfollow the notes of 2 are gone from the feed. Member 2 follows nobody and sees only their own.' },
    { in: { show: 2, calls: [['post', 5, 7], ['newest', 6], ['follow', 6, 5], ['newest', 6], ['post', 6, 3], ['newest', 5], ['newest', 6]] }, out: [null, [], null, [7], null, [7], [3, 7]], why: 'Before following anybody, 6 has an empty feed. Following works in one direction only, so 5 does not see the 3.' },
  ],
  limits: [
    { is: 'Up to 10,000 calls', so: 'Going through all notes for each question means tens of millions of looks, and sorting them costs even more.' },
    { is: 'Members have numbers from 1 to 100', so: 'So one member follows 99 others at most. That is far less than the number of notes.', met: ({ calls }) => calls.length > 0 },
    { is: '`show` from 1 to 10', so: 'Only a handful of notes is wanted. Work spent on all the others is wasted.' },
  ],
  hints: [
    'Store the notes of each member in the order in which they were written. Where in these lists can the newest note of a feed stand?',
    'Only the last note of each followed member comes into question for the first place. Which new candidate appears after you have taken one?',
    'You have several sorted lists and want the largest few of all. Which structure tells you again and again which of the current front ones is the newest?',
  ],
  asks: {
    views: { notes: { type: 'grid', label: 'all notes, the newest on the right' }, follows: { type: 'map', label: 'who follows whom' } },
    *steps() {
      const all = [[1, 40], [2, 75], [3, 18], [2, 33], [1, 62]]
      const draw = (say, n, follows, tone = {}, vars = {}) => ({ say, vars, notes: { rows: [all.slice(0, n).map((x) => x[0]), all.slice(0, n).map((x) => x[1])], left: ['by', 'note'], tone: Object.fromEntries(Object.entries(tone).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c]])])) }, follows: { pairs: follows } })
      yield draw('Members 1, 2 and 3 have written four notes. Member 1 follows member 2.', 4, [[1, '2']])
      yield draw('newest 1: notes by 1 and by 2 count, the last three of them, newest first.', 4, [[1, '2']], { good: [0, 1, 3] }, { answer: [33, 75, 40] })
      yield draw('The 18 is left out, because member 1 does not follow member 3 yet.', 4, [[1, '2']], { gone: [2] })
      yield draw('Now 1 follows 3 as well and writes the 62. The 18 counts at once, although it is older than the follow.', 5, [[1, '2, 3']], { good: [2, 3, 4] }, { answer: [62, 33, 18] })
      yield draw('1 stops following 2. All notes of 2 disappear from this feed, and older ones move up.', 5, [[1, '3']], { good: [0, 2, 4], gone: [1, 3] }, { answer: [62, 18, 40] })
      yield draw('Member 2 follows nobody and gets their own two notes. The list may be shorter than three.', 5, [[1, '3']], { good: [1, 3] }, { answer: [33, 75] })
    },
  },
  hidden: [
    { name: 'Nobody has written anything', in: { show: 3, calls: [['newest', 1], ['follow', 1, 2], ['newest', 1]] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Only own notes, more than are shown', in: { show: 2, calls: [['post', 4, 9], ['post', 4, 5], ['post', 4, 7], ['newest', 4]] }, breaks: 'Code that leaves out what the person has written.', catches: ['Leaves out what the person has written', 'Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'Followed twice, ended once', in: { show: 2, calls: [['post', 2, 6], ['follow', 1, 2], ['follow', 1, 2], ['newest', 1], ['unfollow', 1, 2], ['newest', 1]] }, breaks: 'Code that hands a note only to those who follow at that moment.', catches: ['Hands a note only to those who follow at that moment'] },
    { name: 'Ended without having followed', in: { show: 2, calls: [['post', 1, 8], ['post', 2, 6], ['unfollow', 1, 2], ['newest', 1], ['follow', 1, 2], ['newest', 1]] }, breaks: 'Code that takes the right notes but the oldest first.', catches: ['Leaves out what the person has written', 'Hands a note only to those who follow at that moment', 'Takes the right notes but the oldest first'] },
    { name: 'Followed again later', in: { show: 3, calls: [['follow', 1, 2], ['post', 2, 30], ['unfollow', 1, 2], ['post', 2, 20], ['newest', 1], ['follow', 1, 2], ['newest', 1]] }, breaks: 'Code that takes only the last note of each member.', catches: ['Hands a note only to those who follow at that moment', 'Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'One member wrote all the newest ones', in: { show: 3, calls: [['post', 3, 1], ['post', 2, 9], ['post', 2, 4], ['post', 2, 6], ['post', 2, 2], ['follow', 1, 2], ['follow', 1, 3], ['newest', 1]] }, breaks: 'Code that hands a note only to those who follow at that moment, or that takes only the last note of each member.', catches: ['Hands a note only to those who follow at that moment', 'Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'A single note is shown', in: { show: 1, calls: [['post', 1, 50], ['post', 2, 20], ['follow', 1, 2], ['newest', 1], ['post', 1, 10], ['newest', 1]] }, breaks: 'Code that leaves out what the person has written, or that hands a note only to those who follow at that moment.', catches: ['Leaves out what the person has written', 'Hands a note only to those who follow at that moment'] },
    { name: 'Strangers write in between', in: { show: 2, calls: [['follow', 1, 2], ['post', 2, 11], ['post', 3, 12], ['post', 4, 13], ['post', 2, 14], ['post', 3, 15], ['newest', 1]] }, breaks: 'Code that takes the right notes but the oldest first, or that takes only the last note of each member.', catches: ['Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'Two members follow each other', in: { show: 4, calls: [['follow', 1, 2], ['follow', 2, 1], ['post', 1, 5], ['post', 2, 3], ['post', 1, 4], ['newest', 1], ['newest', 2]] }, breaks: 'Code that leaves out what the person has written, or that takes the right notes but the oldest first.', catches: ['Leaves out what the person has written', 'Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'A feed without any note', in: { show: 1, calls: [['newest', 1]] }, breaks: 'Code that reads the notes of somebody who has never written one.' },
    { name: 'Highest person, highest note', in: { show: 1, calls: [['post', 100, 100000], ['newest', 100]] }, breaks: 'Lists that end one place too early: the highest person and the highest note have to fit.', catches: ['Leaves out what the person has written'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that leaves out what the person has written, or that hands a note only to those who follow at that moment.', catches: ['Leaves out what the person has written', 'Hands a note only to those who follow at that moment', 'Takes only the last note of each member', 'Takes the right notes but the oldest first'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Code that takes the right notes but the oldest first.', catches: ['Takes the right notes but the oldest first'], near: ['gather-and-sort: js, python, cpp'] },
  ],
  random(r, n = r.int(5, 13)) {
    const people = n > 13 ? 60 : 3, a = n > 13 ? 7919 : 31
    return { show: n > 13 ? r.int(3, 10) : r.int(1, 3), calls: r.list(n, (i) => {
      const verb = r.pick(['post', 'post', 'post', 'follow', 'follow', 'unfollow', 'newest', 'newest']), p = r.int(1, people)
      if (verb === 'newest') return [verb, p]
      if (verb === 'post') return [verb, p, n > 13 ? number(i) : ((i * a) % 97) + 1]
      return [verb, p, ((p + r.int(0, people - 2)) % people) + 1]
    }) }
  },
  worst(n) {
    const friends = Math.min(80, Math.floor(n / 10)), wrote = Math.floor(n / 2)
    return { show: 10, calls: Array.from({ length: n }, (_, i) => {
      if (i < friends) return ['follow', 1, i + 2]
      if (i < wrote) return ['post', i < wrote / 2 ? (i % friends) + 2 : 90 + (i % 10), number(i)]
      return ['newest', 1]
    }) }
  },

  approaches: [
    {
      id: 'gather-and-sort',
      name: 'Gather all their notes and sort them',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For n calls in total. A question collects every note of all followed members, up to n of them, and sorts them, only to keep ten at most.',
      idea: 'Each member has a list of notes, and each note carries the time at which it was written. For a feed put the lists of all followed members and the own one together, sort by time with the newest first, and keep the first `show`.',
      right: 'Everything that may appear is in the pile, because each followed member puts in the whole list. No two notes have the same time, so sorting leaves one single order, and its beginning is what was asked for.',
      use: 'For a small club, or if a feed is made once a day. It needs no thought and no special structure.',
      views: { notes: { type: 'map', label: 'notes of each member' }, follows: { type: 'map', label: 'who follows whom' }, pile: { type: 'grid', label: 'collected' } },
      *steps({ show, calls }) {
        const notes = new Map(), follows = new Map(), out = []
        let time = 0, pile = []
        const draw = (at, say, tone = {}, who = [], vars = {}) => ({ at, say, vars: { time, show, ...vars },
          notes: { pairs: [...notes].sort((a, b) => a[0] - b[0]).map(([p, xs]) => [p, xs.map((x) => x[1]).join(', ')]), tone: { now: who.filter((p) => notes.has(p)) } },
          follows: { pairs: [...follows].filter(([, s]) => s.size).map(([p, s]) => [p, [...s].join(', ')]) },
          pile: { rows: [pile.map((x) => x[1]), pile.map((x) => x[0])], left: ['note', 'time'], tone: Object.fromEntries(Object.entries(tone).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c]])])) } })
        yield draw('begin', `A feed shows the newest ${show === 1 ? 'note' : `${show} notes`} by a member and those they follow. This way collects all their notes and sorts them.`)
        for (const [verb, a, b] of calls) {
          pile = []
          if (verb === 'newest') {
            const who = [a, ...(follows.get(a) ?? [])]
            pile = who.flatMap((p) => notes.get(p) ?? [])
            yield draw('gather', pile.length ? `newest ${a}: collect all notes by ${who.length > 1 ? 'members' : 'member'} ${list(who)}. That makes ${pile.length}.` : `newest ${a}: ${who.length > 1 ? 'members' : 'member'} ${list(who)} ${who.length > 1 ? 'have' : 'has'} written nothing, so the pile is empty.`, {}, who)
            pile = [...pile].sort((x, y) => y[0] - x[0])
            const answer = pile.slice(0, show).map((x) => x[1])
            out.push(answer)
            yield draw(['sort', 'cut'], pile.length > show ? `Sort by time, the newest first, and keep the first ${show}. The other ${pile.length - show === 1 ? 'one was' : `${pile.length - show} were`} sorted for nothing.` : 'Sort by time, the newest first. There are not more than may be shown, so all stay.', { good: range(0, answer.length), gone: range(answer.length, pile.length) }, [], { answer })
            continue
          }
          out.push(null)
          if (verb === 'post') {
            notes.set(a, [...(notes.get(a) ?? []), [++time, b]])
            yield draw('post', `post ${a} ${b}: member ${a} writes note ${b}. It gets the time ${time}.`, {}, [a])
          } else {
            const set = follows.get(a) ?? follows.set(a, new Set()).get(a)
            if (verb === 'follow') set.add(b)
            else set.delete(b)
            yield draw(verb, verb === 'follow' ? `follow ${a} ${b}: member ${a} now follows ${list([...set])}.` : `unfollow ${a} ${b}: member ${a} now follows ${list([...set])}. The notes of ${b} stay stored.`)
          }
        }
        pile = []
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import defaultdict

class Feed:
    def __init__(self, show):
        self.show = show                         #@ begin
        self.time = 0                            #@ begin
        self.notes = defaultdict(list)           #@ begin
        self.follows = defaultdict(set)          #@ begin

    def post(self, person, note):
        self.time += 1                           #@ post
        self.notes[person].append((self.time, note))   #@ post

    def follow(self, a, b):
        self.follows[a].add(b)                   #@ follow

    def unfollow(self, a, b):
        self.follows[a].discard(b)               #@ unfollow

    def newest(self, person):
        pile = list(self.notes[person])          #@ gather
        for other in self.follows[person]:       #@ gather
            pile += self.notes[other]            #@ gather
        pile.sort(reverse=True)                  #@ sort
        return [note for _, note in pile[:self.show]]   #@ cut
`,
        js: `
class Feed {
  constructor(show) {
    this.show = show;                            //@ begin
    this.time = 0;                               //@ begin
    this.notes = new Map();                      //@ begin
    this.follows = new Map();                    //@ begin
  }
  post(person, note) {
    if (!this.notes.has(person)) this.notes.set(person, []);   //@ post
    this.notes.get(person).push({ time: ++this.time, note });   //@ post
  }
  follow(a, b) {
    if (!this.follows.has(a)) this.follows.set(a, new Set());   //@ follow
    this.follows.get(a).add(b);                  //@ follow
  }
  unfollow(a, b) {
    this.follows.get(a)?.delete(b);              //@ unfollow
  }
  newest(person) {
    const pile = [];                             //@ gather
    for (const who of [person, ...(this.follows.get(person) ?? [])]) {   //@ gather
      for (const x of this.notes.get(who) ?? []) {   //@ gather
        pile.push(x);                            //@ gather
      }
    }
    pile.sort((x, y) => y.time - x.time);        //@ sort
    return pile.slice(0, this.show).map((x) => x.note);   //@ cut
  }
}
`,
        java: `
import java.util.*;

class Feed {
  private final int show;                        //@ begin
  private int time = 0;                          //@ begin
  private final Map<Integer, List<int[]>> notes = new HashMap<>();   //@ begin
  private final Map<Integer, Set<Integer>> follows = new HashMap<>();   //@ begin

  Feed(int show) {
    this.show = show;                            //@ begin
  }

  void post(int person, int note) {
    notes.computeIfAbsent(person, p -> new ArrayList<>()).add(new int[]{++time, note});   //@ post
  }

  void follow(int a, int b) {
    follows.computeIfAbsent(a, p -> new HashSet<>()).add(b);   //@ follow
  }

  void unfollow(int a, int b) {
    follows.getOrDefault(a, new HashSet<>()).remove(b);   //@ unfollow
  }

  int[] newest(int person) {
    List<int[]> pile = new ArrayList<>(notes.getOrDefault(person, List.of()));   //@ gather
    for (int other : follows.getOrDefault(person, Set.of())) {   //@ gather
      pile.addAll(notes.getOrDefault(other, List.of()));   //@ gather
    }
    pile.sort((x, y) -> y[0] - x[0]);            //@ sort
    return pile.stream().limit(show).mapToInt(x -> x[1]).toArray();   //@ cut
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <set>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Feed {
  int show, time = 0;                            //@ begin
  unordered_map<int, vector<pair<int, int>>> notes;   //@ begin
  unordered_map<int, set<int>> follows;          //@ begin

 public:
  Feed(int show) : show(show) {}                 //@ begin

  void post(int person, int note) {
    notes[person].push_back({++time, note});     //@ post
  }

  void follow(int a, int b) {
    follows[a].insert(b);                        //@ follow
  }

  void unfollow(int a, int b) {
    follows[a].erase(b);                         //@ unfollow
  }

  vector<int> newest(int person) {
    vector<pair<int, int>> pile = notes[person];   //@ gather
    for (int other : follows[person]) {          //@ gather
      const auto& more = notes[other];           //@ gather
      pile.insert(pile.end(), more.begin(), more.end());   //@ gather
    }
    sort(pile.begin(), pile.end(), greater<>());   //@ sort
    vector<int> answer;                          //@ cut
    for (int i = 0; i < show && i < (int)pile.size(); i++) answer.push_back(pile[i].second);   //@ cut
    return answer;
  }
};
`,
      },
    },
    {
      id: 'walk-back-through-all-notes',
      name: 'Walk back through one list of all notes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. If the followed members write often, the walk is over after a few notes. If only strangers have written lately, it passes nearly all of them.',
      idea: 'Keep one list with all notes of the whole club, in the order of writing. For a feed begin at its end and walk back. Take a note if it is by the person or by somebody they follow, and stop as soon as `show` notes are found.',
      right: 'The list is sorted by time, so the walk meets the newest notes first. It decides about each note with the follows of this moment, therefore an earlier follow or unfollow is always respected. When it stops, everything it has not seen is older than what it has found.',
      use: 'If most members follow a large part of the club. Then the first few notes from the end are nearly always the right ones.',
      views: { notes: { type: 'grid', label: 'all notes, the newest on the right' }, follows: { type: 'map', label: 'who follows whom' }, found: { type: 'row', label: 'found', index: false } },
      *steps({ show, calls }) {
        const notes = [], follows = new Map(), out = []
        let found = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { show, ...vars },
          notes: { rows: [notes.map((x) => x[0]), notes.map((x) => x[1])], left: ['by', 'note'], tone: Object.fromEntries(Object.entries(tone).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c]])])) },
          follows: { pairs: [...follows].filter(([, s]) => s.size).map(([p, s]) => [p, [...s].join(', ')]) },
          found: { cells: found, tone: {} } })
        yield draw('begin', 'All notes go into one list, in the order of time. For a feed we walk back from its end and take what counts.')
        for (const [verb, a, b] of calls) {
          found = []
          if (verb === 'newest') {
            const mine = follows.get(a) ?? new Set()
            let i = notes.length - 1
            for (; i >= 0 && found.length < show; i--) {
              const [by, note] = notes[i], counts = by === a || mine.has(by)
              if (counts) found.push(note)
              yield draw(counts ? ['walk', 'take'] : 'walk', `${i === notes.length - 1 ? `newest ${a}: begin at the end. ` : ''}${by === a ? `Note ${note} is their own, so take it.` : counts ? `Note ${note} is by member ${by}, whom ${a} follows. Take it.` : `Note ${note} is by member ${by}, a stranger to ${a}. Go on.`}`, { gone: range(i + 1, notes.length), [counts ? 'good' : 'bad']: [i] })
            }
            out.push([...found])
            yield draw(found.length === show ? ['full', 'answer'] : 'answer', found.length === show ? `${show === 1 ? 'One note is' : `${show} notes are`} found, so stop. ${i >= 0 ? 'What stands further left is older.' : 'That was the first note anyway.'}` : notes.length ? `The beginning is reached with ${found.length === 1 ? 'one note' : `${found.length} notes`}. There are no more for ${a}.` : `newest ${a}: the list is empty, and so is the answer.`, { gone: range(0, i + 1) }, { answer: [...found] })
            continue
          }
          out.push(null)
          if (verb === 'post') {
            notes.push([a, b])
            yield draw('post', `post ${a} ${b}: note ${b} by member ${a} goes to the end of the list.`, { now: [notes.length - 1] })
          } else {
            const set = follows.get(a) ?? follows.set(a, new Set()).get(a), had = set.has(b)
            if (verb === 'follow') set.add(b)
            else set.delete(b)
            yield draw(verb, verb === 'follow' ? `follow ${a} ${b}: ${had ? 'this was so already' : `write ${b} into the set of member ${a}`}. The list of notes does not change.` : `unfollow ${a} ${b}: ${had ? `take ${b} out of the set of member ${a}` : `${b} was not in the set of member ${a}`}. No note has to be deleted.`)
          }
        }
        found = []
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import defaultdict

class Feed:
    def __init__(self, show):
        self.show = show                         #@ begin
        self.notes = []                          #@ begin
        self.follows = defaultdict(set)          #@ begin

    def post(self, person, note):
        self.notes.append((person, note))        #@ post

    def follow(self, a, b):
        self.follows[a].add(b)                   #@ follow

    def unfollow(self, a, b):
        self.follows[a].discard(b)               #@ unfollow

    def newest(self, person):
        found, mine = [], self.follows[person]
        for by, note in reversed(self.notes):    #@ walk
            if by == person or by in mine:       #@ take
                found.append(note)               #@ take
                if len(found) == self.show:      #@ full
                    break                        #@ full
        return found                             #@ answer
`,
        js: `
class Feed {
  constructor(show) {
    this.show = show;                            //@ begin
    this.notes = [];                             //@ begin
    this.follows = new Map();                    //@ begin
  }
  post(person, note) {
    this.notes.push({ by: person, note });       //@ post
  }
  follow(a, b) {
    if (!this.follows.has(a)) this.follows.set(a, new Set());   //@ follow
    this.follows.get(a).add(b);                  //@ follow
  }
  unfollow(a, b) {
    this.follows.get(a)?.delete(b);              //@ unfollow
  }
  newest(person) {
    const found = [], mine = this.follows.get(person) ?? new Set();
    for (let i = this.notes.length - 1; i >= 0; i--) {   //@ walk
      const { by, note } = this.notes[i];        //@ walk
      if (by === person || mine.has(by)) {       //@ take
        found.push(note);                        //@ take
        if (found.length === this.show) break;   //@ full
      }
    }
    return found;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class Feed {
  private final int show;                        //@ begin
  private final List<int[]> notes = new ArrayList<>();   //@ begin
  private final Map<Integer, Set<Integer>> follows = new HashMap<>();   //@ begin

  Feed(int show) {
    this.show = show;                            //@ begin
  }

  void post(int person, int note) {
    notes.add(new int[]{person, note});          //@ post
  }

  void follow(int a, int b) {
    follows.computeIfAbsent(a, p -> new HashSet<>()).add(b);   //@ follow
  }

  void unfollow(int a, int b) {
    follows.getOrDefault(a, new HashSet<>()).remove(b);   //@ unfollow
  }

  int[] newest(int person) {
    List<Integer> found = new ArrayList<>();
    Set<Integer> mine = follows.getOrDefault(person, Set.of());
    for (int i = notes.size() - 1; i >= 0 && found.size() < show; i--) {   //@ walk full
      int[] note = notes.get(i);                 //@ walk
      if (note[0] == person || mine.contains(note[0])) {   //@ take
        found.add(note[1]);                      //@ take
      }
    }
    return found.stream().mapToInt(x -> x).toArray();   //@ answer
  }
}
`,
        cpp: `
#include <set>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Feed {
  int show;                                      //@ begin
  vector<pair<int, int>> notes;                  //@ begin
  unordered_map<int, set<int>> follows;          //@ begin

 public:
  Feed(int show) : show(show) {}                 //@ begin

  void post(int person, int note) {
    notes.push_back({person, note});             //@ post
  }

  void follow(int a, int b) {
    follows[a].insert(b);                        //@ follow
  }

  void unfollow(int a, int b) {
    follows[a].erase(b);                         //@ unfollow
  }

  vector<int> newest(int person) {
    vector<int> found;
    const set<int>& mine = follows[person];
    for (int i = (int)notes.size() - 1; i >= 0 && (int)found.size() < show; i--) {   //@ walk full
      auto [by, note] = notes[i];                //@ walk
      if (by == person || mine.count(by)) {      //@ take
        found.push_back(note);                   //@ take
      }
    }
    return found;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'heap-of-the-newest-of-each',
      name: 'A heap with the newest note of each',
      time: 'O(n · f log f)', space: 'O(n)',
      cost: 'For n calls in total and f followed members. A question puts f notes into the heap and takes out ten at most, each for log f steps. How many notes there are in all does not matter.',
      growth: false,
      idea: [
        'The list of each member is sorted by time already. So only its last note can be the newest one of all. Put the last note of each followed member and the own last one into a heap that hands out the newest.',
        'Take one out: that is the next note of the feed. In its place comes the note that the same member wrote just before, for now this one may be next.',
        'After `show` notes, or when the heap is empty, the feed is finished. All older notes have not been touched.',
      ],
      right: 'At any time the heap holds, for each member, the newest note that was not taken yet. Every other note left is older than one of these, the one by the same member. So the newest in the heap is the newest of all that are left, and the notes come out in the right order without a gap.',
      use: 'If the club has written much and each member follows few. In the same way several sorted files are merged into one, or the first page of a search is put together from many machines.',
      views: { notes: { type: 'map', label: 'notes of each member' }, heap: { type: 'grid', label: 'heap, the newest first' }, found: { type: 'row', label: 'found', index: false } },
      *steps({ show, calls }) {
        const notes = new Map(), follows = new Map(), out = []
        let time = 0, heap = [], found = []
        const draw = (at, say, tone = {}, who = [], vars = {}) => ({ at, say, vars: { time, show, ...vars },
          notes: { pairs: [...notes].sort((a, b) => a[0] - b[0]).map(([p, xs]) => [p, xs.map((x) => x[1]).join(', ')]), tone: { now: who.filter((p) => notes.has(p)) } },
          heap: { rows: [heap.map((x) => x.note), heap.map((x) => x.by), heap.map((x) => x.time)], left: ['note', 'by', 'time'], tone: Object.fromEntries(Object.entries(tone).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c], [2, c]])])) },
          found: { cells: found } })
        const put = (p, i) => { const x = { by: p, i, time: notes.get(p)[i][0], note: notes.get(p)[i][1] }; heap = [...heap, x].sort((a, b) => b.time - a.time); return heap.indexOf(x) }
        yield draw('begin', 'Each member has a list of notes, sorted by time. So only the last note of each can be the newest. All others may wait.')
        for (const [verb, a, b] of calls) {
          heap = []
          found = []
          if (verb === 'newest') {
            const who = [a, ...(follows.get(a) ?? [])]
            for (const p of who) if (notes.has(p)) put(p, notes.get(p).length - 1)
            yield draw('fill', heap.length ? `newest ${a}: put the last note of ${who.length > 1 ? 'members' : 'member'} ${list(who)} into the heap${heap.length < who.length ? ', as far as there is one' : who.length > 1 ? ', one of each' : ''}.` : `newest ${a}: ${who.length > 1 ? 'members' : 'member'} ${list(who)} ${who.length > 1 ? 'have' : 'has'} no notes. The heap stays empty.`, {}, who)
            while (heap.length && found.length < show) {
              const x = heap.shift()
              found.push(x.note)
              const more = x.i > 0 && found.length < show, at = x.i > 0 ? put(x.by, x.i - 1) : -1
              yield draw(at < 0 ? 'take' : ['take', 'next'], `Take out note ${x.note}, it has the largest time, ${x.time}. ${at < 0 ? `Member ${x.by} has no older note, so nothing follows.` : more ? `The note before it by member ${x.by} is the ${heap[at].note}. It goes in.` : `Note ${heap[at].note} by the same member goes in, but nobody needs it now.`}`, at < 0 ? {} : { [more ? 'good' : 'gone']: [at] }, [x.by])
            }
            out.push([...found])
            yield draw('answer', found.length === show ? `The feed has ${show === 1 ? 'its one note' : `its ${show} notes`}. ${heap.length ? 'What is left in the heap is older.' : 'Nothing is left in the heap either.'}` : `The heap is empty, so the feed ends with ${found.length === 1 ? 'one note' : `${found.length} notes`}.`, { gone: range(0, heap.length) }, [], { answer: [...found] })
            continue
          }
          out.push(null)
          if (verb === 'post') {
            notes.set(a, [...(notes.get(a) ?? []), [++time, b]])
            yield draw('post', `post ${a} ${b}: append the ${b} to the list of member ${a}, with the time ${time}.`, {}, [a])
          } else {
            const set = follows.get(a) ?? follows.set(a, new Set()).get(a)
            if (verb === 'follow') set.add(b)
            else set.delete(b)
            yield draw(verb, `${verb} ${a} ${b}: from now on ${set.size + 1 === 1 ? `only the list of ${a} counts` : `the lists of ${list([a, ...set])} count`} for the feed of ${a}.`)
          }
        }
        heap = []
        found = []
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import defaultdict
from heapq import heapify, heappop, heappush

class Feed:
    def __init__(self, show):
        self.show = show                         #@ begin
        self.time = 0                            #@ begin
        self.notes = defaultdict(list)           #@ begin
        self.follows = defaultdict(set)          #@ begin

    def post(self, person, note):
        self.time += 1                           #@ post
        self.notes[person].append((-self.time, note))   #@ post

    def follow(self, a, b):
        self.follows[a].add(b)                   #@ follow

    def unfollow(self, a, b):
        self.follows[a].discard(b)               #@ unfollow

    def newest(self, person):
        # the smallest comes first, so -time
        heap = []
        for who in [person, *self.follows[person]]:   #@ fill
            mine = self.notes[who]               #@ fill
            if mine:                             #@ fill
                heap.append((*mine[-1], who, len(mine) - 1))   #@ fill
        heapify(heap)                            #@ fill
        found = []
        while heap and len(found) < self.show:
            _, note, who, i = heappop(heap)      #@ take
            found.append(note)                   #@ take
            if i > 0:                            #@ next
                heappush(heap, (*self.notes[who][i - 1], who, i - 1))   #@ next
        return found                             #@ answer
`,
        js: `
class Feed {
  constructor(show) {
    this.show = show;                            //@ begin
    this.time = 0;                               //@ begin
    this.notes = new Map();                      //@ begin
    this.follows = new Map();                    //@ begin
  }
  post(person, note) {
    if (!this.notes.has(person)) this.notes.set(person, []);   //@ post
    this.notes.get(person).push({ time: ++this.time, note });   //@ post
  }
  follow(a, b) {
    if (!this.follows.has(a)) this.follows.set(a, new Set());   //@ follow
    this.follows.get(a).add(b);                  //@ follow
  }
  unfollow(a, b) {
    this.follows.get(a)?.delete(b);              //@ unfollow
  }
  newest(person) {
    const heap = [], found = [];
    for (const who of [person, ...(this.follows.get(person) ?? [])]) {   //@ fill
      const mine = this.notes.get(who);          //@ fill
      if (mine) push(heap, { mine, i: mine.length - 1 });   //@ fill
    }
    while (heap.length && found.length < this.show) {
      const { mine, i } = pop(heap);             //@ take
      found.push(mine[i].note);                  //@ take
      if (i > 0) push(heap, { mine, i: i - 1 });   //@ next
    }
    return found;                                //@ answer
  }
}

const newer = (a, b) => a.mine[a.i].time > b.mine[b.i].time;

function push(heap, x) {
  let i = heap.push(x) - 1;
  for (let up; i > 0 && newer(x, heap[(up = (i - 1) >> 1)]); i = up) heap[i] = heap[up];
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  let i = 0;
  for (let kid = 1; kid < heap.length; kid = 2 * i + 1) {
    if (kid + 1 < heap.length && newer(heap[kid + 1], heap[kid])) kid++;
    if (!newer(heap[kid], last)) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Feed {
  private final int show;                        //@ begin
  private int time = 0;                          //@ begin
  private final Map<Integer, List<int[]>> notes = new HashMap<>();   //@ begin
  private final Map<Integer, Set<Integer>> follows = new HashMap<>();   //@ begin

  Feed(int show) {
    this.show = show;                            //@ begin
  }

  void post(int person, int note) {
    notes.computeIfAbsent(person, p -> new ArrayList<>()).add(new int[]{++time, note});   //@ post
  }

  void follow(int a, int b) {
    follows.computeIfAbsent(a, p -> new HashSet<>()).add(b);   //@ follow
  }

  void unfollow(int a, int b) {
    follows.getOrDefault(a, new HashSet<>()).remove(b);   //@ unfollow
  }

  private static void put(PriorityQueue<int[]> heap, List<int[]> mine, int who, int i) {
    if (i >= 0) heap.add(new int[]{mine.get(i)[0], mine.get(i)[1], who, i});
  }

  int[] newest(int person) {
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> y[0] - x[0]);   //@ fill
    List<Integer> all = new ArrayList<>(follows.getOrDefault(person, Set.of()));   //@ fill
    all.add(person);                             //@ fill
    for (int who : all) {                        //@ fill
      List<int[]> mine = notes.getOrDefault(who, List.of());   //@ fill
      put(heap, mine, who, mine.size() - 1);     //@ fill
    }
    List<Integer> found = new ArrayList<>();
    while (!heap.isEmpty() && found.size() < show) {
      int[] top = heap.poll();                   //@ take
      found.add(top[1]);                         //@ take
      put(heap, notes.get(top[2]), top[2], top[3] - 1);   //@ next
    }
    return found.stream().mapToInt(x -> x).toArray();   //@ answer
  }
}
`,
        cpp: `
#include <array>
#include <queue>
#include <set>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Feed {
  int show, time = 0;                            //@ begin
  unordered_map<int, vector<pair<int, int>>> notes;   //@ begin
  unordered_map<int, set<int>> follows;          //@ begin
  // time, note, member, place in the list
  using Heap = priority_queue<array<int, 4>>;

  void put(Heap& heap, int who, int i) {
    if (i >= 0) heap.push({notes[who][i].first, notes[who][i].second, who, i});
  }

 public:
  Feed(int show) : show(show) {}                 //@ begin

  void post(int person, int note) {
    notes[person].push_back({++time, note});     //@ post
  }

  void follow(int a, int b) {
    follows[a].insert(b);                        //@ follow
  }

  void unfollow(int a, int b) {
    follows[a].erase(b);                         //@ unfollow
  }

  vector<int> newest(int person) {
    Heap heap;                                   //@ fill
    put(heap, person, (int)notes[person].size() - 1);   //@ fill
    for (int who : follows[person]) {            //@ fill
      put(heap, who, (int)notes[who].size() - 1);   //@ fill
    }
    vector<int> found;
    while (!heap.empty() && (int)found.size() < show) {
      auto [when, note, who, i] = heap.top();    //@ take
      heap.pop();                                //@ take
      found.push_back(note);                     //@ take
      put(heap, who, i - 1);                     //@ next
    }
    return found;                                //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out what the person has written',
      js: `
class Feed {
  constructor(show) { this.show = show; this.all = []; this.follows = {}; }
  post(p, note) { this.all.push([p, note]); }
  follow(a, b) { (this.follows[a] ??= new Set()).add(b); }
  unfollow(a, b) { this.follows[a]?.delete(b); }
  newest(p) {
    return this.all.filter(([by]) => this.follows[p]?.has(by)).slice(-this.show).reverse().map((x) => x[1]);
  }
}
`,
    },
    {
      name: 'Hands a note only to those who follow at that moment',
      js: `
class Feed {
  constructor(show) { this.show = show; this.feeds = {}; this.readers = {}; }
  post(p, note) {
    for (const who of new Set([p, ...(this.readers[p] ?? [])])) (this.feeds[who] ??= []).push(note);
  }
  follow(a, b) { (this.readers[b] ??= new Set()).add(a); }
  unfollow(a, b) { this.readers[b]?.delete(a); }
  newest(p) { return (this.feeds[p] ?? []).slice(-this.show).reverse(); }
}
`,
    },
    {
      name: 'Takes only the last note of each member',
      js: `
class Feed {
  constructor(show) { this.show = show; this.last = {}; this.follows = {}; this.time = 0; }
  post(p, note) { this.last[p] = [++this.time, note]; }
  follow(a, b) { (this.follows[a] ??= new Set()).add(b); }
  unfollow(a, b) { this.follows[a]?.delete(b); }
  newest(p) {
    return [p, ...(this.follows[p] ?? [])].flatMap((who) => (this.last[who] ? [this.last[who]] : []))
      .sort((x, y) => y[0] - x[0]).slice(0, this.show).map((x) => x[1]);
  }
}
`,
    },
    {
      name: 'Takes the right notes but the oldest first',
      js: `
class Feed {
  constructor(show) { this.show = show; this.all = []; this.follows = {}; }
  post(p, note) { this.all.push([p, note]); }
  follow(a, b) { (this.follows[a] ??= new Set()).add(b); }
  unfollow(a, b) { this.follows[a]?.delete(b); }
  newest(p) {
    return this.all.filter(([by]) => by === p || this.follows[p]?.has(by)).slice(-this.show).map((x) => x[1]);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting your own notes', text: 'A person does not follow themselves, but their own notes belong into the feed. Add the person to the list of sources in each question and not to the set of followed members, where an unfollow could remove them.', wrong: 'Leaves out what the person has written', shows: { show: 3, calls: [['post', 1, 5], ['newest', 1]] } },
    { title: 'Handing out notes when they are written', text: 'It makes a question very quick, but then a new follow does not bring the older notes, and an unfollow does not take any away. Both have to be repaired by hand.', wrong: 'Hands a note only to those who follow at that moment', shows: { show: 3, calls: [['post', 2, 5], ['follow', 1, 2], ['newest', 1]] } },
    { title: 'Not putting in the next note', text: 'After a note has been taken from the heap, the one that its writer wrote before has to go in. Otherwise each member appears only once, even if they wrote the last ten notes.', wrong: 'Takes only the last note of each member', shows: { show: 3, calls: [['post', 1, 5], ['post', 1, 8], ['newest', 1]] } },
    { title: 'Comparing note numbers instead of times', text: 'A note with a larger number need not be newer. Give every note a time from your own counter, and let the heap compare only that.' },
  ],
  questions: [
    { q: 'How do large services do this?', a: 'They mix two ways. Most notes are handed to all readers when they are written, so that a feed is ready at once. For writers with millions of readers that would take too long, so their notes are fetched when somebody opens the feed.' },
    { q: 'Why does the heap not hold all notes?', a: 'Because only one note of each writer can come next. The older ones wait in their lists, which are sorted anyway. So the heap stays as small as the number of followed members, however much they have written.' },
    { q: 'Can I do without the heap?', a: 'Yes. Compare the current candidates of all f members directly and take the newest, `show` times. That is f comparisons for each note instead of log f. For ten notes and a hundred members the difference is small.' },
    { q: 'May old notes be deleted?', a: 'Each member can only ever contribute their last `show` notes to a feed. So it is enough to keep these for everybody, and the space no longer grows with the number of notes.' },
    { q: 'How does somebody get the next page?', a: 'Remember the time of the last note that was shown. For the next page start in each list just before this time, which a binary search finds, and go on with the heap from there.' },
  ],
  related: ['many-sorted-lists-into-one', 'k-most-frequent-values'],
}
