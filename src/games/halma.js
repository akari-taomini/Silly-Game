// Six-pointed star in axial coordinates, six marbles per camp.
const HALMA_POINTS = [];
for (let r = -6; r <= 6; r++) for (let q = -6; q <= 6; q++) {
    if ([q, r, -q-r].filter((v) => Math.abs(v) > 3).length <= 1) HALMA_POINTS.push({ q, r });
}
const HALMA_NEIGHBORS = HALMA_POINTS.map(({ q, r }) =>
    [[1,0], [0,1], [-1,1], [-1,0], [0,-1], [1,-1]].map(([x,y]) =>
        HALMA_POINTS.findIndex((p) => p.q === q + x && p.r === r + y)));
function newHalma() {
    return { board: HALMA_POINTS.map(({ r }) => r > 3 ? 1 : r < -3 ? -1 : 0),
        side: 1, moves: 0, selected: -1, last: -1, over: false };
}
function halmaTargets(board, from) {
    const steps = HALMA_NEIGHBORS[from].filter((n) => board[n] === 0);
    // Only jumps may chain. The starting hole is empty after the first hop.
    const reachable = new Set([from]);
    for (const hole of reachable) {
        HALMA_NEIGHBORS[hole].forEach((mid, dir) => {
            if (mid === from || !board[mid]) return;
            const to = HALMA_NEIGHBORS[mid][dir];
            if (board[to] === 0) reachable.add(to);
        });
    }
    reachable.delete(from);
    return [...new Set([...steps, ...reachable])];
}
function halmaCount(g, side) {
    return g.board.filter((piece, i) => piece === side && HALMA_POINTS[i].r * side < -3).length;
}
function halmaChoice(g) {
    let best = null;
    const distance = (i) => {
        const { r, q } = HALMA_POINTS[i];
        return (6 - r) ** 2 + (q + r / 2) ** 2;
    };
    g.board.forEach((piece, from) => {
        if (piece !== -1) return;
        for (const to of halmaTargets(g.board, from)) {
            const bonus = (HALMA_POINTS[to].r > 3 ? 1 : 0) - (HALMA_POINTS[from].r > 3 ? 1 : 0);
            const value = distance(from) - distance(to) + bonus * 22 + Math.random();
            if (!best || value > best.value) best = { from, to, value };
        }
    });
    return best;
}
function renderHalma(body) {
    const ui = pocketGame(body, 'halma', newHalma,
        (s) => Array.isArray(s.board) && s.board.length === HALMA_POINTS.length &&
            s.board.every((v) => [0, 1, -1].includes(v)) && [1, -1].includes(s.side) &&
            (s.selected === -1 || s.board[s.selected] === 1),
        '你执蓝珠。点选棋子后走一格，或隔子连跳，直接点终点。先占满对面六个营位获胜。');
    const { g, field, note, score } = ui;
    const holes = HALMA_POINTS.map(({ q, r }, i) => {
        const b = el('button', { type: 'button', 'aria-label': '棋位 ' + (i + 1) });
        b.style.left = (50 + (q + r / 2) * 10) + '%';
        b.style.top = (50 + r * 7.55) + '%';
        b.addEventListener('click', () => {
            if (g.over || g.side !== 1) return;
            if (g.board[i] === 1) {
                g.selected = g.selected === i ? -1 : i;
                draw();
            } else if (g.selected !== -1 && halmaTargets(g.board, g.selected).includes(i)) play(g.selected, i);
        });
        field.append(b);
        return b;
    });
    function play(from, to) {
        g.board[from] = 0;
        g.board[to] = g.side;
        g.selected = -1;
        g.last = to;
        g.moves++;
        g.over = halmaCount(g, g.side) === 6;
        if (!g.over) g.side *= -1;
        draw();
    }
    function draw() {
        ui.save();
        const targets = g.selected < 0 ? [] : halmaTargets(g.board, g.selected);
        score.textContent = '蓝方 ' + halmaCount(g, 1) + '/6　　第 ' + (g.moves + 1) + ' 手　　红方 ' + halmaCount(g, -1) + '/6';
        holes.forEach((b, i) => {
            const row = HALMA_POINTS[i].r;
            b.className = (row < -3 ? 'north' : row > 3 ? 'south' : '') +
                (g.board[i] === 1 ? ' blue' : g.board[i] ? ' red' : '') +
                (i === g.selected ? ' chosen' : targets.includes(i) ? ' target' : i === g.last ? ' recent' : '');
            b.disabled = g.over || g.side === -1 || !(g.board[i] === 1 || targets.includes(i));
        });
        if (g.over) {
            note.textContent = g.side === 1 ? '蓝珠全部到达，你赢了！' : '红珠先到达了对岸';
            if (g.side === 1) recordGameWin('halma');
        } else if (g.side === -1) {
            note.textContent = '电脑在选路线…';
            ui.later(() => {
                const move = halmaChoice(g);
                if (move) play(move.from, move.to);
                else { g.side = 1; draw(); }
            }, 520);
        } else note.textContent = g.selected < 0 ? '选一颗蓝珠，向上方出发' : targets.length ? '点金色落点，也可以换一颗珠子' : '这颗走不了，换一颗吧';
    }
    ui.restart(draw);
    draw();
}
