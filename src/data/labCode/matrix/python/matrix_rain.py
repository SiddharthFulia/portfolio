# Glyphs that fall like rain through your terminal, until you press a key.
# Python has all it needs. Only on Windows, once: pip install windows-curses
import curses
import random

COLOR = "#00ff41"  # of the trails, the tips are white
SPEED = 20  # rows a second

# Half-width katakana: the usual ones take two cells each and would push the columns apart.
GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def nearest(color):
    """The terminal's own number for the colour that comes closest to a hex colour."""
    parts = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    if curses.COLORS < 256:
        return sum(1 << i for i, part in enumerate(parts) if part > 127)
    # The numbers from 16 to 231 are a cube: six steps of red, of green and of blue.
    red, green, blue = (max(0, (part - 35) // 40) for part in parts)
    return 16 + 36 * red + 6 * green + blue


def rain(screen):
    curses.curs_set(0)
    curses.use_default_colors()
    curses.init_pair(1, nearest(COLOR), -1)
    trail = curses.color_pair(1)
    drops = []  # one per column: the row of its tip and the length of its trail

    def put(row, column, glyph, look=0):
        if 0 <= row < height:
            screen.addstr(row, column, glyph, look)

    # Waiting for a key is the clock as well: getch gives up after the time of one row.
    screen.timeout(round(1000 / SPEED))
    while screen.getch() in (-1, curses.KEY_RESIZE):
        height, width = screen.getmaxyx()
        # The last column stays empty, because curses fails in the bottom right corner.
        del drops[width - 1:]
        while len(drops) < width - 1:
            drops.append((random.randint(-height, 0), random.randint(height // 3, height)))

        for column, (row, length) in enumerate(drops):
            # A trail is hundreds of cells, but only these four change when it falls one row.
            put(row, column, random.choice(GLYPHS), curses.A_BOLD)
            put(row - 1, column, random.choice(GLYPHS), trail)
            put(row - length // 2, column, random.choice(GLYPHS), trail | curses.A_DIM)
            put(row - length, column, " ")
            gone = row - length > height
            drops[column] = (random.randint(-height // 2, 0), length) if gone else (row + 1, length)


curses.wrapper(rain)
