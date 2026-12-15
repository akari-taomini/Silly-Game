/* ==================== Go ==================== */
const GO_DEFAULT_SIZE = 13;
const GO_SIZE_OPTIONS = [9, 13, 19];
const GO_KEY = 'silly-game:go:v2';

function goIndex(size, x, y) {
    return y * size + x;
}
function goXY(size, i) {
    return [i % size, Math.floor(i / size)];
}
function goNeighbors(size, i) {
    const [x, y] = goXY(size, i),
        a = [];
    if (x > 0) a.push(i - 1);
    if (x < size - 1) a.push(i + 1);
    if (y > 0) a.push(i - size);
    if (y < size - 1) a.push(i + size);
    return a;
}
function goCloneBoard(b) {
    return b.slice();
}
function goGroup(size, board, start) {
    const color = board[start];
    if (!color) return { stones: [], liberties: new Set() };
    const stones = [],
        libs = new Set(),
        seen = new Set([start]),
        q = [start];
    while (q.length) {
        const i = q.pop();
        stones.push(i);
        for (const n of goNeighbors(size, i)) {
            if (board[n] === 0) libs.add(n);
            else if (board[n] === color && !seen.has(n)) {
                seen.add(n);
                q.push(n);
            }
        }
    }
    return { stones, liberties: libs };
}
function goRemoveGroup(board, group) {
    group.stones.forEach((i) => (board[i] = 0));
}
function goStarPoints(size) {
    if (size === 9)
        return [
            [2, 2],
            [6, 2],
            [4, 4],
            [2, 6],
            [6, 6],
        ];
    if (size === 13)
        return [
            [3, 3],
            [9, 3],
            [6, 6],
            [3, 9],
            [9, 9],
        ];
    return [
        [3, 3],
        [9, 3],
        [15, 3],
        [3, 9],
        [9, 9],
        [15, 9],
        [3, 15],
        [9, 15],
        [15, 15],
    ];
}
function goMove(game, index, player) {
    const size = game.size;
    if (game.over || game.board[index] !== 0 || player !== game.turn) return false;
    const previousKey = game.board.join('');
    const next = goCloneBoard(game.board);
    next[index] = player;
    const opponent = player === 1 ? 2 : 1;
    let captured = 0;

    for (const n of goNeighbors(size, index)) {
        if (next[n] !== opponent) continue;
        const group = goGroup(size, next, n);
        if (group.liberties.size === 0) {
            captured += group.stones.length;
            goRemoveGroup(next, group);
        }
    }

    const own = goGroup(size, next, index);
    if (own.liberties.size === 0 && captured === 0) return false;

    const nextKey = next.join('');
    if (nextKey === game.ko) return false;

    game.history.push({
        board: game.board.slice(),
        turn: game.turn,
        ko: game.ko,
        captured: game.captured.slice(),
        passes: game.passes,
    });
    game.board = next;
    game.turn = opponent;
    game.captured[player - 1] += captured;
    game.ko = captured === 1 ? previousKey : '';
    game.passes = 0;
    return true;
}
function goUndo(game) {
    const h = game.history.pop();
    if (!h) return false;
    game.board = h.board;
    game.turn = h.turn;
    game.ko = h.ko;
    game.captured = h.captured;
    game.passes = h.passes;
    game.over = false;
    game.winner = 0;
    game.aiThinking = false;
    return true;
}
function goCountScore(game) {
    const size = game.size;
    const seen = new Set();
    let black = game.captured[0],
        white = game.captured[1];
    for (let i = 0; i < game.board.length; i++) {
        if (game.board[i] !== 0 || seen.has(i)) continue;
        const q = [i],
            region = [],
            owners = new Set();
        seen.add(i);
        while (q.length) {
            const p = q.pop();
            region.push(p);
            for (const n of goNeighbors(size, p)) {
                if (game.board[n] === 0 && !seen.has(n)) {
                    seen.add(n);
                    q.push(n);
                } else if (game.board[n]) {
                    owners.add(game.board[n]);
                }
            }
        }
        if (owners.size === 1) {
            if (owners.has(1)) black += region.length;
            else white += region.length;
        }
    }
    return { black, white: white + 6.5 };
}

function goFinish(game) {
    if (game.passes < 2) return;
    const score = goCountScore(game);
    game.over = true;
    game.winner = score.black > score.white ? 1 : 2;
    if (game.winner === 1) recordGameWin('go');
}

function goPass(game) {
    if (game.over) return false;
    game.history.push({
        board: game.board.slice(),
        turn: game.turn,
        ko: game.ko,
        captured: game.captured.slice(),
        passes: game.passes,
    });
    game.passes++;
    game.turn = game.turn === 1 ? 2 : 1;
    goFinish(game);
    return true;
}
function goCandidates(game) {
    const size = game.size;
    const set = new Set();
    game.board.forEach((v, i) => {
        if (v)
            goNeighbors(size, i).forEach((n) => {
                if (game.board[n] === 0) set.add(n);
            });
    });
    if (!set.size) {
        const center = Math.floor((size * size) / 2);
        if (game.board[center] === 0) set.add(center);
        for (let i = 0; i < game.board.length; i++) {
            if (game.board[i] === 0) set.add(i);
            if (set.size >= Math.min(32, game.board.length)) break;
        }
    }
    return [...set];
}
function goSimpleAI(game) {
    const size = game.size;
    const cands = goCandidates(game);
    const me = 2;
    let best = null,
        bestScore = -Infinity;
    const center = (size - 1) / 2;

    for (const i of cands) {
        const tmp = {
            size,
            board: game.board.slice(),
            history: [],
            captured: game.captured.slice(),
            turn: me,
            ko: game.ko,
            passes: game.passes,
            over: false,
            aiThinking: false,
        };
        if (!goMove(tmp, i, me)) continue;

        const own = goGroup(size, tmp.board, i);
        const [x, y] = goXY(size, i);
        const centerDistance = Math.abs(center - x) + Math.abs(center - y);
        let score = 0;
        score += (tmp.captured[1] - game.captured[1]) * 35;
        score += own.liberties.size * 5;
        score += Math.max(0, size - centerDistance) * 0.8;

        // 压制对手周围的弱子群。
        for (const n of goNeighbors(size, i)) {
            if (tmp.board[n] === 1) {
                const opp = goGroup(size, tmp.board, n);
                if (opp.liberties.size <= 2) score += (3 - opp.liberties.size) * 7;
            }
        }

        if (score > bestScore) {
            bestScore = score;
            best = i;
        }
    }
    return best;
}
function newGo(size = GO_DEFAULT_SIZE, mode = 'ai', boardPalette = 'qingstone') {
    return {
        size,
        board: Array(size * size).fill(0),
        turn: 1,
        captured: [0, 0],
        history: [],
        ko: '',
        passes: 0,
        over: false,
        mode,
        aiThinking: false,
        companion: { enabled: false, settings: getCharacterCompanionSettings() },
        companionSlot: 0,
        mercyTurns: 0,
        companionSpeech: null,
        boardPalette: Object.hasOwn(BOARD_PALETTES, boardPalette) ? boardPalette : 'qingstone',
    };
}
function saveGo() {
    if (state.go) goFinish(state.go);
    try {
        gameStorage.setItem(GO_KEY, JSON.stringify(state.go));
    } catch {}
}
function loadGo() {
    try {
        const g = JSON.parse(gameStorage.getItem(GO_KEY) || 'null');
        if (!g || !GO_SIZE_OPTIONS.includes(Number(g.size))) return null;
        const size = Number(g.size);
        if (!Array.isArray(g.board) || g.board.length !== size * size) return null;
        g.size = size;
        g.mode = ['ai', 'pvp', 'role'].includes(g.mode) ? g.mode : 'ai';
        g.companion =
            g.companion && typeof g.companion === 'object'
                ? g.companion
                : { enabled: false, settings: getCharacterCompanionSettings() };
        g.companion.enabled = !!g.companion.enabled;
        g.companion.settings = { ...getCharacterCompanionSettings(), ...(g.companion.settings || {}) };
        g.boardPalette = Object.hasOwn(BOARD_PALETTES, g.boardPalette) ? g.boardPalette : 'qingstone';
        g.aiThinking = false;
        return g;
    } catch {
        return null;
    }
}
function renderGo(body) {
    let active = true;
    state.go = loadGo() || newGo(GO_DEFAULT_SIZE, 'ai', 'qingstone');
    state.go.companionSlot = Number.isInteger(state.go.companionSlot) ? state.go.companionSlot : 0;
    state.go.mercyTurns = Math.max(0, Number(state.go.mercyTurns) || 0);
    state.go.mode = ['ai', 'pvp', 'role'].includes(state.go.mode) ? state.go.mode : 'ai';
    state.go.companion =
        state.go.companion && typeof state.go.companion === 'object'
            ? state.go.companion
            : { enabled: false, settings: getCharacterCompanionSettings() };
    state.go.companion.enabled = !!state.go.companion.enabled;
    state.go.companion.settings = { ...getCharacterCompanionSettings(), ...(state.go.companion.settings || {}) };
    saveGo();
    const sizeRow = el('div', { class: 'go-size-row' }),
        sizeLabel = el('span', { class: 'go-size-label', text: '棋盘' });
    sizeRow.append(sizeLabel);
    const sizeButtons = new Map();
    const paletteLabel = el('span', { class: 'go-size-label', text: '棋色' });
    const paletteSelect = el('select', {
        class: 'text_pole stgc-select go-palette-select',
        'aria-label': '围棋棋盘配色',
    });
    Object.entries(BOARD_PALETTES).forEach(([value, item]) =>
        paletteSelect.append(el('option', { value, text: item.name })),
    );
    paletteSelect.value = state.go.boardPalette;
    sizeRow.append(paletteLabel, paletteSelect);
    GO_SIZE_OPTIONS.forEach((size) => {
        const b = el('button', { class: 'stgc-btn go-size-btn', type: 'button', text: `${size}×${size}` });
        b.addEventListener('click', () => {
            if (state.go.size === size) return;
            const next = newGo(size, state.go.mode, state.go.boardPalette);
            next.companion = { enabled: state.go.mode === 'role', settings: getCharacterCompanionSettings() };
            state.go = next;
            saveGo();
            draw();
            ai();
        });
        sizeButtons.set(size, b);
        sizeRow.append(b);
    });
    const top = el('div', { class: 'stgc-status-row' }),
        status = el('div', { class: 'stgc-status-text' }),
        mode = el('button', { class: 'stgc-btn', type: 'button' }),
        undo = el('button', { class: 'stgc-btn', type: 'button', text: '悔棋' }),
        pass = el('button', { class: 'stgc-btn', type: 'button', text: '停一手' }),
        reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新开始' });
    top.append(status, mode, undo, pass, reset);
    const board = el('div', { class: 'go-board' });
    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '双方连续停一手后结算 · 黑方胜利解锁茶叶 · 白贴 6.5 目，采用简化数目规则',
    });
    body.append(sizeRow, top, board, hint);
    const cellsLayer = el('div', { class: 'go-cells-layer' });
    board.append(cellsLayer);
    const chatCleanup = createBoardCompanionChat(body, () => state.go, {
        gameType: '围棋',
        getSnapshot: (g) => ({ size: g.size, board: g.board, turn: g.turn, captured: g.captured, passes: g.passes }),
    });
    const draw = () => {
        const g = state.go,
            size = g.size;
        cellsLayer.innerHTML = intersectionGrid(size);
        board.style.setProperty('--go-size', String(size));
        board.style.setProperty('--go-step', `calc(100% / ${size - 1})`);
        board.dataset.size = String(size);
        board.dataset.palette = g.boardPalette;
        paletteSelect.value = g.boardPalette;
        sizeButtons.forEach((btn, s) => btn.classList.toggle('is-selected', s === size));
        mode.textContent = g.mode === 'ai' ? '本地 AI' : g.mode === 'role' ? boardCompanionModeLabel(g) : '双人对战';
        undo.disabled = g.history.length === 0 || g.aiThinking;
        pass.disabled = g.over || g.aiThinking;
        reset.disabled = g.aiThinking;
        if (g.over) {
            const sc = goCountScore(g);
            status.textContent = `结束 · ${g.winner === 1 ? '黑胜' : '白胜'} · 黑 ${sc.black.toFixed(1)} · 白 ${sc.white.toFixed(1)}`;
        } else if (g.aiThinking)
            status.textContent = g.mode === 'role' ? `${boardCompanionModeLabel(g)} 思考中…` : 'AI 思考中…';
        else status.textContent = `${g.turn === 1 ? '黑棋' : '白棋'} · 提子 ${g.captured[0]} / ${g.captured[1]}`;
        const stars = new Set(goStarPoints(size).map(([x, y]) => goIndex(size, x, y)));
        for (let i = 0; i < size * size; i++) {
            const c = el('div', { class: 'go-cell', role: 'button', tabindex: '0' });
            if (g.board[i] === 1) c.classList.add('black');
            if (g.board[i] === 2) c.classList.add('white');
            if (g.board[i]) c.innerHTML = goStone(g.board[i]);
            if (stars.has(i)) c.classList.add('star');
            c.dataset.index = String(i);
            c.setAttribute('aria-label', `第 ${Math.floor(i / size) + 1} 行，第 ${(i % size) + 1} 列`);
            cellsLayer.append(c);
        }
    };
    const ai = async () => {
        const g = state.go;
        if (g.mode === 'pvp' || g.over || g.turn !== 2 || g.aiThinking) return;
        const { settings, companion } = getBoardCompanionSelection(g);
        if (g.mode === 'role' && (!companion || !settings.connectionProfile)) {
            status.textContent = '请先在“角色陪玩”中选择一个角色和 API 连接配置。';
            return;
        }
        if (g.mode === 'role') g.companion = { enabled: true, settings };
        g.aiThinking = true;
        draw();
        const timer = window.setTimeout(async () => {
            if (!active || state.currentGame !== 'go' || state.go !== g) return;
            try {
                let move = null;
                if (g.mode === 'role') {
                    const selectedCompanion = getBoardCompanionSelection(g).companion;
                    if (g.mercyTurns > 0) {
                        move = goPickMercyAI(g);
                        if (move == null) {
                            goPass(g);
                        } else if (!goMove(g, move, 2)) throw new Error('放水策略没有找到合法棋步');
                        g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                        g.message = `${selectedCompanion?.name || '对手'} 放了点水。`;
                    } else {
                        const candidates = goCandidates(g).filter((i) => {
                            const tmp = {
                                size: g.size,
                                board: g.board.slice(),
                                history: [],
                                captured: g.captured.slice(),
                                turn: 2,
                                ko: g.ko,
                                passes: g.passes,
                                over: false,
                                aiThinking: false,
                            };
                            return goMove(tmp, i, 2);
                        });
                        const legal = candidates.map((index) => ({ index }));
                        legal.push({ index: -1, action: 'pass' });
                        const result = await generateBoardCompanionMove({
                            gameType: '围棋',
                            gameSnapshot: {
                                size: g.size,
                                board: g.board,
                                turn: g.turn,
                                captured: g.captured,
                                passes: g.passes,
                            },
                            legalMoves: legal,
                            companion: selectedCompanion,
                            settings: getLiveCompanionSettings(g),
                        });
                        if (!active || state.go !== g) return;
                        g.companionSpeech = result.speech ? { player: 2, text: result.speech } : null;
                        move = Number(result.move.index);
                        if (move === -1) {
                            goPass(g);
                        } else if (!goMove(g, move, 2)) throw new Error('非法棋步');
                    }
                } else {
                    move = goSimpleAI(g);
                    if (move == null) {
                        goPass(g);
                    } else goMove(g, move, 2);
                }
                saveGo();
            } catch (error) {
                if (!active || state.go !== g) return;
                console.warn('[Silly Game] Go companion failed:', error);
                const move = g.mode === 'role' && g.mercyTurns > 0 ? goPickMercyAI(g) : goSimpleAI(g);
                if (move == null) {
                    goPass(g);
                } else goMove(g, move, 2);
                if (g.mode === 'role' && g.mercyTurns > 0) g.mercyTurns = Math.max(0, g.mercyTurns - 1);
                saveGo();
            } finally {
                if (active && state.go === g) {
                    g.aiThinking = false;
                    draw();
                    chatCleanup?.refresh?.();
                }
            }
        }, 180);
        state.goAiTimer = timer;
    };
    const playIndex = (index) => {
        const g = state.go;
        if (g.over || g.aiThinking) return;
        if (g.mode !== 'pvp' && g.turn !== 1) return;
        if (goMove(g, index, g.turn)) {
            saveGo();
            draw();
            ai();
        }
    };
    board.addEventListener('click', (e) => {
        const c = e.target.closest?.('.go-cell');
        if (!c) return;
        playIndex(Number(c.dataset.index));
    });
    board.addEventListener('keydown', (e) => {
        const c = e.target.closest?.('.go-cell');
        if (!c || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        playIndex(Number(c.dataset.index));
    });
    paletteSelect.addEventListener('change', () => {
        state.go.boardPalette = Object.hasOwn(BOARD_PALETTES, paletteSelect.value) ? paletteSelect.value : 'qingstone';
        saveGo();
        draw();
    });
    mode.addEventListener('click', () => {
        const next = state.go.mode === 'ai' ? 'role' : state.go.mode === 'role' ? 'pvp' : 'ai';
        state.go = newGo(state.go.size, next, state.go.boardPalette);
        state.go.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        saveGo();
        draw();
        ai();
    });
    undo.addEventListener('click', () => {
        const g = state.go;
        if (g.aiThinking) return;
        if (g.mode === 'pvp') goUndo(g);
        else if (g.history.length >= 2) {
            goUndo(g);
            goUndo(g);
        } else goUndo(g);
        saveGo();
        draw();
    });
    pass.addEventListener('click', () => {
        const g = state.go;
        if (g.over || g.aiThinking) return;
        goPass(g);
        saveGo();
        draw();
        ai();
    });
    reset.addEventListener('click', () => {
        const next = state.go.mode,
            size = state.go.size;
        state.go = newGo(size, next, state.go.boardPalette);
        state.go.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        saveGo();
        draw();
        ai();
    });
    state.cleanup = () => {
        active = false;
        state.go.aiThinking = false;
        if (state.goAiTimer) {
            window.clearTimeout(state.goAiTimer);
            state.goAiTimer = null;
        }
        chatCleanup?.();
        saveGo();
    };
    draw();
    ai();
}
