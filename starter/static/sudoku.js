class SudokuGame {
  constructor() {
    this.boardEl = document.getElementById("sudoku-board");
    this.statusEl = document.getElementById("status-message");
    this.timerEl = document.getElementById("timer");
    this.hintEl = document.getElementById("hint-count");
    this.leaderboardEl = document.getElementById("leaderboard-body");
    this.winDialog = document.getElementById("win-dialog");
    this.winForm = document.getElementById("win-form");
    this.playerNameInput = document.getElementById("player-name");
    this.leaderboardKey = "sudoku-master-leaderboard-v1";
    this.themeKey = "sudoku-theme";

    this.level = "medium";
    this.puzzle = [];
    this.board = [];
    this.clueCells = new Set();
    this.selected = null;
    this.seconds = 0;
    this.hintsUsed = 0;
    this.clockId = null;
    this.solved = false;

    this._bindEvents();
    this._renderLeaderboard();
    this.startNewGame(this.level);
  }

  _bindEvents() {
    this.boardEl.addEventListener("click", (e) => {
      const cell = e.target.closest(".cell");
      if (!cell) return;
      this._selectCell(Number(cell.dataset.row), Number(cell.dataset.col));
    });

    document.addEventListener("keydown", (e) => {
      if (this.winDialog.open) return;
      if (!this.selected) return;
      const { row, col } = this.selected;

      if (e.key >= "1" && e.key <= "9") {
        e.preventDefault();
        this._enterDigit(Number(e.key));
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        e.preventDefault();
        this._enterDigit(0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this._selectCell((row + 8) % 9, col);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this._selectCell((row + 1) % 9, col);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this._selectCell(row, (col + 8) % 9);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this._selectCell(row, (col + 1) % 9);
      }
    });

    document.getElementById("numpad").addEventListener("click", (e) => {
      const key = e.target.closest(".num-key");
      if (!key) return;
      this._enterDigit(Number(key.dataset.value));
    });

    document.querySelector(".difficulty-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      document.querySelectorAll(".pill-btn").forEach((el) => el.classList.remove("is-active"));
      btn.classList.add("is-active");
      this.startNewGame(btn.dataset.level);
    });

    document.getElementById("btn-new").addEventListener("click", () => this.startNewGame(this.level));
    document.getElementById("btn-check").addEventListener("click", () => this._checkPuzzle());
    document.getElementById("btn-clue").addEventListener("click", () => this._requestClue());
    document.getElementById("theme-toggle").addEventListener("click", () => this._toggleTheme());

    this.winDialog.addEventListener("close", () => {
      const action = this.winDialog.returnValue;
      this.winDialog.returnValue = "";
      if (action === "save") {
        const name = this.playerNameInput.value.trim() || "Player";
        this._saveScore(name);
      }
      this.playerNameInput.value = "";
    });
  }

  async startNewGame(level) {
    this.level = level;
    this.solved = false;
    this.selected = null;
    this.clueCells.clear();
    this.hintsUsed = 0;
    this.hintEl.textContent = "0";
    this._setStatus("Loading new puzzle...");

    try {
      const res = await fetch(`/game/start?level=${encodeURIComponent(level)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        this._setStatus(data.message || "Unable to start game.");
        return;
      }
      this.puzzle = data.puzzle;
      this.board = data.puzzle.map((row) => [...row]);
      this._buildBoard();
      this._startClock();
      this._setStatus(`Playing ${level.toUpperCase()} difficulty.`);
    } catch (_) {
      this._setStatus("Network error while starting puzzle.");
    }
  }

  _buildBoard() {
    this.boardEl.innerHTML = "";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        const val = this.board[r][c];
        if (val !== 0) {
          cell.textContent = String(val);
        }
        if (this.puzzle[r][c] !== 0) {
          cell.classList.add("is-given");
        }
        this.boardEl.appendChild(cell);
      }
    }
    this._refreshHighlights();
  }

  _selectCell(row, col) {
    this.selected = { row, col };
    this._refreshHighlights();
  }

  _enterDigit(digit) {
    if (!this.selected || this.solved) return;
    const { row, col } = this.selected;
    if (this.puzzle[row][col] !== 0 || this.clueCells.has(`${row},${col}`)) {
      return;
    }

    this.board[row][col] = digit;
    const cell = this._getCellEl(row, col);
    cell.textContent = digit === 0 ? "" : String(digit);
    cell.classList.remove("is-correct", "is-wrong");

    this._detectConflicts();
    if (this._isBoardFull()) {
      this._checkPuzzle();
    }
  }

  _detectConflicts() {
    const conflicts = new Set();
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = this.board[r][c];
        if (val === 0) continue;
        for (let k = 0; k < 9; k++) {
          if (k !== c && this.board[r][k] === val) conflicts.add(`${r},${c}`);
          if (k !== r && this.board[k][c] === val) conflicts.add(`${r},${c}`);
        }
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let rr = br; rr < br + 3; rr++) {
          for (let cc = bc; cc < bc + 3; cc++) {
            if ((rr !== r || cc !== c) && this.board[rr][cc] === val) {
              conflicts.add(`${r},${c}`);
            }
          }
        }
      }
    }

    this.boardEl.querySelectorAll(".cell").forEach((cell) => {
      const key = `${cell.dataset.row},${cell.dataset.col}`;
      cell.classList.toggle("has-conflict", conflicts.has(key));
    });
  }

  async _checkPuzzle() {
    if (this.solved) return;
    try {
      const res = await fetch("/game/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board: this.board }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        this._setStatus(data.message || "Could not validate board.");
        return;
      }

      const errorSet = new Set(data.errors.map(([r, c]) => `${r},${c}`));
      this.boardEl.querySelectorAll(".cell").forEach((cell) => {
        const r = Number(cell.dataset.row);
        const c = Number(cell.dataset.col);
        cell.classList.remove("is-correct", "is-wrong");
        if (this.board[r][c] !== 0 && this.puzzle[r][c] === 0 && !this.clueCells.has(`${r},${c}`)) {
          cell.classList.add(errorSet.has(`${r},${c}`) ? "is-wrong" : "is-correct");
        }
      });

      if (data.complete) {
        this.solved = true;
        this._stopClock();
        this._setStatus("Solved! Great job.");
        document.getElementById("win-time").textContent = this._formatTime(this.seconds);
        document.getElementById("win-level").textContent = this.level.toUpperCase();
        document.getElementById("win-hints").textContent = String(this.hintsUsed);
        this.winDialog.showModal();
      } else if (data.errors.length > 0) {
        this._setStatus(`${data.errors.length} cell(s) need another look.`);
      } else {
        this._setStatus("Everything entered so far looks good!");
      }
    } catch (_) {
      this._setStatus("Network error while checking puzzle.");
    }
  }

  async _requestClue() {
    if (this.solved) return;
    try {
      const res = await fetch("/game/clue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board: this.board }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        this._setStatus(data.message || "No hint available.");
        return;
      }

      const { row, col, value, hints_used: hintsUsed } = data;
      this.board[row][col] = value;
      this.clueCells.add(`${row},${col}`);
      this.hintsUsed = hintsUsed;
      this.hintEl.textContent = String(hintsUsed);

      const cell = this._getCellEl(row, col);
      cell.textContent = String(value);
      cell.classList.remove("is-wrong", "is-correct");
      cell.classList.add("is-clue");
      this._detectConflicts();
      this._selectCell(row, col);

      if (this._isBoardFull()) {
        this._checkPuzzle();
      }
    } catch (_) {
      this._setStatus("Network error while fetching hint.");
    }
  }

  _refreshHighlights() {
    this.boardEl.querySelectorAll(".cell").forEach((cell) => {
      cell.classList.remove("is-selected", "is-peer");
      if (!this.selected) return;
      const r = Number(cell.dataset.row);
      const c = Number(cell.dataset.col);
      const sr = this.selected.row;
      const sc = this.selected.col;
      if (r === sr && c === sc) {
        cell.classList.add("is-selected");
      } else if (
        r === sr ||
        c === sc ||
        (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3))
      ) {
        cell.classList.add("is-peer");
      }
    });
  }

  _startClock() {
    this._stopClock();
    this.seconds = 0;
    this.timerEl.textContent = "00:00";
    this.clockId = setInterval(() => this._tickClock(), 1000);
  }

  _stopClock() {
    if (this.clockId !== null) {
      clearInterval(this.clockId);
      this.clockId = null;
    }
  }

  _tickClock() {
    this.seconds += 1;
    this.timerEl.textContent = this._formatTime(this.seconds);
  }

  _formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  _isBoardFull() {
    return this.board.every((row) => row.every((val) => val !== 0));
  }

  _getCellEl(row, col) {
    return this.boardEl.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
  }

  _setStatus(message) {
    this.statusEl.textContent = message;
  }

  _toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const activeDark = current ? current === "dark" : prefersDark;
    const next = activeDark ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = next;
    try {
      localStorage.setItem(this.themeKey, next);
    } catch (_) {}
  }

  _saveScore(name) {
    let entries = [];
    try {
      entries = JSON.parse(localStorage.getItem(this.leaderboardKey) || "[]");
    } catch (_) {
      entries = [];
    }
    entries.push({
      name,
      seconds: this.seconds,
      level: this.level,
      hints: this.hintsUsed,
    });
    entries.sort((a, b) => a.seconds - b.seconds);
    entries = entries.slice(0, 10);
    try {
      localStorage.setItem(this.leaderboardKey, JSON.stringify(entries));
    } catch (_) {}
    this._renderLeaderboard();
  }

  _renderLeaderboard() {
    let entries = [];
    try {
      entries = JSON.parse(localStorage.getItem(this.leaderboardKey) || "[]");
    } catch (_) {
      entries = [];
    }
    this.leaderboardEl.innerHTML = "";
    if (entries.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "lb-empty";
      td.textContent = "No solved games yet.";
      tr.appendChild(td);
      this.leaderboardEl.appendChild(tr);
      return;
    }

    entries.forEach((entry, idx) => {
      const tr = document.createElement("tr");
      [
        String(idx + 1),
        entry.name,
        this._formatTime(entry.seconds),
        String(entry.level).toUpperCase(),
        String(entry.hints),
      ].forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      });
      this.leaderboardEl.appendChild(tr);
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new SudokuGame();
});
