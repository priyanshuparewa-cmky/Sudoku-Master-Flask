# GitHub Copilot Instructions — Sudoku Master

## Project Overview

I built **Sudoku Master**, a browser-based puzzle game using Python Flask
as the backend API server and plain HTML/CSS/JavaScript for the frontend.
The backend lives in two files: `board.py` (all puzzle maths) and `app.py`
(all Flask routes and request handling).  The frontend uses `sudoku.css`
for a warm coral-and-slate visual theme and `sudoku.js` — a class-based
script organised around a single `SudokuGame` controller — for all DOM
manipulation and network communication.

I refactored a simple monolithic starting point into this modular structure
while adding a full set of new features including difficulty levels, a hint
system, live conflict highlighting, a stopwatch, a win-celebration dialog,
and a persistent top-10 leaderboard.

---

## My Coding Conventions

| Convention | My choice |
|---|---|
| Python modules | lowercase, underscores (`board.py`, `app.py`) |
| Python functions | snake_case, verb-first (`new_puzzle`, `digit_fits`, `verify_board`) |
| Flask instance name | `sudoku_app` (not the default `app`) |
| API URL prefix | `/game/` — all data endpoints live under this namespace |
| JSON success shape | always includes `"ok": true` on success |
| JSON error shape | `{ "ok": false, "message": "…" }` + HTTP 400 or 500 |
| JS architecture | one class (`SudokuGame`) owns all state; no global mutable vars |
| JS function naming | camelCase, verb-first (`_buildBoard`, `_selectCell`, `_tickClock`) |
| CSS class names | kebab-case (`.num-key`, `.win-stat-line`, `.lb-empty`) |
| CSS variables | all colours and sizes in `:root`; dark theme overrides in `[data-theme="dark"]` |

---

## Feature Requirements

### Puzzle Engine (`board.py`)

- **`new_puzzle(level, force_clues)`** — generates a valid, fully-solved grid
  by seeding the three diagonal 3×3 boxes independently (they share no rows
  or columns, so each can be filled in isolation without constraint checks),
  then completing the rest with `_solve_random`.  Cells are removed one at a
  time; each removal is only kept if `_count_ways` confirms the puzzle still
  has exactly one solution.
- **Difficulty targets** — Easy: 45 clues, Medium: 34, Hard: 26.
- **`wrong_cells(submitted, solution)`** — returns every (row, col) where the
  player's non-empty entry disagrees with the answer.
- **`verify_board(board)`** — confirms a complete board is a valid Sudoku
  (all rows, columns, and boxes contain 1–9 without repetition).

### Flask Server (`app.py`)

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | Serve the game page |
| `/game/start` | GET | New puzzle; query param `level=easy|medium|hard` |
| `/game/submit` | POST | Validate board; body `{ "board": [[…]] }` |
| `/game/clue` | POST | Reveal one random blank cell |

All error responses follow `{ "ok": false, "message": "…" }`.

### Frontend (`sudoku.js`)

- **Cell selection + peer highlighting** — clicking a cell selects it and
  tints every cell in the same row, column, and 3×3 box.
- **Arrow-key navigation** — Up/Down/Left/Right moves selection between cells
  without a mouse.
- **Number-pad input** — clicking a numpad button enters that digit into the
  currently selected cell (works on touch screens too).
- **Live conflict detection** — pure client-side; scans rows, columns, and
  boxes for duplicates after every keystroke and applies a red border instantly,
  with no server round-trip.
- **Stopwatch** — starts on new game, stops on puzzle completion.
- **Hint counter** — tracked per game session; displayed in the win dialog.
- **Win dialog** — uses the native HTML `<dialog>` element; shows time, level,
  and hints used; prompts for a name before saving.
- **Top-10 leaderboard** — persisted in `localStorage` under a versioned key;
  sorted by time ascending; columns: rank, name, time, level, hints.
- **Dark / light theme** — toggled by a header button; preference persisted
  in `localStorage`.

---

## Constraints Copilot Must Follow

- **Keep Flask** as the server framework — no FastAPI, Starlette, or Django.
- **`_game_state` dict** is the only server-side storage — no database or
  Redis for this single-player local app.
- **Do not alter** CSS custom properties outside the `:root` and
  `[data-theme="dark"]` blocks.
- **Do not add global mutable variables** in `sudoku.js` — all state must
  live inside the `SudokuGame` instance.
- **Prefer small functions** — aim for ≤ 30 lines each; extract helpers
  rather than writing long chains of logic.

---

## Testing Expectations

Copilot should suggest **pytest** unit tests alongside any new backend logic.
Tests should cover:

- `board.new_puzzle('easy')` returns a puzzle with exactly one solution
- `board.verify_board(solution)` returns `True` for a valid grid
- `GET /game/start?level=hard` returns HTTP 200 with `ok: true` and a 9×9 grid
- `POST /game/submit` with the correct solution returns `{ complete: true, errors: [] }`
- `POST /game/submit` with deliberate mistakes returns the expected wrong-cell list
- `POST /game/submit` with no active game returns HTTP 400
- `POST /game/submit` with a missing `board` key returns HTTP 400
- `POST /game/clue` when all cells are filled returns HTTP 400