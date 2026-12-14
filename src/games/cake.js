/* ==================== 叠蛋糕 ==================== */

const CAKE_STORAGE_KEY = 'silly-game:cake:v1';
const CAKE_PROGRESS_KEY = 'silly-game:cake:progress:v1';

function saveCakeProgress() {
    const g = state.cake;
    if (!g || !g.layers.length) return;
    // Runtime nodes and RAF handles cannot be serialized.
    const layer = ({ width, left, bottom }) => ({ width, left, bottom });
    try {
        gameStorage.setItem(
            CAKE_PROGRESS_KEY,
            JSON.stringify({
                layers: g.layers.map(layer),
                current: g.current ? layer(g.current) : null,
                direction: g.direction,
                speed: g.speed,
                score: g.score,
                over: g.over,
                areaWidth: g.areaWidth,
            }),
        );
    } catch {
        /* ignore */
    }
}

function loadCakeProgress() {
    try {
        const g = JSON.parse(gameStorage.getItem(CAKE_PROGRESS_KEY) || 'null');
        const validLayer = (l) =>
            l && Number.isFinite(l.width) && l.width > 0 && Number.isFinite(l.left) && Number.isFinite(l.bottom);
        if (
            !g ||
            !Array.isArray(g.layers) ||
            !g.layers.length ||
            !g.layers.every(validLayer) ||
            (!g.over && !validLayer(g.current)) ||
            !Number.isFinite(g.speed) ||
            !Number.isFinite(g.score)
        )
            return null;
        return { ...g, direction: g.direction === -1 ? -1 : 1, running: !g.over, raf: 0, lastTime: 0, cameraY: 0 };
    } catch {
        return null;
    }
}

function cakeLoad() {
    try {
        const raw = JSON.parse(gameStorage.getItem(CAKE_STORAGE_KEY) || 'null');
        if (!raw || typeof raw !== 'object') return { best: 0, bestScore: 0 };
        return {
            best: Number.isFinite(raw.best) ? raw.best : 0,
            bestScore: Number.isFinite(raw.bestScore) ? raw.bestScore : 0,
        };
    } catch {
        return { best: 0, bestScore: 0 };
    }
}

function cakeSave(record) {
    try {
        gameStorage.setItem(CAKE_STORAGE_KEY, JSON.stringify(record));
    } catch {
        /* ignore */
    }
}

function renderCake(body) {
    const savedBest = cakeLoad();
    const previous = loadCakeProgress() || state.cake;
    const game = previous || {
        layers: [],
        current: null,
        direction: 1,
        speed: 145,
        score: 0,
        running: true,
        over: false,
        raf: 0,
        lastTime: performance.now(),
        areaWidth: 0,
        cameraY: 0,
    };
    state.cake = game;

    // 弹窗重新打开时 DOM 会重建，保留游戏数据并重新挂载蛋糕层。
    const layerData = Array.isArray(game.layers)
        ? game.layers.map((layer) => ({ width: layer.width, left: layer.left, bottom: layer.bottom }))
        : [];
    const currentData = game.current
        ? { width: game.current.width, left: game.current.left, bottom: game.current.bottom }
        : null;
    game.layers = [];
    game.current = null;

    const wrap = el('div', { class: 'cake-game-wrap' });
    const top = el('div', { class: 'cake-topbar' });
    const status = el('div', { class: 'cake-status' });
    const scoreText = el('span', { text: '层数 1 · 分数 0' });
    const bestText = el('span', { text: `最高 ${savedBest.best} 层` });
    status.append(scoreText, bestText);
    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>重新开始</span>';

    const hint = el('div', { class: 'cake-hint', text: '点击蛋糕落下 · 电脑可按空格 / Enter · 手机直接点屏幕' });
    const scene = el('div', { class: 'cake-scene', role: 'application', 'aria-label': '叠蛋糕' });
    const sky = el('div', { class: 'cake-sky', 'aria-hidden': 'true' });
    const stack = el('div', { class: 'cake-stack' });
    const world = el('div', { class: 'cake-world' });
    const floor = el('div', { class: 'cake-floor' });
    const cameraIndicator = el('div', { class: 'cake-camera-indicator', text: '层数 1' });
    const overlay = el('div', { class: 'cake-overlay' });
    overlay.hidden = true;
    const overlayText = el('div', { class: 'cake-overlay-text' });
    const overlayButton = el('button', { class: 'stgc-btn', type: 'button', text: '再来一块' });
    overlay.append(overlayText, overlayButton);
    world.append(stack, floor);
    scene.append(sky, world, cameraIndicator, overlay);
    top.append(status, reset);
    wrap.append(top, hint, scene);
    body.append(wrap);

    function sceneWidth() {
        return Math.max(280, scene.clientWidth || 320);
    }

    function sceneHeight() {
        return Math.max(320, scene.clientHeight || 420);
    }

    function layerNode(width, left, bottom, moving, index) {
        const node = el('div', { class: `cake-layer${moving ? ' moving' : ''}` });
        node.style.width = `${width}px`;
        node.style.left = `${left}px`;
        node.style.bottom = `${bottom}px`;
        node.style.setProperty('--cake-hue', `${350 + (index % 6) * 7}`);
        node.innerHTML =
            '<span class="cake-frosting"></span><span class="cake-cream"></span><span class="cake-sprinkle s1"></span><span class="cake-sprinkle s2"></span><span class="cake-sprinkle s3"></span>';
        stack.append(node);
        return node;
    }

    if (layerData.length) {
        layerData.forEach((data, index) => {
            const node = layerNode(data.width, data.left, data.bottom, false, index);
            game.layers.push({ ...data, node });
        });
    }
    if (currentData && !game.over) {
        const node = layerNode(currentData.width, currentData.left, currentData.bottom, true, game.layers.length);
        game.current = { ...currentData, node };
    }

    function highestWorldTop() {
        let top = 0;
        for (const layer of game.layers) top = Math.max(top, layer.bottom + 27);
        if (game.current) top = Math.max(top, game.current.bottom + 27);
        return top;
    }

    function updateCamera(animate = false) {
        // 镜头跟着“最高蛋糕”的世界坐标移动，而不是只移动蛋糕堆。
        // 整个世界一起滚动，因此底部不会越玩越出现大片固定空白。
        const targetTop = sceneHeight() * 0.5;
        const worldTop = highestWorldTop();
        // highestWorldTop 使用“距场景底部的高度”表示，所以镜头移动方向要与屏幕 Y 相反。
        // worldTop 小于目标时：把蛋糕向上移到屏幕中间；
        // worldTop 大于目标时：把整个蛋糕世界向下移，等价于镜头继续向上跟随高度。
        const offset = worldTop - targetTop;
        game.cameraY = offset;
        world.style.transform = `translate3d(0, ${offset}px, 0)`;
        cameraIndicator.textContent = `层数 ${Math.max(1, game.layers.length)}`;
        if (animate) {
            cameraIndicator.classList.remove('show');
            void cameraIndicator.offsetWidth;
            cameraIndicator.classList.add('show');
        }
    }

    function updateStatus() {
        scoreText.textContent = `层数 ${Math.max(1, game.layers.length)} · 分数 ${game.score}`;
        bestText.textContent = `最高 ${Math.max(savedBest.best, Math.max(0, game.layers.length - 1))} 层`;
        cameraIndicator.textContent = `层数 ${Math.max(1, game.layers.length)}`;
    }

    function resetRound() {
        game.layers = [];
        game.current = null;
        game.direction = Math.random() > 0.5 ? 1 : -1;
        game.speed = 145;
        game.score = 0;
        game.running = true;
        game.over = false;
        game.cameraY = 0;
        game.areaWidth = sceneWidth();
        stack.innerHTML = '';
        world.style.transform = 'translate3d(0,0,0)';
        overlay.hidden = true;

        const width = Math.min(230, Math.max(150, game.areaWidth * 0.45));
        const left = (game.areaWidth - width) / 2;
        const node = layerNode(width, left, 9, false, 0);
        game.layers.push({ width, left, bottom: 9, node });
        updateStatus();
        spawnLayer();
        game.lastTime = performance.now();
        updateCamera();
        saveCakeProgress();
    }

    function spawnLayer() {
        const below = game.layers[game.layers.length - 1];
        const width = below.width;
        const left = game.direction > 0 ? 0 : Math.max(0, game.areaWidth - width);
        const bottom = below.bottom + 27;
        const node = layerNode(width, left, bottom, true, game.layers.length);
        game.current = { width, left, bottom, node };
        updateCamera();
        saveCakeProgress();
    }

    function finish() {
        if (game.over) return;
        game.over = true;
        game.running = false;
        const height = Math.max(0, game.layers.length - 1);
        const record = {
            best: Math.max(savedBest.best, height),
            bestScore: Math.max(savedBest.bestScore, game.score),
        };
        Object.assign(savedBest, record);
        cakeSave(record);
        saveCakeProgress();
        overlayText.innerHTML = `<strong>蛋糕倒塌了</strong><span>你叠了 ${height} 层 · ${game.score} 分</span>`;
        overlay.hidden = false;
        updateStatus();
    }

    function drop() {
        if (!game.running || game.over || !game.current) return;
        const top = game.current;
        const below = game.layers[game.layers.length - 1];
        const left = Math.max(top.left, below.left);
        const right = Math.min(top.left + top.width, below.left + below.width);
        const overlap = right - left;
        if (overlap <= 0.5) {
            finish();
            return;
        }
        const perfect = Math.abs(overlap - below.width) <= 2;
        const width = perfect ? below.width : overlap;
        const finalLeft = perfect ? below.left : left;
        top.node.style.width = `${width}px`;
        top.node.style.left = `${finalLeft}px`;
        top.node.classList.remove('moving');
        top.node.classList.add(perfect ? 'perfect' : 'landed');

        game.layers.push({ width, left: finalLeft, bottom: top.bottom, node: top.node });
        game.current = null;
        game.score += perfect ? 50 + game.layers.length * 5 : 10 + game.layers.length * 2;
        // 叠到 20 层视为该小游戏的里程碑，解锁农场樱桃。
        if (game.layers.length - 1 >= 20) recordGameWin('cake');
        game.direction *= -1;
        game.speed = Math.min(360, 145 + game.layers.length * 6);
        updateStatus();
        updateCamera(true);

        if (width < 8) {
            finish();
            return;
        }
        spawnLayer();
        saveCakeProgress();
    }

    function step(now) {
        if (!game.running || game.over) return;
        const dt = Math.min(35, now - game.lastTime) / 1000;
        game.lastTime = now;
        if (!game.current) spawnLayer();
        const c = game.current;
        c.left += game.direction * game.speed * dt;
        const maxLeft = Math.max(0, game.areaWidth - c.width);
        if (c.left <= 0) {
            c.left = 0;
            game.direction = 1;
        } else if (c.left >= maxLeft) {
            c.left = maxLeft;
            game.direction = -1;
        }
        c.node.style.left = `${c.left}px`;
        updateCamera();
        game.raf = requestAnimationFrame(step);
    }

    function resize() {
        game.areaWidth = sceneWidth();
        for (const layer of game.layers) {
            const maxLeft = Math.max(0, game.areaWidth - layer.width);
            layer.left = Math.min(Math.max(layer.left, 0), maxLeft);
            layer.node.style.left = `${layer.left}px`;
        }
        if (game.current) {
            const maxLeft = Math.max(0, game.areaWidth - game.current.width);
            game.current.left = Math.min(Math.max(game.current.left, 0), maxLeft);
            game.current.node.style.left = `${game.current.left}px`;
        }
        updateCamera();
    }

    const onKey = (event) => {
        if (state.currentGame !== 'cake' || event.target?.closest?.('button,dialog')) return;
        if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            drop();
        }
    };
    const onResize = () => resize();

    function replay() {
        cancelAnimationFrame(game.raf);
        resetRound();
        game.raf = requestAnimationFrame(step);
    }
    reset.addEventListener('click', () => {
        if (game.over || game.layers.length <= 1 || window.confirm('重新叠蛋糕？本局层数会清零。')) replay();
    });
    overlayButton.addEventListener('click', replay);
    scene.addEventListener(
        'pointerdown',
        (event) => {
            if (event.target.closest('button')) return;
            event.preventDefault();
            drop();
        },
        { passive: false },
    );
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);

    if (!previous) {
        resetRound();
    } else {
        game.running = !game.over;
        game.lastTime = performance.now();
        updateStatus();
        updateCamera();
        if (game.over) {
            overlayText.innerHTML = `<strong>蛋糕倒塌了</strong><span>你叠了 ${Math.max(0, game.layers.length - 1)} 层 · ${game.score} 分</span>`;
            overlay.hidden = false;
        }
    }
    if (!game.over) game.raf = requestAnimationFrame(step);
    state.cleanup = () => {
        saveCakeProgress();
        game.running = false;
        cancelAnimationFrame(game.raf);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', onResize);
    };
}
