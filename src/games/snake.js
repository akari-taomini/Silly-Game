const SNAKE_KEY = 'silly-game:snake:v1';
const SNAKE_BEST = 'silly-game:snake:best';
const SNAKE_SIDE = 16;
const SNAKE_SPEEDS = [340, 235, 150];
const SNAKE_DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function newSnake(speed = 1) {
    return { body: [134, 133, 132, 131], dir: 0, fruit: 138, speed, over: false, started: false };
}
function saveSnake(g) {
    gameStorage.setItem(SNAKE_KEY, JSON.stringify(g));
}
function loadSnake() {
    const g = readRecord(SNAKE_KEY);
    const valid = (n) => Number.isInteger(n) && n >= 0 && n < SNAKE_SIDE ** 2;
    if (!Array.isArray(g?.body) || g.body.length < 4 || !g.body.every(valid) ||
        new Set(g.body).size !== g.body.length || ![0, 1, 2, 3].includes(g.dir) ||
        ![0, 1, 2].includes(g.speed)) return newSnake();
    if (g.body.length === SNAKE_SIDE ** 2) {
        g.fruit = null;
        g.over = true;
    } else if (!valid(g.fruit) || g.body.includes(g.fruit)) return newSnake();
    return g;
}
function snakeStep(g, dir) {
    const [dx, dy] = SNAKE_DIRS[dir];
    const x = g.body[0] % SNAKE_SIDE + dx;
    const y = Math.floor(g.body[0] / SNAKE_SIDE) + dy;
    const next = y * SNAKE_SIDE + x;
    const eats = next === g.fruit;
    // The old tail leaves its square on this tick unless the snake grows.
    const hit = g.body.indexOf(next);
    if (x < 0 || y < 0 || x >= SNAKE_SIDE || y >= SNAKE_SIDE ||
        (hit >= 0 && (eats || hit < g.body.length - 1))) {
        g.over = true;
        return;
    }
    g.dir = dir;
    g.body.unshift(next);
    if (!eats) {
        g.body.pop();
        return;
    }
    const taken = new Set(g.body);
    const free = [];
    for (let i = 0; i < SNAKE_SIDE ** 2; i++) if (!taken.has(i)) free.push(i);
    g.fruit = free[Math.floor(Math.random() * free.length)] ?? null;
    g.over = !free.length;
    if (g.body.length === 14) recordGameWin('snake');
}
function paintSnake(canvas, g) {
    const ctx = canvas.getContext('2d');
    const unit = canvas.width / SNAKE_SIDE;
    const cx = (n) => n % SNAKE_SIDE + 0.5;
    const cy = (n) => Math.floor(n / SNAKE_SIDE) + 0.5;
    ctx.setTransform(unit, 0, 0, unit, 0, 0);
    for (let y = 0; y < SNAKE_SIDE; y++) for (let x = 0; x < SNAKE_SIDE; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#f3f5d8' : '#e7efcd';
        ctx.fillRect(x, y, 1, 1);
    }
    const dot = (x, y, radius, color) => {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    };
    if (g.fruit !== null) {
        ctx.save();
        ctx.translate(cx(g.fruit), cy(g.fruit));
        dot(-0.12, 0.08, 0.33, '#d74561');
        dot(0.12, 0.08, 0.33, '#d74561');
        dot(0, 0, 0.34, '#ff6979');
        dot(-0.17, -0.08, 0.085, '#ffeed8');
        ctx.rotate(-0.45);
        ctx.fillStyle = '#307551';
        ctx.fillRect(0, -0.42, 0.29, 0.14);
        ctx.restore();
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (const n of g.body) ctx.lineTo(cx(n), cy(n));
    for (const [width, color] of [[0.86, '#255853'], [0.68, '#42bb90']]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
    g.body.forEach((n, i) => {
        if (i % 2) dot(cx(n), cy(n), 0.13, '#b4f3a5');
    });
    ctx.save();
    ctx.translate(cx(g.body[0]), cy(g.body[0]));
    ctx.rotate(g.dir * Math.PI / 2);
    dot(0, 0, 0.5, '#255853');
    dot(0, 0, 0.42, '#66d596');
    for (const y of [-0.21, 0.21]) {
        dot(0.11, y, 0.16, '#fff');
        dot(0.16, y, 0.085, '#24324c');
    }
    ctx.restore();
}
function renderSnake(body) {
    let g = state.snake = loadSnake();
    let best = Math.max(Number(gameStorage.getItem(SNAKE_BEST)) || 0, g.body.length - 4);
    let timer = null;
    const turns = [];
    const stats = el('div', { class: 'sg-orchard-stats', role: 'status' });
    const canvas = el('canvas', { class: 'sg-snake', width: 640, height: 640, 'aria-label': '贪吃蛇，滑动转向' });
    const controls = el('div', { class: 'sg-orchard-actions' });
    const pad = el('div', { class: 'sg-snake-pad' });
    const button = (text, action) => {
        const b = el('button', { type: 'button', class: 'stgc-btn', text });
        b.addEventListener('click', action);
        return b;
    };
    const toggle = button('', () => timer === null ? start() : pause());
    const speed = button('', () => {
        g.speed = (g.speed + 1) % 3;
        update();
    });
    const reset = button('重开', () => {
        pause();
        if (g.started && !g.over && !window.confirm('重新开始贪吃蛇？当前进度将被替换。')) return;
        g = state.snake = newSnake(g.speed);
        update();
    });
    controls.append(toggle, speed, reset);
    for (const dir of [2, 3, 1, 0]) {
        const arrow = button(['→', '↓', '←', '↑'][dir], () => steer(dir));
        arrow.setAttribute('aria-label', '向' + '右下左上'[dir]);
        pad.append(arrow);
    }
    body.append(stats, canvas, pad, controls, el('div', {
        class: 'stgc-game-hint', text: '滑动或按方向键转弯，空格暂停。单局吃到 10 颗苹果，农场解锁梨子。',
    }));
    function update() {
        const score = g.body.length - 4;
        if (score > best) {
            best = score;
            try { gameStorage.setItem(SNAKE_BEST, String(best)); } catch {}
        }
        const status = g.over ? (g.fruit === null ? '满盘通关！' : '本局结束') :
            timer !== null ? '进行中' : g.started ? '已暂停' : '准备出发';
        stats.textContent = status + '　苹果 ' + score + '　最佳 ' + best;
        toggle.textContent = g.over ? '再来一局' : timer !== null ? '暂停' : g.started ? '继续' : '开始';
        toggle.classList.toggle('active', timer === null);
        speed.textContent = ['慢速', '标准', '快速'][g.speed];
        speed.disabled = timer !== null;
        paintSnake(canvas, g);
        saveSnake(g);
    }
    function tick() {
        if (document.hidden) return pause();
        snakeStep(g, turns.shift() ?? g.dir);
        if (g.over) return pause();
        update();
    }
    function start() {
        if (timer !== null || document.hidden) return;
        if (g.over) g = state.snake = newSnake(g.speed);
        g.started = true;
        timer = setInterval(tick, SNAKE_SPEEDS[g.speed]);
        update();
    }
    function pause() {
        if (timer === null) return;
        clearInterval(timer);
        timer = null;
        turns.length = 0;
        update();
    }
    function steer(dir) {
        if (g.over || turns.length >= 2) return;
        const last = turns[turns.length - 1] ?? g.dir;
        if ((dir + 2) % 4 === last) return;
        if (dir !== last) turns.push(dir);
        start();
    }
    bindGameSwipe(canvas, () => canvas, (_, dx, dy) => steer(dx ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3)), true);
    function key(e) {
        if (e.ctrlKey || e.altKey || e.metaKey || e.target.isContentEditable ||
            e.target.closest?.('dialog, input, textarea, select')) return;
        const dir = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key);
        if (dir < 0 && e.code !== 'Space') return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        if (dir < 0) toggle.click();
        else steer(dir);
    }
    const visibility = () => { if (document.visibilityState === 'hidden') pause(); };
    const saveMenu = document.querySelector('#' + APP_ID + ' .sg-save');
    saveMenu?.addEventListener('click', pause, true);
    document.addEventListener('keydown', key, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);
    window.addEventListener('blur', pause);
    state.cleanup = () => {
        clearInterval(timer);
        saveMenu?.removeEventListener('click', pause, true);
        document.removeEventListener('keydown', key, true);
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('pagehide', pause);
        window.removeEventListener('blur', pause);
    };
    update();
}
