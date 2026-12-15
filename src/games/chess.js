/* ==================== Chess ==================== */
const CHESS_KEY = 'silly-game:chess:v1';
const CHESS_INIT = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
];
const CHESS_GLYPH = {
    K: '♚',
    Q: '♛',
    R: '♜',
    B: '♝',
    N: '♞',
    P: '♟',
    k: '♚',
    q: '♛',
    r: '♜',
    b: '♝',
    n: '♞',
    p: '♟',
};
const chessColor = (p) => (p && p === p.toUpperCase() ? 1 : 2);
const chessType = (p) => (p ? p.toLowerCase() : '');
function chessCloneBoard(b) {
    return b.map((row) => row.slice());
}
function chessInside(x, y) {
    return x >= 0 && x < 8 && y >= 0 && y < 8;
}
function chessFindKing(board, color) {
    const k = color === 1 ? 'K' : 'k';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (board[y][x] === k) return [x, y];
    return null;
}
function chessPseudoMoves(board, x, y, attackOnly = false) {
    const p = board[y][x],
        color = chessColor(p),
        type = chessType(p),
        out = [];
    if (!p) return out;
    const push = (nx, ny, flags = {}) => {
        if (!chessInside(nx, ny)) return;
        const q = board[ny][nx];
        if (attackOnly) {
            if (!q || chessColor(q) !== color) out.push({ x: nx, y: ny, attack: true, ...flags });
            return;
        }
        if (!q) {
            out.push({ x: nx, y: ny, ...flags });
            return;
        }
        if (chessColor(q) !== color && chessType(q) !== 'k') out.push({ x: nx, y: ny, capture: true, ...flags });
    };
    if (type === 'p') {
        const d = color === 1 ? -1 : 1,
            start = color === 1 ? 6 : 1;
        if (attackOnly) {
            for (const dx of [-1, 1]) if (chessInside(x + dx, y + d)) out.push({ x: x + dx, y: y + d, attack: true });
            return out;
        }
        if (chessInside(x, y + d) && !board[y + d][x]) {
            out.push({ x, y: y + d });
            if (y === start && !board[y + 2 * d][x]) out.push({ x, y: y + 2 * d, double: true });
        }
        for (const dx of [-1, 1]) {
            const nx = x + dx,
                ny = y + d;
            if (!chessInside(nx, ny)) continue;
            const q = board[ny][nx];
            if (q && chessColor(q) !== color) out.push({ x: nx, y: ny, capture: true });
        }
        return out;
    }
    const leaps = {
        n: [
            [1, 2],
            [2, 1],
            [2, -1],
            [1, -2],
            [-1, -2],
            [-2, -1],
            [-2, 1],
            [-1, 2],
        ],
        k: [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
        ],
        b: [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
        ],
        r: [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ],
        q: [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ],
    };
    if (type === 'n' || type === 'k') {
        for (const [dx, dy] of leaps[type]) push(x + dx, y + dy);
        return out;
    }
    for (const [dx, dy] of leaps[type]) {
        let nx = x + dx,
            ny = y + dy;
        while (chessInside(nx, ny)) {
            const q = board[ny][nx];
            if (!q) {
                out.push({ x: nx, y: ny });
            } else {
                if (chessColor(q) !== color && (attackOnly || chessType(q) !== 'k'))
                    out.push({ x: nx, y: ny, capture: true, ...(attackOnly ? { attack: true } : {}) });
                break;
            }
            nx += dx;
            ny += dy;
        }
    }
    return out;
}
function chessAttacked(board, x, y, byColor) {
    for (let yy = 0; yy < 8; yy++)
        for (let xx = 0; xx < 8; xx++) {
            const p = board[yy][xx];
            if (!p || chessColor(p) !== byColor) continue;
            if (chessPseudoMoves(board, xx, yy, true).some((m) => m.x === x && m.y === y)) return true;
        }
    return false;
}
function chessApply(board, m) {
    const next = chessCloneBoard(board),
        p = next[m.fromY][m.fromX];
    next[m.toY][m.toX] = p;
    next[m.fromY][m.fromX] = '';
    if (m.castle === 'k') {
        next[m.fromY][5] = next[m.fromY][7];
        next[m.fromY][7] = '';
    }
    if (m.castle === 'q') {
        next[m.fromY][3] = next[m.fromY][0];
        next[m.fromY][0] = '';
    }
    if (m.enPassant) {
        next[m.fromY][m.toX] = '';
    }
    if (m.promotion) next[m.toY][m.toX] = m.promotion;
    return next;
}
function chessInCheck(board, color) {
    const k = chessFindKing(board, color);
    return !k || chessAttacked(board, k[0], k[1], color === 1 ? 2 : 1);
}
function chessLegalMoves(game, x, y) {
    const board = game.board,
        p = board[y]?.[x];
    if (!p || chessColor(p) !== game.turn) return [];
    let list = chessPseudoMoves(board, x, y, false);
    const type = chessType(p),
        color = game.turn;
    if (
        type === 'p' &&
        game.enPassant &&
        game.enPassant.y === y + (color === 1 ? -1 : 1) &&
        Math.abs(game.enPassant.x - x) === 1
    )
        list.push({ x: game.enPassant.x, y: game.enPassant.y, enPassant: true });
    if (type === 'k' && !chessInCheck(board, color)) {
        const row = color === 1 ? 7 : 0;
        if (
            game.castling?.[color === 1 ? 'K' : 'k'] &&
            board[row][5] === '' &&
            board[row][6] === '' &&
            !chessAttacked(board, 5, row, color === 1 ? 2 : 1) &&
            !chessAttacked(board, 6, row, color === 1 ? 2 : 1)
        )
            list.push({ x: 6, y: row, castle: 'k' });
        if (
            game.castling?.[color === 1 ? 'Q' : 'q'] &&
            board[row][1] === '' &&
            board[row][2] === '' &&
            board[row][3] === '' &&
            !chessAttacked(board, 3, row, color === 1 ? 2 : 1) &&
            !chessAttacked(board, 2, row, color === 1 ? 2 : 1)
        )
            list.push({ x: 2, y: row, castle: 'q' });
    }
    return list.filter((m) => {
        const mm = { ...m, fromX: x, fromY: y, toX: m.x, toY: m.y };
        if ((type === 'p' && m.y === 0) || (type === 'p' && m.y === 7)) mm.promotion = color === 1 ? 'Q' : 'q';
        return !chessInCheck(chessApply(board, mm), color);
    });
}
function chessAllMoves(game, color) {
    const old = game.turn;
    game.turn = color;
    const out = [];
    for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
            if (chessColor(game.board[y][x]) !== color) continue;
            for (const m of chessLegalMoves(game, x, y)) out.push({ ...m, fromX: x, fromY: y, toX: m.x, toY: m.y });
        }
    game.turn = old;
    return out;
}
function chessNew() {
    return {
        board: chessCloneBoard(CHESS_INIT),
        turn: 1,
        history: [],
        selected: null,
        winner: 0,
        over: false,
        mode: 'ai',
        difficulty: 'normal',
        companion: { enabled: false, settings: getCharacterCompanionSettings() },
        companionSlot: 0,
        mercyTurns: 0,
        companionSpeech: null,
        castling: { K: true, Q: true, k: true, q: true },
        enPassant: null,
    };
}
function chessSave() {
    try {
        gameStorage.setItem(CHESS_KEY, JSON.stringify(state.chess));
    } catch {}
}
function chessLoad() {
    try {
        const g = JSON.parse(gameStorage.getItem(CHESS_KEY) || 'null');
        if (!g || !Array.isArray(g.board) || g.board.length !== 8) return null;
        g.mode = ['ai', 'pvp', 'role'].includes(g.mode) ? g.mode : 'ai';
        g.companion =
            g.companion && typeof g.companion === 'object'
                ? g.companion
                : { enabled: false, settings: getCharacterCompanionSettings() };
        g.companion.enabled = !!g.companion.enabled;
        g.companion.settings = { ...getCharacterCompanionSettings(), ...(g.companion.settings || {}) };
        g.difficulty = ['easy', 'normal', 'hard'].includes(g.difficulty) ? g.difficulty : 'normal';
        g.over = !!g.over;
        g.turn = g.turn === 2 ? 2 : 1;
        g.castling = {
            K: g.castling?.K !== false,
            Q: g.castling?.Q !== false,
            k: g.castling?.k !== false,
            q: g.castling?.q !== false,
        };
        g.history = Array.isArray(g.history) ? g.history : [];
        g.aiThinking = false;
        return g;
    } catch {
        return null;
    }
}
function chessApplyMove(game, m) {
    const p = game.board[m.fromY][m.fromX],
        color = game.turn,
        cap = game.board[m.toY][m.toX];
    game.history.push({
        board: chessCloneBoard(game.board),
        turn: game.turn,
        castling: { ...game.castling },
        enPassant: game.enPassant ? { ...game.enPassant } : null,
        over: game.over,
        winner: game.winner,
    });
    game.board = chessApply(game.board, m);
    if (chessType(p) === 'k') {
        if (color === 1) {
            game.castling.K = false;
            game.castling.Q = false;
        } else {
            game.castling.k = false;
            game.castling.q = false;
        }
    }
    if (chessType(p) === 'r') {
        if (m.fromX === 0 && m.fromY === 7) game.castling.Q = false;
        if (m.fromX === 7 && m.fromY === 7) game.castling.K = false;
        if (m.fromX === 0 && m.fromY === 0) game.castling.q = false;
        if (m.fromX === 7 && m.fromY === 0) game.castling.k = false;
    }
    if (cap && chessType(cap) === 'r') {
        if (m.toX === 0 && m.toY === 7) game.castling.Q = false;
        if (m.toX === 7 && m.toY === 7) game.castling.K = false;
        if (m.toX === 0 && m.toY === 0) game.castling.q = false;
        if (m.toX === 7 && m.toY === 0) game.castling.k = false;
    }
    game.enPassant =
        chessType(p) === 'p' && Math.abs(m.toY - m.fromY) === 2 ? { x: m.fromX, y: (m.fromY + m.toY) / 2 } : null;
    game.turn = color === 1 ? 2 : 1;
    const nextMoves = chessAllMoves(game, game.turn);
    if (!nextMoves.length) {
        game.over = true;
        game.winner = chessInCheck(game.board, game.turn) ? color : 3;
        if (game.winner === 1) recordGameWin('chess');
    }
}
function chessUndo(game) {
    const h = game.history.pop();
    if (!h) return false;
    game.board = h.board;
    game.turn = h.turn;
    game.castling = h.castling;
    game.enPassant = h.enPassant;
    game.over = h.over;
    game.winner = h.winner;
    return true;
}
const CHESS_PST = {
    p: [
        0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0,
        5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0,
        0,
    ],
    n: [
        -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0,
        15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0,
        -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
    ],
    b: [
        -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10,
        10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10,
        -20, -10, -10, -10, -10, -10, -10, -20,
    ],
    r: [
        0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0,
        0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ],
    q: [
        -20, -10, -10, 0, 0, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0,
        -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, 0, 0, -10,
        -10, -20,
    ],
    k: [
        20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30,
        -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30,
        -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30, -30,
    ],
};
function chessEval(board) {
    const val = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    let score = 0;
    for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
            const p = board[y][x];
            if (!p) continue;
            const t = chessType(p),
                base = val[t] || 0,
                idx = chessColor(p) === 2 ? y * 8 + x : (7 - y) * 8 + x;
            score += chessColor(p) === 2 ? base + (CHESS_PST[t]?.[idx] || 0) : -(base + (CHESS_PST[t]?.[idx] || 0));
        }
    return score;
}
function chessSimulate(game, m) {
    const p = game.board[m.fromY][m.fromX],
        cap = game.board[m.toY][m.toX],
        color = game.turn;
    const g = {
        board: chessApply(game.board, m),
        turn: color === 1 ? 2 : 1,
        castling: { ...game.castling },
        enPassant: null,
        over: false,
        winner: 0,
        history: [],
        difficulty: game.difficulty,
    };
    if (chessType(p) === 'k') {
        if (color === 1) {
            g.castling.K = false;
            g.castling.Q = false;
        } else {
            g.castling.k = false;
            g.castling.q = false;
        }
    }
    if (chessType(p) === 'r') {
        if (m.fromX === 0 && m.fromY === 7) g.castling.Q = false;
        if (m.fromX === 7 && m.fromY === 7) g.castling.K = false;
        if (m.fromX === 0 && m.fromY === 0) g.castling.q = false;
        if (m.fromX === 7 && m.fromY === 0) g.castling.k = false;
    }
    if (cap && chessType(cap) === 'r') {
        if (m.toX === 0 && m.toY === 7) g.castling.Q = false;
        if (m.toX === 7 && m.toY === 7) g.castling.K = false;
        if (m.toX === 0 && m.toY === 0) g.castling.q = false;
        if (m.toX === 7 && m.toY === 0) g.castling.k = false;
    }
    g.enPassant =
        chessType(p) === 'p' && Math.abs(m.toY - m.fromY) === 2 ? { x: m.fromX, y: (m.fromY + m.toY) / 2 } : null;
    return g;
}
function chessOrderMoves(game, moves) {
    const val = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    return moves.slice().sort((a, b) => {
        const ac = game.board[a.toY][a.toX],
            bc = game.board[b.toY][b.toX];
        const as = (ac ? val[chessType(ac)] : 0) + (a.promotion ? 900 : 0),
            bs = (bc ? val[chessType(bc)] : 0) + (b.promotion ? 900 : 0);
        return bs - as;
    });
}
function chessSearch(game, depth, alpha, beta) {
    const moves = chessOrderMoves(game, chessAllMoves(game, game.turn));
    if (!moves.length) {
        if (chessInCheck(game.board, game.turn)) return game.turn === 2 ? -30000 + depth : 30000 - depth;
        return 0;
    }
    if (depth <= 0) return chessEval(game.board);
    const maximizing = game.turn === 2;
    if (maximizing) {
        let best = -Infinity;
        for (const m of moves) {
            const child = chessSimulate(game, m);
            const v = chessSearch(child, depth - 1, alpha, beta);
            if (v > best) best = v;
            if (v > alpha) alpha = v;
            if (alpha >= beta) break;
        }
        return best;
    }
    let best = Infinity;
    for (const m of moves) {
        const child = chessSimulate(game, m);
        const v = chessSearch(child, depth - 1, alpha, beta);
        if (v < best) best = v;
        if (v < beta) beta = v;
        if (alpha >= beta) break;
    }
    return best;
}
function chessPickAI(game) {
    const moves = chessOrderMoves(game, chessAllMoves(game, 2));
    if (!moves.length) return null;
    if (game.difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];
    const depth = game.difficulty === 'hard' ? 3 : 2;
    let best = -Infinity,
        bm = moves[0];
    for (const m of moves) {
        const child = chessSimulate(game, m);
        let score = chessSearch(child, depth - 1, -Infinity, Infinity);
        score += game.board[m.toY][m.toX] ? 500 : 0;
        score += Math.random() * (game.difficulty === 'hard' ? 1.5 : 5);
        if (score > best) {
            best = score;
            bm = m;
        }
    }
    return bm;
}

function renderChess(body) {
    let active = true;
    state.chess = chessLoad() || chessNew();
    chessSave();
    const toolbar = el('div', { class: 'stgc-status-row' }),
        status = el('div', { class: 'stgc-status-text' });
    const mode = el('button', { class: 'stgc-btn', type: 'button' }),
        difficulty = el('select', { class: 'stgc-select', 'aria-label': '国际象棋难度' });
    difficulty.append(
        el('option', { value: 'easy', text: '简单' }),
        el('option', { value: 'normal', text: '普通' }),
        el('option', { value: 'hard', text: '困难' }),
    );
    const undo = el('button', { class: 'stgc-btn', type: 'button', text: '悔棋' }),
        reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新开始' });
    toolbar.append(status, mode, difficulty, undo, reset);
    const board = el('div', { class: 'chess-board', role: 'grid', 'aria-label': '国际象棋棋盘' });
    body.append(toolbar, board);
    const chatCleanup = createBoardCompanionChat(body, () => state.chess, {
        gameType: '国际象棋',
        getSnapshot: (g) => ({
            board: g.board,
            turn: g.turn,
            selected: g.selected || null,
            moveCount: g.history.length,
        }),
    });
    const draw = () => {
        const g = state.chess;
        board.dataset.turn = String(g.turn);
        board.innerHTML = '';
        status.textContent = g.over
            ? g.winner === 3
                ? '和棋'
                : g.winner === 1
                  ? '你赢了'
                  : `${boardCompanionModeLabel(g, 'AI')} 赢了`
            : (g.mode === 'ai'
                  ? '你执白，AI执黑；'
                  : g.mode === 'role'
                    ? `你执白，${boardCompanionModeLabel(g)}执黑；`
                    : '双人对战 · ') + (g.turn === 1 ? '白方回合' : '黑方回合');
        mode.textContent = g.mode === 'ai' ? '本地 AI' : g.mode === 'role' ? boardCompanionModeLabel(g) : '双人对战';
        difficulty.value = g.difficulty || 'normal';
        difficulty.disabled = g.mode === 'pvp';
        undo.disabled = g.history.length === 0 || !!g.aiThinking;
        for (let y = 0; y < 8; y++)
            for (let x = 0; x < 8; x++) {
                const c = el('div', { class: 'chess-cell', role: 'gridcell' });
                c.dataset.x = String(x);
                c.dataset.y = String(y);
                if ((x + y) % 2) c.classList.add('dark');
                const p = g.board[y][x];
                if (g.selected && g.selected.x === x && g.selected.y === y) c.classList.add('selected');
                if (p)
                    c.append(
                        el('span', {
                            class: `chess-piece ${chessColor(p) === 1 ? 'light' : 'dark-piece'}`,
                            html: carving(p),
                            'aria-label': (chessColor(p) === 1 ? '白' : '黑') + CHESS_GLYPH[p],
                        }),
                    );
                if (g.selected && chessLegalMoves(g, g.selected.x, g.selected.y).some((m) => m.x === x && m.y === y))
                    c.classList.add('legal');
                board.append(c);
            }
    };
    const playAI = async () => {
        const g = state.chess;
        if (g.mode === 'pvp' || g.over || g.turn !== 2 || g.aiThinking) return;
        const { settings, companion } = getBoardCompanionSelection(g);
        if (g.mode === 'role' && (!companion || !settings.connectionProfile)) {
            status.textContent = '请先在“角色陪玩”中选择一个角色和 API 连接配置。';
            return;
        }
        if (g.mode === 'role') g.companion = { enabled: true, settings };
        g.aiThinking = true;
        draw();
        state.chessAiTimer = setTimeout(async () => {
            if (!active || state.currentGame !== 'chess' || state.chess !== g) return;
            try {
                let aiMove,
                    speech = '';
                if (g.mode === 'role') {
                    const selectedCompanion = getBoardCompanionSelection(g).companion;
                    if (g.mercyTurns > 0) {
                        aiMove = chessPickMercyAI(g);
                        if (!aiMove) throw new Error('放水策略没有找到合法棋步');
                        chessApplyMove(g, { ...aiMove, fromX: aiMove.fromX, toX: aiMove.x, toY: aiMove.y });
                        g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                        g.message = `${selectedCompanion?.name || '对手'} 放了点水。`;
                    } else {
                        const legal = chessAllMoves(g, 2);
                        const result = await generateBoardCompanionMove({
                            gameType: '国际象棋',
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
                        if (!active || state.chess !== g) return;
                        aiMove = result.move;
                        speech = result.speech;
                        g.companionSpeech = speech ? { player: 2, text: speech } : null;
                        chessApplyMove(g, { ...aiMove, fromX: aiMove.fromX, toX: aiMove.x, toY: aiMove.y });
                        if (speech) g.message = `${selectedCompanion?.name || '对手'}：“${speech}”`;
                    }
                } else {
                    aiMove = chessPickAI(g);
                    if (aiMove) chessApplyMove(g, { ...aiMove, fromX: aiMove.fromX, toX: aiMove.x, toY: aiMove.y });
                }
                chessSave();
            } catch (error) {
                if (!active || state.chess !== g) return;
                console.warn('[Silly Game] Chess companion failed:', error);
                const aiMove = g.mode === 'role' && g.mercyTurns > 0 ? chessPickMercyAI(g) : chessPickAI(g);
                if (aiMove) {
                    chessApplyMove(g, { ...aiMove, fromX: aiMove.fromX, toX: aiMove.x, toY: aiMove.y });
                    if (g.mode === 'role' && g.mercyTurns > 0) g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                }
                chessSave();
            } finally {
                if (active && state.chess === g) {
                    g.aiThinking = false;
                    draw();
                    chatCleanup?.refresh?.();
                }
            }
        }, 220);
    };
    board.addEventListener('click', (e) => {
        const c = e.target.closest('.chess-cell');
        if (!c) return;
        const g = state.chess;
        if (g.over || g.aiThinking) return;
        const x = +c.dataset.x,
            y = +c.dataset.y;
        if (g.mode !== 'pvp' && g.turn !== 1) return;
        const p = g.board[y][x];
        if (!g.selected) {
            if (p && chessColor(p) === g.turn) g.selected = { x, y };
        } else {
            const m = chessLegalMoves(g, g.selected.x, g.selected.y).find((mm) => mm.x === x && mm.y === y);
            if (m) {
                chessApplyMove(g, { ...m, fromX: g.selected.x, fromY: g.selected.y, toX: x, toY: y });
                g.selected = null;
                chessSave();
                draw();
                playAI();
                return;
            } else if (p && chessColor(p) === g.turn) g.selected = { x, y };
            else g.selected = null;
        }
        draw();
    });
    mode.addEventListener('click', () => {
        if (state.chessAiTimer) clearTimeout(state.chessAiTimer);
        const next = state.chess.mode === 'ai' ? 'role' : state.chess.mode === 'role' ? 'pvp' : 'ai';
        const st = getCharacterCompanionSettings();
        state.chess = chessNew();
        state.chess.mode = next;
        state.chess.difficulty = difficulty.value || 'normal';
        state.chess.companion = { enabled: next === 'role', settings: st };
        chessSave();
        draw();
        playAI();
    });
    difficulty.addEventListener('change', () => {
        state.chess.difficulty = difficulty.value;
        chessSave();
    });
    undo.addEventListener('click', () => {
        const g = state.chess;
        if (g.aiThinking) return;
        if (g.mode === 'pvp') chessUndo(g);
        else {
            chessUndo(g);
            chessUndo(g);
        }
        chessSave();
        draw();
    });
    reset.addEventListener('click', () => {
        const next = state.chess.mode,
            diff = state.chess.difficulty || 'normal';
        if (state.chessAiTimer) clearTimeout(state.chessAiTimer);
        state.chess = chessNew();
        state.chess.mode = next;
        state.chess.difficulty = diff;
        state.chess.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        chessSave();
        draw();
        playAI();
    });
    state.cleanup = () => {
        active = false;
        state.chess.aiThinking = false;
        if (state.chessAiTimer) {
            clearTimeout(state.chessAiTimer);
            state.chessAiTimer = null;
        }
        chatCleanup?.();
        chessSave();
    };
    draw();
    playAI();
}
