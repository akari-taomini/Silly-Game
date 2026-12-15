/* ==================== 斗地主 ==================== */
const DOUDIZHU_KEY = 'silly-game:doudizhu:v1';
const DDZ_RANK_NAMES = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: '2', 16: '小王', 17: '大王' };
const DDZ_SUITS = ['♠', '♥', '♣', '♦'];

function ddzCard(rank, suit = '') {
    return { rank, suit, id: `${rank}-${suit}-${Math.random().toString(36).slice(2, 7)}` };
}
function ddzBuildDeck() {
    const deck = [];
    for (let rank = 3; rank <= 15; rank++) for (const suit of DDZ_SUITS) deck.push(ddzCard(rank, suit));
    deck.push(ddzCard(16), ddzCard(17));
    return deck;
}
function ddzShuffle(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}
function ddzCardLabel(card) {
    return `${DDZ_RANK_NAMES[card.rank] || card.rank}${card.suit || ''}`;
}
function ddzSortCards(cards) {
    return [...cards].sort((a, b) => a.rank - b.rank || String(a.suit).localeCompare(String(b.suit)));
}

function ddzDeal() {
    const deck = ddzShuffle(ddzBuildDeck());
    return {
        deck: [],
        hands: [ddzSortCards(deck.slice(0, 17)), ddzSortCards(deck.slice(17, 34)), ddzSortCards(deck.slice(34, 51))],
        bottom: deck.slice(51),
        current: 0,
        landlord: null,
        bids: [null, null, null],
        highestBid: 0,
        bidRound: 0,
        phase: 'bid',
        lastMove: null,
        passes: 0,
        winner: null,
        over: false,
        message: '开始叫地主',
        companion: { enabled: false, settings: getCharacterCompanionSettings() },
        companionSpeech: null,
    };
}
function ddzSave(g = state.doudizhu) {
    try {
        if (g) gameStorage.setItem(DOUDIZHU_KEY, JSON.stringify(g));
    } catch {}
}

// 斗地主运行会话令牌：关闭窗口、切换游戏或重新开始后，旧的定时器/异步 API
// 即使稍后返回，也不得继续修改/保存旧牌局。这样可以彻底避免
// “退出后 AI 还在后台替我打牌”以及旧异步请求覆盖新存档的情况。
function ddzSessionActive(g, token) {
    return state.currentGame === 'doudizhu' && state.doudizhu === g && state.doudizhuSession === token;
}
function ddzInvalidateSession() {
    state.doudizhuSession = (Number(state.doudizhuSession) || 0) + 1;
}
function ddzSchedule(g, onUpdate, delay, task) {
    if (state.doudizhuTimer) clearTimeout(state.doudizhuTimer);
    const token = state.doudizhuSession;
    state.doudizhuTimer = setTimeout(
        () => {
            state.doudizhuTimer = null;
            if (!ddzSessionActive(g, token)) return;
            task(token);
        },
        Math.max(0, Number(delay) || 0),
    );
}

function ddzLoad() {
    try {
        const g = JSON.parse(gameStorage.getItem(DOUDIZHU_KEY) || 'null');
        if (!g || !Array.isArray(g.hands) || g.hands.length !== 3 || g.hands.some((h) => !Array.isArray(h)))
            return null;
        g.companionThinking = false;
        g.phase = ['bid', 'play'].includes(g.phase) ? g.phase : 'bid';
        g.current = Math.max(0, Math.min(2, Number(g.current) || 0));
        g.landlord = Number.isInteger(g.landlord) ? g.landlord : null;
        g.bids = Array.isArray(g.bids) && g.bids.length === 3 ? g.bids : [null, null, null];
        g.highestBid = [0, 1, 2, 3].includes(Number(g.highestBid)) ? Number(g.highestBid) : 0;
        g.bottom = Array.isArray(g.bottom) ? g.bottom : [];
        g.lastMove = g.lastMove && typeof g.lastMove === 'object' ? g.lastMove : null;
        g.passes = Number.isInteger(g.passes) ? g.passes : 0;
        g.over = !!g.over;
        g.winner = Number.isInteger(g.winner) ? g.winner : null;
        g.companion =
            g.companion && typeof g.companion === 'object'
                ? g.companion
                : { enabled: false, settings: getCharacterCompanionSettings() };
        g.companion.settings = { ...getCharacterCompanionSettings(), ...(g.companion.settings || {}) };
        return g;
    } catch {
        return null;
    }
}
function ddzType(cards) {
    const arr = ddzSortCards(cards);
    if (!arr.length) return null;
    const counts = new Map();
    arr.forEach((c) => counts.set(c.rank, (counts.get(c.rank) || 0) + 1));
    const ranks = [...counts.keys()].sort((a, b) => a - b);
    const vals = [...counts.values()].sort((a, b) => b - a);
    if (arr.length === 2 && counts.get(16) === 1 && counts.get(17) === 1)
        return { kind: 'rocket', main: 17, len: 1, size: 2 };
    if (arr.length === 4 && vals[0] === 4)
        return { kind: 'bomb', main: ranks.find((r) => counts.get(r) === 4), len: 1, size: 4 };
    if (arr.length === 1) return { kind: 'single', main: ranks[0], len: 1, size: 1 };
    if (arr.length === 2 && vals[0] === 2)
        return { kind: 'pair', main: ranks.find((r) => counts.get(r) === 2), len: 1, size: 2 };
    if (arr.length === 3 && vals[0] === 3)
        return { kind: 'triple', main: ranks.find((r) => counts.get(r) === 3), len: 1, size: 3 };
    if (arr.length === 4 && vals[0] === 3 && vals[1] === 1)
        return { kind: 'triple_single', main: ranks.find((r) => counts.get(r) === 3), len: 1, size: 4 };
    if (arr.length === 5 && vals[0] === 3 && vals[1] === 2)
        return { kind: 'triple_pair', main: ranks.find((r) => counts.get(r) === 3), len: 1, size: 5 };
    if (
        arr.length >= 5 &&
        ranks.length === arr.length &&
        Math.max(...ranks) <= 14 &&
        ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1)
    )
        return { kind: 'straight', main: ranks.at(-1), len: ranks.length, size: arr.length };
    if (
        arr.length >= 6 &&
        arr.length % 2 === 0 &&
        ranks.every((r) => counts.get(r) === 2) &&
        Math.max(...ranks) <= 14 &&
        ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1)
    )
        return { kind: 'pair_straight', main: ranks.at(-1), len: ranks.length, size: arr.length };
    // 飞机：连续两组及以上三条，可带同数量单牌或对子。
    const tripleRanks = ranks.filter((r) => counts.get(r) >= 3 && r <= 14);
    let runStart = 0;
    while (runStart < tripleRanks.length) {
        let runEnd = runStart;
        while (runEnd + 1 < tripleRanks.length && tripleRanks[runEnd + 1] === tripleRanks[runEnd] + 1) runEnd++;
        for (let a = runStart; a <= runEnd; a++)
            for (let b = a + 1; b <= runEnd; b++) {
                const seq = tripleRanks.slice(a, b + 1);
                const n = seq.length;
                const tripleCards = n * 3;
                if (
                    arr.length === tripleCards &&
                    ranks.filter((r) => seq.includes(r)).length === n &&
                    ranks.length === n &&
                    seq.every((r) => counts.get(r) === 3)
                )
                    return { kind: 'plane', main: seq.at(-1), len: n, size: arr.length };
                if (arr.length === tripleCards + n) {
                    let remain = [];
                    for (const c of arr) {
                        if (!seq.includes(c.rank)) remain.push(c);
                    }
                    if (remain.every((c) => counts.get(c.rank) === 1))
                        return { kind: 'plane_single', main: seq.at(-1), len: n, size: arr.length };
                }
                if (arr.length === tripleCards + n * 2) {
                    let remain = [];
                    for (const c of arr) {
                        if (!seq.includes(c.rank)) remain.push(c);
                    }
                    const rm = new Map();
                    remain.forEach((c) => rm.set(c.rank, (rm.get(c.rank) || 0) + 1));
                    if ([...rm.values()].every((v) => v === 2))
                        return { kind: 'plane_pair', main: seq.at(-1), len: n, size: arr.length };
                }
            }
        runStart = runEnd + 1;
    }
    // 四带二（两张单牌）/四带两对。
    if (arr.length === 6) {
        const quad = ranks.find((r) => counts.get(r) === 4);
        if (quad != null) {
            const rest = arr.filter((c) => c.rank !== quad);
            if (new Set(rest.map((c) => c.rank)).size === 2 && rest.every((c) => counts.get(c.rank) === 1))
                return { kind: 'four_two_single', main: quad, len: 1, size: 6 };
        }
    }
    if (arr.length === 8) {
        const quad = ranks.find((r) => counts.get(r) === 4);
        if (quad != null) {
            const rest = arr.filter((c) => c.rank !== quad);
            const rm = new Map();
            rest.forEach((c) => rm.set(c.rank, (rm.get(c.rank) || 0) + 1));
            if ([...rm.values()].length === 2 && [...rm.values()].every((v) => v === 2))
                return { kind: 'four_two_pair', main: quad, len: 1, size: 8 };
        }
    }
    return null;
}
function ddzCanBeat(candidate, previous) {
    if (!candidate) return false;
    if (!previous) return true;
    if (candidate.kind === 'rocket') return true;
    if (previous.kind === 'rocket') return false;
    if (candidate.kind === 'bomb' && previous.kind !== 'bomb') return true;
    if (candidate.kind !== previous.kind || candidate.len !== previous.len) return false;
    return candidate.main > previous.main;
}
function ddzCombinations(hand) {
    const combos = [];
    const used = new Set();
    const push = (indices) => {
        const cards = indices.map((i) => hand[i]);
        const type = ddzType(cards);
        if (type) combos.push({ indices: [...indices], cards, type });
    };
    const byRank = new Map();
    hand.forEach((c, i) => {
        if (!byRank.has(c.rank)) byRank.set(c.rank, []);
        byRank.get(c.rank).push(i);
    });
    for (const [rank, idxs] of byRank) {
        push([idxs[0]]);
        if (idxs.length >= 2) push(idxs.slice(0, 2));
        if (idxs.length >= 3) push(idxs.slice(0, 3));
        if (idxs.length >= 4) push(idxs.slice(0, 4));
    }
    // 顺子/连对：使用每个点数的一张/两张。
    const ranks = [...byRank.keys()].filter((r) => r <= 14).sort((a, b) => a - b);
    let i = 0;
    while (i < ranks.length) {
        let j = i;
        while (j + 1 < ranks.length && ranks[j + 1] === ranks[j] + 1) j++;
        for (let start = i; start <= j; start++)
            for (let end = start + 4; end <= j; end++) {
                push(ranks.slice(start, end + 1).map((r) => byRank.get(r)[0]));
            }
        for (let start = i; start <= j; start++)
            for (let end = start + 2; end <= j; end++) {
                push(ranks.slice(start, end + 1).flatMap((r) => byRank.get(r).slice(0, 2)));
            }
        i = j + 1;
    }
    // 三带一/二。
    const tripleRanks = [...byRank.entries()].filter(([, idxs]) => idxs.length >= 3).map(([r, idxs]) => ({ r, idxs }));
    for (const t of tripleRanks) {
        const rest = hand.map((_, k) => k).filter((k) => !t.idxs.slice(0, 3).includes(k));
        for (const k of rest) push([...t.idxs.slice(0, 3), k]);
        for (const a of rest)
            for (const b of rest) {
                if (a < b && hand[a].rank === hand[b].rank) push([...t.idxs.slice(0, 3), a, b]);
            }
    }
    // 飞机：连续三条，尝试带同数量单牌或对子。
    const tripleRunRanks = [...byRank.entries()]
        .filter(([, idxs]) => idxs.length >= 3)
        .map(([r]) => r)
        .filter((r) => r <= 14)
        .sort((a, b) => a - b);
    let rs = 0;
    while (rs < tripleRunRanks.length) {
        let re = rs;
        while (re + 1 < tripleRunRanks.length && tripleRunRanks[re + 1] === tripleRunRanks[re] + 1) re++;
        for (let a = rs; a <= re; a++)
            for (let b = a + 1; b <= re; b++) {
                const seq = tripleRunRanks.slice(a, b + 1);
                const base = seq.flatMap((r) => byRank.get(r).slice(0, 3));
                const excluded = new Set(base);
                const remain = hand.map((_, k) => k).filter((k) => !excluded.has(k));
                const n = seq.length;
                const singleCandidates = remain.slice(0, Math.min(remain.length, n));
                if (singleCandidates.length === n) push([...base, ...singleCandidates]);
                const pairRanks = [
                    ...new Set(remain.filter((k) => hand[k].rank <= 15).map((k) => hand[k].rank)),
                ].filter((r) => remain.filter((k) => hand[k].rank === r).length >= 2);
                if (pairRanks.length >= n) {
                    const wings = pairRanks
                        .slice(0, n)
                        .flatMap((r) => remain.filter((k) => hand[k].rank === r).slice(0, 2));
                    if (wings.length === n * 2) push([...base, ...wings]);
                }
            }
        rs = re + 1;
    }
    // 四带二。
    for (const [rank, idxs] of byRank) {
        if (idxs.length < 4) continue;
        const base = idxs.slice(0, 4);
        const rest = hand.map((_, k) => k).filter((k) => !base.includes(k));
        if (rest.length >= 2) push([...base, ...rest.slice(0, 2)]);
        const pairRanks = [
            ...new Set(
                rest
                    .filter((k) => rest.filter((j) => hand[j].rank === hand[k].rank).length >= 2)
                    .map((k) => hand[k].rank),
            ),
        ].filter((r) => hand.filter((c) => c.rank === r).length >= 2);
        if (pairRanks.length >= 2) {
            const wings = pairRanks.slice(0, 2).flatMap((r) => rest.filter((k) => hand[k].rank === r).slice(0, 2));
            if (wings.length === 4) push([...base, ...wings]);
        }
    }
    // 王炸会自动被上面的单/组合漏掉，这里补。
    const sj = byRank.get(16)?.[0],
        bj = byRank.get(17)?.[0];
    if (sj != null && bj != null) push([sj, bj]);
    // 炸弹上面已加入。
    const seen = new Set();
    return combos.filter((c) => {
        const key = `${c.type.kind}:${c.type.main}:${c.type.len}:${c.indices.join(',')}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
function ddzLegalMoves(g, p) {
    const hand = g.hands[p] || [];
    const prev = g.lastMove?.type || null;
    const all = ddzCombinations(hand);
    const filtered = all.filter((m) => ddzCanBeat(m.type, prev));
    if (!prev) return filtered;
    return [{ indices: [], cards: [], type: null, pass: true }, ...filtered];
}
function ddzChooseLocalMove(g, p) {
    const legal = ddzLegalMoves(g, p).filter((m) => !m.pass);
    if (!legal.length) return { pass: true, indices: [] };
    legal.sort((a, b) => {
        const wa =
            (a.type.kind === 'bomb'
                ? 80
                : a.type.kind === 'rocket'
                  ? 100
                  : a.type.kind === 'triple_single'
                    ? 10
                    : a.type.kind === 'triple_pair'
                      ? 12
                      : 0) +
            a.cards.length * 0.1 +
            a.type.main / 100;
        const wb =
            (b.type.kind === 'bomb'
                ? 80
                : b.type.kind === 'rocket'
                  ? 100
                  : b.type.kind === 'triple_single'
                    ? 10
                    : b.type.kind === 'triple_pair'
                      ? 12
                      : 0) +
            b.cards.length * 0.1 +
            b.type.main / 100;
        return wa - wb;
    });
    return legal[0];
}
function ddzApplyMove(g, p, move) {
    if (!move) return false;
    if (move.pass) {
        g.passes++;
        g.current = (g.current + 1) % 3;
        if (g.passes >= 2 && g.lastMove) {
            g.lastMove = null;
            g.passes = 0;
        }
        g.message = `${ddzPlayerName(g, p)} 过牌`;
        return true;
    }
    const ids = new Set(move.indices);
    if (move.indices.some((i) => !Number.isInteger(i) || i < 0 || i >= g.hands[p].length)) return false;
    if (move.indices.length && move.indices.some((i) => !ids.has(i))) return false;
    const cards = move.indices.map((i) => g.hands[p][i]);
    const type = ddzType(cards);
    if (!ddzCanBeat(type, g.lastMove?.type || null)) return false;
    g.hands[p] = g.hands[p].filter((_, i) => !ids.has(i));
    g.hands[p] = ddzSortCards(g.hands[p]);
    g.lastMove = { player: p, cards, type };
    g.passes = 0;
    g.current = (p + 1) % 3;
    g.message = `${ddzPlayerName(g, p)} 出牌：${cards.map(ddzCardLabel).join(' ')}`;
    if (!g.hands[p].length) {
        g.over = true;
        g.winner = p;
        if ((p === g.landlord) === (g.landlord === 0)) recordGameWin('doudizhu');
    }
    return true;
}
function ddzPlayerName(g, p) {
    if (p === 0) return getPlayerProfile().name;
    return resolveCharacterCompanionForPlayer(g, p)?.name || `AI ${p}`;
}
function ddzSnapshot(g, p) {
    const legal = ddzLegalMoves(g, p)
        .filter((m) => !m.pass)
        .slice(0, 80)
        .map((m) => ({
            indices: m.indices,
            cards: m.cards.map(ddzCardLabel),
            type: m.type.kind,
            main: m.type.main,
            len: m.type.len,
        }));
    return {
        game: '斗地主',
        playerIndex: p,
        playerName: ddzPlayerName(g, p),
        phase: g.phase,
        landlord: g.landlord,
        currentPlayer: g.current,
        yourHand: g.hands[p],
        otherHandCounts: g.hands.map((h, i) => ({ player: i, name: ddzPlayerName(g, i), count: h.length })),
        lastMove: g.lastMove
            ? { player: g.lastMove.player, cards: g.lastMove.cards.map(ddzCardLabel), type: g.lastMove.type }
            : null,
        legalMoves: legal,
        bottom: g.landlord === p ? g.bottom : [],
        message: g.message || '',
    };
}
async function ddzCompanionTurn(g, onUpdate) {
    const token = state.doudizhuSession;
    if (!ddzSessionActive(g, token)) return;
    const p = g.current;
    const companion = resolveCharacterCompanionForPlayer(g, p);
    if (!companion) {
        ddzLocalTurn(g, onUpdate);
        return;
    }
    g.companionThinking = true;
    g.message = `${companion.name} 正在思考 · ${companionRateText('API')}`;
    onUpdate();
    try {
        const action = await generateCharacterDoudizhuAction({
            gameSnapshot: ddzSnapshot(g, p),
            companion,
            settings: getLiveCompanionSettings(g),
        });
        if (!ddzSessionActive(g, token)) return;
        const legal = ddzLegalMoves(g, p);
        let chosen = null;
        if (action.action === 'play') {
            chosen = legal.find(
                (m) =>
                    !m.pass &&
                    m.indices.length === action.cardIndices.length &&
                    m.indices.every((i) => action.cardIndices.includes(i)),
            );
        } else chosen = legal.find((m) => m.pass);
        if (!chosen) throw new Error('角色选择了非法斗地主行动');
        ddzApplyMove(g, p, chosen);
        g.companionSpeech =
            getLiveCompanionSettings(g).speak !== false && action.speech ? { player: p, text: action.speech } : null;
        if (getLiveCompanionSettings(g).speak !== false && action.speech && !g.over)
            g.message = `${companion.name}：“${action.speech}”`;
        g.companionThinking = false;
        ddzSave(g);
        onUpdate();
    } catch (e) {
        if (!ddzSessionActive(g, token)) return;
        console.warn('[Silly Game] character companion Doudizhu generation failed:', e);
        g.companionThinking = false;
        g.message = `${companion.name} 请求失败，改由本地 AI 接管`;
        ddzLocalTurn(g, onUpdate);
        return;
    }
    if (!g.over && g.current !== 0) {
        ddzSchedule(g, onUpdate, 1000, () => {
            const next = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
            if (next) ddzCompanionTurn(g, onUpdate);
            else ddzLocalTurn(g, onUpdate);
        });
    }
}
function ddzLocalTurn(g, onUpdate) {
    const token = state.doudizhuSession;
    if (!ddzSessionActive(g, token)) return;
    const p = g.current;
    const move = ddzChooseLocalMove(g, p);
    ddzApplyMove(g, p, move);
    ddzSave(g);
    onUpdate();
    if (!g.over && g.current !== 0) {
        ddzSchedule(g, onUpdate, 1000, () => {
            const next = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
            if (next) ddzCompanionTurn(g, onUpdate);
            else ddzLocalTurn(g, onUpdate);
        });
    }
}
function ddzBidLocal(g, p) {
    const hand = g.hands[p];
    let score = 0;
    const count = new Map();
    hand.forEach((c) => count.set(c.rank, (count.get(c.rank) || 0) + 1));
    score += Math.max(...count.values()) * 0.7;
    score += hand.filter((c) => c.rank >= 14).length * 0.35;
    if (count.get(16) && count.get(17)) score += 2;
    return score >= 3.1 ? 3 : score >= 2.4 ? 2 : score >= 1.8 ? 1 : 0;
}
async function ddzBidCompanion(g, onUpdate) {
    const token = state.doudizhuSession;
    if (!ddzSessionActive(g, token)) return;
    const p = g.current,
        companion = resolveCharacterCompanionForPlayer(g, p);
    if (!companion) {
        ddzBidLocal(g, p);
        ddzAdvanceBid(g, onUpdate);
        return;
    }
    g.companionThinking = true;
    g.message = `${companion.name} 正在叫地主 · ${companionRateText('API')}`;
    onUpdate();
    try {
        const snap = {
            game: '斗地主',
            phase: 'bid',
            playerIndex: p,
            playerName: ddzPlayerName(g, p),
            hand: g.hands[p],
            currentPlayer: g.current,
            highestBid: g.highestBid,
            legalBids: [0, 1, 2, 3].filter((v) => v === 0 || v > g.highestBid),
        };
        const loaded = await ensureCharacterData(companion.characterIndex);
        if (!ddzSessionActive(g, token)) return;
        if (loaded) companion.character = loaded;
        if (companion.source === 'character') companion.promptText = characterCompanionText(companion.character);
        const prompt = [
            '【Silly Game 角色陪玩协议】',
            '你正在参加斗地主叫地主阶段。只参考角色简介；若为世界书条目角色，只参考该条目。',
            '选择一个合法叫分 0/1/2/3。不能修改手牌或规则。只输出 JSON。',
            '{"bid":0,"speech":"一句很短的台词"}',
            `【角色】\n${companion.promptText || companion.name}`,
            `【局面】\n${JSON.stringify(snap)}`,
        ].join('\n');
        const res = await generateCharacterCompanionWithSelectedProfile(getLiveCompanionSettings(g), prompt, 140);
        if (!ddzSessionActive(g, token)) return;
        const o = parseStructuredResult(res);
        let bid = Math.max(0, Math.min(3, Number(o?.bid) || 0));
        if (bid !== 0 && bid <= g.highestBid) bid = 0;
        g.bids[p] = bid;
        g.highestBid = Math.max(g.highestBid, bid);
        g.message = `${companion.name} 叫 ${bid} 分`;
        if (getLiveCompanionSettings(g).speak !== false && typeof o?.speech === 'string' && o.speech.trim())
            g.message += ` · “${o.speech.trim().slice(0, 120)}”`;
        g.companionThinking = false;
        ddzAdvanceBid(g, onUpdate);
    } catch (e) {
        if (!ddzSessionActive(g, token)) return;
        console.warn('[Silly Game] Doudizhu bidding failed', e);
        g.companionThinking = false;
        g.bids[p] = ddzBidLocal(g, p);
        g.highestBid = Math.max(g.highestBid, g.bids[p]);
        g.message = `${companion.name} 暂时没叫好，使用本地策略`;
        ddzAdvanceBid(g, onUpdate);
    }
}
function ddzAdvanceBid(g, onUpdate) {
    if (!ddzSessionActive(g, state.doudizhuSession)) return;
    const bid = g.bids[g.current];
    if (g.bids.every((v) => v !== null)) {
        let landlord = g.bids.indexOf(Math.max(...g.bids));
        if (Math.max(...g.bids) === 0) landlord = Math.floor(Math.random() * 3);
        g.landlord = landlord;
        g.hands[landlord] = ddzSortCards([...g.hands[landlord], ...g.bottom]);
        g.bottom = [];
        g.phase = 'play';
        g.current = landlord;
        g.lastMove = null;
        g.passes = 0;
        g.message = `${ddzPlayerName(g, landlord)} 成为地主`;
        ddzSave(g);
        onUpdate();
        if (g.current !== 0) {
            ddzSchedule(g, onUpdate, 800, () => {
                const c = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
                if (c) ddzCompanionTurn(g, onUpdate);
                else ddzLocalTurn(g, onUpdate);
            });
        }
        return;
    }
    g.current = (g.current + 1) % 3;
    ddzSave(g);
    onUpdate();
    if (g.current !== 0) {
        ddzSchedule(g, onUpdate, 700, () => {
            const c = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
            if (c) ddzBidCompanion(g, onUpdate);
            else {
                g.bids[g.current] = ddzBidLocal(g, g.current);
                g.highestBid = Math.max(g.highestBid, g.bids[g.current]);
                g.message = `${ddzPlayerName(g, g.current)} 叫 ${g.bids[g.current]} 分`;
                ddzAdvanceBid(g, onUpdate);
            }
        });
    }
}
function renderDoudizhu(body) {
    const loadedDdz = ddzLoad();
    state.doudizhu = loadedDdz || ddzDeal();
    const cs = getCharacterCompanionSettings();
    const savedCompanions = resolveCharacterCompanions(cs, 3);
    if (!loadedDdz && state.characterCompanion) {
        state.doudizhu.companion = {
            enabled: resolveCharacterCompanions(state.characterCompanion, 3).length > 0,
            settings: { ...cs, ...state.characterCompanion },
        };
    } else if (!loadedDdz && savedCompanions.length) {
        state.doudizhu.companion = { enabled: true, settings: cs };
    }
    if (
        state.doudizhu.companion?.enabled &&
        !resolveCharacterCompanions(getLiveCompanionSettings(state.doudizhu), 3).length
    )
        state.doudizhu.companion.enabled = false;
    if (state.doudizhu.companion)
        state.doudizhu.companion.settings = {
            ...getCharacterCompanionSettings(),
            ...(state.doudizhu.companion.settings || {}),
        };
    ddzSave();

    const bar = el('div', { class: 'stgc-status-row ddz-topbar' }),
        status = el('div', { class: 'stgc-status-text ddz-top-status' }),
        rate = el('div', { class: 'stgc-companion-rate-game ddz-rate', text: companionRateText('AI 请求') }),
        mode = el('button', { class: 'stgc-btn ddz-toolbar-btn', type: 'button', text: '角色陪玩' }),
        restart = el('button', { class: 'stgc-btn ddz-toolbar-btn', type: 'button', text: '重新开始' });
    bar.append(status, rate, mode, restart);
    body.append(bar);

    const table = el('div', { class: 'ddz-table' }),
        leftSeat = el('div', { class: 'ddz-seat ddz-seat-left' }),
        rightSeat = el('div', { class: 'ddz-seat ddz-seat-right' }),
        meSeat = el('div', { class: 'ddz-seat ddz-seat-me' }),
        center = el('div', { class: 'ddz-center' }),
        message = el('div', { class: 'ddz-message' }),
        handWrap = el('div', { class: 'ddz-hand-wrap' }),
        handTitle = el('div', { class: 'ddz-hand-title' }),
        hand = el('div', { class: 'ddz-player-hand' }),
        actions = el('div', { class: 'ddz-actions' }),
        info = el('div', { class: 'ddz-info' }),
        bottomHint = el('div', { class: 'ddz-bottom-hint' });
    table.append(leftSeat, rightSeat, center, meSeat);
    handWrap.append(handTitle, hand);
    body.append(table, message, handWrap, bottomHint, actions, info);

    let selected = new Set();
    const avatarText = (name) =>
        String(name || 'AI')
            .trim()
            .charAt(0) || 'AI';
    const rankText = (card) => DDZ_RANK_NAMES[card.rank] || String(card.rank);
    const suitClass = (card) => (card.suit === '♥' || card.suit === '♦' ? 'red' : card.suit ? 'black' : 'joker');
    function makeMiniBacks(count) {
        const wrap = el('div', { class: 'ddz-mini-backs' });
        const n = Math.min(5, Math.max(1, Math.ceil((count || 0) / 4)));
        for (let i = 0; i < n; i++) wrap.append(el('span', { class: 'ddz-mini-back', html: deckBack() }));
        return wrap;
    }
    function drawSeat(target, p) {
        const g = state.doudizhu,
            name = ddzPlayerName(g, p),
            count = g.hands[p]?.length || 0;
        target.className = `ddz-seat ddz-seat-${p === 0 ? 'me' : p === 1 ? 'left' : 'right'}${g.current === p && !g.over ? ' is-current' : ''}${g.landlord === p ? ' is-landlord' : ''}`;
        target.replaceChildren();
        const head = el('div', { class: 'ddz-seat-head' }),
            avatar = el('span', { class: 'ddz-avatar', text: avatarText(name) }),
            meta = el('div', { class: 'ddz-seat-meta' }),
            nameNode = el('strong', { class: 'ddz-seat-name', text: name }),
            sub = el('span', { class: 'ddz-seat-sub', text: p === 0 ? `${count} 张 · 你的手牌` : `剩 ${count} 张` });
        const seatCompanion = p > 0 ? resolveCharacterCompanionForPlayer(g, p) : null;
        const seatAvatarSrc =
            p === 0
                ? getPlayerProfile().avatar
                : seatCompanion
                  ? getCompanionAvatarSource(seatCompanion, getLiveCompanionSettings(g))
                  : '';
        if (seatAvatarSrc) {
            avatar.innerHTML = '';
            avatar.append(el('img', { class: 'ddz-avatar-img', src: seatAvatarSrc, alt: '' }));
            avatar.classList.add('has-image');
        }
        meta.append(nameNode, sub);
        head.append(avatar, meta);
        target.append(head);
        const tags = el('div', { class: 'ddz-seat-tags' });
        if (g.landlord === p) tags.append(el('span', { class: 'ddz-landlord-badge', text: '♛ 地主' }));
        if (g.current === p && !g.over)
            tags.append(el('span', { class: 'ddz-turn-badge', text: g.phase === 'bid' ? '叫地主' : '出牌' }));
        if (tags.childElementCount) target.append(tags);
        if (p !== 0) target.append(makeMiniBacks(count));
        const speech = g.companionSpeech?.player === p ? String(g.companionSpeech.text || '').trim() : '';
        if (p !== 0 && speech) target.append(el('div', { class: 'ddz-seat-speech', text: speech, title: speech }));
    }
    function makeCard(card, index, clickable = true) {
        const g = state.doudizhu,
            rank = rankText(card),
            suit = card.suit || '';
        const node = el(clickable ? 'button' : 'div', {
            class: `ddz-card ddz-card-${suitClass(card)} ${selected.has(index) ? 'selected' : ''}`,
            type: 'button',
        });
        node.innerHTML = `<span class="ddz-card-corner"><b>${rank}</b><i>${suit}</i></span><strong class="ddz-card-center">${pipArt(suit)}</strong><span class="ddz-card-corner ddz-card-corner-bottom"><b>${rank}</b><i>${suit}</i></span>`;
        if (clickable) {
            node.addEventListener('click', () => {
                if (g.phase !== 'play' || g.current !== 0 || g.over) return;
                selected.has(index) ? selected.delete(index) : selected.add(index);
                draw();
            });
        }
        return node;
    }
    function makeMoveCards(move) {
        const wrap = el('div', { class: 'ddz-move-cards' });
        (move?.cards || []).forEach((card) => wrap.append(makeCard(card, -1, false)));
        return wrap;
    }
    function draw() {
        const g = state.doudizhu;
        status.textContent = g.over
            ? `${ddzPlayerName(g, g.winner)} 获胜！`
            : g.phase === 'bid'
              ? `${ddzPlayerName(g, g.current)} 叫地主 · 最高 ${g.highestBid} 分`
              : `${ddzPlayerName(g, g.current)} 的回合`;
        rate.textContent = companionRateText('AI 请求');
        mode.textContent = g.companion.enabled ? '角色陪玩' : '普通 AI';
        mode.classList.toggle('active', g.companion.enabled);
        mode.disabled = !!g.companionThinking;
        drawSeat(leftSeat, 1);
        drawSeat(rightSeat, 2);
        drawSeat(meSeat, 0);

        center.replaceChildren();
        const phase = el('div', {
            class: 'ddz-phase-pill',
            text: g.phase === 'bid' ? '叫地主阶段' : g.over ? '本局结束' : '出牌阶段',
        });
        center.append(phase);
        if (g.lastMove) {
            const who = el('div', { class: 'ddz-center-who', text: `${ddzPlayerName(g, g.lastMove.player)} 的出牌` });
            center.append(who, makeMoveCards(g.lastMove));
        } else {
            center.append(
                el('div', { class: 'ddz-empty-table' }),
                el('div', {
                    class: 'ddz-center-tip',
                    text: g.phase === 'bid' ? '三家叫分后开始对局' : '轮到你时，从下方选择牌',
                }),
            );
        }
        if (g.phase === 'play' && g.landlord !== null)
            center.append(el('div', { class: 'ddz-landlord-note', text: `地主：${ddzPlayerName(g, g.landlord)}` }));

        handTitle.replaceChildren(el('strong', { text: '你的手牌' }), el('span', { text: `${g.hands[0].length} 张` }));
        hand.replaceChildren(...g.hands[0].map((c, i) => makeCard(c, i, true)));
        hand.classList.toggle('hand-disabled', g.current !== 0 || g.phase !== 'play' || g.over);
        message.textContent = g.message || '';
        bottomHint.textContent =
            g.landlord !== null
                ? `地主：${ddzPlayerName(g, g.landlord)} · ${g.hands[g.landlord]?.length || 0} 张`
                : '叫地主完成后，地主会获得 3 张底牌';

        actions.replaceChildren();
        if (g.phase === 'bid' && g.current === 0 && !g.over) {
            [0, 1, 2, 3].forEach((n) => {
                const b = el('button', {
                    class: 'stgc-btn ddz-action-btn',
                    type: 'button',
                    text: n === 0 ? '不叫' : `叫 ${n} 分`,
                });
                b.disabled = n !== 0 && n <= g.highestBid;
                b.addEventListener('click', () => {
                    g.bids[0] = n;
                    g.highestBid = Math.max(g.highestBid, n);
                    g.message = `你${n === 0 ? '不叫' : `叫 ${n} 分`}`;
                    ddzAdvanceBid(g, draw);
                });
                actions.append(b);
            });
        } else if (g.phase === 'play' && g.current === 0 && !g.over) {
            const play = el('button', {
                    class: 'stgc-btn ddz-action-btn ddz-action-primary',
                    type: 'button',
                    text: '出牌',
                }),
                reselect = el('button', { class: 'stgc-btn ddz-action-btn', type: 'button', text: '重选' }),
                pass = el('button', { class: 'stgc-btn ddz-action-btn', type: 'button', text: '不出' });
            play.addEventListener('click', () => {
                const idx = [...selected].sort((a, b) => a - b);
                if (!idx.length) {
                    g.message = '请先选择要出的牌';
                    draw();
                    return;
                }
                // 人类玩家不应被预生成组合的“代表下标”限制。
                // 例如 AI 出 7，玩家手里有多张 K 时，任意一张 K 都应该能作为单牌压住 7。
                // 之前这里通过 ddzLegalMoves() 精确匹配 indices，而组合生成器对同点数牌只保留了第一张，
                // 因此点第二张/第三张 K 会被误判为“不合法”。人类选牌直接按实际选中牌重新判型。
                const chosenCards = idx.map((i) => g.hands[0][i]);
                const chosenType = ddzType(chosenCards);
                const legal = !!chosenType && ddzCanBeat(chosenType, g.lastMove?.type || null);
                if (!legal) {
                    g.message = '这手牌不合法，或者压不过上一手。可以继续改选，不会自动“不出”。';
                    draw();
                    return;
                }
                const move = { indices: idx, cards: chosenCards, type: chosenType };
                selected.clear();
                ddzApplyMove(g, 0, move);
                ddzSave();
                draw();
                if (!g.over && g.current !== 0) {
                    const c = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
                    if (c) ddzCompanionTurn(g, draw);
                    else ddzLocalTurn(g, draw);
                }
            });
            reselect.addEventListener('click', () => {
                selected.clear();
                g.message = '已清除选牌，请重新选择';
                draw();
            });
            pass.disabled = !g.lastMove;
            pass.addEventListener('click', () => {
                if (!g.lastMove) return;
                selected.clear();
                const ok = ddzApplyMove(g, 0, { pass: true });
                if (!ok) {
                    g.message = '现在不能不出';
                    draw();
                    return;
                }
                ddzSave();
                draw();
                if (!g.over && g.current !== 0) {
                    const c = g.companion.enabled ? resolveCharacterCompanionForPlayer(g, g.current) : null;
                    if (c) ddzCompanionTurn(g, draw);
                    else ddzLocalTurn(g, draw);
                }
            });
            actions.append(play, reselect, pass);
        } else if (g.over) {
            actions.append(
                el('span', { class: 'ddz-result-badge', text: g.winner === 0 ? '本局胜利 🎉' : '本局结束' }),
            );
        }
        info.textContent = '三人斗地主 · 17 张起手 · 支持常见牌型。角色陪玩与本地 AI 共用同一套规则校验与请求限流。';
    }

    mode.addEventListener('click', () => {
        if (state.doudizhu.companionThinking) return;
        const has = resolveCharacterCompanions(cs, 3).length > 0;
        if (!has) {
            state.doudizhu.message = '请先在角色陪玩中选择角色';
            draw();
            return;
        }
        if (state.doudizhuTimer) clearTimeout(state.doudizhuTimer);
        ddzInvalidateSession();
        const enabled = !state.doudizhu?.companion?.enabled;
        state.doudizhu = ddzDeal();
        state.doudizhu.companion = { enabled, settings: state.characterCompanion || cs };
        ddzSave();
        draw();
        if (enabled && state.doudizhu.current !== 0 && !state.doudizhu.over) {
            if (state.doudizhu.phase === 'bid') {
                ddzSchedule(state.doudizhu, draw, 500, () => {
                    const c = resolveCharacterCompanionForPlayer(state.doudizhu, state.doudizhu.current);
                    if (c) ddzBidCompanion(state.doudizhu, draw);
                    else {
                        state.doudizhu.bids[state.doudizhu.current] = ddzBidLocal(
                            state.doudizhu,
                            state.doudizhu.current,
                        );
                        state.doudizhu.highestBid = Math.max(
                            state.doudizhu.highestBid,
                            state.doudizhu.bids[state.doudizhu.current],
                        );
                        ddzAdvanceBid(state.doudizhu, draw);
                    }
                });
            } else {
                ddzSchedule(state.doudizhu, draw, 500, () => {
                    const c = resolveCharacterCompanionForPlayer(state.doudizhu, state.doudizhu.current);
                    if (c) ddzCompanionTurn(state.doudizhu, draw);
                    else ddzLocalTurn(state.doudizhu, draw);
                });
            }
        }
    });
    restart.addEventListener('click', () => {
        const companion = {
            enabled: !!state.doudizhu.companion?.enabled,
            settings: getLiveCompanionSettings(state.doudizhu),
        };
        if (state.doudizhuTimer) clearTimeout(state.doudizhuTimer);
        ddzInvalidateSession();
        selected.clear();
        state.doudizhu = ddzDeal();
        state.doudizhu.companion = companion;
        ddzSave();
        draw();
    });
    state.cleanup = () => {
        ddzInvalidateSession();
        if (state.doudizhuTimer) clearTimeout(state.doudizhuTimer);
        state.doudizhuTimer = null;
        if (state.characterCompanionTimer) clearInterval(state.characterCompanionTimer);
        state.characterCompanionTimer = null;
        state.doudizhu?.companion && (state.doudizhu.companionThinking = false);
        ddzSave(state.doudizhu);
    };
    state.characterCompanionTimer = window.setInterval(() => (rate.textContent = companionRateText('AI 请求')), 250);
    draw();
    if (state.doudizhu.current !== 0 && !state.doudizhu.over) {
        if (state.doudizhu.phase === 'bid') {
            ddzSchedule(state.doudizhu, draw, 700, () => {
                const c = state.doudizhu.companion.enabled
                    ? resolveCharacterCompanionForPlayer(state.doudizhu, state.doudizhu.current)
                    : null;
                if (c) ddzBidCompanion(state.doudizhu, draw);
                else {
                    state.doudizhu.bids[state.doudizhu.current] = ddzBidLocal(state.doudizhu, state.doudizhu.current);
                    state.doudizhu.highestBid = Math.max(
                        state.doudizhu.highestBid,
                        state.doudizhu.bids[state.doudizhu.current],
                    );
                    ddzAdvanceBid(state.doudizhu, draw);
                }
            });
        } else {
            ddzSchedule(state.doudizhu, draw, 700, () => {
                const c = state.doudizhu.companion.enabled
                    ? resolveCharacterCompanionForPlayer(state.doudizhu, state.doudizhu.current)
                    : null;
                if (c) ddzCompanionTurn(state.doudizhu, draw);
                else ddzLocalTurn(state.doudizhu, draw);
            });
        }
    }
}
