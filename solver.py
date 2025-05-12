from sudoku import Sudoku

board = [
    [8, 9, 5, 4, 7, 0, 3, 6, 1],
    [2, 0, 7, 3, 6, 1, 0, 0, 5],
    [3, 0, 6, 8, 0, 0, 9, 2, 7],
    [4, 0, 2, 0, 9, 0, 0, 1, 3],
    [0, 3, 9, 0, 4, 8, 0, 0, 6],
    [6, 0, 1, 2, 3, 0, 0, 5, 9],
    [0, 2, 4, 9, 1, 5, 6, 0, 8],
    [1, 6, 8, 7, 0, 3, 5, 9, 4],
    [9, 5, 0, 6, 0, 4, 7, 0, 2]
]

puzzle = Sudoku(3, 3, board=board)  # 3x3 grid size, which creates a 9x9 puzzle

print(puzzle) 

solution = puzzle.solve()
print(solution)