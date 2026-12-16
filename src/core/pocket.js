// A session owns its timers and input handlers. Only plain game data goes in a save.
function pocketEntry(id, name, category, render) {
    const key = 'silly-game:' + id + ':v1';
    return game(id, name, category, render, key, (value) => gameStorage.setItem(key, JSON.stringify(value)));
}
function pocketGame(body, id, create, valid, instructions) {
    const entry = catalog.get(id);
    const saved = readRecord(entry.key);
    const g = state[id] = saved && valid(saved) ? saved : create();
    const wrap = el('div', { class: 'sg-pocket sg-' + id });
    const score = el('strong', { class: 'sg-counter' });
    const note = el('div', { class: 'sg-call', role: 'status' });
    const field = el('div', { class: 'sg-playfield' });
    const actions = el('div', { class: 'sg-controls' });
    const hint = el('div', { class: 'stgc-game-hint', text: instructions });
    wrap.append(score, field, note, actions, hint);
    body.append(wrap);
    let disposed = false, timer = null;
    const cleanup = [];
    const save = () => { if (!disposed) entry.save(g); };
    const stop = () => {
        clearTimeout(timer);
        timer = null;
    };
    function later(fn, delay) {
        stop();
        timer = setTimeout(() => {
            timer = null;
            if (!disposed) fn();
        }, delay);
    }
    function listen(node, type, fn, capture = false) {
        node.addEventListener(type, fn, capture);
        cleanup.push(() => node.removeEventListener(type, fn, capture));
    }
    function button(text, fn, primary = false) {
        const b = el('button', { class: 'stgc-btn' + (primary ? ' active' : ''), type: 'button', text });
        b.addEventListener('click', () => { if (!disposed) fn(); });
        actions.append(b);
        return b;
    }
    function restart(draw, pause = () => {}) {
        return button('重开', () => {
            pause();
            if (!g.over && !window.confirm('重新开始' + entry.name + '？当前进度将被替换。')) return;
            stop();
            for (const k of Object.keys(g)) delete g[k];
            Object.assign(g, create());
            draw();
            save();
        });
    }
    state.cleanup = () => {
        disposed = true;
        stop();
        cleanup.forEach((fn) => fn());
    };
    return { g, field, score, note, actions, button, restart, save, later, listen, cleanup, wrap };
}

// Fixed physics ticks, capped catch-up after a slow frame. Resume is always explicit.
function pocketClock(ui, step, render) {
    let frame = null, last = 0, rest = 0, savedAt = 0;
    const active = () => frame !== null;
    function pause() {
        if (!active()) return;
        cancelAnimationFrame(frame);
        frame = null;
        ui.save();
        render();
    }
    function run(now) {
        if (document.hidden) return pause();
        rest += Math.min(80, now - last);
        last = now;
        while (rest >= 1000 / 120) {
            rest -= 1000 / 120;
            if (!step(1 / 120)) return pause();
        }
        if (now - savedAt > 1500) {
            ui.save();
            savedAt = now;
        }
        render();
        frame = requestAnimationFrame(run);
    }
    function start() {
        if (active() || document.hidden) return;
        savedAt = last = performance.now();
        rest = 0;
        frame = requestAnimationFrame(run);
        ui.save();
        render();
    }
    ui.listen(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') pause(); });
    ui.listen(window, 'pagehide', pause);
    ui.listen(window, 'blur', pause);
    const menu = document.querySelector('#' + APP_ID + ' .sg-save');
    if (menu) ui.listen(menu, 'click', pause, true);
    ui.cleanup.push(() => { if (active()) cancelAnimationFrame(frame); });
    return { start, pause, active };
}
function pocketCanvas(ui, w, h, label) {
    const canvas = el('canvas', { width: 2 * w, height: 2 * h, 'aria-label': label });
    ui.field.append(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    function point(e) {
        const box = canvas.getBoundingClientRect();
        return [(e.clientX - box.left) * w / box.width, (e.clientY - box.top) * h / box.height];
    }
    function circle(x, y, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    return { canvas, ctx, point, circle };
}
function pocketClamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
}
