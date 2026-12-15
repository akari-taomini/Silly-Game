/* ==================== Gomoku ==================== */

const GOMOKU_SIZE = 15;
const GOMOKU_STORAGE_KEY = 'silly-game:gomoku:v1';

function saveGomoku() {
    try {
        if (state.gomoku)
            gameStorage.setItem(GOMOKU_STORAGE_KEY, JSON.stringify({ ...state.gomoku, aiThinking: false }));
    } catch {
        /* ignore */
    }
}

function loadGomoku() {
    try {
        const g = JSON.parse(gameStorage.getItem(GOMOKU_STORAGE_KEY) || 'null');
        if (
            !g ||
            !Array.isArray(g.board) ||
            g.board.length !== GOMOKU_SIZE ** 2 ||
            !g.board.every((v) => [0, 1, 2].includes(v)) ||
            ![1, 2].includes(g.current)
        )
            return null;
        const mode = ['ai', 'role', 'pvp'].includes(g.mode) ? g.mode : 'ai';
        return {
            ...newGomoku(mode, g.boardPalette),
            ...g,
            mode,
            history: Array.isArray(g.history) ? g.history : [],
            aiThinking: false,
        };
    } catch {
        return null;
    }
}
const BOARD_PALETTES = {
    qingstone: { name: '青石', board: '#7f9c9a', line: '#324a49', edge: '#6d8785' },
    daigreen: { name: '黛绿', board: '#6f8475', line: '#2e3d35', edge: '#5f7466' },
    warmwood: { name: '檀棕', board: '#b18f73', line: '#5b4637', edge: '#9b785d' },
    inkstone: { name: '墨砚', board: '#727879', line: '#34383a', edge: '#62686a' },
    ricepaper: { name: '米杏', board: '#c9b89a', line: '#6f6252', edge: '#b5a27f' },
};

function newGomoku(mode = 'ai', boardPalette = 'qingstone') {
    return {
        board: Array(GOMOKU_SIZE * GOMOKU_SIZE).fill(0),
        current: 1,
        winner: 0,
        over: false,
        mode,
        companion: { enabled: mode === 'role', settings: getCharacterCompanionSettings() },
        companionSlot: 0,
        mercyTurns: 0,
        companionSpeech: null,
        moves: 0,
        aiThinking: false,
        history: [],
        boardPalette: Object.hasOwn(BOARD_PALETTES, boardPalette) ? boardPalette : 'qingstone',
    };
}

function gomokuXY(index) {
    return { x: index % GOMOKU_SIZE, y: Math.floor(index / GOMOKU_SIZE) };
}

function gomokuIndex(x, y) {
    return y * GOMOKU_SIZE + x;
}

function gomokuInBounds(x, y) {
    return x >= 0 && x < GOMOKU_SIZE && y >= 0 && y < GOMOKU_SIZE;
}

function gomokuCountDirection(game, x, y, dx, dy, player) {
    let count = 0;
    let nx = x + dx;
    let ny = y + dy;
    while (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === player) {
        count++;
        nx += dx;
        ny += dy;
    }
    return count;
}

function gomokuCheckWin(game, index, player) {
    const { x, y } = gomokuXY(index);
    return [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
    ].some(([dx, dy]) => {
        const total =
            1 + gomokuCountDirection(game, x, y, dx, dy, player) + gomokuCountDirection(game, x, y, -dx, -dy, player);
        return total >= 5;
    });
}

function gomokuCandidateCells(game) {
    const stones = [];
    game.board.forEach((v, i) => {
        if (v) stones.push(i);
    });
    if (!stones.length) return [gomokuIndex(7, 7)];

    const candidates = new Set();
    for (const index of stones) {
        const { x, y } = gomokuXY(index);
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const nx = x + dx,
                    ny = y + dy;
                if (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === 0) {
                    candidates.add(gomokuIndex(nx, ny));
                }
            }
        }
    }
    return [...candidates];
}

function gomokuLineScore(game, index, player) {
    const { x, y } = gomokuXY(index);
    let score = 0;
    const directions = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
    ];
    for (const [dx, dy] of directions) {
        let own = 1,
            open = 0,
            blocked = 0;
        let nx = x + dx,
            ny = y + dy;
        while (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === player) {
            own++;
            nx += dx;
            ny += dy;
        }
        if (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === 0) open++;
        else blocked++;
        nx = x - dx;
        ny = y - dy;
        while (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === player) {
            own++;
            nx -= dx;
            ny -= dy;
        }
        if (gomokuInBounds(nx, ny) && game.board[gomokuIndex(nx, ny)] === 0) open++;
        else blocked++;

        // 比旧版更重视活三、活四与双向威胁。
        if (own >= 5) score += 1_000_000;
        else if (own === 4 && open === 2) score += 120_000;
        else if (own === 4 && open === 1) score += 25_000;
        else if (own === 3 && open === 2) score += 7_500;
        else if (own === 3 && open === 1) score += 900;
        else if (own === 2 && open === 2) score += 420;
        else if (own === 2 && open === 1) score += 70;
        else score += Math.max(2, own * 4 - blocked);
    }
    const dist = Math.abs(x - 7) + Math.abs(y - 7);
    score += Math.max(0, 24 - dist);
    return score;
}

function gomokuWouldWin(game, index, player) {
    if (game.board[index] !== 0) return false;
    game.board[index] = player;
    const win = gomokuCheckWin(game, index, player);
    game.board[index] = 0;
    return win;
}

function gomokuThreatInfo(game, index, player) {
    const opponent = player === 1 ? 2 : 1;
    const ownScore = gomokuLineScore(game, index, player);
    const defendScore = gomokuLineScore(game, index, opponent);
    const win = gomokuWouldWin(game, index, player);
    const block = gomokuWouldWin(game, index, opponent);
    return { win, block, ownScore, defendScore };
}

function gomokuStrongCandidates(game, limit = 20) {
    const candidates = gomokuCandidateCells(game);
    if (!candidates.length) return [];
    const scored = candidates.map((index) => {
        const t = gomokuThreatInfo(game, index, 2);
        return {
            index,
            ...t,
            score: (t.win ? 10_000_000 : 0) + (t.block ? 8_000_000 : 0) + t.ownScore * 1.08 + t.defendScore * 1.12,
        };
    });
    scored.sort((a, b) => b.score - a.score);
    const tactical = scored.filter((x) => x.win || x.block);
    const out = [];
    const seen = new Set();
    for (const item of [...tactical, ...scored]) {
        if (seen.has(item.index)) continue;
        seen.add(item.index);
        out.push(item);
        if (out.length >= limit) break;
    }
    return out;
}

function chooseGomokuAIMove(game) {
    const strong = gomokuStrongCandidates(game, 24);
    if (!strong.length) return null;
    const tacticalWin = strong.find((x) => x.win);
    if (tacticalWin) return tacticalWin.index;
    const tacticalBlock = strong.find((x) => x.block);
    if (tacticalBlock) return tacticalBlock.index;

    // 做一个轻量两层搜索：模拟落子后，看对手下一手最强威胁。
    let best = strong[0].index;
    let bestScore = -Infinity;
    for (const item of strong) {
        if (game.board[item.index] !== 0) continue;
        game.board[item.index] = 2;
        let reply = -Infinity;
        const replies = gomokuCandidateCells(game);
        for (const r of replies) {
            if (game.board[r] !== 0) continue;
            const threat = gomokuThreatInfo(game, r, 1);
            reply = Math.max(reply, (threat.win ? 2_000_000 : 0) + threat.ownScore * 1.1);
            if (reply >= 2_000_000) break;
        }
        game.board[item.index] = 0;
        const score = item.score - Math.max(0, reply) * 0.82 + Math.random() * 2;
        if (score > bestScore) {
            bestScore = score;
            best = item.index;
        }
    }
    return best;
}

function gomokuPlace(game, index, player) {
    if (game.over || game.board[index] !== 0) return false;
    game.history.push({
        board: game.board.slice(),
        current: game.current,
        winner: game.winner,
        over: game.over,
        moves: game.moves,
    });
    game.board[index] = player;
    game.moves++;
    if (gomokuCheckWin(game, index, player)) {
        game.winner = player;
        game.over = true;
        if (player === 1) recordGameWin('gomoku');
    } else if (game.board.every(Boolean)) {
        game.over = true;
        game.winner = 0;
    } else {
        game.current = player === 1 ? 2 : 1;
    }
    return true;
}

function renderGomoku(body) {
    state.gomoku = loadGomoku() || newGomoku('ai', gameStorage.getItem('silly-game:gomoku:palette') || 'qingstone');
    state.gomoku.aiThinking = false;
    let active = true;
    state.gomoku.companionSlot = Number.isInteger(state.gomoku.companionSlot) ? state.gomoku.companionSlot : 0;
    state.gomoku.mercyTurns = Math.max(0, Number(state.gomoku.mercyTurns) || 0);
    const top = el('div', { class: 'stgc-game-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const status = el('span', { class: 'stgc-pill' });
    const mode = el('button', { class: 'stgc-btn stgc-btn-quiet', type: 'button' });
    const palette = el('select', { class: 'text_pole stgc-select', 'aria-label': '五子棋棋盘配色' });
    Object.entries(BOARD_PALETTES).forEach(([value, item]) => palette.append(el('option', { value, text: item.name })));
    palette.value = state.gomoku.boardPalette;
    const undo = el('button', { class: 'stgc-btn', type: 'button', text: '悔棋' });
    const reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新开始' });
    info.append(status);
    top.append(info, mode, palette, undo, reset);
    const board = el('div', { class: 'gomoku-board', 'aria-label': '五子棋棋盘' });
    body.append(
        top,
        board,
        el('div', { class: 'stgc-game-hint', text: '人机 / 角色陪玩 / 双人 · 角色陪玩会使用你选择的酒馆 API 配置。' }),
    );
    const chatCleanup = createBoardCompanionChat(body, () => state.gomoku, {
        gameType: '五子棋',
        getSnapshot: (g) => ({ board: g.board, current: g.current, moves: g.moves, lastMessage: g.message || '' }),
    });

    const draw = () => {
        const game = state.gomoku;
        saveGomoku();
        board.innerHTML = intersectionGrid(GOMOKU_SIZE);
        board.dataset.palette = game.boardPalette;
        board.style.gridTemplateColumns = `repeat(${GOMOKU_SIZE}, minmax(0, 1fr))`;
        board.style.gridTemplateRows = `repeat(${GOMOKU_SIZE}, minmax(0, 1fr))`;
        for (let index = 0; index < game.board.length; index++) {
            const cell = el('button', {
                class: 'gomoku-cell',
                type: 'button',
                'aria-label': `第 ${Math.floor(index / GOMOKU_SIZE) + 1} 行，第 ${(index % GOMOKU_SIZE) + 1} 列`,
            });
            if (game.board[index] === 1) cell.classList.add('black');
            else if (game.board[index] === 2) cell.classList.add('white');
            if (game.board[index]) cell.innerHTML = goStone(game.board[index]);
            if ([48, 56, 112, 168, 176].includes(index)) cell.classList.add('center-star');
            cell.dataset.index = String(index);
            board.append(cell);
        }
        if (game.winner === 1) status.textContent = '你赢了 🎉';
        else if (game.winner === 2)
            status.textContent = game.mode === 'role' ? `${boardCompanionModeLabel(game)} 赢了` : 'AI 赢了';
        else if (game.over) status.textContent = '和棋';
        else if (game.aiThinking)
            status.textContent = game.mode === 'role' ? `${boardCompanionModeLabel(game)} 思考中…` : 'AI 思考中…';
        else
            status.textContent =
                game.current === 1
                    ? '轮到你'
                    : game.mode === 'role'
                      ? `${boardCompanionModeLabel(game)} 回合`
                      : 'AI 回合';
        mode.textContent =
            game.mode === 'ai' ? '本地 AI' : game.mode === 'role' ? boardCompanionModeLabel(game) : '双人对战';
        palette.value = game.boardPalette;
        undo.disabled = game.history.length === 0 || game.aiThinking;
    };
    const playAI = async () => {
        const game = state.gomoku;
        if (game.mode === 'pvp' || game.over || game.current !== 2 || game.aiThinking) return;
        if (game.mode === 'role') {
            const { settings, companion } = getBoardCompanionSelection(game);
            if (!companion || !settings.connectionProfile) {
                game.message = '请先在“角色陪玩”中选择一个角色和 API 连接配置。';
                draw();
                return;
            }
            game.companion = { enabled: true, settings };
        }
        game.aiThinking = true;
        draw();
        state.gomokuAiTimer = window.setTimeout(async () => {
            if (!active || state.currentGame !== 'gomoku' || state.gomoku !== game) return;
            try {
                let move = null,
                    speech = '';
                if (game.mode === 'role') {
                    const selectedCompanion = getBoardCompanionSelection(game).companion;
                    if (game.mercyTurns > 0) {
                        move = gomokuPickMercyAI(game);
                        if (!Number.isInteger(move) || game.board[move] !== 0)
                            throw new Error('放水策略没有找到合法棋步');
                        gomokuPlace(game, move, 2);
                        game.mercyTurns = Math.max(0, game.mercyTurns - 1);
                        game.message = `${selectedCompanion?.name || '对手'} 放了点水。`;
                    } else {
                        const strong = gomokuStrongCandidates(game, 20);
                        const legal = strong.map((item) => {
                            const { x, y } = gomokuXY(item.index);
                            return {
                                index: item.index,
                                x: x + 1,
                                y: y + 1,
                                winNow: item.win,
                                blockNow: item.block,
                                scoreHint: Math.round(item.score),
                            };
                        });
                        const result = await generateBoardCompanionMove({
                            gameType: '五子棋',
                            gameSnapshot: { board: game.board, current: game.current, moves: game.moves },
                            legalMoves: legal,
                            companion: selectedCompanion,
                            settings: getLiveCompanionSettings(game),
                        });
                        if (!active || state.gomoku !== game) return;
                        move = Number(result.move.index);
                        speech = result.speech;
                        game.companionSpeech = speech ? { player: 2, text: speech } : null;
                        // 角色可以决定风格，但不能把明显的必胜/必防战术丢掉。若有立即获胜点或必须堵的点，以规则引擎的战术判断为最高优先级。
                        const forcedWin = legal.find((item) => item.winNow)?.index;
                        const forcedBlock = legal.find((item) => item.blockNow)?.index;
                        if (Number.isInteger(forcedWin)) move = forcedWin;
                        else if (Number.isInteger(forcedBlock)) move = forcedBlock;
                        if (!Number.isInteger(move) || game.board[move] !== 0) throw new Error('非法棋步');
                        gomokuPlace(game, move, 2);
                        if (speech) game.message = `${selectedCompanion?.name || '对手'}：“${speech}”`;
                    }
                } else {
                    move = chooseGomokuAIMove(game);
                    gomokuPlace(game, move, 2);
                }
            } catch (error) {
                if (!active || state.gomoku !== game) return;
                console.warn('[Silly Game] Gomoku companion failed:', error);
                game.message = '角色陪玩暂时没回应，本地 AI 帮它走了一手。';
                const move = chooseGomokuAIMove(game);
                gomokuPlace(game, move, 2);
            } finally {
                if (active && state.gomoku === game) {
                    game.aiThinking = false;
                    draw();
                }
            }
        }, 160);
    };
    board.addEventListener('click', (event) => {
        const cell = event.target.closest?.('.gomoku-cell');
        if (!cell) return;
        const game = state.gomoku;
        if (!game || game.over || game.aiThinking) return;
        if (game.mode !== 'pvp' && game.current !== 1) return;
        if (!gomokuPlace(game, Number(cell.dataset.index), game.current)) return;
        draw();
        playAI();
    });
    palette.addEventListener('change', () => {
        state.gomoku.boardPalette = Object.hasOwn(BOARD_PALETTES, palette.value) ? palette.value : 'qingstone';
        gameStorage.setItem('silly-game:gomoku:palette', state.gomoku.boardPalette);
        draw();
    });
    undo.addEventListener('click', () => {
        const game = state.gomoku;
        if (game.aiThinking || game.history.length === 0) return;
        const steps = game.mode === 'pvp' ? 1 : Math.min(2, game.history.length);
        for (let i = 0; i < steps; i++) {
            const previous = game.history.pop();
            game.board = previous.board;
            game.current = previous.current;
            game.winner = previous.winner;
            game.over = previous.over;
            game.moves = previous.moves;
        }
        draw();
    });
    mode.addEventListener('click', () => {
        if (state.gomokuAiTimer) {
            window.clearTimeout(state.gomokuAiTimer);
            state.gomokuAiTimer = null;
        }
        const next = state.gomoku.mode === 'ai' ? 'role' : state.gomoku.mode === 'role' ? 'pvp' : 'ai';
        const replacement = newGomoku(next, state.gomoku.boardPalette);
        replacement.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        state.gomoku = replacement;
        draw();
        playAI();
    });
    reset.addEventListener('click', () => {
        if (state.gomokuAiTimer) {
            window.clearTimeout(state.gomokuAiTimer);
            state.gomokuAiTimer = null;
        }
        const next = state.gomoku.mode;
        state.gomoku = newGomoku(next, state.gomoku.boardPalette);
        state.gomoku.companion = { enabled: next === 'role', settings: getCharacterCompanionSettings() };
        draw();
        playAI();
    });
    state.cleanup = () => {
        active = false;
        state.gomoku.aiThinking = false;
        saveGomoku();
        if (state.gomokuAiTimer) {
            window.clearTimeout(state.gomokuAiTimer);
            state.gomokuAiTimer = null;
        }
        chatCleanup?.();
    };
    draw();
    playAI();
}
