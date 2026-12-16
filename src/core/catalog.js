// One entry owns navigation, storage identity and the serializer for a game.
function game(id, name, category, render, key, save, companion = false) {
    return Object.freeze({ id, name, category, render, key, save, companion, field: id === '2048' ? 'game2048' : id });
}
const library = [
    game('mines', '扫雷', '益智', renderMinesweeper, GAME_MINES_STORAGE_KEY, saveMines),
    game('2048', '2048', '益智', render2048, GAME2048_STORAGE_KEY, save2048),
    game('sokoban', '推箱子', '益智', renderSokoban, SOKOBAN_STORAGE_KEY, saveSokoban),
    game('sudoku', '数独', '益智', renderSudoku, SUDOKU_STORAGE_KEY, sudokuSave),
    game('spider', '蜘蛛纸牌', '纸牌', renderSpider, SPIDER_STORAGE_KEY, saveSpider),
    game('gomoku', '五子棋', '棋类', renderGomoku, GOMOKU_STORAGE_KEY, saveGomoku, true),
    game('puzzle15', '数字华容道', '益智', render15Puzzle, PUZZLE15_KEY, save15Puzzle),
    game('tetris', '俄罗斯方块', '街机', renderTetris, TETRIS_KEY, saveTetris),
    game('go', '围棋', '棋类', renderGo, GO_KEY, saveGo, true),
    game('waterSort', '倒水瓶', '益智', renderWaterSort, WATER_SORT_KEY, waterSave),
    game('farm', '小农场', '经营', renderFarm, FARM_STORAGE_KEY, farmSave),
    game('cake', '叠蛋糕', '街机', renderCake, CAKE_PROGRESS_KEY, saveCakeProgress),
    game('starPop', '消灭星星', '消除', renderStarPop, STARPOP_STORAGE_KEY, starPopSave),
    game('linkMatch', '连连看', '消除', renderLinkMatch, LINKMATCH_KEY, linkSave),
    game('shikaku', '数方', '益智', renderShikaku, SHIKAKU_KEY, shikakuSave),
    game('chess', '国际象棋', '棋类', renderChess, CHESS_KEY, chessSave, true),
    game('xiangqi', '中国象棋', '棋类', renderXiangqi, XIANGQI_KEY, xqSave, true),
    game('uno', 'UNO', '纸牌', renderUno, UNO_KEY, unoSave, true),
    game('doudizhu', '斗地主', '纸牌', renderDoudizhu, DOUDIZHU_KEY, ddzSave, true),
    game('match3', '三消', '消除', renderMatch3, MATCH3_KEY, match3Save),
    game('snake', '贪吃蛇', '街机', renderSnake, SNAKE_KEY, saveSnake),
    game('pairs', '果园翻翻乐', '益智', renderPairs, PAIRS_KEY, savePairs),
    pocketEntry('bricks', '打砖块', '街机', renderBricks),
    pocketEntry('fishing', '钓鱼', '街机', renderFishing),
    pocketEntry('pool', '台球', '街机', renderPool),
    pocketEntry('flight', '飞行棋', '棋类', renderFlight),
    pocketEntry('reversi', '黑白棋', '棋类', renderReversi),
    pocketEntry('halma', '跳棋', '棋类', renderHalma),
    pocketEntry('kitty', '养猫', '经营', renderKitty),
];
const catalog = new Map(library.map((entry) => [entry.id, entry]));
catalog.set(
    'characterCompanion',
    game('characterCompanion', '角色陪玩', '', renderCharacterCompanion, null, null, true),
);
const gameKeys = new Set(library.map((entry) => entry.key));
