"""Flask server for Sudoku Master."""

import random
from typing import Any, Dict, List, Optional, Tuple
from flask import Flask, jsonify, render_template, request
import board as sudoku_board

sudoku_app = Flask(__name__)

_game_state: Dict[str, Any] = {
    "puzzle": None,
    "solution": None,
    "level": "medium",
    "hints_used": 0,
}


def _json_error(message: str, status: int = 400) -> Tuple[Any, int]:
    """Return a consistent JSON error envelope."""
    return jsonify({"ok": False, "message": message}), status


def _is_valid_grid(grid: Any) -> bool:
    """Validate that `grid` is a 9x9 matrix of integers 0-9."""
    if not isinstance(grid, list) or len(grid) != sudoku_board.SIZE:
        return False
    for row in grid:
        if not isinstance(row, list) or len(row) != sudoku_board.SIZE:
            return False
        for val in row:
            if not isinstance(val, int) or isinstance(val, bool) or not (0 <= val <= 9):
                return False
    return True


@sudoku_app.route("/", methods=["GET"])
def index():
    """Serve the Sudoku Master game page."""
    return render_template("index.html")


@sudoku_app.route("/game/start", methods=["GET"])
def start_game():
    """Create and store a new puzzle for the requested difficulty level."""
    level = request.args.get("level", "medium").strip().lower()
    if level not in sudoku_board.DIFFICULTY_CLUES:
        return _json_error("Invalid difficulty level. Choose easy, medium, or hard.", 400)

    puzzle, solution = sudoku_board.new_puzzle(level)
    _game_state["puzzle"] = puzzle
    _game_state["solution"] = solution
    _game_state["level"] = level
    _game_state["hints_used"] = 0

    return jsonify({"ok": True, "level": level, "puzzle": puzzle})


@sudoku_app.route("/game/submit", methods=["POST"])
def submit_board():
    """Validate a submitted board against the active puzzle solution."""
    if _game_state["solution"] is None:
        return _json_error("No active game in progress. Start a new game first.", 400)

    payload = request.get_json(silent=True) or {}
    if "board" not in payload:
        return _json_error("Missing 'board' field in request body.", 400)

    submitted = payload["board"]
    if not _is_valid_grid(submitted):
        return _json_error("Board must be a 9x9 grid of integers from 0 to 9.", 400)

    solution = _game_state["solution"]
    errors = sudoku_board.wrong_cells(submitted, solution)
    has_blanks = any(val == sudoku_board.EMPTY for row in submitted for val in row)
    complete = (not has_blanks) and (len(errors) == 0) and sudoku_board.verify_board(submitted)

    return jsonify({
        "ok": True,
        "complete": complete,
        "errors": errors,
        "hints_used": _game_state["hints_used"],
    })


@sudoku_app.route("/game/clue", methods=["POST"])
def get_clue():
    """Reveal one blank cell from the active puzzle solution."""
    if _game_state["solution"] is None:
        return _json_error("No active game in progress. Start a new game first.", 400)

    payload = request.get_json(silent=True) or {}
    current_board: Optional[List[List[int]]] = payload.get("board", _game_state["puzzle"])
    if not _is_valid_grid(current_board):
        return _json_error("Board must be a 9x9 grid of integers from 0 to 9.", 400)

    blanks = [
        (r, c)
        for r in range(sudoku_board.SIZE)
        for c in range(sudoku_board.SIZE)
        if current_board[r][c] == sudoku_board.EMPTY
    ]
    if not blanks:
        return _json_error("No empty cells remain to reveal a hint.", 400)

    row, col = random.choice(blanks)
    value = _game_state["solution"][row][col]
    _game_state["hints_used"] += 1

    return jsonify({
        "ok": True,
        "row": row,
        "col": col,
        "value": value,
        "hints_used": _game_state["hints_used"],
    })


@sudoku_app.errorhandler(Exception)
def handle_unexpected_error(err: Exception):
    """Return clean JSON on unexpected server errors without stack traces."""
    return _json_error("An unexpected server error occurred.", 500)


if __name__ == "__main__":
    sudoku_app.run(debug=True)
