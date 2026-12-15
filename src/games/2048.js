/* ==================== 2048 ==================== */

const GAME2048_STORAGE_KEY = 'st-mini-game-center:2048';

function new2048() {
    const game = {
        board: Array(16).fill(0),
        score: 0,
        over: false,
        won: false,
    };
    add2048Tile(game);
    add2048Tile(game);
    return game;
}

function load2048() {
    try {
        const raw = gameStorage.getItem(GAME2048_STORAGE_KEY);
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (!saved || !Array.isArray(saved.board) || saved.board.length !== 16) return null;
        if (!saved.board.every((value) => Number.isInteger(value) && value >= 0)) return null;
        if (!Number.isFinite(saved.score)) return null;
        return {
            board: saved.board.slice(),
            score: Number(saved.score),
            over: !!saved.over,
            won: !!saved.won,
        };
    } catch (error) {
        console.warn('[Silly Game] 读取 2048 存档失败', error);
        return null;
    }
}

function save2048() {
    if (!state.game2048) return;
    try {
        gameStorage.setItem(GAME2048_STORAGE_KEY, JSON.stringify(state.game2048));
    } catch (error) {
        console.warn('[Silly Game] 保存 2048 存档失败', error);
    }
}

function add2048Tile(game) {
    const empty = [];
    game.board.forEach((value, index) => {
        if (value === 0) empty.push(index);
    });
    if (!empty.length) return;
    const index = empty[Math.floor(Math.random() * empty.length)];
    game.board[index] = Math.random() < 0.9 ? 2 : 4;
}

function merge2048(line, game) {
    const values = line.filter(Boolean);
    const result = [];
    for (let i = 0; i < values.length; i++) {
        if (values[i] === values[i + 1]) {
            const merged = values[i] * 2;
            result.push(merged);
            game.score += merged;
            if (merged >= 2048) {
                game.won = true;
                recordGameWin('2048');
            }
            i++;
        } else {
            result.push(values[i]);
        }
    }
    while (result.length < 4) result.push(0);
    return result;
}

function canMove2048(game) {
    if (game.board.some((value) => value === 0)) return true;
    for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
            const i = y * 4 + x;
            if (x < 3 && game.board[i] === game.board[i + 1]) return true;
            if (y < 3 && game.board[i] === game.board[i + 4]) return true;
        }
    }
    return false;
}

function move2048(direction) {
    const game = state.game2048;
    if (!game || game.over) return false;

    const old = game.board.slice();

    if (direction === 'left' || direction === 'right') {
        for (let y = 0; y < 4; y++) {
            let line = game.board.slice(y * 4, y * 4 + 4);
            if (direction === 'right') line.reverse();
            line = merge2048(line, game);
            if (direction === 'right') line.reverse();
            game.board.splice(y * 4, 4, ...line);
        }
    } else {
        for (let x = 0; x < 4; x++) {
            let line = [game.board[x], game.board[x + 4], game.board[x + 8], game.board[x + 12]];
            if (direction === 'down') line.reverse();
            line = merge2048(line, game);
            if (direction === 'down') line.reverse();
            for (let y = 0; y < 4; y++) game.board[y * 4 + x] = line[y];
        }
    }

    const changed = game.board.some((value, index) => value !== old[index]);
    if (changed) add2048Tile(game);
    if (!canMove2048(game)) game.over = true;
    if (changed || game.over) save2048();
    return changed;
}

function render2048(body) {
    state.game2048 = load2048() || new2048();
    save2048();

    const toolbar = el('div', { class: 'stgc-game-toolbar' });
    const score = el('div', { class: 'stgc-game-info' });
    const scorePill = el('span', { class: 'stgc-pill' });
    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>重新开始</span>';
    reset.addEventListener('click', () => {
        state.game2048 = new2048();
        save2048();
        draw();
    });
    score.append(scorePill);
    toolbar.append(score, reset);

    const board = el('div', { class: 'board-2048', 'aria-label': '2048 棋盘' });
    const controls = el('div', { class: 'game-direction-controls stgc-2048-controls', 'aria-label': '2048 方向键' });
    const controlsData = [
        ['↑', 'up', '向上'],
        ['←', 'left', '向左'],
        ['↓', 'down', '向下'],
        ['→', 'right', '向右'],
    ];
    controlsData.forEach(([text, direction, label]) => {
        const btn = el('button', {
            class: 'stgc-btn game-direction-btn',
            type: 'button',
            title: label,
            'aria-label': label,
            text,
        });
        btn.addEventListener('click', () => {
            move2048(direction);
            draw();
        });
        controls.append(btn);
    });

    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '电脑：点击方向键或键盘方向键 · 手机：点击方向键，也可以滑动棋盘 · 自动保存，刷新后继续当前局',
    });
    body.append(toolbar, board, controls, hint);

    let startX = 0;
    let startY = 0;
    const onKey = (event) => {
        if (state.currentGame !== '2048') return;
        const map = {
            ArrowLeft: 'left',
            ArrowRight: 'right',
            ArrowUp: 'up',
            ArrowDown: 'down',
        };
        const direction = map[event.key];
        if (!direction) return;
        // 使用捕获阶段 + stopPropagation，避免酒馆自己的快捷键/滚动逻辑抢走方向键。
        event.preventDefault();
        event.stopPropagation();
        move2048(direction);
        draw();
    };
    const onTouchStart = (event) => {
        const touch = event.changedTouches[0];
        startX = touch.clientX;
        startY = touch.clientY;
    };
    const onTouchEnd = (event) => {
        const touch = event.changedTouches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move2048(dx > 0 ? 'right' : 'left');
        else move2048(dy > 0 ? 'down' : 'up');
        draw();
    };

    document.addEventListener('keydown', onKey, true);
    board.addEventListener('touchstart', onTouchStart, { passive: true });
    board.addEventListener('touchend', onTouchEnd, { passive: true });
    state.cleanup = () => {
        document.removeEventListener('keydown', onKey, true);
        board.removeEventListener('touchstart', onTouchStart);
        board.removeEventListener('touchend', onTouchEnd);
    };

    function draw() {
        const game = state.game2048;
        board.innerHTML = '';
        const status = game.over ? '游戏结束' : game.won ? '已达 2048' : `分数 ${game.score}`;
        scorePill.textContent = status;
        game.board.forEach((value) => {
            const cell = el('div', { class: 'tile-2048' });
            if (value) {
                cell.innerHTML = numberTile(value, false);
                cell.setAttribute('aria-label', String(value));
                cell.dataset.v = String(value);
            }
            board.append(cell);
        });
    }

    draw();
}
