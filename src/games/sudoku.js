/* ==================== Sudoku ==================== */

const SUDOKU_LEVELS = {
    easy: { label: '简单', blanks: 38 },
    medium: { label: '中等', blanks: 48 },
    hard: { label: '困难', blanks: 55 },
};
const SUDOKU_STORAGE_KEY = 'silly-game:sudoku:v2';

function sudokuSave(game = state.sudoku) {
    if (!game) return;
    try {
        const elapsed = game.complete
            ? Number(game.time) || 0
            : Math.max(0, Math.floor((Date.now() - Number(game.startedAt || Date.now())) / 1000));
        game.time = elapsed;
        gameStorage.setItem(
            SUDOKU_STORAGE_KEY,
            JSON.stringify({
                puzzle: game.puzzle,
                solution: game.solution,
                fixed: game.fixed,
                selected: game.selected,
                mistakes: game.mistakes,
                errors: game.errors,
                complete: game.complete,
                level: game.level,
                time: game.time,
            }),
        );
    } catch {
        /* localStorage unavailable */
    }
}

function sudokuLoad() {
    try {
        const raw = JSON.parse(gameStorage.getItem(SUDOKU_STORAGE_KEY) || 'null');
        if (
            !raw ||
            !Array.isArray(raw.puzzle) ||
            raw.puzzle.length !== 81 ||
            !Array.isArray(raw.solution) ||
            raw.solution.length !== 81
        ) {
            return null;
        }
        const puzzle = raw.puzzle.map(Number);
        const solution = raw.solution.map(Number);
        if (
            puzzle.some((v) => !Number.isInteger(v) || v < 0 || v > 9) ||
            solution.some((v) => !Number.isInteger(v) || v < 1 || v > 9)
        )
            return null;
        const fixed =
            Array.isArray(raw.fixed) && raw.fixed.length === 81 ? raw.fixed.map(Boolean) : puzzle.map((v) => v !== 0);
        return {
            puzzle,
            solution,
            fixed,
            selected: Number.isInteger(raw.selected) ? Math.max(-1, Math.min(80, raw.selected)) : -1,
            mistakes: Math.max(0, Number(raw.mistakes) || 0),
            errors:
                Array.isArray(raw.errors) && raw.errors.length === 81 ? raw.errors.map(Boolean) : Array(81).fill(false),
            complete: !!raw.complete,
            level: SUDOKU_LEVELS[raw.level] ? raw.level : 'medium',
            time: Math.max(0, Number(raw.time) || 0),
            startedAt: Date.now() - Math.max(0, Number(raw.time) || 0) * 1000,
        };
    } catch {
        return null;
    }
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function sudokuCandidates(board, index) {
    const row = Math.floor(index / 9);
    const col = index % 9;
    const used = new Set();

    for (let x = 0; x < 9; x++) used.add(board[row * 9 + x]);
    for (let y = 0; y < 9; y++) used.add(board[y * 9 + col]);

    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let y = boxRow; y < boxRow + 3; y++) {
        for (let x = boxCol; x < boxCol + 3; x++) used.add(board[y * 9 + x]);
    }

    const candidates = [];
    for (let n = 1; n <= 9; n++) if (!used.has(n)) candidates.push(n);
    return shuffleArray(candidates);
}

function sudokuSolve(board, limit = 2) {
    let target = -1;
    let targetCandidates = null;

    for (let i = 0; i < 81; i++) {
        if (board[i] !== 0) continue;
        const candidates = sudokuCandidates(board, i);
        if (candidates.length === 0) return 0;
        if (!targetCandidates || candidates.length < targetCandidates.length) {
            target = i;
            targetCandidates = candidates;
            if (candidates.length === 1) break;
        }
    }

    if (target === -1) return 1;

    let count = 0;
    for (const value of targetCandidates) {
        board[target] = value;
        count += sudokuSolve(board, limit);
        if (count >= limit) {
            board[target] = 0;
            return count;
        }
    }
    board[target] = 0;
    return count;
}

function generateSudoku(level = 'medium') {
    const solution = Array(81).fill(0);

    // 用回溯生成一个完整合法棋盘。
    function fill(index = 0) {
        if (index >= 81) return true;
        const row = Math.floor(index / 9);
        const col = index % 9;
        const candidates = [];
        for (let n = 1; n <= 9; n++) {
            let ok = true;
            for (let x = 0; x < 9; x++) if (solution[row * 9 + x] === n) ok = false;
            for (let y = 0; y < 9; y++) if (solution[y * 9 + col] === n) ok = false;
            const br = Math.floor(row / 3) * 3;
            const bc = Math.floor(col / 3) * 3;
            for (let y = br; y < br + 3; y++) {
                for (let x = bc; x < bc + 3; x++) if (solution[y * 9 + x] === n) ok = false;
            }
            if (ok) candidates.push(n);
        }
        shuffleArray(candidates);
        for (const n of candidates) {
            solution[index] = n;
            if (fill(index + 1)) return true;
        }
        solution[index] = 0;
        return false;
    }

    fill();
    const puzzle = solution.slice();
    const indices = shuffleArray(Array.from({ length: 81 }, (_, i) => i));
    let removed = 0;
    const target = SUDOKU_LEVELS[level]?.blanks ?? SUDOKU_LEVELS.medium.blanks;

    for (const index of indices) {
        if (removed >= target) break;
        const backup = puzzle[index];
        puzzle[index] = 0;

        const test = puzzle.slice();
        const solutions = sudokuSolve(test, 2);
        if (solutions === 1) removed++;
        else puzzle[index] = backup;
    }

    const fixed = puzzle.map((v) => v !== 0);
    return {
        puzzle,
        solution,
        fixed,
        selected: -1,
        mistakes: 0,
        errors: Array(81).fill(false),
        complete: false,
        level,
        startedAt: Date.now(),
        time: 0,
    };
}

function sudokuHasConflict(game, index, value) {
    const row = Math.floor(index / 9);
    const col = index % 9;

    for (let x = 0; x < 9; x++) {
        const i = row * 9 + x;
        if (i !== index && game.puzzle[i] === value) return true;
    }

    for (let y = 0; y < 9; y++) {
        const i = y * 9 + col;
        if (i !== index && game.puzzle[i] === value) return true;
    }

    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let y = br; y < br + 3; y++) {
        for (let x = bc; x < bc + 3; x++) {
            const i = y * 9 + x;
            if (i !== index && game.puzzle[i] === value) return true;
        }
    }

    return false;
}

function sudokuSet(index, value) {
    const game = state.sudoku;
    if (!game || game.complete || game.fixed[index]) return false;

    game.errors[index] = false;

    if (value === 0) {
        game.puzzle[index] = 0;
        sudokuSave(game);
        return true;
    }

    // 允许玩家填入数字，但真正的正确性必须以答案盘为准。
    // 这样即使数字当前不与周围冲突，填错答案也会立刻显示错误。
    const conflict = sudokuHasConflict(game, index, value);
    const correct = value === game.solution[index];

    game.puzzle[index] = value;

    if (!correct || conflict) {
        game.errors[index] = true;
        game.mistakes++;
    }

    game.complete = game.puzzle.every((v, i) => v === game.solution[i]);
    if (game.complete) {
        game.time = Math.floor((Date.now() - game.startedAt) / 1000);
        recordGameWin('sudoku');
    }
    sudokuSave(game);
    return true;
}

function renderSudoku(body) {
    state.sudoku = sudokuLoad() || generateSudoku('medium');
    sudokuSave(state.sudoku);

    const toolbar = el('div', { class: 'stgc-game-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const status = el('span', { class: 'stgc-pill' });
    const difficulty = el('select', { class: 'stgc-btn stgc-select', 'aria-label': '数独难度' });
    Object.entries(SUDOKU_LEVELS).forEach(([key, value]) => {
        const option = el('option', { value: key, text: value.label });
        if (key === state.sudoku.level) option.selected = true;
        difficulty.append(option);
    });
    difficulty.addEventListener('change', () => {
        state.sudoku = generateSudoku(difficulty.value);
        sudokuSave(state.sudoku);
        draw();
    });

    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>重新开始</span>';
    reset.addEventListener('click', () => {
        // 原地重置：只换游戏数据，不重建 UI。

        state.sudoku = generateSudoku(difficulty.value);
        sudokuSave(state.sudoku);
        draw();
    });

    info.append(status);
    toolbar.append(info, difficulty, reset);

    const board = el('div', {
        class: 'sudoku-board',
        role: 'grid',
        'aria-label': '数独棋盘',
    });
    const keypad = el('div', { class: 'sudoku-keypad', 'aria-label': '数独数字键盘' });
    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '点击格子后输入数字 · 红色表示填错 · 电脑可按 1–9 / Delete · 手机使用数字键盘',
    });

    for (let n = 1; n <= 9; n++) {
        const btn = el('button', { class: 'stgc-btn sudoku-key', type: 'button', text: String(n) });
        btn.addEventListener('click', () => {
            if (state.sudoku.selected >= 0) {
                sudokuSet(state.sudoku.selected, n);
                draw();
            }
        });
        keypad.append(btn);
    }

    const erase = el('button', { class: 'stgc-btn sudoku-key sudoku-erase', type: 'button' });
    erase.innerHTML = '<i class="fa-solid fa-eraser" aria-hidden="true"></i><span>擦除</span>';
    erase.addEventListener('click', () => {
        if (state.sudoku.selected >= 0) {
            sudokuSet(state.sudoku.selected, 0);
            draw();
        }
    });
    keypad.append(erase);

    body.append(toolbar, board, keypad, hint);

    const tick = window.setInterval(() => {
        const game = state.sudoku;
        if (!game || game.complete) return;
        game.time = Math.floor((Date.now() - game.startedAt) / 1000);
        sudokuSave(game);
        updateToolbar();
    }, 1000);

    const onKey = (event) => {
        if (state.currentGame !== 'sudoku') return;
        if (event.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;

        const key = event.key;
        if (/^[1-9]$/.test(key)) {
            event.preventDefault();
            if (state.sudoku.selected >= 0) {
                sudokuSet(state.sudoku.selected, Number(key));
                draw();
            }
        } else if (key === '0' || key === 'Backspace' || key === 'Delete') {
            event.preventDefault();
            if (state.sudoku.selected >= 0) {
                sudokuSet(state.sudoku.selected, 0);
                draw();
            }
        } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
            event.preventDefault();
            const current = state.sudoku.selected < 0 ? 0 : state.sudoku.selected;
            const row = Math.floor(current / 9);
            const col = current % 9;
            const dx = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
            const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
            const nx = Math.max(0, Math.min(8, col + dx));
            const ny = Math.max(0, Math.min(8, row + dy));
            state.sudoku.selected = ny * 9 + nx;
            draw();
        }
    };
    document.addEventListener('keydown', onKey);
    state.cleanup = () => {
        const game = state.sudoku;
        if (game && !game.complete) game.time = Math.floor((Date.now() - game.startedAt) / 1000);
        sudokuSave(game);
        window.clearInterval(tick);
        document.removeEventListener('keydown', onKey);
    };

    function updateToolbar() {
        const game = state.sudoku;
        status.textContent = game.complete
            ? `🎉 完成 · ${formatTime(game.time)}`
            : `时间 ${formatTime(game.time)} · 错误 ${game.mistakes}`;
    }

    function draw() {
        const game = state.sudoku;
        board.innerHTML = '';

        for (let index = 0; index < 81; index++) {
            const value = game.puzzle[index];
            const row = Math.floor(index / 9);
            const col = index % 9;
            const cell = el('div', {
                class: 'sudoku-cell',
                role: 'gridcell',
                tabindex: '-1',
                'aria-label': `第 ${row + 1} 行，第 ${col + 1} 列${value ? `，数字 ${value}` : '，空格'}`,
            });

            // 使用普通 div 而不是 button，彻底避开 SillyTavern/主题对 button 的全局伪元素和背景样式覆盖。
            if (game.fixed[index]) cell.classList.add('fixed');
            if (game.selected === index) cell.classList.add('selected');
            if (game.errors[index]) cell.classList.add('error');

            if (game.selected >= 0) {
                const selectedRow = Math.floor(game.selected / 9);
                const selectedCol = game.selected % 9;
                if (row === selectedRow || col === selectedCol) cell.classList.add('related');
                if (
                    Math.floor(row / 3) === Math.floor(selectedRow / 3) &&
                    Math.floor(col / 3) === Math.floor(selectedCol / 3)
                ) {
                    cell.classList.add('related');
                }
                const selectedValue = game.puzzle[game.selected];
                if (value && selectedValue && value === selectedValue) cell.classList.add('same-number');
            }

            if (col === 2 || col === 5) cell.classList.add('box-right');
            if (row === 2 || row === 5) cell.classList.add('box-bottom');

            if (value) cell.innerHTML = numeral(value, 'sg-ink');
            cell.addEventListener('click', () => {
                game.selected = index;
                draw();
            });
            board.append(cell);
        }

        updateToolbar();
    }

    draw();
}
