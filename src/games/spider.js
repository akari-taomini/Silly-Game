/* ==================== Spider Solitaire ==================== */

const SPIDER_LEVELS = {
    one: { label: '1 花色', suits: ['♠'], suitCount: 1 },
    two: { label: '2 花色', suits: ['♠', '♥'], suitCount: 2 },
    four: { label: '4 花色', suits: ['♠', '♥', '♣', '♦'], suitCount: 4 },
};

function spiderShuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function spiderBuildDeck(levelKey = 'one') {
    const level = SPIDER_LEVELS[levelKey] || SPIDER_LEVELS.one;
    const copies = 8 / level.suitCount;
    const deck = [];
    let id = 0;
    for (const suit of level.suits) {
        for (let copy = 0; copy < copies; copy++) {
            for (let rank = 1; rank <= 13; rank++) {
                deck.push({ id: id++, suit, rank, faceUp: false });
            }
        }
    }
    return spiderShuffle(deck);
}

function newSpiderGame(levelKey = 'one') {
    if (!Object.prototype.hasOwnProperty.call(SPIDER_LEVELS, levelKey)) levelKey = 'one';
    const level = SPIDER_LEVELS[levelKey] || SPIDER_LEVELS.one;
    const deck = spiderBuildDeck(levelKey);
    const tableau = Array.from({ length: 10 }, () => []);

    // 104 张牌：前 4 列各 6 张，其余 6 列各 5 张，共 54 张入台面；剩余 50 张入发牌堆。
    for (let col = 0; col < 10; col++) {
        const count = col < 4 ? 6 : 5;
        for (let i = 0; i < count; i++) {
            const card = deck.pop();
            card.faceUp = i === count - 1;
            tableau[col].push(card);
        }
    }

    return {
        level: levelKey,
        tableau,
        stock: deck,
        completed: 0,
        moves: 0,
        score: 500,
        mistakes: 0,
        selected: null,
        hint: null,
        startedAt: Date.now(),
        time: 0,
        won: false,
        history: [],
        message: '',
    };
}

function spiderSnapshot(game) {
    return JSON.stringify({
        tableau: game.tableau,
        stock: game.stock,
        completed: game.completed,
        moves: game.moves,
        score: game.score,
        mistakes: game.mistakes,
        time: game.time,
        won: game.won,
    });
}

// A completed run removes exactly one of every rank in one suit.
// Check identities and suit/rank balance as well as the total: 104 alone
// cannot detect a missing card replaced by a duplicate.
function spiderAudit(game) {
    const level = SPIDER_LEVELS[game?.level];
    const result = { ok: false, tableau: 0, stock: 0, finished: 0, total: 0 };
    if (
        !level ||
        !Array.isArray(game.tableau) ||
        game.tableau.length !== 10 ||
        !game.tableau.every(Array.isArray) ||
        !Array.isArray(game.stock) ||
        !Number.isInteger(game.completed) ||
        game.completed < 0 ||
        game.completed > 8
    )
        return result;
    result.tableau = game.tableau.reduce((sum, pile) => sum + pile.length, 0);
    result.stock = game.stock.length;
    result.finished = game.completed * 13;
    result.total = result.tableau + result.stock + result.finished;
    if (result.total !== 104 || result.stock % 10 !== 0 || result.stock > 50) return result;
    const copies = 8 / level.suitCount;
    const counts = level.suits.map(() => Array(13).fill(0));
    const ids = new Set();
    for (const card of [...game.stock, ...game.tableau.flat()]) {
        if (
            !card ||
            !Number.isInteger(card.id) ||
            card.id < 0 ||
            card.id >= 104 ||
            ids.has(card.id) ||
            !Number.isInteger(card.rank) ||
            card.rank < 1 ||
            card.rank > 13 ||
            typeof card.faceUp !== 'boolean'
        )
            return result;
        const suitIndex = Math.floor(card.id / (copies * 13));
        if (card.suit !== level.suits[suitIndex] || card.rank !== (card.id % 13) + 1) return result;
        ids.add(card.id);
        counts[suitIndex][card.rank - 1]++;
    }
    result.ok = counts.every((ranks) => ranks[0] <= copies && ranks.every((count) => count === ranks[0]));
    return result;
}

function spiderRequireIntegrity(game) {
    if (spiderAudit(game).ok) return true;
    game.selected = null;
    game.hint = null;
    game.message = '检测到牌数或牌面异常，已暂停移牌和发牌。请尝试撤销；无法恢复时再重新开始。';
    return false;
}

function spiderSaveHistory(game) {
    game.history.push(spiderSnapshot(game));
    if (game.history.length > 60) game.history.shift();
    game.selected = null;
    game.hint = null;
}

function spiderUndo() {
    const game = state.spider;
    if (!game || !game.history.length) return false;
    let restored;
    try {
        restored = JSON.parse(game.history[game.history.length - 1]);
    } catch {
        /* keep the current board */
    }
    if (!restored || !spiderAudit({ ...game, ...restored }).ok) {
        game.message = '这一步的撤销记录也有异常，未改动当前牌局。';
        return false;
    }
    game.history.pop();
    Object.assign(game, restored, { selected: null, hint: null, message: '' });
    game.startedAt = Date.now() - game.time * 1000;
    return true;
}

function spiderFindCard(game, column, index) {
    return game.tableau[column]?.[index] || null;
}

function spiderCanMoveSequence(game, column, index) {
    if (!Number.isInteger(column) || !Number.isInteger(index)) return false;
    const pile = game.tableau[column];
    if (!pile || index < 0 || index >= pile.length) return false;
    const first = pile[index];
    if (!first.faceUp) return false;
    for (let i = index; i < pile.length - 1; i++) {
        const a = pile[i];
        const b = pile[i + 1];
        if (!b.faceUp || b.suit !== a.suit || b.rank !== a.rank - 1) return false;
    }
    return true;
}

function spiderGetMoveLength(game, column, index) {
    if (!spiderCanMoveSequence(game, column, index)) return 0;
    return game.tableau[column].length - index;
}

function spiderCanPlace(game, fromColumn, index, toColumn) {
    if (!Number.isInteger(toColumn)) return false;
    if (fromColumn === toColumn) return false;
    const source = game.tableau[fromColumn];
    const target = game.tableau[toColumn];
    if (!source || !target || index < 0 || index >= source.length) return false;
    if (!spiderCanMoveSequence(game, fromColumn, index)) return false;
    if (target.length === 0) return true;
    const moving = source[index];
    const top = target[target.length - 1];
    return top.faceUp && top.rank === moving.rank + 1;
}

function spiderRevealTop(game, column) {
    const pile = game.tableau[column];
    const top = pile[pile.length - 1];
    if (top && !top.faceUp) top.faceUp = true;
}

function spiderCheckCompleted(game, column) {
    const pile = game.tableau[column];
    if (pile.length < 13) return false;
    const start = pile.length - 13;
    const sequence = pile.slice(start);
    if (!sequence.every((card) => card.faceUp)) return false;
    const suit = sequence[0].suit;
    for (let i = 0; i < 13; i++) {
        if (sequence[i].suit !== suit || sequence[i].rank !== 13 - i) return false;
    }
    pile.splice(start, 13);
    game.completed++;
    game.score += 100;
    spiderRevealTop(game, column);
    return true;
}

function spiderMove(fromColumn, index, toColumn) {
    const game = state.spider;
    if (!game || game.won) return false;
    if (!spiderRequireIntegrity(game)) return false;
    if (!spiderCanPlace(game, fromColumn, index, toColumn)) return false;

    spiderSaveHistory(game);
    const source = game.tableau[fromColumn];
    const moved = source.splice(index);
    game.tableau[toColumn].push(...moved);
    spiderRevealTop(game, fromColumn);
    game.moves++;
    game.score = Math.max(0, game.score - 1);
    // Moving a run can expose another complete run in either column.
    while (spiderCheckCompleted(game, fromColumn)) {
        /* collect all exposed runs */
    }
    while (spiderCheckCompleted(game, toColumn)) {
        /* collect all exposed runs */
    }
    game.message = '';
    game.won = game.completed >= 8;
    if (game.won) recordGameWin('spider');
    if (game.won) game.time = Math.floor((Date.now() - game.startedAt) / 1000);
    return true;
}

function spiderDealStock() {
    const game = state.spider;
    if (!game || game.won) return false;
    if (!spiderRequireIntegrity(game)) return false;
    if (!game.stock.length) {
        game.message = '发牌堆已经没有牌了。';
        return false;
    }
    if (game.tableau.some((pile) => pile.length === 0)) {
        game.message = '存在空列，必须先把空列填上才能发牌。';
        return false;
    }

    spiderSaveHistory(game);
    for (let col = 0; col < 10; col++) {
        const card = game.stock.pop();
        if (!card) break;
        card.faceUp = true;
        game.tableau[col].push(card);
    }
    game.moves++;
    game.score = Math.max(0, game.score - 10);
    game.message = '';
    for (let col = 0; col < 10; col++) {
        while (spiderCheckCompleted(game, col)) {
            /* collect all exposed runs */
        }
    }
    game.won = game.completed >= 8;
    if (game.won) recordGameWin('spider');
    if (game.won) game.time = Math.floor((Date.now() - game.startedAt) / 1000);
    return true;
}

function spiderClickCard(column, index) {
    const game = state.spider;
    if (!game || game.won) return;
    if (!spiderRequireIntegrity(game)) return;
    game.message = '';
    const card = spiderFindCard(game, column, index);
    if (!card?.faceUp) return;

    if (!game.selected) {
        if (!spiderCanMoveSequence(game, column, index)) {
            game.message = '这组牌必须同花色连续排列，才能整组移动。';
            return;
        }
        game.selected = { column, index };
        return;
    }

    if (game.selected.column === column && game.selected.index === index) {
        game.selected = null;
        return;
    }

    const selected = game.selected;
    if (spiderMove(selected.column, selected.index, column)) {
        game.selected = null;
    } else if (spiderCanMoveSequence(game, column, index)) {
        game.selected = { column, index };
    } else {
        game.message = '这里放不了这组牌。';
    }
}

function spiderFindHint(game) {
    if (!spiderRequireIntegrity(game)) return null;
    for (let from = 0; from < 10; from++) {
        const pile = game.tableau[from];
        for (let i = 0; i < pile.length; i++) {
            if (!spiderCanMoveSequence(game, from, i)) continue;
            for (let to = 0; to < 10; to++) {
                if (spiderCanPlace(game, from, i, to)) {
                    return { from, index: i, to };
                }
            }
        }
    }
    if (game.stock.length >= 10 && game.tableau.every((pile) => pile.length)) return { stock: true };
    return null;
}

const SPIDER_STORAGE_KEY = 'silly-game:spider:v1';

function saveSpider() {
    const g = state.spider;
    if (!g || !spiderAudit(g).ok) return;
    if (!g.won) g.time = Math.max(0, Math.floor((Date.now() - g.startedAt) / 1000));
    try {
        gameStorage.setItem(SPIDER_STORAGE_KEY, JSON.stringify({ ...g, selected: null, hint: null }));
    } catch {
        /* ignore */
    }
}

function loadSpider() {
    try {
        const g = JSON.parse(gameStorage.getItem(SPIDER_STORAGE_KEY) || 'null');
        if (!spiderAudit(g).ok) return null;
        g.time = Math.max(0, Number(g.time) || 0);
        g.startedAt = Date.now() - g.time * 1000;
        g.history = Array.isArray(g.history) ? g.history : [];
        g.selected = null;
        g.hint = null;
        return g;
    } catch {
        return null;
    }
}

function renderSpider(body) {
    state.spider = loadSpider() || newSpiderGame('one');
    state.spider.startedAt = Date.now() - (Number(state.spider.time) || 0) * 1000;
    const difficultyBar = el('div', { class: 'stgc-difficulty-bar spider-level-bar' });
    const difficultyLabel = el('span', { class: 'stgc-difficulty-label', text: '模式' });
    const levelSelect = el('select', { class: 'stgc-btn stgc-select', 'aria-label': '蜘蛛纸牌模式' });
    Object.entries(SPIDER_LEVELS).forEach(([key, value]) => {
        const option = el('option', { value: key, text: value.label });
        levelSelect.append(option);
    });
    levelSelect.value = state.spider.level;
    levelSelect.addEventListener('change', () => {
        state.spider = newSpiderGame(levelSelect.value);
        draw();
    });
    difficultyBar.append(difficultyLabel, levelSelect);

    const toolbar = el('div', { class: 'stgc-game-toolbar spider-toolbar' });
    const info = el('div', { class: 'stgc-game-info' });
    const scorePill = el('span', { class: 'stgc-pill' });
    const timePill = el('span', { class: 'stgc-pill' });
    const completePill = el('span', { class: 'stgc-pill' });
    info.append(scorePill, timePill, completePill);

    const undo = el('button', { class: 'stgc-btn', type: 'button' });
    undo.innerHTML = '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span>撤销</span>';
    undo.addEventListener('click', () => {
        spiderUndo();
        draw();
    });

    const hint = el('button', { class: 'stgc-btn', type: 'button' });
    hint.innerHTML = '<i class="fa-solid fa-lightbulb" aria-hidden="true"></i><span>提示</span>';
    hint.addEventListener('click', () => {
        if (!spiderRequireIntegrity(state.spider)) {
            draw();
            return;
        }
        const suggestion = spiderFindHint(state.spider);
        state.spider.hint = suggestion;
        state.spider.message = suggestion
            ? suggestion.stock
                ? '提示：可以从发牌堆发一轮。'
                : '提示：看发光的牌堆和目标列。'
            : '暂时没有可执行的移动。';
        draw();
    });

    const restart = el('button', { class: 'stgc-btn', type: 'button' });
    restart.innerHTML = '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>重新开始</span>';
    restart.addEventListener('click', () => {
        state.spider = newSpiderGame(levelSelect.value);
        draw();
    });
    toolbar.append(info, undo, hint, restart);

    const area = el('div', { class: 'spider-area' });
    const tableau = el('div', { class: 'spider-tableau', 'aria-label': '蜘蛛纸牌台面' });
    const bottom = el('div', { class: 'spider-bottom' });
    const stockButton = el('button', { class: 'stgc-btn spider-stock', type: 'button' });
    stockButton.setAttribute('aria-label', '发牌');
    const status = el('div', { class: 'spider-status' });
    bottom.append(stockButton, status);
    const inventory = el('div', { class: 'spider-inventory', 'aria-live': 'polite' });
    const zoom = el('button', { class: 'stgc-btn', type: 'button', text: '放大牌面' });
    zoom.setAttribute('aria-pressed', 'false');
    let enlarged = false;
    zoom.addEventListener('click', () => {
        enlarged = !enlarged;
        area.classList.toggle('spider-enlarged', enlarged);
        zoom.textContent = enlarged ? '显示全部十列' : '放大牌面';
        zoom.setAttribute('aria-pressed', String(enlarged));
        area.scrollLeft = 0;
        drawInfo();
    });
    bottom.append(zoom);
    const help = el('div', {
        class: 'stgc-game-hint spider-help',
        text: '点击一张牌选中，再点击目标列移动；只有同花色连续的牌可以整组移动。电脑和手机都一样。',
    });

    area.append(tableau);
    body.append(difficultyBar, toolbar, bottom, inventory, area, help);

    stockButton.addEventListener('click', () => {
        spiderDealStock();
        draw();
    });

    let timer = null;
    timer = window.setInterval(() => {
        if (state.currentGame !== 'spider' || !state.spider) return;
        if (!state.spider.won) {
            state.spider.time = Math.floor((Date.now() - state.spider.startedAt) / 1000);
            drawInfo();
        }
    }, 1000);

    state.cleanup = () => {
        saveSpider();
        window.clearInterval(timer);
    };

    function drawInfo() {
        const current = state.spider;
        const audit = spiderAudit(current);
        const time = formatTime(current.time);
        scorePill.textContent = `分数 ${current.score}`;
        timePill.textContent = `时间 ${time}`;
        completePill.textContent = current.won ? `完成 8 / 8 · 通关` : `完成 ${current.completed} / 8`;
        undo.disabled = current.history.length === 0;
        stockButton.disabled =
            !audit.ok || current.stock.length === 0 || current.won || current.tableau.some((pile) => pile.length === 0);
        hint.disabled = !audit.ok || current.won;
        inventory.textContent = `台面 ${audit.tableau} + 待发 ${audit.stock} + 已完成 ${audit.finished} = ${audit.total} / 104 张${audit.ok ? '' : ' · 牌局异常，请尝试撤销'}`;
        inventory.classList.toggle('spider-integrity-error', !audit.ok);
        help.textContent = enlarged
            ? '已放大牌面：左右滑动查看全部 10 列，也可以点“显示全部十列”。点击牌选中，再点目标列移动。'
            : '当前完整显示 10 列。点击牌选中，再点目标列移动；只有同花色连续的牌可以整组移动。牌面太小可点“放大牌面”。';
        stockButton.innerHTML = current.stock.length
            ? `<i class="fa-solid fa-layer-group" aria-hidden="true"></i><span>发牌 ${Math.floor(current.stock.length / 10)} 轮</span>`
            : '<i class="fa-solid fa-check" aria-hidden="true"></i><span>发牌堆空了</span>';

        stockButton.title = !current.stock.length
            ? '发牌堆已用完，请继续整理台面，或撤销/重开'
            : current.tableau.some((pile) => !pile.length)
              ? '先填满空列才能发牌'
              : '给每列发一张牌';
        status.textContent = !audit.ok
            ? current.message || '检测到牌局异常，请尝试撤销；无法恢复时再重新开始。'
            : current.won
              ? `🎉 通关！${formatTime(current.time)} · ${current.moves} 次操作`
              : current.message ||
                (!current.stock.length
                    ? '发牌堆已用完。继续移动台面上的牌；无合法移动时可撤销或重新开始。'
                    : current.tableau.some((pile) => !pile.length)
                      ? '先填满空列才能发牌'
                      : `剩余发牌 ${Math.floor(current.stock.length / 10)} 轮`);
    }

    function draw() {
        const current = state.spider;
        saveSpider();
        tableau.innerHTML = '';
        drawInfo();

        for (let col = 0; col < 10; col++) {
            const pileWrap = el('div', { class: 'spider-column' });
            const pile = current.tableau[col];
            pileWrap.append(el('span', { class: 'spider-column-label', text: String(col + 1), 'aria-hidden': 'true' }));
            pileWrap.setAttribute('aria-label', `第 ${col + 1} 列，${pile.length} 张牌`);
            pileWrap.style.setProperty('--spider-stack-steps', String(Math.max(0, pile.length - 1)));
            if (!pile.length) {
                const empty = el('button', { class: 'spider-empty', type: 'button', text: '空' });
                empty.setAttribute('aria-label', `第 ${col + 1} 列为空`);
                empty.addEventListener('click', () => {
                    if (current.selected) {
                        spiderMove(current.selected.column, current.selected.index, col);
                        draw();
                    }
                });
                pileWrap.append(empty);
            } else {
                pile.forEach((card, index) => {
                    const isSelected = current.selected?.column === col && current.selected.index === index;
                    const isHintFrom =
                        current.hint &&
                        !current.hint.stock &&
                        current.hint.from === col &&
                        current.hint.index === index;
                    const isHintTo = current.hint && !current.hint.stock && current.hint.to === col;
                    const button = el('button', {
                        class: `spider-card ${card.faceUp ? 'face-up' : 'face-down'}${isSelected ? ' selected' : ''}${isHintFrom ? ' hint-from' : ''}`,
                        type: 'button',
                        'aria-label': card.faceUp ? `${card.suit}${card.rank}` : '背面朝上',
                    });
                    button.style.setProperty('--card-offset', `calc(${index} * var(--spider-card-step))`);
                    button.style.zIndex = String(index + 1);
                    if (card.faceUp) {
                        button.innerHTML = `<span class="spider-rank">${card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank}</span><span class="spider-suit">${pipArt(card.suit)}</span>`;
                        button.dataset.suit = card.suit;
                    } else button.innerHTML = deckBack();
                    button.addEventListener('click', () => {
                        current.hint = null;
                        spiderClickCard(col, index);
                        draw();
                    });
                    if (isHintTo && pile.length && index === pile.length - 1) button.classList.add('hint-to');
                    pileWrap.append(button);
                });
            }
            tableau.append(pileWrap);
        }
    }

    draw();
}
