/* ==================== Xiangqi ==================== */
const XIANGQI_KEY = 'silly-game:xiangqi:v1';
const XQ_INIT = [
    ['r', 'n', 'b', 'a', 'k', 'a', 'b', 'n', 'r'],
    ['', '', '', '', '', '', '', '', ''],
    ['', 'c', '', '', '', '', '', 'c', ''],
    ['p', '', 'p', '', 'p', '', 'p', '', 'p'],
    ['', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', ''],
    ['P', '', 'P', '', 'P', '', 'P', '', 'P'],
    ['', 'C', '', '', '', '', '', 'C', ''],
    ['', '', '', '', '', '', '', '', ''],
    ['R', 'N', 'B', 'A', 'K', 'A', 'B', 'N', 'R'],
];
const XQ_GLYPH = {
    r: '車',
    n: '馬',
    b: '象',
    a: '士',
    k: '將',
    c: '炮',
    p: '卒',
    R: '車',
    N: '馬',
    B: '相',
    A: '仕',
    K: '帥',
    C: '炮',
    P: '兵',
};
const xqColor = (p) => (p && p === p.toUpperCase() ? 1 : 2);
const xqType = (p) => (p ? p.toLowerCase() : '');
function xqInside(x, y) {
    return x >= 0 && x < 9 && y >= 0 && y < 10;
}
function xqClone(b) {
    return b.map((r) => r.slice());
}
function xqCountBetween(b, x1, y1, x2, y2) {
    let n = 0;
    if (x1 === x2) {
        const a = Math.min(y1, y2) + 1,
            z = Math.max(y1, y2);
        for (let y = a; y < z; y++) if (b[y][x1]) n++;
    } else {
        const a = Math.min(x1, x2) + 1,
            z = Math.max(x1, x2);
        for (let x = a; x < z; x++) if (b[y1][x]) n++;
    }
    return n;
}
function xqGeneralInCheck(b, color) {
    let g = color === 1 ? 'K' : 'k',
        gx = -1,
        gy = -1;
    for (let y = 0; y < 10; y++)
        for (let x = 0; x < 9; x++)
            if (b[y][x] === g) {
                gx = x;
                gy = y;
            }
    if (gx < 0) return true;
    for (let y = 0; y < 10; y++)
        for (let x = 0; x < 9; x++) {
            const p = b[y][x];
            if (!p || xqColor(p) === color) continue;
            const t = xqType(p);
            if (t === 'r' || t === 'c') {
                if (x === gx || y === gy) {
                    const n = xqCountBetween(b, x, y, gx, gy);
                    if (t === 'r' && n === 0) return true;
                    if (t === 'c' && n === 1) return true;
                }
            }
            if (t === 'p') {
                const dir = xqColor(p) === 1 ? -1 : 1;
                if (y + dir === gy && x === gx) return true;
                if (
                    y + (xqColor(p) === 1 ? -1 : 1) === gy &&
                    Math.abs(x - gx) === 1 &&
                    (xqColor(p) === 1 ? y <= 4 : y >= 5)
                )
                    return true;
            }
            if (t === 'n') {
                for (const [dx, dy, lx, ly] of [
                    [1, 2, 0, 1],
                    [2, 1, 1, 0],
                    [2, -1, 1, 0],
                    [1, -2, 0, -1],
                    [-1, -2, 0, -1],
                    [-2, -1, -1, 0],
                    [-2, 1, -1, 0],
                    [-1, 2, 0, 1],
                ])
                    if (x + dx === gx && y + dy === gy && !b[y + ly]?.[x + lx]) return true;
            }
            if (t === 'b') {
                for (const [dx, dy, ex, ey] of [
                    [2, 2, 1, 1],
                    [2, -2, 1, -1],
                    [-2, 2, -1, 1],
                    [-2, -2, -1, -1],
                ])
                    if (x + dx === gx && y + dy === gy && !b[y + ey]?.[x + ex]) return true;
            }
            if (t === 'a') {
                if (Math.abs(x - gx) === 1 && Math.abs(y - gy) === 1) return true;
            }
            if (t === 'k') {
                if (x === gx && xqCountBetween(b, x, y, gx, gy) === 0) return true;
            }
        }
    return false;
}
function xqPseudo(b, x, y) {
    const p = b[y][x],
        color = xqColor(p),
        t = xqType(p),
        out = [];
    if (!p) return out;
    const add = (nx, ny, info = {}) => {
        if (!xqInside(nx, ny)) return;
        const q = b[ny][nx];
        if (!q) out.push({ x: nx, y: ny, ...info });
        else if (xqColor(q) !== color) out.push({ x: nx, y: ny, capture: true, ...info });
    };
    if (t === 'r') {
        for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            let nx = x + dx,
                ny = y + dy;
            while (xqInside(nx, ny)) {
                if (!b[ny][nx]) out.push({ x: nx, y: ny });
                else {
                    if (xqColor(b[ny][nx]) !== color) out.push({ x: nx, y: ny, capture: true });
                    break;
                }
                nx += dx;
                ny += dy;
            }
        }
    } else if (t === 'c') {
        for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            let nx = x + dx,
                ny = y + dy,
                screen = false;
            while (xqInside(nx, ny)) {
                if (!b[ny][nx]) {
                    if (!screen) out.push({ x: nx, y: ny });
                } else if (!screen) screen = true;
                else {
                    if (xqColor(b[ny][nx]) !== color) out.push({ x: nx, y: ny, capture: true });
                    break;
                }
                nx += dx;
                ny += dy;
            }
        }
    } else if (t === 'n') {
        const arr = [
            [1, 2, 0, 1],
            [2, 1, 1, 0],
            [2, -1, 1, 0],
            [1, -2, 0, -1],
            [-1, -2, 0, -1],
            [-2, -1, -1, 0],
            [-2, 1, -1, 0],
            [-1, 2, 0, 1],
        ];
        for (const [dx, dy, lx, ly] of arr) if (xqInside(x + dx, y + dy) && !b[y + ly]?.[x + lx]) add(x + dx, y + dy);
    } else if (t === 'b') {
        const arr = [
            [2, 2, 1, 1],
            [2, -2, 1, -1],
            [-2, 2, -1, 1],
            [-2, -2, -1, -1],
        ];
        for (const [dx, dy, ex, ey] of arr)
            if (
                xqInside(x + dx, y + dy) &&
                !b[y + ey]?.[x + ex] &&
                ((color === 1 && y + dy >= 5) || (color === 2 && y + dy <= 4))
            )
                add(x + dx, y + dy);
    } else if (t === 'a') {
        for (const [dx, dy] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
        ]) {
            const nx = x + dx,
                ny = y + dy;
            if (xqInside(nx, ny) && nx >= 3 && nx <= 5 && ((color === 1 && ny >= 7) || (color === 2 && ny <= 2)))
                add(nx, ny);
        }
    } else if (t === 'k') {
        for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            const nx = x + dx,
                ny = y + dy;
            if (xqInside(nx, ny) && nx >= 3 && nx <= 5 && ((color === 1 && ny >= 7) || (color === 2 && ny <= 2)))
                add(nx, ny);
        }
    } else if (t === 'p') {
        const d = color === 1 ? -1 : 1;
        add(x, y + d);
        if ((color === 1 && y <= 4) || (color === 2 && y >= 5)) {
            add(x - 1, y);
            add(x + 1, y);
        }
    }
    return out;
}
function xqApply(b, m) {
    const nb = xqClone(b);
    nb[m.toY][m.toX] = nb[m.fromY][m.fromX];
    nb[m.fromY][m.fromX] = '';
    return nb;
}
function xqLegal(game, x, y) {
    const p = game.board[y][x];
    if (!p || xqColor(p) !== game.turn) return [];
    return xqPseudo(game.board, x, y)
        .filter((m) => !xqGeneralInCheck(xqApply(game.board, { fromX: x, fromY: y, toX: m.x, toY: m.y }), game.turn))
        .map((m) => ({ ...m, fromX: x, fromY: y, toX: m.x, toY: m.y }));
}
function xqAll(game, color) {
    const old = game.turn;
    game.turn = color;
    const out = [];
    for (let y = 0; y < 10; y++)
        for (let x = 0; x < 9; x++) if (xqColor(game.board[y][x]) === color) out.push(...xqLegal(game, x, y));
    game.turn = old;
    return out;
}
function xqNew() {
    return {
        board: xqClone(XQ_INIT),
        turn: 1,
        history: [],
        selected: null,
        over: false,
        winner: 0,
        mode: 'ai',
        difficulty: 'normal',
        companion: { enabled: false, settings: getCharacterCompanionSettings() },
        companionSlot: 0,
        mercyTurns: 0,
        companionSpeech: null,
        palette: 'warmwood',
    };
}
function xqSave() {
    try {
        gameStorage.setItem(XIANGQI_KEY, JSON.stringify(state.xiangqi));
    } catch {}
}
function xqLoad() {
    try {
        const g = JSON.parse(gameStorage.getItem(XIANGQI_KEY) || 'null');
        if (
            !g ||
            !Array.isArray(g.board) ||
            g.board.length !== 10 ||
            g.board.some((row) => !Array.isArray(row) || row.length !== 9)
        )
            return null;
        g.mode = ['ai', 'pvp', 'role'].includes(g.mode) ? g.mode : 'ai';
        g.companion =
            g.companion && typeof g.companion === 'object'
                ? g.companion
                : { enabled: false, settings: getCharacterCompanionSettings() };
        g.companion.enabled = !!g.companion.enabled;
        g.companion.settings = { ...getCharacterCompanionSettings(), ...(g.companion.settings || {}) };
        g.difficulty = ['easy', 'normal', 'hard'].includes(g.difficulty) ? g.difficulty : 'normal';
        g.palette = ['qingstone', 'daigreen', 'warmwood', 'inkstone', 'ricepaper'].includes(g.palette)
            ? g.palette
            : 'warmwood';
        g.history = Array.isArray(g.history) ? g.history : [];
        g.turn = g.turn === 2 ? 2 : 1;
        g.aiThinking = false;
        return g;
    } catch {
        return null;
    }
}
function xqApplyMove(g, m) {
    g.history.push({ board: xqClone(g.board), turn: g.turn, over: g.over, winner: g.winner });
    g.board = xqApply(g.board, m);
    g.turn = g.turn === 1 ? 2 : 1;
    const next = xqAll(g, g.turn);
    if (!next.length) {
        g.over = true;
        g.winner = xqGeneralInCheck(g.board, g.turn) ? (g.turn === 1 ? 2 : 1) : 3;
        if (g.winner === 1) recordGameWin('xiangqi');
    }
}
function xqUndo(g) {
    const h = g.history.pop();
    if (!h) return false;
    g.board = h.board;
    g.turn = h.turn;
    g.over = h.over;
    g.winner = h.winner;
    return true;
}
function xqEvalBoard(board) {
    const v = { p: 100, n: 320, b: 250, a: 200, r: 500, c: 450, k: 10000 };
    let s = 0;
    for (let y = 0; y < 10; y++)
        for (let x = 0; x < 9; x++) {
            const p = board[y][x];
            if (!p) continue;
            const value = v[xqType(p)] || 0;
            s += xqColor(p) === 2 ? value : -value;
        }
    return s;
}
function xqSimulate(game, m) {
    return { board: xqApply(game.board, m), turn: game.turn === 1 ? 2 : 1, difficulty: game.difficulty };
}
function xqOrderMoves(game, moves) {
    const v = { p: 100, n: 320, b: 250, a: 200, r: 500, c: 450, k: 10000 };
    const scoreMove = (m) => {
        const captured = game.board[m.toY][m.toX];
        const next = xqApply(game.board, m);
        const enemy = game.turn === 1 ? 2 : 1;
        return (captured ? v[xqType(captured)] : 0) + (xqGeneralInCheck(next, enemy) ? 80 : 0);
    };
    return moves.slice().sort((a, b) => scoreMove(b) - scoreMove(a));
}
function xqSearch(game, depth, alpha, beta) {
    const moves = xqOrderMoves(game, xqAll(game, game.turn));
    if (!moves.length) {
        return xqGeneralInCheck(game.board, game.turn) ? (game.turn === 2 ? -16000 + depth : 16000 - depth) : 0;
    }
    if (depth <= 0) return xqEvalBoard(game.board);
    if (game.turn === 2) {
        let best = -Infinity;
        for (const m of moves) {
            const child = xqSimulate(game, m),
                v = xqSearch(child, depth - 1, alpha, beta);
            if (v > best) best = v;
            if (v > alpha) alpha = v;
            if (alpha >= beta) break;
        }
        return best;
    }
    let best = Infinity;
    for (const m of moves) {
        const child = xqSimulate(game, m),
            v = xqSearch(child, depth - 1, alpha, beta);
        if (v < best) best = v;
        if (v < beta) beta = v;
        if (alpha >= beta) break;
    }
    return best;
}
function xqAI(g) {
    const moves = xqOrderMoves(g, xqAll(g, 2));
    if (!moves.length) return null;
    if (g.difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];
    const depth = g.difficulty === 'hard' ? 3 : 2;
    let bm = moves[0],
        bs = -Infinity;
    for (const m of moves) {
        const child = xqSimulate(g, m);
        let s = xqSearch(child, depth - 1, -Infinity, Infinity);
        s += g.board[m.toY][m.toX] ? 300 : 0;
        s += Math.random() * (g.difficulty === 'hard' ? 1.2 : 4);
        if (s > bs) {
            bs = s;
            bm = m;
        }
    }
    return bm;
}
function renderXiangqi(body) {
    let active = true;
    state.xiangqi = xqLoad() || xqNew();
    state.xiangqi.companionSlot = Number.isInteger(state.xiangqi.companionSlot) ? state.xiangqi.companionSlot : 0;
    state.xiangqi.mercyTurns = Math.max(0, Number(state.xiangqi.mercyTurns) || 0);
    xqSave();
    const toolbar = el('div', { class: 'stgc-status-row' }),
        status = el('div', { class: 'stgc-status-text' }),
        mode = el('button', { class: 'stgc-btn', type: 'button' }),
        difficulty = el('select', { class: 'stgc-select', 'aria-label': '中国象棋难度' });
    difficulty.append(
        el('option', { value: 'easy', text: '简单' }),
        el('option', { value: 'normal', text: '普通' }),
        el('option', { value: 'hard', text: '困难' }),
    );
    const palette = el('select', { class: 'stgc-select', 'aria-label': '中国象棋棋盘配色' });
    [
        ['warmwood', '传统木色'],
        ['qingstone', '青石'],
        ['daigreen', '黛绿'],
        ['inkstone', '墨砚'],
        ['ricepaper', '米杏'],
    ].forEach(([value, text]) => palette.append(el('option', { value, text })));
    const undo = el('button', { class: 'stgc-btn', type: 'button', text: '悔棋' }),
        reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新开始' });
    toolbar.append(status, mode, difficulty, palette, undo, reset);
    const board = el('div', { class: 'xiangqi-board', role: 'grid', 'aria-label': '中国象棋棋盘' });
    const boardLines = el('div', { class: 'xiangqi-board-lines', 'aria-hidden': 'true' });
    boardLines.innerHTML = `<svg viewBox="0 0 800 900" preserveAspectRatio="none"><g class="xq-grid-lines"><line x1="0" y1="0" x2="800" y2="0"></line><line x1="0" y1="100" x2="800" y2="100"></line><line x1="0" y1="200" x2="800" y2="200"></line><line x1="0" y1="300" x2="800" y2="300"></line><line x1="0" y1="400" x2="800" y2="400"></line><line x1="0" y1="500" x2="800" y2="500"></line><line x1="0" y1="600" x2="800" y2="600"></line><line x1="0" y1="700" x2="800" y2="700"></line><line x1="0" y1="800" x2="800" y2="800"></line><line x1="0" y1="900" x2="800" y2="900"></line><line x1="0" y1="0" x2="0" y2="900"></line><line x1="100" y1="0" x2="100" y2="400"></line><line x1="100" y1="500" x2="100" y2="900"></line><line x1="200" y1="0" x2="200" y2="400"></line><line x1="200" y1="500" x2="200" y2="900"></line><line x1="300" y1="0" x2="300" y2="400"></line><line x1="300" y1="500" x2="300" y2="900"></line><line x1="400" y1="0" x2="400" y2="400"></line><line x1="400" y1="500" x2="400" y2="900"></line><line x1="500" y1="0" x2="500" y2="400"></line><line x1="500" y1="500" x2="500" y2="900"></line><line x1="600" y1="0" x2="600" y2="400"></line><line x1="600" y1="500" x2="600" y2="900"></line><line x1="700" y1="0" x2="700" y2="400"></line><line x1="700" y1="500" x2="700" y2="900"></line><line x1="800" y1="0" x2="800" y2="900"></line></g><g class="xq-palace-lines"><line x1="300" y1="0" x2="500" y2="200"></line><line x1="500" y1="0" x2="300" y2="200"></line><line x1="300" y1="700" x2="500" y2="900"></line><line x1="500" y1="700" x2="300" y2="900"></line></g></svg>`;
    const cellsLayer = el('div', { class: 'xiangqi-cells' });
    board.append(boardLines, cellsLayer);
    body.append(toolbar, board);
    const chatCleanup = createBoardCompanionChat(body, () => state.xiangqi, {
        gameType: '中国象棋',
        getSnapshot: (g) => ({ board: g.board, turn: g.turn, moveCount: g.history.length }),
    });
    const draw = () => {
        const g = state.xiangqi;
        board.dataset.palette = g.palette || 'warmwood';
        cellsLayer.innerHTML = '';
        status.textContent = g.over
            ? g.winner === 3
                ? '和棋'
                : g.winner === 1
                  ? '你赢了'
                  : `${boardCompanionModeLabel(g, 'AI')} 赢了`
            : (g.mode === 'ai'
                  ? '你执红，AI执黑；'
                  : g.mode === 'role'
                    ? `你执红，${boardCompanionModeLabel(g)}执黑；`
                    : '双人对战 · ') + (g.turn === 1 ? '红方回合' : '黑方回合');
        mode.textContent = g.mode === 'ai' ? '本地 AI' : g.mode === 'role' ? boardCompanionModeLabel(g) : '双人对战';
        difficulty.value = g.difficulty || 'normal';
        palette.value = g.palette || 'warmwood';
        difficulty.disabled = g.mode === 'pvp';
        undo.disabled = g.history.length === 0 || !!g.aiThinking;
        const legalMoves = g.selected ? xqLegal(g, g.selected.x, g.selected.y) : [];
        for (let y = 0; y < 10; y++)
            for (let x = 0; x < 9; x++) {
                const c = el('div', { class: 'xiangqi-cell', role: 'gridcell' });
                c.dataset.x = String(x);
                c.dataset.y = String(y);
                c.style.left = `${5 + x * 11.25}%`;
                c.style.top = `${5 + y * 10}%`;
                const p = g.board[y][x];
                if (p)
                    c.append(
                        el('span', {
                            class: `xiangqi-piece ${xqColor(p) === 1 ? 'red' : 'black'}`,
                            html: woodDisc() + '<b>' + XQ_GLYPH[p] + '</b>',
                        }),
                    );
                if (g.selected && g.selected.x === x && g.selected.y === y) c.classList.add('selected');
                if (legalMoves.some((m) => m.x === x && m.y === y)) {
                    c.classList.add('legal');
                    c.append(el('span', { class: 'xiangqi-legal-dot', 'aria-hidden': 'true' }));
                }
                cellsLayer.append(c);
            }
    };
    const playAI = async () => {
        const g = state.xiangqi;
        if (g.mode === 'pvp' || g.over || g.turn !== 2 || g.aiThinking) return;
        const { settings, companion } = getBoardCompanionSelection(g);
        if (g.mode === 'role' && (!companion || !settings.connectionProfile)) {
            status.textContent = '请先在“角色陪玩”中选择一个角色和 API 连接配置。';
            return;
        }
        if (g.mode === 'role') g.companion = { enabled: true, settings };
        g.aiThinking = true;
        draw();
        state.xiangqiAiTimer = setTimeout(async () => {
            if (!active || state.currentGame !== 'xiangqi' || state.xiangqi !== g) return;
            try {
                let am;
                if (g.mode === 'role') {
                    const selectedCompanion = getBoardCompanionSelection(g).companion;
                    if (g.mercyTurns > 0) {
                        am = xqPickMercyAI(g);
                        if (!am) throw new Error('放水策略没有找到合法棋步');
                        xqApplyMove(g, am);
                        g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                        g.message = `${selectedCompanion?.name || '对手'} 放了点水。`;
                    } else {
                        const legal = xqAll(g, 2);
                        const result = await generateBoardCompanionMove({
                            gameType: '中国象棋',
                            gameSnapshot: { board: g.board, turn: g.turn, moveCount: g.history.length },
                            legalMoves: legal.map((m) => ({
                                fromX: m.fromX,
                                fromY: m.fromY,
                                toX: m.toX,
                                toY: m.toY,
                                capture: !!g.board[m.toY][m.toX],
                            })),
                            companion: selectedCompanion,
                            settings: getLiveCompanionSettings(g),
                        });
                        if (!active || state.xiangqi !== g) return;
                        am = result.move;
                        g.companionSpeech = result.speech ? { player: 2, text: result.speech } : null;
                        xqApplyMove(g, am);
                    }
                } else {
                    am = xqAI(g);
                    if (am) xqApplyMove(g, am);
                }
                xqSave();
            } catch (error) {
                if (!active || state.xiangqi !== g) return;
                console.warn('[Silly Game] Xiangqi companion failed:', error);
                const am = g.mode === 'role' && g.mercyTurns > 0 ? xqPickMercyAI(g) : xqAI(g);
                if (am) xqApplyMove(g, am);
                if (g.mode === 'role' && g.mercyTurns > 0) g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                xqSave();
            } finally {
                if (active && state.xiangqi === g) {
                    g.aiThinking = false;
                    draw();
                    chatCleanup?.refresh?.();
                }
            }
        }, 220);
    };
    board.addEventListener('click', (e) => {
        const c = e.target.closest('.xiangqi-cell');
        if (!c) return;
        const g = state.xiangqi;
        if (g.over || g.aiThinking) return;
        const x = +c.dataset.x,
            y = +c.dataset.y;
        if (g.mode !== 'pvp' && g.turn !== 1) return;
        const p = g.board[y][x];
        if (!g.selected) {
            if (p && xqColor(p) === g.turn) g.selected = { x, y };
        } else {
            const m = xqLegal(g, g.selected.x, g.selected.y).find((mm) => mm.x === x && mm.y === y);
            if (m) {
                xqApplyMove(g, m);
                g.selected = null;
                xqSave();
                draw();
                playAI();
                return;
            } else if (p && xqColor(p) === g.turn) g.selected = { x, y };
            else g.selected = null;
        }
        draw();
    });
    mode.addEventListener('click', () => {
        const next = state.xiangqi.mode === 'ai' ? 'role' : state.xiangqi.mode === 'role' ? 'pvp' : 'ai',
            diff = state.xiangqi.difficulty || 'normal',
            pal = state.xiangqi.palette || 'warmwood';
        if (state.xiangqiAiTimer) clearTimeout(state.xiangqiAiTimer);
        state.xiangqi = xqNew();
        state.xiangqi.mode = next;
        state.xiangqi.difficulty = diff;
        state.xiangqi.palette = pal;
        state.xiangqi.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        xqSave();
        draw();
        playAI();
    });
    difficulty.addEventListener('change', () => {
        state.xiangqi.difficulty = difficulty.value;
        xqSave();
    });
    palette.addEventListener('change', () => {
        state.xiangqi.palette = palette.value;
        xqSave();
        draw();
    });
    undo.addEventListener('click', () => {
        const g = state.xiangqi;
        if (g.aiThinking) return;
        if (g.mode === 'pvp') xqUndo(g);
        else {
            xqUndo(g);
            xqUndo(g);
        }
        xqSave();
        draw();
    });
    reset.addEventListener('click', () => {
        const next = state.xiangqi.mode,
            diff = state.xiangqi.difficulty || 'normal',
            pal = state.xiangqi.palette || 'warmwood';
        if (state.xiangqiAiTimer) clearTimeout(state.xiangqiAiTimer);
        state.xiangqi = xqNew();
        state.xiangqi.mode = next;
        state.xiangqi.difficulty = diff;
        state.xiangqi.palette = pal;
        state.xiangqi.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        xqSave();
        draw();
        playAI();
    });
    state.cleanup = () => {
        active = false;
        state.xiangqi.aiThinking = false;
        if (state.xiangqiAiTimer) {
            clearTimeout(state.xiangqiAiTimer);
            state.xiangqiAiTimer = null;
        }
        chatCleanup?.();
        xqSave();
    };
    draw();
    playAI();
}
