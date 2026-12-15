/* ==================== 15 Puzzle ==================== */
const PUZZLE15_KEY = 'silly-game:15-puzzle:v1';

function puzzle15Solved(board) {
    for (let i = 0; i < board.length - 1; i++) if (board[i] !== i + 1) return false;
    return board[board.length - 1] === 0;
}

function puzzle15ValidMoves(size, index) {
    const x = index % size,
        y = Math.floor(index / size);
    const out = [];
    if (y > 0) out.push(index - size);
    if (y < size - 1) out.push(index + size);
    if (x > 0) out.push(index - 1);
    if (x < size - 1) out.push(index + 1);
    return out;
}

function puzzle15Shuffle(size) {
    const board = Array.from({ length: size * size }, (_, i) => i + 1);
    board[board.length - 1] = 0;
    let blank = board.length - 1;
    let prev = -1;
    const steps = Math.max(120, size * size * 30);
    for (let i = 0; i < steps; i++) {
        let moves = puzzle15ValidMoves(size, blank).filter((m) => m !== prev);
        if (!moves.length) moves = puzzle15ValidMoves(size, blank);
        const target = moves[Math.floor(Math.random() * moves.length)];
        [board[blank], board[target]] = [board[target], board[blank]];
        prev = blank;
        blank = target;
    }
    if (puzzle15Solved(board)) return puzzle15Shuffle(size);
    return board;
}

function save15Puzzle() {
    const game = state.puzzle15;
    if (!game) return;
    if (!game.won) game.time = Math.max(0, Math.floor((Date.now() - game.startedAt) / 1000));
    gameStorage.setItem(PUZZLE15_KEY, JSON.stringify(game));
}

function load15Puzzle() {
    try {
        const raw = gameStorage.getItem(PUZZLE15_KEY);
        if (!raw) return null;
        const game = JSON.parse(raw);
        if (!game || !Array.isArray(game.board) || !Number.isInteger(game.size)) return null;
        if (!game.won) game.startedAt = Date.now() - Math.max(0, Number(game.time) || 0) * 1000;
        return game;
    } catch {
        return null;
    }
}

function new15Puzzle(size = 4) {
    return { size, board: puzzle15Shuffle(size), moves: 0, startedAt: Date.now(), time: 0, won: false };
}

function move15Puzzle(direction) {
    const game = state.puzzle15;
    if (!game || game.won) return false;
    const zero = game.board.indexOf(0);
    const x = zero % game.size,
        y = Math.floor(zero / game.size);
    let target = -1;
    if (direction === 'up' && y > 0) target = zero - game.size;
    if (direction === 'down' && y < game.size - 1) target = zero + game.size;
    if (direction === 'left' && x > 0) target = zero - 1;
    if (direction === 'right' && x < game.size - 1) target = zero + 1;
    if (target < 0) return false;
    [game.board[zero], game.board[target]] = [game.board[target], game.board[zero]];
    game.moves++;
    game.time = Math.floor((Date.now() - game.startedAt) / 1000);
    game.won = puzzle15Solved(game.board);
    if (game.won) recordGameWin('puzzle15');
    if (game.won) game.time = Math.floor((Date.now() - game.startedAt) / 1000);
    save15Puzzle();
    return true;
}

function render15Puzzle(body) {
    state.puzzle15 = load15Puzzle() || new15Puzzle(4);
    save15Puzzle();

    const top = el('div', { class: 'stgc-status-row' });
    const info = el('div', { class: 'stgc-status-text' });
    const size = el('select', { class: 'stgc-select', title: '棋盘大小' });
    [
        [3, '3×3'],
        [4, '4×4'],
        [5, '5×5'],
    ].forEach(([v, t]) => {
        const o = el('option', { value: String(v), text: t });
        size.append(o);
    });
    size.value = String(state.puzzle15.size);
    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>重新开始</span>';
    const board = el('div', { class: 'puzzle15-board' });
    const controls = el('div', { class: 'game-direction-controls stgc-15-controls' });
    const makeBtn = (text, d) => {
        const b = el('button', { class: 'direction-btn', type: 'button', text, 'aria-label': d });
        b.addEventListener('click', () => {
            move15Puzzle(d);
            draw();
        });
        return b;
    };
    [
        ['↑', 'up'],
        ['←', 'left'],
        ['↓', 'down'],
        ['→', 'right'],
    ].forEach(([t, d]) => controls.append(makeBtn(t, d)));
    top.append(info, size, reset);
    body.append(
        top,
        board,
        controls,
        el('div', { class: 'stgc-game-hint', text: '点击相邻数字或使用方向键移动空格 · 页面刷新会自动保存' }),
    );

    const draw = () => {
        const g = state.puzzle15;
        board.innerHTML = '';
        board.style.gridTemplateColumns = `repeat(${g.size},1fr)`;
        info.textContent = g.won
            ? `🎉 完成！${formatTime(g.time)} · ${g.moves} 步`
            : `${g.size}×${g.size} · ${formatTime(Math.floor((Date.now() - g.startedAt) / 1000))} · ${g.moves} 步`;
        g.board.forEach((v, i) => {
            const tile = el('div', {
                class: `puzzle15-tile${v === 0 ? ' empty' : ''}`,
                html: v ? numberTile(v, true) : '',
                'aria-label': v ? String(v) : '空格',
            });
            if (v)
                tile.addEventListener('click', () => {
                    const zero = g.board.indexOf(0);
                    if (puzzle15ValidMoves(g.size, zero).includes(i)) {
                        if (i === zero - g.size) move15Puzzle('up');
                        else if (i === zero + g.size) move15Puzzle('down');
                        else if (i === zero - 1) move15Puzzle('left');
                        else if (i === zero + 1) move15Puzzle('right');
                        draw();
                    }
                });
            board.append(tile);
        });
    };
    const onKey = (e) => {
        if (state.currentGame !== 'puzzle15') return;
        const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
        if (!m) return;
        e.preventDefault();
        e.stopPropagation();
        move15Puzzle(m);
        draw();
    };
    document.addEventListener('keydown', onKey, true);
    size.addEventListener('change', () => {
        state.puzzle15 = new15Puzzle(Number(size.value));
        save15Puzzle();
        draw();
    });
    reset.addEventListener('click', () => {
        state.puzzle15 = new15Puzzle(state.puzzle15.size);
        save15Puzzle();
        draw();
    });
    const timer = window.setInterval(draw, 1000);
    state.cleanup = () => {
        document.removeEventListener('keydown', onKey, true);
        clearInterval(timer);
        save15Puzzle();
    };
    draw();
}
