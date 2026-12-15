const MINES_DIFFICULTIES = {
    beginner: { name: '新手', size: 9, mines: 10 },
    easy: { name: '初级', size: 10, mines: 15 },
    normal: { name: '中级', size: 12, mines: 25 },
    hard: { name: '高级', size: 16, mines: 45 },
    expert: { name: '专家', size: 20, mines: 80 },
    master: { name: '大师', size: 24, mines: 125 },
    hell: { name: '地狱', size: 30, mines: 180 },
};

function createMinesweeper(difficulty = 'normal') {
    const config = MINES_DIFFICULTIES[difficulty] || MINES_DIFFICULTIES.normal;
    const cells = Array.from({ length: config.size * config.size }, () => ({
        mine: false,
        open: false,
        flag: false,
        count: 0,
    }));

    return {
        difficulty,
        size: config.size,
        mineCount: config.mines,
        cells,
        flags: 0,
        gameOver: false,
        won: false,
        mode: 'open',
        startedAt: null,
        time: 0,
        firstMove: true,
        minesPlaced: false,
    };
}

function minesNeighbors(s, index) {
    const result = [];
    const x = index % s.size;
    const y = Math.floor(index / s.size);
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < s.size && ny >= 0 && ny < s.size) {
                result.push(ny * s.size + nx);
            }
        }
    }
    return result;
}

function minesPlace(s, firstIndex) {
    const protectedCells = new Set([firstIndex, ...minesNeighbors(s, firstIndex)]);
    const candidates = [];

    s.cells.forEach((cell, index) => {
        // 首次点击及其周围一圈不生成雷；已经插旗的格子也尽量保留为安全格。
        if (!protectedCells.has(index) && !cell.flag) candidates.push(index);
    });

    // 极端情况下（用户第一步前插了很多旗子），放宽“排除旗子”的限制，保证一定能生成完整棋盘。
    if (candidates.length < s.mineCount) {
        s.cells.forEach((cell, index) => {
            if (!protectedCells.has(index) && !candidates.includes(index)) {
                candidates.push(index);
            }
        });
    }

    // Fisher-Yates shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    for (let i = 0; i < s.mineCount && i < candidates.length; i++) {
        s.cells[candidates[i]].mine = true;
    }

    for (let index = 0; index < s.cells.length; index++) {
        if (s.cells[index].mine) continue;
        const neighbors = minesNeighbors(s, index);
        s.cells[index].count = neighbors.reduce((count, neighbor) => count + (s.cells[neighbor].mine ? 1 : 0), 0);
    }

    s.minesPlaced = true;
    s.firstMove = false;
    s.startedAt = Date.now();
}

function minesCheckWin(s) {
    const safeCells = s.cells.filter((item) => !item.mine);
    if (!s.won && safeCells.every((item) => item.open)) {
        s.won = true;
        s.time = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
        recordGameWin('mines');
    }
}

function minesReveal(index) {
    const s = state.mines;
    if (!s || s.gameOver || s.won) return;

    const cell = s.cells[index];
    if (cell.open || cell.flag) return;

    // 第一手才布雷，保证开局不会直接踩雷，并给点击位置周围留出空间。
    if (s.firstMove) minesPlace(s, index);

    cell.open = true;
    if (cell.mine) {
        s.gameOver = true;
        for (const item of s.cells) {
            if (item.mine) item.open = true;
        }
        s.time = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
        return;
    }

    if (cell.count === 0) {
        for (const neighbor of minesNeighbors(s, index)) {
            if (!s.cells[neighbor].open && !s.cells[neighbor].flag) {
                minesReveal(neighbor);
            }
        }
    }

    minesCheckWin(s);
}

function minesChord(index) {
    const s = state.mines;
    if (!s || s.gameOver || s.won || s.firstMove) return;

    const cell = s.cells[index];
    if (!cell.open || cell.count === 0) return;

    const neighbors = minesNeighbors(s, index);
    const flagCount = neighbors.filter((i) => s.cells[i].flag).length;
    if (flagCount !== cell.count) return;

    for (const neighbor of neighbors) {
        const target = s.cells[neighbor];
        if (!target.open && !target.flag) minesReveal(neighbor);
    }
}

function minesToggleFlag(index) {
    const s = state.mines;
    if (!s || s.gameOver || s.won) return;

    const cell = s.cells[index];
    if (cell.open) return;
    if (!cell.flag && s.flags >= s.mineCount) return;

    cell.flag = !cell.flag;
    s.flags += cell.flag ? 1 : -1;
}

const GAME_MINES_STORAGE_KEY = 'st-mini-game-center:mines-v2';

// View preferences survive replacement of a board, including a first move not yet made.
const MINES_ZOOM_KEY = 'silly-game:mines-zoom:v1';
function mineScale(value) {
    return Number.isFinite(value) ? Math.max(1, Math.min(5, value)) : 1;
}
function savedScale(s) {
    return mineScale(s.view?.zoom ?? readRecord(MINES_ZOOM_KEY)?.[s.difficulty]);
}
function storeScale(s) {
    const prefs = readRecord(MINES_ZOOM_KEY) || {};
    if (prefs[s.difficulty] === s.view.zoom) return;
    prefs[s.difficulty] = s.view.zoom;
    // A full site quota is also handled by the main board save and its in-page draft.
    try {
        gameStorage.setItem(MINES_ZOOM_KEY, JSON.stringify(prefs));
    } catch {}
}

function saveMines() {
    const s = state.mines;
    if (!s) return;
    try {
        gameStorage.setItem(
            GAME_MINES_STORAGE_KEY,
            JSON.stringify({
                version: 2,
                difficulty: s.difficulty,
                size: s.size,
                mineCount: s.mineCount,
                cells: s.cells,
                flags: s.flags,
                gameOver: s.gameOver,
                won: s.won,
                mode: s.mode,
                view: s.view,
                elapsed: s.startedAt && !s.gameOver && !s.won ? Math.floor((Date.now() - s.startedAt) / 1000) : s.time,
                time: s.time,
                firstMove: s.firstMove,
                minesPlaced: s.minesPlaced,
            }),
        );
    } catch (error) {
        console.warn('[Silly Game] 保存扫雷存档失败', error);
    }
}

function loadMines() {
    try {
        const raw = gameStorage.getItem(GAME_MINES_STORAGE_KEY);
        if (!raw) return null;
        const saved = JSON.parse(raw);
        const config = MINES_DIFFICULTIES[saved.difficulty];
        if (!config || saved.size !== config.size || saved.mineCount !== config.mines) return null;
        if (!Array.isArray(saved.cells) || saved.cells.length !== config.size * config.size) return null;
        const elapsed = Number.isFinite(saved.elapsed) ? Math.max(0, Math.floor(saved.elapsed)) : 0;
        const active = !saved.gameOver && !saved.won && !saved.firstMove;
        return {
            difficulty: saved.difficulty,
            size: config.size,
            mineCount: config.mines,
            cells: saved.cells.map((cell) => ({
                mine: !!cell.mine,
                open: !!cell.open,
                flag: !!cell.flag,
                count: Number.isInteger(cell.count) ? cell.count : 0,
            })),
            flags: Math.max(0, Math.min(config.mines, Number(saved.flags) || 0)),
            gameOver: !!saved.gameOver,
            won: !!saved.won,
            mode: saved.mode === 'flag' ? 'flag' : 'open',
            startedAt: active ? Date.now() - elapsed * 1000 : null,
            time: elapsed,
            view: saved.view,
            firstMove: !!saved.firstMove,
            minesPlaced: !!saved.minesPlaced,
        };
    } catch (error) {
        console.warn('[Silly Game] 读取扫雷存档失败', error);
        return null;
    }
}

function renderMinesweeper(body) {
    // 首次使用默认“新手”9×9；已有存档则恢复上次的棋盘。
    state.mines = loadMines() || createMinesweeper('beginner');

    let mineZoom = savedScale(state.mines);
    state.mines.view = { x: 0.5, y: 0.5, ...state.mines.view, zoom: mineZoom };
    let disposed = false;
    function newRound(id) {
        cancelLongPress();
        suppressedClick = null;
        const s = createMinesweeper(id);
        if (id !== state.mines.difficulty) mineZoom = savedScale(s);
        state.mines = s;
        s.view = { zoom: mineZoom, x: 0.5, y: 0.5 };
        draw();
        layoutBoard();
        saveMines();
    }
    let mineCellSize = 32;
    function mayRestart() {
        const s = state.mines;
        return (
            s.won ||
            s.gameOver ||
            (s.firstMove && !s.flags) ||
            window.confirm('重新布雷会替换当前进度，确定开始新局吗？')
        );
    }

    const difficultyBar = el('div', { class: 'stgc-difficulty-bar' });
    difficultyBar.append(el('span', { class: 'stgc-difficulty-label', text: '难度' }));
    for (const [id, config] of Object.entries(MINES_DIFFICULTIES)) {
        const btn = el('button', {
            class: 'stgc-btn stgc-btn-quiet stgc-difficulty-btn',
            type: 'button',
            text: config.name,
        });
        btn.dataset.difficulty = id;
        btn.addEventListener('click', () => {
            if (state.mines.difficulty === id || !mayRestart()) return;
            newRound(id);
        });
        difficultyBar.append(btn);
    }

    const head = el('div', { class: 'stgc-game-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const timer = el('span', { class: 'stgc-pill' });
    const mineCounter = el('span', { class: 'stgc-pill' });
    const modeBtn = el('button', { class: 'stgc-btn stgc-btn-quiet', type: 'button' });
    const resetBtn = el('button', { class: 'stgc-btn', type: 'button' });
    resetBtn.innerHTML = svgTiny('reset') + '<span>重新开始</span>';
    modeBtn.setAttribute('title', '切换标记模式');
    resetBtn.addEventListener('click', () => {
        if (!mayRestart()) return;
        newRound(state.mines.difficulty);
    });

    modeBtn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!state.mines || state.mines.gameOver || state.mines.won) return;
        state.mines.mode = state.mines.mode === 'open' ? 'flag' : 'open';
        updateToolbar();
        saveMines();
    });

    const mineViewport = el('div', {
        class: 'mine-viewport',
        role: 'region',
        'aria-label': '扫雷可视区域',
    });
    const board = el('div', {
        class: 'mine-board',
        role: 'grid',
        'aria-label': '扫雷棋盘',
    });
    mineViewport.append(board);

    const mineViewTools = el('div', { class: 'mine-view-tools' });
    const zoomMinus = el('button', { class: 'stgc-btn stgc-btn-icon', type: 'button', text: '−', title: '缩小视野' });
    const zoomText = el('span', { class: 'stgc-pill mine-zoom-text' });
    const zoomPlus = el('button', { class: 'stgc-btn stgc-btn-icon', type: 'button', text: '+', title: '放大视野' });
    const zoomReset = el('button', {
        class: 'stgc-btn stgc-btn-quiet',
        type: 'button',
        text: '全盘',
        title: '缩放到整盘可见',
    });
    mineViewTools.append(modeBtn, zoomMinus, zoomText, zoomPlus, zoomReset);

    const hint = el('div', { class: 'stgc-game-hint' });
    info.append(timer, mineCounter);
    head.append(info, resetBtn);
    body.append(difficultyBar, head, mineViewport, mineViewTools, hint);

    function mineStep() {
        return Math.max(12, Math.round(mineCellSize * 0.95));
    }

    function scrollMineView(dx, dy) {
        mineViewport.scrollBy({ left: dx * mineStep(), top: dy * mineStep(), behavior: 'smooth' });
    }

    // Store a logical centre so a change in screen width doesn't shift the selected area.
    function rememberView() {
        if (disposed || !mineViewport.clientWidth || !mineViewport.clientHeight) return;
        const axis = (offset, span, full) => (full > span ? (offset + span / 2) / full : 0.5);
        state.mines.view = {
            zoom: mineZoom,
            x: axis(mineViewport.scrollLeft, mineViewport.clientWidth, mineViewport.scrollWidth),
            y: axis(mineViewport.scrollTop, mineViewport.clientHeight, mineViewport.scrollHeight),
        };
    }
    function layoutBoard() {
        if (disposed) return;
        const s = state.mines;
        const w = mineViewport.clientWidth || 320;
        const h = mineViewport.clientHeight || w;
        const fit = Math.min(48, (Math.min(w, h) - 2) / s.size);
        mineCellSize = Math.max(1, Math.floor(fit * mineZoom * 16) / 16);
        const unit = mineCellSize + 'px';
        board.style.setProperty('--mine-cell-size', unit);
        board.style.gridTemplateColumns = board.style.gridTemplateRows = 'repeat(' + s.size + ', ' + unit + ')';
        board.style.width = board.style.height = s.size * mineCellSize + 'px';
        board.dataset.size = mineViewport.dataset.size = String(s.size);
        zoomText.textContent = Math.round(mineZoom * 100) + '%';
        zoomMinus.disabled = mineZoom <= 1;
        zoomPlus.disabled = mineZoom >= 5;
        const axis = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5);
        mineViewport.scrollLeft = Math.max(0, axis(s.view?.x) * mineViewport.scrollWidth - w / 2);
        mineViewport.scrollTop = Math.max(0, axis(s.view?.y) * mineViewport.scrollHeight - h / 2);
    }
    function setMineZoom(nextZoom) {
        rememberView();
        mineZoom = mineScale(nextZoom);
        state.mines.view.zoom = mineZoom;
        storeScale(state.mines);
        layoutBoard();
        rememberView();
        saveMines();
    }
    mineViewport.addEventListener('scroll', rememberView, { passive: true });
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(layoutBoard) : null;
    observer?.observe(mineViewport);
    if (!observer) window.addEventListener('resize', layoutBoard);

    zoomMinus.addEventListener('click', () => setMineZoom(mineZoom - 0.25));
    zoomPlus.addEventListener('click', () => setMineZoom(mineZoom + 0.25));
    zoomReset.addEventListener('click', () => setMineZoom(1));

    const onMineViewKey = (event) => {
        if (state.currentGame !== 'mines' || !state.mines) return;
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
        const keyMoves = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
        const move = keyMoves[event.key];
        if (!move) return;
        event.preventDefault();
        event.stopPropagation();
        scrollMineView(...move);
    };
    document.addEventListener('keydown', onMineViewKey, true);

    const tick = window.setInterval(() => {
        if (!state.mines || state.mines.gameOver || state.mines.won || !state.mines.startedAt) return;
        state.mines.time = Math.floor((Date.now() - state.mines.startedAt) / 1000);
        updateToolbar();
        saveMines();
    }, 1000);

    let longPressTimer = null;
    let touchGesture = null;
    let suppressedClick = null;
    let lastTouchAt = 0;

    const cancelLongPress = () => {
        clearTimeout(longPressTimer);
        longPressTimer = null;
        touchGesture = null;
    };

    // Pinching the board changes its own scale. Single finger scrolling stays native.
    let pinch = null;
    const distance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    function startPinch(e) {
        if (e.touches.length !== 2) return;
        cancelLongPress();
        if (e.cancelable) e.preventDefault();
        const [a, b] = e.touches;
        const rect = board.getBoundingClientRect();
        pinch = {
            zoom: mineZoom,
            distance: Math.max(1, distance(e.touches)),
            x: ((a.clientX + b.clientX) / 2 - rect.left) / rect.width,
            y: ((a.clientY + b.clientY) / 2 - rect.top) / rect.height,
        };
    }
    function movePinch(e) {
        if (!pinch || e.touches.length !== 2) return;
        if (e.cancelable) e.preventDefault();
        const [a, b] = e.touches;
        const next = mineScale(Math.round((100 * pinch.zoom * distance(e.touches)) / pinch.distance) / 100);
        if (next === mineZoom) return;
        mineZoom = next;
        state.mines.view.zoom = mineZoom;
        layoutBoard();
        const rect = mineViewport.getBoundingClientRect();
        mineViewport.scrollLeft = pinch.x * board.offsetWidth - ((a.clientX + b.clientX) / 2 - rect.left);
        mineViewport.scrollTop = pinch.y * board.offsetHeight - ((a.clientY + b.clientY) / 2 - rect.top);
        rememberView();
    }
    function finishPinch() {
        if (!pinch) return;
        pinch = null;
        rememberView();
        storeScale(state.mines);
        saveMines();
    }
    const pinchEvents = {
        touchstart: startPinch,
        touchmove: movePinch,
        touchend: finishPinch,
        touchcancel: finishPinch,
    };
    for (const [type, fn] of Object.entries(pinchEvents)) mineViewport.addEventListener(type, fn, { passive: false });
    const onPointerDown = (event) => {
        const cell = event.target.closest?.('.mine-cell');
        if (!cell || !board.contains(cell)) return;
        if (event.pointerType !== 'touch' || event.isPrimary === false) return;
        cancelLongPress();
        suppressedClick = null;
        lastTouchAt = Date.now();
        const gesture = {
            id: event.pointerId,
            index: Number(cell.dataset.index),
            x: event.clientX,
            y: event.clientY,
            marked: false,
        };
        touchGesture = gesture;
        longPressTimer = window.setTimeout(() => {
            const current = state.mines;
            if (
                touchGesture !== gesture ||
                !current ||
                current.gameOver ||
                current.won ||
                current.cells[gesture.index].open
            )
                return;
            gesture.marked = true;
            lastTouchAt = Date.now();
            suppressedClick = { index: gesture.index, until: Date.now() + 1100 };
            minesToggleFlag(gesture.index);
            saveMines();
            draw();
        }, 450);
    };

    const onPointerMove = (event) => {
        if (!touchGesture || event.pointerId !== touchGesture.id) return;
        if (Math.hypot(event.clientX - touchGesture.x, event.clientY - touchGesture.y) > 10) cancelLongPress();
    };

    const onPointerUp = (event) => {
        if (!touchGesture || event.pointerId !== touchGesture.id) return;
        lastTouchAt = Date.now();
        if (touchGesture.marked) {
            suppressedClick.until = Date.now() + 1100;
            event.preventDefault();
            event.stopPropagation();
        }
        cancelLongPress();
    };

    const onPointerCancel = (event) => {
        if (event.pointerId === touchGesture?.id) cancelLongPress();
    };

    const onContext = (event) => {
        const cellElement = event.target.closest?.('.mine-cell');
        if (!cellElement || !board.contains(cellElement)) return;
        event.preventDefault();
        event.stopPropagation();
        // 手机长按已经由 pointer timer 处理，避免第二次切换。
        if (touchGesture || Date.now() - lastTouchAt < 900) return;
        minesToggleFlag(Number(cellElement.dataset.index));
        saveMines();
        draw();
    };

    const onCellClick = (event) => {
        const cellElement = event.target.closest?.('.mine-cell');
        if (!cellElement || !board.contains(cellElement)) return;
        if (suppressedClick?.index === Number(cellElement.dataset.index) && Date.now() < suppressedClick.until) {
            suppressedClick = null;
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        const index = Number(cellElement.dataset.index);
        const current = state.mines;
        if (!current) return;
        if (current.mode === 'flag') {
            minesToggleFlag(index);
        } else if (current.cells[index].open && current.cells[index].count > 0) {
            minesChord(index);
        } else {
            minesReveal(index);
        }
        saveMines();
        draw();
    };

    board.addEventListener('pointerdown', onPointerDown);
    board.addEventListener('pointermove', onPointerMove);
    board.addEventListener('pointerleave', cancelLongPress);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
    board.addEventListener('contextmenu', onContext);
    board.addEventListener('click', onCellClick);

    const onKey = (event) => {
        if (state.currentGame !== 'mines' || !state.mines) return;
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
        if (event.key.toLowerCase() === 'f' && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            event.stopPropagation();
            if (!state.mines.gameOver && !state.mines.won) {
                state.mines.mode = state.mines.mode === 'open' ? 'flag' : 'open';
                updateToolbar();
                saveMines();
            }
        }
    };
    document.addEventListener('keydown', onKey, true);

    state.cleanup = () => {
        observer?.disconnect();
        if (!observer) window.removeEventListener('resize', layoutBoard);
        mineViewport.removeEventListener('scroll', rememberView);
        rememberView();
        for (const [type, fn] of Object.entries(pinchEvents)) mineViewport.removeEventListener(type, fn);
        finishPinch();
        disposed = true;
        cancelLongPress();
        window.clearInterval(tick);
        board.removeEventListener('pointerdown', onPointerDown);
        board.removeEventListener('pointermove', onPointerMove);
        board.removeEventListener('pointerleave', cancelLongPress);
        document.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('pointercancel', onPointerCancel);
        board.removeEventListener('contextmenu', onContext);
        board.removeEventListener('click', onCellClick);
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('keydown', onMineViewKey, true);
    };

    function updateDifficultyButtons() {
        difficultyBar.querySelectorAll('.stgc-difficulty-btn').forEach((button) => {
            button.classList.toggle('active', button.dataset.difficulty === state.mines.difficulty);
        });
    }

    function updateToolbar() {
        const s = state.mines;
        if (s.startedAt && !s.gameOver && !s.won) {
            s.time = Math.floor((Date.now() - s.startedAt) / 1000);
        }
        const status = s.gameOver ? '踩雷了' : s.won ? '通关啦' : '';
        timer.innerHTML = svgTiny('clock') + formatTime(s.time);
        mineCounter.innerHTML =
            svgTiny('bomb') + Math.max(0, s.mineCount - s.flags) + '<small>' + s.size + ' × ' + s.size + '</small>';
        hint.textContent =
            status || (s.mode === 'flag' ? '标记中 · 点格子插旗，再点一次取消' : '长按插旗 · 点数字展开 · 双指缩放');
        modeBtn.classList.toggle('active', s.mode === 'flag');
        modeBtn.setAttribute('aria-pressed', String(s.mode === 'flag'));
        board.classList.toggle('flag-mode', s.mode === 'flag');
        modeBtn.innerHTML = svgTiny('flag') + (s.mode === 'flag' ? '标记中' : '标记');
    }

    function draw() {
        const s = state.mines;
        // Keep cells mounted during a gesture: replacing the pressed button
        // loses focus/scroll anchoring and can retarget the following click.
        if (board.children.length !== s.cells.length) {
            board.replaceChildren(
                ...s.cells.map((_, index) => {
                    const button = el('button', { class: 'mine-cell', type: 'button', role: 'gridcell' });
                    button.dataset.index = String(index);
                    return button;
                }),
            );
        }
        if (board.dataset.size !== String(s.size)) layoutBoard();
        s.cells.forEach((cell, index) => {
            const btn = board.children[index];
            const key = `${cell.open}:${cell.flag}:${cell.mine}:${cell.count}`;
            if (btn.dataset.renderKey === key) return;
            btn.dataset.renderKey = key;
            btn.className = `mine-cell${cell.open ? ' open' : ''}${cell.mine && cell.open ? ' mine' : ''}`;
            btn.textContent = '';
            delete btn.dataset.n;
            btn.setAttribute('aria-label', cell.open ? (cell.mine ? '地雷' : `周围 ${cell.count} 个雷`) : '未翻开');
            if (cell.flag && !cell.open) {
                btn.innerHTML = digArt('flag');
                btn.classList.add('flagged');
                btn.setAttribute('aria-label', '已标记');
            } else if (cell.open && cell.mine) {
                btn.innerHTML = digArt('bomb');
            } else if (cell.open && cell.count > 0) {
                btn.innerHTML = numeral(cell.count, 'sg-digit');
                btn.dataset.n = String(cell.count);
            }
        });
        updateDifficultyButtons();
        updateToolbar();
    }

    updateDifficultyButtons();
    draw();
    layoutBoard();
}
