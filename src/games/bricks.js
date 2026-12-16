const BRICK_COLORS = ['#ff8095','#ffad70','#ffdb78','#6bdcc0','#78c3ff','#ba9afa'];
function newBricks() {
    return { blocks: Array(42).fill(1), lives: 3, moves: 0, over: false,
        x: 160, y: 306, vx: 93, vy: -178, paddle: 160, ready: true };
}
function brickStep(g, dt) {
    const px = g.x, py = g.y;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (g.x < 6 || g.x > 314) {
        g.x = pocketClamp(g.x, 6, 314);
        g.vx *= -1;
    }
    if (g.y < 6) { g.y = 6; g.vy = Math.abs(g.vy); }
    if (g.vy > 0 && py <= 306 && g.y >= 306 && Math.abs(g.x - g.paddle) <= 42) {
        const angle = (g.x - g.paddle) / 42 * 1.12;
        const speed = Math.min(320, Math.hypot(g.vx, g.vy) + 6);
        g.vx = Math.sin(angle) * speed;
        g.vy = -Math.cos(angle) * speed;
        g.y = 306;
    }
    if (g.y > 346) {
        g.lives--;
        g.over = g.lives === 0;
        g.ready = true;
        g.x = g.paddle;
        g.y = 306;
        g.vx = g.x < 160 ? 94 : -94;
        g.vy = -178;
        return false;
    }
    for (let i = 0; i < 42; i++) {
        if (!g.blocks[i]) continue;
        const x = 8 + i % 7 * 44, y = 20 + Math.floor(i / 7) * 23;
        const dx = g.x - pocketClamp(g.x, x, x + 40);
        const dy = g.y - pocketClamp(g.y, y, y + 18);
        if (dx * dx + dy * dy > 36 || dx * g.vx + dy * g.vy >= 0) continue;
        if (Math.abs(dx) > Math.abs(dy)) { g.vx *= -1; g.x = px; }
        else { g.vy *= -1; g.y = py; }
        g.blocks[i] = 0;
        if (!g.blocks.includes(1)) { g.over = true; return false; }
        break;
    }
    return true;
}
function renderBricks(body) {
    const ui = pocketGame(body, 'bricks', newBricks,
        (s) => Array.isArray(s.blocks) && s.blocks.length === 42 && s.blocks.every((b) => b === 0 || b === 1) &&
            [s.x,s.y,s.vx,s.vy,s.paddle,s.lives].every(Number.isFinite),
        '在场内左右拖动挡板。靠近两端反弹能改变角度。用三次机会打掉全部砖块。');
    const { g, score, note } = ui;
    const { canvas, ctx, circle, point } = pocketCanvas(ui, 320, 340, '打砖块，拖动挡板');
    const clock = pocketClock(ui, (dt) => brickStep(g, dt), draw);
    const toggle = ui.button('发球', () => {
        if (clock.active()) return clock.pause();
        if (g.ready) g.moves++;
        g.ready = false;
        clock.start();
    }, true);
    function move(x) {
        if (g.over) return;
        g.paddle = pocketClamp(x, 37, 283);
        if (g.ready) g.x = g.paddle;
        if (!clock.active()) draw();
    }
    canvas.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        move(point(e)[0]);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (canvas.hasPointerCapture(e.pointerId)) move(point(e)[0]);
    });
    ui.listen(document, 'keydown', (e) => {
        if (e.target.closest?.('input, textarea, select, dialog') || e.target.isContentEditable ||
            e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        move(g.paddle + (e.key === 'ArrowLeft' ? -18 : 18));
    });
    function draw() {
        const left = g.blocks.filter(Boolean).length;
        const label = '已击碎 ' + (42 - left) + ' / 42　　机会 ' + g.lives;
        if (score.textContent !== label) {
            score.textContent = label;
            if (!left) recordGameWin('bricks');
        }
        const text = g.over ? (left ? '球掉下去了，再试一次吧' : '全部击碎！') :
            g.ready ? '摆好挡板，点发球' : clock.active() ? '拖动接球' : '已暂停';
        if (note.textContent !== text) {
            note.textContent = text;
            toggle.textContent = g.ready ? '发球' : clock.active() ? '暂停' : '继续';
            toggle.disabled = g.over;
        }
        ctx.fillStyle = '#22203e';
        ctx.fillRect(0,0,320,340);
        for (let i = 0; i < 55; i++) circle(i * 61 % 320, i * 37 % 340, i % 3 ? 0.7 : 1.4, '#66648c');
        const bar = (x,y,w,h,color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x,y,w,h,4);
            ctx.fill();
        };
        g.blocks.forEach((v,i) => {
            if (!v) return;
            const x = 8 + i % 7 * 44, y = 20 + Math.floor(i / 7) * 23;
            bar(x,y,40,18,BRICK_COLORS[Math.floor(i/7)]);
            bar(x+3,y+2,34,3,'#ffffff66');
        });
        bar(g.paddle-37,312,74,11,'#a594ff');
        bar(g.paddle-32,313,64,4,'#f0e9ff');
        if (!g.over || !left) {
            circle(g.x,g.y,9,'#ffffff33');
            circle(g.x,g.y,6,'#fff9df');
        }
    }
    ui.restart(draw, clock.pause);
    draw();
}
