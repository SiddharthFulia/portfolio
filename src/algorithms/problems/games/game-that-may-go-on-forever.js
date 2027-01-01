const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const few = (xs) => (xs.length > 5 ? `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more` : spoken(xs))
const leaving = (n, tracks) => { const to = upTo(n).map(() => []); for (const [a, b] of tracks) to[a].push(b); return to }
const once = (xs) => [...new Set(xs)]
// The first sample is drawn as two circles side by side, with the end of the rails on the left
const FIRST = '2,5,2,4,4,0,0,2,1,6,6,3,3,1,1,2,3,4'
const FLOOR = [[0.25, 1.75], [2.9, 0], [1.35, 0], [2.9, 1.75], [1.35, 1.75], [0, 0.35], [4.1, 0.88]]
const railway = (n, tracks, letter, more = {}) => ({
  nodes: upTo(n), edges: tracks, ...(String(tracks) === FIRST ? { pos: FLOOR } : {}), notes: Object.fromEntries(upTo(n).map((x) => [x, letter[x]])), ...more,
  tone: { good: upTo(n).filter((x) => letter[x] === 'W'), bad: upTo(n).filter((x) => letter[x] === 'L'), kept: upTo(n).filter((x) => letter[x] === 'E'), ...more.tone },
})
const texts = (letter) => ({ cells: [...letter], tone: { good: upTo(letter.length).filter((x) => letter[x] === 'W'), bad: upTo(letter.length).filter((x) => letter[x] === 'L'), kept: upTo(letter.length).filter((x) => letter[x] === 'E') } })

export default {
  rank: 775,
  title: 'A game that may go on forever',
  known: ['retrograde analysis', 'endgame tablebase'],
  also: ['game on a graph with cycles', 'win lose or draw for each node', 'loopy game', 'cat and mouse game', 'backward induction on a graph'],
  level: 'hard',
  sections: ['graph-search'],
  tags: ['game theory', 'graph', 'queue', 'breadth-first search'],
  topics: ['graph-traversal', 'queues'],
  about: 'Two players move one train along tracks that may run in circles. From where can you win, and from where does nobody ever win?',
  task: [
    'A toy railway lies on the attic floor, with one train. Its stations are numbered from 0 to `n - 1`. A track `[a, b]` leads from station `a` to station `b`, and only this way. The tracks may run in circles.',
    'A father and his daughter take turns. Whoever has the turn chooses the track on which the train leaves. If no track leaves the station, the rails end there, and that player has lost. Nobody says that this has to happen: a game that goes on for ever has no winner.',
    'Both play as well as they can. They like a win best, and an endless game better than a loss. Return a text with one letter for each station, from 0 on: `W` if the one who has the turn there can force a win, `L` if the other one can, and `E`, for endless, if neither can.',
  ],
  call: {
    name: 'whoWinsWhere',
    takes: {
      n: { type: 'int', label: 'Stations', min: 1, max: 20000, most: 8 },
      tracks: { type: 'int[][]', label: 'Tracks (from, to)', min: 0, max: 19999, least: 0, upTo: 40000, most: 12 },
    },
    gives: 'string',
    valid({ n, tracks }) {
      if (tracks.some((track) => track.length !== 2)) return 'Each track needs two stations, such as [0, 3].'
      const far = tracks.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no station ${far}. With ${n} stations the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, tracks: [[2, 5], [2, 4], [4, 0], [0, 2], [1, 6], [6, 3], [3, 1], [1, 2], [3, 4]] }, out: 'LEWEWLE', why: 'There are two circles. In that of 2, 4 and 0 somebody wins, because one can leave it for the end of the rails at 5. In that of 1, 6 and 3 nobody does.' },
    { in: { n: 4, tracks: [[0, 1], [1, 0], [1, 2], [2, 3]] }, out: 'EEWL', why: 'At 1 you could leave the circle for 2. But there the other one sends the train to 3, and you are stuck. So you go back to 0, again and again.' },
    { in: { n: 3, tracks: [[0, 1], [1, 0], [0, 2]] }, out: 'WLL', why: 'The train could go to and fro between 0 and 1. But whoever has the turn at 0 takes the track to 2 and wins.' },
    { in: { n: 2, tracks: [[1, 1], [1, 0]] }, out: 'LW', why: 'A track may lead back to its own station. Nobody takes it here, because the one to 0 wins.' },
  ],
  limits: [
    { is: '1 to 20,000 stations', so: 'In a long line of stations, going through all of them again and again takes 400 million looks.' },
    { is: '0 to 40,000 tracks', so: 'Look at each track once. A track may lead back to its own station, and the same track may be there twice.' },
  ],
  hints: [
    'At which stations is the game decided before anybody has to think? Give them their letter first. Then look at the stations from which a track leads there.',
    'For a `W` a single good track is enough. What has to be true of the tracks of a station before you can write an `L`?',
    'Suppose no more letters can be found and some stations still have none. Can a track lead from one of them to an `L`? Can all its tracks lead to a `W`?',
  ],
  asks: {
    views: { rails: { type: 'graph', label: 'stations and one-way tracks', directed: true }, answer: { type: 'row', label: 'the letter of each station' } },
    *steps({ n, tracks }) {
      const blank = Array(n).fill('')
      const draw = (say, tone = {}, paths = {}, letter = blank) => ({ say, rails: { ...railway(n, tracks, letter), tone, paths, notes: {} }, answer: texts(letter) })
      yield draw('Seven stations and one train. An arrow is a track. Two players take turns, and whoever has the turn chooses the next track.')
      yield draw('At 5 the rails end. Whoever has the turn there has lost.', { bad: [5] })
      yield draw('Whoever has the turn at 2 takes the track to 5. Now the other one is stuck. So 2 is a win.', { now: [2], bad: [5] }, { good: [[2, 5]] })
      yield draw('Here the train could go round for ever: 1, 6, 3, 1, 6, 3 and so on. Then nobody wins.', { pair: [1, 6, 3] }, { pair: [[1, 6], [6, 3], [3, 1]] })
      yield draw('Return one letter for each station: W for a win, L for a loss, E for endless. Here the text is LEWEWLE.', { good: [2, 4], bad: [0, 5], kept: [1, 3, 6] }, {}, [...'LEWEWLE'])
    },
  },
  cases: [
    { name: 'One station without a track', in: { n: 1, tracks: [] } },
    { name: 'One station with a track to itself', in: { n: 1, tracks: [[0, 0]] } },
    { name: 'A circle and nothing else', in: { n: 3, tracks: [[0, 1], [1, 2], [2, 0]] } },
    { name: 'A line without circles', in: { n: 5, tracks: [[0, 1], [1, 2], [2, 3], [3, 4]] } },
    { name: 'The way into a circle is endless too', in: { n: 4, tracks: [[3, 0], [0, 1], [1, 2], [2, 1]] } },
    { name: 'A win beats the endless circle', in: { n: 5, tracks: [[0, 1], [1, 0], [0, 2], [2, 3], [3, 4], [1, 3]] } },
    { name: 'The same track twice', in: { n: 4, tracks: [[0, 1], [0, 1], [1, 2], [0, 3], [3, 0]] } },
    { name: 'One bad track and one round the circle', in: { n: 4, tracks: [[0, 1], [1, 2], [0, 3], [3, 0]] } },
    { name: 'A station met again on the way', in: { n: 5, tracks: [[0, 1], [1, 2], [2, 0], [2, 3], [1, 3], [0, 4], [4, 0]] } },
    { name: 'The letter comes from the far end', in: { n: 7, tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6]] } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 7)) {
    if (n > 8) {
      // Long ways down to a few ends, and tracks back up that close circles
      const order = r.shuffle(upTo(n))
      return { n, tracks: r.list(2 * n, () => { const at = r.int(0, n - 2), back = r.chance(0.12); return [order[at], order[back ? r.int(0, at) : Math.min(n - 1, at + r.int(1, 40))]] }) }
    }
    const many = r.int(0, Math.min(11, 2 * n)), seen = new Map(), tracks = []
    for (let i = 0; i < many; i++) {
      const a = r.int(0, n - 1), b = r.chance(0.06) ? a : r.int(0, n - 1), key = [a, b].sort().join()
      if ((seen.get(key) ?? 0) < 2) { tracks.push([a, b]); seen.set(key, (seen.get(key) ?? 0) + 1) }
    }
    return { n, tracks }
  },
  // A long line whose end has the last number, so that each round finds one letter only, and ways back from every second won station
  worst(n) {
    const tracks = []
    for (let i = 0; i + 1 < n; i++) tracks.push([i, i + 1])
    for (let i = n - 2; i > 1 && i > n - 800; i -= 4) tracks.push([i, i - 2])
    return { n, tracks }
  },

  approaches: [
    {
      id: 'round-after-round',
      name: 'Go round until no new letter comes',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'n stations, m tracks. A round looks at every station and every track once. In a long line it may find a single letter, and then there are n rounds: 20,000 of them for 20,000 stations.',
      idea: [
        'To follow the train forwards does not work, because in a circle that never ends. So begin where the game is over: at the stations where the rails end. They get an `L`.',
        'From there two rules lead on. **One** track to an `L` is enough for a `W`: take it, and the other one is in trouble. For an `L` **all** tracks have to lead to a `W`: whatever you choose, the other one wins.',
        'Go through all stations and write down each letter that is certain now. Do that again and again. When a whole round finds nothing, the next one would find nothing either. The stations that have no letter by then are the endless ones.',
      ],
      right: [
        'Each letter follows from others that are certain, so none is wrong. But why is a station without a letter endless? No track leads from it to an `L`, otherwise it would have a `W`. And its tracks do not all lead to a `W`, otherwise it would have an `L`.',
        'So one of its tracks leads to a station that has no letter either. Whoever has the turn can take this one. Then the other one can do the same, and so on for ever. Neither of them has to lose, so neither can win.',
      ],
      use: 'For small maps, and to understand why the rest is endless. With 20,000 stations in a line it takes hundreds of millions of looks.',
      views: { rails: { type: 'graph', label: 'W won, L lost, ? not known yet', directed: true }, answer: { type: 'row', label: 'the letter of each station' } },
      *steps({ n, tracks }) {
        const onward = leaving(n, tracks), letter = Array(n).fill('?')
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, rails: railway(n, tracks, letter, { tone, paths }), answer: texts(letter) })
        yield draw('start', 'Nothing is known yet, so every station has a question mark. A letter is written down as soon as it is certain.')
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          const idle = []
          const lead = () => (changed ? '' : `Round ${round}. `)
          for (let x = 0; x < n; x++) {
            if (letter[x] !== '?') continue
            const good = onward[x].find((to) => letter[to] === 'L'), lost = onward[x].every((to) => letter[to] === 'W')
            if (good === undefined && !lost) { idle.push(x); continue }
            // Who has to wait is said once: at the beginning, and again when nobody else is left
            if (round === 1 && !changed && idle.length) yield draw('look', `Round 1. ${few(idle)} ${idle.length > 1 ? 'have' : 'has'} to wait: no track leads to an L, and not all tracks lead to a W.`, { round }, { now: idle })
            const text = round === 1 && idle.length ? '' : lead()
            letter[x] = lost ? 'L' : 'W'
            changed = true
            yield lost
              ? draw('lost', `${text}${onward[x].length ? `${once(onward[x]).length > 1 ? `All tracks from ${x} lead to a W, at ${few(once(onward[x]))}` : `From ${x} you can only go to ${onward[x][0]}, a W`}. There the other one wins, so ${x} gets an L.` : `No track leaves ${x}. Whoever has the turn there has lost, so ${x} gets an L.`}`, { round }, { now: [x] }, { bad: onward[x].map((to) => [x, to]) })
              : draw('won', `${text}From ${x} a track leads to ${good}, and there is an L. Take it, and the other one has lost. So ${x} gets a W.`, { round }, { now: [x] }, { good: [[x, good]] })
          }
          if (!changed) yield draw('look', idle.length ? `Round ${round}. ${few(idle)} still ${idle.length > 1 ? 'have' : 'has'} to wait. No new letter was found, so another round would find none either. Stop.` : `Round ${round}. No station is left to look at, so stop.`, { round }, { now: idle })
        }
        yield* why(n, onward, letter, draw)
        const answer = letter.join('').replaceAll('?', 'E')
        upTo(n).forEach((x) => { letter[x] = answer[x] })
        yield draw('end', `${answer.includes('E') ? 'What has no letter is endless and gets an E' : 'Every station has a letter, so no game is endless'}. The answer is ${answer}.`)
        return answer
      },
      code: {
        python: `
def who_wins_where(n, tracks):
    onward = [[] for _ in range(n)]
    for a, b in tracks:
        onward[a].append(b)

    letter = ["?"] * n                                  #@ start
    changed = True
    while changed:
        changed = False
        for at in range(n):
            if letter[at] != "?":
                continue
            ahead = [letter[to] for to in onward[at]]   #@ look
            if "L" in ahead:                            #@ look
                letter[at] = "W"                        #@ won
                changed = True
            elif all(x == "W" for x in ahead):          #@ look
                letter[at] = "L"                        #@ lost
                changed = True
    return "".join(letter).replace("?", "E")            #@ end
`,
        js: `
function whoWinsWhere(n, tracks) {
  const onward = Array.from({ length: n }, () => []);
  for (const [a, b] of tracks) onward[a].push(b);

  const letter = Array(n).fill("?");                    //@ start
  let changed = true;
  while (changed) {
    changed = false;
    for (let at = 0; at < n; at++) {
      if (letter[at] !== "?") continue;
      let good = false, allWon = true;
      for (const to of onward[at]) {                    //@ look
        if (letter[to] === "L") good = true;            //@ look
        if (letter[to] !== "W") allWon = false;         //@ look
      }
      if (good) {
        letter[at] = "W";                               //@ won
        changed = true;
      } else if (allWon) {
        letter[at] = "L";                               //@ lost
        changed = true;
      }
    }
  }
  return letter.join("").replaceAll("?", "E");          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String whoWinsWhere(int n, int[][] tracks) {
    List<List<Integer>> onward = new ArrayList<>();
    for (int i = 0; i < n; i++) onward.add(new ArrayList<>());
    for (int[] track : tracks) onward.get(track[0]).add(track[1]);

    char[] letter = new char[n];
    Arrays.fill(letter, '?');                           //@ start
    boolean changed = true;
    while (changed) {
      changed = false;
      for (int at = 0; at < n; at++) {
        if (letter[at] != '?') continue;
        boolean good = false, allWon = true;
        for (int to : onward.get(at)) {                 //@ look
          if (letter[to] == 'L') good = true;           //@ look
          if (letter[to] != 'W') allWon = false;        //@ look
        }
        if (good) {
          letter[at] = 'W';                             //@ won
          changed = true;
        } else if (allWon) {
          letter[at] = 'L';                             //@ lost
          changed = true;
        }
      }
    }
    return new String(letter).replace('?', 'E');        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string whoWinsWhere(int n, const vector<vector<int>>& tracks) {
  vector<vector<int>> onward(n);
  for (const auto& track : tracks) onward[track[0]].push_back(track[1]);

  string letter(n, '?');                                //@ start
  bool changed = true;
  while (changed) {
    changed = false;
    for (int at = 0; at < n; at++) {
      if (letter[at] != '?') continue;
      bool good = false, allWon = true;
      for (int to : onward[at]) {                       //@ look
        if (letter[to] == 'L') good = true;             //@ look
        if (letter[to] != 'W') allWon = false;          //@ look
      }
      if (good) {
        letter[at] = 'W';                               //@ won
        changed = true;
      } else if (allWon) {
        letter[at] = 'L';                               //@ lost
        changed = true;
      }
    }
  }
  for (char& x : letter) if (x == '?') x = 'E';         //@ end
  return letter;
}
`,
      },
    },
    {
      id: 'backwards-from-the-ends',
      name: 'Send each letter back along the tracks',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'n stations, m tracks. Each station gets one letter at most and sends it back once, over each track that leads to it. So every track is used once at most.',
      idea: [
        'Most looks of the rounds are in vain. A station can only get its letter after a station one track ahead has got one. So turn it round: a station with a new letter tells the stations **before** it, those from which a track leads to it.',
        'The news of an `L` decides at once: the station before gets a `W`. The news of a `W` only spoils one track. So each station counts its tracks that are still open. When the last one is spoiled, it gets an `L`.',
        'All stations with news stand in a queue. Nobody has to look for circles: when the queue is empty, the stations without a letter are the endless ones.',
      ],
      right: 'A letter is given by the same two rules as before, and it is passed on to every station it could matter to. So none is forgotten. Look at a station that is left over. It still has an open track, for otherwise it would have an `L`. Where does this track lead? Not to a letter, because an `L` would have made it a `W`, and a `W` would have spoiled the track. So it leads to another station that is left over, and there the same holds. The train can go on for ever, and nobody has to choose a spoiled track.',
      use: 'For large maps. The tables with the endings of chess are made this way: begin with every checkmate, go backwards move by move, and whatever is left over is a draw.',
      views: { rails: { type: 'graph', label: 'W won, L lost, or how many tracks are open', directed: true }, news: { type: 'queue', label: 'stations with news' } },
      *steps({ n, tracks }) {
        const onward = leaving(n, tracks), before = leaving(n, tracks.map(([a, b]) => [b, a])), letter = Array(n).fill('?'), open = onward.map((xs) => xs.length), news = [], shut = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, rails: railway(n, tracks, letter, { tone, paths: { gone: shut.filter((q) => !Object.values(paths).flat().some((r) => String(r) === String(q))), ...paths }, notes: Object.fromEntries(upTo(n).map((x) => [x, letter[x] === '?' ? `${open[x]} open` : letter[x]])) }), news: { cells: news } })
        for (let x = 0; x < n; x++) if (!open[x]) { letter[x] = 'L'; news.push(x) }
        yield draw('start', news.length
          ? `The rails end at ${few(news)}, so ${news.length > 1 ? 'these stations get' : 'this station gets'} an L. The others show how many tracks leave them. All of these are still open.`
          : 'A track leaves every station, so there is no L to begin with, and no news. The numbers say how many tracks are open.')
        for (let told = false; news.length; ) {
          const from = news.shift(), won = [], spoiled = [], lost = [], known = []
          for (const x of before[from]) {
            if (letter[x] !== '?') { if (!won.includes(x) && !lost.includes(x)) known.push(x); continue }
            if (letter[from] === 'L') { letter[x] = 'W'; won.push(x); news.push(x); continue }
            open[x]--
            if (open[x]) { if (!spoiled.includes(x)) spoiled.push(x) } else { letter[x] = 'L'; lost.push(x); news.push(x) }
          }
          const still = spoiled.filter((x) => letter[x] === '?')
          const paths = { [letter[from] === 'L' ? 'good' : 'bad']: [...won, ...still, ...lost].map((x) => [x, from]) }, closed = [...lost, ...still].sort((a, b) => a - b), done = once(known)
          const rest = done.length ? ` ${few(done)} ${done.length > 1 ? 'have their letters' : 'has its letter'} already.` : ''
          if (letter[from] === 'L') yield draw(won.length ? ['next', 'won'] : 'next', `${from} has an L. ${won.length ? `A track leads there from ${few(won)}: one good track is enough, so ${won.length > 1 ? 'each of them' : won[0]} gets a W.${rest}` : done.length ? `Tracks lead there only from ${few(done)}, and the letter there is known.` : 'No track leads there, so there is nobody to tell.'}`, {}, { now: [from] }, paths)
          else yield draw(lost.length ? ['next', 'close', 'lost'] : still.length ? ['next', 'close'] : 'next', `${closed.length ? `${from} has a W${told ? '. That' : `: whoever goes there from ${closed.length > 1 ? closed.length > 3 ? 'another station' : spoken(closed).replace(' and ', ' or ') : closed[0]} loses. That`} spoils ${told ? `the track from ${few(closed)}` : closed.length > 1 ? 'these tracks' : 'this track'}. ${[lost.length ? `${few(lost)} ${lost.length > 1 ? 'have' : 'has'} no open track left: L.` : '', still.length ? `${few(still)} still ${still.length > 1 ? 'have open ones' : `has ${open[still[0]] > 1 ? `${open[still[0]]} open ones` : 'an open one'}`}.` : ''].filter(Boolean).join(' ')}${rest}` : `${from} has a W. ${done.length ? `Tracks lead there only from ${few(done)}, and the letter there is known.` : 'No track leads there, so there is nobody to tell.'}`}`, {}, { now: [from] }, paths)
          if (letter[from] === 'W' && closed.length) told = true
          if (letter[from] === 'W') shut.push(...closed.map((x) => [x, from]))
        }
        const rest = upTo(n).filter((x) => letter[x] === '?')
        if (rest.length) {
          const ways = rest.flatMap((x) => onward[x].filter((to) => letter[to] === '?').map((to) => [x, to]))
          yield draw([], `The news has run out, and ${few(rest)} ${rest.length > 1 ? 'are' : 'is'} left over. ${rest.length > 1 ? 'Each of them' : 'It'} still has an open track.`, {}, { now: rest })
          yield draw([], `Every open track leads to a station that is left over too. So ${rest.length > 1 ? 'there is always a way on' : 'the train can come back again and again'}, and nobody ever has to take a spoiled one.`, {}, { kept: rest }, { pair: ways })
        }
        const answer = letter.join('').replaceAll('?', 'E')
        upTo(n).forEach((x) => { letter[x] = answer[x] })
        yield draw('end', `${rest.length ? `${few(rest)} ${rest.length > 1 ? 'get' : 'gets'} an E` : 'Every station has a letter, so no game is endless'}. The answer is ${answer}.`)
        return answer
      },
      code: {
        python: `
from collections import deque

def who_wins_where(n, tracks):
    before = [[] for _ in range(n)]
    still_open = [0] * n
    for a, b in tracks:
        before[b].append(a)
        still_open[a] += 1

    letter = ["?" if count else "L" for count in still_open]    #@ start
    news = deque(at for at in range(n) if letter[at] == "L")    #@ start
    while news:
        ahead = news.popleft()                                  #@ next
        for at in before[ahead]:
            if letter[at] != "?":
                continue
            if letter[ahead] == "L":
                letter[at] = "W"                                #@ won
            else:
                still_open[at] -= 1                             #@ close
                if still_open[at] > 0:
                    continue
                letter[at] = "L"                                #@ lost
            news.append(at)
    return "".join(letter).replace("?", "E")                    #@ end
`,
        js: `
function whoWinsWhere(n, tracks) {
  const before = Array.from({ length: n }, () => []);
  const stillOpen = Array(n).fill(0);
  for (const [a, b] of tracks) {
    before[b].push(a);
    stillOpen[a]++;
  }

  const letter = stillOpen.map((count) => (count ? "?" : "L"));   //@ start
  const news = [];
  for (let at = 0; at < n; at++) {
    if (letter[at] === "L") news.push(at);                        //@ start
  }
  for (let head = 0; head < news.length; head++) {
    const ahead = news[head];                                     //@ next
    for (const at of before[ahead]) {
      if (letter[at] !== "?") continue;
      if (letter[ahead] === "L") {
        letter[at] = "W";                                         //@ won
      } else {
        stillOpen[at]--;                                          //@ close
        if (stillOpen[at] > 0) continue;
        letter[at] = "L";                                         //@ lost
      }
      news.push(at);
    }
  }
  return letter.join("").replaceAll("?", "E");                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String whoWinsWhere(int n, int[][] tracks) {
    List<List<Integer>> before = new ArrayList<>();
    for (int i = 0; i < n; i++) before.add(new ArrayList<>());
    int[] stillOpen = new int[n];
    for (int[] track : tracks) {
      before.get(track[1]).add(track[0]);
      stillOpen[track[0]]++;
    }

    char[] letter = new char[n];
    Deque<Integer> news = new ArrayDeque<>();
    for (int at = 0; at < n; at++) {
      letter[at] = stillOpen[at] == 0 ? 'L' : '?';      //@ start
      if (letter[at] == 'L') news.add(at);              //@ start
    }
    while (!news.isEmpty()) {
      int ahead = news.poll();                          //@ next
      for (int at : before.get(ahead)) {
        if (letter[at] != '?') continue;
        if (letter[ahead] == 'L') {
          letter[at] = 'W';                             //@ won
        } else {
          stillOpen[at]--;                              //@ close
          if (stillOpen[at] > 0) continue;
          letter[at] = 'L';                             //@ lost
        }
        news.add(at);
      }
    }
    return new String(letter).replace('?', 'E');        //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <vector>
using namespace std;

string whoWinsWhere(int n, const vector<vector<int>>& tracks) {
  vector<vector<int>> before(n);
  vector<int> stillOpen(n, 0);
  for (const auto& track : tracks) {
    before[track[1]].push_back(track[0]);
    stillOpen[track[0]]++;
  }

  string letter(n, '?');
  queue<int> news;
  for (int at = 0; at < n; at++) {
    if (stillOpen[at] > 0) continue;
    letter[at] = 'L';                                   //@ start
    news.push(at);                                      //@ start
  }
  while (!news.empty()) {
    int ahead = news.front();                           //@ next
    news.pop();
    for (int at : before[ahead]) {
      if (letter[at] != '?') continue;
      if (letter[ahead] == 'L') {
        letter[at] = 'W';                               //@ won
      } else {
        stillOpen[at]--;                                //@ close
        if (stillOpen[at] > 0) continue;
        letter[at] = 'L';                               //@ lost
      }
      news.push(at);
    }
  }
  for (char& x : letter) if (x == '?') x = 'E';         //@ end
  return letter;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Calls every station endless from which the train can go round',
      js: `
function whoWinsWhere(n, tracks) {
  const onward = Array.from({ length: n }, () => []);
  for (const [a, b] of tracks) onward[a].push(b);
  const state = Array(n).fill(0), round = Array(n).fill(false), letter = Array(n).fill('');
  for (let s = 0; s < n; s++) {
    const seen = Array(n).fill(false), todo = [...onward[s]];
    while (todo.length) { const x = todo.pop(); if (seen[x]) continue; seen[x] = true; for (const y of onward[x]) todo.push(y); }
    round[s] = seen[s];
    state[s] = seen;
  }
  for (let s = 0; s < n; s++) if (round[s] || state[s].some((yes, x) => yes && round[x])) letter[s] = 'E';
  const visit = (x) => { if (!letter[x]) letter[x] = onward[x].map(visit).includes('L') ? 'W' : 'L'; return letter[x]; };
  for (let s = 0; s < n; s++) visit(s);
  return letter.join('');
}
`,
    },
    {
      name: 'Gives an L to every station that is not won',
      js: `
function whoWinsWhere(n, tracks) {
  const letter = Array(n).fill('?');
  for (let round = 0; round <= n; round++) for (let at = 0; at < n; at++) {
    const ahead = tracks.filter(([a]) => a === at).map(([, b]) => letter[b]);
    if (letter[at] === '?') letter[at] = ahead.includes('L') ? 'W' : ahead.every((x) => x === 'W') ? 'L' : '?';
  }
  return letter.map((x) => (x === '?' ? 'L' : x)).join('');
}
`,
    },
    {
      name: 'Follows the train and calls a station endless when it is met again',
      js: `
function whoWinsWhere(n, tracks) {
  const letter = Array(n).fill(''), inside = Array(n).fill(false);
  const visit = (x) => {
    if (letter[x]) return letter[x];
    if (inside[x]) return 'E';
    inside[x] = true;
    const ahead = tracks.filter(([a]) => a === x).map(([, b]) => visit(b));
    inside[x] = false;
    return (letter[x] = ahead.includes('L') ? 'W' : ahead.includes('E') ? 'E' : 'L');
  };
  for (let x = 0; x < n; x++) visit(x);
  return letter.join('');
}
`,
    },
    {
      name: 'Gives an L as soon as one track leads to a W',
      js: `
function whoWinsWhere(n, tracks) {
  const letter = Array(n).fill('?');
  for (let round = 0; round <= 2 * n; round++) {
    for (let at = 0; at < n; at++) {
      const ahead = tracks.filter(([a]) => a === at).map(([, b]) => letter[b]);
      if (ahead.includes('L')) letter[at] = 'W';
      else if (!ahead.length || ahead.includes('W')) letter[at] = 'L';
    }
  }
  return letter.join('').replaceAll('?', 'E');
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every circle for a draw', text: 'The rails run round through 0, 1 and 2. But whoever has the turn at 1 sends the train out of the circle to 3, and the other one is stuck. The letters at 0 and 2 follow from that. So wait until the end: only a station that has no letter by then is endless.', wrong: 'Calls every station endless from which the train can go round', shows: { n: 4, tracks: [[0, 1], [1, 2], [2, 0], [1, 3]] } },
    { title: 'Forgetting the third letter', text: 'In a game that has to end, “not won” is the same as “lost”. Here it is not. In a plain circle nobody can win, but nobody is ever stuck either.', wrong: 'Gives an L to every station that is not won', shows: { n: 2, tracks: [[0, 1], [1, 0]] } },
    { title: 'Following the train until a station comes again', text: 'A function that calls itself has to stop in a circle somehow. If it answers `E` for a station that it is still busy with, that is only a guess. The stations behind it build on the guess and keep it, even if that station turns out to be a win.', wrong: 'Follows the train and calls a station endless when it is met again', shows: { n: 3, tracks: [[0, 1], [1, 0], [0, 2]] } },
    { title: 'Writing an L because of one bad track', text: 'A track to a `W` is bad, but nobody has to take it. Here you go round at 0 on the track that leads back to the same station. An `L` needs all tracks to be bad.', wrong: 'Gives an L as soon as one track leads to a W', shows: { n: 3, tracks: [[0, 0], [0, 1], [1, 2]] } },
  ],
  questions: [
    { q: 'How can a station on a circle be lost?', a: 'If the circle gives you no other choice. In sample 1 the only track from 0 leads to 2. There the other one leaves the circle for the end of the rails, and the game is over before the train has gone round once.' },
    { q: 'What does a player do at an endless station?', a: 'Take a track to another station with an E. Leaving the circle for a W would give the win away. If the other one leaves it for a W, take the win.' },
    { q: 'Can I also find out how long a win takes?', a: 'Yes, the queue brings the stations in the right order. An end of the rails gets 0. A station that gets a W takes the number of the station that brought the news plus 1. A station that gets an L takes that of the last news, also plus 1, because the loser holds out as long as possible.' },
    { q: 'What has this to do with chess?', a: 'With few pieces left, a computer can list all positions. A position together with the side to move is a station, a move is a track, and a checkmate is an end of the rails. The search runs backwards from all checkmates. Positions without a letter are draws.' },
    { q: 'What changes if there are no circles?', a: 'Then the train has to stop some time and every station gets a W or an L. In that case you may also follow the train forwards and remember each result. The problem with the sledge on the mountain, linked below, is this simpler game.' },
  ],
  related: ['token-on-a-network-of-arrows', 'take-one-to-k-stones', 'best-move-in-noughts-and-crosses'],
}

// Why the stations without a letter are endless, shown at the tracks that leave them
function* why(n, onward, letter, draw) {
  const rest = upTo(n).filter((x) => letter[x] === '?')
  if (!rest.length) return
  const out = rest.flatMap((x) => onward[x].filter((to) => letter[to] === 'W').map((to) => [x, to]))
  const on = rest.flatMap((x) => onward[x].filter((to) => letter[to] === '?').map((to) => [x, to]))
  const text = rest.length > 1 ? `${few(rest)} have` : `${rest[0]} has`
  yield draw([], out.length
    ? `${text} no letter. There ${out.length > 1 ? 'are ways out' : 'is a way out'}, from ${spoken(once(out.map((q) => q.join(' to '))).slice(0, 2))}. But a W is waiting there for the other one, so nobody goes that way.`
    : `${text} no letter. No track leads from there to a W or an L.`, {}, { kept: rest }, { bad: out })
  yield draw([], `But each station without a letter has a track to one without a letter. So the one who has the turn can always go on, and never has to lose.`, {}, { kept: rest }, { pair: on })
}
