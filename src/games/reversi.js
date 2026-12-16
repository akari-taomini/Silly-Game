// Board indexes run left-to-right. Positive pieces belong to the player.
function newReversi() {
    const board = Array(64).fill(0);
    board[27] = board[36] = -1;
    board[28] = board[35] = 1;
    return { board, side: 1, moves: 0, last: -1, over: false, passed: false };
}
function reversiOptions(board, side) {
    const moves = [];
    board.forEach((piece, at) => {
        if (piece) return;
        const flips = [];
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
            if (!dx && !dy) continue;
            let x = at % 8 + dx, y = Math.floor(at / 8) + dy;
            const line = [];
            while (x >= 0 && x < 8 && y >= 0 && y < 8) {
                const i = y * 8 + x;
                if (board[i] !== -side) {
                    if (board[i] === side) flips.push(...line);
                    break;
                }
                line.push(i);
                x += dx;
                y += dy;
            }
        }
        if (flips.length) moves.push({ at, flips });
    });
    return moves;
}
function reversiMove(g, move) {
    for (const p of [move.at, ...move.flips]) g.board[p] = g.side;
    g.moves++;
    g.last = move.at;
    g.side *= -1;
    g.passed = !reversiOptions(g.board, g.side).length;
    if (g.passed) {
        g.side *= -1;
        g.over = !reversiOptions(g.board, g.side).length;
    }
}
function reversiValue(g, move) {
    const corners = [0, 7, 56, 63];
    const board = g.board.slice();
    for (const i of [move.at, ...move.flips]) board[i] = g.side;
    const replies = reversiOptions(board, -g.side);
    const edge = [0, 7].includes(move.at % 8) || move.at < 8 || move.at > 55;
    return (corners.includes(move.at) ? 100 : edge ? 7 : 0) + move.flips.length * (g.moves > 48 ? 4 : 1)
        - replies.length * 1.5 - (replies.some((m) => corners.includes(m.at)) ? 35 : 0);
}
function renderReversi(body) {
    const ui = pocketGame(body, 'reversi', newReversi,
        (s) => Array.isArray(s.board) && s.board.length === 64 && s.board.every((v) => [0, 1, -1].includes(v)) &&
            [1, -1].includes(s.side),
        '你执黑，点金色圆点落子。沿直线夹住的白子会翻黑。无处可下自动跳过，双方都不能落子时多者胜。');
    const { g, field, score, note } = ui;
    const cells = g.board.map((_, i) => {
        const b = el('button', { type: 'button' });
        b.addEventListener('click', () => {
            if (g.over || g.side !== 1) return;
            const move = reversiOptions(g.board, 1).find((m) => m.at === i);
            if (move) play(move);
        });
        field.append(b);
        return b;
    });
    function play(move) {
        reversiMove(g, move);
        ui.save();
        draw();
    }
    function draw() {
        const black = g.board.filter((n) => n === 1).length;
        const white = g.board.filter((n) => n === -1).length;
        score.textContent = '你 · 黑 ' + black + '　　白 ' + white + ' · 电脑';
        const options = reversiOptions(g.board, g.side);
        cells.forEach((b, i) => {
            const open = !g.over && g.side === 1 && options.some((m) => m.at === i);
            const color = g.board[i] === 1 ? 'black' : g.board[i] ? 'white' : open ? 'legal' : '';
            b.className = color + (g.last === i ? ' recent' : '');
            b.disabled = !open;
            b.setAttribute('aria-label', (Math.floor(i / 8) + 1) + '行' + (i % 8 + 1) + '列' +
                (open ? '可落子' : g.board[i] === 1 ? '黑' : g.board[i] ? '白' : '空'));
        });
        if (g.over) {
            note.textContent = black > white ? '黑方获胜，你赢了！' : black === white ? '平局' : '白方获胜';
            if (black > white) recordGameWin('reversi');
            return;
        }
        note.textContent = (g.passed ? '对方无棋可下，' : '') + (g.side === 1 ? '轮到你了' : '电脑正在落子…');
        if (g.side === -1 && options.length) ui.later(() => {
            const ranked = options.map((m) => ({ m, value: reversiValue(g, m) }));
            play(ranked.sort((a, b) => b.value - a.value)[0].m);
        }, 470);
    }
    ui.restart(draw);
    draw();
}
