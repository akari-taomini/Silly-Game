/* ==================== 数方 Shikaku ==================== */
const SHIKAKU_KEY = 'silly-game:shikaku:v1';
const SHIKAKU_PUZZLES = {
    5: [
        [
            [1, 1, 4, 0, 0],
            [1, 0, 0, 0, 2],
            [0, 0, 0, 2, 1],
            [0, 0, 0, 3, 0],
            [3, 4, 0, 2, 1],
        ],
        [
            [4, 0, 0, 0, 4],
            [0, 0, 2, 0, 0],
            [2, 0, 1, 2, 0],
            [0, 3, 0, 1, 0],
            [0, 0, 0, 4, 2],
        ],
        [
            [1, 0, 4, 1, 0],
            [0, 3, 0, 0, 3],
            [0, 0, 0, 2, 0],
            [0, 0, 0, 0, 4],
            [4, 2, 1, 0, 0],
        ],
        [
            [2, 1, 0, 0, 0],
            [0, 0, 2, 3, 2],
            [0, 2, 3, 0, 3],
            [0, 0, 0, 1, 0],
            [3, 2, 0, 1, 0],
        ],
        [
            [0, 2, 0, 2, 1],
            [1, 1, 0, 0, 3],
            [0, 0, 2, 0, 0],
            [0, 3, 0, 4, 0],
            [3, 0, 0, 3, 0],
        ],
        [
            [3, 0, 0, 0, 0],
            [0, 0, 4, 2, 2],
            [3, 0, 0, 3, 2],
            [0, 2, 0, 0, 0],
            [0, 0, 3, 0, 1],
        ],
    ],
    7: [
        [
            [1, 1, 2, 0, 0, 0, 1],
            [0, 0, 0, 0, 2, 2, 0],
            [4, 0, 2, 2, 1, 0, 0],
            [0, 4, 0, 0, 0, 4, 3],
            [2, 0, 1, 1, 0, 0, 2],
            [1, 0, 0, 3, 3, 0, 0],
            [3, 0, 0, 0, 2, 0, 2],
        ],
        [
            [0, 0, 3, 3, 0, 0, 1],
            [0, 0, 3, 1, 0, 0, 3],
            [2, 0, 0, 0, 3, 0, 1],
            [0, 4, 0, 1, 0, 0, 1],
            [0, 2, 1, 0, 3, 2, 0],
            [3, 0, 0, 0, 0, 1, 2],
            [3, 0, 0, 3, 2, 0, 1],
        ],
        [
            [0, 0, 4, 0, 4, 0, 0],
            [4, 0, 0, 0, 0, 0, 2],
            [0, 0, 0, 0, 4, 4, 1],
            [0, 0, 0, 0, 3, 0, 0],
            [2, 0, 3, 0, 0, 2, 0],
            [0, 4, 1, 0, 2, 0, 0],
            [1, 0, 3, 0, 0, 1, 4],
        ],
        [
            [0, 2, 1, 0, 1, 0, 1],
            [1, 0, 0, 3, 2, 2, 1],
            [2, 3, 2, 0, 0, 0, 0],
            [0, 0, 2, 0, 0, 2, 0],
            [2, 2, 0, 0, 0, 0, 4],
            [0, 0, 1, 4, 4, 2, 0],
            [2, 0, 1, 0, 0, 1, 1],
        ],
        [
            [2, 0, 1, 3, 0, 0, 0],
            [1, 2, 0, 0, 0, 3, 3],
            [1, 2, 0, 1, 0, 2, 0],
            [0, 3, 0, 2, 0, 1, 1],
            [0, 2, 2, 0, 1, 0, 2],
            [0, 0, 0, 4, 0, 3, 0],
            [0, 0, 4, 0, 1, 0, 2],
        ],
        [
            [0, 2, 1, 3, 2, 1, 1],
            [0, 0, 0, 0, 0, 0, 1],
            [3, 1, 0, 0, 2, 0, 3],
            [0, 0, 0, 1, 0, 3, 0],
            [2, 2, 4, 1, 1, 1, 0],
            [0, 2, 0, 0, 0, 4, 1],
            [1, 0, 0, 0, 4, 0, 2],
        ],
    ],
    10: [
        [
            [0, 0, 0, 4, 2, 0, 0, 3, 0, 1],
            [0, 0, 0, 0, 1, 2, 0, 0, 1, 3],
            [4, 0, 2, 2, 0, 0, 1, 2, 2, 0],
            [0, 2, 1, 2, 2, 3, 0, 1, 0, 0],
            [0, 4, 2, 0, 1, 0, 4, 0, 3, 0],
            [0, 0, 0, 1, 0, 1, 0, 0, 2, 1],
            [0, 2, 1, 2, 0, 0, 0, 0, 0, 2],
            [0, 0, 3, 0, 3, 2, 1, 0, 4, 0],
            [0, 3, 0, 1, 2, 0, 1, 0, 2, 1],
            [1, 1, 0, 3, 0, 1, 0, 0, 4, 0],
        ],
        [
            [3, 0, 0, 3, 0, 1, 0, 0, 4, 0],
            [0, 0, 0, 0, 0, 0, 2, 0, 3, 0],
            [2, 4, 2, 0, 3, 0, 4, 0, 0, 1],
            [0, 0, 1, 2, 3, 1, 1, 0, 3, 0],
            [3, 0, 3, 0, 0, 4, 0, 0, 0, 1],
            [0, 0, 0, 1, 0, 3, 0, 0, 1, 1],
            [1, 2, 0, 0, 2, 1, 3, 0, 0, 0],
            [3, 0, 0, 0, 4, 2, 0, 4, 0, 0],
            [4, 0, 0, 0, 0, 0, 0, 2, 0, 3],
            [0, 0, 2, 1, 1, 1, 0, 3, 0, 1],
        ],
        [
            [0, 2, 0, 0, 0, 0, 4, 0, 2, 0],
            [0, 2, 0, 4, 2, 2, 0, 0, 0, 3],
            [0, 0, 0, 0, 0, 4, 0, 2, 1, 0],
            [3, 3, 1, 0, 2, 1, 1, 0, 0, 2],
            [0, 0, 2, 2, 0, 0, 0, 2, 3, 0],
            [0, 2, 0, 0, 0, 4, 2, 1, 0, 1],
            [3, 0, 0, 1, 1, 4, 0, 3, 0, 1],
            [4, 0, 0, 3, 3, 0, 0, 2, 1, 1],
            [0, 0, 0, 0, 0, 0, 0, 4, 0, 0],
            [2, 0, 3, 0, 0, 0, 4, 0, 0, 0],
        ],
        [
            [0, 0, 3, 0, 2, 2, 0, 0, 4, 0],
            [2, 0, 2, 0, 1, 0, 0, 0, 4, 0],
            [0, 0, 0, 4, 0, 0, 0, 3, 0, 1],
            [0, 0, 4, 0, 0, 0, 0, 4, 0, 4],
            [0, 0, 4, 0, 0, 0, 3, 0, 0, 0],
            [1, 1, 0, 4, 4, 4, 0, 2, 0, 0],
            [0, 0, 0, 0, 0, 2, 0, 3, 0, 0],
            [2, 2, 0, 2, 0, 0, 0, 3, 0, 1],
            [0, 0, 0, 0, 0, 0, 1, 0, 2, 1],
            [4, 0, 4, 0, 4, 2, 3, 0, 0, 1],
        ],
        [
            [1, 0, 2, 2, 0, 0, 2, 2, 0, 2],
            [0, 3, 0, 1, 1, 0, 0, 4, 0, 0],
            [3, 0, 0, 1, 2, 0, 0, 4, 0, 0],
            [1, 1, 2, 0, 2, 0, 0, 2, 0, 2],
            [2, 0, 1, 0, 4, 0, 0, 0, 2, 1],
            [0, 0, 3, 0, 0, 1, 1, 0, 0, 3],
            [0, 0, 0, 2, 0, 1, 0, 4, 0, 0],
            [0, 3, 0, 3, 4, 0, 0, 0, 4, 1],
            [4, 1, 0, 0, 0, 3, 0, 0, 4, 0],
            [1, 1, 2, 0, 1, 0, 3, 0, 0, 0],
        ],
        [
            [0, 2, 3, 0, 0, 2, 0, 2, 0, 1],
            [1, 2, 0, 2, 0, 3, 0, 0, 2, 0],
            [0, 0, 3, 0, 0, 0, 0, 1, 2, 0],
            [0, 0, 0, 2, 0, 4, 0, 0, 0, 3],
            [4, 0, 2, 1, 0, 2, 3, 3, 0, 0],
            [1, 2, 0, 1, 1, 2, 0, 1, 0, 2],
            [1, 2, 0, 0, 0, 4, 0, 3, 1, 0],
            [2, 4, 0, 2, 0, 0, 0, 0, 2, 2],
            [0, 0, 0, 0, 0, 4, 2, 0, 0, 1],
            [1, 3, 0, 0, 1, 1, 4, 0, 0, 0],
        ],
    ],
};
const SHIKAKU_SIZES = [5, 7, 10];

function shikakuLoad() {
    try {
        const raw = JSON.parse(gameStorage.getItem(SHIKAKU_KEY) || 'null');
        if (!raw || !SHIKAKU_SIZES.includes(Number(raw.size)) || !Array.isArray(raw.regions)) return null;
        const size = Number(raw.size),
            list = SHIKAKU_PUZZLES[size] || [];
        const puzzleIndex = Math.max(0, Math.min(list.length - 1, Number(raw.puzzleIndex) || 0));
        const clues = list[puzzleIndex];
        if (!Array.isArray(clues) || clues.length !== size) return null;
        const regions = raw.regions.filter(
            (r) => Number.isInteger(r.r0) && Number.isInteger(r.c0) && Number.isInteger(r.r1) && Number.isInteger(r.c1),
        );
        return {
            size,
            puzzleIndex,
            clues,
            regions,
            seconds: Math.max(0, Number(raw.seconds) || 0),
            solved: !!raw.solved,
        };
    } catch {
        return null;
    }
}

function shikakuSave(game) {
    if (!game) return;
    try {
        gameStorage.setItem(
            SHIKAKU_KEY,
            JSON.stringify({
                size: game.size,
                puzzleIndex: game.puzzleIndex,
                regions: game.regions,
                seconds: game.seconds,
                solved: game.solved,
            }),
        );
    } catch {
        /* ignore */
    }
}

function shikakuNew(size, puzzleIndex = null) {
    const list = SHIKAKU_PUZZLES[size] || SHIKAKU_PUZZLES[7];
    const index =
        puzzleIndex == null
            ? Math.floor(Math.random() * list.length)
            : ((puzzleIndex % list.length) + list.length) % list.length;
    return { size, puzzleIndex: index, clues: list[index], regions: [], seconds: 0, solved: false };
}

function shikakuCells(region) {
    const cells = [];
    for (let r = region.r0; r <= region.r1; r++) for (let c = region.c0; c <= region.c1; c++) cells.push([r, c]);
    return cells;
}

function shikakuRegionKey(r) {
    return `${r.r0},${r.c0},${r.r1},${r.c1}`;
}

function shikakuClueCount(game, region) {
    let count = 0,
        clueValue = 0;
    for (const [r, c] of shikakuCells(region)) {
        const v = game.clues[r]?.[c] || 0;
        if (v) {
            count++;
            clueValue = v;
        }
    }
    return { count, clueValue };
}

function shikakuRegionValid(game, region) {
    if (region.r0 > region.r1 || region.c0 > region.c1) return false;
    const { count, clueValue } = shikakuClueCount(game, region);
    const area = (region.r1 - region.r0 + 1) * (region.c1 - region.c0 + 1);
    return count === 1 && clueValue === area;
}

function shikakuOverlaps(a, b) {
    return !(a.r1 < b.r0 || b.r1 < a.r0 || a.c1 < b.c0 || b.c1 < a.c0);
}

function shikakuAllCovered(game) {
    const covered = new Set();
    for (const region of game.regions) for (const [r, c] of shikakuCells(region)) covered.add(`${r},${c}`);
    return covered.size === game.size * game.size;
}

function renderShikaku(body) {
    state.shikaku = shikakuLoad() || shikakuNew(7);
    let game = state.shikaku;
    shikakuSave(game);

    const toolbar = el('div', { class: 'stgc-game-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const statusPill = el('span', { class: 'stgc-pill' });
    const sizeSelect = el('select', { class: 'text_pole stgc-level-select', 'aria-label': '数方尺寸' });
    [
        [5, '5×5'],
        [7, '7×7'],
        [10, '10×10'],
    ].forEach(([value, label]) => sizeSelect.append(el('option', { value, text: label })));
    sizeSelect.value = String(game.size);
    const newBtn = el('button', { class: 'stgc-btn', type: 'button' });
    newBtn.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>新题</span>';
    const undoBtn = el('button', { class: 'stgc-btn', type: 'button' });
    undoBtn.innerHTML = '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span>撤销</span>';
    const clearBtn = el('button', { class: 'stgc-btn', type: 'button' });
    clearBtn.innerHTML = '<i class="fa-solid fa-eraser" aria-hidden="true"></i><span>清空</span>';
    info.append(statusPill);
    toolbar.append(info, sizeSelect, undoBtn, clearBtn, newBtn);

    const board = el('div', { class: 'shikaku-board', role: 'grid', 'aria-label': '数方棋盘' });
    const result = el('div', { class: 'star-pop-result' });
    const hint = el('div', {
        class: 'stgc-game-hint',
        text: '按住一个格子拖到对角格，划出矩形。每个区域必须恰好包含一个数字，数字就是该区域的面积。已经画好的区域再次点击即可取消。',
    });
    body.append(toolbar, board, result, hint);

    let drag = null;
    let preview = null;
    let timer = null;

    function cellFromPoint(event) {
        const rect = board.getBoundingClientRect();
        const x = Math.min(
            game.size - 1,
            Math.max(0, Math.floor((event.clientX - rect.left) / (rect.width / game.size))),
        );
        const y = Math.min(
            game.size - 1,
            Math.max(0, Math.floor((event.clientY - rect.top) / (rect.height / game.size))),
        );
        return { r: y, c: x };
    }

    function coveredCell(r, c) {
        return game.regions.find((region) => r >= region.r0 && r <= region.r1 && c >= region.c0 && c <= region.c1);
    }

    function draw() {
        board.innerHTML = '';
        board.style.setProperty('--shikaku-size', String(game.size));
        const covered = new Set();
        game.regions.forEach((region, index) => shikakuCells(region).forEach(([r, c]) => covered.add(`${r},${c}`)));
        statusPill.textContent = `区域 ${game.regions.length} · ${Math.floor(game.seconds / 60)
            .toString()
            .padStart(2, '0')}:${(game.seconds % 60).toString().padStart(2, '0')}`;
        undoBtn.disabled = game.regions.length === 0;
        clearBtn.disabled = game.regions.length === 0;
        result.textContent = game.solved
            ? '🎉 数方完成！'
            : preview
              ? shikakuRegionValid(game, preview)
                  ? '这个区域合法'
                  : '需要恰好一个数字，且数字等于面积'
              : '';

        for (let r = 0; r < game.size; r++)
            for (let c = 0; c < game.size; c++) {
                const cell = el('div', { class: 'shikaku-cell', role: 'gridcell' });
                const region = coveredCell(r, c);
                if (region) cell.classList.add('filled');
                if (game.clues[r][c]) {
                    const clue = el('span', {
                        class: 'shikaku-clue',
                        html: numeral(game.clues[r][c]),
                        'aria-label': String(game.clues[r][c]),
                    });
                    cell.append(clue);
                    if (region && shikakuRegionValid(game, region)) cell.classList.add('valid-region');
                }
                if (preview && r >= preview.r0 && r <= preview.r1 && c >= preview.c0 && c <= preview.c1)
                    cell.classList.add(shikakuRegionValid(game, preview) ? 'preview-valid' : 'preview-invalid');
                board.append(cell);
            }
        drawRegionBorders();
    }

    function drawRegionBorders() {
        board.querySelectorAll('.shikaku-region-border').forEach((n) => n.remove());
        game.regions.forEach((region) => {
            const marker = el('div', { class: 'shikaku-region-border' });
            marker.style.left = `${region.c0 * (100 / game.size)}%`;
            marker.style.top = `${region.r0 * (100 / game.size)}%`;
            marker.style.width = `${(region.c1 - region.c0 + 1) * (100 / game.size)}%`;
            marker.style.height = `${(region.r1 - region.r0 + 1) * (100 / game.size)}%`;
            board.append(marker);
        });
    }

    function finishCandidate(candidate) {
        preview = null;
        if (!shikakuRegionValid(game, candidate)) {
            draw();
            return;
        }
        if (game.regions.some((region) => shikakuOverlaps(region, candidate))) {
            result.textContent = '这里已经有区域了';
            draw();
            return;
        }
        game.regions.push(candidate);
        if (shikakuAllCovered(game) && game.regions.every((region) => shikakuRegionValid(game, region))) {
            game.solved = true;
            recordGameWin('shikaku');
        }
        shikakuSave(game);
        draw();
    }

    const onPointerDown = (event) => {
        if (game.solved) return;
        const start = cellFromPoint(event);
        const existingRegion = coveredCell(start.r, start.c);

        // 已经存在的区域再次点击 = 取消该区域，不需要专门点撤销。
        if (existingRegion) {
            const regionIndex = game.regions.indexOf(existingRegion);
            if (regionIndex >= 0) {
                game.regions.splice(regionIndex, 1);
                game.solved = false;
                shikakuSave(game);
                draw();
            }
            event.preventDefault();
            return;
        }
        drag = start;
        preview = { r0: start.r, c0: start.c, r1: start.r, c1: start.c };
        board.setPointerCapture?.(event.pointerId);
        event.preventDefault();
        draw();
    };
    const onPointerMove = (event) => {
        if (!drag) return;
        const end = cellFromPoint(event);
        preview = {
            r0: Math.min(drag.r, end.r),
            c0: Math.min(drag.c, end.c),
            r1: Math.max(drag.r, end.r),
            c1: Math.max(drag.c, end.c),
        };
        draw();
        event.preventDefault();
    };
    const onPointerUp = (event) => {
        if (!drag) return;
        const end = cellFromPoint(event);
        const candidate = {
            r0: Math.min(drag.r, end.r),
            c0: Math.min(drag.c, end.c),
            r1: Math.max(drag.r, end.r),
            c1: Math.max(drag.c, end.c),
        };
        drag = null;
        finishCandidate(candidate);
        event.preventDefault();
    };
    board.addEventListener('pointerdown', onPointerDown);
    board.addEventListener('pointermove', onPointerMove);
    board.addEventListener('pointerup', onPointerUp);
    board.addEventListener('pointercancel', () => {
        drag = null;
        preview = null;
        draw();
    });

    undoBtn.addEventListener('click', () => {
        if (game.regions.length) {
            game.regions.pop();
            game.solved = false;
            shikakuSave(game);
            draw();
        }
    });
    clearBtn.addEventListener('click', () => {
        game.regions = [];
        game.solved = false;
        shikakuSave(game);
        draw();
    });
    newBtn.addEventListener('click', () => {
        state.shikaku = shikakuNew(game.size);
        shikakuSave(state.shikaku);
        game = state.shikaku;
        draw();
    });
    sizeSelect.addEventListener('change', () => {
        state.shikaku = shikakuNew(Number(sizeSelect.value));
        shikakuSave(state.shikaku);
        game = state.shikaku;
        draw();
    });

    timer = window.setInterval(() => {
        if (state.currentGame !== 'shikaku' || state.shikaku !== game || game.solved) return;
        game.seconds++;
        shikakuSave(game);
        statusPill.textContent = `区域 ${game.regions.length} · ${Math.floor(game.seconds / 60)
            .toString()
            .padStart(2, '0')}:${(game.seconds % 60).toString().padStart(2, '0')}`;
    }, 1000);

    state.cleanup = () => {
        window.clearInterval(timer);
        board.removeEventListener('pointerdown', onPointerDown);
        board.removeEventListener('pointermove', onPointerMove);
        board.removeEventListener('pointerup', onPointerUp);
        shikakuSave(game);
    };
    draw();
}
