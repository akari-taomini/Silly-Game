/* ==================== 棋类角色陪玩 ==================== */
function getLiveCompanionSettings(game = null) {
    // 角色陪玩配置是全局“已保存配置”。对局只保存是否启用与当前席位，
    // 不再缓存旧的人物/预设，避免用户保存新陪玩后棋局继续使用旧角色。
    const saved = getCharacterCompanionSettings();
    if (game?.companion?.enabled) return saved;
    return game?.companion?.settings || saved;
}

function getBoardCompanionSelection(game = null) {
    const settings = getLiveCompanionSettings(game);
    const companions = resolveCharacterCompanions(settings, 3);
    const rawIndex = Number(game?.companionSlot ?? 0);
    const slotIndex = companions.length
        ? (((Number.isInteger(rawIndex) ? rawIndex : 0) % companions.length) + companions.length) % companions.length
        : 0;
    const companion = companions[slotIndex] || null;
    return { settings, companion, companions, slotIndex };
}

function boardCompanionModeLabel(game, fallback = '角色陪玩') {
    const { companion } = game?.companion?.enabled ? getBoardCompanionSelection(game) : { companion: null };
    return companion ? `角色陪玩 · ${companion.name}` : fallback;
}

function cycleBoardCompanion(game, direction = 1) {
    if (!game) return null;
    const { companions, slotIndex } = getBoardCompanionSelection(game);
    if (companions.length <= 1) return companions[slotIndex] || null;
    game.companionSlot = (slotIndex + direction + companions.length) % companions.length;
    game.message = `已切换陪玩：${companions[game.companionSlot].name}`;
    return companions[game.companionSlot];
}

function chooseWeakestFromScoredMoves(scoredMoves, fraction = 0.35) {
    if (!Array.isArray(scoredMoves) || !scoredMoves.length) return null;
    const list = scoredMoves.slice().sort((a, b) => a.score - b.score);
    const count = Math.max(1, Math.ceil(list.length * Math.min(0.8, Math.max(0.1, fraction))));
    return list[Math.floor(Math.random() * count)]?.move || null;
}

function chessPickMercyAI(game) {
    const moves = chessAllMoves(game, 2);
    if (!moves.length) return null;
    const scored = moves.map((move) => ({ move, score: chessEval(chessApply(game.board, move)) }));
    return chooseWeakestFromScoredMoves(scored, 0.4) || moves[0];
}

function xqPickMercyAI(game) {
    const moves = xqAll(game, 2);
    if (!moves.length) return null;
    const scored = moves.map((move) => ({ move, score: xqEvalBoard(xqApply(game.board, move)) }));
    return chooseWeakestFromScoredMoves(scored, 0.4) || moves[0];
}

function goPickMercyAI(game) {
    const cands = goCandidates(game);
    const scored = [];
    for (const i of cands) {
        const tmp = {
            size: game.size,
            board: game.board.slice(),
            history: [],
            captured: game.captured.slice(),
            turn: 2,
            ko: game.ko,
            passes: game.passes,
            over: false,
            aiThinking: false,
        };
        if (!goMove(tmp, i, 2)) continue;
        const own = goGroup(game.size, tmp.board, i);
        const [x, y] = goXY(game.size, i);
        const center = (game.size - 1) / 2;
        let score =
            (tmp.captured[1] - game.captured[1]) * 35 +
            own.liberties.size * 5 +
            Math.max(0, game.size - Math.abs(center - x) - Math.abs(center - y)) * 0.8;
        for (const n of goNeighbors(game.size, i)) {
            if (tmp.board[n] === 1) {
                const opp = goGroup(game.size, tmp.board, n);
                if (opp.liberties.size <= 2) score += (3 - opp.liberties.size) * 7;
            }
        }
        scored.push({ move: i, score });
    }
    return chooseWeakestFromScoredMoves(scored, 0.45);
}

function gomokuPickMercyAI(game) {
    const candidates = gomokuCandidateCells(game);
    if (!candidates.length) return null;
    const scored = candidates.map((index) => ({
        move: index,
        score: gomokuLineScore(game, index, 2) * 1.15 + gomokuLineScore(game, index, 1) * 1.05,
    }));
    return chooseWeakestFromScoredMoves(scored, 0.45) || candidates[0];
}

async function generateBoardCompanionMove({ gameType, gameSnapshot, legalMoves, companion, settings }) {
    if (!companion) throw new Error('没有选中的角色陪玩。');
    const ctx = getCharacterCompanionContext();
    if (!ctx) throw new Error('无法取得 SillyTavern 上下文。');
    const loadedCharacter = await ensureCharacterData(companion.characterIndex);
    if (loadedCharacter) companion.character = loadedCharacter;
    if (companion.source === 'character') companion.promptText = characterCompanionText(companion.character);
    const roleText = companion.promptText || `角色名：${companion.name}`;
    const compactMoves = legalMoves.map((move, index) => ({ moveIndex: index, ...move }));
    const prompt = [
        '【Silly Game 角色陪玩协议】',
        `你正在作为指定角色参加${gameType}。`,
        '你是对局中的一名玩家，不是裁判。游戏规则与棋盘状态完全由 Silly Game 决定。',
        '你不能修改棋盘、虚构棋子、跳过规则，也不能替自己执行系统没有列出的走法。',
        '系统已经生成了合法候选走法，你只能从“允许走法”中选择一个。候选列表优先包含关键防守点与高质量进攻点。',
        '对于五子棋，列表中的 x/y 是从左上角开始、从 1 计数的坐标；winNow=true 表示这一步立即获胜，blockNow=true 表示必须优先考虑堵住对手。',
        '角色人格只能影响你的策略偏好和台词，不能突破规则；台词可以自然地挑衅、得意、安慰、鼓励或嘴硬，但不要恶意辱骂玩家。',
        '',
        '【输出要求】',
        '只输出一个 JSON 对象，不要 Markdown，不要解释。',
        '{"moveIndex":数字,"speech":"一句很短的角色台词"}',
        'moveIndex 必须是允许走法数组中的编号。speech 可以为空字符串；若填写，可自然表现得意、挑衅、嘴硬、安慰或鼓励，但不要恶意辱骂。',
        '',
        `【你的角色】\n${roleText}`,
        `【当前局面】\n${JSON.stringify(gameSnapshot)}`,
        `【允许走法】\n${JSON.stringify(compactMoves)}`,
        '请选择一个合法走法。',
    ].join('\n');
    const result = await generateCharacterCompanionWithSelectedProfile(
        settings || getCharacterCompanionSettings(),
        prompt,
        220,
    );
    const parsed = parseStructuredResult(result);
    if (!parsed || !Number.isInteger(Number(parsed.moveIndex))) throw new Error('角色返回的棋步不是有效 JSON。');
    const moveIndex = Number(parsed.moveIndex);
    if (moveIndex < 0 || moveIndex >= legalMoves.length) throw new Error('角色选择了不存在的棋步。');
    return {
        move: legalMoves[moveIndex],
        speech: typeof parsed.speech === 'string' ? parsed.speech.trim().slice(0, 160) : '',
    };
}

async function generateBoardCompanionDialogue({ gameType, gameSnapshot, companion, settings, message }) {
    if (!companion) throw new Error('没有选中的角色陪玩。');
    const loadedCharacter = await ensureCharacterData(companion.characterIndex);
    if (loadedCharacter) companion.character = loadedCharacter;
    if (companion.source === 'character') companion.promptText = characterCompanionText(companion.character);
    const roleText = companion.promptText || `角色名：${companion.name}`;
    const prompt = [
        '【Silly Game 棋类陪玩对话】',
        `你正在和玩家一起进行${gameType}。`,
        '请保持角色人格，用角色本人的口吻自然回复玩家。可以自然挑衅、得意、嘲笑、安慰、鼓励或嘴硬，但不要恶意辱骂玩家。',
        '这只是对话，不执行任何游戏操作，不修改棋盘、不改变胜负，也不能因为玩家求情就凭空改变规则。',
        '玩家可能会撒娇、求饶、嘴硬、抱怨，请像真正的对手一样回应；可以嘴硬拒绝，也可以角色化地表示“考虑一下”，但最终棋局仍由规则决定。',
        '回复控制在 1～3 句，避免长篇解释。',
        '',
        `【你的角色】\n${roleText}`,
        `【当前局面】\n${JSON.stringify(gameSnapshot)}`,
        `【玩家说】\n${String(message || '').slice(0, 500)}`,
        '请直接回复玩家，不要输出 JSON。',
    ].join('\n');
    const result = await generateCharacterCompanionWithSelectedProfile(
        settings || getCharacterCompanionSettings(),
        prompt,
        180,
    );
    return String(result || '')
        .trim()
        .slice(0, 400);
}

function createBoardCompanionChat(body, getGame, options = {}) {
    const wrap = el('div', { class: 'stgc-board-companion-wrap' });
    const header = el('div', { class: 'stgc-board-companion-header' });
    const identity = el('div', { class: 'stgc-board-companion-identity' });
    const identityAvatarWrap = el('div', { class: 'stgc-board-companion-avatar-wrap' });
    const identityAvatar = el('img', { class: 'stgc-board-companion-avatar', alt: '' });
    const identityFallback = el('span', { class: 'stgc-board-companion-avatar-fallback', text: '陪' });
    const speechBubble = el('div', { class: 'stgc-companion-speech-bubble' });
    speechBubble.hidden = true;
    identityAvatarWrap.append(identityAvatar, identityFallback);
    const title = el('span', { class: 'stgc-board-companion-title', text: options.title || '和陪玩说两句' });
    identity.append(identityAvatarWrap, el('div', { class: 'stgc-board-identity-copy' }, [title, speechBubble]));
    const headerActions = el('div', { class: 'stgc-board-companion-header-actions' });
    const switcher = el('button', { class: 'stgc-btn stgc-board-companion-switcher', type: 'button', text: '换陪玩' });
    const rate = el('span', { class: 'stgc-board-companion-rate', text: companionRateText('AI 请求') });
    headerActions.append(switcher, rate);
    header.append(identity, createPlayerIdentity(), headerActions);
    const transcript = el('div', { class: 'stgc-board-companion-transcript', text: '对局中可以直接和对手说话。' });
    const row = el('div', { class: 'stgc-board-companion-input-row' });
    const input = el('input', {
        class: 'text_pole stgc-board-companion-input',
        type: 'text',
        placeholder: '比如：别下那么狠，放我一马？',
    });
    const ask = el('button', { class: 'stgc-btn stgc-board-companion-send', type: 'button', text: '发送' });
    const mercy = el('button', { class: 'stgc-btn stgc-board-companion-mercy', type: 'button', text: '求放水' });
    row.append(input, ask, mercy);
    wrap.append(transcript, row);
    body.prepend(header);
    body.append(wrap);

    let unsubscribe = subscribeCompanionRateStatus(() => {
        rate.textContent = companionRateText('AI 请求');
    });
    let busy = false;
    let bubbleTimer = null;
    const showBubble = (text) => {
        const message = String(text || '')
            .trim()
            .slice(0, 260);
        if (!message) {
            speechBubble.hidden = true;
            speechBubble.textContent = '';
            return;
        }
        speechBubble.hidden = false;
        speechBubble.textContent = message;
        speechBubble.title = message;
        if (bubbleTimer) clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(() => {
            speechBubble.hidden = true;
        }, 9000);
    };
    const speak = async (text) => {
        const message = String(text || '').trim();
        if (!message || busy) return;
        const game = getGame();
        const { settings, companion } = getBoardCompanionSelection(game);
        if (!game?.companion?.enabled || !companion) {
            transcript.textContent = '先切换到“角色陪玩”，并在角色陪玩页面选一个角色。';
            return;
        }
        busy = true;
        ask.disabled = true;
        mercy.disabled = true;
        input.disabled = true;
        transcript.textContent = `${companion.name} 正在回复…`;
        try {
            const reply = await generateBoardCompanionDialogue({
                gameType: options.gameType || '棋局',
                gameSnapshot: options.getSnapshot ? options.getSnapshot(game) : game,
                companion,
                settings,
                message,
            });
            if (game !== getGame()) return;
            transcript.textContent = reply || `${companion.name} 没有说话。`;
            game.companionSpeech = reply ? { player: 2, text: reply } : null;
            showBubble(reply);
        } catch (error) {
            console.warn('[Silly Game] board companion dialogue failed:', error);
            transcript.textContent = `${companion.name} 暂时没回你（API 请求失败）。`;
            showBubble('……');
        } finally {
            busy = false;
            ask.disabled = false;
            mercy.disabled = false;
            input.disabled = false;
            input.focus();
            rate.textContent = companionRateText('AI 请求');
        }
    };
    const syncSwitcher = () => {
        const game = getGame();
        const { settings, companion, companions } = getBoardCompanionSelection(game);
        switcher.disabled = companions.length <= 1 || !!game?.aiThinking;
        switcher.textContent = companions.length > 1 ? `换陪玩 · ${companion?.name || '当前'}` : '换陪玩';
        mercy.disabled = !game?.companion?.enabled || !companion || game?.over || !!game?.aiThinking;
        const enabled = !!game?.companion?.enabled;
        title.textContent = enabled ? companion?.name || '陪玩角色' : game?.mode === 'pvp' ? '双人对局' : '本地对局';
        identityAvatarWrap.hidden = !enabled;
        const avatarSrc = companion ? getCompanionAvatarSource(companion, settings) : '';
        identityAvatar.hidden = !avatarSrc;
        identityFallback.hidden = !!avatarSrc;
        if (avatarSrc) identityAvatar.src = avatarSrc;
        else identityAvatar.removeAttribute('src');
        identityFallback.textContent = companion?.name?.slice(0, 1) || '陪';
        const liveSpeech = game?.companionSpeech?.text || '';
        if (liveSpeech) showBubble(liveSpeech);
    };
    switcher.addEventListener('click', () => {
        const game = getGame();
        if (!game?.companion?.enabled) return;
        const next = cycleBoardCompanion(game, 1);
        game.companionSpeech = null;
        showBubble('');
        syncSwitcher();
        transcript.textContent = next ? `已切换到 ${next.name}。` : '没有其他已选择的陪玩角色。';
    });
    ask.addEventListener('click', () => {
        const text = input.value;
        input.value = '';
        speak(text);
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const text = input.value;
            input.value = '';
            speak(text);
        }
    });
    mercy.addEventListener('click', () => {
        const game = getGame();
        if (!game?.companion?.enabled) return;
        game.mercyTurns = Math.max(1, Number(game.mercyTurns) || 0);
        game.companionSpeech = null;
        showBubble('');
        try {
            if (game === state.chess) chessSave();
            else if (game === state.xiangqi) xqSave();
            else if (game === state.go) saveGo();
        } catch {
            /* ignore */
        }
        syncSwitcher();
        transcript.textContent = '求放水已生效：对手下一回合会真的放水。';
        speak('我真的打不过了……求你放我一马。');
    });
    syncSwitcher();
    const cleanup = () => {
        if (bubbleTimer) clearTimeout(bubbleTimer);
        unsubscribe?.();
    };
    cleanup.refresh = syncSwitcher;
    return cleanup;
}
