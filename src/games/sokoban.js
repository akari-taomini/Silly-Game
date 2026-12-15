/* ==================== Sokoban ==================== */

const SOKOBAN_LEVELS = [
    {
        name: '第 1 关 · 入门',
        rows: ['########', '#      #', '# .  $ #', '#  $$  #', '#  @ . #', '#      #', '# .    #', '########'],
    },
    {
        name: '第 2 关',
        rows: ['########', '#. $   #', '#  $   #', '#    $ #', '#     .#', '#   .@ #', '#      #', '########'],
    },
    {
        name: '第 3 关',
        rows: ['########', '#.     #', '#     ##', '# .   .#', '# $    #', '#$$    #', '# @ ## #', '########'],
    },
    {
        name: '第 4 关',
        rows: ['########', '# #  @ #', '# .    #', '#    $.#', '#     $#', '#  #   #', '#  #  ##', '########'],
    },
    {
        name: '第 5 关',
        rows: ['########', '#   #  #', '#      #', '#    @##', '#      #', '#.# $ ##', '#  $.  #', '########'],
    },
    {
        name: '第 6 关',
        rows: ['########', '#     .#', '##   $ #', '#    $ #', '#.     #', '#      #', '# # @# #', '########'],
    },
    {
        name: '第 7 关',
        rows: ['########', '#.  #  #', '# $ @ .#', '#      #', '#  #   #', '##  #$ #', '#     ##', '########'],
    },
    {
        name: '第 8 关',
        rows: ['########', '#     .#', '#   $  #', '#   $  #', '#      #', '#  @   #', '#.     #', '########'],
    },
    {
        name: '第 9 关',
        rows: ['########', '# .$   #', '#  # #@#', '#      #', '#    $ #', '#     ##', '#   .  #', '########'],
    },
    {
        name: '第 10 关',
        rows: ['########', '##     #', '#. .   #', '# $@ # #', '## $  ##', '# #    #', '#      #', '########'],
    },
    {
        name: '第 11 关',
        rows: ['########', '# .    #', '#      #', '#     .#', '#      #', '#  $ $ #', '# @    #', '########'],
    },
];

function newSokoban(levelIndex = 0) {
    const level = SOKOBAN_LEVELS[levelIndex] || SOKOBAN_LEVELS[0];
    const cells = level.rows.map((row) => row.split(''));
    const targets = [];
    const boxes = [];
    let px = 0;
    let py = 0;

    for (let y = 0; y < cells.length; y++) {
        for (let x = 0; x < cells[y].length; x++) {
            const char = cells[y][x];
            if (char === '@') {
                px = x;
                py = y;
                cells[y][x] = ' ';
            } else if (char === '$') {
                boxes.push({ x, y });
                cells[y][x] = ' ';
            } else if (char === '.') {
                targets.push(`${x},${y}`);
                cells[y][x] = ' ';
            } else if (char === '*') {
                targets.push(`${x},${y}`);
                boxes.push({ x, y });
                cells[y][x] = ' ';
            }
        }
    }

    return {
        levelIndex,
        cells,
        px,
        py,
        boxes,
        targets,
        moves: 0,
        won:
            boxes.length > 0 &&
            boxes.length === targets.length &&
            boxes.every((box) => targets.includes(`${box.x},${box.y}`)),
    };
}

const SOKOBAN_STORAGE_KEY = 'silly-game:sokoban:v1';

function saveSokoban() {
    try {
        if (state.sokoban) gameStorage.setItem(SOKOBAN_STORAGE_KEY, JSON.stringify(state.sokoban));
    } catch {
        /* ignore */
    }
}

function loadSokoban() {
    try {
        const g = JSON.parse(gameStorage.getItem(SOKOBAN_STORAGE_KEY) || 'null');
        if (!g || !Number.isInteger(g.levelIndex) || !SOKOBAN_LEVELS[g.levelIndex]) return null;
        const level = newSokoban(g.levelIndex);
        const validPoint = (p) =>
            p && Number.isInteger(p.x) && Number.isInteger(p.y) && level.cells[p.y]?.[p.x] === ' ';
        if (
            !validPoint({ x: g.px, y: g.py }) ||
            !Array.isArray(g.boxes) ||
            g.boxes.length !== level.boxes.length ||
            !g.boxes.every(validPoint) ||
            new Set(g.boxes.map((p) => `${p.x},${p.y}`)).size !== g.boxes.length ||
            g.boxes.some((p) => p.x === g.px && p.y === g.py)
        )
            return null;
        level.px = g.px;
        level.py = g.py;
        level.boxes = g.boxes;
        level.moves = Math.max(0, Number(g.moves) || 0);
        level.won = level.boxes.every((p) => level.targets.includes(`${p.x},${p.y}`));
        return level;
    } catch {
        return null;
    }
}

function sokoBoxAt(game, x, y) {
    return game.boxes.find((box) => box.x === x && box.y === y);
}

function sokoMove(dx, dy) {
    const game = state.sokoban;
    if (!game || game.won) return;

    const nx = game.px + dx;
    const ny = game.py + dy;
    if (game.cells[ny]?.[nx] === '#') return;

    const box = sokoBoxAt(game, nx, ny);
    if (box) {
        const bx = nx + dx;
        const by = ny + dy;
        if (game.cells[by]?.[bx] === '#' || sokoBoxAt(game, bx, by)) return;
        box.x = bx;
        box.y = by;
    }

    game.px = nx;
    game.py = ny;
    game.moves++;
    game.won =
        game.boxes.length === game.targets.length &&
        game.boxes.every((box) => game.targets.includes(`${box.x},${box.y}`));
    if (game.won) recordGameWin('sokoban');
    saveSokoban();
}

function renderSokoban(body) {
    state.sokoban = loadSokoban() || newSokoban(0);

    const levelBar = el('div', { class: 'stgc-difficulty-bar stgc-level-bar' });
    const levelLabel = el('span', { class: 'stgc-difficulty-label', text: '关卡' });
    const levelSelect = el('select', { class: 'stgc-btn stgc-select stgc-level-select', 'aria-label': '推箱子关卡' });
    SOKOBAN_LEVELS.forEach((level, index) => {
        const option = el('option', { value: String(index), text: level.name });
        levelSelect.append(option);
    });
    levelSelect.addEventListener('change', () => {
        state.sokoban = newSokoban(Number(levelSelect.value));
        draw();
    });
    levelBar.append(levelLabel, levelSelect);

    const toolbar = el('div', { class: 'stgc-game-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const moves = el('span', { class: 'stgc-pill' });
    const reset = el('button', { class: 'stgc-btn', type: 'button' });
    const next = el('button', { class: 'stgc-btn', type: 'button' });
    reset.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>重新开始</span>';
    next.innerHTML = '<i class="fa-solid fa-forward" aria-hidden="true"></i><span>下一关</span>';
    reset.addEventListener('click', () => {
        state.sokoban = newSokoban(state.sokoban.levelIndex);
        draw();
    });
    next.addEventListener('click', () => {
        const nextIndex = Math.min(SOKOBAN_LEVELS.length - 1, state.sokoban.levelIndex + 1);
        if (nextIndex !== state.sokoban.levelIndex) {
            state.sokoban = newSokoban(nextIndex);
            levelSelect.value = String(nextIndex);
            draw();
        }
    });
    info.append(moves);
    toolbar.append(info, reset, next);

    const board = el('div', { class: 'soko-board', 'aria-label': '推箱子棋盘' });
    const controls = el('div', { class: 'game-direction-controls soko-controls', 'aria-label': '推箱子方向键' });
    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '电脑：点击方向键或键盘方向键 / WASD · 手机：点击方向键 · 可选择 11 个关卡',
    });

    const controlsData = [
        ['↑', 0, -1, '向上'],
        ['←', -1, 0, '向左'],
        ['↓', 0, 1, '向下'],
        ['→', 1, 0, '向右'],
    ];
    controlsData.forEach(([text, dx, dy, label]) => {
        const btn = el('button', {
            class: 'stgc-btn game-direction-btn soko-control',
            type: 'button',
            title: label,
            'aria-label': label,
            text,
        });
        btn.addEventListener('click', () => {
            sokoMove(dx, dy);
            draw();
        });
        controls.append(btn);
    });

    body.append(levelBar, toolbar, board, controls, hint);

    const onKey = (event) => {
        if (state.currentGame !== 'sokoban') return;
        const map = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
            a: [-1, 0],
            d: [1, 0],
            w: [0, -1],
            s: [0, 1],
        };
        const move = map[event.key];
        if (!move) return;
        event.preventDefault();
        event.stopPropagation();
        sokoMove(move[0], move[1]);
        draw();
    };
    document.addEventListener('keydown', onKey, true);
    state.cleanup = () => {
        saveSokoban();
        document.removeEventListener('keydown', onKey, true);
    };

    function draw() {
        const game = state.sokoban;
        saveSokoban();
        board.innerHTML = '';
        board.style.gridTemplateColumns = `repeat(${game.cells[0]?.length || 8}, minmax(0, 1fr))`;
        moves.textContent = game.won ? `通关 · ${game.moves} 步` : `${game.moves} 步`;
        next.disabled = !game.won || game.levelIndex >= SOKOBAN_LEVELS.length - 1;
        levelSelect.value = String(game.levelIndex);

        for (let y = 0; y < game.cells.length; y++) {
            for (let x = 0; x < game.cells[y].length; x++) {
                const tile = el('div', { class: 'soko-tile' });
                const target = game.targets.includes(`${x},${y}`);
                const box = sokoBoxAt(game, x, y);

                if (game.cells[y][x] === '#') tile.classList.add('wall');
                if (target) tile.classList.add('target');
                if (box) tile.classList.add(box && target ? 'done' : 'box');
                if (game.px === x && game.py === y) tile.classList.add('player');

                if (box) {
                    tile.innerHTML = crateScene(target ? 'done' : 'crate');
                } else if (game.px === x && game.py === y) {
                    tile.innerHTML = crateScene('player');
                } else if (target) tile.innerHTML = crateScene('target');
                else if (game.cells[y][x] === '#') tile.innerHTML = crateScene('wall');
                board.append(tile);
            }
        }
    }

    draw();
}
