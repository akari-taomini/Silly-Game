/* ==================== Tetris ==================== */
const TETRIS_KEY = 'silly-game:tetris:v1';
const TETRIS_WIN_LINES = 10;

function tetrisCheckWin(g) {
    if (g.lines < TETRIS_WIN_LINES) return;
    g.won = true;
    recordGameWin('tetris');
}
const blockColors = {
    I: '#82dcef',
    O: '#ffd66e',
    T: '#b09af9',
    S: '#72dba6',
    Z: '#ff8b9f',
    J: '#7fa5fe',
    L: '#ffac74',
};
const TETROMINOES = {
    I: [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
    ],
    O: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
    ],
    T: [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
    ],
    S: [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
    ],
    Z: [
        [0, 0],
        [1, 0],
        [1, 1],
        [2, 1],
    ],
    J: [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
    ],
    L: [
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
    ],
};

function tetrisBag() {
    const a = Object.keys(TETROMINOES);
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
function tetrisPiece(type) {
    return { type, x: 3, y: 0, rot: 0 };
}
function tetrisCells(piece) {
    const base = TETROMINOES[piece.type];
    let cells = base.map(([x, y]) => [x, y]);
    for (let r = 0; r < piece.rot % 4; r++) cells = cells.map(([x, y]) => [-y, x]);
    const minX = Math.min(...cells.map((c) => c[0])),
        minY = Math.min(...cells.map((c) => c[1]));
    return cells.map(([x, y]) => [x - minX, y - minY]);
}
function tetrisCanPlace(g, piece, dx = 0, dy = 0, rot = piece.rot) {
    const test = { ...piece, rot };
    return tetrisCells(test).every(([x, y]) => {
        const nx = test.x + x + dx,
            ny = test.y + y + dy;
        return nx >= 0 && nx < 10 && ny >= 0 && ny < 20 && (g.board[ny]?.[nx] || 0) === 0;
    });
}
function tetrisSpawn(g) {
    if (!g.queue.length) g.queue.push(...tetrisBag());
    const type = g.queue.shift();
    if (g.queue.length < 4) g.queue.push(...tetrisBag());
    g.current = tetrisPiece(type);
    g.current.x = 3;
    g.current.y = 0;
    g.current.rot = 0;
    if (!tetrisCanPlace(g, g.current)) g.over = true;
}
function tetrisNew() {
    const g = {
        board: Array.from({ length: 20 }, () => Array(10).fill(0)),
        queue: [],
        current: null,
        score: 0,
        lines: 0,
        level: 1,
        over: false,
        paused: false,
        startedAt: Date.now(),
        lastDropAt: 0,
    };
    g.queue.push(...tetrisBag(), ...tetrisBag());
    tetrisSpawn(g);
    return g;
}
function saveTetris() {
    try {
        gameStorage.setItem(TETRIS_KEY, JSON.stringify(state.tetris));
    } catch {}
}
function loadTetris() {
    try {
        const x = JSON.parse(gameStorage.getItem(TETRIS_KEY) || 'null');
        if (x?.board?.length === 20) return x;
    } catch {}
    return null;
}

function tetrisLock(g) {
    for (const [x, y] of tetrisCells(g.current)) {
        const nx = g.current.x + x,
            ny = g.current.y + y;
        if (ny >= 0 && ny < 20) g.board[ny][nx] = g.current.type;
    }
    let cleared = 0;
    for (let y = 19; y >= 0; y--) {
        if (g.board[y].every(Boolean)) {
            g.board.splice(y, 1);
            g.board.unshift(Array(10).fill(0));
            cleared++;
            y++;
        }
    }
    if (cleared) {
        const points = [0, 100, 300, 500, 800][cleared] * g.level;
        g.score += points;
        g.lines += cleared;
        g.level = 1 + Math.floor(g.lines / 10);
    }
    tetrisCheckWin(g);
    tetrisSpawn(g);
    g.lastDropAt = performance.now();
    saveTetris();
}
function tetrisMove(dir) {
    const g = state.tetris;
    if (!g || g.over || g.paused) return false;
    let moved = false;
    if (dir === 'left' && tetrisCanPlace(g, g.current, -1, 0)) {
        g.current.x--;
        moved = true;
    }
    if (dir === 'right' && tetrisCanPlace(g, g.current, 1, 0)) {
        g.current.x++;
        moved = true;
    }
    if (dir === 'down') {
        if (tetrisCanPlace(g, g.current, 0, 1)) {
            g.current.y++;
            g.score++;
            moved = true;
        } else {
            tetrisLock(g);
            moved = true;
        }
    }
    if (dir === 'drop') {
        let d = 0;
        while (tetrisCanPlace(g, g.current, 0, d + 1)) d++;
        g.current.y += d;
        g.score += d * 2;
        tetrisLock(g);
        moved = true;
    }
    if (dir === 'rotate') {
        const r = (g.current.rot + 1) % 4;
        if (tetrisCanPlace(g, g.current, 0, 0, r)) {
            g.current.rot = r;
            moved = true;
        } else
            for (const kick of [-1, 1, -2, 2])
                if (tetrisCanPlace(g, g.current, kick, 0, r)) {
                    g.current.x += kick;
                    g.current.rot = r;
                    moved = true;
                    break;
                }
    }
    return moved;
}

function renderTetris(body) {
    state.tetris = loadTetris() || tetrisNew();
    tetrisCheckWin(state.tetris);
    state.tetris.lastDropAt = performance.now();
    saveTetris();

    const top = el('div', { class: 'stgc-status-row' }),
        info = el('div', { class: 'stgc-status-text' }),
        reset = el('button', { class: 'stgc-btn', type: 'button' }),
        pause = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>重新开始</span>';
    top.append(info, pause, reset);

    const wrap = el('div', { class: 'tetris-wrap' }),
        boardWrap = el('div', { class: 'tetris-canvas-wrap' }),
        canvas = el('canvas', { class: 'tetris-canvas', 'aria-label': '俄罗斯方块棋盘' }),
        side = el('div', { class: 'tetris-side' }),
        nextTitle = el('div', { class: 'stgc-side-title', text: '下一个' }),
        next = el('div', { class: 'tetris-next' });
    boardWrap.append(canvas);
    side.append(nextTitle, next);
    wrap.append(boardWrap, side);
    const controls = el('div', { class: 'tetris-controls' });
    const add = (text, fn, cls = '') => {
        const b = el('button', { class: `direction-btn ${cls}`, type: 'button', text });
        b.addEventListener('click', fn);
        controls.append(b);
        return b;
    };
    add(
        '↺',
        () => {
            if (tetrisMove('rotate')) {
                saveTetris();
                renderNow();
            }
        },
        'tetris-rotate',
    );
    add('←', () => {
        if (tetrisMove('left')) {
            saveTetris();
            renderNow();
        }
    });
    add('↓', () => {
        if (tetrisMove('down')) {
            saveTetris();
            renderNow();
        }
    });
    add('→', () => {
        if (tetrisMove('right')) {
            saveTetris();
            renderNow();
        }
    });
    add(
        '⤓',
        () => {
            if (tetrisMove('drop')) {
                saveTetris();
                renderNow();
            }
        },
        'tetris-drop',
    );
    body.append(
        top,
        wrap,
        controls,
        el('div', { class: 'stgc-game-hint', text: '← → 移动 · ↓ 加速 · ↺ 旋转 · ⤓ 直接落底 · 刷新自动保存' }),
    );

    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    let cssW = 0,
        cssH = 0,
        dpr = 1,
        cellSize = 0,
        rafId = 0,
        infoCache = '',
        lastInfoPaint = 0;
    const bgColor = () =>
        getComputedStyle(boardWrap).getPropertyValue('--tetris-empty').trim() ||
        getComputedStyle(boardWrap).getPropertyValue('--SmartThemeBlurTintColor').trim() ||
        '#2b2b2b';
    const fillColor = () =>
        getComputedStyle(boardWrap).getPropertyValue('--tetris-fill').trim() ||
        getComputedStyle(boardWrap).getPropertyValue('--customThemeColor').trim() ||
        getComputedStyle(boardWrap).getPropertyValue('--SmartThemeQuoteColor').trim() ||
        '#8c8c8c';

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        cssW = rect.width || 180;
        cssH = rect.height || 360;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cellSize = Math.min(cssW / 10, cssH / 20);
        drawCanvas(performance.now());
    }

    function roundedRect(x, y, w, h, r) {
        const rr = Math.min(r, Math.min(w, h) / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function drawBlock(x, y, color, ghost = false) {
        const gap = Math.max(1, cellSize * 0.055),
            px = x * cellSize + gap,
            py = y * cellSize + gap,
            size = cellSize - gap * 2;
        roundedRect(px, py, size, size, Math.min(4, cellSize * 0.12));
        ctx.fillStyle = ghost ? 'rgba(255,255,255,.12)' : color;
        ctx.fill();
        if (!ghost) {
            const shine = ctx.createLinearGradient(0, py, 0, py + size);
            shine.addColorStop(0, 'rgba(255,255,255,.20)');
            shine.addColorStop(0.22, 'rgba(255,255,255,0)');
            shine.addColorStop(1, 'rgba(0,0,0,.15)');
            roundedRect(px, py, size, size, Math.min(4, cellSize * 0.12));
            ctx.fillStyle = shine;
            ctx.fill();
            // Four facets on each block and a bright reflected edge.
            ctx.save();
            ctx.translate(px, py);
            ctx.scale(size / 20, size / 20);
            ctx.fillStyle = 'rgba(255,255,255,.33)';
            ctx.beginPath();
            ctx.moveTo(1, 1);
            ctx.lineTo(19, 1);
            ctx.lineTo(15, 5);
            ctx.lineTo(5, 5);
            ctx.lineTo(1, 18);
            ctx.fill();
            ctx.fillStyle = 'rgba(26,12,66,.24)';
            ctx.beginPath();
            ctx.moveTo(2, 19);
            ctx.lineTo(15, 15);
            ctx.lineTo(19, 3);
            ctx.lineTo(19, 19);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.65)';
            ctx.fillRect(3, 3, 5, 1.5);
            ctx.restore();
        }
    }

    function drawCanvas(now) {
        const g = state.tetris;
        if (!g) return;
        ctx.clearRect(0, 0, cssW, cssH);
        ctx.fillStyle = bgColor();
        ctx.fillRect(0, 0, cssW, cssH);

        const emptyFill = 'rgba(255,255,255,.035)';
        for (let y = 0; y < 20; y++)
            for (let x = 0; x < 10; x++) {
                const bx = x * cellSize + Math.max(1, cellSize * 0.055),
                    by = y * cellSize + Math.max(1, cellSize * 0.055),
                    bs = cellSize - Math.max(2, cellSize * 0.11);
                roundedRect(bx, by, bs, bs, Math.min(4, cellSize * 0.12));
                ctx.fillStyle = emptyFill;
                ctx.fill();
            }

        const color = fillColor();
        for (let y = 0; y < 20; y++)
            for (let x = 0; x < 10; x++) if (g.board[y][x]) drawBlock(x, y, blockColors[g.board[y][x]] || color, false);

        if (g.current && !g.over) {
            const interval = Math.max(70, 800 - (g.level - 1) * 60);
            const elapsed = Math.max(0, now - (g.lastDropAt || now));
            const offsets = tetrisCells(g.current);
            let fall = 0;
            while (offsets.every(([x, y]) => g.board[g.current.y + y + fall + 1]?.[g.current.x + x] === 0)) fall++;
            if (fall > 1) for (const [x, y] of offsets) drawBlock(g.current.x + x, g.current.y + y + fall, color, true);
            const canFall = fall > 0;
            const frac = canFall ? Math.min(0.92, elapsed / interval) : 0;
            for (const [x, y] of offsets) {
                const dx = g.current.x + x,
                    dy = g.current.y + y + frac;
                if (dy >= -1 && dy < 20) drawBlock(dx, dy, blockColors[g.current.type] || color, false);
            }
        }

        if (g.over) {
            ctx.fillStyle = 'rgba(0,0,0,.38)';
            ctx.fillRect(0, 0, cssW, cssH);
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            ctx.font = `700 ${Math.max(16, cellSize * 0.62)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('游戏结束', cssW / 2, cssH / 2);
        } else if (g.paused) {
            ctx.fillStyle = 'rgba(0,0,0,.28)';
            ctx.fillRect(0, 0, cssW, cssH);
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            ctx.font = `700 ${Math.max(16, cellSize * 0.62)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('已暂停', cssW / 2, cssH / 2);
        }
    }

    function updateInfo(force = false) {
        const g = state.tetris;
        const text = g.over
            ? `游戏结束 · ${g.score} 分`
            : g.paused
              ? `已暂停 · ${g.score} 分`
              : `${g.score} 分 · ${g.lines} 行 · Lv.${g.level}`;
        const label = `${text} · ${g.won ? '已达标 · 葡萄已解锁' : `消行 ${g.lines}/${TETRIS_WIN_LINES} 解锁葡萄`}`;
        if (force || label !== infoCache) {
            info.textContent = label;
            infoCache = label;
        }
        pause.innerHTML = g.paused
            ? '<i class="fa-solid fa-play"></i><span>继续</span>'
            : '<i class="fa-solid fa-pause"></i><span>暂停</span>';
        const q = g.queue[0] || 'I';
        next.innerHTML = '';
        const p = tetrisPiece(q);
        for (const [x, y] of tetrisCells(p)) {
            const n = el('div', { class: 'tetris-mini-cell' });
            n.style.gridColumn = String(x + 1);
            n.style.gridRow = String(y + 1);
            n.dataset.t = p.type;
            n.style.setProperty('--block', blockColors[p.type]);
            next.append(n);
        }
    }

    function renderNow() {
        drawCanvas(performance.now());
        updateInfo(true);
    }

    const onKey = (e) => {
        if (state.currentGame !== 'tetris') return;
        const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate', ' ': 'drop' }[e.key];
        if (!m) return;
        e.preventDefault();
        e.stopPropagation();
        if (tetrisMove(m)) {
            saveTetris();
            renderNow();
        }
    };
    document.addEventListener('keydown', onKey, true);

    pause.addEventListener('click', () => {
        state.tetris.paused = !state.tetris.paused;
        if (!state.tetris.paused) state.tetris.lastDropAt = performance.now();
        saveTetris();
        renderNow();
    });
    reset.addEventListener('click', () => {
        const best = state.tetris?.best || 0;
        state.tetris = tetrisNew();
        state.tetris.best = best;
        state.tetris.lastDropAt = performance.now();
        saveTetris();
        renderNow();
    });

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
    const media = window.matchMedia('(resolution: 1dppx)');
    const dprRefresh = () => resizeCanvas();
    media.addEventListener?.('change', dprRefresh);

    const loop = (now) => {
        rafId = requestAnimationFrame(loop);
        const g = state.tetris;
        if (!g || state.currentGame !== 'tetris') return;
        if (!g.over && !g.paused) {
            const interval = Math.max(70, 800 - (g.level - 1) * 60);
            let guard = 0;
            while (now - (g.lastDropAt || now) >= interval && guard++ < 5) {
                if (tetrisCanPlace(g, g.current, 0, 1)) {
                    g.current.y++;
                    g.lastDropAt += interval;
                    g.score++;
                    saveTetris();
                } else {
                    tetrisLock(g);
                    break;
                }
            }
        }
        drawCanvas(now);
        if (now - lastInfoPaint > 100 || g.over || g.paused) {
            updateInfo();
            lastInfoPaint = now;
        }
    };

    resizeCanvas();
    updateInfo(true);
    loop(performance.now());
    state.cleanup = () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        media.removeEventListener?.('change', dprRefresh);
        document.removeEventListener('keydown', onKey, true);
        saveTetris();
    };
}
