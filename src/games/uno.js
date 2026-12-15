/* ==================== UNO ==================== */
const UNO_KEY = 'silly-game:uno:v1';
const UNO_COLORS = ['red', 'yellow', 'green', 'blue'];
const UNO_COLOR_NAMES = { red: '红', yellow: '黄', green: '绿', blue: '蓝' };
const UNO_CARD_WEIGHT = { number: 0, reverse: 2, skip: 3, draw2: 4, wild: 5, wild4: 6 };

function unoMakeDeck() {
    const deck = [];
    for (const color of UNO_COLORS) {
        deck.push({ color, type: 'number', value: 0 });
        for (let n = 1; n <= 9; n++) {
            deck.push({ color, type: 'number', value: n }, { color, type: 'number', value: n });
        }
        for (let i = 0; i < 2; i++)
            deck.push(
                { color, type: 'skip', value: '跳过' },
                { color, type: 'reverse', value: '反转' },
                { color, type: 'draw2', value: '+2' },
            );
    }
    for (let i = 0; i < 4; i++)
        deck.push({ color: 'wild', type: 'wild', value: '变色' }, { color: 'wild', type: 'wild4', value: '+4' });
    return deck;
}
function unoShuffle(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}
function unoRecycleDiscard(g) {
    if (g.deck.length || g.discard.length <= 1) return;
    const top = g.discard[g.discard.length - 1];
    g.deck = unoShuffle(g.discard.slice(0, -1));
    g.discard = [top];
}
function unoNew() {
    const deck = unoShuffle(unoMakeDeck()),
        hands = Array.from({ length: 4 }, () => []);
    for (let i = 0; i < 7; i++) for (let p = 0; p < 4; p++) hands[p].push(deck.pop());
    while (deck.length && deck.at(-1).type !== 'number') deck.unshift(deck.pop());
    const first = deck.pop();
    return {
        hands,
        deck,
        discard: [first],
        currentColor: first.color,
        current: 0,
        direction: 1,
        needsUno: false,
        over: false,
        winner: null,
        message: '你的回合',
        lastPlayedBy: 3,
        drawnThisTurn: false,
        drawnCardIndex: -1,
        companion: { enabled: false, settings: getCharacterCompanionSettings() },
        companionThinking: false,
    };
}
function unoSave(g = state.uno) {
    try {
        if (g) gameStorage.setItem(UNO_KEY, JSON.stringify(g));
    } catch {}
}
function unoLoad() {
    try {
        const g = JSON.parse(gameStorage.getItem(UNO_KEY) || 'null');
        if (!g || !Array.isArray(g.hands) || g.hands.length !== 4 || !Array.isArray(g.discard) || !g.discard.length)
            return null;
        g.current = Math.max(0, Math.min(3, Number(g.current) || 0));
        g.direction = g.direction === -1 ? -1 : 1;
        g.currentColor = UNO_COLORS.includes(g.currentColor) ? g.currentColor : 'red';
        g.deck = Array.isArray(g.deck) ? g.deck : [];
        g.companionThinking = false;
        g.needsUno = !!g.needsUno;
        g.over = !!g.over;
        g.winner = Number.isInteger(g.winner) ? g.winner : null;
        g.drawnThisTurn = !!g.drawnThisTurn;
        g.drawnCardIndex = Number.isInteger(g.drawnCardIndex) ? g.drawnCardIndex : -1;
        g.companion =
            g.companion && typeof g.companion === 'object'
                ? g.companion
                : { enabled: false, settings: getCharacterCompanionSettings() };
        g.companion.enabled = !!g.companion.enabled;
        g.companion.settings = { ...getCharacterCompanionSettings(), ...(g.companion.settings || {}) };
        g.companionSpeech = g.companionSpeech && typeof g.companionSpeech === 'object' ? g.companionSpeech : null;
        g.companionThinking = false;
        unoSyncCurrentColor(g);
        return g;
    } catch {
        return null;
    }
}
function unoSyncCurrentColor(g) {
    const top = g?.discard?.at(-1);
    if (!top) return;
    // 普通彩色牌决定当前颜色；万能牌则保留玩家选择的颜色。
    if (UNO_COLORS.includes(top.color)) g.currentColor = top.color;
}
function unoPlayable(card, g, pIndex = g.current) {
    const top = g?.discard?.at(-1);
    if (!card || !top) return false;
    unoSyncCurrentColor(g);
    // 标准 UNO 合法条件：同颜色、同数字、同功能，或万能牌。
    if (card.type === 'wild') return true;
    if (card.type === 'wild4') {
        // +4 只能在手里没有任何当前颜色的普通牌时使用。
        const hand = g.hands[pIndex] || [];
        const hasCurrentColor = hand.some((c) => c && UNO_COLORS.includes(c.color) && c.color === g.currentColor);
        return !hasCurrentColor;
    }
    // 彩色牌首先必须同当前颜色。
    if (UNO_COLORS.includes(card.color) && card.color === g.currentColor) return true;
    // 跨颜色时，数字只能匹配数字；功能牌只能匹配同功能。
    if (card.type === 'number' && top.type === 'number') return String(card.value) === String(top.value);
    if (card.type !== 'number' && top.type === card.type) return true;
    return false;
}

function unoLegalActions(g, pIndex = g.current, drawnOnlyIndex = -1) {
    const hand = g.hands[pIndex] || [];
    const actions = [];
    hand.forEach((card, index) => {
        if (drawnOnlyIndex >= 0 && index !== drawnOnlyIndex) return;
        if (unoPlayable(card, g, pIndex)) actions.push({ action: 'play', cardIndex: index, card });
    });
    actions.push({ action: 'draw', cardIndex: -1 });
    if (drawnOnlyIndex >= 0) actions.push({ action: 'pass', cardIndex: -1 });
    return actions;
}

function unoNextIndex(g, steps = 1) {
    return (g.current + g.direction * steps + 8) % 4;
}
function unoAddDraw(g, p, count) {
    for (let i = 0; i < count; i++) {
        if (!g.deck.length) unoRecycleDiscard(g);
        if (g.deck.length) g.hands[p].push(g.deck.pop());
    }
}
function unoBestWildColor(hand) {
    const count = Object.fromEntries(UNO_COLORS.map((c) => [c, 0]));
    for (const card of hand) if (UNO_COLORS.includes(card.color)) count[card.color]++;
    return UNO_COLORS.reduce((best, c) => (count[c] > count[best] ? c : best), 'red');
}
function unoApplyPlay(g, p, index, chosenColor = null) {
    if (g.over || p !== g.current || !Number.isInteger(index) || index < 0) return false;
    if (p === 0 && (g.needsUno || (g.drawnThisTurn && index !== g.drawnCardIndex))) return false;
    if (chosenColor !== null && !UNO_COLORS.includes(chosenColor)) return false;
    const card = g.hands[p]?.[index];
    if (!card || !unoPlayable(card, g, p)) {
        if (p === 0 && card) g.message = '这张牌不能出：必须同颜色、同数字或同功能牌';
        return false;
    }
    g.hands[p].splice(index, 1);
    g.discard.push(card);
    g.currentColor = card.type === 'wild' || card.type === 'wild4' ? chosenColor || 'red' : card.color;
    g.lastPlayedBy = p;
    g.needsUno = p === 0 && g.hands[p].length === 1;
    if (g.hands[p].length === 0) {
        g.over = true;
        g.winner = p;
        g.message = p === 0 ? '你赢了！' : 'AI 赢了';
        if (p === 0) recordGameWin('uno');
        return true;
    }
    if (card.type === 'reverse') g.direction *= -1;
    let steps = 1;
    if (card.type === 'skip') steps = 2;
    if (card.type === 'draw2' || card.type === 'wild4') {
        const target = unoNextIndex(g, 1);
        unoAddDraw(g, target, card.type === 'draw2' ? 2 : 4);
        steps = 2;
    }
    const who = unoPlayerName(g, p);
    g.message =
        `${who}出了 ${card.value}` + (card.color === 'wild' ? ` · 颜色 ${UNO_COLOR_NAMES[g.currentColor]}` : '');
    g.current = unoNextIndex(g, steps);
    g.drawnThisTurn = false;
    g.drawnCardIndex = -1;
    return true;
}
function unoAiTurn(g, onUpdate) {
    if (g.over || g.current === 0) return;
    const p = g.current;
    let playable = g.hands[p].map((c, i) => ({ c, i })).filter((x) => unoPlayable(x.c, g, p));
    if (!playable.length) {
        unoAddDraw(g, p, 1);
        const drawn = g.hands[p].at(-1);
        if (drawn && unoPlayable(drawn, g, p)) playable = [{ c: drawn, i: g.hands[p].length - 1 }];
    }
    if (playable.length) {
        playable.sort((a, b) => UNO_CARD_WEIGHT[b.c.type] - UNO_CARD_WEIGHT[a.c.type]);
        const pick = playable[0];
        const color = pick.c.color === 'wild' ? unoBestWildColor(g.hands[p]) : null;
        unoApplyPlay(g, p, pick.i, color);
    } else {
        g.current = unoNextIndex(g);
        g.message = g.current === 0 ? '你的回合' : `AI ${g.current} 回合`;
    }
    unoSave(g);
    onUpdate();
    if (!g.over && g.current === 0 && g.needsUno) {
        if (state.unoPenaltyTimer) clearTimeout(state.unoPenaltyTimer);
        state.unoPenaltyTimer = setTimeout(() => {
            if (state.uno !== g || g.over || g.current !== 0 || !g.needsUno) return;
            unoAddDraw(g, 0, 2);
            g.needsUno = false;
            g.message = '忘记喊 UNO：罚摸 2 张';
            unoSave(g);
            onUpdate();
            state.unoPenaltyTimer = null;
        }, 1200);
    }
    if (!g.over && g.current !== 0) {
        state.unoTimer = setTimeout(() => {
            if (state.uno !== g || state.currentGame !== 'uno') return;
            const nextCompanion = g.companion?.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
            if (nextCompanion) unoCompanionTurn(state.uno, onUpdate);
            else unoAiTurn(state.uno, onUpdate);
        }, 1300);
    }
}
function renderUno(body) {
    const loadedUno = unoLoad();
    state.uno = loadedUno || unoNew();
    const companionSettings = getCharacterCompanionSettings();
    const savedCompanions = resolveCharacterCompanions(companionSettings, 3);
    if (!loadedUno && state.characterCompanion) {
        const latest = { ...companionSettings, ...state.characterCompanion };
        state.uno.companion = { enabled: resolveCharacterCompanions(latest, 3).length > 0, settings: latest };
    } else if (!loadedUno && savedCompanions.length) {
        // 新开 UNO 时，直接采用已经保存的陪玩配置；已有存档则尊重原来的模式。
        state.uno.companion = { enabled: true, settings: companionSettings };
    }
    if (state.uno.companion?.enabled && !resolveCharacterCompanions(getLiveCompanionSettings(state.uno), 3).length) {
        state.uno.companion.enabled = false;
    }
    if (state.uno.companion)
        state.uno.companion.settings = { ...getCharacterCompanionSettings(), ...(state.uno.companion.settings || {}) };
    unoSave();
    const bar = el('div', { class: 'stgc-status-row' }),
        status = el('div', { class: 'stgc-status-text' }),
        rateInfo = el('div', { class: 'stgc-companion-rate-game', text: companionRateText('AI 请求') }),
        modeBtn = el('button', { class: 'stgc-btn', type: 'button' }),
        drawBtn = el('button', { class: 'stgc-btn', type: 'button', text: '摸牌' }),
        passBtn = el('button', { class: 'stgc-btn', type: 'button', text: '过牌' }),
        unoBtn = el('button', { class: 'stgc-btn', type: 'button', text: '喊 UNO' }),
        reset = el('button', { class: 'stgc-btn', type: 'button', text: '重新开始' });
    bar.append(status, rateInfo, modeBtn, drawBtn, passBtn, unoBtn, reset);
    const table = el('div', { class: 'uno-table' }),
        topAI = el('div', { class: 'uno-ai-hand uno-ai-top' }),
        leftAI = el('div', { class: 'uno-ai-hand uno-ai-left' }),
        rightAI = el('div', { class: 'uno-ai-hand uno-ai-right' }),
        center = el('div', { class: 'uno-center' }),
        deckArea = el('div', { class: 'uno-pile-area uno-deck-area' }),
        discardArea = el('div', { class: 'uno-pile-area uno-discard-area' }),
        deckBtn = el('button', { class: 'uno-deck', type: 'button' }),
        discard = el('div', { class: 'uno-discard' }),
        deckLabel = el('span', { class: 'uno-pile-label', text: '牌堆 · 点击摸牌' }),
        discardLabel = el('span', { class: 'uno-pile-label', text: '出牌区' }),
        hand = el('div', { class: 'uno-player-hand' }),
        hint = el('div', {
            class: 'stgc-game-hint',
            text: '同色、同数字或同功能牌可以出牌。没有可出的牌就摸 1 张；若摸到的牌能出，可以直接打出，否则点击“过牌”。+4 仅在你手里没有当前颜色的牌时可用。',
        }),
        colorPicker = el('div', { class: 'uno-color-picker', hidden: true }),
        centerNotice = el('div', { class: 'uno-center-notice' });
    deckBtn.innerHTML = deckBack();
    deckBtn.setAttribute('aria-label', '摸牌');
    const topArea = el('div', { class: 'uno-top-area' });
    topArea.append(topAI);
    deckArea.append(deckLabel, deckBtn);
    discardArea.append(discardLabel, discard);
    center.append(deckArea, discardArea, centerNotice);
    table.append(topArea, leftAI, center, rightAI, colorPicker);
    body.append(bar, table, createPlayerIdentity(), hand, hint);
    UNO_COLORS.forEach((c) => {
        const b = el('button', { class: `uno-color-btn ${c}`, type: 'button', text: UNO_COLOR_NAMES[c] });
        b.addEventListener('click', () => {
            const g = state.uno,
                index = Number(colorPicker.dataset.index);
            colorPicker.hidden = true;
            if (unoApplyPlay(g, 0, index, c)) {
                unoSave();
                drawUno();
                scheduleNextAI();
            }
        });
        colorPicker.append(b);
    });
    function cardText(card) {
        if (card.color === 'wild') return card.type === 'wild4' ? '+4' : '变色';
        return card.type === 'number' ? String(card.value) : card.value;
    }
    function makeCard(card, index, clickable) {
        const g = state.uno;
        const isPlayable =
            clickable &&
            !g.over &&
            g.current === 0 &&
            !g.needsUno &&
            (!g.drawnThisTurn || index === g.drawnCardIndex) &&
            unoPlayable(card, g, 0);
        const node = el(clickable && isPlayable ? 'button' : 'div', {
            class: `uno-card ${card.color}${isPlayable ? ' playable' : ''}${clickable && !isPlayable ? ' unplayable' : ''}`,
            type: 'button',
        });
        node.innerHTML = orbitArt();
        node.append(
            el('span', { class: 'uno-card-corner', text: cardText(card) }),
            el('strong', { text: cardText(card) }),
            el('span', { class: 'uno-card-corner bottom', text: cardText(card) }),
        );
        if (clickable && isPlayable) node.addEventListener('click', () => onPlayerCard(index));
        return node;
    }
    function drawUnoOpponent(target, p) {
        const g = state.uno;
        target.replaceChildren();
        const companion = g.companion?.enabled ? resolveCharacterCompanionForPlayer(g, p) : null;
        const name = unoPlayerName(g, p);
        const card = el('div', { class: 'uno-opponent-player' });
        const avatar = el('div', { class: 'uno-opponent-avatar' });
        const src = companion ? getCompanionAvatarSource(companion, getLiveCompanionSettings(g)) : '';
        if (src) avatar.append(el('img', { class: 'uno-opponent-avatar-img', src, alt: '' }));
        else
            avatar.textContent =
                String(name || 'AI')
                    .trim()
                    .slice(0, 1) || 'A';
        const meta = el('div', { class: 'uno-opponent-meta' });
        meta.append(el('strong', { text: name }), el('span', { text: `${g.hands[p]?.length || 0} 张` }));
        card.append(avatar, meta);
        const speech = g.companionSpeech?.player === p ? String(g.companionSpeech.text || '').trim() : '';
        if (speech) card.append(el('div', { class: 'uno-opponent-bubble', text: speech, title: speech }));
        target.append(card);
    }
    function drawUno() {
        colorPicker.hidden = true;
        delete colorPicker.dataset.index;
        const g = state.uno;
        unoSyncCurrentColor(g);
        const hasPlayable = g.hands[0].some(
            (c, i) => unoPlayable(c, g, 0) && (!g.drawnThisTurn || i === g.drawnCardIndex),
        );
        const companions = g.companion?.enabled ? resolveCharacterCompanions(getLiveCompanionSettings(g)) : [];
        rateInfo.textContent = companionRateText('AI 请求');
        status.textContent = g.over
            ? g.winner === 0
                ? '你获胜！'
                : `${unoPlayerName(g, g.winner)} 获胜`
            : (g.current === 0 ? '你的回合' : `${unoPlayerName(g, g.current)} 的回合`) +
              ` · 当前颜色 ${UNO_COLOR_NAMES[g.currentColor] || '—'}`;
        modeBtn.textContent = g.companion?.enabled
            ? `角色陪玩 · ${companions.map((c) => c.name).join('、') || '未选择角色'}`
            : '普通 AI';
        modeBtn.classList.toggle('active', !!g.companion?.enabled);
        modeBtn.disabled = !!g.companionThinking;
        drawBtn.disabled = g.over || g.current !== 0 || g.needsUno || g.drawnThisTurn;
        deckBtn.disabled = drawBtn.disabled;
        passBtn.disabled = g.over || g.current !== 0 || g.needsUno || !g.drawnThisTurn;
        unoBtn.disabled = g.over || !g.needsUno;
        unoBtn.classList.toggle('active', g.needsUno);
        drawUnoOpponent(topAI, 2);
        drawUnoOpponent(leftAI, 1);
        drawUnoOpponent(rightAI, 3);
        discard.replaceChildren(makeCard(g.discard.at(-1), 0, false));
        discard.classList.remove('uno-played');
        void discard.offsetWidth;
        discard.classList.add('uno-played');
        hand.replaceChildren(...g.hands[0].map((card, i) => makeCard(card, i, true)));
        centerNotice.textContent = g.message || '等待出牌';
        table.classList.toggle('uno-your-turn', g.current === 0);
        table.classList.toggle('uno-ai-turn', g.current !== 0);
        if (!g.over && g.current === 0 && g.drawnThisTurn && !hasPlayable && g.needsUno === false)
            passBtn.disabled = false;
    }
    function scheduleNextAI() {
        const g = state.uno;
        if (!g.over && g.current !== 0) {
            if (state.unoTimer) clearTimeout(state.unoTimer);
            state.unoTimer = setTimeout(() => {
                if (state.uno !== g || state.currentGame !== 'uno') return;
                if (g.companion?.enabled && resolveCharacterCompanionForPlayer(g, g.current))
                    unoCompanionTurn(g, drawUno);
                else unoAiTurn(g, drawUno);
            }, 1300);
        }
    }
    function onPlayerCard(index) {
        const g = state.uno;
        if (g.over || g.current !== 0 || g.needsUno) return;
        if (g.drawnThisTurn && index !== g.drawnCardIndex) return;
        const card = g.hands[0][index];
        if (!unoPlayable(card, g, 0)) {
            g.message = '这张牌不能出';
            drawUno();
            return;
        }
        if (card.type === 'wild' || card.type === 'wild4') {
            colorPicker.hidden = false;
            colorPicker.dataset.index = String(index);
            centerNotice.textContent = '请选择这张万能牌的颜色';
            return;
        }
        unoApplyPlay(g, 0, index);
        unoSave();
        drawUno();
        scheduleNextAI();
    }
    drawBtn.addEventListener('click', () => {
        const g = state.uno;
        if (g.over || g.current !== 0 || g.needsUno || g.drawnThisTurn) return;
        unoAddDraw(g, 0, 1);
        g.drawnThisTurn = true;
        g.drawnCardIndex = g.hands[0].length - 1;
        const drawn = g.hands[0].at(-1);
        g.message = drawn && unoPlayable(drawn, g, 0) ? '你摸了 1 张牌 · 这张牌可以出' : '你摸了 1 张牌 · 这回合过牌';
        unoSave();
        drawUno();
    });
    deckBtn.addEventListener('click', () => drawBtn.click());
    passBtn.addEventListener('click', () => {
        const g = state.uno;
        if (g.over || g.current !== 0 || !g.drawnThisTurn || g.needsUno) return;
        g.message = '你选择过牌';
        g.current = unoNextIndex(g);
        g.drawnThisTurn = false;
        g.drawnCardIndex = -1;
        unoSave();
        drawUno();
        scheduleNextAI();
    });
    unoBtn.addEventListener('click', () => {
        const g = state.uno;
        if (!g.needsUno) return;
        if (state.unoPenaltyTimer) {
            clearTimeout(state.unoPenaltyTimer);
            state.unoPenaltyTimer = null;
        }
        g.needsUno = false;
        g.message = '你已喊 UNO';
        unoSave();
        drawUno();
    });
    function restartUno(enabled = !!state.uno.companion?.enabled) {
        const settings = getLiveCompanionSettings(state.uno);
        state.unoSession++;
        if (state.unoTimer) {
            clearTimeout(state.unoTimer);
            state.unoTimer = null;
        }
        if (state.unoPenaltyTimer) {
            clearTimeout(state.unoPenaltyTimer);
            state.unoPenaltyTimer = null;
        }
        state.uno = unoNew();
        state.uno.companion = { enabled, settings };
        unoSave();
        drawUno();
        scheduleNextAI();
    }
    modeBtn.addEventListener('click', () => {
        const g = state.uno;
        if (g.companionThinking) return;
        const enabled = !g.companion?.enabled;
        if (enabled && !resolveCharacterCompanions(getCharacterCompanionSettings()).length) {
            g.message = '当前没有选中的酒馆角色；请先在“角色陪玩”页面选择 1～3 名角色';
            drawUno();
            return;
        }
        restartUno(enabled);
    });
    reset.addEventListener('click', () => restartUno());
    state.cleanup = () => {
        state.unoSession++;
        if (state.unoTimer) {
            clearTimeout(state.unoTimer);
            state.unoTimer = null;
        }
        if (state.unoPenaltyTimer) {
            clearTimeout(state.unoPenaltyTimer);
            state.unoPenaltyTimer = null;
        }
        if (state.characterCompanionTimer) {
            clearInterval(state.characterCompanionTimer);
            state.characterCompanionTimer = null;
        }
        state.uno.companionThinking = false;
        unoSave(state.uno);
    };
    state.characterCompanionTimer = window.setInterval(() => {
        rateInfo.textContent = companionRateText('AI 请求');
    }, 250);
    drawUno();
    scheduleNextAI();
}
