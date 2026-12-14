"""Unit and API tests for Sudoku Master."""

import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import app as app_module
import board as sudoku_board


def test_new_puzzle_has_unique_solution():
    puzzle, solution = sudoku_board.new_puzzle("easy")
    assert sudoku_board.verify_board(solution) is True
    assert sudoku_board._count_ways(copy.deepcopy(puzzle), limit=2) == 1


def test_verify_board_valid_and_invalid():
    _, solution = sudoku_board.new_puzzle("easy")
    assert sudoku_board.verify_board(solution) is True

    bad = copy.deepcopy(solution)
    bad[0][0] = 0
    assert sudoku_board.verify_board(bad) is False


def test_start_hard_game():
    client = app_module.sudoku_app.test_client()
    res = client.get("/game/start?level=hard")
    data = res.get_json()
    assert res.status_code == 200
    assert data["ok"] is True
    assert len(data["puzzle"]) == 9
    assert all(len(row) == 9 for row in data["puzzle"])


def test_submit_correct_solution():
    client = app_module.sudoku_app.test_client()
    client.get("/game/start?level=easy")
    solution = app_module._game_state["solution"]

    res = client.post("/game/submit", json={"board": solution})
    data = res.get_json()
    assert res.status_code == 200
    assert data["ok"] is True
    assert data["complete"] is True
    assert data["errors"] == []


def test_submit_with_deliberate_mistakes():
    client = app_module.sudoku_app.test_client()
    client.get("/game/start?level=easy")
    wrong = copy.deepcopy(app_module._game_state["solution"])
    wrong[0][0] = 1 if wrong[0][0] != 1 else 2

    res = client.post("/game/submit", json={"board": wrong})
    data = res.get_json()
    assert res.status_code == 200
    assert data["complete"] is False
    assert [0, 0] in data["errors"]


def test_submit_no_active_game():
    app_module._game_state["solution"] = None
    client = app_module.sudoku_app.test_client()
    res = client.post("/game/submit", json={"board": [[0] * 9 for _ in range(9)]})
    assert res.status_code == 400
    assert res.get_json()["ok"] is False


def test_submit_missing_board_key():
    client = app_module.sudoku_app.test_client()
    client.get("/game/start?level=easy")
    res = client.post("/game/submit", json={})
    assert res.status_code == 400
    assert res.get_json()["ok"] is False


def test_clue_when_all_cells_filled():
    client = app_module.sudoku_app.test_client()
    client.get("/game/start?level=easy")
    solution = app_module._game_state["solution"]
    res = client.post("/game/clue", json={"board": solution})
    assert res.status_code == 400
    assert res.get_json()["ok"] is False
