const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const NEVER = Infinity
const beside = (r, c) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]
const find = (beach, sign) => beach.flatMap((row, r) => [...row].flatMap((x, c) => (x === sign ? [[r, c]] : [])))
// The minute in which each field is reached from all fields with this sign
function minutes(beach, sign) {
  const time = beach.map((row) => [...row].map(() => NEVER)), queue = find(beach, sign)
  for (const [r, c] of queue) time[r][c] = 0
  for (const [r, c] of queue) for (const [i, k] of beside(r, c)) if (beach[i]?.[k] && beach[i][k] !== '#' && time[i][k] === NEVER) { time[i][k] = time[r][c] + 1; queue.push([i, k]) }
  return time
}
// A walk that begins after this wait: when each field is reached, and where the water was quicker
function walk(beach, water, wait) {
  const time = beach.map((row) => [...row].map(() => NEVER)), [[r0, c0]] = find(beach, 'Y'), wet = []
  if (water[r0][c0] <= wait) return { time, wet: [[r0, c0]], there: false }
  const queue = [[r0, c0]]
  time[r0][c0] = wait
  for (const [r, c] of queue) for (const [i, k] of beside(r, c)) {
    if (!beach[i]?.[k] || beach[i][k] === '#' || time[i][k] !== NEVER) continue
    const m = time[r][c] + 1
    if (water[i][k] > m || (beach[i][k] === 'D' && water[i][k] === m)) { time[i][k] = m; if (beach[i][k] === 'D') return { time, wet, there: true }; queue.push([i, k]) } else if (!wet.some((x) => x[0] === i && x[1] === k)) wet.push([i, k])
  }
  return { time, wet, there: false }
}
const beachOf = (cells) => cells.map((row) => row.join(''))
function rolledBeach(r, rows, cols, rocks, water) {
  const cells = range(0, rows).map(() => range(0, cols).map(() => (r.chance(rocks) ? '#' : r.chance(water) ? '~' : '.')))
  const you = r.int(0, rows * cols - 1), stairs = (you + r.int(1, rows * cols - 1)) % (rows * cols)
  cells[Math.floor(you / cols)][you % cols] = 'Y'
  cells[Math.floor(stairs / cols)][stairs % cols] = 'D'
  return beachOf(cells)
}
// One lane that winds through the rocks, as a list of its fields
function lane(n) {
  const list = []
  for (let r = 0; r < n; r += 2) { for (let c = 0; c < n; c++) list.push([r, r % 4 ? n - 1 - c : c]); if (r + 2 < n) list.push([r + 1, r % 4 ? 0 : n - 1]) }
  return list
}
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const quick = ({ sources = 'places', check = 'beside(r, c).some(([i, k]) => you[i]?.[k] === you[r][c] - 1 && water[i][k] - you[i][k] > wait) ? wait : wait - 1', never = '-1', always = 'beach.length * beach[0].length' }) => `
function longestWait(beach) {
  const beside = (r, c) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
  const find = (sign) => beach.flatMap((row, r) => [...row].flatMap((x, c) => (x === sign ? [[r, c]] : [])));
  const minutes = (places) => {
    const time = beach.map((row) => new Array(row.length).fill(Infinity)), queue = [...places];
    for (const [r, c] of queue) time[r][c] = 0;
    for (const [r, c] of queue) {
      for (const [i, k] of beside(r, c)) {
        if (!beach[i]?.[k] || beach[i][k] === '#' || time[i][k] !== Infinity) continue;
        time[i][k] = time[r][c] + 1;
        queue.push([i, k]);
      }
    }
    return time;
  };
  const places = find('~'), water = minutes(${sources}), you = minutes(find('Y')), [[r, c]] = find('D');
  if (you[r][c] === Infinity) return ${never};
  if (water[r][c] === Infinity) return ${always};
  const wait = water[r][c] - you[r][c];
  if (wait < 0) return -1;
  return ${check};
}
`

// The parts that two approaches share
const SPREAD = {
  python: `
NEVER = 10 ** 9

def minutes(beach, sign):
    """The minute in which each field is reached from the fields with this sign."""
    rows, cols = len(beach), len(beach[0])
    time = [[NEVER] * cols for _ in range(rows)]
    queue = [(r, c) for r in range(rows) for c in range(cols) if beach[r][c] == sign]
    for r, c in queue:
        time[r][c] = 0
    for r, c in queue:                               # the list grows while it is read
        for i, k in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if not (0 <= i < rows and 0 <= k < cols) or beach[i][k] == "#":
                continue
            if time[i][k] == NEVER:
                time[i][k] = time[r][c] + 1
                queue.append((i, k))
    return time
`,
  js: `
const NEVER = 1e9;
const beside = (r, c) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
const inside = (beach, r, c) => r >= 0 && c >= 0 && r < beach.length && c < beach[0].length;

// The minute in which each field is reached from the fields with this sign
function minutes(beach, sign) {
  const time = beach.map((row) => new Array(row.length).fill(NEVER)), queue = [];
  beach.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === sign) { time[r][c] = 0; queue.push([r, c]); }
  }));
  for (const [r, c] of queue) {                      // the list grows while it is read
    for (const [i, k] of beside(r, c)) {
      if (!inside(beach, i, k) || time[i][k] < NEVER || beach[i][k] === '#') continue;
      time[i][k] = time[r][c] + 1;
      queue.push([i, k]);
    }
  }
  return time;
}
`,
  java: `
  static final int NEVER = 1_000_000_000;
  static final int[] DOWN = {1, -1, 0, 0}, RIGHT = {0, 0, 1, -1};

  static boolean free(String[] beach, int r, int c) {
    return r >= 0 && c >= 0 && r < beach.length && c < beach[0].length()
        && beach[r].charAt(c) != '#';
  }

  // The minute in which each field is reached from the fields with this sign
  static int[][] minutes(String[] beach, char sign) {
    int rows = beach.length, cols = beach[0].length();
    int[][] time = new int[rows][cols];
    ArrayDeque<int[]> queue = new ArrayDeque<>();
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        time[r][c] = beach[r].charAt(c) == sign ? 0 : NEVER;
        if (time[r][c] == 0) queue.add(new int[] {r, c});
      }
    }
    while (!queue.isEmpty()) {
      int[] at = queue.poll();
      for (int d = 0; d < 4; d++) {
        int i = at[0] + DOWN[d], k = at[1] + RIGHT[d];
        if (!free(beach, i, k) || time[i][k] < NEVER) continue;
        time[i][k] = time[at[0]][at[1]] + 1;
        queue.add(new int[] {i, k});
      }
    }
    return time;
  }
`,
  cpp: `
const int NEVER = 1000000000;
const int DOWN[] = {1, -1, 0, 0}, RIGHT[] = {0, 0, 1, -1};
typedef vector<vector<int>> Table;

bool isFree(const vector<string>& beach, int r, int c) {
  int rows = beach.size(), cols = beach[0].size();
  return r >= 0 && c >= 0 && r < rows && c < cols && beach[r][c] != '#';
}

// The minute in which each field is reached from the fields with this sign
Table minutes(const vector<string>& beach, char sign) {
  int rows = beach.size(), cols = beach[0].size();
  Table time(rows, vector<int>(cols, NEVER));
  queue<pair<int, int>> queue;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (beach[r][c] == sign) time[r][c] = 0, queue.emplace(r, c);
    }
  }
  while (!queue.empty()) {
    auto [r, c] = queue.front();
    queue.pop();
    for (int d = 0; d < 4; d++) {
      int i = r + DOWN[d], k = c + RIGHT[d];
      if (!isFree(beach, i, k) || time[i][k] < NEVER) continue;
      time[i][k] = time[r][c] + 1;
      queue.emplace(i, k);
    }
  }
  return time;
}
`,
}
const WALK = {
  python: `
def in_time(beach, water, wait):
    """Whether the stairs are reached by somebody who sets out after this wait."""
    rows, cols = len(beach), len(beach[0])
    time = [[NEVER] * cols for _ in range(rows)]
    r, c = next((r, row.index("Y")) for r, row in enumerate(beach) if "Y" in row)
    if water[r][c] <= wait:
        return False
    time[r][c], queue = wait, [(r, c)]
    for r, c in queue:
        m = time[r][c] + 1
        for i, k in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if not (0 <= i < rows and 0 <= k < cols) or beach[i][k] == "#":
                continue
            if beach[i][k] == "D" and water[i][k] >= m:
                return True
            if time[i][k] == NEVER and water[i][k] > m:
                time[i][k] = m
                queue.append((i, k))
    return False
`,
  js: `
// Whether the stairs are reached by somebody who sets out after this wait
function inTime(beach, water, wait) {
  const time = beach.map((row) => new Array(row.length).fill(NEVER));
  const r0 = beach.findIndex((row) => row.includes('Y')), c0 = beach[r0].indexOf('Y');
  if (water[r0][c0] <= wait) return false;
  time[r0][c0] = wait;
  const queue = [[r0, c0]];
  for (const [r, c] of queue) {
    const m = time[r][c] + 1;
    for (const [i, k] of beside(r, c)) {
      if (!inside(beach, i, k) || time[i][k] < NEVER || beach[i][k] === '#') continue;
      if (beach[i][k] === 'D' && water[i][k] >= m) return true;
      if (water[i][k] <= m) continue;
      time[i][k] = m;
      queue.push([i, k]);
    }
  }
  return false;
}
`,
  java: `
  // Whether the stairs are reached by somebody who sets out after this wait
  static boolean inTime(String[] beach, int[][] water, int wait) {
    int[][] time = new int[beach.length][beach[0].length()];
    ArrayDeque<int[]> queue = new ArrayDeque<>();
    for (int r = 0; r < time.length; r++) {
      Arrays.fill(time[r], NEVER);
      int c = beach[r].indexOf('Y');
      if (c < 0) continue;
      if (water[r][c] <= wait) return false;
      time[r][c] = wait;
      queue.add(new int[] {r, c});
    }
    while (!queue.isEmpty()) {
      int[] at = queue.poll();
      int m = time[at[0]][at[1]] + 1;
      for (int d = 0; d < 4; d++) {
        int i = at[0] + DOWN[d], k = at[1] + RIGHT[d];
        if (!free(beach, i, k) || time[i][k] < NEVER) continue;
        if (beach[i].charAt(k) == 'D' && water[i][k] >= m) return true;
        if (water[i][k] <= m) continue;
        time[i][k] = m;
        queue.add(new int[] {i, k});
      }
    }
    return false;
  }
`,
  cpp: `
// Whether the stairs are reached by somebody who sets out after this wait
bool inTime(const vector<string>& beach, const Table& water, int wait) {
  Table time(beach.size(), vector<int>(beach[0].size(), NEVER));
  queue<pair<int, int>> queue;
  for (int r = 0; r < (int)beach.size(); r++) {
    size_t c = beach[r].find('Y');
    if (c == string::npos) continue;
    if (water[r][c] <= wait) return false;
    time[r][c] = wait;
    queue.emplace(r, c);
  }
  while (!queue.empty()) {
    auto [r, c] = queue.front();
    queue.pop();
    int m = time[r][c] + 1;
    for (int d = 0; d < 4; d++) {
      int i = r + DOWN[d], k = c + RIGHT[d];
      if (!isFree(beach, i, k) || time[i][k] < NEVER) continue;
      if (beach[i][k] == 'D' && water[i][k] >= m) return true;
      if (water[i][k] <= m) continue;
      time[i][k] = m;
      queue.emplace(i, k);
    }
  }
  return false;
}
`,
}
// How the pictures show a table of minutes
const face = (beach, time, upTo = NEVER) => beach.map((row, r) => [...row].map((x, c) => (x === '#' ? '#' : time[r][c] <= upTo && time[r][c] !== NEVER ? time[r][c] : x === 'D' ? 'D' : '')))
const names = (beach) => ({ top: range(0, beach[0].length), left: range(0, beach.length) })
const placesWhere = (beach, ok) => beach.flatMap((row, r) => [...row].flatMap((_, c) => (ok(r, c) ? [[r, c]] : [])))
// What one try shows, for the two approaches that try
function tried(beach, water, wait) {
  const { time, wet, there } = walk(beach, water, wait), [[r, c]] = find(beach, 'D')
  const say = there
    ? `Wait ${wait}: you are at the stairs in minute ${time[r][c]}${water[r][c] === NEVER ? '' : `, the water in minute ${water[r][c]}`}. That works`
    : wet.length ? `Wait ${wait}: the water is quicker at ${wet.length === 1 ? 'one field' : `${wet.length} fields`}, and nothing leads around ${wet.length === 1 ? 'it' : 'them'}. That fails` : `Wait ${wait}: rocks close every way to the stairs. That fails`
  return { there, say, you: { rows: face(beach, time), ...names(beach), tone: { good: there ? [[r, c]] : [], bad: wet, kept: placesWhere(beach, (i, k) => time[i][k] !== NEVER && !(there && i === r && k === c)) } } }
}
const TRY_VIEWS = { water: { type: 'grid', label: 'minute in which the water comes', look: 'map' }, you: { type: 'grid', label: 'minute in which you are there', look: 'map' } }

export default {
  rank: 24004,
  title: 'Longest wait before the water',
  also: ['escape the spreading fire', 'flood escape on a grid', 'maximum waiting time before leaving', 'two breadth-first searches'],
  level: 'hard',
  sections: ['binary-search', 'graph-search'],
  parts: { matrices: 'paths-and-distances', 'binary-search': 'on-the-answer', 'graph-search': 'fewest-steps' },
  tags: ['breadth-first search', 'binary search', 'matrix', 'queue'],
  topics: [],
  about: 'The tide comes in while you look for shells. How many more minutes can you stay and still reach the stairs of the dike?',

  task: [
    'You look for shells on a beach while the tide comes in. `beach` shows it in rows of fields: `.` is sand, `#` is rock, `~` is water, `Y` is you and `D` are the stairs up the dike.',
    'In each minute the water spreads from every flooded field to the fields directly above, below, left and right of it, and you can walk one field in the same way. Neither of you gets over rock. A field that the water reaches in the same minute as you, or earlier, is lost for you. Only at the stairs the same minute is enough, because they lead up at once.',
    'Return how many whole minutes you can stay where you are before you set out. Return -1 if even setting out at once is too late or there is no way. If the water never gets in your way, return the number of fields of the beach.',
  ],
  call: {
    name: 'longestWait',
    takes: { beach: { type: 'string[]', label: 'Rows of the beach', least: 1, upTo: 250, most: 6 } },
    gives: 'int',
    valid({ beach }) {
      const text = beach.join('')
      if (beach.some((row) => row.length !== beach[0].length)) return 'Beach: all rows need the same number of fields.'
      if (beach[0].length > 250) return 'Beach: at most 250 fields in a row.'
      if (/[^.#~YD]/.test(text)) return 'Beach: use . for sand, # for rock, ~ for water, Y for you and D for the stairs.'
      if (text.split('Y').length !== 2 || text.split('D').length !== 2) return 'Beach: exactly one Y and one D have to be there.'
    },
  },
  examples: [
    { in: { beach: ['~#Y...', '~.###.', '#.#.D.', '..#.#.', '......'] }, out: 3, why: 'The water needs 9 minutes to the stairs, you need 6. If you set out after 3 minutes, both arrive in minute 9. You come from the right and the water from the left, so it never meets you before.' },
    { in: { beach: ['~.Y..D'] }, out: 1, why: 'The water needs 5 minutes to the stairs and you need 3. But after a wait of 2 minutes it is at your feet, and it follows you in step all the way. So one minute is the most.' },
    { in: { beach: ['~#Y.D'] }, out: 5, why: 'The rock holds the water back for ever. The beach has 5 fields, so that is the answer.' },
  ],
  limits: [
    { is: '1 to 250 rows', so: 'With 250 columns there are 62,500 fields. One walk of the water over all of them is quick, one for each possible wait is not.' },
    { is: '1 to 250 fields in a row', met: ({ beach }) => beach[0].length === 250, so: 'Along a lane that winds through rocks a way can have more than 31,000 fields, and the wait can be just as long.' },
    { is: 'Any number of fields with water, also none', met: ({ beach }) => !beach.join('').includes('~'), so: 'All of them spread at the same time. Without water you can always stay as long as you like.' },
  ],
  hints: [
    'The water does not care what you do. So its minute for every field can be worked out before anything else.',
    'If a wait of 7 minutes is all right, what about 6? So you need not try all waits one after the other.',
    'Compare the two arrivals at the stairs only: water minus you. Why can the water not have caught you before, if this is larger than 0 after the wait? And what is different when it is exactly 0?',
  ],
  asks: {
    views: { beach: { type: 'grid', label: 'beach', look: 'map' } },
    *steps({ beach }) {
      const water = minutes(beach, '~'), way = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 5], [2, 5], [2, 4]], flooded = (m) => placesWhere(beach, (r, c) => water[r][c] <= m)
      const draw = (say, m, at) => ({ say, beach: { rows: beach.map((row, r) => [...row].map((x, c) => (at && r === way[at][0] && c === way[at][1] ? 'Y' : x === 'Y' && at ? '.' : water[r][c] <= m ? '~' : x))), ...names(beach), tone: { pair: flooded(m).filter(([r, c]) => !(at && r === way[at][0] && c === way[at][1])), now: [way[at ?? 0]], kept: at ? way.slice(0, at) : [] } } })
      yield draw('You stand in the first row. The stairs are in the middle of the beach, and water comes in from the left.', 0)
      yield draw('You stay for 3 minutes. Meanwhile the water finds its way around the rocks.', 3)
      yield draw('Now you set out, to the right and around the corner. After 3 more minutes this is the picture.', 6, 3)
      yield draw('In minute 8 you stand beside the stairs, and so does the water on the other side.', 8, 5)
      yield draw('In minute 9 both are there. The stairs lead up at once, so that is just in time.', 9, 6)
    },
  },
  hidden: [
    { name: 'The stairs beside you', in: { beach: ['YD'] }, breaks: 'Looking for water that is not there. Nothing ever gets in the way, so the answer is the number of fields, 2.', catches: ['Takes never for too late'] },
    { name: 'Rocks in the way', in: { beach: ['Y.#D', '..#.'] }, breaks: 'Returning the number of fields because no water comes. There is no way to the stairs at all.', catches: ['Forgets that there may be no way'] },
    { name: 'Too late already', in: { beach: ['Y', '.', '.', 'D', '~'] }, breaks: 'Returning the difference as it is. The water needs 1 minute and you need 3, but the answer is -1 and not -2.' },
    { name: 'At the very last moment', in: { beach: ['Y.D.~'] }, breaks: 'Treating the stairs like sand. Both arrive in minute 2, and you come from the other side.', catches: ['Wants to be at the stairs earlier'] },
    { name: 'The water joins your way', in: { beach: ['D#~', '...', 'Y#~'] }, breaks: 'Looking only at the stairs and at the place where you wait. Both are dry long enough, the field between them is not.', catches: ['Looks only at the stairs', 'Looks at the stairs and at your feet'] },
    { name: 'Two ways of the same length', in: { beach: ['..Y..', '.###.', '..D..', '####.', '.....', '~####'] }, breaks: 'Following one shortest way and giving up when it fails. The one on the right is flooded, the one on the left is free.', catches: ['Follows a single shortest way'] },
    { name: 'Water around a rock', in: { beach: ['..#.', '..D.', '...Y', '~...'] }, breaks: 'Asking only one neighbour of the stairs. From below the water follows you in step, from the right you are first.', catches: ['Follows a single shortest way'] },
    { name: 'Rocks and water', in: { beach: ['Y.#..', '..#.D', '~.#..'] }, breaks: 'Asking for the water first. It never comes to the stairs, but neither do you.', catches: ['Forgets that there may be no way'] },
    { name: 'Together before the stairs', in: { beach: ['~####', '##D##', 'Y...~'] }, breaks: 'Saying 0 because you and the water need the same time. You meet one field before the stairs, and there that is too late.', catches: ['Starts from one field with water', 'Looks only at the stairs', 'Looks at the stairs and at your feet'] },
    { name: 'Thirty rows, a reef between', size: 30, make: (r, n) => { const m = n >> 1, cells = range(0, n).map((i) => range(0, n).map(() => (i === m || r.chance(0.15) ? '#' : r.chance(0.003) ? '~' : '.'))); cells[r.int(0, m - 1)][r.int(0, n - 1)] = 'Y'; cells[r.int(m + 1, n - 1)][r.int(0, n - 1)] = 'D'; return { beach: beachOf(cells) } }, breaks: 'Taking stairs that nobody can reach for stairs that the water cannot reach. A reef without a gap divides the beach.', catches: ['Forgets that there may be no way'] },
    { name: 'Three very long rows', size: 250, make: (r, n) => ({ beach: [`Y${'.'.repeat(n - 2)}D`, range(0, n).map((k) => (k === n >> 2 ? '.' : '#')).join(''), `${'.'.repeat(n - 1)}~`] }), breaks: 'Mixing up rows and columns. Besides, the water comes through a gap onto your way, far from you and from the stairs.', catches: ['Looks only at the stairs', 'Looks at the stairs and at your feet'] },
    { name: 'Largest size, by chance', size: 250, make: 'random', breaks: 'Starting a search of its own for each field with water. All of them belong into one queue from the start.', catches: ['Starts from one field with water'] },
    { name: 'An open beach', size: 160, make: (r, n) => ({ beach: beachOf(range(0, n).map((i) => range(0, n).map((k) => (i === n >> 1 && k === 0 ? 'Y' : i === n - 1 && k === n >> 1 ? 'D' : i === 0 && k === n - 1 ? '~' : '.')))) }), breaks: 'Asking only one of the neighbours of the stairs. On open sand thousands of shortest ways end there, from two sides.', catches: ['Follows a single shortest way'] },
    { name: 'Largest size, water behind rocks', size: 250, make: 'worst', want: ({ beach }) => beach.length * beach[0].length, breaks: 'Trying one wait after the other. All of them work, so a beach with 62,500 fields takes as many searches.', catches: ['try-every-wait', 'Takes never for too late'] },
    { name: 'Largest size, one winding lane', size: 250, make: (r, n) => { const list = lane(n), at = {}; at[list[0]] = '~'; at[list[list.length >> 1]] = 'Y'; at[list.at(-1)] = 'D'; const open = new Set(list.map(String)); return { beach: beachOf(range(0, n).map((i) => range(0, n).map((k) => at[[i, k]] ?? (open.has(`${i},${k}`) ? '.' : '#')))) } }, want: ({ beach }) => (lane(beach.length).length >> 1) - 1, breaks: 'Going up minute by minute. The wait is as long as half of the lane, more than 15,000 minutes.', catches: ['try-every-wait', 'Looks only at the stairs'] },
  ],
  random(r, n) {
    if (n) return { beach: rolledBeach(r, n, n, 0.2, 0.0002) }
    const rows = r.int(1, 5), cols = r.int(rows === 1 ? 2 : 1, 6)
    return { beach: rolledBeach(r, rows, cols, 0.22, 0.08) }
  },
  worst: (n) => ({ beach: range(0, n).map((r) => (r === 0 ? `Y${'.'.repeat(n - 1)}` : r === n - 1 ? `~#${'.'.repeat(Math.max(0, n - 3))}D` : r === n - 2 ? `#${'.'.repeat(n - 1)}` : '.'.repeat(n))) }),

  approaches: [
    {
      id: 'try-every-wait',
      name: 'Try one wait after the other',
      time: 'O((r · c)²)', space: 'O(r · c)', growth: false,
      cost: 'Each wait needs a walk over the beach of up to r · c fields, and there can be r · c waits before one fails. For 30 by 30 fields these are 900 walks, for 250 by 250 already 62,500.',
      idea: [
        'First let the water spread over the beach and write down in which minute it comes to each field. It does the same whatever you do.',
        'Then try: set out after 0 minutes, after 1, after 2 and so on. Each time walk in all directions at once and never step on a field that the water reaches by then. The first wait that fails ends it.',
      ],
      right: 'Whoever can set out after 7 minutes can also leave after 6 and take the same way, one minute earlier in every field. So after the first wait that fails no later one can work. And no way has more steps than there are fields, so after that many minutes nothing changes any more.',
      use: 'For small beaches, and to check the quicker ways.',
      views: TRY_VIEWS,
      *steps({ beach }) {
        const water = minutes(beach, '~'), cells = beach.length * beach[0].length, sea = (now = []) => ({ rows: face(beach, water), ...names(beach), tone: { pair: find(beach, '~'), now } })
        yield { at: 'water', say: 'Let the water spread first. Each field gets the minute in which it comes. Empty fields stay dry for ever.', vars: {}, water: sea(), you: { rows: face(beach, minutes(beach, '?')), ...names(beach) } }
        for (let wait = 0; wait <= cells; wait++) {
          const { there, say, you } = tried(beach, water, wait)
          if (there && wait > 8 && wait < cells) continue
          yield { at: there ? 'try' : ['try', 'stop'], say: there ? `${say}.` : wait ? `${say}, so ${wait - 1} is the longest wait.` : `${say} already without waiting.`, vars: { wait }, water: sea(there ? [] : find(beach, 'D')), you }
          if (!there) return wait - 1
        }
        yield { at: 'always', say: `Even a wait of ${cells} minutes works, one for each field. The water never gets in the way.`, vars: {}, water: sea(), you: tried(beach, water, cells).you }
        return cells
      },
      code: {
        python: `
def longest_wait(beach):
    water = minutes(beach, "~")                      #@ water
    cells = len(beach) * len(beach[0])
    for wait in range(cells + 1):
        if not in_time(beach, water, wait):          #@ try
            return wait - 1                          #@ stop
    return cells                                     #@ always

${SPREAD.python}${WALK.python}`,
        js: `
function longestWait(beach) {
  const water = minutes(beach, '~');                 //@ water
  const cells = beach.length * beach[0].length;
  for (let wait = 0; wait <= cells; wait++) {
    if (!inTime(beach, water, wait)) return wait - 1;              //@ try stop
  }
  return cells;                                      //@ always
}
${SPREAD.js}${WALK.js}`,
        java: `
import java.util.*;

class Solution {
  static int longestWait(String[] beach) {
    int[][] water = minutes(beach, '~');             //@ water
    int cells = beach.length * beach[0].length();
    for (int wait = 0; wait <= cells; wait++) {
      if (!inTime(beach, water, wait)) return wait - 1;            //@ try stop
    }
    return cells;                                    //@ always
  }
${SPREAD.java}${WALK.java}}
`,
        cpp: `
#include <queue>
#include <string>
#include <vector>
using namespace std;
${SPREAD.cpp}${WALK.cpp}
int longestWait(const vector<string>& beach) {
  Table water = minutes(beach, '~');                 //@ water
  int cells = beach.size() * beach[0].size();
  for (int wait = 0; wait <= cells; wait++) {
    if (!inTime(beach, water, wait)) return wait - 1;              //@ try stop
  }
  return cells;                                      //@ always
}
`,
      },
    },
    {
      id: 'halve-the-wait',
      name: 'Halve the range of waits',
      time: 'O(r · c · log(r · c))', space: 'O(r · c)', growth: false,
      cost: 'The range has r · c waits and is halved each time. For 62,500 fields that takes 16 walks over the beach instead of up to 62,500.',
      idea: [
        'If a wait works, every shorter one does too, and if it fails, every longer one fails. So somewhere the answers change from “works” to “fails”, just once.',
        'Keep a wait that surely works and one that surely fails, and try the one in the middle. At the start these are -1, which stands for no way at all, and one more than the number of fields.',
      ],
      right: 'The lower bound always works or is -1, the upper one always fails or lies beyond the number of fields, where nothing new can happen. When they stand side by side, the lower one is the longest wait.',
      use: 'When you can check an answer but see no formula for it. It stays right if the rules get more complicated, for example if you walk two fields a minute.',
      views: TRY_VIEWS,
      *steps({ beach }) {
        const water = minutes(beach, '~'), cells = beach.length * beach[0].length, sea = { rows: face(beach, water), ...names(beach), tone: { pair: find(beach, '~') } }
        let low = -1, high = cells + 1, last = null
        yield { at: 'water', say: 'The water spreads first. Each field gets the minute in which it comes.', vars: {}, water: sea, you: { rows: face(beach, minutes(beach, '?')), ...names(beach) } }
        yield { at: 'range', say: `The answer is at least -1 and below ${high}, because the beach has ${some(cells, 'field')}.`, vars: { low, high }, water: sea, you: { rows: face(beach, minutes(beach, '?')), ...names(beach) } }
        while (high - low > 1) {
          const wait = (low + high) >> 1, { there, say, you } = tried(beach, water, wait)
          if (there) { low = wait; last = you } else high = wait
          yield { at: ['middle', there ? 'longer' : 'shorter'], say: `${say}, so try ${there ? 'longer' : 'shorter'} ones.`, vars: { wait, low, high }, water: sea, you }
        }
        yield { at: 'end', say: low < 0 ? 'Not even a wait of 0 works. The answer is -1.' : low === cells ? `Even ${cells} minutes work. The water never gets in the way.` : `A wait of ${low} works and ${high} does not. The answer is ${low}.`, vars: { low, high }, water: sea, you: last ?? tried(beach, water, 0).you }
        return low
      },
      code: {
        python: `
def longest_wait(beach):
    water = minutes(beach, "~")                      #@ water
    low, high = -1, len(beach) * len(beach[0]) + 1   #@ range
    while high - low > 1:
        wait = (low + high) // 2                     #@ middle
        if in_time(beach, water, wait):              #@ middle
            low = wait                               #@ longer
        else:
            high = wait                              #@ shorter
    return low                                       #@ end

${SPREAD.python}${WALK.python}`,
        js: `
function longestWait(beach) {
  const water = minutes(beach, '~');                 //@ water
  let low = -1, high = beach.length * beach[0].length + 1;         //@ range
  while (high - low > 1) {
    const wait = (low + high) >> 1;                  //@ middle
    if (inTime(beach, water, wait)) low = wait;      //@ middle longer
    else high = wait;                                //@ shorter
  }
  return low;                                        //@ end
}
${SPREAD.js}${WALK.js}`,
        java: `
import java.util.*;

class Solution {
  static int longestWait(String[] beach) {
    int[][] water = minutes(beach, '~');             //@ water
    int low = -1, high = beach.length * beach[0].length() + 1;     //@ range
    while (high - low > 1) {
      int wait = (low + high) / 2;                   //@ middle
      if (inTime(beach, water, wait)) low = wait;    //@ middle longer
      else high = wait;                              //@ shorter
    }
    return low;                                      //@ end
  }
${SPREAD.java}${WALK.java}}
`,
        cpp: `
#include <queue>
#include <string>
#include <vector>
using namespace std;
${SPREAD.cpp}${WALK.cpp}
int longestWait(const vector<string>& beach) {
  Table water = minutes(beach, '~');                 //@ water
  int low = -1, high = beach.size() * beach[0].size() + 1;         //@ range
  while (high - low > 1) {
    int wait = (low + high) / 2;                     //@ middle
    if (inTime(beach, water, wait)) low = wait;      //@ middle longer
    else high = wait;                                //@ shorter
  }
  return low;                                        //@ end
}
`,
      },
    },
    {
      id: 'read-it-off-at-the-stairs',
      name: 'Read it off at the stairs',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'The water walks over the beach once, and you walk once without a thought of the water. After that only the stairs and the four fields around them are looked at.',
      idea: [
        'Work out two tables: the minute in which the water comes to each field, and the number of steps that you need to it.',
        'Look at the stairs. The water comes in minute w, and you need y steps. So you cannot wait longer than w − y. And with a shorter wait the water cannot cut you off on the way: from any field you share with it, it would need no more steps to the stairs than you, and it would be there before you.',
        'With a wait of exactly w − y you arrive together. That is allowed if you come from a side where you were strictly first. So ask the fields beside the stairs: is there one that lies on a shortest way, and where the water comes later than you even after this wait? If not, take one minute off.',
      ],
      right: 'The gap between water and you never grows along a shortest way, because the water could follow you from any field. So the gap at the last field before the stairs is the smallest of the whole way up to there. If that one is larger than the wait, all are. If it is equal, the water catches you there.',
      use: 'For races of this kind, when both sides move at the same speed. Two searches from two sides, compared at one place, often replace a guess.',
      views: { water: { type: 'grid', label: 'minute in which the water comes', look: 'map' }, you: { type: 'grid', label: 'steps that you need', look: 'map' } },
      *steps({ beach }) {
        const water = minutes(beach, '~'), you = minutes(beach, 'Y'), [[r, c]] = find(beach, 'D'), cells = beach.length * beach[0].length
        const far = (time) => Math.max(0, ...time.flat().filter((x) => x !== NEVER)), reached = (time, a, b) => placesWhere(beach, (i, k) => time[i][k] > a && time[i][k] <= b)
        const sea = (upTo = NEVER, tone = {}) => ({ rows: face(beach, water, upTo), ...names(beach), tone }), land = (upTo = NEVER, tone = {}) => ({ rows: face(beach, you, upTo), ...names(beach), tone })
        for (const [time, at, who] of [[water, 'water', 'The water'], [you, 'you', 'You']]) {
          const end = far(time), cuts = end > 5 ? [0, Math.ceil(end / 3), Math.ceil((2 * end) / 3), end] : end ? [0, end] : [0]
          for (const [i, m] of cuts.entries()) {
            const tone = i ? { now: reached(time, cuts[i - 1], m) } : { pair: reached(time, -1, 0) }
            const say = i ? `${who}${at === 'water' ? ' comes' : ' come'} to the next fields, up to ${at === 'water' ? `minute ${m}` : some(m, 'step')}.` : at === 'water' ? (reached(time, -1, 0).length ? 'First the water, from all its fields at the same time.' : 'First the water. There is none.') : 'Now you, as if there were no water. Every field gets the number of steps to it.'
            yield { at, say, vars: {}, water: at === 'water' ? sea(m, tone) : sea(), you: at === 'water' ? land(-1) : land(m, tone) }
          }
        }
        const here = { now: [[r, c]] }
        if (you[r][c] === NEVER) { yield { at: ['stairs', 'none'], say: 'You cannot get to the stairs at all. The answer is -1.', vars: {}, water: sea(), you: land(NEVER, { bad: [[r, c]] }) }; return -1 }
        if (water[r][c] === NEVER) { yield { at: ['stairs', 'always'], say: `The water never comes to the stairs, so it is not on your way either. The answer is the number of fields, ${cells}.`, vars: {}, water: sea(NEVER, here), you: land(NEVER, { good: [[r, c]] }) }; return cells }
        const wait = water[r][c] - you[r][c]
        yield { at: ['stairs', 'gap'], say: `At the stairs: the water comes in minute ${water[r][c]}, and you need ${some(you[r][c], 'step')}. The difference is ${wait}.`, vars: { wait }, water: sea(NEVER, here), you: land(NEVER, here) }
        if (wait < 0) { yield { at: 'late', say: 'The water is quicker even if you set out at once. The answer is -1.', vars: { wait }, water: sea(NEVER, { bad: [[r, c]] }), you: land(NEVER, { bad: [[r, c]] }) }; return -1 }
        const last = beside(r, c).filter(([i, k]) => you[i]?.[k] === you[r][c] - 1), good = last.find(([i, k]) => water[i][k] - you[i][k] > wait), [i, k] = good ?? last[0]
        yield { at: 'side', say: `You come from row ${i}, column ${k}. After ${some(wait, 'minute')} of waiting you are there in minute ${wait + you[i][k]}, the water in minute ${water[i][k]}.`, vars: { wait }, water: sea(NEVER, { ...here, [good ? 'good' : 'bad']: [[i, k]] }), you: land(NEVER, { ...here, [good ? 'good' : 'bad']: [[i, k]] }) }
        if (good) { yield { at: 'same', say: `So you are first up to the last field, and at the stairs the same minute is enough. The answer is ${wait}.`, vars: { wait }, water: sea(NEVER, { good: [[r, c]] }), you: land(NEVER, { good: [[r, c]] }) }; return wait }
        yield { at: 'less', say: `The water catches you there${last.length > 1 ? ', and from the other side as well' : ''}. So set out one minute earlier: ${wait - 1}.`, vars: { wait }, water: sea(NEVER, { bad: last }), you: land(NEVER, { bad: last }) }
        return wait - 1
      },
      code: {
        python: `
def longest_wait(beach):
    water = minutes(beach, "~")                      #@ water
    you = minutes(beach, "Y")                        #@ you
    rows, cols = len(beach), len(beach[0])
    r, c = next((r, row.index("D")) for r, row in enumerate(beach) if "D" in row)  #@ stairs
    if you[r][c] == NEVER:                           #@ stairs
        return -1                                    #@ none
    if water[r][c] == NEVER:                         #@ gap always
        return rows * cols                           #@ always
    wait = water[r][c] - you[r][c]                   #@ gap
    if wait < 0:
        return -1                                    #@ late
    for i, k in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):  #@ side
        if 0 <= i < rows and 0 <= k < cols and you[i][k] == you[r][c] - 1:         #@ side
            if water[i][k] - you[i][k] > wait:       #@ side
                return wait                          #@ same
    return wait - 1                                  #@ less

${SPREAD.python}`,
        js: `
function longestWait(beach) {
  const water = minutes(beach, '~');                 //@ water
  const you = minutes(beach, 'Y');                   //@ you
  const r = beach.findIndex((row) => row.includes('D')), c = beach[r].indexOf('D');        //@ stairs
  if (you[r][c] === NEVER) return -1;                //@ stairs none
  if (water[r][c] === NEVER) return beach.length * beach[0].length;        //@ gap always
  const wait = water[r][c] - you[r][c];              //@ gap
  if (wait < 0) return -1;                           //@ late
  for (const [i, k] of beside(r, c)) {               //@ side
    if (!inside(beach, i, k) || you[i][k] !== you[r][c] - 1) continue;     //@ side
    if (water[i][k] - you[i][k] > wait) return wait; //@ side same
  }
  return wait - 1;                                   //@ less
}
${SPREAD.js}`,
        java: `
import java.util.*;

class Solution {
  static int longestWait(String[] beach) {
    int[][] water = minutes(beach, '~');             //@ water
    int[][] you = minutes(beach, 'Y');               //@ you
    int r = 0;                                       //@ stairs
    while (!beach[r].contains("D")) r++;             //@ stairs
    int c = beach[r].indexOf('D');                   //@ stairs
    if (you[r][c] == NEVER) return -1;               //@ stairs none
    if (water[r][c] == NEVER) return beach.length * beach[0].length();     //@ gap always
    int wait = water[r][c] - you[r][c];              //@ gap
    if (wait < 0) return -1;                         //@ late
    for (int d = 0; d < 4; d++) {                    //@ side
      int i = r + DOWN[d], k = c + RIGHT[d];         //@ side
      if (!free(beach, i, k) || you[i][k] != you[r][c] - 1) continue;      //@ side
      if (water[i][k] - you[i][k] > wait) return wait;             //@ side same
    }
    return wait - 1;                                 //@ less
  }
${SPREAD.java}}
`,
        cpp: `
#include <queue>
#include <string>
#include <vector>
using namespace std;
${SPREAD.cpp}
int longestWait(const vector<string>& beach) {
  Table water = minutes(beach, '~');                 //@ water
  Table you = minutes(beach, 'Y');                   //@ you
  int r = 0;                                         //@ stairs
  while (beach[r].find('D') == string::npos) r++;    //@ stairs
  int c = beach[r].find('D');                        //@ stairs
  if (you[r][c] == NEVER) return -1;                 //@ stairs none
  if (water[r][c] == NEVER) return beach.size() * beach[0].size();         //@ gap always
  int wait = water[r][c] - you[r][c];                //@ gap
  if (wait < 0) return -1;                           //@ late
  for (int d = 0; d < 4; d++) {                      //@ side
    int i = r + DOWN[d], k = c + RIGHT[d];           //@ side
    if (!isFree(beach, i, k) || you[i][k] != you[r][c] - 1) continue;      //@ side
    if (water[i][k] - you[i][k] > wait) return wait; //@ side same
  }
  return wait - 1;                                   //@ less
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Wants to be at the stairs earlier', js: quick({ check: 'wait - 1' }) },
    { name: 'Looks only at the stairs', js: quick({ check: 'wait' }) },
    { name: 'Looks at the stairs and at your feet', js: quick({ check: "Math.min(wait, ...find('Y').map(([i, k]) => water[i][k] - 1))" }) },
    { name: 'Starts from one field with water', js: quick({ sources: 'places.slice(0, 1)' }) },
    { name: 'Takes never for too late', js: quick({ always: '-1' }) },
    { name: 'Follows a single shortest way', js: quick({ check: 'beside(r, c).filter(([i, k]) => you[i]?.[k] === you[r][c] - 1).slice(0, 1).some(([i, k]) => water[i][k] - you[i][k] > wait) ? wait : wait - 1' }) },
    { name: 'Forgets that there may be no way', js: quick({ never: 'beach.length * beach[0].length' }) },
  ],
  mistakes: [
    { title: 'The same minute at the stairs', text: 'On sand the same minute is too late, at the stairs it is not. If you take one minute off in any case, you lose it whenever you and the water come from different sides.', wrong: 'Wants to be at the stairs earlier', shows: { beach: ['Y.D..~'] } },
    { title: 'Forgetting the way', text: 'The difference at the stairs is only an upper bound. If the water comes from behind, it follows you in step, and then it has been at every field of your way in the same minute as you.', wrong: 'Looks only at the stairs', shows: { beach: ['~.', '.Y', '#D'] } },
    { title: 'Checking only where you begin', text: 'It is not enough that the stairs and your own place stay dry long enough. The water can come onto your way anywhere in between, and then it is ahead of you from there on.', wrong: 'Looks at the stairs and at your feet', shows: { beach: ['~#D#', '...Y'] } },
    { title: 'Asking a single way', text: 'Often several shortest ways end at the stairs, and they come from different sides. One that the water follows says nothing about the others.', wrong: 'Follows a single shortest way', shows: { beach: ['.#...', '.D...', '..Y..', '~....'] } },
    { title: 'One search for each field with water', text: 'The water rises from all its fields at the same time. Put all of them into the queue with minute 0 before the first step. Then each field gets the minute of the nearest one by itself.', wrong: 'Starts from one field with water', shows: { beach: ['~..', 'Y.D', '..~'] } },
    { title: 'Mixing up never and always', text: 'Two things can be out of reach: the stairs for you, and the stairs for the water. The first means -1, the second means that you can wait as long as you like. Ask for yourself first.', wrong: 'Forgets that there may be no way', shows: { beach: ['Y#D'] } },
  ],
  questions: [
    { q: 'Why is the gap smallest just before the stairs?', a: 'From any field on your way the water could follow in your footsteps, one field a minute. So it reaches the next field at most one minute after it reached this one, while you need exactly one. The gap can shrink along the way, but never grow.' },
    { q: 'Must I really take a shortest way?', a: 'For the longest wait, yes. If some way works, a shortest one works with the same wait, because the gap at its last field decides and that gap only gets larger when you are there earlier.' },
    { q: 'What if I walk faster than the water?', a: 'Then the water cannot follow you in step, and the gap may grow again. Reading it off at the stairs is still possible, but the proof is a new one. Halving the wait needs no proof but the one that shorter waits are never worse.' },
    { q: 'What if there are several stairs?', a: 'Work out the wait for each of them in the same way and take the largest. The two tables are needed only once.' },
  ],
  related: ['minutes-until-all-are-reached', 'way-through-a-maze-with-keys-and-doors', 'rain-in-a-valley-landscape'],
}
