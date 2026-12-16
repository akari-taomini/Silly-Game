let lobbyFilter = '全部';
let lobbyScroll = 0;
function createLobby() {
    const wrap = el('div', { class: 'sg-lobby' });
    const recent = readRecord(RECENT_KEY);
    const last = catalog.get(recent?.id);
    const resume = last?.key && readRecord(last.key) ? last : null;
    const hero = el('button', { class: 'sg-hero', type: 'button' });
    const enter = (id) => {
        lobbyScroll = wrap.closest('.stgc-home-panel')?.scrollTop || 0;
        void openGame(id);
    };
    const strap = resume
        ? drafts.has(last.key)
            ? '仅本页暂存'
            : '上次游玩 · ' + stamp(recent.at)
        : 'SILLY GAME  /  ' + library.length;
    hero.innerHTML =
        '<span class="sg-caption">' +
        strap +
        '</span><strong>' +
        (resume ? last.name : '今天玩什么？') +
        '</strong><span class="sg-play">' +
        svgTiny('play') +
        (resume ? '继续上局' : '随机来一局') +
        '</span>' +
        arcadeArt();
    hero.addEventListener('click', () =>
        enter(resume ? last.id : library[Math.floor(Math.random() * library.length)].id),
    );
    const companion = el('button', { class: 'sg-friends', type: 'button', 'aria-label': '打开角色陪玩' });
    companion.innerHTML =
        artIcon('characterCompanion') + '<b>角色陪玩</b><span>选角色和连接配置</span>' + svgTiny('right');
    companion.addEventListener('click', () => enter('characterCompanion'));
    const tabs = el('div', { class: 'sg-tabs', role: 'group', 'aria-label': '游戏分类' });
    const grid = el('div', { class: 'sg-grid' });
    const entries = library.map((g) => {
        const has = !!gameStorage.getItem(g.key);
        const card = el('button', {
            class: 'sg-tile',
            type: 'button',
            'aria-label': '打开' + g.name,
            'data-game': g.id,
        });
        card.innerHTML = artIcon(g.id) + '<b>' + g.name + '</b>';
        if (has) card.append(el('small', { text: drafts.has(g.key) ? '暂存' : '存档', class: 'sg-mark' }));
        card.addEventListener('click', () => enter(g.id));
        return { card, has, category: g.category };
    });
    const filters = new Map();
    function select(label) {
        lobbyFilter = label;
        const chosen = entries.filter(
            (item) => label === '全部' || item.category === label || (label === '已存档' && item.has),
        );
        for (const [key, btn] of filters) btn.setAttribute('aria-pressed', String(key === label));
        grid.replaceChildren(...chosen.map((item) => item.card));
        if (!chosen.length) grid.append(el('div', { class: 'sg-empty', text: '开始一局，保存后就会出现在这里。' }));
    }
    for (const name of ['全部', '已存档', '益智', '棋类', '纸牌', '消除', '街机', '经营']) {
        const tab = el('button', { type: 'button', text: name });
        tab.addEventListener('click', () => {
            select(name);
            tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        });
        filters.set(name, tab);
        tabs.append(tab);
    }
    select(lobbyFilter);
    wrap.append(hero, companion, tabs, grid);
    return wrap;
}
