"""Take one random step from the center of a three-by-three room."""

import random

moves = {
    "up": (-1, 0),
    "down": (1, 0),
    "left": (0, -1),
    "right": (0, 1),
}

row, column = 1, 1
action = random.choice(list(moves))
row_change, column_change = moves[action]
print(f"Start: {(row, column)} | Action: {action}")
row += row_change
column += column_change
print(f"Finish: {(row, column)}")
