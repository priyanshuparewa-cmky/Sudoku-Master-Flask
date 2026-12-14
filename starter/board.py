"""Sudoku puzzle engine with unique-solution generation and validation."""

import copy
import random
from typing import List, Optional, Tuple

SIZE = 9
EMPTY = 0
DIFFICULTY_CLUES = {
    "easy": 45,
    "medium": 34,
    "hard": 26,
}


def digit_fits(board: List[List[int]], row: int, col: int, num: int) -> bool:
    """Return True if placing `num` at (row, col) violates no Sudoku rule."""
    if any(board[row][c] == num for c in range(SIZE)):
        return False
    if any(board[r][col] == num for r in range(SIZE)):
        return False
    box_row, box_col = (row // 3) * 3, (col // 3) * 3
    for r in range(box_row, box_row + 3):
        for c in range(box_col, box_col + 3):
            if board[r][c] == num:
                return False
    return True


def _find_empty(board: List[List[int]]) -> Optional[Tuple[int, int]]:
    """Return the first empty (row, col) cell or None if board is full."""
    for r in range(SIZE):
        for c in range(SIZE):
            if board[r][c] == EMPTY:
                return r, c
    return None


def _seed_diagonal_boxes(board: List[List[int]]) -> None:
    """Fill the three independent diagonal 3x3 boxes with shuffled digits 1-9."""
    for box_start in (0, 3, 6):
        digits = list(range(1, SIZE + 1))
        random.shuffle(digits)
        idx = 0
        for r in range(box_start, box_start + 3):
            for c in range(box_start, box_start + 3):
                board[r][c] = digits[idx]
                idx += 1


def _solve_random(board: List[List[int]]) -> bool:
    """Fill `board` in-place using randomized backtracking."""
    pos = _find_empty(board)
    if pos is None:
        return True
    row, col = pos
    digits = list(range(1, SIZE + 1))
    random.shuffle(digits)
    for num in digits:
        if digit_fits(board, row, col, num):
            board[row][col] = num
            if _solve_random(board):
                return True
            board[row][col] = EMPTY
    return False


def _count_ways(board: List[List[int]], limit: int = 2) -> int:
    """Count valid solutions up to `limit` to verify puzzle uniqueness."""
    pos = _find_empty(board)
    if pos is None:
        return 1
    row, col = pos
    total = 0
    for num in range(1, SIZE + 1):
        if digit_fits(board, row, col, num):
            board[row][col] = num
            total += _count_ways(board, limit - total)
            board[row][col] = EMPTY
            if total >= limit:
                return total
    return total


def new_puzzle(
    level: str = "medium",
    force_clues: Optional[int] = None,
) -> Tuple[List[List[int]], List[List[int]]]:
    """Generate a `(puzzle, solution)` pair with a guaranteed unique solution."""
    normalized = level.lower().strip()
    if normalized not in DIFFICULTY_CLUES:
        raise ValueError(f"Unsupported difficulty level: {level}")

    target_clues = force_clues if force_clues is not None else DIFFICULTY_CLUES[normalized]
    target_clues = max(17, min(81, int(target_clues)))

    solution = [[EMPTY for _ in range(SIZE)] for _ in range(SIZE)]
    _seed_diagonal_boxes(solution)
    _solve_random(solution)

    puzzle = copy.deepcopy(solution)
    positions = [(r, c) for r in range(SIZE) for c in range(SIZE)]
    random.shuffle(positions)

    clues_remaining = SIZE * SIZE
    for row, col in positions:
        if clues_remaining <= target_clues:
            break
        backup = puzzle[row][col]
        puzzle[row][col] = EMPTY
        if _count_ways(copy.deepcopy(puzzle), limit=2) != 1:
            puzzle[row][col] = backup
        else:
            clues_remaining -= 1

    return puzzle, solution


def wrong_cells(
    submitted: List[List[int]],
    solution: List[List[int]],
) -> List[List[int]]:
    """Return `[row, col]` pairs where a non-empty cell disagrees with `solution`."""
    errors: List[List[int]] = []
    for r in range(SIZE):
        for c in range(SIZE):
            val = submitted[r][c]
            if val != EMPTY and val != solution[r][c]:
                errors.append([r, c])
    return errors


def verify_board(board: List[List[int]]) -> bool:
    """Return True if `board` is a complete, valid 9x9 Sudoku solution."""
    if not isinstance(board, list) or len(board) != SIZE:
        return False
    expected = set(range(1, SIZE + 1))
    for row in board:
        if not isinstance(row, list) or len(row) != SIZE or set(row) != expected:
            return False
    for c in range(SIZE):
        if {board[r][c] for r in range(SIZE)} != expected:
            return False
    for br in range(0, SIZE, 3):
        for bc in range(0, SIZE, 3):
            box = {board[r][c] for r in range(br, br + 3) for c in range(bc, bc + 3)}
            if box != expected:
                return False
    return True
