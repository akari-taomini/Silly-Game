// Real Chromium checks against local files and a stub host; no live API calls.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
let source = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
source = source.replace(
    "    if (document.readyState === 'loading') {",
    `
    window.test = {state, openCenter, openGame, closeCenter, renderHome, persistCurrentGame,
        tetrisNew, tetrisLock, tetrisCheckWin, newGo, goPass, goUndo, goFinish,
        ddzDeal, ddzApplyMove, chessNew, chessApplyMove, farmIsUnlocked,
        saveSokoban, loadSokoban, saveGomoku, loadGomoku, saveSpider, loadSpider,
        saveCakeProgress, loadCakeProgress, newSpiderGame, spiderAudit,
        stubBoardRequest: fn => {generateBoardCompanionMove = fn; getBoardCompanionSelection = () => ({settings:{connectionProfile:'test'},companion:{name:'Test'},companions:[{name:'Test'}]});}
    };
    if (document.readyState === 'loading') {`,
);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css">
<script>const host={extensionSettings:{'silly-game':{checkOnStartup:false}},characters:[],ConnectionManagerRequestService:{}};window.SillyTavern={getContext:()=>host};window.notifications=[];window.toastr={info:(text)=>notifications.push(text)};</script><script src="/index.js"></script>`;
const results = [];
let browser;
async function test(name, run) {
    await run();
    results.push(name);
    console.log('PASS ' + name);
}
const games = [
    ['mines', 'flags', 1],
    ['2048', 'score', 123],
    ['sokoban', 'moves', 123],
    ['sudoku', 'mistakes', 3],
    ['spider', 'moves', 123],
    ['gomoku', 'moves', 123],
    ['puzzle15', 'moves', 123],
    ['tetris', 'score', 123],
    ['go', 'captured', [2, 1]],
    ['waterSort', 'moves', 123],
    ['farm', 'coins', 123],
    ['cake', 'score', 123],
    ['starPop', 'score', 123],
    ['linkMatch', 'score', 123],
    ['shikaku', 'seconds', 123],
    ['chess', 'difficulty', 'easy'],
    ['xiangqi', 'difficulty', 'easy'],
    ['uno', 'message', '保存检查'],
    ['doudizhu', 'message', '保存检查'],
    ['match3', 'score', 123],
    ['snake', 'speed', 2],
    ['pairs', 'moves', 12],
    ['bricks', 'moves', 8],
    ['fishing', 'casts', 9],
    ['pool', 'shots', 6],
    ['flight', 'rolls', 7],
    ['reversi', 'moves', 5],
    ['halma', 'moves', 9],
    ['kitty', 'bond', 17],
];
(async () => {
    const url = 'http://silly-game.test/';
    browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
        args: ['--no-sandbox'],
    });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await context.route('**/*', (route) => {
        const pathname = new URL(route.request().url()).pathname;
        if (pathname === '/index.js') return route.fulfill({ contentType: 'text/javascript', body: source });
        if (pathname === '/style.css')
            return route.fulfill({
                contentType: 'text/css',
                body: fs.readFileSync(path.join(root, 'style.css'), 'utf8'),
            });
        if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
        return route.fulfill({ status: 204, body: '' });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(url);
    async function fresh(game) {
        await page.evaluate(() => {
            test.closeCenter();
            localStorage.clear();
        });
        await page.reload();
        await page.evaluate(async (game) => {
            test.openCenter();
            await test.openGame(game);
        }, game);
    }
    await test('Mobile long press keeps every cell mounted, flags once, and preserves scroll', async () => {
        await fresh('mines');
        const cell = page.locator('.mine-cell').first();
        await page.evaluate(() => {
            window.originalCells = [...document.querySelectorAll('.mine-cell')];
            window.boardMutations = [];
            window.observer = new MutationObserver((items) => boardMutations.push(...items));
            observer.observe(document.querySelector('.mine-board'), { childList: true });
            const view = document.querySelector('.mine-viewport');
            view.scrollLeft = 20;
            view.scrollTop = 20;
            window.scrollBefore = [view.scrollLeft, view.scrollTop];
        });
        await cell.dispatchEvent('pointerdown', {
            pointerType: 'touch',
            pointerId: 1,
            isPrimary: true,
            clientX: 30,
            clientY: 30,
        });
        await page.waitForTimeout(500);
        await cell.dispatchEvent('contextmenu');
        await cell.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 1 });
        await cell.dispatchEvent('click');
        assert.deepEqual(
            await page.evaluate(() => {
                observer.disconnect();
                const v = document.querySelector('.mine-viewport');
                return {
                    flags: test.state.mines.flags,
                    flag: test.state.mines.cells[0].flag,
                    same: originalCells.every((c, i) => c === document.querySelectorAll('.mine-cell')[i]),
                    mutations: boardMutations.length,
                    scrollPreserved: v.scrollLeft === scrollBefore[0] && v.scrollTop === scrollBefore[1],
                    open: test.state.mines.cells[0].open,
                };
            }),
            { flags: 1, flag: true, same: true, mutations: 0, scrollPreserved: true, open: false },
        );
        // A fresh tap is never swallowed when the browser omitted the old click.
        await cell.dispatchEvent('pointerdown', {
            pointerType: 'touch',
            pointerId: 2,
            isPrimary: true,
            clientX: 30,
            clientY: 30,
        });
        await cell.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 2 });
        await page.evaluate(() => {
            test.state.mines.mode = 'flag';
        });
        await cell.dispatchEvent('click');
        assert.equal(await page.evaluate(() => test.state.mines.flags), 0);
    });
    await test('Touch scrolling, pointer cancellation, leaving the board and exit cancel pending marking', async () => {
        for (const event of ['pointermove', 'pointercancel', 'pointerleave', 'exit']) {
            await fresh('mines');
            const cell = page.locator('.mine-cell').first();
            await cell.dispatchEvent('pointerdown', {
                pointerType: 'touch',
                pointerId: 3,
                isPrimary: true,
                clientX: 10,
                clientY: 10,
            });
            if (event === 'exit') await page.evaluate(() => test.closeCenter());
            else await cell.dispatchEvent(event, { pointerType: 'touch', pointerId: 3, clientX: 60, clientY: 60 });
            await page.waitForTimeout(500);
            assert.equal(await page.evaluate(() => test.state.mines.flags), 0, event);
        }
    });
    await test('Physical touchscreen long press marks once and mouse right click still toggles', async () => {
        await fresh('mines');
        const box = await page.locator('.mine-cell').first().boundingBox();
        const session = await context.newCDPSession(page);
        const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await page.waitForTimeout(650);
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(80);
        assert.equal(await page.evaluate(() => test.state.mines.flags), 1);
        await page.waitForTimeout(950);
        await page.locator('.mine-cell').first().click({ button: 'right' });
        assert.equal(await page.evaluate(() => test.state.mines.flags), 0);
        await session.detach();
    });
    for (const [id, field, value] of games) {
        await test(`${id}: close and full page reload restore current progress`, async () => {
            await fresh(id);
            await page.evaluate(
                ({ id, field, value }) => {
                    const g = test.state[id === '2048' ? 'game2048' : id];
                    g[field] = value;
                    if (id === 'tetris') g.paused = true;
                    test.closeCenter();
                },
                { id, field, value },
            );
            await page.reload();
            await page.evaluate(async (id) => {
                test.openCenter();
                await test.openGame(id);
            }, id);
            assert.deepEqual(
                await page.evaluate(({ id, field }) => test.state[id === '2048' ? 'game2048' : id][field], {
                    id,
                    field,
                }),
                value,
            );
        });
    }
    for (const id of ['sokoban', 'gomoku', 'spider', 'cake']) {
        await test(`${id}: home, switch, pagehide and background persist current progress`, async () => {
            for (const exit of ['home', 'switch', 'pagehide', 'background']) {
                await fresh(id);
                await page.evaluate(
                    async ({ id, exit }) => {
                        const g = test.state[id];
                        g[id === 'cake' ? 'score' : 'moves'] = 456;
                        if (exit === 'home') document.querySelector('[title="返回 Silly Game"]').click();
                        if (exit === 'switch') await test.openGame('2048');
                        if (exit === 'pagehide') window.dispatchEvent(new Event('pagehide'));
                        if (exit === 'background') {
                            Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
                            document.dispatchEvent(new Event('visibilitychange'));
                            delete document.visibilityState;
                        }
                        // Discard runtime state to prove that this route wrote storage.
                        const load = {
                            sokoban: test.loadSokoban,
                            gomoku: test.loadGomoku,
                            spider: test.loadSpider,
                            cake: test.loadCakeProgress,
                        };
                        window.loaded = load[id]();
                    },
                    { id, exit },
                );
                assert.equal(
                    await page.evaluate((id) => loaded?.[id === 'cake' ? 'score' : 'moves'], id),
                    456,
                    `${id} ${exit}`,
                );
            }
        });
    }
    await test('Tetris only unlocks at 10 lines and can continue; existing qualifying save is recognized', async () => {
        await fresh('tetris');
        assert.deepEqual(
            await page.evaluate(() => {
                localStorage.removeItem('silly-game-wins-v1');
                const g = test.tetrisNew();
                test.state.tetris = g;
                g.lines = 8;
                g.level = 1;
                g.board[19] = Array(10).fill('I');
                g.board[19][0] = 0;
                g.current = { type: 'I', x: 0, y: 16, rot: 1 };
                test.tetrisLock(g);
                const below = test.farmIsUnlocked('grape');
                g.board = Array.from({ length: 20 }, () => Array(10).fill(0));
                g.board[19] = Array(10).fill('I');
                g.board[19][0] = 0;
                g.current = { type: 'I', x: 0, y: 16, rot: 1 };
                test.tetrisLock(g);
                test.tetrisCheckWin(g);
                return {
                    below,
                    lines: g.lines,
                    won: g.won,
                    over: g.over,
                    unlocked: test.farmIsUnlocked('grape'),
                    notifications: notifications.filter((s) => s.includes('葡萄')).length,
                };
            }),
            { below: false, lines: 10, won: true, over: false, unlocked: true, notifications: 1 },
        );
        await page.evaluate(() => test.closeCenter());
        await page.reload();
        await page.evaluate(() => localStorage.removeItem('silly-game-wins-v1'));
        await page.evaluate(async () => {
            test.openCenter();
            await test.openGame('tetris');
        });
        assert.equal(await page.evaluate(() => test.farmIsUnlocked('grape')), true);
    });
    await test('Go requires two consecutive passes and a black win; white win never unlocks tea', async () => {
        await fresh('go');
        assert.deepEqual(
            await page.evaluate(() => {
                localStorage.removeItem('silly-game-wins-v1');
                const g = test.newGo(9, 'pvp');
                g.board[0] = 1;
                test.goPass(g);
                const first = test.farmIsUnlocked('tea');
                test.goPass(g);
                const black = test.farmIsUnlocked('tea');
                test.goUndo(g);
                const undo = !g.over && g.passes === 1;
                localStorage.removeItem('silly-game-wins-v1');
                const white = test.newGo(9, 'pvp');
                white.board[0] = 2;
                test.goPass(white);
                test.goPass(white);
                return { first, black, undo, white: test.farmIsUnlocked('tea'), winner: white.winner };
            }),
            { first: false, black: true, undo: true, white: false, winner: 2 },
        );
    });
    await test('Doudizhu only awards the player winning team, including a farmer teammate finish', async () => {
        await fresh('doudizhu');
        const cases = await page.evaluate(() => {
            const out = [];
            for (const landlord of [0, 1, 2])
                for (const p of [0, 1, 2]) {
                    localStorage.removeItem('silly-game-wins-v1');
                    const g = test.ddzDeal();
                    g.landlord = landlord;
                    g.current = p;
                    g.phase = 'play';
                    g.hands[p] = [g.hands[p][0]];
                    test.ddzApplyMove(g, p, { indices: [0] });
                    out.push([landlord, p, test.farmIsUnlocked('lotus')]);
                }
            return out;
        });
        for (const [landlord, p, unlocked] of cases) assert.equal(unlocked, (landlord === 0) === (landlord === p));
    });
    await test('Chess AI checkmate does not unlock apricot; player checkmate does', async () => {
        await fresh('chess');
        const result = await page.evaluate(() => {
            const out = [];
            for (const turn of [1, 2]) {
                localStorage.removeItem('silly-game-wins-v1');
                const g = test.chessNew();
                g.turn = turn;
                g.board = Array.from({ length: 8 }, () => Array(8).fill(''));
                const black = turn === 2;
                g.board[0][0] = black ? 'K' : 'k';
                g.board[2][2] = black ? 'k' : 'K';
                g.board[2][1] = black ? 'q' : 'Q';
                test.chessApplyMove(g, { fromX: 1, fromY: 2, toX: 1, toY: 1 });
                out.push({ winner: g.winner, unlocked: test.farmIsUnlocked('apricot') });
            }
            return out;
        });
        assert.deepEqual(result, [
            { winner: 1, unlocked: true },
            { winner: 2, unlocked: false },
        ]);
    });
    await test('Invalid new saves are rejected; cake serializes no DOM nodes; spider preserves undo and 104 cards', async () => {
        await fresh('spider');
        assert.deepEqual(
            await page.evaluate(() => {
                document.querySelector('.spider-stock').click();
                test.saveSpider();
                const g = test.loadSpider();
                const valid = { cards: test.spiderAudit(g).total, history: g.history.length, stock: g.stock.length };
                const keys = [
                    'silly-game:sokoban:v1',
                    'silly-game:gomoku:v1',
                    'silly-game:spider:v1',
                    'silly-game:cake:progress:v1',
                ];
                keys.forEach((k) => localStorage.setItem(k, '{invalid'));
                return {
                    valid,
                    invalid: [test.loadSokoban(), test.loadGomoku(), test.loadSpider(), test.loadCakeProgress()],
                };
            }),
            { valid: { cards: 104, history: 1, stock: 40 }, invalid: [null, null, null, null] },
        );
        await fresh('cake');
        await page.evaluate(() => test.closeCenter());
        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('silly-game:cake:progress:v1')));
        assert(saved.layers.length);
        assert(!JSON.stringify(saved).includes('node'));
        assert(!('raf' in saved));
    });
    await test('Board games resume a saved AI turn and ignore a response arriving after exit', async () => {
        for (const id of ['gomoku', 'chess', 'xiangqi', 'go']) {
            await fresh(id);
            await page.evaluate(async (id) => {
                test.closeCenter();
                const g = test.state[id];
                g.mode = 'role';
                g.aiThinking = true;
                if (id === 'gomoku') g.current = 2;
                else g.turn = 2;
                const key = {
                    gomoku: 'silly-game:gomoku:v1',
                    chess: 'silly-game:chess:v1',
                    xiangqi: 'silly-game:xiangqi:v1',
                    go: 'silly-game:go:v2',
                }[id];
                localStorage.setItem(key, JSON.stringify(g));
                test.state[id] = null;
                test.stubBoardRequest(
                    () =>
                        new Promise((resolve) => {
                            window.resolveBoard = resolve;
                        }),
                );
                test.openCenter();
                await test.openGame(id);
            }, id);
            await page.waitForFunction(() => typeof resolveBoard === 'function', {}, { timeout: 5000 });
            const before = await page.evaluate((id) => {
                test.closeCenter();
                return JSON.stringify(test.state[id]);
            }, id);
            await page.evaluate(() =>
                resolveBoard({ move: { index: -1, fromX: 0, fromY: 0, toX: 0, toY: 1 }, speech: 'late' }),
            );
            await page.waitForTimeout(30);
            assert.equal(await page.evaluate((id) => JSON.stringify(test.state[id]), id), before, id);
            await page.evaluate(() => delete window.resolveBoard);
        }
    });
    for (const [id, field, value] of games) {
        await test(id + ': X then immediate reopen resumes this visit', async () => {
            await fresh(id);
            await page.evaluate(
                ({ id, field, value }) => {
                    const game = test.state[id === '2048' ? 'game2048' : id];
                    game[field] = value;
                    if (id === 'tetris') game.paused = true;
                    document.querySelector('[aria-label="关闭 Silly Game"]').click();
                    test.openCenter();
                },
                { id, field, value },
            );
            await page.waitForSelector('.sg-save[data-status=saved]', { timeout: 3000 });
            assert.deepEqual(
                await page.evaluate(
                    ({ id, field }) => [test.state.currentGame, test.state[id === '2048' ? 'game2048' : id][field]],
                    { id, field },
                ),
                [id, value],
            );
        });
    }
    await test('All seven minefields fit both axes on phone, rotate and resize', async () => {
        await fresh('mines');
        for (const [width, height] of [
            [320, 568],
            [390, 844],
            [844, 390],
            [412, 750],
        ]) {
            await page.setViewportSize({ width, height });
            for (const level of ['beginner', 'easy', 'normal', 'hard', 'expert', 'master', 'hell']) {
                await page.locator('[data-difficulty="' + level + '"]').click();
                await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
                const rects = await page.evaluate(() => {
                    const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
                    const v = rect('.mine-viewport'),
                        a = rect('.mine-cell'),
                        z = rect('.mine-cell:last-child');
                    return [
                        a.x - v.x,
                        a.y - v.y,
                        v.right - z.right,
                        v.bottom - z.bottom,
                        innerWidth - z.right,
                        innerHeight - z.bottom,
                        a.width,
                    ];
                });
                assert.ok(rects.every((n) => n >= -0.1) && rects[6] > 3, [width, height, level, rects].join(' '));
            }
        }
        await page.setViewportSize({ width: 390, height: 844 });
    });
    await test('Mines: real moves, flags, zoom, manual slot and returning from the lobby', async () => {
        await fresh('mines');
        const moves = async () =>
            page.evaluate(() => {
                const m = test.state.mines;
                return [m.cells, m.flags, m.mode, m.difficulty, m.view?.zoom];
            });
        await page.locator('.mine-cell').nth(40).tap();
        await page.locator('[title="切换标记模式"]').tap();
        await page.locator('.mine-cell:not(.open)').first().tap();
        await page.locator('[title="放大视野"]').tap();
        await page.waitForTimeout(1100);
        const saved = await moves();
        assert.deepEqual(saved.slice(1), [1, 'flag', 'beginner', 1.25]);
        await page.locator('[data-difficulty="beginner"]').tap();
        await page.locator('[aria-label="关闭 Silly Game"]').tap();
        await page.evaluate(() => test.openCenter());
        assert.deepEqual(await moves(), saved);
        assert.ok(await page.evaluate(() => test.state.mines.time >= 1));
        await page.locator('.sg-save').click();
        await page.getByText('留一份手动存档', { exact: true }).click();
        await page.getByText('返回游戏', { exact: true }).click();
        await page.locator('.mine-cell.flagged').click();
        assert.equal((await moves())[1], 0);
        await page.locator('.sg-save').click();
        page.once('dialog', (d) => d.accept());
        await page.getByText('读取手动存档', { exact: true }).click();
        assert.deepEqual(await moves(), saved);
        await page.locator('[title="返回 Silly Game"]').click();
        await page.locator('.sg-hero').click();
        assert.deepEqual(await moves(), saved);
        await page.getByText('全盘', { exact: true }).tap();
        assert.equal((await moves())[4], 1);
    });
    await test('Failed local writes survive closing the overlay and can be retried', async () => {
        await fresh('mines');
        await page.evaluate(() => {
            const set = Storage.prototype.setItem;
            window.recover = () => {
                Storage.prototype.setItem = set;
            };
            Storage.prototype.setItem = function (key, value) {
                if (key.endsWith(':mines-v2')) throw new DOMException('quota', 'QuotaExceededError');
                return set.call(this, key, value);
            };
        });
        await page.locator('.mine-cell').first().click({ button: 'right' });
        assert.equal(await page.locator('.sg-save').innerText(), '暂存中');
        await page.evaluate(() => {
            test.closeCenter();
            test.openCenter();
        });
        assert.equal(await page.locator('.mine-cell.flagged').count(), 1);
        await page.evaluate(() => recover());
        await page.locator('.sg-save').click();
        await page.getByText('立即保存', { exact: true }).click();
        assert.equal(await page.locator('.sg-save').innerText(), '已保存');
        assert.equal(
            await page.evaluate(() => JSON.parse(localStorage.getItem('st-mini-game-center:mines-v2')).flags),
            1,
        );
    });
    await test('All game panels fit a 320px viewport and save independently to manual slots', async () => {
        await page.setViewportSize({ width: 320, height: 568 });
        await fresh('mines');
        await page.evaluate(() => {
            test.renderHome();
            document.querySelector('#st-mini-game-center').dataset.stgcThemeMode = 'dark';
        });
        assert.equal(await page.locator('.sg-tile .sg-art').count(), games.length);
        for (const [id] of games) {
            await page.evaluate((id) => test.openGame(id), id);
            const dimensions = await page.evaluate(() => {
                const panel = document.querySelector('.stgc-panel');
                return [panel.scrollWidth, panel.clientWidth];
            });
            assert.ok(dimensions[0] <= dimensions[1] + 1, id + ' ' + dimensions);
            await page.locator('.sg-save').click();
            await page.getByText('留一份手动存档', { exact: true }).click();
            assert.ok(
                await page.evaluate(
                    (id) => !!JSON.parse(localStorage.getItem('silly-game:manual:v1:' + id))?.value,
                    id,
                ),
                id,
            );
            await page.getByText('返回游戏', { exact: true }).click();
        }
        await page.evaluate(() => test.renderHome());
        await page.getByText('已存档', { exact: true }).click();
        assert.equal(await page.locator('.sg-tile').count(), games.length);
        await page.setViewportSize({ width: 390, height: 844 });
    });
    await test('A saved cake loss can replay with a moving layer and visible score', async () => {
        await fresh('cake');
        await page.evaluate(() => {
            const g = test.state.cake;
            g.over = true;
            g.running = false;
            test.closeCenter();
            test.openCenter();
        });
        await page.getByText('再来一块', { exact: true }).click();
        const start = await page.evaluate(() => test.state.cake.current.left);
        await page.waitForFunction((x) => test.state.cake.current.left !== x, start, { timeout: 2000 });
        assert.ok(await page.locator('.cake-status').isVisible());
    });
    await test('Mines + scale survives restart, X, launcher, lobby, switching levels and full reload', async () => {
        await fresh('mines');
        await page.locator('[data-difficulty=expert]').tap();
        const cell = page.locator('.mine-cell').first();
        const base = (await cell.boundingBox()).width;
        for (let i = 0; i < 6; i++) await page.locator('[title="放大视野"]').tap();
        const verify = async () => {
            assert.equal(await page.locator('.mine-zoom-text').textContent(), '250%');
            assert.ok(Math.abs((await cell.boundingBox()).width - base * 2.5) < 0.25);
            assert.equal(
                await page.evaluate(() => JSON.parse(localStorage.getItem('st-mini-game-center:mines-v2')).view.zoom),
                2.5,
            );
        };
        await verify();
        await page.locator('.stgc-game-toolbar button').tap();
        await verify();
        await page.evaluate(() => document.querySelector('.mine-viewport').scrollTo(125, 155));
        await page.locator('[aria-label="关闭 Silly Game"]').tap();
        await page.locator('#st-mini-game-center-launcher').tap();
        await verify();
        assert.deepEqual(await page.locator('.mine-viewport').evaluate((v) => [v.scrollLeft, v.scrollTop]), [125, 155]);
        await page.locator('[title="返回 Silly Game"]').tap();
        await page.locator('.sg-tile[data-game=mines]').tap();
        await verify();
        await page.locator('[data-difficulty=beginner]').tap();
        assert.equal(await page.locator('.mine-zoom-text').textContent(), '100%');
        await page.locator('[data-difficulty=expert]').tap();
        await verify();
        await page.reload();
        await page.evaluate(() => test.openCenter());
        await page.locator('.sg-hero').tap();
        await verify();
        await page.locator('[title="缩放到整盘可见"]').tap();
        await page.evaluate(() => {
            test.closeCenter();
            test.openCenter();
        });
        assert.equal(await page.locator('.mine-zoom-text').textContent(), '100%');
    });
    await test('Two-finger zoom resizes the board without opening a cell and survives reopening', async () => {
        await fresh('mines');
        const session = await context.newCDPSession(page);
        const box = await page.locator('.mine-board').boundingBox();
        const fingers = (d) =>
            [-1, 1].map((sign, i) => ({ x: box.x + box.width / 2 + sign * d, y: box.y + box.height / 2, id: i + 1 }));
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40) });
        for (const d of [50, 60, 70, 80])
            await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(d) });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await session.detach();
        await page.waitForTimeout(500);
        assert.equal(await page.locator('.mine-zoom-text').textContent(), '200%');
        assert.equal(await page.locator('.mine-cell:is(.flagged,.open)').count(), 0);
        await page.evaluate(() => {
            test.closeCenter();
            test.openCenter();
        });
        assert.equal(await page.locator('.mine-zoom-text').textContent(), '200%');
        assert.equal(await page.evaluate(() => visualViewport.scale), 1);
    });
    await test('Every game renders artwork in its play area, independent of the header icon', async () => {
        await fresh('mines');
        const art = {
            mines: '.sg-digit',
            2048: '.sg-tile-number',
            puzzle15: '.sg-tile-number',
            sokoban: '.sg-warehouse',
            sudoku: '.sg-ink',
            go: '.sg-lines',
            gomoku: '.sg-lines',
            chess: '.sg-carving',
            xiangqi: '.sg-wood',
            waterSort: '.sg-liquid',
            farm: '.sg-crop',
            cake: '.sg-slice',
            starPop: '.sg-pop',
            linkMatch: '.sg-link',
            match3: '.sg-gummy',
            snake: 'canvas.sg-snake',
            pairs: '.sg-sprout',
            shikaku: '.sg-number',
            spider: '.sg-back',
            uno: '.sg-orbit',
            doudizhu: '.sg-back',
            bricks: '.sg-playfield canvas',
            fishing: '.sg-playfield svg',
            pool: '.sg-playfield canvas',
            flight: '.sg-playfield svg',
            reversi: '.sg-playfield button',
            halma: '.sg-playfield button',
            kitty: '.sg-playfield svg',
            tetris: 'canvas',
        };
        for (const [id] of games) {
            await page.evaluate((id) => test.openGame(id), id);
            if (id === 'mines') await page.locator('.mine-cell').nth(40).tap();
            const target = page.locator('.stgc-game-body ' + art[id]).first();
            assert.ok(await target.isVisible(), id);
            const rect = await target.boundingBox();
            assert.ok(rect.width >= 4 && rect.height >= 4, id);
            if (id === 'go' || id === 'gomoku') {
                await page
                    .locator('.' + id + '-cell')
                    .first()
                    .tap();
                assert.ok(await page.locator('.sg-stone').first().isVisible(), id);
            }
        }
    });
    async function swipe(locator, dx, dy, cancel = false) {
        const session = await context.newCDPSession(page);
        const box = await locator.boundingBox();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
        await send('touchStart', [{ x, y }]);
        await page.waitForTimeout(60);
        await send('touchMove', [{ x: x + dx, y: y + dy }]);
        await page.waitForTimeout(90);
        await send(cancel ? 'touchCancel' : 'touchEnd', []);
        await session.detach();
    }
    await test('Swipe and tap swap the same candies once, with no follow-up click', async () => {
        await fresh('match3');
        await page.evaluate(() => {
            const g = test.state.match3;
            // One horizontal match after moving the centre star upward.
            const types = ['star', 'alps', 'bear', 'heart', 'ring', 'jelly'];
            g.board.forEach((row, r) => row.forEach((t, c) => t.type = types[(r + c) % 6]));
            g.board[1][0].type = g.board[1][2].type = g.board[2][1].type = 'star';
            g.board[2][4].ice = 1;
            test.closeCenter();
            test.openCenter();
        });
        const cell = (i) => page.locator('.match3-cell').nth(i);
        const status = () => page.evaluate(() => {
            const g = test.state.match3;
            return [g.moves, g.selected, g.tools.hammer];
        });
        await swipe(cell(17), 0, -45, true);
        await swipe(cell(20), 60, 0);
        await swipe(cell(47), 22, 0);
        await swipe(cell(44), -40, 0);
        assert.deepEqual(await status(), [0, null, 3]);
        await page.locator('.match3-tool-btn').first().tap();
        await swipe(cell(17), 0, -45);
        assert.deepEqual(await status(), [0, null, 3]);
        await page.locator('.match3-tool-btn').first().tap();
        await cell(60).tap();
        assert.deepEqual(await status(), [0, { r: 7, c: 4 }, 3]);
        await swipe(cell(17), 2, -81);
        assert.deepEqual(await status(), [1, null, 3]);
        assert.ok(await page.evaluate(() => test.state.match3.score >= 60));
        await page.evaluate(() => {
            test.state.match3.board[4][3].special = 'row';
            test.state.match3.moves = 29;
        });
        await cell(35).tap();
        await cell(36).tap();
        assert.deepEqual(await status(), [30, null, 3]);
        assert.ok(await page.evaluate(() => test.state.match3.over));
    });
    await test('Snake rejects reversal, steers on touch and pauses for saves and background', async () => {
        await fresh('snake');
        await page.getByLabel('向左', { exact: true }).tap();
        assert.equal(await page.evaluate(() => test.state.snake.started), false);
        await swipe(page.locator('.sg-snake'), 0, -60);
        await page.waitForFunction(() => test.state.snake.dir === 3);
        await page.locator('.sg-save').tap();
        await page.getByText('返回游戏', { exact: true }).tap();
        const head = () => page.evaluate(() => test.state.snake.body[0]);
        const before = await head();
        await page.waitForTimeout(320);
        assert.equal(await head(), before);
        await page.keyboard.press('ArrowLeft');
        await page.waitForFunction(() => test.state.snake.dir === 2);
        await page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
            document.dispatchEvent(new Event('visibilitychange'));
            delete document.visibilityState;
        });
        const paused = await head();
        await page.waitForTimeout(320);
        assert.equal(await head(), paused);
        await page.evaluate(() => { test.closeCenter(); test.openCenter(); });
        assert.equal(await head(), paused);
        assert.equal(await page.locator('.sg-orchard-actions button').first().textContent(), '继续');
    });
    await test('Pairs resume a single flip, close a mismatch safely, and award lemon once', async () => {
        await fresh('pairs');
        const deck = await page.evaluate(() => test.state.pairs.deck);
        const flip = (i) => page.locator('.sg-pair').nth(i).tap();
        await flip(0);
        await page.evaluate(() => { test.closeCenter(); test.openCenter(); });
        assert.equal(await page.locator('.sg-pair.is-face').count(), 1);
        await flip(deck.findIndex((id) => id !== deck[0]));
        assert.equal(await page.locator('.sg-pair.is-face').count(), 2);
        await page.evaluate(() => { test.closeCenter(); test.openCenter(); });
        assert.equal(await page.locator('.sg-pair.is-face').count(), 0);
        for (const id of new Set(deck)) {
            await flip(deck.indexOf(id));
            await flip(deck.lastIndexOf(id));
        }
        assert.equal(await page.locator('.sg-pair.is-found').count(), 16);
        assert.ok(await page.evaluate(() => test.farmIsUnlocked('lemon')));
        assert.equal(await page.evaluate(() => test.state.pairs.moves), 9);
    });
    const action = (name) => page.getByRole('button', { name, exact: true }).tap();
    async function reopen() {
        await page.evaluate(() => { test.closeCenter(); test.openCenter(); });
    }
    await test('All seven additions fit the portrait play area and controls on small screens', async () => {
        await page.setViewportSize({ width: 320, height: 568 });
        await fresh('bricks');
        for (const [id] of games.slice(-7)) {
            await page.evaluate((id) => test.openGame(id), id);
            const fits = await page.evaluate(() => {
                const panel = document.querySelector('.stgc-game-panel').getBoundingClientRect();
                const controls = document.querySelector('.sg-controls').getBoundingClientRect();
                const field = document.querySelector('.sg-playfield').getBoundingClientRect();
                return field.top >= panel.top && field.bottom <= controls.top && controls.bottom <= panel.bottom;
            });
            assert.ok(fits, id);
        }
        await page.setViewportSize({ width: 390, height: 844 });
    });
    await test('Brick paddle moves on touch, freezes on close, and the final brick unlocks melon', async () => {
        await fresh('bricks');
        await page.locator('.sg-bricks canvas').tap({ position: { x: 72, y: 225 } });
        assert.ok(await page.evaluate(() => test.state.bricks.paddle < 100));
        await action('发球');
        await page.waitForFunction(() => test.state.bricks.y < 290);
        await reopen();
        const y = await page.evaluate(() => test.state.bricks.y);
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(() => test.state.bricks.y), y);
        await page.evaluate(() => {
            const g = test.state.bricks;
            g.blocks.fill(0);
            g.blocks[0] = 1;
            Object.assign(g, { x: 22, y: 45, vx: 0, vy: -200 });
        });
        await action('继续');
        await page.waitForFunction(() => test.farmIsUnlocked('melon'));
        assert.equal(await page.evaluate(() => test.state.bricks.over), true);
    });
    await test('Pool aim, pause and final pocket unlock plum', async () => {
        await fresh('pool');
        await page.locator('.sg-pool canvas').tap({ position: { x: 60, y: 80 } });
        assert.ok(await page.evaluate(() => test.state.pool.angle < -Math.PI/2));
        await action('出杆');
        await page.waitForFunction(() => test.state.pool.balls[0].y < 285);
        await action('暂停');
        await reopen();
        assert.ok(await page.getByText('继续', { exact: true }).isVisible());
        await page.evaluate(() => {
            const g = test.state.pool;
            g.balls.forEach((b,i) => Object.assign(b, { out: i > 1, vx: 0, vy: 0 }));
            Object.assign(g.balls[1], { x: 26, y: 26 });
        });
        await action('继续');
        await page.waitForFunction(() => test.farmIsUnlocked('plum'));
    });
    await test('Fishing preserves a bite and reeling progress, awarding reeds on the third catch', async () => {
        await fresh('fishing');
        await action('抛竿');
        await page.evaluate(() => { test.state.fishing.time = 0; });
        await page.waitForFunction(() => test.state.fishing.phase === 'bite');
        await reopen();
        await action('继续');
        await action('提竿！');
        await action('暂停');
        await page.evaluate(() => {
            Object.assign(test.state.fishing, { landed: [2,0,0,0,0], fish: 0, pulls: 1, goal: 0.93, time: 1.18 });
        });
        await reopen();
        await action('继续');
        await action('收线');
        assert.ok(await page.evaluate(() => test.farmIsUnlocked('reed')));
        assert.equal(await page.evaluate(() => test.state.fishing.landed[0]), 3);
    });
    await test('Reversi flips and resumes the computer turn, then awards olives on a black win', async () => {
        await fresh('reversi');
        assert.equal(await page.locator('.sg-reversi .legal').count(), 4);
        await page.locator('.sg-reversi .legal').first().tap();
        await reopen();
        await page.waitForFunction(() => test.state.reversi.moves === 2);
        await page.evaluate(() => {
            const g = test.state.reversi;
            g.side = 1;
            g.board.fill(1);
            g.board[0] = 0;
            g.board[1] = -1;
        });
        await reopen();
        await page.locator('.sg-reversi .legal').tap();
        assert.ok(await page.evaluate(() => test.farmIsUnlocked('olive')));
    });
    await test('Halma saves a selection and recognizes the sixth marble reaching camp', async () => {
        await fresh('halma');
        await page.locator('.sg-halma .blue').first().tap();
        await reopen();
        await page.locator('.sg-halma .target').first().tap();
        await page.waitForFunction(() => test.state.halma.moves === 2);
        await page.evaluate(() => {
            const g = test.state.halma;
            g.board.fill(0);
            g.board.fill(1, 0, 5);
            g.board[11] = 1;
            g.board.fill(-1, -6);
        });
        await reopen();
        await page.locator('.sg-halma .sg-playfield button').nth(11).tap();
        await page.locator('.sg-halma .sg-playfield button').nth(5).tap();
        assert.ok(await page.evaluate(() => test.farmIsUnlocked('lychee')));
    });
    await test('Flight keeps an unspent roll and lands both planes for cotton', async () => {
        await fresh('flight');
        await page.evaluate(() => { Object.assign(test.state.flight, { planes: [27,28,1,2], die: 1 }); });
        await reopen();
        await action('1 号');
        assert.ok(await page.evaluate(() => test.farmIsUnlocked('cotton')));
    });
    await test('Kitty retains name, scenery, stats and the catnip milestone', async () => {
        await fresh('kitty');
        page.once('dialog', (dialog) => dialog.accept('小虎斑'));
        await action('取名字');
        for (let i = 0; i < 6; i++) {
            await page.locator('.sg-cat-scene').tap();
            await action('打盹');
        }
        await action('换窗景');
        await reopen();
        assert.deepEqual(await page.evaluate(() => {
            const g = test.state.kitty;
            return [g.name, g.bond, g.spot, g.energy, g.naps, test.farmIsUnlocked('catnip')];
        }), ['小虎斑',12,1,100,6,true]);
    });
    assert.deepEqual(errors, [], 'No uncaught browser errors');
    fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
    fs.writeFileSync(
        path.join(root, 'artifacts/browser-test-results.json'),
        JSON.stringify(
            {
                passed: results.length,
                tests: results,
                scope: 'Chromium, mobile viewport and touch input, stub SillyTavern host; no device or live companion API verification',
            },
            null,
            2,
        ),
    );
    console.log(`TOTAL ${results.length} BROWSER CHECKS PASSED`);
})()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await browser?.close();
    });
