"""Grid worlds for the references of Q-learning and SARSA: the rules written down a second time, as one matrix, and the exact values by linear algebra."""
import numpy as np

KINDS = {'.': 'free', '#': 'wall', 'S': 'start', 'G': 'goal', 'C': 'cliff', 'O': 'hole', '~': 'ice', '^': 'wind', 'A': 'gale'}
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]                   # up, right, down, left as (row, column)
CLIFF = ['............', '............', '............', 'SCCCCCCCCCCG']
WINDY = ['...^^^AA^.'] * 3 + ['S..^^^AG^.'] + ['...^^^AA^.'] * 3
ICE = ['S~~~', '~O~O', '~~~O', 'O~~G']
MAZE = ['S..#......#...', '.#.#.####.#.#.', '.#...#..#...#.', '.#####..#####.', '.......##.....', '.####.#...###.', '.#..#.#.#.#...', '.#.##...#.#.#.', '...#..###...#G']


class Grid:
    def __init__(self, rows, step=-1, goal=-1, cliff=-100, hole=-100, slip=0.0, icy_start=False, most=500):
        h, w = len(rows), len(rows[0])
        self.rows, self.h, self.w, self.n, self.most = rows, h, w, h * w, most
        self.world = {'world': {'id': 'test', 'title': 'Test', 'about': '', 'kind': 'grid', 'w': w, 'h': h, 'kinds': [KINDS[c] for c in ''.join(rows)],
                                'rewards': {'step': step, 'goal': goal, 'cliff': cliff, 'hole': hole}, 'slip': slip, 'icyStart': icy_start, 'most': most, 'draw': False, 'discount': 1}}
        text = ''.join(rows)
        self.start, self.goal = text.index('S'), text.index('G')
        self.P, self.r, self.win = np.zeros((self.n * 4, self.n)), np.zeros(self.n * 4), np.zeros(self.n * 4)    # where a pair leads when the run goes on, what it pays, how often it ends at the goal
        free = lambda y, x: 0 <= y < h and 0 <= x < w and rows[y][x] != '#'
        for s, c in enumerate(text):
            if c in '#GOC':
                continue
            for a in range(4):
                turns = [(a, 1 - slip), ((a + 1) % 4, slip / 2), ((a + 3) % 4, slip / 2)] if slip and (c == '~' or (icy_start and c == 'S')) else [(a, 1)]
                for move, chance in turns:
                    y, x = divmod(s, w)
                    dy, dx = MOVES[move]
                    if free(y, x + dx):
                        x += dx
                    for one in [int(np.sign(dy - {'^': 1, 'A': 2}.get(c, 0)))] * abs(dy - {'^': 1, 'A': 2}.get(c, 0)):
                        if not free(y + one, x):
                            break
                        y += one
                    to, kind = y * w + x, rows[y][x]
                    self.r[s * 4 + a] += chance * {'C': cliff, 'O': hole, 'G': goal}.get(kind, step)
                    self.win[s * 4 + a] += chance * (kind == 'G')
                    if kind not in 'GO':
                        self.P[s * 4 + a, self.start if kind == 'C' else to] += chance
        seen, todo = {self.start}, [self.start]
        while todo:
            for to in np.flatnonzero(self.P.reshape(self.n, 4, self.n)[todo.pop()].sum(0)):
                if to not in seen:
                    seen.add(int(to))
                    todo.append(int(to))
        self.seen = np.array(sorted(seen))

    def only_seen(self, Q):
        out = np.zeros((self.n, 4))
        out[self.seen] = Q.reshape(self.n, 4)[self.seen]
        return out

    def worth(self, pi, gamma):
        """Q of a behaviour pi[cell, move]: the linear system (I - gamma P_pi) V = r_pi on the cells that can be reached."""
        keep = self.seen
        Ppi = np.einsum('sa,sat->st', pi, self.P.reshape(self.n, 4, self.n))[np.ix_(keep, keep)]
        rpi = (pi * self.r.reshape(self.n, 4)).sum(1)[keep]
        V = np.zeros(self.n)
        V[keep] = np.linalg.solve(np.eye(len(keep)) - gamma * Ppi, rpi)
        return self.only_seen(self.r + gamma * self.P @ V)

    def best(self, gamma, eps=0.0):
        """The best behaviour that makes a random move with chance eps: the Bellman equation repeated until it holds."""
        V = np.zeros(self.n)
        for _ in range(200000):
            Q = self.only_seen(self.r + gamma * self.P @ V)
            new = (1 - eps) * Q.max(1) + eps * Q.mean(1)
            if np.abs(new - V).max() < 1e-13 * (1 + np.abs(new).max()):
                break
            V = new
        return Q

    def soft(self, Q, eps):
        pi = np.full((self.n, 4), eps / 4)
        near = Q >= Q.max(1, keepdims=True) - 1e-9 * (1 + np.abs(Q.max(1, keepdims=True)))
        pi[np.arange(self.n), near.argmax(1)] += 1 - eps
        return pi

    def play(self, pi):
        """What one run of at most `most` moves pays on average, and how often it reaches the goal."""
        m, pay, goal = np.zeros(self.n), 0.0, 0.0
        m[self.start] = 1
        for _ in range(self.most):
            q = (m[:, None] * pi).ravel()
            pay, goal, m = pay + q @ self.r, goal + q @ self.win, q @ self.P
        return pay, goal


def worlds():
    return {'cliff': Grid(CLIFF), 'windy': Grid(WINDY), 'maze': Grid(MAZE, slip=0.3), 'ice': Grid(ICE, step=0, goal=1, hole=0, cliff=0, slip=2 / 3, icy_start=True, most=100)}
