# Layers of waves as a moving plot. Needs numpy and matplotlib: pip install numpy matplotlib
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.animation import FuncAnimation

SHAPE = "sine"  # sine, triangle, square or sawtooth
AMPLITUDE = 90  # from the middle to the top
FREQUENCY = 2  # more is narrower waves
SPEED = 1.5
LAYERS = 3  # up to 5
COLOR = "#22d3ee"
BACKGROUND = "#0a0a1a"
GRID = True

# A shape gets how far the wave is through its turn, 0 to 1, and gives its height, -1 to 1.
SHAPES = {
    "sine": lambda turn: np.sin(2 * np.pi * turn),
    "triangle": lambda turn: np.abs(4 * turn - 2) - 1,
    "square": lambda turn: np.where(turn < 0.5, 0.8, -0.8),
    "sawtooth": lambda turn: 2 * turn - 1,
}
WIDTH, HEIGHT = 1000, 560
x = np.arange(0, WIDTH + 2, 2)


def heights(i, time):
    """Layer i at a moment: lower, narrower and a little ahead of the one before."""
    phase = x * 0.02 * FREQUENCY * (1 + i * 0.3) + time + i * 0.5
    return AMPLITUDE * (1 - i * 0.2) * SHAPES[SHAPE](phase / (2 * np.pi) % 1)


figure, axes = plt.subplots(figsize=(10, 5.6), facecolor=BACKGROUND)
figure.subplots_adjust(0, 0, 1, 1)
axes.set(xlim=(0, WIDTH), ylim=(HEIGHT / 2, -HEIGHT / 2))  # y grows downwards, as on a screen
axes.axis("off")
if GRID:
    axes.vlines(range(0, WIDTH, 40), -HEIGHT, HEIGHT, color="white", alpha=0.04, linewidth=1)
    axes.hlines(range(-HEIGHT // 2, HEIGHT // 2, 40), 0, WIDTH, color="white", alpha=0.04, linewidth=1)
    axes.axhline(0, color="white", alpha=0.1, linewidth=1)

lines, areas = [], []
for i in range(LAYERS):
    opacity = 1 - i * 0.18
    # A wide pale line under the thin one is the glow.
    glow, line = (axes.plot(x, heights(i, 0), color=COLOR, alpha=a, linewidth=w)[0]
                  for a, w in ((0.15 * opacity, 9), (opacity, 2.5 - i * 0.5)))
    lines.append((glow, line))
    areas += axes.fill(x, x * 0, color=COLOR, alpha=0.1 * opacity, linewidth=0)


def draw(frame):
    for i, (glow, line) in enumerate(lines):
        y = heights(i, frame / 30 * 1.2 * SPEED)
        glow.set_ydata(y)
        line.set_ydata(y)
        # Down the right side and back along the bottom closes the area below the wave.
        areas[i].set_xy([*zip(x, y), (WIDTH, HEIGHT), (0, HEIGHT)])


# Without a name it would be thrown away at once and nothing would move.
animation = FuncAnimation(figure, draw, interval=1000 / 30, cache_frame_data=False)
plt.show()
