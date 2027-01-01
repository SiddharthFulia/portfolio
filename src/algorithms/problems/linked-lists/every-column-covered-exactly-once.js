const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const named = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const offersNamed = (list) => `${list.length === 1 ? 'offer' : 'offers'} ${named(list)}`
const jobsNamed = (list) => `${list.length === 1 ? 'job' : 'jobs'} ${named([...list].sort((a, b) => a - b))}`

/** The table of offers and jobs. What is done or in the way is faint. */
const tableOf = ({ jobs, offers }) => (chosen = [], { now = [], bad = [] } = {}) => {
  const done = new Set(chosen.flatMap((i) => offers[i]))
  const spots = (keep) => offers.flatMap((offer, i) => range(0, jobs).flatMap((job) => (keep(i, job, offer) ? [[i, job]] : [])))
  return {
    rows: offers.map((offer) => range(0, jobs).map((job) => (offer.includes(job) ? 1 : ''))),
    top: range(0, jobs).map((job) => `J${job}`),
    left: offers.map((_, i) => `offer ${i}`),
    tone: {
      good: spots((i, job, offer) => chosen.includes(i) && offer.includes(job)),
      now: spots((i, job, offer) => !chosen.includes(i) && !done.has(job) && offer.includes(job) && now.includes(job)),
      bad: spots((i, job, offer) => offer.includes(job) && bad.some(([a, b]) => a === i && b === job)),
      gone: spots((i, job, offer) => !chosen.includes(i) && !bad.some(([a]) => a === i) && (done.has(job) || offer.some((x) => done.has(x)))),
    },
  }
}

/** Groups of four jobs that can be split in every way, and three jobs at the end that never come out even. */
function trouble(n, spread) {
  const groups = Math.max(1, Math.min(9, Math.floor((n - 3) / 15))), jobs = 4 * groups + 3, offers = []
  for (let g = 0; g < groups; g++) {
    const four = range(0, 4).map((k) => (spread ? g + k * groups : 4 * g + k))
    for (let pick = 15; pick > 0; pick--) offers.push(four.filter((_, k) => (pick >> k) & 1))
  }
  const [a, b, c] = range(jobs - 3, jobs)
  return { jobs, offers: [...offers, [a, b], [b, c], [a, c]] }
}
/** Dominoes on a board seven fields wide with two holes: every offer does two fields side by side. */
function dominoes(n) {
  const high = n < 39 ? 2 : n < 65 ? 4 : 6, number = new Map(), offers = []
  for (let field = 0; field < 7 * high; field++) if (field !== 0 && field !== 7 * high - 12) number.set(field, number.size)
  for (const field of number.keys()) for (const next of [...(field % 7 < 6 ? [field + 1] : []), field + 7]) if (number.has(next)) offers.push([number.get(field), number.get(next)])
  return { jobs: number.size, offers }
}

export default {
  rank: 9032,
  title: 'Every column covered exactly once',
  known: ['Dancing links', 'Algorithm X'],
  also: ['exact cover', 'choose rows so that every column has exactly one 1', 'cover and uncover columns', 'tiling as a table of zeros and ones'],
  level: 'very hard',
  sections: ['backtracking'],
  parts: { 'linked-lists': 'lists-inside-structures', backtracking: 'queens-and-sudoku' },
  tags: ['linked list', 'backtracking', 'recursion', 'bitmask'],
  topics: ['linked-lists'],
  about: 'Choose rows of a table so that every column holds exactly one 1, with links that find their way back.',

  task: [
    'A village festival needs hands for `jobs` jobs, numbered from 0. Clubs send offers, which are numbered from 0 as well. Each offer lists the jobs a club would do, and it counts as a whole: all of them or none.',
    'Write the offers as rows of a table and the jobs as columns, with a 1 where an offer includes a job. Choose rows so that every column has **exactly one** 1: no job is left over, and none is done twice.',
    'Return the numbers of the chosen offers in any order. If several choices work, any of them is right. If none works, return an empty list.',
  ],
  call: {
    name: 'chooseOffers',
    takes: {
      jobs: { type: 'int', label: 'Number of jobs', min: 1, max: 40 },
      offers: { type: 'int[][]', label: 'Jobs of each offer', min: 0, max: 39, least: 1, upTo: 200, most: 8 },
    },
    gives: 'int[]',
    valid({ jobs, offers }) {
      if (offers.some((offer) => !offer.length)) return 'Every offer needs at least one job.'
      if (offers.some((offer) => offer.some((job) => job >= jobs))) return 'An offer names a job that does not exist.'
      if (offers.some((offer) => new Set(offer).size < offer.length)) return 'An offer names the same job twice.'
    },
  },
  examples: [
    { in: { jobs: 6, offers: [[1, 2], [0, 4, 5], [1, 2, 5], [4, 5], [0, 3], [3, 4, 5]] }, out: [4, 3, 0], why: 'Jobs 0 and 3, then 4 and 5, then 1 and 2. Offer 1 looks good for job 0, but then offers 4 and 5 are out and nobody does job 3.' },
    { in: { jobs: 3, offers: [[0, 1], [1, 2], [0, 2]] }, out: [], why: 'Each offer does two of the three jobs. Whichever you take, the last job is only in offers that would do another one twice.' },
  ],
  limits: [
    { is: '1 to 200 offers', so: 'Trying every choice of offers means up to 2 to the power of 200 tries.' },
    { is: '1 to 40 jobs', so: 'A set of jobs fits into one number of 64 bits. All sets together would be a trillion, so most of them must never come up.' },
  ],
  hints: [
    'Every job has to be done by someone. Pick one job and try only the offers that include it. What can you cross out after each choice?',
    'It is up to you which job comes next. If a job has a single offer left, there is nothing to choose. If it has none, you can turn back at once.',
    'Crossing out and putting back happens all the time. In a ring linked both ways, a node that is taken out still knows both neighbours. How many arrows bring it back?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'offers and jobs' } },
    *steps(input) {
      const draw = tableOf(input)
      yield { say: 'Six jobs, J0 to J5, and six offers. Every job has to be done exactly once.', table: draw() }
      yield { say: 'Offer 1 does three jobs at once. All other offers with one of these jobs are out now.', table: draw([1]) }
      yield { say: 'Offer 0 still fits. But nobody is left for job 3, so this is no solution.', table: draw([1, 0], { bad: [[4, 3], [5, 3]] }) }
      yield { say: 'Offers 4, 3 and 0 work: every column has exactly one 1 among them.', table: draw([4, 3, 0]) }
    },
  },
  hidden: [
    { name: 'One job, one offer', in: { jobs: 1, offers: [[0]] }, breaks: 'Following the ring of an offer that has one job only. Its left and its right neighbour are the node itself.' },
    { name: 'Two jobs, one offer', in: { jobs: 2, offers: [[0]] }, breaks: 'Being content once every offer is used. Job 1 is still open, and there is nobody left to ask.', catches: ['Leaves out a job that nobody offers'] },
    { name: 'A job nobody offers', in: { jobs: 3, offers: [[0], [2], [0, 2]] }, breaks: 'Stopping when no further offer fits. Job 1 is in no offer at all, so there is no solution.', catches: ['Leaves out a job that nobody offers'] },
    { name: 'The last job is missing', in: { jobs: 5, offers: [[0, 1], [2, 3], [1, 2], [0, 3]] }, breaks: 'Returning a choice that leaves a job open. Jobs 0 to 3 work out in two ways, but job 4 is in no offer.', catches: ['Leaves out a job that nobody offers'] },
    { name: 'The largest offer is in the way', in: { jobs: 4, offers: [[0, 1, 2], [0, 1], [2, 3], [1, 2]] }, breaks: 'Starting with the offer that does the most. After the first one nobody is left for job 3.', catches: ['Takes the largest offer that still fits'] },
    { name: 'The first offer is the wrong one', in: { jobs: 4, offers: [[0], [0, 1], [1, 2], [2, 3]] }, breaks: 'Keeping the first offer that fits. With offer 0 and offer 2 job 3 is left over, so both have to go again.', catches: ['Takes the first offer that fits and never goes back'] },
    { name: 'Two offers that share a job', in: { jobs: 3, offers: [[0, 1], [1, 2]] }, breaks: 'Checking only that every job is done. Together both offers do all jobs, but job 1 twice.', catches: ['Lets a job be done twice'] },
    { name: 'The same offer twice', in: { jobs: 2, offers: [[0, 1], [0, 1]] }, breaks: 'Taking both, or taking none because they are equal. Either one alone is right.' },
    { name: 'Back in reverse', in: { jobs: 7, offers: [[0, 3, 5], [1], [2, 3, 4], [2, 4, 6], [3, 4, 5], [0, 4], [0, 4, 6]] }, breaks: 'Putting jobs back in the order in which they were taken out. An offer with two of them returns too early, and the search misses the only solution.', catches: ['Puts jobs back in the order they were taken out'] },
    { name: 'Back in reverse, and no solution', in: { jobs: 5, offers: [[0, 1, 2], [2, 3], [0, 3, 4], [1, 3, 4], [0, 3], [0]] }, breaks: 'Arrows that are wrong after a step back. Offers 3, 5 and 1 then look like a solution, although job 3 would be done twice.', catches: ['Puts jobs back in the order they were taken out'] },
    { name: 'Largest size, the trouble comes last', size: 138, make: (r, n) => trouble(n, false), want: () => [], breaks: 'Going through the jobs in their order. The first 36 can be shared out in 38 billion ways, and only then it turns out that the last three never work.', catches: ['first-free-job'] },
    { name: 'Largest size, the trouble is spread', size: 138, make: (r, n) => trouble(n, true), want: () => [], breaks: 'Remembering which sets of jobs lead nowhere. The groups are mixed here, so there are more than 100 million different sets, and the memory fills up.', catches: ['first-free-job', 'remember-dead-ends'] },
    { name: 'Dominoes on a board with two holes', size: 65, make: (r, n) => dominoes(n), want: () => [], breaks: 'Giving up after some time and returning what was found so far. Each domino does a light and a dark field, and both holes are light, so it never works.' },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Any way that never goes back. Hundreds of choices fail here before one comes out even.', catches: ['Takes the largest offer that still fits', 'Takes the first offer that fits and never goes back', 'Lets a job be done twice'] },
  ],
  same(got, want, { jobs, offers }) {
    if (!got.length || !want.length) return got.length === want.length
    const times = Array(jobs).fill(0)
    for (const i of got) for (const job of offers[i] ?? [0, 0]) times[job]++
    return times.every((x) => x === 1)
  },
  random(r, n = r.int(1, 7)) {
    const small = n <= 8, jobs = small ? r.int(1, 6) : 40, offers = [], all = range(0, jobs), size = () => (small ? r.int(1, 3) : r.int(3, 5))
    const some = (list) => list.sort((a, b) => a - b)
    if (!small || r.chance(0.6)) for (let rest = r.shuffle(all); rest.length;) offers.push(some(rest.splice(0, size())))
    while (offers.length < n) offers.push(some(r.shuffle(all).slice(0, size())))
    return { jobs, offers: r.shuffle(offers) }
  },
  worst: (n) => trouble(n, false),

  approaches: [
    {
      id: 'first-free-job',
      name: 'Always the first job that is free',
      time: 'O(2ᵐ · n)', space: 'O(n + S)', growth: false,
      cost: '`n` is the number of jobs, `m` the number of offers, `S` the number of 1s in the table. In the worst case nearly every choice of offers comes up. If the last jobs cannot be done, all ways to do the first ones are tried in vain.',
      idea: 'Take the first job that nobody does yet and try its offers one after the other. An offer fits if all its jobs are still free. Mark them as done and go on in the same way. If no offer for a job is left, take the last choice back and try the next one there.',
      right: 'In a solution exactly one offer does the job in question. All of them are tried, so the right one is among them, and the same is true for the next job. An offer with a job that is done already would do it twice and may be skipped. So a solution is found if there is one.',
      use: 'For small tables, and if the jobs depend on each other in their order, as fields of a board do.',
      views: { table: { type: 'grid', label: 'offers and jobs' } },
      *steps(input) {
        const { jobs, offers } = input, draw = tableOf(input), chosen = []
        yield { at: 'begin', say: 'Note for each job which offers include it. Nothing is done yet.', vars: { chosen: 'none' }, table: draw() }
        const list = () => (chosen.length ? chosen.join(', ') : 'none')
        function* search() {
          const done = new Set(chosen.flatMap((i) => offers[i])), job = range(0, jobs).find((x) => !done.has(x))
          if (job === undefined) {
            yield { at: ['job', 'all', 'end'], say: `No job is free any more. Return ${offersNamed(chosen)}.`, vars: { chosen: list() }, table: draw(chosen) }
            return true
          }
          let fresh = ['job']
          for (const [i, offer] of offers.entries()) {
            if (!offer.includes(job)) continue
            const first = fresh, twice = offer.filter((x) => done.has(x))
            fresh = []
            if (twice.length) {
              yield { at: [...first, 'look', 'skip'], say: `Job ${job} is free. Offer ${i} includes it, but ${jobsNamed(twice)} ${twice.length === 1 ? 'is' : 'are'} done already.`, vars: { job, chosen: list() }, table: draw(chosen, { now: [job], bad: twice.map((x) => [i, x]) }) }
              continue
            }
            chosen.push(i)
            yield { at: [...first, 'look', 'take'], say: `Job ${job} is the first free one. Take offer ${i}: it does ${jobsNamed(offer)}.`, vars: { job, chosen: list() }, table: draw(chosen) }
            if (yield* search()) return true
            chosen.pop()
            yield { at: 'back', say: `That leads nowhere. Take offer ${i} back.`, vars: { job, chosen: list() }, table: draw(chosen, { now: [job] }) }
          }
          yield { at: 'none', say: `No offer is left for job ${job}. ${chosen.length ? 'Go one step back.' : 'So there is no solution.'}`, vars: { job, chosen: list() }, table: draw(chosen, { now: [job] }) }
          return false
        }
        if (yield* search()) return chosen
        yield { at: 'end', say: 'Return an empty list.', vars: {}, table: draw() }
        return []
      },
      code: {
        python: `
def choose_offers(jobs, offers):
    offers_for = [[] for _ in range(jobs)]             #@ begin
    for i, offer in enumerate(offers):                 #@ begin
        for job in offer:                              #@ begin
            offers_for[job].append(i)                  #@ begin
    done, chosen = [False] * jobs, []                  #@ begin

    def search(job):
        while job < jobs and done[job]:                #@ job
            job += 1
        if job == jobs:                                #@ job
            return True                                #@ all
        for i in offers_for[job]:
            if any(done[other] for other in offers[i]):   #@ look
                continue                               #@ skip
            for other in offers[i]:                    #@ take
                done[other] = True                     #@ take
            chosen.append(i)                           #@ take
            if search(job + 1):
                return True
            chosen.pop()                               #@ back
            for other in offers[i]:                    #@ back
                done[other] = False                    #@ back
        return False                                   #@ none

    return chosen if search(0) else []                 #@ end
`,
        js: `
function chooseOffers(jobs, offers) {
  const offersFor = Array.from({ length: jobs }, () => []);   //@ begin
  offers.forEach((offer, i) => offer.forEach((job) => offersFor[job].push(i)));   //@ begin
  const done = Array(jobs).fill(false), chosen = [];   //@ begin
  function search(job) {
    while (job < jobs && done[job]) job++;             //@ job
    if (job === jobs) return true;                     //@ job all
    for (const i of offersFor[job]) {
      if (offers[i].some((other) => done[other])) {    //@ look
        continue;                                      //@ skip
      }
      for (const other of offers[i]) done[other] = true;   //@ take
      chosen.push(i);                                  //@ take
      if (search(job + 1)) return true;
      chosen.pop();                                    //@ back
      for (const other of offers[i]) done[other] = false;   //@ back
    }
    return false;                                      //@ none
  }
  return search(0) ? chosen : [];                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> offersFor;
  static boolean[] done;
  static List<Integer> chosen;

  static boolean search(int job, int[][] offers) {
    while (job < done.length && done[job]) job++;      //@ job
    if (job == done.length) return true;               //@ job all
    for (int i : offersFor.get(job)) {
      boolean fits = true;                             //@ look
      for (int other : offers[i]) fits &= !done[other];   //@ look
      if (!fits) continue;                             //@ look skip
      for (int other : offers[i]) done[other] = true;  //@ take
      chosen.add(i);                                   //@ take
      if (search(job + 1, offers)) return true;
      chosen.remove(chosen.size() - 1);                //@ back
      for (int other : offers[i]) done[other] = false; //@ back
    }
    return false;                                      //@ none
  }

  static int[] chooseOffers(int jobs, int[][] offers) {
    offersFor = new ArrayList<>();                     //@ begin
    for (int job = 0; job < jobs; job++) offersFor.add(new ArrayList<>());   //@ begin
    for (int i = 0; i < offers.length; i++) {          //@ begin
      for (int job : offers[i]) offersFor.get(job).add(i);   //@ begin
    }
    done = new boolean[jobs];                          //@ begin
    chosen = new ArrayList<>();                        //@ begin
    if (!search(0, offers)) return new int[0];         //@ end
    return chosen.stream().mapToInt(i -> i).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Table {
  vector<vector<int>>& offers;
  vector<vector<int>> offersFor;
  vector<bool> done;
  vector<int> chosen;

  bool search(size_t job) {
    while (job < done.size() && done[job]) job++;      //@ job
    if (job == done.size()) return true;               //@ job all
    for (int i : offersFor[job]) {
      bool fits = true;                                //@ look
      for (int other : offers[i]) fits = fits && !done[other];   //@ look
      if (!fits) continue;                             //@ look skip
      for (int other : offers[i]) done[other] = true;  //@ take
      chosen.push_back(i);                             //@ take
      if (search(job + 1)) return true;
      chosen.pop_back();                               //@ back
      for (int other : offers[i]) done[other] = false; //@ back
    }
    return false;                                      //@ none
  }
};

vector<int> chooseOffers(int jobs, vector<vector<int>>& offers) {
  Table table{offers, vector<vector<int>>(jobs), vector<bool>(jobs, false), {}};   //@ begin
  for (size_t i = 0; i < offers.size(); i++) {         //@ begin
    for (int job : offers[i]) table.offersFor[job].push_back(i);   //@ begin
  }
  return table.search(0) ? table.chosen : vector<int>();   //@ end
}
`,
      },
    },
    {
      id: 'remember-dead-ends',
      name: 'Remember the sets that lead nowhere',
      time: 'O(2ⁿ · m)', space: 'O(2ⁿ)', growth: false,
      cost: '`n` is the number of jobs, `m` the number of offers. No set of jobs is worked on twice, and there are 2 to the power of `n` sets. In most tables only a tiny part of them comes up, but each one takes room in the memory.',
      idea: 'Whether the rest can be done depends only on which jobs are done, not on who does them. So write the done jobs as the bits of one number. When all offers for the first free job have failed, keep this number. If it ever comes up again, turn back at once. An offer fits if its bits and the done ones have none in common.',
      right: 'Two ways to the same set of done jobs have the same jobs left and the same offers that still fit. So if one of them leads nowhere, the other one does too. Nothing else is skipped compared with trying everything.',
      use: 'When neighbouring jobs belong together, as fields of a board do. Then the same sets come up over and over. It is no help when the jobs are well mixed.',
      views: { table: { type: 'grid', label: 'offers and jobs' }, dead: { type: 'row', label: 'sets that lead nowhere', index: false } },
      *steps(input) {
        const { jobs, offers } = input, draw = tableOf(input), chosen = [], dead = []
        const bits = (set) => range(0, jobs).map((job) => (set.has(job) ? 1 : 0)).join('')
        const memory = (tone = {}) => ({ cells: [...dead], tone })
        yield { at: 'begin', say: 'Each offer becomes a number: bit 0 stands for job 0, and so on. Here bit 0 is written on the left.', vars: { done: bits(new Set()) }, table: draw(), dead: memory() }
        function* search() {
          const set = new Set(chosen.flatMap((i) => offers[i])), done = bits(set)
          if (set.size === jobs) {
            yield { at: ['all', 'end'], say: `All bits are 1. Return ${offersNamed(chosen)}.`, vars: { done }, table: draw(chosen), dead: memory() }
            return true
          }
          if (dead.includes(done)) {
            yield { at: 'known', say: `The set ${done} is known already. It leads nowhere, so turn back at once.`, vars: { done }, table: draw(chosen), dead: memory({ bad: [dead.indexOf(done)] }) }
            return false
          }
          const job = range(0, jobs).find((x) => !set.has(x))
          let first = ['job']
          for (const [i, offer] of offers.entries()) {
            if (Math.min(...offer) !== job || offer.some((x) => set.has(x))) continue
            chosen.push(i)
            yield { at: [...first, 'fits', 'take'], say: `The first free job is ${job}. Offer ${i} shares no bit with the done jobs, so take it.`, vars: { done: bits(new Set(chosen.flatMap((x) => offers[x]))) }, table: draw(chosen), dead: memory() }
            first = []
            if (yield* search()) return true
            chosen.pop()
            yield { at: 'back', say: `Take offer ${i} back.`, vars: { done }, table: draw(chosen, { now: [job] }), dead: memory() }
          }
          dead.push(done)
          yield { at: 'dead', say: `No ${offers.some((offer) => offer.includes(job)) ? 'further ' : ''}offer fits for job ${job}. Remember that the set ${done} leads nowhere.`, vars: { done }, table: draw(chosen, { now: [job] }), dead: memory({ now: [dead.length - 1] }) }
          return false
        }
        if (yield* search()) return chosen
        yield { at: 'end', say: 'Even the empty set leads nowhere. Return an empty list.', vars: {}, table: draw(), dead: memory() }
        return []
      },
      code: {
        python: `
def choose_offers(jobs, offers):
    bits = [sum(1 << job for job in offer) for offer in offers]   #@ begin
    starting = [[] for _ in range(jobs)]               #@ begin
    for i, offer in enumerate(offers):                 #@ begin
        starting[min(offer)].append(i)                 #@ begin
    full, dead, chosen = (1 << jobs) - 1, set(), []    #@ begin

    def search(done):
        if done == full:
            return True                                #@ all
        if done in dead:
            return False                               #@ known
        job = 0                                        #@ job
        while done >> job & 1:                         #@ job
            job += 1
        for i in starting[job]:                        #@ job
            if bits[i] & done == 0:                    #@ fits
                chosen.append(i)                       #@ take
                if search(done | bits[i]):             #@ take
                    return True
                chosen.pop()                           #@ back
        dead.add(done)                                 #@ dead
        return False                                   #@ dead

    return chosen if search(0) else []                 #@ end
`,
        js: `
function chooseOffers(jobs, offers) {
  const bitsOf = (offer) => offer.reduce((sum, job) => sum | 1n << BigInt(job), 0n);   //@ begin
  const bits = offers.map(bitsOf);                     //@ begin
  const starting = Array.from({ length: jobs }, () => []);   //@ begin
  offers.forEach((offer, i) => starting[Math.min(...offer)].push(i));   //@ begin
  const full = (1n << BigInt(jobs)) - 1n, dead = new Set(), chosen = [];   //@ begin
  function search(done) {
    if (done === full) {
      return true;                                     //@ all
    }
    if (dead.has(done)) {
      return false;                                    //@ known
    }
    let job = 0;                                       //@ job
    while (done >> BigInt(job) & 1n) job++;            //@ job
    for (const i of starting[job]) {                   //@ job
      if ((bits[i] & done) === 0n) {                   //@ fits
        chosen.push(i);                                //@ take
        if (search(done | bits[i])) return true;       //@ take
        chosen.pop();                                  //@ back
      }
    }
    dead.add(done);                                    //@ dead
    return false;                                      //@ dead
  }
  return search(0n) ? chosen : [];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> starting;
  static long[] bits;
  static Set<Long> dead;
  static List<Integer> chosen;

  static boolean search(long done, long full) {
    if (done == full) {
      return true;                                     //@ all
    }
    if (dead.contains(done)) {
      return false;                                    //@ known
    }
    int job = Long.numberOfTrailingZeros(~done);       //@ job
    for (int i : starting.get(job)) {                  //@ job
      if ((bits[i] & done) == 0) {                     //@ fits
        chosen.add(i);                                 //@ take
        if (search(done | bits[i], full)) return true; //@ take
        chosen.remove(chosen.size() - 1);              //@ back
      }
    }
    dead.add(done);                                    //@ dead
    return false;                                      //@ dead
  }

  static int[] chooseOffers(int jobs, int[][] offers) {
    starting = new ArrayList<>();                      //@ begin
    for (int job = 0; job < jobs; job++) starting.add(new ArrayList<>());   //@ begin
    bits = new long[offers.length];                    //@ begin
    dead = new HashSet<>();                            //@ begin
    chosen = new ArrayList<>();                        //@ begin
    for (int i = 0; i < offers.length; i++) {          //@ begin
      int first = jobs;                                //@ begin
      for (int job : offers[i]) {                      //@ begin
        bits[i] |= 1L << job;                          //@ begin
        first = Math.min(first, job);                  //@ begin
      }
      starting.get(first).add(i);                      //@ begin
    }
    if (!search(0, (1L << jobs) - 1)) return new int[0];   //@ end
    return chosen.stream().mapToInt(i -> i).toArray();
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

struct Memory {
  long long full;
  vector<vector<int>> starting;
  vector<long long> bits;
  unordered_set<long long> dead;
  vector<int> chosen;

  bool search(long long done) {
    if (done == full) {
      return true;                                     //@ all
    }
    if (dead.count(done)) {
      return false;                                    //@ known
    }
    int job = __builtin_ctzll(~done);                  //@ job
    for (int i : starting[job]) {                      //@ job
      if ((bits[i] & done) == 0) {                     //@ fits
        chosen.push_back(i);                           //@ take
        if (search(done | bits[i])) return true;       //@ take
        chosen.pop_back();                             //@ back
      }
    }
    dead.insert(done);                                 //@ dead
    return false;                                      //@ dead
  }
};

vector<int> chooseOffers(int jobs, vector<vector<int>>& offers) {
  Memory memory;                                       //@ begin
  memory.full = (1LL << jobs) - 1;                     //@ begin
  memory.starting.resize(jobs);                        //@ begin
  for (auto& offer : offers) {                         //@ begin
    long long sum = 0;                                 //@ begin
    for (int job : offer) sum |= 1LL << job;           //@ begin
    int first = *min_element(offer.begin(), offer.end());   //@ begin
    memory.starting[first].push_back(memory.bits.size());   //@ begin
    memory.bits.push_back(sum);                        //@ begin
  }
  return memory.search(0) ? memory.chosen : vector<int>();   //@ end
}
`,
      },
    },
    {
      id: 'net-of-rings',
      name: 'Net of rings, the rarest job first',
      time: 'O(2ᵐ · S)', space: 'O(n + S)', growth: false,
      cost: '`n` is the number of jobs, `m` the number of offers, `S` the number of 1s. No way is known that is fast for every table. But the rarest job keeps the tries few: for 200 offers by chance some thousand instead of some hundred thousand.',
      idea: [
        'Two things make the search fast. First: always work on the job with the **fewest offers left**. With one offer there is nothing to choose, with none you turn back at once.',
        'For that the table has to shrink with each choice and grow again when you go back. So make every 1 a node in two rings, one across through its offer and one down through its job, both linked in both directions. The heads of the jobs form a ring of their own.',
        'When an offer is taken, all its jobs leave the ring of heads, and every offer that shares a job with it leaves the other rings. A node that leaves **keeps its own arrows**. To bring it back, tell its two neighbours: here I am again. This is done in exactly the reverse order.',
      ],
      right: [
        'The job with the fewest offers needs one of them in every solution, so trying them all misses nothing. What leaves the net shares a job with the offer taken and could never join it.',
        'When a node comes back, everything that left after it has come back before. So its neighbours stand exactly as they did when it left, and its old arrows are right again. The whole net is the same as before the choice, without any copy.',
      ],
      use: 'For puzzles with pieces, number puzzles, rotas and every question of the kind “each exactly once”. Nodes that can slip back into their place are useful wherever a search goes back a lot.',
      views: { table: { type: 'grid', label: 'offers and jobs' }, ring: { type: 'list', label: 'ring of one job, J is its head' }, count: { type: 'row', label: 'offers left for each job' } },
      *steps(input) {
        const { jobs, offers } = input, draw = tableOf(input), chosen = []
        const left = range(0, jobs + 1).map((i) => (i + jobs) % (jobs + 1)), right = range(0, jobs + 1).map((i) => (i + 1) % (jobs + 1))
        const up = range(0, jobs + 1), down = range(0, jobs + 1), jobOf = range(0, jobs + 1), offerOf = range(0, jobs + 1).map(() => -1), count = Array(jobs + 1).fill(0)
        offers.forEach((offer, i) => {
          const first = up.length, size = offer.length
          offer.forEach((job, j) => {
            const head = job + 1, node = first + j
            left.push(first + ((j + size - 1) % size)); right.push(first + ((j + 1) % size))
            up.push(up[head]); down.push(head)
            down[up[head]] = node; up[head] = node
            jobOf.push(head); offerOf.push(i); count[head]++
          })
        })
        const nodesOf = range(0, jobs + 1).map((head) => range(jobs + 1, up.length).filter((x) => jobOf[x] === head)), away = new Set()
        let hidden = 0
        const takeOut = (head) => {
          right[left[head]] = right[head]; left[right[head]] = left[head]
          away.add(head - 1)
          for (let i = down[head]; i !== head; i = down[i]) for (let j = right[i]; j !== i; j = right[j]) { down[up[j]] = down[j]; up[down[j]] = up[j]; count[jobOf[j]]--; hidden++ }
        }
        const putBack = (head) => {
          for (let i = up[head]; i !== head; i = up[i]) for (let j = left[i]; j !== i; j = left[j]) { down[up[j]] = up[down[j]] = j; count[jobOf[j]]++; hidden++ }
          right[left[head]] = left[right[head]] = head
          away.delete(head - 1)
        }
        const rarest = () => { let job = right[0]; for (let i = job; i; i = right[i]) if (count[i] < count[job]) job = i; return job }
        const ring = (head) => {
          const nodes = [head, ...nodesOf[head]], out = range(1, nodes.length).filter((k) => down[up[nodes[k]]] !== nodes[k])
          return { cells: nodes.map((x, k) => (k ? offerOf[x] : `J${head - 1}`)), next: nodes.map((x) => nodes.indexOf(down[x])), tone: { now: [0], gone: out } }
        }
        const counts = (tone = {}) => ({ cells: range(1, jobs + 1).map((head) => (away.has(head - 1) ? '' : count[head])), tone: { ...tone, gone: [...away] } })
        const alive = () => { const done = new Set(chosen.flatMap((i) => offers[i])); return offers.flatMap((offer, i) => (chosen.includes(i) || offer.some((x) => done.has(x)) ? [] : [i])) }
        const list = () => (chosen.length ? chosen.join(', ') : 'none')
        yield { at: 'begin', say: 'Every 1 becomes a node in two rings: across through its offer, and down through its job.', vars: { chosen: 'none' }, table: draw(), ring: ring(rarest()), count: counts() }
        function* search() {
          const job = rarest(), n = count[job]
          if (!job) {
            yield { at: ['next', 'all', 'end'], say: `No job is left in the ring of heads. Return ${offersNamed(chosen)}.`, vars: { chosen: list() }, table: draw(chosen), count: counts() }
            return true
          }
          if (!n) {
            yield { at: ['next', 'rarest', 'none'], say: `Job ${job - 1} has no offer left. Turn back at once.`, vars: { chosen: list() }, table: draw(chosen), ring: ring(job), count: counts({ bad: [job - 1] }) }
            return false
          }
          const still = nodesOf[job].filter((x) => down[up[x]] === x).map((x) => offerOf[x])
          hidden = 0
          takeOut(job)
          yield { at: ['next', 'rarest', 'choose', 'out', ...(hidden ? ['hide'] : [])], say: n === 1 ? `Job ${job - 1} has only offer ${still[0]} left, so there is no choice. Take the job out.` : `Job ${job - 1} has the fewest offers left: ${named(still)}. One of them has to do it. Take the job out.`, vars: { chosen: list() }, table: draw(chosen, { now: [job - 1] }), ring: ring(job), count: counts() }
          for (let node = down[job]; node !== job; node = down[node]) {
            const before = alive(), i = offerOf[node]
            chosen.push(i)
            const lost = before.filter((x) => x !== i && !alive().includes(x))
            const others = []
            hidden = 0
            for (let j = right[node]; j !== node; j = right[j]) { others.push(jobOf[j]); takeOut(jobOf[j]) }
            const next = rarest() || job
            yield { at: ['take', ...(others.length ? ['out'] : []), ...(hidden ? ['hide'] : [])], say: `Take offer ${i} for ${jobsNamed(offers[i])}. ${lost.length ? `With that, ${offersNamed(lost)} ${lost.length === 1 ? 'is' : 'are'} out as well.` : 'No other offer is in its way.'}`, vars: { chosen: list() }, table: draw(chosen), ring: ring(next), count: counts() }
            if (yield* search()) return true
            hidden = 0
            for (let j = left[node]; j !== node; j = left[j]) putBack(jobOf[j])
            chosen.pop()
            yield { at: ['undo', ...(others.length ? ['in'] : []), ...(hidden ? ['show'] : [])], say: `Offer ${i} does not work. ${others.length ? `Put ${others.length === 1 ? 'job' : 'jobs'} ${named(others.map((x) => x - 1).reverse())} back${others.length > 1 ? ', the last one first' : ''}. ${hidden ? 'Each node still knows its place.' : ''}` : 'It had no other job to put back.'}`.trim(), vars: { chosen: list() }, table: draw(chosen, { now: [job - 1] }), ring: ring(next), count: counts() }
          }
          hidden = 0
          putBack(job)
          yield { at: ['give', 'in', ...(hidden ? ['show'] : [])], say: `No offer for job ${job - 1} works. Put it back${chosen.length ? ' and go one step back' : ', there is no solution'}.`, vars: { chosen: list() }, table: draw(chosen), ring: ring(job), count: counts() }
          return false
        }
        if (yield* search()) return chosen
        yield { at: 'end', say: 'Return an empty list.', vars: {}, table: draw(), count: counts() }
        return []
      },
      code: {
        python: `
def choose_offers(jobs, offers):
    left, right = [jobs, *range(jobs)], [*range(1, jobs + 1), 0]   #@ begin
    up, down, job_of = ([*range(jobs + 1)] for _ in range(3))      #@ begin
    offer_of, count, chosen = [-1] * (jobs + 1), [0] * (jobs + 1), []   #@ begin
    for i, offer in enumerate(offers):                 #@ begin
        first, size = len(up), len(offer)              #@ begin
        for j, job in enumerate(offer):                #@ begin
            head, node = job + 1, first + j            #@ begin
            left.append(first + (j - 1) % size)        #@ begin
            right.append(first + (j + 1) % size)       #@ begin
            up.append(up[head])                        #@ begin
            down.append(head)                          #@ begin
            down[up[head]] = up[head] = node           #@ begin
            job_of.append(head)                        #@ begin
            offer_of.append(i)                         #@ begin
            count[head] += 1                           #@ begin

    def take_out(head):
        right[left[head]], left[right[head]] = right[head], left[head]   #@ out
        i = down[head]                                 #@ out
        while i != head:                               #@ out
            j = right[i]
            while j != i:
                down[up[j]], up[down[j]] = down[j], up[j]   #@ hide
                count[job_of[j]] -= 1                  #@ hide
                j = right[j]                           #@ hide
            i = down[i]

    def put_back(head):
        i = up[head]                                   #@ in
        while i != head:                               #@ in
            j = left[i]
            while j != i:
                down[up[j]] = up[down[j]] = j          #@ show
                count[job_of[j]] += 1                  #@ show
                j = left[j]                            #@ show
            i = up[i]
        right[left[head]] = left[right[head]] = head   #@ in

    def search():
        job = i = right[0]                             #@ next
        if job == 0:                                   #@ next
            return True                                #@ all
        while i != 0:                                  #@ rarest
            if count[i] < count[job]:                  #@ rarest
                job = i
            i = right[i]                               #@ rarest
        if count[job] == 0:                            #@ rarest
            return False                               #@ none
        take_out(job)                                  #@ choose
        node = down[job]                               #@ choose
        while node != job:
            chosen.append(offer_of[node])              #@ take
            i = right[node]                            #@ take
            while i != node:                           #@ take
                take_out(job_of[i])
                i = right[i]
            if search():
                return True
            i = left[node]                             #@ undo
            while i != node:                           #@ undo
                put_back(job_of[i])
                i = left[i]
            chosen.pop()                               #@ undo
            node = down[node]                          #@ undo
        put_back(job)                                  #@ give
        return False                                   #@ give

    return chosen if search() else []                  #@ end
`,
        js: `
function chooseOffers(jobs, offers) {
  const heads = Array.from({ length: jobs + 1 }, (_, i) => i);   //@ begin
  const left = heads.map((i) => (i + jobs) % (jobs + 1));   //@ begin
  const right = heads.map((i) => (i + 1) % (jobs + 1));     //@ begin
  const up = [...heads], down = [...heads], jobOf = [...heads];   //@ begin
  const offerOf = heads.map(() => -1), count = heads.map(() => 0), chosen = [];   //@ begin
  offers.forEach((offer, i) => {                       //@ begin
    const first = up.length, size = offer.length;      //@ begin
    offer.forEach((job, j) => {                        //@ begin
      const head = job + 1, node = first + j;          //@ begin
      left.push(first + (j + size - 1) % size);        //@ begin
      right.push(first + (j + 1) % size);              //@ begin
      up.push(up[head]);                               //@ begin
      down.push(head);                                 //@ begin
      down[up[head]] = node;                           //@ begin
      up[head] = node;                                 //@ begin
      jobOf.push(head);                                //@ begin
      offerOf.push(i);                                 //@ begin
      count[head]++;                                   //@ begin
    });
  });
  function takeOut(head) {
    right[left[head]] = right[head];                   //@ out
    left[right[head]] = left[head];                    //@ out
    for (let i = down[head]; i !== head; i = down[i]) {   //@ out
      for (let j = right[i]; j !== i; j = right[j]) {
        down[up[j]] = down[j];                         //@ hide
        up[down[j]] = up[j];                           //@ hide
        count[jobOf[j]]--;                             //@ hide
      }
    }
  }
  function putBack(head) {
    for (let i = up[head]; i !== head; i = up[i]) {    //@ in
      for (let j = left[i]; j !== i; j = left[j]) {
        down[up[j]] = up[down[j]] = j;                 //@ show
        count[jobOf[j]]++;                             //@ show
      }
    }
    right[left[head]] = left[right[head]] = head;      //@ in
  }
  function search() {
    let job = right[0];                                //@ next
    if (job === 0) return true;                        //@ next all
    for (let i = job; i !== 0; i = right[i]) {         //@ rarest
      if (count[i] < count[job]) job = i;              //@ rarest
    }
    if (count[job] === 0) return false;                //@ rarest none
    takeOut(job);                                      //@ choose
    for (let node = down[job]; node !== job; node = down[node]) {   //@ choose
      chosen.push(offerOf[node]);                      //@ take
      for (let i = right[node]; i !== node; i = right[i]) takeOut(jobOf[i]);   //@ take
      if (search()) return true;
      for (let i = left[node]; i !== node; i = left[i]) putBack(jobOf[i]);     //@ undo
      chosen.pop();                                    //@ undo
    }
    putBack(job);                                      //@ give
    return false;                                      //@ give
  }
  return search() ? chosen : [];                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] left, right, up, down, jobOf, offerOf, count;
  static List<Integer> chosen;

  static void takeOut(int head) {
    right[left[head]] = right[head];                   //@ out
    left[right[head]] = left[head];                    //@ out
    for (int i = down[head]; i != head; i = down[i]) { //@ out
      for (int j = right[i]; j != i; j = right[j]) {
        down[up[j]] = down[j];                         //@ hide
        up[down[j]] = up[j];                           //@ hide
        count[jobOf[j]]--;                             //@ hide
      }
    }
  }

  static void putBack(int head) {
    for (int i = up[head]; i != head; i = up[i]) {     //@ in
      for (int j = left[i]; j != i; j = left[j]) {
        down[up[j]] = up[down[j]] = j;                 //@ show
        count[jobOf[j]]++;                             //@ show
      }
    }
    right[left[head]] = left[right[head]] = head;      //@ in
  }

  static boolean search() {
    int job = right[0];                                //@ next
    if (job == 0) return true;                         //@ next all
    for (int i = job; i != 0; i = right[i]) {          //@ rarest
      if (count[i] < count[job]) job = i;              //@ rarest
    }
    if (count[job] == 0) return false;                 //@ rarest none
    takeOut(job);                                      //@ choose
    for (int node = down[job]; node != job; node = down[node]) {   //@ choose
      chosen.add(offerOf[node]);                       //@ take
      for (int i = right[node]; i != node; i = right[i]) takeOut(jobOf[i]);   //@ take
      if (search()) return true;
      for (int i = left[node]; i != node; i = left[i]) putBack(jobOf[i]);     //@ undo
      chosen.remove(chosen.size() - 1);                //@ undo
    }
    putBack(job);                                      //@ give
    return false;                                      //@ give
  }

  static int[] chooseOffers(int jobs, int[][] offers) {
    int node = jobs + 1, all = node;                   //@ begin
    for (int[] offer : offers) all += offer.length;    //@ begin
    left = new int[all]; right = new int[all]; up = new int[all]; down = new int[all];   //@ begin
    jobOf = new int[all]; offerOf = new int[all]; count = new int[jobs + 1];   //@ begin
    chosen = new ArrayList<>();                        //@ begin
    for (int i = 0; i <= jobs; i++) {                  //@ begin
      left[i] = (i + jobs) % (jobs + 1);               //@ begin
      right[i] = (i + 1) % (jobs + 1);                 //@ begin
      up[i] = down[i] = i;                             //@ begin
    }
    for (int i = 0; i < offers.length; i++) {          //@ begin
      int first = node, size = offers[i].length;       //@ begin
      for (int j = 0; j < size; j++, node++) {         //@ begin
        int head = offers[i][j] + 1;                   //@ begin
        left[node] = first + (j + size - 1) % size;    //@ begin
        right[node] = first + (j + 1) % size;          //@ begin
        up[node] = up[head];                           //@ begin
        down[node] = head;                             //@ begin
        down[up[head]] = node;                         //@ begin
        up[head] = node;                               //@ begin
        jobOf[node] = head;                            //@ begin
        offerOf[node] = i;                             //@ begin
        count[head]++;                                 //@ begin
      }
    }
    if (!search()) return new int[0];                  //@ end
    return chosen.stream().mapToInt(i -> i).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Net {
  vector<int> left, right, up, down, jobOf, offerOf, count, chosen;

  Net(int jobs, vector<vector<int>>& offers) {
    int heads = jobs + 1;                              //@ begin
    count.assign(heads, 0);                            //@ begin
    for (int i = 0; i < heads; i++) add((i + jobs) % heads, (i + 1) % heads, i, i, i, -1);   //@ begin
    for (size_t i = 0; i < offers.size(); i++) {       //@ begin
      int first = up.size(), size = offers[i].size();  //@ begin
      for (int j = 0; j < size; j++) {                 //@ begin
        int head = offers[i][j] + 1, last = up[head];  //@ begin
        down[last] = up[head] = first + j;             //@ begin
        add(first + (j + size - 1) % size, first + (j + 1) % size, last, head, head, i);   //@ begin
        count[head]++;                                 //@ begin
      }
    }
  }
  void add(int l, int r, int u, int d, int job, int offer) {
    left.push_back(l), right.push_back(r), up.push_back(u), down.push_back(d);   //@ begin
    jobOf.push_back(job), offerOf.push_back(offer);    //@ begin
  }
  void takeOut(int head) {
    right[left[head]] = right[head];                   //@ out
    left[right[head]] = left[head];                    //@ out
    for (int i = down[head]; i != head; i = down[i]) { //@ out
      for (int j = right[i]; j != i; j = right[j]) {
        down[up[j]] = down[j];                         //@ hide
        up[down[j]] = up[j];                           //@ hide
        count[jobOf[j]]--;                             //@ hide
      }
    }
  }
  void putBack(int head) {
    for (int i = up[head]; i != head; i = up[i]) {     //@ in
      for (int j = left[i]; j != i; j = left[j]) {
        down[up[j]] = up[down[j]] = j;                 //@ show
        count[jobOf[j]]++;                             //@ show
      }
    }
    right[left[head]] = left[right[head]] = head;      //@ in
  }
  bool search() {
    int job = right[0];                                //@ next
    if (job == 0) return true;                         //@ next all
    for (int i = job; i != 0; i = right[i]) {          //@ rarest
      if (count[i] < count[job]) job = i;              //@ rarest
    }
    if (count[job] == 0) return false;                 //@ rarest none
    takeOut(job);                                      //@ choose
    for (int node = down[job]; node != job; node = down[node]) {   //@ choose
      chosen.push_back(offerOf[node]);                 //@ take
      for (int i = right[node]; i != node; i = right[i]) takeOut(jobOf[i]);   //@ take
      if (search()) return true;
      for (int i = left[node]; i != node; i = left[i]) putBack(jobOf[i]);     //@ undo
      chosen.pop_back();                               //@ undo
    }
    putBack(job);                                      //@ give
    return false;                                      //@ give
  }
};

vector<int> chooseOffers(int jobs, vector<vector<int>>& offers) {
  Net net(jobs, offers);                               //@ begin
  return net.search() ? net.chosen : vector<int>();    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the largest offer that still fits',
      js: `
function chooseOffers(jobs, offers) {
  const done = Array(jobs).fill(false), chosen = [];
  const order = offers.map((_, i) => i).sort((a, b) => offers[b].length - offers[a].length);
  for (const i of order) {
    if (offers[i].some((job) => done[job])) continue;
    for (const job of offers[i]) done[job] = true;
    chosen.push(i);
  }
  return done.every((x) => x) ? chosen : [];
}
`,
    },
    {
      name: 'Takes the first offer that fits and never goes back',
      js: `
function chooseOffers(jobs, offers) {
  const done = Array(jobs).fill(false), chosen = [];
  for (let job = 0; job < jobs; job++) {
    if (done[job]) continue;
    const i = offers.findIndex((offer) => offer.includes(job) && !offer.some((other) => done[other]));
    if (i < 0) return [];
    for (const other of offers[i]) done[other] = true;
    chosen.push(i);
  }
  return chosen;
}
`,
    },
    {
      name: 'Lets a job be done twice',
      js: `
function chooseOffers(jobs, offers) {
  const done = Array(jobs).fill(false), chosen = [];
  for (let job = 0; job < jobs; job++) {
    if (done[job]) continue;
    const i = offers.findIndex((offer) => offer.includes(job));
    if (i < 0) return [];
    for (const other of offers[i]) done[other] = true;
    chosen.push(i);
  }
  return chosen;
}
`,
    },
    {
      name: 'Leaves out a job that nobody offers',
      js: `
function chooseOffers(jobs, offers) {
  const done = Array.from({ length: jobs }, (_, job) => !offers.some((offer) => offer.includes(job))), chosen = [];
  function search() {
    let best = null;
    for (let job = 0; job < jobs; job++) {
      if (done[job]) continue;
      const fit = offers.flatMap((offer, i) => (offer.includes(job) && !offer.some((other) => done[other]) ? [i] : []));
      if (!best || fit.length < best.length) best = fit;
    }
    if (!best) return true;
    for (const i of best) {
      for (const job of offers[i]) done[job] = true;
      chosen.push(i);
      if (search()) return true;
      chosen.pop();
      for (const job of offers[i]) done[job] = false;
    }
    return false;
  }
  return search() ? chosen : [];
}
`,
    },
    {
      name: 'Puts jobs back in the order they were taken out',
      js: `
function chooseOffers(jobs, offers) {
  const heads = Array.from({ length: jobs + 1 }, (_, i) => i), chosen = [];
  const left = heads.map((i) => (i + jobs) % (jobs + 1)), right = heads.map((i) => (i + 1) % (jobs + 1));
  const up = [...heads], down = [...heads], jobOf = [...heads], offerOf = heads.map(() => -1), count = heads.map(() => 0);
  offers.forEach((offer, i) => {
    const first = up.length, size = offer.length;
    offer.forEach((job, j) => {
      const head = job + 1, node = first + j;
      left.push(first + (j + size - 1) % size); right.push(first + (j + 1) % size);
      up.push(up[head]); down.push(head);
      down[up[head]] = node; up[head] = node;
      jobOf.push(head); offerOf.push(i); count[head]++;
    });
  });
  function takeOut(head) {
    right[left[head]] = right[head]; left[right[head]] = left[head];
    for (let i = down[head]; i !== head; i = down[i]) for (let j = right[i]; j !== i; j = right[j]) { down[up[j]] = down[j]; up[down[j]] = up[j]; count[jobOf[j]]--; }
  }
  function putBack(head) {
    for (let i = up[head]; i !== head; i = up[i]) for (let j = left[i]; j !== i; j = left[j]) { down[up[j]] = up[down[j]] = j; count[jobOf[j]]++; }
    right[left[head]] = left[right[head]] = head;
  }
  function search() {
    let job = right[0];
    if (job === 0) return true;
    for (let i = job; i !== 0; i = right[i]) if (count[i] < count[job]) job = i;
    if (count[job] === 0) return false;
    takeOut(job);
    for (let node = down[job]; node !== job; node = down[node]) {
      chosen.push(offerOf[node]);
      for (let i = right[node]; i !== node; i = right[i]) takeOut(jobOf[i]);
      if (search()) return true;
      for (let i = right[node]; i !== node; i = right[i]) putBack(jobOf[i]);
      chosen.pop();
    }
    putBack(job);
    return false;
  }
  return search() ? chosen : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Collecting offers without going back', text: 'Large offers look good, but one of them can push out the only offer for a job. Every choice has to be open to change.', wrong: 'Takes the largest offer that still fits', shows: { jobs: 3, offers: [[0, 1], [0], [1, 2]] } },
    { title: 'Putting back in the wrong order', text: 'Jobs are taken out from left to right, so they come back from right to left, and inside a job from the bottom to the top. Otherwise an offer returns while another of its jobs is still out, and the counts are wrong from then on.', wrong: 'Puts jobs back in the order they were taken out', shows: { jobs: 7, offers: [[0, 3, 5], [1], [2, 3, 4], [2, 4, 6], [3, 4, 5], [0, 4], [0, 4, 6]] } },
    { title: 'Working on the jobs in their order', text: 'It is right, but it can take for ever. A job that nobody can do any more should be noticed at once, not after all the others have been tried in every way.' },
    { title: 'Clearing the arrows of a node that leaves', text: 'It looks tidy to set them to nothing. But they are all the node needs to find its place again. Only the neighbours change when it leaves.' },
    { title: 'Confusing “at least once” with “exactly once”', text: 'If jobs may be done twice, it is another question, and the offers that overlap must not be thrown out.', wrong: 'Lets a job be done twice', shows: { jobs: 3, offers: [[0, 1], [1, 2], [0, 2]] } },
  ],
  questions: [
    { q: 'How does a number puzzle become such a table?', a: 'One row for each “digit d in field f”. The columns are all rules: each field has one digit, and each digit stands once in every row, every column and every block. For 9 by 9 fields these are 729 rows and 324 columns. The given digits are rows that are chosen from the start.' },
    { q: 'Is there a way that is always fast?', a: 'Nobody knows one. The question belongs to a family of hard ones: a fast way for it would solve all of them. What helps in practice is to notice dead ends early.' },
    { q: 'How do I count all solutions?', a: 'Do not stop at the first one. When no job is left, add one and turn back as if it had failed. The net is then complete again at the end.' },
    { q: 'What if some jobs may stay undone?', a: 'Keep their heads out of the ring of heads. They are never picked as the next job, but as soon as an offer does one of them, the others that want it still slip out.' },
    { q: 'Would bits do the same without any links?', a: 'For 40 jobs, yes: go through the offers that are left and keep those that share no bit. Each step then costs a walk over all of them. The net touches only what really changes, which pays off when the table is large and thin.' },
  ],
  related: ['fill-a-number-puzzle', 'smallest-team-with-all-skills', 'place-n-queens', 'list-in-levels'],
}
