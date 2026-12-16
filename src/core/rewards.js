const FARM_STORAGE_KEY = 'silly-game-farm-v1';
const GAME_WINS_STORAGE_KEY = 'silly-game-wins-v1';
const FARM_CROPS = {
    carrot: { name: '胡萝卜', seedCost: 2, sell: 6, grow: 70, starter: true },
    potato: { name: '土豆', seedCost: 3, sell: 9, grow: 85, starter: true },
    radish: { name: '萝卜', seedCost: 3, sell: 10, grow: 95, unlock: 'mines' },
    tomato: { name: '番茄', seedCost: 4, sell: 13, grow: 110, unlock: '2048' },
    corn: { name: '玉米', seedCost: 5, sell: 16, grow: 125, unlock: 'sokoban' },
    strawberry: { name: '草莓', seedCost: 5, sell: 18, grow: 140, unlock: 'sudoku' },
    pumpkin: { name: '南瓜', seedCost: 6, sell: 22, grow: 155, unlock: 'spider' },
    watermelon: { name: '西瓜', seedCost: 7, sell: 26, grow: 175, unlock: 'gomoku' },
    blueberry: { name: '蓝莓', seedCost: 7, sell: 28, grow: 185, unlock: 'puzzle15' },
    grape: { name: '葡萄', seedCost: 8, sell: 32, grow: 200, unlock: 'tetris' },
    tea: { name: '茶叶', seedCost: 9, sell: 36, grow: 220, unlock: 'go' },
    lavender: { name: '薰衣草', seedCost: 10, sell: 42, grow: 240, unlock: 'waterSort' },
    cherry: { name: '樱桃', seedCost: 11, sell: 48, grow: 260, unlock: 'cake' },
    sunflower: { name: '向日葵', seedCost: 12, sell: 55, grow: 285, unlock: 'starPop' },
    peach: { name: '蜜桃', seedCost: 13, sell: 62, grow: 300, unlock: 'linkMatch' },
    jasmine: { name: '茉莉', seedCost: 14, sell: 68, grow: 320, unlock: 'shikaku' },
    apricot: { name: '杏子', seedCost: 15, sell: 74, grow: 340, unlock: 'chess' },
    bamboo: { name: '竹笋', seedCost: 16, sell: 80, grow: 360, unlock: 'xiangqi' },
    apple: { name: '苹果', seedCost: 17, sell: 86, grow: 380, unlock: 'uno' },
    lotus: { name: '荷花', seedCost: 19, sell: 100, grow: 420, unlock: 'doudizhu' },
    peachblossom: { name: '桃花', seedCost: 18, sell: 92, grow: 400, unlock: 'match3' },
    pear: { name: '梨子', seedCost: 20, sell: 108, grow: 440, unlock: 'snake' },
    lemon: { name: '柠檬', seedCost: 21, sell: 116, grow: 460, unlock: 'pairs' },
    melon: { name: '哈密瓜', seedCost: 22, sell: 124, grow: 480, unlock: 'bricks' },
    reed: { name: '芦苇', goal: '累计钓起 3 条鱼', seedCost: 23, sell: 132, grow: 500, unlock: 'fishing' },
    plum: { name: '李子', seedCost: 24, sell: 140, grow: 520, unlock: 'pool' },
    cotton: { name: '棉花', seedCost: 25, sell: 148, grow: 540, unlock: 'flight' },
    olive: { name: '橄榄', seedCost: 26, sell: 156, grow: 560, unlock: 'reversi' },
    lychee: { name: '荔枝', seedCost: 27, sell: 164, grow: 580, unlock: 'halma' },
    catnip: { name: '猫薄荷', goal: '养猫亲密度达 12', seedCost: 28, sell: 172, grow: 600, unlock: 'kitty' },
};
const FARM_GAME_NAMES = {
    mines: '扫雷',
    2048: '2048',
    sokoban: '推箱子',
    sudoku: '数独',
    spider: '蜘蛛纸牌',
    gomoku: '五子棋',
    puzzle15: '数字华容道',
    tetris: '俄罗斯方块',
    go: '围棋',
    waterSort: '倒水瓶',
    cake: '叠蛋糕',
    starPop: '消灭星星',
    linkMatch: '连连看',
    shikaku: '数方',
    chess: '国际象棋',
    xiangqi: '中国象棋',
    uno: 'UNO',
    doudizhu: '斗地主',
    match3: '三消',
    snake: '贪吃蛇',
    pairs: '果园翻翻乐',
    bricks: '打砖块',
    fishing: '钓鱼',
    pool: '台球',
    flight: '飞行棋',
    reversi: '黑白棋',
    halma: '跳棋',
    kitty: '养猫',
};

function loadGameWins() {
    try {
        const raw = JSON.parse(gameStorage.getItem(GAME_WINS_STORAGE_KEY) || '[]');
        return new Set(Array.isArray(raw) ? raw.filter((key) => typeof key === 'string') : []);
    } catch {
        return new Set();
    }
}

function saveGameWins(wins) {
    try {
        gameStorage.setItem(GAME_WINS_STORAGE_KEY, JSON.stringify([...wins]));
    } catch {
        /* ignore */
    }
}

function recordGameWin(gameId) {
    if (!gameId || !FARM_GAME_NAMES[gameId]) return;
    const wins = loadGameWins();
    if (wins.has(gameId)) return;
    wins.add(gameId);
    saveGameWins(wins);
    const crop = Object.entries(FARM_CROPS).find(([, data]) => data.unlock === gameId)?.[1];
    if (crop) {
        notify(`${FARM_GAME_NAMES[gameId]}达标，解锁新作物：${crop.name}`, 'Silly Farm');
        // 如果农场当前正开着，立即刷新种子栏，不需要退出再进入。
        refreshFarmSeedRow?.();
    }
}

function farmDefaultState() {
    return {
        coins: 30,
        selectedCrop: 'carrot',
        plots: Array.from({ length: 12 }, () => null),
        harvested: 0,
        lastTick: Date.now(),
    };
}

function farmLoad() {
    try {
        const raw = JSON.parse(gameStorage.getItem(FARM_STORAGE_KEY) || 'null');
        if (!raw || !Array.isArray(raw.plots) || raw.plots.length !== 12) return null;
        return {
            ...farmDefaultState(),
            ...raw,
            plots: raw.plots.map((plot) => (plot && typeof plot === 'object' ? plot : null)),
        };
    } catch {
        return null;
    }
}

function farmSave(game = state.farm) {
    try {
        if (game) gameStorage.setItem(FARM_STORAGE_KEY, JSON.stringify(game));
    } catch {
        /* ignore */
    }
}

function farmIsUnlocked(cropId) {
    const crop = FARM_CROPS[cropId];
    if (!crop) return false;
    if (crop.starter) return true;
    return loadGameWins().has(crop.unlock);
}

function farmGrowth(plot) {
    if (!plot || !FARM_CROPS[plot.crop]) return 0;
    const crop = FARM_CROPS[plot.crop];
    let duration = crop.grow;
    if (plot.watered) duration *= 0.72;
    if (plot.fertilized) duration *= 0.62;
    const elapsed = Math.max(0, (Date.now() - Number(plot.plantedAt || Date.now())) / 1000);
    return Math.min(1, elapsed / duration);
}

function farmStage(plot) {
    const progress = farmGrowth(plot);
    if (progress >= 1) return { key: 'ripe', text: '成熟' };
    if (progress >= 0.66) return { key: 'growing', text: '生长中' };
    if (progress >= 0.3) return { key: 'sprout', text: '发芽' };
    return { key: 'soil', text: '刚种下' };
}

function farmFormatTimeLeft(plot) {
    const progress = farmGrowth(plot);
    if (progress >= 1) return '可以收获';
    const crop = FARM_CROPS[plot.crop];
    let duration = crop.grow;
    if (plot.watered) duration *= 0.72;
    if (plot.fertilized) duration *= 0.62;
    const remaining = Math.max(0, Math.ceil(duration * (1 - progress)));
    if (remaining >= 60) return `约 ${Math.ceil(remaining / 60)} 分钟`;
    return `${remaining} 秒`;
}
