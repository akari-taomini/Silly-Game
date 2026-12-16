const LAKE_FISH = [
    ['鲫鱼', '#adc7c8', 2], ['锦鲤', '#ff754d', 2], ['鲈鱼', '#80cfa0', 3],
    ['虹鳟', '#f6a5b4', 3], ['金鱼', '#ffca4e', 4],
];
function newFishing() {
    return { phase: 'idle', casts: 0, landed: [0,0,0,0,0], fish: 0, time: 0,
        pulls: 0, misses: 0, goal: 0.5, marker: 0, weight: 0, best: 0, message: '傍晚的湖面很安静' };
}
function fishingTick(g, dt) {
    g.time += dt;
    if (g.phase === 'wait' && g.time >= 0) {
        g.phase = 'bite';
        g.time = 0;
    } else if (g.phase === 'bite' && g.time > 2.1) {
        g.phase = 'idle';
        g.message = '鱼带着饵游走了，再抛一次吧';
        return false;
    } else if (g.phase === 'reel') {
        g.marker = 0.5 - 0.48 * Math.cos(g.time * (2.3 + g.fish * 0.23));
    }
    return true;
}
function fishingTap(g) {
    if (g.phase === 'idle') {
        g.casts++;
        g.time = -1.1 - Math.random() * 2.6;
        g.phase = 'wait';
        g.fish = Math.floor(Math.random() * LAKE_FISH.length);
        g.pulls = g.misses = g.marker = 0;
        g.goal = 0.3 + Math.random() * 0.4;
    } else if (g.phase === 'wait') {
        g.message = '收竿早了，等浮漂沉下去再点';
        g.phase = 'idle';
    } else if (g.phase === 'bite') {
        g.phase = 'reel';
        g.time = 0;
    } else if (Math.abs(g.marker - g.goal) <= 0.17) {
        g.goal = g.goal > 0.5 ? 0.28 : 0.72;
        if (++g.pulls === LAKE_FISH[g.fish][2]) {
            g.weight = 100 + Math.floor(Math.random() * 1650);
            g.best = Math.max(g.best, g.weight);
            g.landed[g.fish]++;
            g.message = '钓到' + LAKE_FISH[g.fish][0] + '，重 ' + g.weight + ' 克！';
            g.phase = 'idle';
            if (g.landed.reduce((a,b) => a+b,0) === 3) recordGameWin('fishing');
        }
    } else if (++g.misses === 3) {
        g.message = '鱼挣脱了。下一竿再试试';
        g.phase = 'idle';
    }
}
function lakeArt() {
    return `<svg viewBox="0 0 320 255" aria-hidden="true">
        <defs><linearGradient id="sg-dusk" x2="0" y2="1"><stop stop-color="#9284cd"/><stop offset="1" stop-color="#ffbc95"/></linearGradient>
        <linearGradient id="sg-lake" x2="0" y2="1"><stop stop-color="#cb98b4"/><stop offset="1" stop-color="#354a82"/></linearGradient></defs>
        <path fill="url(#sg-dusk)" d="M0 0H320V119H0Z"/><circle cx="208" cy="83" r="32" fill="#ffedba"/>
        <path d="M0 61Q46 38 132 91L203 109Q293 49 320 58V125H0Z" fill="#73649d"/>
        <path d="M0 70Q66 75 117 105L206 117Q278 86 320 77V124H0Z" fill="#494c85"/>
        <path fill="url(#sg-lake)" d="M0 114H320V255H0Z"/>
        <path d="M182 118h53m-41 6h28m-43 7h46m-31 8h22m-35 7h27m-18 12h18M28 140h45m-21 6h30m169 44h43m-12 7h32" stroke="#ffdeb6" stroke-width="2.5" opacity=".72" stroke-linecap="round"/>
        <path d="M0 240L86 62L148 33" stroke="#4a3656" fill="none" stroke-width="6" stroke-linecap="round"/>
        <path d="M148 33L170 170" stroke="#fff1dc" fill="none"/>
        <g class="sg-bob"><ellipse cx="170" cy="169" rx="21" ry="5" fill="none" stroke="#fff5ca"/>
        <path d="M170 142v34" stroke="#422e59" stroke-width="3"/><rect x="164" y="149" width="12" height="24" rx="6" fill="#fff"/>
        <path d="M164 161V155a6 6 0 0 1 12 0v6" fill="#fb4659"/></g>
        <g class="sg-lake-fish" transform="translate(196 197)"><path d="M0 0Q21 -19 47 -3L63 -14L60 12L47 3Q23 18 0 0Z" stroke="#443965" stroke-width="2"/>
        <circle cx="11" cy="-2" r="2.4" fill="#352d5d"/><path d="M20 1l11 -4v9Z" fill="#fff6d1"/></g>
        <path d="M0 255V209L20 238L20 191L40 246L66 220L50 255M320 255V194L292 234L289 209L258 255" fill="#2a395e"/>
    </svg>`;
}
function renderFishing(body) {
    const ui = pocketGame(body, 'fishing', newFishing,
        (s) => ['idle','wait','bite','reel'].includes(s.phase) && Array.isArray(s.landed) && s.landed.length === 5 &&
            s.landed.every(Number.isSafeInteger) && Number.isInteger(s.fish) && !!LAKE_FISH[s.fish] &&
            [s.time,s.marker,s.goal,s.pulls].every(Number.isFinite),
        '浮漂下沉时点提竿。等白线进入绿色区，再点收线。失误三次鱼会逃走。累计钓起三条解锁芦苇。');
    const { g, field, note, score } = ui;
    field.innerHTML = lakeArt();
    const marker = el('i'), target = el('b');
    const meter = el('div', { class: 'sg-reel' }, [target, marker]);
    field.append(meter);
    const book = el('div', { class: 'sg-catches' });
    ui.wrap.append(book);
    const clock = pocketClock(ui, (dt) => fishingTick(g, dt), draw);
    const cast = ui.button('抛竿', () => {
        if (!clock.active() && g.phase !== 'idle') return clock.start();
        fishingTap(g);
        if (g.phase === 'idle') clock.pause();
        else clock.start();
        ui.save();
        draw();
    }, true);
    const pause = ui.button('暂停', clock.pause);
    let previous = '';
    function draw() {
        const paused = !clock.active() && g.phase !== 'idle';
        const key = [g.phase,g.casts,g.pulls,g.misses,paused].join('/');
        if (key !== previous) {
            previous = key;
            const total = g.landed.reduce((a,b) => a+b,0);
            score.textContent = '鱼篓 ' + total + ' 条　　最重 ' + g.best + ' 克';
            cast.textContent = paused ? '继续' : { idle: '抛竿', wait: '收竿', bite: '提竿！', reel: '收线' }[g.phase];
            pause.disabled = !clock.active();
            note.textContent = paused ? '已暂停' : { idle: g.message, wait: '等浮漂下沉…', bite: '咬钩了，快提竿！',
                reel: '收线 ' + g.pulls + '/' + LAKE_FISH[g.fish][2] + '　失误 ' + g.misses + '/3' }[g.phase];
            field.dataset.phase = g.phase;
            const fish = field.querySelector('.sg-lake-fish');
            if (fish) fish.setAttribute('fill', LAKE_FISH[g.fish][1]);
            meter.hidden = g.phase !== 'reel';
            target.style.left = (g.goal-0.17)*100 + '%';
            book.textContent = LAKE_FISH.map(([name],i) => name + ' ' + g.landed[i]).join('　');
        }
        if (g.phase === 'reel') marker.style.left = g.marker * 100 + '%';
    }
    draw();
}
