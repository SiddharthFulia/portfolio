const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const numberOf = Math.abs
const spoken = (wish) => `switch ${numberOf(wish)} ${wish > 0 ? 'on' : 'off'}`
const comesTrue = (setting, wish) => setting[numberOf(wish) - 1] === (wish > 0 ? 1 : 0)
const content = (setting, wishes) => wishes.some((w) => comesTrue(setting, w))

// Loose guests: nobody shares a switch with another one. Each can be pleased in many ways
const loose = (from, many) => upTo(many).map((i) => [from + 3 * i, from + 3 * i + 1, from + 3 * i + 2])
// Twelve switches are the edges of a cube. At each corner four guests ask for an odd or an even number of its three switches.
// Every switch counts at two corners, so the sum over all corners is even. One corner asks for odd: nothing can please all 32
const CUBE = [[0, 1, 2], [0, 3, 4], [1, 5, 6], [3, 5, 7], [2, 8, 9], [4, 8, 10], [6, 9, 11], [7, 10, 11]]
const knot = (from) => CUBE.flatMap((corner, c) => upTo(8).filter((m) => ((m & 1) + ((m >> 1) & 1) + (m >> 2)) % 2 === (c === 5 ? 0 : 1)).map((m) => corner.map((e, i) => ((m >> i) & 1 ? -1 : 1) * (from + e))))
// Switch 1 on, and after each switch the next one. The wish to have a switch off stands twice,
// so whoever turns a switch by chance goes the wrong way two times out of three
const chain = (n) => [[1, 1, 1], ...upTo(n - 1).map((i) => [-(i + 1), i + 2, -(i + 1)])]
// Found by a climb: guests were changed one at a time, and a change stayed when the last way had to guess at least as often.
// No setting pleases these 145, and even the last way comes to more than 8,000 dead ends and guesses
const CLIMBED = '12 -15 -18 -43 34 -23 -48 13 10 -30 -34 17 -32 16 49 -17 -31 33 -50 -22 -16 -32 38 30 3 46 45 49 -22 -1 -11 48 38 24 -1 32 20 -12 26 27 -50 1 -13 -11 35 11 -8 -46 12 -35 -30 -16 -47 -10 -43 -10 -18 8 -19 -30 44 -41 -36 -36 11 29 -41 -4 -13 17 -30 -24 -45 25 6 41 45 -22 -22 -24 14 -48 -19 -7 -29 10 22 16 -35 3 -5 21 -42 17 10 -28 49 41 -42 -36 24 -32 42 28 -21 29 -23 36 11 -46 8 22 44 23 16 -44 21 -35 17 -46 3 -47 -42 14 -24 18 -3 27 2 -19 49 31 -25 -7 19 -10 -18 -24 -6 2 -8 1 -37 34 5 -28 -2 -29 -4 -50 -21 40 39 26 -12 -45 49 10 -8 -48 -44 -32 -24 19 -6 9 36 -45 -45 -42 -50 -18 -4 42 23 -19 -34 -1 -3 24 13 -12 -30 42 18 21 -42 -3 -14 -5 35 -25 4 -24 -40 -14 -29 20 7 -40 -30 5 32 27 34 -40 37 43 26 28 40 -24 -11 -38 -50 3 40 -4 38 -45 -27 -30 11 -37 -28 1 -34 35 10 47 50 33 17 -49 -34 24 -11 24 31 -44 -36 47 -40 41 25 5 -32 34 3 -5 -21 6 -50 -9 31 -38 -27 2 -27 15 36 28 -7 -6 -47 -46 8 -37 35 4 -25 24 -23 -1 2 8 34 -9 4 -9 31 20 -17 26 -8 -44 -49 -25 18 -41 -39 -9 18 -8 -35 38 1 -45 -46 -36 37 34 21 -36 9 -19 8 39 -45 30 44 19 -35 14 49 7 15 -45 50 47 -8 -9 -5 -6 -8 46 33 -9 45 -18 26 -38 -25 -29 11 31 -42 34 -18 6 -16 -45 -47 -26 27 47 40 19 9 -31 -25 -16 -10 -47 35 -6 43 -29 -50 43 25 31 29 -31 23 -19 33 -19 42 -17 -29 -22 7 -50 43 -34 28 -33 42 45 9 -50 -22 13 -42 35 -24 9 -46 27 -9 -16 5 -4 -46 -15 37 24 9 2 46 -6 44 -19 -47 33 -45 25 -47 33 -2 38 -3 10 -22 -20 -42 31 25 24 -24 43 -1 -5 -7 -6 38 21 -6 2 5 -14 -7 -14 -24'.split(' ').map(Number)
const threes = (xs) => upTo(xs.length / 3).map((i) => xs.slice(3 * i, 3 * i + 3))
const anyGuest = (r, from, to) => { const s = new Set(); while (s.size < Math.min(3, to - from + 1)) s.add(r.int(from, to)); const xs = [...s]; while (xs.length < 3) xs.push(r.pick(xs)); return xs.map((x) => (r.chance(0.5) ? x : -x)) }

const SWITCHES = { type: 'grid', label: 'the switches' }
const TRIED = { type: 'grid', label: 'the switches, guessed ones in violet' }
const GUESTS = { type: 'grid', label: 'guests: green came true, pale did not', look: 'table' }
// value[s] is true, false or undefined; `guessed` and `now` are numbers of switches, `dead` a guest
function draw(switches, guests, value, { guessed = [], now = [], dead, good } = {}) {
  const top = upTo(switches).map((i) => i + 1), at = (s) => [0, s - 1], tone = { good: [], gone: [], bad: [] }
  guests.forEach((wishes, r) => wishes.forEach((w, c) => { const v = value[numberOf(w)]; if (v === undefined) return; tone[r === dead ? 'bad' : v === w > 0 ? 'good' : 'gone'].push([r, c]) }))
  const last = new Set(now)
  return {
    switches: { rows: [top.map((s) => (value[s] === undefined ? '' : value[s] ? 'on' : 'off'))], top, tone: good ? { good: top.map(at) } : { now: now.map(at), kept: guessed.filter((s) => !last.has(s)).map(at) } },
    guests: { rows: guests, left: guests.map((_, i) => i + 1), tone },
  }
}

// The second and the third way differ in one rule: whose dead end it is
function guessing(jump) {
  return function* steps({ switches, guests }) {
    const value = Array(switches + 1).fill(undefined), why = Array(switches + 1), trail = [], events = []
    const wants = guests.map((w) => [...new Set(w)])
    const note = (e) => events.push({ ...e, value: [...value], guessed: trail.filter((s) => why[s] < 0) })
    const open = (k) => { const found = []; for (const w of wants[k]) { const v = value[numberOf(w)]; if (v === undefined) found.push(w); else if (v === w > 0) return null } return found }
    const turn = (w, k, more) => { value[numberOf(w)] = w > 0; why[numberOf(w)] = k; trail.push(numberOf(w)); note({ at: k < 0 ? 'guess' : 'force', wish: w, by: k, ...more }) }
    const follow = (i) => {
      for (; i < trail.length; i++) {
        const s = trail[i]
        for (let k = 0; k < wants.length; k++) {
          if (!wants[k].includes(value[s] ? -s : s)) continue
          const found = open(k)
          if (found && !found.length) return k
          if (found && found.length === 1) turn(found[0], k)
        }
      }
      return -1
    }
    const toBlame = (k) => { const guesses = new Set(), seen = new Set(), rest = wants[k].map(numberOf); while (rest.length) { const s = rest.pop(); if (seen.has(s)) continue; seen.add(s); if (why[s] < 0) guesses.add(s); else rest.push(...wants[why[s]].map(numberOf)) } return guesses }
    const search = () => {
      let best = null, guest = -1
      for (let k = 0; k < wants.length; k++) { const found = open(k); if (found && (!best || found.length < best.length)) { best = found; guest = k } }
      if (!best) return null
      const mark = trail.length, s = numberOf(best[0]), blamed = new Set()
      for (const guess of [best[0], -best[0]]) {
        turn(guess, -1, { guest, left: best.length, second: guess !== best[0] })
        const dead = follow(mark)
        let reasons
        if (dead < 0) reasons = search()
        else { reasons = toBlame(dead); note({ at: 'dead', dead, reasons: [...reasons].sort((a, b) => a - b) }) }
        if (!reasons) return null
        const off = trail.splice(mark)
        for (const t of off) value[t] = undefined
        if (jump && !reasons.has(s)) { note({ at: 'skip', s, other: -guess, reasons: [...reasons].sort((a, b) => a - b) }); return reasons }
        for (const t of reasons) blamed.add(t)
        if (guess !== best[0]) note({ at: 'back', s })
      }
      blamed.delete(s)
      return blamed
    }
    yield { at: 'begin', say: `${guests.length === 1 ? 'One guest and' : `${guests.length} guests,`} ${switches} ${switches === 1 ? 'switch' : 'switches'}, and none is set yet.`, vars: {}, ...draw(switches, guests, value) }
    const failed = search(), MOST = 26
    for (const [i, e] of events.entries()) {
      if (events.length > MOST + 2 && i >= MOST && i < events.length - 1) continue
      const later = events.length > MOST + 2 && i === events.length - 1 ? `${events.length - 1 - MOST} steps later. ` : '', look = (more) => draw(switches, guests, e.value, { guessed: e.guessed, ...more })
      if (e.at === 'guess') yield { at: 'guess', say: `${later}${e.second ? `That was wrong, so undo it and take ${spoken(e.wish)}.` : e.left === 1 ? `Guest ${e.guest + 1} has one wish only. Take ${spoken(e.wish)}.` : `Guest ${e.guest + 1} has the fewest open wishes, ${e.left}. Guess ${spoken(e.wish)}.`}`, vars: {}, ...look({ now: [numberOf(e.wish)] }) }
      if (e.at === 'force') yield { at: 'force', say: `${later}Guest ${e.by + 1} has only one wish left. This forces ${spoken(e.wish)}.`, vars: {}, ...look({ now: [numberOf(e.wish)] }) }
      if (e.at === 'dead') yield { at: jump ? ['dead', 'blame'] : 'dead', say: `${later}Now guest ${e.dead + 1} has nothing left, a dead end.${jump ? ` ${e.reasons.length === 1 ? 'The guess' : 'The guesses'} behind it: ${listed(e.reasons.map((s) => spoken(e.value[s] ? s : -s)))}.` : ''}`, vars: {}, ...look({ dead: e.dead }) }
      if (e.at === 'back') yield { at: 'back', say: `${later}Both positions of switch ${e.s} have failed. ${e.guessed.length ? 'Undo it and go back to the guess before.' : 'There is no guess before it.'}`, vars: {}, ...look() }
      if (e.at === 'skip') yield { at: 'skip', say: `${later}Switch ${e.s} had no part in it${e.reasons.length ? `, only ${listed(e.reasons.map((s) => `switch ${s}`))} had` : ''}. So ${spoken(e.other)} would fail as well: leave it out.`, vars: {}, ...look() }
    }
    if (failed) {
      yield { at: 'none', say: 'No guess is left. No setting pleases everybody, so return an empty list.', vars: {}, ...draw(switches, guests, value) }
      return []
    }
    const answer = value.slice(1).map((v) => (v ? 1 : 0)), all = [undefined, ...answer.map(Boolean)]
    yield { at: 'done', say: `All guests are content.${value.slice(1).includes(undefined) ? ' Switches that are still free stay off.' : ''} Return ${answer.join(', ')}.`, vars: {}, ...draw(switches, guests, all, { good: true }) }
    return answer
  }
}

const guessCode = {
  python: (jump) => `
def set_switches(switches, guests):
    wants = [list(dict.fromkeys(wishes)) for wishes in guests]   # none twice
    losers = {w: [] for w in range(-switches, switches + 1)}
    for guest, wishes in enumerate(wants):
        for w in wishes:
            losers[-w].append(guest)                      # switch set to -w: this wish is gone
    setting = [None] * (switches + 1)                     #@ begin
${jump ? `    why = [-1] * (switches + 1)
` : ''}    trail = []

    def turn(wish${jump ? ', reason' : ''}):
        setting[abs(wish)] = wish > 0
${jump ? `        why[abs(wish)] = reason
` : ''}        trail.append(wish)

    def still_open(guest):
        found = []
        for w in wants[guest]:
            value = setting[abs(w)]
            if value is None:
                found.append(w)
            elif value == (w > 0):
                return None                               # content
        return found

    # Returns a guest who has nothing left, or -1
    def follow(i):
        while i < len(trail):
            for guest in losers[trail[i]]:
                found = still_open(guest)
                if found == []:
                    return guest                          #@ dead
                if found and len(found) == 1:
                    turn(found[0]${jump ? ', guest' : ''})${jump ? '       ' : '              '}                   #@ force
            i += 1
        return -1
${jump ? `
    def to_blame(guest):
        guesses, seen = set(), set()
        rest = [abs(w) for w in wants[guest]]
        while rest:
            s = rest.pop()
            if s in seen:
                continue
            seen.add(s)
            if why[s] < 0:
                guesses.add(s)
            else:
                rest += [abs(w) for w in wants[why[s]]]
        return guesses                                    #@ blame

    # None if all are content, else the guesses that made it fail
    def search():` : `
    def search():`}
        best = None
        for guest in range(len(wants)):
            found = still_open(guest)
            if found and (best is None or len(found) < len(best)):
                best = found
        if best is None:
            return ${jump ? 'None' : 'True'}
        mark = len(trail)
${jump ? `        blamed = set()
` : ''}        for guess in (best[0], -best[0]):
            turn(guess${jump ? ', -1' : ''})${jump ? '    ' : '        '}                              #@ guess
${jump ? `            dead = follow(mark)
            reasons = to_blame(dead) if dead >= 0 else search()
            if reasons is None:
                return None
            while len(trail) > mark:
                setting[abs(trail.pop())] = None
            if abs(guess) not in reasons:
                return reasons                            #@ skip
            blamed |= reasons
        return blamed - {abs(best[0])}                    #@ back

    if search() is not None:
        return []                                         #@ none` : `            if follow(mark) < 0 and search():
                return True
            while len(trail) > mark:
                setting[abs(trail.pop())] = None
        return False                                      #@ back

    if not search():
        return []                                         #@ none`}
    return [1 if value else 0 for value in setting[1:]]   #@ done
`,
  js: (jump) => `
function setSwitches(switches, guests) {
  const wants = guests.map((wishes) => [...new Set(wishes)]);   // none twice
  // losers[switches + w]: who loses a wish when the switch is set to w
  const losers = Array.from({ length: 2 * switches + 1 }, () => []);
  wants.forEach((wishes, guest) => {
    for (const w of wishes) losers[switches - w].push(guest);
  });
  const setting = Array(switches + 1).fill(null);         //@ begin
${jump ? `  const why = Array(switches + 1).fill(-1);
` : ''}  const trail = [];

  function turn(wish${jump ? ', reason' : ''}) {
    setting[Math.abs(wish)] = wish > 0;
${jump ? `    why[Math.abs(wish)] = reason;
` : ''}    trail.push(wish);
  }

  function stillOpen(guest) {
    const found = [];
    for (const w of wants[guest]) {
      const value = setting[Math.abs(w)];
      if (value === null) found.push(w);
      else if (value === (w > 0)) return null;            // content
    }
    return found;
  }

  // Returns a guest who has nothing left, or -1
  function follow(i) {
    for (; i < trail.length; i++) {
      for (const guest of losers[switches + trail[i]]) {
        const found = stillOpen(guest);
        if (!found) continue;
        if (found.length === 0) return guest;             //@ dead
        if (found.length === 1) turn(found[0]${jump ? ', guest' : ''});${jump ? '' : '       '}    //@ force
      }
    }
    return -1;
  }
${jump ? `
  function toBlame(guest) {
    const guesses = new Set(), seen = new Set();
    const rest = [...wants[guest]];
    while (rest.length) {
      const s = Math.abs(rest.pop());
      if (seen.has(s)) continue;
      seen.add(s);
      if (why[s] < 0) guesses.add(s);
      else rest.push(...wants[why[s]]);
    }
    return guesses;                                       //@ blame
  }

  // null if all are content, else the guesses that made it fail
  function search() {` : `
  function search() {`}
    let best = null;
    for (let guest = 0; guest < wants.length; guest++) {
      const found = stillOpen(guest);
      if (found && (!best || found.length < best.length)) best = found;
    }
    if (!best) return ${jump ? 'null' : 'true'};
    const mark = trail.length;
${jump ? `    const blamed = new Set(), s = Math.abs(best[0]);
` : ''}    for (const guess of [best[0], -best[0]]) {
      turn(guess${jump ? ', -1' : ''});${jump ? '   ' : '       '}                                 //@ guess
${jump ? `      const dead = follow(mark);
      const reasons = dead >= 0 ? toBlame(dead) : search();
      if (!reasons) return null;
      while (trail.length > mark) setting[Math.abs(trail.pop())] = null;
      if (!reasons.has(s)) return reasons;                //@ skip
      for (const t of reasons) blamed.add(t);
    }
    blamed.delete(s);                                     //@ back
    return blamed;
  }

  if (search()) return [];                                //@ none` : `      if (follow(mark) < 0 && search()) return true;
      while (trail.length > mark) setting[Math.abs(trail.pop())] = null;
    }
    return false;                                         //@ back
  }

  if (!search()) return [];                               //@ none`}
  return setting.slice(1).map((value) => (value ? 1 : 0));   //@ done
}
`,
  java: (jump) => `
\${IMPORT} java.util.*;

class Solution {
  static int[][] wants;
  static List<Integer>[] losers;                          // [switches + w]: who loses a wish by w
  static int[] setting${jump ? ', why' : ''}, trail;
  static int switches, length, open;
${jump ? '  static final long DONE = -1;\n  static long seen;                                       // bit s stands for switch s\n' : ''}
  static void turn(int wish${jump ? ', int reason' : ''}) {
    setting[Math.abs(wish)] = wish;
${jump ? `    why[Math.abs(wish)] = reason;
` : ''}    trail[length++] = wish;
  }

  // How many wishes can still come true, or 9 if one has. The first goes into open
  static int stillOpen(int guest) {
    int found = 0;
    for (int w : wants[guest]) {
      if (setting[Math.abs(w)] == w) return 9;
      if (setting[Math.abs(w)] == 0 && found++ == 0) open = w;
    }
    return found;
  }

  // Returns a guest who has nothing left, or -1
  static int follow(int i) {
    for (; i < length; i++) {
      for (int guest : losers[switches + trail[i]]) {
        int found = stillOpen(guest);
        if (found == 0) return guest;                     //@ dead
        if (found == 1) turn(open${jump ? ', guest' : ''});${jump ? '' : '       '}                //@ force
      }
    }
    return -1;
  }
${jump ? `
  static long toBlame(int guest) {
    long guesses = 0;
    for (int w : wants[guest]) {
      int s = Math.abs(w);
      if ((seen >> s & 1) == 1) continue;
      seen |= 1L << s;
      guesses |= why[s] < 0 ? 1L << s : toBlame(why[s]);
    }
    return guesses;                                       //@ blame
  }

  // DONE if all are content, else the guesses that made it fail
  static long search() {` : `
  static boolean search() {`}
    int wish = 0, fewest = 9, mark = length;
    for (int guest = 0; guest < wants.length; guest++) {
      int found = stillOpen(guest);
      if (found >= fewest) continue;
      fewest = found;
      wish = open;
    }
    if (fewest == 9) return ${jump ? 'DONE' : 'true'};
${jump ? `    long bit = 1L << Math.abs(wish), blamed = 0;
` : ''}    for (int guess : new int[]{wish, -wish}) {
      turn(guess${jump ? ', -1' : ''});${jump ? '   ' : '       '}                                 //@ guess
${jump ? `      int dead = follow(mark);
      seen = 0;
      long reasons = dead >= 0 ? toBlame(dead) : search();
      if (reasons == DONE) return DONE;
      while (length > mark) setting[Math.abs(trail[--length])] = 0;
      if ((reasons & bit) == 0) return reasons;           //@ skip
      blamed |= reasons;
    }
    return blamed & ~bit;                                 //@ back` : `      if (follow(mark) < 0 && search()) return true;
      while (length > mark) setting[Math.abs(trail[--length])] = 0;
    }
    return false;                                         //@ back`}
  }

  static int[] setSwitches(int n, int[][] guests) {
    switches = n;
    wants = new int[guests.length][];
    losers = new List[2 * n + 1];
    for (int i = 0; i <= 2 * n; i++) losers[i] = new ArrayList<>();
    for (int guest = 0; guest < wants.length; guest++) {
      wants[guest] = Arrays.stream(guests[guest]).distinct().toArray();
      for (int w : wants[guest]) losers[n - w].add(guest);
    }
    setting = new int[n + 1];                             //@ begin
${jump ? `    why = new int[n + 1];
` : ''}    trail = new int[n];
    length = 0;
    if (${jump ? 'search() != DONE' : '!search()'}) return new int[0];${jump ? '' : '       '}              //@ none
    return Arrays.stream(setting, 1, n + 1).map(w -> w > 0 ? 1 : 0).toArray();   //@ done
  }
}
`,
  cpp: (jump) => `
#include <cstdlib>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> wants, losers;                        // losers[switches_ + w]: who loses by w
vector<int> setting${jump ? ', why' : ''}, trail;
int switches_, open_;
${jump ? 'const long long DONE = -1;\nlong long seen;                                           // bit s stands for switch s\n' : ''}
void turn(int wish${jump ? ', int reason' : ''}) {
  setting[abs(wish)] = wish;
${jump ? `  why[abs(wish)] = reason;
` : ''}  trail.push_back(wish);
}

// How many wishes can still come true, or 9 if one has. The first goes into open_
int stillOpen(int guest) {
  int found = 0;
  for (int w : wants[guest]) {
    if (setting[abs(w)] == w) return 9;
    if (setting[abs(w)] == 0 && found++ == 0) open_ = w;
  }
  return found;
}

// Returns a guest who has nothing left, or -1
int follow(size_t i) {
  for (; i < trail.size(); i++) {
    for (int guest : losers[switches_ + trail[i]]) {
      int found = stillOpen(guest);
      if (found == 0) return guest;                       //@ dead
      if (found == 1) turn(open_${jump ? ', guest' : ''});${jump ? '' : '       '}                 //@ force
    }
  }
  return -1;
}
${jump ? `
long long toBlame(int guest) {
  long long guesses = 0;
  for (int w : wants[guest]) {
    int s = abs(w);
    if (seen >> s & 1) continue;
    seen |= 1LL << s;
    guesses |= why[s] < 0 ? 1LL << s : toBlame(why[s]);
  }
  return guesses;                                         //@ blame
}

// DONE if all are content, else the guesses that made it fail
long long search() {` : `
bool search() {`}
  int wish = 0, fewest = 9, mark = trail.size();
  for (int guest = 0; guest < (int)wants.size(); guest++) {
    int found = stillOpen(guest);
    if (found >= fewest) continue;
    fewest = found;
    wish = open_;
  }
  if (fewest == 9) return ${jump ? 'DONE' : 'true'};
${jump ? `  long long bit = 1LL << abs(wish), blamed = 0;
` : ''}  for (int guess : {wish, -wish}) {
    turn(guess${jump ? ', -1' : ''});${jump ? '   ' : '       '}                                   //@ guess
${jump ? `    int dead = follow(mark);
    seen = 0;
    long long reasons = dead >= 0 ? toBlame(dead) : search();
    if (reasons == DONE) return DONE;
` : `    if (follow(mark) < 0 && search()) return true;
`}    for (; (int)trail.size() > mark; trail.pop_back()) setting[abs(trail.back())] = 0;
${jump ? `    if (!(reasons & bit)) return reasons;                 //@ skip
    blamed |= reasons;
  }
  return blamed & ~bit;                                   //@ back` : `  }
  return false;                                           //@ back`}
}

vector<int> setSwitches(int switches, const vector<vector<int>>& guests) {
  switches_ = switches;
  wants.clear(), trail.clear();
  losers.assign(2 * switches + 1, {});
  for (auto& wishes : guests) {
    set<int> own(wishes.begin(), wishes.end());           // no wish twice
    for (int w : own) losers[switches - w].push_back(wants.size());
    wants.push_back({own.begin(), own.end()});
  }
  setting.assign(switches + 1, 0);                        //@ begin
${jump ? `  why.assign(switches + 1, -1);
` : ''}  if (${jump ? 'search() != DONE' : '!search()'}) return {};${jump ? '' : '       '}                        //@ none
  vector<int> answer;
  for (int s = 1; s <= switches; s++) answer.push_back(setting[s] > 0);
  return answer;                                          //@ done
}
`,
}
const codeOf = (jump) => Object.fromEntries(Object.entries(guessCode).map(([language, write]) => [language, write(jump).replace('${IMPORT}', 'import')]))

export default {
  rank: 18025,
  title: 'Settings that please guests with three wishes',
  known: ['3-SAT', 'boolean satisfiability'],
  also: ['3-satisfiability', 'dpll', 'unit propagation', 'conflict directed backjumping', 'sat solver'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'graph-search'],
  parts: { backtracking: 'subsets' },
  tags: ['backtracking', 'recursion', 'stack', 'queue'],
  topics: [],
  about: 'Each guest of a garden party has three wishes about the lamps and is content with one. Find switches that please them all.',

  task: [
    'The lamps of a garden party hang on `switches` switches, numbered from 1. Each of them is on or off for the whole evening.',
    'Every guest names three wishes. The wish 4 means “switch 4 on”, and -4 means “switch 4 off”. `guests` holds the three wishes of each one. A guest is content if at least one of them comes true. He may name the same switch more than once.',
    'Return a list with 1 for on and 0 for off, one entry for each switch from 1 on, so that every guest is content. If there are several such settings, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'setSwitches',
    takes: {
      switches: { type: 'int', label: 'Number of switches', min: 1, max: 50, most: 8 },
      guests: { type: 'int[][]', label: 'Guests, three wishes each', min: -50, max: 50, least: 0, upTo: 220, most: 12 },
    },
    gives: 'int[]',
    valid({ switches, guests }) {
      if (guests.some((w) => w.length !== 3)) return 'Each guest names three wishes, such as [2, -1, 3].'
      if (guests.some((w) => w.includes(0))) return 'Switches are counted from 1. A wish is 1 or more for on, -1 or less for off.'
      const far = guests.flat().find((w) => numberOf(w) > switches)
      if (far !== undefined) return `There is no switch ${numberOf(far)}. The last one is ${switches}.`
    },
  },
  same: (got, want, { switches, guests }) => Array.isArray(got) && (want.length ? got.length === switches && got.every((x) => x === 0 || x === 1) && guests.every((w) => content(got, w)) : got.length === 0),
  examples: [
    { in: { switches: 6, guests: [[3, -6, 1], [1, -2, -3], [5, 2, -3], [4, 1, -6], [-3, 2, 4], [-3, 4, -5], [-3, -2, 5], [-5, -3, -4], [5, 6, -4]] }, out: [0, 0, 0, 0, 1, 0], why: 'Only switch 5 is on. Guests 1 and 4 are glad that 6 is off, guests 3 and 9 that 5 is on, and the others that 3 is off. There are more settings that please all nine.' },
    { in: { switches: 3, guests: [[1, 2, 3], [-1, 2, 3], [1, -2, 3], [-1, -2, 3], [1, 2, -3], [-1, 2, -3], [1, -2, -3], [-1, -2, -3]] }, out: [], why: 'Three switches can be set in eight ways, and for each of them there is a guest who wants all three the other way.' },
    { in: { switches: 4, guests: [[2, 2, 2], [-2, 4, 4], [3, -3, -4], [-2, -4, 1]] }, out: [1, 1, 0, 1], why: 'The first guest names switch 2 three times, so it is on. Then the second one needs 4 on, and the fourth one 1 on. The third one is content anyway, so switch 3 does not matter.' },
  ],
  limits: [
    { is: '1 to 50 switches', so: 'There are 2 to the power of 50 settings, a 1 with 15 zeros. Going through all of them is out of the question.' },
    { is: '0 to 220 guests with three wishes each', so: 'It is hardest with 4 to 5 guests for each switch. With fewer there are many settings, with more a contradiction shows soon.' },
  ],
  hints: [
    'Set some switches. Which guests are content now, and which ones can still become so? What if a guest has lost two wishes, and the third one is open?',
    'He decides the next switch for you. That can take a wish away from others, and so on. Guess only when nobody is left who decides something.',
    'After a dead end, go back from the guest who got nothing: which guesses took his wishes away? If the last guess is not among them, what would its other position change?',
  ],
  asks: {
    views: { switches: SWITCHES, guests: GUESTS },
    *steps({ switches, guests }) {
      const set = (xs) => [undefined, ...xs.map((x) => (x === null ? undefined : x === 1))]
      yield { say: 'Nine guests and six switches. A minus means that the guest wants this switch off.', ...draw(switches, guests, set(Array(6).fill(null))) }
      yield { say: 'With 1, 3 and 5 on and the others off, guest 6 is not content: he wants 3 off, 4 on or 5 off.', ...draw(switches, guests, set([1, 0, 1, 0, 1, 0]), { dead: 5 }) }
      yield { say: 'With 4 on as well he is, but now guest 8 gets nothing.', ...draw(switches, guests, set([1, 0, 1, 1, 1, 0]), { dead: 7 }) }
      yield { say: 'With only 5 on, each row has a green wish. Return 0, 0, 0, 0, 1, 0.', ...draw(switches, guests, set([0, 0, 0, 0, 1, 0]), { good: true }) }
    },
  },
  hidden: [
    { name: 'No guests', in: { switches: 3, guests: [] }, breaks: 'Taking an empty answer for “nothing to do”. An empty list means that there is no setting, but here every setting is right.', catches: ['Leaves free switches without a position'] },
    { name: 'The same wish three times', in: { switches: 2, guests: [[1, 1, 1], [-1, -1, -2], [2, 2, -1], [2, -2, 1]] }, breaks: 'Counting three open wishes where there is only one. Switch 1 has to be on, then 2 has to be off, and the third guest gets nothing.' },
    { name: 'On and off of one switch', in: { switches: 1, guests: [[1, -1, 1], [1, 1, -1], [-1, -1, -1], [1, -1, 1], [-1, 1, 1]] }, breaks: 'Stumbling over guests who are content with every setting. Four of the five are, and the switch has to be off.', catches: ['Lets the majority decide'] },
    { name: 'Only one setting', in: { switches: 6, guests: [[-1, 3, 2], [5, 1, 2], [-3, -4, 5], [4, 6, -5], [6, -4, -2], [3, -4, -2], [-6, 3, -2], [4, -2, 6], [-4, 2, -5], [-3, -4, -2], [-6, 3, -5], [5, -6, -3], [2, -4, 3], [-5, -3, -6]] }, breaks: 'Passing over the one setting of 64 that is right. Blaming too few guesses for a dead end is enough for that.', catches: ['Blames only the three switches', 'Lets the majority decide'] },
    { name: 'The blame of both halves', in: { switches: 6, guests: [[2, 4, 5], [-3, 2, 6], [-3, 2, 1], [-1, -5, -4], [-4, -1, 3], [1, 5, -4], [-5, -6, -1], [-1, -6, 2], [-4, -2, 1], [-3, 1, 4], [-4, -5, 1], [-1, 5, -2], [2, 6, 3], [1, 4, 5], [3, -4, 6], [-2, -5, 4]] }, breaks: 'Jumping back too far. Both positions of a switch have failed, each for a reason of its own, and only one of the two is handed on.', catches: ['Hands on only the second set', 'Leaves forced switches standing'] },
    { name: 'Two settings for 14 guests', in: { switches: 6, guests: [[5, -2, -1], [-5, -2, 3], [-5, -6, -4], [1, 5, 4], [5, 2, -3], [-4, -3, 2], [-5, 3, 4], [-6, 3, 5], [5, -6, -3], [2, 6, 1], [-3, -6, 1], [-5, -3, 4], [3, 2, 6], [5, -4, -2]] }, breaks: 'Any slip in the list of guesses that are to blame.', catches: ['Blames only the three switches', 'Hands on only the second set', 'Mends one guest after the other'] },
    { name: 'Five settings of 128', in: { switches: 7, guests: [[5, 4, -2], [6, 5, 2], [2, -7, 1], [-7, 4, -5], [-3, -5, 7], [-7, -3, 5], [-2, -5, 3], [-4, -6, 3], [-3, 7, -4], [-2, 6, 5], [-7, -6, -3], [-7, 2, -3], [-5, 4, -2], [7, -6, -4], [-3, -5, -7], [2, -5, 7], [3, -1, -4]] }, breaks: 'Leaving out a half although only the other half was to blame for what failed last.', catches: ['Hands on only the second set'] },
    { name: 'Fifty dominoes', make: () => ({ switches: 50, guests: [...chain(50)].reverse() }), want: () => Array(50).fill(1), breaks: 'Hoping for luck, or going over the guests only once. All 50 switches are forced, but the guests stand in the wrong order, and most changes by chance go the wrong way.', catches: ['Changes switches by chance'] },
    { name: 'The last domino falls the wrong way', make: () => ({ switches: 50, guests: [...chain(50), [-50, -50, -1]] }), want: () => [], breaks: 'Giving up too late or too early. All 50 switches are forced, and the last guest wants the opposite.' },
    { name: 'Loose guests first, a knot behind', make: () => ({ switches: 50, guests: [...loose(1, 12), ...knot(37)] }), want: () => [], breaks: 'Refuting the same thing again and again. Guests 13 to 44 can never all be content. Who begins with the first twelve finds that out 531,441 times.', catches: ['switch-by-switch', 'forced-switches'] },
    { name: 'A knot in front, loose guests behind', make: () => ({ switches: 50, guests: [...knot(37), ...loose(1, 12)] }), want: () => [], breaks: 'Setting the switches in the order of their numbers. The first 36 can be set in almost 14 billion ways without a complaint.', catches: ['switch-by-switch'] },
    { name: 'Most wishes about the last switches', make: (r) => ({ switches: 50, guests: [...upTo(40).map(() => anyGuest(r, 1, 50)), ...upTo(170).map(() => anyGuest(r, 16, 50))] }), breaks: 'Looking at the wishes too late. Most guests name three of the last 35 switches, so the first 15 say very little.', catches: ['switch-by-switch'] },
    { name: 'Found by a climb, no setting', make: () => ({ switches: 50, guests: threes(CLIMBED) }), want: () => [], breaks: 'Following the forced switches too slowly. These 145 guests were chosen so that as many guesses as possible are needed, whatever comes first.', catches: ['switch-by-switch'] },
    { name: 'Right at the border', size: 50, make: 'random', breaks: 'Trying changes until everybody is content. With so many guests there is hardly a setting, or none at all.', near: ['switch-by-switch'] },
    { name: 'All guests, one setting hidden', make: (r) => { const plan = upTo(50).map(() => r.int(0, 1)), guests = []; while (guests.length < 220) { const g = anyGuest(r, 1, 50); if (content(plan, g)) guests.push(g) } return { switches: 50, guests } }, breaks: 'Saying too soon that nothing works. The largest input, and there is a setting for it.', catches: ['Never goes back', 'Lets the majority decide'], near: ['switch-by-switch: python'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ switches: n, guests: upTo(n > 7 ? Math.round(4.25 * n) : r.int(0, Math.min(12, 2 + 3 * n))).map(() => (n <= 7 && r.chance(0.15) ? upTo(3).map(() => r.int(1, n) * (r.chance(0.5) ? 1 : -1)) : anyGuest(r, 1, n))) }),

  approaches: [
    {
      id: 'switch-by-switch',
      name: 'One switch after the other',
      time: 'O(2ⁿ · g)', space: 'O(n + g)',
      cost: 'For n switches and g guests. A branch ends as soon as somebody has lost all three wishes. But that shows only when the last of his three switches is set, so up to there almost everything is tried.',
      idea: [
        'Set switch 1, then 2, and so on. Try on first, then off.',
        'After each one look at the guests whose highest number this is: now all their wishes are decided. If one of them has got nothing, the position is wrong. If both positions are wrong, the mistake was made earlier, so go back to the switch before.',
      ],
      right: 'Every setting is either reached or given up at the first guest who gets nothing. Whatever comes after this switch, he stays that way. So no setting that pleases all is passed over.',
      use: 'For up to about 25 switches, and as a check for the quicker ways.',
      views: { switches: SWITCHES, guests: GUESTS },
      *steps({ switches, guests }) {
        const value = Array(switches + 1).fill(undefined), events = [], due = upTo(switches + 1).map(() => [])
        guests.forEach((w, k) => due[Math.max(...w.map(numberOf))].push(k))
        const unhappy = (k) => !guests[k].some((w) => value[numberOf(w)] === w > 0)
        const search = (s) => {
          if (s > switches) return true
          for (const on of [true, false]) {
            value[s] = on
            const dead = due[s].find(unhappy)
            events.push({ s, on, dead, value: [...value] })
            if (dead === undefined && search(s + 1)) return true
            value[s] = undefined
          }
          events.push({ back: s, value: [...value] })
          return false
        }
        yield { at: 'begin', say: 'Begin with switch 1. Guests are looked at when the last of their switches is set.', vars: {}, ...draw(switches, guests, value) }
        const found = search(1), MOST = 24
        for (const [i, e] of events.entries()) {
          if (events.length > MOST + 2 && i >= MOST && i < events.length - 1) continue
          const later = events.length > MOST + 2 && i === events.length - 1 ? `${events.length - 1 - MOST} steps later. ` : ''
          if (e.back) yield { at: 'back', say: `${later}Switch ${e.back} can be neither on nor off. ${e.back > 1 ? `Go back to switch ${e.back - 1}.` : 'There is no switch before it.'}`, vars: {}, ...draw(switches, guests, e.value) }
          else yield { at: e.dead === undefined ? 'set' : ['set', 'dead'], say: `${later}Switch ${e.s} ${e.on ? 'on' : 'off'}. ${e.dead === undefined ? (due[e.s].length ? `${due[e.s].length === 1 ? `Guest ${due[e.s][0] + 1} is` : `Guests ${listed(due[e.s].map((k) => k + 1))} are`} decided now and content.` : 'No guest is decided by it yet.') : `Now guest ${e.dead + 1} gets nothing.`}`, vars: {}, ...draw(switches, guests, e.value, { now: [e.s], dead: e.dead }) }
        }
        if (!found) { yield { at: 'none', say: 'Both positions of switch 1 have failed. Return an empty list.', vars: {}, ...draw(switches, guests, value) }; return [] }
        const answer = value.slice(1).map((v) => (v ? 1 : 0))
        yield { at: 'done', say: `Every switch is set and everybody is content. Return ${answer.join(', ')}.`, vars: {}, ...draw(switches, guests, value, { good: true }) }
        return answer
      },
      code: {
        python: `
def set_switches(switches, guests):
    due = [[] for _ in range(switches + 1)]
    for wishes in guests:
        due[max(abs(w) for w in wishes)].append(wishes)
    setting = [0] * (switches + 1)                        #@ begin

    def content(wishes):
        return any(setting[abs(w)] == (w > 0) for w in wishes)

    def search(s):
        if s > switches:
            return True
        for value in (1, 0):
            setting[s] = value                            #@ set
            if all(content(wishes) for wishes in due[s]):   #@ dead
                if search(s + 1):
                    return True
        return False                                      #@ back

    if search(1):
        return setting[1:]                                #@ done
    return []                                             #@ none
`,
        js: `
function setSwitches(switches, guests) {
  const due = Array.from({ length: switches + 1 }, () => []);
  for (const wishes of guests) due[Math.max(...wishes.map(Math.abs))].push(wishes);
  const setting = Array(switches + 1).fill(0);            //@ begin

  const content = (wishes) => wishes.some((w) => setting[Math.abs(w)] === (w > 0 ? 1 : 0));

  function search(s) {
    if (s > switches) return true;
    for (const value of [1, 0]) {
      setting[s] = value;                                 //@ set
      if (!due[s].every(content)) continue;               //@ dead
      if (search(s + 1)) return true;
    }
    return false;                                         //@ back
  }

  if (!search(1)) return [];                              //@ none
  return setting.slice(1);                                //@ done
}
`,
        java: `
\${IMPORT} java.util.*;

class Solution {
  static List<int[]>[] due;
  static int[] setting;

  static boolean allContent(List<int[]> guests) {
    for (int[] wishes : guests) {
      boolean content = false;
      for (int w : wishes) if (setting[Math.abs(w)] == (w > 0 ? 1 : 0)) content = true;
      if (!content) return false;                         //@ dead
    }
    return true;
  }

  static boolean search(int s) {
    if (s == setting.length) return true;
    for (int value = 1; value >= 0; value--) {
      setting[s] = value;                                 //@ set
      if (allContent(due[s]) && search(s + 1)) return true;
    }
    return false;                                         //@ back
  }

  static int[] setSwitches(int switches, int[][] guests) {
    due = new List[switches + 1];
    for (int s = 0; s <= switches; s++) due[s] = new ArrayList<>();
    for (int[] wishes : guests) {
      int last = 0;
      for (int w : wishes) last = Math.max(last, Math.abs(w));
      due[last].add(wishes);
    }
    setting = new int[switches + 1];                      //@ begin
    if (!search(1)) return new int[0];                    //@ none
    return Arrays.copyOfRange(setting, 1, switches + 1);  //@ done
  }
}
`.replace('${IMPORT}', 'import'),
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<vector<vector<int>>> due;
vector<int> setting;

bool allContent(const vector<vector<int>>& guests) {
  for (auto& wishes : guests) {
    bool content = false;
    for (int w : wishes) if (setting[abs(w)] == (w > 0)) content = true;
    if (!content) return false;                           //@ dead
  }
  return true;
}

bool search(int s) {
  if (s == (int)setting.size()) return true;
  for (int value : {1, 0}) {
    setting[s] = value;                                   //@ set
    if (allContent(due[s]) && search(s + 1)) return true;
  }
  return false;                                           //@ back
}

vector<int> setSwitches(int switches, const vector<vector<int>>& guests) {
  due.assign(switches + 1, {});
  for (auto& wishes : guests) {
    int last = 0;
    for (int w : wishes) last = max(last, abs(w));
    due[last].push_back(wishes);
  }
  setting.assign(switches + 1, 0);                        //@ begin
  if (!search(1)) return {};                              //@ none
  return vector<int>(setting.begin() + 1, setting.end()); //@ done
}
`,
      },
    },
    {
      id: 'forced-switches',
      name: 'Guess only where nobody decides',
      time: 'O(2ⁿ · g)', space: 'O(n + g)',
      cost: 'For n switches and g guests, counted at worst. At the border, with 50 switches and about 215 guests by chance, some 100 guesses are enough. But with a part that says nothing about the contradiction, the same contradiction is found again and again.',
      idea: [
        'A guest who has lost two wishes needs the third one. So this switch is not a guess any more, it is forced. Set it, and look at everybody who loses a wish by it. Some of them may now have a single wish left, and so it goes on, like a row of dominoes.',
        'Put the switches on a trail in the order in which they were set. Walk along it: for each switch look only at those guests who wanted it the other way. The trail is a queue while the dominoes fall, and a stack when they are put up again.',
        'When nothing is forced any more, guess. Take a guest with as few open wishes as possible: of two wishes one must come true, so the second position forces something at once. If a guest has lost all three, undo everything down to the last guess and turn it round.',
      ],
      right: 'A forced switch has no other position, because a guest would get nothing. So only guesses have two sides, and both are tried. Undoing down to the mark takes back exactly what followed from the guess, so the other side starts from the same place.',
      use: 'Nearly always. Solvers for many thousand switches work this way at heart.',
      views: { switches: TRIED, guests: GUESTS },
      steps: guessing(false),
      code: codeOf(false),
    },
    {
      id: 'ask-who-is-to-blame',
      name: 'Go back to a guess that is to blame',
      time: 'O(2ⁿ · g)', space: 'O(n + g)',
      cost: 'For n switches and g guests, counted at worst. What changes is the part that has nothing to do with the contradiction: it is set once and not half a million times.',
      idea: [
        'Look at a dead end once more. A guest got nothing. Each of his three switches was either guessed, or another guest forced it, because of two switches set before. Go back along these reasons until only guesses are left. These are to blame, all together. Guesses that do not turn up had no part in it.',
        'So let the search return the set of guesses that made it fail. Say the last guess was switch 1, and the set holds only 3 and 5. Then with switch 1 the other way round, 3 and 5 still lead to the same dead end. Leave that half out and hand the set on to the guess before.',
        'If the guess is in the set, the other position has to be tried. If that fails too, both sets together are the reason, without the switch itself. This is the place to be careful: whoever hands on only the second set forgets what ruled out the first half.',
      ],
      right: 'The set that comes back has this meaning: with these guesses in these positions, somebody gets nothing, whatever the other switches do. At a dead end that is what following the reasons gives. Without the guess in the set, it stays true when the guess is turned. And with it, one set rules out on, the other one off, so what is left of both rules out the two together. So each half that is left out holds no setting that pleases all.',
      use: 'When some parts of a task have little to do with each other. The same bookkeeping helps in timetables and in every search with a reason for each dead end.',
      views: { switches: TRIED, guests: GUESTS },
      steps: guessing(true),
      code: codeOf(true),
    },
  ],
  wrong: [
    {
      name: 'Lets the majority decide',
      js: `
function setSwitches(switches, guests) {
  const votes = Array(switches).fill(0);
  for (const wishes of guests) for (const w of wishes) votes[Math.abs(w) - 1] += Math.sign(w);
  const setting = votes.map((v) => (v > 0 ? 1 : 0));
  const content = (wishes) => wishes.some((w) => setting[Math.abs(w) - 1] === (w > 0 ? 1 : 0));
  return guests.every(content) ? setting : [];
}
`,
    },
    {
      name: 'Mends one guest after the other',
      js: `
function setSwitches(switches, guests) {
  const setting = Array(switches).fill(0);
  for (let round = 0; round < 1000; round++) {
    const sad = guests.find((wishes) => !wishes.some((w) => setting[Math.abs(w) - 1] === (w > 0 ? 1 : 0)));
    if (!sad) return setting;
    const w = sad[round % 3];
    setting[Math.abs(w) - 1] = w > 0 ? 1 : 0;
  }
  return [];
}
`,
    },
    {
      name: 'Changes switches by chance',
      why: 'On small inputs it nearly always finds a setting if there is one. Only a long row of switches that force each other keeps it away.',
      js: `
function setSwitches(switches, guests) {
  let seed = 7;
  const chance = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let start = 0; start < 20; start++) {
    const setting = Array.from({ length: switches }, () => chance(2));
    for (let change = 0; change < 1000; change++) {
      const sad = guests.filter((wishes) => !wishes.some((w) => setting[Math.abs(w) - 1] === (w > 0 ? 1 : 0)));
      if (!sad.length) return setting;
      const s = Math.abs(sad[chance(sad.length)][chance(3)]) - 1;
      setting[s] = 1 - setting[s];
    }
  }
  return [];
}
`,
    },
    ...[
      ['Never goes back', { greedy: true }],
      ['Leaves forced switches standing', { keep: true }],
      ['Blames only the three switches', { direct: true }],
      ['Hands on only the second set', { last: true }],
      ['Leaves free switches without a position', { blank: true }],
    ].map(([name, { greedy, keep, direct, last, blank }]) => ({
      name,
      js: `
function setSwitches(switches, guests) {
  const wants = guests.filter((w) => !w.some((x) => w.includes(-x))).map((w) => [...new Set(w)]);
  const setting = Array(switches + 1).fill(null), why = [], trail = [];
  const turn = (w, reason) => { setting[Math.abs(w)] = w > 0; why[Math.abs(w)] = reason; trail.push(w); };
  const open = (k) => (wants[k].some((w) => setting[Math.abs(w)] === (w > 0)) ? null : wants[k].filter((w) => setting[Math.abs(w)] === null));
  function follow(i) {
    for (; i < trail.length; i++) {
      for (let k = 0; k < wants.length; k++) {
        if (!wants[k].includes(-trail[i])) continue;
        const found = open(k);
        if (found && !found.length) return k;
        if (found && found.length === 1) turn(found[0], k);
      }
    }
    return -1;
  }
  function toBlame(guest) {
    const guesses = new Set(), seen = new Set(), rest = wants[guest].map(Math.abs);
    while (rest.length) {
      const s = rest.pop();
      if (seen.has(s)) continue;
      seen.add(s);
      if (why[s] < 0) guesses.add(s);
${direct ? '' : '      else rest.push(...wants[why[s]].map(Math.abs));\n'}    }
    return guesses;
  }
  function search() {
    let best = null;
    for (let k = 0; k < wants.length; k++) {
      const found = open(k);
      if (found && (!best || found.length < best.length)) best = found;
    }
    if (!best) return null;
    const mark = trail.length, s = Math.abs(best[0]);
    let blamed = new Set();
    for (const guess of [best[0], -best[0]]) {
      turn(guess, -1);
      const dead = follow(mark);
      const reasons = dead >= 0 ? toBlame(dead) : search();
      if (!reasons) return null;
${greedy ? '      if (best.length > 1) return new Set();\n' : ''}${keep ? '      setting[s] = null;\n      trail.length = mark;' : '      while (trail.length > mark) setting[Math.abs(trail.pop())] = null;'}
      if (!reasons.has(s)) return reasons;
      blamed = new Set([${last ? '' : '...blamed, '}...reasons]);
    }
    blamed.delete(s);
    return blamed;
  }
  if (search()) return [];
  return setting.slice(1)${blank ? '.map((v) => (v === null ? -1 : v ? 1 : 0))' : '.map((v) => (v ? 1 : 0))'};
}
`,
    })),
  ],
  mistakes: [
    { title: 'Giving each switch to the majority', text: 'Two of three guests want switch 3 on, so it goes on. But these two are content anyway, and the third one gets nothing. What counts is who still needs a wish, not how many name it.', wrong: 'Lets the majority decide', shows: { switches: 3, guests: [[1, 3, -2], [-1, 2, -3], [1, 3, -2]] } },
    { title: 'Undoing only the guess', text: 'A guess has forced other switches. If they stay as they are when the guess is turned round, guests lose wishes for a reason that no longer exists. Remember how long the trail was, and take back everything after that.', wrong: 'Leaves forced switches standing', shows: { switches: 3, guests: [[-3, -2, 1], [3, 2, 1], [3, -2, -1], [2, -3, 1], [-2, 1, 3]] } },
    { title: 'Taking a guess for a fact', text: 'A forced switch is certain as long as the guesses are right. But the guess itself may be wrong, even if it looked good for a while. Only when both positions have failed is there no setting.', wrong: 'Never goes back', shows: { switches: 3, guests: [[-2, 3, 1], [3, -1, 2], [-3, 2, -1], [1, 2, -3]] } },
    { title: 'Blaming only what the last guest sees', text: 'The guest who got nothing names three switches, and some of them may have been forced. Then the guesses that forced them are to blame as well. Without them the search jumps back too far.', wrong: 'Blames only the three switches', shows: { switches: 6, guests: [[1, 6, -3], [-4, -3, -6], [5, 6, -1], [-3, 6, -4], [-5, 3, -4], [-5, -1, 4]] } },
  ],
  questions: [
    { q: 'Why is it so much easier with two wishes?', a: 'If a guest with two wishes loses one, the other is forced. So after one guess everything follows by itself, and a guess that leads to no dead end never has to be taken back. With three wishes a guest who loses one still has a choice, and the choices multiply.' },
    { q: 'Is there a way that is always quick?', a: 'Nobody knows one, and nobody has shown that there is none. This is the most famous open question about algorithms: if three wishes could always be settled quickly, thousands of other tasks could be as well.' },
    { q: 'How could the search get better still?', a: 'Write down what a dead end has taught. If on for 3 and on for 5 always fail together, add a guest who wants 3 off or 5 off. From then on he forces one when the other is set, also in quite another part of the search. All modern solvers do this.' },
    { q: 'Could I just change switches by chance until all are content?', a: 'That often finds a setting quickly if there is one: take a guest who got nothing and turn one of his switches. But where each switch forces the next one it goes back more often than forward, and it can never say that there is none.' },
    { q: 'Why try first the guest with the fewest open wishes?', a: 'With two open wishes, a wrong first guess forces the other wish at once. So one of the two halves is small. With three open wishes both halves may still be large.' },
  ],
  related: ['statements-with-either-or', 'numbers-from-the-sums-of-all-selections', 'every-column-covered-exactly-once', 'fill-a-number-puzzle'],
}
