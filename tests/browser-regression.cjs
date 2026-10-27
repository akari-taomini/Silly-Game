// Real Chromium checks against local files and a stub host; no live API calls.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
let source = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
source = source.replace("    if (document.readyState === 'loading') {", `
    window.test = {state, openCenter, openGame, closeCenter, renderHome, persistCurrentGame,
        tetrisNew, tetrisLock, tetrisCheckWin, newGo, goPass, goUndo, goFinish,
        ddzDeal, ddzApplyMove, chessNew, chessApplyMove, farmIsUnlocked,
        saveSokoban, loadSokoban, saveGomoku, loadGomoku, saveSpider, loadSpider,
        saveCakeProgress, loadCakeProgress, newSpiderGame, spiderAudit,
        stubBoardRequest: fn => {generateBoardCompanionMove = fn; getBoardCompanionSelection = () => ({settings:{connectionProfile:'test'},companion:{name:'Test'},companions:[{name:'Test'}]});}
    };
    if (document.readyState === 'loading') {`);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css">
<script>const host={extensionSettings:{'silly-game':{checkOnStartup:false}},characters:[],ConnectionManagerRequestService:{}};window.SillyTavern={getContext:()=>host};window.notifications=[];window.toastr={info:(text)=>notifications.push(text)};</script><script src="/index.js"></script>`;
const results = [];
let browser;
async function test(name, run) { await run(); results.push(name); console.log('PASS ' + name); }
const games = [
    ['mines','flags',1], ['2048','score',123], ['sokoban','moves',123],
    ['sudoku','mistakes',3], ['spider','moves',123], ['gomoku','moves',123],
    ['puzzle15','moves',123], ['tetris','score',123], ['go','captured',[2,1]],
    ['waterSort','moves',123], ['farm','coins',123], ['cake','score',123],
    ['starPop','score',123], ['linkMatch','score',123], ['shikaku','seconds',123],
    ['chess','difficulty','easy'], ['xiangqi','difficulty','easy'],
    ['uno','message','保存检查'], ['doudizhu','message','保存检查'], ['match3','score',123],
];
(async () => {
    const url = 'http://silly-game.test/';
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
    const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route('**/*', route => {
        const pathname=new URL(route.request().url()).pathname;
        if(pathname==='/index.js')return route.fulfill({contentType:'text/javascript',body:source});
        if(pathname==='/style.css')return route.fulfill({contentType:'text/css',body:fs.readFileSync(path.join(root,'style.css'),'utf8')});
        if(pathname==='/')return route.fulfill({contentType:'text/html',body:html});
        return route.fulfill({status:204,body:''});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(url);
    async function fresh(game) {
        await page.evaluate(() => {test.closeCenter();localStorage.clear();});
        await page.reload();
        await page.evaluate(async game => {test.openCenter();await test.openGame(game);}, game);
    }
    await test('Mobile long press keeps every cell mounted, flags once, and preserves scroll', async () => {
        await fresh('mines');
        const cell = page.locator('.mine-cell').first();
        await page.evaluate(() => {
            window.originalCells = [...document.querySelectorAll('.mine-cell')];
            window.boardMutations = [];
            window.observer = new MutationObserver(items => boardMutations.push(...items));
            observer.observe(document.querySelector('.mine-board'), {childList:true});
            const view=document.querySelector('.mine-viewport');view.scrollLeft=20;view.scrollTop=20;
            window.scrollBefore=[view.scrollLeft,view.scrollTop];
        });
        await cell.dispatchEvent('pointerdown', {pointerType:'touch',pointerId:1,isPrimary:true,clientX:30,clientY:30});
        await page.waitForTimeout(500);
        await cell.dispatchEvent('contextmenu');
        await cell.dispatchEvent('pointerup', {pointerType:'touch',pointerId:1});
        await cell.dispatchEvent('click');
        assert.deepEqual(await page.evaluate(() => {
            observer.disconnect();const v=document.querySelector('.mine-viewport');
            return {flags:test.state.mines.flags,flag:test.state.mines.cells[0].flag,
                same:originalCells.every((c,i)=>c===document.querySelectorAll('.mine-cell')[i]),mutations:boardMutations.length,
                scrollPreserved:v.scrollLeft===scrollBefore[0]&&v.scrollTop===scrollBefore[1],open:test.state.mines.cells[0].open};
        }), {flags:1,flag:true,same:true,mutations:0,scrollPreserved:true,open:false});
        // A fresh tap is never swallowed when the browser omitted the old click.
        await cell.dispatchEvent('pointerdown',{pointerType:'touch',pointerId:2,isPrimary:true,clientX:30,clientY:30});
        await cell.dispatchEvent('pointerup',{pointerType:'touch',pointerId:2});
        await page.evaluate(()=>{test.state.mines.mode='flag';});
        await cell.dispatchEvent('click');
        assert.equal(await page.evaluate(()=>test.state.mines.flags),0);
    });
    await test('Touch scrolling, pointer cancellation, leaving the board and exit cancel pending marking', async () => {
        for (const event of ['pointermove','pointercancel','pointerleave','exit']) {
            await fresh('mines');
            const cell=page.locator('.mine-cell').first();
            await cell.dispatchEvent('pointerdown',{pointerType:'touch',pointerId:3,isPrimary:true,clientX:10,clientY:10});
            if(event==='exit') await page.evaluate(()=>test.closeCenter());
            else await cell.dispatchEvent(event,{pointerType:'touch',pointerId:3,clientX:60,clientY:60});
            await page.waitForTimeout(500);
            assert.equal(await page.evaluate(()=>test.state.mines.flags),0,event);
        }
    });
    await test('Physical touchscreen long press marks once and mouse right click still toggles', async () => {
        await fresh('mines');
        const box=await page.locator('.mine-cell').first().boundingBox();
        const session=await context.newCDPSession(page);
        const point={x:box.x+box.width/2,y:box.y+box.height/2};
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        await page.waitForTimeout(650);
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForTimeout(80);
        assert.equal(await page.evaluate(()=>test.state.mines.flags),1);
        await page.waitForTimeout(950);
        await page.locator('.mine-cell').first().click({button:'right'});
        assert.equal(await page.evaluate(()=>test.state.mines.flags),0);
        await session.detach();
    });
    for (const [id,field,value] of games) {
        await test(`${id}: close and full page reload restore current progress`, async () => {
            await fresh(id);
            await page.evaluate(({id,field,value}) => {
                const g=test.state[id==='2048'?'game2048':id];g[field]=value;
                if(id==='tetris')g.paused=true;
                test.closeCenter();
            },{id,field,value});
            await page.reload();
            await page.evaluate(async id=>{test.openCenter();await test.openGame(id);},id);
            assert.deepEqual(await page.evaluate(({id,field})=>test.state[id==='2048'?'game2048':id][field],{id,field}),value);
        });
    }
    for (const id of ['sokoban','gomoku','spider','cake']) {
        await test(`${id}: home, switch, pagehide and background persist current progress`, async () => {
            for(const exit of ['home','switch','pagehide','background']) {
                await fresh(id);
                await page.evaluate(async({id,exit})=>{
                    const g=test.state[id];g[id==='cake'?'score':'moves']=456;
                    if(exit==='home')document.querySelector('[title="返回 Silly Game"]').click();
                    if(exit==='switch')await test.openGame('2048');
                    if(exit==='pagehide')window.dispatchEvent(new Event('pagehide'));
                    if(exit==='background'){
                        Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
                        document.dispatchEvent(new Event('visibilitychange'));
                        delete document.visibilityState;
                    }
                    // Discard runtime state to prove that this route wrote storage.
                    const load={sokoban:test.loadSokoban,gomoku:test.loadGomoku,spider:test.loadSpider,cake:test.loadCakeProgress};
                    window.loaded=load[id]();
                },{id,exit});
                assert.equal(await page.evaluate(id=>loaded?.[id==='cake'?'score':'moves'],id),456,`${id} ${exit}`);
            }
        });
    }
    await test('Tetris only unlocks at 10 lines and can continue; existing qualifying save is recognized',async()=>{
        await fresh('tetris');
        assert.deepEqual(await page.evaluate(()=>{
            localStorage.removeItem('silly-game-wins-v1');const g=test.tetrisNew();test.state.tetris=g;
            g.lines=8;g.level=1;g.board[19]=Array(10).fill('I');g.board[19][0]=0;
            g.current={type:'I',x:0,y:16,rot:1};test.tetrisLock(g);
            const below=test.farmIsUnlocked('grape');
            g.board=Array.from({length:20},()=>Array(10).fill(0));g.board[19]=Array(10).fill('I');g.board[19][0]=0;
            g.current={type:'I',x:0,y:16,rot:1};test.tetrisLock(g);
            test.tetrisCheckWin(g);return {below,lines:g.lines,won:g.won,over:g.over,unlocked:test.farmIsUnlocked('grape'),notifications:notifications.filter(s=>s.includes('葡萄')).length};
        }),{below:false,lines:10,won:true,over:false,unlocked:true,notifications:1});
        await page.evaluate(()=>test.closeCenter());await page.reload();
        await page.evaluate(()=>localStorage.removeItem('silly-game-wins-v1'));
        await page.evaluate(async()=>{test.openCenter();await test.openGame('tetris');});
        assert.equal(await page.evaluate(()=>test.farmIsUnlocked('grape')),true);
    });
    await test('Go requires two consecutive passes and a black win; white win never unlocks tea',async()=>{
        await fresh('go');
        assert.deepEqual(await page.evaluate(()=>{
            localStorage.removeItem('silly-game-wins-v1');const g=test.newGo(9,'pvp');g.board[0]=1;
            test.goPass(g);const first=test.farmIsUnlocked('tea');test.goPass(g);
            const black=test.farmIsUnlocked('tea');test.goUndo(g);const undo=!g.over&&g.passes===1;
            localStorage.removeItem('silly-game-wins-v1');const white=test.newGo(9,'pvp');white.board[0]=2;
            test.goPass(white);test.goPass(white);
            return {first,black,undo,white: test.farmIsUnlocked('tea'),winner:white.winner};
        }),{first:false,black:true,undo:true,white:false,winner:2});
    });
    await test('Doudizhu only awards the player winning team, including a farmer teammate finish',async()=>{
        await fresh('doudizhu');
        const cases=await page.evaluate(()=>{
            const out=[];
            for(const landlord of [0,1,2])for(const p of [0,1,2]){
                localStorage.removeItem('silly-game-wins-v1');const g=test.ddzDeal();g.landlord=landlord;g.current=p;g.phase='play';g.hands[p]=[g.hands[p][0]];
                test.ddzApplyMove(g,p,{indices:[0]});out.push([landlord,p,test.farmIsUnlocked('lotus')]);
            }return out;
        });
        for(const [landlord,p,unlocked] of cases)assert.equal(unlocked,(landlord===0)===(landlord===p));
    });
    await test('Chess AI checkmate does not unlock apricot; player checkmate does',async()=>{
        await fresh('chess');
        const result=await page.evaluate(()=>{
            const out=[];
            for(const turn of [1,2]){
                localStorage.removeItem('silly-game-wins-v1');const g=test.chessNew();g.turn=turn;
                g.board=Array.from({length:8},()=>Array(8).fill(''));
                const black=turn===2;g.board[0][0]=black?'K':'k';g.board[2][2]=black?'k':'K';g.board[2][1]=black?'q':'Q';
                test.chessApplyMove(g,{fromX:1,fromY:2,toX:1,toY:1});out.push({winner:g.winner,unlocked:test.farmIsUnlocked('apricot')});
            }return out;
        });
        assert.deepEqual(result,[{winner:1,unlocked:true},{winner:2,unlocked:false}]);
    });
    await test('Invalid new saves are rejected; cake serializes no DOM nodes; spider preserves undo and 104 cards',async()=>{
        await fresh('spider');
        assert.deepEqual(await page.evaluate(()=>{
            document.querySelector('.spider-stock').click();test.saveSpider();const g=test.loadSpider();
            const valid={cards:test.spiderAudit(g).total,history:g.history.length,stock:g.stock.length};
            const keys=['silly-game:sokoban:v1','silly-game:gomoku:v1','silly-game:spider:v1','silly-game:cake:progress:v1'];
            keys.forEach(k=>localStorage.setItem(k,'{invalid'));
            return {valid,invalid:[test.loadSokoban(),test.loadGomoku(),test.loadSpider(),test.loadCakeProgress()]};
        }),{valid:{cards:104,history:1,stock:40},invalid:[null,null,null,null]});
        await fresh('cake');await page.evaluate(()=>test.closeCenter());
        const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('silly-game:cake:progress:v1')));
        assert(saved.layers.length);assert(!JSON.stringify(saved).includes('node'));assert(!('raf' in saved));
    });
    await test('Board games resume a saved AI turn and ignore a response arriving after exit',async()=>{
        for(const id of ['gomoku','chess','xiangqi','go']){
            await fresh(id);
            await page.evaluate(async id=>{
                test.closeCenter();const g=test.state[id];g.mode='role';g.aiThinking=true;
                if(id==='gomoku')g.current=2;else g.turn=2;
                const key={gomoku:'silly-game:gomoku:v1',chess:'silly-game:chess:v1',xiangqi:'silly-game:xiangqi:v1',go:'silly-game:go:v2'}[id];
                localStorage.setItem(key,JSON.stringify(g));test.state[id]=null;
                test.stubBoardRequest(()=>new Promise(resolve=>{window.resolveBoard=resolve;}));
                test.openCenter();await test.openGame(id);
            },id);
            await page.waitForFunction(()=>typeof resolveBoard==='function',{},{timeout:5000});
            const before=await page.evaluate(id=>{
                test.closeCenter();return JSON.stringify(test.state[id]);
            },id);
            await page.evaluate(()=>resolveBoard({move:{index:-1,fromX:0,fromY:0,toX:0,toY:1},speech:'late'}));
            await page.waitForTimeout(30);
            assert.equal(await page.evaluate(id=>JSON.stringify(test.state[id]),id),before,id);
            await page.evaluate(()=>delete window.resolveBoard);
        }
    });
    assert.deepEqual(errors,[], 'No uncaught browser errors');
    fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
    fs.writeFileSync(path.join(root,'artifacts/browser-test-results.json'),JSON.stringify({passed:results.length,tests:results,scope:'Chromium, mobile viewport and touch input, stub SillyTavern host; no device or live companion API verification'},null,2));
    console.log(`TOTAL ${results.length} BROWSER CHECKS PASSED`);
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await browser?.close();});
