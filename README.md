# Sudoku Master — Refactored Python Flask Game

I used GitHub Copilot to refactor and extend this Sudoku game with a modern
split-panel UI, a robust puzzle engine, and a full set of new gameplay features.
The project is built with a Python Flask backend and a vanilla JavaScript
frontend (no frameworks required).

---

## Getting Started

Follow these instructions to get a copy of the project up and running on your
local machine.

### Dependencies

```
- Modern web browser (Chrome, Firefox, Edge, etc.)
- Python 3.8 or higher
```

### Installation

1. Fork this repository to your GitHub account.
   (Use the **Fork** button on the top-right corner of the repository page.)

2. Clone this repository to your local machine.

   ```bash
   git clone https://github.com/priyanshuparewa-cmky/Github-Repository-python.git
   ```

3. Open a terminal window and navigate to the `Github-Repository-python/starter`
   directory.

   ```bash
   cd Github-Repository-python/starter
   ```

   > **Hint:** If you get stuck anywhere in the set up, ask Copilot for help.

4. Create a Python virtual environment and activate it
   (optional but highly recommended).

   **macOS / Linux:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

   **Windows:**
   ```bash
   python -m venv .venv
   .venv\Scripts\activate
   ```

5. Install required Python packages.

   ```bash
   pip install -r requirements.txt
   ```

6. Run the Flask app.

   ```bash
   python app.py
   ```

7. Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your browser.

---

## Project Structure

```
starter/
├── app.py              ← Flask server (API routes)
├── board.py            ← Sudoku puzzle engine
├── requirements.txt    ← Python dependencies
├── templates/
│   └── index.html      ← Game HTML page
└── static/
    ├── sudoku.css      ← Styles and theme
    └── sudoku.js       ← Frontend game logic
```

---

## Features Implemented

- **Graceful error handling** — all API errors return a clean JSON message;
  no raw stack traces are ever shown to the user.
- **Unique-solution puzzle generator** — the engine (`board.py`) uses a
  diagonal-seed strategy combined with backtracking and a uniqueness check
  to guarantee every puzzle has exactly one solution.
- **Timer** — starts automatically when a new puzzle loads and stops when
  the puzzle is solved.
- **Solution checker with event delegation** — a single event listener on the
  board element handles all 81 cells; correct cells turn green and wrong
  cells turn red.
- **Difficulty selector** — Easy / Medium / Hard pill buttons; changing the
  level immediately starts a new puzzle.
- **Hint feature** — reveals one random blank cell in a distinct amber colour
  so it is clearly different from given clues and player entries.
- **Check puzzle button** — compares the current board against the stored
  solution and highlights every incorrect cell.
- **Immediate feedback on input** — live conflict detection runs client-side
  on every keystroke and marks duplicate digits in the same row, column, or
  box with an orange border.
- **Top 10 leaderboard in localStorage** — stores player name, time taken,
  hints used, and difficulty level; sorted by fastest time.
- **Responsive design** — works on desktop and mobile; fluid cell sizes using
  CSS `clamp()`; buttons stack vertically on narrow screens.
- **Accessible, appealing colours** — warm coral accent on a cream/slate
  palette; full dark mode available via the 🌙 toggle button.
- **Congratulatory dialog** — a native `<dialog>` element celebrates the
  solved puzzle, shows the final time and hint count, and asks for the
  player's name before saving to the leaderboard.

---

## API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/` | GET | Serves the game page |
| `/game/start?level=medium` | GET | Returns a new puzzle grid |
| `/game/submit` | POST | Validates the submitted board |
| `/game/clue` | POST | Reveals one hint cell |
