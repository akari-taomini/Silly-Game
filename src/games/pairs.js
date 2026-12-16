const PAIRS_KEY = 'silly-game:pairs:v1';
const PAIRS_FRUITS = ['strawberry', 'pear', 'apple', 'blueberry', 'grape', 'cherry', 'peach', 'lemon', 'watermelon', 'apricot'];
function newPairs() {
    const shuffle = (items) => {
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
    };
    const fruits = shuffle([...PAIRS_FRUITS]).slice(0, 8);
    return { deck: shuffle([...fruits, ...fruits]), found: [], first: null, moves: 0 };
}
function loadPairs() {
    const g = readRecord(PAIRS_KEY);
    if (!Array.isArray(g?.deck) || g.deck.length !== 16 ||
        !g.deck.every((id) => PAIRS_FRUITS.includes(id) && g.deck.filter((f) => f === id).length === 2) ||
        !Array.isArray(g.found) || !g.found.every((id) => g.deck.includes(id)) ||
        new Set(g.found).size !== g.found.length || !Number.isSafeInteger(g.moves) || g.moves < g.found.length ||
        (g.first !== null && (!Number.isInteger(g.first) || !g.deck[g.first] || g.found.includes(g.deck[g.first]))))
        return newPairs();
    return g;
}
function savePairs(g) {
    gameStorage.setItem(PAIRS_KEY, JSON.stringify(g));
}
function renderPairs(body) {
    let g = state.pairs = loadPairs();
    let timer = null;
    const board = el('div', { class: 'sg-pairs' });
    const stats = el('div', { class: 'sg-orchard-stats', role: 'status' });
    const reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新洗牌' });
    const actions = el('div', { class: 'sg-orchard-actions' }, [reset]);
    const back = sprite(
        brush('M32 46V29', 'none', '#fff7d8', 4) +
        brush('M32 33Q9 35 10 15Q32 13 32 33M32 34Q33 12 54 13Q54 34 32 34', '#c6f7c8') +
        brush('M15 50Q32 40 49 50', 'none', '#fff7d8', 4), 'sg-sprout');
    const cards = g.deck.map((_, i) => {
        const card = el('button', { type: 'button', class: 'sg-pair' });
        card.addEventListener('click', () => flip(i));
        board.append(card);
        return card;
    });
    body.append(stats, board, actions, el('div', {
        class: 'stgc-game-hint', text: '每次翻两张，相同的水果会留下。配齐 8 对，农场解锁柠檬。',
    }));
    function draw(miss = []) {
        const won = g.found.length === 8;
        stats.textContent = (won ? '全部配齐！' : '已配对 ' + g.found.length + ' / 8') + '　翻了 ' + g.moves + ' 轮';
        reset.textContent = won ? '再来一局' : '重新洗牌';
        cards.forEach((card, i) => {
            const id = g.deck[i], found = g.found.includes(id);
            const face = found || g.first === i || miss.includes(i);
            card.classList.toggle('is-face', face);
            card.classList.toggle('is-found', found);
            card.disabled = found;
            card.setAttribute('aria-label', '第 ' + (i + 1) + ' 张，' +
                (face ? FARM_CROPS[id].name : '未翻开') + (found ? '，已配对' : ''));
            card.innerHTML = face ? seedArt(id) : back;
        });
        savePairs(g);
    }
    function flip(i) {
        if (timer !== null || g.first === i || g.found.includes(g.deck[i])) return;
        if (g.first === null) {
            g.first = i;
            draw();
            return;
        }
        const first = g.first;
        g.first = null;
        g.moves++;
        if (g.deck[first] === g.deck[i]) {
            g.found.push(g.deck[i]);
            if (g.found.length === 8) recordGameWin('pairs');
            draw();
        } else {
            // The brief mismatch preview is transient, even if the game closes.
            draw([first, i]);
            timer = setTimeout(() => {
                timer = null;
                draw();
            }, 780);
        }
    }
    reset.addEventListener('click', () => {
        if (g.found.length < 8 && (g.moves || g.first !== null) && !window.confirm('重新洗牌并清空本局进度？')) return;
        clearTimeout(timer);
        timer = null;
        g = state.pairs = newPairs();
        draw();
    });
    state.cleanup = () => clearTimeout(timer);
    draw();
}
