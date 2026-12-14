/* ==================== 连连看 ==================== */
const LINKMATCH_KEY = 'silly-game:link-match:v1';
const LINK_ROWS = 8,
    LINK_COLS = 12;
const LINK_TYPES = [
    'circle',
    'diamond',
    'square',
    'triangle',
    'heart',
    'moon',
    'bolt',
    'leaf',
    'flower',
    'gem',
    'ring',
    'sun',
];
const LINK_COLORS = ['pink', 'blue', 'yellow', 'green', 'purple'];

function linkEmptyBoard() {
    return Array.from({ length: LINK_ROWS }, () => Array(LINK_COLS).fill(null));
}
function linkShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
function linkLoad() {
    try {
        const x = JSON.parse(gameStorage.getItem(LINKMATCH_KEY) || 'null');
        if (x?.board?.length === LINK_ROWS && x.board.every((r) => Array.isArray(r) && r.length === LINK_COLS))
            return x;
    } catch {}
    return null;
}
function linkSave(g) {
    try {
        gameStorage.setItem(LINKMATCH_KEY, JSON.stringify(g));
    } catch {}
}
function linkNew() {
    const board = linkEmptyBoard();
    const pairs = [];
    for (let i = 0; i < (LINK_ROWS * LINK_COLS) / 2; i++) {
        const type = LINK_TYPES[i % LINK_TYPES.length],
            color = LINK_COLORS[i % LINK_COLORS.length];
        pairs.push({ type, color });
        pairs.push({ type, color });
    }
    let attempts = 0;
    do {
        linkShuffle(pairs);
        for (let r = 0, k = 0; r < LINK_ROWS; r++) for (let c = 0; c < LINK_COLS; c++, k++) board[r][c] = pairs[k];
        attempts++;
        if (linkHasAnyMove(board) || attempts > 120) break;
    } while (true);
    return { board, score: 0, removed: 0, won: false, over: false, moves: 0 };
}
function linkInside(r, c) {
    return r >= 0 && r < LINK_ROWS && c >= 0 && c < LINK_COLS;
}
function linkEmpty(g, r, c) {
    return linkInside(r, c) && !g.board[r][c];
}
function linkLineClear(board, r1, c1, r2, c2) {
    if (r1 === r2) {
        for (let c = Math.min(c1, c2) + 1; c < Math.max(c1, c2); c++) if (board[r1][c]) return false;
        return true;
    }
    if (c1 === c2) {
        for (let r = Math.min(r1, r2) + 1; r < Math.max(r1, r2); r++) if (board[r][c1]) return false;
        return true;
    }
    return false;
}
function linkCan(board, a, b) {
    if (a.r === b.r && a.c === b.c) return false;
    // 连线允许经过棋盘外沿的“空白边界”，这也是经典连连看的常见规则。
    // 在内部棋盘外扩一圈虚拟空格后，用 BFS 记录方向和转弯次数，最多两次转弯。
    const minR = -1,
        maxR = LINK_ROWS,
        minC = -1,
        maxC = LINK_COLS;
    const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
    ];
    const q = [];
    const best = new Map();
    for (let d = 0; d < 4; d++) {
        const nr = a.r + dirs[d][0],
            nc = a.c + dirs[d][1];
        if (nr < minR || nr > maxR || nc < minC || nc > maxC) continue;
        if ((nr !== b.r || nc !== b.c) && linkInside(nr, nc) && board[nr][nc]) continue;
        const key = `${nr},${nc},${d}`;
        best.set(key, 0);
        q.push([nr, nc, d, 0]);
    }
    while (q.length) {
        const [r, c, d, turns] = q.shift();
        if (r === b.r && c === b.c) return true;
        for (let nd = 0; nd < 4; nd++) {
            const nr = r + dirs[nd][0],
                nc = c + dirs[nd][1];
            if (nr < minR || nr > maxR || nc < minC || nc > maxC) continue;
            if ((nr !== b.r || nc !== b.c) && linkInside(nr, nc) && board[nr][nc]) continue;
            const nt = turns + (nd === d ? 0 : 1);
            if (nt > 2) continue;
            const key = `${nr},${nc},${nd}`;
            const prev = best.get(key);
            if (prev !== undefined && prev <= nt) continue;
            best.set(key, nt);
            q.push([nr, nc, nd, nt]);
        }
    }
    return false;
}
function linkHasAnyMove(board) {
    const positions = new Map();
    for (let r = 0; r < LINK_ROWS; r++)
        for (let c = 0; c < LINK_COLS; c++) {
            const t = board[r][c];
            if (!t) continue;
            const key = `${t.type}|${t.color}`;
            if (!positions.has(key)) positions.set(key, []);
            positions.get(key).push({ r, c });
        }
    for (const list of positions.values())
        for (let i = 0; i < list.length; i++)
            for (let j = i + 1; j < list.length; j++) if (linkCan(board, list[i], list[j])) return true;
    return false;
}
function linkPairScore(g, a, b) {
    const dist = Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
    g.score += 40 + Math.max(0, 24 - dist * 2);
    g.moves++;
    g.removed += 2;
}
function linkRemove(g, a, b) {
    g.board[a.r][a.c] = null;
    g.board[b.r][b.c] = null;
    linkPairScore(g, a, b);
    if (g.removed >= LINK_ROWS * LINK_COLS) {
        g.won = true;
        recordGameWin('linkMatch');
    } else if (!linkHasAnyMove(g.board)) {
        g.over = true;
    }
    linkSave(g);
}
function linkShuffleRemaining(g) {
    const items = [];
    for (let r = 0; r < LINK_ROWS; r++)
        for (let c = 0; c < LINK_COLS; c++) if (g.board[r][c]) items.push(g.board[r][c]);
    if (items.length < 2) return false;
    for (let attempt = 0; attempt < 80; attempt++) {
        linkShuffle(items);
        let k = 0;
        for (let r = 0; r < LINK_ROWS; r++)
            for (let c = 0; c < LINK_COLS; c++) if (g.board[r][c]) g.board[r][c] = items[k++];
        if (linkHasAnyMove(g.board)) {
            g.over = false;
            linkSave(g);
            return true;
        }
    }
    linkSave(g);
    return false;
}

function renderLinkMatch(body) {
    state.linkMatch = linkLoad() || linkNew();
    linkSave(state.linkMatch);
    const top = el('div', { class: 'stgc-status-row' }),
        info = el('div', { class: 'stgc-status-text' }),
        shuffleBtn = el('button', { class: 'stgc-btn', type: 'button' }),
        reset = el('button', { class: 'stgc-btn', type: 'button' });
    shuffleBtn.innerHTML = '<i class="fa-solid fa-shuffle"></i><span>洗牌</span>';
    reset.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>重新开始</span>';
    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '点击两个相同图案的星星彩块连接。最多允许两次转弯，路径上的格子必须为空。',
    });
    const board = el('div', { class: 'link-match-board', 'aria-label': '连连看棋盘' }),
        result = el('div', { class: 'star-pop-result' });
    top.append(info, shuffleBtn, reset);
    body.append(top, board, result, hint);
    function draw() {
        const g = state.linkMatch;
        board.innerHTML = '';
        board.dataset.palette = 'macaron';
        info.textContent = g.won
            ? `🎉 清空棋盘 · ${g.score} 分`
            : g.over
              ? `没有可连接的牌了 · ${g.score} 分`
              : `已消除 ${g.removed}/${LINK_ROWS * LINK_COLS} · 分数 ${g.score}`;
        result.textContent = g.won ? '🎉 通关！' : g.over ? '没有可连接的牌了，可以点击“洗牌”' : '点击两个相同图案';
        for (let r = 0; r < LINK_ROWS; r++)
            for (let c = 0; c < LINK_COLS; c++) {
                const t = g.board[r][c];
                const cell = el('button', {
                    class: `link-match-cell star-pop-cell${t ? ` link-${t.type}` : ' empty'}`,
                    type: 'button',
                });
                if (t) {
                    cell.dataset.color = t.color;
                    cell.innerHTML = linkArt(t.type);
                    cell.setAttribute('aria-label', t.color + ' ' + t.type);
                    cell.addEventListener('click', () => select(r, c));
                } else cell.disabled = true;
                board.append(cell);
            }
    }
    let selected = null;
    function select(r, c) {
        const g = state.linkMatch;
        if (g.over || g.won || !g.board[r][c]) return;
        const cur = { r, c };
        if (!selected) {
            selected = cur;
            draw();
            board.querySelectorAll('.link-match-cell').forEach((node, i) => {
                const rr = Math.floor(i / LINK_COLS),
                    cc = i % LINK_COLS;
                if (rr === r && cc === c) node.classList.add('selected');
            });
            return;
        }
        if (selected.r === r && selected.c === c) {
            selected = null;
            draw();
            return;
        }
        const a = selected,
            b = cur,
            ta = g.board[a.r][a.c],
            tb = g.board[b.r][b.c];
        if (ta.type === tb.type && ta.color === tb.color && linkCan(g.board, a, b)) {
            linkRemove(g, a, b);
            selected = null;
            draw();
            if (g.won || g.over) return;
        } else {
            selected = cur;
            draw();
            board.querySelectorAll('.link-match-cell').forEach((node, i) => {
                const rr = Math.floor(i / LINK_COLS),
                    cc = i % LINK_COLS;
                if (rr === r && cc === c) node.classList.add('selected');
            });
        }
    }
    shuffleBtn.addEventListener('click', () => {
        selected = null;
        if (linkShuffleRemaining(state.linkMatch)) draw();
    });
    reset.addEventListener('click', () => {
        state.linkMatch = linkNew();
        linkSave(state.linkMatch);
        selected = null;
        draw();
    });
    state.cleanup = () => linkSave(state.linkMatch);
    draw();
}
