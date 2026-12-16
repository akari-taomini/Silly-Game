/* ==================== 三消 ==================== */
const MATCH3_KEY = 'silly-game:match3:v3';
const MATCH3_LEGACY_KEY = 'silly-game:match3:v2';
const MATCH3_OLD_KEY = 'silly-game:match3:v1';
const MATCH3_SIZE = 8;
// 六种固定软糖：一个元素只有一种颜色，不再出现 6×5 的混色组合。
const MATCH3_GUMMIES = {
    star: { name: '软糖星星', color: 'pink' },
    alps: { name: '软糖阿尔卑斯', color: 'yellow' },
    bear: { name: '软糖熊熊', color: 'orange' },
    heart: { name: '软糖心形', color: 'red' },
    ring: { name: '软糖环', color: 'blue' },
    jelly: { name: '软糖果冻', color: 'green' },
};
const MATCH3_TYPES = Object.keys(MATCH3_GUMMIES);
const MATCH3_TYPE_MIGRATION = {
    gem: 'star',
    leaf: 'alps',
    heart: 'heart',
    bolt: 'jelly',
    flower: 'bear',
    moon: 'ring',
};

// 关卡制：每关都有独立目标，后面继续加关卡只需要往这里添加配置即可。
const MATCH3_SHAPES = [
    ['11111111', '11111111', '11111111', '11111111', '11111111', '11111111', '11111111', '11111111'],
    ['00111100', '01111110', '11111111', '11111111', '11111111', '11111111', '01111110', '00111100'],
    ['11111111', '11111111', '11100111', '11100111', '11100111', '11100111', '11111111', '11111111'],
    ['11111111', '11000011', '11000011', '11111111', '11111111', '11000011', '11000011', '11111111'],
    ['11100111', '11100111', '11111111', '11111111', '11111111', '11111111', '11100111', '11100111'],
    ['11111111', '10111101', '11111111', '11111111', '11111111', '11111111', '10111101', '11111111'],
    ['00111100', '01111110', '11100111', '11000011', '11000011', '11100111', '01111110', '00111100'],
    ['11111111', '11111111', '11001111', '10000111', '10000111', '11001111', '11111111', '11111111'],
    ['11111111', '11011111', '10000111', '10000111', '10000111', '10000111', '11011111', '11111111'],
    ['00111100', '01111110', '11111111', '11011011', '11011011', '11111111', '01111110', '00111100'],
];
const MATCH3_LEVELS = [
    { id: 1, moves: 30, shape: 0, goals: { score: 2400 } },
    { id: 2, moves: 30, shape: 1, goals: { score: 3000 } },
    { id: 3, moves: 29, shape: 2, goals: { score: 3600 } },
    { id: 4, moves: 29, shape: 3, goals: { score: 4300, collect: { star: 5 } } },
    { id: 5, moves: 28, shape: 4, goals: { score: 5000, collect: { alps: 7 } } },
    { id: 6, moves: 28, shape: 5, goals: { score: 5600, jelly: 12 } },
    { id: 7, moves: 27, shape: 6, goals: { score: 6300, jelly: 16, collect: { bear: 8 } } },
    { id: 8, moves: 27, shape: 7, goals: { score: 7000, jelly: 20, ice: 6 } },
    { id: 9, moves: 26, shape: 8, goals: { score: 7600, ice: 8, collect: { ring: 10 } } },
    { id: 10, moves: 26, shape: 9, goals: { score: 8300, jelly: 20, ice: 10 } },
    { id: 11, moves: 25, shape: 1, goals: { score: 9000, ice: 12, collect: { heart: 12 } } },
    { id: 12, moves: 25, shape: 2, goals: { score: 9700, jelly: 22, ice: 12, vine: 5 } },
    { id: 13, moves: 24, shape: 3, goals: { score: 10400, vine: 8, collect: { star: 12 } } },
    { id: 14, moves: 24, shape: 4, goals: { score: 11200, jelly: 26, vine: 10, collect: { alps: 12 } } },
    { id: 15, moves: 23, shape: 5, goals: { score: 12000, ice: 14, vine: 10 } },
    { id: 16, moves: 23, shape: 6, goals: { score: 12800, jelly: 28, ice: 16, vine: 12 } },
    { id: 17, moves: 22, shape: 7, goals: { score: 13700, ice: 18, collect: { bear: 15 } } },
    { id: 18, moves: 22, shape: 8, goals: { score: 14600, jelly: 30, vine: 14, collect: { jelly: 14 } } },
    { id: 19, moves: 21, shape: 9, goals: { score: 15500, ice: 18, vine: 16 } },
    { id: 20, moves: 21, shape: 0, goals: { score: 16500, jelly: 34, ice: 20, collect: { ring: 18 } } },
    { id: 21, moves: 20, shape: 1, goals: { score: 17500, vine: 18, collect: { heart: 18 } } },
    { id: 22, moves: 20, shape: 2, goals: { score: 18500, jelly: 38, ice: 22, vine: 18 } },
    { id: 23, moves: 19, shape: 3, goals: { score: 19600, ice: 24, collect: { star: 20, alps: 18 } } },
    { id: 24, moves: 19, shape: 4, goals: { score: 20700, jelly: 42, vine: 20, collect: { bear: 20 } } },
    { id: 25, moves: 18, shape: 5, goals: { score: 21900, ice: 26, vine: 22 } },
    { id: 26, moves: 18, shape: 6, goals: { score: 23100, jelly: 46, ice: 28, vine: 22 } },
    { id: 27, moves: 17, shape: 7, goals: { score: 24300, ice: 30, collect: { ring: 24, heart: 20 } } },
    { id: 28, moves: 17, shape: 8, goals: { score: 25500, jelly: 50, ice: 32, vine: 26, collect: { jelly: 22 } } },
    { id: 29, moves: 16, shape: 9, goals: { score: 26800, ice: 34, vine: 28, collect: { star: 25 } } },
    { id: 30, moves: 15, shape: 0, goals: { score: 28200, jelly: 56, ice: 36, vine: 30, collect: { alps: 25 } } },
];
const MATCH3_TOOLS_DEFAULT = { hammer: 3, shuffle: 2, colorClear: 1, extraMoves: 2 };

function match3LevelById(id) {
    return MATCH3_LEVELS[Math.max(1, Math.min(MATCH3_LEVELS.length, Number(id) || 1)) - 1];
}
function match3ShapeByLevel(id) {
    return MATCH3_SHAPES[match3LevelById(id).shape || 0];
}
function match3IsOpen(level, r, c) {
    return match3ShapeByLevel(level)[r]?.[c] === '1';
}
function match3Clone(board) {
    return board.map((row) => row.map((tile) => (tile ? { ...tile } : null)));
}
function match3RandomTile() {
    const type = MATCH3_TYPES[Math.floor(Math.random() * MATCH3_TYPES.length)];
    return { type, color: MATCH3_GUMMIES[type].color };
}
function match3FindRuns(board) {
    const runs = [];
    for (let r = 0; r < MATCH3_SIZE; r++) {
        let c = 0;
        while (c < MATCH3_SIZE) {
            const tile = board[r][c];
            if (!tile) {
                c++;
                continue;
            }
            let end = c + 1;
            while (end < MATCH3_SIZE && board[r][end] && board[r][end].type === tile.type) end++;
            if (end - c >= 3)
                runs.push({
                    dir: 'row',
                    len: end - c,
                    cells: Array.from({ length: end - c }, (_, i) => [r, c + i]),
                    type: tile.type,
                });
            c = end;
        }
    }
    for (let c = 0; c < MATCH3_SIZE; c++) {
        let r = 0;
        while (r < MATCH3_SIZE) {
            const tile = board[r][c];
            if (!tile) {
                r++;
                continue;
            }
            let end = r + 1;
            while (end < MATCH3_SIZE && board[end][c] && board[end][c].type === tile.type) end++;
            if (end - r >= 3)
                runs.push({
                    dir: 'col',
                    len: end - r,
                    cells: Array.from({ length: end - r }, (_, i) => [r + i, c]),
                    type: tile.type,
                });
            r = end;
        }
    }
    return runs;
}

function match3FindMatches(board) {
    const found = new Map();
    for (const run of match3FindRuns(board)) for (const cell of run.cells) found.set(`${cell[0]},${cell[1]}`, cell);
    return [...found.values()];
}
function match3HasInitialMatch(board) {
    return match3FindMatches(board).length > 0;
}
function match3SpecialTypeAt(tile) {
    return tile?.special || null;
}
function match3RunIncludes(run, r, c) {
    return run.cells.some(([rr, cc]) => rr === r && cc === c);
}
function match3SpecialForSwap(board, r, c) {
    const runs = match3FindRuns(board).filter((run) => match3RunIncludes(run, r, c));
    const row = runs.find((run) => run.dir === 'row');
    const col = runs.find((run) => run.dir === 'col');
    if (row && col) return 'bomb';
    if (runs.some((run) => run.len >= 5)) return 'color';
    if (runs.some((run) => run.len === 4 && run.dir === 'row')) return 'row';
    if (runs.some((run) => run.len === 4 && run.dir === 'col')) return 'col';
    return null;
}
function match3CreateSpecial(tile, special) {
    if (!tile || !special) return tile;
    return { ...tile, special };
}
function match3HasMove(board) {
    for (let r = 0; r < MATCH3_SIZE; r++)
        for (let c = 0; c < MATCH3_SIZE; c++)
            for (const [dr, dc] of [
                [0, 1],
                [1, 0],
            ]) {
                const nr = r + dr,
                    nc = c + dc;
                if (nr >= MATCH3_SIZE || nc >= MATCH3_SIZE) continue;
                const a = board[r][c],
                    b = board[nr][nc];
                if (!a || !b) continue;
                if (a.ice || a.vine || b.ice || b.vine) continue;
                if (a.special || b.special) return true;
                const next = match3Clone(board);
                [next[r][c], next[nr][nc]] = [next[nr][nc], next[r][c]];
                if (match3FindMatches(next).length) return true;
            }
    return false;
}
function match3GenerateBoard(levelId = 1) {
    const shape = match3ShapeByLevel(levelId),
        active = [];
    for (let r = 0; r < MATCH3_SIZE; r++)
        for (let c = 0; c < MATCH3_SIZE; c++) if (shape[r]?.[c] === '1') active.push([r, c]);
    for (let attempt = 0; attempt < 1500; attempt++) {
        const board = Array.from({ length: MATCH3_SIZE }, () => Array(MATCH3_SIZE).fill(null));
        for (const [r, c] of active) board[r][c] = match3RandomTile();
        if (!match3HasInitialMatch(board) && match3HasMove(board)) return board;
    }
    const board = Array.from({ length: MATCH3_SIZE }, () => Array(MATCH3_SIZE).fill(null));
    for (const [r, c] of active) board[r][c] = match3RandomTile();
    return board;
}
function match3Collapse(board, levelId = 1) {
    const shape = match3ShapeByLevel(levelId);
    for (let c = 0; c < MATCH3_SIZE; c++) {
        // 棋盘挖空是“墙”，不能被糖果穿过去。
        // 每一段连续的可用格子独立下落，因此洞会永久保留，不会被补糖填平。
        let r = MATCH3_SIZE - 1;
        while (r >= 0) {
            while (r >= 0 && shape[r]?.[c] !== '1') {
                board[r][c] = null;
                r--;
            }
            if (r < 0) break;

            const bottom = r;
            while (r >= 0 && shape[r]?.[c] === '1') r--;
            const top = r + 1;
            const alive = [];
            for (let row = bottom; row >= top; row--) {
                if (board[row][c]) alive.push(board[row][c]);
            }
            for (let i = 0; i < bottom - top + 1; i++) {
                const row = bottom - i;
                board[row][c] = alive[i] || match3RandomTile();
            }
        }
    }
}
function match3Save(g) {
    try {
        gameStorage.setItem(MATCH3_KEY, JSON.stringify(g));
    } catch {}
}
function match3NormalizeTile(tile) {
    if (!tile) return null;
    const type = MATCH3_TYPES.includes(tile.type)
        ? tile.type
        : MATCH3_TYPE_MIGRATION[tile.type] || MATCH3_TYPES[Math.floor(Math.random() * MATCH3_TYPES.length)];
    const special = ['row', 'col', 'bomb', 'color'].includes(tile.special) ? tile.special : null;
    return {
        type,
        color: MATCH3_GUMMIES[type].color,
        special,
        jelly: tile.jelly ? 1 : 0,
        ice: tile.ice ? 1 : 0,
        vine: tile.vine ? 1 : 0,
    };
}
function match3NormalizeStats(g) {
    g.score = Math.max(0, Number(g.score) || 0);
    g.moves = Math.max(0, Number(g.moves) || 0);
    g.level = Math.max(1, Math.min(MATCH3_LEVELS.length, Number(g.level) || 1));
    g.unlockedLevel = Math.max(g.level, Math.min(MATCH3_LEVELS.length, Number(g.unlockedLevel) || 1));
    g.stars = Array.isArray(g.stars) ? g.stars.map(Number) : [];
    g.collected = g.collected && typeof g.collected === 'object' ? g.collected : {};
    MATCH3_TYPES.forEach((t) => (g.collected[t] = Math.max(0, Number(g.collected[t]) || 0)));
    g.jellyCleared = Math.max(0, Number(g.jellyCleared) || 0);
    g.iceBroken = Math.max(0, Number(g.iceBroken) || 0);
    g.vineBroken = Math.max(0, Number(g.vineBroken) || 0);
    g.selected = null;
    g.tool = null;
    g.tools = { ...MATCH3_TOOLS_DEFAULT, ...(g.tools && typeof g.tools === 'object' ? g.tools : {}) };
    Object.keys(g.tools).forEach((k) => (g.tools[k] = Math.max(0, Number(g.tools[k]) || 0)));
    const level = match3LevelById(g.level);
    const savedMaxMoves = Number(g.maxMoves);
    g.maxMoves = Number.isFinite(savedMaxMoves) ? Math.max(level.moves, Math.floor(savedMaxMoves)) : level.moves;
    return g;
}
function match3Load() {
    try {
        let g = JSON.parse(gameStorage.getItem(MATCH3_KEY) || 'null');
        if (!g) g = JSON.parse(gameStorage.getItem(MATCH3_LEGACY_KEY) || 'null');
        if (!g) g = JSON.parse(gameStorage.getItem(MATCH3_OLD_KEY) || 'null');
        if (
            !g ||
            !Array.isArray(g.board) ||
            g.board.length !== MATCH3_SIZE ||
            !g.board.every((r) => Array.isArray(r) && r.length === MATCH3_SIZE)
        )
            return null;
        if (!g.level) g.level = 1;
        g.board = g.board.map((r, ri) =>
            r.map((tile, ci) => (match3IsOpen(g.level, ri, ci) ? match3NormalizeTile(tile) : null)),
        );
        if (g.maxMoves && !g.unlockedLevel) g.unlockedLevel = 1;
        g.over = !!g.over;
        g.won = !!g.won;
        return match3NormalizeStats(g);
    } catch {
        return null;
    }
}
function match3New(levelId = 1, unlockedLevel = 1, stars = []) {
    const level = match3LevelById(levelId);
    const jellyGoal = Number(level.goals.jelly) || 0;
    const board = match3GenerateBoard(level.id);
    const cells = [];
    for (let r = 0; r < MATCH3_SIZE; r++)
        for (let c = 0; c < MATCH3_SIZE; c++) if (match3IsOpen(level.id, r, c)) cells.push([r, c]);
    for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    if (jellyGoal)
        for (let i = 0; i < Math.min(jellyGoal, cells.length); i++) {
            const [r, c] = cells[i];
            board[r][c].jelly = true;
        }
    const used = new Set();
    const obstacleCells = cells.filter(([r, c]) => !board[r][c].jelly);
    const iceGoal = Number(level.goals.ice) || 0,
        vineGoal = Number(level.goals.vine) || 0;
    for (let i = 0; i < Math.min(iceGoal, obstacleCells.length); i++) {
        const [r, c] = obstacleCells[i];
        board[r][c].ice = 1;
        used.add(`${r},${c}`);
    }
    let vinePlaced = 0;
    for (const [r, c] of obstacleCells.slice(iceGoal)) {
        if (vinePlaced >= vineGoal) break;
        const key = `${r},${c}`;
        if (used.has(key)) continue;
        board[r][c].vine = 1;
        used.add(key);
        vinePlaced++;
    }
    return {
        board,
        level: level.id,
        unlockedLevel: Math.max(level.id, unlockedLevel),
        stars,
        score: 0,
        moves: 0,
        maxMoves: level.moves,
        target: level.goals.score || 0,
        over: false,
        won: false,
        selected: null,
        tool: null,
        collected: Object.fromEntries(MATCH3_TYPES.map((t) => [t, 0])),
        jellyCleared: 0,
        iceBroken: 0,
        vineBroken: 0,
        tools: { ...MATCH3_TOOLS_DEFAULT },
    };
}
function match3GoalText(g) {
    const goals = match3LevelById(g.level).goals,
        parts = [];
    if (goals.score) parts.push(`得分 ${g.score}/${goals.score}`);
    if (goals.jelly) parts.push(`果冻 ${Math.min(g.jellyCleared, goals.jelly)}/${goals.jelly}`);
    if (goals.ice) parts.push(`冰块 ${Math.min(g.iceBroken || 0, goals.ice)}/${goals.ice}`);
    if (goals.vine) parts.push(`藤蔓 ${Math.min(g.vineBroken || 0, goals.vine)}/${goals.vine}`);
    if (goals.collect)
        Object.entries(goals.collect).forEach(([type, n]) =>
            parts.push(`${MATCH3_GUMMIES[type].name.replace('软糖', '')} ${Math.min(g.collected[type] || 0, n)}/${n}`),
        );
    return parts.join(' · ');
}
function match3IsComplete(g) {
    const goals = match3LevelById(g.level).goals;
    if (goals.score && g.score < goals.score) return false;
    if (goals.jelly && g.jellyCleared < goals.jelly) return false;
    if (goals.ice && (g.iceBroken || 0) < goals.ice) return false;
    if (goals.vine && (g.vineBroken || 0) < goals.vine) return false;
    if (goals.collect)
        for (const [type, n] of Object.entries(goals.collect)) if ((g.collected[type] || 0) < n) return false;
    return true;
}
function match3StarFor(g) {
    const level = match3LevelById(g.level),
        remain = Math.max(0, g.maxMoves - g.moves);
    if (remain >= Math.ceil(level.moves * 0.55)) return 3;
    if (remain >= Math.ceil(level.moves * 0.25)) return 2;
    return 1;
}
function match3FinishCheck(g) {
    if (match3IsComplete(g)) {
        g.won = true;
        g.over = true;
        const stars = match3StarFor(g);
        g.stars[g.level - 1] = Math.max(Number(g.stars[g.level - 1]) || 0, stars);
        g.unlockedLevel = Math.max(g.unlockedLevel, Math.min(MATCH3_LEVELS.length, g.level + 1));
        recordGameWin('match3');
        return true;
    }
    if (g.moves >= g.maxMoves) {
        g.over = true;
        return true;
    }
    if (!match3HasMove(g.board)) {
        if (match3ShuffleBoard(g)) {
            g.notice = '没有可合成的组合，棋盘已自动刷新';
            match3Save(g);
        } else {
            g.over = true;
        }
    }
    return g.over;
}
function match3CollectAndClear(g, cells) {
    const clearSet = new Set(cells.map(([r, c]) => `${r},${c}`));
    const actual = [];
    // 藤蔓：命中或相邻消除都会被破坏，但不会吞掉下面的糖。
    for (const key of clearSet) {
        const [r, c] = key.split(',').map(Number),
            tile = g.board[r]?.[c];
        if (!tile) continue;
        if (tile.ice) {
            tile.ice = 0;
            g.iceBroken = (g.iceBroken || 0) + 1;
            continue;
        }
        if (tile.vine) {
            tile.vine = 0;
            g.vineBroken = (g.vineBroken || 0) + 1;
            continue;
        }
        actual.push([r, c]);
    }
    const neighbors = new Set();
    for (const [r, c] of cells) {
        for (let dr = -1; dr <= 1; dr++)
            for (let dc = -1; dc <= 1; dc++) {
                if (!dr && !dc) continue;
                const nr = r + dr,
                    nc = c + dc;
                if (nr >= 0 && nr < MATCH3_SIZE && nc >= 0 && nc < MATCH3_SIZE) neighbors.add(`${nr},${nc}`);
            }
    }
    for (const key of neighbors) {
        if (clearSet.has(key)) continue;
        const [r, c] = key.split(',').map(Number),
            tile = g.board[r]?.[c];
        if (tile?.vine) {
            tile.vine = 0;
            g.vineBroken = (g.vineBroken || 0) + 1;
        }
    }
    for (const [r, c] of actual) {
        const tile = g.board[r]?.[c];
        if (!tile) continue;
        g.collected[tile.type] = (g.collected[tile.type] || 0) + 1;
        if (tile.jelly) g.jellyCleared++;
        g.board[r][c] = null;
    }
    return actual.length;
}

function match3Activate(g, r, c, clearSet, queue) {
    if (r < 0 || r >= MATCH3_SIZE || c < 0 || c >= MATCH3_SIZE) return;
    const tile = g.board[r][c];
    if (!tile) return;
    const key = `${r},${c}`;
    if (clearSet.has(key)) return;
    clearSet.add(key);
    if (tile.special === 'row') for (let cc = 0; cc < MATCH3_SIZE; cc++) clearSet.add(`${r},${cc}`);
    else if (tile.special === 'col') for (let rr = 0; rr < MATCH3_SIZE; rr++) clearSet.add(`${rr},${c}`);
    else if (tile.special === 'bomb')
        for (let rr = Math.max(0, r - 1); rr <= Math.min(MATCH3_SIZE - 1, r + 1); rr++)
            for (let cc = Math.max(0, c - 1); cc <= Math.min(MATCH3_SIZE - 1, c + 1); cc++) clearSet.add(`${rr},${cc}`);
    if (tile.special === 'color') {
        for (let rr = 0; rr < MATCH3_SIZE; rr++)
            for (let cc = 0; cc < MATCH3_SIZE; cc++)
                if (g.board[rr][cc] && g.board[rr][cc].type === tile.type) clearSet.add(`${rr},${cc}`);
    }
    for (const pos of [...clearSet]) {
        const [rr, cc] = pos.split(',').map(Number),
            t = g.board[rr]?.[cc];
        if (t?.special && pos !== key) queue.push([rr, cc]);
    }
}
function match3ResolveSpecialQueue(g, queue) {
    const clearSet = new Set();
    while (queue.length) {
        const [r, c] = queue.shift();
        match3Activate(g, r, c, clearSet, queue);
    }
    const cells = [...clearSet].map((key) => key.split(',').map(Number));
    match3CollectAndClear(g, cells);
    g.score += cells.length * cells.length * 4 + cells.filter(([r, c]) => g.board[r]?.[c]?.special).length * 60;
    return cells.length;
}
function match3Resolve(g, seedCells = [], createdSpecial = null) {
    let chain = 0;
    while (true) {
        const matches = match3FindMatches(g.board);
        if (!matches.length) break;
        chain++;
        let clearCells = new Set(matches.map(([r, c]) => `${r},${c}`));
        if (createdSpecial) {
            const k = `${createdSpecial.r},${createdSpecial.c}`;
            clearCells.delete(k);
            g.board[createdSpecial.r][createdSpecial.c] = match3CreateSpecial(
                g.board[createdSpecial.r][createdSpecial.c],
                createdSpecial.special,
            );
            createdSpecial = null;
        }
        const cells = [...clearCells].map((key) => key.split(',').map(Number));
        const gain = cells.length * 20 * chain + Math.max(0, cells.length - 3) * 18;
        g.score += gain;
        match3CollectAndClear(g, cells);
        match3Collapse(g.board, g.level);
    }
    match3FinishCheck(g);
}
function match3SwapSpecialCombo(g, a, b) {
    const A = g.board[a.r][a.c],
        B = g.board[b.r][b.c];
    if (!A || !B) return false;
    const clearSet = new Set(),
        queue = [];
    const add = (r, c) => {
        if (r >= 0 && r < MATCH3_SIZE && c >= 0 && c < MATCH3_SIZE) clearSet.add(`${r},${c}`);
    };
    const activate = (r, c) => match3Activate(g, r, c, clearSet, queue);
    if (A.special === 'color' && B.special === 'color') {
        for (let r = 0; r < MATCH3_SIZE; r++) for (let c = 0; c < MATCH3_SIZE; c++) add(r, c);
    } else if (A.special === 'color' || B.special === 'color') {
        const colorTile = A.special === 'color' ? B : A;
        if (!colorTile) return false;
        for (let r = 0; r < MATCH3_SIZE; r++)
            for (let c = 0; c < MATCH3_SIZE; c++) {
                const t = g.board[r][c];
                if (t && t.type === colorTile.type) {
                    if (colorTile.special && colorTile.special !== 'color') t.special = colorTile.special;
                    add(r, c);
                    if (t.special) queue.push([r, c]);
                }
            }
    } else if (A.special && B.special) {
        if ((A.special === 'row' || A.special === 'col') && (B.special === 'row' || B.special === 'col')) {
            for (let i = 0; i < MATCH3_SIZE; i++) {
                add(a.r, i);
                add(i, a.c);
                add(b.r, i);
                add(i, b.c);
            }
        } else if (A.special === 'bomb' && B.special === 'bomb') {
            for (
                let r = Math.max(0, Math.min(a.r, b.r) - 2);
                r <= Math.min(MATCH3_SIZE - 1, Math.max(a.r, b.r) + 2);
                r++
            )
                for (
                    let c = Math.max(0, Math.min(a.c, b.c) - 2);
                    c <= Math.min(MATCH3_SIZE - 1, Math.max(a.c, b.c) + 2);
                    c++
                )
                    add(r, c);
        } else {
            const center = { r: Math.round((a.r + b.r) / 2), c: Math.round((a.c + b.c) / 2) };
            for (let r = center.r - 1; r <= center.r + 1; r++) for (let c = 0; c < MATCH3_SIZE; c++) add(r, c);
            for (let c = center.c - 1; c <= center.c + 1; c++) for (let r = 0; r < MATCH3_SIZE; r++) add(r, c);
        }
    } else if (A.special || B.special) {
        const s = A.special ? A : B,
            p = A.special ? a : b;
        activate(p.r, p.c);
        if (queue.length)
            while (queue.length) {
                const [r, c] = queue.shift();
                match3Activate(g, r, c, clearSet, queue);
            }
    } else return false;
    add(a.r, a.c);
    add(b.r, b.c);
    for (const pos of [...clearSet]) {
        const [r, c] = pos.split(',').map(Number),
            t = g.board[r]?.[c];
        if (t?.special) queue.push([r, c]);
    }
    while (queue.length) {
        const [r, c] = queue.shift();
        match3Activate(g, r, c, clearSet, queue);
    }
    const cells = [...clearSet].map((key) => key.split(',').map(Number));
    match3CollectAndClear(g, cells);
    g.score += cells.length * cells.length * 5 + 120;
    g.moves++;
    match3Collapse(g.board, g.level);
    match3Resolve(g);
    return true;
}
function match3RemoveCells(g, cells, scoreMultiplier = 1) {
    const unique = [...new Map(cells.map(([r, c]) => [`${r},${c}`, [r, c]])).values()];
    const n = match3CollectAndClear(g, unique);
    g.score += Math.round(n * n * 5 * scoreMultiplier);
    match3Collapse(g.board, g.level);
    return n;
}
function match3ShuffleBoard(g) {
    const shape = match3ShapeByLevel(g.level);
    const positions = [],
        tiles = [];
    for (let r = 0; r < MATCH3_SIZE; r++)
        for (let c = 0; c < MATCH3_SIZE; c++) {
            if (shape[r]?.[c] !== '1') {
                g.board[r][c] = null;
                continue;
            }
            positions.push([r, c]);
            if (g.board[r][c]) tiles.push(g.board[r][c]);
        }
    if (tiles.length < 2) return false;
    // 只在“可用格”之间洗牌，永久挖空的位置永远不参与，不会被填回去。
    for (let attempt = 0; attempt < 240; attempt++) {
        const shuffled = tiles.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        for (const [r, c] of positions) g.board[r][c] = null;
        for (let i = 0; i < positions.length; i++) {
            const [r, c] = positions[i];
            g.board[r][c] = shuffled[i] || null;
        }
        if (!match3HasInitialMatch(g.board) && match3HasMove(g.board)) return true;
    }
    // 极少数布局可能洗不出解；重新生成“可用格”内容，但永久洞结构保持不动。
    const fresh = match3GenerateBoard(g.level);
    for (let r = 0; r < MATCH3_SIZE; r++)
        for (let c = 0; c < MATCH3_SIZE; c++) {
            if (shape[r]?.[c] === '1') {
                const old = g.board[r][c];
                const next = fresh[r][c];
                if (next) {
                    if (old?.ice) next.ice = 1;
                    if (old?.vine) next.vine = 1;
                    if (old?.jelly) next.jelly = 1;
                    if (old?.special) next.special = old.special;
                }
                g.board[r][c] = next;
            } else g.board[r][c] = null;
        }
    return !match3HasInitialMatch(g.board) && match3HasMove(g.board);
}
function match3CandyLabel(tile) {
    const specials = { row: '横向消除', col: '纵向消除', bomb: '炸弹', color: '彩虹' };
    return [
        MATCH3_GUMMIES[tile.type]?.name || '软糖',
        specials[tile.special],
        tile.jelly ? '果冻目标' : '',
        tile.ice ? '冰块' : '',
        tile.vine ? '藤蔓' : '',
    ]
        .filter(Boolean)
        .join('，');
}
function makeMatch3CandyArt(tile) {
    const art = el('span', { class: 'match3-candy-art', 'aria-hidden': 'true' });
    art.append(el('span', { class: 'match3-candy-shape', html: candyArt(tile.type) }));
    const layers = [
        ['jelly', 'match3-jelly-layer'],
        ['ice', 'match3-ice-layer'],
        ['vine', 'match3-vine-layer'],
    ];
    const fragment = el('span', { class: 'match3-candy-visual', 'aria-hidden': 'true' });
    fragment.append(art);
    if (tile.special)
        fragment.append(
            el('span', {
                class: 'match3-special-mark',
                text: { row: '↔', col: '↕', bomb: '✦', color: '✧' }[tile.special] || '',
            }),
        );
    for (const [key, cls] of layers) if (tile[key]) fragment.append(el('span', { class: cls }));
    return fragment;
}
function renderMatch3(body) {
    body.classList.add('match3-game-body');
    state.match3 = match3Load() || match3New(1, 1, []);
    if (!state.match3.won && !state.match3.over && !match3HasMove(state.match3.board)) {
        if (match3ShuffleBoard(state.match3)) state.match3.notice = '没有可合成的组合，棋盘已自动刷新';
    }
    match3Save(state.match3);
    const top = el('div', { class: 'stgc-status-row' }),
        info = el('div', { class: 'stgc-status-text' });
    const levelSelect = el('select', { class: 'stgc-select match3-level-select', 'aria-label': '选择三消关卡' });
    const toolHint = el('span', { class: 'match3-tool-hint' });
    const reset = el('button', { class: 'stgc-btn', type: 'button', text: '重开本关' });
    top.append(info, levelSelect, reset);

    const goals = el('div', { class: 'match3-goals' });
    const board = el('div', { class: 'match3-board', role: 'grid', 'aria-label': '三消棋盘' });
    const winOverlay = el('div', { class: 'match3-win-overlay', 'aria-hidden': 'true' });
    const winPanel = el('div', { class: 'match3-win-panel' });
    const winTitle = el('div', { class: 'match3-win-title', text: '恭喜通关！' });
    const winStars = el('div', { class: 'match3-win-stars' });
    const winScore = el('div', { class: 'match3-win-score' });
    const winNext = el('button', { class: 'stgc-btn match3-win-next', type: 'button' });
    winPanel.append(winTitle, winStars, winScore, winNext);
    winOverlay.append(winPanel);
    const tools = el('div', { class: 'match3-tools' });
    const toolDefs = [
        ['hammer', '锤子', 'fa-hammer'],
        ['shuffle', '洗牌', 'fa-shuffle'],
        ['colorClear', '清色', 'fa-wand-magic-sparkles'],
        ['extraMoves', '+5 步', 'fa-plus'],
    ];
    const toolButtons = {};
    toolDefs.forEach(([id, label, icon]) => {
        const b = el('button', { class: 'stgc-btn match3-tool-btn', type: 'button' });
        b.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i><span>${label}</span><em></em>`;
        b.addEventListener('click', () => selectTool(id));
        tools.append(b);
        toolButtons[id] = b;
    });
    body.append(
        top,
        goals,
        tools,
        toolHint,
        board,
        el('div', {
            class: 'stgc-game-hint',
            text: '交换相邻软糖：3 个消除；4 个生成横/竖线软糖；T/L 形生成 3×3 炸弹糖；5 个生成彩虹糖。特殊糖互相组合会触发更强的清除。',
        }),
        winOverlay,
    );

    function refreshLevelOptions() {
        levelSelect.innerHTML = '';
        for (let i = 1; i <= state.match3.unlockedLevel; i++)
            levelSelect.append(el('option', { value: String(i), text: `第 ${i} 关` }));
        levelSelect.value = String(state.match3.level);
    }
    function selectTool(id) {
        const g = state.match3;
        if (g.over || !(g.tools[id] > 0)) return;
        g.selected = null;
        if (id === 'shuffle') {
            if (match3ShuffleBoard(g)) {
                g.tools.shuffle--;
                g.notice = '已重新排列软糖';
            } else g.notice = '当前棋盘无法洗牌';
            g.tool = null;
            match3Save(g);
        } else if (id === 'extraMoves') {
            g.tools.extraMoves--;
            g.maxMoves += 5;
            g.tool = null;
            g.notice = '已增加 5 步';
            match3Save(g);
        } else g.tool = g.tool === id ? null : id;
        draw();
    }
    function useTool(r, c) {
        const g = state.match3;
        if (!g.tool || !(g.tools[g.tool] > 0) || !g.board[r][c]) return false;
        const tool = g.tool;
        if (tool === 'hammer') {
            if (g.board[r][c].special) {
                const queue = [];
                const clearSet = new Set();
                match3Activate(g, r, c, clearSet, queue);
                while (queue.length) {
                    const [rr, cc] = queue.shift();
                    match3Activate(g, rr, cc, clearSet, queue);
                }
                match3CollectAndClear(
                    g,
                    [...clearSet].map((k) => k.split(',').map(Number)),
                );
                match3Collapse(g.board, g.level);
                g.score += 180;
            } else {
                match3RemoveCells(g, [[r, c]], 1.5);
            }
            g.tools.hammer--;
        } else if (tool === 'colorClear') {
            const type = g.board[r][c].type;
            const cells = [];
            for (let rr = 0; rr < MATCH3_SIZE; rr++)
                for (let cc = 0; cc < MATCH3_SIZE; cc++) if (g.board[rr][cc]?.type === type) cells.push([rr, cc]);
            match3RemoveCells(g, cells, 1.15);
            g.tools.colorClear--;
        } else return false;
        g.tool = null;
        match3Resolve(g);
        match3Save(g);
        return true;
    }
    function draw() {
        const g = state.match3,
            level = match3LevelById(g.level);
        board.innerHTML = '';
        info.textContent = g.won
            ? `第 ${g.level} 关 · 通关 · ${g.score} 分`
            : g.over
              ? `第 ${g.level} 关 · 本关结束 · ${g.score} 分`
              : `第 ${g.level} 关 · ${Math.max(0, g.maxMoves - g.moves)} 步 · ${g.score} 分`;
        goals.innerHTML = `<span class="match3-goal-title">本关目标</span><span class="match3-goal-text">${match3GoalText(g)}</span>`;
        toolHint.textContent = g.tool
            ? `正在使用「${toolDefs.find((x) => x[0] === g.tool)?.[1]}」：点击一个软糖`
            : g.notice || '滑动一颗软糖，或依次点选两颗相邻软糖';
        Object.entries(toolButtons).forEach(([id, b]) => {
            b.classList.toggle('active', g.tool === id);
            b.disabled = g.over || g.tools[id] <= 0;
            b.querySelector('em').textContent = String(g.tools[id] || 0);
        });
        refreshLevelOptions();
        for (let r = 0; r < MATCH3_SIZE; r++)
            for (let c = 0; c < MATCH3_SIZE; c++) {
                const t = g.board[r][c],
                    open = match3IsOpen(level.id, r, c);
                const cell = el('button', {
                    class: `match3-cell ${open ? '' : 'candy-hole '}${t ? `candy-${t.type}` : 'candy-empty'}${g.selected?.r === r && g.selected?.c === c ? ' selected' : ''}`,
                    type: 'button',
                });
                if (t) {
                    cell.dataset.type = t.type;
                    cell.dataset.color = MATCH3_GUMMIES[t.type].color;
                    if (t.special) cell.dataset.special = t.special;
                    if (t.jelly) cell.dataset.jelly = '1';
                    if (t.ice) cell.dataset.ice = '1';
                    if (t.vine) cell.dataset.vine = '1';
                    cell.append(makeMatch3CandyArt(t));
                    cell.setAttribute('aria-label', `第 ${r + 1} 行第 ${c + 1} 列，${match3CandyLabel(t)}`);
                    cell.setAttribute('aria-pressed', g.selected?.r === r && g.selected?.c === c ? 'true' : 'false');
                    cell.disabled = g.over;
                    cell.addEventListener('click', () => select(r, c));
                } else cell.disabled = true;
                board.append(cell);
            }
        if (g.over && !g.won) toolHint.textContent = '本关没有完成目标，可以重开本关';
        g.notice = '';
        // 通关时使用覆盖整个游戏区域的结果弹窗，下一关入口只放在弹窗中央。
        const won = g.won;
        winOverlay.classList.toggle('is-show', won);
        winOverlay.setAttribute('aria-hidden', won ? 'false' : 'true');
        if (won) {
            const stars = match3StarFor(g);
            winStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
            winScore.textContent = `第 ${g.level} 关 · ${g.score} 分`;
            winNext.textContent = g.level < MATCH3_LEVELS.length ? `下一关 · 第 ${g.level + 1} 关` : '完成全部关卡';
            winNext.disabled = false;
        } else {
            winStars.textContent = '';
            winScore.textContent = '';
            winNext.disabled = true;
        }
    }
    function select(r, c) {
        const g = state.match3;
        if (g.over || !g.board[r][c]) return;
        if (g.tool) {
            if (useTool(r, c)) {
                draw();
                return;
            }
        }
        if (!g.selected) {
            g.selected = { r, c };
            draw();
            return;
        }
        if (g.selected.r === r && g.selected.c === c) {
            g.selected = null;
            draw();
            return;
        }
        const a = g.selected,
            adjacent = Math.abs(a.r - r) + Math.abs(a.c - c) === 1;
        if (!adjacent) {
            g.selected = { r, c };
            draw();
            return;
        }
        swap(a, r, c, false);
    }
    bindGameSwipe(board, (target) => target.closest('.match3-cell'), (cell, dx, dy) => {
        const g = state.match3;
        const i = Array.prototype.indexOf.call(board.children, cell);
        if (i < 0 || g.over || g.tool) return;
        const a = { r: Math.floor(i / MATCH3_SIZE), c: i % MATCH3_SIZE };
        if (!g.board[a.r + dy]?.[a.c + dx]) return;
        swap(a, a.r + dy, a.c + dx, true);
    });
    function swap(a, r, c, swiped) {
        const g = state.match3;
        const first = g.board[a.r][a.c],
            second = g.board[r][c];
        if (first?.ice || first?.vine || second?.ice || second?.vine) {
            g.selected = swiped ? null : { r, c };
            if (swiped) g.notice = '先消除冰块或藤蔓才能移动';
            draw();
            return;
        }
        if (first?.special || second?.special) {
            if (match3SwapSpecialCombo(g, a, { r, c })) {
                g.selected = null;
                match3Save(g);
                draw();
                return;
            }
        }
        const next = match3Clone(g.board);
        [next[a.r][a.c], next[r][c]] = [next[r][c], next[a.r][a.c]];
        if (!match3FindMatches(next).length) {
            g.selected = swiped ? null : { r, c };
            if (swiped) g.notice = '没有连成三颗，未扣步数';
            draw();
            return;
        }
        const specialA = match3SpecialForSwap(next, a.r, a.c);
        const specialB = match3SpecialForSwap(next, r, c);
        let create = null;
        if (specialB) create = { r, c, special: specialB };
        else if (specialA) create = { r: a.r, c: a.c, special: specialA };
        g.board = next;
        g.moves++;
        g.selected = null;
        match3Resolve(g, [a, { r, c }], create);
        match3Save(g);
        draw();
    }
    const goNextLevel = () => {
        const g = state.match3;
        if (!g.won) return;
        if (g.level >= MATCH3_LEVELS.length) {
            state.match3 = match3New(1, g.unlockedLevel, g.stars?.slice() || []);
        } else {
            const stars = g.stars?.slice() || [];
            state.match3 = match3New(g.level + 1, Math.max(g.unlockedLevel, g.level + 1), stars);
        }
        match3Save(state.match3);
        draw();
    };
    winNext.addEventListener('click', goNextLevel);
    levelSelect.addEventListener('change', () => {
        const id = Number(levelSelect.value);
        const g = state.match3;
        const currentStars = g.stars?.slice() || [];
        state.match3 = match3New(id, Math.max(g.unlockedLevel, id), currentStars);
        match3Save(state.match3);
        draw();
    });
    reset.addEventListener('click', () => {
        const g = state.match3;
        state.match3 = match3New(g.level, g.unlockedLevel, g.stars?.slice() || []);
        match3Save(state.match3);
        draw();
    });
    state.cleanup = () => match3Save(state.match3);
    draw();
}
